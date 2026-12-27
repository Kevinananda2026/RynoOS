/**
 * RynoOS — Daola 本地连续对话引擎（纯离线，零联网，无需备案）
 *
 * 设计边界：
 *   · 不调用任何云端大模型 / API，不部署模型；所有「记忆」统一走 DaolaMemory，
 *     保证每次保存都可见（正在保存记忆 → 记忆保存成功），可在 Daola-记忆管理 查看与删除。
 *   · 让本地词库具备多轮上下文：记住话题、理解「它/那个/继续/为什么」等追问、
 *     从已保存记忆里读取昵称；答不上来时诚实说明是本地离线词库，提示开发者可在 /Daola/Ai.txt 添加。
 *   · 任务栏「问问Daola」与 Daola AI App 共用同一份本机会话上下文。
 *
 * Copyright (C) 2026 KevinAnanda2026 / RynoOS contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
(function () {
    'use strict';

    const CTX_KEY = 'rynoos.daola.sharedctx.v1';
    const DATA_KEY = 'rynoos.daola.localchat.v1'; // 仅存会话话题标签，不存用户记忆
    const MAX_CTX = 12;

    const STOP = /^(什么|怎么|如何|为什么|哪|哪能|可以|能不能|会不会|是不是|有没有|请|帮我|告诉我|一下|呀|啊|呢|吗|吧|哦|嗯|的|了|是|在|有|我|你|它|他|她|这个|那个|这|那|给|和|跟|与|或|就|还|也|都|很|太|最|吗？|？|\?|！|!|。|，|,|：|:|"|"|'|\s)+$/g;

    // 指代 / 追问（本身不含新话题，需要接上一轮话题）
    const FOLLOW_UP = /^(它|他|她|这个|那个|这|那|这些|那些|继续|接着说|再说说|再讲讲|详细点|详细说说|展开|具体点|举个例子|比方说|为什么|为啥|怎么做|怎么弄|怎么用|还有呢|然后呢|然后|还有吗|啥意思|什么意思|不对|不是这个|换一个|换种说法|再说一次)[？?！!。.,，\s]*$/;

    const DaolaLocalChat = {
        _ctx: null,
        _data: null,

        _read(key, fallback) {
            try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
            catch (_) { return fallback; }
        },
        _write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} },

        data() {
            if (!this._data) {
                const d = this._read(DATA_KEY, {});
                this._data = (d && typeof d === 'object') ? d : {};
            }
            return this._data;
        },
        context() {
            if (!this._ctx) {
                const c = this._read(CTX_KEY, []);
                this._ctx = Array.isArray(c) ? c : [];
            }
            return this._ctx;
        },
        push(role, text) {
            const t = String(text || '').trim();
            if (!t) return;
            const c = this.context();
            c.push({ role: role === 'user' ? 'user' : 'bot', text: t, at: Date.now() });
            if (c.length > MAX_CTX) c.splice(0, c.length - MAX_CTX);
            this._write(CTX_KEY, c);
        },
        clear() {
            this._ctx = [];
            this._write(CTX_KEY, []);
        },
        lang() {
            try { return (typeof State !== 'undefined' && State.settings?.language) || 'zh'; }
            catch (_) { return 'zh'; }
        },
        M() { return (typeof DaolaMemory !== 'undefined') ? DaolaMemory : null; },
        T() {
            const M = this.M();
            if (M) {
                return {
                    nickAsk: (n) => {
                        if (n) return this.lang() === 'en' ? `You told me your name is "${n}".` : `你告诉过我，你叫「${n}」呀～`;
                        return this.lang() === 'en'
                            ? 'You have not told me your name yet. Say "My name is ..." and I will remember it locally.'
                            : '你还没告诉过我名字呢，可以说「我叫XX」，我会记在本机上。';
                    },
                    miss: (t) => M.L('miss', t)
                };
            }
            return {
                nickAsk: () => '你还没告诉过我名字呢，可以说「我叫XX」。',
                miss: () => '这是纯本地离线词库，开发者可以在 /Daola/Ai.txt 里添加问答。'
            };
        },

        /** 从已保存记忆中读昵称（只读，不静默写入） */
        savedNick() {
            const M = this.M();
            if (!M || !M.enabled()) return '';
            const items = M.items();
            for (let i = items.length - 1; i >= 0; i--) {
                const m = items[i].text.match(/(?:我叫|我是|叫我|my name is|call me)\s*([\p{L}\p{N}_]{1,12})/iu);
                if (m) return m[1];
            }
            return '';
        },

        /** 提取本轮话题标签（本地关键词匹配用） */
        _topicOf(text) {
            let s = String(text || '').trim();
            s = s.replace(STOP, ' ').replace(/[？?！!。.,，、；;：:""'（）()【】\[\]]/g, ' ');
            s = s.replace(/\s+/g, ' ').trim();
            return s.slice(0, 24);
        },
        _lastUser(history) {
            const arr = Array.isArray(history) ? history : this.context();
            for (let i = arr.length - 1; i >= 0; i--) {
                if (arr[i] && arr[i].role === 'user' && arr[i].text) return String(arr[i].text).trim();
            }
            return '';
        },

        /** 本地词库查询；返回 null 表示未命中（用唯一哨兵识别随机兜底文案） */
        _lookup(q) {
            const lang = this.lang();
            const MARK = '\u0000DGB_MISS\u0000';
            try {
                if (typeof DaolaCustomQA !== 'undefined' && typeof DaolaCustomQA.query === 'function') {
                    const custom = DaolaCustomQA.query(q, lang, true);
                    if (typeof custom === 'string' && custom.trim()) return custom.trim();
                }
            } catch (_) {}
            try {
                if (typeof Fingo !== 'undefined' && typeof Fingo.buildPreviewReply === 'function') {
                    const hit = String(Fingo.buildPreviewReply(q, { blockedKeys: [], fallbackText: MARK }) || '').trim();
                    if (hit && hit !== MARK) return hit;
                }
            } catch (_) {}
            return null;
        },

        /**
         * 生成本地连续对话回复（不联网）
         * @param {string} text 本轮用户输入
         * @param {Array}  history 可选：调用方自己的历史 [{role,text}]，缺省用共享上下文
         * @param {object}  opts 可选 { trace, isApi }
         */
        reply(text, history, opts) {
            const q = String(text || '').trim();
            const T = this.T();
            const M = this.M();
            const o = opts || {};
            const trace = o.trace || (M ? M.beginTrace() : []);
            if (!q) return T.miss('');

            // 0) 「记住【内容】」命令：统一走 DaolaMemory（可见、合规过滤、开关可控）
            if (M) {
                M.readTrace(trace);
                const content = M.parseRemember(q);
                if (content !== null) {
                    const res = M.remember(content, { trace, source: 'chat', identityTarget: q, isApi: !!o.isApi });
                    return res.reply;
                }
                // 查询已保存记忆（同样明确告知来自本地记忆）
                if (/(我记住了什么|你记住了什么|我的记忆|记忆列表|都记得什么|记得哪些|what did you remember|my memories)/i.test(q)) {
                    const items = M.items();
                    if (!items.length) return M.L('empty');
                    return M.L('saved') + '\n' + items.slice(0, 12).map((it, i) => `${i + 1}. ${it.text}`).join('\n');
                }
            }

            // 1) 用户昵称记忆：从「已保存记忆」里读；「我叫XX」走统一记忆保存
            const nameMatch = q.match(/(?:记住我叫|我叫|我是|叫我)\s*([\p{L}\p{N}_]{1,12})(?:[，,。！!！?？\s]|$)/u);
            if (nameMatch && !/(谁|什么|吗|呢|哪个|哪一位|机器人|助手|AI|ai)/.test(nameMatch[1]) && M) {
                const res = M.remember('我叫' + nameMatch[1], { trace, source: 'nick', shortConfirm: false });
                if (res.ok) return T.nickAsk ? this._nickSaved(nameMatch[1]) : res.reply;
                return res.reply;
            }
            if (/(我叫什么|我的名字|还记得我吗)/.test(q)) {
                return T.nickAsk(this.savedNick());
            }

            // 2) 判断是否为指代 / 追问，取出「上一轮」话题（剔除调用方附带本轮 user）
            const hist = Array.isArray(history) ? history.slice() : [];
            if (hist.length && hist[hist.length - 1] && hist[hist.length - 1].role === 'user'
                && String(hist[hist.length - 1].text || '').trim() === q) hist.pop();
            const prevUser = this._lastUser(hist);
            const d = this.data();
            const prevTopic = d.topicText || this._topicOf(prevUser);
            const isFollow = FOLLOW_UP.test(q) || (q.length <= 3 && !this._topicOf(q));
            const queryBase = isFollow && prevTopic ? prevTopic : q;
            const nextTopic = isFollow ? prevTopic : (this._topicOf(q) || prevTopic || '');
            d.topicText = nextTopic;
            d.updated = Date.now();
            this._write(DATA_KEY, d);

            // 3) 本地词库查询：指代/追问优先按上一轮话题查（避免「为什么」被泛关键词抢答跳题）
            let ans = null;
            let usedTopic = '';
            if (isFollow && prevTopic) {
                ans = this._lookup(prevTopic);
                usedTopic = prevTopic;
            }
            if (!ans) {
                ans = this._lookup(q);
                usedTopic = '';
            }
            if (ans) {
                if (usedTopic && /^(为什么|为啥|怎么做|怎么弄|怎么用|还有呢|然后呢|详细|展开|具体|举个例子|比方说|它|这个|那个)/.test(q)) {
                    return (this.lang() === 'en' ? `About "${usedTopic}": ` : `关于「${usedTopic}」：`) + ans;
                }
                return ans;
            }
            return T.miss(isFollow ? (prevTopic || '') : nextTopic);
        },
        /** 异步版：记忆命令会先显示「正在保存记忆」再显示「记忆保存成功」 */
        async replyAsync(text, history, opts) {
            const q = String(text || '').trim();
            const M = this.M();
            if (M) {
                const cmd = M.parseRemember(q);
                if (cmd !== null) {
                    const o = opts || {};
                    const trace = o.trace || M.beginTrace();
                    M.readTrace(trace);
                    const res = await M.rememberVisible(cmd, {
                        trace, source: 'chat', identityTarget: q, isApi: !!o.isApi
                    });
                    return res.reply;
                }
            }
            return this.reply(text, history, opts);
        },
        _nickSaved(name) {
            return this.lang() === 'en'
                ? `Got it, ${name}! I'll remember that on this device.`
                : `记住啦，${name}～以后就这么叫你啦。`;
        }
    };

    if (typeof window !== 'undefined') window.DaolaLocalChat = DaolaLocalChat;
})();
