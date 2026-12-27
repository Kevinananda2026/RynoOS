/**
 * RynoOS 浏览器历史记录（纯本地）
 *
 * - 记录浏览历史（url、title、时间），保存在 localStorage，不联网
 * - 支持清除全部 / 清除单项
 * - 支持"不保存历史记录"开关
 * - 记录上限 800 条，同页去重合并
 *
 * 全局对象：BrowserHistory
 */
(function () {
    'use strict';
    if (window.BrowserHistory) return;

    const HISTORY_KEY = 'rynoos-browser-history';
    const ENABLED_KEY = 'rynoos-browser-history-enabled';
    const MAX_ENTRIES = 800;

    function readAll() {
        try {
            const raw = localStorage.getItem(HISTORY_KEY);
            const list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function writeAll(list) {
        try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_ENTRIES)));
        } catch (e) { /* 存储满则忽略 */ }
    }

    function isEnabled() {
        try {
            const v = localStorage.getItem(ENABLED_KEY);
            if (v === null) return true; // 默认开启
            return v === '1' || v === 'true';
        } catch (e) {
            return true;
        }
    }

    function setEnabled(enabled) {
        try {
            localStorage.setItem(ENABLED_KEY, enabled ? '1' : '0');
        } catch (e) { /* ignore */ }
    }

    function normalizeUrl(url) {
        const u = String(url || '').trim();
        try {
            const obj = new URL(u);
            return obj.href;
        } catch (e) {
            return u;
        }
    }

    /**
     * 记录一次访问。
     * 相同 URL 且距上次记录 < 30 秒时只刷新时间与标题，避免刷屏。
     */
    function record(url, title) {
        if (!isEnabled()) return;
        const norm = normalizeUrl(url);
        if (!norm || norm === 'about:blank' || norm.startsWith('about:')) return;
        const list = readAll();
        const now = Date.now();
        const existing = list.find(function (item) { return item.url === norm; });
        if (existing) {
            existing.time = now;
            existing.title = title || existing.title || norm;
        } else {
            list.unshift({ url: norm, title: title || norm, time: now });
        }
        writeAll(list);
    }

    function list() {
        return readAll();
    }

    function clearAll() {
        writeAll([]);
    }

    function removeOne(urlOrIndex) {
        const list = readAll();
        if (typeof urlOrIndex === 'number') {
            if (urlOrIndex >= 0 && urlOrIndex < list.length) {
                list.splice(urlOrIndex, 1);
                writeAll(list);
            }
            return;
        }
        const filtered = list.filter(function (item) { return item.url !== urlOrIndex; });
        writeAll(filtered);
    }

    function removeByUrl(url) {
        removeOne(url);
    }

    // 按天分组，供历史页面展示
    function grouped() {
        const list = readAll();
        const groups = [];
        const byDay = {};
        for (const item of list) {
            const d = new Date(item.time);
            const key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
            if (!byDay[key]) byDay[key] = { date: key, items: [] };
            byDay[key].items.push(item);
        }
        const keys = Object.keys(byDay).sort().reverse();
        for (const k of keys) groups.push(byDay[k]);
        return groups;
    }

    window.BrowserHistory = {
        record,
        list,
        clearAll,
        removeOne,
        removeByUrl,
        grouped,
        isEnabled,
        setEnabled
    };
})();
