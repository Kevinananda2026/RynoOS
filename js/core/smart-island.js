/* ============================================================================
 * RynoOS 灵动小岛 · 多气泡 Live Activity 引擎  (Smart Island)
 * ----------------------------------------------------------------------------
 * 顶部中央可同时并排存在多个"独立气泡"，每个气泡是一个正在进行的 Live Activity：
 *   - 录屏       → 黑圆圈 + 红点 + 时长
 *   - 计时器     → 胶囊 + 剩余倒计时
 *   - 正在播放   → 封面 + 歌名 + 歌手 + 播放/暂停控件
 *   - 其它活动   → 图标 + 文字 / 数值 / 进度
 *
 * 数量上限：非全屏最多 3 个；全屏最多 2 个（避开 MacBook Pro 物理灵动岛遮挡）。
 * 超出时优先移除最旧的"瞬态"气泡，持久气泡（录屏/计时器/正在播放）保留。
 *
 * 形态遵循 Apple 开发者文档 HIG — Live Activities：compact / expanded。
 * RynoOS 自研组件，未使用 Apple 商标、图标或素材。
 * ========================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------------
   * 活动注册表：每个 App ≥ 5 种可显示的 Live Activity
   * 每项: [id, 名称, kind, 配图, 说明]
   * ---------------------------------------------------------------------- */
  const ACTIVITIES = {
    'files': [
      ['copy', '正在复制', 'progress', 'app', '文件传输进度'],
      ['downloaded', '下载完成', 'status', 'none', '已保存到文件'],
      ['sync', '同步中', 'progress', 'app', '云端文件夹更新'],
      ['storage', '存储不足', 'metric', 'none', '磁盘空间提醒'],
      ['opened', '文件已打开', 'status', 'none', '最近文档访问']
    ],
    'settings': [
      ['update', '系统更新', 'progress', 'app', '有新版本可用'],
      ['backup', '备份完成', 'status', 'none', '设置已保存'],
      ['theme', '主题已切换', 'status', 'app', '外观即时生效'],
      ['account', '账户同步', 'progress', 'app', '资料已更新'],
      ['network', '网络诊断', 'metric', 'none', '连接状态检查']
    ],
    'process-manager': [
      ['cpu', 'CPU 占用', 'metric', 'none', '处理器负载'],
      ['memory', '内存使用', 'metric', 'none', '运行内存概览'],
      ['killed', '进程已结束', 'status', 'none', '后台任务清理'],
      ['frozen', '应用已冻结', 'status', 'app', '节能状态'],
      ['load', '系统负载', 'metric', 'none', '整体性能监控']
    ],
    'developer-center': [
      ['running', '代码运行中', 'status', 'app', '脚本执行状态'],
      ['build', '构建进度', 'progress', 'app', '打包进行中'],
      ['debug', '调试输出', 'status', 'none', '日志已生成'],
      ['deploy', '部署状态', 'progress', 'app', '发布结果'],
      ['error', '错误报告', 'status', 'none', '异常捕获提醒']
    ],
    'app-installer': [
      ['installing', '安装中', 'progress', 'app', '正在安装应用'],
      ['verify', '验证签名', 'progress', 'none', '检查包完整性'],
      ['done', '安装完成', 'status', 'app', '应用已就绪'],
      ['permission', '权限请求', 'status', 'none', '需要你的授权'],
      ['update', '更新可用', 'status', 'app', '发现新版本']
    ],
    'terminal': [
      ['running', '命令执行中', 'status', 'app', '正在运行任务'],
      ['done', '命令完成', 'status', 'none', '执行成功'],
      ['output', '输出就绪', 'status', 'none', '查看终端结果'],
      ['ssh', 'SSH 已连接', 'status', 'app', '远程会话'],
      ['script', '脚本运行', 'progress', 'none', '批处理进行中']
    ],
    'tips': [
      ['daily', '每日提示', 'status', 'none', '今天的小技巧'],
      ['feature', '新功能', 'status', 'app', '系统新增能力'],
      ['usage', '使用技巧', 'status', 'none', '效率提升建议'],
      ['shortcut', '快捷操作', 'status', 'none', '手势与快捷键'],
      ['help', '帮助内容', 'status', 'app', '使用指南']
    ],
    'calculator': [
      ['calc', '计算中', 'status', 'none', '表达式求值'],
      ['result', '结果就绪', 'metric', 'none', '查看计算结果'],
      ['history', '历史记录', 'status', 'none', '最近算式'],
      ['copied', '已复制结果', 'status', 'none', '粘贴到剪贴板'],
      ['science', '科学模式', 'status', 'app', '高级运算']
    ],
    'notes': [
      ['saved', '笔记已保存', 'status', 'none', '内容已写入'],
      ['editing', '正在编辑', 'status', 'app', '自动保存开启'],
      ['sync', '同步中', 'progress', 'app', '笔记云端更新'],
      ['reminder', '提醒事项', 'status', 'none', '待办到期'],
      ['created', '新建笔记', 'status', 'none', '空白文档已创建']
    ],
    'browser': [
      ['loading', '页面加载中', 'progress', 'app', '网页请求'],
      ['download', '下载进度', 'progress', 'app', '文件下载'],
      ['tab', '标签页切换', 'status', 'none', '浏览位置'],
      ['history', '历史记录', 'status', 'none', '最近访问'],
      ['bookmark', '书签同步', 'status', 'app', '收藏已更新']
    ],
    'clock': [
      ['timer', '计时器', 'timer', 'none', '倒计时进行中'],
      ['time', '当前时间', 'metric', 'none', '实时时钟'],
      ['alarm', '闹钟响铃', 'status', 'none', '该起床了'],
      ['stopwatch', '秒表', 'metric', 'none', '计时进行中'],
      ['world', '世界时钟', 'metric', 'none', '其他城市时间']
    ],
    'weather': [
      ['current', '当前天气', 'metric', 'app', '实时气温'],
      ['rain', '降雨预警', 'status', 'app', '即将下雨'],
      ['temp', '温度变化', 'metric', 'none', '升降温提醒'],
      ['aqi', '空气质量', 'metric', 'none', 'AQI 指数'],
      ['forecast', '明日预报', 'status', 'app', '天气预览']
    ],
    'appshop': [
      ['update', '应用更新', 'status', 'app', '有可更新应用'],
      ['installing', '安装中', 'progress', 'app', '正在下载应用'],
      ['done', '安装完成', 'status', 'app', '应用已就绪'],
      ['recommend', '新应用推荐', 'status', 'app', '为你精选'],
      ['download', '下载进度', 'progress', 'none', '安装包下载中']
    ],
    'camera': [
      ['recording', '正在录屏', 'recording', 'none', '屏幕录制中'],
      ['shooting', '拍照中', 'status', 'app', '正在拍摄'],
      ['saved', '照片已保存', 'status', 'none', '已存入相册'],
      ['burst', '连拍', 'progress', 'none', '多张连拍'],
      ['ready', '相机就绪', 'status', 'none', '可以拍照了']
    ],
    'photos': [
      ['organizing', '正在整理', 'progress', 'app', '智能分类'],
      ['backup', '备份进度', 'progress', 'app', '照片上传中'],
      ['sync', '相册同步', 'progress', 'none', '云端更新'],
      ['memory', '回忆', 'status', 'cover', '那年今天'],
      ['favorite', '已收藏', 'status', 'none', '加入喜欢']
    ],
    'media': [
      ['now-playing', '正在播放', 'media', 'cover', '音乐 / 视频'],
      ['playlist', '播放列表', 'status', 'app', '队列已更新'],
      ['volume', '音量变化', 'metric', 'none', '当前音量'],
      ['download', '下载进度', 'progress', 'app', '媒体缓存中'],
      ['completed', '播放完成', 'status', 'none', '列表结束']
    ],
    'security-center': [
      ['scanning', '扫描中', 'progress', 'app', '安全检查'],
      ['blocked', '威胁已拦截', 'status', 'none', '风险已阻止'],
      ['update', '病毒库更新', 'progress', 'app', '定义已刷新'],
      ['done', '检查完成', 'status', 'none', '系统安全'],
      ['firewall', '防火墙', 'status', 'app', '防护状态']
    ],
    'focus-timer': [
      ['focusing', '专注中', 'progress', 'none', '保持专注'],
      ['break', '休息提醒', 'status', 'none', '该休息了'],
      ['done', '会话完成', 'status', 'app', '专注已达标'],
      ['stats', '统计数据', 'metric', 'none', '今日专注时长'],
      ['goal', '目标达成', 'status', 'app', '连续打卡']
    ],
    'office': [
      ['opened', '文档已打开', 'status', 'app', '办公中心'],
      ['autosave', '自动保存', 'status', 'none', '更改已保存'],
      ['collab', '协作更新', 'status', 'app', '他人已编辑'],
      ['template', '模板', 'status', 'none', '新建文档'],
      ['recent', '最近文档', 'status', 'none', '快速打开']
    ],
    'word': [
      ['saving', '文档保存中', 'progress', 'app', '正在写入'],
      ['words', '字数统计', 'metric', 'none', '文档字数'],
      ['spell', '拼写检查', 'status', 'none', '发现可疑词'],
      ['collab', '协作更新', 'status', 'app', '他人已编辑'],
      ['export', '导出完成', 'status', 'none', '文件已生成']
    ],
    'excel': [
      ['calc', '计算中', 'progress', 'none', '公式求值'],
      ['error', '公式错误', 'status', 'none', '需要检查'],
      ['import', '数据导入', 'progress', 'app', 'CSV 已载入'],
      ['chart', '图表更新', 'status', 'app', '可视化已刷新'],
      ['autosave', '自动保存', 'status', 'none', '更改已保存']
    ],
    'ppt': [
      ['presenting', '演示模式', 'status', 'app', '正在放映'],
      ['slide', '幻灯片切换', 'status', 'none', '翻页中'],
      ['export', '导出完成', 'status', 'none', '文件已生成'],
      ['collab', '协作更新', 'status', 'app', '他人已编辑'],
      ['autosave', '自动保存', 'status', 'none', '更改已保存']
    ],
    'typing-practice': [
      ['practicing', '练习中', 'progress', 'none', '打字训练'],
      ['accuracy', '正确率', 'metric', 'none', '当前准确率'],
      ['speed', '速度提升', 'metric', 'none', 'WPM 记录'],
      ['done', '课程完成', 'status', 'app', '练习已达标'],
      ['challenge', '每日挑战', 'status', 'none', '今日任务']
    ],
    'whiteboard': [
      ['drawing', '正在绘图', 'status', 'app', '画布编辑'],
      ['saved', '画布已保存', 'status', 'none', '内容已写入'],
      ['collab', '协作中', 'status', 'app', '多人编辑'],
      ['export', '导出图片', 'status', 'none', '画板已导出'],
      ['tool', '工具切换', 'status', 'none', '画笔 / 橡皮']
    ],
    'daola': [
      ['thinking', '思考中', 'progress', 'app', 'Daola 正在回答'],
      ['ready', '回复就绪', 'status', 'app', '查看回答'],
      ['voice', '语音输入', 'status', 'none', '正在聆听'],
      ['saved', '对话已保存', 'status', 'none', '记录已留存'],
      ['skill', '技能调用', 'progress', 'app', '工具执行中']
    ],
    'daola-arena': [
      ['playing', '对局中', 'status', 'app', '竞技进行'],
      ['turn', '回合切换', 'status', 'none', '轮到你了'],
      ['score', '得分更新', 'metric', 'none', '比分变化'],
      ['result', '对战结果', 'status', 'app', '本局结束'],
      ['rank', '排行榜', 'metric', 'none', '名次更新']
    ]
  };

  /* ---------------------------------------------------------------- 状态 */
  const state = {
    bubbles: [],             // 当前挂载的气泡数组（每个 = 一个活动实例）
    expandedKey: null,       // 当前展开的气泡 key
    compactAt: 0,
    ready: false
  };

  const el = { root: null, content: null };

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h2v12H6zM9 12l9 6V6z"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 6h2v12h-2zM15 12L6 6v12z"/></svg>'
  };

  function safeText(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function appConfig(appId) {
    try {
      if (typeof WindowManager !== 'undefined' && WindowManager.appConfigs) {
        return WindowManager.appConfigs[appId] || null;
      }
    } catch (_) {}
    return null;
  }

  function appName(appId) {
    const cfg = appConfig(appId);
    if (cfg) {
      if (cfg.title) return cfg.title;
      const key = cfg.titleKey;
      if (key && typeof t === 'function') {
        try { return t(key); } catch (_) {}
      }
    }
    return appId;
  }

  function appIcon(appId) {
    const cfg = appConfig(appId);
    return (cfg && cfg.icon) || '';
  }

  function findActivity(appId, activityId) {
    const list = ACTIVITIES[appId] || [];
    return list.find(a => a[0] === activityId) || null;
  }

  function activitiesOf(appId) {
    return ACTIVITIES[appId] || [
      ['running', '运行中', 'status', 'app', '应用正在使用'],
      ['opened', '已打开', 'status', 'none', '最近访问'],
      ['working', '处理中', 'progress', 'none', '任务进行中'],
      ['done', '已完成', 'status', 'none', '操作成功'],
      ['notify', '通知', 'status', 'app', '有新消息']
    ];
  }

  /* 把 [id,label,kind,art,detail] + 外部数据 归一化为气泡实例 */
  function buildBubble(appId, activityId, data, key) {
    const raw = findActivity(appId, activityId) ||
      [activityId || 'activity', activityId || '活动', 'status', 'app', ''];
    const d = Object.assign({
      appId: appId,
      id: raw[0],
      label: raw[1],
      kind: raw[2],
      art: raw[3],
      detail: raw[4],
      title: '',
      subtitle: '',
      artwork: '',
      progress: 0,
      metric: '',
      controls: [],
      persistent: false,
      hold: 0,
      resume: null
    }, data || {});
    if (!d.title) d.title = d.label;
    if (!d.appName) d.appName = appName(appId);
    if (!d.artwork && d.art === 'app') d.artwork = appIcon(appId);
    if (d.art === 'none') d.artwork = '';
    d.key = key || (appId + ':' + d.id);
    d.bornAt = Date.now();
    d.timer = null;
    return d;
  }

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function fmtClock(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return h > 0
      ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0')
      : String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function isFullscreen() {
    try {
      return !!(document.fullscreenElement || document.webkitFullscreenElement ||
        document.mozFullScreenElement || document.msFullscreenElement);
    } catch (_) { return false; }
  }

  function maxBubbles() {
    return isFullscreen() ? 2 : 3;
  }

  /* ============================================================ 气泡管理 */
  function getBubble(key) {
    return state.bubbles.find(b => b.key === key) || null;
  }

  function addBubble(key, appId, activityId, data, opts) {
    opts = opts || {};
    const existing = getBubble(key);
    if (existing) {
      Object.assign(existing, data || {});
      if (existing.hold && !existing.persistent) armDismiss(existing);
      render();
      return existing;
    }
    const bubble = buildBubble(appId, activityId, data, key);
    if (opts.persistent) bubble.persistent = true;
    if (opts.hold != null) bubble.hold = opts.hold;
    state.bubbles.push(bubble);
    enforceLimit();
    if (bubble.hold && !bubble.persistent) armDismiss(bubble);
    render();
    return bubble;
  }

  function removeBubble(key) {
    const i = state.bubbles.findIndex(b => b.key === key);
    if (i < 0) return;
    const b = state.bubbles[i];
    window.clearTimeout(b.timer);
    state.bubbles.splice(i, 1);
    if (state.expandedKey === key) state.expandedKey = null;
    render();
  }

  function armDismiss(bubble) {
    window.clearTimeout(bubble.timer);
    if (!bubble.hold || bubble.persistent) return;
    bubble.timer = window.setTimeout(function () {
      removeBubble(bubble.key);
    }, bubble.hold);
  }

  /* 超限：保留持久气泡，移除最旧的瞬态气泡；全屏时额外让位 */
  function enforceLimit() {
    const max = maxBubbles();
    let guard = 0;
    while (state.bubbles.length > max && guard++ < 12) {
      let victim = null;
      for (let i = 0; i < state.bubbles.length; i++) {
        if (!state.bubbles[i].persistent) { victim = state.bubbles[i]; break; }
      }
      if (!victim) victim = state.bubbles[0];
      window.clearTimeout(victim.timer);
      state.bubbles.splice(state.bubbles.indexOf(victim), 1);
      if (state.expandedKey === victim.key) state.expandedKey = null;
    }
  }

  /* ================================================================ 渲染 */
  function artHTML(a, cls) {
    return a.artwork ? '<img class="' + cls + '" src="' + safeText(a.artwork) + '" alt="">' : '';
  }

  function controlsHTML(a, variant) {
    if (!a.controls || !a.controls.length) return '';
    let out = '<div class="si-ctrl si-ctrl-' + variant + '">';
    a.controls.forEach(name => {
      if (name === 'play') {
        // 图标与 is-playing 由 fillDynamic 注入：播放/暂停切换不重建 DOM
        out += '<button class="si-ctrl-btn" data-si-action="play" data-f="playicon" type="button" aria-label="播放"></button>';
      } else {
        out += '<button class="si-ctrl-btn" data-si-action="' + name +
          '" type="button" aria-label="' + safeText(name) + '">' + (ICON[name] || '') + '</button>';
      }
    });
    return out + '</div>';
  }

  /* 紧凑气泡内容：按 kind 定制。动态值一律用 data-f 占位，避免重建 */
  function compactBody(a) {
    if (a.kind === 'recording') {
      return '<span class="si-rec-dot"></span><span class="si-rec-time" data-f="time"></span>';
    }
    if (a.kind === 'timer') {
      return '<span class="si-timer-ico"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.6V6h-2v7.4l5 3 1-1.7-4-2.1z"/></svg></span>' +
        '<span class="si-timer-time" data-f="time"></span>';
    }
    const art = a.artwork
      ? '<img class="si-c-art" data-f="art" alt="">'
      : '';
    let right;
    if (a.controls && a.controls.length) right = controlsHTML(a, 'compact');
    else if (a.metric) right = '<span class="si-c-metric" data-f="metric"></span>';
    else right = '<span class="si-c-dot"></span>';
    return art +
      '<span class="si-c-text">' +
      '<span class="si-c-title" data-f="title"></span>' +
      '<span class="si-c-sub" data-f="sub"></span>' +
      '</span>' + right;
  }

  /* 展开详情：按 kind 定制。动态值一律用 data-f 占位 */
  function expandedBody(a) {
    let hero;
    if (a.kind === 'recording') {
      hero = '<div class="si-e-rec"><span class="si-rec-dot"></span></div>';
    } else if (a.kind === 'timer') {
      hero = '<div class="si-e-metric" data-f="time"></div>';
    } else if (a.artwork) {
      hero = '<div class="si-e-cover"><img class="si-e-cover-img" data-f="art" alt=""></div>';
    } else if (a.metric) {
      hero = '<div class="si-e-metric" data-f="metric"></div>';
    } else {
      hero = '<div class="si-e-glyph" data-f="glyph"></div>';
    }

    let progressBar = '';
    if (a.kind === 'progress' || a.kind === 'media') {
      progressBar =
        '<div class="si-e-progress">' +
        '<div class="si-e-track"><span class="si-e-fill" data-f="progress"></span></div>' +
        '<div class="si-e-times"><span data-f="curtime"></span>' +
        '<span data-f="dur"></span></div></div>';
    }
    if (a.kind === 'recording' || a.kind === 'timer') {
      progressBar = '<div class="si-e-progress"><div class="si-e-times"><span data-f="detail"></span></div></div>';
    }

    return '<div class="si-e-top">' + hero +
      '<div class="si-e-meta">' +
      '<span class="si-e-app">' + safeText(a.appName) + '</span>' +
      '<span class="si-e-title" data-f="title"></span>' +
      '<span class="si-e-sub" data-f="sub"></span>' +
      '</div></div>' + progressBar + controlsHTML(a, 'expanded') +
      '<div class="si-e-foot">点按收起</div>';
  }

  /* 结构签名缓存：只有气泡集合 / 类型 / 展开态变化时才重建 DOM。
   * 动态值（时间、歌名、进度、封面、播放状态）全部走 fillDynamic 的 textContent / style，
   * 不触碰 DOM 结构 —— 从而避免 si-pop 动画反复重放、封面图反复重载导致的"闪烁"。 */
  let lastSignature = null;

  function renderSignature() {
    // 全屏只改变容器位置（si-fs class），不进入签名 —— 切换时气泡不重建、不闪
    let sig = 'v2';
    if (!state.bubbles.length) return sig + '|idle';
    state.bubbles.forEach(b => {
      sig += '|' + b.key + ':' + b.kind + ':' +
        (b.artwork ? 'A' : '-') + ':' +
        ((b.controls && b.controls.length) ? 'C' : '-') + ':' +
        (b.metric ? 'M' : '-') + ':' +
        (state.expandedKey === b.key ? 'E' : '-');
    });
    return sig;
  }

  function render() {
    if (!el.root || !el.content) return;
    // 全屏态标记：气泡组左移，避开 MacBook Pro 物理灵动岛
    el.root.classList.toggle('si-fs', isFullscreen());

    const sig = renderSignature();
    const rebuild = (sig !== lastSignature);
    if (rebuild) {
      lastSignature = sig;
      if (!state.bubbles.length) {
        el.root.classList.add('si-idle');
        el.content.innerHTML = '';
      } else {
        el.root.classList.remove('si-idle');
        let html = '';
        state.bubbles.forEach(b => {
          const expanded = state.expandedKey === b.key;
          html += '<div class="si-bubble si-b-' + b.kind + (expanded ? ' si-b-expanded' : '') +
            '" data-si-key="' + safeText(b.key) + '">' +
            '<div class="si-b-compact">' + compactBody(b) + '</div>' +
            (expanded ? '<div class="si-b-detail">' + expandedBody(b) + '</div>' : '') +
            '</div>';
        });
        el.content.innerHTML = html;
      }
    }
    // 无论是否重建，都把最新数据灌进占位符（纯文本 / style 更新，不闪）
    fillDynamic();
  }

  /* 只更新 data-f 占位符，绝不重建节点、绝不齐次触发 CSS 动画 */
  function fillDynamic() {
    if (!el.content) return;
    const bubbles = el.content.querySelectorAll('[data-si-key]');
    bubbles.forEach(node => {
      const b = getBubble(node.getAttribute('data-si-key'));
      if (!b) return;

      const setText = (field, value) => {
        const v = String(value == null ? '' : value);
        node.querySelectorAll('[data-f="' + field + '"]').forEach(n => {
          if (n.textContent !== v) n.textContent = v;
        });
      };

      setText('time', b.metric || b.subtitle || b.title);
      setText('metric', b.metric);
      setText('title', b.title);
      setText('sub', b.subtitle || b.detail);
      setText('detail', b.detail || b.subtitle || b.appName);
      setText('curtime', b.kind === 'media' ? fmtTime(b.currentTime) : ((Number(b.progress) || 0) + '%'));
      setText('dur', b.kind === 'media' ? fmtTime(b.duration) : '100%');
      setText('glyph', String(b.label || '').slice(0, 1));

      // 封面：仅当 src 真正变化才赋值，避免图片重载闪烁
      node.querySelectorAll('[data-f="art"]').forEach(img => {
        const src = b.artwork || '';
        if (src && img.getAttribute('src') !== src) img.setAttribute('src', src);
      });

      // 进度条：只改宽度
      node.querySelectorAll('[data-f="progress"]').forEach(fill => {
        const pct = Math.max(0, Math.min(100, Number(b.progress) || 0)) + '%';
        if (fill.style.width !== pct) fill.style.width = pct;
      });

      // 播放/暂停：图标、标签、状态类一起就地更新
      node.querySelectorAll('[data-f="playicon"]').forEach(btn => {
        const want = b.playing ? ICON.pause : ICON.play;
        if (btn.innerHTML !== want) btn.innerHTML = want;
        const label = b.playing ? '暂停' : '播放';
        if (btn.getAttribute('aria-label') !== label) btn.setAttribute('aria-label', label);
        if (btn.classList.contains('is-playing') !== !!b.playing) btn.classList.toggle('is-playing', !!b.playing);
      });
    });
  }

  /* ============================================================ 媒体联动 */
  function readMedia() {
    const app = global.MediaApp;
    if (!app) return null;
    const item = app.activeItem;
    if (!item) return null;
    const media = app.mediaElement;
    const playing = !!(media && !media.paused && !media.ended);
    const duration = media && Number.isFinite(media.duration) ? media.duration : (Number(item.duration) || 0);
    const currentTime = media && Number.isFinite(media.currentTime) ? media.currentTime : 0;
    const subtitle = (typeof app.getItemSubtitle === 'function')
      ? app.getItemSubtitle(item) : (item.artist || item.album || '');
    const artwork = item.coverUrl || appIcon('media');
    return {
      title: item.title || '未知曲目',
      subtitle: subtitle || '未知艺术家',
      artwork: artwork,
      duration: duration,
      currentTime: currentTime,
      progress: duration > 0 ? Math.round(currentTime / duration * 100) : 0,
      playing: playing
    };
  }

  function showNowPlaying() {
    const m = readMedia();
    if (!m) return;
    addBubble('media:now-playing', 'media', 'now-playing', {
      title: m.title, subtitle: m.subtitle, artwork: m.artwork,
      progress: m.progress, currentTime: m.currentTime, duration: m.duration,
      playing: true, art: m.artwork ? 'cover' : 'app',
      controls: ['prev', 'play', 'next'], detail: m.subtitle
    }, { persistent: true });
  }

  function refreshMediaProgress() {
    const b = getBubble('media:now-playing');
    if (!b || !b.playing) return;
    const m = readMedia();
    if (!m) return;
    b.currentTime = m.currentTime; b.duration = m.duration; b.progress = m.progress;
    b.title = m.title; b.subtitle = m.subtitle; b.artwork = m.artwork;
    const now = Date.now();
    if (now - state.compactAt > 400) { state.compactAt = now; render(); }
  }

  /* ==================================================== 录屏 / 计时器轮询 */
  function pollRecording() {
    const app = global.CameraApp;
    let rec = false, elapsed = 0;
    if (app) {
      try { rec = !!(typeof app.isRecording === 'function' && app.isRecording()); } catch (_) {}
      if (rec && app.recordStartedAt) elapsed = Math.max(0, Math.floor((Date.now() - app.recordStartedAt) / 1000));
    }
    const key = 'camera:recording';
    if (rec) {
      addBubble(key, 'camera', 'recording', {
        title: '正在录屏', subtitle: '屏幕录制中', metric: fmtClock(elapsed),
        detail: '已录制 ' + fmtClock(elapsed), art: 'none', kind: 'recording'
      }, { persistent: true });
    } else {
      removeBubble(key);
    }
  }

  function pollTimer() {
    const app = global.ClockApp;
    let running = false, remaining = 0;
    if (app) {
      running = app.timerInterval !== null && app.timerInterval !== undefined;
      if (running && app.timerEndTime) {
        remaining = Math.max(0, Math.ceil((app.timerEndTime - Date.now()) / 1000));
      } else if (typeof app.timerRemaining === 'number') {
        remaining = app.timerRemaining;
      }
    }
    const key = 'clock:timer';
    if (running && remaining > 0) {
      addBubble(key, 'clock', 'timer', {
        title: fmtClock(remaining), subtitle: '计时器', metric: fmtClock(remaining),
        detail: '剩余 ' + fmtClock(remaining), art: 'none', kind: 'timer'
      }, { persistent: true });
    } else {
      removeBubble(key);
    }
  }

  function startPolling() {
    window.setInterval(function () {
      if (!state.ready) return;
      pollRecording();
      pollTimer();
      // 全屏切换后即时收敛数量并刷新左移标记
      if (state.bubbles.length > maxBubbles()) { enforceLimit(); render(); }
      else if (isFullscreen()) { el.root.classList.add('si-fs'); }
      else { el.root.classList.remove('si-fs'); }
    }, 500);
  }

  /* ============================================================== 事件接入 */
  function bindMediaEvents() {
    const on = (type, handler) => document.addEventListener(type, handler, true);
    on('play', e => {
      if (!/^(AUDIO|VIDEO)$/.test(e.target && e.target.tagName)) return;
      showNowPlaying();
    });
    on('pause', e => {
      if (!/^(AUDIO|VIDEO)$/.test(e.target && e.target.tagName)) return;
      window.setTimeout(() => {
        const m = readMedia();
        if (!m || !m.playing) removeBubble('media:now-playing');
      }, 260);
    });
    on('timeupdate', e => {
      if (!/^(AUDIO|VIDEO)$/.test(e.target && e.target.tagName)) return;
      refreshMediaProgress();
    });
    on('ended', e => {
      if (!/^(AUDIO|VIDEO)$/.test(e.target && e.target.tagName)) return;
      removeBubble('media:now-playing');
      addBubble('media:completed', 'media', 'completed', {
        title: '播放完成', subtitle: '列表已结束', art: 'none', hold: 2400
      });
    });
    on('volumechange', e => {
      if (!/^(AUDIO|VIDEO)$/.test(e.target && e.target.tagName)) return;
      const b = getBubble('media:now-playing');
      if (!b) return;
      const app = global.MediaApp;
      const pct = app ? Math.round((Number(app.volume) || 0) * 100) : 0;
      b.metric = pct + '%';
      render();
    });
  }

  function bindControls() {
    if (!el.content) return;
    el.content.addEventListener('click', function (e) {
      const btn = e.target.closest ? e.target.closest('[data-si-action]') : null;
      if (btn) {
        e.stopPropagation();
        const action = btn.getAttribute('data-si-action');
        const app = global.MediaApp;
        if (!app) return;
        if (action === 'play' && typeof app.togglePlay === 'function') app.togglePlay();
        else if (action === 'prev' && typeof app.playPrevious === 'function') app.playPrevious();
        else if (action === 'next' && typeof app.playNext === 'function') app.playNext();
        window.setTimeout(showNowPlaying, 120);
        return;
      }
      const node = e.target.closest ? e.target.closest('[data-si-key]') : null;
      if (!node) return;
      const key = node.getAttribute('data-si-key');
      state.expandedKey = (state.expandedKey === key) ? null : key;
      render();
    });
    window.addEventListener('resize', function () {
      if (state.bubbles.length > maxBubbles()) { enforceLimit(); render(); }
    });
    document.addEventListener('fullscreenchange', function () {
      if (state.bubbles.length > maxBubbles()) { enforceLimit(); render(); }
    });
  }

  /* 真实活动只通过以下途径进入灵动岛：
   *  1) 媒体播放 / 录屏 / 计时器 —— 轮询或事件读取 App 的真实状态
   *  2) App 主动派发 rynoos:live-activity —— App 自己说"我现在真的在做这件事"
   * 不再从「打开App」「收到通知」臆造活动，杜绝假的、没用的显示。
   */
  function bindCustomEvents() {
    window.addEventListener('rynoos:live-activity', function (e) {
      const d = e.detail || {};
      if (!d.appId) return;
      addBubble(d.key || ('custom:' + d.appId + ':' + (d.activityId || 'x') + ':' + Date.now()),
        d.appId, d.activityId, d, { persistent: !!d.persistent, hold: d.hold });
    });
    window.addEventListener('rynoos:live-activity-remove', function (e) {
      if (e.detail && e.detail.key) removeBubble(e.detail.key);
    });
  }

  /* ================================================================ init */
  function init() {
    el.root = document.getElementById('smart-island');
    if (!el.root) return;
    el.content = el.root.querySelector('.si-content');
    if (!el.content) {
      el.content = document.createElement('div');
      el.content.className = 'si-content';
      el.root.appendChild(el.content);
    }
    bindControls();
    bindMediaEvents();
    bindCustomEvents();
    // 不 hook「打开App/收到通知」自动弹凑数活动 —— 那些是假的、无用的。
    // 灵动岛只显示真实发生的活动：正在播放 / 录屏 / 计时器 / App 主动上报。
    state.ready = true;
    render();
    startPolling();
  }

  const SmartIsland = {
    init: init,
    // 多气泡 API
    add: addBubble,
    remove: removeBubble,
    update: function (key, data) {
      const b = getBubble(key);
      if (b) { Object.assign(b, data || {}); render(); }
      return b;
    },
    // 兼容旧调用：瞬态单活动
    show: function (appId, activityId, data, opts) {
      opts = opts || {};
      addBubble('show:' + appId + ':' + (activityId || 'x'), appId, activityId, data, opts);
    },
    trigger: function (appId, activityId, data, opts) {
      this.show(appId, activityId, data, opts);
    },
    dismiss: function () {
      state.bubbles.slice().forEach(b => { if (!b.persistent) removeBubble(b.key); });
    },
    dismissAll: function () {
      state.bubbles.slice().forEach(b => removeBubble(b.key));
    },
    showNowPlaying: showNowPlaying,
    getBubbles: function () {
      return state.bubbles.map(b => ({ key: b.key, appId: b.appId, id: b.id, kind: b.kind, persistent: b.persistent }));
    },
    maxBubbles: maxBubbles,
    isFullscreen: isFullscreen,
    getCoverage: function () {
      const ids = Object.keys(ACTIVITIES);
      return {
        appCount: ids.length,
        totalActivities: ids.reduce((n, id) => n + ACTIVITIES[id].length, 0),
        minPerApp: Math.min.apply(null, ids.map(id => ACTIVITIES[id].length)),
        ids: ids
      };
    },
    getActivities: function (id) { return ACTIVITIES[id] || []; },
    state: state
  };

  global.SmartIsland = SmartIsland;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
