// ================= BACKLOG С ЧЕКБОКСАМИ =================

function loadBacklog() {
    try {
        const saved = localStorage.getItem(BACKLOG_STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                backlogItems = parsed.map(item => ({
                    id: item.id || generateId('bl'),
                    text: String(item.text || ''),
                    done: Boolean(item.done)
                }));
                let hasAddedDefaults = false;
                DEFAULT_BACKLOG_ITEMS.forEach(defItem => {
                    if (!backlogItems.some(item => item.id === defItem.id)) {
                        backlogItems.push({ ...defItem });
                        hasAddedDefaults = true;
                    }
                });
                if (hasAddedDefaults) {
                    saveBacklog();
                }
            } else {
                backlogItems = DEFAULT_BACKLOG_ITEMS.map(item => ({ ...item }));
            }
        } else {
            backlogItems = DEFAULT_BACKLOG_ITEMS.map(item => ({ ...item }));
        }
    } catch (e) {
        console.error('Ошибка чтения Backlog из LocalStorage:', e);
        backlogItems = DEFAULT_BACKLOG_ITEMS.map(item => ({ ...item }));
    }
    updateBacklogBadge();
}

function saveBacklog() {
    try {
        localStorage.setItem(BACKLOG_STORAGE_KEY, JSON.stringify(backlogItems));
    } catch (e) {
        console.error('Ошибка сохранения Backlog:', e);
    }
    updateBacklogBadge();
}

function updateBacklogBadge() {
    const badge = document.getElementById('backlogCountBadge');
    if (!badge) return;
    if (backlogItems.length > 0) {
        badge.textContent = backlogItems.length;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

function renderBacklog() {
    const listEl = document.getElementById('backlogList');
    const footerCountEl = document.getElementById('backlogFooterCount');
    if (!listEl) return;

    if (backlogItems.length === 0) {
        listEl.innerHTML = `
            <div class="py-8 text-center text-sm text-slate-400">
                Список задач пока пуст.
            </div>
        `;
        if (footerCountEl) footerCountEl.textContent = 'Задач: 0';
        return;
    }

    const doneCount = backlogItems.filter(i => i.done).length;
    if (footerCountEl) {
        footerCountEl.textContent = `Задач: ${backlogItems.length} • Выполнено: ${doneCount}`;
    }

    listEl.innerHTML = backlogItems.map(item => `
        <label
            for="backlog_chk_${item.id}"
            class="flex items-center justify-between gap-3 p-3.5 rounded-xl border transition cursor-pointer select-none ${
                item.done
                    ? 'bg-emerald-50/75 border-emerald-200/90'
                    : 'bg-slate-50/80 hover:bg-slate-100/70 border-slate-200/80'
            }"
        >
            <div class="flex items-center gap-3 min-w-0">
                <input
                    type="checkbox"
                    id="backlog_chk_${item.id}"
                    ${item.done ? 'checked' : ''}
                    onchange="toggleBacklogItem('${item.id}')"
                    class="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                >
                <span class="text-sm leading-snug ${
                    item.done ? 'line-through text-slate-500' : 'font-medium text-slate-800'
                }">
                    ${escapeHtml(item.text)}
                </span>
            </div>
            ${item.done ? `
                <span class="shrink-0 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200/80">
                    Выполнено
                </span>
            ` : ''}
        </label>
    `).join('');
}

function toggleBacklogItem(id) {
    const item = backlogItems.find(i => i.id === id);
    if (!item) return;
    item.done = !item.done;
    saveBacklog();
    renderBacklog();
}
