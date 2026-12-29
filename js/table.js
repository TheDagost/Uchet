// ================= ОТРИСОВКА ТАБЛИЦЫ =================

function toggleObjectSort() {
    const current = appState.objectSortOrder || 'none';
    if (current === 'none') {
        appState.objectSortOrder = 'asc';
    } else if (current === 'asc') {
        appState.objectSortOrder = 'desc';
    } else {
        appState.objectSortOrder = 'none';
    }
    saveState();
    renderTable();
}

function updateObjectSortUI() {
    const order = appState.objectSortOrder || 'none';
    const headerBtn = document.getElementById('sortObjectHeaderBtn');
    const badgeEl = document.getElementById('sortObjectBadge');
    const iconWrap = document.getElementById('sortObjectIconWrap');
    const mobileBtn = document.getElementById('sortObjectMobileBtn');
    const mobileLabel = document.getElementById('sortObjectMobileLabel');

    if (badgeEl && iconWrap && headerBtn) {
        if (order === 'asc') {
            headerBtn.classList.add('text-indigo-700', 'bg-indigo-50/60');
            badgeEl.textContent = 'А → Я';
            badgeEl.classList.remove('hidden');
            iconWrap.className = 'text-indigo-600 transition-colors';
            iconWrap.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12"/>
                </svg>
            `;
        } else if (order === 'desc') {
            headerBtn.classList.add('text-indigo-700', 'bg-indigo-50/60');
            badgeEl.textContent = 'Я → А';
            badgeEl.classList.remove('hidden');
            iconWrap.className = 'text-indigo-600 transition-colors';
            iconWrap.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4"/>
                </svg>
            `;
        } else {
            headerBtn.classList.remove('text-indigo-700', 'bg-indigo-50/60');
            badgeEl.classList.add('hidden');
            iconWrap.className = 'text-slate-400 group-hover/sort:text-indigo-600 transition-colors';
            iconWrap.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"/>
                </svg>
            `;
        }
    }

    if (mobileBtn && mobileLabel) {
        if (order === 'asc') {
            mobileLabel.textContent = 'А → Я';
            mobileBtn.classList.add('border-indigo-300', 'bg-indigo-50', 'text-indigo-700');
        } else if (order === 'desc') {
            mobileLabel.textContent = 'Я → А';
            mobileBtn.classList.add('border-indigo-300', 'bg-indigo-50', 'text-indigo-700');
        } else {
            mobileLabel.textContent = 'По алфавиту';
            mobileBtn.classList.remove('border-indigo-300', 'bg-indigo-50', 'text-indigo-700');
        }
    }
}

function renderTable() {
    const tableBody = document.getElementById('tableBody');
    if (!tableBody) return;

    updateObjectSortUI();

    const activeCompany = getActiveCompany();
    const objects = activeCompany.objects;

    const totalObjects = objects.length;
    const totalTools = objects.reduce((sum, obj) => sum + obj.tools.length, 0);
    const emptyObjectsCount = objects.filter(obj => obj.tools.length === 0).length;

    const statObjectsEl = document.getElementById('statObjects');
    const statToolsEl = document.getElementById('statTools');
    const emptyBadgeEl = document.getElementById('emptyCountBadge');

    if (statObjectsEl) statObjectsEl.textContent = totalObjects;
    if (statToolsEl) statToolsEl.textContent = totalTools;
    if (emptyBadgeEl) emptyBadgeEl.textContent = `(${emptyObjectsCount})`;

    const query = (appState.searchQuery || '').trim().toLowerCase();

    const filteredObjects = objects.filter(obj => {
        if (appState.hideEmpty && obj.tools.length === 0) {
            return false;
        }
        if (!query) return true;

        const matchesObject =
            obj.name.toLowerCase().includes(query) ||
            (obj.note && obj.note.toLowerCase().includes(query));

        const matchesAnyTool = obj.tools.some(t =>
            t.name.toLowerCase().includes(query) ||
            (t.code && t.code.toLowerCase().includes(query))
        );

        return matchesObject || matchesAnyTool;
    });

    const sortOrder = appState.objectSortOrder || 'none';
    const pinBasesTop = Boolean(appState.pinBasesTop);

    const displayObjects = [...filteredObjects].sort((a, b) => {
        if (pinBasesTop) {
            const aBase = a.isBase ? 1 : 0;
            const bBase = b.isBase ? 1 : 0;
            if (aBase !== bBase) {
                return bBase - aBase;
            }
        }

        if (sortOrder === 'none') {
            return 0;
        }

        // Далее сортировка по алфавиту с учётом русского языка и чисел
        const cmp = String(a.name || '').localeCompare(String(b.name || ''), 'ru', {
            sensitivity: 'base',
            numeric: true
        });
        return sortOrder === 'asc' ? cmp : -cmp;
    });

    if (displayObjects.length === 0) {
        const emptyText = totalObjects === 0
            ? `В компании «${activeCompany.name}» пока нет объектов. Нажмите «Добавить объект», чтобы начать работу.`
            : query
                ? 'По вашему запросу ничего не найдено.'
                : 'Все объекты сейчас пустые. Отключите фильтр «Скрыть пустые», чтобы увидеть их.';

        tableBody.innerHTML = `
            <div class="px-6 py-12 text-center text-sm text-slate-400">
                ${escapeHtml(emptyText)}
            </div>
        `;
        return;
    }

    tableBody.innerHTML = displayObjects.map((obj, index) => {
        const isJustPromoted = obj.id === recentlyPromotedObjectId;
        const rowBgClass = isJustPromoted
            ? 'bg-sky-50/75 hover:bg-blue-100/85 row-just-promoted'
            : obj.isBase
                ? (index % 2 === 0
                    ? 'bg-sky-50/75 hover:bg-blue-100/85'
                    : 'bg-sky-100/55 hover:bg-blue-100/85')
                : (index % 2 === 0
                    ? 'bg-white hover:bg-blue-100/85'
                    : 'bg-slate-100/85 hover:bg-blue-100/85');

        const baseBadgeHtml = obj.isBase
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-100 text-sky-800 border border-sky-200/80">
                   <span class="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                   Основная база хранения
               </span>`
            : '';

        const toolsHtml = obj.tools.length === 0
            ? `<span class="self-center text-xs text-slate-400 italic py-1">На объекте пока нет инструментов</span>`
            : obj.tools.map(tool => {
                const isMatch = query && (
                    tool.name.toLowerCase().includes(query) ||
                    (tool.code && tool.code.toLowerCase().includes(query))
                );
                const isJustMoved = tool.id === recentlyMovedToolId;

                return `
                    <div
                        data-tool-id="${tool.id}"
                        data-object-id="${obj.id}"
                        onpointerdown="handleToolPointerDown(event, '${obj.id}', '${tool.id}')"
                        class="tool-badge group/badge flex flex-col justify-between gap-2 px-3.5 py-2.5 rounded-xl border ${isMatch ? 'border-indigo-400 bg-indigo-50/80 ring-2 ring-indigo-100' : 'border-slate-200/90 bg-white hover:border-indigo-300'} shadow-2xs cursor-grab active:cursor-grabbing min-w-[210px] max-w-[300px]"
                        title="Нажмите для просмотра или перетащите на другой объект"
                    >
                        <div class="space-y-1.5">
                            <div class="flex items-start justify-between gap-2.5">
                                <span class="text-sm font-semibold text-slate-800 leading-snug break-words">${escapeHtml(tool.name)}</span>
                                <svg class="w-4 h-4 text-slate-300 group-hover/badge:text-indigo-400 transition-colors shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M7 4a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm7-12a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/>
                                </svg>
                            </div>
                            ${formatInventoryChip(tool.code)
                                ? `<div>
                                       <span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">${escapeHtml(formatInventoryChip(tool.code))}</span>
                                   </div>`
                                : ''
                            }
                        </div>
                        <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                            <span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700">
                                ${escapeHtml(tool.qty || '1 шт')}
                            </span>
                            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-500 shrink-0 ${isJustMoved ? 'date-just-updated' : ''}">
                                <svg class="w-3 h-3 opacity-75 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                                </svg>
                                <span>${escapeHtml(tool.movedAt || '')}</span>
                            </span>
                        </div>
                    </div>
                `;
            }).join('');

        return `
            <div
                data-object-id="${obj.id}"
                class="object-row group grid grid-cols-1 md:grid-cols-12 ${rowBgClass}"
            >
                <!-- Левая колонка: Объект -->
                <div class="col-span-4 lg:col-span-3 2xl:col-span-2 px-5 sm:px-6 py-4 md:border-r border-slate-300 flex flex-col justify-between gap-2.5">
                    <div class="space-y-1.5">
                        <div class="flex items-start justify-between gap-2">
                            <h3 class="font-semibold text-slate-900 text-sm sm:text-base leading-snug break-words">
                                ${escapeHtml(obj.name)}
                            </h3>
                            <div class="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                                <button
                                    type="button"
                                    onclick="openEditObjectModal('${obj.id}')"
                                    class="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition cursor-pointer"
                                    title="Редактировать объект"
                                >
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/>
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    onclick="confirmDeleteObject('${obj.id}')"
                                    class="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg transition cursor-pointer"
                                    title="Удалить объект"
                                >
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                                    </svg>
                                </button>
                            </div>
                        </div>

                        ${baseBadgeHtml ? `<div>${baseBadgeHtml}</div>` : ''}
                        ${obj.note ? `<p class="text-xs text-slate-500 leading-relaxed">${escapeHtml(obj.note)}</p>` : ''}
                    </div>

                    <div class="flex items-center gap-2 pt-0.5">
                        <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-200/70 text-slate-600">
                            Позиций: ${obj.tools.length}
                        </span>
                    </div>
                </div>

                <!-- Правая колонка: Плашки инструментов -->
                <div class="col-span-8 lg:col-span-9 2xl:col-span-10 px-5 sm:px-6 py-4 flex flex-wrap items-stretch gap-2.5 min-h-[68px] relative">
                    ${toolsHtml}
                    <span class="self-center drop-hint pointer-events-none opacity-0 translate-y-1 transition-all duration-150 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-indigo-400 bg-indigo-100/80 text-indigo-700 text-xs font-medium">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3"/>
                        </svg>
                        Переместить сюда
                    </span>
                </div>
            </div>
        `;
    }).join('');
}
