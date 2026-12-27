/**
 * RynoOSOffice - Word（本地文档编辑）
 *
 * - 富文本编辑（字号、加粗、斜体、下划线、删除线、颜色、高亮、对齐、列表、缩进）
 * - 自动保存（本地 Storage）
 * - 导出 .docx（OOXML，Windows/Office 可打开、可读、可改）
 * - 导入 .docx（解析并还原）
 * - 图形化工具栏，纯本地，不联网
 *
 * 全局对象：WordApp
 */
const WordApp = {
    windowId: null,
    container: null,
    docKey: 'rynoos-office-word-doc',
    doc: { paragraphs: [] },
    _saveTimer: null,
    _langUnsub: null,
    _toolbar: null,
    _editor: null,
    _status: null,
    _fileId: null,
    _pendingLoad: false,
    _loadToken: 0,
    handlesInitialOpenData: true,

    init(windowId, opts) {
        this.windowId = windowId || ('window-' + Date.now());
        this.container = document.getElementById(this.windowId + '-content');
        // 每个窗口从“未关联文件”开始，避免上一个文件的内容被误写进新窗口
        this._fileId = null;
        this._pendingLoad = false;
        this._loadToken = (this._loadToken || 0) + 1;
        this.doc = OfficeCore.loadDoc(this.docKey, { paragraphs: [] });
        this.render();
        if (opts && opts.file && opts.file.arrayBuffer) {
            this.importFile(opts.file);
        } else if (opts && opts.fileId) {
            this.loadFile(opts.fileId);
        }
        this._langUnsub?.();
        this._langUnsub = State?.on('languageChange', () => {
            if (this.container && this.container.isConnected) this.render();
        });
    },

    // 把文件系统中的文件加载进当前窗口（切换文件前先保存旧文件）
    loadFile(fileId) {
        if (!fileId || fileId === this._fileId) return Promise.resolve();
        this._blurActiveInput();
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

    _blurActiveInput() {
        const active = document.activeElement;
        if (active && this.container && this.container.contains(active) && typeof active.blur === 'function') {
            active.blur();
        }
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
        this.container.innerHTML = '';
        const root = document.createElement('div');
        root.className = 'office-app ryno-office-word';

        // 工具栏
        this._toolbar = document.createElement('div');
        this._toolbar.className = 'office-toolbar';
        this._buildToolbar(this._toolbar);
        root.appendChild(this._toolbar);

        // 编辑区
        const body = document.createElement('div');
        body.className = 'office-doc-body';
        const page = document.createElement('div');
        page.className = 'office-word-page';
        this._editor = document.createElement('div');
        this._editor.className = 'office-word-editor';
        this._editor.contentEditable = 'true';
        this._editor.spellcheck = false;
        page.appendChild(this._editor);
        body.appendChild(page);
        root.appendChild(body);

        // 状态栏
        this._status = document.createElement('div');
        this._status.className = 'office-statusbar';
        root.appendChild(this._status);

        this.container.appendChild(root);

        // 渲染文档
        OfficeCore.renderWord(this._editor, this.doc.paragraphs);
        this._bindEditor();
        this._setStatus(t('office.saved'));
    },

    _buildToolbar(tb) {
        const t = OfficeCore.t;
        const c = OfficeCore;
        // 新建
        tb.appendChild(c.tbButton(t('office.new'), t('office.new'), () => {
            // 新建 = 新的未命名文档，不覆盖已打开的文件
            this._saveNow();
            this._fileId = null;
            this._pendingLoad = false;
            this._loadToken = (this._loadToken || 0) + 1;
            this.doc = { paragraphs: [{ runs: [{ text: '' }], text: '', align: 'left', list: 'none', indent: 0 }] };
            OfficeCore.renderWord(this._editor, this.doc.paragraphs);
            this._saveNow();
        }));
        tb.appendChild(c.tbButton(t('office.open'), t('office.open'), () => this._pickImport()));
        tb.appendChild(c.tbButton(t('office.export'), t('office.export'), () => this.exportDocx()));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        // 字号
        tb.appendChild(c.tbSelect(
            ['8', '9', '10', '11', '12', '14', '16', '18', '20', '24', '28', '32', '36', '48', '72'].map(v => ({ value: v, label: v })),
            '16', v => this._exec('fontSize', v), t('office.font-size')
        ));
        // 样式
        const mk = (label, cmd, title, activeCmd) => c.tbButton(label, title, () => {
            this._exec(cmd);
            this._refreshActive(activeCmd || cmd, label);
        });
        tb.appendChild(mk('B', 'bold', t('office.bold')));
        tb.appendChild(mk('I', 'italic', t('office.italic')));
        tb.appendChild(mk('U', 'underline', t('office.underline')));
        tb.appendChild(mk('S', 'strikeThrough', t('office.strike')));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        // 颜色
        tb.appendChild(c.tbColor('A', '#000000', v => this._exec('foreColor', v), t('office.text-color')));
        tb.appendChild(c.tbColor('▨', '#FFF59D', v => this._exec('hiliteColor', v), t('office.highlight')));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        // 对齐
        const alignBtn = (label, val, title) => c.tbButton(label, title, () => {
            this._exec('justify' + val.charAt(0).toUpperCase() + val.slice(1));
        });
        tb.appendChild(alignBtn('⇤', 'left', t('office.align-left')));
        tb.appendChild(alignBtn('⇹', 'center', t('office.align-center')));
        tb.appendChild(alignBtn('⇥', 'right', t('office.align-right')));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        // 列表
        tb.appendChild(c.tbButton('•', t('office.bullet-list'), () => this._exec('insertUnorderedList')));
        tb.appendChild(c.tbButton('1.', t('office.number-list'), () => this._exec('insertOrderedList')));
        tb.appendChild(c.tbButton('↪', t('office.indent'), () => this._exec('indent')));
        tb.appendChild(c.tbButton('↩', t('office.outdent'), () => this._exec('outdent')));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        // 撤销/重做
        tb.appendChild(c.tbButton('↶', t('office.undo'), () => this._exec('undo')));
        tb.appendChild(c.tbButton('↷', t('office.redo'), () => this._exec('redo')));
    },

    _exec(cmd, val) {
        this._editor.focus();
        try {
            document.execCommand(cmd, false, val);
        } catch (e) { /* ignore */ }
        this._scheduleSave();
        this._setStatus(OfficeCore.t('office.editing'));
    },

    _refreshActive() { /* 状态由 DOM 决定，简化跳过 */ },

    _bindEditor() {
        this._editor.addEventListener('input', () => {
            this._scheduleSave();
            this._setStatus(OfficeCore.t('office.editing'));
        });
        this._editor.addEventListener('keyup', () => this._scheduleSave());
    },

    // ---------- 保存 ----------
    _scheduleSave() {
        if (this._saveTimer) clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => this._saveNow(), 2000);
    },

    _saveNow() {
        if (!this._editor || this._pendingLoad) return;
        try {
            this.doc.paragraphs = OfficeCore.serializeWord(this._editor);
            if (this._fileId) {
                OfficeCore.saveDocToFs(this._fileId, OfficeFormat.exportDocx({ paragraphs: this.doc.paragraphs }));
            } else {
                OfficeCore.Storage.set(this.docKey, this.doc);
            }
            this._setStatus(OfficeCore.t('office.saved'));
        } catch (e) { /* ignore */ }
    },

    _setStatus(text) {
        if (this._status) this._status.textContent = text;
    },

    // ---------- 导入 / 导出 ----------
    _pickImport() {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.docx';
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
        return OfficeFormat.parseDocx(buffer).then((parsed) => {
            if (parsed && parsed.paragraphs) {
                this.doc = { paragraphs: parsed.paragraphs };
                OfficeCore.renderWord(this._editor, this.doc.paragraphs);
                this._saveNow();
                return true;
            }
            this._setStatus(OfficeCore.t('office.import-failed'));
            return false;
        }).catch(() => { this._setStatus(OfficeCore.t('office.import-failed')); return false; });
    },

    exportDocx() {
        this._saveNow();
        const doc = { paragraphs: this.doc.paragraphs };
        OfficeFormat.exportDocx(doc).then((blob) => {
            const name = 'RynoOS文档-' + new Date().toISOString().slice(0, 10) + '.docx';
            OfficeFormat.downloadBlob(blob, name);
            this._setStatus(OfficeCore.t('office.exported'));
        });
    }
};

if (typeof window !== 'undefined') {
    window.WordApp = WordApp;
}
