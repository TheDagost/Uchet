// ================= ИМПОРТ И ЭКСПОРТ EXCEL =================

function normalizeHeaderCell(val) {
    return String(val || '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

function handleExcelFileSelect(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (typeof XLSX === 'undefined') {
        showToast('Библиотека Excel не загрузилась. Проверьте подключение к интернету.', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[firstSheetName];
            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

            const extracted = parseExcelRows(rows);
            if (extracted.length === 0) {
                showToast('Не удалось найти позиции со столбцами «Номенклатура» и «Количество»', 'error');
                resetExcelPreview();
                return;
            }

            parsedExcelRows = extracted;
            renderExcelPreview();
        } catch (err) {
            console.error('Ошибка разбора Excel:', err);
            showToast('Ошибка при чтении файла Excel', 'error');
            resetExcelPreview();
        }
    };
    reader.readAsArrayBuffer(file);
}

function parseExcelRows(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return [];

    let headerRowIdx = -1;
    let nameColIdx = -1;
    let qtyColIdx = -1;

    // Поиск заголовков (включая двухстрочные шапки 1С: «Конечный остаток» -> «Количество»)
    for (let r = 0; r < Math.min(rows.length, 25); r++) {
        const row = rows[r] || [];
        const nextRow = rows[r + 1] || [];

        let foundName = -1;
        let foundEndBalanceStart = -1;
        let foundSimpleQty = -1;

        for (let c = 0; c < row.length; c++) {
            const cell = normalizeHeaderCell(row[c]);
            if (!cell) continue;

            if (
                foundName === -1 &&
                (cell === 'номенклатура' ||
                    cell.includes('номенклатура') ||
                    cell === 'наименование' ||
                    cell === 'инструмент' ||
                    cell === 'материал')
            ) {
                foundName = c;
            }

            if (cell.includes('конечный остаток')) {
                foundEndBalanceStart = c;
            } else if (
                foundSimpleQty === -1 &&
                (cell === 'количество' || cell === 'кол-во' || cell === 'остаток')
            ) {
                foundSimpleQty = c;
            }
        }

        if (foundName !== -1) {
            headerRowIdx = r;
            nameColIdx = foundName;

            // Если есть блок «Конечный остаток», ищем подстолбец «Количество» в следующей строке
            if (foundEndBalanceStart !== -1 && nextRow.length > 0) {
                for (let c = foundEndBalanceStart; c < Math.min(nextRow.length, foundEndBalanceStart + 4); c++) {
                    const subCell = normalizeHeaderCell(nextRow[c]);
                    if (subCell === 'количество' || subCell.includes('количество') || subCell === 'кол-во') {
                        qtyColIdx = c;
                        headerRowIdx = r + 1;
                        break;
                    }
                }
                if (qtyColIdx === -1) {
                    qtyColIdx = foundEndBalanceStart;
                }
            } else if (foundSimpleQty !== -1) {
                qtyColIdx = foundSimpleQty;
            }
            break;
        }
    }

    // Запасной вариант, если заголовки не найдены явно: 1-й столбец — название, 2-й — количество
    const startRow = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;
    if (nameColIdx === -1) nameColIdx = 0;
    if (qtyColIdx === -1) qtyColIdx = 1;

    const result = [];
    for (let r = startRow; r < rows.length; r++) {
        const row = rows[r] || [];
        const rawName = String(row[nameColIdx] || '').trim();
        if (!rawName) continue;

        const lowerName = rawName.toLowerCase();
        if (
            lowerName === 'итого' ||
            lowerName === 'всего' ||
            lowerName === 'номенклатура' ||
            lowerName === 'наименование'
        ) {
            continue;
        }

        const rawQtyCell = row[qtyColIdx];
        if (rawQtyCell === '' || rawQtyCell === null || rawQtyCell === undefined) {
            continue;
        }

        const parsed = parseQty(rawQtyCell);
        if (!Number.isFinite(parsed.num) || parsed.num <= 0) {
            continue;
        }

        result.push({
            name: rawName,
            qty: formatQty(parsed.num, parsed.unit)
        });
    }

    return result;
}

function renderExcelPreview() {
    const container = document.getElementById('excelPreviewContainer');
    const countEl = document.getElementById('excelPreviewCount');
    const listEl = document.getElementById('excelPreviewList');
    const confirmBtn = document.getElementById('confirmExcelImportBtn');
    if (!container || !countEl || !listEl || !confirmBtn) return;

    countEl.textContent = parsedExcelRows.length;
    listEl.innerHTML = parsedExcelRows.map(item => `
        <div class="px-3 py-2 flex items-center justify-between gap-3">
            <span class="text-slate-700 font-medium truncate">${escapeHtml(item.name)}</span>
            <span class="px-2 py-0.5 rounded bg-emerald-100/80 text-emerald-800 font-semibold shrink-0">${escapeHtml(item.qty)}</span>
        </div>
    `).join('');

    container.classList.remove('hidden');
    confirmBtn.disabled = parsedExcelRows.length === 0;
}

function resetExcelPreview() {
    parsedExcelRows = [];
    const fileInput = document.getElementById('excelFileInput');
    const container = document.getElementById('excelPreviewContainer');
    const listEl = document.getElementById('excelPreviewList');
    const confirmBtn = document.getElementById('confirmExcelImportBtn');

    if (fileInput) fileInput.value = '';
    if (container) container.classList.add('hidden');
    if (listEl) listEl.innerHTML = '';
    if (confirmBtn) confirmBtn.disabled = true;
}

function confirmExcelImport() {
    if (parsedExcelRows.length === 0) return;

    const targetObjectId = document.getElementById('excelObjectSelect').value;
    const targetObj = getActiveObjects().find(o => o.id === targetObjectId);
    if (!targetObj) {
        showToast('Выберите объект для загрузки инструментов', 'error');
        return;
    }

    const today = formatCurrentDate();
    let addedCount = 0;

    parsedExcelRows.forEach(item => {
        const parsed = parseQty(item.qty);
        const candidate = { name: item.name, code: '' };
        const existing = targetObj.tools.find(t => isSameTool(t, candidate));

        if (existing) {
            const exParsed = parseQty(existing.qty);
            const total = Math.round((exParsed.num + parsed.num) * 1000) / 1000;
            existing.qty = formatQty(total, exParsed.unit || parsed.unit);
            existing.movedAt = today;
            if (!Array.isArray(existing.history)) existing.history = [];
            existing.history.unshift(`${today} — Загружено из Excel +${item.qty} (итого ${existing.qty})`);
        } else {
            targetObj.tools.push({
                id: generateId('tool'),
                name: item.name,
                qty: item.qty,
                code: '',
                movedAt: today,
                history: [`${today} — Загружено из Excel на «${targetObj.name}» (${item.qty})`]
            });
        }
        addedCount++;
    });

    saveState();
    renderCompanySwitcher();
    renderTable();
    closeModal('excelModal');
    resetExcelPreview();
    showToast(`Загружено позиций: ${addedCount} → ${targetObj.name}`);
}

function downloadExcelTemplate() {
    if (typeof XLSX === 'undefined') {
        showToast('Библиотека Excel недоступна', 'error');
        return;
    }

    const wsData = [
        ['Номенклатура', 'Количество'],
        ['Перфоратор Bosch GBH 2-26', 2],
        ['Шуруповёрт Makita 18V', 4],
        ['Удлинитель силовой 30м', 5]
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 34 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Остатки');
    XLSX.writeFile(wb, 'Шаблон_загрузки_инструментов.xlsx');
}

function exportCurrentToExcel() {
    if (typeof XLSX === 'undefined') {
        showToast('Библиотека Excel недоступна', 'error');
        return;
    }

    const activeCompany = getActiveCompany();
    const rows = [
        ['Компания', 'Объект', 'Статус объекта', 'Номенклатура', 'Количество', 'Инв. номер', 'Дата перемещения']
    ];

    activeCompany.objects.forEach(obj => {
        const statusLabel = obj.isBase ? 'Основная база хранения' : 'Объект';
        if (obj.tools.length === 0) {
            rows.push([activeCompany.name, obj.name, statusLabel, '—', 0, '', '']);
        } else {
            obj.tools.forEach(tool => {
                rows.push([
                    activeCompany.name,
                    obj.name,
                    statusLabel,
                    tool.name,
                    tool.qty || '1 шт',
                    tool.code || '',
                    tool.movedAt || ''
                ]);
            });
        }
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
        { wch: 24 },
        { wch: 28 },
        { wch: 22 },
        { wch: 34 },
        { wch: 14 },
        { wch: 14 },
        { wch: 18 }
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Учёт инструментов');

    const safeCompanyName = activeCompany.name.replace(/[\\/:*?"<>|]/g, '_');
    const dateStr = formatCurrentDate();
    XLSX.writeFile(wb, `Учёт_инструментов_${safeCompanyName}_${dateStr}.xlsx`);
    showToast('Таблица выгружена в Excel');
}
