/**
 * RynoOS — Daola-记忆管理
 * 查看 / 单条删除 / 全部删除已保存的本地记忆，开关本地记忆功能，
 * 并可查看「不支持记住的记录」（违法违规 / 身份冒充安全审计）。
 * 所有记忆仅存本机浏览器，绝不上传。
 *
 * Copyright (C) 2026 KevinAnanda2026 / RynoOS contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
const DaolaMemoryApp = {
    windowId: null,
    container: null,
    root: null,
    _unsub: [],

    init(windowId) {
        this.windowId = windowId || ('window-' + Date.now());
        this.container = document.getElementById(`${this.windowId}-content`);
        if (!this.container) return;
        this._teardown();
        this.render();
        if (typeof DaolaMemory !== 'undefined') {
            this._unsub.push(DaolaMemory.on(() => { if (this.root?.isConnected) this.render(); }));
        }
        if (typeof State !== 'undefined' && State.on) {
            this._unsub.push(State.on('languageChange', () => { if (this.root?.isConnected) this.render(); }));
        }
    },
    openData() {},
    beforeClose() { this._teardown(); return true; },
    _teardown() {
        this._unsub.forEach(fn => { try { fn(); } catch (_) {} });
        this._unsub = [];
    },

    L(k, vars) { return (typeof DaolaMemory !== 'undefined') ? DaolaMemory.L(k, vars) : k; },
    esc(v) {
        return String(v ?? '').replace(/[&<>"']/g, c => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
        ));
    },
    time(ts) {
        try { return new Date(ts).toLocaleString(); } catch (_) { return ''; }
    },

    render() {
        if (!this.container) return;
        if (this.root) this.root.remove();
        const M = (typeof DaolaMemory !== 'undefined') ? DaolaMemory : null;
        const enabled = M ? M.enabled() : false;
        const items = M ? M.items() : [];
        const rejected = M ? M.rejected() : [];
        const banner = M ? M.bannerText() : '';
        const root = document.createElement('div');
        root.className = 'dmem-root';
        root.innerHTML = `
          <div class="dmem-head">
            <div class="dmem-head-l">
              <img class="dmem-logo" src="Theme/Icon/App_icon/daola.svg" alt="">
              <div>
                <h2>${this.esc(this.L('manage'))}</h2>
                <p class="dmem-sub">${this.esc(this.L('localNote'))}</p>
              </div>
            </div>
            <label class="dmem-switch-wrap">
              <span>${enabled ? this.esc(this.L('openMem')) : this.esc(this.L('closeMem'))}</span>
              <input type="checkbox" class="dmem-switch" ${enabled ? 'checked' : ''}>
              <i class="dmem-switch-track"></i>
            </label>
          </div>

          <div class="dmem-toolbar">
            <div class="dmem-hint">${this.esc(this.L('empty'))}</div>
            <div class="dmem-actions">
              <button class="dmem-btn" data-act="open-daola" type="button">Daola AI</button>
              <button class="dmem-btn danger" data-act="clear-all" type="button" ${items.length ? '' : 'disabled'}>${this.esc(this.L('delAll'))}</button>
            </div>
          </div>

          ${banner ? `<div class="dmem-status" data-state="${M.status()?.state || 'saved'}">${this.esc(banner)}</div>` : ''}

          <div class="dmem-list">
            ${items.length ? items.map(it => `
              <div class="dmem-item" data-id="${this.esc(it.id)}">
                <div class="dmem-item-main">
                  <div class="dmem-item-text">${this.esc(it.text)}</div>
                  <div class="dmem-item-time">${this.esc(this.time(it.at))}</div>
                </div>
                <button class="dmem-del" data-act="del" data-id="${this.esc(it.id)}" type="button" title="${this.esc(this.L('del'))}">${this.esc(this.L('del'))}</button>
              </div>`).join('') : `<div class="dmem-empty">${this.esc(this.L('empty'))}</div>`}
          </div>

          <details class="dmem-rejected">
            <summary>${this.esc(this.L('rejectedTitle'))} (${rejected.length})</summary>
            <div class="dmem-rejected-body">
              ${rejected.length ? rejected.map(r => `
                <div class="dmem-rej-item">
                  <span class="dmem-rej-tag">${this.esc(this.L(r.reason === 'impersonation' ? 'impersonateShort' : 'illegalShort'))}</span>
                  <span class="dmem-rej-text">${this.esc(r.text)}</span>
                  <span class="dmem-rej-time">${this.esc(this.time(r.at))}</span>
                </div>`).join('') : `<div class="dmem-empty">—</div>`}
              ${rejected.length ? `<button class="dmem-btn" data-act="clear-rejected" type="button">${this.esc(this.L('clearRejected'))}</button>` : ''}
            </div>
          </details>`;
        this.container.appendChild(root);
        this.root = root;

        root.addEventListener('change', (e) => {
            if (e.target.classList.contains('dmem-switch') && M) {
                M.setConsent(e.target.checked ? 'on' : 'off');
            }
        });
        root.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-act]');
            if (!btn || !M) return;
            const act = btn.dataset.act;
            if (act === 'del') M.forget(btn.dataset.id);
            else if (act === 'clear-all') {
                if (window.confirm(this.L('confirmDelAll'))) M.clearAll();
            } else if (act === 'clear-rejected') M.clearRejected();
            else if (act === 'open-daola') {
                try { WindowManager.openApp('daola'); } catch (_) {}
            }
        });
    }
};

if (typeof window !== 'undefined') window.DaolaMemoryApp = DaolaMemoryApp;
