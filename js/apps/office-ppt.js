/**
 * RynoOSOffice - PPT（本地幻灯片演示）
 *
 * - 多页幻灯片（左侧缩略图：添加、删除、切换）
 * - 画布编辑：文本框 / 矩形 / 圆形，拖动位置，双击编辑文字
 * - 样式：字号、加粗、文字颜色、背景色、对齐
 * - 自动保存、导出 .pptx、导入 .pptx，全部本地
 *
 * 全局对象：PPTApp
 */
const PPTApp = {
    windowId: null,
    container: null,
    docKey: 'rynoos-office-ppt-doc',
    doc: {
        slides: [{ background: null, shapes: [{ id: 1, x: 120, y: 200, w: 560, h: 120, text: '点击编辑标题', fontSize: 48, bold: true, color: null, align: 'center', shape: 'text' }] }],
        activeSlide: 0, _shapeSeq: 2
    },
    _canvas: null,
    _slideList: null,
    _toolbar: null,
    _status: null,
    _drag: null,
    _langUnsub: null,
    _saveTimer: null,
    _activeShape: null,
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
        this._activeShape = null;
        const saved = OfficeCore.loadDoc(this.docKey, null);
        const blank = { slides: [{ background: null, shapes: [] }], activeSlide: 0, _shapeSeq: 1 };
        this.doc = saved || blank;
        this.render();
        if (opts && opts.file && opts.file.arrayBuffer) this.importFile(opts.file);
        else if (opts && opts.fileId) this.loadFile(opts.fileId);
        this._langUnsub && this._langUnsub();
        this._langUnsub = State && State.on ? State.on('languageChange', () => {
            if (this.container && this.container.isConnected) this.render();
        }) : null;
    },

    // 把文件系统中的文件加载进当前窗口（切换文件前先保存旧文件）
    loadFile(fileId) {
        if (!fileId || fileId === this._fileId) return Promise.resolve();
        const active = document.activeElement;
        if (active && this.container && this.container.contains(active) && typeof active.blur === 'function') active.blur();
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
        if (this._langUnsub) { this._langUnsub(); this._langUnsub = null; }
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
        root.className = 'office-app ryno-office-ppt';

        this._toolbar = document.createElement('div');
        this._toolbar.className = 'office-toolbar';
        this._buildToolbar(this._toolbar);
        root.appendChild(this._toolbar);

        const main = document.createElement('div');
        main.className = 'office-ppt-main';

        this._slideList = document.createElement('div');
        this._slideList.className = 'office-ppt-slidelist';
        main.appendChild(this._slideList);

        const canvasArea = document.createElement('div');
        canvasArea.className = 'office-ppt-canvas-area';
        this._canvas = document.createElement('div');
        this._canvas.className = 'office-ppt-canvas';
        canvasArea.appendChild(this._canvas);
        main.appendChild(canvasArea);

        root.appendChild(main);

        this._status = document.createElement('div');
        this._status.className = 'office-statusbar';
        root.appendChild(this._status);

        this.container.appendChild(root);
        this._renderSlideList();
        this._renderCanvas();
        this._bindCanvas();
        this._setStatus(t('office.saved'));
    },

    _buildToolbar(tb) {
        const t = OfficeCore.t;
        const c = OfficeCore;
        tb.appendChild(c.tbButton(t('office.new'), t('office.new'), () => this._newDeck()));
        tb.appendChild(c.tbButton(t('office.open'), t('office.open'), () => this._pickImport()));
        tb.appendChild(c.tbButton(t('office.export'), t('office.export'), () => this.exportPptx()));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        tb.appendChild(c.tbButton('＋T', t('office.text-box'), () => this._addShape('text')));
        tb.appendChild(c.tbButton('▭', t('office.rect'), () => this._addShape('rect')));
        tb.appendChild(c.tbButton('◯', t('office.circle'), () => this._addShape('circle')));
        tb.appendChild(c.tbButton('✕', t('office.delete-shape'), () => this._deleteShape()));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        tb.appendChild(c.tbSelect(
            ['12', '16', '18', '24', '32', '40', '48', '64', '80', '96'].map(v => ({ value: v, label: v })),
            '24', v => this._setFontSize(Number(v)), t('office.font-size')
        ));
        tb.appendChild(c.tbButton('B', t('office.bold'), () => this._toggleBold()));
        tb.appendChild(c.tbColor('A', '#000000', v => this._setTextColor(v), t('office.text-color')));
        tb.appendChild(c.tbColor('▨', '#FFFFFF', v => this._setSlideBg(v), t('office.slide-bg')));
        tb.appendChild(document.createElement('span')).className = 'office-tb-sep';
        tb.appendChild(c.tbButton('⇤', t('office.align-left'), () => this._setAlign('l')));
        tb.appendChild(c.tbButton('⇹', t('office.align-center'), () => this._setAlign('ctr')));
        tb.appendChild(c.tbButton('⇥', t('office.align-right'), () => this._setAlign('r')));
    },

    // ---------- 幻灯片列表 ----------
    _renderSlideList() {
        this._slideList.innerHTML = '';
        this.doc.slides.forEach((slide, i) => {
            const item = document.createElement('div');
            item.className = 'office-ppt-slideitem' + (i === this.doc.activeSlide ? ' active' : '');
            const thumb = document.createElement('div');
            thumb.className = 'office-ppt-thumb';
            if (slide.background) thumb.style.background = slide.background;
            const sh = slide.shapes[0];
            const label = document.createElement('div');
            label.className = 'office-ppt-thumb-label';
            label.textContent = sh ? (sh.text || '').slice(0, 12) : '';
            thumb.appendChild(label);
            item.appendChild(thumb);
            const idx = document.createElement('div');
            idx.className = 'office-ppt-slideitem-idx';
            idx.textContent = String(i + 1);
            item.appendChild(idx);
            item.addEventListener('click', () => {
                this.doc.activeSlide = i;
                this._activeShape = null;
                this._renderSlideList();
                this._renderCanvas();
                this._scheduleSave();
            });
            const del = document.createElement('span');
            del.className = 'office-ppt-slideitem-del';
            del.textContent = '×';
            del.addEventListener('click', (e) => {
                e.stopPropagation();
                if (this.doc.slides.length <= 1) return;
                this.doc.slides.splice(i, 1);
                if (this.doc.activeSlide >= this.doc.slides.length) this.doc.activeSlide = this.doc.slides.length - 1;
                this._activeShape = null;
                this._renderSlideList();
                this._renderCanvas();
                this._scheduleSave();
            });
            item.appendChild(del);
            this._slideList.appendChild(item);
        });
        const add = document.createElement('div');
        add.className = 'office-ppt-addslide';
        add.textContent = '+ ' + OfficeCore.t('office.add-slide');
        add.addEventListener('click', () => this._addSlide());
        this._slideList.appendChild(add);
    },

    // ---------- 画布 ----------
    _renderCanvas() {
        const slide = this._slide();
        this._canvas.style.background = slide.background || '#FFFFFF';
        this._canvas.innerHTML = '';
        for (const sh of slide.shapes) {
            const el = document.createElement('div');
            el.className = 'office-ppt-shape office-ppt-shape-' + sh.shape;
            el.dataset.id = sh.id;
            el.style.left = sh.x + 'px';
            el.style.top = sh.y + 'px';
            el.style.width = sh.w + 'px';
            el.style.height = sh.h + 'px';
            if (sh.shape === 'circle') {
                el.style.borderRadius = '50%';
                el.style.background = (sh.fill || '#D6E4FF');
                el.style.display = 'flex';
                el.style.alignItems = 'center';
                el.style.justifyContent = 'center';
            } else if (sh.shape === 'rect') {
                el.style.background = (sh.fill || '#D6E4FF');
            }
            el.style.color = sh.color || '#1F1F1F';
            el.style.fontSize = sh.fontSize + 'px';
            el.style.fontWeight = sh.bold ? 'bold' : 'normal';
            el.style.textAlign = sh.align === 'l' ? 'left' : (sh.align === 'r' ? 'right' : 'center');
            el.textContent = sh.text || '';
            el.setAttribute('contenteditable', 'false');
            this._canvas.appendChild(el);
        }
    },

    _slide() {
        return this.doc.slides[this.doc.activeSlide] || this.doc.slides[0];
    },

    _bindCanvas() {
        this._canvas.addEventListener('pointerdown', (e) => {
            const shapeEl = e.target.closest('.office-ppt-shape');
            if (shapeEl) {
                e.preventDefault();
                const id = Number(shapeEl.dataset.id);
                this._selectShape(id, shapeEl);
                if (e.detail >= 2) {
                    this._editShapeText(shapeEl, id);
                    return;
                }
                this._drag = { id, startX: e.clientX, startY: e.clientY, ox: shapeEl.offsetLeft, oy: shapeEl.offsetTop, moved: false };
                try { shapeEl.setPointerCapture(e.pointerId); } catch (err) {}
            } else {
                this._activeShape = null;
                this._canvas.querySelectorAll('.office-ppt-shape').forEach(s => s.classList.remove('selected'));
            }
        });
        this._canvas.addEventListener('pointermove', (e) => {
            if (!this._drag) return;
            e.preventDefault();
            const d = this._drag;
            const slide = this._slide();
            const shape = slide.shapes.find(s => s.id === d.id);
            if (!shape) return;
            const rect = this._canvas.getBoundingClientRect();
            const scaleX = rect.width > 0 ? this._canvas.offsetWidth / rect.width : 1;
            const scaleY = rect.height > 0 ? this._canvas.offsetHeight / rect.height : 1;
            const nx = Math.max(0, Math.min(this._canvas.offsetWidth - 30, d.ox + (e.clientX - d.startX) * scaleX));
            const ny = Math.max(0, Math.min(this._canvas.offsetHeight - 30, d.oy + (e.clientY - d.startY) * scaleY));
            shape.x = Math.round(nx);
            shape.y = Math.round(ny);
            const el = this._canvas.querySelector('[data-id="' + d.id + '"]');
            if (el) { el.style.left = shape.x + 'px'; el.style.top = shape.y + 'px'; }
            d.moved = true;
        });
        const endDrag = () => {
            if (this._drag && this._drag.moved) {
                this._scheduleSave();
                this._setStatus(OfficeCore.t('office.saved'));
            }
            this._drag = null;
        };
        this._canvas.addEventListener('pointerup', endDrag);
        this._canvas.addEventListener('pointercancel', endDrag);
    },

    _selectShape(id, el) {
        this._activeShape = id;
        this._canvas.querySelectorAll('.office-ppt-shape').forEach(s => s.classList.remove('selected'));
        el.classList.add('selected');
    },

    _editShapeText(el, id) {
        const slide = this._slide();
        const shape = slide.shapes.find(s => s.id === id);
        if (!shape) return;
        el.setAttribute('contenteditable', 'true');
        el.focus();
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        const done = () => {
            el.setAttribute('contenteditable', 'false');
            shape.text = el.textContent || '';
            el.removeEventListener('blur', done);
            this._scheduleSave();
            this._setStatus(OfficeCore.t('office.saved'));
        };
        el.addEventListener('blur', done);
    },

    // ---------- 形状操作 ----------
    _addShape(kind) {
        const slide = this._slide();
        this.doc._shapeSeq = this.doc._shapeSeq || slide.shapes.length + 1;
        const id = ++this.doc._shapeSeq;
        const shape = {
            id: id, shape: kind,
            x: 120 + (slide.shapes.length % 3) * 30, y: 120 + (slide.shapes.length % 3) * 30,
            w: kind === 'circle' ? 160 : 320, h: kind === 'circle' ? 160 : (kind === 'text' ? 80 : 120),
            text: kind === 'text' ? '文本' : '',
            fontSize: kind === 'text' ? 28 : 18, bold: false, color: '#1F1F1F',
            align: 'ctr', fill: '#D6E4FF'
        };
        if (kind === 'text') shape.fill = null;
        slide.shapes.push(shape);
        this._activeShape = id;
        this._renderCanvas();
        this._scheduleSave();
    },

    _deleteShape() {
        if (!this._activeShape) return;
        const slide = this._slide();
        const idx = slide.shapes.findIndex(s => s.id === this._activeShape);
        if (idx >= 0) {
            slide.shapes.splice(idx, 1);
            this._activeShape = null;
            this._renderCanvas();
            this._scheduleSave();
        }
    },

    _activeShapeObj() {
        if (!this._activeShape) return null;
        return this._slide().shapes.find(s => s.id === this._activeShape) || null;
    },

    _setFontSize(size) {
        const shape = this._activeShapeObj();
        if (!shape) return;
        shape.fontSize = size;
        const el = this._canvas.querySelector('[data-id="' + shape.id + '"]');
        if (el) el.style.fontSize = size + 'px';
        this._scheduleSave();
    },

    _toggleBold() {
        const shape = this._activeShapeObj();
        if (!shape) return;
        shape.bold = !shape.bold;
        const el = this._canvas.querySelector('[data-id="' + shape.id + '"]');
        if (el) el.style.fontWeight = shape.bold ? 'bold' : 'normal';
        this._scheduleSave();
    },

    _setTextColor(color) {
        const shape = this._activeShapeObj();
        if (!shape) return;
        shape.color = color;
        const el = this._canvas.querySelector('[data-id="' + shape.id + '"]');
        if (el) el.style.color = color;
        this._scheduleSave();
    },

    _setAlign(align) {
        const shape = this._activeShapeObj();
        if (!shape) return;
        shape.align = align;
        const el = this._canvas.querySelector('[data-id="' + shape.id + '"]');
        if (el) el.style.textAlign = align === 'l' ? 'left' : (align === 'r' ? 'right' : 'center');
        this._scheduleSave();
    },

    _setSlideBg(color) {
        const slide = this._slide();
        slide.background = color === '#FFFFFF' ? null : color;
        this._canvas.style.background = slide.background || '#FFFFFF';
        this._renderSlideList();
        this._scheduleSave();
    },

    // ---------- 幻灯片操作 ----------
    _addSlide() {
        this.doc.slides.push({ background: null, shapes: [] });
        this.doc.activeSlide = this.doc.slides.length - 1;
        this._activeShape = null;
        this._renderSlideList();
        this._renderCanvas();
        this._scheduleSave();
    },

    _newDeck() {
        // 新建 = 新的未命名演示文稿，不覆盖已打开的文件
        this._saveNow();
        this._fileId = null;
        this._pendingLoad = false;
        this._loadToken = (this._loadToken || 0) + 1;
        this.doc = {
            slides: [{ background: null, shapes: [{ id: 1, x: 120, y: 200, w: 560, h: 120, text: '新演示文稿', fontSize: 48, bold: true, color: null, align: 'ctr', shape: 'text' }] }],
            activeSlide: 0, _shapeSeq: 2
        };
        this._activeShape = null;
        this._renderSlideList();
        this._renderCanvas();
        this._saveNow();
        this._setStatus(OfficeCore.t('office.new-created'));
    },

    // ---------- 导入 / 导出 ----------
    _pickImport() {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.pptx';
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
        return OfficeFormat.parsePptx(buffer).then((parsed) => {
            if (parsed && parsed.slides && parsed.slides.length) {
                const slides = parsed.slides.map(s => {
                    return {
                        background: s.background,
                        shapes: s.shapes.map((sh, i) => ({
                            id: i + 1, shape: 'text',
                            x: Math.round(sh.x / 1000 * 960), y: Math.round(sh.y / 1000 * 540),
                            w: Math.round(sh.w / 1000 * 960), h: Math.round(sh.h / 1000 * 540),
                            text: sh.text || '', fontSize: sh.fontSize || 24, bold: !!sh.bold,
                            color: sh.color || '#1F1F1F', align: 'ctr', fill: null
                        }))
                    };
                });
                this.doc = { slides: slides, activeSlide: 0, _shapeSeq: slides.length + 1 };
                this._activeShape = null;
                this._renderSlideList();
                this._renderCanvas();
                this._saveNow();
                return true;
            }
            this._setStatus(OfficeCore.t('office.import-failed'));
            return false;
        }).catch(() => { this._setStatus(OfficeCore.t('office.import-failed')); return false; });
    },

    exportPptx() {
        this._saveNow();
        const slides = this.doc.slides.map(s => ({
            background: s.background,
            shapes: s.shapes.map(sh => ({
                x: Math.round(sh.x / 960 * 1000), y: Math.round(sh.y / 540 * 1000),
                w: Math.round(sh.w / 960 * 1000), h: Math.round(sh.h / 540 * 1000),
                text: sh.text || '', fontSize: sh.fontSize || 24, bold: !!sh.bold,
                color: sh.color, align: sh.align === 'l' ? 'l' : (sh.align === 'r' ? 'r' : 'ctr')
            }))
        }));
        OfficeFormat.exportPptx({ slides: slides }).then((blob) => {
            const name = 'RynoOS演示-' + new Date().toISOString().slice(0, 10) + '.pptx';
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
                const slides = this.doc.slides.map(s => ({
                    background: s.background,
                    shapes: s.shapes.map(sh => ({
                        x: Math.round(sh.x / 960 * 1000), y: Math.round(sh.y / 540 * 1000),
                        w: Math.round(sh.w / 960 * 1000), h: Math.round(sh.h / 540 * 1000),
                        text: sh.text || '', fontSize: sh.fontSize || 24, bold: !!sh.bold,
                        color: sh.color, align: sh.align === 'l' ? 'l' : (sh.align === 'r' ? 'r' : 'ctr')
                    }))
                }));
                OfficeCore.saveDocToFs(this._fileId, OfficeFormat.exportPptx({ slides: slides }));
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
    window.PPTApp = PPTApp;
}
