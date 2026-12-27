/**
 * 开机屏幕模块
 */
const BootScreen = {
    element: null,
    hintElement: null,
    CACHE_KEY: 'fluentos.assets_cached',
    INTRO_PLAYED_KEY: 'rynoos.boot.introPlayed',
    RESOURCE_CACHE_NAME: 'fluentos-resource-pack-v1',
    RESOURCE_META_KEY: 'fluentos.resource-manifest.v1',
    RETURNING_MIN_DURATION: 700,
    RETURNING_MAX_DURATION: 4000,
    RETURNING_FADE_DURATION: 450,
    RETURNING_BACKGROUND_DELAY: 600,
    FIRST_DURATION: 20000,
    MIN_FIRST_WAIT: 6000,
    FIRST_HINT_AT: 8000,
    // 开机视频动画：先显示 .svg logo，3 秒后切换为 rynoos-open.mp4，播放完毕才进系统
    INTRO_VIDEO_DELAY: 3000,
    INTRO_VIDEO_SRC: 'Theme/Icon/rynoos-open.mp4',
    _introVideoEl: null,
    _introVideoEndedPromise: null,
    _introVideoResolve: null,
    _introVideoStartTimer: null,
    _introVideoCleanup: null,
    _introVideoReadyToEnter: false,
    _firstBootDone: false,
    _firstBootTimers: [],
    _assetCache: null,
    _backgroundWarmPromise: null,
    _oobeEssentialLoadPromise: null,
    _hintRotateTimer: null,
    _hintSwitchTimer: null,
    _projectRootUrl: null,
    _resourceMetadata: null,
    _preparedLockWallpaperSetting: '',
    _preparedLockWallpaperUrl: '',
    _bootRunId: 0,
    _transitionedRunId: 0,
    _startupSoundRunId: 0,

    _hasIntroPlayed() {
        try { return localStorage.getItem(this.INTRO_PLAYED_KEY) === '1'; } catch (_) { return false; }
    },

    _markIntroPlayed() {
        try { localStorage.setItem(this.INTRO_PLAYED_KEY, '1'); } catch (_) {}
    },

    init() {
        this.element = document.getElementById('boot-screen');
        this._ensureFirstHint();
    },

    show() {
        const runId = ++this._bootRunId;
        const logo = this.element.querySelector('.boot-logo');
        if (logo) {
            logo.src = document.body.classList.contains('dark-mode')
                ? 'Theme/Icon/rynoos_logo_dark.svg'
                : 'Theme/Icon/rynoos_logo.svg';
            logo.style.opacity = '1';
            logo.style.visibility = '';
        }

        this.element.classList.remove('hidden');
        this.element.style.opacity = '1';
        this.element.style.transition = '';

        this._clearFirstBootTimers();
        this._hideFirstHint();
        this._firstBootDone = false;

        const shouldShowSetup = (typeof OOBE !== 'undefined'
            && typeof OOBE.shouldShowOnFirstLaunch === 'function'
            && OOBE.shouldShowOnFirstLaunch())
            || (typeof Installer !== 'undefined'
            && typeof Installer.shouldShowOnFirstLaunch === 'function'
            && Installer.shouldShowOnFirstLaunch());

        // 开机动画「只播一次」：完整经历过一次启动后，老用户启动直接进系统
        const introAlreadyPlayed = !shouldShowSetup && this._hasIntroPlayed();

        if (shouldShowSetup) {
            this._bootIntoOobeWithEssentialAssets(runId);
        } else {
            this._bootReturningUser(runId, introAlreadyPlayed);
        }

        // 已经播过则跳过视频，直接放行进系统；首次仍完整播放 logo + mp4
        if (!introAlreadyPlayed) {
            this._initIntroVideo(runId);
        } else {
            this._introVideoEl = null;
            this._introVideoReadyToEnter = true;
            this._introVideoEndedPromise = Promise.resolve(true);
        }
    },

    // 是否为苹果移动设备（iOS / iPadOS）。这类设备系统级禁止视频自动播放，
    // 无论用 Safari 还是其他浏览器（底层都是 WebKit）都无法自动播放开机视频。
    _isAppleMobile() {
        const ua = navigator.userAgent || '';
        if (/iPad|iPhone|iPod/.test(ua)) return true;
        // iPadOS 13+ 的 User-Agent 伪装成 Macintosh，但支持多点触控，靠 maxTouchPoints 区分
        if (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1) return true;
        return false;
    },

    // ===== 开机视频动画（.svg logo → 3s 后 rynoos-open.mp4，循环播放直到进系统） =====
    _initIntroVideo(runId) {
        // 先清理可能残留的计时器，避免上一轮开机动画的回调串场
        if (this._introVideoStartTimer) {
            clearTimeout(this._introVideoStartTimer);
            this._introVideoStartTimer = null;
        }
        this._clearIntroVideoTimeout();

        // 苹果设备（iOS / iPadOS）系统级禁止视频自动播放，换任何浏览器都不行。
        // 直接跳过开机视频，走正常「logo + 转圈」开机，避免干等兜底超时。
        if (this._isAppleMobile()) {
            this._introVideoEl = null;
            this._introVideoReadyToEnter = false;
            this._introVideoEndedPromise = Promise.resolve(true);
            return;
        }

        if (typeof this._introVideoCleanup === 'function') {
            try { this._introVideoCleanup(); } catch (_) {}
            this._introVideoCleanup = null;
        }
        this._introVideoResolve = null;
        this._introVideoReadyToEnter = false;
        this._introVideoTimeout = null;
        this._introVideoMetaHandler = null;
        this._introVideoPlayingHandler = null;

        const video = this.element ? this.element.querySelector('#boot-intro-video') : null;
        this._introVideoEl = video;

        // 没有视频元素时立即放行，不阻塞开机
        if (!video) {
            this._introVideoEndedPromise = Promise.resolve(true);
            return;
        }

        // 重置视频状态
        try { video.pause(); } catch (_) {}
        video.removeAttribute('src');
        try { video.load(); } catch (_) {}
        video.classList.remove('show');
        video.style.opacity = '';
        video.style.visibility = '';
        // iOS / Safari 自动播放硬性前提：显式静音
        try { video.muted = true; } catch (_) {}

        let settled = false;
        this._introVideoEndedPromise = new Promise((resolve) => { this._introVideoResolve = resolve; });

        const cleanup = () => {
            if (settled) return;
            settled = true;
            try { video.removeEventListener('ended', onEnded); } catch (_) {}
            try { video.removeEventListener('error', onError); } catch (_) {}
            try { if (this._introVideoMetaHandler) video.removeEventListener('loadedmetadata', this._introVideoMetaHandler); } catch (_) {}
            try { if (this._introVideoPlayingHandler) video.removeEventListener('playing', this._introVideoPlayingHandler); } catch (_) {}
        };
        const onEnded = () => {
            // 视频放完：就绪则进系统；否则重新播放（循环直到进系统）
            if (runId !== this._bootRunId) { this._settleIntroVideo(); return; }
            if (this._introVideoReadyToEnter) {
                this._settleIntroVideo();
            } else {
                this._replayIntroVideo();
            }
        };
        const onError = () => { this._settleIntroVideo(); };
        video.addEventListener('ended', onEnded);
        video.addEventListener('error', onError);
        this._introVideoCleanup = cleanup;

        // 提前开始加载视频：iPad 等慢网络下，让 3 秒 logo 阶段就在后台缓冲，
        // 避免 3 秒后才开始下载导致迟迟不出画面。
        try {
            video.src = this.INTRO_VIDEO_SRC;
            video.load();
        } catch (_) {}

        // 3 秒后从 logo 切换到视频
        this._introVideoStartTimer = setTimeout(() => {
            this._introVideoStartTimer = null;
            this._startIntroVideo(runId);
        }, this.INTRO_VIDEO_DELAY);
    },

    _startIntroVideo(runId) {
        const video = this._introVideoEl;
        if (!video) return;
        if (runId !== this._bootRunId) { this._settleIntroVideo(); return; }

        // 隐藏 logo / 加载环，显示视频
        const logoWrapper = this.element.querySelector('.boot-logo-wrapper');
        const ring = this.element.querySelector('.boot-loading-ring');
        if (logoWrapper) logoWrapper.style.opacity = '0';
        if (ring) ring.style.opacity = '0';
        this._hideFirstHint();

        // 直接置为可见，确保 iOS 立刻渲染视频画面（不依赖 CSS 过渡时序）
        video.style.visibility = 'visible';
        video.style.opacity = '1';
        video.classList.add('show');
        // src 已在 _initIntroVideo 提前设置并开始加载，这里直接进入播放
        this._armIntroVideoTimeout(video);
        this._playIntroVideoWithAudio();
    },

    // 视频播放兜底 + 等播完：
    // - 视频真正开始播放（playing 事件）后，改用「时长 + 缓冲」作为上限，正常等它播完；
    // - 在此之前给一个宽裕的加载兜底（iPad 加载 7.9MB 视频可能较慢，甚至需整段下完才播），
    //   避免过早跳过导致看不到开机动画；仍卡住则强制进系统，绝不死锁。
    _armIntroVideoTimeout(video) {
        this._clearIntroVideoTimeout();
        const settle = () => { this._introVideoTimeout = null; this._settleIntroVideo(); };
        const onPlaying = () => {
            if (video.duration && isFinite(video.duration) && video.duration > 0) {
                this._clearIntroVideoTimeout();
                const ms = Math.min(Math.max(video.duration * 1000 + 10000, 15000), 70000);
                this._introVideoTimeout = setTimeout(settle, ms);
            }
        };
        video.addEventListener('playing', onPlaying, { once: true });
        this._introVideoPlayingHandler = onPlaying;
        // 宽裕的基础兜底：40s 内若仍未开始播放（慢网/需整段下完/不支持），强制进系统
        this._introVideoTimeout = setTimeout(settle, 40000);
    },

    _clearIntroVideoTimeout() {
        if (this._introVideoTimeout) {
            clearTimeout(this._introVideoTimeout);
            this._introVideoTimeout = null;
        }
    },

    _playIntroVideoWithAudio() {
        const video = this._introVideoEl;
        if (!video) return;
        // iOS / Safari 自动播放硬性前提：显式静音 + inline
        try { video.muted = true; } catch (_) {}
        const tryPlay = () => {
            let p;
            try { p = video.play(); } catch (_) { p = null; }
            if (p && typeof p.catch === 'function') {
                p.catch(() => {}); // 自动播放被拦截也继续等待 ended/error
            }
        };
        tryPlay();
        // iOS 上 play() 在视频数据就绪前被调用可能失败，loadeddata/canplay 后再试一次
        const onReady = () => { tryPlay(); };
        video.addEventListener('loadeddata', onReady, { once: true });
        video.addEventListener('canplay', onReady, { once: true });
    },

    _replayIntroVideo() {
        const video = this._introVideoEl;
        if (!video) return;
        try { video.currentTime = 0; } catch (_) {}
        this._playIntroVideoWithAudio();
    },

    _settleIntroVideo() {
        this._clearIntroVideoTimeout();
        const video = this._introVideoEl;
        if (video) { try { video.pause(); } catch (_) {} }
        if (typeof this._introVideoCleanup === 'function') {
            try { this._introVideoCleanup(); } catch (_) {}
            this._introVideoCleanup = null;
        }
        if (this._introVideoResolve) {
            const resolve = this._introVideoResolve;
            this._introVideoResolve = null;
            resolve(true);
        }
    },

    async _waitIntroVideoDone(runId) {
        const promise = this._introVideoEndedPromise;
        if (!promise) return true;
        try { await promise; } catch (_) {}
        return runId === this._bootRunId;
    },

    async _bootReturningUser(runId, skipVideo = false) {
        const wait = (duration) => new Promise((resolve) => setTimeout(resolve, duration));
        // Decode the selected lock wallpaper immediately. Returning boot lasts at
        // least 700ms, then continues as soon as decode succeeds, with a hard 4s cap.
        const lockWallpaperReady = new Promise((resolve) => {
            this._prepareReturningLockWallpaper().then((ready) => {
                if (ready) resolve(true);
            }).catch(() => {});
        });
        await Promise.race([
            Promise.all([wait(skipVideo ? 180 : this.RETURNING_MIN_DURATION), lockWallpaperReady]),
            wait(skipVideo ? 900 : this.RETURNING_MAX_DURATION)
        ]);

        if (runId !== this._bootRunId) return;
        // 开机资源就绪：标记可进系统，但必须等开机视频播放完毕（未完成则等它放完，放完未就绪则循环重播）
        this._introVideoReadyToEnter = true;
        if (!skipVideo) await this._waitIntroVideoDone(runId);
        if (runId !== this._bootRunId) return;
        this.fadeToLock(runId, skipVideo ? 260 : this.RETURNING_FADE_DURATION);
        setTimeout(() => {
            if (runId !== this._bootRunId) return;
            this._preloadAndWarmResourcePackInBackground().catch(() => {});
        }, this.RETURNING_BACKGROUND_DELAY);
    },

    async _prepareReturningLockWallpaper() {
        const initialSetting = State?.settings?.wallpaperLock || 'Theme/Picture/Fluent-1.png';
        this._preparedLockWallpaperSetting = '';
        this._preparedLockWallpaperUrl = '';
        try {
            const wallpaperUrl = typeof State.resolveWallpaper === 'function'
                ? await State.resolveWallpaper('lock')
                : initialSetting;
            if (!wallpaperUrl || !(await this._decodeImageUrl(wallpaperUrl))) return false;
            this._preparedLockWallpaperSetting = State?.settings?.wallpaperLock || initialSetting;
            this._preparedLockWallpaperUrl = wallpaperUrl;
            return true;
        } catch (_) {
            return false;
        }
    },

    getPreparedLockWallpaper(setting) {
        return String(setting || '') === String(this._preparedLockWallpaperSetting || '')
            ? this._preparedLockWallpaperUrl
            : '';
    },

    async _bootIntoOobeWithEssentialAssets(runId) {
        let minWaitReached = false;
        let essentialsReady = false;

        const done = async () => {
            if (runId !== this._bootRunId) return;
            if (this._firstBootDone) return;
            this._firstBootDone = true;
            this._clearFirstBootTimers();
            this._hideFirstHint();
            // OOBE 首次开机也要等开机视频播放完毕才进入引导
            this._introVideoReadyToEnter = true;
            await this._waitIntroVideoDone(runId);
            if (runId !== this._bootRunId) return;
            this.fadeToLock(runId);
        };

        const tryEnterEarly = () => {
            // 至少等待 6s，并且关键资源完成“缓存 + 解码渲染预热”后才提前进入。
            if (minWaitReached && essentialsReady) {
                done();
            }
        };

        this._firstBootTimers.push(setTimeout(() => {
            minWaitReached = true;
            tryEnterEarly();
        }, this.MIN_FIRST_WAIT));

        this._firstBootTimers.push(setTimeout(() => {
            this._startFirstHintRotation([
                '正在努力加载必要文件，请稍候…',
                'Loading essential files, please wait...'
            ], 3000);
        }, this.FIRST_HINT_AT));

        this._firstBootTimers.push(setTimeout(() => {
            // 最长等待 20s，超时强制进入 OOBE。
            done();
        }, this.FIRST_DURATION));

        let essentialLoadOk = false;
        this._oobeEssentialLoadPromise = (async () => {
            const cacheOk = await this._preloadOobeEssentialResources();
            const renderOk = await this._warmRenderOobeEssentialResources();
            return cacheOk && renderOk;
        })();
        try {
            essentialLoadOk = await this._oobeEssentialLoadPromise;
        } finally {
            essentialsReady = essentialLoadOk;
            tryEnterEarly();
        }
    },

    _clearFirstBootTimers() {
        this._firstBootTimers.forEach(timer => clearTimeout(timer));
        this._firstBootTimers = [];
    },

    _ensureFirstHint() {
        if (!this.element) return;
        let hint = this.element.querySelector('.boot-first-hint');
        if (!hint) {
            hint = document.createElement('div');
            hint.className = 'boot-first-hint';
            const ring = this.element.querySelector('.boot-loading-ring');
            if (ring && ring.parentNode) {
                ring.parentNode.insertBefore(hint, ring.nextSibling);
            } else {
                this.element.querySelector('.boot-content')?.appendChild(hint);
            }
        }
        this.hintElement = hint;
    },

    _setFirstHintText(text, options = {}) {
        if (!this.hintElement) return;
        const { fadeIn = false } = options;
        this.hintElement.classList.remove('switching');
        this.hintElement.textContent = text;
        if (fadeIn) {
            this.hintElement.classList.remove('show');
            // Force a style flush so opacity transition can run on first show.
            void this.hintElement.offsetWidth;
        }
        this.hintElement.classList.add('show');
    },

    _startFirstHintRotation(messages = [], intervalMs = 3000) {
        this._stopFirstHintRotation();
        this._ensureFirstHint();
        if (!this.hintElement) return;

        const list = Array.isArray(messages) ? messages.filter(Boolean) : [];
        if (!list.length) return;

        let index = 0;
        this._setFirstHintText(list[index], { fadeIn: true });

        this._hintRotateTimer = setInterval(() => {
            if (!this.hintElement) return;
            this.hintElement.classList.add('switching');
            this._hintSwitchTimer = setTimeout(() => {
                index = (index + 1) % list.length;
                if (!this.hintElement) return;
                this.hintElement.textContent = list[index];
                this.hintElement.classList.remove('switching');
            }, 360);
        }, Math.max(3000, intervalMs));
    },

    _stopFirstHintRotation() {
        if (this._hintRotateTimer) {
            clearInterval(this._hintRotateTimer);
            this._hintRotateTimer = null;
        }
        if (this._hintSwitchTimer) {
            clearTimeout(this._hintSwitchTimer);
            this._hintSwitchTimer = null;
        }
        if (this.hintElement) {
            this.hintElement.classList.remove('switching');
        }
    },

    _hideFirstHint() {
        this._stopFirstHintRotation();
        if (!this.hintElement) return;
        this.hintElement.classList.remove('show');
        this.hintElement.textContent = '';
    },

    _toRelativeAsset(src) {
        if (!src || typeof src !== 'string' || src.startsWith('data:') || src.startsWith('blob:')) return null;
        if (typeof WallpaperStore !== 'undefined' && WallpaperStore.isReference(src)) return null;
        const normalize = (value) => {
            const normalized = String(value || '').replace(/^\.\//, '').replace(/^\//, '');
            return normalized.startsWith('css/Theme/') ? normalized.slice(4) : normalized;
        };
        if (/^https?:\/\//i.test(src)) {
            try {
                const url = new URL(src, window.location.href);
                if (url.origin !== window.location.origin) return null;
                return normalize(decodeURIComponent(url.pathname));
            } catch (_) {
                return null;
            }
        }
        return normalize(src);
    },

    _uniqAssets(list = []) {
        return [...new Set(list.map((src) => this._toRelativeAsset(src)).filter(Boolean))];
    },

    _getProjectRootUrl() {
        if (this._projectRootUrl) return this._projectRootUrl;

        const bootScript = document.querySelector('script[src$="js/ui/boot.js"]');
        if (bootScript?.src) {
            this._projectRootUrl = new URL('../../', bootScript.src).href;
            return this._projectRootUrl;
        }

        this._projectRootUrl = new URL('./', window.location.href).href;
        return this._projectRootUrl;
    },

    _assetUrl(src) {
        const normalized = this._toRelativeAsset(src);
        return normalized ? new URL(normalized, this._getProjectRootUrl()).href : null;
    },

    _buildPriorityAssets() {
        const settings = State?.settings || {};
        const lockWallpaper = settings.wallpaperLock || 'Theme/Picture/Fluent-1.png';
        const desktopWallpaper = settings.wallpaperDesktop || 'Theme/Picture/Fluent-2.png';

        // Normal startup only prepares the wallpapers that are actually selected.
        // The built-in defaults above are used solely when a setting is missing.
        const lockWallpapers = this._uniqAssets([lockWallpaper]);
        const desktopWallpapers = this._uniqAssets([desktopWallpaper]);

        const profileAvatarDefaults = [
            'Theme/Profile_img/UserAva.jpg',
            ...Array.from({ length: 10 }, (_, i) => `Theme/Profile_img/${i + 1}.jpg`)
        ];
        const normalizedUserAvatar = (typeof State !== 'undefined' && typeof State.normalizeUserAvatar === 'function')
            ? State.normalizeUserAvatar(settings.userAvatar)
            : (settings.userAvatar || 'Theme/Profile_img/UserAva.jpg');
        const avatars = this._uniqAssets([
            normalizedUserAvatar || 'Theme/Profile_img/UserAva.jpg',
            ...profileAvatarDefaults
        ]);

        const appIcons = Array.isArray(window.Desktop?.apps)
            ? Desktop.apps.map(app => app.icon).filter(Boolean)
            : [];

        const iconCandidates = [
            'Theme/Icon/rynoos_logo.svg',
            'Theme/Icon/rynoos_logo_dark.svg',
            ...appIcons,
            ...Array.from(document.querySelectorAll('img[src]'))
                .map(img => img.getAttribute('src'))
                .filter(src => src && src.startsWith('Theme/Icon/'))
        ];

        const icons = this._uniqAssets(iconCandidates);
        return { lockWallpapers, desktopWallpapers, avatars, icons };
    },

    _buildOobeFullAssets() {
        const core = this._uniqAssets([
            'index.html',
            'css/main.css',
            'css/animations.css',
            'css/fluent-ui.css',
            'css/oobe.css',
            'js/core/csp.js',
            'js/core/storage.js',
            'js/core/state.js',
            'js/core/i18n.js',
            'js/core/fluent-ui.js',
            'js/core/resource-manifest.js',
            'js/ui/boot.js',
            'js/ui/oobe.js'
        ]);
        const wallpapers = Array.from({ length: 6 }, (_, i) =>
            `Theme/Preload/OOBE/wallpapers/Fluent-${i + 1}.jpg`
        );
        wallpapers.push('Theme/Preload/OOBE/wallpapers/泰国白云.jpg');
        const avatars = [
            'Theme/Profile_img/UserAva.jpg',
            ...Array.from({ length: 10 }, (_, i) => `Theme/Profile_img/${i + 1}.jpg`)
        ];
        const illustrations = this._uniqAssets(
            Array.from(document.querySelectorAll('img[src^="Theme/illustrations/"]'))
                .map((img) => img.getAttribute('src'))
        );

        return {
            core,
            wallpapers,
            avatars,
            icons: ['Theme/Icon/rynoos_logo.svg'],
            illustrations
        };
    },

    _buildOobeEssentialAssets() {
        const full = this._buildOobeFullAssets();
        const settings = State?.settings || {};
        const lockPreview = this.getOobeWallpaperPreview(
            settings.wallpaperLock || 'Theme/Picture/Fluent-1.png'
        );

        // The welcome screen only needs its logo and one lightweight background.
        // Everything used by later OOBE steps is intentionally deferred so the
        // startup animation is not competing with cache writes and image decode.
        return {
            core: [],
            wallpapers: this._uniqAssets([
                lockPreview,
                'Theme/Preload/OOBE/wallpapers/Fluent-1.jpg',
                'Theme/Qingshan_lake/00_complete_scene_transparent_no_credit.png'
            ]),
            avatars: [],
            icons: full.icons,
            illustrations: []
        };
    },

    _buildOobeSupplementalAssets() {
        const appIcons = Array.isArray(window.Desktop?.apps)
            ? Desktop.apps.map((app) => app.icon).filter(Boolean)
            : [];
        const referencedIcons = Array.from(document.querySelectorAll('#oobe-screen img[src^="Theme/Icon/"]'))
            .map((img) => img.getAttribute('src'));
        return this._uniqAssets([
            'Theme/Icon/rynoos_logo_dark.svg',
            ...appIcons,
            ...referencedIcons
        ]).filter((src) => src !== 'Theme/Icon/rynoos_logo.svg');
    },

    getOobeWallpaperPreview(src) {
        const match = String(src || '').match(/^Theme\/Picture\/Fluent-([1-6])\.(?:png|jpe?g)$/i);
        return match ? `Theme/Preload/OOBE/wallpapers/Fluent-${match[1]}.jpg` : src;
    },

    getOobeAvatarPreview(src) {
        return src;
    },

    _buildOobeDeferredAssets() {
        const pack = this._buildPriorityAssets();
        const full = this._buildOobeFullAssets();
        const essential = this._buildOobeEssentialAssets();
        const essentialIcons = new Set(essential.icons);
        const essentialWallpapers = new Set(essential.wallpapers);
        const supplementalIcons = new Set(this._buildOobeSupplementalAssets());
        const aiScripts = this._uniqAssets([
            'js/core/fingo-data.js',
            'js/core/fingo.js'
        ]);
        return {
            core: full.core,
            wallpapers: full.wallpapers.filter((src) => !essentialWallpapers.has(src)),
            avatars: full.avatars,
            illustrations: full.illustrations,
            icons: pack.icons.filter((src) => !essentialIcons.has(src) && !supplementalIcons.has(src)),
            aiScripts
        };
    },
    async _getResourceCache() {
        if (!('caches' in window)) return null;
        if (!this._assetCache) {
            this._assetCache = await caches.open(this.RESOURCE_CACHE_NAME);
        }
        return this._assetCache;
    },

    async _fetchAndCacheAsset(src) {
        try {
            const assetUrl = this._assetUrl(src);
            if (!assetUrl) return false;
            const cache = await this._getResourceCache();
            const request = new Request(assetUrl, { cache: 'reload' });
            let response = await fetch(request);
            if (!response || !response.ok) {
                response = await fetch(assetUrl, { cache: 'force-cache' });
            }
            if (response && response.ok && cache) {
                await cache.put(assetUrl, response.clone());
            }
            return true;
        } catch (_) {
            return false;
        }
    },

    async _fetchAndCacheAssetFromBrowserCache(src) {
        try {
            const assetUrl = this._assetUrl(src);
            if (!assetUrl) return false;
            const cache = await this._getResourceCache();
            const cached = cache ? await cache.match(assetUrl) : null;
            if (cached) return true;
            const response = await fetch(assetUrl, { cache: 'force-cache' });
            if (!response || !response.ok) return false;
            if (cache) await cache.put(assetUrl, response.clone());
            return true;
        } catch (_) {
            return false;
        }
    },

    async _preloadOobeGroupWithResult(assets, concurrency = 6) {
        if (!assets.length) return true;
        let index = 0;
        let allOk = true;
        const workers = Array.from({ length: Math.min(concurrency, assets.length) }, async () => {
            while (index < assets.length) {
                const ok = await this._fetchAndCacheAssetFromBrowserCache(assets[index++]);
                if (!ok) allOk = false;
            }
        });
        await Promise.all(workers);
        return allOk;
    },

    _getResourceManifest() {
        const manifest = globalThis.FluentOSResourceManifest;
        return manifest && typeof manifest === 'object' ? manifest : { systemVersion: '', resources: {} };
    },

    _getResourceRevision(src) {
        const normalized = this._toRelativeAsset(src);
        const resources = this._getResourceManifest().resources || {};
        return normalized ? (resources[normalized] || '') : '';
    },

    _loadResourceMetadata() {
        if (this._resourceMetadata) return this._resourceMetadata;
        try {
            const parsed = JSON.parse(localStorage.getItem(this.RESOURCE_META_KEY) || '{}');
            this._resourceMetadata = {
                systemVersion: String(parsed.systemVersion || ''),
                resources: parsed.resources && typeof parsed.resources === 'object' ? parsed.resources : {}
            };
        } catch (_) {
            this._resourceMetadata = { systemVersion: '', resources: {} };
        }
        return this._resourceMetadata;
    },

    _saveResourceMetadata() {
        const metadata = this._loadResourceMetadata();
        metadata.systemVersion = String(this._getResourceManifest().systemVersion || '');
        try {
            localStorage.setItem(this.RESOURCE_META_KEY, JSON.stringify(metadata));
        } catch (_) {
            // Cache metadata is an optimization; startup must continue if storage is unavailable.
        }
    },

    async _fetchAndCacheAssetIncremental(src) {
        try {
            const normalized = this._toRelativeAsset(src);
            const assetUrl = this._assetUrl(src);
            if (!normalized || !assetUrl) return false;

            const cache = await this._getResourceCache();
            const cached = cache ? await cache.match(assetUrl) : null;
            const revision = this._getResourceRevision(normalized);
            const metadata = this._loadResourceMetadata();
            const cachedRevision = String(metadata.resources[normalized] || '');

            // Migration path: an existing Cache Storage entry is adopted without a second request.
            // From this release onward, its file revision is tracked for exact incremental updates.
            if (cached && (!revision || !cachedRevision || cachedRevision === revision)) {
                if (revision && cachedRevision !== revision) metadata.resources[normalized] = revision;
                return true;
            }

            // Only a missing file or a file whose own revision changed reaches the network.
            const response = await fetch(assetUrl, { cache: 'no-cache' });
            if (!response || !response.ok) return false;
            if (cache) await cache.put(assetUrl, response.clone());
            if (revision) metadata.resources[normalized] = revision;
            return true;
        } catch (_) {
            return false;
        }
    },

    async _pruneRemovedIncrementalAssets() {
        const metadata = this._loadResourceMetadata();
        const resources = this._getResourceManifest().resources || {};
        const removed = Object.keys(metadata.resources).filter((src) => !resources[src]);
        if (!removed.length) return;
        const cache = await this._getResourceCache();
        await Promise.all(removed.map(async (src) => {
            const assetUrl = this._assetUrl(src);
            if (cache && assetUrl) await cache.delete(assetUrl);
            delete metadata.resources[src];
        }));
    },

    async _preloadGroupIncremental(assets, concurrency = 6) {
        if (!assets.length) return;
        let index = 0;
        const workers = Array.from({ length: Math.min(concurrency, assets.length) }, async () => {
            while (index < assets.length) {
                await this._fetchAndCacheAssetIncremental(assets[index++]);
            }
        });
        await Promise.all(workers);
        this._saveResourceMetadata();
    },

    _decodeImageUrl(src) {
        return new Promise((resolve) => {
            if (!src) {
                resolve(false);
                return;
            }
            let settled = false;
            const finish = (ok) => {
                if (settled) return;
                settled = true;
                resolve(ok);
            };

            const img = new Image();
            img.decoding = 'async';
            img.onload = () => finish(true);
            img.onerror = () => finish(false);
            img.src = src;

            if (typeof img.decode === 'function') {
                img.decode().then(() => finish(true)).catch(() => {
                    // decode 失败时交给 onload/onerror 收尾
                });
            }
        });
    },

    async _decodeImageAsset(src) {
        const assetUrl = this._assetUrl(src);
        return assetUrl ? this._decodeImageUrl(assetUrl) : false;
    },

    async _decodeCachedImageAsset(src) {
        try {
            const assetUrl = this._assetUrl(src);
            if (!assetUrl) return false;
            const cache = await this._getResourceCache();
            const response = cache ? await cache.match(assetUrl) : null;
            if (!response) return this._decodeImageAsset(src);

            const objectUrl = URL.createObjectURL(await response.blob());
            try {
                return await new Promise((resolve) => {
                    let settled = false;
                    const finish = (ok) => {
                        if (settled) return;
                        settled = true;
                        resolve(ok);
                    };
                    const img = new Image();
                    img.decoding = 'async';
                    img.onload = () => finish(true);
                    img.onerror = () => finish(false);
                    img.src = objectUrl;
                    if (typeof img.decode === 'function') {
                        img.decode().then(() => finish(true)).catch(() => {});
                    }
                });
            } finally {
                URL.revokeObjectURL(objectUrl);
            }
        } catch (_) {
            return false;
        }
    },

    async _warmCachedGroup(assets, concurrency = 6) {
        if (!assets.length) return;
        let index = 0;
        const workers = Array.from({ length: Math.min(concurrency, assets.length) }, async () => {
            while (index < assets.length) {
                await this._decodeCachedImageAsset(assets[index++]);
            }
        });
        await Promise.all(workers);
    },

    async _preloadGroup(assets, concurrency = 6) {
        if (!assets.length) return;
        let index = 0;
        const workerCount = Math.min(concurrency, assets.length);
        const workers = Array.from({ length: workerCount }, async () => {
            while (index < assets.length) {
                const current = assets[index++];
                await this._fetchAndCacheAsset(current);
            }
        });
        await Promise.all(workers);
    },

    async _warmRenderGroup(assets, concurrency = 6) {
        if (!assets.length) return;
        let index = 0;
        const workerCount = Math.min(concurrency, assets.length);
        const workers = Array.from({ length: workerCount }, async () => {
            while (index < assets.length) {
                const current = assets[index++];
                await this._decodeImageAsset(current);
            }
        });
        await Promise.all(workers);
    },

    async _warmRenderGroupWithResult(assets, concurrency = 6) {
        if (!assets.length) return true;
        let index = 0;
        let allOk = true;
        const workerCount = Math.min(concurrency, assets.length);
        const workers = Array.from({ length: workerCount }, async () => {
            while (index < assets.length) {
                const current = assets[index++];
                const ok = await this._decodeImageAsset(current);
                if (!ok) allOk = false;
            }
        });
        await Promise.all(workers);
        return allOk;
    },

    async _preloadResourcePackByPriority() {
        const pack = this._buildPriorityAssets();
        await this._preloadGroup(pack.lockWallpapers, 4);     // 1. 锁屏壁纸
        await this._preloadGroup(pack.desktopWallpapers, 4);  // 2. 桌面壁纸
        await this._preloadGroup(pack.avatars, 2);            // 3. 用户头像
        await this._preloadGroup(pack.icons, 8);              // 4. 各类图标
    },

    async _preloadAndWarmResourcePackInBackground(options = {}) {
        if (this._backgroundWarmPromise) return this._backgroundWarmPromise;

        this._backgroundWarmPromise = (async () => {
            const pack = this._buildPriorityAssets();

            await this._pruneRemovedIncrementalAssets();

            // 优先保障锁屏首帧资源，再继续预热其余资源。
            if (!options.skipLockWallpapers) {
                await this._preloadGroupIncremental(pack.lockWallpapers, 4);
                await this._warmCachedGroup(pack.lockWallpapers, 2);
            }

            await this._preloadGroupIncremental(pack.avatars, 2);
            await this._warmCachedGroup(pack.avatars, 2);

            await this._preloadGroupIncremental(pack.icons, 8);
            await this._warmCachedGroup(pack.icons, 6);

            await this._preloadGroupIncremental(pack.desktopWallpapers, 4);
            await this._warmCachedGroup(pack.desktopWallpapers, 2);
            this._saveResourceMetadata();
        })().finally(() => {
            this._backgroundWarmPromise = null;
        });

        return this._backgroundWarmPromise;
    },

    async _preloadOobeEssentialResources() {
        const pack = this._buildOobeEssentialAssets();
        // Strict priority: these groups are the only resources that gate OOBE entry.
        const coreOk = await this._preloadOobeGroupWithResult(pack.core, 6);
        const illustrationOk = await this._preloadOobeGroupWithResult(pack.illustrations, 3);
        const logoOk = await this._preloadOobeGroupWithResult(pack.icons, 1);
        const wallpaperOk = await this._preloadOobeGroupWithResult(pack.wallpapers, 4);
        const avatarOk = await this._preloadOobeGroupWithResult(pack.avatars, 4);
        return coreOk && illustrationOk && logoOk && wallpaperOk && avatarOk;
    },

    async _warmRenderOobeEssentialResources() {
        const pack = this._buildOobeEssentialAssets();
        const wallpaperOk = await this._warmRenderGroupWithResult(pack.wallpapers, 3);
        const avatarOk = await this._warmRenderGroupWithResult(pack.avatars, 4);
        const iconOk = await this._warmRenderGroupWithResult(pack.icons, 1);
        const illustrationOk = await this._warmRenderGroupWithResult(pack.illustrations, 3);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return wallpaperOk && avatarOk && iconOk && illustrationOk;
    },

    async _preloadOobeSupplementalResources() {
        const icons = this._buildOobeSupplementalAssets();
        await this._preloadOobeGroupWithResult(icons, 8);
    },

    async _preloadTipsGettingStartedImages() {
        const images = typeof TipsApp !== 'undefined' && typeof TipsApp.getGettingStartedImageSources === 'function'
            ? this._uniqAssets(TipsApp.getGettingStartedImageSources())
            : [];
        // Tips artwork is large and invisible during boot/OOBE. Cache it gently,
        // but do not decode every image up front on the main startup path.
        await this._preloadGroup(images, 1);
    },

    async _preloadOobeDeferredResources() {
        const pack = this._buildOobeDeferredAssets();
        // A timeout may reveal OOBE before its entry-gating fetch finishes. Keep
        // the post-essential order deterministic even on a very slow connection.
        if (this._oobeEssentialLoadPromise) {
            try {
                await this._oobeEssentialLoadPromise;
            } catch (_) {
                // A failed essential fetch must not prevent the remaining cache
                // groups from being attempted.
            }
        }
        // Finish OOBE's own later-step assets before unrelated, much larger Tips art.
        await this._preloadOobeGroupWithResult(pack.core, 4);
        await this._preloadOobeGroupWithResult(pack.illustrations, 2);
        await this._preloadOobeGroupWithResult(pack.wallpapers, 2);
        await this._preloadOobeGroupWithResult(pack.avatars, 2);
        await this._preloadOobeSupplementalResources();
        await this._preloadGroup(pack.icons, 4);             // OOBE 中继续加载其余图标
        await this._preloadGroup(pack.aiScripts, 1);         // OOBE 中缓存 AI 组件脚本
        await this._preloadTipsGettingStartedImages();
    },
    _playStartupAfterEnter(runId, targetView) {
        const play = () => {
            if (runId !== this._bootRunId || this._transitionedRunId !== runId) return;
            if (this._startupSoundRunId === runId || State.view !== targetView) return;
            this._startupSoundRunId = runId;
            if (typeof SystemInteractionAudio !== 'undefined') {
                SystemInteractionAudio.playStartup();
            }
        };
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(play);
        else setTimeout(play, 0);
    },

    fadeToLock(runId = this._bootRunId, duration = 800) {
        if (runId !== this._bootRunId || this._transitionedRunId === runId) return;
        this._transitionedRunId = runId;

        // 安装程序优先于 OOBE：首次启动先走安装向导，完成后再进入 OOBE/桌面/锁屏
        const shouldGoInstaller = typeof Installer !== 'undefined'
            && typeof Installer.shouldShowOnFirstLaunch === 'function'
            && Installer.shouldShowOnFirstLaunch();
        if (shouldGoInstaller) {
            const bootLogoEl = this.element ? this.element.querySelector('.boot-logo') : null;
            if (typeof Installer.show === 'function') {
                Installer.show({ bootLogoEl, onComplete: () => this._enterSystemAfterInstaller(runId) });
            }
            return;
        }

        this._enterSystem(runId, duration);
    },

    /** 安装程序完成后继续进入系统（OOBE / 桌面 / 锁屏） */
    _enterSystemAfterInstaller(runId) {
        this._enterSystem(runId);
    },

    _enterSystem(runId, duration = 800) {
        // 已经完整经历过一次开机，写标记；下次老用户启动即可跳过动画
        this._markIntroPlayed();
        const transitionDuration = Number.isFinite(Number(duration))
            ? Math.max(0, Number(duration))
            : 800;
        const shouldGoOobe = typeof OOBE !== 'undefined'
            && typeof OOBE.shouldShowOnFirstLaunch === 'function'
            && OOBE.shouldShowOnFirstLaunch();
        const shouldGoDesktop = !shouldGoOobe
            && !!(typeof State !== 'undefined' && State.settings && State.settings.debugModeEnabled === true);
        const targetView = shouldGoOobe ? 'oobe' : (shouldGoDesktop ? 'desktop' : 'lock');

        const bootLogoEl = this.element ? this.element.querySelector('.boot-logo') : null;
        if (shouldGoOobe && typeof OOBE.show === 'function') {
            OOBE.show({ bootLogoEl });
        } else if (shouldGoDesktop && typeof Desktop !== 'undefined' && typeof Desktop.show === 'function') {
            Desktop.show();
        } else {
            LockScreen.show();
        }

        const targetEl = shouldGoOobe
            ? document.getElementById('oobe-screen')
            : (shouldGoDesktop ? document.getElementById('desktop-screen') : document.getElementById('lock-screen'));

        if (!targetEl) {
            State.view = targetView;
            this._playStartupAfterEnter(runId, targetView);
            return;
        }

        targetEl.style.opacity = '0';
        targetEl.classList.remove('hidden');

        this.element.style.transition = `opacity ${transitionDuration}ms ease`;
        this.element.style.opacity = '0';
        targetEl.style.transition = `opacity ${transitionDuration}ms ease`;
        targetEl.style.opacity = '1';

        setTimeout(() => {
            if (runId !== this._bootRunId || this._transitionedRunId !== runId) return;
            this.element.classList.add('hidden');
            this.element.style.transition = '';
            this.element.style.opacity = '';
            targetEl.style.transition = '';
            targetEl.style.opacity = '';
            State.view = targetView;
            this._playStartupAfterEnter(runId, targetView);
        }, transitionDuration);
    },

    hide() {
        this._clearFirstBootTimers();
        this._hideFirstHint();
        if (this._introVideoEl) { try { this._introVideoEl.pause(); } catch (_) {} }
        this.element.classList.add('hidden');
    }
};
