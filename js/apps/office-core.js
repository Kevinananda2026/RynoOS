/**
 * RynoOSOffice 共享核心（纯本地）
 *
 * - Word 富文本序列化/反序列化（段落 + run 级样式）
 * - Excel 公式求值（单元格引用、区域、常用函数、四则、IF）
 * - 通用 UI 辅助（工具栏按钮、图标、自动保存封装）
 * - Storage 封装（RynoOS 系统 Storage + localStorage 双写）
 *
 * 全局对象：OfficeCore
 */
(function () {
    'use strict';
    if (window.OfficeCore) return;

    const Storage = {
        get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
        set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
        del: (k) => { try { localStorage.removeItem(k); } catch (e) {} }
    };

    // ---------- 颜色工具 ----------
    function rgbToHex(rgb) {
        if (!rgb) return null;
        if (rgb.startsWith('#')) return rgb;
        const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!m) return null;
        const toHex = n => parseInt(n, 10).toString(16).padStart(2, '0');
        return '#' + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
    }

    // ---------- Word 序列化 ----------
    // contenteditable DOM → 段落数组
    function serializeWord(el) {
        const paragraphs = [];
        let current = { runs: [], text: '', align: 'left', list: 'none', indent: 0 };

        function flush() {
            if (current.text || current.runs.length) {
                const p = { runs: current.runs, text: current.text, align: current.align, list: current.list, indent: current.indent };
                paragraphs.push(p);
            }
            current = { runs: [], text: '', align: 'left', list: 'none', indent: 0 };
        }

        function walk(node, inherit) {
            if (!node) return;
            if (node.nodeType === Node.TEXT_NODE) {
                const t = node.textContent;
                if (t) {
                    current.runs.push(Object.assign({ text: t }, inherit));
                    current.text += t;
                }
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const tag = node.tagName;
                if (tag === 'BR') {
                    current.runs.push(Object.assign({ text: '' }, inherit));
                    flush();
                    return;
                }
                const st = getComputedStyle(node);
                const r = Object.assign({}, inherit, {
                    bold: inherit.bold || tag === 'B' || tag === 'STRONG' || st.fontWeight === 'bold' || parseInt(st.fontWeight, 10) >= 600,
                    italic: inherit.italic || tag === 'I' || tag === 'EM' || st.fontStyle === 'italic',
                    underline: inherit.underline || tag === 'U' || (st.textDecorationLine || '').includes('underline'),
                    strike: inherit.strike || tag === 'S' || tag === 'STRIKE' || (st.textDecorationLine || '').includes('line-through'),
                    size: st.fontSize ? parseFloat(st.fontSize) : (inherit.size || 16),
                    color: (st.color && st.color !== 'rgb(0, 0, 0)' && st.color !== '#000') ? (rgbToHex(st.color) || inherit.color || null) : (inherit.color || null),
                    highlight: (st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'rgb(255, 255, 255)') ? 'yellow' : (inherit.highlight || null)
                });
                if (tag === 'DIV' || tag === 'P') {
                    // 段落容器：先记录当前对齐/列表，再遍历子节点
                    if (st.textAlign && st.textAlign !== 'start') current.align = st.textAlign === 'left' ? 'left' : (st.textAlign === 'center' ? 'center' : (st.textAlign === 'right' ? 'right' : 'justify'));
                    if (st.listStyleType && st.listStyleType !== 'none') current.list = st.listStyleType.includes('decimal') ? 'number' : 'bullet';
                    if (st.paddingLeft) current.indent = Math.round(parseFloat(st.paddingLeft) / 32);
                    for (const c of Array.from(node.childNodes)) walk(c, r);
                    flush();
                    return;
                }
                if (tag === 'LI') {
                    // 列表项：bulleted/numbered
                    current.list = current.list === 'number' ? 'number' : 'bullet';
                    for (const c of Array.from(node.childNodes)) walk(c, r);
                    flush();
                    return;
                }
                for (const c of Array.from(node.childNodes)) walk(c, r);
            }
        }

        for (const c of Array.from(el.childNodes)) walk(c, {});
        flush();
        // 过滤全空段落（保留单个空段表示空文档）
        return paragraphs.filter((p, i) => p.text || p.runs.some(x => x.text) || paragraphs.length === 1);
    }

    // 段落数组 → contenteditable DOM
    function renderWord(el, paragraphs) {
        el.innerHTML = '';
        if (!paragraphs || !paragraphs.length) {
            const d = document.createElement('div');
            d.innerHTML = '<br>';
            el.appendChild(d);
            return;
        }
        for (const p of paragraphs) {
            const div = document.createElement('div');
            if (p.align === 'center') div.style.textAlign = 'center';
            else if (p.align === 'right') div.style.textAlign = 'right';
            else if (p.align === 'justify') div.style.textAlign = 'justify';
            if (p.indent) div.style.paddingLeft = (p.indent * 32) + 'px';
            if (p.list === 'bullet' || p.list === 'number') {
                div.style.listStyleType = p.list === 'number' ? 'decimal' : 'disc';
                div.style.listStylePosition = 'inside';
                div.style.paddingLeft = '24px';
            }
            const runs = (p.runs && p.runs.length) ? p.runs : [{ text: p.text || '' }];
            for (const r of runs) {
                const span = document.createElement('span');
                span.textContent = r.text;
                if (r.bold) span.style.fontWeight = 'bold';
                if (r.italic) span.style.fontStyle = 'italic';
                if (r.underline) span.style.textDecoration = (span.style.textDecoration ? span.style.textDecoration + ' ' : '') + 'underline';
                if (r.strike) span.style.textDecoration = (span.style.textDecoration ? span.style.textDecoration + ' ' : '') + 'line-through';
                if (r.size) span.style.fontSize = r.size + 'px';
                if (r.color) span.style.color = r.color;
                if (r.highlight) span.style.backgroundColor = '#FFF59D';
                div.appendChild(span);
            }
            if (!div.textContent) div.innerHTML = '<br>';
            el.appendChild(div);
        }
    }

    // ---------- Excel 公式求值 ----------
    /**
     * 求值 Excel 公式。
     * f: "=SUM(A1:A3)" / "=A1+B2*2" / "=IF(A1>1,\"x\",\"y\")" / "=AVERAGE(A1:C2)"
     * cells: { "A1": {v}, "B2": {v} ... }
     */
    function evalFormula(f, cells, cellGetter) {
        const get = (ref) => {
            if (cells && cells[ref] !== undefined) return cells[ref].v;
            if (cellGetter) return cellGetter(ref);
            return 0;
        };
        try {
            let expr = f.slice(1).trim();
            // 替换字符串字面量（IF 用）
            const strings = [];
            expr = expr.replace(/"([^"]*)"/g, (m, s) => { strings.push(s); return `__STR${strings.length - 1}__`; });
            // 替换区域引用 → 数组
            expr = expr.replace(/([A-Z]+[0-9]+):([A-Z]+[0-9]+)/g, (m, a, b) => {
                const vals = rangeValues(a, b, get);
                return '[' + vals.join(',') + ']';
            });
            // 替换单单元格引用
            expr = expr.replace(/([A-Z]+[0-9]+)/g, (m) => num(get(m)));
            // 替换字符串占位
            expr = expr.replace(/__STR(\d+)__/g, (m, i) => JSON.stringify(strings[parseInt(i, 10)]));
            // 顶层函数
            const fnMatch = expr.match(/^(SUM|AVERAGE|MAX|MIN|COUNT|COUNTA|IF|ROUND|ABS|CONCATENATE)\(([\s\S]*)\)$/);
            if (fnMatch) {
                const fn = fnMatch[1];
                const args = splitArgs(fnMatch[2]);
                if (fn === 'SUM') return sum(parseArgs(args, expr));
                if (fn === 'AVERAGE') { const a = parseArgs(args, expr); return a.length ? sum(a) / a.length : 0; }
                if (fn === 'MAX') return Math.max.apply(null, parseArgs(args, expr));
                if (fn === 'MIN') return Math.min.apply(null, parseArgs(args, expr));
                if (fn === 'COUNT') return parseArgs(args, expr).filter(x => typeof x === 'number').length;
                if (fn === 'COUNTA') return parseArgs(args, expr).filter(x => x !== '' && x !== undefined && x !== null).length;
                if (fn === 'ROUND') { const a = parseArgs(args, expr); return Math.round(a[0] * Math.pow(10, a[1] || 0)) / Math.pow(10, a[1] || 0); }
                if (fn === 'ABS') return Math.abs(parseArgs(args, expr)[0]);
                if (fn === 'CONCATENATE') return args.map(a => String(get(a.trim())).replace(/"/g, '')).join('');
                if (fn === 'IF') {
                    const cond = evalExpr(args[0], get);
                    const t = evalExpr(args[1], get);
                    const fv = args[2] !== undefined ? evalExpr(args[2], get) : '';
                    return cond ? t : fv;
                }
            }
            // 普通表达式（IF 内部条件等）
            return evalExpr(expr, get);
        } catch (e) {
            return '#ERROR';
        }
    }

    function num(v) {
        if (typeof v === 'number') return v;
        if (typeof v === 'string' && v !== '' && !isNaN(Number(v))) return Number(v);
        return 0;
    }

    function rangeValues(a, b, get) {
        const c1 = colFromRef(a), r1 = parseInt(a.replace(/[A-Z]/g, ''), 10);
        const c2 = colFromRef(b), r2 = parseInt(b.replace(/[A-Z]/g, ''), 10);
        const vals = [];
        for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
            for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
                vals.push(get(cellRef(c, r)));
            }
        }
        return vals;
    }

    function colFromRef(ref) {
        let col = 0;
        for (let i = 0; i < ref.length; i++) {
            const ch = ref.charCodeAt(i);
            if (ch >= 65 && ch <= 90) col = col * 26 + (ch - 64);
            else break;
        }
        return col;
    }

    function cellRef(col, row) {
        let c = col, s = '';
        while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); }
        return s + row;
    }

    function splitArgs(s) {
        const args = [];
        let depth = 0, cur = '';
        for (const ch of s) {
            if (ch === '(') depth++;
            if (ch === ')') depth--;
            if (ch === ',' && depth === 0) { args.push(cur); cur = ''; }
            else cur += ch;
        }
        if (cur.trim() !== '') args.push(cur);
        return args;
    }

    function parseArgs(args, originalExpr) {
        return args.map(a => {
            const t = a.trim();
            if (t.startsWith('[')) {
                const inner = t.slice(1, -1);
                return inner.split(',').map(x => x.trim() === '' ? 0 : Number(x));
            }
            return Number(t.replace(/"/g, ''));
        }).flat();
    }

    function sum(arr) { return arr.reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0); }

    function evalExpr(expr, get) {
        // 安全校验：只允许数字、运算符、括号、逗号、引号字符串
        if (!/^[0-9+\-*/().,\s'"\[\]A-Za-z_]+$/.test(expr)) throw new Error('unsafe');
        // 处理简单比较（IF 条件）
        let cond = expr;
        let cmp = null;
        const cm = expr.match(/^(.+?)(>=|<=|<>|=|>|<)(.+)$/);
        if (cm) { cmp = cm; cond = true; }
        if (cmp) {
            const a = evalExpr(cmp[1], get), b = evalExpr(cmp[3], get);
            if (cmp[2] === '>') return a > b;
            if (cmp[2] === '<') return a < b;
            if (cmp[2] === '>=') return a >= b;
            if (cmp[2] === '<=') return a <= b;
            if (cmp[2] === '=') return a == b;
            if (cmp[2] === '<>') return a != b;
        }
        // eslint-disable-next-line no-new-func
        return Function('"use strict";return (' + expr + ');')();
    }

    // ---------- 自动保存 ----------
    function makeAutoSave(key, getData, delay) {
        let timer = null;
        return function schedule() {
            if (timer) clearTimeout(timer);
            timer = setTimeout(function () {
                try {
                    Storage.set(key, getData());
                } catch (e) { /* 忽略写入错误 */ }
            }, delay || 2000);
        };
    }

    function loadDoc(key, fallback) {
        const v = Storage.get(key, null);
        return v || fallback;
    }

    // ---------- 工具栏按钮 ----------
    function tbButton(label, title, onClick, opts) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'office-tb-btn';
        if (opts && opts.active) b.classList.add('office-tb-btn-active');
        b.textContent = label;
        if (title) b.title = title;
        if (opts && opts.color) b.style.color = opts.color;
        b.addEventListener('click', onClick);
        return b;
    }

    function tbSelect(options, value, onChange, title) {
        const s = document.createElement('select');
        s.className = 'office-tb-select';
        if (title) s.title = title;
        for (const o of options) {
            const opt = document.createElement('option');
            opt.value = o.value;
            opt.textContent = o.label;
            s.appendChild(opt);
        }
        s.value = value;
        s.addEventListener('change', () => onChange(s.value));
        return s;
    }

    function tbColor(label, value, onChange, title) {
        const wrap = document.createElement('label');
        wrap.className = 'office-tb-color';
        if (title) wrap.title = title;
        wrap.textContent = label;
        const inp = document.createElement('input');
        inp.type = 'color';
        inp.value = value || '#000000';
        inp.addEventListener('input', () => onChange(inp.value));
        wrap.appendChild(inp);
        return wrap;
    }

    // ---------- 图标 ----------
    function svgIcon(name, size) {
        const path = 'Theme/Icon/Symbol_icon/' + name;
        const img = document.createElement('img');
        img.src = path;
        img.alt = '';
        img.style.width = (size || 16) + 'px';
        img.style.height = (size || 16) + 'px';
        img.style.pointerEvents = 'none';
        return img;
    }

    function t(key) {
        if (window.t && typeof window.t === 'function') return window.t(key);
        return key;
    }

    /**
     * 从 RynoOS 文件系统节点（data URL 存储）读取文件字节。
     * 返回 Promise<ArrayBuffer|null>
     */
    function loadFsNodeArrayBuffer(fileId) {
        return new Promise(function (resolve) {
            const node = window.State && State.findNode ? State.findNode(fileId) : null;
            if (!node || node.type !== 'file' || !node.content) return resolve(null);
            const content = String(node.content);
            if (!content.startsWith('data:')) return resolve(null);
            const comma = content.indexOf(',');
            if (comma < 0) return resolve(null);
            const header = content.slice(5, comma);
            const payload = content.slice(comma + 1);
            try {
                const isBase64 = /;base64(?:;|$)/i.test(';' + header);
                let bytes;
                if (isBase64) {
                    const binary = atob(payload);
                    bytes = new Uint8Array(binary.length);
                    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
                } else {
                    bytes = new TextEncoder().encode(decodeURIComponent(payload));
                }
                resolve(bytes.buffer);
            } catch (e) {
                resolve(null);
            }
        });
    }

    // ---------- 空白 Office 文档引导（新建并打开）----------
    function blobToDataURL(blob) {
        return new Promise(function (resolve, reject) {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => reject(r.error || new Error('read failed'));
            r.readAsDataURL(blob);
        });
    }

    // 把导出生成的 Blob 写入文件系统节点（异步，静默失败）
    function saveDocToFs(fileId, blobPromise) {
        Promise.resolve(blobPromise).then(function (blob) {
            return blobToDataURL(blob);
        }).then(function (dataUrl) {
            const node = window.State && State.findNode ? State.findNode(fileId) : null;
            if (!node) return;
            node.content = dataUrl;
            node.size = dataUrl.length;
            node.modified = new Date().toISOString();
            if (window.State && State.updateFS) State.updateFS(State.fs);
        }).catch(function () { /* 忽略写入错误 */ });
    }

    // kind: 'word' | 'excel' | 'ppt'
    // 生成空白真文档（.docx/.xlsx/.pptx）写入节点，并在对应的 Office 应用中打开
    function bootstrapOfficeFile(fileId, kind) {
        return new Promise(function (resolve) {
            const fmt = window.OfficeFormat;
            if (!fmt) return resolve(false);
            const map = {
                word: { appId: 'word', builder: (d) => fmt.exportDocx(d), doc: { paragraphs: [] } },
                excel: { appId: 'excel', builder: (d) => fmt.exportXlsx(d), doc: { sheets: [{ name: 'Sheet1', cells: {} }] } },
                ppt: { appId: 'ppt', builder: (d) => fmt.exportPptx(d), doc: { slides: [{ background: null, shapes: [] }] } }
            };
            const cfg = map[kind];
            if (!cfg) return resolve(false);
            Promise.resolve(cfg.builder(cfg.doc)).then(function (blob) {
                return blobToDataURL(blob);
            }).then(function (dataUrl) {
                const node = window.State && State.findNode ? State.findNode(fileId) : null;
                if (!node) return resolve(false);
                node.content = dataUrl;
                node.size = dataUrl.length;
                node.modified = new Date().toISOString();
                if (window.State && State.updateFS) State.updateFS(State.fs);
                if (typeof WindowManager !== 'undefined') WindowManager.openApp(cfg.appId, { fileId: fileId });
                resolve(true);
            }).catch(function () { resolve(false); });
        });
    }

    window.OfficeCore = {
        Storage,
        rgbToHex,
        serializeWord,
        renderWord,
        evalFormula,
        colFromRef,
        cellRef,
        makeAutoSave,
        loadDoc,
        tbButton,
        tbSelect,
        tbColor,
        svgIcon,
        t,
        loadFsNodeArrayBuffer,
        blobToDataURL,
        saveDocToFs,
        bootstrapOfficeFile
    };
})();
