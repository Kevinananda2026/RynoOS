/**
 * RynoOS 数据导出 / 导入核心模块 —— .rfl (RynoOS File)
 *
 * 提供：
 *  - .rfl 文件的打包 (export) / 解析 (import) / 应用 (apply)
 *  - 系统版本差计算（语义化版本相减）
 *  - 导出密码的失败锁定状态（5 次 → 1 分钟 → 5 分钟 → 10 分钟 → 永久锁定）
 *
 * 依赖：Storage, State（均为全局变量，脚本需在其后加载）
 * 不依赖 FluentUI —— UI 流程由调用方（settings.js / oobe.js）实现。
 */
(function (global) {
  'use strict';

  const MAGIC = 'RYNOOS_RFL_V1';
  const LOCK_KEY = 'rynoos.exportLock.v1';

  // 导出内容：用户明确要求 .rfl 只保存「用户名」和「导出时的系统版本」，
  // 不包含任何用户文件、应用数据、设置、桌面布局或密码。因此不再打包任何 localStorage key。
  // （保留空数组以兼容旧逻辑；不导出任何数据。）
  const EXPORT_KEYS = [];

  // 锁定阶梯：第 1 轮 5 次错 → 1 分钟；第 2 轮 → 5 分钟；第 3 轮 → 10 分钟；第 4 轮 → 永久
  const LOCK_LADDER_MS = [60 * 1000, 5 * 60 * 1000, 10 * 60 * 1000];
  const MAX_ATTEMPTS_PER_ROUND = 5;

  /* ---------------- 工具 ---------------- */

  function currentVersion() {
    // 权威来源：关于页 changelog 第一条（如 27.1.5）；回退到 manifest / 默认值
    try {
      if (global.SettingsApp && Array.isArray(global.SettingsApp.aboutChangelog) && global.SettingsApp.aboutChangelog[0]) {
        const v = global.SettingsApp.aboutChangelog[0].version;
        if (v) return String(v);
      }
    } catch (_) { /* ignore */ }
    try {
      if (global.FluentOSResourceManifest && global.FluentOSResourceManifest.systemVersion) {
        return String(global.FluentOSResourceManifest.systemVersion);
      }
    } catch (_) { /* ignore */ }
    return '27.1.5';
  }

  function localName() {
    try {
      const s = (global.State && global.State.settings) || {};
      return String(s.userName || s.deviceName || 'Owner');
    } catch (_) { return 'Owner'; }
  }

  function uid() {
    try { return String(global.State && global.State.settings && global.State.settings.userId || ''); }
    catch (_) { return ''; }
  }

  function nowISO() { return new Date().toISOString(); }

  /* ---------------- 版本差计算 ---------------- */

  // 解析版本串为数字段数组：'27.2.5' -> [27,2,5]；'27.0' -> [27,0]；忽略非数字后缀（如 260925B）
  function parseVersion(v) {
    return String(v == null ? '' : v)
      .split('.')
      .map(function (seg) {
        const m = String(seg).match(/^\d+/);
        return m ? parseInt(m[0], 10) : 0;
      });
  }

  /**
   * 计算版本差字符串。
   * 规则（按用户口径，按段做减法，去掉前导 0 段）：
   *   27.2.5 - 27.0   = 0.2.5  -> "2.5"
   *   27.2.5 - 27.2.5 = 0.0.0  -> "0"（不显示）
   *   27.1.5 - 27.0   = 0.1.5  -> "1.5"
   * 返回 '0' 表示无差异（调用方据此不显示）。
   */
  function versionDelta(fromVersion, toVersion) {
    const from = parseVersion(fromVersion);
    const to = parseVersion(toVersion);
    const len = Math.max(from.length, to.length);
    const parts = [];
    for (let i = 0; i < len; i++) {
      parts.push((to[i] || 0) - (from[i] || 0));
    }
    // 判断升/降级：任一段为负即视为降级
    const isDowngrade = parts.some(function (p) { return p < 0; });
    const abs = parts.map(function (p) { return Math.abs(p); });
    // 去掉前导 0，但保留最后一段
    while (abs.length > 1 && abs[0] === 0) abs.shift();
    const allZero = abs.every(function (p) { return p === 0; });
    if (allZero) return '0';
    const str = abs.join('.');
    return isDowngrade ? '-' + str : str;
  }

  /* ---------------- 导出 ---------------- */

  function stripSensitive(settings) {
    if (!settings || typeof settings !== 'object') return settings;
    const copy = JSON.parse(JSON.stringify(settings));
    STRIP_SETTING_FIELDS.forEach(function (k) { delete copy[k]; });
    return copy;
  }

  function buildPayload() {
    const data = {};
    EXPORT_KEYS.forEach(function (key) {
      let value = null;
      try {
        value = Storage.get(key, null);
      } catch (_) {
        try { value = JSON.parse(localStorage.getItem(key) || 'null'); } catch (__) { value = null; }
      }
      if (key === 'fluentos.settings') value = stripSensitive(value);
      if (value !== null && value !== undefined) data[key] = value;
    });
    return {
      magic: MAGIC,
      format: 'rfl',
      version: 1,
      localName: localName(),
      systemVersion: currentVersion(),
      exportedAt: nowISO(),
      appVersion: currentVersion(),
      data: data
    };
  }

  // 生成 .rfl 文件内容（JSON 文本，带 magic 头便于识别）
  function serialize() {
    const payload = buildPayload();
    return JSON.stringify(payload, null, 2);
  }

  // 触发浏览器下载 .rfl 文件
  function download(filename) {
    const content = serialize();
    const info = buildPayload();
    const safeName = String(filename || (info.localName + '-RynoOS数据-' + info.systemVersion)).replace(/[\\/:*?"<>|]/g, '_');
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName + '.rfl';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    return { filename: safeName + '.rfl', localName: info.localName, systemVersion: info.systemVersion };
  }

  /* ---------------- 导入 ---------------- */

  function parse(text) {
    let obj;
    try {
      obj = JSON.parse(String(text || ''));
    } catch (_) {
      const err = new Error('invalid_rfl');
      err.code = 'invalid_rfl';
      throw err;
    }
    if (!obj || obj.magic !== MAGIC || obj.format !== 'rfl') {
      const err = new Error('invalid_rfl');
      err.code = 'invalid_rfl';
      throw err;
    }
    // data 可缺省或为空对象：.rfl 只含用户名与版本，不含用户数据
    if (!obj.data || typeof obj.data !== 'object') obj.data = {};
    return obj;
  }

  // 读取 File 对象并解析
  function readFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('no_file')); return; }
      const reader = new FileReader();
      reader.onload = function () {
        try { resolve(parse(String(reader.result || ''))); }
        catch (e) { reject(e); }
      };
      reader.onerror = function () { reject(new Error('read_failed')); };
      reader.readAsText(file);
    });
  }

  // 预览（不落盘）—— 返回用户名、导出版本、当前版本、版本差
  function inspect(obj) {
    const from = String(obj.systemVersion || obj.appVersion || '0');
    const to = currentVersion();
    return {
      localName: String(obj.localName || 'Owner'),
      fromVersion: from,
      toVersion: to,
      delta: versionDelta(from, to),
      exportedAt: obj.exportedAt || ''
    };
  }

  // 应用 .rfl 数据到系统（覆盖对应 localStorage key）
  function apply(obj) {
    let count = 0;
    Object.keys(obj.data || {}).forEach(function (key) {
      try {
        localStorage.setItem(key, JSON.stringify(obj.data[key]));
        count++;
      } catch (_) { /* ignore single-key failure */ }
    });
    return count;
  }

  /* ---------------- 密码失败锁定状态 ---------------- */

  function loadLock() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(LOCK_KEY) || 'null'); } catch (_) { s = null; }
    if (!s || typeof s !== 'object') {
      s = { round: 0, attempts: 0, lockedUntil: 0, permanent: false };
    }
    return s;
  }

  function saveLock(s) {
    try { localStorage.setItem(LOCK_KEY, JSON.stringify(s)); } catch (_) { }
  }

  // 查询当前是否处于锁定；返回 { locked, remainingMs, permanent }
  function lockStatus() {
    const s = loadLock();
    if (s.permanent) return { locked: true, permanent: true, remainingMs: Infinity, round: s.round };
    const now = Date.now();
    if (s.lockedUntil && s.lockedUntil > now) {
      return { locked: true, permanent: false, remainingMs: s.lockedUntil - now, round: s.round };
    }
    // 锁定期已过 → 重置计时（但保留 round，进入下一档）
    if (s.lockedUntil && s.lockedUntil <= now) {
      s.lockedUntil = 0;
      s.attempts = 0;
      saveLock(s);
    }
    return { locked: false, permanent: false, remainingMs: 0, round: s.round };
  }

  // 记录一次密码错误；返回新的锁定状态
  function registerFailure() {
    const s = loadLock();
    s.attempts = (s.attempts || 0) + 1;
    if (s.attempts >= MAX_ATTEMPTS_PER_ROUND) {
      s.attempts = 0;
      if (s.round < LOCK_LADDER_MS.length) {
        const ms = LOCK_LADDER_MS[s.round];
        s.lockedUntil = Date.now() + ms;
        s.round = s.round + 1;
        s.permanent = false;
      } else {
        s.permanent = true;
        s.lockedUntil = 0;
      }
    }
    saveLock(s);
    return lockStatus();
  }

  // 密码正确 → 清除临时失败计数（不清除累计轮次）
  function clearFailure() {
    const s = loadLock();
    s.attempts = 0;
    saveLock(s);
    return lockStatus();
  }

  // 完全重置锁定（清除数据后调用）
  function resetLock() {
    try { localStorage.removeItem(LOCK_KEY); } catch (_) { }
  }

  const RynoFile = {
    MAGIC: MAGIC,
    currentVersion: currentVersion,
    localName: localName,
    versionDelta: versionDelta,
    parseVersion: parseVersion,
    buildPayload: buildPayload,
    serialize: serialize,
    download: download,
    parse: parse,
    readFile: readFile,
    inspect: inspect,
    apply: apply,
    lockStatus: lockStatus,
    registerFailure: registerFailure,
    clearFailure: clearFailure,
    resetLock: resetLock
  };

  global.RynoFile = RynoFile;
})(typeof window !== 'undefined' ? window : globalThis);
