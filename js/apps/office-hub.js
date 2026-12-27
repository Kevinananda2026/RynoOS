/**
 * RynoOSOffice - 套件主页
 *
 * 打开后显示三个卡片（Word / Excel / PPT），点击进入对应应用。
 * 全部本地，不联网。
 *
 * 全局对象：OfficeHub
 */
const OfficeHub = {
    windowId: null,
    container: null,
    _langUnsub: null,

    init(windowId, opts) {
        this.windowId = windowId || ('window-' + Date.now());
        this.container = document.getElementById(this.windowId + '-content');
        this.render();
        this._langUnsub && this._langUnsub();
        this._langUnsub = State && State.on ? State.on('languageChange', () => {
            if (this.container && this.container.isConnected) this.render();
        }) : null;
    },

    beforeClose() {
        if (this._langUnsub) { this._langUnsub(); this._langUnsub = null; }
        this.container = null;
        this.windowId = null;
        return true;
    },

    render() {
        const t = OfficeCore.t;
        this.container.innerHTML = '';
        const root = document.createElement('div');
        root.className = 'office-app ryno-office-hub';

        const header = document.createElement('div');
        header.className = 'office-hub-header';
        const icon = document.createElement('img');
        icon.src = 'Theme/Icon/App_icon/office.png';
        icon.className = 'office-hub-icon';
        header.appendChild(icon);
        const title = document.createElement('div');
        title.className = 'office-hub-title';
        title.textContent = 'RynoOSOffice';
        header.appendChild(title);
        const subtitle = document.createElement('div');
        subtitle.className = 'office-hub-subtitle';
        subtitle.textContent = t('office.subtitle');
        header.appendChild(subtitle);
        root.appendChild(header);

        const cards = document.createElement('div');
        cards.className = 'office-hub-cards';

        const apps = [
            { key: 'word', icon: 'Theme/Icon/Symbol_icon/Book Text.svg', name: t('office.word'), desc: t('office.word-desc'), app: 'word' },
            { key: 'excel', icon: 'Theme/Icon/Symbol_icon/excel.svg', name: t('office.excel'), desc: t('office.excel-desc'), app: 'excel' },
            { key: 'ppt', icon: 'Theme/Icon/Symbol_icon/ppt.svg', name: t('office.ppt'), desc: t('office.ppt-desc'), app: 'ppt' }
        ];
        for (const a of apps) {
            const card = document.createElement('div');
            card.className = 'office-hub-card';
            const img = document.createElement('img');
            img.src = a.icon;
            img.alt = '';
            img.className = 'office-hub-card-icon';
            card.appendChild(img);
            const nm = document.createElement('div');
            nm.className = 'office-hub-card-name';
            nm.textContent = a.name;
            card.appendChild(nm);
            const ds = document.createElement('div');
            ds.className = 'office-hub-card-desc';
            ds.textContent = a.desc;
            card.appendChild(ds);
            card.addEventListener('click', () => {
                if (window.rynoOpenApp) window.rynoOpenApp(a.app);
            });
            cards.appendChild(card);
        }
        root.appendChild(cards);

        const note = document.createElement('div');
        note.className = 'office-hub-note';
        note.textContent = t('office.local-note');
        root.appendChild(note);

        this.container.appendChild(root);
    }
};

if (typeof window !== 'undefined') {
    window.OfficeHub = OfficeHub;
}
