/**
 * Fingo AI 助手 - 关键词映射与响应文本
 */
const FingoData = {
    // 系统级应用（不可卸载）
    systemApps: ['files', 'settings', 'calculator', 'notes', 'browser', 'clock', 'weather', 'appshop', 'photos', 'media'],

    // 用户确认关键词
    confirmYes: [
        '是', '好', '好的', '确认', '确定', '对', '行', '行的', '可以', '可以的', '没问题', '继续', '嗯', '嗯嗯',
        '当然', '要的', '没错', '确定关闭', '确认关闭', '可以关闭', '就这样', '可以执行',
        'yes', 'ok', 'okay', 'confirm', 'sure', 'y', 'yeah', 'yep', 'do it', 'go ahead','Y','Yes','OK','Ok'
    ],
    confirmNo: [
        '否', '不', '不要', '不行', '不了', '取消', '拒绝', '算了', '不用', '别', '不要了', '不用了', '先不要', '暂时不要', '别了',
        'no', 'cancel', 'n', 'nope', 'nah', 'not now', 'stop it','N','NO','No'
    ],

    // 关键词 → 动作映射，每项: { keywords, action, response, responseFail? }
    commands: {
        // ===== 主题切换 =====
        darkMode: {
            keywords: ['深色模式', '深色', '暗色', '暗色模式', '夜间模式', '深色主题', '黑夜模式', 'dark mode', 'dark theme', 'enable dark mode', '开启深色', '切换深色', '黑暗模式', '深色模式', '深色', '暗色模式', '夜間模式', '深色主題', 'ダークモード', 'ダークテーマ', '夜間モード', '暗いテーマ', 'โหมดมืด', 'ธีมมืด', 'โหมดกลางคืน'],
            action: 'setTheme:dark',
            response: { zh: '已为你切换到深色模式 🌙', 'zh-TW': '已為你切換到深色模式 🌙', en: 'Switched to dark mode 🌙', th: 'สลับเป็นโหมดมืดแล้ว 🌙', ja: 'ダークモードに切り替えました 🌙' }
        },
        lightMode: {
            keywords: ['浅色模式', '浅色', '亮色', '亮色模式', '日间模式', '浅色主题', '白天模式', 'light mode', 'light theme', 'enable light mode', '开启浅色', '切换浅色', '淺色模式', '淺色', '亮色模式', '日間模式', '淺色主題', 'ライトモード', 'ライトテーマ', '日間モード', '明るいテーマ', 'โหมดสว่าง', 'ธีมสว่าง', 'โหมดกลางวัน'],
            action: 'setTheme:light',
            response: { zh: '已为你切换到浅色模式 ☀️', 'zh-TW': '已為你切換到淺色模式 ☀️', en: 'Switched to light mode ☀️', th: 'สลับเป็นโหมดสว่างแล้ว ☀️', ja: 'ライトモードに切り替えました ☀️' }
        },
        autoTheme: {
            keywords: ['自动主题', '自动模式', 'auto theme', 'auto mode', '自動主題', '自動模式', '自動テーマ', '自動モード', 'ธีมอัตโนมัติ', 'โหมดอัตโนมัติ'],
            action: 'setTheme:auto',
            response: { zh: '已设为自动主题，将根据时间自动切换 🔄', 'zh-TW': '已設為自動主題，將根據時間自動切換 🔄', en: 'Set to auto theme 🔄', th: 'ตั้งเป็นธีมอัตโนมัติแล้ว จะเปลี่ยนตามเวลา 🔄', ja: '自動テーマに設定しました。時間に応じて自動で切り替わります 🔄' }
        },
        // ===== 模糊效果 =====
        blurOn: {
            keywords: ['开启模糊', '打开模糊', '启用模糊', 'enable blur', 'blur on', '開啟模糊', '打開模糊', '啟用模糊', '模糊效果', 'ぼかしを有効に', 'ぼかしをオン', 'ぼかし有効', 'เปิดใช้งานเอฟเฟกต์โปร่งใส', 'เปิดเบลอ', 'เปิด blur'],
            action: 'setBlur:true',
            response: { zh: '模糊效果已开启 ✨', 'zh-TW': '模糊效果已開啟 ✨', en: 'Blur effect enabled ✨', th: 'เปิดเอฟเฟกต์เบลอแล้ว ✨', ja: 'ぼかし効果をオンにしました ✨' }
        },
        blurOff: {
            keywords: ['关闭模糊', '禁用模糊', 'disable blur', 'blur off', '關閉模糊', '停用模糊', '禁用模糊', 'ぼかしを無効に', 'ぼかしをオフ', 'ぼかし無効', 'ปิดใช้งานเอฟเฟกต์โปร่งใส', 'ปิดเบลอ', 'ปิด blur'],
            action: 'setBlur:false',
            response: { zh: '模糊效果已关闭', 'zh-TW': '模糊效果已關閉', en: 'Blur effect disabled', th: 'ปิดเอฟเฟกต์เบลอแล้ว', ja: 'ぼかし効果をオフにしました' }
        },
        // ===== 动画效果 =====
        animOn: {
            keywords: ['开启动画', '打开动画', '启用动画', 'enable animation', 'animation on', '開啟動畫', '打開動畫', '啟用動畫', '動效', 'アニメーションを有効に', 'アニメーションをオン', 'เปิดใช้งานแอนิเมชัน', 'เปิดแอนิเมชัน'],
            action: 'setAnimation:true',
            response: { zh: '动画效果已开启 🎬', 'zh-TW': '動畫效果已開啟 🎬', en: 'Animation enabled 🎬', th: 'เปิดเอฟเฟกต์แอนิเมชันแล้ว 🎬', ja: 'アニメーション効果をオンにしました 🎬' }
        },
        animOff: {
            keywords: ['关闭动画', '禁用动画', 'disable animation', 'animation off', '關閉動畫', '停用動畫', '禁用動畫', 'アニメーションを無効に', 'アニメーションをオフ', 'ปิดใช้งานแอนิเมชัน', 'ปิดแอนิเมชัน'],
            action: 'setAnimation:false',
            response: { zh: '动画效果已关闭', 'zh-TW': '動畫效果已關閉', en: 'Animation disabled', th: 'ปิดเอฟเฟกต์แอนิเมชันแล้ว', ja: 'アニメーション効果をオフにしました' }
        },
        // ===== 窗口模糊 =====
        windowBlurOn: {
            keywords: ['开启窗口模糊', '窗口毛玻璃', 'window blur on', 'enable window blur', '開啟視窗模糊', '視窗毛玻璃', '視窗模糊', 'ウィンドウのぼかしを有効に', 'ウィンドウぼかし', 'เปิดเบลอหน้าต่าง', 'เปิดเอฟเฟกต์โปร่งใสหน้าต่าง'],
            action: 'setWindowBlur:true',
            response: { zh: '窗口全局模糊已开启。', 'zh-TW': '視窗全域性模糊已開啟。', en: 'Global window blur enabled.', th: 'เปิดเบลอหน้าต่างทั่วทั้งระบบแล้ว', ja: 'ウィンドウ全体のぼかしをオンにしました' }
        },
        windowBlurOff: {
            keywords: ['关闭窗口模糊', 'window blur off', 'disable window blur', '關閉視窗模糊', '關閉視窗毛玻璃', 'ウィンドウのぼかしを無効に', 'ウィンドウぼかしをオフ', 'ปิดเบลอหน้าต่าง', 'ปิดเอฟเฟกต์โปร่งใสหน้าต่าง'],
            action: 'setWindowBlur:false',
            response: { zh: '窗口模糊效果已关闭', 'zh-TW': '視窗模糊效果已關閉', en: 'Window blur disabled', th: 'ปิดเบลอหน้าต่างแล้ว', ja: 'ウィンドウのぼかしをオフにしました' }
        },
        // ===== 网页全屏 =====
        autoFullscreenOn: {
            keywords: [
                '开启网页自动全屏',
                '开启网页全屏',
                '打开网页全屏',
                '启用网页全屏',
                '打开网页自动全屏',
                '启用网页自动全屏',
                '开启自动网页全屏',
                '打开自动网页全屏',
                '启用自动网页全屏',
                '开启自动全屏',
                '打开自动全屏',
                '启用自动全屏',
                '开启开机自动全屏',
                '打开开机自动全屏',
                'enable auto fullscreen',
                'turn on auto fullscreen',
                'enable web auto fullscreen',
                'turn on web auto fullscreen'
            , '開啟網頁自動全屏', '開啟自動全屏', '開啟開機全屏', '開啟自動全螢幕', '自動全画面を有効に', 'ウェブ自動全画面をオン', '自動全画面表示をオン', 'เปิดแบบเต็มหน้าจออัตโนมัติ', 'เปิดเว็บเพจเต็มหน้าจออัตโนมัติ'],
            action: 'setAutoFullscreen:true',
            response: {
                zh: '已开启“开机自动网页全屏”。',
                en: 'Enabled "Auto Web Fullscreen On Boot".',
                'zh-TW': '已開啟「開機自動網頁全螢幕」。',
                th: 'เปิดใช้งาน "เว็บเพจแบบเต็มหน้าจออัตโนมัติเมื่อเปิดเครื่อง" แล้ว',
                ja: '「起動時にウェブページを自動で全画面表示」を有効にしました。'
            }
        },
        autoFullscreenOff: {
            keywords: [
                '关闭网页自动全屏',
                '关闭自动网页全屏',
                '关闭自动全屏',
                '关掉自动全屏',
                '禁用自动网页全屏',
                '禁用自动全屏',
                '关闭开机自动全屏',
                'disable auto fullscreen',
                'turn off auto fullscreen',
                'disable web auto fullscreen',
                'turn off web auto fullscreen'
            , '關閉網頁自動全屏', '關閉自動全屏', '關閉開機全屏', '關閉自動全螢幕', '自動全画面を無効に', 'ウェブ自動全画面をオフ', '自動全画面表示をオフ', 'ปิดแบบเต็มหน้าจออัตโนมัติ', 'ปิดเว็บเพจเต็มหน้าจออัตโนมัติ'],
            action: 'setAutoFullscreen:false',
            response: {
                zh: '已关闭“开机自动网页全屏”。',
                en: 'Disabled "Auto Web Fullscreen On Boot".',
                'zh-TW': '已關閉「開機自動網頁全螢幕」。',
                th: 'ปิดใช้งาน "เว็บเพจแบบเต็มหน้าจออัตโนมัติเมื่อเปิดเครื่อง" แล้ว',
                ja: '「起動時にウェブページを自動で全画面表示」を無効にしました。'
            }
        },
        enterWebFullscreen: {
            keywords: [
                '进入网页全屏',
                '进入全屏',
                '打开当前全屏',
                '当前页面全屏',
                '立刻全屏',
                '马上全屏',
                'enter fullscreen',
                'go fullscreen',
                'fullscreen now'
            , '進入網頁全屏', '進入全屏', '立刻全屏', '馬上全屏', '進入全螢幕', '全画面表示にする', '全画面に入る', 'ウェブ全画面', 'เข้าสู่แบบเต็มหน้าจอ', 'ทำให้เต็มหน้าจอ', 'เข้าสู่หน้าจอเต็ม'],
            action: 'setDocumentFullscreen:true',
            response: {
                zh: '正在进入网页全屏。',
                en: 'Entering web fullscreen.',
                'zh-TW': '正在進入網頁全螢幕。',
                th: 'กำลังเข้าสู่โหมดเว็บเพจแบบเต็มหน้าจอ',
                ja: 'ウェブページを全画面表示にしています。'
            }
        },
        exitWebFullscreen: {
            keywords: [
                '退出网页全屏',
                '退出全屏',
                '关闭当前全屏',
                '取消全屏',
                '恢复窗口模式',
                'exit fullscreen',
                'leave fullscreen',
                'close fullscreen'
            , '退出網頁全屏', '退出全屏', '取消全屏', '退出全螢幕', '全画面表示を終了', '全画面を解除', '全画面から戻る', 'ออกจากแบบเต็มหน้าจอ', 'ยกเลิกแบบเต็มหน้าจอ', 'กลับจากหน้าจอเต็ม'],
            action: 'setDocumentFullscreen:false',
            response: {
                zh: '已退出网页全屏。',
                en: 'Exited web fullscreen.',
                'zh-TW': '已退出網頁全螢幕。',
                th: 'ออกจากโหมดเว็บเพจแบบเต็มหน้าจอแล้ว',
                ja: 'ウェブページの全画面表示を終了しました。'
            }
        },
        autoFullscreenBootGuide: {
            keywords: [
                '开机自动网页全屏怎么开',
                '开机自动网页全屏怎么关',
                '自动网页全屏怎么开',
                '自动网页全屏怎么关',
                'how to enable auto web fullscreen on boot',
                'how to disable auto web fullscreen on boot'
            , '開機自動網頁全屏怎麼開', '自動網頁全屏怎麼關', '自動全螢幕怎麼開', '起動時の自動全画面の設定方法', '自動全画面のオンオフ方法', 'วิธีเปิดแบบเต็มหน้าจออัตโนมัติตอนเปิดเครื่อง', 'วิธีตั้งค่าเต็มหน้าจออัตโนมัติ'],
            action: 'openSettings:personalization',
            response: {
                zh: '你可以在「设置 → 个性化」里找到「开机自动网页全屏」开关。\n我已帮你打开对应页面。\n\n你也可以直接对我说：\n-「开启网页自动全屏」\n-「关闭网页自动全屏」',
                en: 'Go to "Settings → Personalization" and find "Auto Web Fullscreen On Boot".\nI opened that page for you.\n\nYou can also tell me directly:\n- "enable auto fullscreen"\n- "disable auto fullscreen"',
                'zh-TW': '你可以在「設定 → 個人化」裡找到「開機自動網頁全螢幕」開關。\n我已經幫你打開對應頁面。\n\n你也可以直接對我說：\n-「開啟網頁自動全螢幕」\n-「關閉網頁自動全螢幕」',
                th: 'คุณสามารถพบสวิตช์ "เว็บเพจแบบเต็มหน้าจออัตโนมัติเมื่อเปิดเครื่อง" ได้ที่ "การตั้งค่า → การปรับแต่ง"\nฉันเปิดหน้านั้นให้คุณแล้ว\n\nคุณยังสามารถบอกฉันได้โดยตรงว่า:\n- "เปิดใช้งานแบบเต็มหน้าจออัตโนมัติ"\n- "ปิดใช้งานแบบเต็มหน้าจออัตโนมัติ"',
                ja: '「設定 → パーソナライズ」で「起動時にウェブページを自動で全画面表示」の切り替えができます。\n該当ページを開いておきました。\n\n次のように直接言っていただいてもOKです：\n- 「自動全画面を有効にして」\n- 「自動全画面を無効にして」'
            }
        },
        // ===== 全屏相关（默认走关闭确认） =====
        autoFullscreen: {
            keywords: [
                '\u5168\u5c4f',
                '\u81ea\u52a8\u5168\u5c4f',
                '\u7f51\u9875\u5168\u5c4f',
                '\u5f00\u673a\u5168\u5c4f',
                '\u9000\u51fa\u5168\u5c4f',
                'fullscreen',
                'full screen',
                'auto fullscreen'
            , '全屏', '自動全屏', '網頁全屏', '開機全屏', '全螢幕', '全画面', '全画面表示', '自動全画面', 'ぜんがめん', 'フルスクリーン', 'แบบเต็มหน้าจอ', 'เต็มหน้าจอ', 'หน้าจอเต็ม'],
            action: 'confirmAutoFullscreen:disable',
            response: {
                zh: '\u68c0\u6d4b\u5230\u4f60\u5728\u95ee\u5168\u5c4f\u3002\u8981\u5173\u95ed\u201c\u5f00\u673a\u81ea\u52a8\u7f51\u9875\u5168\u5c4f\u201d\u5417\uff1f\uff08\u786e\u5b9a/\u4e0d\u8981\uff09',
                en: 'You asked about fullscreen. Disable "Auto Web Fullscreen On Boot"? (yes/no)',
                'zh-TW': '偵測到你在問全螢幕。要關閉「開機自動網頁全螢幕」嗎？（確定/不要）',
                th: 'ดูเหมือนคุณกำลังถามเรื่องแบบเต็มหน้าจอ ต้องการปิด "เว็บเพจแบบเต็มหน้าจออัตโนมัติเมื่อเปิดเครื่อง" ไหม? (ใช่/ไม่)',
                ja: '全画面表示について質問されているようです。「起動時にウェブページを自動で全画面表示」を無効にしますか？（はい/いいえ）'
            }
        },
        taskViewOpen: {
            keywords: ['打开任务视图', '打开多任务视图', '进入任务视图', '进入多任务视图', 'open task view', 'open multitask view', '打開工作檢視', '開啟工作檢視', '進入工作檢視', '打開多工檢視', 'タスクビューを開く', 'タスクビュー', 'マルチタスクビューを開く', 'เปิด Task View', 'เปิดมุมมองงาน', 'เปิดมุมมองหลายงาน'],
            action: 'taskView:open',
            response: { zh: '已打开任务视图。', 'zh-TW': '已開啟任務檢視。', en: 'Task View opened.', th: 'เปิดมุมมองงานแล้ว', ja: 'タスクビューを開きました' }
        },
        taskViewClose: {
            keywords: ['关闭任务视图', '关闭多任务视图', '退出任务视图', '退出多任务视图', 'close task view', 'exit task view', '關閉工作檢視', '退出工作檢視', '關閉多工檢視', 'タスクビューを閉じる', 'タスクビューを終了', 'ปิด Task View', 'ปิดมุมมองงาน'],
            action: 'taskView:close',
            response: { zh: '已关闭任务视图。', 'zh-TW': '已關閉任務檢視。', en: 'Task View closed.', th: 'ปิดมุมมองงานแล้ว', ja: 'タスクビューを閉じました' }
        },
        minimizeAllWindows: {
            keywords: ['最小化全部窗口', '最小化所有窗口', '收起全部窗口', '一键最小化', 'minimize all windows', 'show desktop', '最小化所有視窗', '最小化全部視窗', '收起所有視窗', '顯示桌面', 'すべてのウィンドウを最小化', '全ウィンドウ最小化', 'デスクトップを表示', 'ย่อหน้าต่างทั้งหมด', 'ย่อทุกหน้าต่าง', 'แสดงเดสก์ท็อป'],
            action: 'window:minimizeAll',
            response: { zh: '已最小化所有窗口。', 'zh-TW': '已最小化所有視窗。', en: 'All windows minimized.', th: 'ย่อหน้าต่างทั้งหมดแล้ว', ja: 'すべてのウィンドウを最小化しました' }
        },
        minimizeTopWindow: {
            keywords: ['最小化当前窗口', '最小化前台窗口', '收起当前窗口', '收起前台窗口', 'minimize current window', 'minimize top window', '最小化當前視窗', '最小化前台視窗', '收起當前視窗', '現在のウィンドウを最小化', '前面のウィンドウを最小化', 'ย่อหน้าต่างปัจจุบัน', 'ย่อหน้าต่างที่ใช้งานอยู่'],
            action: 'window:minimizeTop',
            response: { zh: '已最小化当前窗口。', 'zh-TW': '已最小化當前視窗。', en: 'Top window minimized.', th: 'ย่อหน้าต่างปัจจุบันแล้ว', ja: '最前面のウィンドウを最小化しました' }
        },
        snapLayoutGuide: {
            keywords: [
                '怎么分屏',
                '如何分屏',
                '贴边布局怎么用',
                '怎么贴边布局',
                '窗口贴边',
                '分屏布局',
                'how to snap windows',
                'how to use snap layout',
                'window snapping'
            , '怎麼分屏', '如何分屏', '貼邊布局', '窗口貼邊', '分屏布局', '画面分割の使い方', 'スナップレイアウト', 'ウィンドウを分割', '貼り付けレイアウト', 'วิธีแบ่งหน้าจอ', 'วิธีจัดวางแบบติดขอบ', 'การแบ่งหน้าจอ', 'จัดหน้าต่างติดขอบ'],
            action: 'openSettings:multitask',
            response: {
                zh: '分屏/贴边布局可以这样用：\n1. 拖动窗口到屏幕左/右边缘，松手即可半屏\n2. 拖动到四角可四分屏\n3. 鼠标悬停窗口「最大化」按钮，也可选择布局\n\n我已为你打开「设置 → 多任务」，你可以检查贴边分屏是否开启。',
                en: 'Use snap layouts like this:\n1. Drag a window to left/right edge and release for half screen\n2. Drag to corners for quarter layouts\n3. Hover the maximize button to pick a layout\n\nI opened "Settings → Multitasking" so you can check snap options.',
                'zh-TW': '貼齊/分割畫面可以這樣用：\n1. 把視窗拖到螢幕左/右邊緣，放開就是半螢幕\n2. 拖到四角可以四分畫面\n3. 滑鼠懸停在視窗的「最大化」按鈕上，也可以選擇配置\n\n我已經幫你打開「設定 → 多工」，你可以檢查貼齊分割是否開啟。',
                th: 'ใช้การจัดวางแบบติดขอบ/แบ่งหน้าจอได้ดังนี้:\n1. ลากหน้าต่างไปขอบซ้ายหรือขวาของหน้าจอ แล้วปล่อยจะได้ครึ่งหน้าจอ\n2. ลากไปมุมทั้งสี่จะแบ่งเป็นสี่ส่วน\n3. วางเมาส์เหนือปุ่ม "ขยายสูงสุด" ของหน้าต่างเพื่อเลือกการจัดวาง\n\nฉันเปิด "การตั้งค่า → งานหลายอย่าง" ให้คุณแล้ว คุณสามารถตรวจสอบว่าการติดขอบเปิดอยู่หรือไม่',
                ja: 'スナップレイアウト（画面分割）は次のように使います：\n1. ウィンドウを画面の左/右端にドラッグして離すと半分のサイズになります\n2. 四隅にドラッグすると4分割できます\n3. ウィンドウの「最大化」ボタンにマウスを乗せてもレイアウトを選べます\n\n「設定 → マルチタスク」を開いておきました。スナップが有効か確認できます。'
            }
        },
        panelGuide: {
            keywords: [
                '怎么打开控制中心',
                '如何打开控制中心',
                '怎么打开通知中心',
                '如何打开通知中心',
                '控制中心怎么开',
                '通知中心怎么开',
                'how to open control center',
                'how to open notification center'
            , '怎麼打開控制中心', '控制中心怎麼開', '通知中心怎麼開', '怎麼打開通知中心', 'コントロールセンターの開き方', '通知センターの開き方', 'วิธีเปิดศูนย์ควบคุม', 'วิธีเปิดศูนย์แจ้งเตือน', 'เปิดศูนย์ควบคุมยังไง'],
            action: 'none',
            response: {
                zh: '打开方式如下：\n1. 控制中心：点任务栏右下角快捷区，或按 Alt+A\n2. 通知中心：点任务栏时间区域\n\n如果你愿意，我也可以直接帮你打开控制中心。',
                en: 'Here are quick ways:\n1. Control Center: click the quick-area at bottom-right, or press Alt+A\n2. Notification Center: click the taskbar time area\n\nIf you want, I can also open Control Center for you now.',
                'zh-TW': '打開方式如下：\n1. 控制中心：點工作列右下角快捷區，或按 Alt+A\n2. 通知中心：點工作列時間區域\n\n如果你願意，我也可以直接幫你打開控制中心。',
                th: 'วิธีเปิดมีดังนี้:\n1. ศูนย์ควบคุม: คลิกพื้นที่ลัดที่มุมขวาล่างของทาสก์บาร์ หรือกด Alt+A\n2. ศูนย์แจ้งเตือน: คลิกพื้นที่เวลาบนทาสก์บาร์\n\nถ้าต้องการ ฉันสามารถเปิดศูนย์ควบคุมให้คุณได้เลย',
                ja: '開き方は次のとおりです：\n1. コントロールセンター：タスクバーの右下のクイック領域をクリック、または Alt+A\n2. 通知センター：タスクバーの時刻の部分をクリック\n\nよければ、コントロールセンターを開いておきますよ。'
            }
        },
        openControlCenter: {
            keywords: ['打开控制中心', '打开快捷设置', 'open control center', 'open quick settings', '打開控制中心', '開啟控制中心', '打開快捷設定', 'コントロールセンターを開く', 'クイック設定を開く', 'เปิดศูนย์ควบคุม', 'เปิดการตั้งค่าด่วน'],
            action: 'panel:control',
            response: { zh: '已为你打开控制中心。', 'zh-TW': '已為你開啟控制中心。', en: 'Control Center opened.', th: 'เปิดศูนย์ควบคุมแล้ว', ja: 'コントロールセンターを開きました' }
        },
        openNotificationCenter: {
            keywords: ['打开通知中心', '查看通知', '打开消息中心', 'open notification center', 'open notifications', '打開通知中心', '開啟通知中心', '查看通知', '通知センターを開く', '通知を表示', 'เปิดศูนย์แจ้งเตือน', 'ดูการแจ้งเตือน'],
            action: 'panel:notification',
            response: { zh: '已为你打开通知中心。', 'zh-TW': '已為你開啟通知中心。', en: 'Notification Center opened.', th: 'เปิดศูนย์แจ้งเตือนแล้ว', ja: '通知センターを開きました' }
        },
        resetThemeEffectsGuide: {
            keywords: [
                '怎么重置主题和动效到默认',
                '如何重置主题和动效',
                '主题和动效怎么恢复默认',
                'how to reset theme and effects to default',
                'how to reset appearance defaults'
            , '怎麼重置主題和動效', '主題和動效怎麼恢復默認', '如何重置外觀', 'テーマとエフェクトを初期設定に戻す方法', '外観をリセットする方法', 'วิธีคืนค่าธีมและเอฟเฟกต์เป็นค่าเริ่มต้น', 'วิธีรีเซ็ตลักษณะ'],
            action: 'none',
            response: {
                zh: '你可以这样恢复默认外观：\n1. 主题设为浅色（Light）\n2. 开启动画\n3. 开启模糊与窗口模糊\n4. 关闭新版外观（V2）\n\n如果你希望我直接执行，回复「重置主题和动效」。',
                en: 'To restore default appearance:\n1. Set theme to Light\n2. Enable animation\n3. Keep Fluent V2 enabled\n4. Keep solid window backgrounds\n\nIf you want me to apply it now, reply "reset theme and effects".',
                'zh-TW': '你可以這樣還原預設外觀：\n1. 主題設為淺色（Light）\n2. 開啟動畫\n3. 開啟模糊與視窗模糊\n4. 關閉新版外觀（V2）\n\n如果你希望我直接執行，回覆「重置主題和動效」。',
                th: 'คุณสามารถคืนค่าลักษณะเริ่มต้นได้ดังนี้:\n1. ตั้งค่าธีมเป็น Light\n2. เปิดใช้งานแอนิเมชัน\n3. เปิดใช้งานเอฟเฟกต์โปร่งใส (blur) และ blur ของหน้าต่าง\n4. ปิดใช้งานรูปลักษณ์ใหม่ (V2)\n\nถ้าต้องการให้ฉันทำให้เลย พิมพ์ "reset theme and effects"',
                ja: '外観を初期設定に戻すには：\n1. テーマを「ライト」に設定\n2. アニメーションを有効にする\n3. ぼかしとウィンドウのぼかしを有効にする\n4. 新しい外観（V2）を無効にする\n\n直接実行してほしい場合は「reset theme and effects」と返信してください。'
            }
        },
        resetThemeEffectsNow: {
            keywords: ['重置主题和动效', '恢复默认主题和动效', '重置外观默认', 'reset theme and effects', 'reset appearance defaults', '重置主題和動效', '恢復默認主題和動效', '重置外觀默認', 'テーマとエフェクトをリセット', '外観を初期化', 'รีเซ็ตธีมและเอฟเฟกต์', 'คืนค่าลักษณะเป็นค่าเริ่มต้น'],
            action: 'resetAppearanceDefaults',
            response: { zh: '已将主题与动效恢复为默认设置。', 'zh-TW': '已將主題與動效恢復為預設設定。', en: 'Theme and effects have been reset to defaults.', th: 'ตั้งค่าธีมและเอฟเฟกต์กลับเป็นค่าเริ่มต้นแล้ว', ja: 'テーマとエフェクトをデフォルトに戻しました' }
        },
        taskbarPinGuide: {
            keywords: [
                '任务栏能不能固定app',
                '任务栏能固定app吗',
                '任务栏可以固定应用吗',
                '怎么固定到任务栏',
                '如何固定到任务栏',
                '固定app到任务栏',
                '把应用固定到任务栏',
                'pin app to taskbar',
                'pin to taskbar',
                'can i pin app to taskbar',
                'how to pin app to taskbar'
            , '怎麼固定到工作列', '如何固定到工作列', '固定app到工作列', '工作列固定', 'タスクバーにピン留めする方法', 'タスクバーに固定する方法', 'วิธีปักหมุดแอปที่ทาสก์บาร์', 'ปักหมุดที่ทาสก์บาร์', 'วิธีตรึงแอปที่ทาสก์บาร์'],
            action: 'none',
            response: {
                zh: '可以，操作很简单：\n1. 打开开始菜单（按 Alt 或点任务栏开始按钮）\n2. 找到目标 App，鼠标右键\n3. 在菜单里点「固定到任务栏」\n\n如果 App 已经在运行，也可以直接右键任务栏里的该图标，选择「固定到任务栏」。',
                en: 'Yes, it is easy:\n1. Open Start Menu (press Alt or click Start)\n2. Right-click the target app\n3. Choose "Pin to taskbar"\n\nIf the app is already running, right-click its taskbar icon and choose "Pin to taskbar".',
                'zh-TW': '可以，操作很簡單：\n1. 開啟開始功能表（按 Alt 或點工作列的開始按鈕）\n2. 找到目標 App，滑鼠右鍵\n3. 在選單裡點「釘選到工作列」\n\n如果 App 已經在執行，也可以直接右鍵工作列裡的該圖示，選擇「釘選到工作列」。',
                th: 'ได้เลย ง่ายมาก:\n1. เปิดเมนูเริ่ม (กด Alt หรือคลิกปุ่มเริ่มบนทาสก์บาร์)\n2. หาแอปที่ต้องการ แล้วคลิกขวา\n3. เลือก "ปักหมุดที่ทาสก์บาร์"\n\nถ้าแอปเปิดอยู่แล้ว คลิกขวาที่ไอคอนบนทาสก์บาร์แล้วเลือก "ปักหมุดที่ทาสก์บาร์" ได้เลย',
                ja: 'はい、簡単です：\n1. スタートメニューを開く（Alt キー、またはタスクバーのスタートボタンをクリック）\n2. 目的のアプリを右クリック\n3. メニューから「タスクバーにピン留め」を選択\n\nアプリが起動中の場合は、タスクバーのアイコンを右クリックして「タスクバーにピン留め」を選んでもOKです。'
            }
        },
        taskbarUnpinGuide: {
            keywords: [
                '怎么取消固定任务栏',
                '如何取消固定任务栏',
                '从任务栏取消固定',
                '取消固定到任务栏',
                '解除任务栏固定',
                'unpin from taskbar',
                'how to unpin app from taskbar'
            , '怎麼取消固定工作列', '從工作列取消固定', '解除工作列固定', 'タスクバーからピン留めを外す方法', 'ピン留めを解除する方法', 'วิธียกเลิกการปักหมุดจากทาสก์บาร์', 'ยกเลิกการตรึงแอปที่ทาสก์บาร์'],
            action: 'none',
            response: {
                zh: '取消固定也很快：\n1. 在任务栏找到该 App 图标\n2. 右键图标\n3. 选择「从任务栏取消固定」',
                en: 'To unpin:\n1. Find the app icon on taskbar\n2. Right-click it\n3. Choose "Unpin from taskbar"',
                'zh-TW': '取消釘選也很快：\n1. 在工作列找到該 App 圖示\n2. 右鍵圖示\n3. 選擇「從工作列取消釘選」',
                th: 'การยกเลิกการปักหมุดก็เร็วเช่นกัน:\n1. หาไอคอนแอปบนทาสก์บาร์\n2. คลิกขวาที่ไอคอน\n3. เลือก "ยกเลิกการปักหมุดจากทาสก์บาร์"',
                ja: 'ピン留めの解除も簡単です：\n1. タスクバーで該当アプリのアイコンを探す\n2. アイコンを右クリック\n3. 「タスクバーからピン留めを外す」を選択'
            }
        },
        windowRestoreGuide: {
            keywords: [
                '最小化窗口去哪了',
                '窗口最小化后怎么恢复',
                '窗口不见了怎么办',
                '怎么恢复窗口',
                'where is minimized window',
                'how to restore minimized window'
            , '最小化視窗去哪了', '視窗最小化後怎麼恢復', '視窗不見了怎麼辦', '怎麼恢復視窗', '最小化したウィンドウの復元方法', 'ウィンドウが見つからない', 'ウィンドウを戻す', 'วิธีเรียกคืนหน้าต่างที่ย่อแล้ว', 'หน้าต่างหายไปไหน', 'เรียกหน้าต่างกลับมา'],
            action: 'none',
            response: {
                zh: '可以这样恢复窗口：\n1. 点击任务栏中对应 App 图标（最常用）\n2. 或按 Alt+W 打开任务视图，再单击窗口\n3. 若全都收起了，可先按 Alt+D 再点目标 App',
                en: 'You can restore windows by:\n1. Clicking the app icon on taskbar (most common)\n2. Or press Alt+W for Task View, then click the window\n3. If everything is minimized, press Alt+D first, then click the target app',
                'zh-TW': '可以這樣還原視窗：\n1. 點工作列中對應 App 圖示（最常用）\n2. 或按 Alt+W 開啟工作檢視，再單擊視窗\n3. 若全都縮小了，可先按 Alt+D 再點目標 App',
                th: 'คุณสามารถเรียกคืนหน้าต่างได้ดังนี้:\n1. คลิกไอคอนแอปบนทาสก์บาร์ (วิธีที่ใช้บ่อยที่สุด)\n2. หรือกด Alt+W เพื่อเปิด Task View แล้วคลิกหน้าต่าง\n3. ถ้าย่อทั้งหมดแล้ว ให้กด Alt+D ก่อน แล้วคลิกแอปที่ต้องการ',
                ja: 'ウィンドウを復元するには：\n1. タスクバーの該当アプリのアイコンをクリック（一番よく使う方法）\n2. または Alt+W でタスクビューを開き、ウィンドウをクリック\n3. すべて最小化されている場合は Alt+D を押してから目的のアプリをクリック'
            }
        },
        quickStartGuide: {
            keywords: [
                '新手怎么用',
                '怎么快速上手',
                '刚开始怎么用',
                '新手教程',
                'quick start',
                'new user guide',
                'how to get started'
            , '新手怎麼用', '怎麼快速上手', '新手教程', '剛開始怎麼用', '初心者の使い方', 'クイックスタート', 'はじめての使い方', 'วิธีใช้งานสำหรับมือใหม่', 'คู่มือเริ่มต้น', 'เริ่มต้นใช้งาน', 'มือใหม่ใช้ยังไง'],
            action: 'none',
            response: {
                zh: '给你一份 30 秒快速上手：\n1. 按 Alt 打开开始菜单\n2. 按 Alt+I 打开设置\n3. 按 Alt+W 打开任务视图\n4. 右键开始菜单中的 App 可「固定到任务栏」\n5. 不会的直接问我：例如「怎么切换语言」「怎么安装应用」',
                en: 'Here is a 30-second quick start:\n1. Press Alt to open Start Menu\n2. Press Alt+I to open Settings\n3. Press Alt+W to open Task View\n4. Right-click apps in Start Menu to "Pin to taskbar"\n5. Ask me directly, e.g. "how to change language" or "how to install apps"',
                'zh-TW': '給你一份 30 秒快速上手：\n1. 按 Alt 開啟開始功能表\n2. 按 Alt+I 開啟設定\n3. 按 Alt+W 開啟工作檢視\n4. 右鍵開始功能表中的 App 可「釘選到工作列」\n5. 不會的直接問我：例如「怎麼切換語言」「怎麼安裝應用程式」',
                th: 'นี่คือคำแนะนำเริ่มต้นใน 30 วินาที:\n1. กด Alt เพื่อเปิดเมนูเริ่ม\n2. กด Alt+I เพื่อเปิดการตั้งค่า\n3. กด Alt+W เพื่อเปิด Task View\n4. คลิกขวาที่แอปในเมนูเริ่มเพื่อ "ปักหมุดที่ทาสก์บาร์"\n5. ไม่รู้เรื่องไหนก็ถามฉันได้เลย เช่น "วิธีเปลี่ยนภาษา" หรือ "วิธีติดตั้งแอป"',
                ja: '30秒でわかるクイックスタート：\n1. Alt キーでスタートメニューを開く\n2. Alt+I で設定を開く\n3. Alt+W でタスクビューを開く\n4. スタートメニューのアプリを右クリックすると「タスクバーにピン留め」できます\n5. わからないことは直接聞いてください。例：「言語を変更するには」「アプリをインストールするには」'
            }
        },
        shutdown: {
            keywords: ['关机', '关闭电脑', 'shutdown', 'power off', 'shut down', '關機', '關閉電腦', '關電腦', 'シャットダウン', '電源を切る', 'コンピューターを切る', 'ปิดเครื่อง', 'ปิดคอมพิวเตอร์', 'ปิดระบบ'],
            action: 'power:shutdown',
            response: { zh: '正在为你关机...', 'zh-TW': '正在為你關機...', en: 'Shutting down...', th: 'กำลังปิดระบบ...', ja: 'シャットダウンしています...' }
        },
        restart: {
            keywords: ['重启', '重新启动', 'restart', 'reboot', '重啟', '重新啟動', '重新開機', '再起動', 'リスタート', 'コンピューターを再起動', 'รีสตาร์ท', 'เริ่มใหม่', 'รีบูต', 'เปิดใหม่'],
            action: 'power:restart',
            response: { zh: '正在为你重启系统...', 'zh-TW': '正在為你重啟系統...', en: 'Restarting...', th: 'กำลังรีสตาร์ทระบบ...', ja: '再起動しています...' }
        },
        logout: {
            keywords: ['注销', '登出', 'logout', 'sign out', 'log out', '註銷', '登出', '退出登錄', 'ログアウト', 'サインアウト', 'ออกจากระบบ', 'ล็อกเอาต์', 'ออกจากบัญชี'],
            action: 'power:logout',
            response: { zh: '正在注销...', 'zh-TW': '正在登出...', en: 'Logging out...', th: 'กำลังออกจากระบบ...', ja: 'ログアウトしています...' }
        },
        lock: {
            keywords: ['锁屏', '锁定', 'lock', 'lock screen', '鎖屏', '鎖定', '鎖定畫面', '画面ロック', 'ロック画面', 'ロックする', 'ล็อกหน้าจอ', 'ล็อก', 'ล็อกหน้าจอเครื่อง'],
            action: 'power:lock',
            response: { zh: '正在锁定屏幕 🔒', 'zh-TW': '正在鎖定螢幕 🔒', en: 'Locking screen 🔒', th: 'กำลังล็อกหน้าจอ 🔒', ja: '画面をロックしています 🔒' }
        },
        // ===== 打开应用（通用） =====
        openApp: {
            keywords: ['打开', '启动', '运行', '打开一下', '开一下', '点开', 'open', 'launch', 'run', 'start', '打開', '啟動', '運行', '開一下', '點開', '開く', '起動する', '実行する', '立ち上げる', 'เปิด', 'เปิดใช้งาน', 'เปิดแอป', 'เริ่มต้น'],
            action: 'openApp',
            response: { zh: '正在打开 {app} ...', 'zh-TW': '正在開啟 {app} ...', en: 'Opening {app} ...', th: 'กำลังเปิด {app} ...', ja: '{app} を開いています ...' },
            responseNotFound: { zh: '找不到该应用，你可以打开 App Shop 浏览可用应用 🛒', en: 'App not found. Open App Shop to browse available apps 🛒' },
            responseAskInstall: { zh: '{app}还未安装，是否要安装？（是/否）', en: '{app} is not installed. Install it? (yes/no)' }
        },
        // ===== 卸载应用 =====
        uninstall: {
            keywords: ['卸载', '删除应用', 'uninstall', 'remove app', '卸載', '刪除應用', '移除應用', '解除安裝', 'アンインストール', 'アプリを削除', '削除する', 'ถอนการติดตั้ง', 'ลบแอป', 'ลบแอปพลิเคชัน'],
            action: 'uninstall',
            response: { zh: '已卸载 {app}✅', 'zh-TW': '已解除安裝 {app}✅', en: 'Uninstalled {app} ✅', th: 'ถอนการติดตั้ง {app} แล้ว ✅', ja: '{app} をアンインストールしました ✅' },
            responseFail: { zh: '⚠️ {app} 是系统核心应用，无法卸载。', 'zh-TW': '⚠️ {app} 是系統核心應用，無法解除安裝。', en: '⚠️ {app} is a system app and cannot be uninstalled.', th: '⚠️ {app} เป็นแอปหลักของระบบ ไม่สามารถถอนการติดตั้งได้', ja: '⚠️ {app} はシステムアプリのためアンインストールできません' }
        },
        // ===== 安装应用 =====
        install: {
            keywords: ['安装', '下载应用', 'install', 'download app', '安裝', '下載應用', '裝上', '安裝應用', 'インストール', 'アプリを入れる', 'ダウンロード', 'ติดตั้ง', 'ดาวน์โหลดแอป', 'ลงแอป', 'ติดตั้งแอป'],
            action: 'install',
            response: { zh: '正在安装 {app}...', 'zh-TW': '正在安裝 {app}...', en: 'Installing {app}...', th: 'กำลังติดตั้ง {app}...', ja: '{app} をインストールしています...' },
            responseFail: { zh: '⚠️ {app} 还未上架 App Shop，暂时无法安装。', 'zh-TW': '⚠️ {app} 還未上架 App Shop，暫時無法安裝。', en: '⚠️ {app}is not available in App Shop yet.', th: '⚠️ {app} ยังไม่พร้อมใช้งานใน App Shop ตอนนี้ยังติดตั้งไม่ได้', ja: '⚠️ {app} はまだ App Shop に掲載されていません。今はインストールできません' }
        },
        // ===== 修复应用 =====
        repair: {
            keywords: ['修复', '修复应用', 'repair', 'fix app', '修复一下', '修復', '修復應用', '修一下', '修好', '修復する', 'アプリを修復', '直す', 'ซ่อมแซม', 'ซ่อมแอป', 'แก้ไข', 'ซ่อมแอปพลิเคชัน'],
            action: 'repair',
            response: { zh: '正在修复 {app}，请稍候... 🔧', 'zh-TW': '正在修復 {app}，請稍候... 🔧', en: 'Repairing {app}, please wait... 🔧', th: 'กำลังซ่อมแซม {app} โปรดรอสักครู่... 🔧', ja: '{app} を修復しています。お待ちください... 🔧' },
        },
        // ===== 壁纸 =====
        wallpaper: {
            keywords: ['换壁纸', '换张壁纸', '更换壁纸', '切换壁纸', '新壁纸', 'change wallpaper', 'wallpaper', '换个壁纸', '換桌布', '換張桌布', '更換桌布', '切換桌布', '新桌布', '壁紙を変更', '壁紙を変える', '新しい壁紙', '背景を変える', 'เปลี่ยนวอลเปเปอร์', 'เปลี่ยนพื้นหลัง', 'วอลเปเปอร์ใหม่', 'เปลี่ยนภาพพื้นหลัง'],
            action: 'wallpaper',
            response: { zh: '正在从 Bing 获取精美壁纸... 🖼️', 'zh-TW': '正在從 Bing 獲取精美桌布... 🖼️', en: 'Fetching wallpaper from Bing... 🖼️', th: 'กำลังรับวอลเปเปอร์จาก Bing... 🖼️', ja: 'Bing から壁紙を取得しています... 🖼️' }
        },
        // ===== 蓝牙 =====
        bluetoothOn: {
            keywords: ['开启蓝牙', '打开蓝牙', '启用蓝牙', 'bluetooth on', 'enable bluetooth', 'turn on bluetooth', '開啟藍牙', '打開藍牙', '啟用藍牙', 'Bluetooth を有効に', 'Bluetooth をオン', 'ブルートゥースをオン', 'เปิดใช้งานบลูทูธ', 'เปิดบลูทูธ', 'เปิดบลูทูธเครื่อง'],
            action: 'setBluetooth:true',
            response: { zh: '蓝牙已开启 📶', 'zh-TW': '藍芽已開啟 📶', en: 'Bluetooth enabled 📶', th: 'เปิดบลูทูธแล้ว 📶', ja: 'Bluetooth をオンにしました 📶' }
        },
        bluetoothOff: {
            keywords: ['关闭蓝牙', '禁用蓝牙', 'bluetooth off', 'disable bluetooth', 'turn off bluetooth', '關閉藍牙', '停用藍牙', '禁用藍牙', 'Bluetooth を無効に', 'Bluetooth をオフ', 'ブルートゥースをオフ', 'ปิดใช้งานบลูทูธ', 'ปิดบลูทูธ'],
            action: 'setBluetooth:false',
            response: { zh: '蓝牙已关闭', 'zh-TW': '藍芽已關閉', en: 'Bluetooth disabled', th: 'ปิดบลูทูธแล้ว', ja: 'Bluetooth をオフにしました' }
        },
        // ===== 网络 =====
        wifiOn: {
            keywords: ['开启网络', '打开wifi', '打开wi-fi', '打开网络', '开启wifi', '开启wi-fi', '打开无线网', '开启无线网', 'wifi on', 'enable wifi', 'turn on wifi', '開啟網路', '打開wifi', '打開網絡', '開啟無線網路', '打開無線網', 'Wi-Fi を有効に', 'Wi-Fi をオン', 'ネットワークをオン', 'ワイヤレスをオン', 'เปิดใช้งานไวไฟ', 'เปิดไวไฟ', 'เปิดเครือข่าย', 'เปิด wi-fi'],
            action: 'setWifi:true',
            response: { zh: 'Wi-Fi 已开启 📡', 'zh-TW': 'Wi-Fi 已開啟 📡', en: 'Wi-Fi enabled 📡', th: 'เปิด Wi-Fi แล้ว 📡', ja: 'Wi-Fi をオンにしました 📡' }
        },
        wifiOff: {
            keywords: ['关闭网络', '关闭wifi', '关闭wi-fi', '禁用网络', '关闭无线网', '断开无线网', 'wifi off', 'disable wifi', 'turn off wifi', '關閉網路', '關閉wifi', '停用網路', '關閉無線網路', '斷開 wireless', 'Wi-Fi を無効に', 'Wi-Fi をオフ', 'ネットワークをオフ', 'ワイヤレスをオフ', 'ปิดใช้งานไวไฟ', 'ปิดไวไฟ', 'ปิดเครือข่าย', 'ตัดการเชื่อมต่อไวไฟ'],
            action: 'setWifi:false',
            response: { zh: 'Wi-Fi 已关闭', 'zh-TW': 'Wi-Fi 已關閉', en: 'Wi-Fi disabled', th: 'ปิด Wi-Fi แล้ว', ja: 'Wi-Fi をオフにしました' }
        },
        // ===== 语言设置 =====
        languageSupportInfo: {
            keywords: [
                '你会什么语言',
                '你会说什么语言',
                '你支持什么语言',
                '你会哪些语言',
                '你会说啥语言',
                'what languages do you speak',
                'what language do you support',
                'which languages do you support'
            , '你會什麼語言', '你會說什麼語言', '你支持什麼語言', '你會哪些語言', 'どんな言語が話せる', '何言語を話せますか', '対応言語', 'どの言語を話せますか', 'คุณพูดภาษาอะไรได้บ้าง', 'รองรับภาษาอะไร', 'ภาษาที่รองรับ', 'คุณพูดภาษาอะไร'],
            action: 'none',
            response: {
                zh: '我目前只支持中文和英语，我正在努力学习更多语言，敬请期待。',
                en: 'I currently support only Chinese and English. I am learning more languages, so stay tuned.',
                'zh-TW': '我目前只支援中文和英語，我正在努力學習更多語言，敬請期待。',
                th: 'ตอนนี้ฉันรองรับเฉพาะภาษาจีนและภาษาอังกฤษ ฉันกำลังเรียนรู้ภาษาอื่นๆ อีกมากมาย โปรดติดตาม!',
                ja: '現在は中国語と英語のみに対応しています。他の言語も勉強中ですので、お楽しみに。'
            }
        },
        languageAbilityGuide: {
            keywords: [
                '你会说英文吗',
                '你会说中文吗',
                '你会英语吗',
                '你会中文吗',
                '可以说英文吗',
                '可以说中文吗',
                '能切换英文吗',
                '能切换中文吗',
                'can you speak english',
                'can you speak chinese',
                'do you support english',
                'do you support chinese'
            , '你會說英文嗎', '你會說中文嗎', '可以說英文嗎', '能切換英文嗎', '英語を話せますか', '中国語を話せますか', '英語に対応していますか', '英語に切り替え', 'คุณพูดภาษาอังกฤษได้ไหม', 'คุณพูดภาษาจีนได้ไหม', 'รองรับภาษาอังกฤษไหม', 'เปลี่ยนเป็นภาษาอังกฤษ'],
            action: 'openSettings:time-language',
            response: {
                zh: '我目前支持中文和英语。已为你打开「语言设置」🌍\n你可以在里面切换为中文或 English。',
                en: 'I currently support Chinese and English. I opened Language Settings 🌍\nYou can switch to English or Chinese there.',
                'zh-TW': '我目前支援中文和英語。已為你打開「語言設定」🌍\n你可以在裡面切換為中文或 English。',
                th: 'ตอนนี้ฉันรองรับภาษาจีนและภาษาอังกฤษ ฉันเปิด "การตั้งค่าภาษา" ให้คุณแล้ว 🌍\nคุณสามารถเปลี่ยนเป็นภาษาจีนหรืออังกฤษที่นั่นได้',
                ja: '現在は中国語と英語に対応しています。「言語設定」を開いておきました 🌍\nそこで中国語または英語に切り替えられます。'
            }
        },
        langSettings: {
            keywords: ['语言设置', '切换语言', '更改语言', 'language settings', 'change language', '語言設定', '切換語言', '更改語言', '言語設定', '言語を変更', '言語を切り替え', 'การตั้งค่าภาษา', 'เปลี่ยนภาษา', 'ตั้งค่าภาษา'],
            action: 'openSettings:time-language',
            response: { zh: '正在打开语言设置... 🌍', 'zh-TW': '正在開啟語言設定... 🌍', en: 'Opening language settings... 🌍', th: 'กำลังเปิดการตั้งค่าภาษา... 🌍', ja: '言語設定を開いています... 🌍' }
        },
        // ===== 更改密码 =====
        changePassword: {
            keywords: ['更改密码', '修改密码', '改密码', 'change password', 'change pin', '更改密碼', '修改密碼', '改密碼', 'パスワードを変更', 'パスワード変更', 'PIN を変更', 'เปลี่ยนรหัสผ่าน', 'เปลี่ยนพิน', 'แก้รหัสผ่าน', 'เปลี่ยนรหัส'],
            action: 'openSettings:privacy',
            response: { zh: '正在跳转到隐私设置，你可以在那里更改密码 🔑', 'zh-TW': '正在跳轉到隱私設定，你可以在那裡更改密碼 🔑', en: 'Opening privacy settings to change your password 🔑', th: 'กำลังเปิดการตั้งค่าความเป็นส่วนตัวเพื่อเปลี่ยนรหัสผ่าน 🔑', ja: 'パスワードを変更できるプライバシー設定を開いています 🔑' }
        },
        // ===== Fingo AI 设置 =====
        fingoSettings: {
            keywords: ['fingo设置', 'fingo ai设置', 'fingo ai 设定', 'fingoai设置', '调整fingo', 'ai设置', 'fingo settings', 'ai settings', 'fingo ai settings', 'fingo設定', 'daola設定', 'daola ai設定', 'ai設定', '調整daola', 'Daola 設定', 'AI 設定', 'Fingo 設定', 'Daola の設定', 'การตั้งค่า Daola', 'การตั้งค่า AI', 'ตั้งค่า Fingo', 'ตั้งค่า Daola AI'],
            action: 'openSettings:fingo',
            response: { zh: '正在打开 Daola AI 设置... 🤖', 'zh-TW': '正在開啟 Daola AI 設定... 🤖', en: 'Opening Daola AI settings... 🤖', th: 'กำลังเปิดการตั้งค่า Daola AI... 🤖', ja: 'Daola AI 設定を開いています... 🤖' }
        },
        // ===== 介绍 FluentOS =====
        aboutFluentOS: {
            keywords: ['介绍fluentos', '什么是fluentos', 'fluentos是什么', 'about fluentos', 'what is fluentos', '介绍系统', '关于系统', '介紹系統', '關於系統', '介紹rynoos', '什麼是rynoos', 'システムについて', 'RynoOS を紹介', 'RynoOS とは', 'システムの紹介', 'แนะนำระบบ', 'เกี่ยวกับระบบ', 'RynoOS คืออะไร', 'แนะนำ RynoOS'],
            action: 'none',
            response: { zh: 'RynoOS 是一个基于 Web 技术构建的模拟操作系统 💻\n\n✨ 采用 Fluent Design 设计语言\n🛠️ 纯 HTML5 + CSS3 + JavaScript 实现\n📱 内置文件管理、浏览器、天气、时钟等系统应用\n🛒 支持通过 App Shop 安装第三方应用\n🤖 集成 Daola AI 智能助手\n\n这是一个开源项目，欢迎体验和贡献！', 'zh-TW': 'RynoOS 是一個基於 Web 技術構建的模擬作業系統 💻\n\n✨ 採用 Fluent Design 設計語言\n🛠️ 純 HTML5 + CSS3 + JavaScript 實現\n📱 內建檔案管理、瀏覽器、天氣、時鐘等系統應用\n🛒 支援透過 App Shop 安裝第三方應用\n🤖 整合 Daola AI 智慧助手\n\n這是一個開源專案，歡迎體驗和貢獻！', en: 'RynoOS is a web-based simulated operating system 💻\n\n✨ Fluent Design language\n🛠️ Pure HTML5 + CSS3 + JavaScript\n📱 Built-in apps: Files, Browser, Weather, Clock, etc.\n🛒 App Shop for third-party apps\n🤖 Daola AI assistant\n\nIt\'s open source - feel free to explore and contribute!', th: 'RynoOS เป็นระบบปฏิบัติการจำลองที่สร้างด้วยเทคโนโลยีเว็บ 💻\n\n✨ ออกแบบด้วย Fluent Design\n🛠️ พัฒนาด้วย HTML5 + CSS3 + JavaScript ล้วนๆ\n📱 มีแอปในตัว เช่น ไฟล์ เบราว์เซอร์ สภาพอากาศ นาฬิกา\n🛒 รองรับการติดตั้งแอปภายนอกผ่าน App Shop\n🤖 รวมผู้ช่วย AI Daola\n\nโปรเจกต์โอเพ่นซอร์ส ยินดีต้อนรับทุกคน!', ja: 'RynoOS は Web 技術で作られたシミュレーションOS です 💻\n\n✨ Fluent Design デザイン\n🛠️ HTML5 + CSS3 + JavaScript のみで実装\n📱 ファイル、ブラウザ、天気、時計などの内蔵アプリ\n🛒 App Shop でサードパーティ製アプリをインストール可能\n🤖 Daola AI アシスタント搭載\n\nオープンソースプロジェクトです。ぜひ体験して貢献してください！' }
        },
        // ===== 亮度 =====
        brightnessUp: {
            keywords: [
                '调高亮度', '亮度调高', '增加亮度', '提高亮度', '升高亮度', '亮一点', '亮一些', '更亮一点', '屏幕亮一点', '屏幕太暗', '把亮度调高', '帮我调高亮度',
                'brightness up', 'brighter', 'increase brightness', 'raise brightness', 'turn up brightness', 'make screen brighter', 'screen brighter'
            , '調高亮度', '亮度調高', '增加亮度', '提高亮度', '亮一點', '螢幕太暗', '把亮度調高', '明るさを上げる', '画面を明るく', 'もっと明るく', '明るさアップ', 'เพิ่มความสว่าง', 'ปรับความสว่างขึ้น', 'จอสว่างขึ้น', 'จอเพราะไป', 'เพิ่มแสง'],
            action: 'brightness:up',
            response: { zh: '亮度已调高。', 'zh-TW': '亮度已調高。', en: 'Brightness increased.', th: 'เพิ่มความสว่างแล้ว', ja: '明るさを上げました' }
        },
        brightnessDown: {
            keywords: [
                '调低亮度', '亮度调低', '降低亮度', '减少亮度', '亮度小一点', '暗一点', '暗一些', '更暗一点', '屏幕暗一点', '屏幕太亮', '把亮度调低', '帮我调低亮度',
                'brightness down', 'dimmer', 'decrease brightness', 'lower brightness', 'turn down brightness', 'make screen dimmer', 'screen dimmer'
            , '調低亮度', '亮度調低', '降低亮度', '減少亮度', '暗一點', '螢幕太亮', '把亮度調低', '明るさを下げる', '画面を暗く', 'もっと暗く', '明るさダウン', 'ลดความสว่าง', 'ปรับความสว่างลง', 'จอสว่างเกินไป', 'จอแสงจ้า', 'ลดแสง'],
            action: 'brightness:down',
            response: { zh: '亮度已调低。', 'zh-TW': '亮度已調低。', en: 'Brightness decreased.', th: 'ลดความสว่างแล้ว', ja: '明るさを下げました' }
        },
        brightnessSet: {
            keywords: [
                '设置亮度', '调节亮度', '调整亮度', '亮度调到', '亮度设为', '亮度设置为', '把亮度调到', '把亮度设置为', '屏幕亮度', '亮度百分之',
                '调高亮度', '亮度调高', '增加亮度', '提高亮度', '升高亮度', '亮一点', '亮一些', '更亮一点', '屏幕亮一点', '屏幕太暗',
                '调低亮度', '亮度调低', '降低亮度', '减少亮度', '亮度小一点', '暗一点', '暗一些', '更暗一点', '屏幕暗一点', '屏幕太亮',
                'set brightness', 'brightness', 'brightness level', 'change brightness to', 'adjust brightness', 'screen brightness', 'set screen brightness'
            , '設定亮度', '調節亮度', '調整亮度', '亮度調到', '亮度設為', '螢幕亮度', '亮度百分之', '明るさを設定', '明るさを調整', '明るさをパーセントに', '画面の明るさ', 'ตั้งค่าความสว่าง', 'ปรับความสว่างเป็น', 'ความสว่างเปอร์เซ็นต์', 'กำหนดความสว่าง'],
            action: 'brightness:set',
            response: { zh: '正在调整亮度。', 'zh-TW': '正在調整亮度。', en: 'Adjusting brightness.', th: 'กำลังปรับความสว่าง', ja: '明るさを調整しています' }
        },
        // ===== 声音 / 音量 =====
        volumeUp: {
            keywords: [
                '调高音量', '音量调高', '提高音量', '增加音量', '声音调大', '声音大一点', '大声一点', '音量大一点', '把声音调大', '把音量调高', '太小声了',
                'volume up', 'turn up volume', 'increase volume', 'raise volume', 'louder', 'make it louder', 'sound louder'
            , '調高音量', '音量調高', '提高音量', '聲音調大', '大聲一點', '太小聲了', '音量を上げる', 'もっと大きく', '音量をアップ', '音を大きく', 'เพิ่มเสียง', 'เปิดเสียงดังขึ้น', 'เสียงเบาเกินไป', 'เพิ่มระดับเสียง', 'เสียงดังขึ้น'],
            action: 'volume:up',
            response: { zh: '音量已调高。', 'zh-TW': '音量已調高。', en: 'Volume increased.', th: 'เพิ่มระดับเสียงแล้ว', ja: '音量を上げました' }
        },
        volumeDown: {
            keywords: [
                '调低音量', '音量调低', '降低音量', '减少音量', '声音调小', '声音小一点', '小声一点', '音量小一点', '把声音调小', '把音量调低', '太大声了',
                'volume down', 'turn down volume', 'decrease volume', 'lower volume', 'quieter', 'make it quieter', 'sound quieter'
            , '調低音量', '音量調低', '降低音量', '聲音調小', '小聲一點', '太大聲了', '音量を下げる', 'もっと小さく', '音量をダウン', '音を小さく', 'ลดเสียง', 'เปิดเสียงเบาลง', 'เสียงดังเกินไป', 'ลดระดับเสียง', 'เสียงเบาลง'],
            action: 'volume:down',
            response: { zh: '音量已调低。', 'zh-TW': '音量已調低。', en: 'Volume decreased.', th: 'ลดระดับเสียงแล้ว', ja: '音量を下げました' }
        },
        volumeUnmute: {
            keywords: [
                '取消静音', '解除静音', '恢复声音', '打开声音', '打开音量', '不要静音', '取消静音模式',
                'unmute', 'sound on', 'volume on', 'turn sound on', 'restore sound'
            , '取消靜音', '解除靜音', '恢復聲音', '打開聲音', '不要靜音', 'ミュート解除', '音声を戻す', '音を出す', 'ミュートをオフ', 'ยกเลิกการปิดเสียง', 'เปิดเสียง', 'ให้เสียงดังใหม่', 'ยกเลิกปิดเสียง'],
            action: 'volume:unmute',
            response: { zh: '已恢复声音。', 'zh-TW': '已恢復聲音。', en: 'Sound restored.', th: 'เปิดเสียงแล้ว', ja: 'サウンドを戻しました' }
        },
        volumeMute: {
            keywords: [
                '静音', '设为静音', '进入静音', '关闭声音', '关掉声音', '关闭音量', '把声音关掉', '把音量关掉',
                'mute', 'mute volume', 'mute sound', 'sound off', 'volume off', 'turn off sound'
            , '靜音', '設為靜音', '進入靜音', '關閉聲音', '把聲音關掉', 'ミュート', '音声をオフ', '音を消す', 'ミュートにする', 'ปิดเสียง', 'การปิดเสียง', 'ทำให้เงียบ', 'ปิดเสียงเครื่อง'],
            action: 'volume:mute',
            response: { zh: '已静音。', 'zh-TW': '已靜音。', en: 'Muted.', th: 'ปิดเสียงแล้ว', ja: 'ミュートしました' }
        },
        volumeSet: {
            keywords: [
                '设置音量', '调节音量', '调整音量', '音量调到', '音量设为', '音量设置为', '把音量调到', '把音量设置为', '声音调到', '声音设为', '声音大小', '音量大小', '音量百分之',
                'set volume', 'volume level', 'change volume to', 'adjust volume', 'sound level', 'set sound volume', 'volume'
            , '設定音量', '調節音量', '調整音量', '音量調到', '音量設為', '聲音大小', '音量を設定', '音量を調整', '音量をパーセントに', '音量レベル', 'ตั้งค่าระดับเสียง', 'ปรับระดับเสียงเป็น', 'ระดับเสียงเปอร์เซ็นต์', 'กำหนดเสียง'],
            action: 'volume:set',
            response: { zh: '正在调整音量。', 'zh-TW': '正在調整音量。', en: 'Adjusting volume.', th: 'กำลังปรับระดับเสียง', ja: '音量を調整しています' }
        },
        // ===== 音乐播放 =====
        mediaShufflePlay: {
            keywords: [
                '随机播放音乐', '随机播放歌曲', '随机放歌', '随机来首歌', '随机播放一首', '随机播放', '打乱播放', '洗牌播放', '随便放首歌', '随便来首歌', '来首随机音乐',
                'shuffle music', 'shuffle play', 'play random music', 'play a random song', 'random song', 'random music', 'shuffle songs'
            , '隨機播放音樂', '隨機播放', '打亂播放', '洗牌播放', '隨機來首歌', 'シャッフル再生', 'ランダム再生', '曲をシャッフル', 'シャッフルする', 'เล่นแบบสุ่ม', 'สับเปลี่ยนเพลง', 'เล่นเพลงสุ่ม', 'สุ่มเพลง'],
            action: 'media:shufflePlay',
            response: { zh: '已开启随机播放。', 'zh-TW': '已開啟隨機播放。', en: 'Shuffle play is on.', th: 'เปิดการเล่นแบบสุ่มแล้ว', ja: 'シャッフル再生をオンにしました' }
        },
        mediaPlay: {
            keywords: [
                '播放音乐', '播放歌曲', '开始播放音乐', '开始播放歌曲', '放音乐', '放歌', '来点音乐', '来首歌', '播歌', '继续播放音乐', '继续播放', '播放多媒体',
                'play music', 'start music', 'start playing music', 'resume music', 'resume playback', 'play media'
            , '播放音樂', '播放歌曲', '開始播放', '放音樂', '來點音樂', '繼續播放', '音楽を再生', '再生する', '曲を再生', '続きから再生', '音楽をかける', 'เล่นเพลง', 'เปิดเพลง', 'เริ่มเล่นเพลง', 'เล่นต่อ', 'เปิดเพลงเพราะๆ'],
            action: 'media:play',
            response: { zh: '正在播放音乐。', 'zh-TW': '正在播放音樂。', en: 'Playing music.', th: 'กำลังเล่นเพลง', ja: '音楽を再生しています' }
        },
        mediaNext: {
            keywords: [
                '下一首歌', '下一首', '下一曲', '播放下一首', '播放下一首歌', '切到下一首', '换下一首', '下一首音乐', '跳到下一首', '下首歌',
                'next song', 'next track', 'next music', 'play next song', 'play next track', 'skip song', 'skip to next'
            , '下一首歌', '下一首', '下一曲', '播放下一首', '切到下一首', '換下一首', '次の曲', '次へ', '次の曲を再生', 'スキップする', 'เพลงถัดไป', 'ต่อไป', 'ข้ามเพลง', 'เพลงต่อไป', 'ไปเพลงหน้า'],
            action: 'media:next',
            response: { zh: '正在播放下一首。', 'zh-TW': '正在播放下一首。', en: 'Playing the next track.', th: 'กำลังเล่นเพลงถัดไป', ja: '次の曲を再生しています' }
        },
        mediaPrevious: {
            keywords: [
                '上一首歌', '上一首', '上一曲', '播放上一首', '播放上一首歌', '切到上一首', '换上一首', '上一首音乐', '跳到上一首', '上首歌',
                'previous song', 'previous track', 'last song', 'last track', 'play previous song', 'play previous track', 'go back a song'
            , '上一首歌', '上一首', '上一曲', '播放上一首', '切到上一首', '換上一首', '前の曲', '前へ', '前の曲を再生', '戻す', 'เพลงก่อนหน้า', 'ย้อนกลับ', 'เพลงก่อน', 'ย้อนเพลง', 'กลับเพลงก่อน'],
            action: 'media:previous',
            response: { zh: '正在播放上一首。', 'zh-TW': '正在播放上一首。', en: 'Playing the previous track.', th: 'กำลังเล่นเพลงก่อนหน้า', ja: '前の曲を再生しています' }
        },
        mediaRepeatAll: {
            keywords: [
                '列表循环播放', '列表循环', '歌单循环', '播放列表循环', '循环播放列表', '全部循环', '循环所有歌曲', '开启列表循环', '设置列表循环',
                'repeat playlist', 'playlist repeat', 'repeat all', 'loop playlist', 'loop all songs', 'list loop'
            , '列表循環播放', '列表循環', '歌單循環', '播放列表循環', '全部循環', 'リストリピート', 'プレイリストを繰り返し', '全曲リピート', 'リピートall', 'ทำซ้ำทั้งรายการ', 'ทำซ้ำเพลย์ลิสต์', 'เล่นซ้ำทั้งหมด', 'วนทั้งรายการ'],
            action: 'media:repeatAll',
            response: { zh: '已开启列表循环播放。', 'zh-TW': '已開啟列表迴圈播放。', en: 'Playlist repeat is on.', th: 'เปิดการเล่นวนซ้ำรายการแล้ว', ja: 'リストリピートをオンにしました' }
        },
        mediaRepeatOneOff: {
            keywords: [
                '退出单曲循环', '关闭单曲循环', '取消单曲循环', '不要单曲循环', '停止单曲循环', '解除单曲循环', '单曲循环关掉',
                'exit single repeat', 'turn off single repeat', 'disable single repeat', 'stop repeat one', 'repeat one off', 'single repeat off'
            , '退出單曲循環', '關閉單曲循環', '取消單曲循環', '不要單曲循環', '単曲リピートを解除', 'リピートワンをオフ', '単曲リピートをオフ', 'ยกเลิกการเล่นซ้ำเพลงเดียว', 'ปิดการเล่นซ้ำเพลงเดียว', 'เลิกวนเพลงเดียว'],
            action: 'media:repeatOneOff',
            response: { zh: '已退出单曲循环。', 'zh-TW': '已退出單曲迴圈。', en: 'Single-track repeat is off.', th: 'ปิดการเล่นวนซ้ำเพลงเดียวแล้ว', ja: 'シングルリピートをオフにしました' }
        },
        mediaRepeatOne: {
            keywords: [
                '单曲循环', '单曲循环播放', '只循环这一首', '循环这一首', '循环当前歌曲', '当前歌曲循环', '重复当前歌曲', '开启单曲循环', '设置单曲循环',
                'repeat one', 'single repeat', 'repeat current song', 'loop this song', 'loop current track', 'repeat this track'
            , '單曲循環', '單曲循環播放', '只循環這一首', '循環當前歌曲', '重複當前歌曲', '単曲リピート', 'この曲を繰り返し', 'リピートワン', '一曲リピート', 'เล่นซ้ำเพลงเดียว', 'ทำซ้ำเพลงนี้', 'ตั้งค่าซ้ำเพลงเดียว', 'วนเพลงเดียว'],
            action: 'media:repeatOne',
            response: { zh: '已开启单曲循环。', 'zh-TW': '已開啟單曲迴圈。', en: 'Single-track repeat is on.', th: 'เปิดการเล่นวนซ้ำเพลงเดียวแล้ว', ja: 'シングルリピートをオンにしました' }
        },
        mediaRepeatOff: {
            keywords: [
                '关闭循环播放', '取消循环播放', '停止循环播放', '不要循环', '关闭列表循环', '取消列表循环',
                'turn off repeat', 'disable repeat', 'repeat off', 'stop looping', 'loop off'
            , '關閉循環播放', '取消循環播放', '停止循環播放', '不要循環', '關閉列表循環', 'リピートをオフ', 'リピートを解除', '繰り返しを停止', 'ループをオフ', 'ปิดการทำซ้ำ', 'ยกเลิกการเล่นซ้ำ', 'หยุดเล่นซ้ำ', 'ปิดการวนเพลง'],
            action: 'media:repeatOff',
            response: { zh: '已关闭循环播放。', 'zh-TW': '已關閉迴圈播放。', en: 'Repeat is off.', th: 'ปิดการเล่นวนซ้ำแล้ว', ja: 'リピートをオフにしました' }
        },
        // ===== Fluent V2 =====
        v2On: {
            keywords: ['新版外观', '启用v2', 'fluent v2', 'new ui', 'enable v2', '新版外觀', '啟用v2', '開啟新版外觀', '新介面', '新しい外観', '新 UI を有効に', 'V2 を有効に', 'ニュールック', 'รูปลักษณ์ใหม่', 'เปิดใช้งาน ui ใหม่', 'เปิด v2', 'หน้าตาใหม่'],
            action: 'setFluentV2:true',
            response: { zh: '已切换到新版外观 ✨', 'zh-TW': '已切換到新版外觀 ✨', en: 'Switched to new UI ✨', th: 'สลับเป็นอินเทอร์เฟซใหม่แล้ว ✨', ja: '新しいUIに切り替えました ✨' }
        },
        v2Off: {
            keywords: ['经典外观', '关闭v2', 'classic ui', 'disable v2', '旧版外观', '經典外觀', '關閉v2', '舊版外觀', '關閉新版外觀', 'クラシック外観', 'V2 を無効に', '古い外観', 'レガシー外観', 'รูปลักษณ์คลาสสิก', 'ปิด v2', 'รูปลักษณ์เก่า', 'หน้าตาแบบเก่า'],
            action: 'setFluentV2:true',
            response: { zh: 'Fluent V2 已固定启用，经典外观不再可用。', 'zh-TW': 'Fluent V2 已固定啟用，經典外觀不再可用。', en: 'Fluent V2 is fixed on; classic UI is no longer available.', th: 'Fluent V2 เปิดถาวรแล้ว ไม่สามารถใช้รูปลักษณ์คลาสสิกได้อีกต่อไป', ja: 'Fluent V2 が固定で有効になり、クラシックUIは使用できなくなりました' }
        },
        // ===== 问候/帮助 =====
        greet: {
            keywords: ['你好', '嗨', '在吗', 'hello', 'hi', 'hey', '你是谁', 'who are you', '你好', '嗨', '在嗎', '你是誰', 'こんにちは', 'やあ', 'はじめまして', 'あなたは誰', 'สวัสดี', 'ไหม', 'คุณคือใคร', 'ใครคือคุณ'],
            action: 'offerQuickStart',
            response: {
                zh: [
                    '你好呀，我是 Daola 👋 你的系统搭子已上线！\n要不要我给你一份 30 秒新手指引？（是/否）',
                    '嗨～Daola 在这儿 ✨\n想快速熟悉 RynoOS 吗？回复「是」我马上带你上手。'
                ],
                en: [
                    'Hi, I am Daola 👋 Your system sidekick is ready.\nWant a 30-second quick-start guide? (yes/no)',
                    'Hey there ✨\nWant to learn RynoOS quickly? Reply "yes" and I will guide you.'
                ],
                'zh-TW': ['你好呀，我是 Daola 👋 你的系統搭子已上線！\n要不要我給你一份 30 秒新手指引？（是/否）', '嗨～Daola 在這裡 ✨\n想快速熟悉 RynoOS 嗎？回覆「是」我馬上帶你上手。'],
                th: ['สวัสดี ฉันคือ Daola 👋 ผู้ช่วยของคุณพร้อมแล้ว!\nต้องการคำแนะนำเริ่มต้น 30 วินาทีไหม? (ใช่/ไม่)', 'สวัสดี~ Daola อยู่ตรงนี้ ✨\nอยากทำความรู้จัก RynoOS เร็วๆ ไหม? ตอบ "ใช่" แล้วฉันจะพาคุณไปเลย'],
                ja: ['こんにちは、Daola です 👋 あなたのシステムアシスタントが準備できました！\n30秒のクイックガイドはいかがですか？（はい/いいえ）', 'やあ、Daola です ✨\nRynoOS をすばやく覚えたいですか？「はい」と返信すればすぐ案内します。']
            }
        },
        help: {
            keywords: ['帮助', '帮助一下', '做什么', '能做什么', '能干什么', '能干嘛', '能做啥', '能做哪些', '能做哪些功能', '你能做什么', '功能', '你能干啥', '怎么用', 'help', 'what can you do', 'how to use', '幫助', '幫忙', '能做什麼', '能做哪些', '功能', '怎麼用', '你能做什麼', 'ヘルプ', '何ができる', '使い方', '機能', '助けて', '何ができますか', 'ความช่วยเหลือ', 'ช่วยเหลือ', 'ทำอะไรได้บ้าง', 'วิธีใช้', 'ฟังก์ชัน', 'ช่วย'],
            action: 'none',
            response: {
                zh: '我是 Daola，你的系统智能助手 🤖 以下是我能帮你做的事：\n\n🎨外观主题\n　「切换深色模式」「浅色模式」「自动主题」\n\n✨ 系统效果\n　「开启/关闭模糊」「开启/关闭动画」「窗口模糊」「新版外观」\n　「进入网页全屏」「退出网页全屏」「开启/关闭开机自动网页全屏」\n　「重置主题和动效」恢复默认外观\n\n🧭 多任务与窗口\n　「打开/关闭任务视图」「最小化所有窗口」「最小化当前窗口」\n　「怎么分屏/贴边布局」「窗口不见了怎么办」\n\n📶 连接与网络\n　「开启/关闭蓝牙」「开启/关闭Wi-Fi」\n\n📱应用管理\n　「安装哔哩哔哩」「卸载xx」「修复浏览器」\n　· 系统应用不可卸载，运行中的应用会先询问确认\n\n🖼️ 个性化\n　「换张壁纸」自动从 Bing 获取精美壁纸\n　「调高/调低亮度」\n　「任务栏能不能固定App」\n\n💬 休闲聊天\n　「我好无聊」「讲个笑话」「来个谜语」「现在几点」\n\n⚙️ 系统设置\n　「语言设置」「改密码」「Daola AI 设置」\n　「你会说什么语言」「你会说英文吗」\n\n⚡ 电源操作\n　「关机」「重启」「注销」「锁屏」\n\n💡 想了解 RynoOS？说「介绍RynoOS」\n🧠 想让我更聪明？说「自定义模式」了解 API 接入',
                en: 'I\'m Daola, your system assistant \u{1F916} Here\'s what I can do:\n\n\u{1F3A8} Themes\n\u3000"dark mode" "light mode" "auto theme"\n\n\u2728 Effects\n\u3000"enable/disable blur" "animation" "window blur" "new UI"\n\u3000"enter fullscreen" "exit fullscreen" "enable/disable auto web fullscreen on boot"\n\u3000"reset theme and effects" to defaults\n\n\u{1F9ED} Multitasking\n\u3000"open/close task view" "minimize all windows" "minimize current window"\n\u3000"how to snap windows" "where is minimized window"\n\n\u{1F4F6} Connectivity\n\u3000"enable/disable bluetooth" "enable/disable Wi-Fi"\n\n\u{1F4F1} App Management\n\u3000"install Bilibili" "uninstall xx" "repair browser"\n\u3000\u00B7 System apps can\'t be uninstalled; running apps ask for confirmation\n\n\u{1F5BC}\uFE0F Personalization\n\u3000"change wallpaper" and "brightness up/down"\n\u3000"how to pin app to taskbar"\n\n\u{1F4AC} Casual Chat\n\u3000"i am bored" "tell me a joke" "give me a riddle" "what time is it"\n\n\u2699\uFE0F Settings\n\u3000"language settings" "change password" "Daola AI settings"\n\u3000"what languages do you speak" "can you speak english/chinese"\n\n\u26A1 Power\n\u3000"shutdown" "restart" "logout" "lock"\n\n\u{1F4A1} Say "about RynoOS" to learn more\n\u{1F9E0} Say "custom mode" to connect your own AI API',
                'zh-TW': '我是 Daola，你的系統智慧助理 🤖 以下是我能幫你做的事：\n\n🎨 外觀主題\n　「切換深色模式」「淺色模式」「自動主題」\n\n✨ 系統效果\n　「開啟/關閉模糊」「開啟/關閉動畫」「視窗模糊」「新版外觀」\n　「進入網頁全螢幕」「退出網頁全螢幕」「開啟/關閉開機自動網頁全螢幕」\n　「重置主題和動效」還原預設外觀\n\n🧭 多工與視窗\n　「開啟/關閉工作檢視」「最小化所有視窗」「最小化當前視窗」\n　「怎麼分屏/貼邊布局」「視窗不見了怎麼辦」\n\n📶 連線與網路\n　「開啟/關閉藍牙」「開啟/關閉 Wi-Fi」\n\n📱 應用程式管理\n　「安裝嗶哩嗶哩」「卸載xx」「修復瀏覽器」\n　· 系統應用程式無法卸載，執行中的應用程式會先詢問確認\n\n🖼️ 個人化\n　「換張桌布」自動從 Bing 取得精美桌布\n　「調高/調低亮度」\n　「工作列能不能釘選 App」\n\n💬 休閒聊天\n　「我好無聊」「講個笑話」「來個謎語」「現在幾點」\n\n⚙️ 系統設定\n　「語言設定」「改密碼」「Daola AI 設定」\n　「你會說什麼語言」「你會說英文嗎」\n\n⚡ 電源操作\n　「關機」「重新啟動」「登出」「鎖定畫面」\n\n💡 想了解 RynoOS？說「介紹 RynoOS」\n🧠 想讓我更聰明？說「自訂模式」了解 API 接入',
                th: 'ฉันคือ Daola ผู้ช่วยอัจฉริยะของระบบ 🤖 นี่คือสิ่งที่ฉันช่วยคุณได้:\n\n🎨 theme\n　"โหมดมืด" "โหมดสว่าง" "theme อัตโนมัติ"\n\n✨ เอฟเฟกต์ระบบ\n　"เปิด/ปิด blur" "เปิด/ปิดแอนิเมชัน" "blur หน้าต่าง" "รูปลักษณ์ใหม่"\n　"เข้าสู่แบบเต็มหน้าจอ" "ออกจากแบบเต็มหน้าจอ" "เปิด/ปิดแบบเต็มหน้าจออัตโนมัติตอนเปิดเครื่อง"\n　"reset theme and effects" เพื่อคืนค่าลักษณะเริ่มต้น\n\n🧭 งานหลายอย่างและหน้าต่าง\n　"เปิด/ปิด Task View" "ย่อหน้าต่างทั้งหมด" "ย่อหน้าต่างปัจจุบัน"\n　"วิธีแบ่งหน้าจอ/ติดขอบ" "หน้าต่างหายไปไหน"\n\n📶 การเชื่อมต่อและเครือข่าย\n　"เปิด/ปิด Bluetooth" "เปิด/ปิด Wi-Fi"\n\n📱 การจัดการแอป\n　"ติดตั้ง Bilibili" "ถอนการติดตั้ง xx" "ซ่อมแซม browser"\n　· ถอนการติดตั้งแอประบบไม่ได้ แอปที่เปิดอยู่จะถามยืนยันก่อน\n\n🖼️ การปรับแต่ง\n　"เปลี่ยนวอลเปเปอร์" ได้ภาพสวยจาก Bing อัตโนมัติ\n　"เพิ่ม/ลดความสว่าง"\n　"ปักหมุดแอปที่ทาสก์บาร์ได้ไหม"\n\n💬 แชทเล่นๆ\n　"ฉันเบื่อ" "เล่าเรื่องตลก" "ให้ปริศนา" "ตอนนี้กี่โมง"\n\n⚙️ การตั้งค่าระบบ\n　"การตั้งค่าภาษา" "เปลี่ยนรหัสผ่าน" "การตั้งค่า Daola AI"\n　"คุณพูดภาษาอะไรได้บ้าง" "คุณพูดภาษาอังกฤษไหม"\n\n⚡ การจัดการพลังงาน\n　"ปิดเครื่อง" "รีสตาร์ท" "ออกจากระบบ" "ล็อกหน้าจอ"\n\n💡 อยากรู้จัก RynoOS? พูดว่า "แนะนำ RynoOS"\n🧠 อยากให้ฉันฉลาดขึ้น? พูดว่า "โหมดกำหนดเอง" เพื่อเชื่อมต่อ API',
                ja: '私は Daola、システムのアシスタントです 🤖 できることをまとめました：\n\n🎨 テーマ\n　「ダークモード」「ライトモード」「自動テーマ」\n\n✨ システム効果\n　「ぼかしを有効/無効にする」「アニメーションを有効/無効にする」「ウィンドウのぼかし」「新しい外観」\n　「全画面表示に入る」「全画面表示を終了」「起動時の自動全画面を有効/無効にする」\n　「reset theme and effects」で初期設定に戻す\n\n🧭 マルチタスクとウィンドウ\n　「タスクビューを開く/閉じる」「すべてのウィンドウを最小化」「現在のウィンドウを最小化」\n　「画面分割/スナップの使い方」「ウィンドウが見つからない」\n\n📶 接続とネットワーク\n　「Bluetooth を有効/無効にする」「Wi-Fi を有効/無効にする」\n\n📱 アプリ管理\n　「Bilibili をインストール」「xx をアンインストール」「ブラウザを修復」\n　· システムアプリはアンインストール不可。起動中のアプリは確認します\n\n🖼️ パーソナライズ\n　「壁紙を変更」で Bing からきれいな画像を取得\n　「明るさを上げる/下げる」\n　「タスクバーにピン留めできる？」\n\n💬 雑談\n　「退屈」「冗談を言って」「なぞなぞ」「今何時」\n\n⚙️ システム設定\n　「言語設定」「パスワード変更」「Daola AI 設定」\n　「どんな言語が話せる？」「英語が話せる？」\n\n⚡ 電源操作\n　「シャットダウン」「再起動」「ログアウト」「画面ロック」\n\n💡 RynoOS について知りたい？「RynoOS を紹介して」と言ってください\n🧠 もっと賢くしたい？「カスタムモード」で API 接続を確認'
            }
        },
        shortcutsHelp: {
            keywords: [
                '快捷键', '快捷键汇总', '快捷键列表', '有哪些快捷键', '键盘快捷键', '热键',
                '开始菜单快捷键', '打开开始菜单', '快速打开开始菜单', '怎么打开开始菜单', '如何打开开始菜单', '开始菜单打不开', 'win键', 'windows键', 'meta键',
                'shortcut', 'shortcuts', 'hotkey', 'hotkeys', 'keyboard shortcut',
                'start menu shortcut', 'open start menu', 'open start menu quickly', 'how to open start menu'
            , '快捷鍵', '快速鍵', '快捷鍵列表', '鍵盤快捷鍵', '熱鍵', '怎麼打開開始功能表', 'ショートカット', 'ショートカットキー', 'キーボードショートカット', 'ホットキー', 'ทางลัด', 'คีย์ลัด', 'ทางลัดแป้นพิมพ์', 'เปิดเมนูเริ่ม', 'คีย์ลัดแป้นพิมพ์'],
            action: 'none',
            response: {
                zh: '当前可用快捷键如下：\n\n- Alt：打开/关闭开始菜单\n- Alt+F：打开 Daola AI\n- Alt+I：快速打开设置\n- Alt+L：快速锁屏\n- Alt+E：打开文件 App\n- Alt+A：打开控制中心\n- Ctrl+A：在桌面/文件 App 中全选文件\n- Alt+D：一键最小化所有窗口\n- Alt+M：最小化当前置顶窗口\n- Alt+W：打开任务视图\n\n如果你只是想快速打开开始菜单，直接按一下 Alt 键即可。',
                en: 'Current shortcuts:\n\n- Alt: Open/close Start Menu\n- Alt+F: Open Daola AI\n- Alt+I: Open Settings\n- Alt+L: Lock screen\n- Alt+E: Open Files\n- Alt+A: Open Control Center\n- Ctrl+A: Select all files/icons in Desktop or Files\n- Alt+D: Minimize all windows\n- Alt+M: Minimize topmost window\n- Alt+W: Open Task View\n\nIf you only want Start Menu, just press Alt once.',
                'zh-TW': '目前可用快速鍵如下：\n\n- Alt：開啟/關閉開始功能表\n- Alt+F：開啟 Daola AI\n- Alt+I：快速開啟設定\n- Alt+L：快速鎖定畫面\n- Alt+E：開啟檔案 App\n- Alt+A：開啟控制中心\n- Ctrl+A：在桌面/檔案 App 中全選檔案\n- Alt+D：一鍵最小化所有視窗\n- Alt+M：最小化當前置頂視窗\n- Alt+W：開啟工作檢視\n\n如果你只是想快速開啟開始功能表，直接按一下 Alt 鍵即可。',
                th: 'คีย์ลัดที่ใช้ได้ในขณะนี้:\n\n- Alt: เปิด/ปิดเมนูเริ่ม\n- Alt+F: เปิด Daola AI\n- Alt+I: เปิดการตั้งค่า\n- Alt+L: ล็อกหน้าจอ\n- Alt+E: เปิดแอปไฟล์\n- Alt+A: เปิดศูนย์ควบคุม\n- Ctrl+A: เลือกไฟล์ทั้งหมดในเดสก์ท็อป/แอปไฟล์\n- Alt+D: ย่อหน้าต่างทั้งหมด\n- Alt+M: ย่อหน้าต่างที่อยู่บนสุด\n- Alt+W: เปิด Task View\n\nถ้าอยากเปิดเมนูเริ่มเร็วๆ แค่กด Alt ครั้งเดียวก็พอ',
                ja: '現在使えるショートカットキー：\n\n- Alt：スタートメニューを開く/閉じる\n- Alt+F：Daola AI を開く\n- Alt+I：設定を開く\n- Alt+L：画面ロック\n- Alt+E：ファイルアプリを開く\n- Alt+A：コントロールセンターを開く\n- Ctrl+A：デスクトップ/ファイルアプリですべて選択\n- Alt+D：すべてのウィンドウを最小化\n- Alt+M：最前面のウィンドウを最小化\n- Alt+W：タスクビューを開く\n\nスタートメニューを開くだけなら、Alt キーを一度押すだけでOKです。'
            }
        },
        // ===== 轻聊天增强 =====
        chatIdeas: {
            keywords: ['聊点什么', '不知道聊啥', '不知道问什么', '有什么好玩的', '推荐问题', 'what should i ask', 'what can we talk about', 'anything fun', '聊點什麼', '不知道聊什麼', '不知道問什麼', '有什麼好玩的', '推薦問題', '何を話そう', '何を話せばいい', '話題', 'おすすめの質問', '何を話したら', 'คุยเรื่องอะไรดี', 'ไม่รู้จะคุยอะไร', 'ไม่รู้จะถามอะไร', 'มีอะไรสนุกๆ', 'แนะนำคำถาม'],
            action: 'none',
            response: {
                zh: [
                    '可以试试这几个：\n1. 讲个笑话\n2. 来个谜语\n3. 给我一个 3 分钟挑战\n4. 现在几点了',
                    '如果你无聊，我推荐：\n- 说「讲个笑话」\n- 说「给我一个随机挑战」\n- 说「我学不进去」让我给你专注建议'
                ],
                en: [
                    'Try these:\n1. Tell me a joke\n2. Give me a riddle\n3. Give me a 3-minute challenge\n4. What time is it',
                    'If you are bored, say: "tell me a joke", "give me a random challenge", or "i can\'t focus".'
                ],
                'zh-TW': ['可以試試這幾個：\n1. 講個笑話\n2. 來個謎語\n3. 給我一個 3 分鐘挑戰\n4. 現在幾點', '如果你無聊，我推薦：\n- 說「講個笑話」\n- 說「給我一個隨機挑戰」\n- 說「我學不進去」讓我給你專注建議'],
                th: ['ลองดูสิ่งเหล่านี้:\n1. เล่าเรื่องตลก\n2. ให้ปริศนา\n3. ให้ความท้าทาย 3 นาที\n4. ตอนนี้กี่โมง', 'ถ้าคุณเบื่อ ฉันแนะนำ:\n- พูดว่า "เล่าเรื่องตลก"\n- พูดว่า "ให้ความท้าทายสุ่ม"\n- พูดว่า "โฟกัสไม่ได้" แล้วฉันจะให้คำแนะนำ'],
                ja: ['こんな質問はいかがですか：\n1. 冗談を言って\n2. なぞなぞを出して\n3. 3分間のチャレンジを出して\n4. 今何時', '退屈ならおすすめ：\n- 「冗談を言って」\n- 「ランダムなチャレンジを出して」\n- 「集中できない」と言えば集中のアドバイスをします']
            }
        },
        bored: {
            keywords: ['无聊', '好无聊', '太无聊', '有点无聊', '我很无聊', 'bored', 'i am bored', 'im bored', 'so bored', '無聊', '好無聊', '太無聊', '有點無聊', '我很無聊', '退屈', 'つまらない', '暇だ', '退屈だ', 'やることがない', 'เบื่อ', 'เบื่อมาก', 'รู้สึกเบื่อ', 'ฉันเบื่อ', 'เบื่อๆ'],
            action: 'none',
            response: {
                zh: [
                    '无聊模式启动 😄\n你可以试试：讲个笑话 / 来个谜语 / 给我一个随机挑战',
                    '来点快节奏的：\n- 60 秒整理桌面\n- 2 分钟打开一个没用过的 App\n- 说「讲个笑话」让我逗你一下'
                ],
                en: [
                    'Bored mode on 😄\nTry: tell me a joke / give me a riddle / give me a random challenge.',
                    'Quick ideas:\n- 60-second desk cleanup\n- Explore one app for 2 minutes\n- Ask me for a joke'
                ],
                'zh-TW': ['無聊模式啟動 😄\n你可以試試：講個笑話 / 來個謎語 / 給我一個隨機挑戰', '來點快節奏的：\n- 60 秒整理桌面\n- 2 分鐘打開一個沒用過的 App\n- 說「講個笑話」讓我逗你一下'],
                th: ['เปิดโหมดเบื่อแล้ว 😄\nลอง: เล่าเรื่องตลก / ให้ปริศนา / ให้ความท้าทายสุ่ม', 'ไอเดียเร็วๆ:\n- จัดระเบียบเดสก์ท็อปใน 60 วินาที\n- ลองเปิดแอปที่ไม่เคยใช้ 2 นาที\n- บอกให้ฉันเล่าเรื่องตลก'],
                ja: ['退屈モード開始 😄\n「冗談を言って」/「なぞなぞを出して」/「ランダムなチャレンジを出して」を試してください。', 'ちょっとテンポよく：\n- 60秒でデスクトップを整理\n- 2分間使ったことのないアプリを開いてみる\n- 「冗談を言って」で私が楽しませます']
            }
        },
        joke: {
            keywords: ['讲个笑话', '说个笑话', '来个笑话', '逗我', 'joke', 'tell me a joke', 'make me laugh', 'funny', '講個笑話', '說個笑話', '來個笑話', '逗我', '冗談を言って', 'ジョーク', '笑わせて', '面白い話', 'เล่าเรื่องตลก', 'เล่นมุก', 'ทำให้หัวเราะ', 'เรื่องตลก', 'เล่ามุก'],
            action: 'none',
            response: {
                zh: [
                    '程序员笑话：为什么程序员总分不清万圣节和圣诞节？因为 Oct 31 == Dec 25。',
                    '我的待办清单很长，但完成项只有一条：新建待办清单。',
                    '我让闹钟提醒我别熬夜，结果它凌晨两点提醒我：该睡了。'
                ],
                en: [
                    'Programmer joke: Why do programmers confuse Halloween and Christmas? Because Oct 31 == Dec 25.',
                    'My todo list is long, but only one item is done: create todo list.',
                    'I asked my alarm to stop me from staying up late. It reminded me at 2 AM: "go to sleep".'
                ],
                'zh-TW': ['程式設計師笑話：為什麼程式設計師分不清萬聖節和聖誕節？因為 Oct 31 == Dec 25。', '我的待辦清單很長，但完成項只有一條：新增待辦清單。', '我請鬧鐘提醒我別熬夜，結果它凌晨兩點提醒我：該睡了。'],
                th: ['มุกโปรแกรเมอร์: ทำไมโปรแกรเมอร์ถึงสับสนระหว่างฮัลโลวีนกับคริสต์มาส? เพราะ Oct 31 == Dec 25', 'รายการสิ่งที่ต้องทำของฉันยาวมาก แต่ทำเสร็จแค่รายการเดียว: สร้างรายการสิ่งที่ต้องทำ', 'ฉันให้ปลุกเตือนอย่านอนดึก ปรากฏว่าตอนตีสองมันเตือนว่า "ถึงเวลานอนแล้ว"'],
                ja: ['プログラマーのジョーク：なぜプログラマーはハロウィンとクリスマスを間違えるのか？10月31日は12月25日と同じだから。', 'やることがいっぱいあるのに、終わったのは「やることリストを作る」の一行だけ。', '夜更かししないようにアラームをセットしたら、午前2時に「寝る時間です」と通知が来ました。']
            }
        },
        riddle: {
            keywords: ['谜语', '脑筋急转弯', '猜谜', '来个谜语', 'riddle', 'puzzle', '謎語', '腦筋急轉彎', '猜謎', '來個謎語', 'なぞなぞ', '謎', 'なぞなぞを出して', 'なぞなぞをどうぞ', 'ปริศนา', 'คำปริศนา', 'เล่นปริศนา', 'ให้ปริศนา', 'ทายปริศนา'],
            action: 'none',
            response: {
                zh: [
                    '谜语：什么东西越洗越脏？\n答案：水。',
                    '脑筋急转弯：什么门永远关不上？\n答案：球门。',
                    '谜语：什么东西你给别人越多，自己反而越多？\n答案：快乐。'
                ],
                en: [
                    'Riddle: What gets wetter the more it dries?\nAnswer: A towel.',
                    'Riddle: What has hands but can not clap?\nAnswer: A clock.',
                    'Riddle: What can travel around the world while staying in one corner?\nAnswer: A stamp.'
                ],
                'zh-TW': ['謎語：什麼東西越洗越髒？\n答案：水。', '腦筋急轉彎：什麼門永遠關不上？\n答案：球門。', '謎語：什麼東西你給別人越多，自己反而越多？\n答案：快樂。'],
                th: ['ปริศนา: อะไรยิ่งล้างยิ่งสกปรก?\nคำตอบ: น้ำ', 'ปริศนา: ประตูอะไรปิดไม่ได้เลย?\nคำตอบ: ประตูฟุตบอล', 'ปริศนา: อะไรที่ให้คนอื่นมากขึ้น เรากลับได้มากขึ้น?\nคำตอบ: ความสุข'],
                ja: ['なぞなぞ：洗えば洗うほど汚くなるものは？\n答え：水。', 'なぞなぞ：決して閉じない扉は？\n答え：ゴール（サッカーの門）。', 'なぞなぞ：人にあげるほど自分も増えるものは？\n答え：幸せ。']
            }
        },
        randomChallenge: {
            keywords: ['随机挑战', '给我挑战', '给我一个挑战', 'challenge me', 'random challenge', '隨機挑戰', '給我挑戰', '給我一個挑戰', 'ランダムなチャレンジ', 'チャレンジを出して', '挑戦をください', 'チャレンジ', 'ความท้าทายสุ่ม', 'ให้ความท้าทาย', 'ท้าทายฉัน', 'ให้ความท้าทายสักอย่าง'],
            action: 'none',
            response: {
                zh: [
                    '3 分钟挑战：\n清空桌面上 5 个无用文件或图标。',
                    '60 秒挑战：\n闭眼深呼吸 5 次，然后打开待办写下今天最重要的一件事。',
                    '5 分钟挑战：\n随机打开一个应用，学会一个你之前没用过的小功能。'
                ],
                en: [
                    '3-minute challenge:\nRemove 5 unnecessary files/icons from your desktop.',
                    '60-second challenge:\nTake 5 deep breaths, then write your top task for today.',
                    '5-minute challenge:\nOpen one random app and learn one feature you never used.'
                ],
                'zh-TW': ['3 分鐘挑戰：\n清掉桌面上 5 個沒用的檔案或圖示。', '60 秒挑戰：\n閉眼深呼吸 5 次，然後打開待辦寫下今天最重要的一件事。', '5 分鐘挑戰：\n隨機打開一個應用程式，學會一個你之前沒用過的小功能。'],
                th: ['ความท้าทาย 3 นาที:\nลบไฟล์หรือไอคอนที่ไม่ใช้บนเดสก์ท็อป 5 อย่าง', 'ความท้าทาย 60 วินาที:\nหายใจลึกๆ 5 ครั้ง แล้วเขียนสิ่งสำคัญที่สุดของวันนี้ลงในรายการ', 'ความท้าทาย 5 นาที:\nเปิดแอปสุ่มหนึ่งตัว แล้วเรียนรู้ฟีเจอร์ที่ไม่เคยใช้มาก่อน'],
                ja: ['3分間チャレンジ：\nデスクトップの不要なファイル/アイコンを5つ消す。', '60秒チャレンジ：\n目を閉じて深呼吸を5回し、今日一番大事なことをやることリストに書く。', '5分間チャレンジ：\n適当なアプリを開いて、使ったことのない機能を1つ覚える。']
            }
        },
        timeQuery: {
            keywords: ['现在几点', '几点了', '时间', '今天几号', '今天星期几', 'what time is it', 'current time', 'today date', 'what day is today', '現在幾點', '幾點了', '時間', '今天幾號', '今天星期幾', '今何時', '何時', '今日は何日', '今日は何曜日', '時間', '現在時刻', 'ตอนนี้กี่โมง', 'กี่โมงแล้ว', 'วันนี้วันที่เท่าไหร่', 'วันนี้วันอะไร', 'เวลา', 'ตอนนี้เวลาอะไร'],
            action: 'none',
            response: {
                zh: [
                    '现在是 {time}，今天是 {date}（{weekday}）。',
                    '时间播报：{time}\n日期：{date}（{weekday}）'
                ],
                en: [
                    'It is {time} now. Today is {date} ({weekday}).',
                    'Time: {time}\nDate: {date} ({weekday})'
                ],
                'zh-TW': ['現在是 {time}，今天是 {date}（{weekday}）。', '時間播報：{time}\n日期：{date}（{weekday}）'],
                th: ['ตอนนี้ {time} วันนี้ {date} ({weekday})', 'เวลา: {time}\nวันที่: {date} ({weekday})'],
                ja: ['今は {time}、今日は {date}（{weekday}）です。', '時刻：{time}\n日付：{date}（{weekday}）']
            }
        },
        studyFocus: {
            keywords: ['学不进去', '不想学习', '拖延', '没动力', '不想工作', '焦虑', 'emo', 'cant focus', 'can not focus', 'procrastinating', 'no motivation', 'stressed', '學不進去', '不想學習', '拖延', '沒動力', '不想工作', '焦慮', '專注不了', '集中できない', '勉強したくない', '先延ばし', 'やる気がない', '焦り', '集中力がない', 'โฟกัสไม่ได้', 'ไม่อยากเรียน', 'ผัดวันประกันพรุ่ง', 'ไม่มีแรงจูงใจ', 'เครียด', 'ไม่อยากทำงาน'],
            action: 'none',
            response: {
                zh: [
                    '试试 10 分钟起步法：\n只做 10 分钟，不求完成，只求开始。大脑通常会在开始后进入状态。',
                    '给你一个超短流程：\n1) 关掉一个干扰源\n2) 写下当前唯一任务\n3) 先做 5 分钟',
                    '如果你现在很乱，先做这个：\n深呼吸 3 次，然后告诉我你最想完成的一件小事。'
                ],
                en: [
                    'Try the 10-minute start rule: work for just 10 minutes. Starting is usually the hardest part.',
                    'Quick focus loop:\n1) remove one distraction\n2) define one task\n3) do it for 5 minutes',
                    'If your mind is messy: breathe 3 times, then pick one tiny task and start now.'
                ],
                'zh-TW': ['試試 10 分鐘起步法：\n只做 10 分鐘，不求完成，只求開始。大腦通常會在開始後進入狀態。', '給你一個超短流程：\n1) 關掉一個干擾源\n2) 寫下當前唯一任務\n3) 先做 5 分鐘', '如果你現在很亂，先做這個：\n深呼吸 3 次，然後告訴我你最想完成的一件小事。'],
                th: ['ลองกฎเริ่มต้น 10 นาที:\nทำแค่ 10 นาที ไม่ต้องทำให้เสร็จ ขอแค่เริ่มก่อน สมองมักเข้าสู่โฟกัสหลังเริ่มแล้ว', 'ขั้นตอนสั้นๆ สำหรับคุณ:\n1) ปิดสิ่งรบกวนสักอย่าง\n2) เขียนงานเดียวที่ต้องทำตอนนี้\n3) ทำก่อน 5 นาที', 'ถ้าตอนนี้ยุ่งเหยิง ลองทำแบบนี้ก่อน:\nหายใจลึก 3 ครั้ง แล้วบอกฉันว่าอยากทำให้เสร็จสักอย่างเล็กๆ อะไร'],
                ja: ['「10分だけ始める」ルールを試してください：\n10分だけやる。完了ではなく、始めることが目標。始めれば集中できます。', '超短い手順：\n1) 邪魔なものを1つ消す\n2) 今やることを1つだけ書く\n3) まず5分やる', '今Headが散らかっているならこれ：\n深呼吸を3回して、一番小さくて済ませたいことを教えてください。']
            }
        },
        thanks: {
            keywords: ['谢谢', '感谢', '多谢', '辛苦了', 'thx', 'thanks', 'thank you', '謝謝', '感謝', '多謝', '辛苦了', 'ありがとう', 'ありがとうございます', '感謝', 'サンキュー', 'ขอบคุณ', 'ขอบใจ', 'ขอบคุณมาก', 'ขอบคุณครับ'],
            action: 'none',
            response: {
                zh: ['不客气，随时叫我 👌', '收到，有需要继续喊我。'],
                en: ['You are welcome. Ping me anytime 👌', 'Anytime. I am here if you need me.'],
                'zh-TW': ['不客氣，隨時叫我 👌', '收到，有需要繼續喊我。'],
                th: ['ยินดีครับ เรียกฉันได้ทุกเมื่อ 👌', 'รับทราบ ถ้าต้องการอะไรอีกเรียกได้เลย'],
                ja: ['どういたしまして、いつでも呼んでください 👌', '承知しました。また必要になったら呼んでくださいね。']
            }
        },
        howAreYou: {
            keywords: ['你好吗', '你怎么样', '最近怎么样', '还好吗', '状态如何', 'how are you', 'how are you doing', 'how is it going', 'how are u', '你好嗎', '你怎麼樣', '最近怎麼樣', '還好嗎', '狀態如何', '元気ですか', 'お元気ですか', '調子はどう', 'どうですか', 'お元気？', 'สบายดีไหม', 'เป็นอย่างไรบ้าง', 'อยู่ได้ไหม', 'สถานะเป็นไง', 'เป็นไงบ้าง'],
            action: 'none',
            response: {
                zh: [
                    '我状态良好，随时待命 🤖\n你可以说说你现在想做什么，我直接帮你。',
                    '挺好的，谢谢关心 👀\n要不要我给你来个「随机挑战」？'
                ],
                en: [
                    'I am doing great and ready to help 🤖\nTell me what you want to do.',
                    'All good here 👀\nWant a random challenge?'
                ],
                'zh-TW': ['我狀態良好，隨時待命 🤖\n你可以說說你現在想做什麼，我直接幫你。', '挺好的，謝謝關心 👀\n要不要我給你來個「隨機挑戰」？'],
                th: ['ฉันสบายดี พร้อมช่วยเสมอ 🤖\nบอกฉันได้เลยว่าตอนนี้อยากทำอะไร', 'ดีอยู่ครับ ขอบคุณที่ถาม 👀\nจะให้ฉันส่ง "ความท้าทายสุ่ม" ไหม?'],
                ja: ['絶好調です、いつでも待機してます 🤖\n今やりたいことを言ってもらえればすぐ手伝います。', '元気ですよ、気遣いありがとう 👀\n「ランダムなチャレンジ」を出しましょうか？']
            }
        },
        goodbye: {
            keywords: ['再见', '拜拜', '回头见', '先这样', '下次聊', 'goodbye', 'bye', 'see you', 'later', '再見', '拜拜', '回頭見', '先這樣', '下次聊', 'さようなら', 'バイバイ', 'またね', 'また会おう', 'さようなら！', 'ลาก่อน', 'บาย', 'เจอกันใหม่', 'เจอกันทีหลัง', 'ลาก่อนนะ'],
            action: 'none',
            response: {
                zh: ['好的，再见 👋 需要我时随时打开我。', '拜拜，下次见 👋'],
                en: ['Bye 👋 Open me anytime you need help.', 'See you later 👋'],
                'zh-TW': ['好的，再見 👋 需要我時隨時打開我。', '拜拜，下次見 👋'],
                th: ['ได้เลย ลาก่อน 👋 เปิดฉันได้ทุกเมื่อที่ต้องการ', 'ลาก่อน เจอกันครั้งหน้า 👋'],
                ja: ['はい、さようなら 👋 必要になったらいつでも開いてください。', 'バイバイ、またね 👋']
            }
        },
        praise: {
            keywords: ['你真棒', '厉害', '做得好', '牛', 'nice', 'good job', 'awesome', 'great', 'you are smart', '你真棒', '厲害', '做得好', '牛', '太強了', 'すごい', '素晴らしい', 'よくできた', 'えらい', 'すばらしい', 'เก่งมาก', 'ยอดเยี่ยม', 'ทำได้ดีมาก', 'เจ๋ง', 'เก่งจัง'],
            action: 'none',
            response: {
                zh: ['谢谢夸奖 😎 我会继续努力。', '收到鼓励，继续为你服务。'],
                en: ['Thanks 😎 I will keep improving.', 'Appreciate it. Ready for your next task.'],
                'zh-TW': ['謝謝誇獎 😎 我會繼續努力。', '收到鼓勵，繼續為你服務。'],
                th: ['ขอบคุณที่ชม 😎 ฉันจะพยายามต่อไป', 'รับกำลังใจแล้ว จะได้ช่วยคุณต่อไป'],
                ja: ['褒めてくれてありがとう 😎 これからも頑張ります。', '励ましを受け取りました。引き続きお手伝いします。']
            }
        },
        apology: {
            keywords: ['对不起', '抱歉', '不好意思', 'sorry', 'my bad', 'apologies', '對不起', '抱歉', '不好意思', 'ごめん', 'すみません', '申し訳ない', 'ごめんなさい', 'ขอโทษ', 'ขออภัย', 'เสียใจ', 'ขอโทษนะ'],
            action: 'none',
            response: {
                zh: ['没关系，我们继续 👌', '没事，告诉我你现在要做什么。'],
                en: ['No worries, we can continue 👌', 'All good. Tell me your next task.'],
                'zh-TW': ['沒關係，我們繼續 👌', '沒事，告訴我你現在要做什麼。'],
                th: ['ไม่เป็นไร ไปต่อกันได้ 👌', 'ไม่เป็นไร บอกฉันได้เลยว่าตอนนี้อยากทำอะไร'],
                ja: ['気にしないで、続けましょう 👌', '大丈夫です。今やりたいことを教えてください。']
            }
        },
        love: {
            keywords: ['我爱你', '喜欢你', '爱你', 'love you', 'i like you', '我愛你', '喜歡你', '愛你', '愛してる', '好きです', '大好き', '我爱你', 'ฉันรักคุณ', 'ผมรักคุณ', 'ชอบคุณ', 'รักคุณ'],
            action: 'none',
            response: {
                zh: ['收到 ❤️ 我会用稳定和好用来回应你。', '谢谢喜欢，我们一起把 RynoOS 用顺手。'],
                en: ['Love received ❤️ I will respond with useful actions.', 'Thanks. Let us make RynoOS smoother together.'],
                'zh-TW': ['收到 ❤️ 我會用穩定和好來回應你。', '謝謝喜歡，我們一起把 RynoOS 用順手。'],
                th: ['ได้รับแล้ว ❤️ ฉันจะตอบแทนด้วยการทำงานที่เสถียรและใช้งานง่าย', 'ขอบคุณที่ชอบ มาทำให้ RynoOS ใช้งานคล่องขึ้นด้วยกัน'],
                ja: ['気持ちを受け取りました ❤️ 安定した使いやすさで応えます。', '好きと言ってくれてありがとう。一緒に RynoOS を使いやすくしましょう。']
            }
        },
        // ===== 智能模式提示 =====
        suggestCustom: {
            keywords: ['智能', '智慧', '聪明', '自定义', 'smart', 'intelligent', 'custom mode', 'ai mode', '智能', '智慧', '聰明', '自定義', '自訂', 'スマート', '賢く', 'インテリジェント', 'カスタムモード', 'スマートモード', 'อัจฉริยะ', 'ฉลาด', 'โหมดกำหนดเอง', 'ปรับแต่ง', 'โหมดไอเอ'],
            action: 'suggestCustom',
            response: {
                zh: [
                    '想让我更聪明？你可以在「设置 → Daola AI」中开启自定义模式，填入你的 API Key，我就能用大语言模型和你对话啦 🧠',
                    '如果你希望更像真人聊天，建议开启自定义模式并接入 API，我的理解能力会明显提升。'
                ],
                en: [
                    'Want me to be smarter? Enable custom mode in Settings → Daola AI with your API Key.',
                    'For deeper conversations, enable custom mode and connect an API model.'
                ],
                'zh-TW': ['想讓我更聰明？你可以在「設定 → Daola AI」中開啟自訂模式，填入你的 API Key，我就能用大語言模型和你對話啦 🧠', '如果你希望更像真人聊天，建議開啟自訂模式並接入 API，我的理解能力會明顯提升。'],
                th: ['อยากให้ฉันฉลาดขึ้น? เปิดโหมดกำหนดเองที่ "การตั้งค่า → Daola AI" แล้วใส่ API Key ของคุณ ฉันจะได้คุยกับคุณด้วยโมเดลภาษาใหญ่ 🧠', 'ถ้าอยากให้คุยเหมือนคนจริงๆ แนะนำให้เปิดโหมดกำหนดเองและเชื่อมต่อ API ความเข้าใจของฉันจะดีขึ้นมาก'],
                ja: ['もっと賢くしたい？「設定 → Daola AI」でカスタムモードを有効にし、API Key を入力すれば、大規模言語モデルで会話できます 🧠', '人間に近い会話がよければ、カスタムモードで API をつなぐことをおすすめします。理解力がぐっと上がります。']
            }
        },
        angry: {
            keywords: ['傻逼', '傻', '笨', '垃圾', '废物', '蠢', 'stupid', 'dumb', 'idiot', 'useless', '傻', '笨', '垃圾', '廢物', '蠢', 'バカ', 'アホ', '馬鹿', 'クズ', '使えない', 'ばか', 'โง่', 'ไอ้โง่', 'ขยะ', 'ไร้ค่า', 'ห่วย', 'คนโง่'],
            action: 'suggestCustom',
            response: {
                zh: [
                    '别生气嘛 😅 我目前主要通过关键词匹配来回复。\n如果你想让我更智能，可以在「设置 → Daola AI」中开启自定义模式并填入 API Key。',
                    '我理解你着急 😅 先告诉我你想做什么系统操作，我会直接帮你执行。'
                ],
                en: [
                    'I get your frustration 😅 Right now I mainly use keyword matching.\nEnable custom mode with API Key if you want smarter replies.',
                    'Tell me the exact task you want to do in RynoOS, and I will execute it directly.'
                ],
                'zh-TW': ['別生氣嘛 😅 我目前主要透過關鍵字比對來回覆。\n如果你想讓我更智慧，可以在「設定 → Daola AI」中開啟自訂模式並填入 API Key。', '我理解你著急 😅 先告訴我你想做什麼系統操作，我會直接幫你執行。'],
                th: ['อย่าโกรธนะ 😅 ตอนนี้ฉันตอบหลักๆ ด้วยการจับคู่คำสำคัญ\nถ้าอยากให้ฉันฉลาดขึ้น เปิดโหมดกำหนดเองและใส่ API Key ที่ "การตั้งค่า → Daola AI"', 'ฉันเข้าใจว่าคุณรีบ 😅 บอกก่อนว่าอยากทำอะไรในระบบ ฉันจะทำให้เลย'],
                ja: ['怒らないでください 😅 今はキーワード一致で応答しています。\nもっと賢くしたいなら「設定 → Daola AI」でカスタムモードを有効にし、API Key を入力してください。', 'お急ぎのところすみません 😅 まず RynoOS で何をしたいか教えてください。すぐ実行します。']
            }
        }
    },

    fallback: {
        zh: [
            '抱歉，我不太理解你的意思 🤔\n你可以输入「帮助」查看我能做什么。',
            '我暂时没听懂这句 😶\n试试说：「讲个笑话」「现在几点」「打开设置」。',
            '哎呀，这句我没Get到你的点。\n你可以换种说法，或输入「帮助」。'
        ],
        en: [
            'Sorry, I did not quite get that 🤔\nType "help" to see what I can do.',
            'I did not catch that.\nTry: "tell me a joke", "what time is it", or "open settings".',
            'No keyword matched this sentence.\nTry rephrasing or type "help".'
        ],
        'zh-TW': ['抱歉，我不太理解你的意思 🤔\n你可以輸入「說明」查看我能做什麼。', '我暫時沒聽懂這句 😶\n試著說：「講個笑話」「現在幾點」「開啟設定」。', '哎呀，這句我沒 Get 到你的點。\n你可以換種說法，或輸入「說明」。'],
        th: ['ขอโทษ ฉันไม่ค่อยเข้าใจความหมายของคุณ 🤔\nพิมพ์ "help" เพื่อดูว่าฉันทำอะไรได้บ้าง', 'ฉันยังไม่เข้าใจประโยคนี้ 😶\nลองพูดว่า: "เล่าเรื่องตลก" "ตอนนี้กี่โมง" หรือ "เปิดการตั้งค่า"', 'โอ้ย ประโยคนี้ฉันยังจับความไม่ได้\nลองเปลี่ยนคำพูด หรือพิมพ์ "help"'],
        ja: ['すみません、よく理解できませんでした 🤔\n「help」と入力すると、私にできることがわかります。', 'この文はまだわかりません 😶\n「冗談を言って」「今何時」「設定を開いて」などを試してください。', 'あれ、この文の意図がつかめませんでした。\n言い換えるか、「help」と入力してください。']
    }
};
