// ================= УПРАВЛЕНИЕ КОМПАНИЯМИ =================

function renderCompanySwitcher() {
    const activeCompany = getActiveCompany();
    const nameEl = document.getElementById('activeCompanyName');
    const countPillEl = document.getElementById('companiesCountPill');

    if (nameEl) {
        nameEl.textContent = activeCompany.name;
    }
    if (countPillEl) {
        if (appState.companies.length > 1) {
            countPillEl.textContent = appState.companies.length;
            countPillEl.classList.remove('hidden');
        } else {
            countPillEl.classList.add('hidden');
        }
    }
}

function toggleCompanyDropdown(event) {
    if (event) event.stopPropagation();
    const menuEl = document.getElementById('companyDropdownMenu');
    const btnEl = document.getElementById('companySwitcherBtn');
    const chevronEl = document.getElementById('companySwitcherChevron');
    if (!menuEl || !btnEl) return;

    if (!menuEl.classList.contains('hidden')) {
        closeCompanyDropdown();
        return;
    }

    closeSettingsDropdown();
    closeCustomDropdown();
    const activeCompany = getActiveCompany();

    const listHtml = appState.companies.map(comp => {
        const isSelected = comp.id === activeCompany.id;
        const objCount = Array.isArray(comp.objects) ? comp.objects.length : 0;
        const toolsCount = Array.isArray(comp.objects)
            ? comp.objects.reduce((sum, o) => sum + (Array.isArray(o.tools) ? o.tools.length : 0), 0)
            : 0;

        return `
            <div class="flex items-center justify-between gap-2 px-3 py-2.5 transition ${isSelected ? 'bg-indigo-50/90' : 'hover:bg-slate-50'}">
                <button
                    type="button"
                    onclick="switchCompany('${comp.id}')"
                    class="flex-1 min-w-0 flex items-start gap-2.5 text-left cursor-pointer"
                >
                    <span class="mt-0.5 w-4 h-4 flex items-center justify-center shrink-0">
                        ${isSelected
                            ? '<svg class="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>'
                            : '<span class="w-2 h-2 rounded-full bg-slate-300"></span>'
                        }
                    </span>
                    <div class="min-w-0 flex-1">
                        <div class="text-sm font-semibold truncate ${isSelected ? 'text-indigo-700' : 'text-slate-800'}">
                            ${escapeHtml(comp.name)}
                        </div>
                        <div class="text-[11px] text-slate-500 truncate mt-0.5">
                            ${comp.note ? `${escapeHtml(comp.note)} • ` : ''}Объектов: ${objCount}, инстр.: ${toolsCount}
                        </div>
                    </div>
                </button>
                <button
                    type="button"
                    onclick="openEditCompanyModal('${comp.id}', event)"
                    class="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition cursor-pointer shrink-0"
                    title="Редактировать компанию"
                >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/>
                    </svg>
                </button>
            </div>
        `;
    }).join('');

    menuEl.innerHTML = `
        <div class="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Компании (${appState.companies.length})</span>
        </div>
        <div class="max-h-64 overflow-y-auto divide-y divide-slate-100">
            ${listHtml}
        </div>
        <div class="p-2 border-t border-slate-100 bg-slate-50/70">
            <button
                type="button"
                onclick="openCreateCompanyModal()"
                class="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-xs sm:text-sm font-medium shadow-xs transition cursor-pointer"
            >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
                </svg>
                <span>Добавить компанию</span>
            </button>
        </div>
    `;

    const rect = btnEl.getBoundingClientRect();
    const menuWidth = 320;
    const left = Math.min(rect.left, Math.max(16, window.innerWidth - menuWidth - 16));
    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${rect.bottom + 8}px`;

    menuEl.classList.remove('hidden', 'dropdown-enter');
    void menuEl.offsetWidth;
    menuEl.classList.add('dropdown-enter');

    if (chevronEl) chevronEl.classList.add('rotate-180');
}

function closeCompanyDropdown() {
    const menuEl = document.getElementById('companyDropdownMenu');
    const chevronEl = document.getElementById('companySwitcherChevron');
    if (menuEl) menuEl.classList.add('hidden');
    if (chevronEl) chevronEl.classList.remove('rotate-180');
}

function switchCompany(companyId) {
    const target = appState.companies.find(c => c.id === companyId);
    closeCompanyDropdown();
    if (!target || target.id === appState.activeCompanyId) return;

    appState.activeCompanyId = target.id;
    recentlyMovedToolId = null;
    saveState();
    renderCompanySwitcher();
    renderTable();
    showToast(`Выбрана компания «${target.name}»`);
}

function openCreateCompanyModal() {
    closeCompanyDropdown();
    document.getElementById('companyModalTitle').textContent = 'Новая компания';
    document.getElementById('editCompanyId').value = '';
    document.getElementById('companyNameInput').value = '';
    document.getElementById('companyNoteInput').value = '';
    document.getElementById('deleteCompanyModalBtn').classList.add('hidden');
    openModal('companyModal');
    setTimeout(() => document.getElementById('companyNameInput').focus(), 50);
}

function openEditCompanyModal(companyId, event) {
    if (event) event.stopPropagation();
    closeCompanyDropdown();

    const company = appState.companies.find(c => c.id === companyId);
    if (!company) return;

    document.getElementById('companyModalTitle').textContent = 'Редактировать компанию';
    document.getElementById('editCompanyId').value = company.id;
    document.getElementById('companyNameInput').value = company.name;
    document.getElementById('companyNoteInput').value = company.note || '';

    const deleteBtn = document.getElementById('deleteCompanyModalBtn');
    if (appState.companies.length > 1) {
        deleteBtn.classList.remove('hidden');
    } else {
        deleteBtn.classList.add('hidden');
    }

    openModal('companyModal');
    setTimeout(() => document.getElementById('companyNameInput').focus(), 50);
}

function saveCompany(event) {
    event.preventDefault();
    const id = document.getElementById('editCompanyId').value;
    const name = document.getElementById('companyNameInput').value.trim();
    const note = document.getElementById('companyNoteInput').value.trim();

    if (!name) return;

    if (id) {
        const existing = appState.companies.find(c => c.id === id);
        if (existing) {
            existing.name = name;
            existing.note = note;
            showToast(`Компания «${name}» обновлена`);
        }
    } else {
        const newCompany = {
            id: generateId('comp'),
            name,
            note,
            objects: []
        };
        appState.companies.push(newCompany);
        appState.activeCompanyId = newCompany.id;
        showToast(`Создана компания «${name}»`);
    }

    saveState();
    renderCompanySwitcher();
    renderTable();
    closeModal('companyModal');
}

function confirmDeleteCompanyFromModal() {
    const id = document.getElementById('editCompanyId').value;
    if (!id || appState.companies.length <= 1) return;

    const company = appState.companies.find(c => c.id === id);
    if (!company) return;

    const objCount = Array.isArray(company.objects) ? company.objects.length : 0;
    const details = objCount > 0
        ? ` Все объекты (${objCount} шт.) и инструменты этой компании будут удалены.`
        : '';

    closeModal('companyModal');
    openConfirm(
        'Удалить компанию?',
        `Вы действительно хотите удалить компанию «${company.name}»?${details}`,
        () => {
            appState.companies = appState.companies.filter(c => c.id !== id);
            if (appState.activeCompanyId === id) {
                appState.activeCompanyId = appState.companies[0].id;
            }
            saveState();
            renderCompanySwitcher();
            renderTable();
            showToast(`Компания «${company.name}» удалена`);
        }
    );
}
