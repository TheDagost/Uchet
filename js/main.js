// ================= ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ И ИНИЦИАЛИЗАЦИЯ =================

document.addEventListener('click', function (event) {
    const customMenu = document.getElementById('customDropdownMenu');
    if (customMenu && !customMenu.classList.contains('hidden')) {
        const activeBtn = activeDropdownSelectId
            ? document.getElementById(`${activeDropdownSelectId}Btn`)
            : null;
        if (!customMenu.contains(event.target) && (!activeBtn || !activeBtn.contains(event.target))) {
            closeCustomDropdown();
        }
    }

    const companyMenu = document.getElementById('companyDropdownMenu');
    const companyBtn = document.getElementById('companySwitcherBtn');
    if (companyMenu && !companyMenu.classList.contains('hidden')) {
        if (!companyMenu.contains(event.target) && (!companyBtn || !companyBtn.contains(event.target))) {
            closeCompanyDropdown();
        }
    }

    const settingsMenu = document.getElementById('settingsDropdownMenu');
    const settingsBtn = document.getElementById('settingsBtn');
    if (settingsMenu && !settingsMenu.classList.contains('hidden')) {
        if (!settingsMenu.contains(event.target) && (!settingsBtn || !settingsBtn.contains(event.target))) {
            closeSettingsDropdown();
        }
    }

    // Закрытие модального окна по клику на затемнённый фон
    const modalIds = [
        'objectModal',
        'toolModal',
        'excelModal',
        'toolDetailModal',
        'confirmModal',
        'moveQtyModal',
        'backlogModal',
        'companyModal',
        'transferBeforeDeleteModal'
    ];
    modalIds.forEach(id => {
        const modalEl = document.getElementById(id);
        if (modalEl && !modalEl.classList.contains('hidden') && event.target === modalEl) {
            closeModal(id);
        }
    });
});

document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
        closeCustomDropdown();
        closeCompanyDropdown();
        closeSettingsDropdown();

        const modalIds = [
            'confirmModal',
            'moveQtyModal',
            'toolDetailModal',
            'excelModal',
            'toolModal',
            'objectModal',
            'backlogModal',
            'companyModal',
            'transferBeforeDeleteModal'
        ];
        for (const id of modalIds) {
            const el = document.getElementById(id);
            if (el && !el.classList.contains('hidden')) {
                closeModal(id);
                break;
            }
        }
    }
});

window.addEventListener('scroll', function () {
    closeCustomDropdown();
    closeCompanyDropdown();
    closeSettingsDropdown();
}, true);

document.addEventListener('wheel', function (event) {
    if (!isPageScrollLocked) return;
    if (!canElementScrollVertically(event.target) && event.cancelable) {
        event.preventDefault();
    }
}, { passive: false });

document.addEventListener('touchmove', function (event) {
    if (!isPageScrollLocked) return;
    if (!canElementScrollVertically(event.target) && event.cancelable) {
        event.preventDefault();
    }
}, { passive: false });

document.addEventListener('DOMContentLoaded', function () {
    loadState();
    loadBacklog();
    renderCompanySwitcher();
    renderTable();
});
