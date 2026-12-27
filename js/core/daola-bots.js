/**
 * RynoOS — Daola Bots 核心（Bot 模式 / Dot）
 *
 * 职责：
 *   · Bot 列表的增删改查（localStorage，仅本机）
 *   · 每个 Bot 独立的聊天历史（互不干扰，且与 Chat 模式隔离）
 *   · 花球矢量形象（用户自画 前.svg，脸部只有两条黑色弧线眼睛，#3cfdc1 无渐变）
 *   · 11 种动作动画：眨眼/左右看/抬头低头/摇头点头 + 开心(excited)/惊讶(surprised)/犯困(sleepy)
 *   · 7 种原创配饰：贝雷帽/眼镜/墨镜/领结/蝴蝶结/皇冠/小芽（每个 Bot 可单独佩戴）
 *   · 每个 Bot 可选「本地词库」或「OpenAI 格式 API」
 *
 * Copyright (C) 2026 KevinAnanda2026 / RynoOS contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
const DaolaBots = {
    BOTS_KEY: 'rynoos.daola.bots.v1',
    CONVS_KEY: 'rynoos.daola.botconvs.v1',
    MODE_KEY: 'rynoos.daola.mode.v1',
    ACTIVE_KEY: 'rynoos.daola.activebot.v1',
    MAX_MESSAGES: 120,

    /* 用户自画花球：7 片花瓣 + 2 条黑色弧线眼睛（来自 前.svg / 前_fmt.svg） */
    PETALS: [
        'M250.72189,183.83233c-6.62753,18.54218 -16.80056,31.8578 -22.72209,29.74126c-5.92154,-2.11653 -5.34921,-18.86373 1.27833,-37.40591c6.62753,-18.54218 16.80056,-31.8578 22.72209,-29.74126c5.92153,2.11653 5.34921,18.86373 -1.27833,37.40591z',
        'M248.2946,187.80034c-13.48972,14.34448 -28.13891,22.48065 -32.71989,18.17264c-4.58098,-4.30801 2.64099,-19.42883 16.13071,-33.77331c13.48972,-14.34448 28.13891,-22.48065 32.71989,-18.17264c4.58098,4.30801 -2.64099,19.42883 -16.13071,33.77331z',
        'M244.14781,190.60383c-18.33802,7.17312 -35.06096,8.2406 -37.35173,2.38426c-2.29077,-5.85634 10.71809,-16.41879 29.05611,-23.59192c18.33802,-7.17312 35.06096,-8.2406 37.35173,-2.38426c2.29077,5.85634 -10.71809,16.41879 -29.05611,23.59192z',
        'M239.20026,191.35808c-19.6424,-1.38305 -35.20765,-7.58942 -34.76596,-13.86231c0.44169,-6.2729 16.72305,-10.2369 36.36545,-8.85385c19.6424,1.38305 35.20765,7.58942 34.76596,13.86231c-0.44169,6.2729 -16.72305,10.2369 -36.36544,8.85385z',
        'M233.33753,189.23348c-15.96815,-11.52193 -25.93,-24.99626 -22.25042,-30.09576c3.67958,-5.0995 19.60721,0.10689 35.57537,11.62882c15.96815,11.52193 25.93,24.99626 22.25042,30.09577c-3.67958,5.0995 -19.60721,-0.10689 -35.57537,-11.62882z',
        'M230.248,185.87741c-10.16425,-16.86489 -14.03789,-33.16799 -8.65201,-36.41399c5.38589,-3.246 17.99176,7.79429 28.15601,24.65918c10.16426,16.86489 14.03789,33.16799 8.65201,36.414c-5.38589,3.246 -17.99176,-7.79429 -28.15602,-24.65918z',
        'M228.65197,180.93152c-1.61094,-19.62502 2.16382,-35.9513 8.43117,-36.46576c6.26735,-0.51446 12.65395,14.97771 14.26489,34.60273c1.61094,19.62502 -2.16382,35.9513 -8.43117,36.46576c-6.26735,0.51446 -12.65395,-14.97771 -14.26489,-34.60273z'
    ],
    EYES: [
        'M246.76735,182.45575c-2.48759,0.24876 -2.73635,-2.23883 -2.73635,-2.23883l-0.09191,-1.69464c-1.27604,-3.56086 -2.95706,-5.01225 -5.75211,-7.49673c0,0 -1.86852,-1.66091 -0.20761,-3.52943c1.66091,-1.86852 3.52943,-0.20761 3.52943,-0.20761c3.37676,3.00157 5.54072,5.20925 7.12925,9.52506l0.36813,2.90584c0,0 0.24876,2.48759 -2.23883,2.73635z',
        'M259.39668,178.23153c-2.40381,0.6868 -3.09061,-1.71701 -3.09061,-1.71701l-0.29231,-1.17894c-1.90632,-3.81264 -4.2374,-7.02484 -6.86806,-10.39432c0,0 -1.53485,-1.97338 0.43853,-3.50823c1.97338,-1.53485 3.50823,0.43853 3.50823,0.43853c2.81648,3.63346 5.33445,7.10999 7.39344,11.22796l0.62779,2.0414c0,0 0.6868,2.40381 -1.71701,3.09061z'
    ],
    /* 铅笔可改的配色：只给好看的浅色系 + 黑色 */
    COLORS: ['#3cfdc1', '#FFE0E0', '#FFE9C7', '#FFF6C4', '#DFF5D0', '#D9F2F7', '#E3E0FB', '#F6DFF0', '#F0EDE6', '#FFFFFF', '#111111'],
    /* 图案（花球外框形状） */
    SHAPES: ['default', 'circle', 'rounded', 'triangle'],
    /* 配饰（原创 SVG 小装饰，灵感来自给 Bot 戴帽子的玩法） */
    ACCESSORIES: ['none', 'beret', 'glasses', 'sunglasses', 'bowtie', 'bow', 'crown', 'sprout'],

    mode: 'chat',
    bots: [],
    convs: {},       // { [botId]: [{ id, title, messages, created }] }
    activeConv: {},  // { [botId]: activeConvId }
    activeBotId: null,
    _animators: new WeakMap(),

    /* ------------------------------ 存储 ------------------------------ */
    _read(key, fallback) {
        try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
        catch (_) { return fallback; }
    },
    _write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} },

    load() {
        this.bots = this._read(this.BOTS_KEY, []);
        if (!Array.isArray(this.bots)) this.bots = [];
        this.convs = this._read(this.CONVS_KEY, {}) || {};
        this.activeConv = {};
        this.mode = localStorage.getItem(this.MODE_KEY) === 'bot' ? 'bot' : 'chat';
        this.activeBotId = localStorage.getItem(this.ACTIVE_KEY) || (this.bots[0]?.id || null);
        if (this.activeBotId && !this.bots.some(b => b.id === this.activeBotId)) {
            this.activeBotId = this.bots[0]?.id || null;
        }
    },
    save() {
        this._write(this.BOTS_KEY, this.bots);
        this._write(this.CONVS_KEY, this.convs);
        try { localStorage.setItem(this.MODE_KEY, this.mode); } catch (_) {}
        try { localStorage.setItem(this.ACTIVE_KEY, this.activeBotId || ''); } catch (_) {}
    },
    setMode(mode) { this.mode = (mode === 'bot' || mode === 'rynoby') ? mode : 'chat'; this.save(); },
    setActiveBot(id) { this.activeBotId = id; this.save(); },
    getBot(id) { return this.bots.find(b => b.id === id) || null; },
    activeBot() { return this.getBot(this.activeBotId); },

    /* ------------------------------ Bot CRUD ------------------------------ */
    createBot(opts = {}) {
        const bot = {
            id: 'bot-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
            name: String(opts.name || '新 Bot').slice(0, 40),
            note: String(opts.note || '').slice(0, 200),
            color: opts.color && this.COLORS.includes(opts.color) ? opts.color : '#3cfdc1',
            shape: opts.shape && this.SHAPES.includes(opts.shape) ? opts.shape : 'default',
            acc: opts.acc && this.ACCESSORIES.includes(opts.acc) ? opts.acc : 'none',
            useLocalDict: opts.useLocalDict !== false,
            api: {
                baseUrl: String(opts.api?.baseUrl || '').trim(),
                key: String(opts.api?.key || ''),
                model: String(opts.api?.model || 'gpt-4o-mini').trim()
            },
            created: Date.now()
        };
        this.bots.unshift(bot);
        this.convs[bot.id] = this._defaultConvs();
        this.activeConv[bot.id] = this.convs[bot.id][0].id;
        this.activeBotId = bot.id;
        this.save();
        return bot;
    },
    updateBot(id, patch) {
        const bot = this.getBot(id);
        if (!bot) return null;
        if (patch.name !== undefined) bot.name = String(patch.name).slice(0, 40) || bot.name;
        if (patch.note !== undefined) bot.note = String(patch.note).slice(0, 200);
        if (patch.color !== undefined && this.COLORS.includes(patch.color)) bot.color = patch.color;
        if (patch.shape !== undefined && this.SHAPES.includes(patch.shape)) bot.shape = patch.shape;
        if (patch.acc !== undefined && this.ACCESSORIES.includes(patch.acc)) bot.acc = patch.acc;
        if (patch.useLocalDict !== undefined) bot.useLocalDict = !!patch.useLocalDict;
        if (patch.api) {
            bot.api = bot.api || {};
            if (patch.api.baseUrl !== undefined) bot.api.baseUrl = String(patch.api.baseUrl).trim();
            if (patch.api.key !== undefined) bot.api.key = String(patch.api.key);
            if (patch.api.model !== undefined) bot.api.model = String(patch.api.model).trim() || 'gpt-4o-mini';
        }
        this.save();
        return bot;
    },
    deleteBot(id) {
        this.bots = this.bots.filter(b => b.id !== id);
        delete this.convs[id];
        delete this.activeConv[id];
        if (this.activeBotId === id) this.activeBotId = this.bots[0]?.id || null;
        this.save();
    },
    _defaultConvs() {
        return [{ id: 'c-' + Date.now().toString(36), title: '新对话', messages: [], created: Date.now() }];
    },

    /* ------------------------------ Bot 独立会话 ------------------------------ */
    _botConvs(botId) {
        if (!this.convs[botId] || !this.convs[botId].length) this.convs[botId] = this._defaultConvs();
        return this.convs[botId];
    },
    botConv(botId) {
        const arr = this._botConvs(botId);
        const id = this.activeConv[botId];
        return arr.find(c => c.id === id) || arr[0];
    },
    setActiveConv(botId, convId) { this.activeConv[botId] = convId; this.save(); },
    newBotConv(botId) {
        const arr = this._botConvs(botId);
        const c = { id: 'c-' + Date.now().toString(36), title: '新对话', messages: [], created: Date.now() };
        arr.unshift(c);
        if (arr.length > 30) arr.length = 30;
        this.activeConv[botId] = c.id;
        this.save();
        return c;
    },
    botRenameConv(botId, convId, title) {
        const c = this._botConvs(botId).find(x => x.id === convId);
        if (c && String(title).trim()) c.title = String(title).trim().slice(0, 40);
        this.save();
    },
    botClearConv(botId) {
        const c = this.botConv(botId);
        if (c) { c.messages = []; this.save(); }
    },
    botPushMessage(botId, role, text) {
        const c = this.botConv(botId);
        if (!c) return;
        c.messages.push({ role, text, at: Date.now() });
        if (c.title === '新对话' || !c.title) c.title = String(text).slice(0, 18);
        if (c.messages.length > this.MAX_MESSAGES) c.messages = c.messages.slice(-this.MAX_MESSAGES);
        this.save();
    },

    /* ------------------------------ 花球形象渲染 ------------------------------ */
    /**
     * @param bot Bot 对象（决定颜色/图案）
     * @param size 像素尺寸
     * @param cls 附加 class
     * 花球外框图案用 shapeBg；默认无外框（原花球）
     */
    sprite(bot, size = 44, cls = '') {
        const color = bot?.color && this.COLORS.includes(bot.color) ? bot.color : '#3cfdc1';
        const shape = bot?.shape || 'default';
        const acc = bot?.acc && this.ACCESSORIES.includes(bot.acc) ? bot.acc : 'none';
        const bg = this._shapeBg(shape, color);
        return `<svg class="daola-sprite ${cls}" data-shape="${shape}" data-acc="${acc}" viewBox="198 138 84 84" width="${size}" height="${size}" role="img" aria-label="Daola Bot">
          <g class="rb-ball">
            ${bg}
            <g class="rb-petals" fill="${color}" stroke="none">${this.PETALS.map(d => `<path d="${d}"/>`).join('')}</g>
            <g class="rb-eyes"><g fill="#111" stroke="none">${this.EYES.map(d => `<path d="${d}"/>`).join('')}</g></g>
            <g class="rb-acc">${this._accSvg(acc)}</g>
          </g>
        </svg>`;
    },
    /** 配饰矢量层（全部原创手绘坐标，画在眼睛之上） */
    _accSvg(name) {
        switch (name) {
            case 'beret': return `<g fill="#e8836f"><ellipse cx="228" cy="148" rx="25" ry="8.5" transform="rotate(-10 228 148)"/><circle cx="231" cy="140" r="3.2"/></g>`;
            case 'glasses': return `<g fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"><circle cx="246" cy="174" r="8.5"/><circle cx="261" cy="172" r="8.5"/><path d="M254.5 173.5 L252.8 173.2 M237.5 174.5 L231.5 170.5 M269.5 172 L274.5 168.5"/></g>`;
            case 'sunglasses': return `<g fill="#111"><rect x="236" y="167" width="18" height="12.5" rx="5"/><rect x="256" y="165" width="17" height="12.5" rx="5"/><rect x="252.5" y="170" width="5" height="2.6" rx="1.3"/></g><path d="M240 170.5 L244 173.5" stroke="#fff" stroke-width="1.6" opacity=".65" fill="none" stroke-linecap="round"/>`;
            case 'bowtie': return `<g fill="#e8836f"><path d="M239 214 L228.5 207.5 L228.5 220.5 Z"/><path d="M241 214 L251.5 207.5 L251.5 220.5 Z"/><circle cx="240" cy="214" r="3.1"/></g>`;
            case 'bow': return `<g fill="#f2789f"><ellipse cx="258.5" cy="147" rx="6.6" ry="4.4" transform="rotate(-28 258.5 147)"/><ellipse cx="271.5" cy="145" rx="6.6" ry="4.4" transform="rotate(24 271.5 145)"/><circle cx="265" cy="146.2" r="2.6"/></g>`;
            case 'crown': return `<g fill="#f2c14e"><path d="M228.5 150 L231.5 135.5 L238.5 143.5 L240.5 131.5 L242.5 143.5 L249.5 135.5 L252.5 150 Z"/><circle cx="240.5" cy="131" r="2" fill="#ef8a7a"/></g>`;
            case 'sprout': return `<g><path d="M240 142 C240 137 240 134.5 240 131.5" stroke="#5d8f4f" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M239.6 133 C233.5 131 231.5 125.8 232.8 121.6 C238 122.8 241 128 239.6 133 Z" fill="#63b45e"/><path d="M240.4 133 C246.5 131.5 249.5 127 248.4 122.8 C243.2 124 240 128.4 240.4 133 Z" fill="#4f9e51"/></g>`;
            default: return '';
        }
    },
    _shapeBg(shape, color) {
        if (shape === 'circle') return `<circle cx="240" cy="180" r="40" fill="${color}" opacity=".28"/>`;
        if (shape === 'rounded') return `<rect x="198" y="138" width="84" height="84" rx="20" fill="${color}" opacity=".28"/>`;
        if (shape === 'triangle') return `<polygon points="240,136 282,214 198,214" fill="${color}" opacity=".28"/>`;
        return '';
    },

    /* ------------------------------ 动画 ------------------------------ */
    /* 姿态：ballRot / ballScaleY / eyeDX / eyeDY / eyeScaleY。全部用 SVG 用户坐标，稳定不依赖 CSS transform-box */
    _pose(svg, st) {
        if (!svg) return;
        const ball = svg.querySelector('.rb-ball');
        const eyes = svg.querySelector('.rb-eyes');
        if (ball) ball.setAttribute('transform',
            `rotate(${st.br.toFixed(2)} 240 180) translate(240 180) scale(1 ${st.bsy.toFixed(3)}) translate(-240 -180)`);
        if (eyes) eyes.setAttribute('transform',
            `translate(${st.ex.toFixed(2)} ${st.ey.toFixed(2)}) translate(0 174) scale(1 ${st.esy.toFixed(3)}) translate(0 -174)`);
    },
    _basePose() { return { br: 0, bsy: 1, ex: 0, ey: 0, esy: 1 }; },
    _actionPose(name) {
        const p = this._basePose();
        switch (name) {
            case 'blink': p.esy = 0.08; break;
            case 'lookLeft': p.ex = -5; break;
            case 'lookRight': p.ex = 2; break;
            case 'lookUp': p.ey = -4; break;
            case 'lookDown': p.ey = 4; break;
            case 'tiltUp': p.br = -12; break;      // 抬头
            case 'tiltDown': p.br = 12; break;     // 低头
            case 'shake': p.br = -9; break;        // 摇头（左）
            case 'nod': p.bsy = 0.9; break;        // 点头（压缩）
            case 'excited': p.bsy = 1.12; p.ey = -2.5; break; // 开心（拉伸+眼睛上移）
            case 'surprised': p.bsy = 0.82; p.esy = 1.25; break; // 惊讶（压缩+瞪眼）
            case 'sleepy': p.esy = 0.15; p.ey = 3; p.br = 7; break; // 困（眯眼+歪头）
            default: break;
        }
        return p;
    },
    /** 给一个 sprite 元素挂动画器；重复调用会复用。返回 { action(name), stop() } */
    mount(svg) {
        if (!svg) return null;
        if (this._animators.has(svg)) return this._animators.get(svg);
        const self = this;
        let cur = this._basePose();
        let target = this._basePose();
        let raf = 0;
        let last = performance.now();
        let holdUntil = 0;
        let nextIdle = performance.now() + 1800 + Math.random() * 1800;
        let stopped = false;
        self._pose(svg, cur);
        const tick = (now) => {
            if (stopped || !svg.isConnected) { self._animators.delete(svg); return; }
            const dt = Math.min(48, now - last); last = now;
            const k = 1 - Math.pow(0.86, dt / 16.7);
            let changed = false;
            for (const key of Object.keys(cur)) {
                if (Math.abs(cur[key] - target[key]) > 0.001) {
                    cur[key] += (target[key] - cur[key]) * k;
                    changed = true;
                } else cur[key] = target[key];
            }
            if (changed) self._pose(svg, cur);
            if (now >= holdUntil) target = self._basePose();
            if (now >= nextIdle && now >= holdUntil) {
                const pool = ['blink', 'blink', 'lookLeft', 'lookRight', 'tiltUp', 'tiltDown', 'shake'];
                const a = pool[Math.floor(Math.random() * pool.length)];
                target = self._actionPose(a);
                holdUntil = now + 260;
                nextIdle = now + 2600 + Math.random() * 2600;
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        const anim = {
            action(name, ms = 320) {
                target = self._actionPose(name);
                holdUntil = performance.now() + ms;
                nextIdle = holdUntil + 1600;
            },
            stop() { stopped = true; cancelAnimationFrame(raf); self._animators.delete(svg); }
        };
        self._animators.set(svg, anim);
        return anim;
    },

    /* ------------------------------ 回复来源 ------------------------------ */
    /** 本地词库原始查询（不经过上下文引擎，供 DaolaLocalChat 复用） */
    _rawLocalReply(text) {
        try {
            if (typeof DaolaCustomQA !== 'undefined' && typeof DaolaCustomQA.query === 'function') {
                const r = DaolaCustomQA.query(text, 'zh', false);
                if (r) return String(r);
            }
        } catch (_) {}
        try {
            if (typeof Fingo !== 'undefined' && typeof Fingo.buildPreviewReply === 'function') {
                const r = Fingo.buildPreviewReply(text, {
                    blockedKeys: [], blockedText: '', fallbackText: '', onAction: null
                });
                if (typeof r === 'string' && r.trim()) return r.trim();
            }
        } catch (_) {}
        return '';
    },
    /** 本地连续对话：纯离线、带话题/昵称记忆；无云端 API 请求，无需备案 */
    localReply(text, history) {
        if (typeof DaolaLocalChat !== 'undefined' && typeof DaolaLocalChat.reply === 'function') {
            try { return DaolaLocalChat.reply(text, history); } catch (_) {}
        }
        const r = this._rawLocalReply(text);
        return r || '（本地词库没有找到答案，换个说法试试；也可以在 Ai.txt 里自己加一条问答。）';
    },
    /** OpenAI 格式 API（chat/completions）。失败抛错，由 UI 兜底。 */
    async apiReply(bot, messages) {
        const r = await this.apiReplyDetailed(bot, messages);
        return r.text;
    },
    /**
     * 详细 API 回复：系统提示词包含「记住【内容】」命令用法、身份防冒充、违法拒记；
     * 返回 {text, reasoning, calls, saves, trace}，供思考过程与记忆保存展示。
     */
    async apiReplyDetailed(bot, messages) {
        const api = bot.api || {};
        if (!api.baseUrl || !api.key) throw new Error('未配置 API');
        const url = String(api.baseUrl).replace(/\/+$/, '') + '/chat/completions';
        const M = (typeof DaolaMemory !== 'undefined') ? DaolaMemory : null;
        const sys = M ? M.systemPrompt(bot)
            : (bot.note && bot.note.trim() ? bot.note.trim() : `你是 ${bot.name}，一个友善的助手。`);
        const trace = M ? M.beginTrace() : [];
        if (M) M.readTrace(trace);
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + api.key },
            body: JSON.stringify({
                model: api.model || 'gpt-4o-mini',
                messages: [{ role: 'system', content: sys }].concat(
                    (messages || []).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: String(m.text || '') }))
                ),
                max_tokens: 1024
            })
        });
        if (!res.ok) throw new Error('API ' + res.status);
        const data = await res.json();
        const msg = data?.choices?.[0]?.message || {};
        let text = String(msg.content || '').trim();
        if (!text && !Array.isArray(msg.tool_calls)) throw new Error('API 无回复');

        const reasoning = String(msg.reasoning_content || msg.reasoning || msg.thinking || '').trim();
        const calls = [];
        if (Array.isArray(msg.tool_calls)) {
            msg.tool_calls.forEach(c => {
                const fn = c?.function || {};
                calls.push(fn.name + (fn.arguments ? '(' + String(fn.arguments).slice(0, 120) + ')' : ''));
            });
        }
        // 解析「记住【内容】」的机器标记 / 工具调用，统一走 DaolaMemory 保存
        const saves = [];
        let parsed = { text, saves: [] };
        if (M) {
            parsed = M.extractSaveMarkers(text);
            const lastUser = [...(messages || [])].reverse().find(m => m.role === 'user');
            const userText = lastUser ? String(lastUser.text || '') : '';
            // 也识别用户在本轮明确要求「记住【内容】」但 API 用工具调用了记忆
            const cmdContent = M.parseRemember(userText);
            const list = parsed.saves.slice();
            if (cmdContent && !list.length) list.push(cmdContent);
            for (const content of list) {
                const r = await M.rememberVisible(content, { trace, source: 'api', identityTarget: userText, isApi: true, shortConfirm: true });
                saves.push({ content, ok: r.ok, reason: r.reason || '', reply: r.reply });
            }
            if (calls.length) M.pushTrace(trace, 'API 工具调用：' + calls.join('；'));
            if (reasoning) M.pushTrace(trace, 'API 思考：' + reasoning.slice(0, 140));
            if (!saves.length) M.pushTrace(trace, '本次未调用记忆工具');
            // 系统级兜底：API 若忽略安全规则，用本机合规回复覆盖
            const blocked = saves.find(s => !s.ok && (s.reason === 'illegal' || s.reason === 'impersonation'));
            if (blocked && !saves.some(s => s.ok)) parsed.text = blocked.reply;
        }
        return { text: M ? (parsed.text || text) : text, reasoning, calls, saves, trace };
    },
    /** 综合回复：仅当用户自己在本机填了 API 时走 API，否则纯本地连续对话 */
    async reply(bot, text, history) {
        const useApi = bot.api && bot.api.baseUrl && bot.api.key;
        if (useApi) return await this.apiReply(bot, history);
        if (bot.useLocalDict !== false) return this.localReply(text, history);
        return '这个 Bot 还没配置本地词库或 API。点铅笔设置一下吧。'
    }
};

if (typeof window !== 'undefined') window.DaolaBots = DaolaBots;
