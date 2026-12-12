/* Office files on the device (Dec 12): Word via mammoth (BSD-2), zip via fflate (MIT), our own Excel reader/writer and Word writer.
   TB.doc.pdf(blocks, style) lays out simple rich text as a PDF with pdf-lib; TB.doc.docx(blocks) writes a real .docx. */
(function(){
var add = TB.add.bind(TB);
function fl(h){ return h.loadScript('/a/v/fflate.js').then(function(){ return window.fflate; }); }
function pdfLib(h){ return h.loadScript('/a/v/pdf-lib.min.js').then(function(){ return window.PDFLib; }); }
var enc = function(s){ return new TextEncoder().encode(s); }, dec = function(u){ return new TextDecoder().decode(u); };
function xe(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

/* ---------- blocks: [{t:'h', lv, runs} | {t:'p', runs, li:{n|null, d}} | {t:'img', bytes, mime, w, h} | {t:'table', rows:[[runs]]} | {t:'hr'}]; runs: [{s, b, i, u, a}] ---------- */
function fromHtml(html){
  var doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html'), out = [];
  function runs(node, st){ var r = []; node.childNodes.forEach(function(n){
    if (n.nodeType === 3) { var s = n.textContent.replace(/\s+/g, ' '); if (s) r.push({s: s, b: st.b, i: st.i, u: st.u, a: st.a}); return; }
    if (n.nodeType !== 1) return; var tg = n.tagName;
    if (tg === 'BR') { r.push({s: '\n'}); return; }
    if (tg === 'IMG') return;
    r = r.concat(runs(n, {b: st.b || tg === 'STRONG' || tg === 'B', i: st.i || tg === 'EM' || tg === 'I', u: st.u || tg === 'U', a: st.a || (tg === 'A' ? n.getAttribute('href') : null)})); }); return r; }
  function imgs(n){ n.querySelectorAll && n.querySelectorAll('img').forEach(function(im){ var m = /^data:(image\/(png|jpe?g));base64,(.*)$/.exec(im.getAttribute('src') || ''); if (m) out.push({t: 'img', mime: m[1], bytes: Uint8Array.from(atob(m[3]), function(c){ return c.charCodeAt(0); })}); }); }
  function walk(n, depth){ n.childNodes.forEach(function(c){
    if (c.nodeType === 3) { if (c.textContent.trim()) out.push({t: 'p', runs: [{s: c.textContent.trim()}]}); return; }
    if (c.nodeType !== 1) return; var tg = c.tagName;
    if (/^H[1-6]$/.test(tg)) { out.push({t: 'h', lv: +tg[1], runs: runs(c, {})}); return; }
    if (tg === 'P' || tg === 'BLOCKQUOTE' || tg === 'PRE') { var r = runs(c, {}); if (r.length) out.push({t: 'p', runs: r}); imgs(c); return; }
    if (tg === 'UL' || tg === 'OL') { var k = 0; c.childNodes.forEach(function(li){ if (li.tagName !== 'LI') return; k++; var own = li.cloneNode(true); own.querySelectorAll('ul,ol').forEach(function(x){ x.remove(); }); out.push({t: 'p', runs: runs(own, {}), li: {n: tg === 'OL' ? k : null, d: depth}}); li.querySelectorAll(':scope > ul, :scope > ol').forEach(function(sub){ var w = document.createElement('div'); w.appendChild(sub.cloneNode(true)); walk(w, depth + 1); }); }); return; }
    if (tg === 'TABLE') { var rows = []; c.querySelectorAll('tr').forEach(function(tr){ rows.push(Array.from(tr.children).map(function(td){ return runs(td, {}); })); }); if (rows.length) out.push({t: 'table', rows: rows}); return; }
    if (tg === 'HR') { out.push({t: 'hr'}); return; }
    if (tg === 'IMG') { var w0 = document.createElement('div'); w0.appendChild(c.cloneNode()); imgs(w0); return; }
    walk(c, depth);
  }); }
  walk(doc.body.firstChild, 0);
  return out;
}

/* Standard PDF fonts only cover Western European letters; swap common look-alikes and drop the rest. */
var SWAP = {'‘': "'", '’': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...', '•': '-', ' ': ' ', '−': '-', '→': '->', '✓': 'v', '✔': 'v'};
function safe(s){ return String(s).replace(/[‘’“”–—…• −→✓✔]/g, function(c){ return SWAP[c]; }).replace(/[^\x09\x0a\x20-\x7e¡-ÿ€ŒœŠšŸŽžƒˆ˜†‡‰‹›™]/g, function(c){ var n = c.normalize('NFD').replace(/[̀-ͯ]/g, ''); return /^[\x20-\x7e]+$/.test(n) ? n : ''; }); }

async function toPdf(blocks, h, st){
  st = st || {};
  var L = await pdfLib(h), d = await L.PDFDocument.create(), F = {r: await d.embedFont(L.StandardFonts[st.serif ? 'TimesRoman' : 'Helvetica']), b: await d.embedFont(L.StandardFonts[st.serif ? 'TimesRomanBold' : 'HelveticaBold']), i: await d.embedFont(L.StandardFonts[st.serif ? 'TimesRomanItalic' : 'HelveticaOblique']), bi: await d.embedFont(L.StandardFonts[st.serif ? 'TimesRomanBoldItalic' : 'HelveticaBoldOblique'])};
  var W = st.a4 ? 595.28 : 612, H = st.a4 ? 841.89 : 792, M = st.margin || 60, base = st.size || 11, acc = st.accent ? L.rgb.apply(null, st.accent) : L.rgb(0, 0, 0), ink = L.rgb(.1, .1, .12), page, y, dropped = 0;
  if (st.title) d.setTitle(st.title); d.setCreator('Toolbox (theboonebros.com/tools)');
  function np(){ page = d.addPage([W, H]); y = H - M; }
  np();
  function need(hh){ if (y - hh < M) np(); }
  function font(r){ return r.b && r.i ? F.bi : r.b ? F.b : r.i ? F.i : F.r; }
  /* break runs into lines that fit width; returns [{parts:[{s,f,u,a,w}], w}] */
  function lines(rs, size, width, forceB){
    var out = [], cur = [], cw = 0;
    function push(){ out.push({parts: cur, w: cw}); cur = []; cw = 0; }
    rs.forEach(function(r){
      var s = safe(r.s); if (s.length !== String(r.s).replace(/\n/g, '').length && r.s !== '\n') dropped++;
      var f = font({b: r.b || forceB, i: r.i});
      s.split(/(\n)/).forEach(function(seg){
        if (seg === '\n') { push(); return; }
        seg.split(/(\s+)/).forEach(function(wd){ if (!wd) return; var ww = f.widthOfTextAtSize(wd, size);
          if (/^\s+$/.test(wd)) { if (!cur.length) return; cur.push({s: ' ', f: f, u: r.u, a: r.a, w: f.widthOfTextAtSize(' ', size)}); cw += f.widthOfTextAtSize(' ', size); return; }
          while (ww > width) { var k = wd.length; while (k > 1 && f.widthOfTextAtSize(wd.slice(0, k), size) > width) k--; if (cw) push(); cur.push({s: wd.slice(0, k), f: f, u: r.u, a: r.a, w: f.widthOfTextAtSize(wd.slice(0, k), size)}); cw = cur[0].w; push(); wd = wd.slice(k); ww = f.widthOfTextAtSize(wd, size); }
          if (cw + ww > width && cur.length) { while (cur.length && cur[cur.length - 1].s === ' ') { cw -= cur.pop().w; } push(); }
          cur.push({s: wd, f: f, u: r.u, a: r.a, w: ww}); cw += ww; });
      });
    });
    if (cur.length) push();
    return out;
  }
  function drawLines(ls, x, size, lead, color){
    ls.forEach(function(l){ need(lead); y -= lead; var xx = x; l.parts.forEach(function(p){ if (p.s) page.drawText(p.s, {x: xx, y: y + lead * .22, size: size, font: p.f, color: p.a ? L.rgb(.1, .3, .75) : color || ink}); if (p.u || p.a) page.drawLine({start: {x: xx, y: y + lead * .22 - 1.5}, end: {x: xx + p.w, y: y + lead * .22 - 1.5}, thickness: .6, color: p.a ? L.rgb(.1, .3, .75) : color || ink}); xx += p.w; }); });
  }
  for (var bi = 0; bi < blocks.length; bi++) {
    var b = blocks[bi], cw = W - 2 * M;
    if (b.t === 'h') { var sz = [0, base * 2, base * 1.55, base * 1.3, base * 1.15, base * 1.05, base][b.lv] || base, ls = lines(b.runs, sz, cw, true); need(sz * 1.3 * Math.min(ls.length, 2) + base * 3); y -= bi ? sz * .7 : 0; drawLines(ls, M, sz, sz * 1.3, b.lv <= 2 ? acc : ink); if (st.rule && b.lv === 2) { y -= 3; page.drawLine({start: {x: M, y: y}, end: {x: W - M, y: y}, thickness: .8, color: acc}); } y -= sz * .35; continue; }
    if (b.t === 'p') { var ind = b.li ? 16 + b.li.d * 16 : 0, ls2 = lines(b.runs, base, cw - ind), lead = base * (st.lead || 1.45);
      if (b.li) { need(lead); var mk = b.li.n ? b.li.n + '.' : (b.li.d % 2 ? '-' : '•'), mf = F.r; page.drawText(mk, {x: M + ind - (b.li.n ? mf.widthOfTextAtSize(mk, base) + 5 : 10), y: y - lead + lead * .22, size: base, font: mf, color: ink}); }
      drawLines(ls2, M + ind, base, lead); y -= b.li ? base * .15 : base * (st.gap == null ? .6 : st.gap); continue; }
    if (b.t === 'sp') { y -= base * .55; continue; }
    if (b.t === 'hr') { need(14); y -= 8; page.drawLine({start: {x: M, y: y}, end: {x: W - M, y: y}, thickness: .6, color: L.rgb(.7, .7, .7)}); y -= 8; continue; }
    if (b.t === 'img') { try { var im = /png/.test(b.mime) ? await d.embedPng(b.bytes) : await d.embedJpg(b.bytes), f2 = Math.min(.75, cw / im.width, (H - 2 * M) * .45 / im.height), iw = im.width * f2, ih = im.height * f2; need(ih + 8); y -= ih + 4; page.drawImage(im, {x: M, y: y, width: iw, height: ih}); y -= 8; } catch(e){ dropped++; } continue; }
    if (b.t === 'table') { var nc = Math.max.apply(null, b.rows.map(function(r){ return r.length; })), colw = cw / nc, ts = base * .9, tl = ts * 1.35;
      b.rows.forEach(function(r, ri){ var cells = r.map(function(c){ return lines(c, ts, colw - 8, ri === 0 && b.head !== false); }), hh = Math.max.apply(null, cells.map(function(c){ return c.length; }).concat([1])) * tl + 6; need(hh); var top = y;
        cells.forEach(function(c, ci){ var sy = y; y = top - 3; drawLines(c, M + ci * colw + 4, ts, tl); y = sy; page.drawRectangle({x: M + ci * colw, y: top - hh, width: colw, height: hh, borderColor: L.rgb(.75, .75, .75), borderWidth: .5}); });
        y = top - hh; }); y -= base * .8; continue; }
  }
  return {bytes: await d.save(), pages: d.getPageCount(), dropped: dropped};
}

/* ---------- .docx writer ---------- */
function runXml(r){ var s = String(r.s); if (s === '\n') return '<w:r><w:br/></w:r>'; var pr = (r.b ? '<w:b/>' : '') + (r.i ? '<w:i/>' : '') + (r.u ? '<w:u w:val="single"/>' : ''); return '<w:r>' + (pr ? '<w:rPr>' + pr + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + xe(s) + '</w:t></w:r>'; }
async function toDocx(blocks, h, st){
  st = st || {}; var F = await fl(h), body = '', font = xe(st.font || 'Calibri');
  blocks.forEach(function(b){
    if (b.t === 'h') body += '<w:p><w:pPr><w:pStyle w:val="Heading' + Math.min(b.lv, 3) + '"/></w:pPr>' + b.runs.map(runXml).join('') + '</w:p>';
    else if (b.t === 'p') body += '<w:p>' + (b.li ? '<w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="' + Math.min(b.li.d, 2) + '"/><w:numId w:val="' + (b.li.n ? 2 : 1) + '"/></w:numPr></w:pPr>' : '') + b.runs.map(runXml).join('') + '</w:p>';
    else if (b.t === 'hr') body += '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="AAAAAA"/></w:pBdr></w:pPr></w:p>';
    else if (b.t === 'table') { var nc = Math.max.apply(null, b.rows.map(function(r){ return r.length; })); body += '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function(s){ return '<w:' + s + ' w:val="single" w:sz="4" w:color="BBBBBB"/>'; }).join('') + '</w:tblBorders></w:tblPr><w:tblGrid>' + Array(nc + 1).join('<w:gridCol/>') + '</w:tblGrid>' + b.rows.map(function(r, ri){ var cs = r.slice(); while (cs.length < nc) cs.push([]); return '<w:tr>' + cs.map(function(c){ return '<w:tc><w:p>' + c.map(function(x){ return runXml(ri === 0 ? Object.assign({}, x, {b: true}) : x); }).join('') + '</w:p></w:tc>'; }).join('') + '</w:tr>'; }).join('') + '</w:tbl><w:p/>'; }
  });
  var pg = st.a4 ? '<w:pgSz w:w="11906" w:h="16838"/>' : '<w:pgSz w:w="12240" w:h="15840"/>';
  var docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>' + body + '<w:sectPr>' + pg + '<w:pgMar w:top="1200" w:right="1200" w:bottom="1200" w:left="1200" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
  var hs = function(id, name, sz, col){ return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="' + (+id.slice(-1) - 1) + '"/></w:pPr><w:rPr><w:b/><w:color w:val="' + col + '"/><w:sz w:val="' + sz + '"/></w:rPr></w:style>'; };
  var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + font + '" w:hAnsi="' + font + '" w:eastAsia="' + font + '" w:cs="' + font + '"/><w:sz w:val="' + (st.size || 22) + '"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' + hs('Heading1', 'heading 1', 36, st.color || '1F3864') + hs('Heading2', 'heading 2', 28, st.color || '1F3864') + hs('Heading3', 'heading 3', 24, '333333') + '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="40"/><w:ind w:left="720"/><w:contextualSpacing/></w:pPr></w:style><w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:tblPr><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
  var lvl = function(i, fmt, txt){ return '<w:lvl w:ilvl="' + i + '"><w:start w:val="1"/><w:numFmt w:val="' + fmt + '"/><w:lvlText w:val="' + txt + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + (720 + 360 * i) + '" w:hanging="360"/></w:pPr></w:lvl>'; };
  var numbering = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0">' + lvl(0, 'bullet', '•') + lvl(1, 'bullet', '◦') + lvl(2, 'bullet', '▪') + '</w:abstractNum><w:abstractNum w:abstractNumId="1">' + lvl(0, 'decimal', '%1.') + lvl(1, 'lowerLetter', '%2.') + lvl(2, 'lowerRoman', '%3.') + '</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>';
  var files = {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>',
    'word/_rels/document.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>',
    'docProps/core.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + xe(st.title || '') + '</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().slice(0, 19) + 'Z</dcterms:created></cp:coreProperties>',
    'word/document.xml': docXml, 'word/styles.xml': styles, 'word/numbering.xml': numbering};
  var z = {}; Object.keys(files).forEach(function(k){ z[k] = enc(files[k]); });
  return new Blob([F.zipSync(z, {level: 6})], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
/* simple markdown-ish text: # headings, - bullets, 1. numbers, **bold**, *italic*, blank line = new paragraph, | tables | */
function inline(s){ var out = [], re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g, last = 0, m; while ((m = re.exec(s))) { if (m.index > last) out.push({s: s.slice(last, m.index)}); var t = m[0]; out.push(t[1] === '*' ? {s: t.slice(2, -2), b: true} : {s: t.slice(1, -1), i: true}); last = re.lastIndex; } if (last < s.length) out.push({s: s.slice(last)}); return out.length ? out : [{s: ''}]; }
function fromText(txt){
  var out = [], para = [], lines = String(txt).replace(/\r/g, '').split('\n'), tbl = null;
  function flush(){ if (para.length) { out.push({t: 'p', runs: inline(para.join(' '))}); para = []; } if (tbl) { out.push({t: 'table', rows: tbl}); tbl = null; } }
  lines.forEach(function(l){
    var m;
    if (/^\s*\|.*\|\s*$/.test(l)) { if (para.length) { out.push({t: 'p', runs: inline(para.join(' '))}); para = []; } if (/^\s*\|[\s:|-]+\|\s*$/.test(l)) return; tbl = tbl || []; tbl.push(l.trim().slice(1, -1).split('|').map(function(c){ return inline(c.trim()); })); return; }
    if (tbl) { out.push({t: 'table', rows: tbl}); tbl = null; }
    if (!l.trim()) { flush(); return; }
    if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { flush(); out.push({t: 'h', lv: m[1].length, runs: inline(m[2])}); return; }
    if ((m = /^(\s*)[-*•]\s+(.*)$/.exec(l))) { flush(); out.push({t: 'p', runs: inline(m[2]), li: {n: null, d: Math.min(2, Math.floor(m[1].length / 2))}}); return; }
    if ((m = /^(\s*)(\d+)[.)]\s+(.*)$/.exec(l))) { flush(); out.push({t: 'p', runs: inline(m[3]), li: {n: +m[2], d: Math.min(2, Math.floor(m[1].length / 2))}}); return; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { flush(); out.push({t: 'hr'}); return; }
    para.push(l.trim());
  });
  flush();
  return out;
}
TB.doc = {pdf: toPdf, docx: toDocx, fromHtml: fromHtml, fromText: fromText, safe: safe};

function mammoth(h){ return h.loadScript('/a/v/mammoth.js').then(function(){ return window.mammoth; }); }
async function readWord(f, h){
  if (!/\.docx$/i.test(f.name) && !/officedocument\.wordprocessingml/.test(f.type)) throw new Error(/\.doc$/i.test(f.name) ? 'That is an old .doc file. Open it in Word, Pages or Google Docs and save it as .docx, then try again.' : 'Pick a Word document (.docx).');
  var m = await mammoth(h), buf = await h.readBuf(f);
  try { return {m: m, buf: buf, r: await m.convertToHtml({arrayBuffer: buf}, {styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Subtitle'] => h2:fresh"]})}; } catch(e){ throw new Error('Couldn\'t read ' + f.name + '. Is it a Word document?'); }
}
var DOCX = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

add({id: 'word-to-pdf', name: 'Word to PDF', cat: 'pdf', ic: '📘', aud: 'sw', kw: 'word to pdf docx to pdf convert word document to pdf on phone free',
  desc: 'Turn a Word document (.docx) into a PDF with its headings, bold and italic text, lists, tables and pictures.', type: 'file', accept: DOCX, pick: 'Pick a Word file (.docx)',
  opts: [{k: 'p', t: 'seg', l: 'Paper', d: 'letter', ch: [['letter', 'Letter'], ['a4', 'A4']]}, {k: 'f', t: 'seg', l: 'Font', d: 'sans', ch: [['sans', 'Clean (Helvetica)'], ['serif', 'Classic (Times)']]}],
  run: async function(files, o, ui, h){
    var w = await readWord(files[0], h), blocks = fromHtml(w.r.value);
    if (!blocks.length) throw new Error('That document looks empty.');
    var r = await toPdf(blocks, h, {a4: o.p === 'a4', serif: o.f === 'serif', title: h.base(files[0].name), rule: false});
    ui.out(new Blob([r.bytes], {type: 'application/pdf'}), h.base(files[0].name) + '.pdf', {info: r.pages + (r.pages === 1 ? ' page' : ' pages'), open: true});
    return 'Done. Layout is simplified: fonts, colours, columns, headers and footers are not copied.' + (r.dropped ? ' Some symbols or non-Latin letters could not be shown in the PDF\'s font and were left out.' : '');
  }});

add({id: 'word-to-text', name: 'Word to text', cat: 'text', ic: '📄', aud: 'sw', kw: 'docx to text open word document on phone read docx without word extract text from word file',
  desc: 'Open a Word document (.docx) without Word: read it, copy its text, or save it as plain text or a web page.', type: 'file', accept: DOCX, pick: 'Pick a Word file (.docx)',
  run: async function(files, o, ui, h){
    var w = await readWord(files[0], h), raw = (await w.m.extractRawText({arrayBuffer: w.buf})).value.replace(/\n{3,}/g, '\n\n').trim(), words = (raw.match(/\S+/g) || []).length;
    var view = h.el('div', {class: 'doc-view', style: 'max-height:60vh;overflow:auto;padding:14px;border-radius:10px;background:var(--card,#fff);box-shadow:inset 0 0 0 1px var(--line);line-height:1.55'});
    var safeHtml = new DOMParser().parseFromString(w.r.value, 'text/html').body; safeHtml.querySelectorAll('script,iframe,object,embed').forEach(function(x){ x.remove(); }); safeHtml.querySelectorAll('*').forEach(function(x){ Array.from(x.attributes).forEach(function(a){ if (/^on/i.test(a.name) || (a.name === 'href' && /^\s*javascript:/i.test(a.value))) x.removeAttribute(a.name); }); if (x.tagName === 'IMG') x.style.maxWidth = '100%'; if (x.tagName === 'A') { x.target = '_blank'; x.rel = 'noopener nofollow'; } });
    view.append.apply(view, Array.from(safeHtml.childNodes));
    ui.node(h.el('div', {class: 'oc'}, view, h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy text', onclick: function(){ h.copy(raw); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Save .txt', onclick: function(){ h.save(new Blob([raw], {type: 'text/plain'}), h.base(files[0].name) + '.txt'); }}),
      h.el('button', {class: 'btn g', type: 'button', text: 'Save web page', onclick: function(){ h.save(new Blob(['<!doctype html><meta charset="utf-8"><title>' + xe(h.base(files[0].name)) + '</title><body style="font:16px/1.6 system-ui;max-width:720px;margin:2em auto;padding:0 1em">' + safeHtml.ownerDocument.body.innerHTML], {type: 'text/html'}), h.base(files[0].name) + '.html'); }}))));
    return h.n(words) + ' words.';
  }});

add({id: 'text-to-word', name: 'Make a Word document', cat: 'text', ic: '📝', aud: 'sw', kw: 'create word document online free make docx on phone text to word notes to docx essay to word',
  desc: 'Type or paste your text and get a real Word file (.docx), with headings, bold, lists and tables, that opens in Word, Pages and Google Docs.', type: 'custom',
  mount: function(root, h, st){
    var saved = st.get() || {}, ta = h.el('textarea', {class: 'ta', rows: 14, 'aria-label': 'Your text', placeholder: '# My essay title\n\nWrite here. Use **bold** and *italic*.\n\n## A heading\n- a bullet point\n1. a numbered point'});
    ta.value = saved.t || '# Field trip notes\n\nWe visited the **science museum** on Friday.\n\n## What we saw\n- The planetarium show\n- A real *Apollo* capsule\n\n## To do\n1. Write the report\n2. Hand it in Monday\n\n| Group | Topic |\n| --- | --- |\n| A | Planets |\n| B | Rockets |';
    var name = h.el('input', {type: 'text', id: 'dn', value: saved.n || 'My document'}), font = saved.f || 'Calibri', paper = saved.p || 'letter';
    ta.addEventListener('input', h.debounce(function(){ st.set({t: ta.value, n: name.value, f: font, p: paper}); }, 300));
    function seg(lab, ch, v, fn){ var s = h.el('div', {class: 'seg', role: 'group', 'aria-label': lab}); ch.forEach(function(c){ var b = h.el('button', {type: 'button', 'aria-pressed': String(c[0] === v), text: c[1], onclick: function(){ s.querySelectorAll('button').forEach(function(z){ z.setAttribute('aria-pressed', String(z === b)); }); fn(c[0]); st.set({t: ta.value, n: name.value, f: font, p: paper}); }}); s.appendChild(b); }); return h.el('div', {class: 'f w'}, h.el('span', {class: 'lab', text: lab}), s); }
    async function make(kind){ var blocks = fromText(ta.value); if (!blocks.length) return h.toast('Type something first'); var nm = (name.value.trim() || 'document').replace(/[\\/:*?"<>|]+/g, ''); if (kind === 'docx') h.save(await toDocx(blocks, h, {font: font, a4: paper === 'a4', title: nm}), nm + '.docx'); else { var r = await toPdf(blocks, h, {a4: paper === 'a4', serif: font === 'Times New Roman', title: nm}); h.save(new Blob([r.bytes], {type: 'application/pdf'}), nm + '.pdf'); } }
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, h.el('div', {class: 'f w'}, h.el('label', {for: 'dn', text: 'File name'}), h.el('div', {class: 'inp'}, name)),
      seg('Font', [['Calibri', 'Calibri'], ['Times New Roman', 'Times New Roman'], ['Arial', 'Arial']], font, function(v){ font = v; }), seg('Paper', [['letter', 'Letter'], ['a4', 'A4']], paper, function(v){ paper = v; })), ta,
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save Word file', onclick: function(){ make('docx'); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Save as PDF', onclick: function(){ make('pdf'); }}))),
      h.el('p', {class: 'note', text: 'Shortcuts: # Heading, ## Smaller heading, - bullet, 1. numbered, **bold**, *italic*, a blank line starts a new paragraph, and rows like | a | b | make a table. Your text is kept on this device so you can come back to it.'}));
  }});

/* ---------- Excel: read and write .xlsx ourselves (no outside parser) ---------- */
function colN(ref){ var m = /^([A-Z]+)(\d+)$/.exec(ref), n = 0; for (var i = 0; i < m[1].length; i++) n = n * 26 + m[1].charCodeAt(i) - 64; return [n - 1, +m[2] - 1]; }
function xdoc(u){ return new DOMParser().parseFromString(dec(u), 'application/xml'); }
function byTag(d, t){ return Array.from(d.getElementsByTagName(t)); }
async function readXlsx(f, h){
  var F = await fl(h), z;
  try { z = F.unzipSync(new Uint8Array(await h.readBuf(f))); } catch(e){ throw new Error(/\.xls$/i.test(f.name) ? 'That is an old .xls file. Save it as .xlsx in Excel, Numbers or Google Sheets first.' : 'Couldn\'t open ' + f.name + '. Pick an Excel file (.xlsx).'); }
  if (!z['xl/workbook.xml']) throw new Error('That isn\'t an Excel workbook (.xlsx).');
  var wb = xdoc(z['xl/workbook.xml']), rels = {}, ss = [], dateStyle = [];
  if (z['xl/_rels/workbook.xml.rels']) byTag(xdoc(z['xl/_rels/workbook.xml.rels']), 'Relationship').forEach(function(r){ rels[r.getAttribute('Id')] = r.getAttribute('Target'); });
  if (z['xl/sharedStrings.xml']) byTag(xdoc(z['xl/sharedStrings.xml']), 'si').forEach(function(si){ ss.push(byTag(si, 't').filter(function(t){ return t.parentNode.nodeName !== 'rPh'; }).map(function(t){ return t.textContent; }).join('')); });
  if (z['xl/styles.xml']) { var sd = xdoc(z['xl/styles.xml']), custom = {}; byTag(sd, 'numFmt').forEach(function(n){ custom[n.getAttribute('numFmtId')] = n.getAttribute('formatCode'); }); var xfs = byTag(sd, 'cellXfs')[0]; if (xfs) Array.from(xfs.getElementsByTagName('xf')).forEach(function(x){ var id = +x.getAttribute('numFmtId'), c = custom[id]; dateStyle.push((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (c && /[dmyhs]/i.test(c.replace(/"[^"]*"|\[[^\]]*\]/g, '')) && !/^[#0.,%E+-]*$/.test(c)) ? (id === 18 || id === 19 || id === 20 || id === 21 || id === 45 || id === 46 || id === 47 || (c && !/[dy]/i.test(c)) ? 't' : 'd') : ''); }); }
  var date1904 = byTag(wb, 'workbookPr')[0] && byTag(wb, 'workbookPr')[0].getAttribute('date1904') === '1';
  function fmtDate(v, kind){ var ms = Math.round((v - (date1904 ? -1462 : 0) - 25569) * 864e5), dt = new Date(ms), iso = dt.toISOString(); return kind === 't' ? iso.slice(11, 16) : (v % 1 ? iso.slice(0, 10) + ' ' + iso.slice(11, 16) : iso.slice(0, 10)); }
  return byTag(wb, 'sheet').map(function(s){
    var rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), tgt = rels[rid] || '', path = tgt.charAt(0) === '/' ? tgt.slice(1) : 'xl/' + tgt.replace(/^\.\//, ''), rows = [];
    if (z[path]) byTag(xdoc(z[path]), 'c').forEach(function(c){
      var rc = colN(c.getAttribute('r')), t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], st = +(c.getAttribute('s') || 0), val = '';
      if (t === 's') val = v ? ss[+v.textContent] || '' : ''; else if (t === 'inlineStr') val = byTag(c, 't').map(function(x){ return x.textContent; }).join(''); else if (t === 'b') val = v && v.textContent === '1' ? 'TRUE' : 'FALSE'; else if (t === 'e') val = v ? v.textContent : ''; else if (v) { val = v.textContent; if (t !== 'str' && dateStyle[st] && isFinite(+val)) val = fmtDate(+val, dateStyle[st]); else if (t !== 'str' && /^-?\d+\.\d{10,}$/.test(val)) val = String(+(+val).toPrecision(12)); }
      (rows[rc[1]] = rows[rc[1]] || [])[rc[0]] = val;
    });
    var w = rows.reduce(function(a, r){ return Math.max(a, r ? r.length : 0); }, 0);
    rows = Array.from(rows, function(r){ var o = []; for (var i = 0; i < w; i++) o.push(r && r[i] != null ? r[i] : ''); return o; });
    while (rows.length && rows[rows.length - 1].every(function(x){ return x === ''; })) rows.pop();
    return {name: s.getAttribute('name'), rows: rows};
  });
}
function csvCell(x, sep){ x = String(x); return x.indexOf(sep) >= 0 || /["\n\r]/.test(x) || /^\s|\s$/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
function toCsv(rows, sep){ return rows.map(function(r){ return r.map(function(c){ return csvCell(c, sep); }).join(sep); }).join('\r\n'); }
function preview(h, rows, n){ var tb = h.table({head: rows[0] ? rows[0].map(String) : [], rows: rows.slice(1, n || 51).map(function(r){ return r.map(String); })}); return h.el('div', {class: 'scroll', style: 'max-height:50vh;overflow:auto'}, tb); }

add({id: 'excel-to-csv', name: 'Excel to CSV', cat: 'dev', ic: '📊', aud: 'sw', kw: 'excel to csv xlsx to csv open excel file on phone view xlsx without excel convert spreadsheet',
  desc: 'Open an Excel file (.xlsx) on any device: see each sheet as a table, and save it as CSV or copy it into another app.', type: 'file', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pick: 'Pick an Excel file (.xlsx)',
  opts: [{k: 's', t: 'seg', l: 'Separator', d: ',', ch: [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']]}],
  run: async function(files, o, ui, h){
    var sheets = (await readXlsx(files[0], h)).filter(function(s){ return s.rows.length; });
    if (!sheets.length) throw new Error('Every sheet in that file is empty.');
    sheets.forEach(function(s){
      var csv = toCsv(s.rows, o.s), card = h.el('div', {class: 'oc'}, h.el('div', {class: 'meta'}, h.el('span', {text: s.name}), h.el('b', {text: s.rows.length + ' rows × ' + (s.rows[0] || []).length + ' columns'})), preview(h, s.rows),
        s.rows.length > 51 ? h.el('p', {class: 'note', style: 'margin:0', text: 'Showing the first 50 rows; the saved file has all of them.'}) : null,
        h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Save CSV', onclick: function(){ h.save(new Blob(['﻿' + csv], {type: 'text/csv'}), h.base(files[0].name) + (sheets.length > 1 ? '-' + h.base(s.name) : '') + (o.s === '\t' ? '.tsv' : '.csv')); }}),
          h.el('button', {class: 'btn g', type: 'button', text: 'Copy as table', onclick: function(){ h.copy(toCsv(s.rows, '\t')); }})));
      ui.node(card);
    });
    return sheets.length + (sheets.length === 1 ? ' sheet. ' : ' sheets. ') + 'Values are shown as stored; formulas show their last saved result.';
  }});

function parseCsv(t){ t = t.replace(/^﻿/, ''); var first = t.split('\n')[0], sep = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',', rows = [[]], cur = '', q = false;
  for (var i = 0; i < t.length; i++) { var c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"' && cur === '') q = true; else if (c === sep) { rows[rows.length - 1].push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; rows[rows.length - 1].push(cur); cur = ''; rows.push([]); } else cur += c; }
  rows[rows.length - 1].push(cur); while (rows.length && rows[rows.length - 1].join('') === '') rows.pop(); return rows; }
TB.parseCsv = parseCsv;
function colL(n){ var s = ''; n++; while (n) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
async function writeXlsx(rows, h, opt){
  var F = await fl(h), sheet = '', w = rows.reduce(function(a, r){ return Math.max(a, r.length); }, 0), widths = [];
  rows.forEach(function(r, ri){ sheet += '<row r="' + (ri + 1) + '">'; r.forEach(function(v, ci){ var ref = colL(ci) + (ri + 1), s = String(v == null ? '' : v), num = /^-?(\d{1,15}(\.\d+)?|\.\d+)$/.test(s.trim()) && !/^0\d/.test(s.trim()), bold = opt.head && ri === 0 ? ' s="1"' : '';
    widths[ci] = Math.max(widths[ci] || 6, Math.min(60, s.length + 2));
    if (s === '') return; sheet += num && !bold ? '<c r="' + ref + '"' + bold + '><v>' + s.trim() + '</v></c>' : '<c r="' + ref + '" t="inlineStr"' + bold + '><is><t xml:space="preserve">' + xe(s) + '</t></is></c>'; }); sheet += '</row>'; });
  var cols = widths.length ? '<cols>' + widths.map(function(x, i){ return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + x + '" customWidth="1"/>'; }).join('') + '</cols>' : '';
  var pane = opt.head && rows.length > 1 ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '';
  var files = {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + xe((opt.name || 'Sheet1').slice(0, 31).replace(/[\\\/?*\[\]:]/g, ' ')) + '" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    'xl/worksheets/sheet1.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + pane + cols + '<sheetData>' + sheet + '</sheetData></worksheet>'};
  var z = {}; Object.keys(files).forEach(function(k){ z[k] = enc(files[k]); });
  return new Blob([F.zipSync(z, {level: 6})], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
TB.xlsx = {read: readXlsx, write: writeXlsx};

add({id: 'csv-to-excel', name: 'CSV to Excel', cat: 'dev', ic: '📗', aud: 'sw', kw: 'csv to excel csv to xlsx convert csv to spreadsheet paste table into excel make xlsx',
  desc: 'Turn a CSV file or a pasted table into a real Excel file (.xlsx) with numbers as numbers, a bold header row and sized columns.', type: 'text',
  opts: [{k: 'hd', t: 'check', l: 'First row is a header', d: true}],
  sample: 'Name,Class,Score\nAva,Biology,92\nLiam,Chemistry,88\nNoah,"Physics, AP",95',
  run: function(s, o, h){ var rows = parseCsv(s); if (!rows.length) return ''; var card = h.el('div', null, preview(h, rows, 21), h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save Excel file', onclick: function(){ writeXlsx(rows, h, {head: o.hd}).then(function(b){ h.save(b, 'table.xlsx'); }); }}))); return {html: card, stats: [['Rows', h.n(rows.length)], ['Columns', h.n((rows[0] || []).length)]]}; }, out: 'html'});

/* ---------- zip ---------- */
add({id: 'zip-files', name: 'Zip files', cat: 'dev', ic: '🗜️', aud: 'swc', kw: 'zip files online make zip on iphone compress files into zip folder send many files at once',
  desc: 'Put several files into one .zip to send or upload them together. Nothing is uploaded.', type: 'file', multi: true, pick: 'Pick files to zip',
  opts: [{k: 'n', t: 'text', l: 'Zip name', d: 'files'}],
  run: async function(files, o, ui, h){
    var F = await fl(h), z = {}, used = {}, total = 0;
    for (var i = 0; i < files.length; i++) { var nm = files[i].name, k = 1; while (used[nm]) nm = files[i].name.replace(/(\.[^.]+)?$/, function(e){ return ' (' + (++k) + ')' + (e || ''); }); used[nm] = 1; total += files[i].size; z[nm] = [new Uint8Array(await h.readBuf(files[i])), {level: /\.(jpe?g|png|gif|webp|heic|mp4|mov|mp3|m4a|zip|gz|pdf|docx|xlsx|pptx)$/i.test(nm) ? 0 : 6}]; }
    var b = new Blob([F.zipSync(z)], {type: 'application/zip'});
    ui.out(b, (o.n || 'files').replace(/[\\/:*?"<>|]+/g, '').replace(/\.zip$/i, '') + '.zip', {info: files.length + (files.length === 1 ? ' file' : ' files')});
    return 'Photos, videos and PDFs are already squeezed, so they barely shrink; text and documents shrink a lot.' + (total ? ' ' + h.size(total) + ' in, ' + h.size(b.size) + ' out.' : '');
  }});

add({id: 'unzip-files', name: 'Open a zip file', cat: 'dev', ic: '📂', aud: 'swc', kw: 'unzip online open zip file on iphone extract zip view files in zip unzip without app',
  desc: 'Look inside a .zip and save the files you need, right in your browser. Photos and videos show a preview.', type: 'file', accept: '.zip,application/zip,application/x-zip-compressed', pick: 'Pick a .zip file',
  run: async function(files, o, ui, h){
    var F = await fl(h), z;
    try { z = F.unzipSync(new Uint8Array(await h.readBuf(files[0]))); } catch(e){ throw new Error(/encrypt|password/i.test(e.message) ? 'That zip has a password, which this tool can\'t open.' : 'Couldn\'t open that zip. It may be damaged, or use a kind of zip this tool can\'t read.'); }
    var names = Object.keys(z).filter(function(n){ return !/\/$/.test(n) && !/(^|\/)(__MACOSX\/|\.DS_Store$)/.test(n); });
    if (!names.length) throw new Error('That zip is empty.');
    if (names.length > 300) ui.status('Showing the first 300 of ' + names.length + ' files.');
    var MIME = {jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', mp4: 'video/mp4', mov: 'video/quicktime', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', pdf: 'application/pdf', txt: 'text/plain', csv: 'text/csv', json: 'application/json', html: 'text/html'};
    names.slice(0, 300).forEach(function(n, i){ var ext = (n.split('.').pop() || '').toLowerCase(), mime = MIME[ext] || 'application/octet-stream', short = n.split('/').pop();
      ui.out(new Blob([z[n]], {type: mime === 'image/svg+xml' || mime === 'text/html' ? 'application/octet-stream' : mime}), short, {preview: i < 24 ? undefined : 'none', note: n !== short ? n : null}); });
    return names.length + (names.length === 1 ? ' file' : ' files') + ' inside.';
  }});
})();
