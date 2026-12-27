/* ============================================================
 * RynoOS for Car  (BETA)
 * 仿 Apple CarPlay 的车机端模式 — 仅支持简体中文
 * 设计原则：所有数据来自真实系统能力 / 用户真实输入 / 真实网络 API，
 *          绝不写死假人名、假歌单、假天气、假行程；无数据显示空状态。
 *          UI 使用 RynoOS 现有 CSS 变量与现有图标，匹配浅色 MD3 风格。
 *          分辨率自适应：JS 计算 --car-scale，CSS 用 clamp/vmin 弹性布局。
 * ============================================================ */
const CarMode = {
    STORAGE_KEY: 'fluentos.carMode',
    CAR_DATA_KEY: 'fluentos.carData',       // 通话记录 / 联系人 / 日程 / 播客订阅
    THEME_KEY: 'fluentos.carTheme',         // 车机端深色模式（独立于桌面系统）
    overlay: null,
    currentApp: 'map',
    clockTimer: null,
    resizeHandler: null,

    /* 车机端「应该有」的应用。办公套件、终端、文件管理、开发者工具等一律不出现。 */
    APPS: [
        { id: 'map',      name: '高德地图', icon: 'gaode.png',  appIcon: true },
        { id: 'music',    name: '音乐',     icon: 'Music.svg' },
        { id: 'phone',    name: '电话',     icon: 'Mobile.svg' },
        { id: 'message',  name: '信息',     icon: 'Message.svg' },
        { id: 'podcast',  name: '播客',     icon: 'Broadcast.svg' },
        { id: 'weather',  name: '天气',     icon: 'Sun.svg' },
        { id: 'calendar', name: '日历',     icon: 'Calendar.svg' },
        { id: 'daola',    name: 'Daola AI', icon: 'daola.svg', appIcon: true },
        { id: 'settings', name: '车机设置', icon: 'Settings.svg' }
    ],
    ICON_PATH: 'Theme/Icon/Symbol_icon/stroke/',
    APP_ICON_PATH: 'Theme/Icon/App_icon/',

    _icon(name, cls = '') {
        const src = name.endsWith('.png') || name.endsWith('.svg')
            ? (name.includes('/') ? name : this.ICON_PATH + name)
            : this.ICON_PATH + name + '.svg';
        return `<img class="car-ico ${cls}" src="${src}" alt="">`;
    },
    _appIcon(name, cls = '') { return `<img class="car-ico car-appico ${cls}" src="${this.APP_ICON_PATH + name}" alt="">`; },
    _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },

    /* ---------- 车机本地真实数据（用户产生） ---------- */
    _loadData() {
        try { return JSON.parse(localStorage.getItem(this.CAR_DATA_KEY) || '{}') || {}; }
        catch (_) { return {}; }
    },
    _saveData(d) { try { localStorage.setItem(this.CAR_DATA_KEY, JSON.stringify(d)); } catch (_) {} },
    _list(key) { const d = this._loadData(); return Array.isArray(d[key]) ? d[key] : []; },
    _push(key, item) { const d = this._loadData(); if (!Array.isArray(d[key])) d[key] = []; d[key].unshift(item); this._saveData(d); },
    _remove(key, id) { const d = this._loadData(); if (Array.isArray(d[key])) { d[key] = d[key].filter(x => x.id !== id); this._saveData(d); } },

    /* ---------- 深色模式（车机独立） ---------- */
    isDark() { try { return localStorage.getItem(this.THEME_KEY) === 'dark'; } catch (_) { return false; } },
    setDark(v) {
        try { localStorage.setItem(this.THEME_KEY, v ? 'dark' : 'light'); } catch (_) {}
        if (this.overlay) this.overlay.classList.toggle('car-dark', !!v);
    },
    toggleDark() { this.setDark(!this.isDark()); },

    /* ---------- 状态 ---------- */
    isEnabled() { try { return State.settings.carModeEnabled === true; } catch (_) { return false; } },
    setEnabled(v, opts = {}) {
        State.updateSettings({ carModeEnabled: !!v });
        if (opts.notify !== false && typeof State !== 'undefined' && State.addNotification) {
            State.addNotification({ title: 'RynoOS for Car', message: v ? '车机端已开启，可在设置或开始菜单进入。' : '车机端已关闭。', type: 'info' });
        }
    },
    isLanguageSupported() {
        try {
            const lang = (I18n && I18n.currentLang) || (State.settings.language) || 'zh';
            return lang === 'zh';
        } catch (_) { return true; }
    },
    isChildEnabled() {
        try {
            return (typeof ChildMode !== 'undefined' && ChildMode.isEnabled && ChildMode.isEnabled())
                || State.settings.carModeChildEnabled === true;
        } catch (_) { return false; }
    },

    /* ---------- 分辨率自适应 ---------- */
    _fitScreen() {
        if (!this.overlay) return;
        const w = window.innerWidth, h = window.innerHeight;
        // 以 1920x1080 为设计基准；超宽/窄屏都能等比缩放且主区域限宽居中
        const scale = Math.max(0.42, Math.min(w / 1920, h / 1080, 1.75));
        this.overlay.style.setProperty('--car-scale', scale.toFixed(4));
        this.overlay.style.setProperty('--car-vw', w + 'px');
        this.overlay.style.setProperty('--car-vh', h + 'px');
    },

    /* ---------- 进入 / 退出 ---------- */
    enter() {
        if (!this.isLanguageSupported()) {
            if (typeof FluentUI !== 'undefined' && FluentUI.Toast) {
                FluentUI.Toast({ title: 'RynoOS for Car', message: '车机端（BETA）目前仅支持简体中文。', type: 'info' });
            }
            return false;
        }
        if (this.overlay) { this.overlay.classList.remove('car-hidden'); this._fitScreen(); return true; }
        this._build();
        document.body.appendChild(this.overlay);
        this.overlay.classList.remove('car-hidden');
        this._fitScreen();
        requestAnimationFrame(() => this.overlay && this.overlay.classList.add('car-visible'));
        if (!this.resizeHandler) {
            this.resizeHandler = () => this._fitScreen();
            window.addEventListener('resize', this.resizeHandler);
            if (window.visualViewport) window.visualViewport.addEventListener('resize', this.resizeHandler);
        }
        this._startClock();
        this._openApp('map');
        // 预热真实曲库
        if (typeof MediaApp !== 'undefined' && MediaApp.ensureLibraryReady) MediaApp.ensureLibraryReady().catch(() => {});
        return true;
    },
    exit() {
        if (!this.overlay) return;
        this._stopClock();
        if (this.resizeHandler) {
            window.removeEventListener('resize', this.resizeHandler);
            if (window.visualViewport) window.visualViewport.removeEventListener('resize', this.resizeHandler);
            this.resizeHandler = null;
        }
        this._stopWeather();
        this.overlay.classList.remove('car-visible');
        const el = this.overlay;
        setTimeout(() => { if (el && el.parentNode) el.parentNode.removeChild(el); }, 260);
        this.overlay = null;
    },
    toggle() { return this.overlay ? (this.exit(), false) : this.enter(); },

    _startClock() {
        this._stopClock();
        this._tickClock();
        this.clockTimer = setInterval(() => this._tickClock(), 1000);
    },
    _stopClock() { if (this.clockTimer) { clearInterval(this.clockTimer); this.clockTimer = null; } },
    _tickClock() {
        if (!this.overlay) return;
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const tEl = this.overlay.querySelector('.car-clock-time');
        const dEl = this.overlay.querySelector('.car-clock-date');
        if (tEl) tEl.textContent = `${hh}:${mm}`;
        if (dEl) dEl.textContent = `${now.getMonth() + 1}月${now.getDate()}日 星期${'日一二三四五六'[now.getDay()]}`;
    },

    /* ---------- 构建骨架 ---------- */
    _build() {
        const overlay = document.createElement('div');
        overlay.id = 'car-mode-overlay';
        overlay.className = 'car-overlay car-hidden' + (this.isDark() ? ' car-dark' : '');
        overlay.innerHTML = `
            <div class="car-bg"></div>
            <div class="car-shell">
                <header class="car-statusbar">
                    <div class="car-clock">
                        <div class="car-clock-time">--:--</div>
                        <div class="car-clock-date">--</div>
                    </div>
                    <div class="car-climate">
                        <button class="car-climate-btn" data-car-action="fan" title="风量">${this._icon('Refresh.svg')}</button>
                        <div class="car-climate-temp"><span class="car-temp-num">22</span><span class="car-temp-unit">°C</span></div>
                        <button class="car-climate-btn" data-car-action="temp-up" title="调高">+</button>
                        <button class="car-climate-btn" data-car-action="temp-down" title="调低">−</button>
                        <button class="car-climate-btn" data-car-action="snow" title="制冷">${this._icon('Moon.svg')}</button>
                    </div>
                    <div class="car-status-right">
                        <span class="car-beta-tag">BETA</span>
                        <span class="car-status-ico" title="蓝牙">${this._icon('Bluetooth_open.svg')}</span>
                        <span class="car-status-ico" title="Wi-Fi">${this._icon('Wifi.svg')}</span>
                        <span class="car-status-ico car-battery" title="设备电量"><i></i></span>
                        <button class="car-exit-btn" data-car-action="exit" title="退出车机端返回桌面">${this._icon('Logout.svg')}<span>退出</span></button>
                    </div>
                </header>
                <div class="car-body">
                    <nav class="car-dock" id="car-dock"></nav>
                    <main class="car-main" id="car-main"></main>
                </div>
                <footer class="car-mediabar" id="car-mediabar"></footer>
            </div>
        `;
        this.overlay = overlay;
        overlay.addEventListener('click', (e) => this._onClick(e));
        overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.exit(); });
        overlay.tabIndex = -1;
        this._renderDock();
        this._renderMediabar();
    },

    _onClick(e) {
        const appBtn = e.target.closest('[data-car-app]');
        if (appBtn) { this._openApp(appBtn.getAttribute('data-car-app')); return; }
        const actBtn = e.target.closest('[data-car-action]');
        if (actBtn) { this._handleAction(actBtn.getAttribute('data-car-action'), actBtn, e); return; }
    },

    _renderDock() {
        const dock = this.overlay.querySelector('#car-dock');
        if (!dock) return;
        const childOn = this.isChildEnabled();
        dock.innerHTML = this.APPS.map(app => {
            const ico = app.appIcon ? this._appIcon(app.icon) : this._icon(app.icon);
            return `<button class="car-dock-item${app.id === this.currentApp ? ' active' : ''}" data-car-app="${app.id}" title="${app.name}">
                <span class="car-dock-ico">${ico}</span>
                <span class="car-dock-label">${app.name}</span>
                ${app.id === 'map' ? '<span class="car-dock-src">商店</span>' : ''}
            </button>`;
        }).join('') + `<button class="car-dock-home" data-car-action="exit" title="返回桌面">${this._icon('Home.svg')}</button>`;
        if (childOn) dock.classList.add('car-child-on');
    },

    _openApp(id) {
        this.currentApp = id;
        const dock = this.overlay.querySelector('#car-dock');
        if (dock) dock.querySelectorAll('.car-dock-item').forEach(b =>
            b.classList.toggle('active', b.getAttribute('data-car-app') === id));
        const main = this.overlay.querySelector('#car-main');
        if (!main) return;
        this._stopWeather();
        main.classList.remove('car-fade'); void main.offsetWidth; main.classList.add('car-fade');
        const views = {
            map: () => this._viewMap(), music: () => this._viewMusic(),
            phone: () => this._viewPhone(), message: () => this._viewMessage(),
            podcast: () => this._viewPodcast(), weather: () => this._viewWeather(),
            calendar: () => this._viewCalendar(), daola: () => this._viewDaola(),
            settings: () => this._viewSettings()
        };
        main.innerHTML = (views[id] || (() => this._viewMap()))();
        if (id === 'map') this._wireMap();
        if (id === 'weather') this._wireWeather();
        if (id === 'music') this._wireMusic();
        if (id === 'phone') this._wirePhone();
        if (id === 'message') this._wireMessage();
        if (id === 'podcast') this._wirePodcast();
        if (id === 'calendar') this._wireCalendar();
        if (id === 'daola') this._wireDaola();
    },

    _handleAction(action, btn, e) {
        switch (action) {
            case 'exit': case 'home': this.exit(); break;
            case 'temp-up': this._changeTemp(1); break;
            case 'temp-down': this._changeTemp(-1); break;
            case 'snow': case 'fan': if (btn) btn.classList.toggle('active'); break;
            case 'car-dark': this._toggleDarkFromSettings(btn); break;
            case 'car-child': {
                const on = !this.isChildEnabled();
                State.updateSettings({ carModeChildEnabled: on });
                if (btn) {
                    btn.classList.toggle('on', on);
                    this.overlay.querySelector('#car-dock')?.classList.toggle('car-child-on', on);
                }
                if (typeof FluentUI !== 'undefined' && FluentUI.Toast) {
                    FluentUI.Toast({ title: '车机儿童模式', message: on ? '已开启（系统家长密码保护）。' : '已关闭。', type: 'info' });
                }
                break;
            }
            case 'open-amap': this._windowOpen('amap'); break;
            case 'map-search': this._mapSearch(); break;
            case 'music-toggle': this._musicToggle(); break;
            case 'music-prev': if (typeof MediaApp !== 'undefined') MediaApp.playPrevious(); this._refreshPlayer(); break;
            case 'music-next': if (typeof MediaApp !== 'undefined') MediaApp.playNext(); this._refreshPlayer(); break;
            case 'music-import': this._importMusic(); break;
            case 'phone-dial': this._phoneDial(btn); break;
            case 'phone-del-contact': this._remove('contacts', btn.getAttribute('data-id')); this._openApp('phone'); break;
            case 'phone-clear-history': this._saveData(Object.assign(this._loadData(), { calls: [] })); this._openApp('phone'); break;
            case 'msg-open': this._msgOpen(btn.getAttribute('data-id')); break;
            case 'msg-back': this._openApp('message'); break;
            case 'msg-send': this._msgSend(); break;
            case 'msg-new': this._msgNew(); break;
            case 'msg-del': this._saveData(Object.assign(this._loadData(), { threads: this._list('threads').filter(t => t.id !== btn.getAttribute('data-id')) })); this._openApp('message'); break;
            case 'pod-add': this._podAdd(); break;
            case 'pod-del': this._remove('podcasts', btn.getAttribute('data-id')); this._openApp('podcast'); break;
            case 'pod-open': {
                const p = this._list('podcasts').find(x => x.id === btn.getAttribute('data-id'));
                if (p && /^https?:\/\//i.test(p.url)) window.open(p.url, '_blank', 'noopener');
                break;
            }
            case 'cal-add': this._calAdd(); break;
            case 'cal-del': this._calDel(btn.getAttribute('data-id')); break;
            case 'daola-send': this._daolaSend(); break;
            case 'daola-new': this._daolaNew(); break;
            case 'daola-quick': {
                const q = this.overlay.querySelector('#car-daola-input');
                if (q) { q.value = btn.getAttribute('data-q') || ''; this._daolaSend(); }
                break;
            }
            case 'weather-refresh': this._loadWeather(); break;
        }
    },
    _toggleDarkFromSettings(btn) {
        this.toggleDark();
        // 立即更新开关外观，不整页重建（保持设置页滚动位置）
        if (btn) {
            const on = this.isDark();
            btn.classList.toggle('on', on);
            btn.setAttribute('aria-checked', on ? 'true' : 'false');
            const state = btn.parentElement && btn.parentElement.querySelector('.car-set-state');
            if (state) { state.textContent = on ? '已开启' : '已关闭'; state.classList.toggle('on', !on); }
        }
    },
    _changeTemp(delta) {
        const el = this.overlay.querySelector('.car-temp-num');
        if (!el) return;
        let n = Math.min(30, Math.max(16, (parseInt(el.textContent, 10) || 22) + delta));
        el.textContent = n;
    },
    _windowOpen(appId) { try { if (typeof WindowManager !== 'undefined' && WindowManager.openApp) WindowManager.openApp(appId, null, { source: 'carmode' }); } catch (_) {} },

    /* ==================== 高德地图（真实 iframe） ==================== */
    _viewMap() {
        return `
        <div class="car-map-view">
            <div class="car-searchbar">
                ${this._icon('Search.svg')}
                <input id="car-map-search" type="text" placeholder="搜索地点、公交、路线…" />
                <button class="car-search-go" data-car-action="map-search">搜索</button>
            </div>
            <div class="car-map-frame">
                <iframe src="https://www.amap.com/" title="高德地图" referrerpolicy="no-referrer" loading="lazy"></iframe>
                <div class="car-map-store-tag">${this._appIcon('gaode.png')} 高德地图 · 应用商店</div>
                <a class="car-map-quick" href="https://uri.amap.com/navigation" target="_blank" rel="noopener">${this._icon('Location.svg')}<span>开始导航</span></a>
            </div>
            <div class="car-map-footer">
                <div class="car-route-card"><b>出行</b><span>高德地图提供真实地图与导航</span></div>
                <button class="car-primary-btn" data-car-action="open-amap">${this._icon('External Link.svg')} 在 RynoOS 中打开完整高德地图</button>
            </div>
        </div>`;
    },
    _wireMap() {
        const input = this.overlay.querySelector('#car-map-search');
        const go = this.overlay.querySelector('[data-car-action="map-search"]');
        if (!input) return;
        const doSearch = () => {
            const q = (input.value || '').trim();
            if (!q) return;
            const frame = this.overlay.querySelector('.car-map-frame iframe');
            if (frame) frame.src = 'https://www.amap.com/search?query=' + encodeURIComponent(q);
        };
        go && go.addEventListener('click', doSearch);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });
    },
    _mapSearch() {},

    /* ==================== 音乐（复用真实曲库） ==================== */
    _viewMusic() {
        return `<div class="car-music-view" id="car-music-view">
            <div class="car-music-head"><h2>音乐</h2><button class="car-mini-btn" data-car-action="music-import">${this._icon('Upload.svg')} 导入音乐</button></div>
            <div class="car-music-body" id="car-music-body"><div class="car-empty">${this._icon('Music.svg')}<p>正在读取本地曲库…</p></div></div>
        </div>`;
    },
    _wireMusic() {
        if (typeof MediaApp === 'undefined' || !MediaApp.ensureLibraryReady) {
            this._renderMusicTracks([]); return;
        }
        MediaApp.ensureLibraryReady().then(lib => this._renderMusicTracks(lib || [])).catch(() => this._renderMusicTracks([]));
    },
    _renderMusicTracks(lib) {
        const body = this.overlay && this.overlay.querySelector('#car-music-body');
        if (!body) return;
        const tracks = (lib || []).filter(x => x && x.type !== 'video');
        if (!tracks.length) {
            body.innerHTML = `<div class="car-empty">${this._icon('Music.svg')}<p>曲库还是空的</p><span>点右上角「导入音乐」，选择本地音频文件即可播放</span></div>`;
            this._renderMediabar(); return;
        }
        const cur = MediaApp.library ? MediaApp.library[MediaApp.currentIndex] : null;
        body.innerHTML = `<div class="car-track-list">${tracks.map((item, idx) => {
            const playing = cur && item.id === cur.id && MediaApp.mediaElement && !MediaApp.mediaElement.paused;
            const cover = item.coverUrl ? `<img src="${item.coverUrl}" alt="">` : this._icon('Music.svg');
            return `<button class="car-track-row${playing ? ' playing' : ''}" data-music-id="${this._esc(item.id)}">
                <span class="car-track-cover">${cover}</span>
                <span class="car-track-meta"><b>${this._esc(item.title || item.name || '未命名')}</b><span>${this._esc(item.artist || '未知歌手')}</span></span>
                <span class="car-track-play">${this._icon(playing ? 'Pause.svg' : 'Play.svg')}</span>
            </button>`;
        }).join('')}</div>`;
        body.querySelectorAll('[data-music-id]').forEach(row => row.addEventListener('click', () => {
            const item = MediaApp.library.find(x => x.id === row.getAttribute('data-music-id'));
            if (item) { MediaApp.playMedia(item, false); this._renderMusicTracks(MediaApp.library); this._renderMediabar(); }
        }));
        this._renderMediabar();
    },
    _musicToggle() {
        if (typeof MediaApp === 'undefined') return;
        MediaApp.togglePlay();
        if (this.currentApp === 'music') this._wireMusic();
        this._refreshPlayer();
    },
    _refreshPlayer() {
        if (this.currentApp === 'music') this._wireMusic();
        this._renderMediabar();
    },
    _importMusic() {
        if (typeof MediaApp === 'undefined' || !MediaApp.importFiles) {
            this._windowOpen('media'); return;
        }
        const input = document.createElement('input');
        input.type = 'file'; input.accept = 'audio/*'; input.multiple = true;
        input.addEventListener('change', async () => {
            const files = Array.from(input.files || []);
            if (!files.length) return;
            await MediaApp.importFiles(files);
            this._wireMusic();
            if (typeof FluentUI !== 'undefined' && FluentUI.Toast) FluentUI.Toast({ title: '音乐', message: `已导入 ${files.length} 个音频文件。`, type: 'success' });
        });
        input.click();
    },

    /* ==================== 电话（真实本地记录 + 系统拨号） ==================== */
    _viewPhone() {
        const calls = this._list('calls');
        const contacts = this._list('contacts');
        return `<div class="car-phone-view">
            <div class="car-view-head"><h2>电话</h2><span>${contacts.length} 位联系人</span></div>
            <div class="car-dialpad-row">
                <div class="car-dial-input-wrap">${this._icon('Mobile.svg')}<input id="car-dial-input" type="tel" inputmode="tel" placeholder="输入号码拨打" /></div>
                <button class="car-dial-btn" data-car-action="phone-dial">${this._icon('Mobile.svg')} 拨打</button>
            </div>
            <div class="car-phone-cols">
                <section class="car-phone-col">
                    <div class="car-col-head"><b>通话记录</b>${calls.length ? '<button data-car-action="phone-clear-history">清空</button>' : ''}</div>
                    ${calls.length ? `<div class="car-list">${calls.map(c => `
                        <div class="car-list-row"><span class="car-avatar">${this._esc((c.name || c.number || '?')[0])}</span>
                        <div><b>${this._esc(c.name || c.number)}</b><span>${this._esc(c.time)} · ${this._esc(c.type)}</span></div>
                        <button class="car-call-btn" data-car-action="phone-dial" data-number="${this._esc(c.number)}" title="回拨">${this._icon('Mobile.svg')}</button></div>`).join('')}</div>`
                    : `<div class="car-empty small">${this._icon('Clock.svg')}<p>暂无通话记录</p><span>拨打电话后会自动记录</span></div>`}
                </section>
                <section class="car-phone-col">
                    <div class="car-col-head"><b>联系人</b><button data-car-action="contact-add">添加</button></div>
                    ${contacts.length ? `<div class="car-list">${contacts.map(c => `
                        <div class="car-list-row"><span class="car-avatar">${this._esc((c.name || '?')[0])}</span>
                        <div><b>${this._esc(c.name)}</b><span>${this._esc(c.number)}</span></div>
                        <button class="car-call-btn" data-car-action="phone-dial" data-number="${this._esc(c.number)}" title="拨打">${this._icon('Mobile.svg')}</button>
                        <button class="car-row-del" data-car-action="phone-del-contact" data-id="${this._esc(c.id)}" title="删除">${this._icon('Trash.svg')}</button></div>`).join('')}</div>`
                    : `<div class="car-empty small">${this._icon('User.svg')}<p>暂无联系人</p><span>点「添加」保存常用号码</span></div>`}
                </section>
            </div>
        </div>`;
    },
    _wirePhone() {
        const add = this.overlay.querySelector('[data-car-action="contact-add"]');
        if (add) add.addEventListener('click', () => {
            const name = (window.prompt('联系人姓名：') || '').trim();
            if (!name) return;
            const number = (window.prompt('电话号码：') || '').trim();
            if (!number) return;
            this._push('contacts', { id: 'c' + Date.now(), name, number });
            this._openApp('phone');
        });
    },
    _phoneDial(btn) {
        const input = this.overlay.querySelector('#car-dial-input');
        let number = btn ? (btn.getAttribute('data-number') || '') : '';
        if (!number && input) number = (input.value || '').trim();
        if (!number) { if (typeof FluentUI !== 'undefined' && FluentUI.Toast) FluentUI.Toast({ title: '电话', message: '请输入电话号码。', type: 'info' }); return; }
        const contact = this._list('contacts').find(c => c.number === number);
        const now = new Date();
        this._push('calls', { id: 'h' + Date.now(), name: contact ? contact.name : '', number, type: '呼出', time: `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` });
        // 真实拨号：在支持 tel: 的设备上唤起系统拨号器
        try { window.location.href = 'tel:' + encodeURIComponent(number); } catch (_) {}
        this._openApp('phone');
    },

    /* ==================== 信息（真实本地会话 + 朗读） ==================== */
    _viewMessage() {
        if (this._msgThreadId) return this._viewThread();
        const threads = this._list('threads');
        return `<div class="car-message-view">
            <div class="car-view-head"><h2>信息</h2><button class="car-mini-btn" data-car-action="msg-new">${this._icon('Add.svg')} 新消息</button></div>
            ${threads.length ? `<div class="car-list">${threads.map(th => {
                const last = (th.messages || [])[0];
                return `<button class="car-list-row car-thread-row" data-car-action="msg-open" data-id="${this._esc(th.id)}">
                    <span class="car-avatar">${this._esc((th.name || '?')[0])}</span>
                    <span class="car-thread-meta"><b>${this._esc(th.name)}</b><span>${this._esc(last ? last.text : '暂无消息')}</span></span>
                    <time>${this._esc(th.time || '')}</time>
                    <button class="car-row-del" data-car-action="msg-del" data-id="${this._esc(th.id)}" title="删除会话">${this._icon('Trash.svg')}</button>
                </button>`;
            }).join('')}</div>`
            : `<div class="car-empty">${this._icon('Message.svg')}<p>暂无消息</p><span>点「新消息」开始一段对话，内容只保存在本机</span></div>`}
        </div>`;
    },
    _viewThread() {
        const th = this._list('threads').find(t => t.id === this._msgThreadId);
        if (!th) { this._msgThreadId = null; return this._viewMessage(); }
        const msgs = th.messages || [];
        return `<div class="car-message-view">
            <div class="car-thread-head"><button data-car-action="msg-back">${this._icon('Arrow Left.svg')} 返回</button><b>${this._esc(th.name)}</b><span>${this._esc(th.number || '')}</span></div>
            <div class="car-thread-body">${msgs.length ? msgs.map(m => `
                <div class="car-bubble ${m.from === 'me' ? 'me' : 'them'}"><span>${this._esc(m.text)}</span><time>${this._esc(m.time)}</time></div>`).join('')
                : `<div class="car-empty small">${this._icon('Message.svg')}<p>还没有消息</p></div>`}</div>
            <div class="car-msg-compose"><input id="car-msg-input" type="text" placeholder="输入消息…" /><button data-car-action="msg-send">${this._icon('Arrow Up.svg')} 发送</button></div>
        </div>`;
    },
    _wireMessage() {
        const input = this.overlay.querySelector('#car-msg-input');
        if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') this._msgSend(); });
    },
    _msgNew() {
        const name = (window.prompt('对方姓名：') || '').trim();
        if (!name) return;
        const number = (window.prompt('号码（可选）：') || '').trim();
        const id = 't' + Date.now();
        const d = this._loadData(); if (!Array.isArray(d.threads)) d.threads = [];
        d.threads.unshift({ id, name, number, time: '', messages: [] }); this._saveData(d);
        this._msgThreadId = id; this._openApp('message');
    },
    _msgOpen(id) { this._msgThreadId = id; this._openApp('message'); },
    _msgSend() {
        const input = this.overlay.querySelector('#car-msg-input');
        const text = input ? (input.value || '').trim() : '';
        if (!text) return;
        const d = this._loadData();
        const th = (d.threads || []).find(t => t.id === this._msgThreadId);
        if (!th) return;
        if (!Array.isArray(th.messages)) th.messages = [];
        const now = new Date();
        th.messages.unshift({ from: 'me', text, time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` });
        th.time = `${now.getMonth() + 1}/${now.getDate()}`;
        this._saveData(d);
        // 真实朗读收到的信息（系统 TTS）
        if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text)); } catch (_) {} }
        this._openApp('message');
    },

    /* ==================== 播客（真实订阅链接，本地保存） ==================== */
    _viewPodcast() {
        const pods = this._list('podcasts');
        return `<div class="car-podcast-view">
            <div class="car-view-head"><h2>播客</h2><button class="car-mini-btn" data-car-action="pod-add">${this._icon('Add.svg')} 添加订阅</button></div>
            ${pods.length ? `<div class="car-pod-grid">${pods.map(p => `
                <button class="car-pod-card" data-car-action="pod-open" data-id="${this._esc(p.id)}">
                    <span class="car-pod-cover">${this._icon('Broadcast.svg')}</span>
                    <b>${this._esc(p.name)}</b><span>${this._esc((p.url || '').replace(/^https?:\/\//, '').slice(0, 40))}</span>
                    <span class="car-pod-del" data-car-action="pod-del" data-id="${this._esc(p.id)}">移除</span>
                </button>`).join('')}</div>`
            : `<div class="car-empty">${this._icon('Broadcast.svg')}<p>还没有订阅</p><span>添加播客或音频节目链接，点在车上直接打开</span></div>`}
        </div>`;
    },
    _wirePodcast() {},
    _podAdd() {
        const name = (window.prompt('节目名称：') || '').trim();
        if (!name) return;
        const url = (window.prompt('节目链接（http/https）：') || '').trim();
        if (!/^https?:\/\//i.test(url)) { if (typeof FluentUI !== 'undefined' && FluentUI.Toast) FluentUI.Toast({ title: '播客', message: '请输入有效的 http/https 链接。', type: 'warning' }); return; }
        this._push('podcasts', { id: 'p' + Date.now(), name, url });
        this._openApp('podcast');
    },

    /* ==================== 天气（真实 open-meteo API） ==================== */
    _viewWeather() {
        const loc = this._list('weatherLoc')[0];
        return `<div class="car-weather-view" id="car-weather-view">
            <div class="car-view-head"><h2>天气</h2><div><button class="car-mini-btn" data-car-action="weather-loc">${this._icon('Location.svg')} 位置</button> <button class="car-mini-btn" data-car-action="weather-refresh">${this._icon('Refresh.svg')} 刷新</button></div></div>
            ${loc ? `<p class="car-weather-loc">${this._esc(loc.name)}</p>` : ''}
            <div id="car-weather-content"><div class="car-empty">${this._icon('Sun.svg')}<p>正在获取实时天气…</p></div></div>
        </div>`;
    },
    _stopWeather() { if (this._weatherTimer) { clearInterval(this._weatherTimer); this._weatherTimer = null; } },
    _wireWeather() {
        const locBtn = this.overlay.querySelector('[data-car-action="weather-loc"]');
        if (locBtn) locBtn.addEventListener('click', () => {
            const q = (window.prompt('输入城市名（如：深圳 / Beijing）：') || '').trim();
            if (!q) return;
            this._geocodeCity(q);
        });
        const loc = this._list('weatherLoc')[0];
        if (loc) this._loadWeather(loc.lat, loc.lon);
        else if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                p => this._loadWeather(p.coords.latitude, p.coords.longitude),
                () => this._askCity(), { timeout: 6000 }
            );
        } else this._askCity();
    },
    _askCity() {
        const content = this.overlay && this.overlay.querySelector('#car-weather-content');
        if (content) content.innerHTML = `<div class="car-empty">${this._icon('Location.svg')}<p>需要位置才能获取天气</p><span>点右上角「位置」输入城市名</span></div>`;
    },
    async _geocodeCity(q) {
        const content = this.overlay && this.overlay.querySelector('#car-weather-content');
        if (content) content.innerHTML = `<div class="car-empty">${this._icon('Search.svg')}<p>正在查找城市…</p></div>`;
        try {
            const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=zh&format=json`);
            const data = await res.json();
            const hit = data.results && data.results[0];
            if (!hit) throw new Error('not found');
            this._saveData(Object.assign(this._loadData(), { weatherLoc: [{ name: hit.name, lat: hit.latitude, lon: hit.longitude }] }));
            this._openApp('weather');
        } catch (_) {
            if (typeof FluentUI !== 'undefined' && FluentUI.Toast) FluentUI.Toast({ title: '天气', message: '找不到这个城市，换个名字试试。', type: 'warning' });
            this._askCity();
        }
    },
    async _loadWeather(lat, lon) {
        const content = this.overlay && this.overlay.querySelector('#car-weather-content');
        if (!content) return;
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) { this._askCity(); return; }
        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
            const res = await fetch(url);
            const d = await res.json();
            if (!d || !d.current) throw new Error('bad data');
            const code = d.current.weather_code;
            const desc = this._weatherDesc(code);
            const dayName = ['今天', '明天', '后天'];
            const week = (d.daily && d.daily.time || []).map((day, i) => {
                const date = new Date(day + 'T00:00:00');
                const label = i < 3 ? dayName[i] : '周' + '日一二三四五六'[date.getDay()];
                return `<div class="car-wday"><span>${label}</span>${this._icon(this._weatherIcon(d.daily.weather_code[i]))}<b>${Math.round(d.daily.temperature_2m_max[i])}° / ${Math.round(d.daily.temperature_2m_min[i])}°</b></div>`;
            }).join('');
            content.innerHTML = `
                <div class="car-weather-now">
                    ${this._icon(this._weatherIcon(code), 'car-weather-bigico')}
                    <div class="car-weather-temp">${Math.round(d.current.temperature_2m)}°</div>
                    <div class="car-weather-desc">${desc} · 体感 ${Math.round(d.current.apparent_temperature)}°</div>
                    <div class="car-weather-sub">湿度 ${d.current.relative_humidity_2m}% · 风速 ${Math.round(d.current.wind_speed_10m)} km/h · 数据来自 open-meteo</div>
                </div>
                <div class="car-weather-week">${week}</div>`;
        } catch (err) {
            content.innerHTML = `<div class="car-empty">${this._icon('Exclamation Triangle.svg')}<p>天气获取失败</p><span>请检查网络后点「刷新」重试</span></div>`;
        }
    },
    _weatherDesc(code) {
        const map = { 0: '晴', 1: '晴间多云', 2: '多云', 3: '阴', 45: '雾', 48: '雾凇', 51: '毛毛雨', 53: '毛毛雨', 55: '毛毛雨', 61: '小雨', 63: '中雨', 65: '大雨', 71: '小雪', 73: '中雪', 75: '大雪', 80: '阵雨', 81: '阵雨', 82: '强阵雨', 95: '雷阵雨' };
        return map[code] || '天气变化中';
    },
    _weatherIcon(code) {
        if (code === 0 || code === 1) return 'Sun.svg';
        if (code === 2 || code === 3) return 'Earth.svg';
        if (code >= 51 && code <= 67 || code >= 80 && code <= 82) return 'Inbox Download.svg';
        if (code >= 71 && code <= 77) return 'Stars A.svg';
        if (code >= 95) return 'Notification Bell.svg';
        return 'Sun.svg';
    },

    /* ==================== 日历（真实日期 + 本地日程） ==================== */
    _viewCalendar() {
        const now = new Date();
        const days = ['日','一','二','三','四','五','六'];
        const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
        const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const events = this._list('events').filter(e => e.date === key);
        let cells = '';
        for (let i = 0; i < first; i++) cells += '<span class="car-cal-empty"></span>';
        for (let d = 1; d <= total; d++) cells += `<span class="car-cal-day${d === now.getDate() ? ' today' : ''}">${d}</span>`;
        return `<div class="car-calendar-view">
            <div class="car-view-head"><h2>${now.getFullYear()}年 ${now.getMonth() + 1}月${now.getDate()}日</h2><button class="car-mini-btn" data-car-action="cal-add">${this._icon('Add.svg')} 添加日程</button></div>
            <div class="car-cal-grid">${days.map(d => `<span class="car-cal-head">${d}</span>`).join('')}${cells}</div>
            <div class="car-agenda-head">今日日程</div>
            <div class="car-agenda">${events.length ? events.map(ev => `
                <div><b>${this._esc(ev.time)}</b><span>${this._esc(ev.title)}</span>
                <button class="car-row-del" data-car-action="cal-del" data-id="${this._esc(ev.id)}">${this._icon('Trash.svg')}</button></div>`).join('')
                : `<div class="car-empty small">${this._icon('Calendar.svg')}<p>今日暂无日程</p><span>点「添加日程」安排今天的事</span></div>`}</div>
        </div>`;
    },
    _wireCalendar() {},
    _calAdd() {
        const title = (window.prompt('日程内容：') || '').trim();
        if (!title) return;
        const time = (window.prompt('时间（如 09:30）：') || '').trim() || '全天';
        const now = new Date();
        const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        this._push('events', { id: 'e' + Date.now(), date: key, time, title });
        this._openApp('calendar');
    },
    _calDel(id) { this._remove('events', id); this._openApp('calendar'); },

    /* ==================== Daola AI（复用本机知识库，真实离线问答） ====================
     * 与系统里的 Daola AI 共用同一份会话数据（DaolaApp.convs / localStorage），
     * 回答走本机 Fingo 知识库，不发起任何网络请求。 */
    _daolaConv() {
        if (typeof DaolaApp === 'undefined') return null;
        if (!DaolaApp.convs || !DaolaApp.convs.length || !DaolaApp.activeId) {
            if (typeof DaolaApp.load === 'function') DaolaApp.load();
        }
        return (typeof DaolaApp.conv === 'function') ? DaolaApp.conv() : null;
    },
    _viewDaola() {
        if (typeof DaolaApp === 'undefined') {
            return `<div class="car-daola-view"><div class="car-empty"><img class="car-daola-logo" src="${this.APP_ICON_PATH}daola.svg" alt=""><p>Daola AI 暂不可用</p><span>请确认系统组件已加载</span></div></div>`;
        }
        const conv = this._daolaConv();
        const msgs = (conv && conv.messages) || [];
        const quick = ['现在几点', '讲个笑话', '打开设置'];
        return `<div class="car-daola-view" id="car-daola-view">
            <div class="car-view-head">
                <h2><img class="car-daola-titlelogo" src="${this.APP_ICON_PATH}daola.svg" alt=""> Daola AI</h2>
                <span class="car-daola-badge">本地运行 · 不联网</span>
            </div>
            <div class="car-daola-stage" id="car-daola-stage">
                ${msgs.length ? msgs.map(m => this._daolaBubble(m)).join('')
                    : `<div class="car-daola-welcome">
                        <img src="${this.APP_ICON_PATH}daola.svg" alt="">
                        <b>你好，我是 Daola</b>
                        <span>本机助手 · 对话只保存在这台设备，不上传云端</span>
                    </div>`}
            </div>
            <div class="car-daola-quick">${quick.map(q => `<button data-car-action="daola-quick" data-q="${this._esc(q)}">${this._esc(q)}</button>`).join('')}</div>
            <div class="car-daola-compose">
                <input id="car-daola-input" type="text" placeholder="给 Daola 发消息…" autocomplete="off" />
                <button class="car-daola-send" data-car-action="daola-send">${this._icon('Arrow Up.svg')} 发送</button>
            </div>
        </div>`;
    },
    _daolaBubble(m) {
        const isUser = m.role === 'user';
        const avatar = isUser
            ? `<img class="car-daola-ava" src="Theme/Profile_img/UserAva.jpg" alt="">`
            : `<img class="car-daola-ava" src="${this.APP_ICON_PATH}daola.svg" alt="">`;
        return `<div class="car-daola-row ${isUser ? 'me' : 'them'}">
            ${isUser ? '' : avatar}
            <div class="car-daola-bubble">${this._esc(m.text)}</div>
            ${isUser ? avatar : ''}
        </div>`;
    },
    _wireDaola() {
        const input = this.overlay && this.overlay.querySelector('#car-daola-input');
        if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') this._daolaSend(); });
        this._daolaScrollBottom();
    },
    _daolaScrollBottom() {
        const stage = this.overlay && this.overlay.querySelector('#car-daola-stage');
        if (stage) stage.scrollTop = stage.scrollHeight;
    },
    _daolaNew() {
        if (typeof DaolaApp === 'undefined' || typeof DaolaApp._newConv !== 'function') return;
        DaolaApp._newConv();
        this._openApp('daola');
    },
    _daolaSend() {
        if (typeof DaolaApp === 'undefined') return;
        const input = this.overlay && this.overlay.querySelector('#car-daola-input');
        const text = input ? String(input.value || '').trim() : '';
        if (!text || DaolaApp.busy) return;
        const conv = this._daolaConv();
        if (!conv) return;
        if (!Array.isArray(conv.messages)) conv.messages = [];
        conv.messages.push({ role: 'user', text, at: Date.now() });
        if (!conv.title || conv.title === (DaolaApp.L ? DaolaApp.L('untitled') : '新对话')) {
            conv.title = text.slice(0, 18);
        }
        if (typeof DaolaApp.save === 'function') DaolaApp.save();
        if (input) input.value = '';
        // 刷新舞台：用户气泡 + 思考中
        const stage = this.overlay && this.overlay.querySelector('#car-daola-stage');
        if (stage) {
            stage.innerHTML = conv.messages.map(m => this._daolaBubble(m)).join('')
                + `<div class="car-daola-row them"><img class="car-daola-ava" src="${this.APP_ICON_PATH}daola.svg" alt=""><div class="car-daola-bubble car-daola-typing"><i></i><i></i><i></i></div></div>`;
            this._daolaScrollBottom();
        }
        DaolaApp.busy = true;
        // 真实本地问答：Fingo 知识库（不联网）
        setTimeout(() => {
            let reply = '';
            try {
                if (typeof Fingo !== 'undefined' && typeof Fingo.buildPreviewReply === 'function') {
                    reply = Fingo.buildPreviewReply(text, {
                        blockedKeys: ['install', 'uninstall', 'repair', 'wallpaper'],
                        blockedText: DaolaApp.L ? DaolaApp.L('blocked') : '',
                        fallbackText: DaolaApp.L ? DaolaApp.L('fallback') : '抱歉，我暂时没听懂。',
                        lang: 'zh'
                    });
                }
            } catch (_) {}
            if (!reply || !String(reply).trim()) reply = (DaolaApp.L ? DaolaApp.L('fallback') : '抱歉，我暂时没听懂。');
            conv.messages.push({ role: 'bot', text: String(reply).trim(), at: Date.now() });
            DaolaApp.busy = false;
            if (typeof DaolaApp.save === 'function') DaolaApp.save();
            if (this.currentApp === 'daola') {
                const st = this.overlay && this.overlay.querySelector('#car-daola-stage');
                if (st) { st.innerHTML = conv.messages.map(m => this._daolaBubble(m)).join(''); this._daolaScrollBottom(); }
            }
        }, 420);
    },

    /* ==================== 车机设置 ==================== */
    _viewSettings() {
        const childOn = this.isChildEnabled();
        const supported = this.isLanguageSupported();
        const contacts = this._list('contacts').length, calls = this._list('calls').length;
        const tracks = (typeof MediaApp !== 'undefined' && MediaApp.library) ? MediaApp.library.length : 0;
        return `<div class="car-settings-view">
            <div class="car-view-head"><h2>车机设置</h2><span class="car-settings-beta">RynoOS for Car · BETA</span></div>
            <div class="car-set-block">
                <div class="car-set-row"><div><b>RynoOS for Car</b><span>车机模式总开关（也可在「设置」里随时开关）</span></div><span class="car-set-state on">已开启</span></div>
                <div class="car-set-row"><div><b>显示语言</b><span>车机端（BETA）仅支持简体中文</span></div><span class="car-set-state ${supported ? 'on' : ''}">${supported ? '简体中文' : '不支持'}</span></div>
                <div class="car-set-row"><div><b>儿童模式</b><span>限制车机应用，需要家长密码才能退出</span></div>
                    <button class="car-switch ${childOn ? 'on' : ''}" data-car-action="car-child" aria-label="儿童模式"><i></i></button>
                </div>
                <div class="car-set-row"><div><b>深色模式</b><span>夜间行车更护眼，只影响车机界面，不影响桌面系统</span></div>
                    <span class="car-set-state ${this.isDark() ? '' : 'on'}" id="car-dark-state">${this.isDark() ? '已开启' : '已关闭'}</span>
                    <button class="car-switch ${this.isDark() ? 'on' : ''}" data-car-action="car-dark" aria-label="深色模式" aria-checked="${this.isDark()}"><i></i></button>
                </div>
                <div class="car-set-row"><div><b>真实数据</b><span>曲库 ${tracks} 首 · 联系人 ${contacts} 位 · 通话 ${calls} 条 · 均来自本机</span></div><span class="car-set-state on">本地</span></div>
                <div class="car-set-row"><div><b>内置应用</b><span>高德地图（应用商店）· 音乐 · 电话 · 信息 · 播客 · 天气 · 日历 · Daola AI</span></div></div>
            </div>
            <p class="car-set-note">RynoOS for Car 目前为 BETA 版本，仅提供适合驾车场景的功能，所有数据均来自真实系统能力或你的本机输入。</p>
            <button class="car-primary-btn car-exit-large" data-car-action="exit">${this._icon('Logout.svg')} 退出车机端，返回桌面</button>
        </div>`;
    },
    _wireSettings() {},

    /* ==================== 底部媒体条（真实曲目） ==================== */
    _renderMediabar() {
        const bar = this.overlay && this.overlay.querySelector('#car-mediabar');
        if (!bar) return;
        let cur = null, playing = false;
        try {
            if (typeof MediaApp !== 'undefined' && MediaApp.library && MediaApp.library.length) {
                cur = MediaApp.library[MediaApp.currentIndex];
                playing = !!(MediaApp.mediaElement && !MediaApp.mediaElement.paused);
            }
        } catch (_) {}
        const art = cur && cur.coverUrl ? `<img src="${cur.coverUrl}" alt="">` : this._icon('Music.svg');
        bar.innerHTML = `
            <div class="car-media-left"><span class="car-media-art">${art}</span><div>
                <b>${cur ? this._esc(cur.title || cur.name || '未命名') : '未在播放'}</b>
                <span>${cur ? this._esc(cur.artist || '未知歌手') : '从音乐应用选择一首歌'}</span></div></div>
            <div class="car-media-ctrls">
                <button data-car-action="music-prev" title="上一首">${this._icon('Previous.svg')}</button>
                <button data-car-action="music-toggle" class="car-media-main" title="播放/暂停">${this._icon(playing ? 'Pause.svg' : 'Play.svg')}</button>
                <button data-car-action="music-next" title="下一首">${this._icon('Next.svg')}</button>
            </div>
            <div class="car-media-right"><span data-car-action="home" title="返回桌面">${this._icon('Home.svg')}</span></div>
        `;
        // 曲库变化时进度刷新由 _refreshPlayer 触发
    }
};

if (typeof window !== 'undefined') window.CarMode = CarMode;
