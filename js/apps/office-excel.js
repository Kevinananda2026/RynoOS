/**
 * RynoOSOffice - Excel（本地电子表格）
 *
 * - 单元格网格编辑（点击选中、输入/编辑、回车确认）
 * - 公式支持：SUM / AVERAGE / MAX / MIN / COUNT / COUNTA / ROUND / ABS / IF / CONCATENATE
 *   以及四则运算与单元格引用（=A1+B2*2、=SUM(A1:A5)）
 * - 样式：加粗、背景色、文字色、居中
 * - 多工作表（sheet 标签切换、添加、重命名、删除）
 * - 自动保存、导出 .xlsx、导入 .xlsx，全部本地
 *
 * 全局对象：ExcelApp
 */
const ExcelApp = {
    windowId: null,
    container: null,
    docKey: 'rynoos-office-excel-doc',
    doc: { sheets: [{ name: 'Sheet1', cells: {} }], activeSheet: 0, colCount: 8, rowCount: 40 },
    _grid: null,
    _table: null,
    _formulaBar: null,
    _tabs: null,
    _selected: null,   // "A1"
    _editCell: null,   // 正在编辑的单元格
    _langUnsub: null,
    _saveTimer: null,
    _fileId: null,
    _pendingLoad: false,
    _loadToken: 0,
    handlesInitialOpenData: true,

    // 样式映射
    STYLES: {
        'bold': 1, 'bg': 2, 'bold-bg': 3, 'red': 4, 'center': 5, 'bold-center': 6
    },

    init(windowId, opts) {
        this.windowId = windowId || ('window-' + Date.now());
        this.container = document.getElementById(this.windowId + '-content');
        // 每个窗口从“未关联文件”开始，避免上一个文件的内容被误写进新窗口
        this._fileId = null;
        this._pendingLoad = false;
        this._loadToken = (this._loadToken || 0) + 1;
        this._editCell = null;
        const saved = OfficeCore.loadDoc(this.docKey, null);
        const blank = { sheets: [{ name: 'Sheet1', cells: {} }], activeSheet: 0, colCount: 8, rowCount: 40 };
        this.doc = saved || blank;
        this.render();
        if (opts && opts.file && opts.file.arrayBuffer) this.importFile(opts.file);
        else if (opts && opts.fileId) this.loadFile(opts.fileId);
        this._langUnsub?.();
        this._langUnsub = State?.on('languageChange', () => {
            if (this.container && this.container.isConnected) this.render();
        });
    },

    // 把文件系统中的文件加载进当前窗口（切换文件前先保存旧文件）
    loadFile(fileId) {
        if (!fileId || fileId === this._fileId) return Promise.resolve();
        const active = document.activeElement;
        if (active && this.container && this.container.contains(active) && typeof active.blur === 'function') active.blur();
        this._commitEdit();
        this._saveNow();
        if (this._saveTimer) { clearTimeout(this._saveTimer); this._saveTimer = null; }
        this._fileId = fileId;
        this._pendingLoad = true;
        const token = ++this._loadToken;
        return OfficeCore.loadFsNodeArrayBuffer(fileId).then((buf) => {
            if (token !== this._loadToken) return;
            if (!buf) {
                this._pendingLoad = false;
                this._fileId = null;
                this._setStatus(OfficeCore.t('office.import-failed'));
                return;
            }
            return this.importArrayBuffer(buf).then((ok) => {
                if (token !== this._loadToken) return;
                this._pendingLoad = false;
                // 解析失败时不保留文件关联，避免把旧内容写回该文件
                if (!ok) this._fileId = null;
            });
        });
    },

    openData(data) {
        if (data && data.fileId) this.loadFile(data.fileId);
        else if (data && data.file) this.importFile(data.file);
        else this.render();
    },

    beforeClose() {
        this._saveNow();
        this._langUnsub?.();
        this._langUnsub = null;
        this.container = null;
        this.windowId = null;
        return true;
    },

    // ---------- 渲染 ----------
    render() {
        const t = OfficeCore.t;
        const c = OfficeCore;
        this.container.innerHTML = '';
        const root = document.createElement('div');
        root.className = 'office-app ryno-office-excel';

        // 工具栏
        const tb = document.createElement('div');
        tb.className = 'office-toolbar';
        tb.appendChild(c.tbButton(t('office.new'), t('office.new'), () => this._newDoc()));
        tb.appendChild(c.tbButton(t('office.open'), t('office.open'), () => this._pickImport()));
        tb.appendChild(c.tbButton(t('office.export'), t('office.export'), () => this.exportXlsx()));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        tb.appendChild(c.tbButton('B', t('office.bold'), () => this._toggleStyle('bold')));
        tb.appendChild(c.tbColor('A', '#000000', v => this._setFontColor(v), t('office.text-color')));
        tb.appendChild(c.tbColor('▨', '#FFF2CC', v => this._setBgColor(v), t('office.fill-color')));
        tb.appendChild(c.tbButton('≡', t('office.align-center'), () => this._toggleCenter()));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        tb.appendChild(c.tbButton('+', t('office.add-sheet'), () => this._addSheet()));
        root.appendChild(tb);

        // 公式栏
        const fbar = document.createElement('div');
        fbar.className = 'office-formula-bar';
        const fxLabel = document.createElement('span');
        fxLabel.className = 'office-fx-label';
        fxLabel.textContent = 'fx';
        this._formulaBar = document.createElement('input');
        this._formulaBar.type = 'text';
        this._formulaBar.spellcheck = false;
        this._formulaBar.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this._applyFormula();
            } else if (e.key === 'Escape') {
                this._cancelEdit();
            }
        });
        fbar.appendChild(fxLabel);
        fbar.appendChild(this._formulaBar);
        root.appendChild(fbar);

        // 表格容器
        const gridWrap = document.createElement('div');
        gridWrap.className = 'office-excel-grid-wrap';
        this._grid = document.createElement('div');
        this._grid.className = 'office-excel-grid';
        gridWrap.appendChild(this._grid);
        root.appendChild(gridWrap);

        // sheet 标签
        this._tabs = document.createElement('div');
        this._tabs.className = 'office-sheet-tabs';
        root.appendChild(this._tabs);

        // 状态栏
        this._status = document.createElement('div');
        this._status.className = 'office-statusbar';
        root.appendChild(this._status);

        this.container.appendChild(root);
        this._renderGrid();
        this._renderTabs();
        this._setStatus(t('office.saved'));
    },

    // ---------- 表格渲染 ----------
    _renderGrid() {
        const sheet = this._sheet();
        const cols = this.doc.colCount, rows = this.doc.rowCount;
        this._grid.innerHTML = '';
        const table = document.createElement('table');
        table.className = 'office-xls-table';
        const thead = document.createElement('thead');
        const hRow = document.createElement('tr');
        const corner = document.createElement('th');
        corner.className = 'office-xls-corner';
        hRow.appendChild(corner);
        for (let col = 1; col <= cols; col++) {
            const th = document.createElement('th');
            th.className = 'office-xls-colhead';
            th.textContent = OfficeCore.cellRef(col, 1).replace(/\d+$/, '');
            th.addEventListener('click', () => this._selectCol(col));
            hRow.appendChild(th);
        }
        thead.appendChild(hRow);
        table.appendChild(thead);
        const tbody = document.createElement('tbody');
        for (let r = 1; r <= rows; r++) {
            const tr = document.createElement('tr');
            const rowHead = document.createElement('th');
            rowHead.className = 'office-xls-rowhead';
            rowHead.textContent = String(r);
            rowHead.addEventListener('click', () => this._selectRow(r));
            tr.appendChild(rowHead);
            for (let col = 1; col <= cols; col++) {
                const ref = OfficeCore.cellRef(col, r);
                const td = document.createElement('td');
                td.className = 'office-xls-cell';
                td.dataset.ref = ref;
                const data = sheet.cells[ref];
                td.textContent = data ? this._display(data) : '';
                if (data && data.style) {
                    const st = data.style;
                    if (st === 1 || st === 3 || st === 6) td.style.fontWeight = 'bold';
                    if (st === 2 || st === 3) td.style.backgroundColor = '#FFF2CC';
                    if (st === 4) td.style.color = '#CC0000';
                    if (st === 5 || st === 6) td.style.textAlign = 'center';
                }
                td.addEventListener('click', (e) => this._selectCell(ref, td, e));
                td.addEventListener('dblclick', (e) => { e.stopPropagation(); this._editCellAt(ref, td); });
                tr.appendChild(td);
            }
            tbody.appendChild(tr);
        }
        table.appendChild(tbody);
        this._grid.appendChild(table);
    },

    _sheet() {
        return this.doc.sheets[this.doc.activeSheet] || this.doc.sheets[0];
    },

    _display(data) {
        if (data.formula) return data.v !== undefined ? data.v : '';
        return data.v;
    },

    // ---------- 交互 ----------
    _selectCell(ref, td, e) {
        if (this._editCell === ref) return;
        this._commitEdit();
        this._selected = ref;
        this._clearSelection();
        td.classList.add('office-xls-cell-selected');
        const data = this._sheet().cells[ref];
        this._formulaBar.value = data ? (data.formula || String(data.v)) : '';
        this._formulaBar.focus();
        this._formulaBar.select();
    },

    _selectCol(col) {
        this._commitEdit();
        this._selected = null;
        this._clearSelection();
        const rows = this.doc.rowCount;
        for (let r = 1; r <= rows; r++) {
            const td = this._grid.querySelector(`td[data-ref="${OfficeCore.cellRef(col, r)}"]`);
            if (td) td.classList.add('office-xls-cell-selected');
        }
    },

    _selectRow(row) {
        this._commitEdit();
        this._selected = null;
        this._clearSelection();
        const cols = this.doc.colCount;
        for (let c = 1; c <= cols; c++) {
            const td = this._grid.querySelector(`td[data-ref="${OfficeCore.cellRef(c, row)}"]`);
            if (td) td.classList.add('office-xls-cell-selected');
        }
    },

    _clearSelection() {
        this._grid.querySelectorAll('.office-xls-cell-selected').forEach(td => td.classList.remove('office-xls-cell-selected'));
    },

    _editCellAt(ref, td) {
        this._editCell = ref;
        td.classList.add('office-xls-cell-editing');
        td.textContent = '';
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'office-xls-cell-input';
        const data = this._sheet().cells[ref];
        inp.value = data ? (data.formula || String(data.v)) : '';
        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); this._commitEdit(); }
            else if (e.key === 'Escape') { e.preventDefault(); this._cancelEdit(); }
            e.stopPropagation();
        });
        inp.addEventListener('blur', () => this._commitEdit());
        td.appendChild(inp);
        inp.focus();
    },

    _commitEdit() {
        if (!this._editCell) return;
        const ref = this._editCell;
        const td = this._grid.querySelector(`td[data-ref="${ref}"]`);
        const inp = td && td.querySelector('.office-xls-cell-input');
        const raw = inp ? inp.value : '';
        this._editCell = null;
        this._applyValue(ref, raw);
        if (td) {
            td.classList.remove('office-xls-cell-editing');
            const data = this._sheet().cells[ref];
            td.textContent = data ? this._display(data) : '';
            this._applyCellStyle(td, data);
        }
        this._recalcAll();
        this._renderGridKeepSelection(ref);
        this._scheduleSave();
        this._setStatus(OfficeCore.t('office.saved'));
    },

    _cancelEdit() {
        const ref = this._editCell;
        this._editCell = null;
        if (ref) {
            const td = this._grid.querySelector(`td[data-ref="${ref}"]`);
            if (td) {
                td.classList.remove('office-xls-cell-editing');
                const data = this._sheet().cells[ref];
                td.textContent = data ? this._display(data) : '';
            }
        }
        this._formulaBar.value = '';
    },

    _applyFormula() {
        const ref = this._selected;
        if (!ref) return;
        this._applyValue(ref, this._formulaBar.value);
        this._recalcAll();
        this._renderGridKeepSelection(ref);
        this._scheduleSave();
        this._setStatus(OfficeCore.t('office.saved'));
    },

    _applyValue(ref, raw) {
        const sheet = this._sheet();
        const cells = sheet.cells;
        if (raw === '') {
            delete cells[ref];
            return;
        }
        if (raw.startsWith('=')) {
            const formula = raw;
            const v = this._safeEval(formula, cells);
            cells[ref] = Object.assign({}, cells[ref] || {}, { formula, v });
        } else {
            const v = (raw !== '' && !isNaN(Number(raw))) ? Number(raw) : raw;
            const existing = cells[ref];
            cells[ref] = { v, style: existing ? existing.style : 0 };
        }
    },

    _safeEval(formula, cells) {
        try {
            const v = OfficeCore.evalFormula(formula, cells);
            return (typeof v === 'number' && isNaN(v)) ? '#ERROR' : v;
        } catch (e) {
            return '#ERROR';
        }
    },

    _recalcAll() {
        const sheet = this._sheet();
        const cells = sheet.cells;
        // 迭代重算（公式依赖公式最多 5 层）
        for (let pass = 0; pass < 5; pass++) {
            let changed = false;
            for (const ref in cells) {
                const cell = cells[ref];
                if (cell.formula) {
                    const v = this._safeEval(cell.formula, cells);
                    if (String(v) !== String(cell.v)) { cell.v = v; changed = true; }
                }
            }
            if (!changed) break;
        }
    },

    _renderGridKeepSelection(ref) {
        const scroll = this._grid.scrollTop;
        const saved = ref || this._selected;
        this._renderGrid();
        this._grid.scrollTop = scroll;
        if (saved) {
            const td = this._grid.querySelector(`td[data-ref="${saved}"]`);
            if (td) td.classList.add('office-xls-cell-selected');
        }
    },

    _applyCellStyle(td, data) {
        td.style.cssText = '';
        if (data && data.style) {
            const st = data.style;
            if (st === 1 || st === 3 || st === 6) td.style.fontWeight = 'bold';
            if (st === 2 || st === 3) td.style.backgroundColor = '#FFF2CC';
            if (st === 4) td.style.color = '#CC0000';
            if (st === 5 || st === 6) td.style.textAlign = 'center';
        }
    },

    // ---------- 样式 ----------
    _styleOfSelected() {
        const ref = this._selected;
        const cell = ref ? this._sheet().cells[ref] : null;
        return cell && cell.style ? cell.style : 0;
    },

    _toggleStyle(kind) {
        const ref = this._selected;
        if (!ref) return;
        const cells = this._sheet().cells;
        const cur = cells[ref] ? cells[ref].style : 0;
        const hasBold = cur === 1 || cur === 3 || cur === 6;
        const hasBg = cur === 2 || cur === 3;
        const isCenter = cur === 5 || cur === 6;
        let next = 0;
        if (kind === 'bold') {
            if (hasBold) next = hasBg ? 2 : 0;
            else next = isCenter ? 6 : (hasBg ? 3 : 1);
        } else if (kind === 'center') {
            if (isCenter) next = hasBold ? 1 : 0;
            else next = hasBold ? 6 : 5;
        }
        cells[ref] = Object.assign({}, cells[ref] || { v: '' }, { style: next });
        this._renderGridKeepSelection(ref);
        this._scheduleSave();
    },

    _setFontColor(color) {
        const ref = this._selected;
        if (!ref) return;
        const cells = this._sheet().cells;
        const style = color.toLowerCase() === '#cc0000' || color.toLowerCase() === '#cc0000' ? 4 : (cells[ref] ? cells[ref].style : 0);
        cells[ref] = Object.assign({}, cells[ref] || { v: '' }, { style });
        this._renderGridKeepSelection(ref);
        this._scheduleSave();
    },

    _setBgColor(color) {
        const ref = this._selected;
        if (!ref) return;
        const cells = this._sheet().cells;
        const cur = cells[ref] ? cells[ref].style : 0;
        const hasBold = cur === 1 || cur === 3 || cur === 6;
        const isCenter = cur === 5 || cur === 6;
        let next = 0;
        if (color && color.toLowerCase() === '#fff2cc') {
            next = hasBold ? 3 : (isCenter ? 5 : 2);
        }
        cells[ref] = Object.assign({}, cells[ref] || { v: '' }, { style: next });
        this._renderGridKeepSelection(ref);
        this._scheduleSave();
    },

    _toggleCenter() {
        this._toggleStyle('center');
    },

    // ---------- Sheet ----------
    _addSheet() {
        this._commitEdit();
        const n = this.doc.sheets.length + 1;
        this.doc.sheets.push({ name: 'Sheet' + n, cells: {} });
        this.doc.activeSheet = this.doc.sheets.length - 1;
        this._selected = null;
        this._renderGrid();
        this._renderTabs();
        this._scheduleSave();
    },

    _renderTabs() {
        this._tabs.innerHTML = '';
        this.doc.sheets.forEach((s, i) => {
            const tab = document.createElement('div');
            tab.className = 'office-sheet-tab' + (i === this.doc.activeSheet ? ' active' : '');
            const label = document.createElement('span');
            label.textContent = s.name;
            label.className = 'office-sheet-tab-label';
            label.addEventListener('click', () => {
                this._commitEdit();
                this.doc.activeSheet = i;
                this._selected = null;
                this._renderGrid();
                this._renderTabs();
                this._scheduleSave();
            });
            tab.appendChild(label);
            // 重命名
            label.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                const inp = document.createElement('input');
                inp.type = 'text';
                inp.value = s.name;
                inp.className = 'office-sheet-tab-input';
                inp.addEventListener('keydown', (ev) => {
                    if (ev.key === 'Enter') { ev.preventDefault(); s.name = inp.value.trim() || s.name; this._renderTabs(); this._scheduleSave(); }
                    if (ev.key === 'Escape') this._renderTabs();
                    ev.stopPropagation();
                });
                inp.addEventListener('blur', () => this._renderTabs());
                tab.replaceChild(inp, label);
                inp.focus();
                inp.select();
            });
            if (this.doc.sheets.length > 1) {
                const del = document.createElement('span');
                del.className = 'office-sheet-tab-del';
                del.textContent = '×';
                del.title = OfficeCore.t('office.delete-sheet');
                del.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.doc.sheets.splice(i, 1);
                    if (this.doc.activeSheet >= this.doc.sheets.length) this.doc.activeSheet = this.doc.sheets.length - 1;
                    this._selected = null;
                    this._renderGrid();
                    this._renderTabs();
                    this._scheduleSave();
                });
                tab.appendChild(del);
            }
            this._tabs.appendChild(tab);
        });
    },

    // ---------- 新建 / 导入 / 导出 ----------
    _newDoc() {
        // 新建 = 新的未命名表格，不覆盖已打开的文件
        this._saveNow();
        this._fileId = null;
        this._pendingLoad = false;
        this._loadToken = (this._loadToken || 0) + 1;
        this.doc = { sheets: [{ name: 'Sheet1', cells: {} }], activeSheet: 0, colCount: 8, rowCount: 40 };
        this._selected = null;
        this._renderGrid();
        this._renderTabs();
        this._saveNow();
        this._setStatus(OfficeCore.t('office.new-created'));
    },

    _pickImport() {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.xlsx';
        inp.addEventListener('change', () => {
            const f = inp.files && inp.files[0];
            if (f) this.importFile(f);
        });
        inp.click();
    },

    importFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            this.importArrayBuffer(reader.result);
        };
        reader.readAsArrayBuffer(file);
    },

    importArrayBuffer(buffer) {
        if (!buffer) { this._setStatus(OfficeCore.t('office.import-failed')); return Promise.resolve(false); }
        return OfficeFormat.parseXlsx(buffer).then((parsed) => {
            if (parsed && parsed.sheets && parsed.sheets.length) {
                this.doc = {
                    sheets: parsed.sheets.map(s => ({ name: s.name || 'Sheet1', cells: s.cells })),
                    activeSheet: 0, colCount: Math.max(8, this._maxCol(parsed.sheets)), rowCount: Math.max(40, this._maxRow(parsed.sheets))
                };
                this._selected = null;
                this._renderGrid();
                this._renderTabs();
                this._saveNow();
                return true;
            }
            this._setStatus(OfficeCore.t('office.import-failed'));
            return false;
        }).catch(() => { this._setStatus(OfficeCore.t('office.import-failed')); return false; });
    },

    _maxCol(sheets) {
        let m = 8;
        for (const s of sheets) for (const ref in s.cells) m = Math.max(m, OfficeCore.colFromRef(ref));
        return Math.min(m, 100);
    },

    _maxRow(sheets) {
        let m = 40;
        for (const s of sheets) for (const ref in s.cells) m = Math.max(m, parseInt(ref.replace(/[A-Z]/g, ''), 10));
        return Math.min(m, 5000);
    },

    exportXlsx() {
        this._saveNow();
        const sheets = this.doc.sheets.map(s => ({ name: s.name, cells: s.cells }));
        OfficeFormat.exportXlsx({ sheets }).then((blob) => {
            const name = 'RynoOS表格-' + new Date().toISOString().slice(0, 10) + '.xlsx';
            OfficeFormat.downloadBlob(blob, name);
            this._setStatus(OfficeCore.t('office.exported'));
        });
    },

    // ---------- 保存 ----------
    _scheduleSave() {
        if (this._saveTimer) clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => this._saveNow(), 2000);
    },

    _saveNow() {
        if (!this.doc || this._pendingLoad) return;
        try {
            if (this._fileId) {
                OfficeCore.saveDocToFs(this._fileId, OfficeFormat.exportXlsx({ sheets: this.doc.sheets }));
            } else {
                OfficeCore.Storage.set(this.docKey, this.doc);
            }
        } catch (e) { /* ignore */ }
    },

    _setStatus(text) {
        if (this._status) this._status.textContent = text;
    }
};

if (typeof window !== 'undefined') {
    window.ExcelApp = ExcelApp;
}
