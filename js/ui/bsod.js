/**
 * BSOD — RynoOS 蓝屏（仿 Windows 10 停止错误界面）
 * 触发方式：终端命令 `bsod`（可带参数：`bsod [错误序号]`）
 * 二维码图片稍后由维护者提供：替换 BSOD_QR_SRC 常量即可。
 */
(function () {
    'use strict';

    const BSOD_QR_SRC = 'Theme/Icon/BSOD-QR.png'; // 二维码：跳转到 rynoos.pages.dev/stopcode
    const BSOD_URL = 'https://rynoos.pages.dev/stopcode';
    const BSOD_EMAIL = 'nyouos@163.com';

    const STOP_CODES = [
        'SYSTEM_SERVICE_EXCEPTION',
        'MEMORY_MANAGEMENT',
        'CRITICAL_PROCESS_DIED',
        'PAGE_FAULT_IN_NONPAGED_AREA',
        'IRQL_NOT_LESS_OR_EQUAL',
        'BAD_SYSTEM_CONFIG_INFO',
        'KERNEL_DATA_INPAGE_ERROR',
        'SYSTEM_THREAD_EXCEPTION_NOT_HANDLED',
        'DRIVER_IRQL_NOT_LESS_OR_EQUAL',
        'VIDEO_DRIVER_INIT_FAILURE',
        'VIDEO_TDR_FAILURE',
        'DPC_WATCHDOG_VIOLATION',
        'WHEA_UNCORRECTABLE_ERROR',
        'REGISTRY_ERROR',
        'NTFS_FILE_SYSTEM',
        'FAT_FILE_SYSTEM',
        'KMODE_EXCEPTION_NOT_HANDLED',
        'INACCESSIBLE_BOOT_DEVICE',
        'NO_MORE_PAGES',
        'PFN_LIST_CORRUPT',
        'ATTEMPTED_WRITE_TO_READONLY_MEMORY',
        'UNEXPECTED_KERNEL_MODE_TRAP',
        'DRIVER_POWER_STATE_FAILURE',
        'KERNEL_AUTO_BOOST_LOCK_ACQUISITION_WITH_RAISED_IRQL',
        'ATTEMPTED_EXECUTE_OF_NOEXECUTE_MEMORY',
        'SYSTEM_SCAN_AT_RAISED_IRQL_CAUGHT_IMPROPER_DRIVER_UNLOAD',
        'DRIVER_OVERRAN_STACK_BUFFER',
        'DRIVER_CORRUPTED_EXPOOL',
        'DRIVER_VERIFIER_DMA_VIOLATION',
        'DRIVER_VERIFIER_DETECTED_VIOLATION',
        'SYNTHETIC_WATCHDOG_TIMEOUT',
        'RESOURCE_NOT_OWNED',
        'THREAD_STUCK_IN_DEVICE_DRIVER',
        'STATUS_SYSTEM_PROCESS_TERMINATED',
        'SYSTEM_PTE_MISUSE',
        'IRQL_GT_ZERO_AT_SYSTEM_SERVICE',
        'SPIN_LOCK_INIT_NOT_OWNED',
        'MULTIPLE_IRP_COMPLETE_REQUESTS',
        'CRITICAL_STRUCTURE_CORRUPTION',
        'ACPI_BIOS_ERROR',
        'HAL_INITIALIZATION_FAILED',
        'MACHINE_CHECK_EXCEPTION',
        'KERNEL_STACK_INPAGE_ERROR',
        'UNEXPECTED_STORE_EXCEPTION',
        'KERNEL_SECURITY_CHECK_FAILURE',
        'APC_INDEX_MISMATCH',
        'SESSION3_INITIALIZATION_FAILED',
        'SESSION5_INITIALIZATION_FAILED',
        'CLOCK_WATCHDOG_TIMEOUT',
        'RYNOOS_KERNEL_PANIC'
    ];

    // 多语言界面文案（跟随系统语言；zh-TW 由 I18n.zhTw 转换）
    const TEXTS = {
        zh: {
            title: '您的设备遇到问题，需要重新启动。',
            collect: '我们正在收集错误信息，然后您就可以重启了。',
            percent: '100% 已完成',
            info: '如需了解有关此问题的详细信息及可能的解决方法，请访问',
            mail: '如果您要发送邮件至nyouos@163.com，请对他们说：错误代码：',
            stop: '错误代码：'
        },
        en: {
            title: 'Your device ran into a problem and needs to restart.',
            collect: "We're just collecting some error info, and then you can restart.",
            percent: '100% complete',
            info: 'For more information about this issue and possible fixes, visit',
            mail: 'If you send an email to nyouos@163.com, give them this info:',
            stop: 'Stop code: '
        },
        th: {
            title: 'อุปกรณ์ของคุณพบปัญหาและจำเป็นต้องรีสตาร์ท',
            collect: 'เรากำลังรวบรวมข้อมูลข้อผิดพลาด แล้วคุณจึงจะรีสตาร์ทได้',
            percent: 'เสร็จสมบูรณ์ 100%',
            info: 'สำหรับข้อมูลเพิ่มเติมเกี่ยวกับปัญหานี้และวิธีแก้ไข โปรดเยี่ยมชม',
            mail: 'หากคุณต้องการส่งอีเมลถึง nyouos@163.com โปรดแจ้งข้อมูลนี้:',
            stop: 'รหัสข้อผิดพลาด: '
        },
        ja: {
            title: 'お使いのデバイスに問題が発生したため、再起動する必要があります。',
            collect: 'エラー情報を収集しています。その後、再起動できます。',
            percent: '100% 完了',
            info: 'この問題の詳細と可能な修正方法については、次のサイトをご覧ください。',
            mail: 'nyouos@163.com にメールを送信する場合は、次の情報をお伝えください：',
            stop: 'エラーコード: '
        },
        ms: {
            title: 'Peranti anda menghadapi masalah dan perlu dimulakan semula.',
            collect: 'Kami sedang mengumpulkan maklumat ralat, kemudian anda boleh memulakan semula.',
            percent: '100% siap',
            info: 'Untuk maklumat lanjut tentang masalah ini dan kemungkinan pembetulan, lawati',
            mail: 'Jika anda menghantar e-mel ke nyouos@163.com, beritahu mereka: Kod ralat:',
            stop: 'Kod ralat: '
        }
    };

    function lang() {
        if (typeof I18n !== 'undefined' && I18n.currentLang) return I18n.currentLang;
        return 'zh';
    }

    function text(key) {
        const l = lang();
        const base = TEXTS[l] || TEXTS.zh;
        let v = base[key];
        if (l === 'zh-TW' && typeof I18n !== 'undefined' && I18n.zhTw) {
            v = I18n.zhTw(v);
        }
        return v;
    }

    function pickCode(index) {
        if (index !== undefined) {
            const i = Number(index);
            if (Number.isInteger(i) && i >= 0 && i < STOP_CODES.length) return i;
            if (typeof index === 'string' && index.trim()) {
                const byName = STOP_CODES.findIndex((c) => c.toLowerCase() === index.trim().toLowerCase());
                if (byName !== -1) return byName;
            }
            return -1;
        }
        return Math.floor(Math.random() * STOP_CODES.length);
    }

    let overlay = null;
    let progressTimer = null;

    function buildOverlay(codeIndex) {
        const el = document.createElement('div');
        el.className = 'rynoos-bsod';
        el.setAttribute('role', 'alertdialog');
        el.style.cssText = [
            'position:fixed', 'inset:0', 'z-index:2147483647',
            'background:#0067b8', 'color:#fff',
            'font-family:"Google Sans","Segoe UI","Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif',
            'display:flex', 'flex-direction:column', 'align-items:flex-start',
            'padding:9vh 10vw 6vh', 'box-sizing:border-box',
            'overflow:hidden', 'user-select:none', 'cursor:default'
        ].join(';');

        const smiley = document.createElement('div');
        smiley.textContent = ':(';
        smiley.style.cssText = 'font-size:min(16vw,9em);font-weight:600;line-height:1;margin-bottom:4vh;';

        const title = document.createElement('div');
        title.textContent = text('title');
        title.style.cssText = 'font-size:min(4vw,2.4em);font-weight:600;line-height:1.3;max-width:58em;';

        const collect = document.createElement('div');
        collect.textContent = text('collect');
        collect.style.cssText = 'font-size:min(2vw,1.25em);line-height:1.5;margin-top:2.2vh;opacity:.95;max-width:58em;';

        const percent = document.createElement('div');
        percent.textContent = text('percent');
        percent.style.cssText = 'font-size:min(2vw,1.25em);line-height:1.5;margin-top:1vh;opacity:.95;';

        const qrWrap = document.createElement('div');
        qrWrap.style.cssText = 'position:absolute;right:6vw;bottom:8vh;display:flex;flex-direction:column;align-items:center;gap:1.2vh;';
        const qrBox = document.createElement('div');
        qrBox.style.cssText = 'width:min(20vh,9.2em);height:min(20vh,9.2em);background:#fff;border-radius:4px;display:flex;align-items:center;justify-content:center;overflow:hidden;';
        if (BSOD_QR_SRC) {
            const img = document.createElement('img');
            img.src = BSOD_QR_SRC;
            img.alt = 'QR';
            img.style.cssText = 'width:100%;height:100%;object-fit:contain;';
            qrBox.appendChild(img);
        } else {
            const hint = document.createElement('span');
            hint.textContent = 'QR';
            hint.style.cssText = 'color:#666;font-size:1em;letter-spacing:.2em;';
            qrBox.appendChild(hint);
        }
        const qrLabel = document.createElement('div');
        qrLabel.textContent = 'rynoos.pages.dev/stopcode';
        qrLabel.style.cssText = 'font-size:.75em;opacity:.85;text-align:center;';
        qrWrap.append(qrBox, qrLabel);
        el.appendChild(qrWrap);

        const info = document.createElement('div');
        info.textContent = text('info');
        info.style.cssText = 'font-size:min(1.5vw,1em);line-height:1.5;margin-top:4vh;opacity:.9;';

        const url = document.createElement('a');
        url.textContent = BSOD_URL;
        url.href = BSOD_URL;
        url.target = '_blank';
        url.rel = 'noopener';
        url.style.cssText = 'color:#fff;text-decoration:underline;font-size:min(1.5vw,1em);margin-top:.4vh;';

        const mail = document.createElement('div');
        mail.textContent = text('mail');
        mail.style.cssText = 'font-size:min(1.5vw,1em);line-height:1.5;margin-top:2.5vh;opacity:.9;';

        const stop = document.createElement('div');
        stop.textContent = text('stop') + STOP_CODES[codeIndex];
        stop.style.cssText = 'font-size:min(1.5vw,1em);line-height:1.5;margin-top:.6vh;font-weight:600;opacity:.95;';

        el.append(smiley, title, collect, percent, info, url, mail, stop);

        const closeHint = document.createElement('button');
        closeHint.textContent = 'ESC';
        closeHint.style.cssText = 'position:absolute;right:1.2vw;top:1.2vh;background:transparent;border:1px solid rgba(255,255,255,.5);color:#fff;border-radius:4px;padding:.3em .7em;font-size:.8em;cursor:pointer;opacity:.7;';
        closeHint.addEventListener('click', () => BSOD.hide());
        el.appendChild(closeHint);

        const exit = (ev) => {
            if (ev.key === 'Escape') BSOD.hide();
        };
        el._bsodKeyHandler = exit;

        return el;
    }

    const BSOD = {
        codes: STOP_CODES,

        isVisible() {
            return !!overlay;
        },

        show(index) {
            if (overlay) return false;
            const idx = pickCode(index);
            if (idx === -1) return false;
            const el = buildOverlay(idx);
            document.body.appendChild(el);
            overlay = el;
            document.addEventListener('keydown', el._bsodKeyHandler);
            // 收集进度动画：快速递增到 100%
            let p = 0;
            const percentEl = el.querySelectorAll('div')[3];
            if (progressTimer) clearInterval(progressTimer);
            progressTimer = setInterval(() => {
                p = Math.min(100, p + Math.ceil((100 - p) * 0.35) + 2);
                const shown = p >= 100 ? text('percent') : String(p) + '%';
                if (percentEl) percentEl.textContent = shown;
                if (p >= 100) {
                    clearInterval(progressTimer);
                    progressTimer = null;
                }
            }, 120);
            return true;
        },

        hide() {
            if (progressTimer) {
                clearInterval(progressTimer);
                progressTimer = null;
            }
            if (overlay) {
                document.removeEventListener('keydown', overlay._bsodKeyHandler);
                overlay.remove();
                overlay = null;
            }
        }
    };

    window.BSOD = BSOD;
})();
