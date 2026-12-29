// ================= ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =================

function generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatCurrentDate() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    return `${day}.${month}.${year}`;
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function parseQty(qtyStr) {
    const raw = String(qtyStr || '').trim();
    if (!raw) {
        return { num: 1, unit: 'шт' };
    }
    const match = raw.match(/^(-?\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (match) {
        const parsedNum = parseFloat(match[1].replace(',', '.'));
        const unit = (match[2] || '').trim() || 'шт';
        return {
            num: Number.isFinite(parsedNum) ? parsedNum : 1,
            unit
        };
    }
    return { num: 1, unit: 'шт' };
}

function formatQty(num, unit = 'шт') {
    const rounded = Math.round(num * 1000) / 1000;
    const cleanUnit = String(unit || 'шт').trim() || 'шт';
    return `${rounded} ${cleanUnit}`;
}

function isSameTool(toolA, toolB) {
    if (!toolA || !toolB) return false;
    const nameA = String(toolA.name || '').trim().toLowerCase();
    const nameB = String(toolB.name || '').trim().toLowerCase();
    if (nameA !== nameB) return false;
    const codeA = String(toolA.code || '').trim().toLowerCase();
    const codeB = String(toolB.code || '').trim().toLowerCase();
    return codeA === codeB;
}

function formatInventoryChip(code) {
    const raw = String(code || '').trim();
    if (!raw) return '';
    const withoutPrefix = raw.replace(/^инв[-\s]*/i, '');
    return `инв-${withoutPrefix || raw}`;
}
