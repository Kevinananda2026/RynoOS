/**
 * RynoOS 跨年彩蛋 · 2026 → 2027
 * ---------------------------------------------------------------
 * 需求（来自 KevinAnanda 的邮件）：
 *   - 距离 2027 还有 10 小时起，桌面出现「跨年」App 图标（不自动弹窗，点图标才打开）
 *   - 跨年瞬间，App 里的「2026年12月31日」翻牌变成「2027年1月1日」
 *   - 放烟花 🎆
 *   - 可以看哔哩哔哩：中国内 bilibili.com，中国外 bilibili.com/en
 *   - 总结里显示今年在 RynoOS 用了多久、第一次打开的记忆
 *   - 2027 年：有人给你发了消息 → Daola 的年度总结 → 可保存成图片
 * 规则：
 *   - 纯前端、不联网
 *   - 时间窗口：2026-12-31 14:00 → 2027-01-02 00:00（本地时间）
 *   - 桌面图标只在窗口内出现；进入系统不自动打开，必须点图标
 *   - 使用时长只在本机 localStorage 累计（rynoos.yearbook.v1），不上传任何东西
 * 调试：控制台 NewYearEaster.forceShow('countdown'|'celebrate')，URL ?nydebug=countdown|celebrate，或终端 newyear
 */
(function () {
    'use strict';

    const YEAR = 2027;
    const TARGET = Date.parse('2027-01-01T00:00:00+08:00');       // 2027-01-01 00:00 中国时间（UTC+8）
    const WINDOW_START = TARGET - 10 * 60 * 60 * 1000;            // 提前 10 小时
    const WINDOW_END = TARGET + 24 * 60 * 60 * 1000;              // 新年当天结束前都能打开
    const APP_ID = 'newyear';
    const ICON_CLASS = 'nye-desktop-icon';
    const ICON_SRC = 'Theme/Icon/App_icon/newyear.svg';
    const REVEAL_KEY = 'rynoos.newyear.reveal.v1';
    const APP_NAMES = { zh: '跨年', 'zh-TW': '跨年', en: 'New Year', ja: '年越し', th: 'ปีใหม่', ms: 'Tahun Baru' };

    const BILI_CN = 'https://www.bilibili.com';
    const BILI_INTL = 'https://www.bilibili.com/en';

    // 总结里用来提示「你还没有打开过 …」的常驻 App
    const HIGHLIGHT_APPS = ['browser', 'camera', 'notes', 'media', 'daola'];

    const DICT = {
        zh: {
            brand: 'RynoOS · 跨年彩蛋', appName: '跨年', countdownTitle: '距离 2027 还有',
            h: '时', m: '分', s: '秒', dateBefore: '2026年12月31日', dateAfter: '2027年1月1日',
            newYear: '2027 新年快乐！',
            wish: '新的一年，愿你在 RynoOS 里做出更多自己想要的东西。',
            later: '稍后再说', again: '再放一次烟花', gotIt: '收下祝福',
            hint: '今天是 2026 年的最后一天', from: '来自 RynoOS 的跨年祝福',
            bili: '哔哩哔哩',
            msgTitle: '有人给你发了消息', msgAsk: '是否查看', view: '查看',
            introMsg: 'Hi，{name}！我就是 Daola，RynoOS 的 AI 助手。我给你总结了一份东西，来看看吧！',
            seeSummary: '看看总结',
            summaryTitle: '2026 · 我的 RynoOS 一年',
            usageLabel: '今年你在 RynoOS 里用了',
            noUsage: '还没有记录', lessThanMinute: '还不到 1 分钟',
            durHM: '{h} 小时 {m} 分钟', durM: '{m} 分钟',
            memFirst: '还记得你第一次打开 RynoOS 的时候吗？',
            memFirstAt: '那是 {date}。',
            warm: '从那天起，RynoOS 慢慢有了你的样子。新的一年，也继续做你想做的东西吧。',
            opened: '今年打开过',
            notOpened: '你还没有打开过 {name}',
            nothingOpened: '你今年没有打开过 RynoOS 的东西哦',
            save: '保存成图片', saved: '图片已保存 ✅', saveFail: '保存失败了，试试直接截图',
            imageFooter: '来自 Daola 的跨年总结 · RynoOS'
        },
        'zh-TW': {
            brand: 'RynoOS · 跨年彩蛋', appName: '跨年', countdownTitle: '距離 2027 還有',
            h: '時', m: '分', s: '秒', dateBefore: '2026年12月31日', dateAfter: '2027年1月1日',
            newYear: '2027 新年快樂！',
            wish: '新的一年，願你在 RynoOS 裡做出更多自己想要的東西。',
            later: '稍後再說', again: '再放一次煙火', gotIt: '收下祝福',
            hint: '今天是 2026 年的最後一天', from: '來自 RynoOS 的跨年祝福',
            bili: '嗶哩嗶哩',
            msgTitle: '有人給你發了訊息', msgAsk: '是否查看', view: '查看',
            introMsg: 'Hi，{name}！我就是 Daola，RynoOS 的 AI 助手。我給你總結了一份東西，來看看吧！',
            seeSummary: '看看總結',
            summaryTitle: '2026 · 我的 RynoOS 一年',
            usageLabel: '今年你在 RynoOS 裡用了',
            noUsage: '還沒有記錄', lessThanMinute: '還不到 1 分鐘',
            durHM: '{h} 小時 {m} 分鐘', durM: '{m} 分鐘',
            memFirst: '還記得你第一次打開 RynoOS 的時候嗎？',
            memFirstAt: '那是 {date}。',
            warm: '從那天起，RynoOS 慢慢有了你的樣子。新的一年，也繼續做你想做的東西吧。',
            opened: '今年打開過',
            notOpened: '你還沒有打開過 {name}',
            nothingOpened: '你今年沒有打開過 RynoOS 的東西喔',
            save: '儲存成圖片', saved: '圖片已儲存 ✅', saveFail: '儲存失敗了，試試直接截圖',
            imageFooter: '來自 Daola 的跨年總結 · RynoOS'
        },
        en: {
            brand: 'RynoOS · New Year Easter Egg', appName: 'New Year', countdownTitle: 'Until 2027',
            h: 'h', m: 'm', s: 's', dateBefore: 'December 31, 2026', dateAfter: 'January 1, 2027',
            newYear: 'Happy New Year 2027!',
            wish: 'May the new year bring you more things made exactly how you want them, right in RynoOS.',
            later: 'Later', again: 'More fireworks', gotIt: 'Accept the wish',
            hint: 'Today is the last day of 2026', from: 'A New Year wish from RynoOS',
            bili: 'Bilibili',
            msgTitle: 'You have a new message', msgAsk: 'Want to read it?', view: 'Read',
            introMsg: "Hi {name}! I'm Daola, RynoOS's AI assistant. I put together a little recap for you — take a look!",
            seeSummary: 'See the recap',
            summaryTitle: '2026 · My year in RynoOS',
            usageLabel: 'Time in RynoOS this year',
            noUsage: 'not recorded yet', lessThanMinute: 'less than a minute',
            durHM: '{h} h {m} min', durM: '{m} min',
            memFirst: 'Remember the first time you opened RynoOS?',
            memFirstAt: 'It was {date}.',
            warm: 'Since then, RynoOS has slowly become yours. In the new year, keep making the things you want.',
            opened: 'Opened this year',
            notOpened: "You haven't opened {name} yet",
            nothingOpened: "You didn't open anything in RynoOS this year",
            save: 'Save as image', saved: 'Image saved ✅', saveFail: 'Could not save it, try a screenshot',
            imageFooter: 'A New Year recap from Daola · RynoOS'
        },
        ja: {
            brand: 'RynoOS · 年越しイースターエッグ', appName: '年越し', countdownTitle: '2027 年まであと',
            h: '時間', m: '分', s: '秒', dateBefore: '2026年12月31日', dateAfter: '2027年1月1日',
            newYear: '2027 年、あけましておめでとう！',
            wish: '新しい一年も、RynoOS で欲しいものをどんどん作れますように。',
            later: 'あとで', again: 'もう一度花火', gotIt: '祝福を受け取る',
            hint: '今日は 2026 年最後の日です', from: 'RynoOS からの年越しの祝福'
        },
        th: {
            brand: 'RynoOS · อีสเตอร์อี๊กปีใหม่', appName: 'ปีใหม่', countdownTitle: 'อีกนานแค่ไหนจนถึง 2027',
            h: 'ชม.', m: 'นาที', s: 'วิ', dateBefore: '31 ธันวาคม 2026', dateAfter: '1 มกราคม 2027',
            newYear: 'สวัสดีปีใหม่ 2027!',
            wish: 'ขอให้ปีใหม่นี้คุณสร้างสิ่งที่อยากได้ได้มากขึ้นใน RynoOS',
            later: 'ไว้ทีหลัง', again: 'จุดพลุอีกครั้ง', gotIt: 'รับคำอวยพร',
            hint: 'วันนี้คือวันสุดท้ายของปี 2026', from: 'คำอวยพรส่งท้ายปีจาก RynoOS'
        },
        ms: {
            brand: 'RynoOS · Easter Tahun Baru', appName: 'Tahun Baru', countdownTitle: 'Selepas ini menuju 2027',
            h: 'jam', m: 'min', s: 'saat', dateBefore: '31 Disember 2026', dateAfter: '1 Januari 2027',
            newYear: 'Selamat Tahun Baru 2027!',
            wish: 'Semoga tahun baharu ini kamu boleh hasilkan lebih banyak perkara yang kamu mahu di RynoOS.',
            later: 'Nanti', again: 'Lepak bunga api lagi', gotIt: 'Terima ucapan',
            hint: 'Hari ini ialah hari terakhir tahun 2026', from: 'Ucapan Tahun Baharu daripada RynoOS'
        }
    };

    const LOCALES = { zh: 'zh-CN', 'zh-TW': 'zh-TW', en: 'en-US', ja: 'ja-JP', th: 'th-TH', ms: 'ms-MY' };

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
    }

    /** 粗略判断是否在中国：优先看时区，拿不到时区再退回 UTC+8 偏移 */
    function isChinaLocation() {
        try {
            const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
            if (tz) {
                return /^(Asia\/(Shanghai|Chongqing|Harbin|Urumqi|Kashgar|Hong_Kong|Macau)|PRC)$/i.test(tz);
            }
            return new Date().getTimezoneOffset() === -480;
        } catch (_) {
            return false;
        }
    }

    /* ------------------------------------------------------------------
     * Yearbook：本机使用时长 / 第一次打开记录（纯 localStorage，不联网）
     * ------------------------------------------------------------------ */
    const Yearbook = {
        KEY: 'rynoos.yearbook.v1',
        data: null,
        _start: 0,
        _timer: null,

        init() {
            try {
                this.data = JSON.parse(localStorage.getItem(this.KEY) || 'null') || null;
            } catch (_) {
                this.data = null;
            }
            if (!this.data || typeof this.data !== 'object') {
                this.data = { v: 1, firstSeen: Date.now(), years: {}, firsts: {} };
            }
            if (!this.data.years || typeof this.data.years !== 'object') this.data.years = {};
            if (!this.data.firsts || typeof this.data.firsts !== 'object') this.data.firsts = {};
            if (!this.data.firstSeen) this.data.firstSeen = Date.now();

            this._start = Date.now();
            this._timer = setInterval(() => this.flush(), 15000);

            document.addEventListener('visibilitychange', () => {
                if (document.hidden) this.flush();
                else this._start = Date.now();
            });
            window.addEventListener('pagehide', () => this.flush());

            // 从这次更新起，记录每个 App 第一次被打开的时间
            try {
                if (typeof State !== 'undefined' && State.on) {
                    State.on('appUsageChange', (e) => { if (e && e.appId) this.noteApp(e.appId); });
                }
            } catch (_) {}

            this._save(); // 确保 firstSeen 立刻落盘
        },

        flush() {
            const now = Date.now();
            try {
                if (!document.hidden && this._start > 0) {
                    // 单次最多记 2 分钟，避免电脑睡眠后把整晚都算成使用时间
                    const delta = Math.max(0, Math.min(120, Math.round((now - this._start) / 1000)));
                    if (delta > 0) {
                        const year = String(new Date(now).getFullYear());
                        const entry = this.data.years[year] || (this.data.years[year] = { seconds: 0 });
                        entry.seconds = Math.max(0, Number(entry.seconds) || 0) + delta;
                    }
                }
            } catch (_) {}
            this._start = now;
            this._save();
        },

        _save() {
            try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (_) {}
        },

        noteApp(appId) {
            const key = 'app:' + appId;
            if (!this.data.firsts[key]) {
                this.data.firsts[key] = Date.now();
                this._save();
            }
        },

        yearSeconds(year) {
            const entry = this.data.years[String(year)];
            let total = entry ? Math.max(0, Math.floor(Number(entry.seconds) || 0)) : 0;
            // 加上还没落盘的这一小段
            if (this._start && !document.hidden) {
                const now = Date.now();
                if (new Date(now).getFullYear() === Number(year)) {
                    total += Math.max(0, Math.min(120, Math.round((now - this._start) / 1000)));
                }
            }
            return total;
        },

        firstAppAt(appId) {
            return Number(this.data.firsts['app:' + appId]) || 0;
        },

        /** 真正的首次安装时间（OOBE 完成时间）；没有就返回 0，不拿本次开始记录的时间冒充 */
        installAt() {
            try {
                const n = Number(localStorage.getItem('fluentos.oobe_completed'));
                if (Number.isFinite(n) && n > 0) return n;
            } catch (_) {}
            return 0;
        }
    };

    const NewYearEaster = {
        overlay: null,
        windowId: null,
        mode: null,
        timer: null,
        fwRAF: null,
        fwTimer: null,
        mockNow: null,       // 调试用：覆盖当前时间
        forceReveal: false,  // 终端命令固定 / 调试显示
        debugMode: '',
        _debugOpened: false,

        now() {
            return this.mockNow != null ? this.mockNow : Date.now();
        },

        lang() {
            let l = 'zh';
            try { l = (typeof State !== 'undefined' && State.settings && State.settings.language) || l; } catch (_) {}
            return DICT[l] ? l : 'zh';
        },

        t(key, vars) {
            const lang = this.lang();
            const dict = DICT[lang] || DICT.zh;
            let text = dict[key];
            if (text == null) text = lang.indexOf('zh') === 0 ? DICT.zh[key] : DICT.en[key];
            if (text == null) text = DICT.zh[key];
            if (text == null) return key;
            if (vars) {
                Object.keys(vars).forEach((name) => {
                    text = text.replace(new RegExp('\\{' + name + '\\}', 'g'), () => String(vars[name]));
                });
            }
            return text;
        },

        locale() {
            return LOCALES[this.lang()] || 'zh-CN';
        },

        fmtDate(ts) {
            const date = new Date(Number(ts) || Date.now());
            try {
                return new Intl.DateTimeFormat(this.locale(), { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
            } catch (_) {
                return date.toLocaleDateString();
            }
        },

        phase(now) {
            if (!now) now = this.now();
            if (now < WINDOW_START) return 'none';
            if (now < TARGET) return 'countdown';
            if (now <= WINDOW_END) return 'celebrate';
            return 'none';
        },

        isInWindow() { return this.phase() !== 'none'; },

        /* ------------------------- 桌面 / Dock / 启动台 固定 ------------------------- */
        _readForceReveal() {
            try { return localStorage.getItem(REVEAL_KEY) === '1'; } catch (_) { return false; }
        },

        setForceReveal(on) {
            this.forceReveal = !!on;
            try {
                if (on) localStorage.setItem(REVEAL_KEY, '1');
                else localStorage.removeItem(REVEAL_KEY);
            } catch (_) {}
            this.syncPinned();
            return this.forceReveal;
        },

        debugParam() {
            try {
                const m = new URLSearchParams(location.search).get('nydebug');
                return (m === 'countdown' || m === 'celebrate') ? m : '';
            } catch (_) { return ''; }
        },

        /** 只有「跨年 10 小时窗口内 / 调试 URL / 终端命令」才显示并固定 */
        shouldReveal() {
            return this.isInWindow() || this.forceReveal || !!this.debugParam();
        },

        defaultMode() {
            const phase = this.phase();
            if (phase !== 'none') return phase;
            return this.debugParam() === 'celebrate' ? 'celebrate' : 'countdown';
        },

        _ensureRegistered() {
            try {
                if (typeof WindowManager !== 'undefined' && WindowManager.appConfigs && !WindowManager.appConfigs[APP_ID]) {
                    WindowManager.appConfigs[APP_ID] = {
                        titleKey: 'newyear.title',
                        title: '跨年',
                        icon: ICON_SRC,
                        width: 560,
                        height: 660,
                        minWidth: 430,
                        minHeight: 520,
                        component: 'NewYearApp'
                    };
                }
                if (typeof I18n !== 'undefined' && I18n.translations) {
                    Object.keys(APP_NAMES).forEach((lang) => {
                        if (I18n.translations[lang]) I18n.translations[lang]['newyear.title'] = APP_NAMES[lang];
                    });
                }
            } catch (_) {}
        },

        /** 把「跨年」注册成一个真正的 App，而不是全屏弹层 */
        _ensureDesktopApp() {
            if (typeof Desktop === 'undefined' || !Array.isArray(Desktop.apps)) return false;
            if (Desktop.apps.some((app) => app.id === APP_ID)) return false;
            Desktop.apps.push({
                id: APP_ID,
                nameKey: 'newyear.title',
                icon: ICON_SRC,
                isNative: true,
                isPWA: false
            });
            return true;
        },

        _removeDesktopApp() {
            if (typeof Desktop === 'undefined' || !Array.isArray(Desktop.apps)) return;
            const index = Desktop.apps.findIndex((app) => app.id === APP_ID);
            if (index !== -1) Desktop.apps.splice(index, 1);
        },

        _rerenderShell() {
            try { if (typeof Taskbar !== 'undefined' && Taskbar.renderApps) Taskbar.renderApps(); } catch (_) {}
            try { if (typeof StartMenu !== 'undefined' && StartMenu.renderApps) StartMenu.renderApps(); } catch (_) {}
            try { if (typeof Launchpad !== 'undefined' && Launchpad.isOpen) Launchpad.renderApps(); } catch (_) {}
        },

        /** 固定到桌面、Dock 和启动台（开始菜单数据也同步） */
        _pin() {
            const entryAdded = this._ensureDesktopApp();
            try {
                if (typeof Desktop !== 'undefined' && Desktop.iconsContainer
                    && typeof Desktop.addAppShortcut === 'function') {
                    Desktop.addAppShortcut(APP_ID, { silent: true });
                }
            } catch (_) {}

            let changed = false;
            try {
                if (typeof State !== 'undefined') {
                    const currentPinned = Array.isArray(State.settings.pinnedApps)
                        ? State.settings.pinnedApps
                        : ((typeof Taskbar !== 'undefined' && Array.isArray(Taskbar.DEFAULT_DOCK_APPS)) ? Taskbar.DEFAULT_DOCK_APPS : []);
                    const pinned = currentPinned.slice();
                    if (!pinned.includes(APP_ID)) {
                        pinned.push(APP_ID);
                        State.updateSettings({ pinnedApps: pinned });
                        changed = true;
                    }
                    const startPinned = Array.isArray(State.settings.startPinnedApps)
                        ? State.settings.startPinnedApps.slice()
                        : [];
                    if (!startPinned.includes(APP_ID)) {
                        startPinned.push(APP_ID);
                        State.updateSettings({ startPinnedApps: startPinned });
                        changed = true;
                    }
                }
            } catch (_) {}
            if (changed || entryAdded) this._rerenderShell();
        },

        _unpin() {
            try {
                if (typeof Desktop !== 'undefined' && Desktop.iconsContainer
                    && typeof Desktop.removeAppShortcut === 'function') {
                    Desktop.removeAppShortcut(APP_ID);
                }
            } catch (_) {}

            let changed = false;
            try {
                if (typeof State !== 'undefined') {
                    const currentPinned = Array.isArray(State.settings.pinnedApps) ? State.settings.pinnedApps : [];
                    const pinned = currentPinned.filter((id) => id !== APP_ID);
                    if (pinned.length !== currentPinned.length) {
                        State.updateSettings({ pinnedApps: pinned });
                        changed = true;
                    }
                    const currentStart = Array.isArray(State.settings.startPinnedApps) ? State.settings.startPinnedApps : [];
                    const startPinned = currentStart.filter((id) => id !== APP_ID);
                    if (startPinned.length !== currentStart.length) {
                        State.updateSettings({ startPinnedApps: startPinned });
                        changed = true;
                    }
                }
            } catch (_) {}
            this._removeDesktopApp();
            if (changed) this._rerenderShell();
        },

        /** 按当前时间 / 调试开关同步固定状态；窗口外自动收起 */
        syncPinned() {
            this._ensureRegistered();
            if (this.shouldReveal()) this._pin();
            else this._unpin();
        },

        syncDesktopIcon() { this.syncPinned(); },

        /** 点桌面图标 / Dock 图标 / 终端命令都走这里 */
        openApp(mode) {
            this._watchView();
            this._ensureRegistered();
            this.syncPinned();
            let target = mode;
            if (target !== 'countdown' && target !== 'celebrate') target = this.defaultMode();
            if (target === 'none') return null;

            try {
                const existing = (typeof WindowManager !== 'undefined' && Array.isArray(WindowManager.windows))
                    ? WindowManager.windows.find((w) => w && w.appId === APP_ID && w.element && !w.element.classList.contains('closing'))
                    : null;
                if (existing) {
                    if (WindowManager.focusWindow) WindowManager.focusWindow(existing.id);
                    const component = WindowManager.getAppComponent ? WindowManager.getAppComponent(APP_ID) : null;
                    if (component && typeof component.openData === 'function') component.openData({ mode: target });
                    return existing;
                }
                return WindowManager.openApp(APP_ID, { mode: target }, { source: 'desktop' });
            } catch (error) {
                console.warn('[NewYearEaster] open app failed', error);
                return null;
            }
        },

        /** 桌面是否真的已经显示出来（开机 / OOBE / 锁屏 / 登录都结束） */
        _isDesktopReady() {
            // 当前视图不是桌面（锁屏、登录、OOBE、关机等）就一定不弹
            if (typeof State !== 'undefined' && State.view && State.view !== 'desktop') return false;

            const desktop = document.getElementById('desktop-screen');
            if (!desktop || desktop.classList.contains('hidden')) return false;
            const dStyle = getComputedStyle(desktop);
            if (dStyle.display === 'none') return false;
            if (Number(dStyle.opacity || 1) < 0.85) return false;

            const boot = document.getElementById('boot-screen');
            if (boot && !boot.classList.contains('hidden')) {
                const bStyle = getComputedStyle(boot);
                if (bStyle.display !== 'none' && Number(bStyle.opacity || 1) > 0.05) return false;
            }

            // 锁屏 / 登录 / OOBE 只要还挂在页面上就不算进入桌面。
            // 不能用透明度判断：它们的入场动画从 opacity:0 开始，淡出过程中也仍然可见。
            const gone = (id) => {
                const el = document.getElementById(id);
                if (!el) return true;
                if (el.classList.contains('hidden')) return true;
                const style = getComputedStyle(el);
                return style.display === 'none' || style.visibility === 'hidden';
            };
            return gone('lock-screen') && gone('login-screen') && gone('oobe-screen');
        },

        /** 离开桌面（锁屏、登录、关机等）时收起跨年 App */
        _watchView() {
            if (this._viewWatcher || typeof State === 'undefined' || typeof State.on !== 'function') return;
            this._viewWatcher = State.on('viewChange', ({ newView } = {}) => {
                if (!this.overlay || newView === 'desktop') return;
                this.close();
            });
        },

        /** 每次进入桌面时调用（由 main.js 触发）：只同步桌面图标，不自动打开 */
        onEnterDesktop() {
            this._watchView();
            this.syncDesktopIcon();
        },

        _userName() {
            try {
                const name = String((State && State.settings && State.settings.userName) || '').trim();
                if (name) return name;
            } catch (_) {}
            return 'Owner';
        },

        _appName(appId) {
            try {
                if (typeof WindowManager !== 'undefined' && WindowManager.getAppConfig) {
                    const cfg = WindowManager.getAppConfig(appId);
                    if (cfg && cfg.title) return cfg.title;
                }
            } catch (_) {}
            return appId;
        },

        _fmtDuration(seconds) {
            const s = Math.max(0, Math.round(seconds));
            if (s < 60) return this.t('lessThanMinute');
            const h = Math.floor(s / 3600);
            const m = Math.round((s % 3600) / 60);
            if (h > 0) return this.t('durHM', { h, m });
            return this.t('durM', { m: Math.max(1, m) });
        },

        _summaryData() {
            const year = YEAR - 1;
            const used = [];
            try {
                const usage = (typeof State !== 'undefined' && State.appUsage) || {};
                Object.keys(usage).forEach((id) => {
                    const ts = Number(usage[id]) || 0;
                    if (!ts) return;
                    if (new Date(ts).getFullYear() !== year) return;
                    used.push({ id, ts, name: this._appName(id), first: Yearbook.firstAppAt(id) });
                });
            } catch (_) {}
            used.sort((a, b) => b.ts - a.ts);
            return {
                year,
                seconds: Yearbook.yearSeconds(year),
                installAt: Yearbook.installAt(),
                used
            };
        },

        /** 兼容旧调试接口：现在打开的是 App 窗口，不是全屏弹层 */
        show(mode) { return this.openApp(mode); },

        /** App 窗口挂载后由 NewYearApp 调用 */
        _attach(root, windowId) {
            this.overlay = root;
            this.windowId = windowId || null;
            const brand = root && root.querySelector('.nye-brand span');
            if (brand) brand.textContent = this.t('brand');
            this._wireEsc();
        },

        _clearLaterTimers() {
            if (this._timers && this._timers.length) {
                this._timers.forEach((id) => clearTimeout(id));
                this._timers = [];
            }
        },

        _stopFireworks() {
            if (this.fwRAF) { cancelAnimationFrame(this.fwRAF); this.fwRAF = null; }
            if (this.fwTimer) { clearTimeout(this.fwTimer); this.fwTimer = null; }
            if (this._fwResize) { window.removeEventListener('resize', this._fwResize); this._fwResize = null; }
            const cv = this.overlay && this.overlay.querySelector('.nye-fw');
            if (cv) {
                try {
                    const ctx = cv.getContext('2d');
                    if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
                } catch (_) {}
            }
        },

        _detach() {
            this._clearCountdownTimer();
            this._clearLaterTimers();
            this._stopFireworks();
            if (this._escHandler) {
                document.removeEventListener('keydown', this._escHandler);
                this._escHandler = null;
            }
            this.overlay = null;
            this.windowId = null;
            this.mode = null;
        },

        /** 在 App 窗口里切换倒计时 / 跨年流程 */
        _applyMode(mode) {
            if (!this.overlay) return;
            this._clearCountdownTimer();
            this._clearLaterTimers();
            this._stopFireworks();
            const card = this.overlay.querySelector('.nye-card');
            if (card) card.classList.remove('nye-card-summary');
            this.mode = mode === 'celebrate' ? 'celebrate' : 'countdown';
            if (this.mode === 'countdown') {
                this._renderCountdown();
                this._startCountdownTimer();
            } else {
                this._renderNewYear();
            }
            this._replayCardAnimation();
        },

        /** 同一个窗口里从倒计时切到跨年时，让卡片重新播放入场动画 */
        _replayCardAnimation() {
            const card = this.overlay && this.overlay.querySelector('.nye-card');
            if (!card) return;
            card.style.animation = 'none';
            void card.offsetWidth;
            card.style.animation = '';
        },

        _startCountdownTimer() {
            this._clearCountdownTimer();
            this.timer = setInterval(() => {
                if (!this.overlay) return;
                if (typeof State !== 'undefined' && State.view && State.view !== 'desktop') {
                    this.close();
                    return;
                }
                if (this.mode === 'countdown' && this.now() >= TARGET) {
                    this._renderNewYear();
                } else if (this.mode === 'countdown') {
                    this._updateCountdown();
                }
            }, 1000);
        },

        _wireEsc() {
            this._escHandler = (e) => { if (e.key === 'Escape') this.close(); };
            document.addEventListener('keydown', this._escHandler);
        },

        /* ---------------------------- 倒计时 ---------------------------- */
        _renderCountdown() {
            const body = this.overlay.querySelector('.nye-body');
            const actions = this.overlay.querySelector('.nye-actions');
            body.innerHTML = `
                <div class="nye-sub">${this.t('hint')}</div>
                <h1 class="nye-title">${this.t('countdownTitle')}</h1>
                <div class="nye-clock">
                    <div class="nye-unit"><div class="nye-num" data-u="h">00</div><div class="nye-label">${this.t('h')}</div></div>
                    <div class="nye-colon">:</div>
                    <div class="nye-unit"><div class="nye-num" data-u="m">00</div><div class="nye-label">${this.t('m')}</div></div>
                    <div class="nye-colon">:</div>
                    <div class="nye-unit"><div class="nye-num" data-u="s">00</div><div class="nye-label">${this.t('s')}</div></div>
                </div>
                <div class="nye-date" data-role="date">${this.t('dateBefore')}</div>
                <div class="nye-link-row"><button type="button" class="nye-link" data-act="bili">${this.t('bili')}</button></div>`;
            actions.innerHTML = `<button class="nye-btn ghost" data-act="later">${this.t('later')}</button>`;
            actions.querySelector('[data-act="later"]').addEventListener('click', () => this.close());
            body.querySelector('[data-act="bili"]').addEventListener('click', () => this._openBili());
            this._updateCountdown();
        },

        _updateCountdown() {
            if (!this.overlay || this.mode !== 'countdown') return;
            const left = Math.max(0, Math.floor((TARGET - this.now()) / 1000));
            const h = Math.floor(left / 3600);
            const m = Math.floor((left % 3600) / 60);
            const s = left % 60;
            const set = (u, v) => {
                const el = this.overlay.querySelector('.nye-num[data-u="' + u + '"]');
                if (el) el.textContent = String(v).padStart(2, '0');
            };
            set('h', h); set('m', m); set('s', s);
        },

        /* ------------------------- 2027 新年流程 ------------------------- */
        _clearCountdownTimer() {
            if (this.timer) { clearInterval(this.timer); this.timer = null; }
        },

        /** 记一个延时器，关闭 App 时一起清掉 */
        _later(ms, fn) {
            const id = setTimeout(() => {
                this._timers = (this._timers || []).filter((t) => t !== id);
                fn();
            }, ms);
            this._timers = this._timers || [];
            this._timers.push(id);
            return id;
        },

        /** 跨年瞬间：先显示「新年快乐」+ 烟花，3 秒后信封从远处飞来 */
        _renderNewYear() {
            if (!this.overlay) return;
            this.mode = 'celebrate';
            this._clearCountdownTimer();
            const body = this.overlay.querySelector('.nye-body');
            const actions = this.overlay.querySelector('.nye-actions');
            body.innerHTML = `
                <div class="nye-ny">
                    <div class="nye-ny-date">${this.t('dateAfter')}</div>
                    <h1 class="nye-big">${this.t('newYear')}</h1>
                    <p class="nye-wish">${this.t('wish')}</p>
                </div>`;
            actions.innerHTML = '';
            this._launchFireworks();
            this._later(3000, () => this._renderEnvelope());
        },

        /** 信封从远处飞来；落定后出现「查看」 */
        _renderEnvelope() {
            if (!this.overlay || this.mode !== 'celebrate') return;
            const body = this.overlay.querySelector('.nye-body');
            const actions = this.overlay.querySelector('.nye-actions');
            body.innerHTML = `
                <div class="nye-envelope-stage">
                    <div class="nye-envelope" data-role="envelope" aria-hidden="true">
                        <div class="nye-env-letter"></div>
                        <div class="nye-env-note"></div>
                        <div class="nye-env-front"></div>
                        <div class="nye-env-flap"></div>
                        <div class="nye-env-seal">✉</div>
                    </div>
                </div>`;
            actions.innerHTML = '';
            const env = body.querySelector('.nye-envelope');
            const revealButton = () => {
                if (!this.overlay || !env || env.dataset.ready) return;
                env.dataset.ready = '1';
                actions.innerHTML = `<button class="nye-btn primary" data-act="view">${this.t('view')}</button>`;
                actions.querySelector('[data-act="view"]').addEventListener('click', () => this._openEnvelope());
            };
            if (env) env.addEventListener('animationend', revealButton, { once: true });
            this._later(1900, revealButton); // 兜底：动画事件没触发也能出按钮
        },

        /** 点「查看」：信封打开 → 纸条飞出 → 纸条上显示内容 */
        _openEnvelope() {
            if (!this.overlay) return;
            const env = this.overlay.querySelector('.nye-envelope');
            const actions = this.overlay.querySelector('.nye-actions');
            if (!env || env.classList.contains('is-open')) return;
            env.classList.add('is-open');
            if (actions) actions.innerHTML = '';
            this._later(520, () => {
                const note = this.overlay && this.overlay.querySelector('.nye-env-note');
                if (note) note.classList.add('is-out');
            });
            this._later(1250, () => this._renderSummary());
        },

        _renderSummary() {
            if (!this.overlay) return;
            const body = this.overlay.querySelector('.nye-body');
            const actions = this.overlay.querySelector('.nye-actions');
            const card = this.overlay.querySelector('.nye-card');
            if (card) card.classList.add('nye-card-summary');
            const data = this._summaryData();
            const durText = data.seconds > 0 ? this._fmtDuration(data.seconds) : this.t('noUsage');

            let listHtml = '';
            if (!data.used.length) {
                listHtml = `<div class="nye-none">${this.t('nothingOpened')}</div>`;
            } else {
                listHtml += `<div class="nye-chips">${data.used.slice(0, 6)
                    .map((item) => `<span class="nye-chip">${esc(item.name)}</span>`).join('')}</div>`;
                const missing = HIGHLIGHT_APPS
                    .filter((id) => !data.used.some((item) => item.id === id))
                    .slice(0, 3);
                listHtml += missing
                    .map((id) => `<div class="nye-none">${this.t('notOpened', { name: esc(this._appName(id)) })}</div>`)
                    .join('');
            }

            const memory = data.installAt
                ? `<div class="nye-memory">${this.t('memFirst')}<br><strong>${this.t('memFirstAt', { date: esc(this.fmtDate(data.installAt)) })}</strong></div>`
                : '';

            body.innerHTML = `
                <div class="nye-note-paper">
                    <div class="nye-note-head">
                        <img class="nye-avatar" src="Theme/Icon/App_icon/daola.svg" alt="Daola">
                        <div class="nye-note-head-text">
                            <div class="nye-msg-app">Daola · RynoOS AI</div>
                            <p class="nye-note-greet">${this.t('introMsg', { name: this._userName() })}</p>
                        </div>
                    </div>
                    <div class="nye-summary">
                        <div class="nye-sum-title">${this.t('summaryTitle')}</div>
                        <div class="nye-stat">
                            <div class="nye-stat-label">${this.t('usageLabel')}</div>
                            <div class="nye-stat-value">${esc(durText)}</div>
                        </div>
                        ${memory}
                        <div class="nye-warm">${this.t('warm')}</div>
                        ${listHtml}
                        <div class="nye-link-row"><button type="button" class="nye-link" data-act="bili">${this.t('bili')}</button></div>
                        <div class="nye-save-note" data-role="save-note"></div>
                    </div>
                </div>`;
            actions.innerHTML = `
                <button class="nye-btn ghost" data-act="save">${this.t('save')}</button>
                <button class="nye-btn primary" data-act="got">${this.t('gotIt')}</button>`;
            actions.querySelector('[data-act="save"]').addEventListener('click', () => this._saveImage());
            actions.querySelector('[data-act="got"]').addEventListener('click', () => this.close());
            body.querySelector('[data-act="bili"]').addEventListener('click', () => this._openBili());
        },

        _openBili() {
            const url = isChinaLocation() ? BILI_CN : BILI_INTL;
            // 跨年 App 是普通窗口，打开浏览器时不用先关掉它
            try {
                if (typeof WindowManager !== 'undefined' && typeof WindowManager.openApp === 'function') {
                    WindowManager.openApp('browser');
                    setTimeout(() => {
                        try {
                            const comp = WindowManager.getAppComponent && WindowManager.getAppComponent('browser');
                            if (comp && typeof comp.navigate === 'function') comp.navigate(url);
                        } catch (_) {}
                    }, 500);
                    return;
                }
            } catch (_) {}
            try { window.open(url, '_blank', 'noopener'); } catch (_) {}
        },

        /* --------------------------- 保存成图片 --------------------------- */
        _saveNote(text) {
            const el = this.overlay && this.overlay.querySelector('[data-role="save-note"]');
            if (el) el.textContent = text;
        },

        async _saveImage() {
            try {
                const blob = await this._buildShareImage();
                if (!blob) throw new Error('empty image');
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `RynoOS-${YEAR - 1}.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 5000);
                this._saveNote(this.t('saved'));
            } catch (error) {
                console.warn('[NewYearEaster] save image failed', error);
                this._saveNote(this.t('saveFail'));
            }
        },

        _buildShareImage() {
            return new Promise((resolve, reject) => {
                const W = 1080;
                const H = 1350;
                const canvas = document.createElement('canvas');
                canvas.width = W;
                canvas.height = H;
                const ctx = canvas.getContext('2d');
                if (!ctx) return reject(new Error('no 2d context'));

                const bg = ctx.createLinearGradient(0, 0, W, H);
                bg.addColorStop(0, '#0a0f1e');
                bg.addColorStop(0.55, '#141a33');
                bg.addColorStop(1, '#2a1840');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, W, H);

                const glow = ctx.createRadialGradient(W / 2, -60, 40, W / 2, -60, 620);
                glow.addColorStop(0, 'rgba(60,253,193,.38)');
                glow.addColorStop(0.55, 'rgba(91,140,255,.16)');
                glow.addColorStop(1, 'rgba(91,140,255,0)');
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, W, H);

                ctx.fillStyle = 'rgba(255,255,255,.05)';
                for (let y = 40; y < H; y += 46) {
                    for (let x = 40; x < W; x += 46) {
                        ctx.beginPath();
                        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }

                const data = this._summaryData();
                const durText = data.seconds > 0 ? this._fmtDuration(data.seconds) : this.t('noUsage');
                const pad = 96;
                const maxW = W - pad * 2;
                const font = (weight, size) => `${weight} ${size}px "Segoe UI Variable", "Segoe UI", "Microsoft YaHei", system-ui, sans-serif`;
                ctx.textAlign = 'left';

                let y = 132;
                ctx.font = font(700, 30);
                ctx.fillStyle = 'rgba(255,255,255,.75)';
                ctx.fillText('RynoOS · ' + (YEAR - 1), pad, y);

                y = 236;
                ctx.font = font(800, 58);
                ctx.fillStyle = 'rgba(255,255,255,.96)';
                y = this._drawCanvasText(ctx, this.t('summaryTitle'), pad, y, maxW, 74);

                y += 44;
                ctx.font = font(600, 30);
                ctx.fillStyle = 'rgba(255,255,255,.6)';
                y = this._drawCanvasText(ctx, this.t('usageLabel'), pad, y, maxW, 42);

                y += 78;
                const grad = ctx.createLinearGradient(pad, 0, pad + maxW, 0);
                grad.addColorStop(0, '#4df0c4');
                grad.addColorStop(1, '#7db0ff');
                ctx.font = font(800, 88);
                ctx.fillStyle = grad;
                y = this._drawCanvasText(ctx, durText, pad, y, maxW, 104);

                y += 46;
                ctx.font = font(600, 34);
                ctx.fillStyle = 'rgba(255,255,255,.9)';
                if (data.installAt) {
                    y = this._drawCanvasText(ctx, this.t('memFirst'), pad, y, maxW, 46);
                    y = this._drawCanvasText(ctx, this.t('memFirstAt', { date: this.fmtDate(data.installAt) }), pad, y, maxW, 46);
                    y += 24;
                }
                ctx.font = font(400, 28);
                ctx.fillStyle = 'rgba(255,255,255,.62)';
                y = this._drawCanvasText(ctx, this.t('warm'), pad, y, maxW, 40);

                y += 36;
                if (data.used.length) {
                    ctx.font = font(600, 26);
                    ctx.fillStyle = 'rgba(255,255,255,.5)';
                    ctx.fillText(this.t('opened'), pad, y);
                    y += 46;
                    ctx.font = font(600, 28);
                    ctx.fillStyle = 'rgba(255,255,255,.85)';
                    y = this._drawCanvasText(ctx, data.used.slice(0, 6).map((item) => item.name).join(' · '), pad, y, maxW, 40);
                } else {
                    ctx.font = font(400, 28);
                    ctx.fillStyle = 'rgba(255,255,255,.62)';
                    y = this._drawCanvasText(ctx, this.t('nothingOpened'), pad, y, maxW, 40);
                }

                ctx.font = font(500, 24);
                ctx.fillStyle = 'rgba(255,255,255,.42)';
                ctx.fillText(this.t('imageFooter'), pad, H - 96);
                ctx.textAlign = 'right';
                ctx.fillText('rynoos.pages.dev', W - pad, H - 96);

                canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('toBlob failed')), 'image/png');
            });
        },

        _drawCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
            const str = String(text || '');
            let line = '';
            for (const ch of str) {
                if (ch === '\n') {
                    if (line) { ctx.fillText(line, x, y); y += lineHeight; line = ''; }
                    continue;
                }
                const test = line + ch;
                if (line && ctx.measureText(test).width > maxWidth) {
                    const space = line.lastIndexOf(' ');
                    if (space > 0 && /[A-Za-z0-9]/.test(ch)) {
                        const rest = line.slice(space + 1);
                        ctx.fillText(line.slice(0, space), x, y);
                        y += lineHeight;
                        line = rest + ch;
                    } else {
                        ctx.fillText(line, x, y);
                        y += lineHeight;
                        line = ch;
                    }
                } else {
                    line = test;
                }
            }
            if (line) { ctx.fillText(line, x, y); y += lineHeight; }
            return y;
        },

        /* ----------------------------- 烟花 ----------------------------- */
        _launchFireworks() {
            const cv = this.overlay && this.overlay.querySelector('.nye-fw');
            if (!cv) return;
            const ctx = cv.getContext('2d');
            if (!ctx) return;
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            let W = 1, H = 1;
            const resize = () => {
                const rect = cv.getBoundingClientRect();
                W = Math.max(1, Math.round(rect.width || cv.clientWidth || innerWidth));
                H = Math.max(1, Math.round(rect.height || cv.clientHeight || innerHeight));
                cv.width = Math.floor(W * dpr);
                cv.height = Math.floor(H * dpr);
                cv.style.width = W + 'px';
                cv.style.height = H + 'px';
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            };
            resize();
            this._fwResize = resize;
            window.addEventListener('resize', resize);
            const COLORS = ['#ff5d8f', '#ffd166', '#3cfdc1', '#5b8cff', '#c77dff', '#ff9f45', '#7bf1ff'];
            const rockets = [], parts = [];
            const endAt = Date.now() + 9000;   // 连放 9 秒
            let lastLaunch = 0;

            const launch = () => {
                const x = W * (0.12 + Math.random() * 0.76);
                rockets.push({
                    x, y: H + 8, vy: -(7.2 + Math.random() * 2.6),
                    tx: H * (0.12 + Math.random() * 0.34),
                    color: COLORS[(Math.random() * COLORS.length) | 0]
                });
            };
            const explode = (x, y, color) => {
                const n = 56 + ((Math.random() * 34) | 0);
                for (let i = 0; i < n; i++) {
                    const a = (Math.PI * 2 * i) / n + Math.random() * 0.12;
                    const sp = 1.6 + Math.random() * 4.2;
                    parts.push({
                        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                        life: 1, decay: 0.008 + Math.random() * 0.012,
                        size: 1.3 + Math.random() * 1.9,
                        color: Math.random() < 0.22 ? '#ffffff' : color
                    });
                }
            };

            cancelAnimationFrame(this.fwRAF);
            clearTimeout(this.fwTimer);
            let frames = 0;
            const tick = () => {
                frames++;
                // 用 destination-out 半透明擦除，形成拖尾且保持背景透明
                ctx.globalCompositeOperation = 'destination-out';
                ctx.fillStyle = 'rgba(0,0,0,0.20)';
                ctx.fillRect(0, 0, W, H);
                ctx.globalCompositeOperation = 'source-over';

                const now = Date.now();
                if (now < endAt && now - lastLaunch > 240 + Math.random() * 320) { launch(); lastLaunch = now; }

                for (let i = rockets.length - 1; i >= 0; i--) {
                    const r = rockets[i];
                    r.y += r.vy; r.vy += 0.055;
                    ctx.beginPath();
                    ctx.fillStyle = r.color;
                    ctx.shadowColor = r.color; ctx.shadowBlur = 12;
                    ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2); ctx.fill();
                    ctx.shadowBlur = 0;
                    if (r.vy >= -1.2 || r.y <= r.tx) {
                        explode(r.x, r.y, r.color);
                        rockets.splice(i, 1);
                    }
                }
                for (let i = parts.length - 1; i >= 0; i--) {
                    const p = parts[i];
                    p.x += p.vx; p.y += p.vy;
                    p.vy += 0.052; p.vx *= 0.992;
                    p.life -= p.decay;
                    if (p.life <= 0) { parts.splice(i, 1); continue; }
                    ctx.globalAlpha = Math.max(0, p.life);
                    ctx.beginPath();
                    ctx.fillStyle = p.color;
                    ctx.shadowColor = p.color; ctx.shadowBlur = 10;
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
                    ctx.shadowBlur = 0;
                    ctx.globalAlpha = 1;
                }
                if (now < endAt || rockets.length || parts.length || frames < 30) {
                    this.fwRAF = requestAnimationFrame(tick);
                } else {
                    ctx.clearRect(0, 0, W, H);
                    this.fwRAF = null;
                }
            };
            tick();
        },

        close(silent) {
            const windowId = this.windowId;
            this._detach();
            if (!silent && windowId && typeof WindowManager !== 'undefined' && Array.isArray(WindowManager.windows)) {
                const win = WindowManager.windows.find((w) => w && w.id === windowId);
                if (win && typeof WindowManager.closeWindow === 'function') WindowManager.closeWindow(windowId);
            }
        },

        /* ---------------------------- 调试接口 ---------------------------- */
        debugTimes() { return { target: TARGET, windowStart: WINDOW_START, windowEnd: WINDOW_END }; },
        forceShow(mode) {
            this.mockNow = null;
            this.setForceReveal(true);
            return this.openApp(mode === 'celebrate' ? 'celebrate' : 'countdown');
        },
        /** 模拟到跨年前指定秒数（用于测试倒计时） */
        mockCountdown(secondsLeft) {
            this.mockNow = TARGET - (secondsLeft != null ? secondsLeft : 3600) * 1000;
            this.setForceReveal(true);
            return this.openApp('countdown');
        },
        debugOff() {
            this.setForceReveal(false);
            this.close();
            this.mockNow = null;
        }
    };

    /** 真正的「跨年」App 组件：由 WindowManager 打开成普通窗口 */
    const NewYearApp = {
        windowId: null,
        container: null,
        handlesInitialOpenData: true,

        init(windowId, data) {
            this.windowId = windowId;
            this.container = document.getElementById(`${windowId}-content`);
            if (!this.container) return false;
            this.container.innerHTML = `
                <div class="nye-app">
                    <canvas class="nye-fw" aria-hidden="true"></canvas>
                    <div class="nye-card nye-app-card" role="document" aria-label="RynoOS New Year">
                        <div class="nye-glow"></div>
                        <div class="nye-brand"><img src="Theme/Icon/App_icon/daola.svg?v=2" alt="" class="nye-logo"><span></span></div>
                        <div class="nye-body"></div>
                        <div class="nye-actions"></div>
                    </div>
                </div>`;
            const root = this.container.querySelector('.nye-app');
            NewYearEaster._attach(root, windowId);
            NewYearEaster._applyMode((data && data.mode) || NewYearEaster.defaultMode());
            return true;
        },

        openData(data) {
            if (!this.container || !this.container.isConnected) return;
            NewYearEaster._applyMode((data && data.mode) || NewYearEaster.defaultMode());
        },

        beforeClose() {
            NewYearEaster._detach();
            this.container = null;
            this.windowId = null;
            return true;
        }
    };

    globalThis.NewYearEaster = NewYearEaster;
    globalThis.NewYearApp = NewYearApp;

    // 使用时长 / 第一次打开记录（纯本机）
    Yearbook.init();
    NewYearEaster.forceReveal = NewYearEaster._readForceReveal();
    NewYearEaster._ensureRegistered();

    // 跨年 App：只在时间窗口 / 调试 URL / 终端命令下固定，进入系统不自动打开
    const syncNewYearPinned = () => {
        try { NewYearEaster.syncPinned(); } catch (_) {}
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(syncNewYearPinned, 0));
    } else {
        setTimeout(syncNewYearPinned, 0);
    }
    setInterval(syncNewYearPinned, 30000);

    // URL 调试开关：?nydebug=countdown | celebrate（固定 App 并打开 App 窗口，不再弹全屏层）
    try {
        const m = new URLSearchParams(location.search).get('nydebug');
        if (m === 'countdown' || m === 'celebrate') {
            NewYearEaster.debugMode = m;
            NewYearEaster.syncPinned();
            const fire = () => {
                let tries = 0;
                const attempt = () => {
                    if (NewYearEaster._isDesktopReady()) {
                        if (!NewYearEaster._debugOpened) {
                            NewYearEaster._debugOpened = true;
                            NewYearEaster.openApp(m);
                        }
                        return;
                    }
                    if (tries++ < 160) setTimeout(attempt, 250);
                };
                attempt();
            };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(fire, 500));
            else setTimeout(fire, 500);
        }
    } catch (_) {}
})();
