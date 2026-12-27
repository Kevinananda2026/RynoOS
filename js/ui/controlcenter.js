/**
 * 控制中心模块 (macOS 26 风格)
 */
const ControlCenter = {
    element: null,
    isOpen: false,

    init() {
        this.element = document.getElementById('control-center');
        if (!this.element) return;
        this.bindEvents();
        this.updateTiles();
        this.updateLanguage();

        State.on('languageChange', () => {
            this.updateLanguage();
            this.updateTiles();
        });

        State.on('settingsChange', (updates) => {
            if (updates.bluetoothEnabled !== undefined ||
                updates.enableBlur !== undefined ||
                updates.enableAnimation !== undefined ||
                updates.theme !== undefined ||
                updates.volume !== undefined ||
                updates.brightness !== undefined) {
                this.updateTiles();
            }
        });
    },

    updateLanguage() {
        const wifiTitle = document.getElementById('wifi-tile-title');
        if (wifiTitle) wifiTitle.textContent = t('control.wifi');
        const btTitle = document.getElementById('bluetooth-tile-title');
        if (btTitle) btTitle.textContent = t('control.bluetooth');

        document.getElementById('volume-slider')?.setAttribute('aria-label', t('control.volume'));
        document.getElementById('brightness-slider')?.setAttribute('aria-label', t('control.brightness'));
    },

    bindEvents() {
        this.element.addEventListener('keydown', (event) => {
            const tile = event.target.closest?.('.cc-toggle, .cc-pill');
            if (!tile || (event.key !== 'Enter' && event.key !== ' ')) return;
            event.preventDefault();
            tile.click();
        });

        // Wi-Fi
        const wifiTile = document.getElementById('wifi-tile');
        wifiTile?.addEventListener('click', () => {
            const isActive = wifiTile.dataset.active === 'true';
            wifiTile.dataset.active = (!isActive).toString();
            const sub = document.getElementById('wifi-tile-subtitle');
            if (sub) sub.textContent = isActive ? t('control.wifi.disconnected') : t('control.wifi.connected');
            State.addNotification({
                title: t('control.wifi'),
                message: isActive ? t('notify.wifi.disconnected') : t('notify.wifi.connected'),
                type: 'info'
            });
        });

        // 蓝牙
        const btTile = document.getElementById('bluetooth-tile');
        btTile?.addEventListener('click', () => {
            const isActive = btTile.dataset.active === 'true';
            const newState = !isActive;
            btTile.dataset.active = newState.toString();
            State.updateSettings({ bluetoothEnabled: newState });
            const sub = document.getElementById('bluetooth-tile-subtitle');
            if (sub) sub.textContent = newState ? t('control.bluetooth.on') : t('control.bluetooth.off');
            State.addNotification({
                title: t('control.bluetooth'),
                message: newState ? t('notify.bluetooth.on') : t('notify.bluetooth.off'),
                type: 'info'
            });
        });

        // 隔空投送
        const airdropTile = document.getElementById('airdrop-tile');
        airdropTile?.addEventListener('click', () => {
            const isActive = airdropTile.dataset.active === 'true';
            airdropTile.dataset.active = (!isActive).toString();
            const sub = document.getElementById('airdrop-tile-subtitle');
            if (sub) sub.textContent = isActive ? '关闭' : '所有人';
        });

        // 专注模式
        const focusTile = document.getElementById('focus-tile');
        focusTile?.addEventListener('click', () => {
            const isActive = focusTile.dataset.active === 'true';
            focusTile.dataset.active = (!isActive).toString();
            const sub = document.getElementById('focus-tile-subtitle');
            if (sub) sub.textContent = isActive ? '关' : '开';
        });

        // 深色模式
        const themeTile = document.getElementById('theme-tile');
        const themeTileTitle = document.getElementById('theme-tile-title');
        themeTile?.addEventListener('click', () => {
            const currentTheme = State.settings.theme;
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            State.updateSettings({ theme: newTheme });
            themeTile.dataset.active = newTheme === 'dark' ? 'true' : 'false';
            if (themeTileTitle) themeTileTitle.textContent = newTheme === 'dark' ? t('control.theme') : t('control.theme.light');
            State.addNotification({
                title: t('settings.theme'),
                message: t('notify.theme.changed', { mode: newTheme === 'dark' ? t('control.theme') : t('control.theme.light') }),
                type: 'info'
            });
        });

        // 模糊效果
        const blurTile = document.getElementById('blur-tile');
        blurTile?.addEventListener('click', () => {
            const isActive = blurTile.dataset.active === 'true';
            State.updateSettings({ enableBlur: !isActive });
            blurTile.dataset.active = (!isActive).toString();
            State.addNotification({
                title: t('control.blur'),
                message: isActive ? t('notify.blur.off') : t('notify.blur.on'),
                type: 'info'
            });
        });

        // 动画
        const animationTile = document.getElementById('animation-tile');
        animationTile?.addEventListener('click', () => {
            const isActive = animationTile.dataset.active === 'true';
            State.updateSettings({ enableAnimation: !isActive });
            animationTile.dataset.active = (!isActive).toString();
            State.addNotification({
                title: t('control.animation'),
                message: isActive ? t('notify.animation.off') : t('notify.animation.on'),
                type: 'info'
            });
        });

        // 音量滑块
        const volumeSlider = document.getElementById('volume-slider');
        const volumeValue = document.getElementById('volume-value');
        volumeSlider?.addEventListener('input', (e) => {
            const value = e.target.value;
            volumeValue.textContent = value;
            this.syncSliderVisual(e.target);
            State.updateSettings({ volume: parseInt(value, 10) });
        });

        // 亮度滑块
        const brightnessSlider = document.getElementById('brightness-slider');
        const brightnessValue = document.getElementById('brightness-value');
        brightnessSlider?.addEventListener('input', (e) => {
            const value = e.target.value;
            brightnessValue.textContent = value;
            this.syncSliderVisual(e.target);
            State.updateSettings({ brightness: parseInt(value, 10) });
        });

        // 点击外部关闭（排除菜单栏控制中心按钮）
        document.addEventListener('click', (e) => {
            if (!this.element.contains(e.target) &&
                !e.target.closest('#menubar-controlcenter')) {
                this.close();
            }
        });
    },

    updateTiles() {
        const wifiTile = document.getElementById('wifi-tile');
        const btTile = document.getElementById('bluetooth-tile');
        const themeTile = document.getElementById('theme-tile');
        const themeTileTitle = document.getElementById('theme-tile-title');
        if (themeTile) themeTile.dataset.active = State.settings.theme === 'dark' ? 'true' : 'false';
        if (themeTileTitle) themeTileTitle.textContent = State.settings.theme === 'dark' ? t('control.theme') : t('control.theme.light');

        const wifiSub = document.getElementById('wifi-tile-subtitle');
        if (wifiSub && wifiTile) {
            const isWifiActive = wifiTile.dataset.active === 'true';
            wifiSub.textContent = isWifiActive ? t('control.wifi.connected') : t('control.wifi.disconnected');
        }

        const btSub = document.getElementById('bluetooth-tile-subtitle');
        if (btSub && btTile) {
            const btEnabled = State.settings.bluetoothEnabled !== false;
            btTile.dataset.active = btEnabled ? 'true' : 'false';
            btSub.textContent = btEnabled ? t('control.bluetooth.on') : t('control.bluetooth.off');
        }

        const blurTile = document.getElementById('blur-tile');
        if (blurTile) blurTile.dataset.active = State.settings.enableBlur ? 'true' : 'false';

        const animationTile = document.getElementById('animation-tile');
        if (animationTile) animationTile.dataset.active = State.settings.enableAnimation ? 'true' : 'false';

        const volumeSlider = document.getElementById('volume-slider');
        const volumeValue = document.getElementById('volume-value');
        if (volumeSlider) {
            volumeSlider.value = State.settings.volume ?? 50;
            volumeValue.textContent = State.settings.volume ?? 50;
            this.syncSliderVisual(volumeSlider);
        }

        const brightnessSlider = document.getElementById('brightness-slider');
        const brightnessValue = document.getElementById('brightness-value');
        if (brightnessSlider) {
            brightnessSlider.value = State.settings.brightness ?? 100;
            brightnessValue.textContent = State.settings.brightness ?? 100;
            this.syncSliderVisual(brightnessSlider);
        }
    },

    syncSliderVisual(slider) {
        if (!slider) return;
        const min = Number(slider.min || 0);
        const max = Number(slider.max || 100);
        const value = Number(slider.value || 0);
        const progress = Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));
        slider.style.setProperty('--fluent-slider-progress', `${progress}%`);
    },

    toggle() {
        if (this.isOpen) this.close();
        else this.open();
    },

    open() {
        this.updateTiles();
        this.element.classList.remove('hidden');
        this.element.classList.remove('closing');
        this.element.style.visibility = 'hidden';
        this.element.style.display = 'block';

        // macOS 风格：固定在右上角
        this.element.style.top = '38px';
        this.element.style.right = '12px';
        this.element.style.left = 'auto';
        this.element.style.bottom = 'auto';

        this.element.style.visibility = 'visible';
        this.isOpen = true;

        if (typeof StartMenu !== 'undefined') StartMenu.close();
        if (typeof NotificationCenter !== 'undefined') NotificationCenter.close();
        if (typeof Fingo !== 'undefined' && Fingo.isOpen) Fingo.hide('panel-switch');
    },

    close() {
        if (!this.isOpen) return;
        if (State.settings.enableAnimation) {
            this.element.classList.add('closing');
            setTimeout(() => {
                this.element.classList.add('hidden');
                this.element.classList.remove('closing');
                this.element.style.display = '';
                this.element.style.visibility = '';
            }, 200);
        } else {
            this.element.classList.add('hidden');
            this.element.style.display = '';
            this.element.style.visibility = '';
        }
        this.isOpen = false;
    }
};
