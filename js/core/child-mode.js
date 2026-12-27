/**
 * ChildMode — RynoOS 儿童模式（家长控制 / 屏幕使用时间）
 *
 * 设计原则（隐私与合规）：
 * 1. 密码不落明文：家长密码只存“随机盐 + SHA-256 哈希”，系统永远无法还原原始密码。
 * 2. 全部数据本地存储（localStorage / State.settings），不上传任何服务器。
 * 3. 不收集姓名、生日等个人信息；儿童账号只是本地配置标识，不绑定身份信息。
 * 4. 本地重置机制：清除该设备的家长管控配置（只重置儿童模式，不清空 RynoOS），
 *    不做云端找回密码。
 *
 * 家长授权：儿童执行受限操作（安装应用等）时，需家长在场并输入家长密码确认。
 * 家长授权会话在浏览器当前会话（sessionStorage）中保留，避免同一会话内反复输入。
 */
const ChildMode = {
    // 配置存于 State.settings.childMode
    CONFIG_KEY: 'childMode',

    // 授权会话键（仅当前页面会话）
    SESSION_AUTH_KEY: 'rynoos.childMode.parentAuthorized',
    SESSION_AUTH_EXPIRES_KEY: 'rynoos.childMode.parentAuthExpires',

    // 家长密码：加盐 SHA-256 哈希
    async hashPassword(password, salt) {
        const encoder = new TextEncoder();
        const data = encoder.encode(`${salt}::${password}`);
        const digest = await crypto.subtle.digest('SHA-256', data);
        const bytes = Array.from(new Uint8Array(digest));
        return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
    },

    _randomSalt() {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    },

    // 获取当前儿童模式配置（永不返回明文密码）
    getConfig() {
        if (typeof State === 'undefined' || !State.settings) return null;
        return State.settings[this.CONFIG_KEY] || null;
    },

    // 是否已启用儿童模式
    isEnabled() {
        const cfg = this.getConfig();
        return !!(cfg && cfg.enabled === true && cfg.parent && cfg.parent.salt && cfg.parent.hash);
    },

    // 是否处于“等待家长设置”状态（OOBE 首次确认未成年人后、尚未设置家长密码）
    isPendingSetup() {
        const cfg = this.getConfig();
        return !!(cfg && cfg.enabled === true && !(cfg.parent && cfg.parent.salt && cfg.parent.hash));
    },

    // 创建/更新家长密码（只存盐+哈希）
    async setParentPassword(password) {
        const salt = this._randomSalt();
        const hash = await this.hashPassword(password, salt);
        const cfg = this.getConfig() || { enabled: true, createdAt: Date.now() };
        cfg.enabled = true;
        cfg.parent = { salt, hash, updatedAt: Date.now() };
        cfg.child = cfg.child || { id: 'child', createdAt: Date.now() };
        // 设置应用始终可开（家长管理入口）
        cfg.systemAllowedApps = cfg.systemAllowedApps || ['settings'];
        if (!cfg.systemAllowedApps.includes('settings')) cfg.systemAllowedApps.push('settings');
        if (typeof State !== 'undefined' && State.updateSettings) {
            State.updateSettings({ [this.CONFIG_KEY]: cfg });
        }
        this.clearAuthorization();
        return cfg;
    },

    // 校验家长密码
    async verifyParentPassword(password) {
        const cfg = this.getConfig();
        if (!cfg || !cfg.parent || !cfg.parent.salt || !cfg.parent.hash) return false;
        const hash = await this.hashPassword(password, cfg.parent.salt);
        return hash === cfg.parent.hash;
    },

    // 开启儿童模式（OOBE 中首次确认未成年人且家长在场，但尚未设置密码时调用）
    enablePending() {
        const cfg = this.getConfig();
        if (cfg && cfg.parent && cfg.parent.salt && cfg.parent.hash) return cfg;
        const next = cfg || { createdAt: Date.now() };
        next.enabled = true;
        next.child = next.child || { id: 'child', createdAt: Date.now() };
        next.systemAllowedApps = next.systemAllowedApps || ['settings'];
        if (!next.systemAllowedApps.includes('settings')) next.systemAllowedApps.push('settings');
        if (typeof State !== 'undefined' && State.updateSettings) {
            State.updateSettings({ [this.CONFIG_KEY]: next });
        }
        return next;
    },

    // 关闭儿童模式（清除家长管控配置 = 本地重置儿童模式）
    disableAndReset() {
        if (typeof State !== 'undefined' && State.updateSettings) {
            State.updateSettings({ [this.CONFIG_KEY]: { enabled: false, resetAt: Date.now() } });
        }
        this.clearAuthorization();
    },

    // 是否处于家长授权会话（同一页面会话内免重复输入）
    isParentAuthorized() {
        try {
            const expires = Number(sessionStorage.getItem(this.SESSION_AUTH_EXPIRES_KEY) || 0);
            if (expires && Date.now() > expires) {
                this.clearAuthorization();
                return false;
            }
            return sessionStorage.getItem(this.SESSION_AUTH_KEY) === '1';
        } catch (_) {
            return false;
        }
    },

    // 建立家长授权会话（默认 10 分钟）
    grantAuthorization(minutes = 10) {
        try {
            sessionStorage.setItem(this.SESSION_AUTH_KEY, '1');
            sessionStorage.setItem(this.SESSION_AUTH_EXPIRES_KEY, String(Date.now() + minutes * 60 * 1000));
        } catch (_) { /* ignore */ }
    },

    clearAuthorization() {
        try {
            sessionStorage.removeItem(this.SESSION_AUTH_KEY);
            sessionStorage.removeItem(this.SESSION_AUTH_EXPIRES_KEY);
        } catch (_) { /* ignore */ }
    },

    // 校验密码并（可选）建立授权会话；返回 Promise<boolean>
    async authenticate(password, grant = true) {
        const ok = await this.verifyParentPassword(password);
        if (ok && grant) this.grantAuthorization();
        return ok;
    },

    // 获取屏幕使用时间配置
    getScreenTime() {
        const cfg = this.getConfig();
        return (cfg && cfg.screenTime) ? cfg.screenTime : { limits: {}, alwaysAllowed: [] };
    },

    // 更新屏幕使用时间配置
    updateScreenTime(patch) {
        const cfg = this.getConfig();
        if (!cfg) return false;
        cfg.screenTime = { ...(cfg.screenTime || {}), ...patch };
        if (typeof State !== 'undefined' && State.updateSettings) {
            State.updateSettings({ [this.CONFIG_KEY]: cfg });
        }
        return true;
    },

    // 设置某个 App 的每日时长限制（分钟），remove 传 true 表示移除限制
    setAppLimit(appId, minutes, remove = false) {
        const st = this.getScreenTime();
        const limits = { ...(st.limits || {}) };
        if (remove) delete limits[appId];
        else limits[appId] = minutes;
        this.updateScreenTime({ limits });
    },

    // 设置始终允许列表
    setAlwaysAllowed(appIds) {
        this.updateScreenTime({ alwaysAllowed: Array.isArray(appIds) ? appIds : [] });
    },

    // 查询某 App 是否有时间限制（分钟）
    getAppLimitMinutes(appId) {
        const st = this.getScreenTime();
        return (st.limits && st.limits[appId]) ? Number(st.limits[appId]) : 0;
    },

    // 某 App 是否始终允许
    isAlwaysAllowed(appId) {
        const st = this.getScreenTime();
        return !!(st.alwaysAllowed && st.alwaysAllowed.includes(appId));
    },

    // 应用打开前检查：是否应被屏幕时间拦截
    // 返回 null = 放行；返回对象 = 拦截（含原因）
    checkAppAllowed(appId, { isSystemApp = false } = {}) {
        if (!this.isEnabled()) return null;
        // 设置应用始终可开（家长管理入口）
        if (appId === 'settings') return null;
        // 系统核心 App 始终允许
        if (isSystemApp) return null;
        // 始终允许列表
        if (this.isAlwaysAllowed(appId)) return null;
        // 有每日限制且已用尽
        const limitMin = this.getAppLimitMinutes(appId);
        if (limitMin > 0) {
            const used = this.getAppUsedMinutes(appId);
            if (used >= limitMin) {
                return { reason: 'limit', appId, limitMin, used };
            }
        }
        return null;
    },

    // 记录某 App 使用时长（供每日限额）
    recordAppUsage(appId, minutes = 1) {
        if (!this.isEnabled()) return;
        const cfg = this.getConfig();
        if (!cfg) return;
        const today = new Date().toISOString().slice(0, 10);
        const usage = cfg.usage || {};
        const day = usage[today] || {};
        day[appId] = (day[appId] || 0) + minutes;
        usage[today] = day;
        cfg.usage = usage;
        if (typeof State !== 'undefined' && State.updateSettings) {
            State.updateSettings({ [this.CONFIG_KEY]: cfg });
        }
    },

    getAppUsedMinutes(appId) {
        const cfg = this.getConfig();
        if (!cfg || !cfg.usage) return 0;
        const today = new Date().toISOString().slice(0, 10);
        return (cfg.usage[today] && cfg.usage[today][appId]) ? cfg.usage[today][appId] : 0;
    },

    // 隐私声明文案（多语言）
    privacyNotice() {
        const lang = (typeof I18n !== 'undefined' && I18n.currentLang) ? I18n.currentLang : 'zh';
        if (lang === 'en') {
            return 'RynoOS Child Mode: all parent accounts, password hashes and screen time settings are stored only on this device and are never uploaded to any server. No personal information such as name or date of birth is collected. This feature is enabled voluntarily by a guardian, and the guardian is responsible for keeping the password safe.';
        }
        const zh = 'RynoOS儿童模式：所有家长账号、密码哈希、屏幕时间设置仅保存在本机，不会上传任何服务器；不收集姓名、生日等个人信息；本功能由监护人自愿开启，监护人对密码保管负责。';
        if (lang === 'zh-TW' && typeof I18n !== 'undefined' && I18n.zhTw) {
            try { return I18n.zhTw(zh); } catch (_) { return zh; }
        }
        if (lang === 'th') {
            return 'โหมดเด็ก RynoOS: บัญชีผู้ปกครอง รหัสผ่านแฮช และการตั้งค่าเวลาหน้าจอทั้งหมดจะถูกเก็บไว้ในเครื่องนี้เท่านั้น ไม่มีการอัปโหลดไปยังเซิร์ฟเวอร์ใด ๆ ไม่มีการเก็บข้อมูลส่วนบุคคล เช่น ชื่อหรือวันเกิด คุณสมบัตินี้เปิดใช้งานโดยผู้ปกครองโดยสมัครใจ และผู้ปกครองเป็นผู้รับผิดชอบในการเก็บรหัสผ่าน';
        }
        if (lang === 'ja') {
            return 'RynoOS キッズモード：保護者アカウント、パスワードのハッシュ、スクリーンタイム設定はすべてこの端末にのみ保存され、サーバーにアップロードされることはありません。氏名・生年月日などの個人情報は収集しません。この機能は保護者が任意で有効にするものであり、パスワードの管理責任は保護者にあります。';
        }
        return zh;
    },

    // 本地重置提示文案（多语言）
    resetWarning() {
        const lang = (typeof I18n !== 'undefined' && I18n.currentLang) ? I18n.currentLang : 'zh';
        if (lang === 'en') return 'Resetting will clear all parental control rules. This resets Child Mode only, and will not erase RynoOS or your other data. This cannot be undone.';
        if (lang === 'zh-TW' && typeof I18n !== 'undefined' && I18n.zhTw) {
            try { return I18n.zhTw('重置会清除全部家长管控规则。仅重置儿童模式，不会清空 RynoOS 或其他数据。此操作不可撤销。'); } catch (_) { /* fallthrough */ }
        }
        if (lang === 'th') return 'การรีเซ็ตจะลบกฎการควบคุมโดยผู้ปกครองทั้งหมด การรีเซ็ตนี้จะรีเซ็ตโหมดเด็กเท่านั้น ไม่ได้ล้าง RynoOS หรือข้อมูลอื่น ๆ การดำเนินการนี้ไม่สามารถย้อนกลับได้';
        if (lang === 'ja') return 'リセットすると、すべての保護者による制限ルールが消去されます。これはキッズモードのみをリセットし、RynoOS やその他のデータは消去されません。この操作は元に戻せません。';
        return '重置会清除全部家长管控规则。仅重置儿童模式，不会清空 RynoOS 或其他数据。此操作不可撤销。';
    },

    // “请等待家长在场”提示（OOBE 用，多语言）
    waitForParentText() {
        const lang = (typeof I18n !== 'undefined' && I18n.currentLang) ? I18n.currentLang : 'zh';
        if (lang === 'en') return 'Please wait until a parent or guardian is present before continuing.';
        if (lang === 'zh-TW' && typeof I18n !== 'undefined' && I18n.zhTw) {
            try { return I18n.zhTw('请等待家长在场后再继续操作。'); } catch (_) { /* fallthrough */ }
        }
        if (lang === 'th') return 'โปรดรอให้ผู้ปกครองอยู่ใกล้ ๆ ก่อนดำเนินการต่อ';
        if (lang === 'ja') return '保護者がそばにいるまでお待ちください。続行するには保護者の立ち会いが必要です。';
        return '请等待家长在场后再继续操作。';
    },

    // “需要家长在旁边才可以继续”（运行时拦截，多语言）
    needParentText() {
        const lang = (typeof I18n !== 'undefined' && I18n.currentLang) ? I18n.currentLang : 'zh';
        if (lang === 'en') return 'A parent or guardian must be present to continue.';
        if (lang === 'zh-TW' && typeof I18n !== 'undefined' && I18n.zhTw) {
            try { return I18n.zhTw('需要家长在旁边才可以继续。'); } catch (_) { /* fallthrough */ }
        }
        if (lang === 'th') return 'ต้องมีผู้ปกครองอยู่ใกล้ ๆ เพื่อดำเนินการต่อ';
        if (lang === 'ja') return '続行するには保護者がそばにいる必要があります。';
        return '需要家长在旁边才可以继续。';
    },

    // 弹出家长在场确认 + 密码验证（供 App Shop 等受限操作调用）
    // 返回 Promise<boolean>：通过返回 true
    requestParentApproval({ title, message, context } = {}) {
        return new Promise((resolve) => {
            const lang = (typeof I18n !== 'undefined' && I18n.currentLang) ? I18n.currentLang : 'zh';
            const isEn = lang === 'en';
            const tt = (zh, en) => {
                if (isEn) return en;
                if (lang === 'zh-TW' && typeof I18n !== 'undefined' && I18n.zhTw) {
                    try { return I18n.zhTw(zh); } catch (_) { return zh; }
                }
                if (lang === 'th') return this._th(zh);
                if (lang === 'ja') return this._ja(zh);
                return zh;
            };
            const dlgTitle = title || tt('需要家长同意', 'Parental Approval Required');
            const dlgMessage = message || this.needParentText();

            if (typeof FluentUI === 'undefined' || !FluentUI || typeof FluentUI.Dialog !== 'function') {
                resolve(false);
                return;
            }

            // 第一步：询问家长是否在旁边
            FluentUI.Dialog({
                type: 'warning',
                title: dlgTitle,
                content: `<div style="font-size:13px;line-height:1.7;">${dlgMessage}</div>`,
                closeOnOverlay: false,
                buttons: [
                    { text: tt('家长不在', 'Parent not present'), variant: 'secondary', value: 'absent' },
                    { text: tt('家长在旁边', 'Parent is present'), variant: 'primary', value: 'present' }
                ],
                onClose: (result) => {
                    if (result !== 'present') {
                        resolve(false);
                        return;
                    }
                    // 第二步：输入家长密码
                    this._promptParentPassword(tt, dlgTitle).then(resolve);
                }
            });
        });
    },

    _th(zh) {
        const map = {
            '需要家长同意': 'ต้องได้รับความยินยอมจากผู้ปกครอง',
            '家长不在': 'ผู้ปกครองไม่อยู่',
            '家长在旁边': 'ผู้ปกครองอยู่ใกล้ ๆ',
            '请输入家长密码': 'กรอกรหัสผ่านผู้ปกครอง',
            '家长密码不正确': 'รหัสผ่านผู้ปกครองไม่ถูกต้อง',
            '取消': 'ยกเลิก',
            '确认': 'ยืนยัน',
            '验证家长身份': 'ยืนยันตัวตนผู้ปกครอง',
            '需要家长在旁边才可以继续。': 'ต้องมีผู้ปกครองอยู่ใกล้ ๆ เพื่อดำเนินการต่อ',
            '此操作需要家长同意。': 'การดำเนินการนี้ต้องได้รับความยินยอมจากผู้ปกครอง'
        };
        return map[zh] || zh;
    },

    _ja(zh) {
        const map = {
            '需要家长同意': '保護者の同意が必要です',
            '家长不在': '保護者は不在',
            '家长在旁边': '保護者がそばにいる',
            '请输入家长密码': '保護者のパスワードを入力してください',
            '家长密码不正确': '保護者のパスワードが正しくありません',
            '取消': 'キャンセル',
            '确认': '確認',
            '验证家长身份': '保護者の確認',
            '需要家长在旁边才可以继续。': '続行するには保護者がそばにいる必要があります。',
            '此操作需要家长同意。': 'この操作には保護者の同意が必要です。'
        };
        return map[zh] || zh;
    },

    _promptParentPassword(tt, dlgTitle) {
        return new Promise((resolve) => {
            if (typeof FluentUI === 'undefined' || !FluentUI || typeof FluentUI.InputDialog !== 'function') {
                resolve(false);
                return;
            }
            FluentUI.InputDialog({
                title: dlgTitle,
                placeholder: tt('请输入家长密码', 'Enter parent password'),
                inputType: 'password',
                confirmText: tt('确认', 'Confirm'),
                cancelText: tt('取消', 'Cancel'),
                validateFn: async (value) => {
                    const ok = await this.verifyParentPassword(String(value || ''));
                    return ok ? true : tt('家长密码不正确', 'Incorrect parent password');
                },
                onConfirm: (value) => {
                    this.authenticate(String(value || '')).then((ok) => resolve(ok));
                },
                onCancel: () => resolve(false)
            });
        });
    }
};

// 挂载到全局
if (typeof window !== 'undefined') {
    window.ChildMode = ChildMode;
}
