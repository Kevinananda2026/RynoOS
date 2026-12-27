/**
 * macOS 26 顶部菜单栏控制器
 * - 实时时钟（与锁屏一致的语言格式）
 * - RynoOS 标志 / 文件 等下拉菜单（锁定、重启、关机、关于本机等）
 * - 状态图标：控制中心 / Wi-Fi / 电池 / 聚焦搜索，点击交互
 * - Daola AI 按钮（id=fingo-btn，主程序已绑定 Fingo.toggle）
 * - 非侵入式：不影响现有窗口 / Dock 逻辑
 */
const MenuBar = {
  el: null,
  clockEl: null,
  dropdownEl: null,
  timer: null,
  _openMenu: null,           // 当前打开的菜单名
  _triggerEl: null,          // 当前触发按钮

  // 各下拉菜单定义
  menus: {
    brand: [
      { label: '关于本机', action: () => MenuBar._openSettingsAbout() },
      { separator: true },
      { label: '锁定屏幕', action: () => State.lock?.() },
      { label: '重启…', action: () => State.restart?.() },
      { label: '关机…', action: () => State.shutdown?.() }
    ],
    file: [
      { label: '打开“文件”', action: () => MenuBar._openApp('files') },
      { label: '打开“设置”', action: () => MenuBar._openApp('settings') },
      { separator: true },
      { label: '关于 RynoOS', action: () => MenuBar._openSettingsAbout() }
    ],
    edit: [
      { label: '撤销', disabled: true },
      { label: '重做', disabled: true }
    ],
    view: [
      { label: '进入全屏', action: () => MenuBar._toggleFullscreen() }
    ],
    window: [
      { label: '最小化窗口', action: () => MenuBar._minimizeActive() },
      { label: '缩放窗口', action: () => MenuBar._zoomActive() },
      { separator: true },
      { label: '全部置于顶层', action: () => MenuBar._bringAllFront() }
    ],
    help: [
      { label: 'RynoOS 帮助', action: () => MenuBar._openApp('settings') }
    ]
  },

  init() {
    this.el = document.getElementById('menu-bar');
    this.clockEl = document.getElementById('menubar-clock');
    this.dropdownEl = document.getElementById('mac-dropdown');
    if (!this.el) return;

    this._bindControls();
    this.updateClock();

    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.updateClock(), 1000 * 20);

    if (typeof State !== 'undefined' && typeof State.on === 'function') {
      State.on('viewChange', () => {
        const onDesktop = State.view === 'desktop';
        this.el.classList.toggle('mac-visible', onDesktop);
      });
    }

    // 点击其它地方关闭下拉
    document.addEventListener('click', (e) => {
      if (this._openMenu && !this.dropdownEl.contains(e.target) && !e.target.closest('.mac-menubar-item, .mac-menubar-brand')) {
        this._closeDropdown();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this._closeDropdown();
    });
  },

  updateClock() {
    if (!this.clockEl) return;
    const now = new Date();
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const wd = weekdays[now.getDay()];
    const mo = now.getMonth() + 1;
    const d = now.getDate();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    this.clockEl.textContent = `${wd} ${mo}月${d}日 ${hh}:${mm}`;
  },

  _bindControls() {
    const brand = document.getElementById('menubar-brand');
    const control = document.getElementById('menubar-controlcenter');
    const wifi = document.getElementById('menubar-wifi');
    const battery = document.getElementById('menubar-battery');
    const search = document.getElementById('menubar-search');

    // 下拉菜单项（品牌 + 文件/编辑/显示/窗口/帮助）
    this.el.querySelectorAll('.mac-menubar-item, .mac-menubar-brand').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const name = btn.id === 'menubar-brand' ? 'brand' : (btn.dataset.menu || '');
        if (!this.menus[name]) return;
        if (this._openMenu === name) {
          this._closeDropdown();
        } else {
          this._openDropdown(name, btn);
        }
      });
    });

    // 控制中心
    if (control) {
      control.addEventListener('click', () => {
        const btn = document.getElementById('control-center-btn');
        if (btn) btn.click();
        else if (typeof ControlCenter !== 'undefined') ControlCenter.toggle();
      });
    }

    // Wi-Fi：切换连接状态（仅视觉 + 提示）
    if (wifi) {
      wifi.addEventListener('click', () => {
        const active = wifi.classList.toggle('active');
        wifi.title = active ? 'Wi-Fi：已连接' : 'Wi-Fi：已关闭';
        if (typeof State !== 'undefined' && State.addNotification) {
          State.addNotification({ title: 'Wi-Fi', message: active ? '已连接到网络' : '已关闭 Wi-Fi', type: 'info' });
        }
      });
    }

    // 电池：点击显示电量提示
    if (battery) {
      battery.addEventListener('click', () => {
        if (typeof State !== 'undefined' && State.addNotification) {
          State.addNotification({ title: '电池', message: '电量 100% · 电源已接通', type: 'info' });
        }
      });
    }

    // 聚焦搜索：打开启动台（搜索应用）
    if (search) {
      search.addEventListener('click', () => {
        if (typeof Launchpad !== 'undefined') Launchpad.toggle();
      });
    }
  },

  _openDropdown(name, btn) {
    const items = this.menus[name];
    if (!items || !this.dropdownEl) return;
    this._closeDropdown();
    this._openMenu = name;
    this._triggerEl = btn;

    this.dropdownEl.innerHTML = '';
    items.forEach((item) => {
      if (item.separator) {
        const sep = document.createElement('div');
        sep.className = 'mac-dropdown-sep';
        this.dropdownEl.appendChild(sep);
        return;
      }
      const row = document.createElement('button');
      row.className = 'mac-dropdown-item';
      row.type = 'button';
      row.textContent = item.label;
      if (item.disabled) {
        row.classList.add('disabled');
        row.disabled = true;
      } else {
        row.addEventListener('click', (e) => {
          e.stopPropagation();
          this._closeDropdown();
          if (typeof item.action === 'function') item.action();
        });
      }
      this.dropdownEl.appendChild(row);
    });

    // 定位：在触发按钮下方
    const rect = btn.getBoundingClientRect();
    this.dropdownEl.style.left = `${Math.max(8, rect.left)}px`;
    this.dropdownEl.style.top = `${rect.bottom + 4}px`;
    this.dropdownEl.classList.remove('hidden');
    requestAnimationFrame(() => this.dropdownEl.classList.add('mac-dropdown-open'));
    btn.classList.add('mac-menubar-active');
  },

  _closeDropdown() {
    if (!this.dropdownEl) return;
    this.dropdownEl.classList.remove('mac-dropdown-open');
    this.dropdownEl.classList.add('hidden');
    this.dropdownEl.innerHTML = '';
    this._triggerEl?.classList.remove('mac-menubar-active');
    this._openMenu = null;
    this._triggerEl = null;
  },

  _openApp(appId, data = null) {
    if (typeof WindowManager !== 'undefined') WindowManager.openApp(appId, data, { source: 'menubar' });
  },

  // 「关于本机 / 关于 RynoOS」→ 打开设置 App 并直接跳到「关于」页面
  _openSettingsAbout() {
    this._openApp('settings', { page: 'about' });
  },

  _toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.();
    }
  },

  _minimizeActive() {
    const id = WindowManager?.activeWindowId;
    if (id != null && typeof WindowManager.minimizeWindow === 'function') WindowManager.minimizeWindow(id);
  },

  _zoomActive() {
    const id = WindowManager?.activeWindowId;
    if (id != null && typeof WindowManager.maximizeWindow === 'function') WindowManager.maximizeWindow(id);
  },

  _bringAllFront() {
    if (typeof WindowManager?.windows !== 'undefined') {
      WindowManager.windows.forEach((w) => {
        if (w && w.element && typeof WindowManager.focusWindow === 'function') WindowManager.focusWindow(w.id);
      });
    }
  }
};

document.addEventListener('DOMContentLoaded', () => MenuBar.init());
