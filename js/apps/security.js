/**
 * RynoOS Security Center (cosmetic / demo)
 * - Quick scan (10s)
 * - Full disk scan (30s)
 * - Download apps (opens app shop)
 * - Right-click file scan (20s, filename matching)
 */
const SecurityCenterApp = {
    windowId: null,
    container: null,
    frame: null,
    scanning: false,
    scanTimer: null,
    scanDuration: 0,
    scanTarget: null,

    VIRUS_NAMES: [
        'trojan.exe', 'virus.dll', 'malware.js', 'ransomware.txt',
        'spyware.dat', 'worm.bat', 'keylogger.dll', 'adware.js',
        'rootkit.sys', 'backdoor.exe', 'hacktool.exe', 'miner.dll'
    ],

    I18N: {
        zh: {
            title: 'RynoOS 安全中心',
            protected: '设备受保护',
            protectedDesc: '你的设备正在安全防护之下。',
            quickScan: '快速扫描',
            quickScanDesc: '扫描常见威胁位置（约 10 秒）',
            fullScan: '全盘扫描',
            fullScanDesc: '扫描整个系统（约 30 秒）',
            downloadApps: '下载应用',
            downloadAppsDesc: '打开应用商店获取更多应用',
            scanning: '正在扫描...',
            scanComplete: '扫描完成',
            noThreats: '未发现威胁，你的设备很安全。',
            threatsFound: '发现 {n} 个潜在威胁：',
            fileScan: '扫描文件',
            fileScanDesc: '正在扫描：{name}',
            threat: '发现威胁：{name}',
            close: '关闭'
        },
        en: {
            title: 'RynoOS Security Center',
            protected: 'Your device is protected',
            protectedDesc: 'Your device is under security protection.',
            quickScan: 'Quick Scan',
            quickScanDesc: 'Scan common threat locations (~10s)',
            fullScan: 'Full Scan',
            fullScanDesc: 'Scan the entire system (~30s)',
            downloadApps: 'Get Apps',
            downloadAppsDesc: 'Open the app store for more apps',
            scanning: 'Scanning...',
            scanComplete: 'Scan complete',
            noThreats: 'No threats found. Your device is safe.',
            threatsFound: '{n} potential threat(s) found:',
            fileScan: 'File Scan',
            fileScanDesc: 'Scanning: {name}',
            threat: 'Threat found: {name}',
            close: 'Close'
        },
        th: {
            title: 'ศูนย์ความปลอดภัย RynoOS',
            protected: 'อุปกรณ์ของคุณได้รับการป้องกัน',
            protectedDesc: 'อุปกรณ์ของคุณอยู่ภายใต้การป้องกันความปลอดภัย',
            quickScan: 'สแกนเร็ว',
            quickScanDesc: 'สแกนตำแหน่งที่พบบ่อย (~10 วินาที)',
            fullScan: 'สแกนทั้งระบบ',
            fullScanDesc: 'สแกนระบบทั้งหมด (~30 วินาที)',
            downloadApps: 'ดาวน์โหลดแอป',
            downloadAppsDesc: 'เปิดแอปสโตร์เพื่อรับแอปเพิ่มเติม',
            scanning: 'กำลังสแกน...',
            scanComplete: 'สแกนเสร็จสิ้น',
            noThreats: 'ไม่พบภัยคุกคาม อุปกรณ์ของคุณปลอดภัย',
            threatsFound: 'พบภัยคุกคามที่อาจเป็นไปได้ {n} รายการ:',
            fileScan: 'สแกนไฟล์',
            fileScanDesc: 'กำลังสแกน: {name}',
            threat: 'พบภัยคุกคาม: {name}',
            close: 'ปิด'
        },
        ja: {
            title: 'RynoOS セキュリティセンター',
            protected: 'デバイスは保護されています',
            protectedDesc: 'お使いのデバイスはセキュリティ保護下にあります。',
            quickScan: 'クイックスキャン',
            quickScanDesc: '一般的な脅威の場所をスキャン（約10秒）',
            fullScan: 'フルスキャン',
            fullScanDesc: 'システム全体をスキャン（約30秒）',
            downloadApps: 'アプリを入手',
            downloadAppsDesc: 'アプリストアを開いてアプリを追加',
            scanning: 'スキャン中...',
            scanComplete: 'スキャン完了',
            noThreats: '脅威は見つかりませんでした。デバイスは安全です。',
            threatsFound: '潜在的な脅威が {n} 件見つかりました:',
            fileScan: 'ファイルスキャン',
            fileScanDesc: 'スキャン中: {name}',
            threat: '脅威を発見: {name}',
            close: '閉じる'
        },
        ms: {
            title: 'Pusat Keselamatan RynoOS',
            protected: 'Peranti anda dilindungi',
            protectedDesc: 'Peranti anda berada di bawah perlindungan keselamatan.',
            quickScan: 'Imbasan Pantas',
            quickScanDesc: 'Imbas lokasi ancaman biasa (~10 saat)',
            fullScan: 'Imbasan Penuh',
            fullScanDesc: 'Imbas seluruh sistem (~30 saat)',
            downloadApps: 'Dapatkan Aplikasi',
            downloadAppsDesc: 'Buka kedai aplikasi untuk aplikasi lain',
            scanning: 'Sedang mengimbas...',
            scanComplete: 'Imbasan selesai',
            noThreats: 'Tiada ancaman ditemui. Peranti anda selamat.',
            threatsFound: '{n} ancaman berpotensi ditemui:',
            fileScan: 'Imbasan Fail',
            fileScanDesc: 'Sedang mengimbas: {name}',
            threat: 'Ancaman ditemui: {name}',
            close: 'Tutup'
        }
    },

    init(windowId, options = {}) {
        this.beforeClose();
        this.windowId = windowId;
        this.container = document.getElementById(windowId + '-content') || null;
        if (!this.container) return false;
        this.scanTarget = options.filePath || null;
        this.render();
        if (this.scanTarget) {
            setTimeout(() => this.startFileScan(this.scanTarget), 300);
        }
        return true;
    },

    lang() {
        const code = (typeof State !== 'undefined' && State.settings && State.settings.language) || 'zh';
        return this.I18N[code] || this.I18N.zh;
    },

    render() {
        const t = this.lang();
        this.container.innerHTML = `
            <div style="padding:24px;height:100%;overflow-y:auto;font-family:'Google Sans','Segoe UI',system-ui,sans-serif;background:var(--window-bg,transparent);">
                <div style="max-width:640px;margin:0 auto;">
                    <div style="text-align:center;margin-bottom:28px;">
                        <div style="width:72px;height:72px;margin:0 auto 12px;border-radius:50%;background:#107c10;display:flex;align-items:center;justify-content:center;">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/></svg>
                        </div>
                        <h1 style="font-size:22px;font-weight:600;color:var(--text-1,#1b1b1f);margin:0 0 4px;">${t.protected}</h1>
                        <p style="color:var(--text-2,#5b5b66);font-size:14px;margin:0;">${t.protectedDesc}</p>
                    </div>

                    <div id="sec-progress-wrap" style="display:none;margin-bottom:20px;">
                        <div style="background:var(--card-bg,#fff);border-radius:10px;padding:16px;border:1px solid var(--border,rgba(0,0,0,.08));">
                            <div id="sec-scan-status" style="font-size:14px;color:var(--text-1,#1b1b1f);margin-bottom:10px;"></div>
                            <div style="height:6px;background:var(--surface-2,#eef1f6);border-radius:3px;overflow:hidden;">
                                <div id="sec-progress-bar" style="height:100%;width:0%;background:#6750a4;transition:width .3s;border-radius:3px;"></div>
                            </div>
                            <div id="sec-result" style="margin-top:12px;font-size:14px;"></div>
                        </div>
                    </div>

                    <div style="display:grid;gap:12px;">
                        <button data-action="quick" class="sec-card" style="display:flex;align-items:center;gap:14px;padding:16px;background:var(--card-bg,#fff);border:1px solid var(--border,rgba(0,0,0,.08));border-radius:10px;cursor:pointer;text-align:left;font:inherit;">
                            <div style="width:44px;height:44px;border-radius:10px;background:#e8f1ff;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6750a4" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
                            </div>
                            <div>
                                <div style="font-weight:600;font-size:15px;color:var(--text-1,#1b1b1f);">${t.quickScan}</div>
                                <div style="font-size:13px;color:var(--text-2,#5b5b66);">${t.quickScanDesc}</div>
                            </div>
                        </button>

                        <button data-action="full" class="sec-card" style="display:flex;align-items:center;gap:14px;padding:16px;background:var(--card-bg,#fff);border:1px solid var(--border,rgba(0,0,0,.08));border-radius:10px;cursor:pointer;text-align:left;font:inherit;">
                            <div style="width:44px;height:44px;border-radius:10px;background:#fff4e5;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fa8c16" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                            </div>
                            <div>
                                <div style="font-weight:600;font-size:15px;color:var(--text-1,#1b1b1f);">${t.fullScan}</div>
                                <div style="font-size:13px;color:var(--text-2,#5b5b66);">${t.fullScanDesc}</div>
                            </div>
                        </button>

                        <button data-action="download" class="sec-card" style="display:flex;align-items:center;gap:14px;padding:16px;background:var(--card-bg,#fff);border:1px solid var(--border,rgba(0,0,0,.08));border-radius:10px;cursor:pointer;text-align:left;font:inherit;">
                            <div style="width:44px;height:44px;border-radius:10px;background:#e6f4ea;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#107c10" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
                            </div>
                            <div>
                                <div style="font-weight:600;font-size:15px;color:var(--text-1,#1b1b1f);">${t.downloadApps}</div>
                                <div style="font-size:13px;color:var(--text-2,#5b5b66);">${t.downloadAppsDesc}</div>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        `;

        this.container.querySelectorAll('.sec-card').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                if (action === 'quick') this.startScan(10, 'quick');
                else if (action === 'full') this.startScan(30, 'full');
                else if (action === 'download') {
                    if (typeof WindowManager !== 'undefined') WindowManager.openApp('appshop');
                }
            });
        });
    },

    startScan(seconds, mode) {
        if (this.scanning) return;
        this.scanning = true;
        const t = this.lang();
        const wrap = this.container.querySelector('#sec-progress-wrap');
        const status = this.container.querySelector('#sec-scan-status');
        const bar = this.container.querySelector('#sec-progress-bar');
        const result = this.container.querySelector('#sec-result');
        wrap.style.display = 'block';
        result.innerHTML = '';
        status.textContent = t.scanning;

        let elapsed = 0;
        this.scanTimer = setInterval(() => {
            elapsed++;
            const pct = Math.min(100, (elapsed / seconds) * 100);
            bar.style.width = pct + '%';
            if (elapsed >= seconds) {
                clearInterval(this.scanTimer);
                this.scanning = false;
                status.textContent = t.scanComplete;
                result.innerHTML = `<div style="color:#107c10;font-weight:500;">✓ ${t.noThreats}</div>`;
            }
        }, 1000);
    },

    startFileScan(filePath) {
        if (this.scanning) return;
        this.scanning = true;
        const t = this.lang();
        const fileName = (filePath || '').split('/').pop() || 'file';
        const wrap = this.container.querySelector('#sec-progress-wrap');
        const status = this.container.querySelector('#sec-scan-status');
        const bar = this.container.querySelector('#sec-progress-bar');
        const result = this.container.querySelector('#sec-result');
        wrap.style.display = 'block';
        result.innerHTML = '';
        status.textContent = t.fileScanDesc.replace('{name}', fileName);

        // 检查文件名是否命中病毒名
        const lower = fileName.toLowerCase();
        const hit = this.VIRUS_NAMES.find(v => lower.includes(v.toLowerCase()));

        let elapsed = 0;
        this.scanTimer = setInterval(() => {
            elapsed++;
            const pct = Math.min(100, (elapsed / 20) * 100);
            bar.style.width = pct + '%';
            if (elapsed >= 20) {
                clearInterval(this.scanTimer);
                this.scanning = false;
                status.textContent = t.scanComplete;
                if (hit) {
                    result.innerHTML = `<div style="color:#d13438;font-weight:500;">⚠ ${t.threat.replace('{name}', fileName)}</div>`;
                } else {
                    result.innerHTML = `<div style="color:#107c10;font-weight:500;">✓ ${t.noThreats}</div>`;
                }
            }
        }, 1000);
    },

    beforeClose() {
        if (this.scanTimer) { clearInterval(this.scanTimer); this.scanTimer = null; }
        this.scanning = false;
    }
};

if (typeof window !== 'undefined') window.SecurityCenterApp = SecurityCenterApp;
