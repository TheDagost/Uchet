// ================= ПЕРЕМЕЩЕНИЕ ИНСТРУМЕНТА И ВЫБОР КОЛИЧЕСТВА =================

function initiateToolMove(sourceObjectId, toolId, targetObjectId) {
    if (sourceObjectId === targetObjectId) return;

    const objects = getActiveObjects();
    const sourceObj = objects.find(o => o.id === sourceObjectId);
    const targetObj = objects.find(o => o.id === targetObjectId);
    if (!sourceObj || !targetObj) return;

    const tool = sourceObj.tools.find(t => t.id === toolId);
    if (!tool) return;

    const parsed = parseQty(tool.qty);
    if (parsed.num <= 1) {
        executeToolMove(sourceObjectId, toolId, targetObjectId, parsed.num);
        return;
    }

    pendingMoveContext = {
        sourceObjectId,
        toolId,
        targetObjectId,
        maxNum: parsed.num,
        unit: parsed.unit
    };

    document.getElementById('moveQtyToolName').textContent = tool.name;
    document.getElementById('moveQtyTargetName').textContent = targetObj.name;
    document.getElementById('moveQtyAvailable').textContent = `Доступно: ${formatQty(parsed.num, parsed.unit)}`;
    document.getElementById('moveQtyUnit').textContent = parsed.unit;

    const inputEl = document.getElementById('moveQtyInput');
    inputEl.max = parsed.num;
    inputEl.value = parsed.num;

    const existingTargetTool = targetObj.tools.find(t => isSameTool(t, tool));
    const mergeHintEl = document.getElementById('moveQtyMergeHint');
    const mergeHintTextEl = document.getElementById('moveQtyMergeHintText');
    if (existingTargetTool) {
        mergeHintTextEl.textContent = `На объекте «${targetObj.name}» уже есть эта позиция (${existingTargetTool.qty}). Количество будет автоматически объединено.`;
        mergeHintEl.classList.remove('hidden');
    } else {
        mergeHintEl.classList.add('hidden');
    }

    openModal('moveQtyModal');
    setTimeout(() => {
        inputEl.focus();
        inputEl.select();
    }, 50);
}

function adjustMoveQty(delta) {
    if (!pendingMoveContext) return;
    const inputEl = document.getElementById('moveQtyInput');
    const current = parseFloat(String(inputEl.value).replace(',', '.'));
    const base = Number.isFinite(current) ? current : 1;
    const next = Math.min(pendingMoveContext.maxNum, Math.max(1, Math.round((base + delta) * 1000) / 1000));
    inputEl.value = next;
}

function moveAllPendingQty() {
    if (!pendingMoveContext) return;
    const ctx = pendingMoveContext;
    closeModal('moveQtyModal');
    executeToolMove(ctx.sourceObjectId, ctx.toolId, ctx.targetObjectId, ctx.maxNum);
}

function confirmMoveQty(event) {
    event.preventDefault();
    if (!pendingMoveContext) return;

    const inputEl = document.getElementById('moveQtyInput');
    const rawVal = parseFloat(String(inputEl.value).replace(',', '.'));
    if (!Number.isFinite(rawVal) || rawVal <= 0) {
        showToast('Укажите корректное количество больше 0', 'error');
        return;
    }
    if (rawVal > pendingMoveContext.maxNum) {
        showToast(`Нельзя переместить больше ${formatQty(pendingMoveContext.maxNum, pendingMoveContext.unit)}`, 'error');
        return;
    }

    const ctx = pendingMoveContext;
    closeModal('moveQtyModal');
    executeToolMove(ctx.sourceObjectId, ctx.toolId, ctx.targetObjectId, rawVal);
}

function executeToolMove(sourceObjectId, toolId, targetObjectId, moveAmount) {
    if (sourceObjectId === targetObjectId) return;

    const objects = getActiveObjects();
    const sourceObj = objects.find(o => o.id === sourceObjectId);
    const targetObj = objects.find(o => o.id === targetObjectId);
    if (!sourceObj || !targetObj) return;

    const toolIndex = sourceObj.tools.findIndex(t => t.id === toolId);
    if (toolIndex === -1) return;

    const tool = sourceObj.tools[toolIndex];
    const parsed = parseQty(tool.qty);
    const amount = Math.min(parsed.num, Math.max(0.001, Number(moveAmount) || parsed.num));
    const remaining = Math.round((parsed.num - amount) * 1000) / 1000;
    const today = formatCurrentDate();
    const movedQtyStr = formatQty(amount, parsed.unit);

    if (remaining <= 0) {
        sourceObj.tools.splice(toolIndex, 1);
    } else {
        tool.qty = formatQty(remaining, parsed.unit);
        if (!Array.isArray(tool.history)) tool.history = [];
        tool.history.unshift(`${today} — Передано ${movedQtyStr} на «${targetObj.name}» (осталось ${tool.qty})`);
    }

    const existingTargetTool = targetObj.tools.find(t => isSameTool(t, tool));
    let highlightedToolId = null;

    if (existingTargetTool) {
        const targetParsed = parseQty(existingTargetTool.qty);
        const newTotal = Math.round((targetParsed.num + amount) * 1000) / 1000;
        existingTargetTool.qty = formatQty(newTotal, targetParsed.unit || parsed.unit);
        existingTargetTool.movedAt = today;
        if (!Array.isArray(existingTargetTool.history)) existingTargetTool.history = [];
        existingTargetTool.history.unshift(`${today} — Поступило +${movedQtyStr} с «${sourceObj.name}» (итого ${existingTargetTool.qty})`);
        highlightedToolId = existingTargetTool.id;
    } else {
        const baseHistory = Array.isArray(tool.history) ? [...tool.history] : [];
        if (remaining > 0 && baseHistory.length > 0) {
            baseHistory.shift();
        }
        baseHistory.unshift(`${today} — Перемещён с «${sourceObj.name}» на «${targetObj.name}» (${movedQtyStr})`);

        const newTool = {
            id: remaining <= 0 ? tool.id : generateId('tool'),
            name: tool.name,
            qty: movedQtyStr,
            code: tool.code || '',
            movedAt: today,
            history: baseHistory
        };
        targetObj.tools.push(newTool);
        highlightedToolId = newTool.id;
    }

    recentlyMovedToolId = highlightedToolId;
    if (recentlyMovedTimer) clearTimeout(recentlyMovedTimer);
    recentlyMovedTimer = setTimeout(() => {
        recentlyMovedToolId = null;
    }, 2300);

    saveState();
    renderCompanySwitcher();
    renderTable();
    showToast(`«${tool.name}» (${movedQtyStr}) → ${targetObj.name}`);
}
