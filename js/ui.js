// ================= ПОИСК, ФИЛЬТРЫ И МОДАЛЬНЫЕ ОКНА =================

function handleSearch(value) {
    appState.searchQuery = value || '';
    const clearBtn = document.getElementById('clearSearchBtn');
    if (clearBtn) {
        if (appState.searchQuery.trim().length > 0) {
            clearBtn.classList.remove('hidden');
        } else {
            clearBtn.classList.add('hidden');
        }
    }
    renderTable();
}

function clearSearch() {
    const input = document.getElementById('searchInput');
    if (input) input.value = '';
    handleSearch('');
}

function toggleHideEmpty(checked) {
    appState.hideEmpty = Boolean(checked);
    saveState();
    renderTable();
}

const ALL_MODAL_IDS = [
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

let isPageScrollLocked = false;

function hasAnyOpenModal() {
    return ALL_MODAL_IDS.some(id => {
        const el = document.getElementById(id);
        return el && !el.classList.contains('hidden');
    });
}

function syncBodyScrollLock() {
    const shouldLock = hasAnyOpenModal();

    if (shouldLock && !isPageScrollLocked) {
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
        }
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
        isPageScrollLocked = true;
    } else if (!shouldLock && isPageScrollLocked) {
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
        isPageScrollLocked = false;
    }
}

function canElementScrollVertically(target) {
    let el = target instanceof Element ? target : null;
    while (el && el !== document.body && el !== document.documentElement) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) {
            return true;
        }
        el = el.parentElement;
    }
    return false;
}

function openModal(modalId) {
    closeCustomDropdown();
    closeCompanyDropdown();
    closeSettingsDropdown();

    if (modalId === 'toolModal') {
        const form = document.getElementById('toolForm');
        if (form) form.reset();
        const qtyInput = document.getElementById('toolQtyInput');
        if (qtyInput) qtyInput.value = '1 шт';
        populateObjectSelect('toolObjectSelect');
    } else if (modalId === 'excelModal') {
        resetExcelPreview();
        populateObjectSelect('excelObjectSelect');
    } else if (modalId === 'backlogModal') {
        renderBacklog();
    }

    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
    }
    syncBodyScrollLock();

    if (modalId === 'objectModal' && !document.getElementById('editObjectId').value) {
        setTimeout(() => {
            const nameInput = document.getElementById('objectNameInput');
            if (nameInput) nameInput.focus();
        }, 50);
    } else if (modalId === 'toolModal') {
        setTimeout(() => {
            const nameInput = document.getElementById('toolNameInput');
            if (nameInput) nameInput.focus();
        }, 50);
    }
}

function closeModal(modalId) {
    closeCustomDropdown();
    closeCompanyDropdown();
    closeSettingsDropdown();

    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
    }
    syncBodyScrollLock();

    if (modalId === 'objectModal') {
        const form = document.getElementById('objectForm');
        if (form) form.reset();
        const editId = document.getElementById('editObjectId');
        if (editId) editId.value = '';
        const title = document.getElementById('objectModalTitle');
        if (title) title.textContent = 'Новый объект';
        const isBaseInput = document.getElementById('objectIsBaseInput');
        if (isBaseInput) isBaseInput.checked = false;
    } else if (modalId === 'toolDetailModal') {
        activeDetailContext = null;
        setToolEditMode(false);
    } else if (modalId === 'moveQtyModal') {
        pendingMoveContext = null;
    } else if (modalId === 'transferBeforeDeleteModal') {
        pendingDeleteObjectId = null;
        toggleInlineCreateTargetObject(false);
    }
}

function openConfirm(title, message, onConfirm) {
    const titleEl = document.getElementById('confirmTitle');
    const msgEl = document.getElementById('confirmMessage');
    const actionBtn = document.getElementById('confirmActionBtn');
    if (!titleEl || !msgEl || !actionBtn) return;

    titleEl.textContent = title;
    msgEl.textContent = message;
    actionBtn.onclick = function () {
        closeModal('confirmModal');
        if (typeof onConfirm === 'function') {
            onConfirm();
        }
    };

    openModal('confirmModal');
}

function openResetConfirm() {
    openConfirm(
        'Сбросить к примеру?',
        'Все текущие компании, объекты и инструменты будут заменены на исходный демонстрационный набор.',
        () => {
            appState = getDefaultData();
            const hideToggle = document.getElementById('hideEmptyToggle');
            if (hideToggle) hideToggle.checked = false;
            clearSearch();
            saveState();
            renderCompanySwitcher();
            renderTable();
            showToast('Данные сброшены к демонстрационному примеру');
        }
    );
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    const isError = type === 'error';
    toast.className = `toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
        isError
            ? 'bg-rose-600 text-white border-rose-500'
            : 'bg-slate-900 text-white border-slate-800'
    }`;

    toast.innerHTML = `
        <span class="w-2 h-2 rounded-full shrink-0 ${isError ? 'bg-rose-200' : 'bg-emerald-400'}"></span>
        <span class="leading-snug">${escapeHtml(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
        setTimeout(() => {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 220);
    }, 3000);
}
