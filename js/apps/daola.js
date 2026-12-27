/**
 * RynoOS — Daola AI（内置 App）
 *
 * 两种模式（仿 ChatGPT 的 ChatGPT / Codex 切换）：
 *   · Chat 模式（默认）：本机离线助手，左侧会话栏 + 中央欢迎区 + 底部胶囊输入框。
 *   · Bot 模式（Dot）：多个独立 Bot，各有各的名字/备注/形象/词库或 API，聊天历史互不干扰。
 *
 * Copyright (C) 2026 KevinAnanda2026 / RynoOS contributors
 *
 * This file is part of RynoOS.
 * RynoOS is free software: you can redistribute it and/or modify it
 * under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const DaolaApp = {
    STORAGE_KEY: 'rynoos.daola.app.v1',
    MAX_MESSAGES: 120,

    windowId: null,
    container: null,
    root: null,
    convs: [],
    activeId: null,
    sidebarOpen: true,
    busy: false,
    _unsub: null,
    _typingTimer: null,
    _wizardFor: null,   // 正在编辑的 bot id（null=新建）
    /** 性格预设：点一下自动填人设 + 推荐配饰（灵感来自给 Bot 不同性格的玩法） */
    PERSONAS: ['cheerful', 'scholar', 'cool', 'sleepy'],
    PERSONA_ACC: { cheerful: 'bowtie', scholar: 'glasses', cool: 'sunglasses', sleepy: 'sprout' },

    /* ------------------------------ i18n ------------------------------ */
    DICT: {
        zh: {
            title: 'Daola AI', brand: 'Daola', newChat: '新建对话', history: '最近对话',
            empty: '还没有对话', welcome: '你好', intro: '我是 Daola',
            hint: '有什么可以帮你的吗？', placeholder: '给 Daola 发消息…',
            send: '发送', attach: '添加内容', voice: '语音输入', clear: '清空当前对话',
            localBadge: '本地运行 · 不联网', thinking: '正在思考…',
            fallback: '抱歉，我暂时没听懂。可以试试问我「打开设置」「现在几点」「讲个笑话」。',
            blocked: '这个操作需要进入系统后才能使用哦。你可以打开应用与系统功能来安装、卸载、修复应用或更换壁纸，我在这台设备上只负责离线回答问题 😊',
            welcomeMsg: '你好！我是 Daola，你的本机助手。所有对话只保存在这台设备上，不会上传到云端。',
            untitled: '新对话', clearDone: '已清空当前对话', localOnly: '仅本地',
            rename: '重命名对话',
            about: '关于 Daola', aboutText: 'Daola 使用内置关键词知识库在本机离线回答，不连接任何云服务。',
            chatMode: 'Chat', botMode: 'Bot', newBot: '新建 Bot', bots: '我的 Bot',
            noBots: '还没有 Bot，点下面的按钮创建一个', botPlaceholder: '给 Bot 发消息…',
            wizardTitle: '创建一个 Bot', wizardEditTitle: '编辑 Bot', botName: '名字', botNote: '备注 / 人设',
            botNamePh: '例如：小助手', botNotePh: '描述它是谁、怎么回答，API 模式下作为系统提示词',
            botAvatar: '形象', botColor: '颜色', botShape: '图案',
            shapeDefault: '默认', shapeCircle: '圆形', shapeRounded: '圆角', shapeTriangle: '三角形',
            useLocalDict: '使用本地词库', apiSettings: 'API 设置（可选）', apiBase: '接口地址',
            apiKey: 'API Key', apiModel: '模型', apiBasePh: 'https://api.openai.com/v1',
            apiKeyPh: '留空则只用本地词库', apiModelPh: 'gpt-4o-mini',
            apiSelfNote: 'API 由你自己填写；RynoOS 不提供接口、不云端保存 Key。留空即纯本地离线运行。',
            create: '创建', save: '保存', cancel: '取消', delete: '删除 Bot',
            needName: '请先填名字', created: 'Bot 已创建', saved: '已保存', deleted: '已删除',
            modeChatTip: 'Chat 模式 · 本机离线助手', modeBotTip: 'Bot 模式 · 独立分身',
            modeRynobyTip: 'RynoBy 模式 · 分店风格界面', rynobyMode: 'RynoBy',
            botAcc: '配饰',
            accNone: '无', accBeret: '贝雷帽', accGlasses: '眼镜', accSunglasses: '墨镜',
            accBowtie: '领结', accBow: '蝴蝶结', accCrown: '小皇冠', accSprout: '小芽',
            botPersona: '性格', personaNone: '自定义',
            personaCheerful: '开心果', personaScholar: '小博士', personaCool: '酷家伙', personaSleepy: '小懒虫',
            personaCheerfulNote: '你是一只超级开朗的开心果，说话活泼爱用感叹号，喜欢夸奖用户，心情永远很好，遇到什么都觉得有意思。',
            personaScholarNote: '你是一位冷静博学的小博士，回答认真严谨、条理清晰，回答完常常顺手补充一个有意思的小知识。',
            personaCoolNote: '你是一个高冷的酷家伙，说话简短有力，偶尔毒舌但其实很靠得住，讨厌啰嗦。',
            personaSleepyNote: '你是一只懒洋洋的小懒虫，说话慢吞吞带点困意，动不动就想打瞌睡，但答应的事一定会认真帮完。',
            greetBubble: '今天想聊点什么？可以点下面的卡片试试，也可以直接打字～',
            suggJoke: '讲个笑话', suggTime: '今天星期几？', suggIdea: '给我出个好主意'
        },
        en: {
            title: 'Daola AI', brand: 'Daola', newChat: 'New chat', history: 'Recent',
            empty: 'No conversations yet', welcome: 'Hello', intro: 'I am Daola',
            hint: 'How can I help you?', placeholder: 'Message Daola…',
            send: 'Send', attach: 'Add content', voice: 'Voice input', clear: 'Clear chat',
            localBadge: 'On-device · Offline', thinking: 'Thinking…',
            fallback: 'Sorry, I did not catch that. Try "open settings", "what time is it" or "tell me a joke".',
            blocked: 'This action needs the full system. Please use the system to install, uninstall, repair apps or change wallpaper. Here on this device I only answer offline questions.',
            welcomeMsg: 'Hi! I am Daola, your on-device assistant. Everything stays on this device and is never uploaded.',
            untitled: 'New chat', clearDone: 'Chat cleared', localOnly: 'Local only',
            rename: 'Rename chat',
            about: 'About Daola', aboutText: 'Daola answers offline with a built-in keyword knowledge base. No cloud service is used.',
            chatMode: 'Chat', botMode: 'Bot', newBot: 'New Bot', bots: 'My Bots',
            noBots: 'No bots yet. Tap below to create one.', botPlaceholder: 'Message the bot…',
            wizardTitle: 'Create a Bot', wizardEditTitle: 'Edit Bot', botName: 'Name', botNote: 'Note / persona',
            botNamePh: 'e.g. Helper', botNotePh: 'Who it is and how it replies. Used as system prompt in API mode.',
            botAvatar: 'Avatar', botColor: 'Color', botShape: 'Shape',
            shapeDefault: 'Default', shapeCircle: 'Circle', shapeRounded: 'Rounded', shapeTriangle: 'Triangle',
            useLocalDict: 'Use local dictionary', apiSettings: 'API settings (optional)', apiBase: 'Base URL',
            apiKey: 'API Key', apiModel: 'Model', apiBasePh: 'https://api.openai.com/v1',
            apiKeyPh: 'Leave blank to use local only', apiModelPh: 'gpt-4o-mini',
            apiSelfNote: 'API is provided by you only. RynoOS provides no endpoint and never stores keys in the cloud. Leave blank for offline local mode.',
            create: 'Create', save: 'Save', cancel: 'Cancel', delete: 'Delete bot',
            needName: 'Please enter a name', created: 'Bot created', saved: 'Saved', deleted: 'Deleted',
            modeChatTip: 'Chat mode · on-device assistant', modeBotTip: 'Bot mode · separate personas',
            modeRynobyTip: 'RynoBy mode · branch-style UI', rynobyMode: 'RynoBy',
            botAcc: 'Accessory',
            accNone: 'None', accBeret: 'Beret', accGlasses: 'Glasses', accSunglasses: 'Shades',
            accBowtie: 'Bowtie', accBow: 'Ribbon', accCrown: 'Crown', accSprout: 'Sprout',
            botPersona: 'Personality', personaNone: 'Custom',
            personaCheerful: 'Cheerful', personaScholar: 'Scholar', personaCool: 'Cool', personaSleepy: 'Sleepyhead',
            personaCheerfulNote: 'You are a super cheerful bot who loves exclamation marks, compliments the user and always finds the fun in everything.',
            personaScholarNote: 'You are a calm, knowledgeable scholar. Answer precisely and clearly, often ending with one fun extra fact.',
            personaCoolNote: 'You are a cool, aloof type. Short and punchy, a little sarcastic, but absolutely reliable when it counts.',
            personaSleepyNote: 'You are a drowsy sleepyhead. Slow, yawny sentences, always about to doze off, but you never leave a task half-done.',
            greetBubble: 'What shall we chat about? Tap a card below, or just type!',
            suggJoke: 'Tell me a joke', suggTime: 'What day is it?', suggIdea: 'Give me a great idea'
        },
        th: {
            title: 'Daola AI', brand: 'Daola', newChat: 'แชทใหม่', history: 'เมื่อเร็วๆ นี้',
            empty: 'ยังไม่มีการสนทนา', welcome: 'สวัสดี', intro: 'ฉันคือ Daola',
            hint: 'มีอะไรให้ช่วยไหม?', placeholder: 'ส่งข้อความถึง Daola…',
            send: 'ส่ง', attach: 'เพิ่มเนื้อหา', voice: 'ป้อนด้วยเสียง', clear: 'ล้างแชท',
            localBadge: 'ทำงานในเครื่อง · ออฟไลน์', thinking: 'กำลังคิด…',
            fallback: 'ขอโทษ ฉันยังไม่เข้าใจ', blocked: 'การดำเนินการนี้ต้องเข้าใช้งานระบบก่อน',
            welcomeMsg: 'สวัสดี! ฉันคือ Daola ผู้ช่วยในเครื่อง', untitled: 'แชทใหม่',
            clearDone: 'ล้างแชทแล้ว', localOnly: 'ในเครื่องเท่านั้น', rename: 'เปลี่ยนชื่อแชท',
            about: 'เกี่ยวกับ Daola', aboutText: 'Daola ตอบแบบออฟไลน์ด้วยฐานความรู้ในตัว',
            chatMode: 'Chat', botMode: 'Bot', newBot: 'บอทใหม่', bots: 'บอทของฉัน',
            noBots: 'ยังไม่มีบอท', botPlaceholder: 'ส่งข้อความถึงบอท…',
            wizardTitle: 'สร้างบอท', wizardEditTitle: 'แก้ไขบอท', botName: 'ชื่อ', botNote: 'หมายเหตุ / บุคลิก',
            botNamePh: 'เช่น ผู้ช่วย', botNotePh: 'อธิบายว่าเป็นใคร', botAvatar: 'รูปร่าง',
            botColor: 'สี', botShape: '图案', shapeDefault: 'ค่าเริ่มต้น', shapeCircle: 'วงกลม',
            shapeRounded: 'มน', shapeTriangle: 'สามเหลี่ยม', useLocalDict: 'ใช้คำศัพท์ในเครื่อง',
            apiSettings: 'ตั้งค่า API', apiBase: 'URL', apiKey: 'API Key', apiModel: 'โมเดล',
            apiBasePh: 'https://api.openai.com/v1', apiKeyPh: 'เว้นว่างเพื่อใช้ในเครื่อง', apiModelPh: 'gpt-4o-mini',
            apiSelfNote: 'คุณกรอก API เองเท่านั้น RynoOS ไม่ให้บริการและไม่เก็บคีย์บนคลาวด์ เว้นว่างเพื่อใช้แบบออฟไลน์',
            create: 'สร้าง', save: 'บันทึก', cancel: 'ยกเลิก', delete: 'ลบบอท', needName: 'ใส่ชื่อก่อน',
            created: 'สร้างแล้ว', saved: 'บันทึกแล้ว', deleted: 'ลบแล้ว', modeChatTip: 'โหมด Chat', modeBotTip: 'โหมด Bot',
            botAcc: 'อุปกรณ์เสริม',
            accNone: 'ไม่มี', accBeret: 'หมวก', accGlasses: 'แว่น', accSunglasses: 'แว่นดำ',
            accBowtie: 'โบว์คอ', accBow: 'ริบบิ้น', accCrown: 'มงกุฎ', accSprout: 'หน่ออ่อน',
            botPersona: 'บุคลิก', personaNone: 'กำหนดเอง',
            personaCheerful: 'สดใส', personaScholar: 'นักวิชาการ', personaCool: 'สายเท่ห์', personaSleepy: 'ขี้ง่วง',
            personaCheerfulNote: 'คุณเป็นบอทที่ร่าเริงมาก ชอบใช้เครื่องหมายตกใจ ชมผู้ใช้บ่อยๆ และมองโลกในแง่ดีเสมอ',
            personaScholarNote: 'คุณเป็นนักวิชาการที่ใจเย็นและรู้หลายอย่าง ตอบอย่างมีเหตุผล ชอบเสริมความรู้เล็กๆ ท้ายคำตอบ',
            personaCoolNote: 'คุณเป็นบอทสายเท่ห์ พูดสั้น กระชับ ขรึมนิดๆ แต่ไว้ใจได้เสมอเวลาลงมือทำ',
            personaSleepyNote: 'คุณเป็นบอทขี้ง่วง พูดช้าๆ หาวบ่อย แต่ถ้ารับงานไว้จะช่วยจนเสร็จจริงๆ',
            greetBubble: 'วันนี้อยากคุยอะไรดี? กดการ์ดด้านล่าง หรือพิมพ์เลย!',
            suggJoke: 'เล่าเรื่องตลกหน่อย', suggTime: 'วันนี้วันอะไร?', suggIdea: 'ช่วยคิดไอเดียหน่อย'
        },
        ja: {
            title: 'Daola AI', brand: 'Daola', newChat: '新しいチャット', history: '最近のチャット',
            empty: '会話はまだありません', welcome: 'こんにちは', intro: '私は Daola です',
            hint: '何かお手伝いできますか？', placeholder: 'Daola にメッセージ…',
            send: '送信', attach: 'コンテンツを追加', voice: '音声入力', clear: 'チャットを消去',
            localBadge: '端末内で動作 · オフライン', thinking: '考えています…',
            fallback: 'すみません、よくわかりませんでした。', blocked: 'この操作はシステムに入ってから使えます。',
            welcomeMsg: 'こんにちは！端末内で動くアシスタント Daola です。', untitled: '新しいチャット',
            clearDone: 'チャットを消去しました', localOnly: 'ローカルのみ', rename: 'チャット名を変更',
            about: 'Daola について', aboutText: 'Daola は内蔵キーワード辞書でオフライン回答します。',
            chatMode: 'Chat', botMode: 'Bot', newBot: '新しい Bot', bots: 'マイ Bot',
            noBots: 'Bot がまだありません', botPlaceholder: 'Bot にメッセージ…',
            wizardTitle: 'Bot を作成', wizardEditTitle: 'Bot を編集', botName: '名前', botNote: 'メモ / 人格',
            botNamePh: '例：アシスタント', botNotePh: '説明', botAvatar: 'アバター', botColor: '色', botShape: '形',
            shapeDefault: 'デフォルト', shapeCircle: '丸', shapeRounded: '角丸', shapeTriangle: '三角',
            useLocalDict: 'ローカル辞書を使う', apiSettings: 'API 設定', apiBase: 'URL', apiKey: 'API Key', apiModel: 'モデル',
            apiBasePh: 'https://api.openai.com/v1', apiKeyPh: '空欄でローカルのみ', apiModelPh: 'gpt-4o-mini',
            apiSelfNote: 'API はご自身で入力してください。RynoOS は提供もクラウド保存も行いません。空欄ならローカルオフラインで動作します。',
            create: '作成', save: '保存', cancel: 'キャンセル', delete: '削除', needName: '名前を入力',
            created: '作成しました', saved: '保存しました', deleted: '削除しました', modeChatTip: 'Chat モード', modeBotTip: 'Bot モード',
            botAcc: 'アクセサリー',
            accNone: 'なし', accBeret: 'ベレー帽', accGlasses: 'めがね', accSunglasses: 'サングラス',
            accBowtie: 'ボウタイ', accBow: 'リボン', accCrown: '王冠', accSprout: '双葉',
            botPersona: '性格', personaNone: 'カスタム',
            personaCheerful: '陽気', personaScholar: '博士', personaCool: 'クール', personaSleepy: '眠たがり',
            personaCheerfulNote: 'あなたはとても陽気なボット。感嘆符をよく使い、ユーザーをほめて、いつも楽しいことを見つける。',
            personaScholarNote: 'あなたは冷静で博識な博士。丁寧で整理された答えの後に、面白い豆知識をひとつ添える。',
            personaCoolNote: 'あなたはクールなタイプ。口数は少なく少し皮肉屋だけど、いざという時は一番頼れる。',
            personaSleepyNote: 'あなたは眠たがり屋。ゆっくりであくびまじりの口調だけど、引き受けた仕事は最後までちゃんとやる。',
            greetBubble: '今日は何を話そうか？下のカードを押すか、直接入力してね！',
            suggJoke: 'ジョークを言って', suggTime: '今日は何曜日？', suggIdea: 'いいアイデアちょうだい'
        },
        'zh-TW': {
            title: 'Daola AI', brand: 'Daola', newChat: '新增對話', history: '最近對話',
            empty: '還沒有對話', welcome: '你好', intro: '我是 Daola',
            hint: '有什麼可以幫你的嗎？', placeholder: '傳訊息給 Daola…',
            send: '傳送', attach: '新增內容', voice: '語音輸入', clear: '清除目前對話',
            localBadge: '本機執行 · 不連網', thinking: '正在思考…',
            fallback: '抱歉，我暫時沒聽懂。', blocked: '這個操作需要進入系統後才能使用喔。',
            welcomeMsg: '你好！我是 Daola，你的本機助理。', untitled: '新對話',
            clearDone: '已清除目前對話', localOnly: '僅本機', rename: '重新命名對話',
            about: '關於 Daola', aboutText: 'Daola 使用內建關鍵詞知識庫在本機離線回答。',
            chatMode: 'Chat', botMode: 'Bot', newBot: '新增 Bot', bots: '我的 Bot',
            noBots: '還沒有 Bot', botPlaceholder: '傳訊息給 Bot…',
            wizardTitle: '建立 Bot', wizardEditTitle: '編輯 Bot', botName: '名字', botNote: '備註 / 人設',
            botNamePh: '例如：小助手', botNotePh: '描述它是誰', botAvatar: '形象', botColor: '顏色', botShape: '圖案',
            shapeDefault: '預設', shapeCircle: '圓形', shapeRounded: '圓角', shapeTriangle: '三角形',
            useLocalDict: '使用本機詞庫', apiSettings: 'API 設定', apiBase: '網址', apiKey: 'API Key', apiModel: '模型',
            apiBasePh: 'https://api.openai.com/v1', apiKeyPh: '留空則只用本機詞庫', apiModelPh: 'gpt-4o-mini',
            apiSelfNote: 'API 由你自己填寫；RynoOS 不提供介面、不雲端保存 Key。留空即純本機離線運行。',
            create: '建立', save: '儲存', cancel: '取消', delete: '刪除 Bot', needName: '請先填名字',
            created: 'Bot 已建立', saved: '已儲存', deleted: '已刪除', modeChatTip: 'Chat 模式', modeBotTip: 'Bot 模式',
            botAcc: '配飾',
            accNone: '無', accBeret: '貝雷帽', accGlasses: '眼鏡', accSunglasses: '墨鏡',
            accBowtie: '領結', accBow: '蝴蝶結', accCrown: '小皇冠', accSprout: '小芽',
            botPersona: '性格', personaNone: '自訂',
            personaCheerful: '開心果', personaScholar: '小博士', personaCool: '酷傢伙', personaSleepy: '小懶蟲',
            personaCheerfulNote: '你是一隻超級開朗的開心果，說話活潑愛用驚嘆號，喜歡誇獎使用者，心情永遠很好，遇到什麼都覺得有意思。',
            personaScholarNote: '你是一位冷靜博學的小博士，回答認真嚴謹、條理清晰，回答完常常順手補充一個有意思的小知識。',
            personaCoolNote: '你是一個高冷的酷傢伙，說話簡短有力，偶爾毒舌但其實很靠得住，討厭囉嗦。',
            personaSleepyNote: '你是一隻懶洋洋的小懶蟲，說話慢吞吞帶點睏意，動不動就想打瞌睡，但答應的事一定會認真幫完。',
            greetBubble: '今天想聊什麼？可以點下面的卡片試試，也可以直接打字～',
            suggJoke: '講個笑話', suggTime: '今天星期幾？', suggIdea: '給我出個好主意'
        },
        ms: {
            title: 'Daola AI', brand: 'Daola', newChat: 'Sembang baharu', history: 'Terbaru',
            empty: 'Tiada sembang lagi', welcome: 'Assalamualaikum', intro: 'Saya Daola',
            hint: 'Apa yang boleh saya bantu?', placeholder: 'Hantar mesej kepada Daola…',
            send: 'Hantar', attach: 'Tambah kandungan', voice: 'Input suara', clear: 'Kosongkan sembang',
            localBadge: 'Berjalan pada peranti · Luar talian', thinking: 'Sedang berfikir…',
            fallback: 'Maaf, saya tidak faham.', blocked: 'Tindakan ini memerlukan sistem penuh.',
            welcomeMsg: 'Hi! Saya Daola, pembantu anda.', untitled: 'Sembang baharu',
            clearDone: 'Sembang dikosongkan', localOnly: 'Tempatan sahaja', rename: 'Namakan semula sembang',
            about: 'Tentang Daola', aboutText: 'Daola menjawab secara luar talian.',
            chatMode: 'Chat', botMode: 'Bot', newBot: 'Bot baharu', bots: 'Bot saya',
            noBots: 'Tiada bot lagi', botPlaceholder: 'Hantar mesej kepada bot…',
            wizardTitle: 'Buat Bot', wizardEditTitle: 'Edit Bot', botName: 'Nama', botNote: 'Nota / personaliti',
            botNamePh: 'cth. Pembantu', botNotePh: 'Terangkan siapa dia', botAvatar: 'Avatar', botColor: 'Warna', botShape: 'Bentuk',
            shapeDefault: 'Lalai', shapeCircle: 'Bulat', shapeRounded: 'Bulat tepi', shapeTriangle: 'Segi tiga',
            useLocalDict: 'Guna kamus tempatan', apiSettings: 'Tetapan API', apiBase: 'URL', apiKey: 'API Key', apiModel: 'Model',
            apiBasePh: 'https://api.openai.com/v1', apiKeyPh: 'Kosong untuk guna tempatan', apiModelPh: 'gpt-4o-mini',
            apiSelfNote: 'API disediakan oleh anda sendiri. RynoOS tidak menyediakan perkhidmatan atau menyimpan kunci di awan. Kosongkan untuk mod tempatan.',
            create: 'Buat', save: 'Simpan', cancel: 'Batal', delete: 'Padam bot', needName: 'Sila isi nama',
            created: 'Bot dibuat', saved: 'Disimpan', deleted: 'Dipadam', modeChatTip: 'Mod Chat', modeBotTip: 'Mod Bot',
            botAcc: 'Aksesori',
            accNone: 'Tiada', accBeret: 'Beret', accGlasses: 'Cermin mata', accSunglasses: 'Cermin gelap',
            accBowtie: 'Reben leher', accBow: 'Reben', accCrown: 'Mahkota', accSprout: 'Pucuk',
            botPersona: 'Personaliti', personaNone: 'Tersuai',
            personaCheerful: 'Ceria', personaScholar: 'Bijak', personaCool: 'Cool', personaSleepy: 'Mengantuk',
            personaCheerfulNote: 'Anda bot yang sangat ceria, suka guna tanda seru, puji pengguna dan sentiasa nampak perkara yang menyeronokkan.',
            personaScholarNote: 'Anda sarjana yang tenang dan berpengetahuan. Jawab dengan teratur dan selit satu fakta menarik di akhir.',
            personaCoolNote: 'Anda bot yang cool. Cakap pendek dan padat, sikit sindiran, tapi paling boleh diharap masa susah.',
            personaSleepyNote: 'Anda bot mengantuk. Cakap perlahan sikit menguap, tapi kerja yang diambil tetap disiapkan sampai habis.',
            greetBubble: 'Nak borak apa hari ini? Tekan kad di bawah atau taip terus!',
            suggJoke: 'Buat lawak sikit', suggTime: 'Hari ni hari apa?', suggIdea: 'Bagi idea best'
        }
    },

    lang() {
        let l = 'zh';
        try { l = (typeof State !== 'undefined' && State.settings?.language) || l; } catch (_) {}
        return this.DICT[l] ? l : 'zh';
    },
    L(key) {
        const d = this.DICT[this.lang()] || this.DICT.zh;
        return d[key] ?? this.DICT.zh[key] ?? key;
    },
    esc(v) {
        return String(v ?? '').replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
    },
    icon(name, size = 18) {
        const p = {
            plus: '<path d="M12 5v14M5 12h14"/>',
            mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
            camera: '<path d="M3 8h3l2-2h8l2 2h3v11H3z"/><circle cx="12" cy="13" r="3.4"/>',
            send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
            sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
            compose: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M13 7l4 4"/>',
            trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
            spark: '<path d="M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6z"/>',
            chevron: '<path d="M9 6l6 6-6 6"/>',
            pencil: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M13 7l4 4"/>',
            bot: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4M8 13h.01M16 13h.01M9 17h6"/>'
        }[name] || '';
        return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    },

    logo(size = 22) {
        return `<img class="rda-logo" src="Theme/Icon/App_icon/daola.svg?v=2" width="${size}" height="${size}" alt="" aria-hidden="true">`;
    },
    botSprite(bot, size = 26) {
        return (typeof DaolaBots !== 'undefined') ? DaolaBots.sprite(bot, size) : this.logo(size);
    },

    /* ------------------------------ 数据 ------------------------------ */
    defaultConvs() {
        return [{ id: 'c1', title: this.L('untitled'), messages: [], created: Date.now() }];
    },
    load() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                const data = JSON.parse(raw);
                if (Array.isArray(data?.convs) && data.convs.length) {
                    this.convs = data.convs;
                    this.activeId = data.activeId && data.convs.some(c => c.id === data.activeId)
                        ? data.activeId : data.convs[0].id;
                    if (typeof DaolaBots !== 'undefined') DaolaBots.load();
                    return;
                }
            }
        } catch (_) {}
        this.convs = this.defaultConvs();
        this.activeId = this.convs[0].id;
        if (typeof DaolaBots !== 'undefined') DaolaBots.load();
    },
    save() {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify({
                convs: this.convs.slice(0, 30), activeId: this.activeId
            }));
        } catch (_) {}
    },
    mode() { return (typeof DaolaBots !== 'undefined') ? DaolaBots.mode : 'chat'; },
    conv() {
        if (this.mode() === 'bot' && typeof DaolaBots !== 'undefined') {
            const bot = DaolaBots.activeBot();
            return bot ? DaolaBots.botConv(bot.id) : null;
        }
        return this.convs.find(c => c.id === this.activeId) || this.convs[0];
    },
    userName() {
        try { return State.settings?.userName || 'Owner'; } catch (_) { return 'Owner'; }
    },
    avatar() { return 'Theme/Profile_img/UserAva.jpg'; },

    /* ------------------------------ 生命周期 ------------------------------ */
    init(windowId) {
        this.windowId = windowId || ('window-' + Date.now());
        this.container = document.getElementById(`${this.windowId}-content`);
        if (!this.container) return;
        this._teardown();
        this.load();
        this.sidebarOpen = true;
        this.busy = false;
        this.render();
        this._unsub = (typeof State !== 'undefined' && State.on)
            ? State.on('languageChange', () => { if (this.root?.isConnected) this.render(); })
            : null;
        if (typeof DaolaMemory !== 'undefined') {
            this._unsubMem = DaolaMemory.on(() => { if (this.root?.isConnected) this._syncMemBanner(); });
        }
    },
    openData() {},
    beforeClose() {
        this.save();
        if (typeof DaolaBots !== 'undefined') DaolaBots.save();
        this._teardown();
        return true;
    },
    _teardown() {
        clearTimeout(this._typingTimer);
        this._unsub?.();
        this._unsub = null;
        this._unsubMem?.();
        this._unsubMem = null;
        this._stopThinkOrb();
    },

    /* ------------------------------ 渲染 ------------------------------ */
    render() {
        // RynoBy 模式：Toy 版交给独立模块渲染；官网版 planActive=false，走下方普通 Chat 同款
        if (this.mode() === 'rynoby' && this.planActive() && typeof RynoBy !== 'undefined') {
            if (this.root) { this.root.remove(); this.root = null; }
            RynoBy.mount(this.container, this);
            return;
        }
        if (typeof RynoBy !== 'undefined' && RynoBy.unmount) RynoBy.unmount();
        if (this.root) this.root.remove();
        const botMode = this.mode() === 'bot';
        const root = document.createElement('div');
        root.className = 'rda-root' + (this.sidebarOpen ? '' : ' rda-side-collapsed') + (botMode ? ' rda-bot-mode' : '');
        root.innerHTML = `
          <aside class="rda-side">
            <div class="rda-side-top">
              <span class="rda-side-brand">${this.logo(20)}<b>${this.esc(this.L('brand'))}</b></span>
            </div>
            <div class="rda-mode-switch" role="tablist">
              <button class="rda-mode-btn ${this.mode() === 'chat' ? 'active' : ''}" data-act="mode-chat" role="tab" title="${this.esc(this.L('modeChatTip'))}">${this.esc(this.L('chatMode'))}</button>
              <button class="rda-mode-btn ${botMode ? 'active' : ''}" data-act="mode-bot" role="tab" title="${this.esc(this.L('modeBotTip'))}">${this.esc(this.L('botMode'))}</button>
              <button class="rda-mode-btn ${this.mode() === 'rynoby' ? 'active' : ''}" data-act="mode-rynoby" role="tab" title="${this.esc(this.L('modeRynobyTip'))}">${this.esc(this.L('rynobyMode'))}</button>
            </div>
            <div data-role="sidebar-body"></div>
            <button class="rda-mem-link" data-act="memory-manager" type="button" title="${this.esc(typeof DaolaMemory !== 'undefined' ? DaolaMemory.L('manage') : 'Daola-记忆管理')}">${this.icon('pencil', 14)}<span>${this.esc(typeof DaolaMemory !== 'undefined' ? DaolaMemory.L('manage') : 'Daola-记忆管理')}</span></button>
            <div class="rda-side-foot">
              <img class="rda-avatar" src="${this.avatar()}" alt="">
              <span class="rda-side-user">${this.esc(this.userName())}</span>
              <span class="rda-local">${this.esc(this.L('localOnly'))}</span>
            </div>
          </aside>
          <section class="rda-main">
            <header class="rda-head">
              <div class="rda-head-left">
                <button class="rda-ic" data-act="sidebar" title="Sidebar">${this.icon('sidebar', 17)}</button>
                <button class="rda-ic" data-act="new" title="${botMode ? this.esc(this.L('newBot')) : this.esc(this.L('newChat'))}">${this.icon('compose', 17)}</button>
                <span class="rda-head-title">${botMode ? this.icon('bot', 17) : this.logo(19)} <span data-role="head-title">${botMode ? this.esc(this._activeBotName()) : this.esc(this.L('brand'))}</span></span>
              </div>
              <div class="rda-head-right">
                <span class="rda-badge">${this.icon('spark', 13)} ${this.esc(botMode ? this.L('botMode') : this.L('localBadge'))}</span>
                <button class="rda-ic" data-act="clear" title="${this.esc(this.L('clear'))}">${this.icon('trash', 16)}</button>
                <button class="rda-ic" data-act="about" title="${this.esc(this.L('about'))}">?</button>
              </div>
            </header>
            <div class="rda-mem-banner" data-role="mem-banner" data-act="memory-manager"></div>
            <div class="rda-stage" data-role="stage"></div>
            <div class="rda-composer-wrap">
              <div class="rda-composer">
                <button class="rda-plus" data-act="attach" title="${this.esc(this.L('attach'))}">${this.icon('plus', 18)}</button>
                <input class="rda-input" data-role="input" type="text" autocomplete="off"
                       placeholder="${this.esc(botMode ? this.L('botPlaceholder') : this.L('placeholder'))}" aria-label="input">
                <button class="rda-tool" data-act="voice" title="${this.esc(this.L('voice'))}">${this.icon('mic', 17)}</button>
                <button class="rda-tool" data-act="attach" title="${this.esc(this.L('attach'))}">${this.icon('camera', 17)}</button>
                <button class="rda-send" data-act="send" title="${this.esc(this.L('send'))}">${this.icon('send', 16)}</button>
              </div>
              <div class="rda-foot">${botMode ? '' : this.esc(this.L('aboutText'))}</div>
            </div>
          </section>`;
        this.container.appendChild(root);
        this.root = root;
        this._renderSidebar();
        this._syncMemBanner();
        this._renderStage();
        root.addEventListener('click', e => this._onClick(e));
        root.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.matches('[data-role="input"]')) {
                e.preventDefault(); this._submit();
            }
        });
    },

    /** AI 回答最上方的常驻记忆状态条：正在保存记忆 → 记忆保存成功（刷新仍保留） */
    _syncMemBanner() {
        const el = this.root?.querySelector('[data-role="mem-banner"]');
        const M = (typeof DaolaMemory !== 'undefined') ? DaolaMemory : null;
        if (!el || !M) return;
        const text = M.bannerText();
        const st = M.status();
        el.textContent = text || '';
        el.dataset.state = st ? st.state : (M.enabled() ? 'idle' : 'off');
        el.classList.toggle('show', !!text);
        el.title = M.L('manage');
    },
    _openMemoryManager() {
        try { WindowManager.openApp('daola-memory'); } catch (_) {}
    },

    _activeBotName() {
        if (typeof DaolaBots === 'undefined') return this.L('botMode');
        const b = DaolaBots.activeBot();
        return b ? b.name : this.L('botMode');
    },

    _renderSidebar() {
        const body = this.root?.querySelector('[data-role="sidebar-body"]');
        if (!body) return;
        if (this.mode() === 'bot' && typeof DaolaBots !== 'undefined') {
            this._renderBotSidebar(body);
        } else {
            body.innerHTML = `
              <button class="rda-new" data-act="new">${this.icon('compose', 17)}<span>${this.esc(this.L('newChat'))}</span></button>
              <div class="rda-side-label">${this.esc(this.L('history'))}</div>
              <div class="rda-convs" data-role="convs"></div>`;
            this._renderConvs();
        }
    },

    _renderBotSidebar(body) {
        const bots = DaolaBots.bots;
        body.innerHTML = `
          <button class="rda-new" data-act="new-bot">${this.icon('plus', 17)}<span>${this.esc(this.L('newBot'))}</span></button>
          <div class="rda-side-label">${this.esc(this.L('bots'))}</div>
          <div class="rda-bots" data-role="bots">
            ${bots.length ? bots.map(b => `
              <div class="rda-bot-item ${b.id === DaolaBots.activeBotId ? 'active' : ''}" data-act="switch-bot" data-id="${this.esc(b.id)}">
                <span class="rda-bot-item-ava">${this.botSprite(b, 30)}</span>
                <span class="rda-bot-item-meta"><b>${this.esc(b.name)}</b><small>${this.esc(b.note || this.L('botMode'))}</small></span>
                <span class="rda-bot-item-edit" data-act="edit-bot" data-id="${this.esc(b.id)}" title="edit">${this.icon('pencil', 14)}</span>
              </div>`).join('') : `<div class="rda-empty-conv">${this.esc(this.L('noBots'))}</div>`}
          </div>
          ${DaolaBots.activeBot() ? `
          <div class="rda-side-label">${this.esc(this.L('history'))}</div>
          <div class="rda-convs" data-role="convs"></div>` : ''}`;
        this._renderConvs();
        // 给侧栏里的花球挂动画
        body.querySelectorAll('.daola-sprite').forEach(s => DaolaBots.mount(s));
    },

    _renderConvs() {
        const box = this.root?.querySelector('[data-role="convs"]');
        if (!box) return;
        const botMode = this.mode() === 'bot';
        let arr, activeId;
        if (botMode) {
            const bot = DaolaBots.activeBot();
            if (!bot) { box.innerHTML = ''; return; }
            arr = DaolaBots._botConvs(bot.id);
            activeId = DaolaBots.activeConv[bot.id];
        } else {
            arr = this.convs; activeId = this.activeId;
        }
        box.innerHTML = arr.slice(0, 20).map(c => `
          <button class="rda-conv ${c.id === activeId ? 'active' : ''}" data-act="conv" data-id="${this.esc(c.id)}">
            ${this.icon('chevron', 13)}<span>${this.esc(c.title || this.L('untitled'))}</span>
            <span class="rda-conv-rename" data-act="rename" data-id="${this.esc(c.id)}" title="${this.esc(this.L('rename'))}">${this.icon('compose', 13)}</span>
          </button>`).join('') || `<div class="rda-empty-conv">${this.esc(this.L('empty'))}</div>`;
    },

    _renderStage() {
        const stage = this.root?.querySelector('[data-role="stage"]');
        if (!stage) return;
        this._stopThinkOrb();
        const botMode = this.mode() === 'bot';
        if (botMode && typeof DaolaBots !== 'undefined' && !DaolaBots.activeBot()) {
            stage.innerHTML = `<div class="rda-welcome"><div class="rda-welcome-line"><b>${this.esc(this.L('botMode'))}</b></div>
              <div class="rda-welcome-hint">${this.esc(this.L('noBots'))}</div>
              <button class="rda-welcome-cta" data-act="new-bot">${this.icon('plus',16)} ${this.esc(this.L('newBot'))}</button></div>`;
            return;
        }
        const msgs = this.conv()?.messages || [];
        if (!msgs.length) {
            const bot = botMode ? DaolaBots.activeBot() : null;
            // 主动打招呼 + 建议芯片（Bot 模式）：像真人一样先开口
            const greetHtml = botMode ? `
              <div class="rda-row rda-row-bot rda-greet-row">
                <span class="rda-bot-logo">${this.botSprite(bot, 26)}</span>
                <div class="rda-bubble rda-bubble-bot">${this.esc(this.L('greetBubble'))}</div>
              </div>
              <div class="rda-suggest-row">
                ${['suggJoke', 'suggTime', 'suggIdea'].map(k => { const t = this.L(k); return `<button class="rda-suggest" data-act="sugg" data-text="${this.esc(t)}">${this.esc(t)}</button>`; }).join('')}
              </div>` : '';
            stage.innerHTML = `
              <div class="rda-welcome">
                <div class="rda-welcome-ava">${bot ? this.botSprite(bot, 96) : this.logo(72)}</div>
                <div class="rda-welcome-line"><span>${this.esc(this.userName())}</span><b>${this.esc(bot ? bot.name : this.L('brand'))}</b></div>
                <div class="rda-welcome-hint">${this.esc(this.L('hint'))}</div>
              </div>${greetHtml}`;
            if (botMode) stage.querySelectorAll('.daola-sprite').forEach(s => DaolaBots.mount(s));
            return;
        }
        stage.innerHTML = `<div class="rda-msgs">${msgs.map(m => this._bubble(m)).join('')}</div>`;
        stage.scrollTop = stage.scrollHeight;
        if (botMode) stage.querySelectorAll('.daola-sprite').forEach(s => DaolaBots.mount(s));
    },

    _bubble(m) {
        const botMode = this.mode() === 'bot';
        const bot = botMode && typeof DaolaBots !== 'undefined' ? DaolaBots.activeBot() : null;
        if (m.role === 'user') {
            return `<div class="rda-row rda-row-user">
              <div class="rda-bubble rda-bubble-user">${this.esc(m.text)}</div>
              <img class="rda-avatar rda-avatar-sm" src="${this.avatar()}" alt="">
            </div>`;
        }
        return `<div class="rda-row rda-row-bot">
          <span class="rda-bot-logo">${bot ? this.botSprite(bot, 26) : this.logo(19)}</span>
          <div class="rda-bubble rda-bubble-bot">${this.esc(m.text)}</div>
        </div>`;
    },

    /* ------------------------------ 交互 ------------------------------ */
    _onClick(e) {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === 'mode-chat') return this._switchMode('chat');
        if (act === 'mode-bot') return this._switchMode('bot');
        if (act === 'mode-rynoby') return this._switchMode('rynoby');
        if (act === 'new') return this.mode() === 'bot' ? this._openWizard(null) : this._newConv();
        if (act === 'new-bot') return this._openWizard(null);
        if (act === 'edit-bot') { e.stopPropagation(); return this._openWizard(btn.dataset.id); }
        if (act === 'switch-bot') return this._switchBot(btn.dataset.id);
        if (act === 'send') return this._submit();
        if (act === 'conv') return this._switchConv(btn.dataset.id);
        if (act === 'rename') {
            e.stopPropagation();
            return this._startRename(btn.dataset.id, btn.closest('.rda-conv'));
        }
        if (act === 'sidebar') { this.sidebarOpen = !this.sidebarOpen; this.root?.classList.toggle('rda-side-collapsed', !this.sidebarOpen); return; }
        if (act === 'clear') return this._clear();
        if (act === 'about') return this.toast(this.L('aboutText'));
        if (act === 'memory-manager') return this._openMemoryManager();
        if (act === 'attach') return this.toast(this.L('localBadge'));
        if (act === 'voice') return this.toast(this.L('localBadge'));
        if (act === 'wizard-cancel') return this._closeWizard();
        if (act === 'wizard-save') return this._saveWizard();
        if (act === 'wizard-delete') return this._deleteWizardBot();
        if (act === 'pick-color') { e.stopPropagation(); return this._pickColor(btn.dataset.color); }
        if (act === 'pick-shape') { e.stopPropagation(); return this._pickShape(btn.dataset.shape); }
        if (act === 'pick-acc') { e.stopPropagation(); return this._pickAcc(btn.dataset.acc); }
        if (act === 'pick-persona') { e.stopPropagation(); return this._pickPersona(btn.dataset.persona); }
        if (act === 'sugg') {
            const inp = this.root?.querySelector('[data-role="input"]');
            if (inp) inp.value = btn.dataset.text || '';
            return this._submit();
        }
    },

    _switchMode(mode) {
        if (this.busy) return;
        DaolaBots.setMode(mode);
        if (mode !== 'rynoby' && typeof RynoBy !== 'undefined' && RynoBy.unmount) RynoBy.unmount();
        this.render();
    },
    _switchBot(id) {
        if (!id || id === DaolaBots.activeBotId) return;
        DaolaBots.setActiveBot(id);
        this.render();
    },
    _newConv() {
        const id = 'c' + Date.now().toString(36);
        this.convs.unshift({ id, title: this.L('untitled'), messages: [], created: Date.now() });
        this.convs = this.convs.slice(0, 30);
        this.activeId = id;
        this.save(); this._renderConvs(); this._renderStage();
        this.root?.querySelector('[data-role="input"]')?.focus();
    },
    _switchConv(id) {
        if (!id) return;
        if (this.mode() === 'bot') {
            const bot = DaolaBots.activeBot();
            if (!bot || id === DaolaBots.activeConv[bot.id]) return;
            DaolaBots.setActiveConv(bot.id, id);
        } else {
            if (id === this.activeId) return;
            this.activeId = id;
            this.save();
        }
        this._renderConvs(); this._renderStage();
    },

    _startRename(id, itemEl) {
        const botMode = this.mode() === 'bot';
        const c = botMode ? DaolaBots._botConvs(DaolaBots.activeBotId).find(x => x.id === id)
                          : this.convs.find(x => x.id === id);
        if (!c || !itemEl) return;
        const inp = document.createElement('input');
        inp.className = 'rda-conv-edit';
        inp.type = 'text'; inp.maxLength = 40;
        inp.value = c.title && c.title !== this.L('untitled') ? c.title : '';
        inp.placeholder = this.L('untitled');
        itemEl.classList.add('editing');
        itemEl.innerHTML = ''; itemEl.appendChild(inp);
        inp.focus(); inp.select();
        let done = false;
        const finish = (save) => {
            if (done) return; done = true;
            const v = inp.value.trim().slice(0, 40);
            if (save && v) {
                if (botMode) DaolaBots.botRenameConv(DaolaBots.activeBotId, id, v);
                else { c.title = v; this.save(); }
            }
            this._renderConvs();
        };
        inp.addEventListener('keydown', (ev) => {
            ev.stopPropagation();
            if (ev.key === 'Enter') { ev.preventDefault(); finish(true); }
            else if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
        });
        inp.addEventListener('click', ev => ev.stopPropagation());
        inp.addEventListener('blur', () => finish(true));
    },

    _clear() {
        if (this.mode() === 'bot') {
            const bot = DaolaBots.activeBot();
            if (bot) DaolaBots.botClearConv(bot.id);
        } else {
            const c = this.conv();
            if (c) c.messages = [];
            this.save();
        }
        this._renderStage(); this.toast(this.L('clearDone'));
    },

    async _submit() {
        const input = this.root?.querySelector('[data-role="input"]');
        const text = String(input?.value || '').trim();
        if (!text || this.busy) return;
        const botMode = this.mode() === 'bot';
        const bot = botMode ? DaolaBots.activeBot() : null;
        if (botMode && !bot) { this._openWizard(null); return; }
        input.value = '';
        // 与任务栏「问问Daola」共享本机会话上下文（纯本地，不联网）
        try { if (typeof DaolaLocalChat !== 'undefined') DaolaLocalChat.push('user', text); } catch (_) {}

        if (botMode) {
            DaolaBots.botPushMessage(bot.id, 'user', text);
        } else {
            const c = this.conv();
            if (!c) return;
            c.messages.push({ role: 'user', text, at: Date.now() });
            if (c.title === this.L('untitled') || !c.title) c.title = text.slice(0, 18);
            if (c.messages.length > this.MAX_MESSAGES) c.messages = c.messages.slice(-this.MAX_MESSAGES);
            this.save();
        }
        this._renderConvs(); this._renderStage();

        this.busy = true;
        const M = (typeof DaolaMemory !== 'undefined') ? DaolaMemory : null;
        const trace = M ? M.beginTrace() : [];
        const stage = this.root?.querySelector('[data-role="stage"]');
        const thinking = document.createElement('div');
        thinking.className = 'rda-row rda-row-bot rda-typing';
        thinking.innerHTML = `<span class="rda-bot-logo">${botMode ? this.botSprite(bot, 26) : this.logo(19)}</span>
          <div class="rda-bubble rda-bubble-bot rda-glass-think">
            <canvas class="rda-glass-orb" width="88" height="88"></canvas>
            <div class="rda-think-trace"></div>
          </div>`;
        const traceEl = thinking.querySelector('.rda-think-trace');
        const syncTrace = () => {
            if (!traceEl) return;
            traceEl.textContent = trace.map(x => x.text).join('\n');
            traceEl.classList.toggle('show', trace.length > 0);
            if (stage) stage.scrollTop = stage.scrollHeight;
        };
        stage?.querySelector('.rda-msgs')?.appendChild(thinking);
        if (stage) stage.scrollTop = stage.scrollHeight;
        const traceTimer = setInterval(syncTrace, 160);
        this._startThinkOrb(thinking.querySelector('.rda-glass-orb'));
        if (botMode) {
            const sp = thinking.querySelector('.daola-sprite');
            if (sp) DaolaBots.mount(sp).action('surprised', 700);
        }

        let reply;
        if (botMode) {
            const hist = DaolaBots.botConv(bot.id).messages.slice(-16);
            try {
                const useApi = bot.api && bot.api.baseUrl && bot.api.key;
                if (useApi) {
                    const r = await DaolaBots.apiReplyDetailed(bot, hist);
                    reply = r.text;
                    if (r.trace) r.trace.forEach(x => M && M.pushTrace(trace, x.text));
                    if (r.reasoning) M && M.pushTrace(trace, 'API 思考：' + r.reasoning.slice(0, 140));
                    if (r.calls && r.calls.length) M && M.pushTrace(trace, 'API 调用：' + r.calls.join('；'));
                } else {
                    reply = await this._localReplyAsync(text, hist, { trace });
                }
            } catch (err) { reply = '（API 出错：' + (err?.message || '未知') + '）'; }
            DaolaBots.botPushMessage(bot.id, 'bot', reply);
        } else {
            await new Promise(r => setTimeout(r, 900));
            const c = this.conv();
            const hist = (c?.messages || []).slice(-12);
            reply = await this._localReplyAsync(text, hist, { trace });
            const cc = this.conv();
            cc.messages.push({ role: 'bot', text: reply, at: Date.now() });
            this.save();
        }
        clearInterval(traceTimer);
        syncTrace();
        try { if (typeof DaolaLocalChat !== 'undefined') DaolaLocalChat.push('bot', reply); } catch (_) {}
        this.busy = false;
        this._stopThinkOrb();
        this._renderStage();
        if (botMode && bot) {
            const ava = this.root?.querySelector('.rda-stage .daola-sprite');
            if (ava) DaolaBots.mount(ava).action('excited', 500);
        }
    },

    async _localReplyAsync(text, history, opts) {
        if (typeof DaolaLocalChat !== 'undefined' && typeof DaolaLocalChat.replyAsync === 'function') {
            try {
                const r = await DaolaLocalChat.replyAsync(text, history, opts);
                if (r) return r;
            } catch (_) {}
        }
        return this._localReply(text, history);
    },

    _localReply(text, history) {
        if (typeof DaolaLocalChat !== 'undefined' && typeof DaolaLocalChat.reply === 'function') {
            try {
                const r = DaolaLocalChat.reply(text, history);
                if (r) return r;
            } catch (_) {}
        }
        try {
            if (typeof Fingo !== 'undefined' && typeof Fingo.buildPreviewReply === 'function') {
                const reply = Fingo.buildPreviewReply(text, {
                    blockedKeys: ['install', 'uninstall', 'repair', 'wallpaper'],
                    blockedText: this.L('blocked'), fallbackText: this.L('fallback'), onAction: null
                });
                if (typeof reply === 'string' && reply.trim()) return reply.trim();
            }
        } catch (_) {}
        return this.L('fallback');
    },

    /* ------------------------------ 思考玻璃六点环 ------------------------------ */
    /** 在思考气泡里启动小玻璃 orb（六点环）；WebGL2 不可用时回退 CSS 六点环 */
    _startThinkOrb(canvas) {
        this._stopThinkOrb();
        if (!canvas) return;
        if (typeof DaolaGlass === 'undefined' || !DaolaGlass.supported()) {
            // CSS 回退：六点环
            const dots = document.createElement('div');
            dots.className = 'dgb-dots-css';
            for (let i = 0; i < 6; i++) {
                const d = document.createElement('i');
                d.style.setProperty('--i', String(i));
                dots.appendChild(d);
            }
            canvas.replaceWith(dots);
            return;
        }
        const glass = DaolaGlass.create(canvas, {
            ballWidth: 44, startBar: false
            // 不传 centerCss：默认居中于 canvas 自身（小 orb 嵌在聊天气泡里）
        });
        glass.init().then(() => {
            if (this._thinkGlass !== glass) { try { glass.destroy(); } catch (_) {} return; }
            try {
                const p = (typeof State !== 'undefined' && State.resolveWallpaper) ? State.resolveWallpaper('desktop') : null;
                Promise.resolve(p).then(u => { if (u && this._thinkGlass === glass) glass.setBackground(u); }).catch(() => {});
            } catch (_) {}
            glass.setThinking(true);
            glass.start();
        }).catch(() => {
            if (this._thinkGlass === glass) this._thinkGlass = null;
            try { glass.destroy(); } catch (_) {}
        });
        this._thinkGlass = glass;
    },
    _stopThinkOrb() {
        if (this._thinkGlass) {
            try { this._thinkGlass.destroy(); } catch (_) {}
            this._thinkGlass = null;
        }
    },

    /* ------------------------------ Bot 创建/编辑向导 ------------------------------ */
    _openWizard(botId) {
        const bot = botId ? DaolaBots.getBot(botId) : null;
        this._wizardFor = botId;
        const draft = bot ? JSON.parse(JSON.stringify(bot)) : {
            name: '', note: '', color: 'default', shape: 'default', acc: 'none', useLocalDict: true,
            api: { baseUrl: '', key: '', model: 'gpt-4o-mini' }
        };
        if (!bot) draft.color = '#3cfdc1';
        if (draft.acc === undefined) draft.acc = 'none';
        const colorDefault = (bot && bot.color) ? bot.color : '#3cfdc1';
        const previewBot = { color: bot ? bot.color : '#3cfdc1', shape: bot ? bot.shape : 'default', acc: draft.acc };

        const overlay = document.createElement('div');
        overlay.className = 'rda-wizard';
        overlay.dataset.role = 'wizard';
        overlay.innerHTML = `
          <div class="rda-wizard-card">
            <div class="rda-wizard-head">
              <b>${this.esc(bot ? this.L('wizardEditTitle') : this.L('wizardTitle'))}</b>
              <button class="rda-ic" data-act="wizard-cancel" title="close">×</button>
            </div>
            <div class="rda-wizard-body">
              <div class="rda-wizard-avatar">
                <div class="rda-wizard-ava-preview" data-role="wiz-ava">${this.botSprite(previewBot, 88)}</div>
                <div class="rda-wizard-ava-tools">
                  <div class="rda-tool-row"><span>${this.esc(this.L('botColor'))}</span>
                    <div class="rda-swatches">
                      ${DaolaBots.COLORS.map(c => `<button class="rda-swatch ${c === colorDefault ? 'active' : ''}" data-act="pick-color" data-color="${c}" style="background:${c}" title="${c}"></button>`).join('')}
                    </div></div>
                  <div class="rda-tool-row"><span>${this.esc(this.L('botShape'))}</span>
                    <div class="rda-shapes">
                      ${DaolaBots.SHAPES.map(s => `<button class="rda-shape ${s === draft.shape ? 'active' : ''}" data-act="pick-shape" data-shape="${s}">${this.esc(this.L('shape' + s.charAt(0).toUpperCase() + s.slice(1)))}</button>`).join('')}
                    </div></div>
                  <div class="rda-tool-row"><span>${this.esc(this.L('botAcc'))}</span>
                    <div class="rda-shapes rda-acc-row">
                      ${DaolaBots.ACCESSORIES.map(a => `<button class="rda-shape ${a === draft.acc ? 'active' : ''}" data-act="pick-acc" data-acc="${a}">${this.esc(this.L('acc' + a.charAt(0).toUpperCase() + a.slice(1)))}</button>`).join('')}
                    </div></div>
                  <div class="rda-tool-row"><span>${this.esc(this.L('botPersona'))}</span>
                    <div class="rda-shapes">
                      ${['none'].concat(this.PERSONAS).map(p => `<button class="rda-shape" data-act="pick-persona" data-persona="${p}">${this.esc(this.L('persona' + p.charAt(0).toUpperCase() + p.slice(1)))}</button>`).join('')}
                    </div></div>
                  <button class="rda-pencil-hint">${this.icon('pencil',13)} ${this.esc(this.L('botAvatar'))}</button>
                </div>
              </div>
              <label class="rda-field"><span>${this.esc(this.L('botName'))}</span>
                <input data-wiz="name" maxlength="40" placeholder="${this.esc(this.L('botNamePh'))}" value="${this.esc(draft.name)}"></label>
              <label class="rda-field"><span>${this.esc(this.L('botNote'))}</span>
                <textarea data-wiz="note" rows="3" placeholder="${this.esc(this.L('botNotePh'))}">${this.esc(draft.note)}</textarea></label>
              <label class="rda-check"><input type="checkbox" data-wiz="useLocalDict" ${draft.useLocalDict ? 'checked' : ''}><span>${this.esc(this.L('useLocalDict'))}</span></label>
              <div class="rda-wizard-api">
                <div class="rda-wizard-sub">${this.esc(this.L('apiSettings'))}</div>
                <p class="rda-wizard-note">${this.esc(this.L('apiSelfNote'))}</p>
                <label class="rda-field"><span>${this.esc(this.L('apiBase'))}</span>
                  <input data-wiz="apiBase" placeholder="${this.esc(this.L('apiBasePh'))}" value="${this.esc(draft.api.baseUrl)}"></label>
                <label class="rda-field"><span>${this.esc(this.L('apiKey'))}</span>
                  <input data-wiz="apiKey" type="password" placeholder="${this.esc(this.L('apiKeyPh'))}" value="${this.esc(draft.api.key)}"></label>
                <label class="rda-field"><span>${this.esc(this.L('apiModel'))}</span>
                  <input data-wiz="apiModel" placeholder="${this.esc(this.L('apiModelPh'))}" value="${this.esc(draft.api.model)}"></label>
              </div>
            </div>
            <div class="rda-wizard-foot">
              ${bot ? `<button class="rda-btn-danger" data-act="wizard-delete">${this.esc(this.L('delete'))}</button>` : ''}
              <span class="rda-wizard-spacer"></span>
              <button class="rda-btn" data-act="wizard-cancel">${this.esc(this.L('cancel'))}</button>
              <button class="rda-btn rda-btn-primary" data-act="wizard-save">${this.esc(bot ? this.L('save') : this.L('create'))}</button>
            </div>
          </div>`;
        this.root.appendChild(overlay);
        this._wizardDraft = draft;
        // live preview animation
        const pa = overlay.querySelector('[data-role="wiz-ava"] .daola-sprite');
        if (pa) DaolaBots.mount(pa);
        overlay.addEventListener('click', e => {
            if (e.target === overlay) this._closeWizard();
        });
    },
    _pickColor(color) {
        if (!this._wizardDraft) return;
        this._wizardDraft.color = color;
        const overlay = this.root?.querySelector('[data-role="wizard"]');
        if (!overlay) return;
        overlay.querySelectorAll('.rda-swatch').forEach(b => b.classList.toggle('active', b.dataset.color === color));
        const prev = overlay.querySelector('[data-role="wiz-ava"]');
        if (prev) {
            prev.innerHTML = DaolaBots.sprite({ color, shape: this._wizardDraft.shape }, 88);
            const sp = prev.querySelector('.daola-sprite');
            if (sp) DaolaBots.mount(sp);
        }
    },
    _pickShape(shape) {
        if (!this._wizardDraft) return;
        this._wizardDraft.shape = shape;
        const overlay = this.root?.querySelector('[data-role="wizard"]');
        if (!overlay) return;
        overlay.querySelectorAll('.rda-shape').forEach(b => b.classList.toggle('active', b.dataset.shape === shape));
        const prev = overlay.querySelector('[data-role="wiz-ava"]');
        if (prev) {
            prev.innerHTML = DaolaBots.sprite({ color: this._wizardDraft.color, shape }, 88);
            const sp = prev.querySelector('.daola-sprite');
            if (sp) DaolaBots.mount(sp);
        }
    },
    _pickAcc(acc) {
        if (!this._wizardDraft) return;
        this._wizardDraft.acc = acc;
        const overlay = this.root?.querySelector('[data-role="wizard"]');
        if (!overlay) return;
        overlay.querySelectorAll('[data-act="pick-acc"]').forEach(b => b.classList.toggle('active', b.dataset.acc === acc));
        const prev = overlay.querySelector('[data-role="wiz-ava"]');
        if (prev) {
            prev.innerHTML = DaolaBots.sprite({ color: this._wizardDraft.color, shape: this._wizardDraft.shape, acc }, 88);
            const sp = prev.querySelector('.daola-sprite');
            if (sp) DaolaBots.mount(sp);
        }
    },
    _pickPersona(p) {
        if (!this._wizardDraft) return;
        const key = 'persona' + String(p).charAt(0).toUpperCase() + String(p).slice(1) + 'Note';
        if (p === 'none') {
            this._wizardDraft.acc = 'none';
        } else {
            this._wizardDraft.acc = this.PERSONA_ACC[p] || this._wizardDraft.acc;
            this._wizardDraft.note = this.L(key);
        }
        const overlay = this.root?.querySelector('[data-role="wizard"]');
        if (!overlay) return;
        const noteTa = overlay.querySelector('[data-wiz="note"]');
        if (noteTa && p !== 'none') noteTa.value = this._wizardDraft.note;
        overlay.querySelectorAll('[data-act="pick-persona"]').forEach(b => b.classList.toggle('active', b.dataset.persona === p));
        overlay.querySelectorAll('[data-act="pick-acc"]').forEach(b => b.classList.toggle('active', b.dataset.acc === this._wizardDraft.acc));
        const prev = overlay.querySelector('[data-role="wiz-ava"]');
        if (prev) {
            prev.innerHTML = DaolaBots.sprite({ color: this._wizardDraft.color, shape: this._wizardDraft.shape, acc: this._wizardDraft.acc }, 88);
            const sp = prev.querySelector('.daola-sprite');
            if (sp) DaolaBots.mount(sp);
        }
    },
    _closeWizard() {
        this.root?.querySelector('[data-role="wizard"]')?.remove();
        this._wizardFor = null; this._wizardDraft = null;
    },
    _saveWizard() {
        const overlay = this.root?.querySelector('[data-role="wizard"]');
        if (!overlay || !this._wizardDraft) return;
        const val = k => overlay.querySelector(`[data-wiz="${k}"]`)?.value ?? '';
        const name = val('name').trim();
        if (!name) { this.toast(this.L('needName')); return; }
        const patch = {
            name, note: val('note').trim(),
            color: this._wizardDraft.color, shape: this._wizardDraft.shape, acc: this._wizardDraft.acc,
            useLocalDict: !!overlay.querySelector('[data-wiz="useLocalDict"]')?.checked,
            api: { baseUrl: val('apiBase').trim(), key: val('apiKey'), model: val('apiModel').trim() || 'gpt-4o-mini' }
        };
        if (this._wizardFor) {
            DaolaBots.updateBot(this._wizardFor, patch);
            DaolaBots.setActiveBot(this._wizardFor);
            this.toast(this.L('saved'));
        } else {
            DaolaBots.createBot(patch);
            DaolaBots.setMode('bot');
            this.toast(this.L('created'));
        }
        this._closeWizard();
        this.render();
    },
    _deleteWizardBot() {
        if (!this._wizardFor) return;
        DaolaBots.deleteBot(this._wizardFor);
        this._closeWizard();
        this.render();
        this.toast(this.L('deleted'));
    },

    toast(msg) {
        let el = this.root?.querySelector('.rda-toast');
        if (!el) {
            el = document.createElement('div');
            el.className = 'rda-toast';
            this.root?.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    }
};

if (typeof window !== 'undefined') {
    window.DaolaApp = DaolaApp;
}
