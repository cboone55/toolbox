/* PDF tools, built on pdf-lib (MIT). The PDF is read and written in the browser. */
(function(){
var add = TB.add.bind(TB);
function lib(h){ return h.loadScript('/a/v/pdf-lib.min.js').then(function(){ return window.PDFLib; }); }
async function load(L, f, h){ try { return await L.PDFDocument.load(await h.readBuf(f), {ignoreEncryption: false}); } catch(e){ throw new Error(/encrypt/i.test(e.message) ? f.name + ' is password-protected. Open it, save an unlocked copy, then try again.' : 'Couldn\'t read ' + f.name + '. Is it a PDF?'); } }
function pdfBlob(bytes){ return new Blob([bytes], {type: 'application/pdf'}); }
/* "1-3, 5, 8-" → zero-based page numbers */
function ranges(s, n){ var out = []; String(s || '').split(/[,;\s]+/).forEach(function(p){ if (!p) return; var m = p.match(/^(\d*)\s*[-–]\s*(\d*)$/); if (m) { var a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : n; for (var i = Math.max(1, a); i <= Math.min(n, b); i++) out.push(i - 1); } else if (/^\d+$/.test(p) && +p >= 1 && +p <= n) out.push(+p - 1); }); return out; }
TB.pdfRanges = ranges;
var PDF = 'application/pdf,.pdf';
async function pages(files, h, ui){ var L = await lib(h), d = await load(L, files[0], h); ui.status(files[0].name + ': ' + d.getPageCount() + ' pages'); return d; }

add({id: 'merge-pdf', name: 'Merge PDFs', cat: 'pdf', ic: '📎', aud: 'sw', kw: 'combine pdf merge pdf files join pdfs into one',
  desc: 'Join several PDFs into one file, in the order you pick them. No upload, no size limit, no watermark.', type: 'file', accept: PDF, multi: true, pick: 'Pick PDFs to join',
  opts: [{k: 'o', t: 'seg', l: 'Order', d: 'pick', ch: [['pick', 'As picked'], ['name', 'By file name']]}],
  run: async function(files, o, ui, h, stale){
    if (files.length < 2) throw new Error('Pick two or more PDFs (tap the box again and select several).');
    var L = await lib(h), out = await L.PDFDocument.create(), list = files.slice(); if (o.o === 'name') list.sort(function(a, b){ return a.name.localeCompare(b.name, undefined, {numeric: true}); });
    for (var i = 0; i < list.length; i++) { if (stale()) return; ui.progress(i / list.length); var d = await load(L, list[i], h), pg = await out.copyPages(d, d.getPageIndices()); pg.forEach(function(p){ out.addPage(p); }); }
    ui.out(pdfBlob(await out.save()), 'merged.pdf', {info: out.getPageCount() + ' pages', note: 'Order: ' + list.map(function(f){ return f.name; }).join(' → '), open: true});
  }});

add({id: 'extract-pdf-pages', name: 'Pick pages from a PDF', cat: 'pdf', ic: '📑', aud: 'sw', kw: 'extract pages from pdf split pdf save some pages separate pdf',
  desc: 'Save just the pages you need (like 1-3, 7) as a new PDF, or split every page into its own file.', type: 'file', accept: PDF, pick: 'Pick a PDF',
  opts: [{k: 'm', t: 'seg', l: 'Make', d: 'one', ch: [['one', 'One PDF of chosen pages'], ['each', 'A PDF for every page']]}, {k: 'r', t: 'text', l: 'Pages', d: '1-3', ph: '1-3, 5, 8-', show: function(o){ return o.m === 'one'; }}],
  run: async function(files, o, ui, h, stale){
    var L = await lib(h), d = await pages(files, h, ui), n = d.getPageCount(), base = h.base(files[0].name);
    if (o.m === 'each') { if (n > 200) throw new Error('That PDF has ' + n + ' pages; split it in parts with page ranges instead.'); for (var i = 0; i < n; i++) { if (stale()) return; ui.progress(i / n); var x = await L.PDFDocument.create(); (await x.copyPages(d, [i])).forEach(function(p){ x.addPage(p); }); ui.out(pdfBlob(await x.save()), base + '-page-' + (i + 1) + '.pdf', {preview: 'none'}); } return files[0].name + ': ' + n + ' pages, split into ' + n + ' files.'; }
    var idx = ranges(o.r, n); if (!idx.length) throw new Error('Type pages between 1 and ' + n + ', like 1-3, 5.');
    var out = await L.PDFDocument.create(); (await out.copyPages(d, idx)).forEach(function(p){ out.addPage(p); });
    ui.out(pdfBlob(await out.save()), base + '-pages.pdf', {info: idx.length + ' of ' + n + ' pages', open: true});
  }});

add({id: 'delete-pdf-pages', name: 'Delete pages from a PDF', cat: 'pdf', ic: '🗑️', aud: 'sw', kw: 'remove pages from pdf delete pdf page',
  desc: 'Remove the pages you don\'t want from a PDF and keep the rest in order.', type: 'file', accept: PDF, pick: 'Pick a PDF',
  opts: [{k: 'r', t: 'text', l: 'Pages to delete', d: '2', ph: '2, 5-6'}],
  run: async function(files, o, ui, h){
    var L = await lib(h), d = await pages(files, h, ui), n = d.getPageCount(), del = new Set(ranges(o.r, n)); if (!del.size) throw new Error('Type the pages to delete, between 1 and ' + n + '.'); if (del.size >= n) throw new Error('That would delete every page.');
    var keep = d.getPageIndices().filter(function(i){ return !del.has(i); }), out = await L.PDFDocument.create(); (await out.copyPages(d, keep)).forEach(function(p){ out.addPage(p); });
    ui.out(pdfBlob(await out.save()), h.base(files[0].name) + '-edited.pdf', {info: keep.length + ' pages left', open: true});
  }});

add({id: 'rotate-pdf', name: 'Rotate PDF pages', cat: 'pdf', ic: '🔄', aud: 'sw', kw: 'rotate pdf turn pdf pages sideways landscape fix upside down scan',
  desc: 'Turn every page, or just some, a quarter turn or upside down. Fixes sideways scans.', type: 'file', accept: PDF, pick: 'Pick a PDF',
  opts: [{k: 'a', t: 'seg', l: 'Turn', d: 90, ch: [[90, '↻ Right'], [270, '↺ Left'], [180, 'Upside down']]}, {k: 'r', t: 'text', l: 'Which pages', d: 'all', ph: 'all or 1-3, 5'}],
  run: async function(files, o, ui, h){
    var L = await lib(h), d = await pages(files, h, ui), n = d.getPageCount(), idx = /^\s*all\s*$/i.test(o.r) || !o.r ? d.getPageIndices() : ranges(o.r, n);
    idx.forEach(function(i){ var p = d.getPage(i); p.setRotation(L.degrees((p.getRotation().angle + +o.a) % 360)); });
    ui.out(pdfBlob(await d.save()), h.base(files[0].name) + '-rotated.pdf', {info: idx.length + ' pages turned', open: true});
  }});

add({id: 'images-to-pdf', name: 'Photos to PDF', cat: 'pdf', ic: '🖼️', aud: 'csw', kw: 'jpg to pdf image to pdf photos to pdf convert pictures scan to pdf png to pdf',
  desc: 'Turn photos or screenshots into one PDF, one picture per page. Good for homework, receipts and forms.', type: 'file', accept: 'image/*,.heic', multi: true, pick: 'Pick photos',
  opts: [{k: 's', t: 'seg', l: 'Page size', d: 'fit', ch: [['fit', 'Same as photo'], ['letter', 'Letter'], ['a4', 'A4']]}, {k: 'm', t: 'seg', l: 'Margin', d: 0, ch: [[0, 'None'], [24, 'Small'], [48, 'Large']], show: function(o){ return o.s !== 'fit'; }}, {k: 'q', t: 'seg', l: 'File size', d: 'm', ch: [['h', 'Best quality'], ['m', 'Smaller']]}],
  run: async function(files, o, ui, h, stale){
    var L = await lib(h), doc = await L.PDFDocument.create(), S = {letter: [612, 792], a4: [595.28, 841.89]};
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; ui.progress(i / files.length); var im = await h.loadImg(files[i]), W = im.naturalWidth, H = im.naturalHeight, mx = o.q === 'h' ? 3000 : 1800, k = Math.min(1, mx / Math.max(W, H));
      var c = h.canvas(W * k, H * k), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      var jpg = await doc.embedJpg(await (await h.blob(c, 'image/jpeg', o.q === 'h' ? .92 : .8)).arrayBuffer());
      if (o.s === 'fit') { var pw = W * k * .75, ph = H * k * .75, pg = doc.addPage([pw, ph]); pg.drawImage(jpg, {x: 0, y: 0, width: pw, height: ph}); }
      else { var sz = S[o.s].slice(); if (W > H) sz.reverse(); var p2 = doc.addPage(sz), m = +o.m, s = Math.min((sz[0] - 2 * m) / c.width, (sz[1] - 2 * m) / c.height); p2.drawImage(jpg, {x: (sz[0] - c.width * s) / 2, y: (sz[1] - c.height * s) / 2, width: c.width * s, height: c.height * s}); }
    }
    ui.out(pdfBlob(await doc.save()), (files.length === 1 ? h.base(files[0].name) : 'photos') + '.pdf', {info: files.length + ' pages', open: true});
  }});

add({id: 'number-pdf-pages', name: 'Add page numbers to a PDF', cat: 'pdf', ic: '🔢', aud: 'sw', kw: 'add page numbers to pdf number pdf pages footer',
  desc: 'Put page numbers at the bottom of every page, like "3" or "Page 3 of 10".', type: 'file', accept: PDF, pick: 'Pick a PDF',
  opts: [{k: 'f', t: 'seg', l: 'Style', d: 'n', ch: [['n', '3'], ['of', 'Page 3 of 10'], ['dash', '- 3 -']]}, {k: 'p', t: 'seg', l: 'Where', d: 'c', ch: [['l', 'Left'], ['c', 'Center'], ['r', 'Right']]}, {k: 's', t: 'int', l: 'Start at', d: 1}, {k: 'skip', t: 'check', l: 'Skip the first page', d: false}],
  run: async function(files, o, ui, h){
    var L = await lib(h), d = await pages(files, h, ui), font = await d.embedFont(L.StandardFonts.Helvetica), n = d.getPageCount(), st = Math.round(o.s) || 1;
    d.getPages().forEach(function(pg, i){ if (o.skip && i === 0) return; var num = st + i - (o.skip ? 1 : 0), tot = n - (o.skip ? 1 : 0) + st - 1, t = o.f === 'of' ? 'Page ' + num + ' of ' + tot : o.f === 'dash' ? '- ' + num + ' -' : String(num);
      var sz = pg.getSize(), fs = 10, w = font.widthOfTextAtSize(t, fs), x = o.p === 'l' ? 40 : o.p === 'r' ? sz.width - 40 - w : (sz.width - w) / 2; pg.drawText(t, {x: x, y: 24, size: fs, font: font, color: L.rgb(.2, .2, .2)}); });
    ui.out(pdfBlob(await d.save()), h.base(files[0].name) + '-numbered.pdf', {info: n + ' pages', open: true});
  }});

add({id: 'watermark-pdf', name: 'Watermark a PDF', cat: 'pdf', ic: '💧', aud: 'w', kw: 'watermark pdf draft confidential stamp text on pdf',
  desc: 'Stamp every page with words like DRAFT, CONFIDENTIAL or your name, across the middle or in a corner.', type: 'file', accept: PDF, pick: 'Pick a PDF',
  opts: [{k: 't', t: 'text', l: 'Text', d: 'DRAFT', wide: true}, {k: 'p', t: 'seg', l: 'Where', d: 'diag', ch: [['diag', 'Across the middle'], ['top', 'Top'], ['bottom', 'Bottom']]}, {k: 'op', t: 'range', l: 'Strength', d: 20, min: 5, max: 80, u: '%'}, {k: 'col', t: 'seg', l: 'Color', d: 'gray', ch: [['gray', 'Gray'], ['red', 'Red'], ['blue', 'Blue']]}],
  run: async function(files, o, ui, h){
    var L = await lib(h), d = await pages(files, h, ui), font = await d.embedFont(L.StandardFonts.HelveticaBold), C = {gray: L.rgb(.4, .4, .4), red: L.rgb(.8, .1, .1), blue: L.rgb(.1, .25, .75)}[o.col];
    d.getPages().forEach(function(pg){ var s = pg.getSize(), t = o.t || 'DRAFT';
      if (o.p === 'diag') { var fs = Math.min(s.width, s.height) / Math.max(4, t.length) * 1.4, w = font.widthOfTextAtSize(t, fs), ang = Math.atan2(s.height, s.width); pg.drawText(t, {x: s.width / 2 - Math.cos(ang) * w / 2 + Math.sin(ang) * fs / 3, y: s.height / 2 - Math.sin(ang) * w / 2 - Math.cos(ang) * fs / 3, size: fs, font: font, color: C, opacity: o.op / 100, rotate: L.radians(ang)}); }
      else { var f2 = 14, w2 = font.widthOfTextAtSize(t, f2); pg.drawText(t, {x: (s.width - w2) / 2, y: o.p === 'top' ? s.height - 30 : 20, size: f2, font: font, color: C, opacity: Math.min(1, o.op / 100 * 2.5)}); } });
    ui.out(pdfBlob(await d.save()), h.base(files[0].name) + '-marked.pdf', {open: true});
  }});

add({id: 'text-to-pdf', name: 'Text to PDF', cat: 'pdf', ic: '📄', aud: 'sw', kw: 'text to pdf convert notes txt to pdf make a pdf from text',
  desc: 'Type or paste text and save it as a clean, printable PDF with margins and page breaks.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'title', d: ''}, {k: 'fs', d: 12}, {k: 'pg', d: 'letter'}], st.get()), ta = h.el('textarea', {class: 'ta', rows: 10, 'aria-label': 'Text', spellcheck: 'true', placeholder: 'Type or paste your text'});
    var go = h.el('button', {class: 'btn', type: 'button', text: 'Make PDF', onclick: async function(){
      if (!ta.value.trim()) return h.toast('Type some text first'); go.disabled = true;
      try {
        var L = await lib(h), doc = await L.PDFDocument.create(), F = await doc.embedFont(L.StandardFonts.Helvetica), B = await doc.embedFont(L.StandardFonts.HelveticaBold), sz = o.pg === 'a4' ? [595.28, 841.89] : [612, 792], m = 64, fs = +o.fs, lh = fs * 1.45, maxW = sz[0] - 2 * m, page = doc.addPage(sz), y = sz[1] - m;
        function clean(s){ return s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?'); }
        function line(t, font, size){ if (y < m + size) { page = doc.addPage(sz); y = sz[1] - m; } page.drawText(t, {x: m, y: y - size, size: size, font: font}); y -= size * 1.45; }
        if (o.title) { var tw = clean(o.title).split(' '), cur = ''; tw.forEach(function(w){ var t = cur ? cur + ' ' + w : w; if (B.widthOfTextAtSize(t, fs * 1.6) > maxW && cur) { line(cur, B, fs * 1.6); cur = w; } else cur = t; }); if (cur) line(cur, B, fs * 1.6); y -= lh * .5; }
        clean(ta.value).split('\n').forEach(function(par){ if (!par.trim()) { y -= lh * .6; return; } var words = par.split(/(\s+)/), cur = ''; words.forEach(function(w){ var t = cur + w; if (F.widthOfTextAtSize(t.trimEnd(), fs) > maxW && cur.trim()) { line(cur.trimEnd(), F, fs); cur = w.trimStart(); } else cur = t; }); if (cur.trim()) line(cur.trimEnd(), F, fs); });
        h.save(pdfBlob(await doc.save()), (h.base(o.title) || 'document') + '.pdf'); st.set({title: o.title, fs: o.fs, pg: o.pg});
      } catch(e){ h.toast(e.message); }
      go.disabled = false;
    }});
    root.append(h.el('div', {class: 'box'}, h.form([{k: 'title', t: 'text', l: 'Title (optional)', wide: true}, {k: 'fs', t: 'seg', l: 'Text size', ch: [[10, 'Small'], [12, 'Normal'], [14, 'Large']]}, {k: 'pg', t: 'seg', l: 'Paper', ch: [['letter', 'Letter'], ['a4', 'A4']]}], o, function(){}, st), h.el('div', {style: 'height:12px'}), ta, h.el('div', {class: 'btns'}, go)), h.el('p', {class: 'note', text: 'Uses a standard font, so letters outside Western European languages are shown as "?". For other scripts, use Print › Save as PDF from your notes app.'}));
  }});

add({id: 'pdf-info', name: 'PDF info and clean-up', cat: 'pdf', ic: '🔍', aud: 'w', kw: 'pdf metadata remove author title pdf properties page size word count',
  desc: 'See a PDF\'s pages, page size, author and app, and save a copy with the hidden author details removed.', type: 'file', accept: PDF, pick: 'Pick a PDF',
  run: async function(files, o, ui, h){
    var L = await lib(h), d = await load(L, files[0], h), p = d.getPage(0).getSize(), mm = function(x){ return Math.round(x / 72 * 25.4); };
    var info = [['Pages', String(d.getPageCount())], ['Page size', Math.round(p.width) + ' × ' + Math.round(p.height) + ' pt (' + mm(p.width) + ' × ' + mm(p.height) + ' mm)', false], ['Title', d.getTitle() || '—', false], ['Author', d.getAuthor() || '—', false], ['Made with', [d.getCreator(), d.getProducer()].filter(Boolean).join(' · ') || '—', false], ['Created', d.getCreationDate() ? d.getCreationDate().toLocaleString() : '—', false], ['File size', h.size(files[0].size), false]];
    ui.node(h.el('div', {class: 'box'}, h.stats(info)));
    ['setTitle', 'setAuthor', 'setSubject', 'setCreator', 'setProducer'].forEach(function(f){ d[f](''); }); d.setKeywords([]);
    ui.out(pdfBlob(await d.save({useObjectStreams: true})), h.base(files[0].name) + '-clean.pdf', {note: 'Copy with title, author, app and keywords removed.', open: true});
  }});
})();
