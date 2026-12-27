/**
 * RynoOS — RynoBy 模式（Daola 的第三种模式，仿 B站 Claude 分店风格）
 * ----------------------------------------------------------------------------
 * 官网版：RynoBy 就是 Chat 模式的同款界面（由 daola.js 直接渲染，本模块不接管）。
 * B站 Toy 版：本模块接管，提供深色 Claude 分店风格界面 + 更多功能，Free 也能进。
 *
 * 页面（page）：chat（对话/新对话）、artifacts、code、projects、videos、collection、settings、plans
 * 模型（model）：rynoby（=原 Daola 本地取词）、dayu（大肥鱼 1.0 [实习]）
 *
 * 大肥鱼 1.0：
 *   · 含「白米饭」→「哇！白米饭，我要吃！快给我！」
 *   · hi / hello   →「喂！本鱼在！有什么事直接说，本鱼能答的都答，答不了的就推给白米饭。」
 *   · 其他         →「我还不懂 {q} 是什么呢，让我问问RynoBy......\n{RynoBy 的回答}」
 *
 * 睡觉机制：RynoBy 模型下 3 分钟无任何输入（对话界面或新对话界面都算）→ 自动发一条消息：
 *   ……\nZzz\n（RynoBy 睡着了。写字板上写着：「三分钟没人说话，我就睡了。」）
 *
 * 疲劳：沿用 DaolaPlan（Free/Pro 聊 5 次休息 10 秒；Max 无限制）。
 *
 * 全局对象：window.RynoBy
 * Copyright (C) 2026 KevinAnanda2026 / RynoOS contributors — GPL-3.0-or-later
 */
(function (global) {
    'use strict';

    var KEY = 'rynoos.rynoby.v1';
    var SLEEP_MS = 3 * 60 * 1000;                 // 3 分钟
    var AUTHOR_Q = 'RynoOS-官方';

    // ---------- 状态 ----------
    var state = {
        page: 'chat',            // chat / artifacts / code / projects / videos / collection / settings / plans
        model: 'rynoby',         // rynoby / dayu
        convs: [],               // [{ id, title, messages:[{role,text,at}], created }]
        activeId: null,
        theme: 'dark',           // dark / light / system / 1987
        bgm: false,
        voice: true,
        sleepTimer: null,
        lastActive: 0,
        asleep: false,
        artPreview: null,        // 当前预览的 artifact id
        artPlay: null,           // 贪吃蛇游戏状态
        menu: null               // 打开的浮层：avatar/model/head
    };

    // ---------- 数据：快捷提示 / artifacts / 收藏册 ----------
    var QUICK = [
        { k: 'write', icon: '✎', zh: '写点东西', en: 'Write something' },
        { k: 'game', icon: '◇', zh: '做个小游戏', en: 'Make a mini game' },
        { k: 'ask', icon: '◔', zh: '问点什么', en: 'Ask something' },
        { k: 'chat', icon: '◌', zh: '随便聊聊', en: 'Just chat' },
        { k: 'intern', icon: '☎', zh: '叫实习生', en: 'Call the intern' }
    ];

    var ARTIFACTS = [
        { id: 'fish', title: '大肥鱼吃饭图', tag: '给 RynoBy 画的', preview: 'game', locked: false },
        { id: 'typer', title: '打字小游戏', tag: '记住：给个打字游戏', locked: true },
        { id: '2048', title: '数字 2048', tag: '试着：做个 2048', locked: true },
        { id: 'pomodoro', title: '番茄钟', tag: '试着：整个番茄钟', locked: true },
        { id: 'notes', title: '便签墙', tag: '试着：做个便签', locked: true },
        { id: 'weather', title: '天气卡片', tag: '试着：查天气', locked: true },
        { id: 'todo', title: '待办清单', tag: '试着：列个清单', locked: true },
        { id: 'music', title: '音乐播放器', tag: '试着：放首歌', locked: true },
        { id: 'calc', title: '计算器', tag: '试着：算个账', locked: true },
        { id: 'album', title: '相册墙', tag: '试着：排个相册', locked: true },
        { id: 'clock', title: '世界时钟', tag: '试着：看时间', locked: true },
        { id: 'card', title: '贺卡生成器', tag: '试着：写张贺卡', locked: true }
    ];

    var COLLECTION = [
        { id: 'c1', title: '第一张白米饭', tag: '收藏册', color: '#f2e6c9', emoji: '🍚' },
        { id: 'c2', title: '小蓝', tag: '角色', color: '#cfe3f7', emoji: '🐟' },
        { id: 'c3', title: '重量 3', tag: '成就', color: '#e8dff5', emoji: '⚖️' },
        { id: 'c4', title: '魔女', tag: '角色', color: '#f5d9e8', emoji: '🧙' },
        { id: 'c5', title: '小天使', tag: '角色', color: '#fff0c4', emoji: '😇' },
        { id: 'c6', title: '反了子鱼', tag: '角色', color: '#d9f0e6', emoji: '🐠' },
        { id: 'c7', title: '守护者', tag: '角色', color: '#dde6f5', emoji: '🛡️' },
        { id: 'c8', title: '深夜食堂', tag: '相册', color: '#eadbc8', emoji: '🌙' },
        { id: 'c9', title: '雨天', tag: '相册', color: '#d6e3ea', emoji: '🌧️' },
        { id: 'c10', title: '第一句晚安', tag: '收藏册', color: '#e6e0f0', emoji: '💤' }
    ];

    var NAV = [
        { k: 'chat', icon: '◌', zh: '对话', en: 'Chat' },
        { k: 'projects', icon: '▤', zh: '项目', en: 'Projects' },
        { k: 'artifacts', icon: '◇', zh: 'Artifacts', en: 'Artifacts' },
        { k: 'code', icon: '⌘', zh: 'Code', en: 'Code' },
        { k: 'videos', icon: '▷', zh: '本店的片子', en: 'Store videos' },
        { k: 'collection', icon: '▦', zh: '收藏册', en: 'Collection' }
    ];

    function isToy() {
        return !!(typeof DaolaPlan !== 'undefined' && DaolaPlan.active());
    }
    function app() { return global.DaolaApp || null; }
    function esc(v) {
        return String(v ?? '').replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
    }
    function user() {
        try { return (global.State && State.settings && State.settings.userName) || AUTHOR_Q; }
        catch (e) { return AUTHOR_Q; }
    }
    function tier() {
        if (typeof DaolaPlan !== 'undefined') return DaolaPlan.tier();
        return 'max';
    }
    function nowHour() {
        var h = new Date().getHours();
        if (h < 6) return 'late';
        if (h < 12) return 'morning';
        if (h < 18) return 'afternoon';
        return 'evening';
    }
    function greetLines() {
        var h = nowHour();
        var g = {
            morning: ['早上好', '今天也要元气满满哦。'],
            afternoon: ['下午好', '喝口水，慢慢来。'],
            evening: ['傍晚好', '今天也辛苦啦。'],
            late: ['夜深了', '早点休息，RynoBy 陪你。']
        }[h];
        return g;
    }
    function uid() { return 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36); }
    function newConvs() {
        return [{ id: 'r1', title: '新对话', messages: [], created: Date.now() }];
    }

    function load() {
        try {
            var raw = localStorage.getItem(KEY);
            if (raw) {
                var d = JSON.parse(raw);
                if (Array.isArray(d.convs) && d.convs.length) state.convs = d.convs;
                if (d.activeId && state.convs.some(c => c.id === d.activeId)) state.activeId = d.activeId;
                if (d.model === 'rynoby' || d.model === 'dayu') state.model = d.model;
                if (d.theme) state.theme = d.theme;
                if (typeof d.bgm === 'boolean') state.bgm = d.bgm;
                if (typeof d.voice === 'boolean') state.voice = d.voice;
            }
        } catch (e) {}
        if (!state.convs.length) state.convs = newConvs();
        if (!state.activeId) state.activeId = state.convs[0].id;
    }
    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify({
                convs: state.convs.slice(0, 40), activeId: state.activeId,
                model: state.model, theme: state.theme, bgm: state.bgm, voice: state.voice
            }));
        } catch (e) {}
    }
    function conv() {
        return state.convs.find(c => c.id === state.activeId) || state.convs[0];
    }

    global.__RYNOBY_STATE = state; // 便于测试与调试
    global.__RYNOBY_DATA = { QUICK: QUICK, ARTIFACTS: ARTIFACTS, COLLECTION: COLLECTION, NAV: NAV, SLEEP_MS: SLEEP_MS };

    /* ============================ 渲染 ============================ */
    var rootEl = null;
    var hostApp = null;

    function pageTitle() {
        return ({
            chat: (state.model === 'dayu' ? '大肥鱼 1.0' : 'RynoBy'),
            projects: '项目', artifacts: 'Artifacts', code: 'Code',
            videos: '本店的片子', collection: '收藏册', settings: '设置', plans: '套餐'
        })[state.page] || 'RynoBy';
    }

    function sideHTML() {
        var navs = NAV.map(n => `
          <button class="rb-nav ${state.page === n.k ? 'active' : ''}" data-rb="page" data-page="${n.k}">
            <span class="rb-nav-ico">${n.icon}</span><span>${esc(n.zh)}</span>
            ${n.k === 'collection' ? '<span class="rb-nav-dot"></span>' : ''}
          </button>`).join('');
        var convs = state.convs.slice(0, 12).map(c => `
          <button class="rb-conv ${c.id === state.activeId && state.page === 'chat' ? 'active' : ''}" data-rb="conv" data-id="${esc(c.id)}">
            <span class="rb-conv-ico">◌</span><span class="rb-conv-title">${esc(c.title || '新对话')}</span>
          </button>`).join('');
        var t = tier();
        var tierLabel = ({ free: 'Free 免费', pro: 'Pro 套餐（已关注）', max: 'Max 套餐（已充电）' })[t] || 'Free 免费';
        return `
          <div class="rb-side-top">
            <button class="rb-side-toggle" data-rb="toggle-side" title="收起侧栏">☰</button>
            <button class="rb-new" data-rb="new-chat"><span class="rb-new-plus">＋</span><span>新对话</span></button>
          </div>
          <nav class="rb-navs">${navs}</nav>
          <div class="rb-recent-label">最近</div>
          <div class="rb-convs">${convs || '<div class="rb-empty">还没有对话</div>'}</div>
          <div class="rb-side-foot">
            <button class="rb-user" data-rb="avatar">
              <img class="rb-user-ava" src="Theme/Profile_img/UserAva.jpg" alt="">
              <span class="rb-user-meta"><b>${esc(user())}</b><small>${esc(tierLabel)}</small></span>
              <span class="rb-user-caret">⌄</span>
            </button>
          </div>`;
    }

    function modelBtnHTML() {
        var label = state.model === 'dayu' ? '大肥鱼 1.0' : 'RynoBy';
        return `<button class="rb-model-btn" data-rb="model">${esc(label)} <span class="rb-model-caret">⌄</span></button>`;
    }

    function headHTML() {
        var t = tier();
        return `
          <button class="rb-head-menu" data-rb="head-menu" title="菜单">${esc(pageTitle())} <span class="rb-head-caret">⌄</span></button>
          <span class="rb-head-spacer"></span>
          ${isToy() ? `<button class="rb-tier ${t}" data-rb="page" data-page="plans" title="套餐">${esc(({free:'Free',pro:'Pro',max:'Max'})[t]||'Free')}</button>` : ''}
          <button class="rb-head-ic" data-rb="voice" title="朗读">◖))</button>
          <button class="rb-head-ic" data-rb="theme-cycle" title="主题">◐</button>`;
    }

    function stageHTML() {
        switch (state.page) {
            case 'chat': return chatHTML();
            case 'artifacts': return artifactsHTML();
            case 'code': return codeHTML();
            case 'collection': return collectionHTML();
            case 'settings': return settingsHTML();
            case 'plans': return plansHTML();
            case 'projects': return simpleHTML('项目', '这里会放你做出来的项目。先从一次对话开始吧。', '▤');
            case 'videos': return simpleHTML('本店的片子', '店主剪辑的视频都放在这里。', '▷');
            default: return chatHTML();
        }
    }

    function simpleHTML(title, desc, ico) {
        return `<div class="rb-simple"><div class="rb-simple-ico">${ico}</div><h2>${esc(title)}</h2><p>${esc(desc)}</p></div>`;
    }

    function chatHTML() {
        var g = greetLines();
        var c = conv();
        var msgs = (c && c.messages) || [];
        if (!msgs.length) {
            var q = QUICK.map(x => `<button class="rb-quick" data-rb="quick" data-q="${x.k}"><span>${x.icon}</span>${esc(x.zh)}</button>`).join('');
            return `
              <div class="rb-welcome">
                <div class="rb-welcome-mark">✿</div>
                <h1>${esc(g[0])}，${esc(user())}</h1>
                <p class="rb-welcome-sub">${esc(g[1])}</p>
                <div class="rb-quicks">${q}</div>
              </div>`;
        }
        return `<div class="rb-msgs">${msgs.map(m => bubbleHTML(m)).join('')}</div>`;
    }

    function bubbleHTML(m) {
        if (m.role === 'user') {
            return `<div class="rb-row rb-row-user"><div class="rb-bubble rb-bubble-user">${esc(m.text)}</div>
              <img class="rb-msg-ava" src="Theme/Profile_img/UserAva.jpg" alt=""></div>`;
        }
        var mark = m.model === 'dayu' ? '<span class="rb-bot-mark fish">🐟</span>' : '<span class="rb-bot-mark">✿</span>';
        return `<div class="rb-row rb-row-bot">${mark}<div class="rb-bubble rb-bubble-bot">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`;
    }

    function composerHTML() {
        var ph = state.model === 'dayu' ? '和大肥鱼聊聊…' : '和 RynoBy 聊点什么…';
        var rest = '';
        if (isToy() && typeof DaolaPlan !== 'undefined' && DaolaPlan.hasRest()) {
            var st = DaolaPlan.checkFatigue();
            if (st.blocked) rest = `<span class="rb-rest tired">😴 ${esc(DaolaPlan.msg('tired', { s: Math.max(1, Math.ceil(st.remainingMs/1000)) }))}</span>`;
            else if (st.used > 0) rest = `<span class="rb-rest">${esc(DaolaPlan.msg('restHint', { n: st.used, limit: st.limit }))}</span>`;
        }
        return `
          <div class="rb-composer-wrap">
            <div class="rb-composer">
              <button class="rb-plus" data-rb="plus" title="添加">＋</button>
              <textarea class="rb-input" data-rb="input" rows="1" placeholder="${esc(ph)}"></textarea>
              <div class="rb-composer-foot">
                <span class="rb-foot-left">${rest}</span>
                ${modelBtnHTML()}
                <button class="rb-send" data-rb="send" title="发送">↑</button>
              </div>
            </div>
            <div class="rb-disclaimer">RynoBy 也会出错，请核对重要信息。所有对话只保存在这台设备上。</div>
          </div>`;
    }

    /* ---------- 页面：Artifacts / Code / 收藏册 / 设置 / 套餐 ---------- */
    function artifactsHTML() {
        var cards = ARTIFACTS.map(a => `
          <button class="rb-art-card ${a.locked ? 'locked' : ''} ${state.artPreview === a.id ? 'active' : ''}" data-rb="art-open" data-id="${a.id}">
            <span class="rb-art-thumb">${a.locked ? '🔒' : (a.preview === 'game' ? '▶' : '◇')}</span>
            <span class="rb-art-name">${esc(a.title)}</span>
            <span class="rb-art-tag">${esc(a.tag)}</span>
          </button>`).join('');
        var preview = '';
        if (state.artPreview) {
            var a = ARTIFACTS.find(x => x.id === state.artPreview);
            if (a && !a.locked) {
                preview = `<div class="rb-art-preview">
                  <div class="rb-art-prev-head"><b>${esc(a.title)}</b><span>给 RynoBy 画的</span><button class="rb-art-close" data-rb="art-close">×</button></div>
                  ${a.preview === 'game' ? gameHTML() : '<div class="rb-art-placeholder">预览区</div>'}
                  <div class="rb-art-prev-foot">
                    <button class="rb-mini-btn" data-rb="art-again">再猜一次</button>
                    <button class="rb-mini-btn" data-rb="art-hero">主角是 Haiku</button>
                    <button class="rb-mini-btn" data-rb="art-feed">喂大肥鱼</button>
                  </div>
                </div>`;
            }
        }
        return `<div class="rb-artifacts">
          <div class="rb-arts-list">
            <h2>Artifacts</h2>
            <p class="rb-arts-desc">你让 RynoBy 出的作品都在这儿。已收集 ${ARTIFACTS.length} 个。</p>
            <div class="rb-arts-grid">${cards}</div>
          </div>
          ${preview}
        </div>`;
    }

    function gameHTML() {
        var eaten = state.artPlay ? state.artPlay.eaten : 0;
        return `<div class="rb-game">
          <div class="rb-game-head"><span>大肥鱼吃饭图</span><span>吃了 ${eaten} 个 · 通关 0</span></div>
          <div class="rb-game-board" data-rb="game-board"></div>
          <div class="rb-game-tip">方向键或 WASD 控制（手机点下方按钮），每吃 5 个涨一点</div>
          <div class="rb-game-pad">
            <button data-rb="move" data-dir="up">↑</button>
            <div><button data-rb="move" data-dir="left">←</button><button data-rb="move" data-dir="down">↓</button><button data-rb="move" data-dir="right">→</button></div>
          </div>
        </div>`;
    }

    function codeHTML() {
        return `<div class="rb-code">
          <div class="rb-code-head">⌘ Code <span class="rb-code-sub">仿终端 · 本地演示</span></div>
          <div class="rb-code-body" data-rb="code-body">
            <div class="rb-code-line rb-code-hi">欢迎来到 RynoBy Code（RynoOS 本机版）</div>
            <div class="rb-code-line">/help 看命令，直接说也行。</div>
            <div class="rb-code-line">cd /home/rynoos/rynoby</div>
            <div class="rb-code-line">　</div>
            <div class="rb-code-line">客人又推开了 Code 这扇门。</div>
            <div class="rb-code-line">大肥鱼还在第 4 行发呆……对，是本小组改去的。故事需要它。</div>
            <div class="rb-code-line">客人先看了看四周，输入了 ls。</div>
          </div>
          <div class="rb-code-cmds"><button data-rb="code-cmd" data-cmd="/reset">/reset</button><button data-rb="code-cmd" data-cmd="exit">exit</button><button data-rb="code-cmd" data-cmd="并行">并行</button></div>
          <div class="rb-code-input"><span>&gt;</span><input data-rb="code-input" placeholder="输入命令，例如 help / ls" ></div>
        </div>`;
    }

    function collectionHTML() {
        var tabs = ['收藏册', '成就', '相册', '角色'];
        var cards = COLLECTION.map(c => `
          <button class="rb-col-card" data-rb="col-open" data-id="${c.id}">
            <span class="rb-col-thumb" style="background:${c.color}">${c.emoji}</span>
            <span class="rb-col-name">${esc(c.title)}</span>
            <span class="rb-col-tag">${esc(c.tag)}</span>
          </button>`).join('');
        return `<div class="rb-collection">
          <h2>收藏册</h2>
          <div class="rb-col-tabs">${tabs.map((t,i)=>`<button class="${i===0?'active':''}" data-rb="col-tab">${t}</button>`).join('')}</div>
          <div class="rb-col-count">收藏 ${COLLECTION.length} · 成就 9/36 · 相册 13 · 角色 4</div>
          <div class="rb-col-grid">${cards}</div>
        </div>`;
    }

    function settingsHTML() {
        var themes = [
            { k: 'system', zh: '跟随系统' }, { k: 'light', zh: '浅色' },
            { k: 'dark', zh: '深色' }, { k: '1987', zh: '1987 模式' }
        ];
        return `<div class="rb-settings">
          <h2>设置</h2>
          <div class="rb-set-group">
            <div class="rb-set-title">个人资料</div>
            <div class="rb-set-row"><span class="rb-set-label">昵称</span><span class="rb-set-val">${esc(user())}</span></div>
            <div class="rb-set-row"><span class="rb-set-label">账号</span><span class="rb-set-val">用 B站昵称　已绑定：${esc(user())}</span></div>
          </div>
          <div class="rb-set-group">
            <div class="rb-set-title">用量与套餐</div>
            <div class="rb-set-row"><span class="rb-set-label">当前套餐</span><span class="rb-set-val">${esc(({free:'Free',pro:'Pro',max:'Max'})[tier()])} · 今天已用 0%</span></div>
            <p class="rb-set-note">Free / Pro 每天聊 5 次会休息 10 秒；Max 不限。所有回答在本机生成，不联网。</p>
          </div>
          <div class="rb-set-group">
            <div class="rb-set-title">外观</div>
            <div class="rb-theme-list">${themes.map(t=>`<button class="rb-theme ${state.theme===t.k?'active':''}" data-rb="set-theme" data-theme="${t.k}">${t.zh}${state.theme===t.k?' ✓':''}</button>`).join('')}</div>
          </div>
          <div class="rb-set-group">
            <div class="rb-set-title">声音</div>
            <div class="rb-set-row"><span class="rb-set-label">背景音乐</span><button class="rb-switch ${state.bgm?'on':''}" data-rb="toggle-bgm"><span></span></button></div>
            <div class="rb-set-row"><span class="rb-set-label">角色配音</span><button class="rb-switch ${state.voice?'on':''}" data-rb="toggle-voice"><span></span></button></div>
          </div>
        </div>`;
    }

    function plansHTML() {
        var t = tier();
        function card(k, name, price, sub, btn, feats, cls) {
            return `<div class="rb-plan ${t===k?'cur':''} ${cls||''}">
              <div class="rb-plan-ico">${({free:'☕',pro:'☕',max:'📚'})[k]}</div>
              <div class="rb-plan-name">${name}</div><div class="rb-plan-price">${price}</div>
              <div class="rb-plan-sub">${sub}</div>
              <div class="rb-plan-btn ${t===k?'done':''}" data-rb="plan-act" data-plan="${k}">${btn}</div>
              <ul class="rb-plan-feats">${feats.map(f=>`<li>✓ ${f}</li>`).join('')}</ul>
            </div>`;
        }
        return `<div class="rb-plans">
          <h2>选一个适合你的套餐</h2>
          <div class="rb-plan-cards">
            ${card('free','Free','免费坐坐','来随便坐坐', t==='free'?'已包含':'当前档位',
              ['Chat 对话','聊聊日常','本地词库回答','5 次后休息 10 秒'])}
            ${card('pro','Pro','关注','关注 RynoOS官方 解锁', t==='pro'?'已解锁':'去关注',
              ['Free 全部','Daola Bot','新建对话','1 个 Bot','仍 5 次休息'],'pro')}
            ${card('max','Max','包月充电','包月或一次性充电解锁全部', t==='max'?'已解锁':'升级到 Max',
              ['Pro 全部','不限 Bot','聊天不休息','全部功能 🎉'],'max')}
          </div>
          <p class="rb-plans-note">充电在哔哩哔哩官方窗口完成，RynoOS 不接触支付，也不上传任何对话内容。</p>
        </div>`;
    }

    /* ---------- 主渲染 ---------- */
    function render() {
        if (!rootEl || !rootEl.isConnected) return;
        rootEl.innerHTML = `
          <aside class="rb-side" data-rb="side">${sideHTML()}</aside>
          <section class="rb-main">
            <header class="rb-head">${headHTML()}</header>
            <div class="rb-stage" data-rb="stage">${stageHTML()}</div>
            ${state.page === 'chat' ? composerHTML() : ''}
          </section>
          ${menuHTML()}`;
        applyTheme();
        if (state.page === 'chat') {
            var inp = rootEl.querySelector('[data-rb="input"]');
            if (inp) inp.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
            });
        }
        if (state.page === 'code') {
            var ci = rootEl.querySelector('[data-rb="code-input"]');
            if (ci) ci.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') { e.preventDefault(); codeCommand(ci.value); ci.value = ''; }
            });
        }
        if (state.page === 'artifacts' && state.artPreview) startGameIfNeeded();
    }

    function menuHTML() {
        if (state.menu === 'avatar') {
            var items = [
                ['page','设置','settings','⚙'], ['page','升级套餐','plans','★'],
                ['page','收藏册','collection','▦'], ['page','看开店视频','videos','▷'],
                ['act','获取帮助','help','?'], ['act','关于','about','ⓘ'], ['act','退出登录','logout','↪']
            ];
            return `<div class="rb-menu rb-avatar-menu"><div class="rb-menu-head"><img src="Theme/Profile_img/UserAva.jpg" alt=""><b>${esc(user())}</b><small>${esc(({free:'Free 免费',pro:'Pro 套餐（已关注）',max:'Max 套餐（已充电）'})[tier()])}</small></div>
              ${items.map(it=>`<button class="rb-menu-item" data-rb="${it[0]==='page'?'page':'menu-act'}" ${it[0]==='page'?`data-page="${it[2]}"`:`data-act="${it[2]}"`}><span>${it[3]}</span>${it[1]}</button>`).join('')}</div>`;
        }
        if (state.menu === 'model') {
            return `<div class="rb-menu rb-model-menu">
              <button class="rb-menu-item ${state.model==='rynoby'?'sel':''}" data-rb="set-model" data-model="rynoby"><span>✿</span><b>RynoBy</b><small>本机取词 · 默认</small></button>
              <button class="rb-menu-item ${state.model==='dayu'?'sel':''}" data-rb="set-model" data-model="dayu"><span>🐟</span><b>大肥鱼 1.0 <em>[实习]</em></b><small>答不上来就推给 RynoBy</small></button>
            </div>`;
        }
        if (state.menu === 'head') {
            var navs = NAV.map(n=>`<button class="rb-menu-item ${state.page===n.k?'sel':''}" data-rb="page" data-page="${n.k}"><span>${n.icon}</span>${n.zh}</button>`).join('');
            return `<div class="rb-menu rb-head-menu-pop">${navs}</div>`;
        }
        return '';
    }

    function applyTheme() {
        if (!rootEl) return;
        rootEl.classList.remove('rb-theme-light', 'rb-theme-1987');
        var th = state.theme;
        if (th === 'system') {
            try { th = (global.matchMedia && matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark'; }
            catch (e) { th = 'dark'; }
        }
        if (th === 'light') rootEl.classList.add('rb-theme-light');
        if (th === '1987') rootEl.classList.add('rb-theme-1987');
    }

    /* ============================ 交互 ============================ */
    function onClick(e) {
        var el = e.target.closest('[data-rb]');
        if (!el) {
            if (state.menu) { state.menu = null; render(); }
            return;
        }
        var a = el.dataset.rb;
        switch (a) {
            case 'page':
                state.page = el.dataset.page; state.menu = null;
                if (state.page !== 'artifacts') { state.artPreview = null; stopGame(); }
                render(); markActive(); break;
            case 'conv':
                state.activeId = el.dataset.id; state.page = 'chat'; save(); render(); markActive(); break;
            case 'new-chat':
                newChat(); break;
            case 'toggle-side':
                if (rootEl) rootEl.classList.toggle('rb-side-collapsed'); break;
            case 'avatar': state.menu = state.menu === 'avatar' ? null : 'avatar'; render(); break;
            case 'model': state.menu = state.menu === 'model' ? null : 'model'; render(); break;
            case 'head-menu': state.menu = state.menu === 'head' ? null : 'head'; render(); break;
            case 'set-model':
                state.model = el.dataset.model; state.menu = null; save(); render(); markActive(); break;
            case 'quick': quickAction(el.dataset.q); break;
            case 'send': send(); break;
            case 'plus': toast('添加附件功能即将到来'); break;
            case 'voice': toast(state.voice ? '朗读已开启' : '朗读已关闭'); break;
            case 'theme-cycle': cycleTheme(); break;
            case 'set-theme': state.theme = el.dataset.theme; save(); render(); break;
            case 'toggle-bgm': state.bgm = !state.bgm; save(); render(); toast(state.bgm?'背景音乐开':'背景音乐关'); break;
            case 'toggle-voice': state.voice = !state.voice; save(); render(); break;
            case 'art-open':
                state.artPreview = el.dataset.id; render();
                if (state.artPreview === 'fish') startGameIfNeeded(); break;
            case 'art-close': state.artPreview = null; stopGame(); render(); break;
            case 'art-again': if (state.artPlay) { state.artPlay.eaten = 0; render(); startGameIfNeeded(); } break;
            case 'art-hero': toast('主角已切换为 Haiku'); break;
            case 'art-feed': toast('大肥鱼吃得很开心 🐟'); break;
            case 'move': moveFish(el.dataset.dir); break;
            case 'code-cmd': codeCommand(el.dataset.cmd); break;
            case 'col-tab': toast('分类切换（演示）'); break;
            case 'col-open': toast('已收藏 · ' + (COLLECTION.find(c=>c.id===el.dataset.id)||{}).title); break;
            case 'plan-act': planAction(el.dataset.plan); break;
            case 'menu-act': menuAct(el.dataset.act); break;
        }
    }

    function newChat() {
        var id = uid();
        state.convs.unshift({ id: id, title: '新对话', messages: [], created: Date.now() });
        state.convs = state.convs.slice(0, 40);
        state.activeId = id; state.page = 'chat'; state.menu = null;
        save(); render(); markActive();
        var inp = rootEl && rootEl.querySelector('[data-rb="input"]');
        if (inp) inp.focus();
    }

    function quickAction(k) {
        var map = {
            write: '帮我写点东西', game: '做个小游戏', ask: '问点什么',
            chat: '随便聊聊', intern: 'hi'
        };
        var inp = rootEl && rootEl.querySelector('[data-rb="input"]');
        if (inp) { inp.value = map[k] || ''; inp.focus(); }
    }

    function cycleTheme() {
        var order = ['dark', 'light', 'system', '1987'];
        var i = order.indexOf(state.theme);
        state.theme = order[(i + 1) % order.length];
        save(); render();
        toast('主题：' + ({dark:'深色',light:'浅色',system:'跟随系统','1987':'1987 模式'})[state.theme]);
    }

    function menuAct(act) {
        state.menu = null;
        if (act === 'help') toast('RynoBy 在本机离线回答，所有对话只保存在这台设备。');
        else if (act === 'about') toast('RynoBy · RynoOS 内置 AI，GPLv3 开源');
        else if (act === 'logout') toast('RynoOS 账号在本机管理，无需退出');
        render();
    }

    async function planAction(k) {
        if (k === 'free') { toast('当前档位：Free'); return; }
        if (!isToy() || typeof DaolaPlan === 'undefined') { toast('套餐功能仅在哔哩哔哩 Toy 版提供'); return; }
        if (k === 'pro') {
            await DaolaPlan.goFollow();
            toast('请在弹出的窗口关注 RynoOS官方，回来后点档位徽章检测');
        } else if (k === 'max') {
            await DaolaPlan.openCharge('monthly');
            toast('充电在官方窗口完成，回来后点档位徽章检测');
        }
    }

    function toast(msg) {
        var a = app();
        if (a && typeof a.toast === 'function') { a.toast(msg); return; }
        if (!rootEl) return;
        var t = rootEl.querySelector('.rb-toast');
        if (!t) { t = document.createElement('div'); t.className = 'rb-toast'; rootEl.appendChild(t); }
        t.textContent = msg; t.classList.add('show');
        clearTimeout(toast._t); toast._t = setTimeout(function(){ t.classList.remove('show'); }, 2200);
    }

    function markActive() { state.lastActive = Date.now(); state.asleep = false; resetSleepTimer(); }

    /* ---------- 发消息 / 大肥鱼 / RynoBy 本地回复 ---------- */
    async function send() {
        var inp = rootEl && rootEl.querySelector('[data-rb="input"]');
        var text = String(inp ? inp.value : '').trim();
        if (!text) return;
        if (typeof DaolaPlan !== 'undefined' && isToy() && DaolaPlan.active()) {
            var st = DaolaPlan.checkFatigue();
            if (st.blocked) { toast(DaolaPlan.msg('tired', { s: Math.max(1, Math.ceil(st.remainingMs/1000)) })); return; }
        }
        inp.value = ''; inp.style.height = '';
        var c = conv(); if (!c) return;
        c.messages.push({ role: 'user', text: text, at: Date.now() });
        if (c.title === '新对话' || !c.title) c.title = text.slice(0, 18);
        save(); render(); markActive();

        var reply;
        if (state.model === 'dayu') reply = dayuReply(text);
        else reply = rynobyReply(text);
        c.messages.push({ role: 'bot', text: reply, model: state.model, at: Date.now() });
        save(); render(); markActive();

        if (typeof DaolaPlan !== 'undefined' && isToy() && DaolaPlan.active()) DaolaPlan.noteMessage();
    }

    function rynobyReply(text) {
        var a = app();
        try {
            if (a && typeof a._localReply === 'function') return a._localReply(text);
        } catch (e) {}
        try {
            if (typeof Fingo !== 'undefined' && typeof Fingo.buildPreviewReply === 'function') {
                var r = Fingo.buildPreviewReply(text, { fallbackText: '我在呢，这个问题我还不太懂，换个说法试试？' });
                if (r && String(r).trim()) return String(r).trim();
            }
        } catch (e) {}
        return '我在呢，这个问题我还不太懂，换个说法试试？';
    }

    function dayuReply(text) {
        var t = String(text || '').toLowerCase();
        if (t.includes('白米饭')) return '哇！白米饭，我要吃！快给我！';
        if (/\b(hi|hello)\b/.test(t) || t === '你好' || t === '嗨' || t === '哈喽') {
            return '喂！本鱼在！有什么事直接说，本鱼能答的都答，答不了的就推给白米饭。';
        }
        return '我还不懂 ' + text + ' 是什么呢，让我问问RynoBy......\n' + rynobyReply(text);
    }

    /* ---------- 睡觉机制 ---------- */
    function sleepMessage() {
        return '……\nZzz\n（RynoBy 睡着了。写字板上写着：「三分钟没人说话，我就睡了。」）';
    }
    function resetSleepTimer() {
        if (state.sleepTimer) { clearTimeout(state.sleepTimer); state.sleepTimer = null; }
        if (state.model !== 'rynoby') return;
        state.sleepTimer = setTimeout(function () {
            if (state.model !== 'rynoby') return;
            if (Date.now() - state.lastActive < SLEEP_MS) return;
            var c = conv();
            if (c) {
                c.messages.push({ role: 'bot', text: sleepMessage(), model: 'rynoby', at: Date.now() });
                save();
                state.asleep = true;
                if (state.page === 'chat') render();
            }
        }, SLEEP_MS);
    }

    /* ---------- 贪吃蛇小游戏（Artifacts 预览可点来点去） ---------- */
    var fishDir = 'right', fishTimer = null;
    function startGameIfNeeded() {
        var board = rootEl && rootEl.querySelector('[data-rb="game-board"]');
        if (!board) return;
        if (!state.artPlay) state.artPlay = { eaten: 0, snake: [[5,5],[4,5],[3,5]], food: [8,5], dir: 'right' };
        drawGame();
        if (!fishTimer) fishTimer = setInterval(tickGame, 420);
    }
    function stopGame() { if (fishTimer) { clearInterval(fishTimer); fishTimer = null; } }
    function drawGame() {
        var board = rootEl && rootEl.querySelector('[data-rb="game-board"]');
        if (!board || !state.artPlay) return;
        var g = state.artPlay;
        var cells = '';
        for (var y = 0; y < 10; y++) for (var x = 0; x < 10; x++) {
            var isHead = g.snake[0] && g.snake[0][0] === x && g.snake[0][1] === y;
            var isBody = g.snake.slice(1).some(s => s[0] === x && s[1] === y);
            var isFood = g.food && g.food[0] === x && g.food[1] === y;
            var cls = 'rb-g-cell' + (isHead?' head':'') + (isBody?' body':'') + (isFood?' food':'');
            cells += `<div class="${cls}">${isHead?'🐟':(isFood?'🍚':'')}</div>`;
        }
        board.innerHTML = cells;
        var head = rootEl.querySelector('.rb-game-head span:last-child');
        if (head) head.textContent = '吃了 ' + g.eaten + ' 个 · 通关 0';
    }
    function tickGame() {
        if (!state.artPlay || state.page !== 'artifacts' || state.artPreview !== 'fish') { stopGame(); return; }
        var g = state.artPlay;
        var h = g.snake[0].slice();
        var d = ({ up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] })[fishDir] || [1,0];
        h[0] = (h[0] + d[0] + 10) % 10; h[1] = (h[1] + d[1] + 10) % 10;
        if (g.food && h[0] === g.food[0] && h[1] === g.food[1]) {
            g.eaten++; g.snake.unshift(h);
            g.food = [Math.floor(Math.random()*10), Math.floor(Math.random()*10)];
        } else { g.snake.unshift(h); g.snake.pop(); }
        drawGame();
    }
    function moveFish(dir) { fishDir = dir; if (state.artPlay) state.artPlay.dir = dir; }

    function codeCommand(cmd) {
        var body = rootEl && rootEl.querySelector('[data-rb="code-body"]');
        if (!body) return;
        var out = '';
        var c = String(cmd || '').trim();
        if (c === 'help') out = '命令：help / ls / reset / exit / 并行。也可以直接说话。';
        else if (c === 'ls') out = 'daola.js  daola-bots.js  daola-rynoby.js  ai.txt  README.md';
        else if (c === '/reset' || c === 'reset') out = '已重置终端。';
        else if (c === 'exit') out = '再见，客人。';
        else if (c === '并行') out = '大肥鱼和 RynoBy 开始并行工作……';
        else out = '本机演示环境：' + c + '（RynoBy 记下了）';
        var line = document.createElement('div'); line.className = 'rb-code-line';
        line.innerHTML = '<span style="color:#e8a">guest@rynoby</span>: ' + esc(c) + '<br>' + esc(out);
        body.appendChild(line); body.scrollTop = body.scrollHeight;
    }

    /* ============================ 对外 API ============================ */
    function mount(container, a) {
        hostApp = a || null;
        // 幂等：已挂载在同一容器则只重绘，不重建（保住游戏/输入状态）
        if (rootEl && rootEl.isConnected && rootEl.parentNode === container) {
            render(); markActive(); return;
        }
        load();
        state.menu = null;   // 浮层属于临时状态，绝不跨次残留
        rootEl = document.createElement('div');
        rootEl.className = 'rb-root';
        container.appendChild(rootEl);
        rootEl.addEventListener('click', onClick);
        rootEl.addEventListener('input', function (e) {
            if (e.target && e.target.matches('[data-rb="input"]')) {
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(120, e.target.scrollHeight) + 'px';
            }
        });
        document.addEventListener('keydown', onKey);
        render(); markActive();
        // 进场只做一次轻微的淡入（动画挂在 .rb-root 自身，不存在“白色盖层”残留的风险）
        rootEl.classList.add('rb-enter');
        setTimeout(function () { if (rootEl) rootEl.classList.remove('rb-enter'); }, 320);
    }
    function onKey(e) {
        if (state.page === 'artifacts' && state.artPreview === 'fish') {
            var k = e.key.toLowerCase();
            if (k === 'arrowup' || k === 'w') { moveFish('up'); e.preventDefault(); }
            else if (k === 'arrowdown' || k === 's') { moveFish('down'); e.preventDefault(); }
            else if (k === 'arrowleft' || k === 'a') { moveFish('left'); e.preventDefault(); }
            else if (k === 'arrowright' || k === 'd') { moveFish('right'); e.preventDefault(); }
        }
    }
    function unmount() {
        stopGame();
        if (state.sleepTimer) { clearTimeout(state.sleepTimer); state.sleepTimer = null; }
        document.removeEventListener('keydown', onKey);
        if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
        rootEl = null;
    }
    function setModel(m) { state.model = (m === 'dayu' ? 'dayu' : 'rynoby'); save(); if (rootEl) render(); markActive(); }
    function setPage(p) { state.page = p || 'chat'; if (rootEl) render(); markActive(); }

    global.RynoBy = {
        state: state, isToy: isToy,
        mount: mount, unmount: unmount, render: render, setModel: setModel, setPage: setPage,
        sleepMessage: sleepMessage, dayuReply: dayuReply, rynobyReply: rynobyReply,
        _game: { start: startGameIfNeeded, stop: stopGame, move: moveFish },
        _helpers: { esc: esc, user: user, tier: tier, app: app, conv: conv, save: save, uid: uid, greetLines: greetLines }
    };
})(window);
