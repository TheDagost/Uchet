// ================= КАСТОМНОЕ ПЕРЕТАСКИВАНИЕ БЕЗ ЗАДЕРЖКИ + АВТОСКРОЛЛ =================

function handleToolPointerDown(event, sourceObjectId, toolId) {
    if (event.button !== undefined && event.button !== 0) return;

    const badgeEl = event.currentTarget;
    if (!badgeEl) return;

    const rect = badgeEl.getBoundingClientRect();
    pointerClientX = event.clientX;
    pointerClientY = event.clientY;

    pointerDragState = {
        sourceObjectId,
        toolId,
        badgeEl,
        startX: event.clientX,
        startY: event.clientY,
        offsetX: event.clientX - rect.left,
        offsetY: event.clientY - rect.top,
        width: rect.width,
        isDragging: false,
        ghostEl: null,
        hoveredRowEl: null
    };

    document.addEventListener('pointermove', handleGlobalPointerMove);
    document.addEventListener('pointerup', handleGlobalPointerUp);
    document.addEventListener('pointercancel', cleanupToolDragState);
    window.addEventListener('wheel', handleGlobalWheelWhileDragging, { passive: true });
}

function startVisualDrag(state) {
    state.isDragging = true;
    document.body.classList.add('is-dragging-tool');
    state.badgeEl.classList.add('dragging');

    const ghost = state.badgeEl.cloneNode(true);
    ghost.id = 'dragGhost';
    ghost.classList.remove('tool-badge', 'dragging');
    ghost.style.width = `${state.width}px`;
    ghost.style.transform = `translate3d(${pointerClientX - state.offsetX}px, ${pointerClientY - state.offsetY}px, 0)`;

    document.body.appendChild(ghost);
    state.ghostEl = ghost;

    startAutoScrollLoop();
}

function handleGlobalPointerMove(event) {
    if (!pointerDragState) return;

    pointerClientX = event.clientX;
    pointerClientY = event.clientY;

    if (!pointerDragState.isDragging) {
        const dx = event.clientX - pointerDragState.startX;
        const dy = event.clientY - pointerDragState.startY;
        if (Math.hypot(dx, dy) < 5) return;
        startVisualDrag(pointerDragState);
    }

    if (pointerDragState.ghostEl) {
        const x = pointerClientX - pointerDragState.offsetX;
        const y = pointerClientY - pointerDragState.offsetY;
        pointerDragState.ghostEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }

    scheduleHoveredRowUpdate();
}

function handleGlobalWheelWhileDragging() {
    if (!pointerDragState || !pointerDragState.isDragging) return;
    scheduleHoveredRowUpdate();
}

function scheduleHoveredRowUpdate() {
    if (hoverCheckRafId) return;
    hoverCheckRafId = requestAnimationFrame(() => {
        hoverCheckRafId = null;
        updateHoveredObjectRow();
    });
}

function updateHoveredObjectRow() {
    if (!pointerDragState || !pointerDragState.isDragging) return;

    const elUnderPointer = document.elementFromPoint(pointerClientX, pointerClientY);
    const rowEl = elUnderPointer ? elUnderPointer.closest('.object-row') : null;

    if (pointerDragState.hoveredRowEl && pointerDragState.hoveredRowEl !== rowEl) {
        pointerDragState.hoveredRowEl.classList.remove('drag-over');
        pointerDragState.hoveredRowEl = null;
    }

    if (rowEl) {
        const targetObjectId = rowEl.getAttribute('data-object-id');
        if (targetObjectId && targetObjectId !== pointerDragState.sourceObjectId) {
            rowEl.classList.add('drag-over');
            pointerDragState.hoveredRowEl = rowEl;
        }
    }
}

function startAutoScrollLoop() {
    if (autoScrollRafId) return;

    const step = () => {
        if (!pointerDragState || !pointerDragState.isDragging) {
            autoScrollRafId = null;
            return;
        }

        const edgeZone = 95;
        const maxSpeed = 16;
        const vh = window.innerHeight;
        let scrollDelta = 0;

        if (pointerClientY < edgeZone) {
            const ratio = Math.max(0, (edgeZone - pointerClientY) / edgeZone);
            scrollDelta = -Math.ceil(ratio * maxSpeed);
        } else if (pointerClientY > vh - edgeZone) {
            const ratio = Math.max(0, (pointerClientY - (vh - edgeZone)) / edgeZone);
            scrollDelta = Math.ceil(ratio * maxSpeed);
        }

        if (scrollDelta !== 0) {
            window.scrollBy(0, scrollDelta);
            updateHoveredObjectRow();
        }

        autoScrollRafId = requestAnimationFrame(step);
    };

    autoScrollRafId = requestAnimationFrame(step);
}

function handleGlobalPointerUp() {
    if (!pointerDragState) return;

    const state = pointerDragState;
    const wasDragging = state.isDragging;
    const sourceObjectId = state.sourceObjectId;
    const toolId = state.toolId;

    let targetObjectId = null;
    if (wasDragging) {
        updateHoveredObjectRow();
        if (state.hoveredRowEl) {
            targetObjectId = state.hoveredRowEl.getAttribute('data-object-id');
        }
    }

    cleanupToolDragState();

    if (!wasDragging) {
        openToolDetail(sourceObjectId, toolId);
    } else if (targetObjectId && targetObjectId !== sourceObjectId) {
        initiateToolMove(sourceObjectId, toolId, targetObjectId);
    }
}

function cleanupToolDragState() {
    if (autoScrollRafId) {
        cancelAnimationFrame(autoScrollRafId);
        autoScrollRafId = null;
    }
    if (hoverCheckRafId) {
        cancelAnimationFrame(hoverCheckRafId);
        hoverCheckRafId = null;
    }

    document.removeEventListener('pointermove', handleGlobalPointerMove);
    document.removeEventListener('pointerup', handleGlobalPointerUp);
    document.removeEventListener('pointercancel', cleanupToolDragState);
    window.removeEventListener('wheel', handleGlobalWheelWhileDragging);

    document.body.classList.remove('is-dragging-tool');

    if (pointerDragState) {
        if (pointerDragState.badgeEl) {
            pointerDragState.badgeEl.classList.remove('dragging');
        }
        if (pointerDragState.ghostEl && pointerDragState.ghostEl.parentNode) {
            pointerDragState.ghostEl.parentNode.removeChild(pointerDragState.ghostEl);
        }
        if (pointerDragState.hoveredRowEl) {
            pointerDragState.hoveredRowEl.classList.remove('drag-over');
        }
        pointerDragState = null;
    }
}
