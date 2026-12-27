/**
 * OOBE first-launch onboarding flow.
 * Standalone module: 7 steps (0-6) with staged settings and live preview.
 */
const OOBE = {
    STORAGE_KEY: 'fluentos.oobe_completed',

    element: null,
    backgroundElement: null,
    steps: [],
    systemPreviewHosts: [],
    systemPreviewFrames: [],
    themeControlEl: null,
    windowBlurToggleEl: null,
    autoFullscreenToggleEl: null,

    userNameInputEl: null,
    userEmailInputEl: null,
    userInlineStatusEl: null,
    userSettingsHostEl: null,
    userSettingsBodyEl: null,
    userSettingsScrollArea: null,
    userSettingsViewportEl: null,
    userAvatarGridEl: null,
    userAvatarUploadBtnEl: null,
    userAvatarResetBtnEl: null,
    userAvatarFileInputEl: null,

    selectedLang: null,
    selectedTheme: 'light',
    selectedWallpaper: 'Theme/Picture/Mountain-water-4K.png',
    selectedWindowBlur: false,
    selectedAccentColor: '#6750a4',
    selectedAutoFullscreen: true,
    selectedFingoMode: 'local',
    selectedUserName: '',
    selectedUserEmail: '',
    selectedUserAvatar: 'Theme/Profile_img/UserAva.jpg',
    captchaModalEl: null,
    captchaWrongCount: 0,
    captchaSkipShown: false,
    captchaResolve: null,
    wallpaperHighResPromises: new Map(),
    selectedWallpaperHighResPromise: null,
    avatarThumbCache: null,
    avatarThumbBuildPromise: null,
    avatarThumbStorageKey: 'fluentos.avatarThumbs.v1',
    avatarPlaceholderSrc: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    currentStep: 0,
    finishing: false,
    completionShown: false,
    completionTimer: null,
    completionParticles: [],
    completionParticleCanvas: null,
    completionParticleContext: null,
    completionParticleRaf: null,
    completionParticleStartTime: 0,
    completionParticleLastFrame: 0,
    completionParticleResizeHandler: null,
    completionPointerMoveHandler: null,
    completionPointerLeaveHandler: null,
    completionPointer: { x: 0, y: 0, vx: 0, vy: 0, active: false, lastTime: 0 },

    preloadingPromise: null,
    preloadCompleted: false,
    preloadFailed: false,

    fingoMessagesEl: null,
    fingoInputEl: null,
    fingoPreviewContentEl: null,
    fingoHistoryEl: null,
    fingoInputOnlyMode: true,
    fingoSettingsHostEl: null,
    fingoSettingsScrollArea: null,
    fingoSettingsViewportEl: null,
    fingoCustomOptionsWrapEl: null,
    fingoModeAnimating: false,
    pendingFingoCustomEnter: false,
    tempFingoPendingAction: null,
    oobeForceRestarting: false,
    oobeFingoApiListenerBound: false,

    /* Welcome animation state */
    welcomeLogoEl: null,
    welcomeBrandEl: null,
    welcomeBrandTextEl: null,
    welcomeCopyEl: null,
    welcomeTextEl: null,
    welcomeNextEl: null,
    welcomeAnimTimer: null,
    welcomePhaseTimer: null,
    welcomeLogoTextTimer: null,
    welcomeBrandTimer: null,
    welcomeTransformTimer: null,
    welcomeSwapTimer: null,
    welcomeTextIndex: 0,
    welcomeAnimStarted: false,
    logoBridgeEl: null,
    logoBridgeTimer: null,
    bridgeBootLogoEl: null,
    tiltRaf: null,
    tiltPointerX: 0,
    tiltPointerY: 0,
    tiltCurrentX: 0,
    tiltCurrentY: 0,

    i18n: {
        zh: {
            languageTitle: '语言 & Language',
            languageSubtitle: '选择 RynoOS 的显示语言。',
            langZhTitle: '简体中文',
            langZhDesc: '推荐中文用户',
            langEnTitle: 'English',
            langEnDesc: 'For English users',

            themePageTitle: '系统主题',
            themePageSubtitle: '让 RynoOS 看起来更像你。',
            themeTitle: '颜色模式',
            themeLight: '浅色',
            themeDark: '深色',
            wallpaperTitle: '桌面壁纸',
            wallpaperUpload: '上传',
            wallpaperLoading: '正在获取 Bing 壁纸...',
            wallpaperReady: 'Bing 壁纸已准备完成。',
            wallpaperError: '暂时无法获取 Bing 壁纸，可以重试或继续设置。',
            windowBlurTitle: '全局窗口模糊',
            windowBlurDesc: '让壁纸透过 Fluent 窗口。',
            autoFullscreenTitle: '开机自动网页全屏',
            autoFullscreenDesc: '启动后自动进入沉浸全屏。',

            accentPageTitle: '主题颜色',
            accentPageSubtitle: '选择用于按钮、焦点和高亮的颜色。',
            accentCurrentTitle: '当前颜色',
            customColorTitle: '自定义颜色',
            customColorDesc: '从调色板中选择任意颜色。',

            fingoPageTitle: 'Daola AI',
            fingoPageSubtitle: '选择 Daola 的工作方式，也可以在左侧临时对话。',
            fingoModeTitle: '对话模式',
            fingoModeLocal: '默认本地模式',
            fingoModeCustom: '自定义 API 模式',
            fingoInputPlaceholder: 'Ask me anything...',

            passwordPageTitle: '设置密码',
            passwordPageSubtitle: '输入 4-10 位 PIN，用于锁屏登录。',
            pinTitle: 'PIN 密码',
            pinPlaceholder: '留空则使用当前 PIN',

            next: '下一步',
            back: '返回',
            finish: '完成设置',
            completionTitle: '欢迎使用 RynoOS',
            completionGreeting: '欢迎，{name}',
            completionSubtitle: '一切就绪，现在开始探索你的 RynoOS 吧。',
            enterDesktop: '继续',

            preloadRunning: '正在后台准备离线资源包...',
            preloadDone: '离线资源包已准备完成。',
            preloadFail: '部分资源暂未缓存完成，后续会按需加载。',

            previewSearch: '在此键入以搜索',
            previewPinned: '已固定',
            previewAllApps: '所有应用',
            previewAppFiles: '文件管理器',
            previewAppSettings: '设置',
            previewAppCalc: '计算器',
            previewAppNotes: '快记',
            previewAppBrowser: '浏览器',
            previewAppClock: '时钟',
            previewRecommended: '推荐的项目',
            previewMore: '更多',
            previewPictures: '图片',
            previewDownloads: '下载',
            previewLogin: '登录',

            fingoWelcome: '你好！我是 Daola。你可以先在这里随便聊聊。',
            fingoFallback: '我先记下你的问题，进入桌面后我们继续。',
            fingoOobeBlocked: '这个功能需要进入系统才可以使用哦~',

            childPageTitle: '您是否为未成年人？',
            childPageSubtitle: '此步骤用于判断是否启用“儿童模式”。选择“是，我是未成年人”后，将进入由家长在场确认、并设置屏幕使用时间上限与受限功能密码的流程；选择“否”则按常规模式使用，无需家长参与。',
            childAskTitle: '请选择',
            childNoTitle: '否，我不是未成年人',
            childYesTitle: '是，我是未成年人',
            childPrivacyNoteTitle: '隐私说明',
            childPrivacyNote: 'RynoOS儿童模式：所有家长账号、密码哈希、屏幕时间设置仅保存在本机，不会上传任何服务器；不收集姓名、生日等个人信息；本功能由监护人自愿开启，监护人对密码保管负责。',
            parentPageTitle: '家长是否在身旁？',
            parentPageSubtitle: '儿童模式必须由家长在场确认后才可以继续设置。',
            parentAskTitle: '请选择',
            parentNoTitle: '否，家长不在',
            parentYesTitle: '是，家长在旁边',
            parentSetupPageTitle: '设置屏幕使用时间密码',
            parentSetupPageSubtitle: '家长设置一个密码，用于儿童使用受限功能时授权。',
            parentPasswordTitle: '家长密码',
            parentPasswordConfirmTitle: '确认密码',
            parentPasswordPlaceholder: '请输入 4-10 位密码',
            parentPasswordMismatch: '两次输入的密码不一致',
            parentPasswordTooShort: '密码长度至少 4 位',
            parentSetupDone: '儿童模式已启用',
            parentPrivacyTitle: '隐私声明',
            parentPrivacyText: 'RynoOS儿童模式：所有家长账号、密码哈希、屏幕时间设置仅保存在本机，不会上传任何服务器；不收集姓名、生日等个人信息；本功能由监护人自愿开启，监护人对密码保管负责。',
            childNeedParent: '需要家长在旁边才可以继续。',
            childWaitParent: '请等待家长在场后再继续操作。',
            childPowerOffTitle: '正在关机',
            childPowerOffStatus: '设备即将关机，请家长重新开机后继续设置。',
            childBackToLang: '返回语言选择',
            childBackToAsk: '返回上一步',
            importPageTitle: '导入数据',
            importPageSubtitle: '从上一次的 RynoOS 备份恢复你的数据。',
            importAskTitle: '是否导入数据？',
            importDesc: '如果你之前导出过 .rfl 数据文件，可以在这里恢复用户名和使用版本信息。选择“否”则正常继续。',
            importYes: '是，导入数据',
            importNo: '否，跳过',
            importPick: '选择 .rfl 文件',
            importWelcomeTpl: '欢迎，{name}！',
            importVersionDiff: '自上次导出以来，系统已更新 {delta} 个版本。',
            importInvalid: '这不是有效的 .rfl 文件。',
        },
        en: {
            languageTitle: 'Language',
            languageSubtitle: 'Choose the display language for RynoOS.',
            langZhTitle: 'Chinese',
            langZhDesc: 'Simplified Chinese UI',
            langEnTitle: 'English',
            langEnDesc: 'Recommended for English users',

            themePageTitle: 'Theme',
            themePageSubtitle: 'Make RynoOS feel like yours.',
            themeTitle: 'Color mode',
            themeLight: 'Light',
            themeDark: 'Dark',
            wallpaperTitle: 'Desktop wallpaper',
            wallpaperUpload: 'Upload',
            wallpaperLoading: 'Fetching a Bing wallpaper...',
            wallpaperReady: 'The Bing wallpaper is ready.',
            wallpaperError: 'Bing wallpaper is unavailable. Retry or continue setup.',
            windowBlurTitle: 'Global window blur',
            windowBlurDesc: 'Let the wallpaper show through Fluent windows.',
            autoFullscreenTitle: 'Auto Web Fullscreen On Boot',
            autoFullscreenDesc: 'Enter immersive fullscreen automatically after startup.',

            accentPageTitle: 'Accent color',
            accentPageSubtitle: 'Choose the color used for buttons, focus and highlights.',
            accentCurrentTitle: 'Current color',
            customColorTitle: 'Custom color',
            customColorDesc: 'Choose any color from the color picker.',

            fingoPageTitle: 'Daola AI Mode',
            fingoPageSubtitle: 'Choose how Daola works, or try a temporary chat on the left.',
            fingoModeTitle: 'Conversation Mode',
            fingoModeLocal: 'Default local mode',
            fingoModeCustom: 'Custom API mode',
            fingoInputPlaceholder: 'Ask me anything...',

            passwordPageTitle: 'Set Password',
            passwordPageSubtitle: 'Enter a 4-10 digit PIN for lock screen login.',
            pinTitle: 'PIN',
            pinPlaceholder: 'Leave empty to keep current PIN',

            next: 'Next',
            back: 'Back',
            finish: 'Finish setup',
            completionTitle: 'Welcome to RynoOS',
            completionGreeting: 'Welcome, {name}',
            completionSubtitle: "You're all set. Start exploring your RynoOS.",
            enterDesktop: 'Continue',

            preloadRunning: 'Preparing offline resource pack in background...',
            preloadDone: 'Offline resource pack is ready.',
            preloadFail: 'Some assets are not cached yet and will load on demand.',

            previewSearch: 'Type here to search',
            previewPinned: 'Pinned',
            previewAllApps: 'All apps',
            previewAppFiles: 'File Manager',
            previewAppSettings: 'Settings',
            previewAppCalc: 'Calculator',
            previewAppNotes: 'Quick Notes',
            previewAppBrowser: 'Browser',
            previewAppClock: 'Clock',
            previewRecommended: 'Recommended',
            previewMore: 'More',
            previewPictures: 'Pictures',
            previewDownloads: 'Downloads',
            previewLogin: 'Sign in',

            fingoWelcome: 'Hi, I am Daola. You can chat with me here first.',
            fingoFallback: 'I got it. We can continue after entering desktop.',
            fingoOobeBlocked: 'This feature requires entering the system first.',

            childPageTitle: 'Are you a minor?',
            childPageSubtitle: 'This step decides whether to enable Child Mode. Choosing "Yes, I am a minor" leads to a guardian-supervised setup for screen-time limits and a restricted-feature password; choosing "No" uses the normal mode with no guardian involvement.',
            childAskTitle: 'Please choose',
            childNoTitle: 'No, I am not a minor',
            childYesTitle: 'Yes, I am a minor',
            childPrivacyNoteTitle: 'Privacy Notice',
            childPrivacyNote: 'RynoOS Child Mode: all parent accounts, password hashes and screen time settings are stored only on this device and are never uploaded to any server. No personal information such as name or date of birth is collected. This feature is enabled voluntarily by a guardian, and the guardian is responsible for keeping the password safe.',
            parentPageTitle: 'Is a parent or guardian present?',
            parentPageSubtitle: 'Child Mode can only be set up with a parent or guardian present to confirm.',
            parentAskTitle: 'Please choose',
            parentNoTitle: 'No, parent is not here',
            parentYesTitle: 'Yes, parent is here',
            parentSetupPageTitle: 'Set Screen Time Password',
            parentSetupPageSubtitle: 'The parent sets a password used to approve restricted actions for the child.',
            parentPasswordTitle: 'Parent password',
            parentPasswordConfirmTitle: 'Confirm password',
            parentPasswordPlaceholder: 'Enter a 4-10 character password',
            parentPasswordMismatch: 'The two passwords do not match',
            parentPasswordTooShort: 'Password must be at least 4 characters',
            parentSetupDone: 'Child Mode enabled',
            parentPrivacyTitle: 'Privacy Statement',
            parentPrivacyText: 'RynoOS Child Mode: all parent accounts, password hashes and screen time settings are stored only on this device and are never uploaded to any server. No personal information such as name or date of birth is collected. This feature is enabled voluntarily by a guardian, and the guardian is responsible for keeping the password safe.',
            childNeedParent: 'A parent or guardian must be present to continue.',
            childWaitParent: 'Please wait until a parent or guardian is present before continuing.',
            childPowerOffTitle: 'Shutting down',
            childPowerOffStatus: 'The device is about to shut down. Please ask a parent to power it back on to continue setup.',
            childBackToLang: 'Back to language selection',
            childBackToAsk: 'Back to previous step',
            importPageTitle: 'Import data',
            importPageSubtitle: 'Restore your data from a previous RynoOS backup.',
            importAskTitle: 'Import data?',
            importDesc: 'If you previously exported a .rfl file, you can restore your user name and version info here. Choose "No" to continue normally.',
            importYes: 'Yes, import data',
            importNo: 'No, skip',
            importPick: 'Choose .rfl file',
            importWelcomeTpl: 'Welcome, {name}!',
            importVersionDiff: 'The system has been updated by {delta} version(s) since your last export.',
            importInvalid: 'This is not a valid .rfl file.',
        },
        th: {
            languageTitle: 'ภาษา & Language',
            languageSubtitle: 'เลือกภาษาที่แสดงของ RynoOS',
            langZhTitle: 'ภาษาจีน',
            langZhDesc: 'แนะนำสำหรับผู้ใช้ภาษาจีน',
            langEnTitle: 'English',
            langEnDesc: 'For English users',
            themePageTitle: 'ธีมระบบ',
            themePageSubtitle: 'ปรับแต่ง RynoOS ให้เป็นสไตล์ของคุณ',
            themeTitle: 'โหมดสี',
            themeLight: 'สว่าง',
            themeDark: 'มืด',
            wallpaperTitle: 'วอลเปเปอร์เดสก์ท็อป',
            wallpaperUpload: 'อัปโหลด',
            wallpaperLoading: 'กำลังดึงวอลเปเปอร์ Bing...',
            wallpaperReady: 'เตรียมวอลเปเปอร์ Bing เสร็จแล้ว',
            wallpaperError: 'ดึงวอลเปเปอร์ Bing ไม่ได้ชั่วคราว ลองใหม่หรือข้ามได้',
            windowBlurTitle: 'เบลอหน้าต่างทั้งระบบ',
            windowBlurDesc: 'ให้วอลเปเปอร์แสดงผ่านหน้าต่าง Fluent',
            autoFullscreenTitle: 'เข้าเต็มจอเว็บอัตโนมัติเมื่อบูต',
            autoFullscreenDesc: 'เข้าสู่โหมดเต็มจออัตโนมัติหลังเริ่มระบบ',
            accentPageTitle: 'สีธีม',
            accentPageSubtitle: 'เลือกสีสำหรับปุ่ม โฟกัส และไฮไลท์',
            accentCurrentTitle: 'สีปัจจุบัน',
            customColorTitle: 'สีที่กำหนดเอง',
            customColorDesc: 'เลือกสีใดก็ได้จากวงล้อสี',
            fingoPageTitle: 'Daola AI',
            fingoPageSubtitle: 'เลือกวิธีการทำงานของ Daola หรือแชทชั่วคราวที่ด้านซ้าย',
            fingoModeTitle: 'โหมดสนทนา',
            fingoModeLocal: 'โหมดโลคัลเริ่มต้น',
            fingoModeCustom: 'โหมด API กำหนดเอง',
            fingoInputPlaceholder: 'Ask me anything...',
            passwordPageTitle: 'ตั้งรหัสผ่าน',
            passwordPageSubtitle: 'กรอก PIN 4-10 หลักสำหรับปลดล็อกหน้าจอ',
            pinTitle: 'PIN',
            pinPlaceholder: 'เว้นว่างเพื่อใช้ PIN ปัจจุบัน',
            next: 'ถัดไป',
            back: 'ย้อนกลับ',
            finish: 'เสร็จสิ้น',
            completionTitle: 'ยินดีต้อนรับสู่ RynoOS',
            completionGreeting: 'ยินดีต้อนรับ, {name}',
            completionSubtitle: 'ทุกอย่างพร้อมแล้ว เริ่มสำรวจ RynoOS ของคุณได้เลย',
            enterDesktop: 'ดำเนินการต่อ',
            preloadRunning: 'กำลังเตรียมแพ็กเกจออฟไลน์ในพื้นหลัง...',
            preloadDone: 'เตรียมแพ็กเกจออฟไลน์เสร็จแล้ว',
            preloadFail: 'ทรัพยากรบางอย่างยังไม่ได้แคช จะโหลดตามความต้องการในภายหลัง',
            previewSearch: 'พิมพ์ที่นี่เพื่อค้นหา',
            previewPinned: 'ปักหมุดแล้ว',
            previewAllApps: 'แอปทั้งหมด',
            previewAppFiles: 'ตัวจัดการไฟล์',
            previewAppSettings: 'การตั้งค่า',
            previewAppCalc: 'เครื่องคิดเลข',
            previewAppNotes: 'บันทึกย่อ',
            previewAppBrowser: 'เบราว์เซอร์',
            previewAppClock: 'นาฬิกา',
            previewRecommended: 'แนะนำ',
            previewMore: 'เพิ่มเติม',
            previewPictures: 'รูปภาพ',
            previewDownloads: 'ดาวน์โหลด',
            previewLogin: 'เข้าสู่ระบบ',
            fingoWelcome: 'สวัสดี! ฉันคือ Daola คุณสามารถคุยกับฉันได้ที่นี่ก่อน',
            fingoFallback: 'ฉันจดคำถามของคุณแล้ว เรามาคุยกันต่อเมื่อเข้าสู่เดสก์ท็อป',
            fingoOobeBlocked: 'ฟีเจอร์นี้ต้องเข้าสู่ระบบก่อนนะ~',

            childPageTitle: 'คุณเป็นผู้เยาว์หรือไม่?',
            childPageSubtitle: 'ขั้นตอนนี้ใช้ตัดสินใจว่าจะเปิด "โหมดเด็ก" หรือไม่ หากเลือก "ใช่ ฉันเป็นผู้เยาว์" จะเข้าสู่การตั้งค่าที่ผู้ปกครองต้องยืนยันตัวตนและตั้งรหัสผ่านสำหรับเวลาหน้าจอและฟังก์ชันที่จำกัด หากเลือก "ไม่" จะใช้งานแบบปกติโดยไม่ต้องมีผู้ปกครอง',
            childAskTitle: 'กรุณาเลือก',
            childNoTitle: 'ไม่ ฉันไม่ใช่ผู้เยาว์',
            childYesTitle: 'ใช่ ฉันเป็นผู้เยาว์',
            childPrivacyNoteTitle: 'ประกาศความเป็นส่วนตัว',
            childPrivacyNote: 'โหมดเด็ก RynoOS: บัญชีผู้ปกครอง รหัสผ่านแฮช และการตั้งค่าเวลาหน้าจอทั้งหมดจะถูกเก็บไว้ในเครื่องนี้เท่านั้น ไม่มีการอัปโหลดไปยังเซิร์ฟเวอร์ใด ๆ ไม่มีการเก็บข้อมูลส่วนบุคคล เช่น ชื่อหรือวันเกิด คุณสมบัตินี้เปิดใช้งานโดยผู้ปกครองโดยสมัครใจ และผู้ปกครองเป็นผู้รับผิดชอบในการเก็บรหัสผ่าน',
            parentPageTitle: 'มีผู้ปกครองอยู่ใกล้ ๆ หรือไม่?',
            parentPageSubtitle: 'โหมดเด็กสามารถตั้งค่าได้ต่อเมื่อมีผู้ปกครองอยู่เพื่อยืนยันเท่านั้น',
            parentAskTitle: 'กรุณาเลือก',
            parentNoTitle: 'ไม่ ผู้ปกครองไม่อยู่',
            parentYesTitle: 'ใช่ ผู้ปกครองอยู่ใกล้ ๆ',
            parentSetupPageTitle: 'ตั้งรหัสผ่านเวลาหน้าจอ',
            parentSetupPageSubtitle: 'ผู้ปกครองตั้งรหัสผ่านเพื่ออนุมัติการใช้งานที่จำกัดของเด็ก',
            parentPasswordTitle: 'รหัสผ่านผู้ปกครอง',
            parentPasswordConfirmTitle: 'ยืนยันรหัสผ่าน',
            parentPasswordPlaceholder: 'กรอกรหัสผ่าน 4-10 ตัวอักษร',
            parentPasswordMismatch: 'รหัสผ่านทั้งสองไม่ตรงกัน',
            parentPasswordTooShort: 'รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร',
            parentSetupDone: 'เปิดใช้โหมดเด็กแล้ว',
            parentPrivacyTitle: 'คำประกาศความเป็นส่วนตัว',
            parentPrivacyText: 'โหมดเด็ก RynoOS: บัญชีผู้ปกครอง รหัสผ่านแฮช และการตั้งค่าเวลาหน้าจอทั้งหมดจะถูกเก็บไว้ในเครื่องนี้เท่านั้น ไม่มีการอัปโหลดไปยังเซิร์ฟเวอร์ใด ๆ ไม่มีการเก็บข้อมูลส่วนบุคคล เช่น ชื่อหรือวันเกิด คุณสมบัตินี้เปิดใช้งานโดยผู้ปกครองโดยสมัครใจ และผู้ปกครองเป็นผู้รับผิดชอบในการเก็บรหัสผ่าน',
            childNeedParent: 'ต้องมีผู้ปกครองอยู่ใกล้ ๆ เพื่อดำเนินการต่อ',
            childWaitParent: 'โปรดรอให้ผู้ปกครองอยู่ใกล้ ๆ ก่อนดำเนินการต่อ',
            childPowerOffTitle: 'กำลังปิดเครื่อง',
            childPowerOffStatus: 'อุปกรณ์กำลังจะปิด กรุณาให้ผู้ปกครองเปิดเครื่องอีกครั้งเพื่อตั้งค่าต่อ',
            childBackToLang: 'กลับไปเลือกภาษา',
            childBackToAsk: 'กลับไปขั้นตอนก่อนหน้า',
            importPageTitle: 'นำเข้าข้อมูล',
            importPageSubtitle: 'กู้คืนข้อมูลจากการสำรอง RynoOS ก่อนหน้า',
            importAskTitle: 'นำเข้าข้อมูลหรือไม่?',
            importDesc: 'หากคุณเคยส่งออกไฟล์ .rfl สามารถกู้คืนชื่อผู้ใช้และข้อมูลเวอร์ชันได้ที่นี่ เลือก "ไม่" เพื่อดำเนินการต่อ',
            importYes: 'ใช่ นำเข้าข้อมูล',
            importNo: 'ไม่ ข้าม',
            importPick: 'เลือกไฟล์ .rfl',
            importWelcomeTpl: 'ยินดีต้อนรับ {name}!',
            importVersionDiff: 'ระบบอัปเดตไป {delta} เวอร์ชันตั้งแต่ส่งออกครั้งล่าสุด',
            importInvalid: 'นี่ไม่ใช่ไฟล์ .rfl ที่ถูกต้อง',
        },
        ja: {
            languageTitle: '言語 & Language',
            languageSubtitle: 'RynoOS の表示言語を選択してください。',
            langZhTitle: '中国語',
            langZhDesc: '簡体字中国語 UI',
            langEnTitle: 'English',
            langEnDesc: 'For English users',
            themePageTitle: 'テーマ',
            themePageSubtitle: 'RynoOS をあなたらしく。',
            themeTitle: 'カラーモード',
            themeLight: 'ライト',
            themeDark: 'ダーク',
            wallpaperTitle: 'デスクトップの壁紙',
            wallpaperUpload: 'アップロード',
            wallpaperLoading: 'Bing の壁紙を取得中...',
            wallpaperReady: 'Bing の壁紙の準備ができました。',
            wallpaperError: 'Bing の壁紙を取得できません。再試行するか続行してください。',
            windowBlurTitle: 'グローバルウィンドウのぼかし',
            windowBlurDesc: '壁紙を Fluent ウィンドウに透けて表示します。',
            autoFullscreenTitle: '起動時に自動全画面',
            autoFullscreenDesc: '起動後に没入型フルスクリーンに自動的に入ります。',
            accentPageTitle: 'アクセントカラー',
            accentPageSubtitle: 'ボタン、フォーカス、ハイライトに使用する色を選択します。',
            accentCurrentTitle: '現在の色',
            customColorTitle: 'カスタムカラー',
            customColorDesc: 'カラーピッカーから任意の色を選択します。',
            fingoPageTitle: 'Daola AI',
            fingoPageSubtitle: 'Daola の動作方法を選択、または左側で一時的にチャットできます。',
            fingoModeTitle: '会話モード',
            fingoModeLocal: 'デフォルトのローカルモード',
            fingoModeCustom: 'カスタム API モード',
            fingoInputPlaceholder: 'Ask me anything...',
            passwordPageTitle: 'パスワード設定',
            passwordPageSubtitle: 'ロック画面のログインに 4〜10 桁の PIN を入力します。',
            pinTitle: 'PIN',
            pinPlaceholder: '空欄の場合は現在の PIN を維持',
            next: '次へ',
            back: '戻る',
            finish: 'セットアップ完了',
            completionTitle: 'RynoOS へようこそ',
            completionGreeting: 'ようこそ、{name} さん',
            completionSubtitle: '準備ができました。RynoOS を使い始めてみましょう。',
            enterDesktop: '続ける',
            preloadRunning: 'バックグラウンドでオフラインリソースを準備中...',
            preloadDone: 'オフラインリソースの準備が完了しました。',
            preloadFail: '一部のリソースはまだキャッシュされていません。必要に応じて読み込まれます。',
            previewSearch: 'ここに入力して検索',
            previewPinned: 'ピン留め',
            previewAllApps: 'すべてのアプリ',
            previewAppFiles: 'ファイルマネージャー',
            previewAppSettings: '設定',
            previewAppCalc: '電卓',
            previewAppNotes: 'メモ',
            previewAppBrowser: 'ブラウザ',
            previewAppClock: '時計',
            previewRecommended: 'おすすめ',
            previewMore: 'その他',
            previewPictures: 'ピクチャ',
            previewDownloads: 'ダウンロード',
            previewLogin: 'サインイン',
            fingoWelcome: 'こんにちは！私は Daola です。まずここで自由に話しかけてください。',
            fingoFallback: '質問はメモしておきました。デスクトップに入ってから続けましょう。',
            fingoOobeBlocked: 'この機能はシステムに入ってから使用できますよ〜',

            childPageTitle: 'あなたは未成年ですか？',
            childPageSubtitle: 'この手順は「キッズモード」を有効にするかどうかを決めるものです。「はい、私は未成年です」を選ぶと、保護者が立ち会ってスクリーンタイム上限と制限機能のパスワードを設定する流れに進みます。「いいえ」を選ぶと通常モードで使用し、保護者の関与は不要です。',
            childAskTitle: '選択してください',
            childNoTitle: 'いいえ、未成年ではありません',
            childYesTitle: 'はい、未成年です',
            childPrivacyNoteTitle: 'プライバシー通知',
            childPrivacyNote: 'RynoOS キッズモード：保護者アカウント、パスワードのハッシュ、スクリーンタイム設定はすべてこの端末にのみ保存され、サーバーにアップロードされることはありません。氏名・生年月日などの個人情報は収集しません。この機能は保護者が任意で有効にするものであり、パスワードの管理責任は保護者にあります。',
            parentPageTitle: '保護者はそばにいますか？',
            parentPageSubtitle: 'キッズモードは保護者がそばにいて確認してからのみ設定を続けられます。',
            parentAskTitle: '選択してください',
            parentNoTitle: 'いいえ、保護者は不在です',
            parentYesTitle: 'はい、保護者がそばにいます',
            parentSetupPageTitle: 'スクリーンタイムパスワードの設定',
            parentSetupPageSubtitle: '保護者がパスワードを設定し、子どもの制限された操作の承認に使用します。',
            parentPasswordTitle: '保護者パスワード',
            parentPasswordConfirmTitle: 'パスワードの確認',
            parentPasswordPlaceholder: '4〜10 文字のパスワードを入力',
            parentPasswordMismatch: '2 つのパスワードが一致しません',
            parentPasswordTooShort: 'パスワードは 4 文字以上必要です',
            parentSetupDone: 'キッズモードを有効にしました',
            parentPrivacyTitle: 'プライバシーに関する声明',
            parentPrivacyText: 'RynoOS キッズモード：保護者アカウント、パスワードのハッシュ、スクリーンタイム設定はすべてこの端末にのみ保存され、サーバーにアップロードされることはありません。氏名・生年月日などの個人情報は収集しません。この機能は保護者が任意で有効にするものであり、パスワードの管理責任は保護者にあります。',
            childNeedParent: '続行するには保護者がそばにいる必要があります。',
            childWaitParent: '保護者がそばにいるまでお待ちください。',
            childPowerOffTitle: 'シャットダウン中',
            childPowerOffStatus: 'デバイスはまもなくシャットダウンします。保護者に電源を入れ直してもらい、設定を続けてください。',
            childBackToLang: '言語選択に戻る',
            childBackToAsk: '前の手順に戻る',
            importPageTitle: 'データのインポート',
            importPageSubtitle: '以前の RynoOS バックアップからデータを復元します。',
            importAskTitle: 'データをインポートしますか？',
            importDesc: '以前 .rfl ファイルをエクスポートしたことがあれば、ここでユーザー名とバージョン情報を復元できます。「いいえ」を選ぶと通常どおり続行します。',
            importYes: 'はい、インポートする',
            importNo: 'いいえ、スキップ',
            importPick: '.rfl ファイルを選択',
            importWelcomeTpl: 'ようこそ、{name} さん！',
            importVersionDiff: '前回のエクスポート以降、システムが {delta} バージョン更新されました。',
            importInvalid: '有効な .rfl ファイルではありません。',
        },
        ms: {
            languageTitle: 'Bahasa & Language',
            languageSubtitle: 'Pilih bahasa paparan untuk RynoOS.',
            langZhTitle: 'Bahasa Cina',
            langZhDesc: 'Antara muka Bahasa Cina Ringkas',
            langEnTitle: 'English',
            langEnDesc: 'Untuk pengguna bahasa Inggeris',

            themePageTitle: 'Tema',
            themePageSubtitle: 'Jadikan RynoOS terasa milik anda.',
            themeTitle: 'Mod warna',
            themeLight: 'Cerah',
            themeDark: 'Gelap',
            wallpaperTitle: 'Kertas dinding desktop',
            wallpaperUpload: 'Muat naik',
            wallpaperLoading: 'Mendapatkan kertas dinding Bing...',
            wallpaperReady: 'Kertas dinding Bing sedia.',
            wallpaperError: 'Kertas dinding Bing tidak tersedia. Cuba lagi atau teruskan persediaan.',
            windowBlurTitle: 'Kabur tetingkap global',
            windowBlurDesc: 'Biarkan kertas dinding kelihatan melalui tetingkap Fluent.',
            autoFullscreenTitle: 'Skrin Penuh Web Automatik Semasa But',
            autoFullscreenDesc: 'Masuk skrin penuh imersif secara automatik selepas permulaan.',

            accentPageTitle: 'Warna aksen',
            accentPageSubtitle: 'Pilih warna yang digunakan untuk butang, fokus dan sorotan.',
            accentCurrentTitle: 'Warna semasa',
            customColorTitle: 'Warna tersuai',
            customColorDesc: 'Pilih sebarang warna dari pemilih warna.',

            fingoPageTitle: 'Mod Daola AI',
            fingoPageSubtitle: 'Pilih cara Daola berfungsi, atau cuba sembang sementara di sebelah kiri.',
            fingoModeTitle: 'Mod Perbualan',
            fingoModeLocal: 'Mod tempatan lalai',
            fingoModeCustom: 'Mod API tersuai',
            fingoInputPlaceholder: 'Ask me anything...',

            passwordPageTitle: 'Tetapkan Kata Laluan',
            passwordPageSubtitle: 'Masukkan PIN 4-10 digit untuk log masuk skrin kunci.',
            pinTitle: 'PIN',
            pinPlaceholder: 'Biar kosong untuk kekalkan PIN semasa',

            next: 'Seterusnya',
            back: 'Undur',
            finish: 'Selesaikan persediaan',
            completionTitle: 'Selamat datang ke RynoOS',
            completionGreeting: 'Selamat datang, {name}',
            completionSubtitle: 'Semuanya sedia. Mula terokai RynoOS anda.',
            enterDesktop: 'Teruskan',

            preloadRunning: 'Menyediakan pakej sumber luar talian di latar belakang...',
            preloadDone: 'Pakej sumber luar talian sedia.',
            preloadFail: 'Sesetengah aset belum dicache dan akan dimuatkan mengikut keperluan.',

            previewSearch: 'Taip di sini untuk carian',
            previewPinned: 'Disemat',
            previewAllApps: 'Semua aplikasi',
            previewAppFiles: 'Pengurus Fail',
            previewAppSettings: 'Tetapan',
            previewAppCalc: 'Kalkulator',
            previewAppNotes: 'Nota Pantas',
            previewAppBrowser: 'Pelayar',
            previewAppClock: 'Jam',
            previewRecommended: 'Disyorkan',
            previewMore: 'Lagi',
            previewPictures: 'Gambar',
            previewDownloads: 'Muat turun',
            previewLogin: 'Log masuk',

            fingoWelcome: 'Hai, saya Daola. Anda boleh berbual dengan saya di sini dahulu.',
            fingoFallback: 'Saya sudah catat. Kita boleh sambung selepas masuk desktop.',
            fingoOobeBlocked: 'Ciri ini memerlukan anda masuk ke sistem dahulu.',

            childPageTitle: 'Adakah anda masih bawah umur?',
            childPageSubtitle: 'Langkah ini menentukan sama ada Mod Kanak-kanak diaktifkan. Memilih "Ya, saya masih bawah umur" membawa ke persediaan yang diselia penjaga untuk had masa skrin dan kata laluan ciri terhad; memilih "Tidak" menggunakan mod biasa tanpa penglibatan penjaga.',
            childAskTitle: 'Sila pilih',
            childNoTitle: 'Tidak, saya bukan bawah umur',
            childYesTitle: 'Ya, saya masih bawah umur',
            childPrivacyNoteTitle: 'Notis Privasi',
            childPrivacyNote: 'Mod Kanak-kanak RynoOS: semua akaun ibu bapa, cincang kata laluan dan tetapan masa skrin disimpan hanya pada peranti ini dan tidak pernah dimuat naik ke mana-mana pelayan. Tiada maklumat peribadi seperti nama atau tarikh lahir dikumpul. Ciri ini diaktifkan secara sukarela oleh penjaga, dan penjaga bertanggungjawab menjaga kata laluan dengan selamat.',
            parentPageTitle: 'Adakah ibu bapa atau penjaga hadir?',
            parentPageSubtitle: 'Mod Kanak-kanak hanya boleh dipersedia dengan ibu bapa atau penjaga hadir untuk mengesahkan.',
            parentAskTitle: 'Sila pilih',
            parentNoTitle: 'Tidak, ibu bapa tidak di sini',
            parentYesTitle: 'Ya, ibu bapa di sini',
            parentSetupPageTitle: 'Tetapkan Kata Laluan Masa Skrin',
            parentSetupPageSubtitle: 'Ibu bapa menetapkan kata laluan untuk meluluskan tindakan terhad bagi anak.',
            parentPasswordTitle: 'Kata laluan ibu bapa',
            parentPasswordConfirmTitle: 'Sahkan kata laluan',
            parentPasswordPlaceholder: 'Masukkan kata laluan 4-10 aksara',
            parentPasswordMismatch: 'Kedua-dua kata laluan tidak sepadan',
            parentPasswordTooShort: 'Kata laluan mesti sekurang-kurangnya 4 aksara',
            parentSetupDone: 'Mod Kanak-kanak diaktifkan',
            parentPrivacyTitle: 'Pernyataan Privasi',
            parentPrivacyText: 'Mod Kanak-kanak RynoOS: semua akaun ibu bapa, cincang kata laluan dan tetapan masa skrin disimpan hanya pada peranti ini dan tidak pernah dimuat naik ke mana-mana pelayan. Tiada maklumat peribadi seperti nama atau tarikh lahir dikumpul. Ciri ini diaktifkan secara sukarela oleh penjaga, dan penjaga bertanggungjawab menjaga kata laluan dengan selamat.',
            childNeedParent: 'Ibu bapa atau penjaga mesti hadir untuk meneruskan.',
            childWaitParent: 'Sila tunggu sehingga ibu bapa atau penjaga hadir sebelum meneruskan.',
            childPowerOffTitle: 'Sedang dimatikan',
            childPowerOffStatus: 'Peranti akan dimatikan. Sila minta ibu bapa menghidupkannya semula untuk meneruskan persediaan.',
            childBackToLang: 'Kembali ke pemilihan bahasa',
            childBackToAsk: 'Kembali ke langkah sebelumnya',
            importPageTitle: 'Import data',
            importPageSubtitle: 'Pulihkan data anda daripada sandaran RynoOS sebelum ini.',
            importAskTitle: 'Import data?',
            importDesc: 'Jika anda pernah mengeksport fail .rfl, anda boleh memulihkan nama pengguna dan maklumat versi di sini. Pilih "Tidak" untuk teruskan seperti biasa.',
            importYes: 'Ya, import data',
            importNo: 'Tidak, langkau',
            importPick: 'Pilih fail .rfl',
            importWelcomeTpl: 'Selamat datang, {name}!',
            importVersionDiff: 'Sistem telah dikemas kini sebanyak {delta} versi sejak eksport terakhir.',
            importInvalid: 'Ini bukan fail .rfl yang sah.',
        }
    },

    init() {
        this.element = document.getElementById('oobe-screen');
        if (!this.element) return;

        this.backgroundElement = document.getElementById('oobe-background');

        this.steps = Array.from(this.element.querySelectorAll('.oobe-step'));
        this.systemPreviewHosts = [
            document.getElementById('oobe-theme-preview-host'),
            document.getElementById('oobe-accent-preview-host')
        ].filter(Boolean);
        this.themeControlEl = document.getElementById('oobe-theme-control');
        this.windowBlurToggleEl = document.getElementById('oobe-window-blur-toggle');
        this.autoFullscreenToggleEl = document.getElementById('oobe-auto-fullscreen-toggle');

        this.fingoMessagesEl = document.getElementById('oobe-fingo-messages');
        this.fingoInputEl = document.getElementById('oobe-fingo-input');
        this.fingoHistoryEl = document.getElementById('oobe-fingo-history');
        this.fingoPreviewContentEl = document.getElementById('oobe-live-fingo-content');
        this.fingoSettingsHostEl = document.getElementById('oobe-fingo-settings-scroll-host');
        this.userSettingsHostEl = document.getElementById('oobe-user-settings-scroll-host');
        this.userSettingsBodyEl = document.getElementById('oobe-user-settings-body');
        this._initUserSettingsPanel();
        this.userNameInputEl = document.getElementById('oobe-user-name-input');
        this.userEmailInputEl = document.getElementById('oobe-user-email-input');
        this.userInlineStatusEl = document.getElementById('oobe-user-inline-status');
        this.userAvatarGridEl = document.getElementById('oobe-user-avatar-grid');
        this.userAvatarUploadBtnEl = document.getElementById('oobe-user-upload-avatar');
        this.userAvatarResetBtnEl = document.getElementById('oobe-user-default-avatar');
        this.userAvatarFileInputEl = document.getElementById('oobe-user-avatar-file');

        /* Welcome elements */
        this.welcomeLogoEl = document.getElementById('oobe-welcome-logo');
        this.welcomeBrandEl = document.getElementById('oobe-welcome-brand');
        this.welcomeBrandTextEl = document.getElementById('oobe-welcome-brand-text');
        this.welcomeTextEl = document.getElementById('oobe-welcome-text');
        this.welcomeCopyEl = this.welcomeTextEl?.closest('.oobe-welcome-copy') || null;
        this.welcomeNextEl = document.getElementById('oobe-welcome-continue');

        this._initThemeControls();
        this._initAccentPalette();
        this._initFingoSettingsPanel();
        if (!this.oobeFingoApiListenerBound && State && typeof State.on === 'function') {
            this.oobeFingoApiListenerBound = true;
            State.on('fingoApiKeyReady', () => this._renderFingoSettingsPanel());
        }

        this._bindEvents();
        this._bindTiltEffect();
        this._initDynamicWallpaperPreviews();
        this._refreshTexts();
        this._setStep(0, true);
        this.hide();
    },

    shouldShowOnFirstLaunch() {
        try {
            return !localStorage.getItem(this.STORAGE_KEY);
        } catch (_) {
            return true;
        }
    },

    show(options = {}) {
        if (!this.element) return;

        this.element.classList.remove('hidden');
        this.element.style.opacity = '1';

        this._resetFlow();
        this._syncBackgroundWithDesktopWallpaper();
        this._syncDesktopPreviewState();
        this._startPreloadInBackground();

        this._refreshTexts();
        this._setStep(0, true);
        requestAnimationFrame(() => {
            this._initSystemPreviews();
            this._syncDesktopPreviewState();
        });
        if (options && options.bootLogoEl) {
            this._startWelcomeAnimationFromBootLogo(options.bootLogoEl);
        } else {
            this._startWelcomeAnimation();
        }
    },

    hide() {
        if (!this.element) return;

        this._resetCompletionScene();
        this._stopWelcomeAnimation();
        this._resetTiltEffect();
        if (this.welcomeLogoEl) {
            this.welcomeLogoEl.classList.remove('oobe-logo-bridged');
        }
        this.element.classList.add('hidden');
        document.body.classList.remove('oobe-dark-dialog-mode');
    },

    completeAndEnterLock() {
        this.completeAndEnterDesktop();
    },

    _detectBrowserLanguage() {
        const browserLanguage = String(
            (Array.isArray(navigator.languages) && navigator.languages[0])
            || navigator.language
            || ''
        ).toLowerCase();
        return browserLanguage === 'zh' || browserLanguage.startsWith('zh-') ? 'zh' : 'en';
    },

    completeAndEnterDesktop() {
        if (this.finishing || !this.element) return;
        this.finishing = true;

        const continueToDesktop = async () => {
            const selectedWallpaperPreview = typeof WallpaperStore !== 'undefined' && WallpaperStore.isReference(this.selectedWallpaper)
                ? State.getResolvedWallpaper('desktop')
                : this.selectedWallpaper;
            await this._ensureWallpaperHighResolution(selectedWallpaperPreview);
            await this._applySelections();
            // OOBE may have entered browser fullscreen after Widgets initialized.
            // Build the starter desktop against the real grid visible at this moment.
            if (typeof Widgets !== 'undefined' && typeof Widgets.initializeDefaultDesktopLayoutForViewport === 'function') {
                Widgets.initializeDefaultDesktopLayoutForViewport();
            }
            this._markCompleted();
            if (State && typeof State.updateSession === 'function') {
                State.updateSession({
                    isLoggedIn: true,
                    lastLogin: new Date().toISOString(),
                    loginAttempts: 0
                });
            }
            this._showCompletionScene();
        };

        if (!this._shouldWarnDefaultPinBeforeFinish()) {
            continueToDesktop().catch(() => {
                this.finishing = false;
            });
            return;
        }

        this._showDefaultPinWarningDialog().then((confirmed) => {
            if (!confirmed) {
                this.finishing = false;
                return;
            }
            continueToDesktop().catch(() => {
                this.finishing = false;
            });
        }).catch(() => {
            this.finishing = false;
        });
    },

    _shouldWarnDefaultPinBeforeFinish() {
        const pinInput = document.getElementById('oobe-pin-input');
        const inputPin = pinInput ? String(pinInput.value || '').trim() : '';
        const currentPin = String(State?.settings?.pin || '1234').trim() || '1234';
        const hasValidNewPin = inputPin.length >= 4 && inputPin.length <= 10;
        const effectivePin = hasValidNewPin ? inputPin : currentPin;
        const pinChanged = hasValidNewPin && inputPin !== currentPin;

        return !pinChanged && effectivePin === '1234';
    },

    _showDefaultPinWarningDialog() {
        return new Promise((resolve) => {
            if (typeof FluentUI === 'undefined' || !FluentUI || typeof FluentUI.Dialog !== 'function') {
                resolve(true);
                return;
            }

            const isZh = this._isZh();
            const confirmBase = isZh ? this._tw('确定') : 'OK';
            const title = isZh ? this._tw('默认密码提示') : 'Default Password Notice';
            const content = isZh
                ? this._tw('你还没有修改锁屏密码。默认锁屏密码为 1234。')
                : 'You have not changed the lock screen password. The default lock screen password is 1234.';

            let seconds = 3;
            let timer = null;
            const dialogRef = FluentUI.Dialog({
                type: 'warning',
                title,
                content,
                closeOnOverlay: false,
                buttons: [
                    { text: `${confirmBase} (${seconds}s)`, variant: 'primary', value: 'confirm' }
                ],
                onClose: (result) => {
                    if (timer) clearInterval(timer);
                    resolve(result === 'confirm');
                }
            });

            const confirmBtn = dialogRef?.dialog?.querySelector('.fluent-dialog-footer .fluent-btn');
            if (!confirmBtn) return;

            const setConfirmText = (sec) => {
                const textEl = confirmBtn.querySelector('.fluent-btn-text');
                const text = sec > 0 ? `${confirmBase} (${sec}s)` : confirmBase;
                if (textEl) {
                    textEl.textContent = text;
                } else {
                    confirmBtn.textContent = text;
                }
            };

            confirmBtn.disabled = true;
            setConfirmText(seconds);
            timer = setInterval(() => {
                seconds -= 1;
                if (seconds <= 0) {
                    clearInterval(timer);
                    timer = null;
                    confirmBtn.disabled = false;
                    setConfirmText(0);
                    return;
                }
                setConfirmText(seconds);
            }, 1000);
        });
    },

    _enterDesktopTransition() {
        const desktopEl = document.getElementById('desktop-screen');
        if (desktopEl) {
            Desktop.show();
            desktopEl.classList.remove('hidden');
            desktopEl.classList.remove('oobe-desktop-entering');
            void desktopEl.offsetWidth;
            desktopEl.classList.add('oobe-desktop-entering');
        }

        this.element.classList.remove('oobe-leaving');
        void this.element.offsetWidth;
        this.element.classList.add('oobe-leaving');

        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        setTimeout(() => {
            this.element.classList.remove('oobe-leaving');
            desktopEl?.classList.remove('oobe-desktop-entering');
            if (State && typeof State.setView === 'function') {
                State.setView('desktop');
            } else {
                this.hide();
            }
            this.finishing = false;
            this._openTipsAfterFirstRun();
            // OOBE 选择了打开 RynoOS for Car：进入桌面后自动进入车机端（BETA）
            try {
                if (State.settings.carModeLaunchOnDesktop === true && typeof CarMode !== 'undefined') {
                    State.updateSettings({ carModeLaunchOnDesktop: false });
                    setTimeout(() => CarMode.enter(), 600);
                }
            } catch (_) {}
        }, reducedMotion ? 80 : 1040);
    },

    _showCompletionScene() {
        if (!this.element || this.completionShown) return;
        this.completionShown = true;
        this._resetTiltEffect();
        this._refreshTexts();
        this._syncCompletionAvatar();
        this._buildCompletionParticles();
        this.element.classList.add('oobe-completing');

        const completion = document.getElementById('oobe-completion');
        if (completion) completion.setAttribute('aria-hidden', 'false');

        const revealDelay = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 30 : 760;
        this.completionTimer = setTimeout(() => {
            this.element?.classList.add('oobe-completion-visible');
            this._startCompletionParticleBurst();
            this.completionTimer = null;
        }, revealDelay);
    },

    // 「欢迎使用」页面：使用用户在 OOBE 中设置的头像
    _syncCompletionAvatar() {
        const avatarEl = document.getElementById('oobe-completion-avatar');
        if (!avatarEl) return;
        const fallback = 'Theme/Profile_img/UserAva.jpg';
        const avatar = String(this.selectedUserAvatar || State?.settings?.userAvatar || fallback).trim() || fallback;
        avatarEl.onerror = () => {
            avatarEl.onerror = null;
            avatarEl.src = fallback;
        };
        avatarEl.src = avatar;
    },

    // 「欢迎使用」页面：问候语带上用户名
    _syncCompletionGreeting() {
        const subtitleEl = document.getElementById('oobe-completion-subtitle');
        if (!subtitleEl) return;
        const d = this._dict();
        const name = String(this.selectedUserName || State?.settings?.userName || '').trim() || 'Owner';
        const template = String(d.completionGreeting || '');
        if (template.includes('{name}')) {
            subtitleEl.textContent = template.replace('{name}', name);
        } else {
            subtitleEl.textContent = String(d.completionSubtitle || '');
        }
    },

    _buildCompletionParticles() {
        this._stopCompletionParticles();
        const canvas = document.getElementById('oobe-completion-particles');
        const context = canvas?.getContext?.('2d');
        if (!canvas || !context) return;

        this.completionParticleCanvas = canvas;
        this.completionParticleContext = context;
        const resize = () => {
            const oldWidth = Number(canvas.dataset.cssWidth) || window.innerWidth;
            const oldHeight = Number(canvas.dataset.cssHeight) || window.innerHeight;
            const width = Math.max(1, window.innerWidth);
            const height = Math.max(1, window.innerHeight);
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            canvas.dataset.cssWidth = String(width);
            canvas.dataset.cssHeight = String(height);
            context.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (this.completionParticles.length && oldWidth && oldHeight) {
                const scaleX = width / oldWidth;
                const scaleY = height / oldHeight;
                this.completionParticles.forEach((particle) => {
                    particle.x *= scaleX;
                    particle.y *= scaleY;
                    particle.originX = width / 2;
                    particle.originY = height / 2;
                });
            }
        };
        this.completionParticleResizeHandler = resize;
        window.addEventListener('resize', resize);
        resize();

        const width = Number(canvas.dataset.cssWidth);
        const height = Number(canvas.dataset.cssHeight);
        const centerX = width / 2;
        const centerY = height / 2;
        const compact = width <= 520;
        const burstCount = compact
            ? 130
            : Math.min(300, Math.max(235, Math.round((width * height) / 5000)));
        const ambientCount = compact
            ? 250
            : Math.min(620, Math.max(500, Math.round((width * height) / 4000)));
        const count = burstCount + ambientCount;

        this.completionParticles = Array.from({ length: count }, (_, index) => {
            const ambient = index >= burstCount;
            const angle = Math.random() * Math.PI * 2;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const xLimit = cos > 0 ? (width - centerX - 8) / cos : cos < 0 ? (8 - centerX) / cos : Infinity;
            const yLimit = sin > 0 ? (height - centerY - 8) / sin : sin < 0 ? (8 - centerY) / sin : Infinity;
            const edgeDistance = Math.min(xLimit, yLimit);
            const distance = edgeDistance * (0.25 + Math.pow(Math.random(), 0.52) * 0.72);
            const damping = 0.966 + Math.random() * 0.012;
            const speed = distance * (1 - damping) * (1.2 + Math.random() * 0.18);
            return {
                x: ambient ? 8 + Math.random() * Math.max(1, width - 16) : centerX,
                y: ambient ? 8 + Math.random() * Math.max(1, height - 16) : centerY,
                originX: centerX,
                originY: centerY,
                vx: ambient ? 0 : cos * speed,
                vy: ambient ? 0 : sin * speed,
                damping,
                angle: angle + (Math.random() - 0.5) * 0.5,
                spin: ambient ? 0 : (Math.random() - 0.5) * 0.34,
                size: ambient ? 1 + Math.random() * 2.5 : 1.4 + Math.random() * 3.8,
                length: ambient ? 2 + Math.random() * 8 : 3 + Math.random() * 13,
                hue: 188 + Math.random() * 46,
                alpha: ambient ? 0.28 + Math.random() * 0.48 : 0.46 + Math.random() * 0.5,
                shape: index % 5,
                delay: ambient ? 1050 + Math.random() * 1450 : Math.random() * 150,
                ambient,
                highlight: 0
            };
        });

        const pointer = this.completionPointer;
        pointer.active = false;
        pointer.vx = 0;
        pointer.vy = 0;
        this.completionPointerMoveHandler = (event) => {
            if (!this.completionShown) return;
            const now = performance.now();
            const elapsed = Math.max(8, now - (pointer.lastTime || now));
            const nextVx = ((event.clientX - pointer.x) / elapsed) * 16.67;
            const nextVy = ((event.clientY - pointer.y) / elapsed) * 16.67;
            pointer.vx = Math.max(-34, Math.min(34, nextVx));
            pointer.vy = Math.max(-34, Math.min(34, nextVy));
            pointer.x = event.clientX;
            pointer.y = event.clientY;
            pointer.lastTime = now;
            pointer.active = true;
        };
        this.completionPointerLeaveHandler = () => {
            pointer.active = false;
            pointer.vx = 0;
            pointer.vy = 0;
        };
        window.addEventListener('pointermove', this.completionPointerMoveHandler, { passive: true });
        document.documentElement.addEventListener('pointerleave', this.completionPointerLeaveHandler);
    },

    _startCompletionParticleBurst() {
        if (!this.completionParticleCanvas || !this.completionParticleContext) return;
        this.completionParticleStartTime = performance.now();
        this.completionParticleLastFrame = 0;
        this.completionParticleRaf = requestAnimationFrame((time) => this._animateCompletionParticles(time));
    },

    _animateCompletionParticles(time) {
        const canvas = this.completionParticleCanvas;
        const context = this.completionParticleContext;
        if (!canvas || !context || !this.completionShown) return;

        const width = Number(canvas.dataset.cssWidth) || window.innerWidth;
        const height = Number(canvas.dataset.cssHeight) || window.innerHeight;
        const delta = this.completionParticleLastFrame
            ? Math.min(4.2, Math.max(0.45, (time - this.completionParticleLastFrame) / 16.67))
            : 1;
        this.completionParticleLastFrame = time;
        const burstAge = time - this.completionParticleStartTime;
        const pointer = this.completionPointer;
        const interactionRadius = Math.min(210, Math.max(145, width * 0.115));

        context.clearRect(0, 0, width, height);
        context.globalCompositeOperation = 'lighter';
        this.completionParticles.forEach((particle) => {
            const age = burstAge - particle.delay;
            if (age < 0) return;

            const damping = Math.pow(particle.damping, delta);
            particle.vx *= damping;
            particle.vy *= damping;
            particle.spin *= Math.pow(0.982, delta);

            if (pointer.active) {
                const dx = particle.x - pointer.x;
                const dy = particle.y - pointer.y;
                const distance = Math.hypot(dx, dy) || 1;
                if (distance < interactionRadius) {
                    const force = Math.pow(1 - distance / interactionRadius, 2);
                    const nx = dx / distance;
                    const ny = dy / distance;
                    const flowX = pointer.vx * 0.075;
                    const flowY = pointer.vy * 0.075;
                    particle.vx += (nx * 0.62 - ny * 0.48 + flowX) * force * delta;
                    particle.vy += (ny * 0.62 + nx * 0.48 + flowY) * force * delta;
                    particle.spin += (pointer.vx + pointer.vy) * 0.0018 * force;
                    particle.highlight = Math.max(particle.highlight, force);
                }
            }

            particle.x += particle.vx * delta;
            particle.y += particle.vy * delta;
            particle.angle += particle.spin * delta;
            particle.highlight *= Math.pow(0.91, delta);

            const margin = 5;
            if (particle.x < margin || particle.x > width - margin) {
                particle.x = Math.max(margin, Math.min(width - margin, particle.x));
                particle.vx *= -0.28;
            }
            if (particle.y < margin || particle.y > height - margin) {
                particle.y = Math.max(margin, Math.min(height - margin, particle.y));
                particle.vy *= -0.28;
            }

            const appear = Math.min(1, age / (particle.ambient ? 1050 : 150));
            const burstGlow = particle.ambient ? 0 : Math.max(0, 1 - age / 1450);
            const glow = Math.max(burstGlow * 0.76, particle.highlight);
            const lightness = 68 + glow * 24;
            const color = `hsl(${particle.hue} 100% ${lightness}%)`;
            context.save();
            context.translate(particle.x, particle.y);
            context.rotate(particle.angle);
            context.globalAlpha = particle.alpha * appear * (0.78 + glow * 0.32);
            context.fillStyle = color;
            context.strokeStyle = color;
            if (glow > 0.08) {
                context.shadowColor = color;
                context.shadowBlur = 5 + glow * 19;
            }

            if (particle.shape === 0 || particle.shape === 3) {
                context.beginPath();
                context.moveTo(-particle.length / 2, -particle.size * 0.38);
                context.lineTo(particle.length / 2, -particle.size * 0.18);
                context.lineTo(particle.length * 0.34, particle.size * 0.62);
                context.lineTo(-particle.length * 0.42, particle.size * 0.34);
                context.closePath();
                context.fill();
            } else if (particle.shape === 1) {
                context.beginPath();
                context.arc(0, 0, particle.size * 0.72, 0, Math.PI * 2);
                context.fill();
            } else if (particle.shape === 2) {
                context.rotate(Math.PI / 4);
                context.fillRect(-particle.size, -particle.size, particle.size * 2, particle.size * 2);
            } else {
                context.lineWidth = Math.max(1, particle.size * 0.45);
                context.beginPath();
                context.arc(0, 0, particle.size * 1.15, 0, Math.PI * 2);
                context.stroke();
            }
            context.restore();
        });
        context.globalCompositeOperation = 'source-over';
        pointer.vx *= 0.9;
        pointer.vy *= 0.9;
        this.completionParticleRaf = requestAnimationFrame((nextTime) => this._animateCompletionParticles(nextTime));
    },

    _stopCompletionParticles() {
        if (this.completionParticleRaf) cancelAnimationFrame(this.completionParticleRaf);
        this.completionParticleRaf = null;
        if (this.completionParticleResizeHandler) window.removeEventListener('resize', this.completionParticleResizeHandler);
        if (this.completionPointerMoveHandler) window.removeEventListener('pointermove', this.completionPointerMoveHandler);
        if (this.completionPointerLeaveHandler) document.documentElement.removeEventListener('pointerleave', this.completionPointerLeaveHandler);
        this.completionParticleResizeHandler = null;
        this.completionPointerMoveHandler = null;
        this.completionPointerLeaveHandler = null;
        this.completionParticleContext?.clearRect(
            0,
            0,
            Number(this.completionParticleCanvas?.dataset.cssWidth) || window.innerWidth,
            Number(this.completionParticleCanvas?.dataset.cssHeight) || window.innerHeight
        );
        this.completionParticles = [];
        this.completionParticleCanvas = null;
        this.completionParticleContext = null;
    },

    _resetCompletionScene() {
        if (this.completionTimer) clearTimeout(this.completionTimer);
        this.completionTimer = null;
        this._stopCompletionParticles();
        this.completionShown = false;
        this.element?.classList.remove('oobe-completing', 'oobe-completion-visible');
        const completion = document.getElementById('oobe-completion');
        if (completion) completion.setAttribute('aria-hidden', 'true');
    },

    enterDesktopFromCompletion() {
        if (!this.completionShown) return;
        const button = document.getElementById('oobe-enter-desktop');
        if (button) button.disabled = true;
        this._enterDesktopTransition();
    },

    _openTipsAfterFirstRun() {
        const welcomeKey = 'fluentos.tips_welcome_shown';
        try {
            if (localStorage.getItem(welcomeKey) === '1') return;
            const isInstalled = typeof AppShop !== 'undefined'
                && typeof AppShop.isInstalled === 'function'
                && AppShop.isInstalled('tips');
            if (!isInstalled || typeof WindowManager === 'undefined') return;
            localStorage.setItem(welcomeKey, '1');
            setTimeout(() => WindowManager.openApp('tips', { section: 'getting-started' }), 180);
        } catch (error) {
            console.warn('[OOBE] Unable to launch Tips welcome experience', error);
        }
    },

    _getUserAvatarOptions() {
        return [
            'Theme/Profile_img/UserAva.jpg',
            ...Array.from({ length: 10 }, (_, i) => `Theme/Profile_img/${i + 1}.jpg`)
        ];
    },

    _getProfileFallbacks() {
        const fallbackName = (I18n && typeof I18n.t === 'function') ? I18n.t('login.username') : 'Owner';
        const fallbackEmail = (I18n && typeof I18n.t === 'function') ? I18n.t('login.email') : 'owner@sample.com';
        return { fallbackName, fallbackEmail };
    },

    _getInitialUserProfileDraft() {
        const { fallbackName, fallbackEmail } = this._getProfileFallbacks();
        const avatars = this._getUserAvatarOptions();
        const rawAvatar = String(State?.settings?.userAvatar || '').trim();
        const isCustomAvatar = /^data:image\//i.test(rawAvatar);
        const avatar = (avatars.includes(rawAvatar) || isCustomAvatar) ? rawAvatar : avatars[0];
        const name = String(State?.settings?.userName || '').trim() || fallbackName;
        const email = String(State?.settings?.userEmail || '').trim() || fallbackEmail;
        return { name, email, avatar };
    },

    _isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
    },

    _getAvatarThumbCache() {
        if (this.avatarThumbCache) return this.avatarThumbCache;
        try {
            const raw = localStorage.getItem(this.avatarThumbStorageKey);
            const parsed = raw ? JSON.parse(raw) : {};
            this.avatarThumbCache = parsed && typeof parsed === 'object' ? parsed : {};
        } catch (_) {
            this.avatarThumbCache = {};
        }
        return this.avatarThumbCache;
    },

    _saveAvatarThumbCache() {
        try {
            localStorage.setItem(this.avatarThumbStorageKey, JSON.stringify(this.avatarThumbCache || {}));
        } catch (_) {
            // ignore storage errors
        }
    },

    _getAvatarThumbSrc(src, fallback = '') {
        const cache = this._getAvatarThumbCache();
        const preloadSrc = typeof BootScreen !== 'undefined' && typeof BootScreen.getOobeAvatarPreview === 'function'
            ? BootScreen.getOobeAvatarPreview(src)
            : src;
        return cache[src] || preloadSrc || fallback || this.avatarPlaceholderSrc;
    },

    async _buildAvatarThumb(src, size = 80) {
        return new Promise((resolve) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
                try {
                    const width = Number(img.naturalWidth) || size;
                    const height = Number(img.naturalHeight) || size;
                    const cropSize = Math.min(width, height);
                    const sx = Math.max(0, (width - cropSize) / 2);
                    const sy = Math.max(0, (height - cropSize) / 2);

                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) {
                        resolve(src);
                        return;
                    }

                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);
                    resolve(canvas.toDataURL('image/jpeg', 0.76));
                } catch (_) {
                    resolve(src);
                }
            };
            img.onerror = () => resolve(src);
            img.src = src;
        });
    },

    async _ensureAvatarThumbs(sources = []) {
        if (!Array.isArray(sources) || sources.length === 0) return;
        if (this.avatarThumbBuildPromise) return this.avatarThumbBuildPromise;

        this.avatarThumbBuildPromise = (async () => {
            const cache = this._getAvatarThumbCache();
            let changed = false;

            for (const src of sources) {
                if (!src || cache[src] || /^data:image\//i.test(src)) continue;
                if (typeof BootScreen !== 'undefined' && typeof BootScreen.getOobeAvatarPreview === 'function'
                    && BootScreen.getOobeAvatarPreview(src) !== src) continue;

                await new Promise((resolve) => {
                    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
                        window.requestIdleCallback(() => resolve(), { timeout: 120 });
                    } else {
                        setTimeout(resolve, 16);
                    }
                });

                const thumb = await this._buildAvatarThumb(src, 80);
                if (!thumb || thumb === src) continue;

                cache[src] = thumb;
                changed = true;

                if (this.element) {
                    const key = encodeURIComponent(src);
                    const imgs = this.element.querySelectorAll(`img[data-avatar-key="${key}"]`);
                    imgs.forEach((img) => {
                        img.src = thumb;
                    });

                    const selectedAvatar = String(this.selectedUserAvatar || '').trim();
                    if (selectedAvatar === src) {
                        this._syncLockPreviewProfile();
                    }
                }
            }

            if (changed) {
                this.avatarThumbCache = cache;
                this._saveAvatarThumbCache();
            }
        })().finally(() => {
            this.avatarThumbBuildPromise = null;
        });

        return this.avatarThumbBuildPromise;
    },

    _syncUserProfileDraftToInputs() {
        if (this.userNameInputEl) this.userNameInputEl.value = this.selectedUserName;
        if (this.userEmailInputEl) this.userEmailInputEl.value = this.selectedUserEmail;
    },

    _syncLockPreviewProfile() {
        const { fallbackName, fallbackEmail } = this._getProfileFallbacks();
        const avatar = String(this.selectedUserAvatar || '').trim() || 'Theme/Profile_img/UserAva.jpg';
        const previewAvatarSrc = this._getAvatarThumbSrc(avatar, avatar);
        const name = String(this.selectedUserName || '').trim() || fallbackName;
        const email = String(this.selectedUserEmail || '').trim() || fallbackEmail;

        this.element.querySelectorAll('.oobe-lock-preview-username').forEach((el) => {
            el.textContent = name;
        });
        this.element.querySelectorAll('.oobe-lock-preview-email').forEach((el) => {
            el.textContent = email;
        });
        this.element.querySelectorAll('.oobe-lock-preview-avatar').forEach((img) => {
            img.onerror = () => {
                img.onerror = null;
                img.src = 'Theme/Profile_img/UserAva.jpg';
            };
            img.src = previewAvatarSrc;
        });
    },

    _renderUserAvatarGrid() {
        if (!this.userAvatarGridEl) return;
        this.userAvatarGridEl.innerHTML = '';

        const avatars = this._getUserAvatarOptions();
        const selected = String(this.selectedUserAvatar || '').trim();
        const isCustomSelected = /^data:image\//i.test(selected) && !avatars.includes(selected);
        const sources = isCustomSelected ? [selected, ...avatars] : avatars;
        const thumbSources = avatars.slice();

        sources.forEach((avatarPath, index) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `oobe-avatar-item ${avatarPath === selected ? 'active' : ''}`;
            const thumbSrc = this._getAvatarThumbSrc(avatarPath, avatarPath);
            const avatarKey = encodeURIComponent(avatarPath);
            btn.innerHTML = `<img src="${thumbSrc}" data-avatar-key="${avatarKey}" alt="avatar-${index + 1}" loading="lazy" decoding="async">`;
            btn.addEventListener('click', () => {
                this.selectedUserAvatar = avatarPath;
                this._renderUserAvatarGrid();
                this._syncLockPreviewProfile();
            });
            this.userAvatarGridEl.appendChild(btn);
        });

        requestAnimationFrame(() => {
            this._ensureAvatarThumbs(thumbSources);
        });

        if (this.userSettingsScrollArea && typeof this.userSettingsScrollArea.refresh === 'function') {
            requestAnimationFrame(() => this.userSettingsScrollArea.refresh());
        }
    },

    _syncUserStepState() {
        const d = this._dict();
        const next4 = document.getElementById('oobe-next-5');

        const name = String(this.selectedUserName || '').trim();
        const email = String(this.selectedUserEmail || '').trim();
        let message = '';
        let valid = true;

        if (!name) {
            valid = false;
            message = d.userNameRequired;
        } else if (!this._isValidUserName(name)) {
            valid = false;
            message = d.userNameInvalidChars;
        } else if (!this._isValidEmail(email)) {
            valid = false;
            message = d.userEmailInvalid;
        }

        if (this.userInlineStatusEl) {
            this.userInlineStatusEl.textContent = message;
            this.userInlineStatusEl.classList.toggle('error', !valid);
        }

        if (next4) {
            next4.disabled = !valid;
            next4.classList.toggle('is-disabled', !valid);
        }

        return valid;
    },

    _isValidUserName(name) {
        if (!name || name.length > 40) return false;
        return /^[\p{L}\p{N} _.\-]+$/u.test(name);
    },

    _captchaShapeSvg(type, color, size) {
        const s = Number(size) || 40;
        switch (type) {
            case 'triangle':
                return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,6 96,96 4,96" fill="${color}"/></svg>`;
            case 'circle':
                return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="${color}"/></svg>`;
            case 'square':
                return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="88" height="88" fill="${color}"/></svg>`;
            case 'diamond':
                return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,6 96,50 50,94 4,50" fill="${color}"/></svg>`;
            case 'pentagon':
                return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,4 97,37 79,92 21,92 3,37" fill="${color}"/></svg>`;
            case 'star':
                return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 L61 38 L97 38 L67 59 L77 94 L50 73 L23 94 L33 59 L3 38 L39 38 Z" fill="${color}"/></svg>`;
            case 'heart':
                return `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 88 C18 64 6 46 6 28 C6 12 20 4 34 4 C42 4 48 8 50 14 C52 8 58 4 66 4 C80 4 94 12 94 28 C94 46 82 64 50 88 Z" fill="${color}"/></svg>`;
            default:
                return '';
        }
    },

    _generateCaptchaShapes() {
        const palette = ['#d13438', '#c239b3', '#6750a4', '#107c10', '#ca5010', '#876b00', '#038387', '#6b69d6'];
        const others = ['circle', 'square', 'diamond', 'pentagon', 'star', 'heart'];
        const picked = [];
        const pool = others.slice();
        while (picked.length < 4 && pool.length) {
            const idx = Math.floor(Math.random() * pool.length);
            picked.push(pool.splice(idx, 1)[0]);
        }
        const shapes = [{ type: 'triangle', size: 26 }];
        picked.forEach((type) => {
            shapes.push({ type, size: 38 + Math.floor(Math.random() * 27) });
        });
        shapes.forEach((s) => { s.color = palette[Math.floor(Math.random() * palette.length)]; });
        for (let i = shapes.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shapes[i], shapes[j]] = [shapes[j], shapes[i]];
        }
        return shapes;
    },

    _openCaptchaModal(onSuccess) {
        const d = this._dict();
        this.captchaWrongCount = 0;
        this.captchaSkipShown = false;
        this.captchaResolve = onSuccess;

        if (this.captchaModalEl) this.captchaModalEl.remove();

        const overlay = document.createElement('div');
        overlay.className = 'oobe-captcha-overlay';
        overlay.innerHTML = `
            <div class="oobe-captcha-card" role="dialog" aria-modal="true" aria-labelledby="oobe-captcha-title">
                <h2 class="oobe-captcha-title" id="oobe-captcha-title">${d.captchaTitle}</h2>
                <p class="oobe-captcha-subtitle">${d.captchaSubtitle}</p>
                <div class="oobe-captcha-shapes"></div>
                <div class="oobe-captcha-error" aria-live="polite"></div>
                <div class="oobe-captcha-toolbar">
                    <button class="oobe-captcha-btn refresh" type="button">${d.captchaRefresh}</button>
                    <button class="oobe-captcha-btn skip hidden" type="button">${d.captchaSkip}</button>
                </div>
                <p class="oobe-captcha-localnote">${d.captchaLocalNote}</p>
            </div>`;
        document.body.appendChild(overlay);
        this.captchaModalEl = overlay;

        const shapesHost = overlay.querySelector('.oobe-captcha-shapes');
        overlay.querySelector('.oobe-captcha-btn.refresh').addEventListener('click', () => this._refreshCaptcha(shapesHost));
        overlay.querySelector('.oobe-captcha-btn.skip').addEventListener('click', () => this._skipCaptcha());

        this._refreshCaptcha(shapesHost);
    },

    _refreshCaptcha(shapesHost) {
        const d = this._dict();
        if (!shapesHost) {
            shapesHost = this.captchaModalEl ? this.captchaModalEl.querySelector('.oobe-captcha-shapes') : null;
        }
        if (!shapesHost) return;
        const errorEl = this.captchaModalEl ? this.captchaModalEl.querySelector('.oobe-captcha-error') : null;
        if (errorEl) { errorEl.textContent = ''; errorEl.classList.remove('show', 'wobble'); }
        const shapes = this._generateCaptchaShapes();
        shapesHost.replaceChildren(...shapes.map((s, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'oobe-captcha-shape';
            btn.setAttribute('aria-label', 'shape ' + (i + 1));
            btn.innerHTML = this._captchaShapeSvg(s.type, s.color, s.size);
            btn.dataset.type = s.type;
            btn.addEventListener('click', () => this._handleCaptchaPick(btn, d));
            return btn;
        }));
    },

    _handleCaptchaPick(btn, d) {
        const dict = d || this._dict();
        const errorEl = this.captchaModalEl ? this.captchaModalEl.querySelector('.oobe-captcha-error') : null;
        if (btn.dataset.type === 'triangle') {
            this._closeCaptchaModal();
            const done = this.captchaResolve;
            this.captchaResolve = null;
            if (typeof done === 'function') done();
            return;
        }
        this.captchaWrongCount += 1;
        if (errorEl) {
            const left = Math.max(0, 5 - this.captchaWrongCount);
            errorEl.textContent = left > 0
                ? dict.captchaWrong + ' (' + dict.captchaTries.replace('{n}', String(left)) + ')'
                : dict.captchaWrong;
            errorEl.classList.remove('wobble');
            void errorEl.offsetWidth;
            errorEl.classList.add('show', 'wobble');
        }
        if (!this.captchaSkipShown && this.captchaWrongCount >= 5) {
            this.captchaSkipShown = true;
            const skipBtn = this.captchaModalEl ? this.captchaModalEl.querySelector('.oobe-captcha-btn.skip') : null;
            if (skipBtn) skipBtn.classList.remove('hidden');
        }
    },

    _skipCaptcha() {
        if (!this.captchaSkipShown) return;
        this._closeCaptchaModal();
        const done = this.captchaResolve;
        this.captchaResolve = null;
        if (typeof done === 'function') done();
    },

    _closeCaptchaModal() {
        if (this.captchaModalEl) {
            this.captchaModalEl.remove();
            this.captchaModalEl = null;
        }
        this.captchaWrongCount = 0;
        this.captchaSkipShown = false;
    },
    async _resizeImageFileToDataUrl(file, size = 192, quality = 0.8) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('read-failed'));
            reader.onload = () => {
                const src = String(reader.result || '');
                if (!/^data:image\//i.test(src)) {
                    reject(new Error('invalid-image'));
                    return;
                }

                const img = new Image();
                img.decoding = 'async';
                img.onerror = () => reject(new Error('decode-failed'));
                img.onload = () => {
                    try {
                        const width = Number(img.naturalWidth) || size;
                        const height = Number(img.naturalHeight) || size;
                        const cropSize = Math.min(width, height);
                        const sx = Math.max(0, (width - cropSize) / 2);
                        const sy = Math.max(0, (height - cropSize) / 2);

                        const canvas = document.createElement('canvas');
                        canvas.width = size;
                        canvas.height = size;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) {
                            resolve(src);
                            return;
                        }

                        ctx.imageSmoothingEnabled = true;
                        ctx.imageSmoothingQuality = 'high';
                        ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);
                        resolve(canvas.toDataURL('image/jpeg', quality));
                    } catch (error) {
                        reject(error);
                    }
                };
                img.src = src;
            };
            reader.readAsDataURL(file);
        });
    },

    _initUserSettingsPanel() {
        if (!this.userSettingsHostEl || !this.userSettingsBodyEl) return;

        const body = this.userSettingsBodyEl;
        this.userSettingsHostEl.innerHTML = '';

        if (typeof FluentUI !== 'undefined' && FluentUI && typeof FluentUI.ScrollArea === 'function') {
            const scrollArea = FluentUI.ScrollArea({
                className: 'oobe-user-settings-scroll'
            });
            this.userSettingsHostEl.appendChild(scrollArea);
            this.userSettingsScrollArea = scrollArea;
            this.userSettingsViewportEl = typeof scrollArea.getViewport === 'function'
                ? scrollArea.getViewport()
                : scrollArea.querySelector('.fluent-scroll-viewport');
            (this.userSettingsViewportEl || this.userSettingsHostEl).appendChild(body);
            requestAnimationFrame(() => {
                if (this.userSettingsScrollArea && typeof this.userSettingsScrollArea.refresh === 'function') {
                    this.userSettingsScrollArea.refresh();
                }
            });
            return;
        }

        this.userSettingsScrollArea = null;
        this.userSettingsViewportEl = this.userSettingsHostEl;
        this.userSettingsHostEl.appendChild(body);
    },

    _initThemeControls() {
        if (typeof FluentUI === 'undefined' || !FluentUI) return;

        if (this.themeControlEl) {
            this.themeControlEl.innerHTML = '';
            this.themeControlEl.appendChild(FluentUI.SegmentedControl({
                segments: [
                    { id: 'light', label: this._dict().themeLight },
                    { id: 'dark', label: this._dict().themeDark }
                ],
                activeSegment: this.selectedTheme,
                onChange: (theme) => {
                    this.selectedTheme = theme === 'dark' ? 'dark' : 'light';
                    this._syncDesktopPreviewState();
                },
                className: 'oobe-theme-segmented'
            }));
        }

        if (this.windowBlurToggleEl) {
            this.windowBlurToggleEl.innerHTML = '';
            this.windowBlurToggleEl.appendChild(FluentUI.Toggle({
                checked: this.selectedWindowBlur,
                onChange: (value) => {
                    this.selectedWindowBlur = value === true;
                    this._syncDesktopPreviewState();
                }
            }));
        }

        if (this.autoFullscreenToggleEl) {
            this.autoFullscreenToggleEl.innerHTML = '';
            this.autoFullscreenToggleEl.appendChild(FluentUI.Toggle({
                checked: this.selectedAutoFullscreen,
                onChange: (value) => {
                    this.selectedAutoFullscreen = value === true;
                }
            }));
        }
    },

    _initAccentPalette() {
        const colors = [
            '#ffb900', '#f7630c', '#d13438', '#e81123',
            '#e3008c', '#b146c2', '#6750a4', '#6b69d6',
            '#0099bc', '#00b7c3', '#00a98f', '#107c10',
            '#7a7574', '#68768a', '#567c73', '#4c4a48'
        ];
        const grid = document.getElementById('oobe-accent-grid');
        if (!grid) return;
        grid.innerHTML = '';
        colors.forEach((color) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'oobe-accent-swatch';
            button.dataset.color = color;
            button.style.setProperty('--swatch-color', color);
            button.title = color.toUpperCase();
            button.setAttribute('aria-label', color.toUpperCase());
            button.innerHTML = '<img src="Theme/Icon/Symbol_icon/stroke/Check.svg" alt="">';
            button.addEventListener('click', () => this._selectAccentColor(color));
            grid.appendChild(button);
        });
        this._syncAccentSelection();
    },

    _selectAccentColor(color) {
        this.selectedAccentColor = State && typeof State.normalizeAccentColor === 'function'
            ? State.normalizeAccentColor(color)
            : String(color || '#6750a4').toLowerCase();
        this._syncAccentSelection();
        this._syncDesktopPreviewState();
    },

    _syncAccentSelection() {
        const normalized = String(this.selectedAccentColor || '#6750a4').toLowerCase();
        this.element?.querySelectorAll('.oobe-accent-swatch').forEach((button) => {
            const selected = String(button.dataset.color || '').toLowerCase() === normalized;
            button.classList.toggle('selected', selected);
            button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
        const current = document.getElementById('oobe-accent-current-swatch');
        const value = document.getElementById('oobe-accent-current-value');
        const input = document.getElementById('oobe-custom-color-input');
        if (current) current.style.backgroundColor = normalized;
        if (value) value.textContent = normalized.toUpperCase();
        if (input) input.value = normalized;
    },

    _initSystemPreviews() {
        if (this.systemPreviewFrames.length) return;
        this.systemPreviewHosts.forEach((host) => {
            host.innerHTML = `
                <div class="oobe-preview-wallpaper"></div>
                <div class="oobe-preview-app-window">
                    <div class="oobe-preview-titlebar">
                        <div class="oobe-preview-app-title">
                            <img src="Theme/Icon/App_icon/settings.png" alt="">
                            <span class="oobe-preview-title-placeholder"></span>
                        </div>
                        <div class="oobe-preview-window-controls" aria-hidden="true">
                            <i class="oobe-preview-window-control"></i>
                            <i class="oobe-preview-window-control"></i>
                            <i class="oobe-preview-window-control"></i>
                        </div>
                    </div>
                    <div class="oobe-preview-window-content">
                        <aside class="oobe-preview-sidebar">
                            ${Array.from({ length: 6 }, (_, index) => `
                                <div class="oobe-preview-nav-row ${index === 0 ? 'active' : ''}">
                                    <i></i><span style="--placeholder-width:${52 + ((index % 4) * 10)}%"></span>
                                </div>
                            `).join('')}
                        </aside>
                        <main class="oobe-preview-main">
                            <div class="oobe-preview-device">
                                <div class="oobe-preview-device-image"></div>
                                <div class="oobe-preview-device-copy"><b></b><span></span><small></small></div>
                            </div>
                            <div class="oobe-preview-section-heading"></div>
                            <div class="oobe-preview-recommendations">
                                ${Array.from({ length: 3 }, () => `
                                    <div class="oobe-preview-recommendation"><i></i><div><b></b><span></span></div><em></em></div>
                                `).join('')}
                            </div>
                        </main>
                    </div>
                </div>
            `;
            this.systemPreviewFrames.push({
                host,
                wallpaperEl: host.querySelector('.oobe-preview-wallpaper'),
                windowEl: host.querySelector('.oobe-preview-app-window')
            });
        });
    },

    _bindTiltEffect() {
        if (this._tiltBound || !this.element) return;
        this._tiltBound = true;
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (reduceMotion || coarsePointer) return;

        window.addEventListener('pointermove', (event) => {
            this.tiltPointerX = ((event.clientX / Math.max(1, window.innerWidth)) - 0.5) * 2;
            this.tiltPointerY = ((event.clientY / Math.max(1, window.innerHeight)) - 0.5) * 2;
            this.element?.classList.add('oobe-tilt-active');
            this._scheduleTiltFrame();
        }, { passive: true });
        document.documentElement.addEventListener('mouseleave', () => this._resetTiltEffect());
    },

    _scheduleTiltFrame() {
        if (this.tiltRaf) return;
        const tick = () => {
            this.tiltRaf = null;
            this.tiltCurrentX += (this.tiltPointerX - this.tiltCurrentX) * 0.12;
            this.tiltCurrentY += (this.tiltPointerY - this.tiltCurrentY) * 0.12;
            this.element?.style.setProperty('--oobe-tilt-x', `${(-this.tiltCurrentY * 3).toFixed(3)}deg`);
            this.element?.style.setProperty('--oobe-tilt-y', `${(this.tiltCurrentX * 4).toFixed(3)}deg`);
            this.element?.style.setProperty('--oobe-tilt-shift-x', `${(this.tiltCurrentX * 4).toFixed(2)}px`);
            this.element?.style.setProperty('--oobe-tilt-shift-y', `${(this.tiltCurrentY * 3).toFixed(2)}px`);
            if (Math.abs(this.tiltPointerX - this.tiltCurrentX) > 0.003 || Math.abs(this.tiltPointerY - this.tiltCurrentY) > 0.003) {
                this._scheduleTiltFrame();
            } else if (this.tiltPointerX === 0 && this.tiltPointerY === 0) {
                this.element?.classList.remove('oobe-tilt-active');
            }
        };
        this.tiltRaf = requestAnimationFrame(tick);
    },

    _resetTiltEffect() {
        this.tiltPointerX = 0;
        this.tiltPointerY = 0;
        this._scheduleTiltFrame();
    },

    _selectWallpaper(wallpaper) {
        if (!wallpaper) return;
        this.selectedWallpaper = wallpaper;
        const isDynamic = typeof AnimatedWallpapers !== 'undefined' && AnimatedWallpapers.isDynamic(wallpaper);
        this.selectedWallpaperHighResPromise = isDynamic
            ? Promise.resolve(true)
            : this._ensureWallpaperHighResolution(wallpaper);
        this._syncWallpaperSelection();
        this._syncDesktopPreviewState();
        this._syncBackgroundWithSelectedWallpaper();
    },

    // OOBE 背景跟随用户在 OOBE 中选择的桌面壁纸
    _syncBackgroundWithSelectedWallpaper() {
        const wallpaper = this.selectedWallpaper;
        if (!wallpaper || !this.backgroundElement) return;

        const isDynamic = typeof AnimatedWallpapers !== 'undefined' && AnimatedWallpapers.isDynamic(wallpaper);
        if (isDynamic) {
            this.backgroundElement.style.backgroundImage = 'none';
            return;
        }

        const preview = typeof BootScreen !== 'undefined' && typeof BootScreen.getOobeWallpaperPreview === 'function'
            ? BootScreen.getOobeWallpaperPreview(wallpaper)
            : wallpaper;
        this.backgroundElement.style.backgroundImage = `url('${preview}')`;
    },

    _ensureWallpaperHighResolution(wallpaper) {
        const src = String(wallpaper || '').trim();
        if (!src) return Promise.resolve(false);

        const existing = this.wallpaperHighResPromises.get(src);
        if (existing) return existing;

        const promise = new Promise((resolve) => {
            let settled = false;
            const finish = (ok) => {
                if (settled) return;
                settled = true;
                clearTimeout(timeout);
                resolve(ok);
            };
            const timeout = setTimeout(() => finish(false), 15000);
            const image = new Image();
            image.decoding = 'async';
            image.fetchPriority = 'high';
            image.onload = () => finish(true);
            image.onerror = () => finish(false);
            image.src = src;
            if (typeof image.decode === 'function') {
                image.decode().then(() => finish(true)).catch(() => {});
            }
        }).then(async (ok) => {
            if (!ok) {
                this.wallpaperHighResPromises.delete(src);
                return false;
            }

            // Also retain local wallpapers in the Fluent OS resource cache.
            if (typeof BootScreen !== 'undefined'
                && typeof BootScreen._fetchAndCacheAssetFromBrowserCache === 'function') {
                await BootScreen._fetchAndCacheAssetFromBrowserCache(src);
            }
            return true;
        });

        this.wallpaperHighResPromises.set(src, promise);
        return promise;
    },

    _initDynamicWallpaperPreviews() {
        if (typeof AnimatedWallpapers === 'undefined') return;
        this.element?.querySelectorAll('#oobe-wallpaper-grid .oobe-dynamic-preview').forEach((span) => {
            const id = span.dataset.dynamic;
            if (!id || !AnimatedWallpapers.get(id)) return;
            const layer = AnimatedWallpapers.createLayer(id);
            if (layer) span.appendChild(layer);
        });
    },

    _syncWallpaperSelection() {
        this.element?.querySelectorAll('#oobe-wallpaper-grid [data-wallpaper]').forEach((button) => {
            const selected = button.dataset.wallpaper === this.selectedWallpaper;
            button.classList.toggle('selected', selected);
            button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
    },

    async _fetchBingWallpaper() {
        const button = document.getElementById('oobe-bing-wallpaper');
        const status = document.getElementById('oobe-wallpaper-status');
        const dict = this._dict();
        if (button?.disabled) return;
        if (button) button.disabled = true;
        if (status) {
            status.textContent = dict.wallpaperLoading;
            status.classList.remove('error', 'success');
        }
        try {
            const market = this._langCode() === 'en' ? 'en-US' : 'zh-CN';
            const response = await fetch(`https://bing.biturl.top/?resolution=1920&format=json&index=0&mkt=${market}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            if (!data?.url) throw new Error('Invalid Bing wallpaper response');
            this._selectWallpaper(data.url);
            if (status) {
                status.textContent = dict.wallpaperReady;
                status.classList.add('success');
            }
        } catch (error) {
            console.warn('OOBE Bing wallpaper fetch failed', error);
            if (status) {
                status.textContent = dict.wallpaperError;
                status.classList.add('error');
            }
        } finally {
            if (button) button.disabled = false;
        }
    },

    _bindEvents() {
        window.addEventListener('resize', () => {
            if (this.currentStep === 0 && !this.element?.classList.contains('hidden')) {
                this._syncWelcomeLogoPositions();
            }
        }, { passive: true });

        const languageButtons = Array.from(this.element.querySelectorAll('.oobe-option-btn[data-lang]'));
        languageButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                this.selectedLang = btn.dataset.lang || 'zh';
                if (typeof I18n !== 'undefined' && typeof I18n.setLanguage === 'function') {
                    I18n.setLanguage(this.selectedLang);
                }
                languageButtons.forEach(item => item.classList.toggle('active', item === btn));
                this._syncNextStep1State();
                this._refreshTexts();
            });
        });

        this.element.querySelectorAll('#oobe-wallpaper-grid [data-wallpaper]').forEach((button) => {
            button.addEventListener('click', () => this._selectWallpaper(button.dataset.wallpaper));
        });
        document.getElementById('oobe-bing-wallpaper')?.addEventListener('click', () => this._fetchBingWallpaper());
        const wallpaperFile = document.getElementById('oobe-wallpaper-file');
        document.getElementById('oobe-upload-wallpaper')?.addEventListener('click', () => wallpaperFile?.click());
        wallpaperFile?.addEventListener('change', (event) => {
            const file = event.target?.files?.[0];
            if (!file || !file.type?.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = () => this._selectWallpaper(String(reader.result || ''));
            reader.readAsDataURL(file);
            event.target.value = '';
        });
        const customColorInput = document.getElementById('oobe-custom-color-input');
        document.getElementById('oobe-custom-color-button')?.addEventListener('click', () => customColorInput?.click());
        customColorInput?.addEventListener('input', (event) => this._selectAccentColor(event.target.value));

        /* The welcome card itself is the forward action. */
        const welcomeCard = document.getElementById('oobe-card');
        if (welcomeCard) {
            welcomeCard.addEventListener('click', () => {
                if (this.currentStep !== 0 || !this.welcomeNextEl?.classList.contains('is-visible')) return;
                this._stopWelcomeAnimation();
                this._setStep(1);
            });
        }

        const next1 = document.getElementById('oobe-next-1');
        const back1 = document.getElementById('oobe-back-1');
        const next2 = document.getElementById('oobe-next-2');
        const next3 = document.getElementById('oobe-next-3');
        const next4 = document.getElementById('oobe-next-4');
        const next5 = document.getElementById('oobe-next-5');
        const back2 = document.getElementById('oobe-back-2');
        const back3 = document.getElementById('oobe-back-3');
        const back4 = document.getElementById('oobe-back-4');
        const back5 = document.getElementById('oobe-back-5');
        const back7 = document.getElementById('oobe-back-7');
        const finish = document.getElementById('oobe-finish');
        const enterDesktop = document.getElementById('oobe-enter-desktop');

        if (next1) {
            next1.addEventListener('click', () => {
                if (!this.selectedLang) return;
                // 选完语言后先询问 Daola AI 本地记忆开关（步骤 1.1）
                this._setStep(1.1);
            });
        }
        if (back1) back1.addEventListener('click', () => { this._setStep(0); this._startWelcomeAnimation(); });

        // ---- Daola AI 本地记忆询问步骤 (1.1) ----
        const memoryOptions = document.getElementById('oobe-memory-options');
        const nextMemory = document.getElementById('oobe-next-memory');
        const backMemory = document.getElementById('oobe-back-memory');
        if (memoryOptions) {
            memoryOptions.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-memory-answer]');
                if (!btn) return;
                this.memoryAnswer = btn.getAttribute('data-memory-answer');
                memoryOptions.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.toggle('active', b === btn));
                const en = Boolean(this.memoryAnswer);
                if (nextMemory) { nextMemory.disabled = !en; nextMemory.classList.toggle('is-disabled', !en); }
            });
        }
        if (backMemory) backMemory.addEventListener('click', () => this._setStep(1));
        if (nextMemory) nextMemory.addEventListener('click', () => {
            try {
                if (typeof DaolaMemory !== 'undefined') DaolaMemory.setConsent(this.memoryAnswer === 'off' ? 'off' : 'on');
            } catch (_) {}
            // 简体中文：接着询问是否打开 RynoOS for Car（BETA），步骤 1.2；其它语言跳过车机端
            this._setStep(this.selectedLang === 'zh' ? 1.2 : 1.5);
        });

        // ---- RynoOS for Car 询问步骤 (1.2) ----
        const carOptions = document.getElementById('oobe-car-options');
        const nextCar = document.getElementById('oobe-next-car');
        const backCar = document.getElementById('oobe-back-car');
        if (carOptions) {
            carOptions.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-car-answer]');
                if (!btn) return;
                this.carAnswer = btn.getAttribute('data-car-answer');
                carOptions.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.toggle('active', b === btn));
                const en = Boolean(this.carAnswer);
                if (nextCar) { nextCar.disabled = !en; nextCar.classList.toggle('is-disabled', !en); }
            });
        }
        if (backCar) backCar.addEventListener('click', () => this._setStep(1.1));
        if (nextCar) nextCar.addEventListener('click', () => {
            const enable = this.carAnswer === 'yes';
            try {
                if (typeof CarMode !== 'undefined') CarMode.setEnabled(enable, { notify: false });
                else State.updateSettings({ carModeEnabled: enable });
            } catch (_) { State.updateSettings({ carModeEnabled: enable }); }
            // 记录：OOBE 是否希望进入桌面后直接启动车机端
            if (enable) {
                try { State.updateSettings({ carModeLaunchOnDesktop: true }); } catch (_) {}
            }
            this._setStep(1.5);
        });
        if (next2) next2.addEventListener('click', () => this._setStep(3));
        if (next3) next3.addEventListener('click', () => this._setStep(4));
        if (next4) next4.addEventListener('click', () => this._setStep(5));
        if (next5) next5.addEventListener('click', () => {
            if (!this._syncUserStepState()) return;
            this._openCaptchaModal(() => this._setStep(7));
        });
        if (back2) back2.addEventListener('click', () => this._setStep(1.6));
        if (back3) back3.addEventListener('click', () => this._setStep(2));
        if (back4) back4.addEventListener('click', () => this._setStep(3));
        if (back5) back5.addEventListener('click', () => this._setStep(4));
        if (back7) back7.addEventListener('click', () => this._setStep(5));

        /* ===== 数据导入步骤 (1.5) ===== */
        const importStep = document.getElementById('oobe-import-step');
        const next15 = document.getElementById('oobe-next-15');
        const back15 = document.getElementById('oobe-back-15');
        const importOptions = document.getElementById('oobe-import-options');
        const importFileBlock = document.getElementById('oobe-import-file-block');
        const importPickBtn = document.getElementById('oobe-import-pick');
        const importFileInput = document.getElementById('oobe-import-file');
        const importFileName = document.getElementById('oobe-import-file-name');
        const importStatus = document.getElementById('oobe-import-status');
        this._importAnswer = 'no';       // 默认“否”
        this._importDataObj = null;      // 解析后的 .rfl 对象
        this._importInfo = null;         // { localName, fromVersion, delta }

        const setImportAnswer = (answer) => {
            this._importAnswer = answer;
            if (importOptions) importOptions.querySelectorAll('.oobe-option-btn').forEach(b => {
                const on = b.dataset.importAnswer === answer;
                // 两套主题各用 active / selected 控制勾选，必须同步切换，避免出现两个 ✓
                b.classList.toggle('active', on);
                b.classList.toggle('selected', on);
            });
            if (importFileBlock) importFileBlock.style.display = (answer === 'yes') ? '' : 'none';
            if (importStatus) importStatus.textContent = '';
            this._syncImportNext();
        };
        if (importOptions) {
            importOptions.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-import-answer]');
                if (!btn) return;
                setImportAnswer(btn.dataset.importAnswer);
            });
        }
        // 同步 next15 可用状态：选“否”总能点；选“是”需已成功解析文件
        this._syncImportNext = () => {
            if (!next15) return;
            const ok = (this._importAnswer === 'no') || (this._importAnswer === 'yes' && !!this._importDataObj);
            next15.disabled = !ok;
            next15.classList.toggle('is-disabled', !ok);
        };
        if (importPickBtn && importFileInput) {
            importPickBtn.addEventListener('click', () => importFileInput.click());
            importFileInput.addEventListener('change', () => {
                const file = importFileInput.files && importFileInput.files[0];
                if (!file) return;
                if (typeof RynoFile === 'undefined') return;
                RynoFile.readFile(file).then((obj) => {
                    this._importDataObj = obj;
                    this._importInfo = RynoFile.inspect(obj);
                    if (importFileName) importFileName.textContent = file.name;
                    // 欢迎预览（绝不显示提示词原文）
                    const wb = document.getElementById('oobe-import-welcome-box');
                    if (wb) {
                        wb.style.display = '';
                        const d = this._dict();
                        const wEl = document.getElementById('oobe-import-welcome');
                        const vEl = document.getElementById('oobe-import-versions');
                        const diffEl = document.getElementById('oobe-import-diff');
                        if (wEl) wEl.textContent = (d.importWelcomeTpl || '欢迎，{name}！').replace('{name}', this._importInfo.localName);
                        if (vEl) vEl.textContent = this._importInfo.fromVersion + ' → ' + this._importInfo.toVersion;
                        if (diffEl) {
                            if (this._importInfo.delta && this._importInfo.delta !== '0') {
                                diffEl.textContent = (d.importVersionDiff || '系统已更新 {delta} 个版本。').replace('{delta}', this._importInfo.delta);
                                diffEl.style.display = '';
                            } else {
                                diffEl.textContent = ''; diffEl.style.display = 'none';
                            }
                        }
                    }
                    if (importStatus) importStatus.textContent = '';
                    this._syncImportNext();
                }).catch(() => {
                    this._importDataObj = null; this._importInfo = null;
                    if (importStatus) importStatus.textContent = this._tw(this._dict().importInvalid);
                    const wb = document.getElementById('oobe-import-welcome-box');
                    if (wb) wb.style.display = 'none';
                    this._syncImportNext();
                });
                importFileInput.value = '';
            });
        }
        if (back15) back15.addEventListener('click', () => this._setStep(this.selectedLang === 'zh' ? 1.2 : 1.1));
        if (next15) next15.addEventListener('click', () => {
            if (next15.disabled) return;
            if (this._importAnswer === 'yes' && this._importDataObj) {
                try { RynoFile.apply(this._importDataObj); } catch (e) { /* ignore */ }
                // 用 .rfl 里的用户名作为后续用户设置步骤的预填值，避免再显示 Owner
                const importedName = this._importInfo && String(this._importInfo.localName || '').trim();
                if (importedName) {
                    this.selectedUserName = importedName;
                    try {
                        if (!State.settings) State.settings = {};
                        State.settings.userName = importedName;
                        if (typeof Storage !== 'undefined' && Storage.set) Storage.set('fluentos.settings', State.settings);
                    } catch (e) { /* ignore */ }
                }
            }
            this._setStep(1.6);
        });
        // 初始同步：默认选中“否”，确保只有一个 ✓
        setImportAnswer('no');

        /* ===== 儿童模式步骤（1.6 未成年人 / 1.7 家长在场 / 1.8 设置屏幕时间密码） ===== */
        const back16 = document.getElementById('oobe-back-16');
        const back17 = document.getElementById('oobe-back-17');
        const back18 = document.getElementById('oobe-back-18');
        const next18 = document.getElementById('oobe-next-18');
        if (back16) back16.addEventListener('click', () => this._setStep(1.5));
        if (back17) back17.addEventListener('click', () => this._setStep(1.6));
        if (back18) back18.addEventListener('click', () => this._setStep(1.7));

        const childOptions = document.getElementById('oobe-child-options');
        if (childOptions) {
            childOptions.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-child-answer]');
                if (!btn) return;
                const answer = btn.dataset.childAnswer;
                childOptions.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                if (answer === 'no') {
                    // 非未成年人：直接进入主题步骤
                    this._setStep(2);
                } else {
                    // 未成年人：进入“家长是否在场”询问
                    this._setStep(1.7);
                }
            });
        }

        const parentOptions = document.getElementById('oobe-parent-options');
        if (parentOptions) {
            parentOptions.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-parent-answer]');
                if (!btn) return;
                const answer = btn.dataset.parentAnswer;
                parentOptions.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                if (answer === 'no') {
                    // 家长不在场：需要家长在旁边才可以继续 → 模拟自动关机
                    this._childModeBlockAndShutdown(false);
                } else {
                    // 家长在场：直接进入设置屏幕使用时间密码步骤
                    this._setStep(1.8);
                    const parentPwd = document.getElementById('oobe-parent-password');
                    if (parentPwd) setTimeout(() => parentPwd.focus(), 120);
                }
            });
        }

        const parentPassword = document.getElementById('oobe-parent-password');
        const parentPasswordConfirm = document.getElementById('oobe-parent-password-confirm');
        const parentSetupStatus = document.getElementById('oobe-parent-setup-status');
        const syncParentSetup = () => {
            if (!next18 || !parentPassword || !parentPasswordConfirm) return;
            const ok = String(parentPassword.value || '').length >= 4
                && parentPassword.value === parentPasswordConfirm.value;
            next18.disabled = !ok;
            next18.classList.toggle('is-disabled', !ok);
            if (parentSetupStatus) parentSetupStatus.textContent = '';
        };
        if (parentPassword) parentPassword.addEventListener('input', syncParentSetup);
        if (parentPasswordConfirm) parentPasswordConfirm.addEventListener('input', syncParentSetup);
        if (next18) {
            next18.addEventListener('click', async () => {
                if (!parentPassword || !parentPasswordConfirm) return;
                const pwd = String(parentPassword.value || '');
                if (pwd.length < 4) {
                    if (parentSetupStatus) parentSetupStatus.textContent = this._tw(this._dict().parentPasswordTooShort);
                    return;
                }
                if (pwd !== String(parentPasswordConfirm.value || '')) {
                    if (parentSetupStatus) parentSetupStatus.textContent = this._tw(this._dict().parentPasswordMismatch);
                    return;
                }
                try {
                    await ChildMode.setParentPassword(pwd);
                } catch (_) {
                    // Web Crypto 不可用时降级：仍会写入哈希（若失败则用 fallback 哈希）
                }
                if (parentSetupStatus) parentSetupStatus.textContent = '';
                // 儿童模式设置完成后直接进入主题步骤
                this._setStep(2);
            });
        }

        if (finish) finish.addEventListener('click', () => {
            const proceedAfterPin = async () => {
                // 在离开 PIN 步骤的瞬间，把所有 OOBE 已写入的数据持久化到本地，
                // 并标记 OOBE 已完成，避免刷新后 OOBE 死循环重来
                try {
                    if (typeof this._applySelections === 'function') await this._applySelections();
                } catch (_) { /* ignore */ }
                this._markCompleted();
                // PIN 设置完成 → 直接进入「欢迎使用 RynoOS」并进入桌面
                this.completeAndEnterDesktop();
            };
            if (this._shouldWarnDefaultPinBeforeFinish && this._shouldWarnDefaultPinBeforeFinish()) {
                this._showDefaultPinWarningDialog().then((confirmed) => {
                    if (confirmed) proceedAfterPin();
                }).catch(() => {});
            } else {
                proceedAfterPin();
            }
        });
        if (enterDesktop) enterDesktop.addEventListener('click', () => this.enterDesktopFromCompletion());

        if (this.userNameInputEl) {
            this.userNameInputEl.addEventListener('input', () => {
                this.selectedUserName = String(this.userNameInputEl.value || '');
                this._syncLockPreviewProfile();
                this._syncUserStepState();
            });
        }

        if (this.userEmailInputEl) {
            this.userEmailInputEl.addEventListener('input', () => {
                this.selectedUserEmail = String(this.userEmailInputEl.value || '');
                this._syncLockPreviewProfile();
                this._syncUserStepState();
            });
        }

        if (this.userAvatarUploadBtnEl && this.userAvatarFileInputEl) {
            this.userAvatarUploadBtnEl.addEventListener('click', () => {
                this.userAvatarFileInputEl.click();
            });
        }

        if (this.userAvatarResetBtnEl) {
            this.userAvatarResetBtnEl.addEventListener('click', () => {
                this.selectedUserAvatar = 'Theme/Profile_img/UserAva.jpg';
                this._renderUserAvatarGrid();
                this._syncLockPreviewProfile();
            });
        }

        if (this.userAvatarFileInputEl) {
            this.userAvatarFileInputEl.addEventListener('change', async (e) => {
                const file = e.target?.files && e.target.files[0];
                if (!file) return;
                if (!file.type || !file.type.startsWith('image/')) {
                    this.userAvatarFileInputEl.value = '';
                    return;
                }

                try {
                    const dataUrl = await this._resizeImageFileToDataUrl(file, 192, 0.8);
                    this.selectedUserAvatar = dataUrl;
                    this._renderUserAvatarGrid();
                    this._syncLockPreviewProfile();
                } catch (_) {
                    // ignore invalid file
                } finally {
                    this.userAvatarFileInputEl.value = '';
                }
            });
        }

        if (this.fingoInputEl) {
            this.fingoInputEl.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter') return;
                const text = String(this.fingoInputEl.value || '').trim();
                if (!text) return;
                this.fingoInputEl.value = '';
                this._enterTempFingoConversation();
                this._appendTempFingoMessage(text, 'user');
                this._buildTempFingoReply(text).then(reply => {
                    this._appendTempFingoMessage(reply, 'bot');
                });
            });
        }
    },

    _setStep(step, immediate = false) {
        this.currentStep = step;
        this.steps.forEach((section) => {
            const sectionStep = Number(section.dataset.step);
            section.classList.toggle('active', sectionStep === step);
            // 清除带内联 display:none 步骤的隐藏（1.6/1.7/1.8）
            if (sectionStep === step) {
                section.style.display = '';
            }
            if (immediate) {
                section.style.transition = 'none';
                requestAnimationFrame(() => {
                    section.style.transition = '';
                });
            }
        });

        if (step === 4) {
            if (this.fingoInputEl) {
                setTimeout(() => this.fingoInputEl.focus(), 120);
            }
            this._renderFingoSettingsPanel();
            if (this.fingoSettingsScrollArea && typeof this.fingoSettingsScrollArea.refresh === 'function') {
                requestAnimationFrame(() => this.fingoSettingsScrollArea.refresh());
            }
        }

        if (step === 5) {
            this._syncUserProfileDraftToInputs();
            this._renderUserAvatarGrid();
            this._syncUserStepState();
            if (this.userSettingsScrollArea && typeof this.userSettingsScrollArea.refresh === 'function') {
                requestAnimationFrame(() => this.userSettingsScrollArea.refresh());
            }
            if (this.userNameInputEl) {
                setTimeout(() => this.userNameInputEl.focus(), 120);
            }
        }

        if (step === 2 || step === 3) {
            this._initSystemPreviews();
            this._syncDesktopPreviewState();
        }

        if (step === 1.1) {
            // Daola AI 本地记忆询问步骤：重置选项高亮与下一步状态
            const scope = document.getElementById('oobe-memory-options');
            if (scope) scope.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.remove('active'));
            const nextMem = document.getElementById('oobe-next-memory');
            if (nextMem) { nextMem.disabled = true; nextMem.classList.add('is-disabled'); }
            this._refreshMemoryStep();
        }

        if (step === 1.2) {
            // RynoOS for Car 询问步骤：重置选项高亮
            const carScope = document.getElementById('oobe-car-options');
            if (carScope) carScope.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.remove('active'));
        }

        if (step === 1.6 || step === 1.7) {
            // 儿童模式询问步骤：重置选项高亮
            const scope = step === 1.6
                ? document.getElementById('oobe-child-options')
                : document.getElementById('oobe-parent-options');
            if (scope) {
                scope.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.remove('active'));
            }
        }

        if (step === 1.8) {
            const parentPwd = document.getElementById('oobe-parent-password');
            if (parentPwd) setTimeout(() => parentPwd.focus(), 120);
            const next18El = document.getElementById('oobe-next-18');
            if (next18El) {
                next18El.disabled = true;
                next18El.classList.add('is-disabled');
            }
            const statusEl = document.getElementById('oobe-parent-setup-status');
            if (statusEl) statusEl.textContent = '';
        }

        if (step === 8) {
            // Gitee 绑定步骤已移除，保留占位以兼容旧书签
        }
    },

    _resetFlow() {
        this._resetCompletionScene();
        this.finishing = false;
        this.selectedLang = this._detectBrowserLanguage();
        this.selectedTheme = State?.settings?.theme === 'dark' ? 'dark' : 'light';
        this.selectedWallpaper = State?.settings?.wallpaperDesktop || 'Theme/Picture/Mountain-water-4K.png';
        this.selectedWindowBlur = State?.settings?.enableWindowBlur === true;
        this.selectedAccentColor = State?.normalizeAccentColor
            ? State.normalizeAccentColor(State?.settings?.accentColor)
            : (State?.settings?.accentColor || '#6750a4');
        this.selectedAutoFullscreen = State?.settings?.autoEnterFullscreen !== false;
        this.selectedFingoMode = State?.settings?.fingoCustomMode ? 'custom' : 'local';
        const draft = this._getInitialUserProfileDraft();
        this.selectedUserName = draft.name;
        this.selectedUserEmail = draft.email;
        this.selectedUserAvatar = draft.avatar;
        this.fingoModeAnimating = false;
        this.pendingFingoCustomEnter = false;

        const pinInput = document.getElementById('oobe-pin-input');
        if (pinInput) pinInput.value = '';

        const languageButtons = Array.from(this.element.querySelectorAll('.oobe-option-btn[data-lang]'));
        languageButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.lang === this.selectedLang));

        this._initThemeControls();
        this._syncWallpaperSelection();
        this._syncAccentSelection();
        this._renderFingoSettingsPanel();
        this._syncUserProfileDraftToInputs();
        this._renderUserAvatarGrid();
        this._syncUserStepState();
        this._syncDesktopPreviewState();

        this._syncNextStep1State();
        this._resetTempFingoChat();
        this._updatePreloadStatusText();

        // RynoOS for Car 询问步骤状态重置
        this.carAnswer = null;
        this.memoryAnswer = null;
        const carOptionsEl = document.getElementById('oobe-car-options');
        if (carOptionsEl) carOptionsEl.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.remove('active'));
        const nextCarEl = document.getElementById('oobe-next-car');
        if (nextCarEl) { nextCarEl.disabled = true; nextCarEl.classList.add('is-disabled'); }

        // 儿童模式步骤状态重置
        const childOptionsEl = document.getElementById('oobe-child-options');
        if (childOptionsEl) childOptionsEl.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.remove('active'));
        const parentOptionsEl = document.getElementById('oobe-parent-options');
        if (parentOptionsEl) parentOptionsEl.querySelectorAll('.oobe-option-btn').forEach(b => b.classList.remove('active'));
        const parentPwd = document.getElementById('oobe-parent-password');
        const parentPwdCfm = document.getElementById('oobe-parent-password-confirm');
        if (parentPwd) parentPwd.value = '';
        if (parentPwdCfm) parentPwdCfm.value = '';
        const parentSetupStatusEl = document.getElementById('oobe-parent-setup-status');
        if (parentSetupStatusEl) parentSetupStatusEl.textContent = '';
        const next18El = document.getElementById('oobe-next-18');
        if (next18El) {
            next18El.disabled = true;
            next18El.classList.add('is-disabled');
        }
    },

    /* ===== 儿童模式：家长在场处理与模拟关机重启 ===== */

    // 家长不在场选“否”：需要家长在旁边才可以继续 → 模拟关机，重启后重新走 OOBE
    _childModeBlockAndShutdown() {
        this._childModeShutdown(false);
    },

    // 显示“正在关机”覆盖层，随后重新加载页面（模拟设备重启，重走 OOBE）
    _childModeShutdown(isParentPresent) {
        const overlay = document.getElementById('power-overlay');
        const titleEl = document.getElementById('power-overlay-title');
        const textEl = document.getElementById('power-overlay-text');
        const d = this._dict();
        if (overlay && titleEl && textEl) {
            titleEl.textContent = this._tw(d.childPowerOffTitle);
            textEl.textContent = isParentPresent
                ? this._tw(d.childWaitParent)
                : this._tw(d.childNeedParent);
            overlay.classList.remove('hidden', 'fade-out', 'phase-blur', 'phase-card');
            overlay.offsetHeight; // force reflow
            requestAnimationFrame(() => {
                overlay.classList.add('phase-blur');
                setTimeout(() => overlay.classList.add('phase-card'), 200);
            });
            setTimeout(() => {
                overlay.classList.add('fade-out');
                setTimeout(() => {
                    // 模拟设备重启：重新加载页面，重走 boot → OOBE
                    location.reload();
                }, 700);
            }, 2600);
        } else {
            // 覆盖层不可用时直接提示后重载
            setTimeout(() => location.reload(), 1500);
        }
    },

    /** 用 DaolaMemory 的六语言文案刷新 OOBE 本地记忆询问步骤 */
    _refreshMemoryStep() {
        const M = (typeof DaolaMemory !== 'undefined') ? DaolaMemory : null;
        if (!M) return;
        const setText = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };
        setText('oobe-title-memory', M.L('oobeTitle'));
        setText('oobe-memory-hero-sub', M.L('oobeHeroSub'));
        setText('oobe-subtitle-memory', M.L('localNote'));
        setText('oobe-memory-ask-title', M.L('oobeAskTitle'));
        setText('oobe-memory-desc', M.L('oobeDesc'));
        setText('oobe-memory-yes-title', M.L('oobeYes'));
        setText('oobe-memory-no-title', M.L('oobeNo'));
    },

    _syncNextStep1State() {
        const next = document.getElementById('oobe-next-1');
        if (!next) return;
        const enabled = Boolean(this.selectedLang);
        next.disabled = !enabled;
        next.classList.toggle('is-disabled', !enabled);
    },

    _syncBackgroundWithDesktopWallpaper() {
        // OOBE 背景使用「桌面壁纸」，与进入桌面后看到的背景保持一致
        const desktopWallpaper = typeof State?.getResolvedWallpaper === 'function'
            ? State.getResolvedWallpaper('desktop')
            : (State?.settings?.wallpaperDesktop || 'Theme/Picture/Mountain-water-4K.png');
        const previewWallpaper = typeof BootScreen !== 'undefined' && typeof BootScreen.getOobeWallpaperPreview === 'function'
            ? BootScreen.getOobeWallpaperPreview(desktopWallpaper)
            : desktopWallpaper;

        if (this.backgroundElement) {
            this.backgroundElement.style.backgroundImage = `url('${previewWallpaper}')`;
        }
    },

    _syncDesktopPreviewState() {
        const isDark = this.selectedTheme === 'dark';
        this.element.classList.toggle('dark-mode', isDark);
        this.element.classList.toggle('oobe-theme-light', !isDark);
        document.body.classList.toggle('oobe-dark-dialog-mode', isDark && !this.element.classList.contains('hidden'));
        const accent = String(this.selectedAccentColor || '#6750a4');
        const isDynamicWallpaper = typeof AnimatedWallpapers !== 'undefined' && AnimatedWallpapers.isDynamic(this.selectedWallpaper);
        const selectedWallpaperPreview = isDynamicWallpaper
            ? this.selectedWallpaper
            : (typeof WallpaperStore !== 'undefined' && WallpaperStore.isReference(this.selectedWallpaper)
                ? State.getResolvedWallpaper('desktop')
                : this.selectedWallpaper);
        const previewWallpaper = !isDynamicWallpaper && typeof BootScreen !== 'undefined' && typeof BootScreen.getOobeWallpaperPreview === 'function'
            ? BootScreen.getOobeWallpaperPreview(selectedWallpaperPreview)
            : selectedWallpaperPreview;
        const rgb = State && typeof State.hexToRgb === 'function'
            ? State.hexToRgb(accent)
            : { r: 0, g: 120, b: 212 };
        this.element.style.setProperty('--accent', accent);
        this.element.style.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);

        this.systemPreviewFrames.forEach(({ host, wallpaperEl, windowEl }) => {
            host.classList.toggle('is-dark', isDark);
            host.classList.toggle('window-blur-on', this.selectedWindowBlur);
            host.classList.toggle('window-blur-off', !this.selectedWindowBlur);
            host.style.setProperty('--oobe-preview-accent', accent);
            if (wallpaperEl) {
                if (isDynamicWallpaper) {
                    wallpaperEl.style.backgroundImage = 'none';
                    wallpaperEl.querySelectorAll('.ryno-anim-layer').forEach(l => l.remove());
                    const layer = AnimatedWallpapers.createLayer(AnimatedWallpapers.idOf(this.selectedWallpaper));
                    if (layer) wallpaperEl.appendChild(layer);
                } else {
                    wallpaperEl.querySelectorAll('.ryno-anim-layer').forEach(l => l.remove());
                    wallpaperEl.style.backgroundImage = `url('${previewWallpaper}')`;
                }
            }
            if (windowEl) windowEl.setAttribute('data-material', this.selectedWindowBlur ? 'glass' : 'solid');
        });

        const fingoPreview = this.element.querySelector('.oobe-live-fingo');
        if (fingoPreview) {
            if (isDynamicWallpaper) {
                fingoPreview.style.setProperty('--oobe-preview-bg', 'none');
                const liveWallpaper = fingoPreview.querySelector('.oobe-live-wallpaper');
                if (liveWallpaper) {
                    liveWallpaper.style.backgroundImage = 'none';
                    liveWallpaper.querySelectorAll('.ryno-anim-layer').forEach(l => l.remove());
                    const layer = AnimatedWallpapers.createLayer(AnimatedWallpapers.idOf(this.selectedWallpaper));
                    if (layer) liveWallpaper.appendChild(layer);
                }
            } else {
                fingoPreview.style.setProperty('--oobe-preview-bg', `url('${previewWallpaper}')`);
                const liveWallpaper = fingoPreview.querySelector('.oobe-live-wallpaper');
                if (liveWallpaper) {
                    liveWallpaper.querySelectorAll('.ryno-anim-layer').forEach(l => l.remove());
                    liveWallpaper.style.setProperty('background-image', `url('${previewWallpaper}')`);
                }
            }
        }
    },

    _startPreloadInBackground() {
        if (this.preloadingPromise) {
            this._updatePreloadStatusText();
            return;
        }

        this.preloadingPromise = (async () => {
            try {
                // Let the boot-to-OOBE fade and the first welcome frames finish
                // before starting optional cache traffic.
                await new Promise((resolve) => setTimeout(resolve, 1000));
                if (State && typeof State.ensureFSIntegrity === 'function') {
                    State.ensureFSIntegrity();
                }
                if (BootScreen && typeof BootScreen._preloadOobeDeferredResources === 'function') {
                    await BootScreen._preloadOobeDeferredResources();
                } else if (BootScreen && typeof BootScreen._preloadResourcePackByPriority === 'function') {
                    await BootScreen._preloadResourcePackByPriority();
                }
                if (BootScreen && BootScreen.CACHE_KEY) {
                    localStorage.setItem(BootScreen.CACHE_KEY, Date.now().toString());
                }
                this.preloadCompleted = true;
            } catch (_) {
                this.preloadFailed = true;
            } finally {
                this._updatePreloadStatusText();
            }
        })();

        this._updatePreloadStatusText();
    },

    _updatePreloadStatusText() {
        const el = document.getElementById('oobe-preload-status');
        if (!el) return;
        const d = this._dict();
        if (this.preloadCompleted) {
            el.textContent = d.preloadDone;
        } else if (this.preloadFailed) {
            el.textContent = d.preloadFail;
        } else {
            el.textContent = d.preloadRunning;
        }
    },

    _fingoText(key, fallbackZh = '', fallbackEn = '') {
        const lang = this._langCode() === 'en' ? 'en' : 'zh';
        const localized = I18n?.translations?.[lang]?.[key];
        if (typeof localized === 'string' && localized.trim()) return localized;
        if (typeof t === 'function') {
            const val = t(key);
            if (typeof val === 'string' && val !== key && val.trim()) return val;
        }
        return lang === 'en'
            ? (fallbackEn || fallbackZh || key)
            : (fallbackZh || fallbackEn || key);
    },

    _initFingoSettingsPanel() {
        if (!this.fingoSettingsHostEl) return;
        this.fingoSettingsHostEl.innerHTML = '';

        if (typeof FluentUI !== 'undefined' && FluentUI && typeof FluentUI.ScrollArea === 'function') {
            const scrollArea = FluentUI.ScrollArea({
                className: 'oobe-fingo-settings-scroll'
            });
            this.fingoSettingsHostEl.appendChild(scrollArea);
            this.fingoSettingsScrollArea = scrollArea;
            this.fingoSettingsViewportEl = typeof scrollArea.getViewport === 'function'
                ? scrollArea.getViewport()
                : scrollArea.querySelector('.fluent-scroll-viewport');
        } else {
            this.fingoSettingsScrollArea = null;
            this.fingoSettingsViewportEl = document.createElement('div');
            this.fingoSettingsHostEl.appendChild(this.fingoSettingsViewportEl);
        }

        this._renderFingoSettingsPanel();
    },

    _createFingoSettingSection(title) {
        const section = document.createElement('div');
        section.className = 'oobe-fingo-setting-section';

        const heading = document.createElement('div');
        heading.className = 'oobe-fingo-section-title';
        heading.textContent = title;
        section.appendChild(heading);

        return section;
    },

    _renderFingoSettingsPanel() {
        if (!this.fingoSettingsViewportEl || typeof FluentUI === 'undefined' || !FluentUI) return;

        this.fingoSettingsViewportEl.innerHTML = '';
        this.fingoCustomOptionsWrapEl = null;

        const root = document.createElement('div');
        root.className = 'oobe-fingo-settings-body';
        const customEnabled = this.selectedFingoMode === 'custom';

        const modeSection = this._createFingoSettingSection(
            this._fingoText('settings.fingo-mode', 'Conversation Mode', 'Conversation Mode')
        );
        modeSection.appendChild(FluentUI.SettingItem({
            label: this._fingoText('settings.fingo-custom', 'Custom Mode', 'Custom Mode'),
            description: this._fingoText('settings.fingo-custom-desc', 'Use your own API Key for LLM conversation.', 'Use your own API Key for LLM conversation.'),
            control: FluentUI.Toggle({
                checked: customEnabled,
                onChange: (v) => this._handleOobeFingoCustomModeToggle(v)
            })
        }));

        if (customEnabled) {
            const customWrap = this._renderOobeFingoCustomOptions();
            if (customWrap) modeSection.appendChild(customWrap);
        }
        root.appendChild(modeSection);

        const aboutSection = this._createFingoSettingSection(
            this._fingoText('settings.fingo-about', 'About Daola AI', 'About Daola AI')
        );
        const aboutCard = document.createElement('div');
        aboutCard.className = 'fluent-setting-item oobe-fingo-about-note';
        const aboutInfo = document.createElement('div');
        aboutInfo.className = 'fluent-setting-item-info';
        const aboutText = document.createElement('div');
        aboutText.className = 'fluent-setting-item-desc';
        aboutText.style.fontSize = '12px';
        aboutText.style.lineHeight = '1.6';
        aboutText.textContent = this._fingoText(
            'settings.fingo-about-text',
            'Daola can work in keyword mode by default, and in custom mode with your own API Key.',
            'Daola can work in keyword mode by default, and in custom mode with your own API Key.'
        );
        aboutInfo.appendChild(aboutText);
        aboutCard.appendChild(aboutInfo);
        aboutSection.appendChild(aboutCard);
        root.appendChild(aboutSection);

        this.fingoSettingsViewportEl.appendChild(root);

        if (customEnabled && this.pendingFingoCustomEnter && this.fingoCustomOptionsWrapEl) {
            this.pendingFingoCustomEnter = false;
            requestAnimationFrame(() => {
                this.fingoCustomOptionsWrapEl?.classList.add('anim-in');
                setTimeout(() => this.fingoCustomOptionsWrapEl?.classList.remove('anim-in'), 660);
            });
        }

        if (this.fingoSettingsScrollArea && typeof this.fingoSettingsScrollArea.refresh === 'function') {
            requestAnimationFrame(() => this.fingoSettingsScrollArea.refresh());
        }
    },

    _handleOobeFingoCustomModeToggle(enableCustom) {
        if (this.fingoModeAnimating) return;
        this.tempFingoPendingAction = null;

        if (enableCustom) {
            const enableWithSecurity = (enableStrictCsp) => {
                this.selectedFingoMode = 'custom';
                if (State && typeof State.updateSettings === 'function') {
                    const currentStrict = State?.settings?.strictCspEnabled === true;
                    State.updateSettings({
                        strictCspEnabled: enableStrictCsp === true || currentStrict,
                        fingoCustomMode: true
                    });
                }
                this.pendingFingoCustomEnter = true;
                this._renderFingoSettingsPanel();
            };

            const keepDisabled = () => {
                this.selectedFingoMode = 'local';
                if (State && typeof State.updateSettings === 'function') {
                    State.updateSettings({ fingoCustomMode: false });
                }
                this._renderFingoSettingsPanel();
            };
            this._showOobeFingoCustomRiskDialog().then((accepted) => {
                if (!accepted) {
                    keepDisabled();
                    return;
                }
                this._showOobeStrictCspChoiceDialog().then((enableStrictCsp) => {
                    enableWithSecurity(enableStrictCsp);
                });
            });
            return;
        }

        const finishDisable = () => {
            this.selectedFingoMode = 'local';
            if (State && typeof State.updateSettings === 'function') {
                State.updateSettings({ fingoCustomMode: false });
            }
            this._renderFingoSettingsPanel();
            this.fingoModeAnimating = false;
        };

        this.fingoModeAnimating = true;
        if (this.fingoCustomOptionsWrapEl) {
            this.fingoCustomOptionsWrapEl.classList.remove('anim-in');
            this.fingoCustomOptionsWrapEl.classList.add('anim-out');
            setTimeout(finishDisable, 430);
        } else {
            finishDisable();
        }
    },

    _showOobeFingoCustomRiskDialog() {
        return new Promise((resolve) => {
            if (typeof FluentUI === 'undefined' || !FluentUI || typeof FluentUI.Dialog !== 'function') {
                resolve(false);
                return;
            }

            let timer = null;
            const dialogRef = FluentUI.Dialog({
                type: 'warning',
                title: this._fingoText(
                    'settings.fingo-custom-risk-title',
                    '启用自定义 API 模式风险提示',
                    'Custom API Mode Risk Notice'
                ),
                content: `<div class="fingo-custom-risk-content">${this._fingoText(
                    'settings.fingo-custom-risk-content',
                    '你正在启用自定义 API 模式。该模式会把请求发送到第三方服务，可能产生费用与数据外发风险。<br><br>建议：<br>1. 为 API 设置额度上限与告警。<br>2. 优先使用临时 Key 或低权限 Key，并定期轮换。<br>3. 不要在共享设备长期保存 Key。<br><br>RynoOS 仅提供本地工具，不托管第三方 API 服务，不对因密钥泄露、额度超支、账号封禁或第三方服务异常导致的损失承担责任。继续即表示你已理解并自行承担相关风险。',
                    'You are enabling custom API mode. Requests will be sent to third-party services, which may cause billing and data exposure risks.<br><br>Recommendations:<br>1. Set API budget limits and alerts.<br>2. Prefer temporary or low-privilege keys and rotate them regularly.<br>3. Avoid keeping keys on shared devices.<br><br>RynoOS only provides local tooling and does not host third-party API services. RynoOS is not responsible for losses caused by key leakage, quota overrun, account restrictions, or third-party service failures. Continuing means you understand and accept these risks.'
                )}</div>`,
                closeOnOverlay: false,
                buttons: [
                    { text: this._fingoText('cancel', '取消', 'Cancel'), variant: 'secondary', value: 'cancel' },
                    { text: this._fingoText('settings.fingo-custom-risk-ack', '我已知晓', 'I Understand'), variant: 'primary', value: 'confirm' }
                ],
                onClose: (result) => {
                    if (timer) clearInterval(timer);
                    resolve(result === 'confirm');
                }
            });

            const buttons = dialogRef?.dialog?.querySelectorAll('.fluent-dialog-footer .fluent-btn');
            const confirmBtn = buttons && buttons.length ? buttons[buttons.length - 1] : null;
            if (!confirmBtn) return;

            const textEl = confirmBtn.querySelector('.fluent-btn-text');
            const setConfirmText = (txt) => {
                if (textEl) textEl.textContent = txt;
                else confirmBtn.textContent = txt;
            };

            let remaining = 10;
            confirmBtn.disabled = true;
            setConfirmText(this._fingoText(
                'settings.fingo-custom-risk-ack-countdown',
                '我已知晓（{seconds}s）',
                'I Understand ({seconds}s)'
            ).replace('{seconds}', remaining));

            timer = setInterval(() => {
                remaining -= 1;
                if (remaining > 0) {
                    setConfirmText(this._fingoText(
                        'settings.fingo-custom-risk-ack-countdown',
                        '我已知晓（{seconds}s）',
                        'I Understand ({seconds}s)'
                    ).replace('{seconds}', remaining));
                    return;
                }
                clearInterval(timer);
                confirmBtn.disabled = false;
                setConfirmText(this._fingoText('settings.fingo-custom-risk-ack', '我已知晓', 'I Understand'));
            }, 1000);
        });
    },

    _showOobeStrictCspChoiceDialog() {
        return new Promise((resolve) => {
            if (typeof FluentUI === 'undefined' || !FluentUI || typeof FluentUI.Dialog !== 'function') {
                resolve(false);
                return;
            }

            FluentUI.Dialog({
                type: 'warning',
                title: this._fingoText(
                    'settings.strict-csp-optin-title',
                    '开启禁用内联脚本',
                    'Enable Inline Script Blocking'
                ),
                content: `<div class="fingo-custom-risk-content">${this._fingoText(
                    'settings.strict-csp-optin-content',
                    '是否同时开启「禁用内联脚本」？开启后会启用真实 CSP，可进一步增强 API Key 安全性。',
                    'Do you want to enable "Disable Inline Scripts" too? This will enable real CSP and further improve API key security.'
                )}</div>`,
                closeOnOverlay: false,
                buttons: [
                    { text: this._fingoText('settings.strict-csp-optin-skip', '暂不开启', 'Not Now'), variant: 'secondary', value: 'skip' },
                    { text: this._fingoText('settings.strict-csp-optin-enable', '立即开启', 'Enable Now'), variant: 'primary', value: 'enable' }
                ],
                onClose: (result) => {
                    resolve(result === 'enable');
                }
            });
        });
    },

    _renderOobeFingoCustomOptions() {
        const wrap = document.createElement('div');
        wrap.className = 'oobe-fingo-custom-options';

        const providerItem = FluentUI.SettingItem({
            label: this._fingoText('settings.fingo-provider', 'API Provider', 'API Provider'),
            control: FluentUI.Select({
                options: [
                    { value: 'openai', label: 'OpenAI' },
                    {
                        value: 'siliconflow',
                        label: this._isZh() ? this._tw('\u7845\u57fa\u6d41\u52a8 (SiliconFlow)') : 'SiliconFlow'
                    }
                ],
                value: State?.settings?.fingoProvider || 'openai',
                onChange: (v) => {
                    if (State && typeof State.updateSettings === 'function') {
                        State.updateSettings({ fingoProvider: v });
                    }
                }
            })
        });
        providerItem.style.setProperty('--fingo-stagger-index', '0');
        wrap.appendChild(providerItem);

        const saveModeItem = FluentUI.SettingItem({
            label: this._fingoText('settings.fingo-key-save-mode', 'API Key Save Mode', 'API Key Save Mode'),
            description: this._fingoText('settings.fingo-key-save-mode-desc', 'Temporary mode clears key after closing page.', 'Temporary mode clears key after closing page.'),
            control: FluentUI.Select({
                options: [
                    { value: 'temporary', label: this._fingoText('settings.fingo-key-mode-temporary', 'Temporary', 'Temporary') },
                    { value: 'permanent', label: this._fingoText('settings.fingo-key-mode-permanent', 'Permanent', 'Permanent') }
                ],
                value: State?.settings?.fingoApiSaveMode === 'permanent' ? 'permanent' : 'temporary',
                onChange: (v) => {
                    if (State && typeof State.updateSettings === 'function') {
                        State.updateSettings({ fingoApiSaveMode: v });
                    }
                }
            })
        });
        saveModeItem.style.setProperty('--fingo-stagger-index', '1');
        wrap.appendChild(saveModeItem);

        const keyWrapper = document.createElement('div');
        keyWrapper.className = 'fluent-setting-item oobe-fingo-key-item';
        keyWrapper.style.setProperty('--fingo-stagger-index', '2');

        const keyLabel = document.createElement('div');
        keyLabel.className = 'fluent-setting-item-label';
        keyLabel.textContent = this._fingoText('settings.fingo-apikey', 'API Key', 'API Key');

        const keyRow = document.createElement('div');
        keyRow.className = 'oobe-fingo-key-row';

        const currentStorageType = (typeof Fingo !== 'undefined' && typeof Fingo.getApiKeyStorageType === 'function')
            ? Fingo.getApiKeyStorageType()
            : (State?.settings?.fingoApiStorageType || 'none');
        const sessionKey = (typeof Fingo !== 'undefined' && typeof Fingo.getSessionApiKey === 'function')
            ? (Fingo.getSessionApiKey() || '')
            : '';
        const encryptedLocked = currentStorageType === 'permanent-encrypted' && !sessionKey;
        const uiKeyValue = (typeof Fingo !== 'undefined' && typeof Fingo.getSessionApiKey === 'function')
            ? (Fingo.getSessionApiKey() || '')
            : '';

        const keyInput = FluentUI.Input({
            type: 'password',
            placeholder: encryptedLocked
                ? this._fingoText('settings.fingo-key-encrypted-placeholder', 'API Key is encrypted. Decrypt before use.', 'API Key is encrypted. Decrypt before use.')
                : this._fingoText('settings.fingo-apikey-placeholder', 'Enter your API Key', 'Enter your API Key'),
            value: uiKeyValue
        });

        const saveBtn = FluentUI.Button({
            text: this._fingoText('settings.fingo-save', 'Save', 'Save'),
            variant: 'primary',
            onClick: async () => {
                const val = String(keyInput.getValue ? keyInput.getValue() : '').trim();
                if (!val) {
                    if (encryptedLocked) {
                        FluentUI.Toast({
                            title: this._fingoText('settings.fingo', 'Daola AI', 'Daola AI'),
                            message: this._fingoText('settings.fingo-key-encrypted-use-tip', 'API Key is encrypted. Decrypt it or overwrite with a new key.', 'API Key is encrypted. Decrypt it or overwrite with a new key.'),
                            type: 'info'
                        });
                        return;
                    }
                    if (typeof Fingo !== 'undefined' && typeof Fingo.clearApiKey === 'function') {
                        Fingo.clearApiKey();
                    } else if (State && typeof State.updateSettings === 'function') {
                        State.updateSettings({ fingoApiKey: '', fingoApiEncrypted: null, fingoApiStorageType: 'none' });
                    }
                    FluentUI.Toast({
                        title: this._fingoText('settings.fingo', 'Daola AI', 'Daola AI'),
                        message: this._fingoText('settings.fingo-key-cleared', 'API Key cleared.', 'API Key cleared.'),
                        type: 'success'
                    });
                    this._renderFingoSettingsPanel();
                    return;
                }

                const saveMode = State?.settings?.fingoApiSaveMode === 'permanent' ? 'permanent' : 'temporary';
                if (saveMode === 'temporary') {
                    if (typeof Fingo !== 'undefined' && typeof Fingo.saveApiKeyTemporary === 'function') {
                        Fingo.saveApiKeyTemporary(val);
                    } else if (State && typeof State.updateSettings === 'function') {
                        State.updateSettings({ fingoApiKey: '', fingoApiEncrypted: null, fingoApiStorageType: 'session' });
                    }
                    FluentUI.Toast({
                        title: this._fingoText('settings.fingo', 'Daola AI', 'Daola AI'),
                        message: this._fingoText('settings.fingo-temp-saved', 'API Key saved temporarily.', 'API Key saved temporarily.'),
                        type: 'success'
                    });
                    this._renderFingoSettingsPanel();
                    return;
                }

                this._handleOobeFingoPermanentSave(val);
            }
        });

        const clearBtn = FluentUI.Button({
            text: this._fingoText('settings.fingo-clear-key', 'Clear API Key', 'Clear API Key'),
            variant: 'secondary',
            onClick: () => {
                if (typeof Fingo !== 'undefined' && typeof Fingo.clearApiKey === 'function') {
                    Fingo.clearApiKey();
                } else if (State && typeof State.updateSettings === 'function') {
                    State.updateSettings({ fingoApiKey: '', fingoApiEncrypted: null, fingoApiStorageType: 'none' });
                }
                FluentUI.Toast({
                    title: this._fingoText('settings.fingo', 'Daola AI', 'Daola AI'),
                    message: this._fingoText('settings.fingo-key-cleared', 'API Key cleared.', 'API Key cleared.'),
                    type: 'success'
                });
                this._renderFingoSettingsPanel();
            }
        });

        keyRow.appendChild(keyInput);
        keyRow.appendChild(saveBtn);
        keyRow.appendChild(clearBtn);

        const keyStatus = document.createElement('div');
        keyStatus.className = 'fluent-setting-item-desc oobe-fingo-key-status';
        keyStatus.textContent = this._getFingoApiStorageStatusText(
            (typeof Fingo !== 'undefined' && typeof Fingo.getApiKeyStorageType === 'function')
                ? Fingo.getApiKeyStorageType()
                : (State?.settings?.fingoApiStorageType || 'none')
        );

        keyWrapper.appendChild(keyLabel);
        keyWrapper.appendChild(keyRow);
        keyWrapper.appendChild(keyStatus);
        wrap.appendChild(keyWrapper);

        this.fingoCustomOptionsWrapEl = wrap;
        return wrap;
    },

    _getFingoApiStorageStatusText(type) {
        switch (type) {
            case 'session':
                return this._fingoText('settings.fingo-key-status-session', 'Current: temporary session storage.', 'Current: temporary session storage.');
            case 'permanent-plain':
                return this._fingoText('settings.fingo-key-status-plain', 'Current: permanently stored as plain text.', 'Current: permanently stored as plain text.');
            case 'permanent-encrypted':
                return this._fingoText('settings.fingo-key-status-encrypted', 'Current: encrypted via WebCrypto.', 'Current: encrypted via WebCrypto.');
            default:
                return this._fingoText('settings.fingo-key-status-none', 'No API Key stored.', 'No API Key stored.');
        }
    },

    _promptOobeFingoEncryptPassphrase() {
        return new Promise((resolve) => {
            FluentUI.InputDialog({
                title: this._fingoText('settings.fingo-encrypt-passphrase-title', 'Set Encryption Passphrase', 'Set Encryption Passphrase'),
                placeholder: this._fingoText('settings.fingo-encrypt-passphrase-placeholder', 'At least 8 characters', 'At least 8 characters'),
                inputType: 'password',
                minLength: 8,
                validateFn: (value) => value.length >= 8 || this._fingoText('settings.fingo-encrypt-passphrase-error', 'Passphrase must be at least 8 characters.', 'Passphrase must be at least 8 characters.'),
                confirmText: this._fingoText('ok', 'OK', 'OK'),
                cancelText: this._fingoText('cancel', 'Cancel', 'Cancel'),
                onConfirm: (passphrase) => resolve(passphrase),
                onCancel: () => resolve(null)
            });
        });
    },

    _handleOobeFingoPermanentSave(apiKey) {
        FluentUI.Dialog({
            type: 'warning',
            title: this._fingoText('settings.fingo-perm-save-title', 'Save API Key Permanently', 'Save API Key Permanently'),
            content: this._fingoText('settings.fingo-perm-save-content', 'Permanent API Key storage is risky. Only WebCrypto-encrypted storage is allowed now.', 'Permanent API Key storage is risky. Only WebCrypto-encrypted storage is allowed now.'),
            buttons: [
                { text: this._fingoText('cancel', 'Cancel', 'Cancel'), variant: 'secondary', value: 'cancel' },
                { text: this._fingoText('settings.fingo-perm-save-encrypted', 'Use WebCrypto Encryption', 'Use WebCrypto Encryption'), variant: 'primary', value: 'encrypted' }
            ],
            onClose: async (result) => {
                if (result !== 'encrypted') return;

                const passphrase = await this._promptOobeFingoEncryptPassphrase();
                if (!passphrase) return;

                try {
                    if (typeof Fingo !== 'undefined' && typeof Fingo.saveApiKeyPermanentEncrypted === 'function') {
                        await Fingo.saveApiKeyPermanentEncrypted(apiKey, passphrase);
                    } else {
                        throw new Error(this._fingoText('settings.fingo-webcrypto-unavailable', 'WebCrypto is unavailable.', 'WebCrypto is unavailable.'));
                    }
                    FluentUI.Toast({
                        title: this._fingoText('settings.fingo', 'Daola AI', 'Daola AI'),
                        message: this._fingoText('settings.fingo-perm-encrypted-saved', 'API Key saved with encryption.', 'API Key saved with encryption.'),
                        type: 'success'
                    });
                    this._renderFingoSettingsPanel();
                } catch (error) {
                    FluentUI.Toast({
                        title: this._fingoText('settings.fingo', 'Daola AI', 'Daola AI'),
                        message: error?.message || this._fingoText('settings.fingo-webcrypto-unavailable', 'WebCrypto is unavailable.', 'WebCrypto is unavailable.'),
                        type: 'error'
                    });
                }
            }
        });
    },

    async _applySelections() {
        const { fallbackName, fallbackEmail } = this._getProfileFallbacks();
        const name = String(this.selectedUserName || '').trim();
        const email = String(this.selectedUserEmail || '').trim();
        const avatar = String(this.selectedUserAvatar || '').trim() || 'Theme/Profile_img/UserAva.jpg';

        const updates = {
            theme: this.selectedTheme,
            enableWindowBlur: this.selectedWindowBlur,
            accentColor: this.selectedAccentColor,
            accentColorAuto: false,
            autoEnterFullscreen: this.selectedAutoFullscreen,
            fingoCustomMode: this.selectedFingoMode === 'custom',
            userName: name || fallbackName,
            userEmail: this._isValidEmail(email) ? email : fallbackEmail,
            userAvatar: avatar
        };

        const pinInput = document.getElementById('oobe-pin-input');
        const pin = pinInput ? String(pinInput.value || '').trim() : '';
        if (pin && pin.length >= 4 && pin.length <= 10) {
            updates.pin = pin;
        }

        if (State && typeof State.updateSettings === 'function') {
            State.updateSettings(updates);
            if (typeof State.setWallpaper === 'function') {
                try {
                    await State.setWallpaper('desktop', this.selectedWallpaper, {
                        sourceType: /^https?:/i.test(String(this.selectedWallpaper || '')) ? 'bing' : 'oobe'
                    });
                } catch (error) {
                    console.warn('[OOBE] Wallpaper cache failed; using the built-in default.', error);
                    await State.setWallpaper('desktop', 'Theme/Picture/Mountain-water-4K.png', { sourceType: 'built-in' });
                }
            } else {
                State.updateSettings({ wallpaperDesktop: this.selectedWallpaper });
            }
        }

        if (this.selectedLang && I18n && typeof I18n.setLanguage === 'function') {
            I18n.setLanguage(this.selectedLang);
        }
    },

    _resetTempFingoChat() {
        if (this.fingoMessagesEl) {
            this.fingoMessagesEl.innerHTML = '';
        }
        if (this.fingoHistoryEl) {
            this.fingoHistoryEl.innerHTML = '';
        }
        if (this.fingoPreviewContentEl) {
            this.fingoPreviewContentEl.classList.remove('fingo-expanding', 'fingo-collapsing');
            this.fingoPreviewContentEl.classList.add('fingo-empty');
        }
        this.fingoInputOnlyMode = true;
        this.tempFingoPendingAction = null;
        this.oobeForceRestarting = false;
        if (this.fingoInputEl) {
            this.fingoInputEl.value = '';
            this.fingoInputEl.placeholder = this._dict().fingoInputPlaceholder;
        }
    },

    _enterTempFingoConversation() {
        if (!this.fingoPreviewContentEl || !this.fingoInputOnlyMode) return;
        this.fingoInputOnlyMode = false;
        this.fingoPreviewContentEl.classList.remove('fingo-empty');

        if (this.fingoMessagesEl && !this.fingoMessagesEl.children.length) {
            this._appendTempFingoMessage(this._dict().fingoWelcome, 'bot');
        }
    },

    _appendTempFingoMessage(text, type) {
        if (!this.fingoMessagesEl || !text) return;
        const normalizedType = type === 'user' ? 'user' : 'bot';
        let msg = null;

        if (typeof Fingo !== 'undefined' && Fingo && typeof Fingo._createMessageElement === 'function') {
            try {
                msg = Fingo._createMessageElement.call(Fingo, text, normalizedType);
            } catch (_) {
                msg = null;
            }
        }

        if (!msg) {
            msg = document.createElement('div');
            msg.className = `fingo-msg fingo-msg-${normalizedType}`;
            const textEl = document.createElement('div');
            textEl.className = 'fingo-msg-text';
            textEl.textContent = String(text);
            msg.appendChild(textEl);
        }

        this.fingoMessagesEl.appendChild(msg);
        this.fingoMessagesEl.scrollTop = this.fingoMessagesEl.scrollHeight;
    },

    _collectTempFingoHistory(limit = 8) {
        if (!this.fingoMessagesEl) return [];
        const nodes = Array.from(this.fingoMessagesEl.querySelectorAll('.fingo-msg'));
        const messages = [];

        nodes.forEach((node) => {
            const textEl = node.querySelector('.fingo-msg-text');
            const content = String(textEl?.textContent || '').trim();
            if (!content) return;
            const role = node.classList.contains('fingo-msg-user') ? 'user' : 'assistant';
            messages.push({ role, content });
        });

        if (!messages.length) return [];
        return messages.slice(-Math.max(0, limit));
    },

    /** Blocked OOBE command keys — these require the full system. */
    _OOBE_BLOCKED_COMMANDS: ['openApp', 'install', 'uninstall', 'repair'],

    async _buildTempFingoReply(rawText) {
        const text = String(rawText || '').trim();
        if (!text) return this._dict().fingoFallback;

        if (this._isOobeForceRestartIntent(text)) {
            this.tempFingoPendingAction = null;
            this._triggerOobeForceRestart();
            return this._isZh()
                ? this._tw('已触发彩蛋：正在强制重启，系统将再次进入 OOBE。')
                : 'Easter egg triggered: forcing restart. The system will enter OOBE again.';
        }

        const pendingReply = this._handleTempFingoPending(text);
        if (typeof pendingReply === 'string' && pendingReply.trim()) {
            return pendingReply;
        }

        const useCustomApi = this.selectedFingoMode === 'custom' || State?.settings?.fingoCustomMode === true;
        if (useCustomApi && typeof Fingo !== 'undefined' && Fingo) {
            try {
                const apiKey = typeof Fingo.getApiKeyForRequest === 'function'
                    ? await Fingo.getApiKeyForRequest()
                    : null;
                if (!apiKey) {
                    return this._isZh()
                        ? this._tw('API 错误，请检查 API Key 是否正确。请先在 Daola AI 设置中填写有效 Key。')
                        : 'API error, please check your API Key. Set a valid key in Daola AI settings first.';
                }

                if (typeof Fingo.requestCustomApiReply === 'function') {
                    const provider = State?.settings?.fingoProvider || 'openai';
                    const history = this._collectTempFingoHistory(8);
                    if (history.length > 0) {
                        const last = history[history.length - 1];
                        if (last.role === 'user' && last.content === text) {
                            history.pop();
                        }
                    }
                    const reply = await Fingo.requestCustomApiReply(text, apiKey, {
                        provider,
                        history,
                        lang: this._langCode()
                    });
                    if (typeof reply === 'string' && reply.trim()) {
                        return reply;
                    }
                }
            } catch (error) {
                const fallback = this._isZh()
                    ? this._tw('API 调用失败，请检查网络和 Key 配置。')
                    : 'API request failed, please check your network and API key.';
                return error?.message ? `${fallback}\n(${error.message})` : fallback;
            }
        }

        if (typeof Fingo !== 'undefined' && Fingo && typeof Fingo.buildPreviewReply === 'function') {
            try {
                const fallbackText = this._resolveFingoPayload(typeof FingoData !== 'undefined' ? FingoData.fallback : null)
                    || this._dict().fingoFallback;
                return Fingo.buildPreviewReply(text, {
                    lang: this._langCode(),
                    blockedKeys: this._OOBE_BLOCKED_COMMANDS,
                    blockedText: this._dict().fingoOobeBlocked,
                    fallbackText,
                    onAction: (action) => this._applyPreviewActionFromCommand(action)
                });
            } catch (_) {
                // fallback to local resolver below
            }
        }

        const commands = (typeof FingoData !== 'undefined' && FingoData && FingoData.commands)
            ? FingoData.commands
            : null;
        if (!commands) return this._dict().fingoFallback;

        const lower = text.toLowerCase();
        const normalized = this._normalizeFingoText(lower);
        const compact = this._compactFingoText(normalized);

        const keys = Object.keys(commands);
        for (const key of keys) {
            const cmd = commands[key];
            if (!cmd || !Array.isArray(cmd.keywords)) continue;
            for (const kw of cmd.keywords) {
                if (!this._fingoKeywordMatched(lower, normalized, compact, kw)) continue;

                /* Block certain commands in OOBE */
                if (this._OOBE_BLOCKED_COMMANDS.includes(key)) {
                    return this._dict().fingoOobeBlocked;
                }

                this._applyPreviewActionFromCommand(cmd.action);
                let reply = this._resolveFingoPayload(cmd.response);

                if ((!reply || !reply.trim()) && key === 'openApp') {
                    reply = this._resolveFingoPayload(cmd.responseNotFound) || this._dict().fingoFallback;
                }

                if (reply && reply.includes('{app}')) {
                    const appName = this._extractFingoAppName(text, cmd.keywords);
                    reply = reply.replace(/\{app\}/g, appName || 'App');
                }

                return reply || this._dict().fingoFallback;
            }
        }

        /* Try real Fingo AI if available and API key is set */
        if (typeof Fingo !== 'undefined' && Fingo && typeof Fingo.processInput === 'function') {
            try {
                const hasKey = Fingo.getSessionApiKey && Fingo.getSessionApiKey();
                if (hasKey) {
                    const result = await Fingo.processInput(text);
                    if (result && typeof result === 'string' && result.trim()) {
                        return result;
                    }
                }
            } catch (_) { /* fall through */ }
        }

        return this._resolveFingoPayload(typeof FingoData !== 'undefined' ? FingoData.fallback : null) || this._dict().fingoFallback;
    },

    _matchTempConfirmIntent(text) {
        const lower = String(text || '').toLowerCase();
        const yesWords = Array.isArray(FingoData?.confirmYes) ? FingoData.confirmYes : ['是', 'yes', 'ok', 'confirm'];
        const noWords = Array.isArray(FingoData?.confirmNo) ? FingoData.confirmNo : ['否', '不', 'no', 'cancel'];
        const isYes = yesWords.some((w) => lower.includes(String(w || '').toLowerCase()));
        const isNo = noWords.some((w) => lower.includes(String(w || '').toLowerCase()));
        return { isYes, isNo };
    },

    _handleTempFingoPending(text) {
        const pa = this.tempFingoPendingAction;
        if (!pa || !pa.type) return null;

        const { isYes, isNo } = this._matchTempConfirmIntent(text);
        if (!isYes && !isNo) {
            if (pa.type === 'offerQuickStart') {
                // Greeting suggestion is optional; continue with normal intent parsing.
                this.tempFingoPendingAction = null;
                return null;
            }
            return this._isZh() ? this._tw('请回答「是」或「否」。') : 'Please answer "yes" or "no".';
        }

        this.tempFingoPendingAction = null;

        if (isNo) {
            return this._isZh()
                ? this._tw('好的，已取消操作。')
                : 'OK, operation cancelled.';
        }

        if (pa.type === 'offerQuickStart') {
            return this._isZh()
                ? this._tw('太好了，给你一份超快上手指南：\n1. 按 Alt 打开开始菜单\n2. 按 Alt+I 打开设置\n3. 按 Alt+W 打开任务视图\n4. 想固定应用到任务栏：在开始菜单中右键应用，选「固定到任务栏」\n\n你也可以直接问我：「怎么分屏」「怎么切换语言」「怎么安装应用」。')
                : 'Great. Here is a quick-start guide:\n1. Press Alt to open Start Menu\n2. Press Alt+I to open Settings\n3. Press Alt+W to open Task View\n4. To pin an app: right-click it in Start Menu, then choose "Pin to taskbar"\n\nYou can also ask me directly: "how to snap windows", "how to change language", or "how to install apps".';
        }

        if (pa.type === 'disableAutoFullscreen') {
            this.selectedAutoFullscreen = false;
            this._initThemeControls();
            return this._isZh()
                ? this._tw('已关闭开机自动网页全屏。')
                : 'Auto web fullscreen on boot is now disabled.';
        }

        return null;
    },

    _isOobeForceRestartIntent(text) {
        const lower = String(text || '').toLowerCase();
        const normalized = this._normalizeFingoText(lower);
        const compact = this._compactFingoText(normalized);
        const keywords = [
            '强制退出/关闭oobe',
            '强制退出或关闭oobe',
            '强制退出oobe',
            '强制关闭oobe',
            '关闭oobe',
            '退出oobe',
            '强制退出引导',
            '强制关闭引导',
            '关闭新手引导',
            '退出新手引导',
            'force exit oobe',
            'force close oobe',
            'force quit oobe',
            'close oobe',
            'exit oobe',
            'quit oobe',
            'restart oobe'
        ];

        return keywords.some((kw) => this._fingoKeywordMatched(lower, normalized, compact, kw));
    },

    _triggerOobeForceRestart() {
        if (this.oobeForceRestarting) return;
        this.oobeForceRestarting = true;
        try {
            localStorage.removeItem(this.STORAGE_KEY);
        } catch (_) {
            // ignore storage errors
        }

        setTimeout(() => {
            if (State && typeof State.restart === 'function') {
                State.restart();
            } else {
                window.location.reload();
            }
        }, 320);
    },

    _applyPreviewActionFromCommand(action) {
        if (typeof action !== 'string') return;

        if (action === 'offerQuickStart') {
            this.tempFingoPendingAction = { type: 'offerQuickStart' };
            return;
        }

        if (action === 'setTheme:dark') {
            this.selectedTheme = 'dark';
            this._initThemeControls();
            this._syncDesktopPreviewState();
            return;
        }

        if (action === 'setTheme:light') {
            this.selectedTheme = 'light';
            this._initThemeControls();
            this._syncDesktopPreviewState();
            return;
        }

        if (action === 'setTheme:auto') {
            const hour = new Date().getHours();
            this.selectedTheme = (hour >= 18 || hour < 6) ? 'dark' : 'light';
            this._initThemeControls();
            this._syncDesktopPreviewState();
            return;
        }

        if (action === 'confirmAutoFullscreen:disable') {
            this.tempFingoPendingAction = { type: 'disableAutoFullscreen' };
            return;
        }

        if (action === 'setAutoFullscreen:false') {
            this.selectedAutoFullscreen = false;
            this._initThemeControls();
            return;
        }

        if (action === 'setAutoFullscreen:true') {
            this.selectedAutoFullscreen = true;
            this._initThemeControls();
            return;
        }

        if (action === 'openSettings:time-language') {
            this._setStep(1);
            return;
        }

        if (action === 'openSettings:fingo') {
            this._setStep(4);
            return;
        }

        if (action === 'openSettings:privacy') {
            this._setStep(5);
        }
    },

    _resolveFingoPayload(payload) {
        if (!payload) return '';

        if (typeof Fingo !== 'undefined' && Fingo && typeof Fingo._resolveResponse === 'function') {
            try {
                const text = Fingo._resolveResponse.call(Fingo, payload);
                if (typeof text === 'string' && text.trim()) {
                    return text;
                }
            } catch (_) {
                // fallback to local resolver
            }
        }

        const lang = this._langCode();
        if (typeof payload === 'string') return payload;
        if (Array.isArray(payload)) {
            if (!payload.length) return '';
            return payload[Math.floor(Math.random() * payload.length)] || '';
        }
        if (typeof payload === 'object') {
            const localized = payload[lang] ?? payload.zh ?? payload.en ?? '';
            if (Array.isArray(localized)) {
                if (!localized.length) return '';
                return localized[Math.floor(Math.random() * localized.length)] || '';
            }
            if (typeof localized === 'string') return localized;
        }
        return '';
    },

    _extractFingoAppName(text, keywords) {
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
        return app || (this._isZh() ? this._tw('应用') : 'app');
    },

    _normalizeFingoText(text) {
        if (typeof Fingo !== 'undefined' && Fingo && typeof Fingo._normalizeInputText === 'function') {
            try {
                return Fingo._normalizeInputText.call(Fingo, text);
            } catch (_) {
                return text;
            }
        }
        return text;
    },

    _compactFingoText(text) {
        const punctRegex = /[\s.,!?，。！？:;；：“”"'`~()\[\]{}<>《》、/\\|_-]+/g;
        if (typeof Fingo !== 'undefined' && Fingo && typeof Fingo._compactText === 'function') {
            try {
                return Fingo._compactText.call(Fingo, text);
            } catch (_) {
                return String(text || '').replace(punctRegex, '');
            }
        }
        return String(text || '').replace(punctRegex, '');
    },

    _fingoKeywordMatched(lower, normalized, compact, keyword) {
        if (typeof Fingo !== 'undefined' && Fingo && typeof Fingo._keywordMatched === 'function') {
            try {
                return Fingo._keywordMatched.call(Fingo, lower, normalized, compact, keyword);
            } catch (_) {
                // fallback below
            }
        }
        const kw = String(keyword || '').toLowerCase().trim();
        if (!kw) return false;
        const compactKw = kw.replace(/[\s.,!?，。！？:;；：“”"'`~()\[\]{}<>《》、/\\|_-]+/g, '');
        return lower.includes(kw) || normalized.includes(kw) || compact.includes(compactKw);
    },

    _refreshTexts() {
        if (!this.element) return;
        const d = this._dict();

        const setText = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        setText('oobe-title-language', d.languageTitle);
        setText('oobe-subtitle-language', d.languageSubtitle);
        setText('oobe-title-theme', d.themePageTitle);
        setText('oobe-subtitle-theme', d.themePageSubtitle);
        setText('oobe-theme-title', d.themeTitle);
        setText('oobe-wallpaper-title', d.wallpaperTitle);
        setText('oobe-window-blur-title', d.windowBlurTitle);
        setText('oobe-window-blur-desc', d.windowBlurDesc);
        setText('oobe-auto-fullscreen-title', d.autoFullscreenTitle);
        setText('oobe-auto-fullscreen-desc', d.autoFullscreenDesc);
        setText('oobe-title-accent', d.accentPageTitle);
        setText('oobe-subtitle-accent', d.accentPageSubtitle);
        setText('oobe-accent-current-title', d.accentCurrentTitle);
        setText('oobe-custom-color-title', d.customColorTitle);
        setText('oobe-custom-color-desc', d.customColorDesc);
        setText('oobe-title-fingo', d.fingoPageTitle);
        setText('oobe-subtitle-fingo', d.fingoPageSubtitle);
        setText('oobe-fingo-title', this._fingoText('settings.fingo-title', 'Daola AI', 'Daola AI'));
        setText('oobe-title-user', d.userPageTitle);
        setText('oobe-subtitle-user', d.userPageSubtitle);
        setText('oobe-user-avatar-title', d.userAvatarTitle);
        setText('oobe-user-name-title', d.userNameTitle);
        setText('oobe-user-email-title', d.userEmailTitle);
        setText('oobe-title-password', d.passwordPageTitle);
        setText('oobe-subtitle-password', d.passwordPageSubtitle);
        setText('oobe-pin-title', d.pinTitle);

        // 儿童模式步骤文案（zh/en/th/ja/zh-TW）
        setText('oobe-title-import', d.importPageTitle);
        setText('oobe-subtitle-import', d.importPageSubtitle);
        setText('oobe-import-ask-title', d.importAskTitle);
        setText('oobe-import-desc', d.importDesc);
        setText('oobe-import-yes-title', d.importYes);
        setText('oobe-import-no-title', d.importNo);
        setText('oobe-import-pick-text', d.importPick);
        setText('oobe-title-child', d.childPageTitle);
        setText('oobe-subtitle-child', d.childPageSubtitle);
        setText('oobe-child-ask-title', d.childAskTitle);
        setText('oobe-child-no-title', d.childNoTitle);
        setText('oobe-child-yes-title', d.childYesTitle);
        setText('oobe-child-privacy-note-title', d.childPrivacyNoteTitle);
        setText('oobe-child-privacy-note', d.childPrivacyNote);
        setText('oobe-title-parent', d.parentPageTitle);
        setText('oobe-subtitle-parent', d.parentPageSubtitle);
        setText('oobe-parent-ask-title', d.parentAskTitle);
        setText('oobe-parent-no-title', d.parentNoTitle);
        setText('oobe-parent-yes-title', d.parentYesTitle);
        setText('oobe-title-parent-setup', d.parentSetupPageTitle);
        setText('oobe-subtitle-parent-setup', d.parentSetupPageSubtitle);
        setText('oobe-parent-password-title', d.parentPasswordTitle);
        setText('oobe-parent-password-confirm-title', d.parentPasswordConfirmTitle);
        setText('oobe-parent-privacy-title', d.parentPrivacyTitle);
        setText('oobe-parent-privacy-text', d.parentPrivacyText);

        setText('oobe-completion-title', d.completionTitle);
        setText('oobe-completion-subtitle', d.completionSubtitle);
        setText('oobe-enter-desktop', d.enterDesktop);
        this._refreshMemoryStep();
        this._syncCompletionGreeting();

        const pinInput = document.getElementById('oobe-pin-input');
        if (pinInput) pinInput.placeholder = d.pinPlaceholder;
        if (this.userNameInputEl) this.userNameInputEl.placeholder = d.userNamePlaceholder;
        if (this.userEmailInputEl) this.userEmailInputEl.placeholder = d.userEmailPlaceholder;
        if (this.userAvatarUploadBtnEl) this.userAvatarUploadBtnEl.textContent = d.userUploadAvatar;
        if (this.userAvatarResetBtnEl) this.userAvatarResetBtnEl.textContent = d.userResetAvatar;
        const uploadWallpaperText = document.querySelector('#oobe-upload-wallpaper .fluent-btn-text');
        if (uploadWallpaperText) uploadWallpaperText.textContent = d.wallpaperUpload;

        const langZhTitle = this.element.querySelector('[data-lang="zh"] .oobe-option-title');
        const langZhDesc = this.element.querySelector('[data-lang="zh"] .oobe-option-desc');
        const langEnTitle = this.element.querySelector('[data-lang="en"] .oobe-option-title');
        const langEnDesc = this.element.querySelector('[data-lang="en"] .oobe-option-desc');
        const langMsTitle = this.element.querySelector('[data-lang="ms"] .oobe-option-title');
        const langMsDesc = this.element.querySelector('[data-lang="ms"] .oobe-option-desc');
        if (langZhTitle) langZhTitle.textContent = d.langZhTitle;
        if (langZhDesc) langZhDesc.textContent = d.langZhDesc;
        if (langEnTitle) langEnTitle.textContent = d.langEnTitle;
        if (langEnDesc) langEnDesc.textContent = d.langEnDesc;
        if (langMsTitle) langMsTitle.textContent = d.langMsTitle || 'Bahasa Melayu';
        if (langMsDesc) langMsDesc.textContent = d.langMsDesc || 'Untuk pengguna Bahasa Melayu';

        this._initThemeControls();
        ['oobe-next-1', 'oobe-next-memory', 'oobe-next-car', 'oobe-next-2', 'oobe-next-3', 'oobe-next-4', 'oobe-next-5', 'oobe-next-18'].forEach((id) => {
            const button = document.getElementById(id);
            if (!button) return;
            button.title = d.next;
            button.setAttribute('aria-label', d.next);
        });
        ['oobe-back-1', 'oobe-back-memory', 'oobe-back-car', 'oobe-back-2', 'oobe-back-3', 'oobe-back-4', 'oobe-back-5', 'oobe-back-6', 'oobe-back-16', 'oobe-back-17', 'oobe-back-18'].forEach((id) => {
            const button = document.getElementById(id);
            if (button) button.title = d.back;
        });
        const finishButton = document.getElementById('oobe-finish');
        if (finishButton) {
            finishButton.title = d.finish;
            finishButton.setAttribute('aria-label', d.finish);
        }
        const enterDesktopButton = document.getElementById('oobe-enter-desktop');
        if (enterDesktopButton) {
            enterDesktopButton.disabled = false;
            enterDesktopButton.setAttribute('aria-label', d.enterDesktop);
        }

        if (this.welcomeBrandTextEl) {
            this.welcomeBrandTextEl.textContent = this._isZh()
                ? this._tw('RynoOS 青山湖')
                : 'RynoOS Qingshan Lake';
        }
        this.welcomeCopyEl?.classList.toggle('is-english', !this._isZh());
        if (this.welcomeNextEl) {
            this.welcomeNextEl.textContent = this._isZh()
                ? this._tw('单击任意位置以继续')
                : 'Click anywhere to continue';
        }

        if (this.fingoInputEl) {
            this.fingoInputEl.placeholder = d.fingoInputPlaceholder;
        }

        this.element.querySelectorAll('.oobe-live-login-card .login-submit').forEach((btn) => {
            btn.textContent = d.previewLogin;
        });

        this._renderFingoSettingsPanel();
        this._syncUserStepState();
        this._syncDesktopPreviewState();
        this._updatePreloadStatusText();
    },

    _markCompleted() {
        try {
            localStorage.setItem(this.STORAGE_KEY, Date.now().toString());
        } catch (_) {
            // ignore
        }
    },

    _isZh() {
        const c = this._langCode();
        return c === 'zh' || c === 'zh-TW';
    },

    _tw(s) {
        if (this._langCode() === 'zh-TW' && typeof I18n !== 'undefined' && I18n.zhTw) {
            return I18n.zhTw(s);
        }
        return s;
    },

    _langCode() {
        return this.selectedLang || State?.settings?.language || 'zh';
    },

    _dict() {
        const lang = this._langCode();
        const userMaps = {
            en: {
                userPageTitle: 'User',
                userPageSubtitle: 'Set your avatar, user name and email.',
                userAvatarTitle: 'Avatar',
                userUploadAvatar: 'Upload Custom Avatar',
                userResetAvatar: 'Restore Default Avatar',
                userNameTitle: 'User Name',
                userNamePlaceholder: 'Enter user name',
                userEmailTitle: 'Email',
                userEmailPlaceholder: 'Enter email',
                userNameRequired: 'User name cannot be empty.',
                userEmailInvalid: 'Invalid email format.',
                userNameInvalidChars: 'User name contains invalid characters. Only letters, numbers, CJK, Thai, spaces, underscores, dashes and dots are allowed.',
                captchaTitle: 'Verify you are human',
                captchaSubtitle: 'Please click the smallest triangle',
                captchaRefresh: 'Refresh shapes',
                captchaSkip: 'Skip verification',
                legalSkip: 'Skip',
                captchaLocalNote: 'This verification runs locally. No data is uploaded.',
                captchaWrong: 'Wrong shape, please try again',
                captchaTries: '{n} attempts left',
                legalPageTitle: 'Legal & Open Source',
                legalPageSubtitle: 'Please review the terms and project links below.',
                legalTermsTitle: 'Terms & Privacy',
                legalReposTitle: 'Open Source Repositories',
                legalAgree: 'I have read and agree to the terms above.'
            },
            zh: {
                userPageTitle: '用户',
                userPageSubtitle: '设置头像、用户名和邮箱。',
                userAvatarTitle: '头像',
                userUploadAvatar: '上传自定义头像',
                userResetAvatar: '恢复默认头像',
                userNameTitle: '用户名',
                userNamePlaceholder: '请输入用户名',
                userEmailTitle: '邮箱',
                userEmailPlaceholder: '请输入邮箱',
                userNameRequired: '用户名不能为空',
                userEmailInvalid: '邮箱格式不正确',
                userNameInvalidChars: '用户名包含非法字符，仅支持字母、数字、中文、日文、泰文、空格、下划线、短横线和点',
                captchaTitle: '请验证您是真人',
                captchaSubtitle: '请点击最小的三角形符号',
                captchaRefresh: '刷新图形',
                captchaSkip: '跳过验证',
                legalSkip: '跳过',
                captchaLocalNote: '此验证在本地完成，不会上传任何数据。',
                captchaWrong: '点错了，请再试一次',
                captchaTries: '还可以尝试 {n} 次',
                legalPageTitle: '法律与开源',
                legalPageSubtitle: '请查看以下条款与项目链接。',
                legalTermsTitle: '条款与政策',
                legalReposTitle: '开源仓库',
                legalAgree: '我已阅读并同意以上条款'
            },
            'zh-TW': {
                userPageTitle: '使用者',
                userPageSubtitle: '設定頭像、使用者名稱和郵箱。',
                userAvatarTitle: '頭像',
                userUploadAvatar: '上傳自定義頭像',
                userResetAvatar: '恢復預設頭像',
                userNameTitle: '使用者名稱',
                userNamePlaceholder: '請輸入使用者名稱',
                userEmailTitle: '郵箱',
                userEmailPlaceholder: '請輸入郵箱',
                userNameRequired: '使用者名稱不能為空',
                userEmailInvalid: '郵箱格式不正確',
                userNameInvalidChars: '使用者名稱包含非法字元，僅支援字母、數字、中文、日文、泰文、空格、下劃線、短橫線和點',
                captchaTitle: '請驗證您是真人',
                captchaSubtitle: '請點選最小的三角形符號',
                captchaRefresh: '重新整理圖形',
                captchaSkip: '跳過驗證',
                legalSkip: '跳過',
                captchaLocalNote: '此驗證在本地完成，不會上傳任何資料。',
                captchaWrong: '點錯了，請再試一次',
                captchaTries: '還可以嘗試 {n} 次',
                legalPageTitle: '法律與開源',
                legalPageSubtitle: '請檢視以下條款與專案連結。',
                legalTermsTitle: '條款與政策',
                legalReposTitle: '開源倉庫',
                legalAgree: '我已閱讀並同意以上條款',
            },



            ms: {
                userPageTitle: 'Pengguna',
                userPageSubtitle: 'Tetapkan avatar, nama pengguna dan e-mel anda.',
                userAvatarTitle: 'Avatar',
                userUploadAvatar: 'Muat Naik Avatar Tersuai',
                userResetAvatar: 'Pulihkan Avatar Lalai',
                userNameTitle: 'Nama Pengguna',
                userNamePlaceholder: 'Masukkan nama pengguna',
                userEmailTitle: 'E-mel',
                userEmailPlaceholder: 'Masukkan e-mel',
                userNameRequired: 'Nama pengguna tidak boleh kosong.',
                userEmailInvalid: 'Format e-mel tidak sah.',
                userNameInvalidChars: 'Nama pengguna mengandungi aksara tidak sah. Hanya huruf, nombor, CJK, Thai, ruang, garis bawah, sempang dan titik dibenarkan.',
                captchaTitle: 'Sahkan anda bukan bot',
                captchaSubtitle: 'Sila klik segi tiga yang paling kecil',
                captchaRefresh: 'Muat semula bentuk',
                captchaSkip: 'Langkau pengesahan',
                legalSkip: 'Langkau',
                captchaLocalNote: 'Pengesahan ini berjalan secara tempatan. Tiada data dimuat naik.',
                captchaWrong: 'Bentuk salah, sila cuba lagi',
                captchaTries: '{n} percubaan lagi',
                legalPageTitle: 'Undang-undang & Sumber Terbuka',
                legalPageSubtitle: 'Sila semak terma dan pautan projek di bawah.',
                legalTermsTitle: 'Terma & Privasi',
                legalReposTitle: 'Repositori Sumber Terbuka',
                legalAgree: 'Saya telah membaca dan bersetuju dengan terma di atas.'
            },
            th: {
                userPageTitle: 'ผู้ใช้',                userPageSubtitle: 'ตั้งค่ารูปประจำตัว ชื่อผู้ใช้ และอีเมล',
                userAvatarTitle: 'รูปประจำตัว',
                userUploadAvatar: 'อัปโหลดรูปที่กำหนดเอง',
                userResetAvatar: 'คืนค่ารูปเริ่มต้น',
                userNameTitle: 'ชื่อผู้ใช้',
                userNamePlaceholder: 'กรอกชื่อผู้ใช้',
                userEmailTitle: 'อีเมล',
                userEmailPlaceholder: 'กรอกอีเมล',
                userNameRequired: 'ชื่อผู้ใช้ต้องไม่ว่าง',
                userEmailInvalid: 'รูปแบบอีเมลไม่ถูกต้อง',
                userNameInvalidChars: 'ชื่อผู้ใช้มีอักขระที่ไม่ถูกต้อง อนุญาตเฉพาะตัวอักษร ตัวเลข ภาษาไทย ช่องว่าง _ - และ .',
                captchaTitle: 'โปรดยืนยันว่าคุณเป็นมนุษย์',
                captchaSubtitle: 'กรุณาคลิกรูปสามเหลี่ยมที่เล็กที่สุด',
                captchaRefresh: 'สุ่มรูปใหม่',
                captchaSkip: 'ข้ามการยืนยัน',
                legalSkip: 'ข้าม',
                captchaLocalNote: 'การยืนยันนี้ทำงานในเครื่องของคุณ ไม่มีการอัปโหลดข้อมูลใด ๆ',
                captchaWrong: 'คลิกผิด กรุณาลองอีกครั้ง',
                captchaTries: 'เหลืออีก {n} ครั้ง',
                legalPageTitle: 'ข้อกฎหมายและโอเพ่นซอร์ส',
                legalPageSubtitle: 'โปรดตรวจสอบข้อกำหนดและลิงก์โปรเจกต์ด้านล่าง',
                legalTermsTitle: 'ข้อกำหนดและความเป็นส่วนตัว',
                legalReposTitle: 'ที่เก็บโค้ดโอเพ่นซอร์ส',
                legalAgree: 'ฉันได้อ่านและยอมรับข้อกำหนดข้างต้นแล้ว'
            },
            ja: {
                userPageTitle: 'ユーザー',
                userPageSubtitle: 'アバター、ユーザー名、メールアドレスを設定します。',
                userAvatarTitle: 'アバター',
                userUploadAvatar: 'カスタムアバターをアップロード',
                userResetAvatar: 'デフォルトアバターに戻す',
                userNameTitle: 'ユーザー名',
                userNamePlaceholder: 'ユーザー名を入力',
                userEmailTitle: 'メールアドレス',
                userEmailPlaceholder: 'メールアドレスを入力',
                userNameRequired: 'ユーザー名は必須です。',
                userEmailInvalid: 'メールアドレスの形式が正しくありません。',
                userNameInvalidChars: 'ユーザー名に使用できない文字が含まれています。使用できるのは文字・数字・日本語・スペース・_ - . のみです。',
                captchaTitle: 'あなたが人間であることを確認してください',
                captchaSubtitle: '一番小さい三角形をクリックしてください',
                captchaRefresh: '図形を再表示',
                captchaSkip: '確認をスキップ',
                legalSkip: 'スキップ',
                captchaLocalNote: 'この確認は端末内で行われ、データは一切アップロードされません。',
                captchaWrong: '違います。もう一度お試しください',
                captchaTries: 'あと {n} 回試せます',
                legalPageTitle: '法務とオープンソース',
                legalPageSubtitle: '以下の規約とプロジェクトリンクをご確認ください。',
                legalTermsTitle: '規約とポリシー',
                legalReposTitle: 'オープンソースリポジトリ',
                legalAgree: '上記の規約を読み、同意します'
            }
        };
        const base = userMaps[lang] || userMaps.zh;
        let main;
        if (this.i18n[lang]) {
            main = this.i18n[lang];
        } else if (lang === 'zh-TW') {
            main = this._zhTwDict();
        } else {
            main = this.i18n.zh;
        }
        return { ...base, ...main };
    },

    _zhTwDict() {
        if (!this._zhTwCache && typeof I18n !== 'undefined' && I18n.zhTw) {
            const out = {};
            for (const k in this.i18n.zh) {
                const v = this.i18n.zh[k];
                out[k] = typeof v === 'string' ? I18n.zhTw(v) : v;
            }
            this._zhTwCache = out;
        }
        return this._zhTwCache || this.i18n.zh;
    },

    /* ===== Welcome animation (Step 0) ===== */

    _startWelcomeAnimationFromBootLogo(bootLogoEl) {
        if (!this.welcomeLogoEl || !bootLogoEl || typeof bootLogoEl.getBoundingClientRect !== 'function') {
            this._startWelcomeAnimation();
            return;
        }

        const startRect = bootLogoEl.getBoundingClientRect();
        if (!startRect.width || !startRect.height) {
            this._startWelcomeAnimation();
            return;
        }

        this._stopWelcomeAnimation();
        this.welcomeAnimStarted = false;
        this.welcomeTextIndex = 0;
        this.bridgeBootLogoEl = bootLogoEl;
        this.bridgeBootLogoEl.style.opacity = '0';
        this.bridgeBootLogoEl.style.visibility = 'hidden';

        this.welcomeLogoEl.classList.remove('oobe-logo-bridged');
        this.welcomeLogoEl.classList.remove('oobe-logo-shift-left', 'oobe-logo-welcome-position');
        this.welcomeLogoEl.classList.add('oobe-logo-bridging');
        this.welcomeLogoEl.classList.add('oobe-logo-bridge-target');
        const targetRect = this.welcomeLogoEl.getBoundingClientRect();
        this.welcomeLogoEl.classList.remove('oobe-logo-bridge-target');

        if (!targetRect.width || !targetRect.height) {
            this._startWelcomeAnimation();
            return;
        }

        const bridge = document.createElement('img');
        bridge.className = 'oobe-logo-bridge';
        bridge.src = bootLogoEl.currentSrc || bootLogoEl.src || this.welcomeLogoEl.currentSrc || this.welcomeLogoEl.src;
        bridge.alt = 'RynoOS';
        bridge.style.left = `${startRect.left}px`;
        bridge.style.top = `${startRect.top}px`;
        bridge.style.width = `${startRect.width}px`;
        bridge.style.height = `${startRect.height}px`;
        document.body.appendChild(bridge);
        this.logoBridgeEl = bridge;

        if (this.welcomeTextEl) {
            this.welcomeTextEl.innerHTML = '';
            this.welcomeTextEl.classList.remove('oobe-welcome-text-show');
        }
        this.welcomeNextEl?.classList.remove('is-visible');

        const animation = bridge.animate([
            {
                left: `${startRect.left}px`,
                top: `${startRect.top}px`,
                width: `${startRect.width}px`,
                height: `${startRect.height}px`,
                opacity: 1
            },
            {
                left: `${startRect.left + ((targetRect.left - startRect.left) * 0.62)}px`,
                top: `${startRect.top + ((targetRect.top - startRect.top) * 0.38) - 18}px`,
                width: `${startRect.width + ((targetRect.width - startRect.width) * 0.58)}px`,
                height: `${startRect.height + ((targetRect.height - startRect.height) * 0.58)}px`,
                opacity: 1,
                offset: 0.56
            },
            {
                left: `${targetRect.left}px`,
                top: `${targetRect.top}px`,
                width: `${targetRect.width}px`,
                height: `${targetRect.height}px`,
                opacity: 1
            }
        ], {
            duration: 900,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'forwards'
        });

        const onDone = () => {
            this._clearWelcomeLogoBridge();
            if (this.currentStep !== 0) return;
            if (this.welcomeLogoEl) {
                this.welcomeLogoEl.classList.remove('oobe-logo-bridging');
                this.welcomeLogoEl.classList.add('oobe-logo-bridged');
            }
            this._startWelcomeBrandSequence(160);
        };

        if (animation && animation.finished && typeof animation.finished.then === 'function') {
            animation.finished.then(onDone).catch(onDone);
        } else {
            this.logoBridgeTimer = setTimeout(onDone, 920);
        }
    },

    _clearWelcomeLogoBridge() {
        if (this.logoBridgeTimer) {
            clearTimeout(this.logoBridgeTimer);
            this.logoBridgeTimer = null;
        }
        if (this.logoBridgeEl && this.logoBridgeEl.parentNode) {
            this.logoBridgeEl.parentNode.removeChild(this.logoBridgeEl);
        }
        this.logoBridgeEl = null;
        this.bridgeBootLogoEl = null;
        if (this.welcomeLogoEl) {
            this.welcomeLogoEl.classList.remove('oobe-logo-bridge-target', 'oobe-logo-bridging');
        }
    },

    _startWelcomeAnimation(fromBridge = false) {
        this._stopWelcomeAnimation();
        this.welcomeAnimStarted = false;
        this.welcomeTextIndex = 0;

        /* Keep the continuation hint hidden until the first welcome word. */
        if (this.welcomeNextEl) {
            this.welcomeNextEl.classList.remove('is-visible');
        }

        /* Phase 1: logo animates in (CSS handles initial positioning) */
        if (this.welcomeLogoEl) {
            this.welcomeLogoEl.classList.remove('oobe-logo-bridging');
            this.welcomeLogoEl.classList.remove('oobe-logo-shift-left', 'oobe-logo-welcome-position');
            this.welcomeLogoEl.classList.toggle('oobe-logo-bridged', fromBridge);
            void this.welcomeLogoEl.offsetWidth;
        }
        if (this.welcomeTextEl) {
            this.welcomeTextEl.innerHTML = '';
            this.welcomeTextEl.classList.remove('oobe-welcome-text-show');
        }
        this.welcomePhaseTimer = setTimeout(() => {
            if (this.currentStep === 0) this._startWelcomeBrandSequence(160);
        }, fromBridge ? 120 : 900);
    },

    _syncWelcomeLogoPositions() {
        if (!this.welcomeLogoEl || !this.welcomeCopyEl || !this.welcomeBrandEl || !this.welcomeBrandTextEl || !this.element) return;
        const stage = this.element.querySelector('.oobe-welcome-layout');
        if (!stage) return;

        const stageRect = stage.getBoundingClientRect();
        const logoRect = this.welcomeLogoEl.getBoundingClientRect();
        if (!stageRect.width || !logoRect.width) return;

        this.welcomeBrandEl.style.width = 'max-content';
        const brandWidth = Math.ceil(this.welcomeBrandTextEl.getBoundingClientRect().width);
        this.welcomeBrandEl.style.width = '100%';
        if (!brandWidth) return;

        const brandGap = Math.max(48, Math.min(78, stageRect.width * 0.045));
        const welcomeGap = Math.max(32, Math.min(42, stageRect.width * 0.028));
        const groupWidth = logoRect.width + brandGap + brandWidth;
        const groupLeft = stageRect.left + ((stageRect.width - groupWidth) / 2);
        const copyLeft = groupLeft + logoRect.width + brandGap;
        const centeredLogoLeft = stageRect.left + ((stageRect.width - logoRect.width) / 2);
        const brandShift = groupLeft - centeredLogoLeft;

        const welcomeStyle = getComputedStyle(this.welcomeTextEl);
        const canvas = this._welcomeMeasureCanvas || (this._welcomeMeasureCanvas = document.createElement('canvas'));
        const context = canvas.getContext('2d');
        let welcomeWidth = Math.min(brandWidth, 430);
        if (context) {
            context.font = `${welcomeStyle.fontWeight} ${welcomeStyle.fontSize} ${welcomeStyle.fontFamily}`;
            welcomeWidth = Math.max(
                context.measureText('Welcome').width,
                context.measureText('欢\u00a0迎').width
            );
        }
        const welcomeLeft = copyLeft + ((brandWidth - welcomeWidth) / 2);
        const centeredLogoRight = centeredLogoLeft + logoRect.width;
        const welcomeShift = welcomeLeft - welcomeGap - centeredLogoRight;

        this.welcomeCopyEl.style.left = `${(copyLeft - stageRect.left).toFixed(2)}px`;
        this.welcomeCopyEl.style.width = `${brandWidth}px`;

        this.welcomeLogoEl.style.setProperty('--oobe-logo-brand-shift', `${brandShift.toFixed(2)}px`);
        this.welcomeLogoEl.style.setProperty('--oobe-logo-welcome-shift', `${welcomeShift.toFixed(2)}px`);
    },

    _startWelcomeBrandSequence(delay = 320) {
        if (this.welcomeBrandTextEl) {
            this.welcomeBrandTextEl.textContent = this._isZh()
                ? this._tw('RynoOS 青山湖')
                : 'RynoOS Qingshan Lake';
        }
        this.welcomeCopyEl?.classList.toggle('is-english', !this._isZh());
        if (this.welcomeBrandEl) {
            this.welcomeBrandEl.classList.remove('is-revealing', 'is-transforming', 'is-finished');
            this.welcomeBrandEl.classList.toggle('is-english', !this._isZh());
            void this.welcomeBrandEl.offsetWidth;
        }

        this._syncWelcomeLogoPositions();
        this.welcomeLogoEl?.classList.remove('oobe-logo-welcome-position');
        this.welcomeLogoEl?.classList.add('oobe-logo-shift-left');

        this.welcomeBrandTimer = setTimeout(() => {
            if (this.currentStep !== 0) return;
            this.welcomeBrandEl?.classList.add('is-revealing');
        }, delay);

        this.welcomeTransformTimer = setTimeout(() => {
            if (this.currentStep !== 0) return;
            this.welcomeBrandEl?.classList.add('is-transforming');
            this._syncWelcomeLogoPositions();
            this.welcomeLogoEl?.classList.add('oobe-logo-welcome-position');
            this.welcomeLogoTextTimer = setTimeout(() => {
                if (this.currentStep === 0) this._cycleWelcomeText();
            }, 240);
        }, delay + 1420);
    },

    _cycleWelcomeText() {
        if (!this.welcomeTextEl || this.currentStep !== 0) return;

        const texts = this._isZh()
            ? [this._tw('欢\u00a0迎'), 'Welcome']
            : ['Welcome', this._tw('欢\u00a0迎')];
        const text = texts[this.welcomeTextIndex % texts.length];
        this.welcomeBrandEl?.classList.add('is-finished');

        /* Build letter spans for Q-bounce animation */
        this.welcomeTextEl.innerHTML = '';
        this.welcomeTextEl.classList.add('oobe-welcome-text-show');

        const chars = text.split('');
        chars.forEach((char, i) => {
            const span = document.createElement('span');
            span.className = 'oobe-welcome-letter';
            span.textContent = char;
            span.style.animationDelay = `${i * 60}ms`;
            this.welcomeTextEl.appendChild(span);
        });

        /* Reveal the card-wide continuation hint with the first welcome word. */
        if (!this.welcomeAnimStarted && this.welcomeNextEl) {
            this.welcomeAnimStarted = true;
            this.welcomeNextEl.classList.add('is-visible');
        }

        this.welcomeAnimTimer = setTimeout(() => {
            if (this.currentStep !== 0 || !this.welcomeTextEl) return;
            const letters = this.welcomeTextEl.querySelectorAll('.oobe-welcome-letter');
            letters.forEach((letter, index) => {
                letter.classList.add('oobe-welcome-letter-out');
                letter.style.animationDelay = `${index * 40}ms`;
            });
            this.welcomeSwapTimer = setTimeout(() => {
                if (this.currentStep !== 0) return;
                this.welcomeTextIndex = (this.welcomeTextIndex + 1) % texts.length;
                this._cycleWelcomeText();
            }, (letters.length * 40) + 320);
        }, 2500);
    },

    _stopWelcomeAnimation() {
        if (this.welcomeAnimTimer) {
            clearTimeout(this.welcomeAnimTimer);
            this.welcomeAnimTimer = null;
        }
        if (this.welcomePhaseTimer) {
            clearTimeout(this.welcomePhaseTimer);
            this.welcomePhaseTimer = null;
        }
        if (this.welcomeLogoTextTimer) {
            clearTimeout(this.welcomeLogoTextTimer);
            this.welcomeLogoTextTimer = null;
        }
        if (this.welcomeBrandTimer) {
            clearTimeout(this.welcomeBrandTimer);
            this.welcomeBrandTimer = null;
        }
        if (this.welcomeTransformTimer) {
            clearTimeout(this.welcomeTransformTimer);
            this.welcomeTransformTimer = null;
        }
        if (this.welcomeSwapTimer) {
            clearTimeout(this.welcomeSwapTimer);
            this.welcomeSwapTimer = null;
        }
        if (this.welcomeBrandEl) {
            this.welcomeBrandEl.classList.remove('is-revealing', 'is-transforming', 'is-finished');
        }
        this._clearWelcomeLogoBridge();
    }
};

