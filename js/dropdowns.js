// ================= КАСТОМНЫЕ ВЫПАДАЮЩИЕ СПИСКИ =================

function populateObjectSelect(selectId, excludeObjectId = null, placeholderText = null) {
    const selectEl = document.getElementById(selectId);
    const btnEl = document.getElementById(`${selectId}Btn`);
    if (!selectEl || !btnEl) return;

    const available = getActiveObjects().filter(o => o.id !== excludeObjectId);

    if (available.length === 0) {
        selectEl.innerHTML = `<option value="">Нет доступных объектов</option>`;
        btnEl.disabled = true;
        syncCustomDropdownLabel(selectId);
        return;
    }

    btnEl.disabled = false;

    const placeholderOption = placeholderText
        ? `<option value="">${escapeHtml(placeholderText)}</option>`
        : '';

    selectEl.innerHTML = placeholderOption + available.map(obj => `
        <option value="${obj.id}" data-is-base="${obj.isBase ? '1' : '0'}">${escapeHtml(obj.name)}</option>
    `).join('');

    if (placeholderText) {
        selectEl.value = '';
    } else {
        selectEl.value = available[0].id;
    }

    syncCustomDropdownLabel(selectId);
}

function syncCustomDropdownLabel(selectId) {
    const selectEl = document.getElementById(selectId);
    const btnEl = document.getElementById(`${selectId}Btn`);
    if (!selectEl || !btnEl) return;

    const labelEl = btnEl.querySelector('.dropdown-label');
    const selectedOption = selectEl.options[selectEl.selectedIndex];
    if (!labelEl) return;

    if (!selectedOption || !selectedOption.value) {
        labelEl.textContent = selectedOption ? selectedOption.textContent : 'Выберите объект...';
        labelEl.classList.add('text-slate-400');
        return;
    }

    const obj = getActiveObjects().find(o => o.id === selectedOption.value);
    labelEl.classList.remove('text-slate-400');

    if (obj && obj.isBase) {
        labelEl.innerHTML = `
            <span class="inline-flex items-center gap-2 min-w-0">
                <span class="truncate text-slate-800">${escapeHtml(obj.name)}</span>
                <span class="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-100 text-sky-800">Основная база</span>
            </span>
        `;
    } else {
        labelEl.textContent = selectedOption.textContent;
    }
}

function toggleCustomDropdown(selectId) {
    const menuEl = document.getElementById('customDropdownMenu');
    const btnEl = document.getElementById(`${selectId}Btn`);
    const selectEl = document.getElementById(selectId);
    if (!menuEl || !btnEl || !selectEl || btnEl.disabled) return;

    if (activeDropdownSelectId === selectId && !menuEl.classList.contains('hidden')) {
        closeCustomDropdown();
        return;
    }

    closeCompanyDropdown();
    closeSettingsDropdown();
    activeDropdownSelectId = selectId;

    const selectableOptions = Array.from(selectEl.options).filter(opt => opt.value !== '');
    const currentVal = selectEl.value;

    menuEl.innerHTML = selectableOptions.map(opt => {
        const isSelected = opt.value === currentVal;
        const obj = getActiveObjects().find(o => o.id === opt.value);
        const isBase = obj ? Boolean(obj.isBase) : opt.dataset.isBase === '1';

        return `
            <button
                type="button"
                onclick="selectCustomDropdownOption('${selectId}', '${opt.value}')"
                class="w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition cursor-pointer ${isSelected ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-700 hover:bg-slate-50'}"
            >
                <span class="flex items-center gap-2 min-w-0">
                    <span class="truncate">${escapeHtml(opt.textContent)}</span>
                    ${isBase ? '<span class="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-100 text-sky-800">Основная база</span>' : ''}
                </span>
                ${isSelected ? '<svg class="w-4 h-4 text-indigo-600 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>' : ''}
            </button>
        `;
    }).join('');

    const rect = btnEl.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, Math.min(320, window.innerWidth - 32));
    const left = Math.max(16, Math.min(rect.left, window.innerWidth - menuWidth - 16));
    menuEl.style.width = `${menuWidth}px`;
    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${rect.bottom + 6}px`;

    menuEl.classList.remove('hidden', 'dropdown-enter');
    void menuEl.offsetWidth;
    menuEl.classList.add('dropdown-enter');

    const chevron = btnEl.querySelector('.dropdown-chevron');
    if (chevron) chevron.classList.add('rotate-180');
}

function selectCustomDropdownOption(selectId, value) {
    const selectEl = document.getElementById(selectId);
    if (selectEl) {
        selectEl.value = value;
        syncCustomDropdownLabel(selectId);
    }
    if (selectId === 'quickMoveSelect') {
        updateQuickMoveState();
    } else if (selectId === 'transferDeleteTargetSelect') {
        updateTransferDeleteState();
    }
    closeCustomDropdown();
}

function closeCustomDropdown() {
    const menuEl = document.getElementById('customDropdownMenu');
    if (menuEl) menuEl.classList.add('hidden');
    if (activeDropdownSelectId) {
        const prevBtn = document.getElementById(`${activeDropdownSelectId}Btn`);
        const chevron = prevBtn ? prevBtn.querySelector('.dropdown-chevron') : null;
        if (chevron) chevron.classList.remove('rotate-180');
        activeDropdownSelectId = null;
    }
}
