/**
 * 「问问Daola」任务栏液态玻璃条
 * 状态机：ask（输入 + 应用搜索）→ thinking（玻璃 orb 六点环）→ answer（玻璃条显示回答）。
 * 玻璃本体由 js/core/daola-glass.js 渲染（WebGL2 不可用时回退 CSS 玻璃）。
 * 回复链：优先 Bot API（若配置），否则本地词库（与 Daola App 同源）。
 */
(function () {
    'use strict';

    const DICT = {
        zh: {
            placeholder: '问问Daola或查找App', askPrefix: '问问Daola', hint: '点击继续提问',
            edit: '修改问题', app: 'App', fallback: '（本地词库没有找到答案，换个说法试试。）'
        },
        en: {
            placeholder: 'Ask Daola or find apps', askPrefix: 'Ask Daola', hint: 'Click to ask again',
            edit: 'Edit question', app: 'App', fallback: '(No local answer. Try another wording.)'
        },
        th: {
            placeholder: 'ถาม Daola หรือค้นหาแอป', askPrefix: 'ถาม Daola', hint: 'แตะเพื่อถามต่อ',
            edit: 'แก้ไขคำถาม', app: 'แอป', fallback: '(ไม่พบคำตอบในเครื่อง ลองใช้คำอื่น)'
        },
        ja: {
            placeholder: 'Daolaに聞く・アプリを検索', askPrefix: 'Daolaに聞く', hint: 'クリックでもう一度質問',
            edit: '質問を編集', app: 'アプリ', fallback: '（ローカル辞書に答えがありません）'
        },
        'zh-TW': {
            placeholder: '問問Daola或尋找App', askPrefix: '問問Daola', hint: '點擊繼續提問',
            edit: '修改問題', app: 'App', fallback: '（本地詞庫沒有找到答案，換個說法試試。）'
        },
        ms: {
            placeholder: 'Tanya Daola atau cari apl', askPrefix: 'Tanya Daola', hint: 'Klik untuk bertanya lagi',
            edit: 'Edit soalan', app: 'Apl', fallback: '(Tiada jawapan tempatan. Cuba ayat lain.)'
        }
    };

    const BAR_GAP_BOTTOM = 22;   // 玻璃条底边距任务栏顶部
    const TASKBAR_TOP = 54;      // 任务栏顶部距视口底部（bottom:6 + height:48）
    const ORB_THINK = 80;        // 思考态玻璃球直径（CSS px）
    // 玻璃条尺寸（CSS px）：跟 Win11 26H2 搜索框比例，窄而扁
    const BAR_ASK = { w: 400, h: 56 };     // 输入态
    const BAR_ANSWER = { w: 420, h: 96 };  // 回答态宽度 + 自适应高度下限
    const ANSWER_MIN_H = 56;               // 回答态最小高度
    const ANSWER_MAX_H = 340;              // 回答态最大高度（再长才内部滚动）

    const DaolaBar = {
        open: false,
        glass: null,
        _glassFailed: false,
        _built: false,
        _busy: false,
        _sel: 0,
        _results: [],
        history: [],
        lastQuestion: '',
        _answerH: BAR_ANSWER.h,

        lang() {
            let l = 'zh';
            try { l = (typeof State !== 'undefined' && State.settings?.language) || l; } catch (_) {}
            return DICT[l] ? l : 'zh';
        },
        L(key) {
            const d = DICT[this.lang()] || DICT.zh;
            return d[key] ?? DICT.zh[key] ?? key;
        },
        esc(v) {
            return String(v ?? '').replace(/[&<>"']/g, c => (
                { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
            ));
        },

        /* ------------------------------ 构建 ------------------------------ */
        _build() {
            if (this._built) return;
            const root = document.createElement('div');
            root.id = 'daola-glass-bar';
            root.setAttribute('data-mode', 'ask');
            root.innerHTML = `
                <canvas class="dgb-canvas"></canvas>
                <div class="dgb-fallback"></div>
                <div class="dgb-overlay">
                    <div class="dgb-ask">
                        <input class="dgb-input" type="text" spellcheck="false" />
                        <div class="dgb-caret"></div>
                    </div>
                    <div class="dgb-answer">
                        <div class="dgb-mem-banner" data-role="mem-banner"></div>
                        <div class="dgb-answer-user">
                            <span class="dgb-answer-user-text"></span>
                            <button class="dgb-edit-btn" type="button" title="修改问题" aria-label="修改问题">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                            </button>
                        </div>
                        <span class="dgb-answer-text"></span>
                        <small class="dgb-hint"></small>
                    </div>
                </div>
                <div class="dgb-trace"></div>
                <div class="dgb-results"></div>`;
            document.body.appendChild(root);

            this.root = root;
            this.canvas = root.querySelector('.dgb-canvas');
            this.fallbackEl = root.querySelector('.dgb-fallback');
            this.overlay = root.querySelector('.dgb-overlay');
            this.askEl = root.querySelector('.dgb-ask');
            this.input = root.querySelector('.dgb-input');
            this.answerEl = root.querySelector('.dgb-answer');
            this.answerUserText = root.querySelector('.dgb-answer-user-text');
            this.editBtn = root.querySelector('.dgb-edit-btn');
            this.answerText = root.querySelector('.dgb-answer-text');
            this.hintEl = root.querySelector('.dgb-hint');
            this.memBanner = root.querySelector('[data-role="mem-banner"]');
            this.traceEl = root.querySelector('.dgb-trace');
            this.resultsEl = root.querySelector('.dgb-results');

            // 六点环 CSS 回退（放进 fallback 圆内）
            const dots = document.createElement('div');
            dots.className = 'dgb-dots-css';
            for (let i = 0; i < 6; i++) {
                const d = document.createElement('i');
                d.style.setProperty('--i', String(i));
                dots.appendChild(d);
            }
            this.fallbackEl.appendChild(dots);

            this.input.addEventListener('input', () => this._onInput());
            this.input.addEventListener('keydown', (e) => this._onKey(e));
            this.input.addEventListener('focus', () => { if (this.root.getAttribute('data-mode') === 'ask') this.root.setAttribute('data-mode', 'ask'); });
            this.input.placeholder = this.L('placeholder');

            if (typeof State !== 'undefined' && State.on) {
                State.on('languageChange', () => {
                    this.input.placeholder = this.L('placeholder');
                    this.editBtn.title = this.L('edit');
                    this.editBtn.setAttribute('aria-label', this.L('edit'));
                    if (this.root.getAttribute('data-mode') === 'answer') this.hintEl.textContent = this.L('hint');
                    this._syncMemBanner();
                });
            }
            if (typeof DaolaMemory !== 'undefined' && DaolaMemory.on) {
                DaolaMemory.on(() => this._syncMemBanner());
            }
            this.editBtn.title = this.L('edit');
            this.editBtn.setAttribute('aria-label', this.L('edit'));

            // 铅笔按钮 → 把原问题填回输入框，可修改后重新提问
            this.editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (this.root.getAttribute('data-mode') === 'answer') this._editQuestion();
            });
            // 点击记忆状态条 → 打开 Daola-记忆管理
            this.memBanner.addEventListener('click', (e) => {
                e.stopPropagation();
                try { WindowManager.openApp('daola-memory'); } catch (_) {}
            });

            // 回答态点击其它区域 → 回到输入态（清空输入）
            this.answerEl.addEventListener('click', () => { if (this.root.getAttribute('data-mode') === 'answer') this._toAsk(true); });

            // 点击外部关闭
            document.addEventListener('click', (e) => {
                if (!this.open) return;
                if (this.root.contains(e.target)) return;
                const btn = document.getElementById('win-tb-daola-btn');
                if (btn && btn.contains(e.target)) return;
                this.close();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && this.open) { e.stopPropagation(); this.close(); }
            });
            window.addEventListener('resize', () => { if (this.open) this._syncOverlay(); }, { passive: true });

            this._built = true;
        },

        /* ------------------------------ 布局 ------------------------------ */
        /** 当前玻璃条尺寸（CSS px）：回答态高度按内容自适应 */
        _size() {
            const mode = this.root ? this.root.getAttribute('data-mode') : 'ask';
            if (mode === 'answer') return { w: BAR_ANSWER.w, h: this._answerH };
            return BAR_ASK;
        },

        _centerCss() {
            const lay = (typeof DaolaGlass !== 'undefined' && DaolaGlass.LAYOUT) || { margin: 16 };
            const mode = this.root ? this.root.getAttribute('data-mode') : 'ask';
            // 思考态是小圆球（80px），往上抬一点，别压到任务栏
            const lift = mode === 'thinking' ? 26 : 0;
            const curH = (mode === 'thinking' || !this.glass || !this.glass.sizeSpring)
                ? (mode === 'thinking' ? ORB_THINK : this._size().h)
                : this.glass.sizeSpring.value[1];
            const panelH = curH + lay.margin * 2;
            return [window.innerWidth / 2, window.innerHeight - TASKBAR_TOP - BAR_GAP_BOTTOM - panelH / 2 - lift];
        },

        _barRect() {
            const s = this._size();
            const now = (this.glass && this.glass.sizeSpring) ? this.glass.sizeSpring.value : null;
            const w = Math.min(now ? now[0] : s.w, Math.max(240, window.innerWidth - 48));
            const h = now ? now[1] : s.h;
            const c = this._centerCss();
            return { x: c[0] - w / 2, y: c[1] - h / 2, w, h };
        },

        _syncOverlay() {
            const r = this._barRect();
            this.overlay.style.left = r.x + 'px';
            this.overlay.style.top = r.y + 'px';
            this.overlay.style.width = r.w + 'px';
            this.overlay.style.height = r.h + 'px';
            // 结果面板：贴在玻璃条上方
            const rp = this.resultsEl.style;
            rp.left = r.x + 'px';
            rp.width = r.w + 'px';
            rp.bottom = (window.innerHeight - r.y + 12) + 'px';
            // 思考过程：贴在思考小球正上方
            const c = this._centerCss();
            const tp = this.traceEl.style;
            tp.left = Math.max(12, Math.min(c[0] - 170, window.innerWidth - 352)) + 'px';
            tp.width = '340px';
            tp.bottom = (window.innerHeight - (c[1] - ORB_THINK / 2) + 14) + 'px';

            // CSS 回退形状
            if (this.root.getAttribute('data-fallback') === '1') {
                const mode = this.root.getAttribute('data-mode');
                const fb = this.fallbackEl.style;
                if (mode === 'thinking') {
                    const c = this._centerCss();
                    const s = ORB_THINK;
                    fb.left = (c[0] - s / 2) + 'px';
                    fb.top = (c[1] - s / 2) + 'px';
                    fb.width = s + 'px';
                    fb.height = s + 'px';
                } else {
                    fb.left = r.x + 'px';
                    fb.top = r.y + 'px';
                    fb.width = r.w + 'px';
                    fb.height = r.h + 'px';
                }
            }
        },

        /** AI 回答最上方的常驻记忆状态条：正在保存记忆 → 记忆保存成功（刷新仍保留） */
        _syncMemBanner() {
            const el = this.memBanner;
            const M = (typeof DaolaMemory !== 'undefined') ? DaolaMemory : null;
            if (!el || !M) return;
            const text = M.bannerText();
            const st = M.status();
            el.textContent = text || '';
            el.dataset.state = st ? st.state : (M.enabled() ? 'idle' : 'off');
            el.classList.toggle('show', !!text);
            el.title = M.L('manage');
        },

        /** 思考小球上方显示记忆/思考过程 */
        _setTrace(text) {
            if (!this.traceEl) return;
            this.traceEl.textContent = String(text || '');
            this.traceEl.classList.toggle('show', this.open && this.root.getAttribute('data-mode') === 'thinking' && !!text);
        },

        /* ------------------------------ 生命周期 ------------------------------ */
        /** 逐帧同步 DOM 覆盖层到玻璃条（尺寸弹簧动画期间必须跟随） */
        _startSyncLoop() {
            if (this._syncRaf) return;
            const tick = () => {
                if (!this.open) { this._syncRaf = 0; return; }
                this._syncOverlay();
                this._syncRaf = requestAnimationFrame(tick);
            };
            this._syncRaf = requestAnimationFrame(tick);
        },
        _stopSyncLoop() {
            if (this._syncRaf) { cancelAnimationFrame(this._syncRaf); this._syncRaf = 0; }
        },

        async toggle() {
            if (this.open) { this.close(); return; }
            await this.openBar();
        },

        async openBar() {
            this._build();
            const glass = await this._ensureGlass();
            if (!glass) this.root.setAttribute('data-fallback', '1');
            else this.root.removeAttribute('data-fallback');

            this.open = true;
            this.root.classList.add('open');
            this._toAsk(false);
            this._syncOverlay();
            if (glass) { glass.resize(); glass.start(); }
            try { this.input.focus(); } catch (_) {}
            this._startSyncLoop();

            // 任务栏按钮：Win11 26H2 点击后的 3 点脉冲
            const btn = document.getElementById('win-tb-daola-btn');
            if (btn) {
                if (!btn.querySelector('.win-tb-daola-pulse')) {
                    const p = document.createElement('span');
                    p.className = 'win-tb-daola-pulse';
                    p.innerHTML = '<i></i><i></i><i></i>';
                    btn.appendChild(p);
                }
                btn.classList.add('pulsing');
            }
        },

        close() {
            if (!this._built) return;
            this.open = false;
            this._stopSyncLoop();
            this.root.classList.remove('open');
            this.root.setAttribute('data-mode', 'ask');
            this._setTrace('');
            this._hideResults();
            if (this.glass) { this.glass.setThinking(false); this.glass.setMode('bar'); this.glass.stop(); }
            this.input.value = '';
            this.askEl.classList.remove('has-text');
            const btn = document.getElementById('win-tb-daola-btn');
            if (btn) btn.classList.remove('pulsing');
        },

        async _ensureGlass() {
            if (this.glass) return this.glass;
            if (this._glassFailed) return null;
            if (typeof DaolaGlass === 'undefined' || !DaolaGlass.supported()) { this._glassFailed = true; return null; }
            try {
                this.glass = DaolaGlass.create(this.canvas, {
                    startBar: true,
                    centerCss: () => this._centerCss(),
                    ballWidth: ORB_THINK,
                    dialogWidth: BAR_ASK.w,
                    dialogHeight: BAR_ASK.h
                });
                await this.glass.init();
                try {
                    const url = (typeof State !== 'undefined' && State.resolveWallpaper) ? await State.resolveWallpaper('desktop') : null;
                    if (url && this.glass) this.glass.setBackground(url);
                } catch (_) {}
                return this.glass;
            } catch (_) {
                this._glassFailed = true;
                this.glass = null;
                return null;
            }
        },

        /* ------------------------------ 状态 ------------------------------ */
        _toAsk(focus) {
            this.root.setAttribute('data-mode', 'ask');
            this._setTrace('');
            if (this.glass) {
                this.glass.setThinking(false);
                this.glass.setMode('bar');
                this.glass.setBarSize(BAR_ASK.w, BAR_ASK.h);
            }
            this._syncOverlay();
            if (focus) { try { this.input.focus(); } catch (_) {} }
        },

        _toThinking() {
            this.root.setAttribute('data-mode', 'thinking');
            if (this.glass) {
                this.glass.setMode('orb');
                this.glass.setThinking(true);
            }
            this._hideResults();
            this._syncOverlay();
        },

        _toAnswer(text, question) {
            this.lastQuestion = question || this.lastQuestion || '';
            this.answerUserText.textContent = this.lastQuestion;
            this.answerText.textContent = text;
            this.hintEl.textContent = this.L('hint');
            this.root.setAttribute('data-mode', 'answer');
            this._setTrace('');
            this._syncMemBanner();
            // 回答态没有输入框：必须让隐藏 input 失焦，否则直接打字会悄悄触发搜索
            try { this.input.blur(); } catch (_) {}
            this._hideResults();

            // 按回答态宽度测量自然内容高度，自适应长度但设上限（超过才内部滚动）
            const w = Math.min(BAR_ANSWER.w, Math.max(240, window.innerWidth - 48));
            this.overlay.style.width = w + 'px';
            const prevMax = this.answerEl.style.maxHeight;
            this.answerEl.style.maxHeight = 'none';
            const natural = Math.ceil(this.answerEl.scrollHeight) + 4;
            this.answerEl.style.maxHeight = prevMax;
            this._answerH = Math.max(ANSWER_MIN_H, Math.min(ANSWER_MAX_H, natural));

            if (this.glass) {
                this.glass.setThinking(false);
                this.glass.setMode('bar');
                this.glass.setBarSize(BAR_ANSWER.w, this._answerH);
            }
            this._syncOverlay();
        },

        /** 点击铅笔：把用户原问题填回输入框，修改后可重新提问 */
        _editQuestion() {
            const q = this.lastQuestion || '';
            this._toAsk(true);
            this.input.value = q;
            this.askEl.classList.toggle('has-text', q.length > 0);
            this._onInput();
            try { this.input.focus(); this.input.select(); } catch (_) {}
        },

        /* ------------------------------ 搜索 + 提问 ------------------------------ */
        _onInput() {
            if (this.root.getAttribute('data-mode') !== 'ask') return;
            const q = this.input.value.trim();
            this.askEl.classList.toggle('has-text', q.length > 0);
            if (!q) { this._hideResults(); return; }
            this._renderResults(q);
        },

        _renderResults(q) {
            const ql = q.toLowerCase();
            const apps = (typeof Desktop !== 'undefined' && Array.isArray(Desktop.apps)) ? Desktop.apps : [];
            const nameOf = (a) => (typeof Desktop !== 'undefined' && Desktop.getAppName) ? Desktop.getAppName(a) : (a.name || a.id);
            const matched = apps.filter(a => nameOf(a).toLowerCase().includes(ql) || String(a.id).toLowerCase().includes(ql)).slice(0, 6);

            const rows = [];
            rows.push({ type: 'ask' });
            matched.forEach(a => rows.push({ type: 'app', app: a, name: nameOf(a) }));
            this._results = rows;
            this._sel = 0;

            this.resultsEl.innerHTML = rows.map((r, i) => {
                if (r.type === 'ask') {
                    return `<button class="dgb-result${i === this._sel ? ' sel' : ''}" data-i="${i}">
                        <img src="Theme/Icon/App_icon/daola.svg" alt="">
                        <span>${this.esc(this.L('askPrefix'))}：${this.esc(q.length > 18 ? q.slice(0, 18) + '…' : q)}</span>
                        <small>${this.esc(this.L('askPrefix'))}</small>
                    </button>`;
                }
                return `<button class="dgb-result${i === this._sel ? ' sel' : ''}" data-i="${i}">
                    <img src="${this.esc(r.app.icon || 'Theme/Icon/App_icon/created_app.png')}" alt="" onerror="this.src='Theme/Icon/App_icon/created_app.png'">
                    <span>${this.esc(r.name)}</span>
                    <small>${this.esc(this.L('app'))}</small>
                </button>`;
            }).join('');

            this.resultsEl.querySelectorAll('.dgb-result').forEach(b => {
                b.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this._runRow(Number(b.dataset.i));
                });
            });
            this.resultsEl.classList.add('show');
            this._syncOverlay();
        },

        _hideResults() {
            this._results = [];
            if (this.resultsEl) { this.resultsEl.classList.remove('show'); this.resultsEl.innerHTML = ''; }
        },

        _moveSel(delta) {
            if (!this._results.length) return;
            this._sel = (this._sel + delta + this._results.length) % this._results.length;
            this.resultsEl.querySelectorAll('.dgb-result').forEach(b => {
                b.classList.toggle('sel', Number(b.dataset.i) === this._sel);
            });
        },

        _runRow(i) {
            const row = this._results[i];
            if (!row) return;
            if (row.type === 'app') {
                if (typeof WindowManager !== 'undefined' && WindowManager.openApp) WindowManager.openApp(row.app.id);
                this.close();
                return;
            }
            const q = this.input.value.trim();
            if (q) this._ask(q);
        },

        _onKey(e) {
            if (this.root.getAttribute('data-mode') !== 'ask') return;
            if (e.key === 'Enter') {
                e.preventDefault();
                const q = this.input.value.trim();
                if (!q) return;
                // 键盘选中了应用行 → 打开；否则：整名命中 App 直接打开，不然是提问
                if (this._results.length && this._sel > 0) { this._runRow(this._sel); return; }
                const hit = this._results.find(r => r.type === 'app' && r.name.toLowerCase() === q.toLowerCase());
                if (hit) {
                    if (typeof WindowManager !== 'undefined' && WindowManager.openApp) WindowManager.openApp(hit.app.id);
                    this.close();
                    return;
                }
                this._ask(q);
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                this._moveSel(1);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                this._moveSel(-1);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.close();
            }
        },

        async _ask(text) {
            if (this._busy) return;
            this._busy = true;
            this.input.value = '';
            this.askEl.classList.remove('has-text');
            this._toThinking();

            const t0 = Date.now();
            let reply = null;
            const M = (typeof DaolaMemory !== 'undefined') ? DaolaMemory : null;
            const trace = M ? M.beginTrace() : [];
            const syncTrace = () => this._setTrace(trace.map(x => x.text).join('\n'));
            if (M) { M.readTrace(trace); syncTrace(); }
            const traceTimer = setInterval(syncTrace, 180);

            try {
                // 与 Daola AI App 共享本机会话上下文（纯本地，不联网）
                const shared = (typeof DaolaLocalChat !== 'undefined' && DaolaLocalChat.context) ? DaolaLocalChat.context() : [];
                this.history = shared.slice(-12);

                // 1) 用户自己在本机填的 API 优先（RynoOS 不提供 API，也不云端保存 Key）
                const bot = (typeof DaolaBots !== 'undefined' && DaolaBots.activeBot) ? DaolaBots.activeBot() : null;
                if (bot && bot.api && bot.api.baseUrl && bot.api.key && DaolaBots.apiReplyDetailed) {
                    try {
                        const r = await DaolaBots.apiReplyDetailed(bot, this.history.concat([{ role: 'user', text }]).slice(-12));
                        reply = r.text;
                        if (r.trace && M) r.trace.forEach(x => M.pushTrace(trace, x.text));
                    } catch (_) { reply = null; }
                }
                // 2) 纯本地连续对话兜底（记住话题/昵称，支持指代追问，零联网）
                if (!reply) {
                    if (typeof DaolaLocalChat !== 'undefined' && DaolaLocalChat.replyAsync) {
                        reply = await DaolaLocalChat.replyAsync(text, this.history, { trace });
                    } else if (typeof DaolaLocalChat !== 'undefined' && DaolaLocalChat.reply) {
                        reply = DaolaLocalChat.reply(text, this.history, { trace });
                    } else if (typeof DaolaBots !== 'undefined' && DaolaBots.localReply) {
                        reply = DaolaBots.localReply(text, this.history);
                    } else reply = this.L('fallback');
                }
                if (!reply) reply = this.L('fallback');
                if (typeof DaolaLocalChat !== 'undefined' && DaolaLocalChat.push) {
                    DaolaLocalChat.push('user', text);
                    DaolaLocalChat.push('bot', reply);
                }
                this.history.push({ role: 'user', text }, { role: 'bot', text: reply });
            } catch (err) {
                reply = '（出错：' + (err && err.message ? err.message : '未知') + '）';
            } finally {
                clearInterval(traceTimer);
                syncTrace();
            }

            // 思考态至少停留 1.2s，保证六点环形变与旋转看得清
            const dt = Date.now() - t0;
            if (dt < 1200) await new Promise(r => setTimeout(r, 1200 - dt));

            this._busy = false;
            this._toAnswer(reply, text);
        }
    };

    if (typeof window !== 'undefined') window.DaolaBar = DaolaBar;
})();
