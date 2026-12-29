// ================= УПРАВЛЕНИЕ ИНСТРУМЕНТАМИ И КАРТОЧКА =================

function saveNewTool(event) {
    event.preventDefault();
    const name = document.getElementById('toolNameInput').value.trim();
    const rawQty = document.getElementById('toolQtyInput').value.trim();
    const parsedQty = parseQty(rawQty);
    const qty = rawQty ? formatQty(Math.max(0.01, parsedQty.num), parsedQty.unit) : '1 шт';
    const code = document.getElementById('toolCodeInput').value.trim();
    const targetObjectId = document.getElementById('toolObjectSelect').value;

    if (!name || !targetObjectId) {
        showToast('Выберите объект для размещения инструмента', 'error');
        return;
    }

    const targetObj = getActiveObjects().find(o => o.id === targetObjectId);
    if (!targetObj) return;

    const today = formatCurrentDate();
    const candidate = { name, code };
    const existing = targetObj.tools.find(t => isSameTool(t, candidate));

    if (existing) {
        const exParsed = parseQty(existing.qty);
        const newTotal = Math.round((exParsed.num + parsedQty.num) * 1000) / 1000;
        existing.qty = formatQty(newTotal, exParsed.unit || parsedQty.unit);
        existing.movedAt = today;
        if (!Array.isArray(existing.history)) existing.history = [];
        existing.history.unshift(`${today} — Добавлено +${qty} (итого ${existing.qty})`);
        recentlyMovedToolId = existing.id;
    } else {
        const newTool = {
            id: generateId('tool'),
            name,
            qty,
            code,
            movedAt: today,
            history: [`${today} — Добавлен на объект «${targetObj.name}» (${qty})`]
        };
        targetObj.tools.push(newTool);
        recentlyMovedToolId = newTool.id;
    }

    saveState();
    renderCompanySwitcher();
    renderTable();
    closeModal('toolModal');
    showToast(`Добавлено: «${name}» → ${targetObj.name}`);
}

function setToolEditMode(enabled) {
    isToolEditMode = Boolean(enabled);

    const nameInput = document.getElementById('editToolNameInput');
    const codeInput = document.getElementById('editToolCodeInput');
    const qtyInput = document.getElementById('editToolQtyInput');
    const decBtn = document.getElementById('editToolQtyDecBtn');
    const incBtn = document.getElementById('editToolQtyIncBtn');

    const toggleBtn = document.getElementById('toggleToolEditBtn');
    const saveBtn = document.getElementById('saveToolChangesBtn');
    const cancelBtn = document.getElementById('cancelToolEditBtn');

    nameInput.disabled = !isToolEditMode;
    codeInput.disabled = !isToolEditMode;
    qtyInput.disabled = !isToolEditMode;
    decBtn.disabled = !isToolEditMode;
    incBtn.disabled = !isToolEditMode;

    if (isToolEditMode) {
        toggleBtn.classList.add('hidden');
        saveBtn.classList.remove('hidden');
        cancelBtn.classList.remove('hidden');
        setTimeout(() => {
            nameInput.focus();
            nameInput.select();
        }, 30);
    } else {
        toggleBtn.classList.remove('hidden');
        saveBtn.classList.add('hidden');
        cancelBtn.classList.add('hidden');
    }
}

function toggleToolEditMode() {
    setToolEditMode(!isToolEditMode);
}

function cancelToolEdit() {
    if (!activeDetailContext) {
        setToolEditMode(false);
        return;
    }
    const obj = getActiveObjects().find(o => o.id === activeDetailContext.objectId);
    const tool = obj ? obj.tools.find(t => t.id === activeDetailContext.toolId) : null;
    if (tool) {
        document.getElementById('editToolNameInput').value = tool.name;
        document.getElementById('editToolCodeInput').value = tool.code || '';
        document.getElementById('editToolQtyInput').value = tool.qty || '1 шт';
    }
    setToolEditMode(false);
}

function adjustEditToolQty(delta) {
    if (!isToolEditMode) return;
    const inputEl = document.getElementById('editToolQtyInput');
    const parsed = parseQty(inputEl.value);
    const nextNum = Math.max(1, Math.round((parsed.num + delta) * 1000) / 1000);
    inputEl.value = formatQty(nextNum, parsed.unit);
}

function saveToolChanges(event) {
    event.preventDefault();
    if (!activeDetailContext) return;

    const obj = getActiveObjects().find(o => o.id === activeDetailContext.objectId);
    const tool = obj ? obj.tools.find(t => t.id === activeDetailContext.toolId) : null;
    if (!obj || !tool) return;

    const newName = document.getElementById('editToolNameInput').value.trim();
    const newCode = document.getElementById('editToolCodeInput').value.trim();
    const rawQty = document.getElementById('editToolQtyInput').value.trim();

    if (!newName) {
        showToast('Укажите название инструмента', 'error');
        return;
    }

    const parsed = parseQty(rawQty);
    if (!Number.isFinite(parsed.num) || parsed.num <= 0) {
        showToast('Количество должно быть больше 0', 'error');
        return;
    }

    const formattedNewQty = formatQty(parsed.num, parsed.unit);
    const today = formatCurrentDate();
    const changes = [];

    if (tool.name !== newName) changes.push(`название: «${newName}»`);
    if ((tool.code || '') !== newCode) changes.push(`инв. №: ${newCode || 'снят'}`);
    if ((tool.qty || '1 шт') !== formattedNewQty) changes.push(`кол-во: ${formattedNewQty}`);

    tool.name = newName;
    tool.code = newCode;
    tool.qty = formattedNewQty;

    if (changes.length > 0) {
        if (!Array.isArray(tool.history)) tool.history = [];
        tool.history.unshift(`${today} — Изменены параметры (${changes.join(', ')})`);
    }

    document.getElementById('detailToolName').textContent = tool.name;
    document.getElementById('editToolQtyInput').value = tool.qty;
    document.getElementById('quickMoveQtyInput').value = tool.qty;
    renderToolHistory(tool);

    setToolEditMode(false);
    saveState();
    renderTable();
    showToast('Изменения сохранены');
}

function openToolDetail(objectId, toolId) {
    const obj = getActiveObjects().find(o => o.id === objectId);
    const tool = obj ? obj.tools.find(t => t.id === toolId) : null;
    if (!obj || !tool) return;

    activeDetailContext = { objectId, toolId };
    setToolEditMode(false);

    document.getElementById('detailToolName').textContent = tool.name;
    document.getElementById('detailToolDate').textContent = `Дата: ${tool.movedAt || formatCurrentDate()}`;

    document.getElementById('editToolNameInput').value = tool.name;
    document.getElementById('editToolCodeInput').value = tool.code || '';
    document.getElementById('editToolQtyInput').value = tool.qty || '1 шт';

    document.getElementById('detailToolLocationName').textContent = obj.name;
    const baseBadgeEl = document.getElementById('detailToolBaseBadge');
    if (obj.isBase) {
        baseBadgeEl.classList.remove('hidden');
    } else {
        baseBadgeEl.classList.add('hidden');
    }

    populateObjectSelect('quickMoveSelect', objectId, 'Выберите объект...');
    const parsed = parseQty(tool.qty);
    document.getElementById('quickMoveQtyInput').value = formatQty(parsed.num, parsed.unit);
    updateQuickMoveState();

    renderToolHistory(tool);
    openModal('toolDetailModal');
}

function renderToolHistory(tool) {
    const historyEl = document.getElementById('detailToolHistory');
    if (!historyEl) return;

    const items = Array.isArray(tool.history) && tool.history.length > 0
        ? tool.history
        : ['Записей о перемещении пока нет'];

    historyEl.innerHTML = items.map(entry => `
        <div class="flex items-start gap-2 py-1 border-b border-slate-200/60 last:border-b-0">
            <span class="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0"></span>
            <span class="leading-relaxed">${escapeHtml(entry)}</span>
        </div>
    `).join('');
}

function updateQuickMoveState() {
    const selectEl = document.getElementById('quickMoveSelect');
    const submitBtn = document.getElementById('quickMoveSubmitBtn');
    const cancelBtn = document.getElementById('quickMoveCancelBtn');
    if (!selectEl || !submitBtn || !cancelBtn) return;

    const hasTarget = Boolean(selectEl.value);
    submitBtn.disabled = !hasTarget;
    if (hasTarget) {
        cancelBtn.classList.remove('hidden');
    } else {
        cancelBtn.classList.add('hidden');
    }
}

function resetQuickMoveSelection() {
    const selectEl = document.getElementById('quickMoveSelect');
    if (selectEl) {
        selectEl.value = '';
        syncCustomDropdownLabel('quickMoveSelect');
    }

    if (activeDetailContext) {
        const obj = getActiveObjects().find(o => o.id === activeDetailContext.objectId);
        const tool = obj ? obj.tools.find(t => t.id === activeDetailContext.toolId) : null;
        if (tool) {
            const parsed = parseQty(tool.qty);
            document.getElementById('quickMoveQtyInput').value = formatQty(parsed.num, parsed.unit);
        }
    }

    updateQuickMoveState();
}

function adjustQuickMoveQty(delta) {
    if (!activeDetailContext) return;
    const obj = getActiveObjects().find(o => o.id === activeDetailContext.objectId);
    const tool = obj ? obj.tools.find(t => t.id === activeDetailContext.toolId) : null;
    if (!tool) return;

    const maxParsed = parseQty(tool.qty);
    const inputEl = document.getElementById('quickMoveQtyInput');
    const curParsed = parseQty(inputEl.value);
    const nextNum = Math.min(maxParsed.num, Math.max(1, Math.round((curParsed.num + delta) * 1000) / 1000));
    inputEl.value = formatQty(nextNum, maxParsed.unit);
}

function executeQuickMove() {
    if (!activeDetailContext) return;
    const targetObjectId = document.getElementById('quickMoveSelect').value;
    if (!targetObjectId) {
        showToast('Выберите объект для перемещения', 'error');
        return;
    }

    const obj = getActiveObjects().find(o => o.id === activeDetailContext.objectId);
    const tool = obj ? obj.tools.find(t => t.id === activeDetailContext.toolId) : null;
    if (!obj || !tool) return;

    const maxParsed = parseQty(tool.qty);
    const rawInput = document.getElementById('quickMoveQtyInput').value.trim();
    const parsedInput = parseQty(rawInput);

    if (!Number.isFinite(parsedInput.num) || parsedInput.num <= 0) {
        showToast('Укажите корректное количество больше 0', 'error');
        return;
    }
    if (parsedInput.num > maxParsed.num) {
        showToast(`Доступно только ${formatQty(maxParsed.num, maxParsed.unit)}`, 'error');
        return;
    }

    const sourceId = activeDetailContext.objectId;
    const toolId = activeDetailContext.toolId;
    closeModal('toolDetailModal');
    executeToolMove(sourceId, toolId, targetObjectId, parsedInput.num);
}

function deleteCurrentTool() {
    if (!activeDetailContext) return;
    const obj = getActiveObjects().find(o => o.id === activeDetailContext.objectId);
    const tool = obj ? obj.tools.find(t => t.id === activeDetailContext.toolId) : null;
    if (!obj || !tool) return;

    const sourceId = obj.id;
    const toolId = tool.id;
    const toolName = tool.name;

    closeModal('toolDetailModal');
    openConfirm(
        'Удалить инструмент?',
        `Удалить «${toolName}» с объекта «${obj.name}»?`,
        () => {
            const targetObject = getActiveObjects().find(o => o.id === sourceId);
            if (targetObject) {
                targetObject.tools = targetObject.tools.filter(t => t.id !== toolId);
                saveState();
                renderCompanySwitcher();
                renderTable();
                showToast(`Инструмент «${toolName}» удалён`);
            }
        }
    );
}
