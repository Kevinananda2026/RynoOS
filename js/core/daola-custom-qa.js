/**
 * Daola 本地扩展问答库 (Daola Custom Local Q&A)
 * ------------------------------------------------
 * 读取 Daola/Ai.txt，解析用户自定义的问答，供 Fingo 本地模式在
 * “未连接 API + 内置知识库无答案”时调用。完全本地，不联网、不上传。
 *
 * Ai.txt 每行一条：
 *   问题(可用 / 或 | 分隔多语言问法),中文:回答,英语:回答,繁体:回答,泰语:回答,日语:回答,马来语:回答
 * 每种语言的多个回答用逗号分隔，命中时随机选一个。
 */
const DaolaCustomQA = {
    STORAGE_KEY: 'fluentos.daola_custom_qa.v5',
    FILE_URL: 'Daola/Ai.txt',
    entries: [],
    loaded: false,
    loading: null,

    // 语言标签 -> 内部语言代码（键统一用小写查）
    LANG_MAP: {
        '中文': 'zh', '简体': 'zh', '简体中文': 'zh', 'zh': 'zh',
        '英语': 'en', '英文': 'en', 'en': 'en',
        '繁体': 'zh-TW', '繁體': 'zh-TW', '繁中': 'zh-TW', 'zh-tw': 'zh-TW',
        '泰语': 'th', '泰語': 'th', 'th': 'th',
        '日语': 'ja', '日語': 'ja', 'ja': 'ja',
        '马来语': 'ms', '馬來語': 'ms', '马来': 'ms', 'ms': 'ms'
    },

    /** 异步加载 Ai.txt。失败时静默降级，绝不影响内置知识库。 */
    load(force) {
        if (!force && this.loading) return this.loading;
        this._restoreCache();
        this.loading = (async () => {
            try {
                const res = await fetch(this.FILE_URL, { cache: 'no-store' });
                if (!res || !res.ok) throw new Error('HTTP ' + (res && res.status));
                const text = await res.text();
                if (text && text.trim()) {
                    const parsed = this.parse(text);
                    if (parsed.length) {
                        this.entries = parsed;
                        this._saveCache(text);
                    }
                }
                this.loaded = true;
            } catch (e) {
                // file:// 打开或网络受限时 fetch 会失败：用缓存（若有），否则维持空库。
                console.warn('[DaolaCustomQA] 扩展库未加载（本地文件模式或文件缺失）：', e && e.message);
            } finally {
                this.loading = null;
            }
            return this.entries.length;
        })();
        return this.loading;
    },

    /** 解析 Ai.txt 全文，返回条目数组。 */
    parse(raw) {
        const lines = String(raw || '').split(/\r?\n/);
        const out = [];
        const tagRe = /^(中文|简体|简体中文|英语|英文|繁体|繁體|繁中|泰语|泰語|日语|日語|马来语|馬來語|马来|ms|zh|zh-tw|en|th|ja)\s*[:：]\s*(.*)$/i;
        // 排除词标签：命中这些词时跳过本条（防止"作者的名字"误触发"我是Daola"）
        const excludeRe = /^(exclude|排除|不含|except|除开)\s*[:：]\s*(.*)$/i;
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;
            const tokens = trimmed.split(',');
            const qRaw = (tokens.shift() || '').trim();
            if (!qRaw) continue;
            const questions = qRaw.split(/[\/|]/).map(s => s.trim()).filter(Boolean);
            if (!questions.length) continue;

            const responses = {};
            const excludes = [];
            let cur = null;
            for (const tk of tokens) {
                const t = tk.trim();
                const em = t.match(excludeRe);
                if (em) {
                    (em[2] || '').split(/[\/|、]/).map(s => s.trim()).filter(Boolean).forEach(s => excludes.push(s));
                    cur = null;
                    continue;
                }
                const m = t.match(tagRe);
                if (m) {
                    cur = this.LANG_MAP[m[1].toLowerCase()] || null;
                    const content = (m[2] || '').trim();
                    if (cur && content) (responses[cur] = responses[cur] || []).push(content);
                    continue;
                }
                if (cur && t) (responses[cur] = responses[cur] || []).push(t);
            }
            if (!Object.keys(responses).length) continue;
            out.push({ questions, responses, excludes });
        }
        return out;
    },

    _escapeRe(s) {
        return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    },

    /**
     * 查询扩展库。命中返回对应语言的一条随机回答，否则返回 null。
     * @param {string} text 用户输入
     * @param {string} lang 当前界面语言代码
     * @param {boolean} strict 严格模式：只认用户显式定义的完整问法（用于优先于内置库）
     */
    query(text, lang, strict) {
        if (!this.entries.length) return null;
        const lower = String(text || '').toLowerCase();
        if (!lower.trim()) return null;

        const hasFingo = typeof Fingo !== 'undefined' && Fingo && typeof Fingo._keywordMatched === 'function';
        let normalized = lower, compact = lower;
        if (hasFingo) {
            if (typeof Fingo._normalizeInputText === 'function') normalized = Fingo._normalizeInputText(lower);
            if (typeof Fingo._compactText === 'function') compact = Fingo._compactText(normalized);
        }
        const stripPunct = s => String(s).toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
        const lowerCompact = stripPunct(lower);

        let best = null;
        let bestLen = -1;
        for (const entry of this.entries) {
            // 排除词优先：输入含有指向第三方的词（如"作者/开发/创始"）时，
            // 直接跳过本条目，避免"作者的名字"误触发"我是 Daola"这类身份回答。
            if (entry.excludes && entry.excludes.length) {
                let excluded = false;
                for (const ex of entry.excludes) {
                    const exl = String(ex).toLowerCase();
                    if (!exl) continue;
                    // 中文用去标点包含，英文用词边界，避免"name"误伤无关词
                    if (/^[a-z0-9 ]+$/.test(exl)) {
                        if (new RegExp(`(^|\\b)${this._escapeRe(exl)}(\\b|$)`, 'i').test(lower)) { excluded = true; break; }
                    } else if (lower.includes(exl) || lowerCompact.includes(String(ex).replace(/[\s\p{P}\p{S}]/gu, ''))) {
                        excluded = true; break;
                    }
                }
                if (excluded) continue;
            }
            let matchedLen = 0;
            for (const q of entry.questions) {
                let hit = false;
                if (strict) {
                    hit = this._strictMatch(lower, normalized, compact, lowerCompact, q, stripPunct);
                } else if (hasFingo && Fingo._keywordMatched(lower, normalized, compact, q)) {
                    hit = true;
                } else if (!hasFingo) {
                    const ql = String(q).toLowerCase();
                    hit = lower.includes(ql) || ql.includes(lower) || lowerCompact.includes(stripPunct(q));
                }
                if (hit) { matchedLen = Math.max(matchedLen, String(q).length); }
            }
            if (!matchedLen) continue;
            // 命中的问法越长越具体："什么是算法复杂度" 不应被 "什么是算法" 抢答
            if (matchedLen > bestLen) { best = entry; bestLen = matchedLen; }
        }
        if (!best) return null;
        const pool = best.responses[lang] || best.responses.en || best.responses.zh;
        if (pool && pool.length) return pool[Math.floor(Math.random() * pool.length)];
        return null;
    },

    /** 严格匹配：只认完整问法（相等或明确包含），避免单字误命中。 */
    _strictMatch(lower, normalized, compact, lowerCompact, question, stripPunct) {
        const q = String(question || '').toLowerCase().trim();
        if (!q) return false;
        const strip = stripPunct;
        const textForms = [lower, normalized, compact, lowerCompact].filter(Boolean);
        const qForms = [q, strip(q)].filter(Boolean);
        for (const t of textForms) {
            for (const qf of qForms) {
                if (t === qf) return true;
                // 较短一方至少 2 个字符才接受包含，杜绝单字误命中
                const min = Math.min(t.length, qf.length);
                if (min < 2) continue;
                const isAscii = /^[a-z0-9 ]+$/.test(qf);
                if (isAscii) {
                    // 英文按词边界判断，避免 "hi" 命中 "this"
                    let pos = 0;
                    while ((pos = t.indexOf(qf, pos)) >= 0) {
                        const before = pos === 0 ? '' : t[pos - 1];
                        const after = (pos + qf.length >= t.length) ? '' : t[pos + qf.length];
                        if (!/[a-z0-9]/i.test(before) && !/[a-z0-9]/i.test(after)) return true;
                        pos++;
                    }
                } else if (t.includes(qf) || qf.includes(t)) {
                    return true;
                }
            }
        }
        return false;
    },

    _restoreCache() {
        try {
            const raw = (typeof localStorage !== 'undefined') && localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                const parsed = this.parse(raw);
                if (parsed.length) this.entries = parsed;
            }
        } catch (e) { /* 存储不可用时忽略 */ }
    },

    _saveCache(raw) {
        try {
            if (typeof localStorage !== 'undefined') localStorage.setItem(this.STORAGE_KEY, raw);
        } catch (e) { /* 存储不可用时忽略 */ }
    }
};

if (typeof globalThis !== 'undefined') globalThis.DaolaCustomQA = DaolaCustomQA;
