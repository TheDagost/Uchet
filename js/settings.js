// ================= НАСТРОЙКИ ТАБЛИЦЫ =================

function toggleSettingsDropdown(event) {
    if (event) event.stopPropagation();
    const menuEl = document.getElementById('settingsDropdownMenu');
    const btnEl = document.getElementById('settingsBtn');
    if (!menuEl || !btnEl) return;

    if (!menuEl.classList.contains('hidden')) {
        closeSettingsDropdown();
        return;
    }

    closeCompanyDropdown();
    closeCustomDropdown();

    const isChecked = Boolean(appState.pinBasesTop);

    menuEl.innerHTML = `
        <div class="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Настройки</span>
        </div>
        <div class="p-3">
            <label
                for="pinBasesTopCheckbox"
                class="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200/80 transition cursor-pointer select-none"
            >
                <input
                    type="checkbox"
                    id="pinBasesTopCheckbox"
                    ${isChecked ? 'checked' : ''}
                    onchange="togglePinBasesTop(this.checked)"
                    class="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                >
                <div class="min-w-0">
                    <span class="block text-sm font-medium text-slate-800 leading-snug">Закреплять «Основные базы» всегда сверху</span>
                    <span class="block text-xs text-slate-500 mt-0.5 leading-relaxed">Объекты со статусом «Основная база хранения» всегда отображаются в начале таблицы</span>
                </div>
            </label>
        </div>
    `;

    const rect = btnEl.getBoundingClientRect();
    const menuWidth = 320;
    const left = Math.max(16, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 16));
    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${rect.bottom + 8}px`;

    menuEl.classList.remove('hidden', 'dropdown-enter');
    void menuEl.offsetWidth;
    menuEl.classList.add('dropdown-enter');
}

function closeSettingsDropdown() {
    const menuEl = document.getElementById('settingsDropdownMenu');
    if (menuEl) menuEl.classList.add('hidden');
}

function togglePinBasesTop(checked) {
    appState.pinBasesTop = Boolean(checked);
    saveState();
    renderTable();
    showToast(
        appState.pinBasesTop
            ? '«Основные базы» закреплены сверху таблицы'
            : 'Закрепление «Основных баз» сверху отключено'
    );
}
