/**
 * 启动台 (Launchpad) — 显示全部应用，包含未固定在 Dock 的应用
 */
const Launchpad = {
  element: null,
  grid: null,
  searchInput: null,
  isOpen: false,

  init() {
    this.element = document.getElementById('launchpad');
    this.grid = document.getElementById('launchpad-grid');
    this.searchInput = document.getElementById('launchpad-search-input');
    if (!this.element) return;
    this.bindEvents();
  },

  bindEvents() {
    // 点击空白背景关闭
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) this.close();
    });
    // 搜索过滤
    this.searchInput?.addEventListener('input', () => this.renderApps());
    // Esc 关闭
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
    // 图标点击（事件委托）
    this.grid?.addEventListener('click', (e) => {
      const item = e.target.closest('.launchpad-app');
      if (!item) return;
      const appId = item.dataset.appId;
      this.close();
      if (typeof WindowManager !== 'undefined') {
        WindowManager.openApp(appId, null, { source: 'launchpad' });
      }
    });
  },

  getAllApps() {
    const ids = new Set(Desktop.apps.map((a) => a.id));
    if (typeof WindowManager !== 'undefined' && Array.isArray(WindowManager.windows)) {
      WindowManager.windows.forEach((w) => w && w.appId && ids.add(w.appId));
    }
    return Array.from(ids)
      .map((id) => Desktop.apps.find((a) => a.id === id))
      .filter(Boolean);
  },

  renderApps() {
    if (!this.grid) return;
    const q = (this.searchInput?.value || '').trim().toLowerCase();
    const apps = this.getAllApps().filter((app) => {
      if (!q) return true;
      const name = Desktop.getAppName(app);
      return name.toLowerCase().includes(q) || (app.id || '').toLowerCase().includes(q);
    });
    this.grid.innerHTML = '';
    apps.forEach((app) => {
      const name = Desktop.getAppName(app);
      const btn = document.createElement('button');
      btn.className = 'launchpad-app';
      if ((app.icon || '').toLowerCase().endsWith('.svg')) btn.classList.add('svg-icon');
      btn.dataset.appId = app.id;
      btn.innerHTML = `<img src="${app.icon}" alt="${name}"><span>${name}</span>`;
      this.grid.appendChild(btn);
    });
    if (apps.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'launchpad-empty';
      empty.textContent = '没有匹配的应用';
      this.grid.appendChild(empty);
    }
  },

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  },

  open() {
    this.renderApps();
    this.element.classList.remove('hidden');
    requestAnimationFrame(() => this.element.classList.add('launchpad-open'));
    this.isOpen = true;
    setTimeout(() => this.searchInput?.focus(), 60);
    if (typeof ControlCenter !== 'undefined') ControlCenter.close();
  },

  close() {
    if (!this.isOpen) return;
    this.element.classList.remove('launchpad-open');
    this.isOpen = false;
    setTimeout(() => this.element.classList.add('hidden'), 250);
  }
};

document.addEventListener('DOMContentLoaded', () => Launchpad.init());
