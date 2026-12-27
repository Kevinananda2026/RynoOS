/**
 * 打字练习（Typing Practice）应用
 *
 * 纯本地实现，不联网、不收集任何个人信息（仅在本机内存/可选 localStorage 存聚合打字统计）。
 *
 * 功能：
 * - 显示练习句子；当前应输入的字母高亮（白），已输入字母变绿。
 * - 按错按键时，对应字母短暂变红后恢复颜色（不前进）。
 * - 顶部显示正确率（正确按键 / 总按键）。
 * - 60% 屏幕键盘（PAW-60 RGB）：练习语言为拉丁字母时，高亮下一个应敲的实体键；每次击键灯光反馈。
 * - 练习语言支持：简体中文 / 繁體中文 / English / ไทย / 日本語（句子库见 typing-sentences.js，500+ 句，全部中性合规）。
 *
 * 全局对象：TypingPracticeApp（单例，由 WindowManager 挂载）
 */
const TypingPracticeApp = {
    windowId: null,
    container: null,
    frame: null,

    // 练习语言 → 句子库键
    lang: 'en',
    sentenceList: [],
    sentencePos: -1,
    target: '',
    index: 0,
    totalKeystrokes: 0,
    errors: 0,
    completed: false,

    charEls: [],
    keyEls: {},

    _capture: null,
    _skipNextInput: false,
    _unsubLang: null,
    _timers: [],

    // OS 语言 → 练习语言键
    OS_LANG_MAP: { 'zh': 'zh', 'zh-TW': 'zhTW', 'en': 'en', 'th': 'th', 'ja': 'ja' },

    LANG_OPTIONS: [
        { key: 'zh', label: '简体中文' },
        { key: 'zhTW', label: '繁體中文' },
        { key: 'en', label: 'English' },
        { key: 'th', label: 'ไทย' },
        { key: 'ja', label: '日本語' }
    ],

    // 60% 配列： [显示标签, 匹配字符, {可选宽度}]
    KB_ROWS: [
        [['`','`'],['1','1'],['2','2'],['3','3'],['4','4'],['5','5'],['6','6'],['7','7'],['8','8'],['9','9'],['0','0'],['-','-'],['=','='],['⌫','back',{w:2}]],
        [['Tab','tab',{w:1.5}],['Q','q'],['W','w'],['E','e'],['R','r'],['T','t'],['Y','y'],['U','u'],['I','i'],['O','o'],['P','p'],['[','['],[']',']'],['\\','\\',{w:1.5}]],
        [['Caps','caps',{w:1.75}],['A','a'],['S','s'],['D','d'],['F','f'],['G','g'],['H','h'],['J','j'],['K','k'],['L','l'],[';',';'],["'","'"],['Enter','enter',{w:2.25}]],
        [['Shift','shift',{w:2.25}],['Z','z'],['X','x'],['C','c'],['V','v'],['B','b'],['N','n'],['M','m'],[',',','],['.','.'],['/','/'],['Shift','shift',{w:2.25}]],
        [['Ctrl','ctrl',{w:1.25}],['Win','win',{w:1.25}],['Alt','alt',{w:1.25}],['Space',' ',{w:6.25}],['Alt','alt',{w:1.25}],['Fn','fn',{w:1.25}],['▤','menu',{w:1.25}],['Ctrl','ctrl',{w:1.25}]]
    ],

    init(windowId) {
        this.windowId = windowId || `window-${Date.now()}`;
        this.container = document.getElementById(`${this.windowId}-content`);
        this.injectStyles();

        // 初始练习语言跟随系统语言
        this.lang = this.OS_LANG_MAP[State && State.currentLang] || 'en';
        this._loadList();

        // 重置会话统计
        this.totalKeystrokes = 0;
        this.errors = 0;
        this.completed = false;

        this.render();

        this._unsubLang?.();
        this._unsubLang = State && State.on && State.on('languageChange', () => {
            if (this.container && this.container.isConnected) this._localize();
        });
        return true;
    },

    openData() { this.render(); },

    beforeClose() {
        this._timers.forEach((id) => clearTimeout(id));
        this._timers = [];
        this._unsubLang?.();
        this._unsubLang = null;
        if (this.frame && typeof this.frame.destroy === 'function') {
            this.frame.destroy();
            this.frame = null;
        }
        this.container = null;
        this.windowId = null;
        return true;
    },

    _loadList() {
        const all = (typeof window.TYPING_SENTENCES !== 'undefined') ? window.TYPING_SENTENCES : null;
        this.sentenceList = (all && Array.isArray(all[this.lang]) && all[this.lang].length) ? all[this.lang] : ['the quick brown fox jumps over the lazy dog'];
        this.sentencePos = -1;
    },

    _randomSentence() {
        if (this.sentenceList.length === 0) return '';
        if (this.sentenceList.length === 1) return this.sentenceList[0];
        let i;
        do { i = Math.floor(Math.random() * this.sentenceList.length); } while (i === this.sentencePos);
        this.sentencePos = i;
        return this.sentenceList[i];
    },

    render() {
        if (!this.container) return;
        this.container.classList.add('tp-app');
        this.container.innerHTML = `
            <div class="tp-topbar">
                <div class="tp-hint" id="tp-hint"></div>
                <div class="tp-acc-wrap">
                    <span class="tp-acc-label" id="tp-acc-label"></span>
                    <span class="tp-acc" id="tp-accuracy">100%</span>
                </div>
            </div>

            <div class="tp-sentence-card">
                <div class="tp-sentence" id="tp-sentence"></div>
                <div class="tp-nextchip-wrap">
                    <span class="tp-next-label" id="tp-next-label"></span>
                    <span class="tp-next-chip" id="tp-nextchip"> </span>
                </div>
            </div>

            <div class="tp-controls">
                <label class="tp-lang-label" id="tp-lang-label"></label>
                <select id="tp-lang" class="tp-select">
                    ${this.LANG_OPTIONS.map(o => `<option value="${o.key}" ${o.key === this.lang ? 'selected' : ''}>${o.label}</option>`).join('')}
                </select>
                <button id="tp-next" class="tp-btn">${t('typingPractice.next')}</button>
                <button id="tp-restart" class="tp-btn tp-btn-ghost">${t('typingPractice.restart')}</button>
            </div>

            <div class="tp-keyboard" id="tp-keyboard"></div>

            <div class="tp-privacy" id="tp-privacy"></div>

            <input class="tp-capture" id="tp-capture" type="text" autocomplete="off"
                   autocorrect="off" autocapitalize="off" spellcheck="false" aria-hidden="true" />
        `;

        this._localize();
        this._renderKeyboard();
        this._bind();

        // 载入第一句
        this._loadSentence(this._randomSentence());
        this._updateAccuracy();

        // 聚焦隐藏输入框（用于捕获真实键盘 / IME）
        const focusCapture = () => { try { this._capture && this._capture.focus({ preventScroll: true }); } catch (_) {} };
        setTimeout(focusCapture, 60);
    },

    _localize() {
        const set = (id, txt) => { const el = this.container.querySelector('#' + id); if (el) el.textContent = txt; };
        set('tp-hint', t('typingPractice.hint'));
        set('tp-acc-label', t('typingPractice.accuracy'));
        set('tp-next-label', t('typingPractice.nextLabel'));
        set('tp-lang-label', t('typingPractice.langLabel'));
        set('tp-privacy', t('typingPractice.privacy'));
        const nextBtn = this.container.querySelector('#tp-next');
        if (nextBtn) nextBtn.textContent = t('typingPractice.next');
        const restartBtn = this.container.querySelector('#tp-restart');
        if (restartBtn) restartBtn.textContent = t('typingPractice.restart');
    },

    _renderKeyboard() {
        const kb = this.container.querySelector('#tp-keyboard');
        if (!kb) return;
        const MOD = ['tab','caps','shift','ctrl','win','alt','fn','menu','enter','back'];
        kb.innerHTML = this.KB_ROWS.map((row) =>
            `<div class="tp-kb-row">` + row.map(([label, val, opt]) => {
                const w = (opt && opt.w) || 1;
                const isMod = MOD.includes(val);
                return `<div class="tp-key${isMod ? ' tp-key-mod' : ''}" data-key="${this._escAttr(val)}" style="flex:${w}">${label}</div>`;
            }).join('') + `</div>`
        ).join('') + `<div class="tp-kb-brand">PAW-60 RGB</div>`;
        this.keyEls = {};
        kb.querySelectorAll('.tp-key').forEach((el) => { this.keyEls[(el.dataset.key || '').toLowerCase()] = el; });
    },

    _bind() {
        this._capture = this.container.querySelector('#tp-capture');

        this._onKeyDown = (e) => {
            if (this.completed) {
                if (e.key === 'Enter') { e.preventDefault(); this._nextSentence(); }
                return;
            }
            if (e.isComposing || e.key === 'Process') return;       // 交给 IME 合成
            if (e.ctrlKey || e.metaKey || e.altKey) return;          // 放行系统快捷键
            if (e.key === 'Tab') { e.preventDefault(); return; }     // 防止焦点丢失
            if (e.key.length !== 1) return;                          // 忽略 Shift / 方向键等
            this._handleChar(e.key);
        };
        this._onCompEnd = (e) => {
            const data = e.data || '';
            this._skipNextInput = true;
            for (const ch of data) this._handleChar(ch);
        };
        this._onInput = () => {
            if (this._skipNextInput) { this._skipNextInput = false; return; }
        };

        this._capture.addEventListener('keydown', this._onKeyDown);
        this._capture.addEventListener('compositionend', this._onCompEnd);
        this._capture.addEventListener('input', this._onInput);

        // 点击任意处重新聚焦输入框，保证键盘捕获
        this._onContainerClick = () => { try { this._capture.focus({ preventScroll: true }); } catch (_) {} };
        this.container.addEventListener('click', this._onContainerClick);

        const langSel = this.container.querySelector('#tp-lang');
        this._onLangChange = () => { this._setLang(langSel.value); };
        langSel.addEventListener('change', this._onLangChange);

        const nextBtn = this.container.querySelector('#tp-next');
        this._onNext = () => { this._nextSentence(); try { this._capture.focus({ preventScroll: true }); } catch (_) {} };
        nextBtn.addEventListener('click', this._onNext);

        const restartBtn = this.container.querySelector('#tp-restart');
        this._onRestart = () => { this._restart(); try { this._capture.focus({ preventScroll: true }); } catch (_) {} };
        restartBtn.addEventListener('click', this._onRestart);
    },

    _setLang(lang) {
        if (!lang || lang === this.lang) return;
        this.lang = lang;
        this._loadList();
        this.totalKeystrokes = 0;
        this.errors = 0;
        this.completed = false;
        this._loadSentence(this._randomSentence());
        this._updateAccuracy();
        try { this._capture.focus({ preventScroll: true }); } catch (_) {}
    },

    _loadSentence(text) {
        this.target = text || '';
        this.index = 0;
        this.completed = false;
        const sent = this.container.querySelector('#tp-sentence');
        if (!sent) return;
        sent.innerHTML = this.target.split('').map((c, i) =>
            `<span class="tp-char${i === 0 ? ' current' : ''}" data-i="${i}">${this._escHtml(c)}</span>`
        ).join('');
        this.charEls = Array.from(sent.querySelectorAll('.tp-char'));
        this._updateNextChip();
        this._highlightExpectedKey();
    },

    _updateNextChip() {
        const chip = this.container.querySelector('#tp-nextchip');
        if (!chip) return;
        if (this.completed) { chip.textContent = '✓'; chip.classList.add('tp-next-done'); return; }
        const ch = this.target[this.index] || ' ';
        chip.textContent = ch === ' ' ? '␣' : ch;
        chip.classList.remove('tp-next-done');
    },

    _highlightExpectedKey() {
        Object.values(this.keyEls).forEach((el) => el.classList.remove('expected'));
        if (this.completed || this.index >= this.target.length) return;
        const ch = this.target[this.index];
        const el = this.keyEls[(ch || '').toLowerCase()] || this.keyEls[ch];
        if (el) el.classList.add('expected');
    },

    _handleChar(ch) {
        if (this.completed || this.index >= this.target.length) return;
        const expected = this.target[this.index];
        this.totalKeystrokes++;

        const match = this._isLetter(ch) && this._isLetter(expected)
            ? ch.toLowerCase() === expected.toLowerCase()
            : ch === expected;

        if (match) {
            const el = this.charEls[this.index];
            if (el) { el.classList.remove('current'); el.classList.add('done'); }
            this.index++;
            this._flashKey(ch, true);
            if (this.index >= this.target.length) {
                this._complete();
            } else {
                if (this.charEls[this.index]) this.charEls[this.index].classList.add('current');
                this._updateNextChip();
                this._highlightExpectedKey();
            }
        } else {
            this.errors++;
            const el = this.charEls[this.index];
            if (el) {
                el.classList.add('wrong');
                const tid = setTimeout(() => { el.classList.remove('wrong'); }, 450);
                this._timers.push(tid);
            }
            this._flashKey(ch, false);
        }
        this._updateAccuracy();
    },

    _flashKey(ch, ok) {
        let el = this.keyEls[(ch || '').toLowerCase()] || this.keyEls[ch];
        if (!el) el = this.keyEls[' ']; // 非拉丁字母：用空格键作通用反馈
        if (!el) return;
        const cls = ok ? 'lit' : 'wrongkey';
        el.classList.add(cls);
        const tid = setTimeout(() => { el.classList.remove(cls); }, 160);
        this._timers.push(tid);
    },

    _complete() {
        this.completed = true;
        const sent = this.container.querySelector('#tp-sentence');
        if (sent) sent.classList.add('tp-sentence-done');
        this._updateNextChip();
        this._highlightExpectedKey();
        this._beep();
    },

    _nextSentence() {
        const sent = this.container.querySelector('#tp-sentence');
        if (sent) sent.classList.remove('tp-sentence-done');
        this._loadSentence(this._randomSentence());
    },

    _restart() {
        this.totalKeystrokes = 0;
        this.errors = 0;
        this.completed = false;
        const sent = this.container.querySelector('#tp-sentence');
        if (sent) sent.classList.remove('tp-sentence-done');
        this._loadSentence(this._randomSentence());
        this._updateAccuracy();
        try { this._capture.focus({ preventScroll: true }); } catch (_) {}
    },

    _updateAccuracy() {
        const acc = this.totalKeystrokes > 0
            ? Math.round(((this.totalKeystrokes - this.errors) / this.totalKeystrokes) * 100)
            : 100;
        const el = this.container.querySelector('#tp-accuracy');
        if (el) el.textContent = acc + '%';
    },

    _beep() {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            const ctx = new AC();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 660;
            gain.gain.value = 0.04;
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start();
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
            osc.stop(ctx.currentTime + 0.2);
            setTimeout(() => { try { ctx.close(); } catch (_) {} }, 300);
        } catch (_) {}
    },

    _isLetter(ch) { return typeof ch === 'string' && ch.length === 1 && /[a-zA-Z]/.test(ch); },
    _escHtml(c) {
        return String(c).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    },
    _escAttr(c) { return String(c).replace(/"/g, '&quot;'); },

    injectStyles() {
        if (document.getElementById('typing-practice-app-styles')) return;
        const style = document.createElement('style');
        style.id = 'typing-practice-app-styles';
        style.textContent = `
        .tp-app { padding: 18px 20px 14px; height: 100%; box-sizing: border-box; display: flex; flex-direction: column;
                  color: #e6f0e6; font-family: inherit; gap: 12px; }
        .tp-topbar { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
        .tp-hint { font-size: 12px; color: #8fa398; line-height: 1.5; max-width: 70%; }
        .tp-acc-wrap { text-align: right; flex-shrink: 0; }
        .tp-acc-label { display: block; font-size: 12px; color: #8fa398; }
        .tp-acc { font-size: 30px; font-weight: 700; color: #7CFFB0; line-height: 1.1; font-variant-numeric: tabular-nums; }

        .tp-sentence-card { background: rgba(20,30,22,0.85); border: 1px solid rgba(124,255,176,0.14);
                  border-radius: 16px; padding: 20px 22px; box-shadow: 0 8px 24px rgba(0,0,0,0.35); }
        .tp-sentence { font-size: 26px; line-height: 1.7; letter-spacing: .5px; word-break: break-word; min-height: 46px; }
        .tp-sentence.tp-sentence-done { box-shadow: inset 0 0 0 1px rgba(124,255,176,0.4); border-radius: 10px; }
        .tp-char { color: #8a948a; transition: color .15s ease, background .15s ease; border-radius: 4px; padding: 0 1px; }
        .tp-char.current { color: #ffffff; background: rgba(124,255,176,0.18); text-decoration: underline; text-underline-offset: 4px; }
        .tp-char.done { color: #7CFFB0; }
        .tp-char.wrong { color: #ff5a5a !important; background: rgba(255,90,90,0.18); }

        .tp-nextchip-wrap { display: flex; align-items: center; gap: 10px; margin-top: 14px; }
        .tp-next-label { font-size: 12px; color: #8fa398; }
        .tp-next-chip { min-width: 38px; height: 38px; padding: 0 10px; display: inline-flex; align-items: center; justify-content: center;
                  background: rgba(124,255,176,0.12); border: 1px solid rgba(124,255,176,0.4); border-radius: 10px;
                  font-size: 22px; color: #eafff2; font-weight: 600; }
        .tp-next-chip.tp-next-done { color: #7CFFB0; border-color: #7CFFB0; }

        .tp-controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .tp-lang-label { font-size: 13px; color: #b9c7bd; }
        .tp-select { background: #16221a; color: #e6f0e6; border: 1px solid rgba(124,255,176,0.3); border-radius: 8px;
                  padding: 6px 10px; font-size: 13px; outline: none; }
        .tp-btn { background: linear-gradient(180deg,#9dffc6,#5fe39a); color: #06210f; border: none; border-radius: 8px;
                  padding: 7px 16px; font-size: 13px; font-weight: 600; cursor: pointer; }
        .tp-btn:hover { filter: brightness(1.05); }
        .tp-btn-ghost { background: transparent; color: #b9c7bd; border: 1px solid rgba(124,255,176,0.3); }

        .tp-keyboard { margin-top: auto; background: linear-gradient(180deg,#0f1712,#0a0f0c); border-radius: 14px;
                  padding: 12px 12px 10px; border: 1px solid rgba(124,255,176,0.12); box-shadow: 0 10px 28px rgba(0,0,0,0.45); position: relative; }
        .tp-kb-row { display: flex; gap: 5px; margin-bottom: 5px; }
        .tp-key { flex: 1; height: 38px; min-width: 0; display: flex; align-items: center; justify-content: center;
                  background: linear-gradient(180deg,#e8f7ec,#bfe9cd); color: #143a26; border-radius: 7px; font-size: 12px;
                  box-shadow: 0 2px 0 rgba(0,0,0,0.35); user-select: none; transition: background .08s, box-shadow .08s, transform .08s; }
        .tp-key-mod { background: linear-gradient(180deg,#3fae74,#2c8a59); color: #eafff2; }
        .tp-key.expected { outline: 2px solid #7CFFB0; box-shadow: 0 0 10px rgba(124,255,176,0.8); }
        .tp-key.lit { background: #7CFFB0 !important; color: #06210f !important; transform: translateY(1px); box-shadow: 0 0 12px rgba(124,255,176,0.9); }
        .tp-key.wrongkey { background: #ff5a5a !important; color: #fff !important; }
        .tp-kb-brand { position: absolute; right: 12px; bottom: 4px; font-size: 10px; color: rgba(124,255,176,0.6); letter-spacing: 1px; }

        .tp-privacy { font-size: 11px; color: #6f7d72; text-align: center; }
        .tp-capture { position: absolute; width: 1px; height: 1px; opacity: 0; left: -9999px; border: 0; padding: 0; }
        `;
        document.head.appendChild(style);
    }
};

window.TypingPracticeApp = TypingPracticeApp;
