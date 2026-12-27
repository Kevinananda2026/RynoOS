/**
 * RynoOS — Daola 竞技场（Daola vs Daola）
 *
 * 两只 Daola 共用「同一套 AI 大脑」，只换性格参数：
 *   · 疾风 Azure（蓝圈）—— 跑得快、射得勤、目光短（lookahead 小）、爱进攻
 *   · 棋手 Amber（橙圈）—— 慢一点、会预判走位、会躲到石柱后（lookahead 大）
 *
 * 真物理、真模拟、真统计：
 *   · 每帧固定步长推进；AI 每隔一小段时间采样 16 个候选方向 × 冲刺与否，
 *     各自往前模拟数步，用评分函数挑最好的一步（不是写死的路径）。
 *   · 命中率 / 冲刺次数 / 造成伤害 / 比分 全部来自真实事件累加，绝不伪造。
 *   · 全程离线，无任何网络请求；历史战绩只存 localStorage。
 *
 * Daola 形象取自用户自绘 前.svg（7 片 #3cfdc1 花瓣 + 2 条黑色弧线眼睛）。
 *
 * Copyright (C) 2026 KevinAnanda2026 / RynoOS contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
const DaolaArenaApp = {
    STORAGE_KEY: 'rynoos.daolaArena.v1',

    windowId: null,
    container: null,
    root: null,
    raf: null,
    lastFrameAt: 0,
    acc: 0,
    destroyed: false,
    _unsub: null,
    _canvas: null,
    _ctx: null,

    DICT: {
        zh: {
            title: 'Daola 竞技场', subtitle: '同一套 AI · 两种性格 · 真打一场',
            azure: '疾风', amber: '棋手', azureTag: '快 · 射得勤', amberTag: '慢 · 会预判',
            start: '开始对战', pause: '暂停', resume: '继续', reset: '重置',
            speed: '速度', target: '先胜', round: '回合', score: '比分',
            shots: '开火', hits: '命中', accuracy: '命中率', dashes: '冲刺',
            damage: '造成伤害', taken: '承受伤害', ko: '击倒',
            history: '本机历史战绩', noHistory: '还没有战绩，打一场试试。',
            win: '获胜', draw: '平局', matches: '总场次', clearHistory: '清空战绩',
            tip: '提示：疾风反应快但目光短，棋手看得远、会预判躲弹。谁会赢？',
            langNote: '数据全部来自真实对战，只保存在这台设备上。',
            confirmClear: '确定清空本机历史战绩吗？',
            vs: 'VS', ready: '准备就绪', fighting: '对战中', ended: '本局结束',
            codeLines: '同一套 AI · 两种参数', nextRound: '下一回合',
            detailTitle: '它是怎么想的？', detail:
                '每一步，两只 Daola 都会把 16 个方向各往前模拟几步，给「离对手的距离、有没有石柱挡、敌方子弹会不会打到、血少时去不去吃回血心」打分，然后挑最高分的那步走。区别只是参数：疾风模拟 2 步、棋手模拟 8 步。',
            collapse: '收起原理', expand: '它是怎么想的？'
        },
        en: {
            title: 'Daola Arena', subtitle: 'One AI · Two personalities · A real fight',
            azure: 'Swift', amber: 'Tactician', azureTag: 'Fast · rapid fire', amberTag: 'Slow · predicts',
            start: 'Start', pause: 'Pause', resume: 'Resume', reset: 'Reset',
            speed: 'Speed', target: 'First to', round: 'Round', score: 'Score',
            shots: 'Shots', hits: 'Hits', accuracy: 'Accuracy', dashes: 'Dashes',
            damage: 'Damage', taken: 'Taken', ko: 'KOs',
            history: 'Local match history', noHistory: 'No matches yet. Start one.',
            win: 'won', draw: 'draw', matches: 'Matches', clearHistory: 'Clear history',
            tip: 'Tip: Swift reacts fast but sees little; Tactician looks ahead and dodges. Who wins?',
            langNote: 'All numbers come from a real fight, stored only on this device.',
            confirmClear: 'Clear local match history?',
            vs: 'VS', ready: 'Ready', fighting: 'Fighting', ended: 'Match over',
            codeLines: 'One AI · Two parameter sets', nextRound: 'Next round',
            detailTitle: 'How does it think?', detail:
                'Every step, both Daolas simulate 16 directions a few steps ahead, scoring distance to the opponent, pillar cover, incoming bullets and health pickups — then take the best. The only difference is parameters: Swift looks 2 steps ahead, Tactician 8.',
            collapse: 'Hide', expand: 'How does it think?'
        }
    },

    /* ===================== 常量与场地 ===================== */
    FIELD_W: 1200, FIELD_H: 760,
    R: 27,                 // Daola 半径
    BULLET_R: 7,
    STEP: 1 / 60,          // 固定物理步长
    HEART_EVERY: 6,        // 每 6 秒生成一个回血心

    // 7 片花瓣 + 2 条眼睛，取自用户 前.svg；坐标含原始 translate
    PETAL_PATHS: [
        'M250.72189,183.83233c-6.62753,18.54218 -16.80056,31.8578 -22.72209,29.74126c-5.92154,-2.11653 -5.34921,-18.86373 1.27833,-37.40591c6.62753,-18.54218 16.80056,-31.8578 22.72209,-29.74126c5.92153,2.11653 5.34921,18.86373 -1.27833,37.40591z',
        'M248.2946,187.80034c-13.48972,14.34448 -28.13891,22.48065 -32.71989,18.17264c-4.58098,-4.30801 2.64099,-19.42883 16.13071,-33.77331c13.48972,-14.34448 28.13891,-22.48065 32.71989,-18.17264c4.58098,4.30801 -2.64099,19.42883 -16.13071,33.77331z',
        'M244.14781,190.60383c-18.33802,7.17312 -35.06096,8.2406 -37.35173,2.38426c-2.29077,-5.85634 10.71809,-16.41879 29.05611,-23.59192c18.33802,-7.17312 35.06096,-8.2406 37.35173,-2.38426c2.29077,5.85634 -10.71809,16.41879 -29.05611,23.59192z',
        'M239.20026,191.35808c-19.6424,-1.38305 -35.20765,-7.58942 -34.76596,-13.86231c0.44169,-6.2729 16.72305,-10.2369 36.36545,-8.85385c19.6424,1.38305 35.20765,7.58942 34.76596,13.86231c-0.44169,6.2729 -16.72305,10.2369 -36.36544,8.85385z',
        'M233.33753,189.23348c-15.96815,-11.52193 -25.93,-24.99626 -22.25042,-30.09576c3.67958,-5.0995 19.60721,0.10689 35.57537,11.62882c15.96815,11.52193 25.93,24.99626 22.25042,30.09577c-3.67958,5.0995 -19.60721,-0.10689 -35.57537,-11.62882z',
        'M230.248,185.87741c-10.16425,-16.86489 -14.03789,-33.16799 -8.65201,-36.41399c5.38589,-3.246 17.99176,7.79429 28.15601,24.65918c10.16426,16.86489 14.03789,33.16799 8.65201,36.414c-5.38589,3.246 -17.99176,-7.79429 -28.15602,-24.65918z',
        'M228.65197,180.93152c-1.61094,-19.62502 2.16382,-35.9513 8.43117,-36.46576c6.26735,-0.51446 12.65395,14.97771 14.26489,34.60273c1.61094,19.62502 -2.16382,35.9513 -8.43117,36.46576c-6.26735,0.51446 -12.65395,-14.97771 -14.26489,-34.60273z'
    ],
    EYE_PATHS: [
        'M246.76735,182.45575c-2.48759,0.24876 -2.73635,-2.23883 -2.73635,-2.23883l-0.09191,-1.69464c-1.27604,-3.56086 -2.95706,-5.01225 -5.75211,-7.49673c0,0 -1.86852,-1.66091 -0.20761,-3.52943c1.66091,-1.86852 3.52943,-0.20761 3.52943,-0.20761c3.37676,3.00157 5.54072,5.20925 7.12925,9.52506l0.36813,2.90584c0,0 0.24876,2.48759 -2.23883,2.73635z',
        'M259.39668,178.23153c-2.40381,0.6868 -3.09061,-1.71701 -3.09061,-1.71701l-0.29231,-1.17894c-1.90632,-3.81264 -4.2374,-7.02484 -6.86806,-10.39432c0,0 -1.53485,-1.97338 0.43853,-3.50823c1.97338,-1.53485 3.50823,0.43853 3.50823,0.43853c2.81648,3.63346 5.33445,7.10999 7.39344,11.22796l0.62779,2.0414c0,0 0.6868,2.40381 -1.71701,3.09061z'
    ],
    SVG_TX: -204.42513, SVG_TY: -144.45331, SVG_SS: 71.15,

    // 对称石柱布局（公平），矩形 {x,y,w,h}
    PILLARS: [
        { x: 578, y: 90, w: 44, h: 150 },
        { x: 578, y: 520, w: 44, h: 150 },
        { x: 250, y: 340, w: 150, h: 44 },
        { x: 800, y: 340, w: 150, h: 44 }
    ],

    // 两种性格：共用同一套 decide()/simulate()，只有这些数值不同
    PERSONAS: {
        azure: {
            key: 'azure', color: '#2f7cf6', colorSoft: '#dceaff',
            speed: 250, fireInterval: 0.42, bulletSpeed: 560, bulletDamage: 10,
            lookahead: 2, dodgeW: 0.5, coverW: 0.0, distW: 1.0, idealDist: 330,
            healW: 0.35, aimW: 0.8, dashCd: 3.0, dashDur: 0.26, dashMul: 2.35,
            leadAim: 0.0, decisionEvery: 0.12
        },
        amber: {
            key: 'amber', color: '#f2991b', colorSoft: '#fff0d8',
            speed: 205, fireInterval: 0.72, bulletSpeed: 470, bulletDamage: 12,
            lookahead: 8, dodgeW: 2.4, coverW: 1.7, distW: 1.4, idealDist: 380,
            healW: 0.9, aimW: 0.5, dashCd: 3.4, dashDur: 0.24, dashMul: 2.0,
            leadAim: 1.0, decisionEvery: 0.12
        }
    },

    /* ===================== 生命周期 ===================== */
    init(windowId) {
        this.windowId = windowId || `window-${Date.now()}`;
        this.container = document.getElementById(`${this.windowId}-content`);
        this.destroyed = false;
        this.t = this._t();
        this._loadHistory();
        this._buildSprites();
        this._resetMatch(true);
        this.render();
        this._bind();

        this._unsub?.();
        this._unsub = typeof State !== 'undefined' && State.on
            ? State.on('languageChange', () => {
                if (this.container?.isConnected) {
                    this.t = this._t();
                    this.render();
                }
            })
            : null;
    },

    openData() { if (this.container?.isConnected) this.render(); },

    beforeClose() {
        this.destroyed = true;
        this._stopLoop();
        this._unsub?.(); this._unsub = null;
        this.root = null; this._canvas = null; this._ctx = null;
        this.container = null; this.windowId = null;
        return true;
    },

    _t() {
        let l = 'zh';
        try { l = (typeof State !== 'undefined' && State.settings?.language) || l; } catch (_) {}
        return this.DICT[l] || this.DICT.zh;
    },
    _tr(k) { return this.t[k] !== undefined ? this.t[k] : (this.DICT.zh[k] !== undefined ? this.DICT.zh[k] : k); },

    /* ===================== 形象预渲染 ===================== */
    _buildSprites() {
        const S = 192; // 离屏分辨率
        const make = (fillFn) => {
            const c = document.createElement('canvas');
            c.width = S; c.height = S;
            const x = c.getContext('2d');
            const scale = S / this.SVG_SS;
            // SVG path 使用绝对坐标（含 translate(-204,-144) 的语义）；
            // 先平移原点再缩放，把 204..275 → 0..71 的 viewBox 空间。
            x.scale(scale, scale);
            x.translate(this.SVG_TX, this.SVG_TY);
            fillFn(x);
            return c;
        };
        const petals = this.PETAL_PATHS.map(d => new Path2D(d));
        const eyes = this.EYE_PATHS.map(d => new Path2D(d));
        this._spritePetal = make(x => { x.fillStyle = '#3cfdc1'; petals.forEach(p => x.fill(p)); });
        this._spriteEye = make(x => { x.fillStyle = '#000000'; x.strokeStyle = '#000000'; x.lineWidth = 0.5; eyes.forEach(p => { x.fill(p); x.stroke(p); }); });
        this._spritePetalWhite = make(x => { x.fillStyle = '#ffffff'; petals.forEach(p => x.fill(p)); });
    },

    /* ===================== 游戏状态 ===================== */
    _resetMatch(keepHistory = true) {
        this.running = false;
        this.speed = 1;
        this.winTarget = 3;
        this.scores = { azure: 0, amber: 0 };
        this.round = 1;
        this.matchOver = false;
        this.winner = null;
        this.matchTime = 0;
        this.fx = [];
        this._roundTimer = 0;
        this._roundPhase = 'idle'; // idle | count | fight | over
        this._resetRound();
        // 累计统计（整场，跨回合）
        this.stats = {
            azure: this._blankStat(), amber: this._blankStat()
        };
    },

    _blankStat() {
        return { shots: 0, hits: 0, dashes: 0, damage: 0, taken: 0, ko: 0 };
    },

    _resetRound() {
        const mk = (key, x, dir) => ({
            key, x, y: this.FIELD_H / 2,
            vx: 0, vy: 0, r: this.R,
            hp: 100, heading: dir > 0 ? 0 : Math.PI,
            fireTimer: 0.3 + Math.random() * 0.3,
            dashTimer: 0, dashCdTimer: 0,
            decisionTimer: 0, intentAngle: dir > 0 ? 0 : Math.PI, intentDash: false,
            flash: 0, blink: 0, blinkTimer: 1 + Math.random() * 2,
            eyeDX: 0, eyeDY: 0,
            persona: this.PERSONAS[key]
        });
        this.azure = mk('azure', 150, 1);
        this.amber = mk('amber', this.FIELD_W - 150, -1);
        this.bullets = [];
        this.hearts = [];
        this._heartTimer = 2;
        this._roundTimer = 1.6;
        this._roundPhase = 'count';
    },

    /* ===================== 主循环 ===================== */
    _startLoop() {
        if (this.raf) return;
        this.lastFrameAt = performance.now();
        this.acc = 0;
        const loop = (now) => {
            if (this.destroyed) return;
            let dt = (now - this.lastFrameAt) / 1000;
            this.lastFrameAt = now;
            if (dt > 0.1) dt = 0.1;
            if (this.running && !this.matchOver) {
                this.acc += dt * this.speed;
                let guard = 0;
                while (this.acc >= this.STEP && guard++ < 40) {
                    this._step(this.STEP);
                    this.acc -= this.STEP;
                }
            }
            this._draw();
            this.raf = requestAnimationFrame(loop);
        };
        this.raf = requestAnimationFrame(loop);
    },
    _stopLoop() { if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; } },

    /* ===================== 物理一步 ===================== */
    _step(dt) {
        this.matchTime += dt;
        // 回合阶段计时
        if (this._roundPhase === 'count') {
            this._roundTimer -= dt;
            if (this._roundTimer <= 0) this._roundPhase = 'fight';
        } else if (this._roundPhase === 'over') {
            this._roundTimer -= dt;
            if (this._roundTimer <= 0) this._resetRound();
        }

        const fighters = [this.azure, this.amber];
        fighters.forEach(f => {
            f.flash = Math.max(0, f.flash - dt * 4);
            f.blinkTimer -= dt;
            if (f.blinkTimer <= 0) { f.blink = 0.16; f.blinkTimer = 1.8 + Math.random() * 2.6; }
            if (f.blink > 0) f.blink -= dt;
            if (f.dashTimer > 0) f.dashTimer -= dt;
            if (f.dashCdTimer > 0) f.dashCdTimer -= dt;
            if (f.fireTimer > 0) f.fireTimer -= dt;
            f.decisionTimer -= dt;
        });

        if (this._roundPhase === 'fight') {
            fighters.forEach(f => {
                if (f.decisionTimer <= 0) {
                    f.decisionTimer = f.persona.decisionEvery;
                    const opp = f === this.azure ? this.amber : this.azure;
                    this._decide(f, opp);
                }
                this._move(f, dt);
                this._maybeFire(f, f === this.azure ? this.amber : this.azure, dt);
            });
            this._updateBullets(dt);
            this._updateHearts(dt);
            this._checkKO();
        }

        // 特效寿命
        this.fx.forEach(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; });
        this.fx = this.fx.filter(p => p.life > 0);
    },

    /* ===================== AI：共用决策 + 前瞻模拟 ===================== */
    _decide(self, opp) {
        const p = self.persona;
        const best = { score: -Infinity, angle: self.intentAngle, dash: false };
        const N = 16;
        // 16 个候选方向；另评估「不冲刺 / 冲刺」
        for (let i = 0; i < N; i++) {
            const angle = (i / N) * Math.PI * 2;
            for (const dash of [false, true]) {
                if (dash && self.dashCdTimer > 0) continue;
                const s = this._simulate(self, opp, angle, dash, p);
                if (s > best.score) { best.score = s; best.angle = angle; best.dash = dash; }
            }
        }
        self.intentAngle = best.angle;
        self.intentDash = best.dash;
        if (best.dash && self.dashCdTimer <= 0) {
            self.dashTimer = p.dashDur;
            self.dashCdTimer = p.dashCd;
            this.stats[self.key].dashes++;
            this._burst(self, p.color, 10);
        }
    },

    // 把一次候选动作往前模拟 lookahead 步并打分——这是「同一套大脑」的核心
    _simulate(self, opp, angle, dash, p) {
        let x = self.x, y = self.y;
        const spd = p.speed * (dash ? p.dashMul : 1);
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const simStep = 0.08;
        const steps = p.lookahead;
        // 对手速度外推（棋手看得远 → leadAim 高 → 预判更准）
        const lead = simStep * steps * p.leadAim;
        const opx = opp.x + opp.vx * lead;
        const opy = opp.y + opp.vy * lead;

        for (let k = 0; k < steps; k++) {
            x += dx * spd * simStep;
            y += dy * spd * simStep;
            const c = this._collidePoint(x, y, self.r);
            x = c.x; y = c.y;
        }

        let score = 0;
        const dOpp = Math.hypot(opx - x, opy - y);
        // 交战距离偏好
        score -= Math.abs(dOpp - p.idealDist) * 0.02 * p.distW;
        // 血量低→靠近回血心
        if (self.hp < 60 && this.hearts.length) {
            let nearest = Infinity;
            this.hearts.forEach(h => { nearest = Math.min(nearest, Math.hypot(h.x - x, h.y - y)); });
            score -= nearest * 0.02 * p.healW * (1 - self.hp / 100);
        }
        // 掩体：棋手喜欢走到「对手与自己之间有石柱」的位置
        if (p.coverW > 0 && this._lineBlocked(x, y, opx, opy)) score += p.coverW;
        // 躲弹：把敌方子弹按前瞻外推，靠近就扣分
        for (const b of this.bullets) {
            if (b.owner === self.key) continue;
            const fx = b.x + b.vx * simStep * steps;
            const fy = b.y + b.vy * simStep * steps;
            const dd = Math.hypot(fx - x, fy - y);
            if (dd < 90) score -= (90 - dd) / 90 * p.dodgeW;
        }
        // 朝向对手利于开火
        const aim = Math.atan2(opy - y, opx - x);
        const diff = Math.abs(this._angDiff(angle, aim));
        if (diff < 0.6) score += (0.6 - diff) * p.aimW;
        // 轻微偏好继续当前方向，避免抖动
        score -= Math.abs(this._angDiff(angle, self.intentAngle)) * 0.05;
        return score;
    },

    _move(f, dt) {
        const p = f.persona;
        const spd = p.speed * (f.dashTimer > 0 ? p.dashMul : 1);
        let nx = f.x + Math.cos(f.intentAngle) * spd * dt;
        let ny = f.y + Math.sin(f.intentAngle) * spd * dt;
        const c = this._collidePoint(nx, ny, f.r);
        f.vx = (c.x - f.x) / dt; f.vy = (c.y - f.y) / dt;
        f.x = c.x; f.y = c.y;
        // 身体朝向平滑转向移动/意图方向；眼睛看向对手由绘制时单独处理
        f.heading += this._angDiff(f.intentAngle, f.heading) * Math.min(1, dt * 10);
        // 眨眼时眼睛偏移小幅变化，不压边
        const eyeR = 2.2;
        f.eyeDX = Math.cos(f.heading) * eyeR;
        f.eyeDY = Math.sin(f.heading) * eyeR - 1.2;
    },

    _maybeFire(self, opp, dt) {
        if (self.fireTimer > 0 || this._roundPhase !== 'fight') return;
        const p = self.persona;
        const lead = p.leadAim * 0.22;
        const tx = opp.x + opp.vx * lead;
        const ty = opp.y + opp.vy * lead;
        const aim = Math.atan2(ty - self.y, tx - self.x);
        // 疾风不太挑遮挡就射；棋手会等视线通畅（更像「聪明」）
        if (p.leadAim > 0.5 && this._lineBlocked(self.x, self.y, tx, ty)) {
            self.fireTimer = 0.08;
            return;
        }
        const bx = self.x + Math.cos(aim) * (self.r + this.BULLET_R + 2);
        const by = self.y + Math.sin(aim) * (self.r + this.BULLET_R + 2);
        this.bullets.push({
            x: bx, y: by,
            vx: Math.cos(aim) * p.bulletSpeed, vy: Math.sin(aim) * p.bulletSpeed,
            r: this.BULLET_R, dmg: p.bulletDamage, owner: self.key,
            color: p.color, life: 1.6
        });
        self.fireTimer = p.fireInterval;
        self.heading = aim;
        this.stats[self.key].shots++;
        this._burst(self, p.color, 3, 90);
    },

    _updateBullets(dt) {
        for (const b of this.bullets) {
            b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
            if (b.x < -20 || b.x > this.FIELD_W + 20 || b.y < -20 || b.y > this.FIELD_H + 20) { b.life = 0; continue; }
            for (const pl of this.PILLARS) {
                if (b.x > pl.x && b.x < pl.x + pl.w && b.y > pl.y && b.y < pl.y + pl.h) {
                    b.life = 0; this._spark(b.x, b.y, b.color, 4); break;
                }
            }
            if (b.life <= 0) continue;
            const target = b.owner === 'azure' ? this.amber : this.azure;
            if (Math.hypot(target.x - b.x, target.y - b.y) < target.r + b.r) {
                b.life = 0;
                target.hp -= b.dmg;
                target.flash = 1;
                const st = this.stats[b.owner];
                st.hits++; st.damage += b.dmg;
                this.stats[target.key].taken += b.dmg;
                this._spark(b.x, b.y, b.color, 9);
            }
        }
        this.bullets = this.bullets.filter(b => b.life > 0);
    },

    _updateHearts(dt) {
        this._heartTimer -= dt;
        if (this._heartTimer <= 0) {
            this._heartTimer = this.HEART_EVERY;
            if (this.hearts.length < 2) {
                for (let tries = 0; tries < 30; tries++) {
                    const x = 90 + Math.random() * (this.FIELD_W - 180);
                    const y = 90 + Math.random() * (this.FIELD_H - 180);
                    const c = this._collidePoint(x, y, 26);
                    if (Math.hypot(c.x - x, c.y - y) < 1) { this.hearts.push({ x, y, t: 0 }); break; }
                }
            }
        }
        for (const h of this.hearts) h.t += dt;
        [this.azure, this.amber].forEach(f => {
            for (let i = this.hearts.length - 1; i >= 0; i--) {
                const h = this.hearts[i];
                if (f.hp >= 100) continue;
                if (Math.hypot(f.x - h.x, f.y - h.y) < f.r + 20) {
                    f.hp = Math.min(100, f.hp + 20);
                    this.hearts.splice(i, 1);
                    this._spark(h.x, h.y, '#ef4b7a', 10);
                }
            }
        });
    },

    _checkKO() {
        if (this._roundPhase !== 'fight') return;
        let loser = null, winner = null;
        if (this.azure.hp <= 0) { loser = this.azure; winner = this.amber; }
        else if (this.amber.hp <= 0) { loser = this.amber; winner = this.azure; }
        if (!loser) return;
        this.stats[winner.key].ko++;
        this.scores[winner.key]++;
        this._burst(winner, winner.persona.color, 26);
        this._roundPhase = 'over';
        this._roundTimer = 1.5;
        this._lastKO = { winner: winner.key, at: this.matchTime };
        if (this.scores[winner.key] >= this.winTarget) {
            this.matchOver = true;
            this.winner = winner.key;
            this._roundTimer = 2.2;
            this._saveMatch();
        }
        this._syncScoreboard();
    },

    /* ===================== 几何工具 ===================== */
    _collidePoint(x, y, r) {
        x = Math.max(r, Math.min(this.FIELD_W - r, x));
        y = Math.max(r, Math.min(this.FIELD_H - r, y));
        for (const pl of this.PILLARS) {
            const nx = Math.max(pl.x, Math.min(pl.x + pl.w, x));
            const ny = Math.max(pl.y, Math.min(pl.y + pl.h, y));
            const ddx = x - nx, ddy = y - ny;
            const d = Math.hypot(ddx, ddy);
            if (d < r) {
                if (d > 0.0001) { x = nx + ddx / d * r; y = ny + ddy / d * r; }
                else {
                    // 圆心落在矩形内：推向最近边
                    const left = x - pl.x, right = pl.x + pl.w - x;
                    const top = y - pl.y, bot = pl.y + pl.h - y;
                    const m = Math.min(left, right, top, bot);
                    if (m === left) x = pl.x - r; else if (m === right) x = pl.x + pl.w + r;
                    else if (m === top) y = pl.y - r; else y = pl.y + pl.h + r;
                }
            }
        }
        return { x, y };
    },

    _lineBlocked(x1, y1, x2, y2) {
        for (const pl of this.PILLARS) {
            if (this._segRect(x1, y1, x2, y2, pl)) return true;
        }
        return false;
    },
    _segRect(x1, y1, x2, y2, r) {
        // Liang–Barsky
        let t0 = 0, t1 = 1;
        const dx = x2 - x1, dy = y2 - y1;
        const p = [-dx, dx, -dy, dy];
        const q = [x1 - r.x, r.x + r.w - x1, y1 - r.y, r.y + r.h - y1];
        for (let i = 0; i < 4; i++) {
            if (p[i] === 0) { if (q[i] < 0) return false; }
            else {
                const t = q[i] / p[i];
                if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
                else { if (t < t0) return false; if (t < t1) t1 = t; }
            }
        }
        return true;
    },
    _angDiff(a, b) { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; },

    _burst(f, color, n, spd = 150) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, s = spd * (0.4 + Math.random() * 0.8);
            this.fx.push({ x: f.x, y: f.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + Math.random() * 0.3, max: 0.7, color, r: 3 + Math.random() * 3 });
        }
    },
    _spark(x, y, color, n) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 140;
            this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.25 + Math.random() * 0.3, max: 0.55, color, r: 2 + Math.random() * 3 });
        }
    },

    /* ===================== 绘制 ===================== */
    _draw() {
        const ctx = this._ctx;
        if (!ctx) return;
        const W = this.FIELD_W, H = this.FIELD_H;
        ctx.clearRect(0, 0, W, H);
        // 场地底色（浅色 MD3）
        ctx.fillStyle = '#eef2f7'; ctx.fillRect(0, 0, W, H);
        // 网格
        ctx.strokeStyle = 'rgba(60,80,110,0.07)'; ctx.lineWidth = 1;
        const G = 50;
        ctx.beginPath();
        for (let x = 0; x <= W; x += G) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = 0; y <= H; y += G) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
        // 边墙
        ctx.strokeStyle = '#c4cfdd'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6);
        // 石柱
        this.PILLARS.forEach(pl => {
            ctx.fillStyle = '#b9c6d6'; this._roundRect(ctx, pl.x, pl.y, pl.w, pl.h, 8); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.55)'; this._roundRect(ctx, pl.x + 5, pl.y + 5, pl.w - 10, pl.h - 10, 6); ctx.fill();
        });
        // 回血心
        this.hearts.forEach(h => this._drawHeart(ctx, h));
        // 特效
        this.fx.forEach(p => {
            ctx.globalAlpha = Math.max(0, p.life / p.max);
            ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;
        // 子弹
        this.bullets.forEach(b => {
            ctx.save(); ctx.shadowColor = b.color; ctx.shadowBlur = 14;
            ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(b.x - 1.5, b.y - 1.5, b.r * 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });
        // 角色
        this._drawDaola(ctx, this.azure);
        this._drawDaola(ctx, this.amber);
        // 回合提示
        if (this._roundPhase === 'count') {
            ctx.fillStyle = 'rgba(20,30,45,0.55)'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = '700 92px system-ui, sans-serif';
            ctx.fillText(String(Math.max(1, Math.ceil(this._roundTimer))), W / 2, H / 2 - 10);
            ctx.font = '600 30px system-ui, sans-serif';
            ctx.fillText(this._tr('round') + ' ' + this.round, W / 2, H / 2 + 62);
        }
        if (this.matchOver && this.winner) {
            ctx.fillStyle = 'rgba(20,30,45,0.62)'; ctx.fillRect(0, 0, W, H);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = this.PERSONAS[this.winner].color;
            ctx.font = '800 76px system-ui, sans-serif';
            const who = this._tr(this.winner);
            ctx.fillText(who + ' ' + this._tr('win') + '!', W / 2, H / 2 - 6);
            ctx.fillStyle = '#fff'; ctx.font = '600 28px system-ui, sans-serif';
            ctx.fillText(this.scores.azure + ' : ' + this.scores.amber, W / 2, H / 2 + 60);
        }
        this._syncLiveStats();
    },

    _drawDaola(ctx, f) {
        const R = f.r;
        const size = R * 2;
        // 地面影子
        ctx.save();
        ctx.fillStyle = 'rgba(30,45,65,0.14)';
        ctx.beginPath(); ctx.ellipse(f.x, f.y + R * 0.72, R * 0.9, R * 0.42, 0, 0, Math.PI * 2); ctx.fill();
        // 冲刺拖尾
        if (f.dashTimer > 0) {
            ctx.globalAlpha = 0.28;
            for (let i = 1; i <= 3; i++) {
                ctx.drawImage(this._spritePetal, f.x - Math.cos(f.heading) * i * 12 - R,
                    f.y - Math.sin(f.heading) * i * 12 - R, size, size);
            }
            ctx.globalAlpha = 1;
        }
        ctx.translate(f.x, f.y);
        // 花瓣是旋转近对称的：只做很慢的自转表现「活着」，不跟随朝向，
        // 这样脸部两条弧线眼睛始终保持用户 前.svg 里的正立形象。
        const spin = Math.sin(this.matchTime * 0.7 + f.key.length) * 0.12;
        ctx.rotate(spin);
        ctx.drawImage(this._spritePetal, -R, -R, size, size);
        if (f.flash > 0) { ctx.globalAlpha = f.flash * 0.85; ctx.drawImage(this._spritePetalWhite, -R, -R, size, size); ctx.globalAlpha = 1; }
        // 眼睛：正立的两条弧线，仅随对手方向做小幅偏移（不压边）
        ctx.save();
        ctx.translate(Math.max(-2.4, Math.min(2.4, f.eyeDX)) * 0.42, Math.max(-2, Math.min(2, f.eyeDY)) * 0.42);
        if (f.blink > 0) { ctx.scale(1, 0.12); }
        ctx.drawImage(this._spriteEye, -R, -R, size, size);
        ctx.restore();
        ctx.restore();

        // 身份光环 + 朝向小箭头（朝向由这里表达，眼睛保持正立）
        ctx.save();
        ctx.strokeStyle = f.persona.color; ctx.lineWidth = 4;
        ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.arc(f.x, f.y, R + 7, 0, Math.PI * 2); ctx.stroke();
        const ax = f.x + Math.cos(f.heading) * (R + 7);
        const ay = f.y + Math.sin(f.heading) * (R + 7);
        ctx.fillStyle = f.persona.color; ctx.beginPath(); ctx.arc(ax, ay, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // 血条
        const bw = 62, bh = 8, bx = f.x - bw / 2, by = f.y - R - 20;
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; this._roundRect(ctx, bx - 2, by - 2, bw + 4, bh + 4, 5); ctx.fill();
        ctx.fillStyle = '#d7dee8'; this._roundRect(ctx, bx, by, bw, bh, 4); ctx.fill();
        ctx.fillStyle = f.hp > 35 ? f.persona.color : '#e0433f';
        this._roundRect(ctx, bx, by, bw * Math.max(0, f.hp) / 100, bh, 4); ctx.fill();
    },

    _drawHeart(ctx, h) {
        const s = 1 + Math.sin(h.t * 4) * 0.08;
        ctx.save(); ctx.translate(h.x, h.y); ctx.scale(s, s);
        ctx.shadowColor = '#ef4b7a'; ctx.shadowBlur = 16;
        ctx.fillStyle = '#ef4b7a';
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.bezierCurveTo(-22, -3, -12, -20, 0, -9);
        ctx.bezierCurveTo(12, -20, 22, -3, 0, 12);
        ctx.fill();
        ctx.restore();
    },

    _roundRect(ctx, x, y, w, h, r) {
        r = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    },

    /* ===================== 战绩持久化 ===================== */
    _loadHistory() {
        try {
            const d = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '{}');
            this.history = Array.isArray(d.history) ? d.history.slice(0, 30) : [];
            this.totalMatches = Number(d.totalMatches) || 0;
        } catch (e) { this.history = []; this.totalMatches = 0; }
    },
    _saveMatch() {
        const winnerName = this._tr(this.winner);
        this.history.unshift({
            date: Date.now(),
            winner: this.winner, winnerName,
            s: this.scores.azure, a: this.scores.amber,
            dur: Math.round(this.matchTime),
            stats: JSON.parse(JSON.stringify(this.stats))
        });
        this.history = this.history.slice(0, 30);
        this.totalMatches++;
        try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify({ history: this.history, totalMatches: this.totalMatches })); } catch (e) {}
        this._renderHistory();
    },
    _clearHistory() {
        if (typeof window !== 'undefined' && !window.confirm(this._tr('confirmClear'))) return;
        this.history = []; this.totalMatches = 0;
        try { localStorage.removeItem(this.STORAGE_KEY); } catch (e) {}
        this._renderHistory();
    },

    /* ===================== UI ===================== */
    render() {
        if (!this.container) return;
        const t = this.t;
        this.container.innerHTML = `
        <style>
        .da-scope{--da-blue:#2f7cf6;--da-orange:#f2991b;--da-ink:#1b2735;--da-sub:#5a6b80;--da-line:#dde4ee;
          height:100%;display:flex;flex-direction:column;background:#f7f9fc;color:var(--da-ink);
          font-family:"Segoe UI Variable","Segoe UI",system-ui,-apple-system,sans-serif;overflow:hidden;}
        .da-scope *{box-sizing:border-box}
        .da-head{display:flex;align-items:center;gap:14px;padding:12px 16px 10px;flex-wrap:wrap}
        .da-title{font-size:19px;font-weight:750;letter-spacing:.2px}
        .da-sub{font-size:12px;color:var(--da-sub);margin-top:2px}
        .da-spacer{flex:1}
        .da-btn{border:1px solid var(--da-line);background:#fff;color:var(--da-ink);border-radius:9px;
          padding:7px 14px;font-size:13px;font-weight:600;cursor:pointer;transition:.15s}
        .da-btn:hover{background:#f0f4fa;border-color:#c9d5e4}
        .da-btn.primary{background:var(--da-blue);border-color:var(--da-blue);color:#fff}
        .da-btn.primary:hover{background:#2468da}
        .da-seg{display:inline-flex;border:1px solid var(--da-line);border-radius:9px;overflow:hidden;background:#fff}
        .da-seg button{border:0;background:#fff;color:var(--da-sub);padding:6px 11px;font-size:12px;font-weight:600;cursor:pointer}
        .da-seg button.on{background:var(--da-blue);color:#fff}
        .da-lbl{font-size:12px;color:var(--da-sub);font-weight:600}
        .da-board{display:flex;align-items:center;gap:14px;padding:8px 16px}
        .da-team{display:flex;align-items:center;gap:9px;min-width:170px}
        .da-team.amber{flex-direction:row-reverse;text-align:right}
        .da-dot{width:14px;height:14px;border-radius:50%;flex:none}
        .da-dot.blue{background:var(--da-blue);box-shadow:0 0 0 4px #dceaff}
        .da-dot.orange{background:var(--da-orange);box-shadow:0 0 0 4px #fff0d8}
        .da-tname{font-size:15px;font-weight:750}
        .da-ttag{font-size:11px;color:var(--da-sub)}
        .da-score{font-size:34px;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:2px}
        .da-center{display:flex;flex-direction:column;align-items:center}
        .da-vs{font-size:11px;color:var(--da-sub);font-weight:700;letter-spacing:2px}
        .da-stage{position:relative;flex:1;min-height:0;margin:0 16px;border-radius:14px;overflow:hidden;
          border:1px solid var(--da-line);background:#eef2f7;display:flex;align-items:center;justify-content:center}
        .da-canvas{width:100%;height:100%;object-fit:contain;display:block}
        .da-lower{display:flex;gap:16px;padding:12px 16px 16px;overflow:auto}
        .da-panel{background:#fff;border:1px solid var(--da-line);border-radius:13px;padding:12px 14px;flex:1;min-width:0}
        .da-panel h4{margin:0 0 10px;font-size:13px;font-weight:750;display:flex;align-items:center;gap:8px}
        .da-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
        .da-cell{background:#f6f8fb;border-radius:9px;padding:8px 10px}
        .da-cell .k{font-size:11px;color:var(--da-sub)}
        .da-cell .v{font-size:18px;font-weight:800;font-variant-numeric:tabular-nums;margin-top:2px}
        .da-cell.blue .v{color:var(--da-blue)} .da-cell.orange .v{color:var(--da-orange)}
        .da-hrow{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid #eef2f7;font-size:12px}
        .da-hrow:last-child{border-bottom:0}
        .da-hwin{font-weight:750} .da-hwin.blue{color:var(--da-blue)} .da-hwin.orange{color:var(--da-orange)}
        .da-hmeta{color:var(--da-sub);font-variant-numeric:tabular-nums}
        .da-tip{font-size:11px;color:var(--da-sub);margin-top:8px;line-height:1.5}
        .da-detail{font-size:11.5px;color:var(--da-sub);line-height:1.6;margin-top:8px;display:none}
        .da-detail.show{display:block}
        .da-link{color:var(--da-blue);cursor:pointer;font-weight:650;font-size:11.5px}
        @media (max-width:820px){.da-lower{flex-direction:column}.da-board{flex-wrap:wrap}}
        </style>
        <div class="da-scope">
          <div class="da-head">
            <div><div class="da-title">${t.title}</div><div class="da-sub">${t.subtitle}</div></div>
            <div class="da-spacer"></div>
            <span class="da-lbl">${t.target}</span>
            <div class="da-seg" id="da-target">
              <button data-v="1" class="${this.winTarget === 1 ? 'on' : ''}">1</button>
              <button data-v="3" class="${this.winTarget === 3 ? 'on' : ''}">3</button>
              <button data-v="5" class="${this.winTarget === 5 ? 'on' : ''}">5</button>
            </div>
            <span class="da-lbl">${t.speed}</span>
            <div class="da-seg" id="da-speed">
              <button data-v="1" class="${this.speed === 1 ? 'on' : ''}">1×</button>
              <button data-v="2" class="${this.speed === 2 ? 'on' : ''}">2×</button>
              <button data-v="4" class="${this.speed === 4 ? 'on' : ''}">4×</button>
            </div>
            <button class="da-btn primary" id="da-toggle">${this.running ? t.pause : (this.matchOver ? t.start : t.resume)}</button>
            <button class="da-btn" id="da-reset">${t.reset}</button>
          </div>

          <div class="da-board">
            <div class="da-team"><span class="da-dot blue"></span>
              <div><div class="da-tname" style="color:var(--da-blue)">${t.azure}</div><div class="da-ttag">${t.azureTag}</div></div>
              <div class="da-score" id="da-sc-az">${this.scores.azure}</div>
            </div>
            <div class="da-center"><span class="da-vs">${t.vs}</span>
              <span class="da-lbl" id="da-round">${t.round} ${this.round}</span></div>
            <div class="da-team amber"><span class="da-dot orange"></span>
              <div><div class="da-tname" style="color:var(--da-orange)">${t.amber}</div><div class="da-ttag">${t.amberTag}</div></div>
              <div class="da-score" id="da-sc-am">${this.scores.amber}</div>
            </div>
          </div>

          <div class="da-stage"><canvas class="da-canvas" id="da-canvas" width="${this.FIELD_W}" height="${this.FIELD_H}"></canvas></div>

          <div class="da-lower">
            <div class="da-panel">
              <h4><span class="da-dot blue"></span>${t.azure}</h4>
              <div class="da-grid" id="da-grid-az"></div>
            </div>
            <div class="da-panel">
              <h4><span class="da-dot orange"></span>${t.amber}</h4>
              <div class="da-grid" id="da-grid-am"></div>
            </div>
            <div class="da-panel" style="flex:0.9">
              <h4>${t.history} <span class="da-spacer"></span>
                <span class="da-link" id="da-clear" style="margin-left:auto">${t.clearHistory}</span></h4>
              <div id="da-history"></div>
              <div class="da-tip">${t.tip}</div>
              <div><span class="da-link" id="da-detail-btn">${t.expand}</span></div>
              <div class="da-detail" id="da-detail"><b>${t.detailTitle}</b><br>${t.detail}<br><br>${t.langNote}</div>
            </div>
          </div>
        </div>`;

        this.root = this.container.querySelector('.da-scope');
        this._canvas = this.container.querySelector('#da-canvas');
        this._ctx = this._canvas.getContext('2d');
        this._bind();
        this._syncScoreboard();
        this._syncLiveStats(true);
        this._renderHistory();
        this._startLoop();
    },

    _bind() {
        const q = (s) => this.container ? this.container.querySelector(s) : null;
        const toggle = q('#da-toggle');
        if (toggle) toggle.onclick = () => this._toggleRun();
        const reset = q('#da-reset');
        if (reset) reset.onclick = () => { this._resetMatch(); this.render(); };
        const speed = q('#da-speed');
        if (speed) speed.querySelectorAll('button').forEach(b => b.onclick = () => {
            this.speed = Number(b.dataset.v);
            speed.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        });
        const target = q('#da-target');
        if (target) target.querySelectorAll('button').forEach(b => b.onclick = () => {
            this.winTarget = Number(b.dataset.v);
            target.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
            if (this.scores.azure >= this.winTarget || this.scores.amber >= this.winTarget) {
                const w = this.scores.azure >= this.winTarget ? 'azure' : 'amber';
                this.matchOver = true; this.winner = w;
            }
        });
        const clear = q('#da-clear');
        if (clear) clear.onclick = () => this._clearHistory();
        const db = q('#da-detail-btn'), dd = q('#da-detail');
        if (db && dd) db.onclick = () => {
            const show = dd.classList.toggle('show');
            db.textContent = show ? this._tr('collapse') : this._tr('expand');
        };
    },

    _toggleRun() {
        if (this.matchOver) { this._resetMatch(); this.render(); }
        this.running = !this.running;
        const b = this.container?.querySelector('#da-toggle');
        if (b) b.textContent = this.running ? this._tr('pause') : this._tr('resume');
    },

    _syncScoreboard() {
        const a = this.container?.querySelector('#da-sc-az');
        const m = this.container?.querySelector('#da-sc-am');
        const r = this.container?.querySelector('#da-round');
        if (a) a.textContent = this.scores.azure;
        if (m) m.textContent = this.scores.amber;
        if (r) r.textContent = this._tr('round') + ' ' + this.round;
        // 回合号随已打回合递增
        this.round = 1 + this.scores.azure + this.scores.amber;
        if (r) r.textContent = this._tr('round') + ' ' + this.round;
    },

    _syncLiveStats(force = false) {
        const sig = JSON.stringify([
            this.stats.azure.shots, this.stats.azure.hits, this.stats.azure.dashes, this.stats.azure.damage, this.stats.azure.taken,
            this.stats.amber.shots, this.stats.amber.hits, this.stats.amber.dashes, this.stats.amber.damage, this.stats.amber.taken
        ]);
        if (!force && sig === this._lastStatSig) return;
        this._lastStatSig = sig;
        const fill = (sel, key) => {
            const el = this.container?.querySelector(sel);
            if (!el) return;
            const s = this.stats[key];
            const acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0;
            const rows = [
                [this._tr('shots'), s.shots], [this._tr('hits'), s.hits], [this._tr('accuracy'), acc + '%'],
                [this._tr('dashes'), s.dashes], [this._tr('damage'), s.damage], [this._tr('taken'), s.taken]
            ];
            el.innerHTML = rows.map(([k, v]) => `<div class="da-cell ${key === 'azure' ? 'blue' : 'orange'}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
        };
        fill('#da-grid-az', 'azure');
        fill('#da-grid-am', 'amber');
    },

    _renderHistory() {
        const el = this.container?.querySelector('#da-history');
        if (!el) return;
        if (!this.history.length) { el.innerHTML = `<div class="da-hmeta">${this._tr('noHistory')}</div>`; return; }
        el.innerHTML = this.history.slice(0, 6).map(h => {
            const cls = h.winner === 'azure' ? 'blue' : 'orange';
            const d = new Date(h.date);
            const ds = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
            return `<div class="da-hrow"><span class="da-hwin ${cls}">${h.winnerName} ${this._tr('win')}</span>
              <span class="da-hmeta">${h.s}:${h.a} · ${ds}</span></div>`;
        }).join('') + `<div class="da-hmeta" style="margin-top:6px">${this._tr('matches')}: ${this.totalMatches}</div>`;
    }
};

if (typeof window !== 'undefined') window.DaolaArenaApp = DaolaArenaApp;
