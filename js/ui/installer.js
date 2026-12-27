/**
 * RynoOS 安装程序 (Installer)
 * 首次启动前的系统安装向导，风格参考 Windows 12 安装流程：
 * 欢迎 → 安装选项 → 版本 → 许可条款 → 安装位置 → ${installerStr('stepReadyTitle')} → 安装中 → 重新启动
 * 完成后写入 localStorage 标记并回调 onComplete，继续进入 OOBE / 桌面 / 锁屏。
 */
/** 安装程序多语言助手：读取 I18n.installer 当前语言表 */
function installerStr(key) {
    try {
        const tbl = (window.I18n && I18n.installer && I18n.installer[I18n.currentLang]) || (window.I18n && I18n.installer && I18n.installer.zh) || {};
        return (key in tbl) ? tbl[key] : key;
    } catch (_) { return key; }
}

const Installer = {
    element: null,
    windowEl: null,
    onComplete: null,
    bootLogoEl: null,
    currentStep: 0,
    timer: null,
    MAX_STEP: 8, // 0=语言选择，1-6 在 STEPS 中，7=安装中，8=重新启动

    STORAGE_KEY: 'fluentos.installer_completed',
    EDITION_KEY: 'fluentos.installer_edition',
    MODE_KEY: 'fluentos.installer_mode',

    data: {
        mode: 'install',     // install | repair | upgrade
        edition: 'pro',      // pro | home | enterprise | education
        disk: 'disk0',
        acceptLicense: false
    },

    /* ----------------------------- 生命周期 ----------------------------- */
    init() {
        this.element = document.getElementById('installer-screen');
        this.windowEl = document.getElementById('installer-window');
    },

    shouldShowOnFirstLaunch() {
        try {
            return !localStorage.getItem(this.STORAGE_KEY);
        } catch (_) {
            return true;
        }
    },

    show(options = {}) {
        if (!this.element || !this.windowEl) this.init();
        if (!this.element) return;

        this.onComplete = options && options.onComplete ? options.onComplete : null;
        this.bootLogoEl = options && options.bootLogoEl ? options.bootLogoEl : null;

        this.currentStep = 0;
        this.data = { mode: 'install', edition: 'pro', disk: 'disk0', acceptLicense: false };
        this._clearTimer();

        this.element.classList.remove('hidden');
        this.element.style.opacity = '1';
        this._setBackground();
        this._render();
    },

    hide() {
        if (this.element) this.element.classList.add('hidden');
        this._clearTimer();
    },

    _clearTimer() {
        if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    },

    _setBackground() {
        let url = 'Theme/Picture/Fluent-2.png';
        try {
            if (typeof State !== 'undefined' && typeof State.getResolvedWallpaper === 'function') {
                const w = State.getResolvedWallpaper('desktop');
                if (w) url = w;
            }
        } catch (_) { /* 使用默认壁纸 */ }
        const bg = document.getElementById('installer-background');
        if (bg) bg.style.backgroundImage = `url("${url}")`;
    },

    /* ----------------------------- 步骤渲染 ----------------------------- */
    _render() {
        const step = this.currentStep;
        if (step === 7) return this._renderInstalling();
        if (step === 8) return this._renderRestart();
        this._renderStep(step);
    },

    _renderStep(step) {
        const def = this.STEPS[step];
        const canNext = def.canNext ? def.canNext.call(this) : true;
        const nextLabel = (typeof def.nextLabel === 'function' ? def.nextLabel() : def.nextLabel) || installerStr('next');
        const showBack = step > 0;
        const showSkip = !!def.skip;

        this.windowEl.innerHTML = `
            <div class="installer-titlebar">
                <button class="installer-titlebar-back" data-action="back" ${showBack ? '' : 'disabled'} title="${installerStr('back')}">&#8249;</button>
                <div class="installer-titlebar-title">${installerStr('settingsTitle')}</div>
                <div class="installer-titlebar-controls">
                    <button class="installer-tc" data-tc="min" title="最小化">&#8212;</button>
                    <button class="installer-tc" data-tc="max" title="最大化">&#9744;</button>
                    <button class="installer-tc close" data-tc="close" title="关闭">&#10005;</button>
                </div>
            </div>
            <div class="installer-body">
                <div class="installer-aside">${def.aside ? def.aside.call(this) : ''}</div>
                <div class="installer-content">
                    ${def.render.call(this)}
                </div>
            </div>
            <div class="installer-footer">
                <div class="installer-footer-left">
                    ${showSkip ? `<button class="installer-link" data-action="skip">${def.skip}</button>` : ''}
                </div>
                <div class="installer-footer-right">
                    <button class="installer-btn installer-btn-ghost" data-action="back" ${showBack ? '' : 'disabled'}>${installerStr('back')}</button>
                    <button class="installer-btn installer-btn-primary" data-action="next" ${canNext ? '' : 'disabled'}>${nextLabel}</button>
                </div>
            </div>
        `;

        this._bind();
        if (def.afterRender) def.afterRender.call(this);
    },

    _bind() {
        this.windowEl.querySelectorAll('[data-action="next"]').forEach((b) => {
            b.addEventListener('click', () => this._next());
        });
        this.windowEl.querySelectorAll('[data-action="back"]').forEach((b) => {
            b.addEventListener('click', () => this._back());
        });
        this.windowEl.querySelectorAll('[data-action="skip"]').forEach((b) => {
            b.addEventListener('click', () => this._finish());
        });
        this.windowEl.querySelectorAll('.installer-tc.close').forEach((b) => {
            b.addEventListener('click', () => {
                // 关闭按钮视同跳过（仅用于演示/退出安装流程）
                this._finish();
            });
        });
    },

    _next() {
        const def = this.STEPS[this.currentStep];
        if (def && def.canNext && !def.canNext.call(this)) return;
        if (this.currentStep < this.MAX_STEP) {
            this.currentStep += 1;
            this._render();
        }
    },

    _back() {
        if (this.currentStep > 0) {
            this.currentStep -= 1;
            this._render();
        }
    },

    /* ----------------------------- 各步骤定义 ----------------------------- */
    STEPS: [
        /* 0 — 选择语言 */
        {
            aside() { return Installer._svgWelcome(); },
            render() {
                const langs = [
                    { id: 'zh', name: '简体中文', native: 'Chinese (Simplified)', flag: '中' },
                    { id: 'en', name: 'English', native: 'English', flag: 'EN' },
                    { id: 'ja', name: '日本語', native: 'Japanese', flag: '日' },
                    { id: 'th', name: 'ไทย', native: 'Thai', flag: '泰' },
                    { id: 'ms', name: 'Bahasa Melayu', native: 'Malay', flag: 'BM' },
                    { id: 'zh-TW', name: '繁體中文', native: 'Chinese (Traditional)', flag: '臺' }
                ];
                const cur = (typeof I18n !== 'undefined' && I18n.currentLang) || 'zh';
                return `
                    <div class="installer-brand"><img src="Theme/Icon/rynoos_logo.svg" alt="">RynoOS 27</div>
                    <h1>${installerStr('selectLanguage')}</h1>
                    <p class="installer-sub">${installerStr('selectLanguageSub')}</p>
                    <div class="installer-lang-list" id="installer-lang-list">
                        ${langs.map((l) => `
                            <div class="installer-lang-item ${cur === l.id ? 'selected' : ''}" data-lang="${l.id}">
                                <div class="installer-lang-flag">${l.flag}</div>
                                <div class="installer-lang-body">
                                    <div class="installer-lang-name">${l.name}</div>
                                    <div class="installer-lang-native">${l.native}</div>
                                </div>
                                <div class="installer-lang-check">&#10003;</div>
                            </div>
                        `).join('')}
                    </div>
                `;
            },
            afterRender() {
                this.windowEl.querySelectorAll('[data-lang]').forEach((el) => {
                    el.addEventListener('click', () => {
                        const lang = el.getAttribute('data-lang');
                        if (typeof I18n !== 'undefined' && typeof I18n.setLanguage === 'function') {
                            I18n.setLanguage(lang);
                        }
                        this.windowEl.querySelectorAll('[data-lang]').forEach((c) => c.classList.remove('selected'));
                        el.classList.add('selected');
                        // 重绘标题栏等静态文案（重新渲染当前步骤）
                        this._renderStep(this.currentStep);
                    });
                });
            }
        },

        /* 1 — 欢迎 */
        {
            aside() { return Installer._svgWelcome(); },
            render() {
                return `
                    <div class="installer-brand"><img src="Theme/Icon/rynoos_logo.svg" alt="">RynoOS 27</div>
                    <h1>${installerStr('welcomeTitle')}</h1>
                    <p>${installerStr('welcomeBody')}</p>
                    <p>${installerStr('welcomeBody2')}</p>
                `;
            }
        },

        /* 1 — 安装选项 */
        {
            aside() { return Installer._svgLaptop(); },
            render() {
                const cards = [
                    { id: 'install', icon: Installer._icoDownload(), title: installerStr('optInstall'), desc: installerStr('optInstallDesc') },
                    { id: 'repair', icon: Installer._icoWrench(), title: installerStr('optRepair'), desc: installerStr('optRepairDesc') },
                    { id: 'upgrade', icon: Installer._icoUpgrade(), title: installerStr('optUpgrade'), desc: installerStr('optUpgradeDesc') }
                ];
                return `
                    <h1>${installerStr('stepOptionsTitle')}</h1>
                    <p class="installer-sub">${installerStr('stepOptionsSub')}</p>
                    <div class="installer-cards" id="installer-option-cards">
                        ${cards.map((c) => `
                            <div class="installer-card ${this.data.mode === c.id ? 'selected' : ''}" data-mode="${c.id}">
                                <div class="installer-card-icon">${c.icon}</div>
                                <div class="installer-card-body">
                                    <div class="installer-card-title">${c.title}</div>
                                    <div class="installer-card-desc">${c.desc}</div>
                                </div>
                                <div class="installer-card-check">&#10003;</div>
                            </div>
                        `).join('')}
                    </div>
                `;
            },
            afterRender() {
                this.windowEl.querySelectorAll('[data-mode]').forEach((el) => {
                    el.addEventListener('click', () => {
                        this.data.mode = el.getAttribute('data-mode');
                        this.windowEl.querySelectorAll('[data-mode]').forEach((c) => c.classList.remove('selected'));
                        el.classList.add('selected');
                    });
                });
            }
        },

        /* 2 — 选择版本 */
        {
            aside() { return Installer._svgLaptop(); },
            render() {
                const editions = [
                    { id: 'pro', title: installerStr('edPro'), date: '2026/3/11' },
                    { id: 'home', title: installerStr('edHome'), date: '2026/3/11' },
                    { id: 'enterprise', title: installerStr('edEnterprise'), date: '2026/3/11' },
                    { id: 'education', title: installerStr('edEducation'), date: '2026/3/11' }
                ];
                return `
                    <h1>${installerStr('stepEditionTitle')}</h1>
                    <p class="installer-sub">${installerStr('stepEditionSub')}</p>
                    <div class="installer-cards grid" id="installer-edition-cards">
                        ${editions.map((e) => `
                            <div class="installer-card ${this.data.edition === e.id ? 'selected' : ''}" data-edition="${e.id}">
                                <div class="installer-card-check">&#10003;</div>
                                <div class="installer-card-body">
                                    <div class="installer-card-title">${e.title}</div>
                                    <div class="installer-card-meta">${e.date} · x64</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            },
            afterRender() {
                this.windowEl.querySelectorAll('[data-edition]').forEach((el) => {
                    el.addEventListener('click', () => {
                        this.data.edition = el.getAttribute('data-edition');
                        this.windowEl.querySelectorAll('[data-edition]').forEach((c) => c.classList.remove('selected'));
                        el.classList.add('selected');
                    });
                });
            }
        },

        /* 3 — 许可条款 */
        {
            aside() { return Installer._svgDoc(); },
            render() {
                return `
                    <h1>${installerStr('stepLicenseTitle')}</h1>
                    <p class="installer-sub">${installerStr('stepLicenseSub')}</p>
                    <div class="installer-license-card">
                        <h3>${installerStr('licenseTitle')}</h3>
                        <p>${installerStr('licenseBody1')}</p>
                        <p><strong>${installerStr('licenseBody2')}</strong></p>
                        <p><strong>${installerStr('licenseThanks')}</strong></p>
                    </div>
                    <label class="installer-checkbox">
                        <input type="checkbox" id="installer-license-check" ${this.data.acceptLicense ? 'checked' : ''}>
                        <span>${installerStr('agreeLicense')}</span>
                    </label>
                `;
            },
            canNext() { return this.data.acceptLicense; },
            afterRender() {
                const cb = this.windowEl.querySelector('#installer-license-check');
                const nextBtn = this.windowEl.querySelector('[data-action="next"]');
                if (!cb) return;
                cb.addEventListener('change', () => {
                    this.data.acceptLicense = cb.checked;
                    if (nextBtn) nextBtn.disabled = !cb.checked;
                });
            }
        },

        /* 4 — 安装位置 */
        {
            aside() { return Installer._svgDrive(); },
            render() {
                const disks = [
                    { id: 'disk0', name: installerStr('diskName'), desc: installerStr('diskDesc') }
                ];
                return `
                    <h1>${installerStr('stepDiskTitle')}</h1>
                    <p class="installer-sub">${installerStr('stepDiskSub')}</p>
                    <div class="installer-disk-toolbar">
                        <button class="installer-tool-btn">${installerStr('toolLoad')}</button>
                        <button class="installer-tool-btn">${installerStr('toolDelete')}</button>
                        <button class="installer-tool-btn">${installerStr('toolFormat')}</button>
                        <button class="installer-tool-btn">${installerStr('toolExtend')}</button>
                        <span class="installer-tool-sep"></span>
                        <button class="installer-tool-btn">···</button>
                    </div>
                    <div class="installer-disk-list" id="installer-disk-list">
                        ${disks.map((d) => `
                            <div class="installer-disk ${this.data.disk === d.id ? 'selected' : ''}" data-disk="${d.id}">
                                <div class="installer-disk-icon">${Installer._icoDrive()}</div>
                                <div class="installer-disk-body">
                                    <div class="installer-disk-name">${d.name}</div>
                                    <div class="installer-disk-desc">${d.desc}</div>
                                </div>
                                <div class="installer-disk-check">&#10003;</div>
                            </div>
                        `).join('')}
                    </div>
                `;
            },
            afterRender() {
                this.windowEl.querySelectorAll('[data-disk]').forEach((el) => {
                    el.addEventListener('click', () => {
                        this.data.disk = el.getAttribute('data-disk');
                        this.windowEl.querySelectorAll('[data-disk]').forEach((c) => c.classList.remove('selected'));
                        el.classList.add('selected');
                    });
                });
            }
        },

        /* 5 — ${installerStr('stepReadyTitle')} */
        {
            aside() { return Installer._svgCheck(); },
            render() {
                const editionName = {
                    pro: installerStr('edPro'), home: installerStr('edHome'),
                    enterprise: installerStr('edEnterprise'), education: installerStr('edEducation')
                }[this.data.edition] || 'RynoOS';
                const keep = this.data.mode === 'install' ? installerStr('keepData') : installerStr('wipeData');
                return `
                    <h1>${installerStr('stepReadyTitle')}</h1>
                    <p>${installerStr('readyNote')}</p>
                    <p>${installerStr('readySummary')}</p>
                    <div class="installer-summary">
                        <ul>
                            <li><span class="dot">&#10003;</span><span>${installerStr('readyInstall')} ${editionName}</span></li>
                            <li><span class="dot">&#10003;</span><span>${keep}</span></li>
                        </ul>
                    </div>
                    <a class="installer-link-inline">${installerStr('checkSpecs')}</a>
                `;
            },
            nextLabel: () => installerStr('install')
        },

        /* 6 — 安装中（由 _renderInstalling 处理） */
        /* 7 — 重新启动（由 _renderRestart 处理） */
    ],

    /* ----------------------------- 安装中 ----------------------------- */
    _renderInstalling() {
        this.windowEl.innerHTML = `
            <div class="installer-progress-view">
                <div class="installer-spinner"></div>
                <h2>${installerStr('installingTitle')}</h2>
                <p>${installerStr('installingBody')}</p>
                <div class="installer-progress-track"><div class="installer-progress-fill" id="installer-progress-fill"></div></div>
                <div class="installer-progress-status"><span class="clock">&#9201;</span><span id="installer-progress-text">${installerStr('copyFiles')}</span></div>
            </div>
        `;
        const fill = this.windowEl.querySelector('#installer-progress-fill');
        const text = this.windowEl.querySelector('#installer-progress-text');
        const stages = [
            { at: 18, label: installerStr('copyFiles') },
            { at: 46, label: installerStr('expandFiles') },
            { at: 72, label: installerStr('installFeatures') },
            { at: 92, label: installerStr('finishInstall') }
        ];
        let pct = 0;
        const tick = () => {
            pct += Math.random() * 4 + 1.5;
            if (pct >= 100) {
                pct = 100;
                fill.style.width = '100%';
                this.timer = setTimeout(() => { this.currentStep = 8; this._render(); }, 500);
                return;
            }
            fill.style.width = pct.toFixed(0) + '%';
            for (const s of stages) {
                if (pct >= s.at && text.textContent !== s.label) text.textContent = s.label;
            }
            this.timer = setTimeout(tick, 260);
        };
        this.timer = setTimeout(tick, 300);
    },

    /* ----------------------------- 重新启动 ----------------------------- */
    _renderRestart() {
        // 写入完成标记并持久化选择
        try {
            localStorage.setItem(this.STORAGE_KEY, '1');
            localStorage.setItem(this.EDITION_KEY, this.data.edition);
            localStorage.setItem(this.MODE_KEY, this.data.mode);
        } catch (_) { /* 忽略存储异常 */ }

        this.windowEl.innerHTML = '';
        this.element.insertAdjacentHTML('beforeend', `
            <div class="installer-restart" id="installer-restart-overlay">
                <div class="installer-restart-text">${installerStr('restart')}</div>
                <div class="installer-restart-line"></div>
            </div>
        `);
        this.timer = setTimeout(() => {
            this._clearTimer();
            const ov = document.getElementById('installer-restart-overlay');
            if (ov) ov.remove();
            const cb = this.onComplete;
            this.hide();
            if (typeof cb === 'function') cb();
        }, 1900);
    },

    /* ----------------------------- 完成 ----------------------------- */
    _finish() {
        try { localStorage.setItem(this.STORAGE_KEY, '1'); } catch (_) {}
        this._clearTimer();
        const cb = this.onComplete;
        this.hide();
        if (typeof cb === 'function') cb();
    },

    /* ----------------------------- 内联 SVG 插画 ----------------------------- */
    _svgWelcome() {
        return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs><linearGradient id="ig1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#2b6cff"/><stop offset="1" stop-color="#10c4ac"/>
            </linearGradient></defs>
            <circle cx="100" cy="100" r="62" fill="url(#ig1)" opacity="0.16"/>
            <circle cx="100" cy="100" r="44" fill="url(#ig1)"/>
            <path d="M82 100 l12 13 l26 -30" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
    },
    _svgLaptop() {
        return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="46" y="58" width="108" height="74" rx="9" fill="#1f2740"/>
            <rect x="54" y="66" width="92" height="58" rx="5" fill="#2b6cff"/>
            <rect x="30" y="138" width="140" height="12" rx="6" fill="#3a4566"/>
            <rect x="84" y="150" width="32" height="6" rx="3" fill="#2a3450"/>
            <circle cx="138" cy="60" r="20" fill="#10c4ac"/>
            <path d="M130 60 l6 7 l11 -13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
    },
    _svgDoc() {
        return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="58" y="44" width="84" height="112" rx="10" fill="#fff" stroke="#c9d2e6" stroke-width="3"/>
            <rect x="72" y="64" width="56" height="7" rx="3.5" fill="#2b6cff"/>
            <rect x="72" y="80" width="56" height="6" rx="3" fill="#c9d2e6"/>
            <rect x="72" y="94" width="40" height="6" rx="3" fill="#c9d2e6"/>
            <rect x="72" y="108" width="56" height="6" rx="3" fill="#c9d2e6"/>
            <rect x="72" y="122" width="30" height="6" rx="3" fill="#c9d2e6"/>
            <circle cx="138" cy="138" r="22" fill="#10c4ac"/>
            <path d="M130 138 l6 7 l11 -13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
    },
    _svgDrive() {
        return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="44" y="74" width="112" height="52" rx="9" fill="#5b6b85"/>
            <rect x="44" y="74" width="112" height="20" rx="9" fill="#8493ad"/>
            <circle cx="64" cy="100" r="5" fill="#dfe6f2"/>
            <rect x="80" y="95" width="56" height="8" rx="4" fill="#dfe6f2"/>
            <rect x="80" y="108" width="38" height="6" rx="3" fill="#b9c3d6"/>
            <circle cx="146" cy="60" r="18" fill="#2b6cff"/>
            <path d="M139 60 l5 6 l9 -11" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
    },
    _svgCheck() {
        return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="100" cy="100" r="58" fill="#2b6cff" opacity="0.14"/>
            <circle cx="100" cy="100" r="40" fill="#2b6cff"/>
            <path d="M84 100 l11 12 l22 -27" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
    },
    _icoDownload() {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/></svg>`;
    },
    _icoWrench() {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8 6.2 21l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.2-2.2 2.6-2.6z"/></svg>`;
    },
    _icoUpgrade() {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V7"/><path d="M7 12l5-5 5 5"/><path d="M5 21h14"/></svg>`;
    },
    _icoDrive() {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12 12h7"/></svg>`;
    }
};

window.Installer = Installer;
