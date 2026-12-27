/**
 * Fingo AI 助手 - 核心逻辑
 */
const Fingo = {
    element: null,
    input: null,
    messagesEl: null,
    historyEl: null,
    contextMenuEl: null,
    _cardAnimTimer: null,
    _panelAnimTimer: null,
    isOpen: false,
    conversations: [],
    currentId: null,
    STORAGE_KEY: 'fluentos.fingo_history',
    COPY_ICON_STROKE: 'Theme/Icon/Symbol_icon/stroke/Copy.svg',
    COPY_ICON_FILL: 'Theme/Icon/Symbol_icon/fill/Copy.svg',
    _pendingAction: null, // { type: 'uninstall'|'repair', app, appName }
    _sessionApiKey: '',
    _pendingDecryptPromise: null,
    API_KEY_CRYPTO_VERSION: 1,
    PANEL_BASE_Z: 10200,

    init() {
        this.element = document.getElementById('fingo-panel');
        this.blurLayer = document.getElementById('fingo-blur-layer');
        this.input = document.getElementById('fingo-input');
        this.messagesEl = document.getElementById('fingo-messages');
        this.historyEl = document.getElementById('fingo-history');
        this.contentEl = this.element?.querySelector('.fingo-content');
        this._updateInputPlaceholder();
        State.on('languageChange', () => this._updateInputPlaceholder(), { key: 'Fingo.languageChange' });
        this._ensureContextMenu();
        this._loadConversations();
        if (!this.currentId) this.newConversation(true);
        this._updateEmptyState();
        this.bindEvents();
    },

    toggle() { this.isOpen ? this.hide('manual') : this.show(); },

    show() {
        this.isOpen = true;
        clearTimeout(this._panelAnimTimer);
        this._panelAnimTimer = null;
        this._updateInputPlaceholder();
        if (typeof StartMenu !== 'undefined') StartMenu.close();
        if (typeof ControlCenter !== 'undefined') ControlCenter.close();
        if (typeof NotificationCenter !== 'undefined') NotificationCenter.close();
        this.element.classList.remove('hidden', 'fingo-closing');
        this._ensurePanelForeground();
        if (this.blurLayer) this.blurLayer.classList.add('fingo-visible');
        const btn = document.getElementById('fingo-btn');
        if (btn) btn.classList.add('active');
        setTimeout(() => this.input.focus(), 300);
    },

    hide(reason = 'external') {
        if (!this.isOpen) return;
        this.isOpen = false;
        this._hideContextMenu();
        if (this.blurLayer) this.blurLayer.classList.remove('fingo-visible');
        const btn = document.getElementById('fingo-btn');
        if (btn) btn.classList.remove('active');

        if (State.settings.enableAnimation) {
            this.element.classList.add('fingo-closing');
            clearTimeout(this._panelAnimTimer);
            this._panelAnimTimer = setTimeout(() => {
                if (this.isOpen) return;
                this.element.classList.add('hidden');
                this.element.classList.remove('fingo-closing');
                this._panelAnimTimer = null;
            }, 200);
        } else {
            this.element.classList.add('hidden');
        }
    },

    _ensurePanelForeground() {
        if (!this.element) return;
        let topWindowZ = 0;

        if (typeof WindowManager !== 'undefined') {
            const counter = Number(WindowManager.zIndexCounter);
            if (Number.isFinite(counter)) topWindowZ = Math.max(topWindowZ, counter);
            if (Array.isArray(WindowManager.windows)) {
                WindowManager.windows.forEach((w) => {
                    if (!w || !w.element) return;
                    const z = Number.parseInt(w.element.style.zIndex, 10);
                    if (Number.isFinite(z)) topWindowZ = Math.max(topWindowZ, z);
                });
            }
        }

        const targetZ = Math.max(this.PANEL_BASE_Z, topWindowZ + 200);
        this.element.style.zIndex = String(targetZ);
    },

    bindEvents() {
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && this.input.value.trim()) {
                this.processInput(this.input.value.trim());
                this.input.value = '';
            }
        });
        this.element.addEventListener('contextmenu', (e) => {
            if (!this.isOpen) return;
            e.preventDefault();
            e.stopPropagation();
            this._showContextMenu(e.clientX, e.clientY);
        });
        document.addEventListener('click', (e) => {
            if (this.contextMenuEl && !this.contextMenuEl.classList.contains('hidden') && !this.contextMenuEl.contains(e.target)) {
                this._hideContextMenu();
            }
            if (this.isOpen && !this.element.contains(e.target) && !e.target.closest('#fingo-btn') && !e.target.closest('#fingo-context-menu')) {
                this.hide('outside-click');
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            if (this.contextMenuEl && !this.contextMenuEl.classList.contains('hidden')) {
                this._hideContextMenu();
                return;
            }
            if (this.isOpen) this.hide('manual');
        });
        // 工具栏按钮
        document.getElementById('fingo-new-chat')?.addEventListener('click', () => this.newConversation());
        document.getElementById('fingo-history-btn')?.addEventListener('click', () => this._toggleHistory());
        document.getElementById('fingo-clear-btn')?.addEventListener('click', () => this.clearAll());
    },

    _ensureContextMenu() {
        if (this.contextMenuEl || !document.body) return;

        const menu = document.createElement('div');
        menu.id = 'fingo-context-menu';
        menu.className = 'context-menu hidden';
        menu.addEventListener('contextmenu', (e) => e.preventDefault());
        menu.addEventListener('click', (e) => {
            const item = e.target.closest('.context-menu-item');
            if (!item) return;
            if (item.dataset.action === 'open-fingo-settings') {
                e.preventDefault();
                e.stopPropagation();
                this._hideContextMenu();
                this._executeAction('openSettings:fingo');
            }
        });

        document.body.appendChild(menu);
        this.contextMenuEl = menu;
        this._renderContextMenu();
    },

    _renderContextMenu() {
        if (!this.contextMenuEl) return;
        const label = this._t({zh:'打开Daola AI设置','zh-TW':'開啟Daola AI設定',en:'Open Daola AI Settings',th:'เปิดการตั้งค่า Daola AI',ja:'Daola AI 設定を開く'});
        this.contextMenuEl.innerHTML = `
            <div class="context-menu-item" data-action="open-fingo-settings">
                <img src="Theme/Icon/Symbol_icon/stroke/Settings.svg" alt="">
                <span>${label}</span>
            </div>
        `;
    },

    _showContextMenu(x, y) {
        this._ensureContextMenu();
        this._renderContextMenu();
        if (!this.contextMenuEl) return;

        this.contextMenuEl.style.visibility = 'hidden';
        this.contextMenuEl.classList.remove('hidden');

        const rect = this.contextMenuEl.getBoundingClientRect();
        const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
        const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
        const left = Math.min(Math.max(8, x), maxLeft);
        const top = Math.min(Math.max(8, y), maxTop);

        this.contextMenuEl.style.left = `${left}px`;
        this.contextMenuEl.style.top = `${top}px`;
        this.contextMenuEl.style.visibility = '';
    },

    _hideContextMenu() {
        if (!this.contextMenuEl) return;
        this.contextMenuEl.classList.add('hidden');
    },



    _updateEmptyState() {
        if (!this.contentEl) return;
        const conv = this.conversations.find(c => c.id === this.currentId);
        const empty = !conv || !conv.messages.length;
        this._setEmptyState(empty);
    },

    _expandCard() {
        if (!this.contentEl) return;
        this._setEmptyState(false);
    },

    _setEmptyState(empty) {
        if (!this.contentEl) return;
        const wasEmpty = this.contentEl.classList.contains('fingo-empty');
        if (wasEmpty === empty) return;

        clearTimeout(this._cardAnimTimer);
        this.contentEl.classList.remove('fingo-expanding', 'fingo-collapsing');
        this.contentEl.classList.toggle('fingo-empty', empty);

        const animClass = empty ? 'fingo-collapsing' : 'fingo-expanding';
        this.contentEl.classList.add(animClass);
        if (empty) this._setHistoryExpanded(false);

        this._cardAnimTimer = setTimeout(() => {
            this.contentEl?.classList.remove('fingo-expanding', 'fingo-collapsing');
        }, empty ? 360 : 520);
    },

    _setHistoryExpanded(expanded) {
        if (!this.historyEl) return;
        if (expanded) {
            this._renderHistoryList();
            requestAnimationFrame(() => this.historyEl?.classList.add('show'));
            return;
        }
        this.historyEl.classList.remove('show');
    },

    lang() {
        return (I18n && I18n.currentLang) || 'zh';
    },

    _isZhLang() {
        const l = this.lang();
        return l === 'zh' || l === 'zh-TW';
    },

    _t(map) {
        if (!map) return '';
        const l = this.lang();
        if (map[l] !== undefined && map[l] !== null) return map[l];
        if (map.en !== undefined && map.en !== null) return map.en;
        return map.zh || '';
    },

    _updateInputPlaceholder() {
        if (!this.input) return;
        this.input.placeholder = this._t({zh:'问你想问','zh-TW':'問你想問',en:'Ask me anything...',th:'ถามอะไรก็ได้',ja:'何でも聞いてね'});
    },

    getSessionApiKey() {
        return this._sessionApiKey || '';
    },

    getApiKeyStorageType() {
        if (State.settings.fingoApiStorageType) return State.settings.fingoApiStorageType;
        if (State.settings.fingoApiEncrypted && State.settings.fingoApiEncrypted.ciphertext) return 'permanent-encrypted';
        if ((State.settings.fingoApiKey || '').trim()) return 'permanent-plain';
        return 'none';
    },

    saveApiKeyTemporary(apiKey) {
        const clean = (apiKey || '').trim();
        if (!clean) {
            this.clearApiKey();
            return false;
        }
        this._sessionApiKey = clean;
        State.updateSettings({
            fingoApiKey: '',
            fingoApiEncrypted: null,
            fingoApiStorageType: 'session'
        });
        State.emit('fingoApiKeyReady', { storageType: 'session', decrypted: true });
        return true;
    },

    saveApiKeyPermanentPlain(apiKey) {
        // Security hardening: permanently storing API keys in plain text is disabled.
        throw new Error(this._t({zh:'出于安全原因，已禁用永久明文保存 API Key。','zh-TW':'出於安全原因，已停用永久明文儲存 API Key。',en:'Permanent plain-text API key storage is disabled for security reasons.',th:'ด้วยเหตุผลด้านความปลอดภัย ระบบได้ปิดการบันทึก API Key แบบข้อความธรรมดาถาวร',ja:'セキュリティ上の理由により、API Key の平文による恒久的な保存は無効になっています'}));
    },

    clearApiKey() {
        this._sessionApiKey = '';
        State.updateSettings({
            fingoApiKey: '',
            fingoApiEncrypted: null,
            fingoApiStorageType: 'none'
        });
        State.emit('fingoApiKeyReady', { storageType: 'none', decrypted: false });
    },

    _isWebCryptoAvailable() {
        return !!(window.crypto && window.crypto.subtle && window.TextEncoder && window.TextDecoder);
    },

    _bufferToBase64(buffer) {
        let binary = '';
        const bytes = new Uint8Array(buffer);
        for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
        return btoa(binary);
    },

    _base64ToBuffer(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return bytes.buffer;
    },

    async _deriveEncryptionKey(passphrase, salt, usage) {
        const material = await crypto.subtle.importKey(
            'raw',
            new TextEncoder().encode(passphrase),
            'PBKDF2',
            false,
            ['deriveKey']
        );
        return crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
            material,
            { name: 'AES-GCM', length: 256 },
            false,
            usage
        );
    },

    async _encryptApiKey(apiKey, passphrase) {
        if (!this._isWebCryptoAvailable()) throw new Error(this._t({zh:'当前浏览器不支持 WebCrypto。','zh-TW':'當前瀏覽器不支援 WebCrypto。',en:'WebCrypto is not available.',th:'เบราว์เซอร์นี้ไม่รองรับ WebCrypto',ja:'このブラウザは WebCrypto をサポートしていません'}));
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await this._deriveEncryptionKey(passphrase, salt, ['encrypt']);
        const encrypted = await crypto.subtle.encrypt(
            { name: 'AES-GCM', iv },
            key,
            new TextEncoder().encode(apiKey)
        );
        return {
            version: this.API_KEY_CRYPTO_VERSION,
            salt: this._bufferToBase64(salt.buffer),
            iv: this._bufferToBase64(iv.buffer),
            ciphertext: this._bufferToBase64(encrypted)
        };
    },

    async _decryptApiKey(payload, passphrase) {
        if (!payload || !payload.ciphertext || !payload.salt || !payload.iv) {
            throw new Error(this._t({zh:'加密数据无效。','zh-TW':'加密資料無效。',en:'Encrypted payload is invalid.',th:'ข้อมูลที่เข้ารหัสไม่ถูกต้อง',ja:'暗号化データが無効です'}));
        }
        if (!this._isWebCryptoAvailable()) throw new Error(this._t({zh:'当前浏览器不支持 WebCrypto。','zh-TW':'當前瀏覽器不支援 WebCrypto。',en:'WebCrypto is not available.',th:'เบราว์เซอร์นี้ไม่รองรับ WebCrypto',ja:'このブラウザは WebCrypto をサポートしていません'}));
        const salt = new Uint8Array(this._base64ToBuffer(payload.salt));
        const iv = new Uint8Array(this._base64ToBuffer(payload.iv));
        const data = this._base64ToBuffer(payload.ciphertext);
        const key = await this._deriveEncryptionKey(passphrase, salt, ['decrypt']);
        const decrypted = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv },
            key,
            data
        );
        return new TextDecoder().decode(decrypted);
    },

    async saveApiKeyPermanentEncrypted(apiKey, passphrase) {
        const clean = (apiKey || '').trim();
        if (!clean) {
            this.clearApiKey();
            return false;
        }
        if (!passphrase || passphrase.length < 8) {
            throw new Error(this._t({zh:'口令至少 8 位。','zh-TW':'口令至少 8 位。',en:'Passphrase must be at least 8 characters.',th:'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร',ja:'パスフレーズは8文字以上必要です'}));
        }
        const encrypted = await this._encryptApiKey(clean, passphrase);
        this._sessionApiKey = clean;
        State.updateSettings({
            fingoApiKey: '',
            fingoApiEncrypted: encrypted,
            fingoApiStorageType: 'permanent-encrypted'
        });
        State.emit('fingoApiKeyReady', { storageType: 'permanent-encrypted', decrypted: true });
        return true;
    },

    _promptDecryptPassphrase() {
        return new Promise((resolve) => {
            FluentUI.InputDialog({
                title: this._t({zh:'输入解密口令','zh-TW':'輸入解密口令',en:'Enter Passphrase',th:'ป้อนรหัสผ่านเพื่อถอดรหัส',ja:'復号パスフレーズを入力'}),
                placeholder: this._t({zh:'请输入用于解密 API Key 的口令','zh-TW':'請輸入用於解密 API Key 的口令',en:'Enter the passphrase for your API Key',th:'ป้อนรหัสผ่านสำหรับถอดรหัส API Key',ja:'API Key の復号に使うパスフレーズを入力してください'}),
                inputType: 'password',
                minLength: 1,
                confirmText: this._t({zh:'解密','zh-TW':'解密',en:'Decrypt',th:'ถอดรหัส',ja:'復号'}),
                cancelText: this._t({zh:'取消','zh-TW':'取消',en:'Cancel',th:'ยกเลิก',ja:'キャンセル'}),
                onConfirm: (val) => resolve((val || '').trim()),
                onCancel: () => resolve(null)
            });
        });
    },

    async getApiKeyForRequest() {
        const sessionKey = (this._sessionApiKey || '').trim();
        if (sessionKey) return sessionKey;

        // Legacy cleanup: plain-text permanent keys are no longer supported.
        if ((State.settings.fingoApiKey || '').trim()) {
            State.updateSettings({ fingoApiKey: '', fingoApiStorageType: 'none' });
        }

        const encryptedPayload = State.settings.fingoApiEncrypted;
        if (!encryptedPayload || !encryptedPayload.ciphertext) return null;

        if (this._pendingDecryptPromise) return this._pendingDecryptPromise;

        this._pendingDecryptPromise = (async () => {
            const passphrase = await this._promptDecryptPassphrase();
            if (!passphrase) return null;
            try {
                const decrypted = await this._decryptApiKey(encryptedPayload, passphrase);
                this._sessionApiKey = decrypted.trim();
                State.emit('fingoApiKeyReady', { storageType: 'permanent-encrypted', decrypted: true });
                return this._sessionApiKey;
            } catch (error) {
                if (typeof FluentUI !== 'undefined' && FluentUI.Toast) {
                    FluentUI.Toast({
                        title: 'Daola AI',
                        message: this._t({zh:'API Key 解密失败，请检查口令。','zh-TW':'API Key 解密失敗，請檢查口令。',en:'Failed to decrypt API Key.',th:'ไม่สามารถถอดรหัส API Key ได้ โปรดตรวจสอบรหัสผ่าน',ja:'API Key の復号に失敗しました。パスフレーズを確認してください'}),
                        type: 'error'
                    });
                }
                return null;
            }
        })().finally(() => {
            this._pendingDecryptPromise = null;
        });

        return this._pendingDecryptPromise;
    },

    _createMessageElement(text, type) {
        const safeText = typeof text === 'string' ? text : String(text ?? '');
        const div = document.createElement('div');
        div.className = `fingo-msg fingo-msg-${type}`;

        const textEl = document.createElement('div');
        textEl.className = 'fingo-msg-text';
        safeText.split('\n').forEach((line, i) => {
            if (i > 0) textEl.appendChild(document.createElement('br'));
            textEl.appendChild(document.createTextNode(line));
        });
        div.appendChild(textEl);

        if (type === 'bot') {
            div.classList.add('fingo-msg-copyable');
            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'fingo-copy-btn';
            const tip = this._t({zh:'复制内容','zh-TW':'複製內容',en:'Copy message',th:'คัดลอกข้อความ',ja:'コピー'});
            copyBtn.title = tip;
            copyBtn.setAttribute('aria-label', tip);

            const icon = document.createElement('img');
            icon.className = 'fingo-copy-icon';
            icon.src = this.COPY_ICON_STROKE;
            icon.alt = 'Copy';
            copyBtn.appendChild(icon);

            copyBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const copied = await this._copyToClipboard(safeText);
                clearTimeout(copyBtn._copyResetTimer);
                copyBtn.classList.remove('copied', 'copy-failed');
                void copyBtn.offsetWidth; // restart click animation
                copyBtn.classList.add(copied ? 'copied' : 'copy-failed');
                icon.src = copied ? this.COPY_ICON_FILL : this.COPY_ICON_STROKE;
                copyBtn._copyResetTimer = setTimeout(() => {
                    icon.src = this.COPY_ICON_STROKE;
                    copyBtn.classList.remove('copied', 'copy-failed');
                }, 750);
            });

            div.appendChild(copyBtn);
        }

        return div;
    },

    async _copyToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (_) {}
        }

        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (_) {
            ok = false;
        }
        ta.remove();
        return ok;
    },

    addMessage(text, type) {
        const div = this._createMessageElement(text, type);
        this.messagesEl.appendChild(div);
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
        // 保存到当前对话
        const conv = this.conversations.find(c => c.id === this.currentId);
        if (conv) {
            conv.messages.push({ text, type });
            this._saveConversations();
        }
        return div;
    },

    // --- 对话历史管理 ---
    _loadConversations() {
        const conversations = Storage.get(this.STORAGE_KEY, []);
        this.conversations = Array.isArray(conversations) ? conversations : [];
        if (this.conversations.length) {
            this.currentId = this.conversations[0].id;
            this._renderMessages(this.conversations[0].messages);
        }
    },

    _saveConversations() {
        Storage.set(this.STORAGE_KEY, this.conversations);
    },

    newConversation(silent) {
        const conv = { id: Date.now().toString(), messages: [], ts: Date.now() };
        this.conversations.unshift(conv);
        this.currentId = conv.id;
        if (!silent) {
            this.messagesEl.innerHTML = '';
            this._saveConversations();
            this._renderHistoryList();
            this._setHistoryExpanded(false);
        }
        this._updateEmptyState();
    },

    loadConversation(id) {
        const conv = this.conversations.find(c => c.id === id);
        if (!conv) return;
        this.currentId = id;
        this._renderMessages(conv.messages);
        this._updateEmptyState();
        this._setHistoryExpanded(false);
    },

    clearAll() {
        this.conversations = [];
        this.messagesEl.innerHTML = '';
        this.newConversation(true);
        this._saveConversations();
        this._renderHistoryList();
        this._setHistoryExpanded(false);
        this._updateEmptyState();
    },

    _toggleHistory() {
        if (!this.historyEl) return;
        this._setHistoryExpanded(!this.historyEl.classList.contains('show'));
    },

    _renderHistoryList() {
        if (!this.historyEl) return;
        this.historyEl.innerHTML = '';
        if (!this.conversations.length || (this.conversations.length === 1 && !this.conversations[0].messages.length)) {
            this.historyEl.innerHTML = `<div class="fingo-history-empty">${this._t({zh:'暂无历史记录','zh-TW':'暫無歷史記錄',en:'No history',th:'ไม่มีประวัติ',ja:'履歴はありません'})}</div>`;
            return;
        }
        this.conversations.forEach(c => {
            if (!c.messages.length) return;
            const item = document.createElement('div');
            item.className = 'fingo-history-item';
            const preview = c.messages[0]?.text || '';
            item.textContent = preview.length > 40 ? preview.slice(0, 40) + '…' : preview;
            item.addEventListener('click', () => this.loadConversation(c.id));
            this.historyEl.appendChild(item);
        });
    },

    _renderMessages(msgs) {
        this.messagesEl.innerHTML = '';
        (msgs || []).forEach(m => {
            const div = this._createMessageElement(m.text, m.type);
            this.messagesEl.appendChild(div);
        });
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    },

    _compactText(text) {
        return String(text || '')
            .toLowerCase()
            .replace(/[\s`~!@#$%^&*()\-_=+\[\]{}\\|;:'",.<>/?，。！？、；：“”‘’（）【】《》]/g, '');
    },

    _normalizeInputText(text) {
        let normalized = String(text || '').toLowerCase();
        normalized = normalized
            .replace(/[’]/g, '\'')
            .replace(/[“”]/g, '"')
            .replace(/\bi['’]?m\b/g, 'i am')
            .replace(/\bcan['’]?t\b/g, 'cant')
            .replace(/\bdon['’]?t\b/g, 'do not')
            .replace(/\bwon['’]?t\b/g, 'will not')
            .replace(/\bpls\b|\bplz\b/g, 'please')
            .replace(/\bthx\b|\bty\b/g, 'thanks')
            .replace(/\bwi[\s-]?fi\b/g, 'wifi')
            .replace(/\bfull\s*screen\b/g, 'fullscreen')
            .replace(/\bsign\s*out\b/g, 'logout')
            .replace(/\blog\s*out\b/g, 'logout')
            .replace(/\bfingo\s*ai\b/g, 'fingo ai')
            .replace(/fingoai/g, 'fingo ai')
            .replace(/全屏幕/g, '全屏')
            .replace(/网页全屏模式/g, '网页全屏');

        // Remove common filler words so intent words are easier to match.
        normalized = normalized
            .replace(/请问一下|请问|麻烦你|麻烦您|麻烦|请你|请|帮我把|帮我|帮忙把|帮忙|给我把|给我|把|一下下?|一下子?|可不可以|能不能|可以吗|行吗|好吗|好嘛|呢|吧|呀|啊|嘛|哦|呗|哈/g, ' ')
            .replace(/我想要|我想把|我想|我想让你|想要|我要|希望你|希望/g, ' ')
            .replace(/\bplease\b/g, ' ');

        normalized = normalized.replace(/\s+/g, ' ').trim();
        return normalized;
    },

    _escapeRegex(text) {
        return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    },

    _matchPhraseInText(text, phrase) {
        const kw = String(phrase || '').toLowerCase().trim();
        if (!kw) return false;
        if (/^[a-z0-9 ]+$/.test(kw)) {
            const pattern = this._escapeRegex(kw).replace(/\s+/g, '\\s+');
            return new RegExp(`(^|\\b)${pattern}(\\b|$)`, 'i').test(text);
        }
        return text.includes(kw);
    },

    _extractWordTokens(text) {
        const stopWords = new Set([
            'a', 'an', 'the', 'to', 'for', 'of', 'in', 'on', 'at', 'by', 'with',
            'is', 'are', 'be', 'please', 'me', 'my', 'your', 'now'
        ]);
        return String(text || '')
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .map(s => s.trim())
            .filter(Boolean)
            .filter(token => token.length > 1 && !stopWords.has(token));
    },

    _containsOrderedChars(text, pattern) {
        const src = String(text || '');
        const pat = String(pattern || '');
        if (!src || !pat) return false;
        let i = 0;
        for (const ch of src) {
            if (ch === pat[i]) i += 1;
            if (i >= pat.length) return true;
        }
        return false;
    },

    _matchLoosePhrase(normalizedText, compactText, phrase) {
        const kw = String(phrase || '').toLowerCase().trim();
        if (!kw) return false;

        if (/^[a-z0-9 ]+$/.test(kw) && kw.includes(' ')) {
            const kwTokens = this._extractWordTokens(kw);
            if (kwTokens.length >= 2) {
                const textTokens = new Set(this._extractWordTokens(normalizedText));
                if (kwTokens.every(token => textTokens.has(token))) return true;
            }
        }

        if (/[\u4e00-\u9fff]/.test(kw)) {
            const compactKw = this._compactText(kw);
            if (compactKw.length >= 4 && this._containsOrderedChars(compactText, compactKw)) {
                return true;
            }
        }

        return false;
    },

    _getKeywordVariants(keyword) {
        const base = String(keyword || '').toLowerCase().trim();
        if (!base) return [];

        if (!this._keywordVariantCache) this._keywordVariantCache = new Map();
        if (this._keywordVariantCache.has(base)) return this._keywordVariantCache.get(base);

        const variants = new Set([base]);
        const zhGroups = [
            ['调高', '提高', '增加', '升高', '调大', '大一点'],
            ['调低', '降低', '减少', '调小', '小一点'],
            ['音量', '声音', '系统音量', '音量大小'],
            ['亮度', '屏幕亮度'],
            ['音乐', '歌曲', '歌', '多媒体'],
            ['随机播放', '打乱播放', '洗牌播放'],
            ['下一首', '下一曲', '下首歌'],
            ['上一首', '上一曲', '上首歌'],
            ['列表循环', '歌单循环', '播放列表循环', '全部循环'],
            ['单曲循环', '循环当前歌曲', '重复当前歌曲'],
            ['开启', '打开', '启用', '开', '启动'],
            ['关闭', '关掉', '禁用', '停用', '关'],
            ['切换', '改成', '换成', '调整为', '设为'],
            ['进入', '打开', '前往', '跳转到'],
            ['模糊', '毛玻璃', '磨砂'],
            ['动画', '动效'],
            ['任务视图', '多任务视图', '任务切换', '任务管理视图'],
            ['分屏', '贴边布局', '窗口贴边', '贴边分屏'],
            ['控制中心', '快捷设置'],
            ['通知中心', '消息中心'],
            ['最小化', '缩小', '收起'],
            ['当前窗口', '前台窗口', '顶部窗口', '置顶窗口'],
            ['全屏', '网页全屏', '网页自动全屏', '自动全屏'],
            ['固定到任务栏', '固定任务栏', '任务栏固定'],
            ['从任务栏取消固定', '取消固定任务栏', '解除任务栏固定'],
            ['重置', '恢复默认', '还原'],
            ['主题和动效', '外观默认', '视觉效果'],
            ['壁纸', '桌面背景', '背景图', '墙纸'],
            ['重启', '重新启动', '重新开机'],
            ['关机', '关闭电脑', '关电脑'],
            ['锁屏', '锁定', '锁定屏幕'],
            ['卸载', '删除', '移除', '卸掉'],
            ['安装', '下载', '装上'],
            ['修复', '修一下', '修一修', '修好'],
            ['亮度', '屏幕亮度'],
            ['深色', '暗色', '黑暗', '夜间', '调暗'],
            ['浅色', '亮色', '日间', '白天', '调亮'],
            ['设置', '系统设置', '偏好设置']
        ];
        const enGroups = [
            ['turn up', 'increase', 'raise'],
            ['turn down', 'decrease', 'lower'],
            ['volume', 'sound', 'audio volume'],
            ['brightness', 'screen brightness'],
            ['play music', 'play songs', 'start music', 'resume music'],
            ['shuffle', 'random', 'shuffle play'],
            ['next song', 'next track', 'skip to next'],
            ['previous song', 'previous track', 'last song', 'last track'],
            ['repeat playlist', 'repeat all', 'loop playlist'],
            ['repeat one', 'single repeat', 'loop current track'],
            ['turn on', 'enable', 'open', 'start'],
            ['turn off', 'disable', 'close', 'stop'],
            ['switch to', 'change to', 'set to'],
            ['dark mode', 'dark theme'],
            ['light mode', 'light theme'],
            ['wifi', 'wi-fi', 'wireless'],
            ['bluetooth', 'bt'],
            ['wallpaper', 'background'],
            ['settings', 'setting', 'preferences'],
            ['fullscreen', 'full screen'],
            ['task view', 'multitask view', 'taskview'],
            ['snap windows', 'snap layout', 'window snapping'],
            ['control center', 'quick settings'],
            ['notification center', 'notifications'],
            ['minimize', 'shrink'],
            ['current window', 'top window', 'foreground window'],
            ['pin to taskbar', 'pin taskbar', 'taskbar pin'],
            ['unpin from taskbar', 'taskbar unpin'],
            ['reset', 'restore default'],
            ['theme and effects', 'appearance defaults']
        ];

        const applyGroups = (groups, maxRounds = 3) => {
            for (let round = 0; round < maxRounds; round++) {
                let changed = false;
                const snapshot = Array.from(variants);
                for (const phrase of snapshot) {
                    for (const group of groups) {
                        for (const token of group) {
                            if (!phrase.includes(token)) continue;
                            for (const alt of group) {
                                if (alt === token) continue;
                                const next = phrase.split(token).join(alt).trim();
                                if (!next || variants.has(next)) continue;
                                variants.add(next);
                                changed = true;
                            }
                        }
                    }
                }
                if (!changed) break;
            }
        };
        applyGroups(zhGroups, 2);
        applyGroups(enGroups, 2);

        const zhActionVerbs = ['开启', '打开', '启用', '开', '启动', '关闭', '关掉', '禁用', '停用', '关', '切换', '改成', '换成', '设为'];
        const zhSnapshot = Array.from(variants);
        for (const phrase of zhSnapshot) {
            for (const verb of zhActionVerbs) {
                if (phrase.startsWith(verb) && phrase.length > verb.length + 1) {
                    const obj = phrase.slice(verb.length).trim();
                    if (obj) variants.add(`${obj}${verb}`);
                }
            }
        }

        const enSnapshot = Array.from(variants);
        for (const phrase of enSnapshot) {
            const m = phrase.match(/^(turn on|turn off|enable|disable|open|close|start|stop|switch to|change to|set to)\s+(.+)$/);
            if (!m) continue;
            const verb = m[1];
            const obj = m[2].trim();
            if (!obj) continue;
            variants.add(`${obj} ${verb}`);
            if (verb === 'turn on' || verb === 'enable' || verb === 'open' || verb === 'start') variants.add(`${obj} on`);
            if (verb === 'turn off' || verb === 'disable' || verb === 'close' || verb === 'stop') variants.add(`${obj} off`);
        }

        const result = Array.from(variants).filter(Boolean).slice(0, 120);
        this._keywordVariantCache.set(base, result);
        return result;
    },

    _keywordMatched(lowerText, normalizedText, compactText, keyword) {
        const variants = this._getKeywordVariants(keyword);
        if (!variants.length) return false;

        for (const phrase of variants) {
            if (this._matchPhraseInText(lowerText, phrase)) return true;
            if (normalizedText && normalizedText !== lowerText && this._matchPhraseInText(normalizedText, phrase)) return true;
            const compactPhrase = this._compactText(phrase);
            if (compactPhrase && compactText.includes(compactPhrase)) return true;
            if (this._matchLoosePhrase(normalizedText, compactText, phrase)) return true;
        }
        return false;
    },

    _pickLocalizedText(payload) {
        if (typeof payload === 'string') return payload;
        if (Array.isArray(payload)) {
            if (!payload.length) return '';
            return payload[Math.floor(Math.random() * payload.length)] || '';
        }
        if (!payload || typeof payload !== 'object') return '';

        const lang = this.lang();
        const localized = payload[lang] ?? payload.en ?? payload.zh ?? '';
        if (Array.isArray(localized)) {
            if (!localized.length) return '';
            return localized[Math.floor(Math.random() * localized.length)] || '';
        }
        return typeof localized === 'string' ? localized : '';
    },

    _formatDynamicText(template) {
        if (typeof template !== 'string') return '';

        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const timeText = `${hh}:${mm}`;

        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const lang = this.lang();
        const isZhFmt = lang === 'zh' || lang === 'zh-TW';
        const dateText = isZhFmt
            ? `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
            : `${now.getFullYear()}-${month}-${day}`;

        const weekZh = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        const weekTw = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
        const weekEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const weekTh = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์'];
        const weekJa = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
        const weekdayText = lang === 'zh' ? weekZh[now.getDay()]
            : lang === 'zh-TW' ? weekTw[now.getDay()]
            : lang === 'en' ? weekEn[now.getDay()]
            : lang === 'th' ? weekTh[now.getDay()]
            : weekJa[now.getDay()];

        return template
            .replace(/\{time\}/g, timeText)
            .replace(/\{date\}/g, dateText)
            .replace(/\{weekday\}/g, weekdayText)
            .replace(/\{datetime\}/g, `${dateText} ${timeText}`);
    },

    _resolveResponse(payload) {
        return this._formatDynamicText(this._pickLocalizedText(payload));
    },

    _extractAppNameFromText(text, keywords, langOverride = null) {
        let content = String(text || '');
        const sortedKeywords = Array.isArray(keywords)
            ? [...keywords].sort((a, b) => String(b).length - String(a).length)
            : [];

        for (const kw of sortedKeywords) {
            const idx = content.toLowerCase().indexOf(String(kw).toLowerCase());
            if (idx >= 0) {
                content = `${content.slice(0, idx)} ${content.slice(idx + String(kw).length)}`;
                break;
            }
        }

        const app = content.replace(/[.,!?，。！？]/g, ' ').trim();
        const lang = langOverride === 'en' ? 'en' : (langOverride === 'zh' ? 'zh' : this.lang());
        return app || (this._t({zh:'应用','zh-TW':'應用',en:'app',th:'แอป',ja:'アプリ'}));
    },

    buildPreviewReply(rawText, options = {}) {
        const lang = options.lang === 'en' ? 'en' : (options.lang === 'zh' ? 'zh' : this.lang());
        const resolvePayload = (payload) => {
            if (!payload) return '';
            if (typeof payload === 'string') return this._formatDynamicText(payload);
            if (Array.isArray(payload)) {
                if (!payload.length) return '';
                return this._formatDynamicText(payload[Math.floor(Math.random() * payload.length)] || '');
            }
            if (typeof payload === 'object') {
                const localized = payload[lang] ?? payload.en ?? payload.zh ?? '';
                if (Array.isArray(localized)) {
                    if (!localized.length) return '';
                    return this._formatDynamicText(localized[Math.floor(Math.random() * localized.length)] || '');
                }
                if (typeof localized === 'string') return this._formatDynamicText(localized);
            }
            return '';
        };

        const text = String(rawText || '').trim();
        const fallbackText = options.fallbackText
            || resolvePayload(typeof FingoData !== 'undefined' ? FingoData.fallback : null)
            || (this._t({zh:'抱歉，我暂时没听懂。','zh-TW':'抱歉，我暫時沒聽懂。',en:'Sorry, I did not understand.',th:'ขอโทษ ฉันไม่เข้าใจในตอนนี้',ja:'すみません、よくわかりませんでした'}));
        if (!text) return fallbackText;

        const commands = (typeof FingoData !== 'undefined' && FingoData && FingoData.commands)
            ? FingoData.commands
            : null;
        if (!commands) return fallbackText;

        const blockedKeys = Array.isArray(options.blockedKeys) ? options.blockedKeys : [];
        const blockedText = options.blockedText
            || (this._t({zh:'这个功能需要进入系统后才能使用。','zh-TW':'這個功能需要進入系統後才能使用。',en:'This feature requires entering the system first.',th:'ฟังก์ชันนี้ต้องเข้าสู่ระบบก่อนใช้งาน',ja:'この機能はシステムに入ってから使用できます'}));
        const onAction = typeof options.onAction === 'function' ? options.onAction : null;

        const lower = text.toLowerCase();
        const normalized = this._normalizeInputText(lower);
        const compact = this._compactText(normalized);
        const specialKeys = ['shortcutsHelp', 'uninstall', 'install', 'repair', 'wallpaper'];
        // 屏蔽动作优先：install/uninstall/repair/wallpaper 等命中即返回专门提示，
        // 不让扩展库或模糊匹配绕过。
        for (const key of blockedKeys) {
            const bcmd = commands[key];
            if (!bcmd || !Array.isArray(bcmd.keywords)) continue;
            for (const kw of bcmd.keywords) {
                if (this._keywordMatched(lower, normalized, compact, kw)) return blockedText;
            }
        }

        // 用户自定义扩展库（Daola/Ai.txt）的精确问法优先于内置库的模糊匹配，
        // 这样用户在 Ai.txt 里明确定义的问题不会被内置库的单字误匹配抢走。
        // 注意：接了 API 的场景不会走到这里——调用方在 API 模式直接走 _callApi。
        try {
            if (typeof DaolaCustomQA !== 'undefined' && DaolaCustomQA && typeof DaolaCustomQA.query === 'function') {
                const custom = DaolaCustomQA.query(text, lang, true);
                if (custom) return custom;
            }
        } catch (_) { /* 扩展库不可用则继续走内置库 */ }

        const orderedKeys = [
            ...specialKeys.filter((key) => commands[key]),
            ...Object.keys(commands).filter((key) => !specialKeys.includes(key) && key !== 'openApp'),
            ...(commands.openApp ? ['openApp'] : [])
        ];

        for (const key of orderedKeys) {
            const cmd = commands[key];
            if (!cmd || !Array.isArray(cmd.keywords)) continue;

            let matched = false;
            for (const kw of cmd.keywords) {
                if (this._keywordMatched(lower, normalized, compact, kw)) {
                    matched = true;
                    break;
                }
            }
            if (!matched) continue;

            if (blockedKeys.includes(key)) {
                return blockedText;
            }

            if (onAction) {
                try {
                    onAction(cmd.action, { key, cmd, text });
                } catch (_) {
                    // Keep preview flow resilient.
                }
            }

            let reply = resolvePayload(cmd.response);
            if ((!reply || !reply.trim()) && key === 'openApp') {
                reply = resolvePayload(cmd.responseNotFound);
            }
            if (reply && reply.includes('{app}')) {
                const appName = this._extractAppNameFromText(text, cmd.keywords, lang);
                reply = reply.replace(/\{app\}/g, appName || (this._t({zh:'应用','zh-TW':'應用',en:'app',th:'แอป',ja:'アプリ'})));
            }
            return reply || fallbackText;
        }

        // 内置知识库未命中：查用户自定义扩展库（Daola/Ai.txt）。
        // 注意：接了 API 的场景不会走到这里——调用方在 API 模式直接走 _callApi。
        try {
            if (typeof DaolaCustomQA !== 'undefined' && DaolaCustomQA && typeof DaolaCustomQA.query === 'function') {
                const custom = DaolaCustomQA.query(text, lang);
                if (custom) return custom;
            }
        } catch (_) { /* 扩展库不可用则回落内置兜底 */ }

        return fallbackText;
    },

    async processInput(text) {
        this._expandCard();
        this.addMessage(text, 'user');

        // Handle pending confirmations first so they are not intercepted by custom API mode.
        if (this._pendingAction) {
            if (this._pendingAction.type === 'offerQuickStart') {
                const lower = text.toLowerCase();
                const isYes = FingoData.confirmYes.some(w => lower.includes(w));
                const isNo = FingoData.confirmNo.some(w => lower.includes(w));
                if (isYes || isNo) {
                    this._handleConfirmation(text);
                    return;
                }
                // Non yes/no input means user skipped the prompt; continue with normal intent parsing.
                this._pendingAction = null;
            } else {
                this._handleConfirmation(text);
                return;
            }
        }

        // Custom mode: use selected cloud API provider.
        if (State.settings.fingoCustomMode) {
            const apiKey = typeof this.getApiKeyForRequest === 'function'
                ? await this.getApiKeyForRequest()
                : null;
            if (!apiKey) {
                const msg = this._t({zh:'API 错误，请检查 API Key 是否正确。请先在 Daola AI 设置中填写有效 Key。','zh-TW':'API 錯誤，請檢查 API Key 是否正確。請先在 Daola AI 設定中填寫有效 Key。',en:'API error, please check your API Key. Set a valid key in Daola AI settings first.',th:'API ผิดพลาด โปรดตรวจสอบ API Key กรุณากรอก Key ที่ถูกต้องในการตั้งค่า Daola AI ก่อน',ja:'API エラーです。API Key を確認してください。先に Daola AI 設定で有効な Key を入力してください'});
                setTimeout(() => this.addMessage(msg, 'bot'), 260);
                return;
            }
            await this._callApi(text, apiKey);
            return;
        }

        // 处理待确认操作
        if (this._pendingAction) {
            if (this._pendingAction.type === 'offerQuickStart') {
                const lower = text.toLowerCase();
                const isYes = FingoData.confirmYes.some(w => lower.includes(w));
                const isNo = FingoData.confirmNo.some(w => lower.includes(w));
                if (isYes || isNo) {
                    this._handleConfirmation(text);
                    return;
                }
                this._pendingAction = null;
            } else {
                this._handleConfirmation(text);
                return;
            }
        }

        // 默认模式：关键词匹配（特殊命令优先）
        const lower = text.toLowerCase();
        const normalized = this._normalizeInputText(lower);
        const compact = this._compactText(normalized);
        const cmds = FingoData.commands;
        const specialKeys = ['shortcutsHelp', 'uninstall', 'install', 'repair', 'wallpaper'];
        for (const sk of specialKeys) {
            if (!cmds[sk]) continue;
            for (const kw of cmds[sk].keywords) {
                if (this._keywordMatched(lower, normalized, compact, kw)) {
                    this['_handle_' + sk](text, lower);
                    return;
                }
            }
        }

        // 用户自定义扩展库的精确问法优先于普通内置命令的模糊匹配。
        try {
            if (typeof DaolaCustomQA !== 'undefined' && DaolaCustomQA && typeof DaolaCustomQA.query === 'function') {
                const custom = DaolaCustomQA.query(text, this.lang(), true);
                if (custom) {
                    setTimeout(() => this.addMessage(custom, 'bot'), 400);
                    return;
                }
            }
        } catch (_) { /* 扩展库不可用则继续走内置库 */ }

        for (const key of Object.keys(cmds)) {
            if (specialKeys.includes(key) || key === 'openApp') continue;
            const cmd = cmds[key];
            for (const kw of cmd.keywords) {
                if (this._keywordMatched(lower, normalized, compact, kw)) {
                    const handler = this['_handle_' + key];
                    if (typeof handler === 'function') {
                        handler.call(this, text, lower);
                        return;
                    }
                    this._executeAction(cmd.action);
                    const botReply = this._resolveResponse(cmd.response);
                    if (botReply) {
                        setTimeout(() => this.addMessage(botReply, 'bot'), 400);
                    }
                    return;
                }
            }
        }
        if (cmds.openApp) {
            for (const kw of cmds.openApp.keywords) {
                if (this._keywordMatched(lower, normalized, compact, kw)) {
                    this._handle_openApp(text, lower);
                    return;
                }
            }
        }
        // 内置知识库未命中：先查用户自定义扩展库（Daola/Ai.txt），再回落内置兜底。
        let customReply = null;
        try {
            if (typeof DaolaCustomQA !== 'undefined' && DaolaCustomQA && typeof DaolaCustomQA.query === 'function') {
                customReply = DaolaCustomQA.query(text, this.lang());
            }
        } catch (_) { /* 扩展库不可用则忽略 */ }
        const fallbackText = customReply
            || this._resolveResponse(FingoData.fallback)
            || (this._t({zh:'抱歉，我暂时没听懂。','zh-TW':'抱歉，我暫時沒聽懂。',en:'Sorry, I did not understand.',th:'ขอโทษ ฉันไม่เข้าใจในตอนนี้',ja:'すみません、よくわかりませんでした'}));
        setTimeout(() => this.addMessage(fallbackText, 'bot'), 400);
    },

    // --- 快捷键汇总/开始菜单快捷键 ---
    '_handle_shortcutsHelp'() {
        const cmd = FingoData.commands.shortcutsHelp;
        if (!cmd) return;
        const botReply = this._resolveResponse(cmd.response);
        if (botReply) {
            setTimeout(() => this.addMessage(botReply, 'bot'), 400);
        }
    },

    // --- 查找应用（从用户输入中匹配） ---
    _findApp(lower) {
        for (const app of Desktop.apps) {
            const name = (Desktop.getAppName(app) || '').toLowerCase();
            if (name && lower.includes(name)) return app;
            if (lower.includes(app.id)) return app;
        }
        return null;
    },

    _isAppRunning(appId) {
        return typeof WindowManager !== 'undefined' && WindowManager.windows.some(w => w.appId === appId);
    },

    _forceCloseApp(appId) {
        if (typeof WindowManager === 'undefined') return;
        WindowManager.windows.filter(w => w.appId === appId).forEach(w => WindowManager.closeWindow(w.id));
    },

    _isGuideQuestion(text) {
        const normalized = this._normalizeInputText(String(text || '').toLowerCase());
        return /(怎么|如何|怎样|教程|步骤|能不能|可以吗|help|guide|how to|how do i|can i)/.test(normalized);
    },

    _isDocumentFullscreen() {
        return !!(
            document.fullscreenElement
            || document.webkitFullscreenElement
            || document.mozFullScreenElement
            || document.msFullscreenElement
        );
    },

    _enterDocumentFullscreen() {
        if (this._isDocumentFullscreen()) return;
        const root = document.documentElement;
        if (!root) return;
        const request =
            root.requestFullscreen
            || root.webkitRequestFullscreen
            || root.mozRequestFullScreen
            || root.msRequestFullscreen;
        if (typeof request !== 'function') return;
        try {
            const ret = request.call(root);
            if (ret && typeof ret.catch === 'function') {
                ret.catch(() => {});
            }
        } catch (_) {
            // Ignore fullscreen enter failures.
        }
    },

    _exitDocumentFullscreen() {
        if (!this._isDocumentFullscreen()) return;
        const exit =
            document.exitFullscreen
            || document.webkitExitFullscreen
            || document.mozCancelFullScreen
            || document.msExitFullscreen;
        if (typeof exit !== 'function') return;
        try {
            const ret = exit.call(document);
            if (ret && typeof ret.catch === 'function') {
                ret.catch(() => {});
            }
        } catch (_) {
            // Ignore fullscreen exit failures.
        }
    },

    // --- 确认流程 ---
    _handleConfirmation(text) {
        const lower = text.toLowerCase();
        const pa = this._pendingAction;
        const isYes = FingoData.confirmYes.some(w => lower.includes(w));
        const isNo = FingoData.confirmNo.some(w => lower.includes(w));
        if (!isYes && !isNo) {
            setTimeout(() => this.addMessage(this._t({zh:'请回答「是」或「否」','zh-TW':'請回答「是」或「否」',en:'Please answer "yes" or "no"',th:'โปรดตอบ "ใช่" หรือ "ไม่"',ja:'「はい」か「いいえ」で答えてください'}), 'bot'), 300);
            return;
        }

        if (pa && pa.type === 'offerQuickStart') {
            this._pendingAction = null;
            if (isYes) {
                setTimeout(() => this.addMessage(this._t({zh:'太好了，给你一份超快上手指南：\n1. 按 Alt 打开开始菜单\n2. 按 Alt+I 打开设置\n3. 按 Alt+W 打开任务视图\n4. 想固定应用到任务栏：在开始菜单中右键应用，选「固定到任务栏」\n\n你也可以直接问我：「怎么分屏」「怎么切换语言」「怎么安装应用」。','zh-TW':'太好了，給你一份超快上手指南：\n1. 按 Alt 打開開始功能表\n2. 按 Alt+I 開啟設定\n3. 按 Alt+W 開啟工作檢視\n4. 想釘選應用程式到工作列：在開始功能表中按右鍵應用程式，選擇「釘選到工作列」\n\n你也可以直接問我：「怎麼分割視窗」「怎麼切換語言」「怎麼安裝應用程式」。',en:'Great. Here is a quick-start guide:\n1. Press Alt to open Start Menu\n2. Press Alt+I to open Settings\n3. Press Alt+W to open Task View\n4. To pin an app: right-click it in Start Menu, then choose "Pin to taskbar"\n\nYou can also ask me directly: "how to snap windows", "how to change language", or "how to install apps".',th:'เยี่ยมเลย นี่คือคำแนะนำเริ่มต้นด่วน:\n1. กด Alt เพื่อเปิดเมนูเริ่ม\n2. กด Alt+I เพื่อเปิดการตั้งค่า\n3. กด Alt+W เพื่อเปิดมุมมองงาน\n4. ต้องการปักหมุดแอป: คลิกขวาที่แอปในเมนูเริ่ม แล้วเลือก "ปักหมุดที่ทาสก์บาร์"\n\nคุณสามารถถามฉันได้โดยตรง: "จัดหน้าต่างอย่างไร" "เปลี่ยนภาษาอย่างไร" หรือ "ติดตั้งแอปอย่างไร"',ja:'すばらしい！クイックスタートガイドです：\n1. Alt キーでスタートメニューを開く\n2. Alt+I で設定を開く\n3. Alt+W でタスクビューを開く\n4. アプリをタスクバーに固定：スタートメニューで右クリック →「タスクバーにピン留め」\n\n直接聞いてもいいですよ：「画面分割の方法」「言語の切り替え方」「アプリのインストール方法」'}), 'bot'), 300);
            } else {
                setTimeout(() => this.addMessage(this._t({zh:'好的，不打扰你啦。需要时随时说「新手教程」或「帮助」。','zh-TW':'好的，不打擾你啦。需要時隨時說「新手教學」或「說明」。',en:'No problem. Say "quick start" or "help" whenever you need it.',th:'ได้เลย ไม่รบกวนคุณแล้ว พูดว่า "เริ่มต้นด่วน" หรือ "ช่วยเหลือ" เมื่อใดก็ได้',ja:'わかりました。必要なときはいつでも「クイックスタート」または「ヘルプ」と言ってください'}), 'bot'), 300);
            }
            return;
        }

        this._pendingAction = null;
        if (isNo) {
            setTimeout(() => this.addMessage(this._t({zh:'好的，已取消操作 ✋','zh-TW':'好的，已取消操作 ✋',en:'OK, operation cancelled ✋',th:'ตกลง ยกเลิกการดำเนินการแล้ว ✋',ja:'わかりました、操作をキャンセルしました ✋'}), 'bot'), 300);
            return;
        }
        // 用户确认
        if (pa.type === 'disableAutoFullscreen') {
            State.updateSettings({ autoEnterFullscreen: false });
            this._exitDocumentFullscreen();
            setTimeout(() => this.addMessage(this._t({zh:'已关闭开机自动网页全屏。','zh-TW':'已關閉開機自動網頁全螢幕。',en:'Auto web fullscreen on boot is now disabled.',th:'ปิดการเปิดเต็มหน้าจออัตโนมัติเมื่อเริ่มระบบแล้ว',ja:'起動時の自動全画面表示をオフにしました'}), 'bot'), 300);
            return;
        }
        if (pa.type === 'installAndOpen') {
            this._doInstallAndOpen(pa.shopApp);
        } else {
            this._forceCloseApp(pa.app.id);
            setTimeout(() => {
                if (pa.type === 'uninstall') this._doUninstall(pa.app, pa.appName);
                else if (pa.type === 'repair') this._doRepair(pa.app, pa.appName);
            }, 350);
        }
    },

    // --- 打开应用 ---
    '_handle_openApp'(_text, lower) {
        const lang = this.lang();
        const cmd = FingoData.commands.openApp;
        // 1. 已安装的应用（Desktop.apps）
        const installed = this._findApp(lower);
        if (installed) {
            const name = Desktop.getAppName(installed);
            if (typeof SettingsApp !== 'undefined' && SettingsApp.isAppRepairing(installed.id)) {
                setTimeout(() => this.addMessage(
                    this._t({zh:`${name} 正在修复中，请等待修复完成后再打开。`,'zh-TW':`${name} 正在修復中，請等待修復完成後再開啟。`,en:`${name} is being repaired. Please wait until the repair is complete.`,th:`${name} กำลังถูกซ่อมแซม โปรดรอให้เสร็จก่อนเปิด`,ja:`${name} は修復中です。完了するまでお待ちください`}),
                    'bot'
                ), 300);
                return;
            }
            setTimeout(() => {
                WindowManager.openApp(installed.id);
                this._ensurePanelForeground();
            }, 400);
            setTimeout(() => this.addMessage(cmd.response[lang].replace('{app}', name), 'bot'), 400);
            return;
        }
        // 2. AppShop 中未安装的应用
        if (typeof AppShop !== 'undefined') {
            for (const sa of AppShop.apps) {
                if (lower.includes(sa.name.toLowerCase()) || lower.includes(sa.id)) {
                    this._pendingAction = { type: 'installAndOpen', shopApp: sa };
                    setTimeout(() => this.addMessage(cmd.responseAskInstall[lang].replace('{app}', sa.name), 'bot'), 400);
                    return;
                }
            }
        }
        // 3. 找不到
        setTimeout(() => this.addMessage(cmd.responseNotFound[lang], 'bot'), 400);
    },

    _doInstallAndOpen(shopApp) {
        const lang = this.lang();
        Desktop.apps.push({ id: shopApp.id, name: shopApp.name, icon: `Theme/Icon/App_icon/${shopApp.icon}`, isPWA: true, url: shopApp.url, openMode: shopApp.openMode });
        const installed = State.settings.installedApps || [];
        installed.push(shopApp.id);
        State.updateSettings({ installedApps: installed });
        Desktop.renderIcons();
        if (typeof StartMenu !== 'undefined') StartMenu.renderApps();
        if (typeof AppShop !== 'undefined' && AppShop.ensurePWARegistered) {
            AppShop.ensurePWARegistered(shopApp);
            const savedApps = AppShop.getInstalledApps();
            if (!savedApps.some(app => app.id === shopApp.id)) {
                savedApps.push({
                    id: shopApp.id,
                    name: shopApp.name,
                    icon: AppShop.getIconPath(shopApp.icon),
                    url: shopApp.url,
                    openMode: shopApp.openMode,
                    scriptLoaded: true,
                    installedAt: new Date().toISOString()
                });
                AppShop.saveInstalledApps(savedApps);
            }
        }
        setTimeout(() => {
            WindowManager.openApp(shopApp.id);
            this._ensurePanelForeground();
        }, 600);
        setTimeout(() => this.addMessage(this._t({zh:`${shopApp.name} 已安装并打开 ✅`,'zh-TW':`${shopApp.name} 已安裝並開啟 ✅`,en:`${shopApp.name} installed and opened ✅`,th:`ติดตั้งและเปิด ${shopApp.name} แล้ว ✅`,ja:`${shopApp.name} をインストールして開きました ✅`}), 'bot'), 400);
    },

    // --- 卸载 ---
    '_handle_uninstall'(text, lower) {
        const lang = this.lang();
        const app = this._findApp(lower);
        if (!app) {
            if (this._isGuideQuestion(text)) {
                setTimeout(() => this.addMessage(
                    this._t({zh:'如果你是问怎么卸载应用：\n1. 打开设置（Alt+I）→ 应用\n2. 找到目标 App 并点卸载\n3. 也可以直接对我说「卸载 + 应用名」','zh-TW':'如果你是在問怎麼解除安裝應用程式：\n1. 開啟設定（Alt+I）→ 應用程式\n2. 找到目標 App 並按一下解除安裝\n3. 也可以直接對我說「解除安裝 + 應用程式名稱」',en:'If you are asking how to uninstall an app:\n1. Open Settings (Alt+I) → Applications\n2. Find the target app and click uninstall\n3. Or tell me directly: "uninstall + app name"',th:'ถ้าคุณถามวิธีถอนการติดตั้งแอป:\n1. เปิดการตั้งค่า (Alt+I) → แอป\n2. หาแอปเป้าหมายแล้วคลิกถอนการติดตั้ง\n3. หรือบอกฉันโดยตรง: "ถอนการติดตั้ง + ชื่อแอป"',ja:'アプリのアンインストール方法についての質問でしたら：\n1. 設定（Alt+I）→ アプリを開く\n2. 対象アプリを見つけてアンインストールをクリック\n3. 直接「アンインストール + アプリ名」と言うこともできます'}),
                    'bot'
                ), 400);
                return;
            }
            setTimeout(() => this.addMessage(this._t({zh:'请告诉我你要卸载哪个应用，例如「卸载天气」','zh-TW':'請告訴我你要解除安裝哪個應用，例如「解除安裝天氣」',en:'Which app? e.g. "uninstall weather"',th:'บอกฉันว่าต้องการถอนการติดตั้งแอปไหน เช่น "ถอนการติดตั้งสภาพอากาศ"',ja:'どのアプリをアンインストールしますか？例：「天気をアンインストール」'}), 'bot'), 400);
            return;
        }
        const appName = Desktop.getAppName(app);
        if (FingoData.systemApps.includes(app.id)) {
            setTimeout(() => this.addMessage(FingoData.commands.uninstall.responseFail[lang].replace('{app}', appName), 'bot'), 400);
            return;
        }
        if (this._isAppRunning(app.id)) {
            this._pendingAction = { type: 'uninstall', app, appName };
            setTimeout(() => this.addMessage(this._t({zh:`${appName} 正在运行中，是否关闭并继续卸载？（是/否）`,'zh-TW':`${appName} 正在執行中，是否關閉並繼續卸載？（是/否）`,en:`${appName}is running. Close it and uninstall? (yes/no)`,th:`${appName} กำลังทำงานอยู่ ปิดและถอนการติดตั้งต่อไหม？（ใช่/ไม่）`,ja:`${appName} が実行中です。閉じてアンインストールを続けますか？（はい/いいえ）`}), 'bot'), 400);
            return;
        }
        this._doUninstall(app, appName);
    },

    _doUninstall(app, appName) {
        const lang = this.lang();
        // 从 installedApps 移除
        const installed = State.settings.installedApps || [];
        State.updateSettings({ installedApps: installed.filter(id => id !== app.id) });
        Desktop.apps = Desktop.apps.filter(a => a.id !== app.id);
        Desktop.renderIcons();
        if (typeof PWALoader !== 'undefined' && PWALoader.unregister) PWALoader.unregister(app.id);
        if (typeof Taskbar !== 'undefined') {
            const pinned = State.settings.pinnedApps || [];
            if (pinned.includes(app.id)) Taskbar.unpinApp(app.id);
            Taskbar.renderApps();
        }
        const startPinned = State.settings.startPinnedApps || [];
        if (startPinned.includes(app.id)) {
            State.updateSettings({ startPinnedApps: startPinned.filter(id => id !== app.id) });
        }
        if (typeof StartMenu !== 'undefined') StartMenu.renderApps();
        setTimeout(() => this.addMessage(FingoData.commands.uninstall.response[lang].replace('{app}', appName), 'bot'), 400);
    },

    // --- 安装 ---
    '_handle_install'(text, lower) {
        const lang = this.lang();
        if (typeof AppShop === 'undefined') {
            setTimeout(() => this.addMessage(this._t({zh:'App Shop 未加载','zh-TW':'App Shop 未載入',en:'App Shop not loaded',th:'App Shop ยังไม่โหลด',ja:'App Shop が読み込まれていません'}), 'bot'), 400);
            return;
        }
        // 在 AppShop 目录中查找
        let found = null;
        for (const shopApp of AppShop.apps) {
            if (lower.includes(shopApp.name.toLowerCase()) || lower.includes(shopApp.id)) { found = shopApp; break; }
        }
        if (!found) {
            if (this._isGuideQuestion(text)) {
                setTimeout(() => this.addMessage(
                    this._t({zh:'如果你是问怎么安装应用：\n1. 打开 App Shop\n2. 选择想安装的应用并点击安装\n3. 也可以直接对我说「安装 + 应用名」\n\n需要的话我也可以现在帮你打开 App Shop。','zh-TW':'如果你是在問怎麼安裝應用程式：\n1. 開啟 App Shop\n2. 選擇想要安裝的應用程式並按一下安裝\n3. 也可以直接對我說「安裝 + 應用程式名稱」\n\n需要的話我也可以現在幫你開啟 App Shop。',en:'If you are asking how to install apps:\n1. Open App Shop\n2. Select an app and click install\n3. Or tell me directly: "install + app name"\n\nI can also open App Shop for you now.',th:'ถ้าคุณถามวิธีติดตั้งแอป:\n1. เปิด App Shop\n2. เลือกแอปที่ต้องการแล้วคลิกติดตั้ง\n3. หรือบอกฉันโดยตรง: "ติดตั้ง + ชื่อแอป"\n\nถ้าต้องการ ฉันเปิด App Shop ให้คุณได้เลยตอนนี้',ja:'アプリのインストール方法についての質問でしたら：\n1. App Shop を開く\n2. インストールしたいアプリを選んでインストールをクリック\n3. 直接「インストール + アプリ名」と言うこともできます\n\n必要なら今すぐ App Shop を開くこともできます'}),
                    'bot'
                ), 400);
                return;
            }
            setTimeout(() => this.addMessage(this._t({zh:'⚠️ 该应用还未上架 App Shop，暂时无法安装。\n你可以打开 App Shop 浏览可用应用。','zh-TW':'⚠️ 該應用還未上架 App Shop，暫時無法安裝。\n你可以開啟 App Shop 瀏覽可用應用。',en:'⚠️ This app is not available in App Shop yet.\nOpen App Shop to browse available apps.',th:'⚠️ แอปนี้ยังไม่พร้อมใช้งานใน App Shop ตอนนี้ยังติดตั้งไม่ได้\nเปิด App Shop เพื่อดูแอปที่มีอยู่',ja:'⚠️ このアプリはまだ App Shop に掲載されていません。今はインストールできません。\nApp Shop を開いて利用可能なアプリを確認できます'}), 'bot'), 400);
            return;
        }
        // 检查是否已安装
        if (Desktop.apps.find(a => a.id === found.id)) {
            setTimeout(() => this.addMessage(this._t({zh:`${found.name}已经安装了 ✅`,'zh-TW':`${found.name}已經安裝了 ✅`,en:`${found.name}is already installed ✅`,th:`${found.name} ติดตั้งอยู่แล้ว ✅`,ja:`${found.name} はすでにインストールされています ✅`}), 'bot'), 400);
            return;
        }
        // 执行安装
        Desktop.apps.push({ id: found.id, name: found.name, icon: `Theme/Icon/App_icon/${found.icon}`, isPWA: true, url: found.url, openMode: found.openMode });
        const installed = State.settings.installedApps || [];
        installed.push(found.id);
        State.updateSettings({ installedApps: installed });
        Desktop.renderIcons();
        if (typeof StartMenu !== 'undefined') StartMenu.renderApps();
        if (typeof AppShop !== 'undefined' && AppShop.ensurePWARegistered) {
            AppShop.ensurePWARegistered(found);
            const savedApps = AppShop.getInstalledApps();
            if (!savedApps.some(app => app.id === found.id)) {
                savedApps.push({
                    id: found.id,
                    name: found.name,
                    icon: AppShop.getIconPath(found.icon),
                    url: found.url,
                    openMode: found.openMode,
                    scriptLoaded: true,
                    installedAt: new Date().toISOString()
                });
                AppShop.saveInstalledApps(savedApps);
            }
        }
        setTimeout(() => this.addMessage(this._t({zh:`${found.name} 安装成功 ✅`,'zh-TW':`${found.name} 安裝成功 ✅`,en:`${found.name}installed successfully ✅`,th:`ติดตั้ง ${found.name} สำเร็จ ✅`,ja:`${found.name} のインストールに成功しました ✅`}), 'bot'), 400);
    },

    // --- 修复 ---
    '_handle_repair'(_text, lower) {
        const lang = this.lang();
        const app = this._findApp(lower);
        if (!app) {
            setTimeout(() => this.addMessage(this._t({zh:'请告诉我你要修复哪个应用，例如「修复浏览器」','zh-TW':'請告訴我你要修復哪個應用，例如「修復瀏覽器」',en:'Which app? e.g. "repair browser"',th:'บอกฉันว่าต้องการซ่อมแซมแอปไหน เช่น "ซ่อมแซมเบราว์เซอร์"',ja:'どのアプリを修復しますか？例：「ブラウザを修復」'}), 'bot'), 400);
            return;
        }
        const appName = Desktop.getAppName(app);
        if (this._isAppRunning(app.id)) {
            this._pendingAction = { type: 'repair', app, appName };
            setTimeout(() => this.addMessage(this._t({zh:`${appName} 正在运行中，是否关闭并继续修复？（是/否）`,'zh-TW':`${appName} 正在執行中，是否關閉並繼續修復？（是/否）`,en:`${appName}is running. Close it and repair? (yes/no)`,th:`${appName} กำลังทำงานอยู่ ปิดและซ่อมแซมต่อไหม？（ใช่/ไม่）`,ja:`${appName} が実行中です。閉じて修復を続けますか？（はい/いいえ）`}), 'bot'), 400);
            return;
        }
        this._doRepair(app, appName);
    },

    _doRepair(app, appName) {
        const lang = this.lang();
        if (typeof SettingsApp !== 'undefined' && SettingsApp.repairApp) {
            SettingsApp.repairApp({ id: app.id, name: appName });
        }
        setTimeout(() => this.addMessage(FingoData.commands.repair.response[lang].replace('{app}', appName), 'bot'), 400);
    },

    // --- 壁纸 ---
    async '_handle_wallpaper'() {
        const lang = this.lang();
        setTimeout(() => this.addMessage(FingoData.commands.wallpaper.response[lang], 'bot'), 300);
        try {
            const res = await fetch('https://bing.biturl.top/?resolution=1920&format=json&index=0&mkt=zh-CN');
            const data = await res.json();
            if (data && data.url) {
                await State.setWallpaper('desktop', data.url, { sourceType: 'bing', sourceUrl: data.url });
                if (typeof Desktop !== 'undefined') await Desktop.updateWallpaper();
                setTimeout(() => this.addMessage(this._t({zh:'壁纸已更换 🖼️\n想要更多精彩壁纸？试试打开「照片」应用吧！','zh-TW':'桌布已更換 🖼️\n想要更多精彩桌布？試試開啟「照片」應用吧！',en:'Wallpaper changed 🖼️\nWant more? Try the Photos app!',th:'เปลี่ยนวอลเปเปอร์แล้ว 🖼️\nอยากได้วอลเปเปอร์เพิ่มไหม ลองเปิดแอป "รูปภาพ" สิ!',ja:'壁紙を変更しました 🖼️\nもっと壁紙を見たい？「写真」アプリを開いてみて！'}), 'bot'), 1200);
            } else { throw new Error('No URL'); }
        } catch (e) {
            setTimeout(() => this.addMessage(this._t({zh:'获取壁纸失败，请稍后再试 😥','zh-TW':'獲取桌布失敗，請稍後再試 😥',en:'Failed to fetch wallpaper, try again later 😥',th:'ไม่สามารถรับวอลเปเปอร์ได้ โปรดลองใหม่ในภายหลัง 😥',ja:'壁紙の取得に失敗しました。後でもう一度お試しください 😥'}), 'bot'), 1200);
        }
    },

    _extractPercentValue(text) {
        const raw = String(text || '').toLowerCase();
        const percentMatch = raw.match(/(?:百分之|percent|percentage|音量|声音|亮度|volume|sound|brightness|level|到|为|设为|调到|调成|set(?:\s+to)?|change(?:\s+to)?|make(?:\s+it)?|turn(?:\s+to)?)\s*(\d{1,3})(?:\s*%|\s*percent)?/i)
            || raw.match(/(\d{1,3})\s*(?:%|percent|音量|声音|亮度|volume|sound|brightness)?/i);
        if (percentMatch) {
            const value = Number(percentMatch[1]);
            if (Number.isFinite(value)) return Math.min(100, Math.max(0, Math.round(value)));
        }

        const zhDigits = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
        const parseZhNumber = (input) => {
            const s = String(input || '');
            if (!s) return null;
            if (s === '十') return 10;
            const tenIndex = s.indexOf('十');
            if (tenIndex >= 0) {
                const left = s.slice(0, tenIndex);
                const right = s.slice(tenIndex + 1);
                const tens = left ? zhDigits[left] : 1;
                const ones = right ? zhDigits[right] : 0;
                if (Number.isFinite(tens) && Number.isFinite(ones)) return tens * 10 + ones;
            }
            if (s.length === 1 && Number.isFinite(zhDigits[s])) return zhDigits[s];
            return null;
        };

        const zhMatch = raw.match(/(?:百分之|音量|声音|亮度|到|为|设为|调到|调成)\s*([零一二两三四五六七八九十]{1,3})/);
        if (zhMatch) {
            const value = parseZhNumber(zhMatch[1]);
            if (Number.isFinite(value)) return Math.min(100, Math.max(0, value));
        }
        return null;
    },

    _syncControlCenterSliders() {
        const volumeSlider = document.getElementById('volume-slider');
        const volumeValue = document.getElementById('volume-value');
        if (volumeSlider && volumeValue) {
            volumeSlider.value = State.settings.volume ?? 50;
            volumeValue.textContent = State.settings.volume ?? 50;
        }
        const brightnessSlider = document.getElementById('brightness-slider');
        const brightnessValue = document.getElementById('brightness-value');
        if (brightnessSlider && brightnessValue) {
            brightnessSlider.value = State.settings.brightness ?? 100;
            brightnessValue.textContent = State.settings.brightness ?? 100;
        }
        if (typeof ControlCenter !== 'undefined' && typeof ControlCenter.updateTiles === 'function') {
            try {
                ControlCenter.updateTiles();
            } catch (_) {
                // Control center UI may not be mounted while Fingo is running.
            }
        }
    },

    _setSystemVolume(value) {
        const next = Math.min(100, Math.max(0, Math.round(Number(value))));
        State.updateSettings({ volume: next });
        this._syncControlCenterSliders();
        return next;
    },

    _changeSystemVolume(delta) {
        const current = Number(State.settings.volume ?? 50);
        return this._setSystemVolume(current + delta);
    },

    _setSystemBrightness(value) {
        const next = Math.min(100, Math.max(20, Math.round(Number(value))));
        State.updateSettings({ brightness: next });
        this._syncControlCenterSliders();
        return next;
    },

    _changeSystemBrightness(delta) {
        const current = Number(State.settings.brightness ?? 100);
        return this._setSystemBrightness(current + delta);
    },

    _replyLater(message, delay = 300) {
        setTimeout(() => this.addMessage(message, 'bot'), delay);
    },

    _replyControlValue(kind, value) {
        const lang = this.lang();
        const label = kind === 'brightness'
            ? (this._t({zh:'亮度','zh-TW':'亮度',en:'Brightness',th:'ความสว่าง',ja:'明るさ'}))
            : (this._t({zh:'音量','zh-TW':'音量',en:'Volume',th:'ระดับเสียง',ja:'音量'}));
        this._replyLater(this._t({zh:`${label}已调到 ${value}%`,'zh-TW':`${label}已調到 ${value}%`,en:`${label} set to ${value}%`,th:`ปรับ${label}เป็น ${value}% แล้ว`,ja:`${label}を ${value}% に設定しました`}));
    },

    '_handle_volumeUp'() {
        this._replyControlValue('volume', this._changeSystemVolume(10));
    },

    '_handle_volumeDown'() {
        this._replyControlValue('volume', this._changeSystemVolume(-10));
    },

    '_handle_volumeSet'(text) {
        const value = this._extractPercentValue(text);
        if (value === null) {
            this._replyLater(this._t({zh:'请告诉我要把音量调到多少，比如“音量 50”。','zh-TW':'請告訴我要把音量調到多少，比如“音量 50”。',en:'Tell me the target volume, for example "volume 50".',th:'บอกฉันว่าต้องการปรับระดับเสียงเท่าไหร่ เช่น "ระดับเสียง 50"',ja:'音量をいくつに設定しますか？例：「音量 50」'}));
            return;
        }
        this._replyControlValue('volume', this._setSystemVolume(value));
    },

    '_handle_volumeMute'() {
        this._replyControlValue('volume', this._setSystemVolume(0));
    },

    '_handle_volumeUnmute'() {
        const lastMediaVolume = typeof MediaApp !== 'undefined' && MediaApp.lastNonZeroVolume
            ? Math.round(MediaApp.lastNonZeroVolume * 100)
            : 50;
        const value = Math.max(30, Number(State.settings.volume) || lastMediaVolume);
        this._replyControlValue('volume', this._setSystemVolume(value));
    },

    '_handle_brightnessUp'() {
        this._replyControlValue('brightness', this._changeSystemBrightness(10));
    },

    '_handle_brightnessDown'() {
        this._replyControlValue('brightness', this._changeSystemBrightness(-10));
    },

    '_handle_brightnessSet'(text) {
        const value = this._extractPercentValue(text);
        if (value === null) {
            this._replyLater(this._t({zh:'请告诉我要把亮度调到多少，比如“亮度 70”。','zh-TW':'請告訴我要把亮度調到多少，比如“亮度 70”。',en:'Tell me the target brightness, for example "brightness 70".',th:'บอกฉันว่าต้องการปรับความสว่างเท่าไหร่ เช่น "ความสว่าง 70"',ja:'明るさをいくつに設定しますか？例：「明るさ 70」'}));
            return;
        }
        this._replyControlValue('brightness', this._setSystemBrightness(value));
    },

    _ensureMediaReady(callback, attempt = 0) {
        if (typeof MediaApp === 'undefined') {
            callback(false);
            return;
        }
        if (!MediaApp.container && typeof WindowManager !== 'undefined') {
            WindowManager.openApp('media');
        }
        const ready = MediaApp.container && Array.isArray(MediaApp.library) && MediaApp.library.length > 0;
        if (ready) {
            callback(true);
            return;
        }
        if (attempt < 16) {
            setTimeout(() => this._ensureMediaReady(callback, attempt + 1), 160);
            return;
        }
        callback(false);
    },

    _replyMediaResult(action) {
        this._ensureMediaReady((ok) => {
            if (!ok) {
                this._replyLater(this._t({zh:'媒体库里还没有可播放的音乐，请先在多媒体 App 导入歌曲。','zh-TW':'媒體庫裡還沒有可播放的音樂，請先在多媒體 App 匯入歌曲。',en:'There is no playable music in the media library. Import songs in Multimedia first.',th:'ยังไม่มีเพลงในคลังสื่อ โปรดนำเข้าเพลงในแอปมัลติมีเดียก่อน',ja:'メディアライブラリに再生できる音楽がありません。先にマルチメディアアプリで曲をインポートしてください'}));
                return;
            }
            action();
        });
    },

    '_handle_mediaPlay'() {
        this._replyMediaResult(() => {
            MediaApp.isShuffle = false;
            MediaApp.togglePlay(true);
            this._replyLater(this._t({zh:'正在播放音乐。','zh-TW':'正在播放音樂。',en:'Playing music.',th:'กำลังเล่นเพลง',ja:'音楽を再生しています'}));
        });
    },

    '_handle_mediaShufflePlay'() {
        this._replyMediaResult(() => {
            MediaApp.isShuffle = true;
            MediaApp.playNext();
            this._replyLater(this._t({zh:'已开启随机播放。','zh-TW':'已開啟隨機播放。',en:'Shuffle play is on.',th:'เปิดการเล่นแบบสุ่มแล้ว',ja:'シャッフル再生をオンにしました'}));
        });
    },

    '_handle_mediaNext'() {
        this._replyMediaResult(() => {
            MediaApp.playNext();
            this._replyLater(this._t({zh:'正在播放下一首。','zh-TW':'正在播放下一首。',en:'Playing the next track.',th:'กำลังเล่นเพลงถัดไป',ja:'次の曲を再生しています'}));
        });
    },

    '_handle_mediaPrevious'() {
        this._replyMediaResult(() => {
            MediaApp.playPrevious();
            this._replyLater(this._t({zh:'正在播放上一首。','zh-TW':'正在播放上一首。',en:'Playing the previous track.',th:'กำลังเล่นเพลงก่อนหน้า',ja:'前の曲を再生しています'}));
        });
    },

    '_handle_mediaRepeatAll'() {
        this._replyMediaResult(() => {
            MediaApp.repeatMode = 'all';
            if (typeof MediaApp.render === 'function') MediaApp.render();
            this._replyLater(this._t({zh:'已开启列表循环播放。','zh-TW':'已開啟列表迴圈播放。',en:'Playlist repeat is on.',th:'เปิดการเล่นวนซ้ำรายการแล้ว',ja:'リストリピートをオンにしました'}));
        });
    },

    '_handle_mediaRepeatOneOff'() {
        this._replyMediaResult(() => {
            MediaApp.repeatMode = 'none';
            if (typeof MediaApp.render === 'function') MediaApp.render();
            this._replyLater(this._t({zh:'已退出单曲循环。','zh-TW':'已退出單曲迴圈。',en:'Single-track repeat is off.',th:'ปิดการเล่นวนซ้ำเพลงเดียวแล้ว',ja:'シングルリピートをオフにしました'}));
        });
    },

    '_handle_mediaRepeatOne'() {
        this._replyMediaResult(() => {
            MediaApp.repeatMode = 'one';
            if (typeof MediaApp.render === 'function') MediaApp.render();
            this._replyLater(this._t({zh:'已开启单曲循环。','zh-TW':'已開啟單曲迴圈。',en:'Single-track repeat is on.',th:'เปิดการเล่นวนซ้ำเพลงเดียวแล้ว',ja:'シングルリピートをオンにしました'}));
        });
    },

    '_handle_mediaRepeatOff'() {
        this._replyMediaResult(() => {
            MediaApp.repeatMode = 'none';
            if (typeof MediaApp.render === 'function') MediaApp.render();
            this._replyLater(this._t({zh:'已关闭循环播放。','zh-TW':'已關閉迴圈播放。',en:'Repeat is off.',th:'ปิดการเล่นวนซ้ำแล้ว',ja:'リピートをオフにしました'}));
        });
    },

    _executeAction(action) {
        if (action === 'none' || action === 'suggestCustom') return;
        const [type, value] = action.split(':');
        switch (type) {
            case 'offerQuickStart':
                this._pendingAction = { type: 'offerQuickStart' };
                break;
            case 'setTheme': State.updateSettings({ theme: value }); break;
            case 'setBlur': State.updateSettings({ enableBlur: value === 'true' }); break;
            case 'setAnimation': State.updateSettings({ enableAnimation: value === 'true' }); break;
            case 'setWindowBlur': State.updateSettings({ enableWindowBlur: value === 'true' }); break;
            case 'setFluentV2': State.updateSettings({ enableFluentV2: true }); break;
            case 'setAutoFullscreen':
                State.updateSettings({ autoEnterFullscreen: value === 'true' });
                if (value !== 'true') {
                    this._exitDocumentFullscreen();
                }
                break;
            case 'setDocumentFullscreen':
                if (value === 'true') this._enterDocumentFullscreen();
                else this._exitDocumentFullscreen();
                break;
            case 'resetAppearanceDefaults':
                State.updateSettings({
                    theme: 'light',
                    enableBlur: true,
                    enableAnimation: true,
                    enableWindowBlur: false,
                    enableFluentV2: true
                });
                break;
            case 'confirmAutoFullscreen':
                if (value === 'disable') {
                    this._pendingAction = { type: 'disableAutoFullscreen' };
                }
                break;
            case 'taskView':
                if (typeof TaskView !== 'undefined') {
                    if (value === 'open') {
                        if (!TaskView.isOpen) {
                            if (typeof TaskView.open === 'function') TaskView.open();
                            else if (typeof TaskView.toggle === 'function') TaskView.toggle();
                        }
                    } else if (value === 'close') {
                        if (TaskView.isOpen) {
                            if (typeof TaskView.close === 'function') TaskView.close();
                            else if (typeof TaskView.toggle === 'function') TaskView.toggle();
                        }
                    } else if (typeof TaskView.toggle === 'function') {
                        TaskView.toggle();
                    }
                }
                break;
            case 'panel':
                if (value === 'control' && typeof ControlCenter !== 'undefined') {
                    if (typeof ControlCenter.open === 'function') ControlCenter.open();
                    else if (typeof ControlCenter.toggle === 'function') ControlCenter.toggle();
                } else if (value === 'notification' && typeof NotificationCenter !== 'undefined') {
                    if (typeof NotificationCenter.open === 'function') NotificationCenter.open();
                    else if (typeof NotificationCenter.toggle === 'function') NotificationCenter.toggle();
                }
                break;
            case 'window':
                if (value === 'minimizeAll') {
                    if (typeof minimizeAllDesktopWindows === 'function') {
                        minimizeAllDesktopWindows();
                    } else if (typeof WindowManager !== 'undefined' && Array.isArray(WindowManager.windows) && typeof WindowManager.minimizeWindow === 'function') {
                        WindowManager.windows
                            .filter(w => w && !w.isMinimized && w.element && w.element.style.display !== 'none')
                            .sort((a, b) => (Number(b.element.style.zIndex) || 0) - (Number(a.element.style.zIndex) || 0))
                            .forEach((w) => WindowManager.minimizeWindow(w.id));
                    }
                } else if (value === 'minimizeTop') {
                    if (typeof minimizeTopDesktopWindow === 'function') {
                        minimizeTopDesktopWindow();
                    } else if (typeof WindowManager !== 'undefined' && Array.isArray(WindowManager.windows) && typeof WindowManager.minimizeWindow === 'function') {
                        const top = WindowManager.windows
                            .filter(w => w && !w.isMinimized && w.element && w.element.style.display !== 'none')
                            .sort((a, b) => (Number(b.element.style.zIndex) || 0) - (Number(a.element.style.zIndex) || 0))[0];
                        if (top) WindowManager.minimizeWindow(top.id);
                    }
                }
                break;
            case 'setBluetooth':
                State.updateSettings({ bluetoothEnabled: value === 'true' });
                if (typeof ControlCenter !== 'undefined') ControlCenter.updateTiles();
                break;
            case 'setWifi': {
                const wifiTile = document.getElementById('wifi-tile');
                if (wifiTile) {
                    wifiTile.dataset.active = value;
                    const sub = wifiTile.querySelector('.tile-subtitle');
                    if (sub) sub.textContent = value === 'true' ? t('control.wifi.connected') : t('control.wifi.disconnected');
                }
                break;
            }
            case 'brightness': {
                let b = State.settings.brightness || 100;
                b = value === 'up' ? Math.min(100, b + 10) : Math.max(20, b - 10);
                State.updateSettings({ brightness: b });
                this._syncControlCenterSliders();
                break;
            }
            case 'power':
                this.hide('manual');
                setTimeout(() => {
                    if (value === 'shutdown') State.shutdown();
                    else if (value === 'restart') State.restart();
                    else if (value === 'logout') State.logout();
                    else if (value === 'lock') State.lock();
                }, 600);
                break;
            case 'openApp':
                setTimeout(() => {
                    WindowManager.openApp(value);
                    this._ensurePanelForeground();
                }, 400);
                break;
            case 'openSettings':
                setTimeout(() => {
                    WindowManager.openApp('settings');
                    this._ensurePanelForeground();
                    setTimeout(() => {
                        if (typeof SettingsApp !== 'undefined') {
                            SettingsApp.currentPage = value;
                            SettingsApp.render();
                        }
                    }, 500);
                }, 400);
                break;
        }
    },

    _buildCustomApiPayload(text, options = {}) {
        const provider = options.provider || State.settings.fingoProvider || 'openai';
        const historyLimit = Number.isFinite(Number(options.historyLimit)) ? Math.max(0, Number(options.historyLimit)) : 10;
        const history = Array.isArray(options.history)
            ? options.history
                .map((m) => ({
                    role: m && m.role === 'assistant' ? 'assistant' : 'user',
                    content: String(m?.content ?? '').trim()
                }))
                .filter((m) => m.content)
                .slice(-historyLimit)
            : [];

        const systemPrompt = options.systemPrompt
            || 'You are Daola, a helpful assistant built into RynoOS. Reply concisely. If user asks about shortcuts, provide this mapping: Alt opens Start Menu; Alt+F Daola AI; Alt+I Settings; Alt+L lock screen; Alt+E Files; Alt+A Control Center; Ctrl+A select all files/icons in Desktop or Files; Alt+D minimize all windows; Alt+M minimize topmost window; Alt+W Task View. If user asks about fullscreen, ask whether to disable "Auto Web Fullscreen On Boot" and wait for yes/no confirmation. If user asks what languages you support, say you currently support Simplified Chinese, Traditional Chinese, English, Thai and Japanese. On greeting, proactively offer a quick-start guide and ask yes/no.';
        const userMessage = { role: 'user', content: String(text || '').trim() };
        const messages = [
            { role: 'system', content: systemPrompt },
            ...history,
            userMessage
        ];

        if (provider === 'siliconflow') {
            return {
                provider,
                url: 'https://api.siliconflow.cn/v1/chat/completions',
                body: {
                    model: 'deepseek-ai/DeepSeek-V3',
                    messages,
                    max_tokens: 1024
                }
            };
        }

        return {
            provider: 'openai',
            url: 'https://api.openai.com/v1/chat/completions',
            body: {
                model: 'gpt-4o-mini',
                messages,
                max_tokens: 1024
            }
        };
    },

    async requestCustomApiReply(text, apiKey, options = {}) {
        const input = String(text || '').trim();
        if (!input) return '';

        const token = String(apiKey || '').trim();
        const lang = options.lang || this.lang();
        if (!token) {
            throw new Error(this._t({zh:'API Key 未设置。','zh-TW':'API Key 未設定。',en:'API Key is not set.',th:'ยังไม่ได้ตั้งค่า API Key',ja:'API Key が設定されていません'}));
        }

        const { url, body } = this._buildCustomApiPayload(input, options);
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(body)
        });

        let data = null;
        try {
            data = await res.json();
        } catch (_) {
            data = null;
        }
        if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);

        const reply = data?.choices?.[0]?.message?.content;
        if (typeof reply === 'string' && reply.trim()) return reply.trim();
        return this._t({zh:'未收到回复。','zh-TW':'未收到回覆。',en:'No response.',th:'ไม่ได้รับการตอบกลับ',ja:'応答がありません'});
    },

    async _callApi(text, apiKey) {
        const provider = State.settings.fingoProvider || 'openai';
        const lang = this.lang();

        // 构建消息历史（最近10条）
        const conv = this.conversations.find(c => c.id === this.currentId);
        const msgs = (conv?.messages || []).slice(-10).map(m => ({
            role: m.type === 'user' ? 'user' : 'assistant',
            content: m.text
        }));
        msgs.push({ role: 'user', content: text });

        const sysMsg = {
            role: 'system',
            content: 'You are Daola, a helpful assistant built into RynoOS. Reply concisely. If user asks about shortcuts, provide this mapping: Alt opens Start Menu; Alt+F Daola AI; Alt+I Settings; Alt+L lock screen; Alt+E Files; Alt+A Control Center; Ctrl+A select all files/icons in Desktop or Files; Alt+D minimize all windows; Alt+M minimize topmost window; Alt+W Task View. If user asks about fullscreen, ask whether to disable "Auto Web Fullscreen On Boot" and wait for yes/no confirmation. If user asks what languages you support, say you currently support Simplified Chinese, Traditional Chinese, English, Thai and Japanese. On greeting, proactively offer a quick-start guide and ask yes/no.'
        };

        let url, body, headers;
        if (provider === 'siliconflow') {
            url = 'https://api.siliconflow.cn/v1/chat/completions';
            body = { model: 'deepseek-ai/DeepSeek-V3', messages: [sysMsg, ...msgs], max_tokens: 1024 };
        }else {
            url = 'https://api.openai.com/v1/chat/completions';
            body = { model: 'gpt-4o-mini', messages: [sysMsg, ...msgs], max_tokens: 1024 };
        }
        headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` };

        // 显示加载占位
        const loadingMsg = this.addMessage(this._t({zh:'思考中...','zh-TW':'思考中...',en:'Thinking...',th:'กำลังคิด...',ja:'考え中...'}), 'bot');

        const _updateReply = (txt) => {
            if (loadingMsg) {
                const textEl = loadingMsg.querySelector('.fingo-msg-text');
                if (textEl) {
                    textEl.textContent = '';
                    txt.split('\n').forEach((line, i) => {
                        if (i > 0) textEl.appendChild(document.createElement('br'));
                        textEl.appendChild(document.createTextNode(line));
                    });
                }
            }
            // 更新 localStorage 中保存的最后一条 bot 消息
            const c = this.conversations.find(x => x.id === this.currentId);
            if (c && c.messages.length) { c.messages[c.messages.length - 1].text = txt; this._saveConversations(); }
        };

        try {
            const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
            _updateReply(data.choices?.[0]?.message?.content || (this._t({zh:'未收到回复','zh-TW':'未收到回覆',en:'No response',th:'ไม่ได้รับการตอบกลับ',ja:'応答がありません'})));
        } catch (e) {
            _updateReply(this._t({zh:`API 错误，请检查 API Key 是否正确。\n(${e.message})`,'zh-TW':`API 錯誤，請檢查 API Key 是否正確。\n(${e.message})`,en:`API error, please check your API Key.\n(${e.message})`,th:`API ผิดพลาด โปรดตรวจสอบ API Key\n(${e.message})`,ja:`API エラーです。API Key を確認してください。\n(${e.message})`}));
        }
    }
};
