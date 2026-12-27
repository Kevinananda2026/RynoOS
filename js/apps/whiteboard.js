/**
 * RynoOS 白板 — 内置教学白板应用
 *
 * Copyright (C) 2026 KevinAnanda2026 / RynoOS contributors
 *
 * This file is part of RynoOS.
 * RynoOS is free software: you can redistribute it and/or modify it
 * under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * RynoOS is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or
 * FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License
 * for more details: <https://www.gnu.org/licenses/>.
 *
 * Upstream project FluentOS-On-Web by YoYoPAN1115 is MIT licensed; its
 * copyright and permission notice are preserved in the project LICENSE.
 * All toolbar glyphs below are original inline SVG artwork drawn for RynoOS.
 *
 * Privacy: every page, stroke, image and preference is stored ONLY in
 * localStorage on this device. This app performs no network request at all.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const WhiteboardApp = {
    STORAGE_KEY: 'rynoos.whiteboard.v1',
    ROLLCALL_KEY: 'rynoos.whiteboard.rollcall',
    MAX_UNDO: 40,

    windowId: null,
    container: null,
    root: null,
    boardEl: null,
    canvas: null,
    ctx: null,
    W: 0,
    H: 0,

    doc: null,
    settings: null,
    tool: 'pen',
    shape: 'line',
    panel: 'pen',
    modal: null,
    collapsed: false,
    immersive: false,
    selectedId: null,
    spotlight: false,
    spotlightAt: { x: .5, y: .5 },
    focusOn: false,
    _drawing: null,
    _moving: null,
    _eraseGesture: false,
    _images: new Map(),
    _undo: [],
    _redo: [],
    _saveTimer: null,
    _clockTimer: null,
    _tickTimer: null,
    _toastTimer: null,
    _resizeObserver: null,
    _unsubscribeLanguage: null,
    _textEditor: null,

    timer: { mode: 'countdown', h: 0, m: 5, s: 0, remaining: 300, running: false, endAt: 0, elapsed: 0, zoom: false },
    rollcall: { list: '', result: '', rolling: false },

    BG_COLORS: { green: '#1d3a32', black: '#171d1a', white: '#f5f6f2' },
    PALETTE: ['#ffffff', '#e5484d', '#2f6bff', '#111318', '#f5c451', '#22c55e'],

    /* ------------------------------ 原创线性图标 ------------------------------ */
    ICONS: {
        cursor: '<path d="M5 3l14 9-6.5 1.2L9.5 20 5 3z"/>',
        pen: '<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z"/><path d="M14.5 6.5l3 3"/>',
        eraser: '<path d="M8 20h12"/><path d="M15.5 4.5l4 4a2 2 0 0 1 0 2.8L12 19H7l-3.5-3.5a2 2 0 0 1 0-2.8l9-9a2 2 0 0 1 3 0z"/>',
        shape: '<circle cx="7" cy="7" r="3.4"/><rect x="13" y="3.6" width="7" height="7" rx="1"/><path d="M7 14l4 7H3l4-7z"/>',
        book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>',
        focus: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="8.2" stroke-dasharray="3 3"/>',
        tools: '<path d="M14.5 6.5a4 4 0 0 0-5.2 5.2L4 17v3h3l5.3-5.3a4 4 0 0 0 5.2-5.2l-2.7 2.7-2.2-.6-.6-2.2 2.7-2.9z"/>',
        more: '<circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
        rollcall: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 8h5M16 12h5M16 16h3"/>',
        timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
        cast: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 20h8M12 17v3"/><path d="M9 10l3-3 3 3-3 3-3-3z"/>',
        collapse: '<path d="M6 9l6 6 6-6"/>',
        expand: '<path d="M6 15l6-6 6 6"/>',
        courseware: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v18H6.5A2.5 2.5 0 0 1 4 18.5V5.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v18h4.5A2.5 2.5 0 0 0 20 18.5V5.5z"/>',
        media: '<path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
        fullscreen: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
        exitFullscreen: '<path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/>',
        prev: '<path d="M15 5l-7 7 7 7"/>',
        next: '<path d="M9 5l7 7-7 7"/>',
        close: '<path d="M6 6l12 12M18 6L6 18"/>',
        undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12" transform="translate(0,-3)"/>',
        redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a6 6 0 0 0 0 12" transform="translate(0,-3)"/>',
        trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
        copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        download: '<path d="M12 3v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
        upload: '<path d="M12 17V5M7 9l5-5 5 5"/><path d="M4 20h16"/>',
        text: '<path d="M5 5h14M12 5v14M9 19h6"/>',
        save: '<path d="M5 4h12l2 2v14H5V4z"/><path d="M8 4v6h8V4M8 20v-6h8v6"/>',
        camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4V8z"/><circle cx="12" cy="13" r="3.4"/>',
        background: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/>',
        fill: '<path d="M9 3l9 9-7 7-9-9 7-7z"/><path d="M5 16l6 6"/><path d="M18 15c1.4 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .6-2 2-4z"/>',
        line: '<path d="M4 19L20 5"/>',
        arrow: '<path d="M4 19L20 5M13 5h7v7"/>',
        rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>',
        ellipse: '<ellipse cx="12" cy="12" rx="8" ry="6"/>',
        triangle: '<path d="M12 4l8 16H4L12 4z"/>',
        grid: '<path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
        play: '<path d="M8 5l11 7-11 7V5z"/>',
        pause: '<path d="M8 5h3v14H8zM14 5h3v14h-3z"/>',
        reset: '<path d="M4 12a8 8 0 1 0 3-6.2L4 9"/><path d="M4 4v5h5"/>',
        zoom: '<path d="M9 3H3v6M15 3h6v6M9 21H3v-6M15 21h6v-6"/>',
        check: '<path d="M5 12l5 5L20 7"/>',
        laser: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'
    },

    icon(name, cls = '') {
        const body = this.ICONS[name] || this.ICONS.more;
        return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
    },

    L(key, params) {
        const full = 'whiteboard.' + key;
        const values = params || {};
        let text = t(full, values);
        if (text === full) {
            // 当前语言尚未收录该文案时回退到英文 / 简体中文，避免界面出现裸键名
            const dict = (typeof I18n !== 'undefined' && I18n.translations) || {};
            const isTw = typeof I18n !== 'undefined' && I18n.currentLang === 'zh-TW';
            // 繁中优先回退简体再转繁体；其它语言优先回退英文
            const fallback = isTw ? (dict.zh?.[full] ?? dict.en?.[full]) : (dict.en?.[full] ?? dict.zh?.[full]);
            if (fallback) {
                text = (isTw && typeof I18n !== 'undefined' && typeof I18n.zhTw === 'function')
                    ? I18n.zhTw(fallback) : fallback;
                Object.keys(values).forEach(k => { text = text.replace(`{${k}}`, values[k]); });
            }
        }
        return text === full ? key : text;
    },

    esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    /* ------------------------------ 数据（全部本地） ------------------------------ */
    defaultDoc() {
        return {
            version: 1,
            activePage: 0,
            pages: [this.newPageData()]
        };
    },

    newPageData() {
        return { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), background: 'green', image: null, strokes: [] };
    },

    defaultSettings() {
        return {
            color: '#ffffff', width: 4, eraserSize: 22,
            smooth: true, snap: true, fill: false, lastColor: '#ffffff',
            textSize: 26
        };
    },

    load() {
        let saved = null;
        try {
            if (typeof Storage !== 'undefined' && Storage.get) saved = Storage.get(this.STORAGE_KEY, null);
        } catch (_) { /* fall through to local read */ }
        if (!saved) {
            try { saved = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || 'null'); } catch (_) { saved = null; }
        }
        if (saved && Array.isArray(saved.pages) && saved.pages.length) {
            this.doc = saved;
            saved.pages.forEach(p => {
                if (!Array.isArray(p.strokes)) p.strokes = [];
                if (!p.background) p.background = 'green';
            });
            this.doc.activePage = Math.min(Math.max(0, Number(this.doc.activePage) || 0), this.doc.pages.length - 1);
        } else {
            this.doc = this.defaultDoc();
        }
        this.settings = Object.assign(this.defaultSettings(), (saved && saved.settings) || {});
        try { this.rollcall.list = localStorage.getItem(this.ROLLCALL_KEY) || ''; } catch (_) { /* ignore */ }
    },

    save() {
        this.doc.settings = this.settings;
        try {
            const ok = (typeof Storage !== 'undefined' && Storage.set)
                ? Storage.set(this.STORAGE_KEY, this.doc)
                : (localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.doc)), true);
            if (!ok) this.toast(this.L('msg.storageFull'));
            return ok;
        } catch (error) {
            this.toast(this.L('msg.storageFull'));
            return false;
        }
    },

    scheduleSave() {
        clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => this.save(), 450);
    },

    page() { return this.doc.pages[this.doc.activePage]; },

    /* ------------------------------ 生命周期 ------------------------------ */
    init(windowId) {
        this.windowId = windowId || ('window-' + Date.now());
        this.container = document.getElementById(`${this.windowId}-content`);
        if (!this.container) return;

        this._teardown();
        this.load();
        this.tool = 'pen';
        this.panel = 'pen';
        this.modal = null;
        this.collapsed = false;
        this.immersive = false;
        this.selectedId = null;
        this.spotlight = false;
        this.focusOn = false;
        this._undo = [];
        this._redo = [];
        this._images.clear();

        this.render();
        this._bindWindowKeys();
        this._bindFullscreenSync();

        this._unsubscribeLanguage?.();
        this._unsubscribeLanguage = (typeof State !== 'undefined' && State.on)
            ? State.on('languageChange', () => { if (this.root?.isConnected) this.render(); })
            : null;
    },

    openData() { /* 白板不需要外部文件参数 */ },

    beforeClose() {
        this.save();
        this._teardown();
        return true;
    },

    _teardown() {
        clearTimeout(this._saveTimer);
        clearInterval(this._clockTimer);
        clearInterval(this._tickTimer);
        clearTimeout(this._toastTimer);
        clearInterval(this._rollSpin);
        this._rollSpin = null;
        if (this.rollcall) this.rollcall.rolling = false;
        if (this._resizeHandler) {
            window.removeEventListener('resize', this._resizeHandler);
            this._resizeHandler = null;
        }
        if (this._fullscreenHandler) {
            document.removeEventListener('fullscreenchange', this._fullscreenHandler);
            this._fullscreenHandler = null;
        }
        this._resizeObserver?.disconnect();
        this._resizeObserver = null;
        this._unsubscribeLanguage?.();
        this._unsubscribeLanguage = null;
        if (this.immersive) this._setImmersive(false);
        if (this.root && this._keyHandler) this.root.removeEventListener('keydown', this._keyHandler);
        this._keyHandler = null;
        if (document.fullscreenElement && this.root?.contains(document.fullscreenElement)) {
            document.exitFullscreen?.().catch(() => {});
        }
    },

    _bindFullscreenSync() {
        if (this._fullscreenHandler) return;
        // 用户按 Esc / F11 退出浏览器全屏时，同步把白板收回窗口，避免卡在 body 上
        this._fullscreenHandler = () => {
            if (this.immersive && !document.fullscreenElement) this._setImmersive(false);
        };
        document.addEventListener('fullscreenchange', this._fullscreenHandler);
    },

    _bindWindowKeys() {
        if (!this.root || this._keyHandler) return;
        this._keyHandler = (event) => this._onKey(event);
        this.root.addEventListener('keydown', this._keyHandler);
    },

    /* ------------------------------ 骨架渲染 ------------------------------ */
    render() {
        const wasImmersive = this.immersive;
        const host = wasImmersive ? document.body : this.container;
        if (this.root) this.root.remove();

        const root = document.createElement('div');
        root.className = 'rwb-root' + (wasImmersive ? ' rwb-immersive' : '') + (this.collapsed ? ' rwb-collapsed' : '');
        root.tabIndex = -1;
        root.dataset.tool = this.tool;
        root.innerHTML = `
            <div class="rwb-board" data-rw-board>
                <canvas class="rwb-canvas" data-rw-canvas></canvas>
                <div class="rwb-overlay" data-rw-overlay></div>
            </div>
            <div class="rwb-topbar"><span class="rwb-brand">RynoOS Whiteboard · ${this.esc(this.L('brand.localOnly'))}</span></div>
            <div class="rwb-hud-clock">
                <button class="rwb-round-btn" data-act="act:close" title="${this.esc(this.L('action.close'))}">${this.icon('close')}</button>
                <span class="rwb-clock-pill" data-rw-clock>--:--</span>
            </div>
            <div class="rwb-hud-page" data-rw-page></div>
            <div class="rwb-toast" data-rw-toast></div>
            <div class="rwb-dock-wrap">
                <div class="rwb-dock rwb-dock-left">
                    ${this._toolBtn('left:courseware', 'courseware', 'left.courseware')}
                    ${this._toolBtn('left:media', 'media', 'left.media')}
                    ${this._toolBtn('left:fullscreen', 'fullscreen', 'left.fullscreen')}
                </div>
                <div class="rwb-dock rwb-dock-center">
                    ${this._toolBtn('tool:cursor', 'cursor', 'tool.cursor')}
                    ${this._toolBtn('tool:pen', 'pen', 'tool.pen')}
                    ${this._toolBtn('tool:eraser', 'eraser', 'tool.eraser')}
                    ${this._toolBtn('tool:shape', 'shape', 'tool.shape')}
                    ${this._toolBtn('tool:book', 'book', 'tool.book')}
                    ${this._toolBtn('tool:focus', 'focus', 'tool.focus')}
                    ${this._toolBtn('tool:tools', 'tools', 'tool.tools')}
                    ${this._toolBtn('tool:more', 'more', 'tool.more')}
                    ${this._toolBtn('tool:rollcall', 'rollcall', 'tool.rollcall')}
                    ${this._toolBtn('tool:timer', 'timer', 'tool.timer')}
                    ${this._toolBtn('tool:cast', 'cast', 'tool.cast')}
                    ${this._toolBtn('tool:collapse', 'collapse', 'tool.collapse')}
                </div>
                <button class="rwb-round-btn rwb-expand" data-act="tool:expand" title="${this.esc(this.L('tool.expand'))}">${this.icon('expand')}</button>
                <div class="rwb-dock rwb-dock-right">
                    ${this._toolBtn('page:prev', 'prev', 'page.prev')}
                    ${this._toolBtn('page:next', 'next', 'page.next')}
                </div>
            </div>
            <div data-rw-panel></div>
            <div data-rw-modal></div>
        `;
        host.appendChild(root);
        this.root = root;
        this._keyHandler = null; // 每次重建 root 后必须重新绑定键盘监听
        this.boardEl = root.querySelector('[data-rw-board]');
        this.canvas = root.querySelector('[data-rw-canvas]');
        this.ctx = this.canvas.getContext('2d');

        this._bindEvents();
        this._bindWindowKeys();
        this._syncAll();
        this._startClock();
        this._startTick();
        requestAnimationFrame(() => this._resize());
    },

    _toolBtn(act, iconName, labelKey) {
        return `<button class="rwb-tool" data-act="${act}" title="${this.esc(this.L(labelKey))}">${this.icon(iconName)}<span>${this.esc(this.L(labelKey))}</span></button>`;
    },

    _syncAll() {
        if (!this.root) return;
        this._syncToolbar();
        this._syncHud();
        this._renderPanel();
        this._renderModal();
        this._draw();
    },

    _syncToolbar() {
        if (!this.root) return;
        const activeAct = {
            cursor: 'tool:cursor', pen: 'tool:pen', eraser: 'tool:eraser', shape: 'tool:shape', text: 'tool:tools'
        }[this.tool];
        this.root.querySelectorAll('.rwb-tool').forEach(btn => {
            const act = btn.dataset.act || '';
            const isTool = act.startsWith('tool:');
            btn.classList.toggle('rwb-active', isTool && act === activeAct);
            btn.classList.toggle('rwb-toggle-on', act === 'tool:focus' && this.focusOn);
            if (act === 'tool:collapse') btn.classList.toggle('rwb-on', this.collapsed);
            if (act === 'left:fullscreen') {
                const label = this.immersive ? 'left.exitFullscreen' : 'left.fullscreen';
                btn.querySelector('span').textContent = this.L(label);
                btn.title = this.L(label);
            }
            if (act === 'tool:more' && this.panel === 'more') btn.classList.add('rwb-on');
            if (act === 'tool:tools' && this.panel === 'tools') btn.classList.add('rwb-on');
            if (act === 'tool:book' && this.panel === 'book') btn.classList.add('rwb-on');
            if (act === 'tool:shape' && this.panel === 'shape') btn.classList.add('rwb-on');
        });
        this.root.dataset.tool = this.tool;
        this.root.classList.toggle('rwb-collapsed', this.collapsed);
    },

    _syncHud() {
        if (!this.root) return;
        const indicator = this.root.querySelector('[data-rw-page]');
        if (indicator) indicator.textContent = this.L('page.of', { n: this.doc.activePage + 1, total: this.doc.pages.length });
        this._updateClock();
    },

    _updateClock() {
        const el = this.root?.querySelector('[data-rw-clock]');
        if (!el) return;
        const now = new Date();
        el.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    },

    _startClock() {
        clearInterval(this._clockTimer);
        this._clockTimer = setInterval(() => {
            if (!this.root?.isConnected) return clearInterval(this._clockTimer);
            this._updateClock();
        }, 15000);
    },

    _startTick() {
        clearInterval(this._tickTimer);
        this._tickTimer = setInterval(() => {
            if (!this.root?.isConnected) return clearInterval(this._tickTimer);
            if (this.timer.running) this._updateTimerDisplay();
        }, 250);
    },

    /* ------------------------------ 事件绑定 ------------------------------ */
    _bindEvents() {
        const root = this.root;
        root.addEventListener('click', (event) => this._onClick(event));
        root.addEventListener('input', (event) => this._onInput(event));
        root.addEventListener('change', (event) => this._onChange(event));
        root.addEventListener('pointerdown', (event) => {
            if (!event.target.closest('.rwb-dock-wrap, .rwb-popover, .rwb-modal, .rwb-hud-clock, .rwb-text-editor')) {
                root.focus({ preventScroll: true });
            }
        });

        const canvas = this.canvas;
        canvas.addEventListener('pointerdown', (e) => this._pointerDown(e));
        canvas.addEventListener('pointermove', (e) => this._pointerMove(e));
        canvas.addEventListener('pointerup', (e) => this._pointerUp(e));
        canvas.addEventListener('pointercancel', (e) => this._pointerUp(e));
        canvas.addEventListener('pointerleave', (e) => { if (this.focusOn) this.spotlightAt = { x: .5, y: .5 }; });

        if (typeof ResizeObserver !== 'undefined') {
            this._resizeObserver?.disconnect();
            this._resizeObserver = new ResizeObserver(() => this._resize());
            this._resizeObserver.observe(this.boardEl);
        } else {
            if (!this._resizeHandler) this._resizeHandler = () => this._resize();
            window.addEventListener('resize', this._resizeHandler);
        }
    },

    _onClick(event) {
        // 只有点在遮罩空白处才关闭弹窗；卡片内的输入框 / 空白处不得误关
        if (event.target.classList?.contains('rwb-modal-layer')) { this._closeModal(); return; }
        const target = event.target.closest('[data-act]');
        if (!target || !this.root.contains(target)) {
            if (this.panel && !event.target.closest('.rwb-popover, .rwb-modal')) this._closePanel();
            return;
        }
        const act = target.dataset.act || '';
        const [group, value] = [act.slice(0, act.indexOf(':')), act.slice(act.indexOf(':') + 1)];

        if (group === 'tool') return this._handleTool(value);
        if (group === 'left') return this._handleLeft(value);
        if (group === 'page') return this._handlePage(value);
        if (group === 'panel') return this._closePanel();
        if (group === 'color') return this._setColor(value);
        if (group === 'bg') return this._setBackground(value);
        if (group === 'shape') return this._setShape(value);
        if (group === 'toggle') return this._toggle(value);
        if (group === 'act') return this._act(value);
        if (group === 'timer') return this._timerAct(value);
        if (group === 'roll') return this._rollAct(value);
        if (group === 'modal') return this._closeModal();
    },

    _onInput(event) {
        const el = event.target;
        const range = el.dataset ? el.dataset.range : null;
        if (range) {
            const num = Number(el.value);
            if (range === 'width') this.settings.width = num;
            if (range === 'eraser') this.settings.eraserSize = num;
            if (range === 'text') this.settings.textSize = num;
            const out = this.root.querySelector(`[data-range-value="${range}"]`);
            if (out) out.textContent = String(num);
            this.scheduleSave();
            return;
        }
        if (el.dataset && el.dataset.rollList !== undefined) {
            this.rollcall.list = el.value;
            try { localStorage.setItem(this.ROLLCALL_KEY, el.value); } catch (_) { /* ignore */ }
        }
    },

    _onChange(event) {
        const el = event.target;
        if (el.dataset && el.dataset.color !== undefined) {
            this._setColor(el.value);
        }
    },

    _handleTool(value) {
        if (value === 'collapse') { this.collapsed = true; this._closePanel(); this._syncToolbar(); return; }
        if (value === 'expand') { this.collapsed = false; this._syncToolbar(); return; }
        if (value === 'cast') { this._setImmersive(!this.immersive); return; }
        if (value === 'focus') {
            this.focusOn = !this.focusOn;
            if (this.focusOn) { this.tool = 'pen'; this._openPanel('focus'); }
            this._syncToolbar(); this._draw();
            return;
        }
        if (value === 'timer') { this._openModal('timer'); return; }
        if (value === 'rollcall') { this._openModal('rollcall'); return; }

        const panelByTool = { pen: 'pen', eraser: 'eraser', shape: 'shape', book: 'book', tools: 'tools', more: 'more', cursor: null };
        this.tool = value;
        this.selectedId = null;
        if (value === 'cursor') this._closePanel();
        else this._openPanel(panelByTool[value] || value);
        this._syncToolbar();
        this._draw();
    },

    _handleLeft(value) {
        if (value === 'fullscreen') { this._setImmersive(!this.immersive); return; }
        if (value === 'courseware') { this._openPanel('courseware', 'left'); return; }
        if (value === 'media') this._importImage();
    },

    _handlePage(value) {
        if (value === 'prev') this._gotoPage(this.doc.activePage - 1);
        else if (value === 'next') this._gotoPage(this.doc.activePage + 1);
        else if (value.startsWith('goto:')) this._gotoPage(Number(value.slice(5)));
    },

    _gotoPage(index) {
        if (index < 0 || index >= this.doc.pages.length) return;
        this.doc.activePage = index;
        this.selectedId = null;
        this._undo = []; this._redo = [];
        this._syncHud(); this._renderPanel(); this._draw(); this.scheduleSave();
    },

    _setColor(color) {
        if (!/^#[0-9a-fA-F]{6}$/.test(color)) return;
        this.settings.color = color;
        this.settings.lastColor = color;
        if (this.tool !== 'pen' && this.tool !== 'shape' && this.tool !== 'text') this.tool = 'pen';
        this._syncToolbar(); this._renderPanel(); this.scheduleSave();
    },

    _setBackground(value) {
        this.page().background = value;
        if (value === 'white' && this.settings.color === '#ffffff') this.settings.color = '#111318';
        if (value !== 'white' && this.settings.color === '#111318') this.settings.color = '#ffffff';
        this._renderPanel(); this._draw(); this.scheduleSave();
    },

    _setShape(value) {
        this.shape = value;
        this.tool = 'shape';
        this._syncToolbar(); this._renderPanel();
    },

    _toggle(value) {
        if (value === 'smooth') this.settings.smooth = !this.settings.smooth;
        if (value === 'snap') this.settings.snap = !this.settings.snap;
        if (value === 'fill') this.settings.fill = !this.settings.fill;
        if (value === 'spotlight') { this.focusOn = !this.focusOn; this._draw(); }
        this._syncToolbar(); this._renderPanel(); this.scheduleSave();
    },

    _act(value) {
        switch (value) {
            case 'undo': this.undo(); break;
            case 'redo': this.redo(); break;
            case 'clear': this._clearPage(); break;
            case 'newPage': this._addPage(); break;
            case 'copyPage': this._copyPage(); break;
            case 'deletePage': this._deletePage(); break;
            case 'export': this._exportPng(); break;
            case 'import': this._importImage(); break;
            case 'text': this.tool = 'text'; this._closePanel(); this._syncToolbar(); this.toast(this.L('msg.textHint')); break;
            case 'save': this.save(); this.toast(this.L('msg.saved')); break;
            case 'deleteSelected': this._deleteSelected(); break;
            case 'close': this._closeApp(); break;
            case 'reset': break;
        }
    },

    _closeApp() {
        if (this.immersive) { this._setImmersive(false); return; }
        // closeWindow 接收窗口 id 字符串，不是窗口对象
        if (typeof WindowManager !== 'undefined' && typeof WindowManager.closeWindow === 'function' && this.windowId) {
            WindowManager.closeWindow(this.windowId);
        }
    },

    /* ------------------------------ 面板 ------------------------------ */
    _openPanel(name, anchor = 'center') {
        this.panel = name;
        this.panelAnchor = anchor;
        this._renderPanel();
    },

    _closePanel() {
        this.panel = null;
        const slot = this.root?.querySelector('[data-rw-panel]');
        if (slot) slot.innerHTML = '';
        this._syncToolbar();
    },

    _renderPanel() {
        const slot = this.root?.querySelector('[data-rw-panel]');
        if (!slot) return;
        if (!this.panel) { slot.innerHTML = ''; return; }
        const anchor = this.panelAnchor === 'left' ? 'rwb-anchor-left' : this.panelAnchor === 'right' ? 'rwb-anchor-right' : 'rwb-anchor-center';
        const body = this._panelBody(this.panel);
        if (!body) { slot.innerHTML = ''; return; }
        slot.innerHTML = `<div class="rwb-popover ${anchor}">
            <div class="rwb-pop-head"><strong>${this.esc(this.L('panel.' + this.panel))}</strong>
            <button class="rwb-icon-btn" data-act="panel:close" title="${this.esc(this.L('action.close'))}">${this.icon('close')}</button></div>
            ${body}
        </div>`;
        if (this.panel === 'courseware') requestAnimationFrame(() => this._drawThumbs());
    },

    _panelBody(name) {
        const s = this.settings;
        const toggle = (key, labelKey) => `<button class="rwb-switch ${s[key] ? 'rwb-on' : ''}" data-act="toggle:${key}" aria-label="${this.esc(this.L(labelKey))}"></button><span class="rwb-switch-label">${this.esc(this.L(labelKey))}</span>`;
        const swatches = this.PALETTE.map(c => `<button class="rwb-swatch ${s.color.toLowerCase() === c.toLowerCase() ? 'rwb-selected' : ''}" style="background:${c}" data-act="color:${c}" title="${c}"></button>`).join('');

        switch (name) {
            case 'pen': return `
                <div class="rwb-swatches">${swatches}<input class="rwb-color-input" type="color" data-color value="${this.esc(s.color)}" title="${this.esc(this.L('label.customColor'))}"></div>
                <div class="rwb-row"><label>${this.esc(this.L('label.thickness'))}</label>
                    <input class="rwb-range" type="range" min="1" max="40" value="${s.width}" data-range="width">
                    <span class="rwb-value" data-range-value="width">${s.width}</span></div>
                <div class="rwb-row">${toggle('smooth', 'label.beautify')}</div>
                <div class="rwb-row">${toggle('snap', 'label.snap')}</div>`;

            case 'eraser': return `
                <div class="rwb-pop-title">${this.esc(this.L('msg.eraseHint'))}</div>
                <div class="rwb-row"><label>${this.esc(this.L('label.size'))}</label>
                    <input class="rwb-range" type="range" min="8" max="90" value="${s.eraserSize}" data-range="eraser">
                    <span class="rwb-value" data-range-value="eraser">${s.eraserSize}</span></div>
                <button class="rwb-ghost-btn" data-act="act:clear">${this.esc(this.L('action.clearPage'))}</button>`;

            case 'shape': return `
                <div class="rwb-grid rwb-grid-5">
                    ${[['line', 'line'], ['arrow', 'arrow'], ['rect', 'rect'], ['ellipse', 'ellipse'], ['triangle', 'triangle']].map(([id, ic]) =>
                        `<button class="rwb-tile ${this.shape === id ? 'rwb-selected' : ''}" data-act="shape:${id}">${this.icon(ic)}<span>${this.esc(this.L('shape.' + id))}</span></button>`).join('')}
                </div>
                <div class="rwb-swatches" style="margin-top:12px">${swatches}<input class="rwb-color-input" type="color" data-color value="${this.esc(s.color)}"></div>
                <div class="rwb-row">${toggle('fill', 'label.fill')}</div>`;

            case 'book': return `
                <div class="rwb-grid rwb-grid-2">
                    ${['grid', 'dots', 'tianzi', 'lines4'].map(id =>
                        `<button class="rwb-tile ${this.page().background === id ? 'rwb-selected' : ''}" data-act="bg:${id}">${this.icon(id === 'lines4' ? 'text' : 'grid')}<span>${this.esc(this.L('bg.' + id))}</span></button>`).join('')}
                </div>`;

            case 'focus': return `
                <div class="rwb-pop-title">${this.esc(this.L('msg.focusHint'))}</div>
                <div class="rwb-row">${toggle('spotlight', 'label.spotlight')}</div>
                <div class="rwb-row"><label>${this.esc(this.L('label.thickness'))}</label>
                    <input class="rwb-range" type="range" min="1" max="40" value="${s.width}" data-range="width">
                    <span class="rwb-value" data-range-value="width">${s.width}</span></div>`;

            case 'tools': return `
                <div class="rwb-grid rwb-grid-4">
                    <button class="rwb-tile" data-act="act:undo">${this.icon('undo')}<span>${this.esc(this.L('action.undo'))}</span></button>
                    <button class="rwb-tile" data-act="act:redo">${this.icon('redo')}<span>${this.esc(this.L('action.redo'))}</span></button>
                    <button class="rwb-tile" data-act="act:text">${this.icon('text')}<span>${this.esc(this.L('action.text'))}</span></button>
                    <button class="rwb-tile" data-act="act:save">${this.icon('save')}<span>${this.esc(this.L('action.save'))}</span></button>
                    <button class="rwb-tile" data-act="act:newPage">${this.icon('plus')}<span>${this.esc(this.L('action.newPage'))}</span></button>
                    <button class="rwb-tile" data-act="act:copyPage">${this.icon('copy')}<span>${this.esc(this.L('action.copyPage'))}</span></button>
                    <button class="rwb-tile" data-act="act:export">${this.icon('download')}<span>${this.esc(this.L('action.export'))}</span></button>
                    <button class="rwb-tile" data-act="act:import">${this.icon('upload')}<span>${this.esc(this.L('action.import'))}</span></button>
                    <button class="rwb-tile rwb-danger" data-act="act:clear">${this.icon('trash')}<span>${this.esc(this.L('action.clearPage'))}</span></button>
                    <button class="rwb-tile rwb-danger" data-act="act:deleteSelected">${this.icon('close')}<span>${this.esc(this.L('action.deleteSelected'))}</span></button>
                    <button class="rwb-tile rwb-danger" data-act="act:deletePage">${this.icon('trash')}<span>${this.esc(this.L('action.deletePage'))}</span></button>
                </div>
                ${this.selectedId ? `<button class="rwb-primary-btn" data-act="act:deleteSelected">${this.esc(this.L('action.deleteSelected'))}</button>` : ''}`;

            case 'more': return `
                <div class="rwb-pop-title">${this.esc(this.L('label.general'))}</div>
                <div class="rwb-grid rwb-grid-5">
                    <button class="rwb-tile" data-act="tool:shape">${this.icon('shape')}<span>${this.esc(this.L('label.shapes'))}</span></button>
                    <button class="rwb-tile" data-act="toggle:fill">${this.icon('fill')}<span>${this.esc(this.L('label.fill'))}</span></button>
                    <button class="rwb-tile" data-act="act:export">${this.icon('camera')}<span>${this.esc(this.L('label.screenshot'))}</span></button>
                    <button class="rwb-tile" data-act="act:save">${this.icon('save')}<span>${this.esc(this.L('label.save'))}</span></button>
                    <button class="rwb-tile" data-act="tool:book">${this.icon('background')}<span>${this.esc(this.L('label.background'))}</span></button>
                </div>
                <div class="rwb-pop-title" style="margin-top:14px">${this.esc(this.L('label.background'))}</div>
                <div class="rwb-grid rwb-grid-3">
                    ${['green', 'black', 'white'].map(id =>
                        `<button class="rwb-bg-chip rwb-bg-${id} ${this.page().background === id ? 'rwb-selected' : ''}" data-act="bg:${id}"><span>${this.esc(this.L('bg.' + id))}</span></button>`).join('')}
                </div>`;

            case 'courseware': return `
                <div class="rwb-pages">${this.doc.pages.map((p, i) => `
                    <div class="rwb-page-item ${i === this.doc.activePage ? 'rwb-selected' : ''}">
                        <canvas class="rwb-page-thumb" width="124" height="84" data-thumb="${i}"></canvas>
                        <span>${this.esc(this.L('page.name', { n: i + 1 }))}</span>
                        <button class="rwb-mini-btn" data-act="page:goto:${i}">${this.esc(this.L('action.open'))}</button>
                    </div>`).join('')}</div>
                <div class="rwb-grid rwb-grid-3" style="margin-top:10px">
                    <button class="rwb-tile" data-act="act:newPage">${this.icon('plus')}<span>${this.esc(this.L('action.newPage'))}</span></button>
                    <button class="rwb-tile" data-act="act:copyPage">${this.icon('copy')}<span>${this.esc(this.L('action.copyPage'))}</span></button>
                    <button class="rwb-tile rwb-danger" data-act="act:deletePage">${this.icon('trash')}<span>${this.esc(this.L('action.deletePage'))}</span></button>
                </div>`;
        }
        return '';
    },

    /* ------------------------------ 居中弹窗 ------------------------------ */
    _openModal(name) {
        // 弹窗与工具面板互斥，避免遮罩下残留发灰的面板
        if (this.panel) this._closePanel();
        this.modal = name;
        this._renderModal();
    },

    _closeModal() {
        this.modal = null;
        clearInterval(this._rollSpin);
        this._rollSpin = null;
        if (this.rollcall) this.rollcall.rolling = false;
        const slot = this.root?.querySelector('[data-rw-modal]');
        if (slot) slot.innerHTML = '';
    },

    _renderModal() {
        const slot = this.root?.querySelector('[data-rw-modal]');
        if (!slot) return;
        if (!this.modal) { slot.innerHTML = ''; return; }
        const body = this.modal === 'timer' ? this._timerBody() : this._rollBody();
        slot.innerHTML = `<div class="rwb-modal-layer">
            <div class="rwb-modal ${this.timer.zoom ? 'rwb-clock-zoom' : ''}" data-rw-modal-card>
                <div class="rwb-modal-head"><strong>${this.esc(this.L('modal.' + this.modal))}</strong>
                <button class="rwb-icon-btn" data-act="modal:close">${this.icon('close')}</button></div>
                ${body}
            </div>
        </div>`;
        if (this.modal === 'timer') this._updateTimerDisplay();
    },

    _timerBody() {
        const unit = (key, label) => `<div class="rwb-clock-unit">
            <button class="rwb-plus" data-act="timer:inc:${key}">+</button>
            <div class="rwb-clock-digit" data-timer-digit="${key}">00</div>
            <button class="rwb-minus" data-act="timer:dec:${key}">−</button>
        </div>`;
        return `
            <div style="display:flex;justify-content:center;margin-bottom:16px">
                <div class="rwb-segmented">
                    <button class="${this.timer.mode === 'countdown' ? 'rwb-selected' : ''}" data-act="timer:mode:countdown">${this.esc(this.L('timer.countdown'))}</button>
                    <button class="${this.timer.mode === 'stopwatch' ? 'rwb-selected' : ''}" data-act="timer:mode:stopwatch">${this.esc(this.L('timer.stopwatch'))}</button>
                </div>
            </div>
            <div class="rwb-clock-fields">
                ${unit('h', 'h')}<div class="rwb-clock-colon">:</div>
                ${unit('m', 'm')}<div class="rwb-clock-colon">:</div>
                ${unit('s', 's')}
            </div>
            <div class="rwb-clock-labels"><span>${this.esc(this.L('timer.hours'))}</span><i></i><span>${this.esc(this.L('timer.minutes'))}</span><i></i><span>${this.esc(this.L('timer.seconds'))}</span></div>
            <div class="rwb-modal-actions">
                <button data-act="timer:zoom">${this.icon('zoom')}${this.esc(this.L('timer.fullscreen'))}</button>
                <button class="rwb-play" data-act="timer:start">${this.icon(this.timer.running ? 'pause' : 'play')}</button>
                <button data-act="timer:reset">${this.icon('reset')}${this.esc(this.L('timer.reset'))}</button>
            </div>`;
    },

    _rollBody() {
        return `
            <textarea class="rwb-textarea" data-roll-list placeholder="${this.esc(this.L('roll.placeholder'))}">${this.esc(this.rollcall.list)}</textarea>
            <div class="rwb-roll-result ${this.rollcall.rolling ? 'rwb-rolling' : ''}" data-roll-result>${this.esc(this.rollcall.result || this.L('roll.ready'))}</div>
            <button class="rwb-primary-btn" data-act="roll:pick">${this.esc(this.L('roll.pick'))}</button>
            <div class="rwb-pop-title" style="margin-top:10px">${this.esc(this.L('roll.hint'))}</div>`;
    },

    _timerAct(value) {
        const t = this.timer;
        if (value.startsWith('mode:')) {
            t.mode = value.slice(5);
            t.running = false;
            t.remaining = t.h * 3600 + t.m * 60 + t.s;
            t.elapsed = 0;
            this._renderModal();
            return;
        }
        if (value === 'start') {
            t.running = !t.running;
            if (t.mode === 'countdown') {
                t.endAt = Date.now() + t.remaining * 1000;
            } else {
                t.endAt = Date.now() - t.elapsed * 1000;
            }
            const btn = this.root?.querySelector('[data-act="timer:start"]');
            if (btn) btn.innerHTML = this.icon(t.running ? 'pause' : 'play');
            this._updateTimerDisplay();
            return;
        }
        if (value === 'reset') {
            t.running = false;
            t.remaining = t.h * 3600 + t.m * 60 + t.s;
            t.elapsed = 0;
            this._renderModal();
            return;
        }
        if (value === 'zoom') {
            t.zoom = !t.zoom;
            this._renderModal();
            return;
        }
        if (value.startsWith('inc:') || value.startsWith('dec:')) {
            const key = value.slice(4);
            const delta = value.startsWith('inc:') ? 1 : -1;
            const max = key === 'h' ? 23 : 59;
            let next = (t[key] || 0) + delta;
            if (next < 0) next = max;
            if (next > max) next = 0;
            t[key] = next;
            t.running = false;
            t.remaining = t.h * 3600 + t.m * 60 + t.s;
            t.elapsed = 0;
            this._renderModal();
        }
    },

    _updateTimerDisplay() {
        const t = this.timer;
        let seconds;
        if (t.mode === 'countdown') {
            seconds = t.running ? Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000)) : t.remaining;
            t.remaining = seconds;
            if (t.running && seconds <= 0) {
                t.running = false;
                this.toast(this.L('timer.done'));
                const btn = this.root?.querySelector('[data-act="timer:start"]');
                if (btn) btn.innerHTML = this.icon('play');
            }
        } else {
            seconds = t.running ? Math.floor((Date.now() - t.endAt) / 1000) : t.elapsed;
            t.elapsed = seconds;
        }
        const h = Math.floor(seconds / 3600) % 100;
        const m = Math.floor(seconds / 60) % 60;
        const s = seconds % 60;
        const vals = { h, m, s };
        Object.keys(vals).forEach(k => {
            const el = this.root?.querySelector(`[data-timer-digit="${k}"]`);
            if (el) el.textContent = String(vals[k]).padStart(2, '0');
        });
    },

    _rollAct(value) {
        if (value !== 'pick') return;
        const names = this.rollcall.list.split(/[\n,，、\s]+/).map(v => v.trim()).filter(Boolean);
        const out = this.root?.querySelector('[data-roll-result]');
        if (!names.length) {
            if (out) out.textContent = this.L('roll.empty');
            return;
        }
        if (this.rollcall.rolling) return;
        this.rollcall.rolling = true;
        const start = Date.now();
        clearInterval(this._rollSpin);
        const spin = setInterval(() => {
            if (out) {
                out.classList.add('rwb-rolling');
                out.textContent = names[Math.floor(Math.random() * names.length)];
            }
            if (Date.now() - start > 1100) {
                clearInterval(spin);
                this._rollSpin = null;
                const chosen = names[Math.floor(Math.random() * names.length)];
                this.rollcall.result = chosen;
                this.rollcall.rolling = false;
                if (out) { out.classList.remove('rwb-rolling'); out.textContent = chosen; }
            }
        }, 70);
        this._rollSpin = spin;
    },

    /* ------------------------------ 页面与撤销 ------------------------------ */
    _snapshot() {
        this._undo.push(JSON.stringify(this.page()));
        if (this._undo.length > this.MAX_UNDO) this._undo.shift();
        this._redo = [];
    },

    undo() {
        if (!this._undo.length) return;
        this._redo.push(JSON.stringify(this.page()));
        this.doc.pages[this.doc.activePage] = JSON.parse(this._undo.pop());
        this.selectedId = null;
        this._draw(); this.scheduleSave();
    },

    redo() {
        if (!this._redo.length) return;
        this._undo.push(JSON.stringify(this.page()));
        this.doc.pages[this.doc.activePage] = JSON.parse(this._redo.pop());
        this.selectedId = null;
        this._draw(); this.scheduleSave();
    },

    _clearPage() {
        this._snapshot();
        const p = this.page();
        p.strokes = [];
        p.image = null;
        this.selectedId = null;
        this._draw(); this._renderPanel(); this.scheduleSave();
        this.toast(this.L('msg.cleared'));
    },

    _addPage(copy = false) {
        const source = this.page();
        const p = copy ? JSON.parse(JSON.stringify(source)) : this.newPageData();
        p.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        this.doc.pages.splice(this.doc.activePage + 1, 0, p);
        this.doc.activePage += 1;
        this._undo = []; this._redo = [];
        this.selectedId = null;
        this._syncHud(); this._renderPanel(); this._draw(); this.scheduleSave();
        this.toast(copy ? this.L('msg.pageCopied') : this.L('msg.pageAdded'));
    },

    _copyPage() { this._addPage(true); },

    _deletePage() {
        if (this.doc.pages.length <= 1) { this.toast(this.L('msg.lastPage')); return; }
        this.doc.pages.splice(this.doc.activePage, 1);
        this.doc.activePage = Math.min(this.doc.activePage, this.doc.pages.length - 1);
        this._undo = []; this._redo = [];
        this.selectedId = null;
        this._syncHud(); this._renderPanel(); this._draw(); this.scheduleSave();
    },

    _deleteSelected() {
        if (!this.selectedId) { this.toast(this.L('msg.noSelection')); return; }
        this._snapshot();
        const p = this.page();
        p.strokes = p.strokes.filter(s => s.id !== this.selectedId);
        this.selectedId = null;
        this._draw(); this._renderPanel(); this.scheduleSave();
    },

    /* ------------------------------ 画布尺寸与绘制 ------------------------------ */
    _resize() {
        if (!this.boardEl || !this.canvas) return;
        const rect = this.boardEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.W = rect.width;
        this.H = rect.height;
        this.canvas.width = Math.round(rect.width * dpr);
        this.canvas.height = Math.round(rect.height * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this._draw();
        this._drawThumbs();
    },

    _draw() {
        if (!this.ctx || !this.W) return;
        this._renderTo(this.ctx, this.W, this.H, this.page(), true);
    },

    _renderTo(ctx, w, h, page, withOverlay) {
        ctx.save();
        ctx.clearRect(0, 0, w, h);
        this._drawBackground(ctx, w, h, page);
        if (page.image) {
            const img = this._getImage(page.image);
            if (img && img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, w, h);
        }
        (page.strokes || []).forEach(s => this._drawStroke(ctx, w, h, s, s.id === this.selectedId));
        if (this._drawing && this._drawing.preview) this._drawStroke(ctx, w, h, this._drawing.preview, false);
        ctx.restore();

        if (withOverlay && this.focusOn) {
            ctx.save();
            const cx = this.spotlightAt.x * w;
            const cy = this.spotlightAt.y * h;
            const r = Math.max(110, Math.min(w, h) * .26);
            ctx.beginPath();
            ctx.rect(0, 0, w, h);
            ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
            ctx.fillStyle = 'rgba(4, 12, 9, .66)';
            ctx.fill('evenodd');
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,255,255,.18)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        }
    },

    _drawBackground(ctx, w, h, page) {
        const bg = page.background || 'green';
        const base = (bg === 'white') ? '#f5f6f2' : (bg === 'black' ? '#171d1a' : '#1d3a32');
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        if (bg === 'green' || bg === 'black' || bg === 'white') return;

        const light = bg === 'white' || bg === 'lines4';
        ctx.strokeStyle = light ? 'rgba(30,60,50,.18)' : 'rgba(255,255,255,.13)';
        ctx.lineWidth = 1;
        if (bg === 'grid' || bg === 'tianzi') {
            const step = bg === 'tianzi' ? 88 : 44;
            ctx.beginPath();
            for (let x = step; x < w; x += step) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, h); }
            for (let y = step; y < h; y += step) { ctx.moveTo(0, y + .5); ctx.lineTo(w, y + .5); }
            ctx.stroke();
            if (bg === 'tianzi') {
                ctx.save();
                ctx.setLineDash([5, 6]);
                ctx.strokeStyle = light ? 'rgba(200,60,60,.22)' : 'rgba(255,255,255,.09)';
                ctx.beginPath();
                for (let x = step; x < w; x += step) { ctx.moveTo(x + step / 2 + .5, 0); ctx.lineTo(x + step / 2 + .5, h); }
                for (let y = step; y < h; y += step) { ctx.moveTo(0, y + step / 2 + .5); ctx.lineTo(w, y + step / 2 + .5); }
                ctx.stroke();
                ctx.restore();
            }
            return;
        }
        if (bg === 'dots') {
            ctx.fillStyle = light ? 'rgba(30,60,50,.25)' : 'rgba(255,255,255,.2)';
            for (let x = 22; x < w; x += 30) {
                for (let y = 22; y < h; y += 30) { ctx.beginPath(); ctx.arc(x, y, 1.2, 0, Math.PI * 2); ctx.fill(); }
            }
            return;
        }
        if (bg === 'lines4') {
            ctx.strokeStyle = 'rgba(30,60,50,.2)';
            for (let y = 60; y < h; y += 92) {
                ctx.beginPath();
                for (let i = 0; i < 4; i++) { ctx.moveTo(0, y + i * 18 + .5); ctx.lineTo(w, y + i * 18 + .5); }
                ctx.stroke();
            }
        }
    },

    _getImage(src) {
        if (this._images.has(src)) return this._images.get(src);
        const img = new Image();
        img.onload = () => { if (this.root?.isConnected) { this._draw(); this._drawThumbs(); } };
        img.src = src;
        this._images.set(src, img);
        return img;
    },

    _px(point, w, h) { return { x: point.x * w, y: point.y * h }; },

    _drawStroke(ctx, w, h, s, selected) {
        if (!s) return;
        ctx.save();
        ctx.strokeStyle = s.color || '#ffffff';
        ctx.fillStyle = s.color || '#ffffff';
        ctx.lineWidth = s.width || 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (s.type === 'pen' && s.points?.length) {
            const pts = s.points.map(p => this._px(p, w, h));
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            if (pts.length > 2 && s.smooth !== false) {
                for (let i = 1; i < pts.length - 1; i++) {
                    const mid = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
                    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mid.x, mid.y);
                }
                ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
            } else {
                for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            }
            if (pts.length === 1) ctx.lineTo(pts[0].x + .1, pts[0].y + .1);
            ctx.stroke();
        } else if (s.type === 'shape' && s.points?.length >= 2) {
            const a = this._px(s.points[0], w, h);
            const b = this._px(s.points[s.points.length - 1], w, h);
            const left = Math.min(a.x, b.x), top = Math.min(a.y, b.y);
            const rw = Math.abs(b.x - a.x), rh = Math.abs(b.y - a.y);
            ctx.beginPath();
            if (s.shape === 'rect') ctx.rect(left, top, rw, rh);
            else if (s.shape === 'ellipse') ctx.ellipse(left + rw / 2, top + rh / 2, Math.max(1, rw / 2), Math.max(1, rh / 2), 0, 0, Math.PI * 2);
            else if (s.shape === 'triangle') { ctx.moveTo(left + rw / 2, top); ctx.lineTo(left + rw, top + rh); ctx.lineTo(left, top + rh); ctx.closePath(); }
            else { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
            if (s.fill && s.shape !== 'line' && s.shape !== 'arrow') ctx.fill();
            ctx.stroke();
            if (s.shape === 'arrow') {
                const angle = Math.atan2(b.y - a.y, b.x - a.x);
                const size = Math.max(10, (s.width || 3) * 3);
                ctx.beginPath();
                ctx.moveTo(b.x, b.y);
                ctx.lineTo(b.x - size * Math.cos(angle - Math.PI / 7), b.y - size * Math.sin(angle - Math.PI / 7));
                ctx.moveTo(b.x, b.y);
                ctx.lineTo(b.x - size * Math.cos(angle + Math.PI / 7), b.y - size * Math.sin(angle + Math.PI / 7));
                ctx.stroke();
            }
        } else if (s.type === 'text') {
            const p = this._px({ x: s.x, y: s.y }, w, h);
            ctx.font = `${s.size || 26}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
            ctx.textBaseline = 'top';
            String(s.text || '').split('\n').forEach((line, i) => ctx.fillText(line, p.x, p.y + i * (s.size || 26) * 1.35));
        }

        if (selected) {
            const box = this._strokeBounds(s, w, h);
            if (box) {
                ctx.setLineDash([6, 5]);
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = '#22c55e';
                ctx.strokeRect(box.x - 6, box.y - 6, box.w + 12, box.h + 12);
            }
        }
        ctx.restore();
    },

    _strokeBounds(s, w, h) {
        let xs = [], ys = [];
        if (s.type === 'text') {
            const size = s.size || 26;
            const lines = String(s.text || '').split('\n');
            const width = Math.max(...lines.map(l => l.length * size * .62), size);
            return { x: s.x * w, y: s.y * h, w: width, h: lines.length * size * 1.35 };
        }
        (s.points || []).forEach(p => { xs.push(p.x * w); ys.push(p.y * h); });
        if (!xs.length) return null;
        const x = Math.min(...xs), y = Math.min(...ys);
        return { x, y, w: Math.max(8, Math.max(...xs) - x), h: Math.max(8, Math.max(...ys) - y) };
    },

    _hitStroke(s, px, py, tolerance) {
        const w = this.W, h = this.H;
        const pad = Math.max(tolerance, (s.width || 3) / 2 + 3);
        const box = this._strokeBounds(s, w, h);
        if (!box) return false;
        if (px < box.x - pad || px > box.x + box.w + pad || py < box.y - pad || py > box.y + box.h + pad) return false;
        if (s.type === 'text' || s.type === 'shape') return true;
        const pts = (s.points || []).map(p => ({ x: p.x * w, y: p.y * h }));
        for (let i = 1; i < pts.length; i++) {
            if (this._distToSegment(px, py, pts[i - 1], pts[i]) <= pad) return true;
        }
        return pts.length === 1 ? Math.hypot(px - pts[0].x, py - pts[0].y) <= pad : false;
    },

    _distToSegment(px, py, a, b) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        if (!len2) return Math.hypot(px - a.x, py - a.y);
        let t = ((px - a.x) * dx + (py - a.y) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
    },

    _drawThumbs() {
        if (!this.root) return;
        this.root.querySelectorAll('[data-thumb]').forEach(canvas => {
            const page = this.doc.pages[Number(canvas.dataset.thumb)];
            if (!page) return;
            const c = canvas.getContext('2d');
            c.save();
            c.setTransform(1, 0, 0, 1, 0, 0);
            this._renderTo(c, canvas.width, canvas.height, page, false);
            c.restore();
        });
    },

    /* ------------------------------ 指针交互 ------------------------------ */
    _point(event) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
            y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
        };
    },

    _pointerDown(event) {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        this.canvas.setPointerCapture?.(event.pointerId);
        this.root.focus({ preventScroll: true });
        const p = this._point(event);
        const px = p.x * this.W, py = p.y * this.H;

        if (this.focusOn) { this.spotlightAt = p; this._draw(); }

        if (this.tool === 'text') { this._openTextEditor(p, px, py); return; }

        if (this.tool === 'cursor') {
            const hit = [...(this.page().strokes || [])].reverse().find(s => this._hitStroke(s, px, py, 8));
            this.selectedId = hit ? hit.id : null;
            if (hit) {
                this._snapshot();
                this._moving = { id: hit.id, last: p };
            }
            this._draw(); this._renderPanel();
            return;
        }

        if (this.tool === 'eraser') {
            this._snapshot();
            this._eraseGesture = true;
            this._eraseAt(px, py);
            return;
        }

        this._snapshot();
        if (this.tool === 'shape') {
            this._drawing = {
                preview: { id: 'preview', type: 'shape', shape: this.shape, color: this.settings.color, width: this.settings.width, fill: this.settings.fill, points: [p, p] }
            };
        } else {
            this._drawing = {
                stroke: { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: 'pen', color: this.settings.color, width: this.settings.width, smooth: this.settings.smooth, points: [p] },
                preview: null
            };
            this._drawing.preview = this._drawing.stroke;
        }
        this._draw();
    },

    _pointerMove(event) {
        const p = this._point(event);
        const px = p.x * this.W, py = p.y * this.H;
        if (this.focusOn) { this.spotlightAt = p; if (!this._drawing && !this._moving) this._draw(); }

        if (this._moving) {
            const d = this._moving;
            const dx = p.x - d.last.x, dy = p.y - d.last.y;
            const s = this.page().strokes.find(item => item.id === d.id);
            if (s) {
                if (s.type === 'text') { s.x += dx; s.y += dy; }
                else (s.points || []).forEach(pt => { pt.x = Math.max(0, Math.min(1, pt.x + dx)); pt.y = Math.max(0, Math.min(1, pt.y + dy)); });
                d.last = p;
                this._draw();
            }
            return;
        }

        if (this.tool === 'eraser' && this._eraseGesture) { this._eraseAt(px, py); return; }

        if (this._drawing) {
            const obj = this._drawing.preview;
            if (obj.type === 'shape') {
                obj.points[1] = this._snapPoint(p, obj.points[0]);
            } else {
                const pts = obj.points;
                const last = pts[pts.length - 1];
                if (Math.hypot((p.x - last.x) * this.W, (p.y - last.y) * this.H) < 1.6) return;
                // 角度 / 端点吸附只用于形状，自由笔迹必须保留原始轨迹
                pts.push(p);
            }
            this._draw();
        }
    },

    _pointerUp(event) {
        this.canvas.releasePointerCapture?.(event.pointerId);
        if (this._moving) { this._moving = null; this.scheduleSave(); return; }
        if (this._eraseGesture) { this._eraseGesture = false; this.scheduleSave(); this._drawThumbs(); return; }
        if (!this._drawing) return;

        const stroke = this._drawing.stroke || this._drawing.preview;
        this._drawing = null;
        if (stroke.type === 'pen') this._beautify(stroke);
        if (stroke.type === 'shape') {
            const a = stroke.points[0], b = stroke.points[1];
            if (Math.hypot((b.x - a.x) * this.W, (b.y - a.y) * this.H) < 4) { this._undo.pop(); this._draw(); return; }
        }
        this.page().strokes.push(stroke);
        this._draw(); this._drawThumbs(); this.scheduleSave();
    },

    _snapPoint(p, origin) {
        if (!this.settings.snap || !origin) return p;
        const dx = (p.x - origin.x) * this.W, dy = (p.y - origin.y) * this.H;
        const dist = Math.hypot(dx, dy);
        if (dist < 6) return p;
        const angle = Math.atan2(dy, dx);
        const step = Math.PI / 4;
        const snapped = Math.round(angle / step) * step;
        if (Math.abs(angle - snapped) < 0.13) {
            return { x: Math.max(0, Math.min(1, (origin.x * this.W + Math.cos(snapped) * dist) / this.W)), y: Math.max(0, Math.min(1, (origin.y * this.H + Math.sin(snapped) * dist) / this.H)) };
        }
        // 端点连接：靠近已有笔迹端点时吸附过去
        for (const s of (this.page().strokes || [])) {
            if (!s.points?.length) continue;
            for (const end of [s.points[0], s.points[s.points.length - 1]]) {
                if (Math.hypot((p.x - end.x) * this.W, (p.y - end.y) * this.H) < 12) return { x: end.x, y: end.y };
            }
        }
        return p;
    },

    _beautify(stroke) {
        const pts = stroke.points || [];
        if (!this.settings.smooth || pts.length < 6) return;
        let length = 0;
        for (let i = 1; i < pts.length; i++) length += Math.hypot((pts[i].x - pts[i - 1].x) * this.W, (pts[i].y - pts[i - 1].y) * this.H);
        if (length < 40) return;
        const a = pts[0], b = pts[pts.length - 1];
        const direct = Math.hypot((b.x - a.x) * this.W, (b.y - a.y) * this.H);
        // 近似直线 → 拉直
        if (direct / length > 0.93) {
            stroke.points = [a, b];
            stroke.smooth = false;
            return;
        }
        // 首尾闭合且包围盒接近正方形 → 正圆
        const xs = pts.map(p => p.x * this.W), ys = pts.map(p => p.y * this.H);
        const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
        if (direct < length * 0.22 && bw > 30 && bh > 30 && Math.abs(bw - bh) / Math.max(bw, bh) < 0.35) {
            stroke.type = 'shape';
            stroke.shape = 'ellipse';
            stroke.points = [{ x: Math.min(...xs) / this.W, y: Math.min(...ys) / this.H }, { x: Math.max(...xs) / this.W, y: Math.max(...ys) / this.H }];
            delete stroke.smooth;
        }
    },

    _eraseAt(px, py) {
        const p = this.page();
        const before = p.strokes.length;
        p.strokes = p.strokes.filter(s => !this._hitStroke(s, px, py, this.settings.eraserSize / 2));
        if (p.strokes.length !== before) { this._draw(); this.scheduleSave(); }
    },

    _openTextEditor(p, px, py) {
        this._closeTextEditor(true);
        const editor = document.createElement('textarea');
        editor.className = 'rwb-text-editor';
        editor.style.left = px + 'px';
        editor.style.top = py + 'px';
        editor.style.color = this.settings.color;
        editor.style.fontSize = this.settings.textSize + 'px';
        editor.placeholder = this.L('msg.textHint');
        this.boardEl.appendChild(editor);
        this._textEditor = { el: editor, point: p };
        editor.focus();
        editor.addEventListener('blur', () => this._closeTextEditor(false));
        editor.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { e.preventDefault(); this._closeTextEditor(true); }
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); editor.blur(); }
            e.stopPropagation();
        });
    },

    _closeTextEditor(cancel) {
        const entry = this._textEditor;
        if (!entry) return;
        const text = entry.el.value.trim();
        entry.el.remove();
        this._textEditor = null;
        if (cancel || !text) { this._draw(); return; }
        this._snapshot();
        this.page().strokes.push({ id: 's' + Date.now().toString(36), type: 'text', text, color: this.settings.color, size: this.settings.textSize, x: entry.point.x, y: entry.point.y });
        this._draw(); this.scheduleSave();
    },

    /* ------------------------------ 导入 / 导出（纯本地） ------------------------------ */
    _importImage() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.addEventListener('change', () => {
            const file = input.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    const max = 1100;
                    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
                    const c = document.createElement('canvas');
                    c.width = Math.round(img.naturalWidth * scale);
                    c.height = Math.round(img.naturalHeight * scale);
                    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                    const data = c.toDataURL('image/jpeg', 0.78);
                    if (data.length > 1.6 * 1024 * 1024) { this.toast(this.L('msg.imageTooLarge')); return; }
                    this._snapshot();
                    this.page().image = data;
                    this._images.set(data, img);
                    this._draw(); this.scheduleSave();
                    this.toast(this.L('msg.imageAdded'));
                };
                img.src = String(reader.result || '');
            };
            reader.readAsDataURL(file);
        });
        input.click();
    },

    _exportPng() {
        const w = Math.max(640, Math.round(this.W)), h = Math.max(360, Math.round(this.H));
        const off = document.createElement('canvas');
        off.width = w; off.height = h;
        this._renderTo(off.getContext('2d'), w, h, this.page(), false);
        off.toBlob((blob) => {
            if (!blob) { this.toast(this.L('msg.exportFailed')); return; }
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `RynoOS-Whiteboard-P${this.doc.activePage + 1}-${new Date().toISOString().slice(0, 10)}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
            this.toast(this.L('msg.exported'));
        }, 'image/png');
    },

    /* ------------------------------ 沉浸模式 ------------------------------ */
    _setImmersive(on) {
        if (!this.root) return;
        this.immersive = !!on;
        if (on) {
            document.body.appendChild(this.root);
            this.root.classList.add('rwb-immersive');
            this.root.requestFullscreen?.().catch(() => { /* 浏览器不支持时仍以 CSS 铺满 */ });
        } else {
            this.root.classList.remove('rwb-immersive');
            if (this.container) this.container.appendChild(this.root);
            if (document.fullscreenElement && this.root.contains(document.fullscreenElement)) {
                document.exitFullscreen?.().catch(() => {});
            }
        }
        this._syncToolbar();
        requestAnimationFrame(() => this._resize());
    },

    /* ------------------------------ 键盘 ------------------------------ */
    _onKey(event) {
        if (this._textEditor) return;
        const key = event.key.toLowerCase();
        const mod = event.metaKey || event.ctrlKey;
        if (mod && key === 'z') { event.preventDefault(); event.shiftKey ? this.redo() : this.undo(); return; }
        if (mod && key === 'y') { event.preventDefault(); this.redo(); return; }
        if (mod && key === 's') { event.preventDefault(); this.save(); this.toast(this.L('msg.saved')); return; }
        if (mod) return;
        if (key === 'delete' || key === 'backspace') { if (this.selectedId) { event.preventDefault(); this._deleteSelected(); } return; }
        if (key === 'escape') {
            if (this.immersive) this._setImmersive(false);
            else if (this.modal) this._closeModal();
            else if (this.panel) this._closePanel();
            return;
        }
        if (key === 'arrowleft') { this._gotoPage(this.doc.activePage - 1); return; }
        if (key === 'arrowright') { this._gotoPage(this.doc.activePage + 1); return; }
        const map = { v: 'cursor', p: 'pen', e: 'eraser', r: 'shape', t: 'text', b: 'book' };
        if (map[key]) {
            this.tool = map[key];
            if (key === 'p') this._openPanel('pen');
            else if (key === 'e') this._openPanel('eraser');
            else if (key === 'r') this._openPanel('shape');
            else if (key === 'b') this._openPanel('book');
            else this._closePanel();
            this._syncToolbar(); this._draw();
        }
    },

    /* ------------------------------ 提示 ------------------------------ */
    toast(message) {
        const el = this.root?.querySelector('[data-rw-toast]');
        if (!el) return;
        el.textContent = message;
        el.classList.add('rwb-show');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => el.classList.remove('rwb-show'), 1900);
    }
};

if (typeof window !== 'undefined') {
    window.WhiteboardApp = WhiteboardApp;
}
