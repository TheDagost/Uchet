// ================= УПРАВЛЕНИЕ ОБЪЕКТАМИ =================

function openEditObjectModal(objectId) {
    const obj = getActiveObjects().find(o => o.id === objectId);
    if (!obj) return;

    document.getElementById('objectModalTitle').textContent = 'Редактировать объект';
    document.getElementById('editObjectId').value = obj.id;
    document.getElementById('objectNameInput').value = obj.name;
    document.getElementById('objectNoteInput').value = obj.note || '';
    document.getElementById('objectIsBaseInput').checked = Boolean(obj.isBase);

    openModal('objectModal');
    setTimeout(() => document.getElementById('objectNameInput').focus(), 50);
}

function saveObject(event) {
    event.preventDefault();
    const id = document.getElementById('editObjectId').value;
    const name = document.getElementById('objectNameInput').value.trim();
    const note = document.getElementById('objectNoteInput').value.trim();
    const isBase = document.getElementById('objectIsBaseInput').checked;

    if (!name) return;

    const objects = getActiveObjects();

    if (id) {
        const existing = objects.find(o => o.id === id);
        if (existing) {
            const wasBase = Boolean(existing.isBase);
            existing.name = name;
            existing.note = note;
            existing.isBase = isBase;
            if (!wasBase && isBase && appState.pinBasesTop) {
                recentlyPromotedObjectId = existing.id;
                if (recentlyPromotedTimer) clearTimeout(recentlyPromotedTimer);
                recentlyPromotedTimer = setTimeout(() => {
                    const promotedId = recentlyPromotedObjectId;
                    recentlyPromotedObjectId = null;
                    recentlyPromotedTimer = null;
                    if (promotedId) {
                        const rowEl = document.querySelector(`.object-row[data-object-id="${promotedId}"]`);
                        if (rowEl) {
                            rowEl.classList.remove('row-just-promoted');
                        }
                    }
                }, 2450);
                showToast(`Объект «${name}» стал основной базой и поднят наверх`);
            } else {
                showToast(`Объект «${name}» обновлён`);
            }
        }
    } else {
        objects.push({
            id: generateId('obj'),
            name,
            note,
            isBase,
            tools: []
        });
        showToast(`Добавлен объект «${name}»`);
    }

    saveState();
    renderCompanySwitcher();
    renderTable();
    if (recentlyPromotedObjectId) {
        const promotedRow = document.querySelector(`.object-row[data-object-id="${recentlyPromotedObjectId}"]`);
        if (promotedRow) {
            promotedRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }
    closeModal('objectModal');
}

function confirmDeleteObject(objectId) {
    const objects = getActiveObjects();
    const obj = objects.find(o => o.id === objectId);
    if (!obj) return;

    if (!Array.isArray(obj.tools) || obj.tools.length === 0) {
        openConfirm(
            'Удалить объект?',
            `Вы действительно хотите удалить объект «${obj.name}»?`,
            () => {
                const company = getActiveCompany();
                company.objects = company.objects.filter(o => o.id !== objectId);
                saveState();
                renderCompanySwitcher();
                renderTable();
                showToast(`Объект «${obj.name}» удалён`);
            }
        );
        return;
    }

    openTransferBeforeDeleteModal(objectId);
}

function openTransferBeforeDeleteModal(objectId) {
    const objects = getActiveObjects();
    const obj = objects.find(o => o.id === objectId);
    if (!obj) return;

    pendingDeleteObjectId = obj.id;

    document.getElementById('transferDeleteSubtitle').textContent = `Объект «${obj.name}» • перемещение инструментов`;
    document.getElementById('transferDeleteSourceName').textContent = `«${obj.name}»`;
    document.getElementById('transferDeleteToolsCount').textContent = `${obj.tools.length} поз.`;

    const listEl = document.getElementById('transferDeleteToolsList');
    listEl.innerHTML = obj.tools.map(tool => {
        const invChip = formatInventoryChip(tool.code);
        return `
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div class="min-w-0 flex items-center gap-2">
                    <span class="text-xs sm:text-sm font-medium text-slate-800 truncate">${escapeHtml(tool.name)}</span>
                    ${invChip ? `<span class="shrink-0 px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-200/75 text-slate-600">${escapeHtml(invChip)}</span>` : ''}
                </div>
                <span class="shrink-0 px-2 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700">
                    ${escapeHtml(tool.qty || '1 шт')}
                </span>
            </div>
        `;
    }).join('');

    const otherObjects = objects.filter(o => o.id !== obj.id);
    populateObjectSelect('transferDeleteTargetSelect', obj.id, 'Выберите объект-получатель...');

    const noTargetsHint = document.getElementById('transferDeleteNoTargetsHint');
    if (otherObjects.length === 0) {
        noTargetsHint.classList.remove('hidden');
        toggleInlineCreateTargetObject(true, false);
    } else {
        noTargetsHint.classList.add('hidden');
        toggleInlineCreateTargetObject(false);
    }

    updateTransferDeleteState();
    openModal('transferBeforeDeleteModal');

    if (otherObjects.length === 0) {
        setTimeout(() => {
            const nameInput = document.getElementById('transferNewObjectNameInput');
            if (nameInput) nameInput.focus();
        }, 50);
    }
}

function toggleInlineCreateTargetObject(show, shouldFocus = true) {
    const box = document.getElementById('inlineCreateTargetBox');
    const toggleBtn = document.getElementById('toggleInlineTargetCreateBtn');
    const cancelBtn = document.getElementById('cancelInlineTargetCreateBtn');
    if (!box) return;

    const objects = getActiveObjects();
    const hasOtherTargets = objects.some(o => o.id !== pendingDeleteObjectId);

    if (show) {
        box.classList.remove('hidden');
        if (toggleBtn) toggleBtn.classList.add('hidden');
        if (cancelBtn) {
            if (hasOtherTargets) {
                cancelBtn.classList.remove('hidden');
            } else {
                cancelBtn.classList.add('hidden');
            }
        }
        if (shouldFocus) {
            setTimeout(() => {
                const nameInput = document.getElementById('transferNewObjectNameInput');
                if (nameInput) nameInput.focus();
            }, 30);
        }
    } else {
        box.classList.add('hidden');
        if (toggleBtn) toggleBtn.classList.remove('hidden');
        const nameInput = document.getElementById('transferNewObjectNameInput');
        const noteInput = document.getElementById('transferNewObjectNoteInput');
        const baseInput = document.getElementById('transferNewObjectBaseInput');
        if (nameInput) nameInput.value = '';
        if (noteInput) noteInput.value = '';
        if (baseInput) baseInput.checked = false;
    }
}

function createAndSelectTransferTargetObject() {
    if (!pendingDeleteObjectId) return;
    const nameInput = document.getElementById('transferNewObjectNameInput');
    const noteInput = document.getElementById('transferNewObjectNoteInput');
    const baseInput = document.getElementById('transferNewObjectBaseInput');

    const name = nameInput ? nameInput.value.trim() : '';
    const note = noteInput ? noteInput.value.trim() : '';
    const isBase = baseInput ? Boolean(baseInput.checked) : false;

    if (!name) {
        showToast('Укажите название нового объекта', 'error');
        if (nameInput) nameInput.focus();
        return;
    }

    const objects = getActiveObjects();
    const newObj = {
        id: generateId('obj'),
        name,
        note,
        isBase,
        tools: []
    };
    objects.push(newObj);

    saveState();
    renderCompanySwitcher();
    renderTable();

    const noTargetsHint = document.getElementById('transferDeleteNoTargetsHint');
    if (noTargetsHint) noTargetsHint.classList.add('hidden');

    populateObjectSelect('transferDeleteTargetSelect', pendingDeleteObjectId, 'Выберите объект-получатель...');
    const selectEl = document.getElementById('transferDeleteTargetSelect');
    if (selectEl) {
        selectEl.value = newObj.id;
        syncCustomDropdownLabel('transferDeleteTargetSelect');
    }

    toggleInlineCreateTargetObject(false);
    updateTransferDeleteState();
    showToast(`Создан объект «${name}»`);
}

function updateTransferDeleteState() {
    const selectEl = document.getElementById('transferDeleteTargetSelect');
    const confirmBtn = document.getElementById('confirmTransferDeleteBtn');
    const mergeHintEl = document.getElementById('transferDeleteMergeHint');
    const mergeHintTextEl = document.getElementById('transferDeleteMergeHintText');
    if (!selectEl || !confirmBtn) return;

    const targetId = selectEl.value;
    const objects = getActiveObjects();
    const sourceObj = objects.find(o => o.id === pendingDeleteObjectId);
    const targetObj = objects.find(o => o.id === targetId);

    const isValid = Boolean(sourceObj && targetObj && sourceObj.id !== targetObj.id);
    confirmBtn.disabled = !isValid;

    if (mergeHintEl && mergeHintTextEl) {
        if (isValid) {
            const matchingCount = sourceObj.tools.filter(srcTool =>
                targetObj.tools.some(tgtTool => isSameTool(tgtTool, srcTool))
            ).length;

            if (matchingCount > 0) {
                mergeHintTextEl.textContent = `На объекте «${targetObj.name}» уже есть совпадающие позиции (${matchingCount} поз.) — их количество будет автоматически объединено.`;
                mergeHintEl.classList.remove('hidden');
            } else {
                mergeHintEl.classList.add('hidden');
            }
        } else {
            mergeHintEl.classList.add('hidden');
        }
    }
}

function executeTransferAndDeleteObject() {
    if (!pendingDeleteObjectId) return;

    const selectEl = document.getElementById('transferDeleteTargetSelect');
    const targetObjectId = selectEl ? selectEl.value : '';
    if (!targetObjectId) {
        showToast('Выберите объект для переноса инструментов', 'error');
        return;
    }

    const company = getActiveCompany();
    const objects = company.objects;
    const sourceObj = objects.find(o => o.id === pendingDeleteObjectId);
    const targetObj = objects.find(o => o.id === targetObjectId);

    if (!sourceObj || !targetObj || sourceObj.id === targetObj.id) {
        showToast('Некорректный объект-получатель', 'error');
        return;
    }

    const today = formatCurrentDate();
    const movedCount = sourceObj.tools.length;
    let lastHighlightedToolId = null;

    sourceObj.tools.forEach(tool => {
        const parsed = parseQty(tool.qty);
        const movedQtyStr = formatQty(parsed.num, parsed.unit);
        const existingTargetTool = targetObj.tools.find(t => isSameTool(t, tool));

        if (existingTargetTool) {
            const targetParsed = parseQty(existingTargetTool.qty);
            const newTotal = Math.round((targetParsed.num + parsed.num) * 1000) / 1000;
            existingTargetTool.qty = formatQty(newTotal, targetParsed.unit || parsed.unit);
            existingTargetTool.movedAt = today;
            if (!Array.isArray(existingTargetTool.history)) existingTargetTool.history = [];
            existingTargetTool.history.unshift(`${today} — Поступило +${movedQtyStr} с «${sourceObj.name}» при удалении объекта (итого ${existingTargetTool.qty})`);
            lastHighlightedToolId = existingTargetTool.id;
        } else {
            const baseHistory = Array.isArray(tool.history) ? [...tool.history] : [];
            baseHistory.unshift(`${today} — Перемещён с «${sourceObj.name}» на «${targetObj.name}» при удалении объекта (${movedQtyStr})`);
            const movedTool = {
                id: tool.id || generateId('tool'),
                name: tool.name,
                qty: movedQtyStr,
                code: tool.code || '',
                movedAt: today,
                history: baseHistory
            };
            targetObj.tools.push(movedTool);
            lastHighlightedToolId = movedTool.id;
        }
    });

    const deletedObjectName = sourceObj.name;
    const targetObjectName = targetObj.name;
    company.objects = company.objects.filter(o => o.id !== sourceObj.id);

    recentlyMovedToolId = lastHighlightedToolId;
    if (recentlyMovedTimer) clearTimeout(recentlyMovedTimer);
    recentlyMovedTimer = setTimeout(() => {
        recentlyMovedToolId = null;
    }, 2300);

    saveState();
    renderCompanySwitcher();
    renderTable();
    closeModal('transferBeforeDeleteModal');
    showToast(`Инструменты (${movedCount} поз.) перенесены на «${targetObjectName}», объект «${deletedObjectName}» удалён`);
}
