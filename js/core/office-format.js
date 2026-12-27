/**
 * RynoOSOffice 格式引擎（纯本地）
 *
 * 基于 JSZip 生成 / 解析 OOXML（Office Open XML）文件：
 *   - Word   (.docx)  导出 document.xml / styles.xml，导入提取段落与样式
 *   - Excel  (.xlsx)  导出 workbook + sharedStrings + 样式，导入还原单元格
 *   - PowerPoint (.pptx) 导出 slides + 布局 + 主题，导入还原每页文本与形状
 *
 * 所有操作在浏览器本地完成，不联网、不收集数据。
 * 依赖全局 JSZip（vendor/jszip.min.js）。
 */
(function () {
    'use strict';

    if (window.OfficeFormat) return; // 防重复加载

    // ---------- XML 工具 ----------
    function escapeXml(s) {
        if (s === undefined || s === null) return '';
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    function xmlDecl() { return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'; }

    const CT = 'http://schemas.openxmlformats.org/package/2006/content-types';
    const REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const OFFICE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const S = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
    const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const RPR = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

    // ---------- DOCX 导出 ----------
    function docxContentTypes() {
        return xmlDecl() + `<Types xmlns="${CT}">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;
    }

    function docxRels() {
        return xmlDecl() + `<Relationships xmlns="${REL}">
  <Relationship Id="rId1" Type="${OFFICE_REL}/officeDocument" Target="word/document.xml"/>
</Relationships>`;
    }

    function docxStyles() {
        return xmlDecl() + `<w:styles xmlns:w="${W}">
  <w:docDefaults>
    <w:rPrDefault><w:rPr><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault>
    <w:pPrDefault/>
  </w:docDefaults>
</w:styles>`;
    }

    /**
     * 导出 Word 文档。
     * doc: {
     *   paragraphs: [{ text, bold, italic, underline, strike, size, color, highlight, align('left'|'center'|'right'|'justify'), list('none'|'bullet'|'number'), indent }]
     * }
     */
    function docxDocument(doc) {
        const paras = (doc && doc.paragraphs) || [];
        let body = '';
        let numId = 0;
        let bulletId = 0;
        let paraId = 0;
        for (const p of paras) {
            paraId++;
            const runs = Array.isArray(p.runs) && p.runs.length ? p.runs : [{ text: p.text || '' }];
            let pPr = '';
            if (p.align && p.align !== 'left') {
                const jc = p.align === 'center' ? 'center' : (p.align === 'right' ? 'right' : 'both');
                pPr += `<w:jc w:val="${jc}"/>`;
            }
            if (p.indent) pPr += `<w:ind w:left="${p.indent * 720}"/>`;
            if (p.list === 'bullet') {
                pPr += `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1001"/></w:numPr>`;
            } else if (p.list === 'number') {
                pPr += `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1002"/></w:numPr>`;
            }
            if (pPr) pPr = `<w:pPr>${pPr}</w:pPr>`;
            let runsXml = '';
            for (const r of runs) {
                let rPr = '';
                if (r.bold) rPr += '<w:b/><w:bCs/>';
                if (r.italic) rPr += '<w:i/><w:iCs/>';
                if (r.underline) rPr += '<w:u w:val="single"/>';
                if (r.strike) rPr += '<w:strike/>';
                if (r.size) rPr += `<w:sz w:val="${Math.round(Number(r.size) * 2)}"/><w:szCs w:val="${Math.round(Number(r.size) * 2)}"/>`;
                if (r.color) rPr += `<w:color w:val="${String(r.color).replace('#', '')}"/>`;
                if (r.highlight) rPr += `<w:highlight w:val="${r.highlight}"/>`;
                if (rPr) rPr = `<w:rPr>${rPr}</w:rPr>`;
                runsXml += `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(r.text)}</w:t></w:r>`;
            }
            body += `<w:p>${pPr}${runsXml}</w:p>`;
        }
        // 列表编号定义
        let numbering = '';
        if (body.includes('w:numId w:val="1001"') || body.includes('w:numId w:val="1002"')) {
            numbering = xmlDecl() + `<w:numbering xmlns:w="${W}">
  <w:abstractNum w:abstractNumId="1">
    <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/></w:lvl>
  </w:abstractNum>
  <w:abstractNum w:abstractNumId="2">
    <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/></w:lvl>
  </w:abstractNum>
  <w:num w:numId="1001"><w:abstractNumId w:val="1"/></w:num>
  <w:num w:numId="1002"><w:abstractNumId w:val="2"/></w:num>
</w:numbering>`;
        }
        return {
            files: {
                '[Content_Types].xml': docxContentTypes(),
                '_rels/.rels': docxRels(),
                'word/document.xml': xmlDecl() + `<w:document xmlns:w="${W}"><w:body>${body}</w:body></w:document>`,
                'word/styles.xml': docxStyles()
            },
            extra: numbering ? { 'word/numbering.xml': numbering, 'word/_rels/document.xml.rels': null } : null
        };
    }

    function exportDocx(doc) {
        const d = docxDocument(doc);
        const zip = new JSZip();
        for (const k in d.files) zip.file(k, d.files[k]);
        if (d.extra) {
            for (const k in d.extra) {
                if (d.extra[k]) zip.file(k, d.extra[k]);
            }
        }
        return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    }

    // ---------- XLSX 导出 ----------
    function xlsxContentTypes() {
        return xmlDecl() + `<Types xmlns="${CT}">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;
    }

    function xlsxRels() {
        return xmlDecl() + `<Relationships xmlns="${REL}">
  <Relationship Id="rId1" Type="${OFFICE_REL}/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
    }

    function xlsxWorkbookRels(sheetCount) {
        let rels = xmlDecl() + `<Relationships xmlns="${REL}">`;
        for (let i = 1; i <= sheetCount; i++) {
            rels += `<Relationship Id="rId${i}" Type="${OFFICE_REL}/worksheet" Target="worksheets/sheet${i}.xml"/>`;
        }
        rels += `<Relationship Id="rId${sheetCount + 1}" Type="${OFFICE_REL}/sharedStrings" Target="sharedStrings.xml"/>`;
        rels += `<Relationship Id="rId${sheetCount + 2}" Type="${OFFICE_REL}/styles" Target="styles.xml"/>`;
        return rels + '</Relationships>';
    }

    function xlsxWorkbook(sheets) {
        let xml = xmlDecl() + `<workbook xmlns="${S}" xmlns:r="${R}"><sheets>`;
        sheets.forEach((s, i) => {
            xml += `<sheet name="${escapeXml(s.name || 'Sheet' + (i + 1))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`;
        });
        return xml + '</sheets></workbook>';
    }

    // 有限样式集：0 默认, 1 加粗, 2 背景(浅黄), 3 加粗+背景, 4 文字色(红), 5 居中, 6 加粗+居中
    function xlsxStyles() {
        function xf(open, close) {
            let s = '';
            if (open.bold) s += '<font><b/><sz val="11"/><name val="Calibri"/></font>';
            else s += '<font><sz val="11"/><name val="Calibri"/></font>';
            if (open.bg) s += `<fill><patternFill patternType="solid"><fgColor rgb="FF${open.bg.replace('#', '')}"/><bgColor indexed="64"/></patternFill></fill>`;
            else s += '<fill><patternFill patternType="none"/></fill>';
            if (open.color) s += `<font><sz val="11"/><color rgb="FF${String(open.color).replace('#', '')}"/><name val="Calibri"/></font>`;
            let align = '';
            if (open.align === 'center') align = '<alignment horizontal="center"/>';
            if (open.align === 'right') align = '<alignment horizontal="right"/>';
            if (align === '') align = '<alignment/>';
            return `<xf numFmtId="0" fontId="0" fillId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">${align}</xf>`;
        }
        const defs = [
            {}, { bold: true }, { bg: '#FFF2CC' }, { bold: true, bg: '#FFF2CC' },
            { color: '#CC0000' }, { align: 'center' }, { bold: true, align: 'center' }
        ];
        let cellXfs = '<cellXfs count="' + defs.length + '">';
        for (const d of defs) cellXfs += xf(d);
        cellXfs += '</cellXfs>';
        return xmlDecl() + `<styleSheet xmlns="${S}">
  <fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  ${cellXfs}
</styleSheet>`;
    }

    function cellRef(col, row) { // col:1-based number, row:1-based
        let c = col;
        let s = '';
        while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); }
        return s + row;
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

    function xlsxWorksheet(sheet, shared) {
        const cells = sheet.cells || {}; // key "A1" -> { v, style }
        const rows = {};
        for (const ref in cells) {
            const c = cells[ref];
            const rowIdx = parseInt(ref.replace(/[A-Z]/g, ''), 10);
            if (!rows[rowIdx]) rows[rowIdx] = {};
            rows[rowIdx][ref] = c;
        }
        let xml = xmlDecl() + `<worksheet xmlns="${S}"><sheetData>`;
        const maxRow = Object.keys(rows).length ? Math.max.apply(null, Object.keys(rows).map(Number)) : 1;
        for (let r = 1; r <= Math.min(maxRow, 5000); r++) {
            const rowCells = rows[r];
            if (!rowCells) continue;
            let rowXml = '';
            let maxCol = 0;
            for (const ref in rowCells) maxCol = Math.max(maxCol, colFromRef(ref));
            for (let col = 1; col <= maxCol; col++) {
                const ref = cellRef(col, r);
                const c = rowCells[ref];
                if (!c) continue;
                const isNum = (typeof c.v === 'number');
                let cellXml = `<c r="${ref}"`;
                if (!isNum) cellXml += ' t="s"';
                if (c.style) cellXml += ` s="${c.style}"`;
                cellXml += '>';
                if (isNum) cellXml += `<v>${c.v}</v>`;
                else {
                    const si = shared.indexOf(String(c.v));
                    cellXml += `<v>${si === -1 ? shared.push(String(c.v)) - 1 : si}</v>`;
                }
                cellXml += '</c>';
                rowXml += cellXml;
            }
            xml += `<row r="${r}">${rowXml}</row>`;
        }
        return xml + '</sheetData></worksheet>';
    }

    function xlsxSharedStrings(shared) {
        let xml = xmlDecl() + `<sst xmlns="${S}" count="${shared.length}" uniqueCount="${shared.length}">`;
        for (const s of shared) xml += `<si><t xml:space="preserve">${escapeXml(s)}</t></si>`;
        return xml + '</sst>';
    }

    function exportXlsx(workbook) {
        const sheets = (workbook && workbook.sheets) || [];
        const shared = [];
        const zip = new JSZip();
        zip.file('[Content_Types].xml', xlsxContentTypes());
        zip.file('_rels/.rels', xlsxRels());
        zip.file('xl/workbook.xml', xlsxWorkbook(sheets));
        zip.file('xl/_rels/workbook.xml.rels', xlsxWorkbookRels(sheets.length));
        zip.file('xl/styles.xml', xlsxStyles());
        sheets.forEach((s, i) => {
            zip.file(`xl/worksheets/sheet${i + 1}.xml`, xlsxWorksheet(s, shared));
        });
        zip.file('xl/sharedStrings.xml', xlsxSharedStrings(shared));
        return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }

    // ---------- PPTX 导出 ----------
    function pptxContentTypes(slideCount) {
        let xml = xmlDecl() + `<Types xmlns="${CT}">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>`;
        for (let i = 1; i <= slideCount; i++) {
            xml += `<Override PartName="/ppt/slides/slide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`;
        }
        return xml + '</Types>';
    }

    function pptxRels() {
        return xmlDecl() + `<Relationships xmlns="${REL}">
  <Relationship Id="rId1" Type="${OFFICE_REL}/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;
    }

    function pptxPresentationRels(slideCount) {
        let xml = xmlDecl() + `<Relationships xmlns="${REL}">
  <Relationship Id="rId1" Type="${OFFICE_REL}/slideLayout" Target="slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="${OFFICE_REL}/theme" Target="theme/theme1.xml"/>`;
        for (let i = 1; i <= slideCount; i++) {
            xml += `<Relationship Id="rId${i + 2}" Type="${OFFICE_REL}/slide" Target="slides/slide${i}.xml"/>`;
        }
        return xml + '</Relationships>';
    }

    function pptxPresentation(slideCount) {
        let xml = xmlDecl() + `<p:presentation xmlns:p="${P}" xmlns:a="${A}" xmlns:r="${RPR}">
  <p:sldIdLst>`;
        for (let i = 1; i <= slideCount; i++) {
            xml += `<p:sldId id="${255 + i}" r:id="rId${i + 2}"/>`;
        }
        xml += `</p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;
        return xmlDecl() + xml.replace('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', '');
    }

    function pptxTheme() {
        return xmlDecl() + `<a:theme xmlns:a="${A}" name="RynoOS">
  <a:themeElements>
    <a:clrScheme name="RynoOS">
      <a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1>
      <a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="1F1F1F"/></a:dk2>
      <a:lt2><a:srgbClr val="F2F2F2"/></a:lt2>
      <a:accent1><a:srgbClr val="5B8DEF"/></a:accent1>
      <a:accent2><a:srgbClr val="E5735A"/></a:accent2>
      <a:accent3><a:srgbClr val="4CAF7D"/></a:accent3>
      <a:accent4><a:srgbClr val="F4B740"/></a:accent4>
      <a:accent5><a:srgbClr val="8E6FD8"/></a:accent5>
      <a:accent6><a:srgbClr val="42A5C9"/></a:accent6>
      <a:hlink><a:srgbClr val="2A7DE1"/></a:hlink>
      <a:folHlink><a:srgbClr val="2A7DE1"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="RynoOS">
      <a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="RynoOS">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="6350" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
      </a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;
    }

    function pptxSlideLayout() {
        return xmlDecl() + `<p:sldLayout xmlns:p="${P}" xmlns:a="${A}" type="blank" preserve="1">
  <p:cSld name="Blank"><p:spTree>
    <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
    <p:grpSpPr/>
  </p:spTree></p:cSld>
  <p:clrMapOvr><a:overrideClrMapping bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/></p:clrMapOvr>
</p:sldLayout>`;
    }

    function pptxSlideRels() {
        return xmlDecl() + `<Relationships xmlns="${REL}">
  <Relationship Id="rId1" Type="${OFFICE_REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`;
    }

    /**
     * slide: { background, shapes: [{ x,y,w,h(0-1000 比例), text, fontSize, bold, color, align }] }
     */
    function pptxSlide(slide, index) {
        const shapes = slide.shapes || [];
        let spTree = '';
        let phId = 1;
        for (const sh of shapes) {
            const emuX = Math.round((sh.x || 100) / 1000 * 12192000);
            const emuY = Math.round((sh.y || 100) / 1000 * 6858000);
            const emuW = Math.round((sh.w || 400) / 1000 * 12192000);
            const emuH = Math.round((sh.h || 200) / 1000 * 6858000);
            const fs = sh.fontSize || 18;
            const bold = sh.bold ? '<a:b/>' : '';
            const color = sh.color ? `<a:solidFill><a:srgbClr val="${String(sh.color).replace('#', '')}"/></a:solidFill>` : '';
            const algn = sh.align ? `<a:algn>${sh.align}</a:algn>` : '';
            spTree += `<p:sp>
  <p:nvSpPr>
    <p:cNvPr id="${phId}" name="Text ${phId}"/>
    <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
    <p:nvPr><p:ph type="obj"/></p:nvPr>
  </p:nvSpPr>
  <p:spPr><a:xfrm><a:off x="${emuX}" y="${emuY}"/><a:ext cx="${emuW}" cy="${emuH}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
  <p:txBody><a:bodyPr/><a:lstStyle/>
    <a:p>${algn}<a:r><a:rPr lang="zh-CN" sz="${fs * 100}"${bold ? ' b="1"' : ''}>${color}</a:rPr><a:t>${escapeXml(sh.text || '')}</a:t></a:r></a:p>
  </p:txBody>
</p:sp>`;
            phId++;
        }
        const bg = slide.background
            ? `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${String(slide.background).replace('#', '')}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>`
            : '';
        return xmlDecl() + `<p:sld xmlns:p="${P}" xmlns:a="${A}" xmlns:r="${RPR}">
  <p:cSld name="Slide ${index}">${bg}<p:spTree>
    <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
    <p:grpSpPr/>
    ${spTree}
  </p:spTree></p:cSld>
  <p:clrMapOvr><a:overrideClrMapping bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/></p:clrMapOvr>
</p:sld>`;
    }

    function exportPptx(deck) {
        const slides = (deck && deck.slides) || [];
        const zip = new JSZip();
        zip.file('[Content_Types].xml', pptxContentTypes(slides.length));
        zip.file('_rels/.rels', pptxRels());
        zip.file('ppt/presentation.xml', pptxPresentation(slides.length));
        zip.file('ppt/_rels/presentation.xml.rels', pptxPresentationRels(slides.length));
        zip.file('ppt/theme/theme1.xml', pptxTheme());
        zip.file('ppt/slideLayouts/slideLayout1.xml', pptxSlideLayout());
        slides.forEach((s, i) => {
            zip.file(`ppt/slides/slide${i + 1}.xml`, pptxSlide(s, i + 1));
            zip.file(`ppt/slides/_rels/slide${i + 1}.xml.rels`, pptxSlideRels());
        });
        return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
    }

    // ---------- 导入 ----------
    function parseXml(text) {
        const parser = new DOMParser();
        return parser.parseFromString(text, 'application/xml');
    }

    function textContent(el) {
        return el ? (el.textContent || '') : '';
    }

    /** 解析 .docx：返回 { paragraphs } */
    function parseDocx(buf) {
        return JSZip.loadAsync(buf).then(function (zip) {
            return zip.file('word/document.xml').async('string').then(function (xml) {
                const doc = parseXml(xml);
                const paragraphs = [];
                const ns = doc.getElementsByTagName('w:body')[0];
                if (!ns) return { paragraphs };
                const ps = doc.getElementsByTagName('w:p');
                for (let i = 0; i < ps.length; i++) {
                    const p = ps[i];
                    const runs = [];
                    const rs = p.getElementsByTagName('w:r');
                    let text = '';
                    for (let j = 0; j < rs.length; j++) {
                        const r = rs[j];
                        const tEl = r.getElementsByTagName('w:t')[0];
                        const txt = tEl ? tEl.textContent || '' : '';
                        if (txt) {
                            const rPr = r.getElementsByTagName('w:rPr')[0];
                            const run = { text: txt };
                            if (rPr) {
                                run.bold = !!rPr.getElementsByTagName('w:b')[0] && !rPr.getElementsByTagName('w:b')[0].getAttribute('w:val');
                                run.italic = !!rPr.getElementsByTagName('w:i')[0];
                                run.underline = !!rPr.getElementsByTagName('w:u')[0];
                                run.strike = !!rPr.getElementsByTagName('w:strike')[0];
                                const sz = rPr.getElementsByTagName('w:sz')[0];
                                if (sz) run.size = parseInt(sz.getAttribute('w:val'), 10) / 2;
                                const col = rPr.getElementsByTagName('w:color')[0];
                                if (col) run.color = '#' + col.getAttribute('w:val');
                            }
                            runs.push(run);
                            text += txt;
                        }
                    }
                    const pPr = p.getElementsByTagName('w:pPr')[0];
                    let align = 'left', indent = 0;
                    if (pPr) {
                        const jc = pPr.getElementsByTagName('w:jc')[0];
                        if (jc) {
                            const v = jc.getAttribute('w:val');
                            if (v === 'center') align = 'center';
                            else if (v === 'right') align = 'right';
                            else if (v === 'both') align = 'justify';
                        }
                        const ind = pPr.getElementsByTagName('w:ind')[0];
                        if (ind && ind.getAttribute('w:left')) indent = Math.round(parseInt(ind.getAttribute('w:left'), 10) / 720);
                    }
                    if (!runs.length && !text) { runs.push({ text: '' }); }
                    paragraphs.push({ runs, text, align, indent, empty: !text });
                }
                return { paragraphs };
            });
        });
    }

    /** 解析 .xlsx：返回 { sheets: [{ name, cells }] } */
    function parseXlsx(buf) {
        return JSZip.loadAsync(buf).then(function (zip) {
            let shared = [];
            const readShared = zip.file('xl/sharedStrings.xml')
                ? zip.file('xl/sharedStrings.xml').async('string').then(function (xml) {
                    const doc = parseXml(xml);
                    const sis = doc.getElementsByTagName('si');
                    shared = [];
                    for (let i = 0; i < sis.length; i++) shared.push(sis[i].textContent || '');
                }) : Promise.resolve();
            return readShared.then(function () {
                const wbXml = zip.file('xl/workbook.xml').async('string').then(function (xml) {
                    const doc = parseXml(xml);
                    const names = [];
                    const sheets = doc.getElementsByTagName('sheet');
                    for (let i = 0; i < sheets.length; i++) names.push(sheets[i].getAttribute('name') || ('Sheet' + (i + 1)));
                    return names;
                });
                return wbXml.then(function (names) {
                    const sheets = names.map(function (name, idx) {
                        return { name, cells: {} };
                    });
                    const tasks = names.map(function (_, idx) {
                        return zip.file(`xl/worksheets/sheet${idx + 1}.xml`).async('string').then(function (xml) {
                            const doc = parseXml(xml);
                            const rows = doc.getElementsByTagName('row');
                            for (let r = 0; r < rows.length; r++) {
                                const row = rows[r];
                                const rn = parseInt(row.getAttribute('r') || '1', 10);
                                const cs = row.getElementsByTagName('c');
                                for (let c = 0; c < cs.length; c++) {
                                    const cell = cs[c];
                                    const ref = cell.getAttribute('r');
                                    if (!ref) continue;
                                    const t = cell.getAttribute('t');
                                    const vEl = cell.getElementsByTagName('v')[0];
                                    const val = vEl ? vEl.textContent || '' : '';
                                    let value;
                                    if (t === 's') value = shared[parseInt(val, 10)];
                                    else if (t === 'b') value = val === '1';
                                    else if (val !== '' && !isNaN(Number(val))) value = Number(val);
                                    else value = val;
                                    sheets[idx].cells[ref] = { v: value, style: parseInt(cell.getAttribute('s') || '0', 10) || 0 };
                                }
                            }
                        });
                    });
                    return Promise.all(tasks).then(function () { return { sheets }; });
                });
            });
        });
    }

    /** 解析 .pptx：返回 { slides: [{ shapes }] } */
    function parsePptx(buf) {
        return JSZip.loadAsync(buf).then(function (zip) {
            const slides = [];
            const names = Object.keys(zip.files).filter(function (n) {
                return /^ppt\/slides\/slide\d+\.xml$/.test(n);
            }).sort(function (a, b) {
                return parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10);
            });
            const tasks = names.map(function (name) {
                return zip.file(name).async('string').then(function (xml) {
                    const doc = parseXml(xml);
                    const shapes = [];
                    const sps = doc.getElementsByTagName('p:sp');
                    for (let i = 0; i < sps.length; i++) {
                        const sp = sps[i];
                        const off = sp.getElementsByTagName('a:off')[0];
                        const ext = sp.getElementsByTagName('a:ext')[0];
                        const ts = sp.getElementsByTagName('a:t');
                        let text = '';
                        for (let j = 0; j < ts.length; j++) text += ts[j].textContent || '';
                        const rPr = sp.getElementsByTagName('a:rPr')[0];
                        const shape = {
                            text,
                            x: off ? Math.round(parseInt(off.getAttribute('x'), 10) / 12192000 * 1000) : 100,
                            y: off ? Math.round(parseInt(off.getAttribute('y'), 10) / 6858000 * 1000) : 100,
                            w: ext ? Math.round(parseInt(ext.getAttribute('cx'), 10) / 12192000 * 1000) : 400,
                            h: ext ? Math.round(parseInt(ext.getAttribute('cy'), 10) / 6858000 * 1000) : 200,
                            fontSize: rPr ? parseInt(rPr.getAttribute('sz'), 10) / 100 : 18,
                            bold: rPr ? rPr.getAttribute('b') === '1' : false
                        };
                        const srgb = sp.getElementsByTagName('a:srgbClr')[0];
                        if (srgb) shape.color = '#' + srgb.getAttribute('val');
                        shapes.push(shape);
                    }
                    const bgEl = doc.getElementsByTagName('p:bg')[0];
                    let background = null;
                    if (bgEl) {
                        const srgb = bgEl.getElementsByTagName('a:srgbClr')[0];
                        if (srgb) background = '#' + srgb.getAttribute('val');
                    }
                    slides.push({ shapes, background });
                });
            });
            return Promise.all(tasks).then(function () { return { slides }; });
        });
    }

    // ---------- 下载辅助 ----------
    function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 500);
    }

    window.OfficeFormat = {
        escapeXml,
        exportDocx,
        exportXlsx,
        exportPptx,
        parseDocx,
        parseXlsx,
        parsePptx,
        downloadBlob,
        colFromRef,
        cellRef
    };
})();
