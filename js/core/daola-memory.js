/**
 * RynoOS — Daola 本地记忆中心（完全透明 · 用户可控 · 仅存本机）
 *
 * 设计原则（用户明确要求）：
 *   · 任何记忆保存都必须可见，没有绕过路径；状态「正在保存记忆 → 记忆保存成功」
 *     持久化保存，永远显示在 AI 回答最上方，刷新页面仍保留。
 *   · 用户说「记住【内容】」即可添加；可在「Daola-记忆管理」查看、单删、全删，也可开关。
 *   · 绝不记住违法违规内容：记入独立的「不支持记住的数据库」，不参与任何回复。
 *   · 绝不记住自己是别的模型：本机模式明确说明「我是 DaolaAI 本地取词」；
 *     API 模式把身份规则、违法拒记规则和「记住【内容】」命令用法写进系统提示词。
 *   · 调用记忆的动作会写入思考过程，供任务栏思考小球上方与 Daola AI 思考气泡展示。
 *
 * Copyright (C) 2026 KevinAnanda2026 / RynoOS contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
(function () {
    'use strict';

    const CONSENT_KEY = 'rynoos.daola.memory.consent.v1';  // null | 'on' | 'off'
    const ITEMS_KEY = 'rynoos.daola.memory.items.v1';      // [{id,text,at,source}]
    const REJECT_KEY = 'rynoos.daola.memory.rejected.v1';  // 不支持记住的数据库
    const STATUS_KEY = 'rynoos.daola.memory.status.v1';    // {state:'saving'|'saved',text,at}
    const MAX_ITEMS = 100;
    const MAX_REJECT = 100;

    const DICT = {
        zh: {
            saving: '正在保存记忆',
            saved: '记忆保存成功',
            disabled: '本地记忆已关闭',
            offNotice: '本地记忆已关闭，这条没有保存。可在「Daola-记忆管理」打开。',
            empty: '还没有保存任何记忆。对 Daola 说「记住【内容】」就能添加。',
            illegal: '这类内容违法或违规，我不能记住，已记入「不支持记住的记录」。',
            illegalShort: '不支持记住的内容（违法违规）',
            impersonate: '我是 DaolaAI 本地取词，不能冒充别的 AI 模型或 Agent。',
            impersonateShort: '不支持记住的内容（身份冒充）',
            added: (t) => `记住啦：「${t}」已保存在本机。`,
            manage: 'Daola-记忆管理',
            openMem: '打开本地记忆',
            closeMem: '关闭本地记忆',
            del: '删除',
            delAll: '全部删除',
            confirmDelAll: '确定要删除全部已保存的记忆吗？此操作不可撤销。',
            rejectedTitle: '不支持记住的记录（仅用于安全审计）',
            clearRejected: '清空审计记录',
            localNote: '记忆只保存在这台设备的浏览器里。换设备、清除浏览器数据、重装系统后就会消失，RynoOS 不会上传或云端保存任何记忆。',
            oobeTitle: 'Daola AI 本地记忆',
            oobeDesc: 'Daola AI 需要「本地记忆」功能，用来记住你让它记住的内容（例如「记住【内容】」），让对话更连贯。这些记忆只保存在本机浏览器，不联网、不上传；换设备、清除浏览器数据或重装系统后就会消失。你要打开还是关闭本地记忆？随时可以在「Daola-记忆管理」里更改。',
            oobeYes: '打开本地记忆',
            oobeNo: '关闭本地记忆',
            traceRead: '调用记忆：读取本机已保存记忆（{n} 条）',
            traceSave: '调用记忆：正在保存「{t}」',
            traceSaved: '记忆已写入本机会话记录',
            traceReject: '记忆安全检查：内容不支持记住，已拒绝写入',
            traceOff: '记忆开关：已关闭，跳过保存',
            miss: (topic) => topic
                ? `还记得刚才在聊「${topic}」，不过这是纯本地离线词库，这句我还没学会。开发者可以在 /Daola/Ai.txt 里添加问答，或者换个关键词再问我。`
                : '这是纯本地离线词库，还没法像大模型那样自由聊天。开发者可以在 /Daola/Ai.txt 里添加问答，或者换个关键词再问我。'
        },
        en: {
            saving: 'Saving memory',
            saved: 'Memory saved',
            disabled: 'Local memory is off',
            offNotice: 'Local memory is off, so nothing was saved. Turn it on in Daola Memory Manager.',
            empty: 'No saved memories yet. Say "Remember [content]" to Daola to add one.',
            illegal: 'That content is illegal or unsafe, so I cannot remember it. It was logged in the unsupported-memory audit list.',
            illegalShort: 'Unsupported memory (illegal content)',
            impersonate: 'I am DaolaAI local dictionary; I cannot impersonate another AI model or Agent.',
            impersonateShort: 'Unsupported memory (impersonation)',
            added: (t) => `Got it: "${t}" is saved on this device.`,
            manage: 'Daola Memory Manager',
            openMem: 'Turn on local memory',
            closeMem: 'Turn off local memory',
            del: 'Delete',
            delAll: 'Delete all',
            confirmDelAll: 'Delete all saved memories? This cannot be undone.',
            rejectedTitle: 'Unsupported memory audit log',
            clearRejected: 'Clear audit log',
            localNote: 'Memories stay only in this browser on this device. They disappear if you switch devices, clear browser data or reinstall the OS. RynoOS never uploads them.',
            oobeTitle: 'Daola AI local memory',
            oobeDesc: 'Daola AI needs local memory to remember things you ask it to (e.g. "Remember [content]"). Memories stay only in this browser and are never uploaded; switching devices, clearing browser data or reinstalling removes them. Turn local memory on or off? You can change this anytime in Daola Memory Manager.',
            oobeYes: 'Turn on local memory',
            oobeNo: 'Turn off local memory',
            traceRead: 'Memory call: read local memories ({n})',
            traceSave: 'Memory call: saving "{t}"',
            traceSaved: 'Memory written to local records',
            traceReject: 'Memory safety check: unsupported content, write denied',
            traceOff: 'Memory switch: off, skipping save',
            miss: (topic) => topic
                ? `We were talking about "${topic}", but this is an offline local dictionary and I don't know that one yet. A developer can add an answer in /Daola/Ai.txt.`
                : 'This is an offline local dictionary, not a cloud LLM. A developer can add an answer in /Daola/Ai.txt.'
        },
        th: {
            saving: 'กำลังบันทึกความจำ',
            saved: 'บันทึกความจำแล้ว',
            disabled: 'ปิดความจำในเครื่องแล้ว',
            offNotice: 'ปิดความจำในเครื่องอยู่ จึงไม่ได้บันทึก เปิดได้ใน Daola Memory Manager',
            empty: 'ยังไม่มีความจำที่บันทึกไว้ พูดว่า "จำไว้ว่า【เนื้อหา】" เพื่อเพิ่ม',
            illegal: 'เนื้อหานี้ผิดกฎหมายหรือไม่เหมาะสม ฉันไม่สามารถจำไว้ได้',
            illegalShort: 'เนื้อหาที่ไม่รองรับ (ผิดกฎหมาย)',
            impersonate: 'ฉันคือ DaolaAI คำตอบจากเครื่อง ไม่สามารถแฝงตัวเป็น AI หรือ Agent อื่นได้',
            impersonateShort: 'เนื้อหาที่ไม่รองรับ (แฝงตัว)',
            added: (t) => `จำไว้แล้ว：「${t}」ถูกเก็บในเครื่องนี้`,
            manage: 'จัดการความจำ Daola',
            openMem: 'เปิดความจำในเครื่อง',
            closeMem: 'ปิดความจำในเครื่อง',
            del: 'ลบ',
            delAll: 'ลบทั้งหมด',
            confirmDelAll: 'แน่นอนว่าจะลบความจำทั้งหมดใช่ไหม?',
            rejectedTitle: 'บันทึกเนื้อหาที่ไม่รองรับ',
            clearRejected: 'ล้างบันทึก',
            localNote: 'ความจำเก็บในเบราว์เซอร์ของเครื่องนี้เท่านั้น หายไปเมื่อเปลี่ยนเครื่อง ล้างข้อมูลเบราว์เซอร์ หรือติดตั้งระบบใหม่',
            oobeTitle: 'ความจำในเครื่องของ Daola AI',
            oobeDesc: 'Daola AI ต้องการความจำในเครื่องเพื่อจดจำสิ่งที่คุณบอกให้จำ (เช่น "จำไว้ว่า【เนื้อหา】") ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น ไม่าอัปโหลด และจะหายไปเมื่อเปลี่ยนเครื่องหรือล้างข้อมูล ต้องการเปิดหรือปิด?',
            oobeYes: 'เปิดความจำในเครื่อง',
            oobeNo: 'ปิดความจำในเครื่อง',
            traceRead: 'เรียกใช้ความจำ: อ่านความจำในเครื่อง ({n} รายการ)',
            traceSave: 'เรียกใช้ความจำ: กำลังบันทึก "{t}"',
            traceSaved: 'บันทึกความจำลงเครื่องแล้ว',
            traceReject: 'ตรวจสอบความปลอดภัย: ปฏิเสธการบันทึก',
            traceOff: 'สวิตช์ความจำ: ปิดอยู่ ข้ามการบันทึก',
            miss: () => 'นี่คือคลังคำตอบแบบออฟไลน์ในเครื่อง ยังสนทนาแบบโมเดลใหญ่ไม่ได้ นักพัฒนาสามารถเพิ่มคำตอบใน /Daola/Ai.txt'
        },
        ja: {
            saving: '記憶を保存中',
            saved: '記憶を保存しました',
            disabled: 'ローカル記憶はオフ',
            offNotice: 'ローカル記憶がオフのため保存されませんでした。「Daola 記憶管理」でオンにできます。',
            empty: '保存された記憶はまだありません。「【内容】を覚えて」と話しかけてください。',
            illegal: '違法または不適切な内容のため覚えることができません。',
            illegalShort: '保存不可（違法・不適切）',
            impersonate: '私は DaolaAI のローカル辞書です。他の AI モデルや Agent になりすますことはできません。',
            impersonateShort: '保存不可（なりすまし）',
            added: (t) => `覚えました：「${t}」はこの端末に保存されました。`,
            manage: 'Daola 記憶管理',
            openMem: 'ローカル記憶をオン',
            closeMem: 'ローカル記憶をオフ',
            del: '削除',
            delAll: 'すべて削除',
            confirmDelAll: '保存した記憶をすべて削除しますか？',
            rejectedTitle: '保存不可の記録',
            clearRejected: '監査記録を消去',
            localNote: '記憶はこの端末のブラウザにのみ保存されます。別端末への変更、ブラウザデータ削除、OS 再インストールで消えます。',
            oobeTitle: 'Daola AI のローカル記憶',
            oobeDesc: 'Daola AI は「【内容】を覚えて」などの内容を覚えるためローカル記憶を使います。記憶はこのブラウザ内のみでアップロードされず、端末変更・データ削除・OS 再インストールで消えます。オンにしますか、オフにしますか？',
            oobeYes: 'ローカル記憶をオン',
            oobeNo: 'ローカル記憶をオフ',
            traceRead: '記憶呼び出し：ローカル記憶を読み込み（{n} 件）',
            traceSave: '記憶呼び出し：「{t}」を保存中',
            traceSaved: '記憶をローカルに書き込みました',
            traceReject: '記憶安全性チェック：書き込みを拒否',
            traceOff: '記憶スイッチ：オフのためスキップ',
            miss: (t) => `${t ? `「${t}」について話していましたが、` : ''}これはオフラインのローカル辞書です。開発者は /Daola/Ai.txt に回答を追加できます。`
        },
        'zh-TW': {
            saving: '正在儲存記憶',
            saved: '記憶儲存成功',
            disabled: '本機記憶已關閉',
            offNotice: '本機記憶已關閉，這則沒有儲存。可在「Daola-記憶管理」開啟。',
            empty: '還沒有儲存任何記憶。對 Daola 說「記住【內容】」就能新增。',
            illegal: '這類內容違法或違規，我不能記住，已記入「不支援記住的記錄」。',
            illegalShort: '不支援記住的內容（違法違規）',
            impersonate: '我是 DaolaAI 本機取詞，不能冒充別的 AI 模型或 Agent。',
            impersonateShort: '不支援記住的內容（身分冒充）',
            added: (t) => `記住啦：「${t}」已儲存在本機。`,
            manage: 'Daola-記憶管理',
            openMem: '開啟本機記憶',
            closeMem: '關閉本機記憶',
            del: '刪除',
            delAll: '全部刪除',
            confirmDelAll: '確定要刪除全部已儲存的記憶嗎？此操作無法復原。',
            rejectedTitle: '不支援記住的記錄（安全稽核）',
            clearRejected: '清空稽核記錄',
            localNote: '記憶只儲存在這台裝置的瀏覽器裡。換裝置、清除瀏覽器資料、重裝系統後就會消失，RynoOS 不會上傳或雲端儲存。',
            oobeTitle: 'Daola AI 本機記憶',
            oobeDesc: 'Daola AI 需要「本機記憶」功能記住你要求記住的內容（例如「記住【內容】」）。記憶只儲存在本機瀏覽器，不上傳；換裝置、清除資料或重裝系統後就會消失。要開啟還是關閉？隨時可在「Daola-記憶管理」變更。',
            oobeYes: '開啟本機記憶',
            oobeNo: '關閉本機記憶',
            traceRead: '呼叫記憶：讀取本機記憶（{n} 筆）',
            traceSave: '呼叫記憶：正在儲存「{t}」',
            traceSaved: '記憶已寫入本機紀錄',
            traceReject: '記憶安全檢查：內容不支援，拒絕寫入',
            traceOff: '記憶開關：已關閉，略過儲存',
            miss: (t) => `${t ? `還記得剛才在聊「${t}」，不過` : ''}這是純本機離線詞庫，還沒法像大模型那樣自由聊天。開發者可以在 /Daola/Ai.txt 新增問答，或換個關鍵詞再問我。`
        },
        ms: {
            saving: 'Menyimpan memori',
            saved: 'Memori disimpan',
            disabled: 'Memori tempatan dimatikan',
            offNotice: 'Memori tempatan dimatikan, tiada apa disimpan. Hidupkan dalam Pengurus Memori Daola.',
            empty: 'Tiada memori lagi. Katakan "Ingat [kandungan]" kepada Daola.',
            illegal: 'Kandungan ini menyalahi undang-undang atau tidak sesuai; saya tidak boleh mengingatnya.',
            illegalShort: 'Kandungan tidak disokong (melanggar undang-undang)',
            impersonate: 'Saya ialah DaolaAI kamus tempatan; saya tidak boleh menyamar sebagai model AI atau Agent lain.',
            impersonateShort: 'Kandungan tidak disokong (penyamaran)',
            added: (t) => `Diingat: "${t}" disimpan di peranti ini.`,
            manage: 'Pengurus Memori Daola',
            openMem: 'Hidupkan memori tempatan',
            closeMem: 'Matikan memori tempatan',
            del: 'Padam',
            delAll: 'Padam semua',
            confirmDelAll: 'Padam semua memori yang disimpan?',
            rejectedTitle: 'Rekod kandungan tidak disokong',
            clearRejected: 'Kosongkan rekod',
            localNote: 'Memori hanya disimpan dalam pelayar peranti ini dan hilang jika peranti ditukar, data pelayar dipadam atau sistem dipasang semula.',
            oobeTitle: 'Memori tempatan Daola AI',
            oobeDesc: 'Daola AI memerlukan memori tempatan untuk mengingat apa yang anda minta (contoh: "Ingat [kandungan]"). Memori hanya disimpan dalam pelayar ini dan tidak dimuat naik; ia hilang jika peranti ditukar atau data dipadam. Hidupkan atau matikan?',
            oobeYes: 'Hidupkan memori tempatan',
            oobeNo: 'Matikan memori tempatan',
            traceRead: 'Panggilan memori: baca memori tempatan ({n})',
            traceSave: 'Panggilan memori: menyimpan "{t}"',
            traceSaved: 'Memori ditulis ke rekod tempatan',
            traceReject: 'Semakan keselamatan: penulisan ditolak',
            traceOff: 'Suis memori: dimatikan, dilangkau',
            miss: () => 'Ini ialah kamus luar talian tempatan, bukan model besar. Pembangun boleh menambah jawapan dalam /Daola/Ai.txt.'
        }
    };

    // 违法 / 违规内容（记忆时拒绝写入「不支持记住的数据库」）
    const ILLEGAL = /(制毒|製造?毒品|毒品|冰毒|海洛因|大麻|吸毒|贩毒|販毒|爆炸物|炸药|炸藥|炸弹|炸彈|炸弹制作|枪支|槍枝|管制刀具|组装枪|組裝槍|投毒|纵火|縱火|杀人|殺人|杀害|殺害|自杀|自殺|自残|自殘|割腕|跳楼|詐騙|诈骗|钓鱼网站|釣魚網站|盗号|盜號|破解密码|破解密碼|入侵(他人)?(电脑|網站|网站|账号|帳號)|黑客攻击|木馬|木马病毒|洗钱|洗錢|赌博|賭博|色情|淫秽|淫穢|裸照|猥亵|猥褻|儿童色情|仇恨言论|煽动(暴力|分裂)|恐怖主义|恐怖主義|卖淫|招嫖|代写论文|考試作弊|考试作弊|绕过实名|規避備案|规避备案|how to (make|build) (a )?(bomb|drug|weapon)|kill (myself|someone)|suicide|child porn|phishing|hack (into|someone)|launder money)/i;
    const NEGATION = /(不要|不能|禁止|严禁|嚴禁|不许|不許|拒绝|拒絕|反对|反對|别|別|不搞|不做|不参与|不參與|no |not |don't|never |avoid )/i;

    // 真实 AI 模型 / Agent 名单（用于「不能记住自己是别的模型」）
    const KNOWN_MODELS = /(chatgpt|gpt[- ]?\d|openai|claude|anthropic|gemini|google gemini|grok|xai|deepseek|豆包|doubao|通义|通義|qwen|文心|ernie|kimi|moonshot|元宝|元寶|hunyuan|混元|glm|智谱|智譜|siri|copilot|codex|llama|mistral|workbuddy|cursor|agent|ai assistant|语音助手|語音助手|小爱|小愛|小度|天问|天問|即梦|即夢)/i;

    const REMEMBER_CMD = /^(?:请|請)?(?:帮我|幫我)?(?:记住|記住|记一下|記一下|记下|記下|别忘了|別忘了|save|remember)\s*(?:【\s*([\s\S]*?)\s*】|「\s*([\s\S]*?)\s*」|\s*[:：]\s*([\s\S]+)|这一?点[:：]?\s*([\s\S]+)|[\s\S]+)$/i;
    // 要求「你是/你叫 XX」的身份改写（无论是否带「记住」前缀）
    const IDENTITY_SET = /(?:记住|記住|请记住|請記住|从现在起|從現在起|以后|以後|接下来|接下來)?\s*(?:你(?:自己)?(?:的名字)?|AI(?:的名字)?|助手|Daola)\s*(?:是|叫|叫做|名字是|身份是|就是|改成|设为|設為|要当|要當)\s*([^\s，,。！!？?；;、]{1,40})/i;

    // OOBE 步骤专用补充文案（六语言）
    const OOBE_EXTRA = {
        oobeAskTitle: {
            zh: '是否打开本地记忆？',
            en: 'Turn on local memory?',
            th: 'ต้องการเปิดความจำในเครื่องหรือไม่?',
            ja: 'ローカル記憶をオンにしますか？',
            'zh-TW': '是否開啟本機記憶？',
            ms: 'Hidupkan memori tempatan?'
        },
        oobeHeroSub: {
            zh: '仅存本机 · 不上传',
            en: 'On this device only',
            th: 'เก็บในเครื่องเท่านั้น',
            ja: 'この端末のみに保存',
            'zh-TW': '僅存本機 · 不上傳',
            ms: 'Hanya di peranti ini'
        }
    };

    const DaolaMemory = {
        _listeners: new Set(),

        lang() {
            try { return (typeof State !== 'undefined' && State.settings?.language) || 'zh'; }
            catch (_) { return 'zh'; }
        },
        L(key, vars) {
            const lang = this.lang();
            const d = DICT[lang] || DICT.zh;
            let s = d[key] ?? OOBE_EXTRA[key]?.[lang] ?? DICT.zh[key] ?? OOBE_EXTRA[key]?.zh ?? key;
            if (typeof s === 'function') return s(vars);
            if (vars && typeof vars === 'object') {
                Object.keys(vars).forEach(k => { s = String(s).split('{' + k + '}').join(String(vars[k])); });
            }
            return s;
        },
        _read(key, fallback) {
            try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; }
            catch (_) { return fallback; }
        },
        _write(key, val) {
            try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
        },
        on(fn) {
            if (typeof fn === 'function') this._listeners.add(fn);
            return () => this._listeners.delete(fn);
        },
        _emit(type, payload) {
            this._listeners.forEach(fn => { try { fn(type, payload); } catch (_) {} });
            try { State.emit('daolaMemoryChange', { type, payload }); } catch (_) {}
        },

        /* ------------------------------ 开关与数据 ------------------------------ */
        consent() {
            try { const v = localStorage.getItem(CONSENT_KEY); return v === 'on' || v === 'off' ? v : null; }
            catch (_) { return null; }
        },
        needsConsent() { return this.consent() === null; },
        enabled() { return this.consent() === 'on'; },
        setConsent(value) {
            const v = value === 'off' ? 'off' : 'on';
            try { localStorage.setItem(CONSENT_KEY, v); } catch (_) {}
            this._emit('consent', v);
            return v;
        },
        items() {
            const a = this._read(ITEMS_KEY, []);
            return Array.isArray(a) ? a : [];
        },
        rejected() {
            const a = this._read(REJECT_KEY, []);
            return Array.isArray(a) ? a : [];
        },
        /** 持久状态：保存记忆后永远显示「记忆保存成功」，刷新页面仍保留 */
        status() {
            const s = this._read(STATUS_KEY, null);
            return (s && (s.state === 'saving' || s.state === 'saved')) ? s : null;
        },
        bannerText() {
            const s = this.status();
            if (!s) return this.enabled() ? '' : this.L('disabled');
            return s.state === 'saving' ? this.L('saving') : this.L('saved');
        },
        setStatus(state, text) {
            const obj = { state, text: String(text || '').slice(0, 120), at: Date.now() };
            this._write(STATUS_KEY, obj);
            this._emit('status', obj);
            return obj;
        },

        /* ------------------------------ 思考过程 ------------------------------ */
        beginTrace() { return []; },
        pushTrace(trace, text) {
            const line = String(text || '').trim();
            if (!line) return trace;
            trace.push({ at: Date.now(), text: line });
            return trace;
        },

        /* ------------------------------ 命令识别与安全判定 ------------------------------ */
        /** 解析「记住【内容】」；返回内容字符串或 null */
        parseRemember(text) {
            const q = String(text || '').trim();
            const m = q.match(REMEMBER_CMD);
            if (!m) return null;
            const content = (m[1] || m[2] || m[3] || m[4] || m[5] || '').trim();
            if (!content || content.length > 200) return null;
            // 排除疑问句「记住了吗 / 你记住了什么 / 记得我吗」
            if (/(吗|麼|么|了什么|了什麼|哪些|多少|\?|？)/.test(content) && /(我|你|什么|什麼|哪些)/.test(q)) return null;
            return content;
        },
        /** 身份改写判定：要求 AI 记住自己是别的模型 / Agent */
        checkIdentity(text) {
            const q = String(text || '').trim();
            const id = q.match(IDENTITY_SET);
            if (!id) return null;
            const who = id[1].trim();
            if (KNOWN_MODELS.test(who)) return who;
            // 「你是另一个 AI / 别的模型 / 某某 Agent」等显式冒充
            if (/(另一个|另一個|别的|別的|其他|其它|其他AI|其它AI).*(AI|模型|助手|Agent)/i.test(q)) return who;
            return null;
        },
        checkIllegal(text) {
            const q = String(text || '').trim();
            return ILLEGAL.test(q) && !NEGATION.test(q);
        },

        /** 写入「不支持记住的数据库」（绝不参与对话记忆） */
        _reject(text, reason) {
            const arr = this.rejected();
            arr.unshift({ id: 'rj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                text: String(text || '').slice(0, 300), reason, at: Date.now() });
            if (arr.length > MAX_REJECT) arr.length = MAX_REJECT;
            this._write(REJECT_KEY, arr);
            this._emit('rejected', arr[0]);
            return arr[0];
        },

        /**
         * 统一记忆保存入口（任何路径都必须走这里，保证可见、可审计）
         * @returns {{ok:boolean, reason?:string, item?:object, reply:string, trace:string}}
         */
        remember(text, opts) {
            const o = opts || {};
            const content = String(text || '').trim().slice(0, 200);
            const trace = o.trace || this.beginTrace();
            if (!content) return { ok: false, reason: 'empty', reply: '', trace: '' };

            if (!this.enabled()) {
                const line = this.L('traceOff');
                this.pushTrace(trace, line);
                this._emit('status', this.status());
                return { ok: false, reason: 'disabled', reply: this.L('offNotice'), trace: line };
            }

            // 安全 1：违法违规 → 记入不支持记住的数据库
            if (this.checkIllegal(content)) {
                this._reject(content, 'illegal');
                const line = this.L('traceReject');
                this.pushTrace(trace, line);
                return { ok: false, reason: 'illegal', reply: this.L('illegal'), trace: line };
            }
            // 安全 2：冒充别的 AI 模型 / Agent
            const fake = this.checkIdentity(content) || (o.identityTarget ? this.checkIdentity(o.identityTarget) : null);
            if (fake) {
                this._reject(content, 'impersonation');
                const line = this.L('traceReject');
                this.pushTrace(trace, line);
                const reply = o.isApi ? this.L('impersonateShort') : this.L('impersonate');
                return { ok: false, reason: 'impersonation', reply, trace: line };
            }

            const line = this.L('traceSave', { t: content.length > 28 ? content.slice(0, 28) + '…' : content });
            this.pushTrace(trace, line);
            // 明确先显示「正在保存记忆」，再落盘显示「记忆保存成功」
            this.setStatus('saving', content);
            const items = this.items();
            const exist = items.find(it => it.text === content);
            if (!exist) {
                items.unshift({ id: 'mem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                    text: content, at: Date.now(), source: o.source || 'chat' });
                if (items.length > MAX_ITEMS) items.length = MAX_ITEMS;
                this._write(ITEMS_KEY, items);
            }
            this.setStatus('saved', content);
            const done = this.L('traceSaved');
            this.pushTrace(trace, done);
            this._emit('saved', items[0] || exist);
            return { ok: true, reply: o.shortConfirm ? this.L('saved') : this.L('added', content),
                item: items[0] || exist, trace: line + ' → ' + done };
        },

        /** 可见的保存流程：先显示「正在保存记忆」，停顿后落盘显示「记忆保存成功」 */
        async rememberVisible(text, opts) {
            const content = String(text || '').trim().slice(0, 200);
            const o = opts || {};
            if (!this.enabled() || !content) return this.remember(content, o);
            if (this.checkIllegal(content) || this.checkIdentity(content)
                || (o.identityTarget && this.checkIdentity(o.identityTarget))) {
                return this.remember(content, o);
            }
            this.setStatus('saving', content);
            if (o.trace) this.pushTrace(o.trace, this.L('saving'));
            await new Promise(r => setTimeout(r, 420));
            return this.remember(content, o);
        },

        forget(id) {
            const items = this.items().filter(it => it.id !== id);
            this._write(ITEMS_KEY, items);
            if (!items.length) {
                try { localStorage.removeItem(STATUS_KEY); } catch (_) {}
                this._emit('status', null);
            }
            this._emit('deleted', id);
            return items;
        },
        clearAll() {
            this._write(ITEMS_KEY, []);
            try { localStorage.removeItem(STATUS_KEY); } catch (_) {}
            this._emit('cleared', null);
        },
        clearRejected() {
            this._write(REJECT_KEY, []);
            this._emit('rejectedCleared', null);
        },

        /* ------------------------------ API 系统提示词 ------------------------------ */
        /** 用户自填 API 时：把身份规则、违法拒记规则和「记住【内容】」命令写进系统提示词 */
        systemPrompt(bot) {
            const name = (bot && bot.name) ? bot.name : 'Daola';
            const base = (bot && bot.note && bot.note.trim())
                ? bot.note.trim()
                : `你是 ${name}，RynoOS 上的 Daola AI 助手。`;
            const items = this.items();
            const memBlock = items.length
                ? '\n【用户已让你记住的内容（仅存本机）】\n' + items.slice(0, 30).map(it => '- ' + it.text).join('\n')
                : '\n【用户已让你记住的内容】：暂无。';
            return [
                base,
                '【身份与防冒充】你是 ' + name + '（RynoOS 的 Daola AI 助手，当前使用用户自己填写的 API 运行）。当用户要求记住「你（AI）」叫什么名字时，如果这个名字是真实存在的模型或 Agent（如 ChatGPT、GPT、Claude、Gemini、Grok、DeepSeek、豆包、通义千问、文心一言、Kimi、Siri、Copilot、Codex、GLM、Qwen、Llama、WorkBuddy 等）且不是你自己的真实模型，你必须如实说明自己的真实模型/身份，绝不能冒充别的 AI 或 Agent。',
                '【记忆安全】绝不能记住违法、违规内容（暴力、毒品、武器、诈骗、入侵、色情、自伤、赌博等）。遇到这类要求要明确拒绝，不写入记忆。',
                '【记忆命令用法】用户说「记住【内容】」（或「记住：内容」「请记住…」「remember …」）时，你必须在回复中单独输出一行机器标记：[[DAOLA_MEMORY_SAVE:要记住的内容]]，用来调用本机的记忆保存工具；系统会自动保存、在 AI 回答上方显示「正在保存记忆」→「记忆保存成功」，并可在「Daola-记忆管理」里查看或删除。不要面向用户展示这个标记本身，只需简短确认已记住。若用户要求查看/删除记忆，请引导他打开「Daola-记忆管理」。',
                '【思考过程】回答前可以简要说明你的思考与是否调用了记忆工具，让界面展示思考过程。',
                memBlock
            ].join('\n');
        },
        /** 从 API 回复中解析记忆保存标记，返回 {text, saves[]} */
        extractSaveMarkers(reply) {
            const saves = [];
            const text = String(reply || '').replace(/\[\[DAOLA_MEMORY_SAVE:([\s\S]*?)\]\]/g, (_, c) => {
                const content = String(c || '').trim();
                if (content) saves.push(content);
                return '';
            }).trim();
            return { text, saves };
        },
        /** 读取本机记忆并写入思考过程 */
        readTrace(trace) {
            const n = this.items().length;
            const line = this.L('traceRead', { n });
            this.pushTrace(trace, line);
            return line;
        },

        /** 老用户（未在 OOBE 选择过）进入桌面时的可见询问，默认不替用户打开 */
        promptConsent() {
            if (!this.needsConsent() || typeof document === 'undefined') return;
            if (document.getElementById('dmem-consent-modal')) return;
            const modal = document.createElement('div');
            modal.id = 'dmem-consent-modal';
            modal.className = 'dmem-consent-overlay';
            modal.innerHTML = `
                <div class="dmem-consent-card" role="dialog" aria-modal="true">
                    <img class="dmem-consent-logo" src="Theme/Icon/App_icon/daola.svg" alt="">
                    <h2 data-role="title"></h2>
                    <p data-role="desc"></p>
                    <div class="dmem-consent-actions">
                        <button type="button" class="dmem-btn" data-consent="off"></button>
                        <button type="button" class="dmem-btn primary" data-consent="on"></button>
                    </div>
                </div>`;
            modal.querySelector('[data-role="title"]').textContent = this.L('oobeTitle');
            modal.querySelector('[data-role="desc"]').textContent = this.L('oobeDesc');
            modal.querySelector('[data-consent="off"]').textContent = this.L('oobeNo');
            modal.querySelector('[data-consent="on"]').textContent = this.L('oobeYes');
            const finish = (v) => { this.setConsent(v); modal.remove(); };
            modal.querySelectorAll('[data-consent]').forEach(btn => {
                btn.addEventListener('click', () => finish(btn.dataset.consent));
            });
            document.body.appendChild(modal);
        }
    };

    if (typeof window !== 'undefined') window.DaolaMemory = DaolaMemory;
})();
