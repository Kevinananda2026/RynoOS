/**
 * 锁屏模块（macOS 风格：头像 + 密码 + 提示框，全部在同一界面）
 */
const LockScreen = {
    element: null,
    timeElement: null,
    dateElement: null,
    wallpaperElement: null,
    hintElement: null,
    notificationsElement: null,
    avatarElement: null,
    usernameElement: null,
    passwordForm: null,
    passwordInput: null,
    passwordToggle: null,
    passwordSubmit: null,
    errorElement: null,
    timeInterval: null,
    attempts: 0,

    init() {
        this.element = document.getElementById('lock-screen');
        this.timeElement = document.getElementById('lock-time');
        this.dateElement = document.getElementById('lock-date');
        this.wallpaperElement = this.element.querySelector('.lock-wallpaper');
        this.hintElement = this.element.querySelector('.lock-hint');
        this.notificationsElement = document.getElementById('lock-notifications');
        this.avatarElement = document.getElementById('lock-avatar');
        this.usernameElement = document.getElementById('lock-username');
        this.passwordForm = document.getElementById('lock-password-form');
        this.passwordInput = document.getElementById('lock-password');
        this.passwordToggle = document.getElementById('lock-password-toggle');
        this.passwordSubmit = document.getElementById('lock-password-submit');
        this.errorElement = document.getElementById('lock-error');

        // 点击头像：聚焦密码框（不再跳转到单独的登录界面）
        this.element.querySelector('#lock-user')?.addEventListener('click', () => this.focusPassword());

        // 密码表单提交（回车或点击箭头）
        this.passwordForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleUnlock();
        });

        // 显示 / 隐藏密码
        this.passwordToggle?.addEventListener('click', () => this.togglePasswordVisibility());

        // 点击空白处（非密码区、非通知区）聚焦密码框
        this.element.addEventListener('click', (e) => {
            if (e.target.closest('.lock-auth') || e.target.closest('.lock-notifications')) return;
            this.focusPassword();
        });

        // 设置变化时同步头像 / 用户名
        State.on('settingsChange', (updates = {}) => {
            if (updates.userName !== undefined || updates.userEmail !== undefined || updates.userAvatar !== undefined) {
                this.updateProfile();
            }
        });
        State.on('languageChange', () => this.updateTexts());
        State.on('notificationAdd', () => this.renderNotifications());
        State.on('notificationRemove', () => this.renderNotifications());
        State.on('notificationsClear', () => this.renderNotifications());

        this.updateTexts();
        this.renderNotifications();
    },

    show() {
        this.element.classList.remove('hidden');
        this.element.classList.add('show');
        this.updateTime();
        this.updateProfile();
        this.updateWallpaper();
        this.updateTexts();
        this.renderNotifications();

        // 重置错误状态
        this.errorElement?.classList.add('hidden');
        this.passwordInput.value = '';

        // 启动时间更新
        if (this.timeInterval) clearInterval(this.timeInterval);
        this.timeInterval = setInterval(() => this.updateTime(), 1000);

        // macOS 行为：自动聚焦密码框
        setTimeout(() => this.focusPassword(), 80);
    },

    hide() {
        this.element.classList.add('hidden');
        this.element.classList.remove('show');

        // 停止时间更新
        if (this.timeInterval) {
            clearInterval(this.timeInterval);
            this.timeInterval = null;
        }
    },

    focusPassword() {
        if (this.passwordInput && this.element && !this.element.classList.contains('hidden')) {
            try { this.passwordInput.focus({ preventScroll: true }); }
            catch (_) { this.passwordInput.focus(); }
        }
    },

    togglePasswordVisibility() {
        if (!this.passwordInput) return;
        const show = this.passwordInput.type === 'password';
        this.passwordInput.type = show ? 'text' : 'password';
        if (this.passwordToggle) {
            this.passwordToggle.setAttribute('aria-label', show ? I18n.t('lock.hidePassword') : I18n.t('lock.showPassword'));
        }
    },

    handleUnlock() {
        const pin = (this.passwordInput.value || '').trim();
        const correct = State.settings.pin || '1234';

        if (pin === correct) {
            this.attempts = 0;
            State.updateSession({
                isLoggedIn: true,
                lastLogin: new Date().toISOString(),
                loginAttempts: 0
            });
            this.passwordInput.value = '';
            this.errorElement.classList.add('hidden');
            State.setView('desktop');
        } else {
            this.attempts++;
            State.updateSession({ loginAttempts: this.attempts });

            this.errorElement.textContent = I18n.t('lock.passwordError');
            this.errorElement.classList.remove('hidden');
            this.passwordInput.classList.add('error');
            setTimeout(() => this.passwordInput.classList.remove('error'), 400);

            if (this.attempts >= 3) {
                this.hintElement?.classList.add('lock-hint-strong');
                this.errorElement?.classList.add('lock-error-strong');
            }

            this.passwordInput.value = '';
            this.focusPassword();
        }
    },

    updateProfile() {
        const profile = (typeof LoginScreen !== 'undefined' && LoginScreen.getProfile) ? LoginScreen.getProfile() : null;
        const name = profile ? profile.name : 'Owner';
        const avatar = profile ? profile.avatar : 'Theme/Profile_img/UserAva.jpg';
        if (this.usernameElement) this.usernameElement.textContent = name;
        if (this.avatarElement) {
            this.avatarElement.onerror = () => {
                this.avatarElement.onerror = null;
                this.avatarElement.src = 'Theme/Profile_img/UserAva.jpg';
            };
            this.avatarElement.src = avatar;
        }
    },

    updateTime() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const month = now.getMonth() + 1;
        const day = now.getDate();
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        const wd = weekdays[now.getDay()];

        this.timeElement.textContent = `${hours}:${minutes}`;
        this.dateElement.textContent = `${month}月${day}日 ${wd}`;
    },

    async updateWallpaper() {
        const requestId = (this._wallpaperRequestId || 0) + 1;
        this._wallpaperRequestId = requestId;
        const wallpaperSetting = State.settings.wallpaperLock || 'Theme/Picture/Fluent-1.png';

        // 动态壁纸：渲染 CSS 动画层，不加载图片
        if (typeof AnimatedWallpapers !== 'undefined' && AnimatedWallpapers.isDynamic(wallpaperSetting)) {
            this.applyDynamicWallpaper(wallpaperSetting, requestId);
            return;
        }

        // 清理旧动态壁纸层（从动态切回静态时）
        if (this._dynamicWallpaperLayer) {
            this._dynamicWallpaperLayer.remove();
            this._dynamicWallpaperLayer = null;
        }

        const preparedWallpaper = typeof BootScreen !== 'undefined'
            && typeof BootScreen.getPreparedLockWallpaper === 'function'
            ? BootScreen.getPreparedLockWallpaper(wallpaperSetting)
            : '';
        const currentWallpaper = typeof State.getResolvedWallpaper === 'function'
            ? State.getResolvedWallpaper('lock')
            : wallpaperSetting;
        // Custom wallpapers keep the stable `wallpaper-cache:lock` setting even
        // when their bytes (and object URL) change. Only reuse the boot-time
        // decoded image while it still matches the currently resolved image.
        if (preparedWallpaper && preparedWallpaper === currentWallpaper) {
            this.wallpaperElement.style.backgroundImage = `url('${preparedWallpaper}')`;
            return;
        }
        const previewWallpaper = typeof BootScreen !== 'undefined'
            && typeof BootScreen.getOobeWallpaperPreview === 'function'
            ? BootScreen.getOobeWallpaperPreview(wallpaperSetting)
            : wallpaperSetting;
        if (previewWallpaper && previewWallpaper !== wallpaperSetting) {
            this.wallpaperElement.style.backgroundImage = `url('${previewWallpaper}')`;
        }
        const wallpaper = typeof State.resolveWallpaper === 'function'
            ? await State.resolveWallpaper('lock')
            : wallpaperSetting;
        if (this._wallpaperRequestId !== requestId) return;
        this.wallpaperElement.style.backgroundImage = `url('${wallpaper}')`;
    },

    // 应用动态壁纸（CSS 动画层）
    applyDynamicWallpaper(wallpaperSetting, requestId) {
        const id = AnimatedWallpapers.idOf(wallpaperSetting);
        const layer = AnimatedWallpapers.createLayer(id);
        if (!layer) return;

        // 移除旧动态壁纸层
        if (this._dynamicWallpaperLayer) {
            this._dynamicWallpaperLayer.remove();
            this._dynamicWallpaperLayer = null;
        }

        // 清空静态背景图
        this.wallpaperElement.style.backgroundImage = 'none';

        // 淡入过渡
        layer.style.opacity = '0';
        this.wallpaperElement.insertAdjacentElement('afterend', layer);
        this._dynamicWallpaperLayer = layer;
        requestAnimationFrame(() => {
            layer.style.transition = 'opacity 460ms cubic-bezier(0.16, 1, 0.3, 1)';
            layer.style.opacity = '1';
        });
    },

    updateTexts() {
        if (!I18n || typeof I18n.t !== 'function') return;
        if (this.passwordInput) this.passwordInput.placeholder = I18n.t('lock.passwordPlaceholder');
        if (this.passwordToggle) {
            this.passwordToggle.title = I18n.t('lock.showPassword');
            this.passwordToggle.setAttribute('aria-label', I18n.t('lock.showPassword'));
        }
        if (this.passwordSubmit) {
            this.passwordSubmit.title = I18n.t('lock.unlock');
            this.passwordSubmit.setAttribute('aria-label', I18n.t('lock.unlock'));
        }
        if (this.errorElement) this.errorElement.textContent = I18n.t('lock.passwordError');
        if (this.avatarElement) this.avatarElement.title = I18n.t('lock.clickToUnlock');
        this._syncCustomHint();
    },

    // 锁屏默认不显示任何提示文案（与 macOS 一致）；
    // 只有用户在「设置」里自定义了锁屏提示时，才在密码框下方显示。
    _syncCustomHint() {
        const custom = (State?.settings?.lockHint && String(State.settings.lockHint).trim()) || '';
        if (!custom) {
            this.hintElement?.remove();
            this.hintElement = null;
            return;
        }
        if (!this.hintElement) {
            this.hintElement = document.createElement('div');
            this.hintElement.className = 'lock-hint';
            this.hintElement.id = 'lock-hint-box';
            this.element?.appendChild(this.hintElement);
        }
        this.hintElement.textContent = custom;
    },

    renderNotifications() {
        if (!this.notificationsElement || typeof State === 'undefined') return;
        this.notificationsElement.innerHTML = '';

        State.notifications
            .filter(notification => notification.showOnLockScreen === true)
            .forEach(notification => {
                const item = document.createElement('div');
                item.className = 'lock-notification-item';
                item.dataset.id = notification.id;

                const header = document.createElement('div');
                header.className = 'lock-notification-header';
                const meta = document.createElement('div');
                const title = document.createElement('div');
                title.className = 'lock-notification-title';
                title.textContent = notification.title || '';
                const time = document.createElement('div');
                time.className = 'lock-notification-time';
                time.textContent = new Date(notification.time).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                });
                meta.append(title, time);

                const close = document.createElement('button');
                close.type = 'button';
                close.className = 'lock-notification-close';
                close.setAttribute('aria-label', '关闭');
                const closeIcon = document.createElement('img');
                closeIcon.src = 'Theme/Icon/Symbol_icon/stroke/Cancel.svg';
                closeIcon.alt = '';
                close.appendChild(closeIcon);
                close.addEventListener('click', event => {
                    event.stopPropagation();
                    State.removeNotification(notification.id);
                });

                const message = document.createElement('div');
                message.className = 'lock-notification-message';
                message.textContent = notification.message || '';
                header.append(meta, close);
                item.append(header, message);
                item.addEventListener('click', event => event.stopPropagation());
                this.notificationsElement.appendChild(item);
            });
    }
};
