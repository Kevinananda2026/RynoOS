/**
 * RynoOS · OOBE 分辨率自适应
 *
 * 背景：B站 Toy 在 iframe / 手机竖屏 / 平板横屏下运行时，CSS 的 vh 与真实视口
 * 可能不一致，且大字号 + 固定 min-height 会把语言选项撑出可视区，导致用户
 * "点了中文没反应"（实际是按钮被挤出屏幕、或被固定水印盖住）。
 *
 * 方案（参考 car-mode 的 --car-scale 先例）：
 *  1. JS 读取真实视口（window.innerWidth/Height + visualViewport），算出 OOBE 卡片
 *     能完整容纳的最小缩放比，写到 --oobe-fit-scale，让整张卡片等比缩放居中。
 *  2. 自动识别"紧凑 / 超紧凑"档位，写 data-fit 到 screen，CSS 收紧语言按钮与间距，
 *     保证 6 个语言选项在小屏也能一屏放下、全部可点。
 *  3. OOBE 显示期间给 body 加 oobe-active，隐藏桌面水印，避免遮挡选项。
 *  4. 全程只加 class / CSS 变量，不改 oobe.js 的业务逻辑，安全可回退。
 */
(function (global) {
    'use strict';

    var screenEl = null;
    var shellEl = null;
    var inited = false;
    var resizeHandler = null;

    // 基准设计尺寸：桌面大屏下 OOBE 卡片的舒适尺寸
    var BASE_W = 1180;
    var BASE_H = 800;
    // 缩放范围：太小会看不清，太大没必要
    var MIN_SCALE = 0.5;
    var MAX_SCALE = 1.25;

    function $(sel) { return document.querySelector(sel); }

    function viewport() {
        var w = global.innerWidth || document.documentElement.clientWidth || BASE_W;
        var h = global.innerHeight || document.documentElement.clientHeight || BASE_H;
        var vv = global.visualViewport;
        if (vv && vv.width && vv.height) {
            w = Math.min(w, vv.width);
            h = Math.min(h, vv.height);
        }
        return { w: w, h: h };
    }

    function ensure() {
        if (screenEl && shellEl) return true;
        screenEl = $('#oobe-screen');
        shellEl = $('#oobe-screen .oobe-shell');
        return !!(screenEl && shellEl);
    }

    /**
     * 计算缩放与档位。核心约束：整张 shell 必须完整落在视口内（留一点安全边距），
     * 且不放大超过基准。这样语言按钮永远不会被挤出屏幕。
     */
    function fit() {
        if (!ensure()) return;

        var vp = viewport();
        var w = vp.w, h = vp.h;

        // 安全边距：小屏留 6px，大屏留 24px
        var pad = (w < 700 || h < 620) ? 6 : 24;
        var availW = Math.max(120, w - pad * 2);
        var availH = Math.max(120, h - pad * 2);

        // shell 的设计尺寸随媒体查询变化，这里用 getBoundingClientRect 读实际布局尺寸，
        // 但要先清掉上一次的 transform，避免缩放叠加。
        shellEl.style.setProperty('--oobe-fit-scale', '1');
        var rect = shellEl.getBoundingClientRect();
        var shellW = rect.width || Math.min(availW, BASE_W);
        var shellH = rect.height || Math.min(availH, BASE_H);

        // 档位：决定 CSS 收紧力度（紧凑 / 超紧凑）
        var mode = 'normal';
        if (h < 560 || w < 420) mode = 'ultra';
        else if (h < 720 || w < 700) mode = 'compact';

        var scale = Math.min(availW / shellW, availH / shellH, 1);
        scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));
        shellEl.style.setProperty('--oobe-fit-scale', scale.toFixed(4));

        screenEl.setAttribute('data-fit', mode);
        document.documentElement.setAttribute('data-oobe-fit', mode);
        // 极扁屏（高度 < 420）：底部按钮栏会挤压并覆盖语言选项，标记出来由 CSS 隐藏
        if (h < 420) screenEl.setAttribute('data-short', '1');
        else screenEl.removeAttribute('data-short');

        // 暴露真实视口给 CSS（dvh/vh 在 iframe 里可能不准）
        document.documentElement.style.setProperty('--oobe-fit-vh', h + 'px');
        document.documentElement.style.setProperty('--oobe-fit-vw', w + 'px');
    }

    function onShow() {
        if (!ensure()) return;
        document.body.classList.add('oobe-active');
        fit();
        // 布局稳定后再校准一次（字体/图片加载完成后尺寸会变）
        requestAnimationFrame(fit);
        setTimeout(fit, 120);
        setTimeout(fit, 420);
    }

    function onHide() {
        document.body.classList.remove('oobe-active');
        if (screenEl) { screenEl.removeAttribute('data-fit'); screenEl.removeAttribute('data-short'); }
        document.documentElement.removeAttribute('data-oobe-fit');
        if (shellEl) shellEl.style.setProperty('--oobe-fit-scale', '1');
        document.documentElement.style.removeProperty('--oobe-fit-vh');
        document.documentElement.style.removeProperty('--oobe-fit-vw');
    }

    function isVisible() {
        return ensure() && screenEl && !screenEl.classList.contains('hidden');
    }

    function watchVisibility() {
        if (!screenEl || !global.MutationObserver) return;
        var wasHidden = screenEl.classList.contains('hidden');
        var mo = new MutationObserver(function () {
            var isHidden = screenEl.classList.contains('hidden');
            if (wasHidden && !isHidden) { wasHidden = false; onShow(); }
            else if (!wasHidden && isHidden) { wasHidden = true; onHide(); }
        });
        mo.observe(screenEl, { attributes: true, attributeFilter: ['class'] });
    }

    function init() {
        if (inited) return;
        inited = true;
        if (!ensure()) return;

        if (isVisible()) onShow();
        watchVisibility();

        resizeHandler = function () { if (isVisible()) fit(); };
        global.addEventListener('resize', resizeHandler, { passive: true });
        global.addEventListener('orientationchange', function () {
            if (isVisible()) setTimeout(fit, 260);
        }, { passive: true });
        if (global.visualViewport) {
            global.visualViewport.addEventListener('resize', resizeHandler, { passive: true });
            global.visualViewport.addEventListener('scroll', resizeHandler, { passive: true });
        }
    }

    // oobe.js 的 show() 会移除 hidden；用 MutationObserver 捕获即可，无需改业务代码。
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    global.OobeFit = {
        fit: fit,
        init: init,
        viewport: viewport,
        _debug: function () {
            if (!ensure()) return null;
            var r = shellEl.getBoundingClientRect();
            var vp = viewport();
            return {
                vp: vp,
                shell: { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom) },
                scale: shellEl.style.getPropertyValue('--oobe-fit-scale'),
                mode: screenEl.getAttribute('data-fit'),
                visible: screenEl.classList.contains('hidden') ? false : true
            };
        }
    };
})(window);
