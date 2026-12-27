/**
 * Windows 11 风格桌面外壳
 * 居中任务栏 + 开始菜单 + 快速设置。复用 Desktop.apps 与 WindowManager.openApp。
 */
const WinShell = (() => {
    const ICONS = {
        start: '<svg viewBox="0 0 24 24" width="24" height="24"><rect x="2" y="2" width="9" height="9" rx="1" fill="#0078d4"/><rect x="13" y="2" width="9" height="9" rx="1" fill="#0078d4"/><rect x="2" y="13" width="9" height="9" rx="1" fill="#0078d4"/><rect x="13" y="13" width="9" height="9" rx="1" fill="#0078d4"/></svg>',
        search: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21" stroke-linecap="round"/></svg>',
        // Win11 26H2 (26300) 搜索：放大镜 + 紫粉 AI 星光
        searchSpark: '<svg viewBox="0 0 26 26" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.4" opacity=".95"/><path d="M15.2 15.2 L21 21" opacity=".95"/><path d="M19.6 2.9l.6 2 2 .6-2 .6-.6 2-.6-2-2-.6 2-.6z" fill="#e879f9" stroke="none"/><path d="M22.9 10.2l.36 1.2 1.2.36-1.2.36-.36 1.2-.36-1.2-1.2-.36 1.2-.36z" fill="#fb7185" stroke="none"/></svg>',
        taskview: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="13" height="9" rx="1.5"/><rect x="8" y="10" width="13" height="9" rx="1.5" fill="rgba(0,0,0,0.15)"/></svg>',
        widgets: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/></svg>',
        wifi: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2.5 9 C7 4.5 17 4.5 21.5 9"/><path d="M5.5 12.5 C9 9.3 15 9.3 18.5 12.5"/><path d="M8.5 16 C10.5 14.2 13.5 14.2 15.5 16"/><circle cx="12" cy="19" r="1.2" fill="currentColor" stroke="none"/></svg>',
        sound: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9 H7 L12 5 V19 L7 15 H4 Z" fill="currentColor" stroke="none"/><path d="M16 9 C17.5 10.5 17.5 13.5 16 15"/><path d="M18.5 7 C21.5 10 21.5 14 18.5 17"/></svg>',
        battery: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="8" width="17" height="8" rx="2"/><rect x="4" y="10" width="11" height="4" rx="1" fill="currentColor" stroke="none"/><rect x="20.5" y="10.5" width="2" height="3" rx="1" fill="currentColor" stroke="none"/></svg>',
        weather: '<svg viewBox="0 0 24 24" width="18" height="18" fill="#f2a900"><circle cx="8" cy="8" r="4"/><path d="M14 18 a4 4 0 1 1 1-7.5 a5 5 0 0 0 9.5 2.5 a3.5 3.5 0 0 1 -10.5 5 Z" fill="#cfd8e3"/></svg>',
        bluetooth: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M7 7 L17 17 L12 22 L12 2 L17 7 L7 17"/></svg>',
        screenshot: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.2"/><path d="M9 6 l1.5 -2 h3 L15 6" stroke-linejoin="round"/></svg>',
        accessibility: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="4.5" r="1.8" fill="currentColor" stroke="none"/><path d="M5 8 L19 8 M12 8 L12 14 M12 14 L8 21 M12 14 L16 21"/></svg>',
        nightlight: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 14.5 A8 8 0 1 1 9.5 4 A6 6 0 0 0 20 14.5 Z" fill="currentColor" stroke="none"/></svg>',
        focus: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/></svg>',
        brightness: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/></svg>',
        volume: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9 H7 L12 5 V19 L7 15 H4 Z" fill="currentColor" stroke="none"/><path d="M15 9 C16.5 10.5 16.5 13.5 15 15"/></svg>',
        power: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4 V12"/><path d="M6.5 8 a8 8 0 1 0 11 0"/></svg>',
        lock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11 V7 a4 4 0 0 1 8 0 v4"/></svg>',
        settings: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
        plus: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    };

    const DEFAULT_PINNED = ['files', 'browser', 'notes', 'calculator', 'weather', 'clock', 'photos', 'media', 'settings', 'appshop', 'terminal', 'camera', 'turbowarp', 'whiteboard', 'daola'];
    /* 任务栏固定应用：按 PPT 只放 浏览器 / 文件管理 / App Shop / AI，用户可通过 + 号增删 */
    const TASKBAR_DEFAULT_PINNED = ['browser', 'files', 'appshop', 'daola'];
    const USER_AVATAR = 'Theme/Profile_img/UserAva.jpg';
    let root = null, els = {}, timer = null, indTimer = null, clockTimer = null;

    function appList() {
        const pinned = (typeof State !== 'undefined' && State.settings && Array.isArray(State.settings.pinnedApps) && State.settings.pinnedApps.length)
            ? State.settings.pinnedApps
            : DEFAULT_PINNED;
        const all = (typeof Desktop !== 'undefined' && Array.isArray(Desktop.apps)) ? Desktop.apps : [];
        const map = Object.fromEntries(all.map(a => [a.id, a]));
        const ids = pinned.filter(id => map[id]);
        // 补充：把运行中的、未在固定里的应用也显示
        if (typeof WindowManager !== 'undefined' && Array.isArray(WindowManager.windows)) {
            WindowManager.windows.forEach(w => { if (w && w.appId && map[w.appId] && !ids.includes(w.appId)) ids.push(w.appId); });
        }
        return ids.map(id => map[id]);
    }

    /* —— 任务栏固定应用（独立于开始菜单的固定列表） —— */
    function taskbarPinIdsSnapshot() {
        const custom = (typeof State !== 'undefined' && State.settings && Array.isArray(State.settings.taskbarPinnedApps))
            ? State.settings.taskbarPinnedApps.slice()
            : null;
        return (custom && custom.length) ? custom : TASKBAR_DEFAULT_PINNED.slice();
    }

    function taskbarAppList() {
        const all = (typeof Desktop !== 'undefined' && Array.isArray(Desktop.apps)) ? Desktop.apps : [];
        const map = Object.fromEntries(all.map(a => [a.id, a]));
        const ids = taskbarPinIdsSnapshot().filter(id => map[id]);
        // 补充：把运行中的、未在固定里的应用也显示，保证运行指示可见
        if (typeof WindowManager !== 'undefined' && Array.isArray(WindowManager.windows)) {
            WindowManager.windows.forEach(w => { if (w && w.appId && map[w.appId] && !ids.includes(w.appId)) ids.push(w.appId); });
        }
        return ids.map(id => map[id]);
    }

    async function saveTaskbarPins(ids) {
        if (typeof State !== 'undefined' && typeof State.updateSettings === 'function') {
            await State.updateSettings({ taskbarPinnedApps: ids });
        }
        renderApps();
        renderPinList();
    }

    function unpinTaskbarApp(id) {
        saveTaskbarPins(taskbarPinIdsSnapshot().filter(x => x !== id));
        toast('已从任务栏取消固定');
    }

    function toggleTaskbarPin(id) {
        const ids = taskbarPinIdsSnapshot();
        const i = ids.indexOf(id);
        if (i >= 0) { ids.splice(i, 1); toast('已从任务栏取消固定'); }
        else { ids.push(id); toast('已固定到任务栏'); }
        saveTaskbarPins(ids);
    }

    function appTitle(app) {
        let tStr = '';
        try { tStr = (typeof t === 'function') ? t(app.id + '.title') : ''; } catch (e) {}
        if (!tStr || tStr === app.id + '.title') tStr = app.title || app.name || app.id;
        return tStr;
    }

    function el(tag, cls, html) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }

    function buildTaskbar() {
        const bar = el('div', 'win-taskbar');
        bar.id = 'win-taskbar';

        const start = el('button', 'win-tb-btn start');
        start.title = '开始';
        start.innerHTML = '<img class="win-start-logo" src="Theme/Icon/rynoos_logo.svg" alt="RynoOS">';
        start.addEventListener('click', (e) => { e.stopPropagation(); toggleStart(); });

        const search = el('button', 'win-tb-btn win-tb-daola');
        search.id = 'win-tb-daola-btn';
        search.title = (typeof DaolaBar !== 'undefined' && DaolaBar.L) ? DaolaBar.L('askPrefix') : '问问Daola';
        // Win11 26H2 (26300) 搜索样式：放大镜 + 紫粉 AI 星光 + 「搜索」文字
        search.innerHTML = `
            <span class="win-tb-search-glyph">${ICONS.searchSpark}</span>
            <span class="win-tb-search-label"></span>`;
        search.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof DaolaBar !== 'undefined' && DaolaBar.toggle) {
                const wasOpen = !!DaolaBar.open;
                closeAll();
                if (!wasOpen) DaolaBar.openBar();
            } else openSearch();
        });

        const tv = el('button', 'win-tb-btn', ICONS.taskview);
        tv.title = '任务视图';
        tv.addEventListener('click', () => { if (typeof WindowManager !== 'undefined' && WindowManager.toggleTaskView) WindowManager.toggleTaskView(); });

        const apps = el('div', 'win-tb-apps');
        apps.id = 'win-tb-apps';

        const sep = el('div', 'win-tb-sep');
        const widgets = el('button', 'win-tb-btn', ICONS.widgets);
        widgets.title = '小组件';
        widgets.addEventListener('click', () => { if (typeof Widgets !== 'undefined' && Widgets.toggle) Widgets.toggle(); });

        const tray = el('div', 'win-tb-tray');
        const weather = el('div', 'win-tb-weather');
        weather.title = '天气 · 北京（点击查看）';
        weather.addEventListener('click', (e) => { e.stopPropagation(); toggleWeatherPanel(); });
        const wifi = el('button', 'win-tb-btn', ICONS.wifi);
        wifi.title = 'Wi-Fi';
        wifi.addEventListener('click', (e) => { e.stopPropagation(); toggleQuick('wifi'); });
        const sound = el('button', 'win-tb-btn', ICONS.sound);
        sound.title = '声音';
        sound.addEventListener('click', (e) => { e.stopPropagation(); toggleQuick('sound'); });
        const battery = el('button', 'win-tb-btn', ICONS.battery);
        battery.title = '电池';
        battery.addEventListener('click', (e) => { e.stopPropagation(); toast('电池电量 100% · 已接通电源'); });
        const clock = el('div', 'win-tb-clock');
        clock.addEventListener('click', (e) => { e.stopPropagation(); toggleQuick('clock'); });
        tray.append(wifi, sound, battery, clock);

        els.startLogo = start.querySelector('.win-start-logo');
        els.weather = weather;

        // 任务栏搜索按钮上的「搜索」文字（Win11 26H2 样式）
        const applySearchLabel = () => {
            const label = search.querySelector('.win-tb-search-label');
            if (!label) return;
            let txt = '搜索';
            try {
                if (typeof I18n !== 'undefined' && I18n.t) txt = I18n.t('start.quick.search') || txt;
            } catch (_) {}
            label.textContent = txt;
        };
        applySearchLabel();

        bar.append(weather, start, search, tv, apps, sep, widgets, tray);
        els.start = start;
        els.apps = apps;
        els.search = search;
        els.clock = clock;
        els.bar = bar;
        return bar;
    }

    function buildStart() {
        const menu = el('div', 'win-start');
        menu.id = 'win-start';
        menu.innerHTML = `
            <div class="win-start-header">
                <img src="${USER_AVATAR}" alt="User" onerror="this.style.background='#888'">
                <div class="win-start-greet" id="win-start-greet">你好</div>
            </div>
            <div class="win-start-search">
                ${ICONS.search}
                <input type="text" id="win-start-search-input" placeholder="搜索应用、设置和文档" autocomplete="off">
            </div>
            <div class="win-start-section-title">已固定</div>
            <div class="win-start-pinned" id="win-start-pinned"></div>
            <div class="win-start-recommend">
                <div class="win-start-section-title">推荐的项目</div>
                <div class="win-start-rec-grid" id="win-start-rec"></div>
            </div>
            <div class="win-start-footer">
                <div class="win-start-user">
                    <img src="${USER_AVATAR}" alt="User" onerror="this.style.background='#888'">
                    <span id="win-start-username">Owner</span>
                </div>
                <div class="win-start-power">
                    <button id="win-start-lock" title="锁屏">${ICONS.lock}</button>
                    <button id="win-start-shutdown" title="电源">${ICONS.power}</button>
                </div>
            </div>`;
        els.startMenu = menu;
        return menu;
    }

    function buildQuick() {
        const q = el('div', 'win-quick');
        q.id = 'win-quick';
        const toggles = [
            { id: 'wifi', icon: ICONS.wifi, label: 'Wi-Fi', on: true },
            { id: 'bluetooth', icon: ICONS.bluetooth, label: '蓝牙', on: false },
            { id: 'screenshot', icon: ICONS.screenshot, label: '截屏', on: false },
            { id: 'accessibility', icon: ICONS.accessibility, label: '无障碍', on: false },
            { id: 'nightlight', icon: ICONS.nightlight, label: '夜间模式', on: false },
            { id: 'focus', icon: ICONS.focus, label: '专注', on: false },
        ];
        let gridHtml = '<div class="win-quick-grid">';
        toggles.forEach(tg => {
            gridHtml += `<button class="win-quick-toggle ${tg.on ? 'on' : ''}" data-qtoggle="${tg.id}">${tg.icon}<span>${tg.label}</span></button>`;
        });
        gridHtml += '</div>';
        q.innerHTML = gridHtml + `
            <div class="win-quick-slider">${ICONS.brightness}<input type="range" min="10" max="100" value="80" id="win-brightness"></div>
            <div class="win-quick-slider">${ICONS.volume}<input type="range" min="0" max="100" value="65" id="win-volume"></div>
            <div class="win-quick-footer">
                <button id="win-quick-settings" title="设置">${ICONS.settings}</button>
                <button id="win-quick-power" title="电源">${ICONS.power}</button>
            </div>`;
        els.quick = q;
        return q;
    }

    function renderApps() {
        if (!els.apps) return;
        els.apps.innerHTML = '';
        taskbarAppList().forEach(app => {
            const btn = el('button', 'win-tb-app');
            btn.dataset.appId = app.id;
            btn.title = appTitle(app);
            const img = el('img');
            img.src = app.icon || USER_AVATAR;
            img.alt = app.id;
            img.onerror = () => { img.src = 'Theme/Icon/App_icon/created_app.png'; };
            const dot = el('span', 'run-dot');
            btn.append(img, dot);
            btn.addEventListener('click', (e) => { e.stopPropagation(); launchApp(app.id); });
            btn.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); unpinTaskbarApp(app.id); });
            els.apps.appendChild(btn);
        });
        const addBtn = el('button', 'win-tb-add', ICONS.plus);
        addBtn.title = '固定应用到任务栏';
        addBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePinPicker(); });
        els.apps.appendChild(addBtn);
        syncIndicators();
    }

    /* —— 任务栏固定应用选择面板（+ 号弹出） —— */
    function buildPinPicker() {
        const p = el('div', 'win-pinpicker');
        p.id = 'win-pinpicker';
        p.addEventListener('click', (e) => e.stopPropagation());
        return p;
    }

    function renderPinList() {
        const p = els.pinPicker;
        if (!p) return;
        const all = (typeof Desktop !== 'undefined' && Array.isArray(Desktop.apps)) ? Desktop.apps : [];
        const pinned = taskbarPinIdsSnapshot();
        p.innerHTML = '<div class="win-pin-head">固定到任务栏</div>';
        const list = el('div', 'win-pin-list');
        all.forEach(app => {
            const isPin = pinned.includes(app.id);
            const b = el('button', 'win-pin-item' + (isPin ? ' pinned' : ''));
            b.title = appTitle(app);
            const img = el('img');
            img.src = app.icon || USER_AVATAR;
            img.onerror = () => { img.src = 'Theme/Icon/App_icon/created_app.png'; };
            const span = el('span', null, appTitle(app));
            const check = el('span', 'win-pin-check', isPin ? '✓' : '');
            b.append(img, span, check);
            b.addEventListener('click', (e) => { e.stopPropagation(); toggleTaskbarPin(app.id); });
            list.appendChild(b);
        });
        p.appendChild(list);
    }

    function togglePinPicker() {
        if (!els.pinPicker) return;
        const open = !els.pinPicker.classList.contains('open');
        closeAll();
        els.pinPicker.classList.toggle('open', open);
        if (open) renderPinList();
    }

    function launchApp(id) {
        if (typeof WindowManager !== 'undefined' && typeof WindowManager.openApp === 'function') {
            WindowManager.openApp(id);
        }
    }

    function syncIndicators() {
        if (!els.apps || typeof WindowManager === 'undefined') return;
        const wins = Array.isArray(WindowManager.windows) ? WindowManager.windows : [];
        const byApp = {};
        wins.forEach(w => { if (w && w.appId) { (byApp[w.appId] = byApp[w.appId] || []).push(w); } });
        els.apps.querySelectorAll('.win-tb-app').forEach(btn => {
            const id = btn.dataset.appId;
            const list = byApp[id] || [];
            const open = list.length > 0;
            const active = list.some(w => w.id === WindowManager.activeWindowId && !w.isMinimized);
            btn.classList.toggle('running', open);
            btn.classList.toggle('active', active);
        });
    }

    function renderStart() {
        const pinned = els.startMenu.querySelector('#win-start-pinned');
        pinned.innerHTML = '';
        appList().forEach(app => {
            const b = el('button', 'win-start-app');
            b.title = appTitle(app);
            const img = el('img'); img.src = app.icon || USER_AVATAR; img.onerror = () => { img.src = 'Theme/Icon/App_icon/created_app.png'; };
            const span = el('span', null, appTitle(app));
            b.append(img, span);
            b.addEventListener('click', () => { launchApp(app.id); closeAll(); });
            pinned.appendChild(b);
        });
        const rec = els.startMenu.querySelector('#win-start-rec');
        rec.innerHTML = '';
        const recIds = ['settings', 'files', 'browser', 'appshop'];
        const all = (typeof Desktop !== 'undefined' && Array.isArray(Desktop.apps)) ? Desktop.apps : [];
        const map = Object.fromEntries(all.map(a => [a.id, a]));
        recIds.filter(id => map[id]).forEach(id => {
            const app = map[id];
            const b = el('button', 'win-start-rec');
            const img = el('img'); img.src = app.icon || USER_AVATAR; img.onerror = () => { img.src = 'Theme/Icon/App_icon/created_app.png'; };
            const txt = el('div');
            txt.innerHTML = `<div class="rec-title">${appTitle(app)}</div><div class="rec-sub">应用</div>`;
            b.append(img, txt);
            b.addEventListener('click', () => { launchApp(id); closeAll(); });
            rec.appendChild(b);
        });
        // 用户名 / 问候
        let name = 'Owner';
        try { if (typeof State !== 'undefined' && State.settings && State.settings.userName) name = State.settings.userName; } catch (e) {}
        const un = els.startMenu.querySelector('#win-start-username'); if (un) un.textContent = name;
        const greet = els.startMenu.querySelector('#win-start-greet');
        if (greet) {
            const h = new Date().getHours();
            const g = h < 6 ? '凌晨好' : h < 12 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
            greet.textContent = `${g}，${name}！`;
        }
        updateStartSearchPlaceholder();
    }

    /* —— 开始菜单内搜索：实时过滤应用 + 回车打开首个匹配 —— */
    function searchStart(query) {
        const menu = els.startMenu;
        if (!menu) return;
        const pinned = menu.querySelector('#win-start-pinned');
        const recWrap = menu.querySelector('.win-start-recommend');
        const titleEl = menu.querySelector('.win-start-section-title'); // 第一个标题「已固定」
        if (!pinned || !titleEl) return;
        const q = String(query || '').trim().toLowerCase();
        if (!q) {
            menu.classList.remove('searching');
            if (recWrap) recWrap.style.display = '';
            titleEl.textContent = (typeof t === 'function' && t('start.pinned')) ? t('start.pinned') : '已固定';
            renderStart();
            return;
        }
        menu.classList.add('searching');
        if (recWrap) recWrap.style.display = 'none';
        titleEl.textContent = (typeof t === 'function' && t('start.search.results')) ? t('start.search.results') : '搜索结果';
        const all = (typeof Desktop !== 'undefined' && Array.isArray(Desktop.apps)) ? Desktop.apps : [];
        const matches = all.filter(app => {
            const name = appTitle(app).toLowerCase();
            const id = String(app.id || '').toLowerCase();
            return name.includes(q) || id.includes(q);
        });
        pinned.innerHTML = '';
        if (matches.length === 0) {
            const empty = el('div', 'win-start-empty', (typeof t === 'function' && t('start.no-results')) ? t('start.no-results') : '没有找到结果');
            pinned.appendChild(empty);
            return;
        }
        matches.forEach(app => {
            const b = el('button', 'win-start-app');
            b.title = appTitle(app);
            const img = el('img'); img.src = app.icon || USER_AVATAR; img.onerror = () => { img.src = 'Theme/Icon/App_icon/created_app.png'; };
            const span = el('span', null, appTitle(app));
            b.append(img, span);
            b.addEventListener('click', () => { launchApp(app.id); closeAll(); });
            pinned.appendChild(b);
        });
    }

    function updateStartSearchPlaceholder() {
        const inp = els.startMenu && els.startMenu.querySelector('#win-start-search-input');
        if (!inp) return;
        inp.placeholder = (typeof t === 'function' && t('start.search.placeholder')) ? t('start.search.placeholder') : '在此键入以搜索';
    }

    function updateClock() {
        if (!els.clock) return;
        const d = new Date();
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
        const mo = d.getMonth() + 1, da = d.getDate();
        els.clock.innerHTML = `<span class="time">${hh}:${mm}</span><span class="date">${wd} ${mo}/${da}</span>`;
    }

    function applyDark() {
        const dark = document.body.classList.contains('dark-mode');
        [els.bar, els.startMenu, els.quick, els.weatherPanel, els.pinPicker].forEach(e => e && e.classList.toggle('dark', dark));
        if (els.startLogo) els.startLogo.src = dark ? 'Theme/Icon/rynoos_logo_dark.svg' : 'Theme/Icon/rynoos_logo.svg';
    }

    /* —— 轻量 Toast 提示 —— */
    function toast(msg) {
        let c = document.getElementById('win-toast');
        if (!c) {
            c = document.createElement('div');
            c.id = 'win-toast';
            c.className = 'win-toast';
            document.body.appendChild(c);
        }
        const item = document.createElement('div');
        item.className = 'win-toast-item';
        item.textContent = msg;
        c.appendChild(item);
        setTimeout(() => item.classList.add('hide'), 1800);
        setTimeout(() => item.remove(), 2300);
    }

    /* —— 北京天气（默认城市，明确标注） —— */
    const WEATHER_CITY = '北京';
    const WEATHER_LAT = 39.9042;
    const WEATHER_LON = 116.4074;
    let weatherTemp = 21;
    let weatherDesc = '晴';
    let weatherWind = 8;
    let weatherFeels = 20;
    let weatherFetched = false;

    function weatherCodeText(code) {
        if (code === 0) return '晴';
        if (code === 1 || code === 2) return '多云';
        if (code === 3) return '阴';
        if (code === 45 || code === 48) return '雾';
        if (code >= 51 && code <= 57) return '毛毛雨';
        if (code >= 61 && code <= 67) return '雨';
        if (code >= 71 && code <= 77) return '雪';
        if (code >= 80 && code <= 82) return '阵雨';
        if (code >= 85 && code <= 86) return '阵雪';
        if (code >= 95) return '雷阵雨';
        return '多云';
    }

/** 天气面板多语言助手 */
function weatherStr(key) {
    try {
        const tbl = (window.I18n && I18n.weather && I18n.weather[I18n.currentLang]) || (window.I18n && I18n.weather && I18n.weather.zh) || {};
        return (key in tbl) ? tbl[key] : key;
    } catch (_) { return key; }
}

    function updateWeather() {
        if (els.weather) {
            els.weather.innerHTML = ICONS.weather + '<span class="wloc">' + WEATHER_CITY + '</span><span class="wtemp">' + weatherTemp + '°</span>';
        }
        renderWeatherPanel();
    }

    function buildWeatherPanel() {
        const p = el('div', 'win-weather-panel');
        p.id = 'win-weather-panel';
        p.addEventListener('click', (e) => e.stopPropagation());
        return p;
    }

    function renderWeatherPanel() {
        const p = els.weatherPanel;
        if (!p) return;
        p.innerHTML = `
            <div class="win-wp-head">
                <div class="win-wp-city">${WEATHER_CITY}<span class="win-wp-tag">${weatherStr('tag')}</span></div>
                <div class="win-wp-updated">${weatherFetched ? weatherStr('live') : weatherStr('sample')}</div>
            </div>
            <div class="win-wp-main">
                <div class="win-wp-icon">${ICONS.weather}</div>
                <div class="win-wp-temp">${weatherTemp}°</div>
                <div class="win-wp-desc">${weatherDesc}</div>
            </div>
            <div class="win-wp-grid">
                <div><span>${weatherStr('feels')}</span><b>${weatherFeels}°</b></div>
                <div><span>${weatherStr('wind')}</span><b>${weatherWind} km/h</b></div>
            </div>
            <div class="win-wp-foot">${weatherStr('source')}</div>
            <button type="button" class="win-wp-open" id="win-wp-open">在天气应用中查看</button>`;
        const btn = p.querySelector('#win-wp-open');
        if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); closeAll(); launchApp('weather'); });
    }

    function toggleWeatherPanel() {
        const p = els.weatherPanel;
        if (!p) return;
        const open = !p.classList.contains('open');
        closeAll();
        p.classList.toggle('open', open);
        if (open) { refreshWeather(); renderWeatherPanel(); }
    }

    /**
     * 真实天气：向 Open-Meteo 免费开放接口拉取北京实时天气。
     * 这是纯功能型 GET 请求，不上传任何用户数据，符合「数据本地保存」原则；
     * 离线或超时（6s）时保留示例数据，界面不会报错或卡住。
     */
    async function refreshWeather() {
        if (weatherFetched) return;
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 6000);
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${WEATHER_LAT}&longitude=${WEATHER_LON}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=Asia%2FShanghai`;
            const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
            clearTimeout(timer);
            const json = await res.json();
            const cur = json && json.current;
            if (!cur || !Number.isFinite(cur.temperature_2m)) return;
            weatherTemp = Math.round(cur.temperature_2m);
            weatherFeels = Number.isFinite(cur.apparent_temperature) ? Math.round(cur.apparent_temperature) : weatherTemp;
            weatherWind = Number.isFinite(cur.wind_speed_10m) ? Math.round(cur.wind_speed_10m) : weatherWind;
            weatherDesc = weatherCodeText(cur.weather_code);
            weatherFetched = true;
            updateWeather();
        } catch (_) { /* 离线 / 超时时保留示例数据，不阻塞交互 */ }
    }

    /* —— 亮度遮罩 —— */
    function setBrightness(v) {
        const op = Math.max(0, (100 - v) / 100 * 0.6);
        if (els.brightnessOverlay) els.brightnessOverlay.style.opacity = op;
    }

    /* —— 截屏闪白 —— */
    function triggerScreenshot() {
        if (els.flash) {
            els.flash.classList.remove('show');
            void els.flash.offsetWidth;
            els.flash.classList.add('show');
        }
        toast('已捕获屏幕截图');
    }

    /* —— 控制中心开关真实动作 —— */
    function handleQToggle(id, btn) {
        const on = btn.classList.toggle('on');
        switch (id) {
            case 'wifi':
                toast('Wi-Fi 已' + (on ? '开启' : '关闭'));
                break;
            case 'bluetooth':
                toast('蓝牙已' + (on ? '开启' : '关闭'));
                break;
            case 'screenshot':
                btn.classList.remove('on');
                triggerScreenshot();
                break;
            case 'accessibility':
                toast('辅助功能已' + (on ? '开启' : '关闭'));
                break;
            case 'nightlight':
                document.body.classList.toggle('dark-mode', on);
                applyDark();
                toast('夜间模式已' + (on ? '开启' : '关闭'));
                break;
            case 'focus':
                toast('专注模式已' + (on ? '开启' : '关闭'));
                break;
        }
    }

    function toggleStart() {
        const open = els.startMenu.classList.toggle('open');
        if (open) {
            renderStart();
            const si = els.startMenu.querySelector('#win-start-search-input');
            if (si) si.value = '';
            searchStart('');
            els.quick.classList.remove('open');
        }
    }
    function toggleQuick(from) {
        const open = els.quick.classList.toggle('open');
        if (open) els.startMenu.classList.remove('open');
    }
    function closeAll() {
        els.startMenu && els.startMenu.classList.remove('open');
        els.quick && els.quick.classList.remove('open');
        els.weatherPanel && els.weatherPanel.classList.remove('open');
        els.pinPicker && els.pinPicker.classList.remove('open');
        if (typeof DaolaBar !== 'undefined' && DaolaBar.open) DaolaBar.close();
    }
    function openSearch() {
        if (!els.startMenu) return;
        els.startMenu.classList.add('open');
        renderStart();
        const si = els.startMenu.querySelector('#win-start-search-input');
        if (si) { si.value = ''; searchStart(''); try { si.focus(); } catch (_) {} }
    }

    function bindGlobal() {
        document.addEventListener('click', (e) => {
            if (!els.startMenu.contains(e.target) && e.target !== els.start && !els.start.contains(e.target)) {
                els.startMenu.classList.remove('open');
            }
            if (!els.quick.contains(e.target)) els.quick.classList.remove('open');
            if (els.weatherPanel && !els.weatherPanel.contains(e.target)) els.weatherPanel.classList.remove('open');
            if (els.pinPicker && !els.pinPicker.contains(e.target)) els.pinPicker.classList.remove('open');
        });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
        if (els.startMenu) {
            els.startMenu.querySelector('#win-start-lock').addEventListener('click', () => { closeAll(); if (typeof State !== 'undefined' && State.lock) State.lock(); });
            els.startMenu.querySelector('#win-start-shutdown').addEventListener('click', () => { closeAll(); if (typeof State !== 'undefined' && State.shutdown) State.shutdown(); });
            const searchInput = els.startMenu.querySelector('#win-start-search-input');
            if (searchInput) {
                searchInput.addEventListener('input', () => searchStart(searchInput.value));
                searchInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        const first = els.startMenu.querySelector('#win-start-pinned .win-start-app');
                        if (first) { e.preventDefault(); first.click(); }
                    } else if (e.key === 'Escape') {
                        e.preventDefault();
                        searchInput.value = '';
                        searchStart('');
                        searchInput.blur();
                    }
                });
            }
        }
        if (els.quick) {
            els.quick.querySelectorAll('[data-qtoggle]').forEach(b => {
                b.addEventListener('click', () => handleQToggle(b.dataset.qtoggle, b));
            });
            const br = els.quick.querySelector('#win-brightness');
            if (br) br.addEventListener('input', () => setBrightness(Number(br.value)));
            const vol = els.quick.querySelector('#win-volume');
            if (vol) {
                let volTimer = null;
                vol.addEventListener('input', () => {
                    if (volTimer) clearTimeout(volTimer);
                    volTimer = setTimeout(() => toast('音量 ' + Number(vol.value) + '%'), 250);
                });
            }
            els.quick.querySelector('#win-quick-settings').addEventListener('click', () => { closeAll(); launchApp('settings'); });
            els.quick.querySelector('#win-quick-power').addEventListener('click', () => { closeAll(); if (typeof State !== 'undefined' && State.shutdown) State.shutdown(); });
        }
        // 暗色模式跟随
        const obs = new MutationObserver(applyDark);
        obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    function init() {
        if (root) return;
        const screen = document.getElementById('desktop-screen');
        if (!screen) return;
        root = el('div');
        root.id = 'win11-shell';
        root.append(buildTaskbar(), buildStart(), buildQuick(), buildWeatherPanel(), buildPinPicker());
        screen.appendChild(root);
        els.weatherPanel = root.querySelector('#win-weather-panel');
        els.pinPicker = root.querySelector('#win-pinpicker');
        renderWeatherPanel();
        const icons = document.getElementById('desktop-icons');
        if (icons) icons.classList.add('win11');
        // 亮度遮罩 & 截屏闪白（挂到 body，确保全屏固定定位）
        if (!document.getElementById('win-brightness-overlay')) {
            const bo = document.createElement('div');
            bo.id = 'win-brightness-overlay';
            bo.className = 'win-brightness-overlay';
            document.body.appendChild(bo);
            els.brightnessOverlay = bo;
        }
        if (!document.getElementById('win-flash')) {
            const fl = document.createElement('div');
            fl.id = 'win-flash';
            fl.className = 'win-flash';
            document.body.appendChild(fl);
            els.flash = fl;
        }
        bindGlobal();
        renderApps();
        renderStart();
        updateClock();
        updateWeather();
        refreshWeather();
        setBrightness(80);
        applyDark();
        if (clockTimer) clearInterval(clockTimer);
        clockTimer = setInterval(updateClock, 1000);
        if (indTimer) clearInterval(indTimer);
        indTimer = setInterval(syncIndicators, 1200);
        if (typeof State !== 'undefined') {
            State.on('appStart', () => { renderApps(); });
            State.on('appStop', () => { renderApps(); });
            State.on('languageChange', () => {
                renderApps(); renderStart();
                if (els.search) els.search.title = (typeof DaolaBar !== 'undefined' && DaolaBar.L) ? DaolaBar.L('askPrefix') : '问问Daola';
                if (els.search) {
                    const lbl = els.search.querySelector('.win-tb-search-label');
                    if (lbl) {
                        let txt = '搜索';
                        try { if (typeof I18n !== 'undefined' && I18n.t) txt = I18n.t('start.quick.search') || txt; } catch (_) {}
                        lbl.textContent = txt;
                    }
                }
            });
        }
    }

    return { init, toggleStart, toggleQuick, closeAll, renderApps, get initialized() { return !!root; } };
})();
