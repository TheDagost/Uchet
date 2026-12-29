const STORAGE_KEY = 'tool_movement_tracker_v2';
const BACKLOG_STORAGE_KEY = 'tool_movement_tracker_backlog_v1';

// Начальные задачи в Backlog
const DEFAULT_BACKLOG_ITEMS = [
    {
        id: 'bl_1',
        text: 'Сделать, чтобы работало оффлайн',
        done: false
    },
    {
        id: 'bl_2',
        text: 'Сделать для Android и iOS',
        done: false
    },
    {
        id: 'bl_3',
        text: 'Разобраться с тем, что когда делаем основную базу в середине списка, она там и остаётся, хотя логику задали, чтобы все основные были наверху',
        done: false
    }
];

// Состояние Backlog
let backlogItems = [];

// Переменные состояния для кастомного перетаскивания, карточки и импорта
let pointerDragState = null;
let autoScrollRafId = null;
let hoverCheckRafId = null;
let pointerClientX = 0;
let pointerClientY = 0;
let recentlyMovedToolId = null;
let recentlyMovedTimer = null;
let recentlyPromotedObjectId = null;
let recentlyPromotedTimer = null;
let activeDetailContext = null;
let isToolEditMode = false;
let pendingMoveContext = null;
let pendingDeleteObjectId = null;
let parsedExcelRows = [];
let activeDropdownSelectId = null;

// Начальные демонстрационные данные
function getDefaultObjects() {
    const today = formatCurrentDate();
    return [
        {
            id: 'obj_1',
            name: 'Центральный склад',
            note: 'Основная база хранения',
            isBase: true,
            tools: [
                {
                    id: 'tool_101',
                    name: 'Перфоратор Bosch GBH 2-26',
                    qty: '3 шт',
                    code: '014',
                    movedAt: today,
                    history: [`${today} — Поступил на Центральный склад (3 шт)`]
                },
                {
                    id: 'tool_102',
                    name: 'Лазерный уровень ADA',
                    qty: '2 шт',
                    code: '029',
                    movedAt: today,
                    history: [`${today} — Поступил на Центральный склад (2 шт)`]
                },
                {
                    id: 'tool_103',
                    name: 'Удлинитель силовой 30м',
                    qty: '5 шт',
                    code: '',
                    movedAt: today,
                    history: [`${today} — Поступил на Центральный склад (5 шт)`]
                }
            ]
        },
        {
            id: 'obj_2',
            name: 'ЖК «Солнечный», корпус 1',
            note: 'Бригадир: Иванов С.П.',
            isBase: false,
            tools: [
                {
                    id: 'tool_201',
                    name: 'Шуруповёрт Makita 18V',
                    qty: '2 шт',
                    code: '008',
                    movedAt: '21.12.2026',
                    history: ['21.12.2026 — Перемещён на ЖК «Солнечный», корпус 1']
                },
                {
                    id: 'tool_202',
                    name: 'Болгарка (УШМ) 125 мм',
                    qty: '1 шт',
                    code: '019',
                    movedAt: '22.12.2026',
                    history: ['22.12.2026 — Перемещён на ЖК «Солнечный», корпус 1']
                }
            ]
        },
        {
            id: 'obj_3',
            name: 'Офисный центр «Север»',
            note: 'Отделочные работы',
            isBase: false,
            tools: [
                {
                    id: 'tool_301',
                    name: 'Стремянка алюминиевая 7 ступ.',
                    qty: '2 шт',
                    code: '041',
                    movedAt: '20.12.2026',
                    history: ['20.12.2026 — Перемещён на Офисный центр «Север»']
                }
            ]
        },
        {
            id: 'obj_4',
            name: 'Коттеджный посёлок «Лесной»',
            note: 'Объект на консервации',
            isBase: false,
            tools: []
        }
    ];
}

function getDefaultData() {
    return {
        companies: [
            {
                id: 'comp_1',
                name: 'ТОО "Дюпас"',
                note: 'Учёт по умолчанию',
                objects: getDefaultObjects()
            }
        ],
        activeCompanyId: 'comp_1',
        hideEmpty: false,
        objectSortOrder: 'none',
        pinBasesTop: true,
        searchQuery: ''
    };
}

// Глобальное состояние приложения
let appState = {
    companies: [],
    activeCompanyId: null,
    hideEmpty: false,
    objectSortOrder: 'none',
    pinBasesTop: true,
    searchQuery: ''
};

function normalizeObjectsList(rawObjects) {
    if (!Array.isArray(rawObjects)) return [];
    return rawObjects.map(obj => ({
        id: obj.id || generateId('obj'),
        name: obj.name || 'Без названия',
        note: obj.note || '',
        isBase: Boolean(obj.isBase),
        tools: Array.isArray(obj.tools) ? obj.tools : []
    }));
}

function getActiveCompany() {
    if (!Array.isArray(appState.companies) || appState.companies.length === 0) {
        const defaultData = getDefaultData();
        appState.companies = defaultData.companies;
        appState.activeCompanyId = defaultData.activeCompanyId;
    }
    let company = appState.companies.find(c => c.id === appState.activeCompanyId);
    if (!company) {
        company = appState.companies[0];
        appState.activeCompanyId = company.id;
    }
    return company;
}

function getActiveObjects() {
    return getActiveCompany().objects;
}

function loadState() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && Array.isArray(parsed.companies) && parsed.companies.length > 0) {
                appState.companies = parsed.companies.map(comp => ({
                    id: comp.id || generateId('comp'),
                    name: (comp.id === 'comp_1' && comp.name === 'Основная компания') ? 'ТОО "Дюпас"' : (comp.name || 'Без названия'),
                    note: comp.note || '',
                    objects: normalizeObjectsList(comp.objects)
                }));
                appState.activeCompanyId = parsed.activeCompanyId || appState.companies[0].id;
                appState.hideEmpty = Boolean(parsed.hideEmpty);
                appState.objectSortOrder = ['asc', 'desc'].includes(parsed.objectSortOrder) ? parsed.objectSortOrder : 'none';
                appState.pinBasesTop = parsed.pinBasesTop !== undefined ? Boolean(parsed.pinBasesTop) : true;
                appState.searchQuery = '';
            } else if (parsed && Array.isArray(parsed.objects)) {
                // Миграция со старой структуры данных в первую компанию
                appState.companies = [
                    {
                        id: 'comp_1',
                        name: 'ТОО "Дюпас"',
                        note: 'Учёт по умолчанию',
                        objects: normalizeObjectsList(parsed.objects)
                    }
                ];
                appState.activeCompanyId = 'comp_1';
                appState.hideEmpty = Boolean(parsed.hideEmpty);
                appState.objectSortOrder = ['asc', 'desc'].includes(parsed.objectSortOrder) ? parsed.objectSortOrder : 'none';
                appState.pinBasesTop = parsed.pinBasesTop !== undefined ? Boolean(parsed.pinBasesTop) : true;
                appState.searchQuery = '';
            } else {
                appState = getDefaultData();
            }
        } else {
            appState = getDefaultData();
        }
    } catch (e) {
        console.error('Ошибка чтения данных из LocalStorage:', e);
        appState = getDefaultData();
    }

    getActiveCompany();
    const hideToggle = document.getElementById('hideEmptyToggle');
    if (hideToggle) hideToggle.checked = appState.hideEmpty;
}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            companies: appState.companies,
            activeCompanyId: appState.activeCompanyId,
            hideEmpty: appState.hideEmpty,
            objectSortOrder: appState.objectSortOrder || 'none',
            pinBasesTop: Boolean(appState.pinBasesTop)
        }));
    } catch (e) {
        console.error('Ошибка сохранения данных в LocalStorage:', e);
    }
}
