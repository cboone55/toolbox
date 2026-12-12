/* Heavy PDF tools (Dec 12): read pages with pdf.js (Apache-2.0), write with pdf-lib (MIT). Nothing leaves the device. */
(function(){
var add = TB.add.bind(TB), PDF = 'application/pdf,.pdf';
function V(p){ return location.origin + TB.base + '/a/v/' + p; }
function pdfjs(){
  return TB._pj || (TB._pj = import(V('pdf.min.mjs')).then(function(m){ m.GlobalWorkerOptions.workerSrc = V('pdf.worker.min.mjs'); return m; })
    .catch(function(){ TB._pj = null; throw new Error('Could not load the PDF reader. Check your connection and try again.'); }));
}
function lib(h){ return h.loadScript('/a/v/pdf-lib.min.js').then(function(){ return window.PDFLib; }); }
async function openPdf(f, h, pw){
  var m = await pdfjs(), data = new Uint8Array(await h.readBuf(f));
  try { return await m.getDocument({data: data, password: pw || undefined, cMapUrl: V('pdfjs/cmaps/'), cMapPacked: true, standardFontDataUrl: V('pdfjs/standard_fonts/'), wasmUrl: V('pdfjs/wasm/'), isEvalSupported: false}).promise; }
  catch(e){ if (e && e.name === 'PasswordException') throw new Error(f.name + ' is password-protected. Open it, save an unlocked copy, then try again.'); throw new Error('Couldn\'t read ' + f.name + '. Is it a PDF?'); }
}
/* iPhones refuse canvases over about 16.7 million pixels, so big pages are drawn smaller. */
var MAXPX = 16e6;
async function render(doc, n, scale, h, gray){
  var p = await doc.getPage(n), vp0 = p.getViewport({scale: 1}), s = Math.min(scale, Math.sqrt(MAXPX / (vp0.width * vp0.height)));
  var vp = p.getViewport({scale: s}), c = h.canvas(vp.width, vp.height), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  await p.render({canvasContext: x, viewport: vp}).promise;
  if (gray) { var d = x.getImageData(0, 0, c.width, c.height), a = d.data; for (var i = 0; i < a.length; i += 4) { var y = a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114; a[i] = a[i + 1] = a[i + 2] = y; } x.putImageData(d, 0, 0); }
  p.cleanup();
  return {c: c, w: vp0.width, h: vp0.height, scale: s};
}
function close(d){ try { if (d.loadingTask) d.loadingTask.destroy(); else if (d.destroy) d.destroy(); } catch(e){} }
function free(c){ c.width = c.height = 1; }
function pickPages(r, n){ if (!String(r || '').trim()) return Array.from({length: n}, function(_, i){ return i; }); return TB.pdfRanges ? TB.pdfRanges(r, n) : []; }
function zip(h, files){ return h.loadScript('/a/v/fflate.js').then(function(){ var o = {}; files.forEach(function(f){ o[f.name] = [f.data, {level: 0}]; }); return new Blob([window.fflate.zipSync(o)], {type: 'application/zip'}); }); }
function u8(b){ return b.arrayBuffer().then(function(x){ return new Uint8Array(x); }); }
TB.pdfjs = {load: pdfjs, open: openPdf, render: render, free: free, close: close, lib: lib, V: V};
/* the existing pdf.js file defines TB.pdfRanges; keep a copy here for pages that load only this file */
if (!TB.pdfRanges) TB.pdfRanges = function(s, n){ var out = []; String(s || '').split(/[,;\s]+/).forEach(function(p){ if (!p) return; var m = p.match(/^(\d*)\s*[-–]\s*(\d*)$/); if (m) { var a = m[1] ? +m[1] : 1, b = m[2] ? +m[2] : n; for (var i = Math.max(1, a); i <= Math.min(n, b); i++) out.push(i - 1); } else if (/^\d+$/.test(p) && +p >= 1 && +p <= n) out.push(+p - 1); }); return out; };

add({id: 'pdf-to-images', name: 'PDF to JPG or PNG', cat: 'pdf', ic: '🖼️', aud: 'sw', kw: 'pdf to jpg pdf to png convert pdf to image pdf page to picture save pdf as image',
  desc: 'Turn every page of a PDF (or just the ones you pick) into sharp JPG or PNG pictures you can post, text or put in slides.', type: 'file', accept: PDF, pick: 'Pick a PDF',
  opts: [{k: 'f', t: 'seg', l: 'Format', d: 'jpg', ch: [['jpg', 'JPG'], ['png', 'PNG']]}, {k: 'q', t: 'seg', l: 'Quality', d: '2', ch: [['1.4', 'Screen'], ['2', 'Sharp'], ['4.17', 'Print (300 dpi)']]}, {k: 'r', t: 'text', l: 'Pages', d: '', ph: 'All pages, or 1-3, 5'}, {k: 'z', t: 'check', l: 'Also make one ZIP of all pages', d: false}],
  run: async function(files, o, ui, h, stale){
    var doc = await openPdf(files[0], h), n = doc.numPages, idx = pickPages(o.r, n), base = h.base(files[0].name), made = [];
    if (!idx.length) throw new Error('Type pages between 1 and ' + n + ', like 1-3, 5. Leave it empty for all pages.');
    if (idx.length > 300) throw new Error('That is ' + idx.length + ' pages. Pick up to 300 at a time, like 1-300.');
    for (var k = 0; k < idx.length; k++) {
      if (stale()) return; ui.progress(k / idx.length); ui.status('Page ' + (idx[k] + 1) + ' of ' + n + '…');
      var r = await render(doc, idx[k] + 1, +o.q, h), b = await h.blob(r.c, o.f === 'png' ? 'image/png' : 'image/jpeg', .9), name = base + '-page-' + (idx[k] + 1) + '.' + o.f;
      ui.out(b, name, {info: r.c.width + '×' + r.c.height, preview: k < 12 ? 'img' : 'none'}); if (o.z) made.push({name: name, data: await u8(b)}); free(r.c);
    }
    if (o.z && made.length > 1) ui.out(await zip(h, made), base + '-pages.zip', {info: made.length + ' pictures', preview: 'none'});
    close(doc);
    return idx.length + (idx.length === 1 ? ' page' : ' pages') + ' turned into pictures.' + (idx.length > 12 ? ' Previews show the first 12; Save all saves every one.' : '');
  }});

add({id: 'pdf-to-text', name: 'PDF to text', cat: 'pdf', ic: '📃', aud: 'sw', kw: 'pdf to text copy text from pdf extract text from pdf pdf to txt scanned pdf ocr',
  desc: 'Pull all the words out of a PDF so you can copy, edit or search them. Scanned PDFs can be read with text recognition (OCR).', type: 'file', accept: PDF, pick: 'Pick a PDF', deps: ['ocr.js'],
  opts: [{k: 'm', t: 'seg', l: 'This PDF is', d: 'text', ch: [['text', 'Normal (has text)'], ['scan', 'A scan or photo']]}, {k: 'l', t: 'sel', l: 'Language of the scan', d: 'eng', ch: [['eng', 'English'], ['spa', 'Spanish'], ['fra', 'French'], ['deu', 'German'], ['por', 'Portuguese']], show: function(o){ return o.m === 'scan'; }}, {k: 'r', t: 'text', l: 'Pages', d: '', ph: 'All pages, or 1-3, 5'}],
  run: async function(files, o, ui, h, stale){
    var doc = await openPdf(files[0], h), n = doc.numPages, idx = pickPages(o.r, n), parts = [], worker = null;
    if (!idx.length) throw new Error('Type pages between 1 and ' + n + ', like 1-3, 5. Leave it empty for all pages.');
    try {
      for (var k = 0; k < idx.length; k++) {
        if (stale()) return; ui.progress(k / idx.length); var pn = idx[k] + 1, t = '';
        if (o.m === 'scan') {
          if (!worker) { ui.status('Getting text recognition ready (a one-time download of a few MB)…'); worker = await TB.ocr.worker(o.l, h, function(p){ ui.progress((k + p) / idx.length); }); }
          ui.status('Reading page ' + pn + ' of ' + n + '…'); var r = await render(doc, pn, 2.5, h); TB.scanClean(r.c.getContext('2d'), r.c.width, r.c.height, false); t = (await worker.recognize(r.c)).data.text; free(r.c);
        } else {
          ui.status('Reading page ' + pn + ' of ' + n + '…'); var pg = await doc.getPage(pn), tc = await pg.getTextContent(), lastY = null;
          tc.items.forEach(function(it){ if (!('str' in it)) return; var y = it.transform ? Math.round(it.transform[5]) : null; if (lastY != null && y != null && Math.abs(y - lastY) > 2 && !/\n$/.test(t)) t += '\n'; t += it.str; if (it.hasEOL) t += '\n'; lastY = y; });
          pg.cleanup();
        }
        parts.push({n: pn, t: t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()});
      }
    } finally { if (worker) worker.terminate(); close(doc); }
    var all = parts.map(function(p){ return (parts.length > 1 ? '--- Page ' + p.n + ' ---\n' : '') + p.t; }).join('\n\n'), words = (all.match(/\S+/g) || []).length;
    if (!words) throw new Error(o.m === 'scan' ? 'No words were found. Try a clearer scan, or pick the right language.' : 'This PDF has no text layer; it is probably a scan. Switch "This PDF is" to "A scan or photo" to read it with OCR.');
    var ta = h.el('textarea', {class: 'ta', rows: 14, 'aria-label': 'Text from the PDF'}); ta.value = all;
    ui.node(h.el('div', {class: 'oc'}, ta, h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy all', onclick: function(){ h.copy(ta.value); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Save as .txt', onclick: function(){ h.save(new Blob([ta.value], {type: 'text/plain'}), h.base(files[0].name) + '.txt'); }}))));
    return h.n(words) + ' words from ' + parts.length + (parts.length === 1 ? ' page.' : ' pages.') + (o.m === 'scan' ? ' OCR can misread a few words; give it a quick read.' : '');
  }});

add({id: 'compress-pdf', name: 'Compress PDF', cat: 'pdf', ic: '🗜️', aud: 'sw', kw: 'compress pdf reduce pdf size make pdf smaller shrink pdf file size for email upload limit',
  desc: 'Make a big PDF small enough to email or upload. Works best on scans and PDFs full of photos.', type: 'file', accept: PDF, pick: 'Pick a PDF',
  opts: [{k: 'l', t: 'seg', l: 'How small', d: 'mid', ch: [['low', 'Smallest'], ['mid', 'Balanced'], ['hi', 'Sharper']]}, {k: 'g', t: 'check', l: 'Black and white (much smaller)', d: false}],
  run: async function(files, o, ui, h, stale){
    var L = await lib(h), doc = await openPdf(files[0], h), n = doc.numPages, cfg = {low: [1.1, .5], mid: [1.6, .62], hi: [2.2, .75]}[o.l], out = await L.PDFDocument.create();
    if (n > 400) throw new Error('That PDF has ' + n + ' pages. Split it first with Pick pages from a PDF, then compress the parts.');
    for (var i = 1; i <= n; i++) {
      if (stale()) return; ui.progress((i - 1) / n); ui.status('Page ' + i + ' of ' + n + '…');
      var r = await render(doc, i, cfg[0], h, o.g), b = await h.blob(r.c, 'image/jpeg', cfg[1]), img = await out.embedJpg(await u8(b)), pg = out.addPage([r.w, r.h]);
      pg.drawImage(img, {x: 0, y: 0, width: r.w, height: r.h}); free(r.c);
    }
    close(doc);
    var bytes = await out.save(), before = files[0].size, after = bytes.length;
    if (after >= before * .95) return 'This PDF is already about as small as it can get here (' + h.size(before) + '). PDFs made of plain text are small already; try Smallest or Black and white.';
    ui.out(new Blob([bytes], {type: 'application/pdf'}), h.base(files[0].name) + '-small.pdf', {info: h.size(before) + ' → ', open: true, note: Math.round((1 - after / before) * 100) + '% smaller. Each page is saved as a picture, so text can\'t be selected in the new copy. Keep the original if you need that.'});
  }});

add({id: 'scan-to-pdf', name: 'Scan to PDF', cat: 'pdf', ic: '📷', aud: 'sw', kw: 'scan document to pdf phone scanner photo to pdf homework scan receipt scan clean up photo of paper',
  desc: 'Take photos of paper (homework, forms, receipts) and get one clean PDF, with the grey shadows cleaned up like a real scanner.', type: 'file', accept: 'image/*', multi: true, pick: 'Take or pick photos', pickSub: 'One photo per page, in order', deps: ['ocr.js'],
  opts: [{k: 'l', t: 'seg', l: 'Look', d: 'doc', ch: [['color', 'Color'], ['doc', 'Clean document'], ['bw', 'Black & white']]}, {k: 's', t: 'seg', l: 'Page size', d: 'fit', ch: [['fit', 'Same as photo'], ['letter', 'Letter'], ['a4', 'A4']]}],
  run: async function(files, o, ui, h, stale){
    var L = await lib(h), out = await L.PDFDocument.create(), first = null;
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; ui.progress(i / files.length); ui.status('Page ' + (i + 1) + ' of ' + files.length + '…');
      var im = await h.loadImg(files[i]), sc = Math.min(1, 2200 / Math.max(im.width, im.height)), c = h.canvas(im.width * sc, im.height * sc), x = c.getContext('2d');
      x.drawImage(im, 0, 0, c.width, c.height); if (o.l !== 'color') TB.scanClean(x, c.width, c.height, o.l === 'bw');
      var b = await h.blob(c, 'image/jpeg', o.l === 'bw' ? .7 : .8), img = await out.embedJpg(await u8(b));
      var W = o.s === 'letter' ? 612 : o.s === 'a4' ? 595.28 : c.width * .36, H = o.s === 'letter' ? 792 : o.s === 'a4' ? 841.89 : c.height * .36;
      if (o.s !== 'fit' && c.width > c.height) { var t = W; W = H; H = t; }
      var pg = out.addPage([W, H]), m = o.s === 'fit' ? 0 : 18, f = Math.min((W - 2 * m) / c.width, (H - 2 * m) / c.height);
      pg.drawImage(img, {x: (W - c.width * f) / 2, y: (H - c.height * f) / 2, width: c.width * f, height: c.height * f});
      if (!first) first = b; free(c);
    }
    ui.out(new Blob([await out.save()], {type: 'application/pdf'}), 'scan.pdf', {info: files.length + (files.length === 1 ? ' page' : ' pages'), open: true});
    ui.out(first, 'page-1-preview.jpg', {info: 'Page 1 preview'});
    return 'Tip: shoot straight down in good light, with the paper filling the photo.';
  }});


add({id: 'resize-pdf', name: 'Change PDF page size', cat: 'pdf', ic: '📐', aud: 'sw', kw: 'resize pdf to a4 letter change pdf page size fit pdf to letter a4 to letter',
  desc: 'Fit every page of a PDF onto Letter, A4 or Legal paper, with an even margin, so it prints right.', type: 'file', accept: PDF, pick: 'Pick a PDF',
  opts: [{k: 's', t: 'seg', l: 'Paper', d: 'letter', ch: [['letter', 'Letter'], ['a4', 'A4'], ['legal', 'Legal']]}, {k: 'm', t: 'seg', l: 'Margin', d: '0', ch: [['0', 'None'], ['18', 'Small'], ['36', 'Half inch']]}],
  run: async function(files, o, ui, h){
    var L = await lib(h), src = await L.PDFDocument.load(await h.readBuf(files[0])).catch(function(){ throw new Error('Couldn\'t read that PDF. If it has a password, unlock it first.'); });
    var P = {letter: [612, 792], a4: [595.28, 841.89], legal: [612, 1008]}[o.s], m = +o.m, out = await L.PDFDocument.create(), pages = src.getPages(), emb = await out.embedPages(pages);
    emb.forEach(function(e, i){ var rot = pages[i].getRotation().angle % 180 !== 0, w = rot ? e.height : e.width, hh = rot ? e.width : e.height, land = w > hh, W = land ? P[1] : P[0], H = land ? P[0] : P[1];
      var f = Math.min((W - 2 * m) / w, (H - 2 * m) / hh), pg = out.addPage([W, H]), dw = w * f, dh = hh * f, x0 = (W - dw) / 2, y0 = (H - dh) / 2, a = pages[i].getRotation().angle % 360;
      if (!a) pg.drawPage(e, {x: x0, y: y0, width: dw, height: dh});
      else if (a === 90) pg.drawPage(e, {x: x0, y: y0 + dh, width: dh, height: dw, rotate: L.degrees(-90)});
      else if (a === 180) pg.drawPage(e, {x: x0 + dw, y: y0 + dh, width: dw, height: dh, rotate: L.degrees(180)});
      else pg.drawPage(e, {x: x0 + dw, y: y0, width: dh, height: dw, rotate: L.degrees(90)}); });
    ui.out(new Blob([await out.save()], {type: 'application/pdf'}), h.base(files[0].name) + '-' + o.s + '.pdf', {info: pages.length + ' pages', open: true});
  }});

/* ---------- Organize pages: thumbnails you can move, turn and remove ---------- */
add({id: 'organize-pdf', name: 'Organize PDF pages', cat: 'pdf', ic: '🗂️', aud: 'sw', kw: 'reorder pdf pages rearrange pdf move pages organize pdf rotate delete pages combine pdf visually',
  desc: 'See every page as a thumbnail, then move, turn or remove pages, add pages from other PDFs, and save one tidy file.', type: 'custom',
  mount: function(root, h){
    var pages = [], srcs = [], sel = -1;
    var inp = h.el('input', {type: 'file', accept: PDF, multiple: true, class: 'vh', id: 'opick'});
    var pick = h.el('label', {class: 'pick', for: 'opick'}, h.el('div', {class: 'plus', 'aria-hidden': 'true', text: '+'}), h.el('b', {text: 'Pick a PDF'}), h.el('span', {text: 'Add more PDFs any time to combine them'}));
    var grid = h.el('div', {style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;margin-top:12px'}), status = h.el('p', {class: 'status hide', 'aria-live': 'polite'});
    var bar = h.el('div', {class: 'btns hide'}, h.el('button', {class: 'btn', type: 'button', text: 'Save PDF', onclick: saveIt}), h.el('button', {class: 'btn g', type: 'button', text: 'Start over', onclick: function(){ pages = []; srcs = []; draw(); }}));
    root.append(h.el('div', {class: 'box'}, pick, inp, status, grid, bar), h.el('p', {class: 'note', text: 'Tap a page to pick it, then use its arrows to move it. The PDF never leaves your device.'}));
    inp.addEventListener('change', async function(){ var fs = Array.from(inp.files); inp.value = ''; for (var f of fs) await addPdf(f); });
    async function addPdf(f){
      try {
        status.className = 'status'; status.textContent = 'Opening ' + f.name + '…';
        var buf = await h.readBuf(f), doc = await openPdf(new File([buf.slice(0)], f.name), h), si = srcs.push({name: f.name, buf: buf}) - 1;
        if (pages.length + doc.numPages > 500) throw new Error('That would be over 500 pages. Split big files first.');
        for (var i = 1; i <= doc.numPages; i++) { status.textContent = f.name + ': page ' + i + ' of ' + doc.numPages; var r = await render(doc, i, 1, h), sc = Math.min(1, 220 / r.c.width), t = h.canvas(r.c.width * sc, r.c.height * sc); t.getContext('2d').drawImage(r.c, 0, 0, t.width, t.height); free(r.c); pages.push({s: si, i: i - 1, rot: 0, img: t.toDataURL('image/jpeg', .7)}); if (i % 6 === 0) draw(); }
        close(doc); status.textContent = pages.length + ' pages'; draw();
      } catch(e){ status.className = 'status err'; status.textContent = e.message; }
    }
    function mv(k, d){ var j = k + d; if (j < 0 || j >= pages.length) return; var t = pages[k]; pages[k] = pages[j]; pages[j] = t; sel = j; draw(); }
    function draw(){
      grid.replaceChildren(); bar.classList.toggle('hide', !pages.length);
      pick.querySelector('b').textContent = pages.length ? 'Add another PDF' : 'Pick a PDF';
      pages.forEach(function(p, k){
        var on = k === sel, im = h.el('img', {src: p.img, alt: 'Page ' + (k + 1), style: 'width:100%;display:block;border-radius:6px;box-shadow:0 1px 4px rgba(0,0,0,.18);transform:rotate(' + p.rot + 'deg);transition:transform .2s;background:#fff'});
        var b = function(t, lab, fn){ return h.el('button', {class: 'btn g sm', type: 'button', 'aria-label': lab + ' page ' + (k + 1), text: t, style: 'padding:6px 0;min-width:0;flex:1', onclick: fn}); };
        grid.appendChild(h.el('div', {style: 'padding:6px;border-radius:10px;cursor:pointer;' + (on ? 'outline:3px solid var(--acc,#ff6b3d)' : 'outline:1px solid var(--line)'), onclick: function(e){ if (e.target.tagName !== 'BUTTON') { sel = on ? -1 : k; draw(); } }},
          h.el('div', {style: 'aspect-ratio:3/4;display:flex;align-items:center;justify-content:center;overflow:hidden'}, im),
          h.el('div', {style: 'text-align:center;font-size:13px;margin:4px 0', text: String(k + 1)}),
          on ? h.el('div', {style: 'display:flex;gap:4px'}, b('◀', 'Move back', function(){ mv(k, -1); }), b('⟳', 'Turn', function(){ p.rot = (p.rot + 90) % 360; draw(); }), b('✕', 'Remove', function(){ pages.splice(k, 1); sel = -1; draw(); }), b('▶', 'Move forward', function(){ mv(k, 1); })) : null));
      });
    }
    async function saveIt(){
      try {
        status.className = 'status'; status.textContent = 'Saving…';
        var L = await lib(h), out = await L.PDFDocument.create(), docs = [];
        for (var s = 0; s < srcs.length; s++) docs.push(await L.PDFDocument.load(srcs[s].buf, {ignoreEncryption: true}));
        for (var p of pages) { var cp = (await out.copyPages(docs[p.s], [p.i]))[0]; cp.setRotation(L.degrees((cp.getRotation().angle + p.rot) % 360)); out.addPage(cp); }
        h.save(new Blob([await out.save()], {type: 'application/pdf'}), (srcs.length === 1 ? h.base(srcs[0].name) + '-organized' : 'combined') + '.pdf');
        status.textContent = 'Saved ' + pages.length + ' pages.';
      } catch(e){ status.className = 'status err'; status.textContent = 'Couldn\'t save: ' + e.message; }
    }
  }});

/* ---------- Sign and fill: place a signature, text, dates and ticks on any PDF ---------- */
add({id: 'sign-pdf', name: 'Sign a PDF', cat: 'pdf', ic: '✍️', aud: 'w', kw: 'sign pdf online free e-sign pdf add signature to pdf fill out pdf type on pdf add text to pdf add date',
  desc: 'Draw or type your signature and place it on a PDF, then add your name, the date, ticks or any text. No account, no upload.', type: 'custom',
  mount: function(root, h){
    var doc = null, file = null, pg = 1, scale = 1, view = null, items = [], cur = -1, sig = null;
    var inp = h.el('input', {type: 'file', accept: PDF, class: 'vh', id: 'spick'});
    var pick = h.el('label', {class: 'pick', for: 'spick'}, h.el('div', {class: 'plus', 'aria-hidden': 'true', text: '+'}), h.el('b', {text: 'Pick a PDF to sign'}), h.el('span', {text: 'Stays on your device'}));
    var cv = h.el('canvas', {style: 'width:100%;display:block;background:#fff;border-radius:6px;box-shadow:0 1px 6px rgba(0,0,0,.2)'});
    var layer = h.el('div', {style: 'position:absolute;inset:0;touch-action:none'}), stage = h.el('div', {style: 'position:relative;margin-top:10px'}, cv, layer);
    var nav = h.el('div', {class: 'btns', style: 'align-items:center'}, h.el('button', {class: 'btn g sm', type: 'button', text: '◀ Page', onclick: function(){ go(pg - 1); }}), h.el('b', {style: 'flex:1;text-align:center'}), h.el('button', {class: 'btn g sm', type: 'button', text: 'Page ▶', onclick: function(){ go(pg + 1); }}));
    var tools = h.el('div', {class: 'btns'},
      h.el('button', {class: 'btn', type: 'button', text: '✍️ Signature', onclick: function(){ pad.classList.toggle('hide'); }}),
      h.el('button', {class: 'btn g', type: 'button', text: 'Aa Text', onclick: function(){ tbox.classList.toggle('hide'); if (!tbox.classList.contains('hide')) tin.focus(); }}),
      h.el('button', {class: 'btn g', type: 'button', text: '📅 Date', onclick: function(){ put(txtImg(new Date().toLocaleDateString()), 'text'); }}),
      h.el('button', {class: 'btn g', type: 'button', text: '✓', 'aria-label': 'Tick', onclick: function(){ put(txtImg('✓', 1), 'text'); }}),
      h.el('button', {class: 'btn g', type: 'button', text: '✗', 'aria-label': 'Cross', onclick: function(){ put(txtImg('✗', 1), 'text'); }}));
    var sizeR = h.el('input', {type: 'range', min: 20, max: 400, value: 100, 'aria-label': 'Size', oninput: function(){ if (cur >= 0) { items[cur].k = sizeR.value / 100; place(); } }});
    var edit = h.el('div', {class: 'btns hide', style: 'align-items:center'}, h.el('span', {text: 'Size'}), sizeR, h.el('button', {class: 'btn g sm', type: 'button', text: 'Remove', onclick: function(){ if (cur >= 0) { items.splice(cur, 1); cur = -1; place(); } }}));
    /* signature pad */
    var sc = h.el('canvas', {width: 900, height: 300, style: 'width:100%;background:#fff;border-radius:10px;touch-action:none;box-shadow:inset 0 0 0 1px var(--line)', 'aria-label': 'Draw your signature'}), sx = sc.getContext('2d'), drawing = false, last = null;
    sx.lineCap = sx.lineJoin = 'round'; sx.lineWidth = 6; sx.strokeStyle = '#111';
    function spt(e){ var r = sc.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * sc.width, (e.clientY - r.top) / r.height * sc.height]; }
    sc.addEventListener('pointerdown', function(e){ sc.setPointerCapture(e.pointerId); drawing = true; last = spt(e); });
    sc.addEventListener('pointermove', function(e){ if (!drawing) return; var p = spt(e); sx.beginPath(); sx.moveTo(last[0], last[1]); sx.lineTo(p[0], p[1]); sx.stroke(); last = p; });
    sc.addEventListener('pointerup', function(){ drawing = false; });
    var typed = h.el('input', {type: 'text', placeholder: 'Or type your name', 'aria-label': 'Type your name', style: 'width:100%'});
    var pad = h.el('div', {class: 'box hide'}, h.el('b', {text: 'Draw your signature'}), h.el('div', {style: 'margin:8px 0'}, sc), h.el('div', {class: 'inp'}, typed),
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Use it', onclick: function(){
        var c = typed.value.trim() ? txtImg(typed.value.trim(), 0, 1) : trim(sc); if (!c) return h.toast('Draw or type your signature first');
        sig = c; pad.classList.add('hide'); put(sig, 'sig'); }}),
        h.el('button', {class: 'btn g', type: 'button', text: 'Clear', onclick: function(){ sx.clearRect(0, 0, sc.width, sc.height); typed.value = ''; }})));
    var tin = h.el('input', {type: 'text', placeholder: 'Your name, an address, an answer…', 'aria-label': 'Text to add', style: 'width:100%', onkeydown: function(e){ if (e.key === 'Enter') addT(); }});
    function addT(){ var t = tin.value.trim(); if (!t) return h.toast('Type something first'); put(txtImg(t), 'text'); tin.value = ''; tbox.classList.add('hide'); }
    var tbox = h.el('div', {class: 'box hide'}, h.el('div', {class: 'inp'}, tin), h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Add to page', onclick: addT})));
    var status = h.el('p', {class: 'status hide', 'aria-live': 'polite'}), work = h.el('div', {class: 'hide'}, tools, pad, tbox, edit, nav, stage,
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save signed PDF', onclick: saveIt})));
    root.append(h.el('div', {class: 'box'}, pick, inp, status, work), h.el('p', {class: 'note', text: 'Tap a button to add something, drag it into place, and use Size to make it fit. Your signature and PDF never leave your device. A drawn signature is an electronic signature; some official forms ask for a handwritten one or a certified e-signature service.'}));
    inp.addEventListener('change', async function(){
      var f = inp.files[0]; inp.value = ''; if (!f) return;
      try { status.className = 'status'; status.textContent = 'Opening…'; file = f; if (doc) close(doc); doc = await openPdf(f, h); items = []; cur = -1; pick.querySelector('b').textContent = f.name; status.className = 'status hide'; work.classList.remove('hide'); await go(1); }
      catch(e){ status.className = 'status err'; status.textContent = e.message; }
    });
    async function go(n){ if (!doc || n < 1 || n > doc.numPages) return; pg = n; nav.querySelector('b').textContent = 'Page ' + pg + ' of ' + doc.numPages;
      var p = await doc.getPage(pg), w = Math.min(1600, (stage.clientWidth || 600) * 2); scale = w / p.getViewport({scale: 1}).width; view = p.getViewport({scale: scale});
      cv.width = view.width; cv.height = view.height; var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); await p.render({canvasContext: x, viewport: view}).promise; cur = -1; place(); }
    function trim(c){ var x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data, a = c.width, b = c.height, e = 0, f = 0; for (var y = 0; y < c.height; y++) for (var xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 20) { a = Math.min(a, xx); b = Math.min(b, y); e = Math.max(e, xx); f = Math.max(f, y); } if (e <= a) return null; var o = h.canvas(e - a + 12, f - b + 12); o.getContext('2d').drawImage(c, a - 6, b - 6, o.width, o.height, 0, 0, o.width, o.height); return o; }
    function txtImg(t, sym, script){ var fs = 96, font = script ? 'italic ' + fs + 'px "Snell Roundhand","Segoe Script","Brush Script MT",cursive' : (sym ? 'bold ' : '') + fs + 'px -apple-system,"Segoe UI",Helvetica,Arial,sans-serif', m = h.canvas(10, 10).getContext('2d'); m.font = font;
      var c = h.canvas(m.measureText(t).width + 24, fs * 1.4), x = c.getContext('2d'); x.font = font; x.fillStyle = script ? '#12236b' : '#111'; x.textBaseline = 'middle'; x.fillText(t, 12, c.height / 2); return c; }
    function put(c, kind){ if (!view) return; var w = kind === 'sig' ? view.width * .3 : c.width / 96 * 14 * scale; items.push({p: pg, c: c, url: c.toDataURL('image/png'), x: (view.width - w) / 2, y: view.height * .45, w0: w, k: 1}); cur = items.length - 1; sizeR.value = 100; place(); }
    function place(){
      layer.replaceChildren(); edit.classList.toggle('hide', cur < 0); var f = cv.clientWidth / cv.width || 1;
      items.forEach(function(it, i){ if (it.p !== pg) return; var w = it.w0 * it.k, hh = w * it.c.height / it.c.width;
        var im = h.el('img', {src: it.url, alt: '', draggable: 'false', style: 'position:absolute;left:' + it.x * f + 'px;top:' + it.y * f + 'px;width:' + w * f + 'px;height:' + hh * f + 'px;cursor:move;touch-action:none;' + (i === cur ? 'outline:2px dashed #ff6b3d;outline-offset:3px' : '')});
        var st = null; im.addEventListener('pointerdown', function(e){ e.preventDefault(); im.setPointerCapture(e.pointerId); cur = i; sizeR.value = Math.round(it.k * 100); edit.classList.remove('hide'); st = [e.clientX, e.clientY, it.x, it.y]; layer.querySelectorAll('img').forEach(function(z){ z.style.outline = z === im ? '2px dashed #ff6b3d' : ''; }); });
        im.addEventListener('pointermove', function(e){ if (!st) return; it.x = Math.max(-w / 2, Math.min(view.width - w / 2, st[2] + (e.clientX - st[0]) / f)); it.y = Math.max(-hh / 2, Math.min(view.height - hh / 2, st[3] + (e.clientY - st[1]) / f)); im.style.left = it.x * f + 'px'; im.style.top = it.y * f + 'px'; });
        im.addEventListener('pointerup', function(){ st = null; });
        layer.appendChild(im); });
    }
    window.addEventListener('resize', h.debounce(place, 100));
    async function saveIt(){
      if (!items.length) return h.toast('Add your signature or some text first');
      try {
        status.className = 'status'; status.textContent = 'Saving…';
        var L = await lib(h), out = await L.PDFDocument.load(await h.readBuf(file), {ignoreEncryption: true});
        for (var it of items) {
          var p = await doc.getPage(it.p), v = p.getViewport({scale: scale}), page = out.getPage(it.p - 1), png = await out.embedPng(it.url), w = it.w0 * it.k, hh = w * it.c.height / it.c.width;
          var a = v.convertToPdfPoint(it.x, it.y + hh), rot = (p.rotate || 0) % 360;
          page.drawImage(png, {x: a[0], y: a[1], width: w / scale, height: hh / scale, rotate: L.degrees(rot)});
        }
        h.save(new Blob([await out.save()], {type: 'application/pdf'}), h.base(file.name) + '-signed.pdf'); status.textContent = 'Saved.';
      } catch(e){ status.className = 'status err'; status.textContent = 'Couldn\'t save: ' + e.message; }
    }
  }});

/* ---------- Fill a PDF form's own boxes ---------- */
add({id: 'fill-pdf-form', name: 'Fill in a PDF form', cat: 'pdf', ic: '📝', aud: 'w', kw: 'fill pdf form online free fillable pdf fill out form on phone pdf form filler',
  desc: 'Type into a fillable PDF form\'s own boxes, tick its checkboxes, and save a finished copy you can send.', type: 'file', accept: PDF, pick: 'Pick a fillable PDF',
  opts: [{k: 'fl', t: 'check', l: 'Lock the answers (flatten) when saving', d: true}],
  run: async function(files, o, ui, h){
    var L = await lib(h), d = await L.PDFDocument.load(await h.readBuf(files[0]), {ignoreEncryption: true}).catch(function(){ throw new Error('Couldn\'t read that PDF.'); });
    var form = d.getForm(), fields = form.getFields();
    if (!fields.length) throw new Error('This PDF has no fillable boxes. Use Sign a PDF to type your answers anywhere on the page instead.');
    var rows = h.el('div', {class: 'row'}), vals = [];
    fields.forEach(function(f, i){
      var name = f.getName().replace(/[._]+/g, ' ').replace(/\s+/g, ' ').trim(), kind = f.constructor.name, w;
      if (f instanceof L.PDFCheckBox) { var on = f.isChecked(); w = h.el('button', {type: 'button', class: 'tog', 'aria-pressed': on ? 'true' : 'false', onclick: function(){ var v = w.getAttribute('aria-pressed') !== 'true'; w.setAttribute('aria-pressed', String(v)); }}, h.el('i'), name); vals.push(function(){ w.getAttribute('aria-pressed') === 'true' ? f.check() : f.uncheck(); }); rows.appendChild(h.el('div', {class: 'f w'}, w)); return; }
      if (f instanceof L.PDFDropdown || f instanceof L.PDFOptionList || f instanceof L.PDFRadioGroup) {
        var opts = f.getOptions(), s = h.el('select', {id: 'pf' + i}, [h.el('option', {value: '', text: '—'})].concat(opts.map(function(x){ return h.el('option', {value: x, text: x}); })));
        var cv = f.getSelected ? f.getSelected() : null; s.value = Array.isArray(cv) ? (cv[0] || '') : (cv || '');
        vals.push(function(){ if (!s.value) return; f.select(s.value); }); rows.appendChild(h.el('div', {class: 'f w'}, h.el('label', {for: 'pf' + i, text: name}), h.el('div', {class: 'inp'}, s))); return;
      }
      if (f instanceof L.PDFTextField) {
        var multi = f.isMultiline(), t = multi ? h.el('textarea', {id: 'pf' + i, class: 'ta', rows: 3}) : h.el('input', {id: 'pf' + i, type: 'text'}); t.value = f.getText() || '';
        var max = f.getMaxLength(); if (max) t.maxLength = max;
        vals.push(function(){ f.setText(t.value); }); rows.appendChild(h.el('div', {class: 'f w'}, h.el('label', {for: 'pf' + i, text: name}), multi ? t : h.el('div', {class: 'inp'}, t))); return;
      }
    });
    if (!vals.length) throw new Error('This form only has signature or button boxes. Use Sign a PDF to sign it.');
    ui.node(h.el('div', {class: 'oc'}, h.el('b', {text: vals.length + ' boxes to fill'}), rows, h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Save filled PDF', onclick: async function(){
      try { vals.forEach(function(fn){ fn(); }); var fin = d; if (o.fl) { form.flatten(); fin = await L.PDFDocument.create(); (await fin.copyPages(d, d.getPageIndices())).forEach(function(pp){ fin.addPage(pp); }); } h.save(new Blob([await fin.save()], {type: 'application/pdf'}), h.base(files[0].name) + '-filled.pdf'); }
      catch(e){ ui.status(/WinAnsi|encode/i.test(e.message) ? 'One of the answers has a character this form\'s font can\'t show (like an emoji or a non-Latin letter). Remove it and save again.' : 'Couldn\'t save: ' + e.message, true); }
    }}))));
    return 'Fill in the boxes below, then save.';
  }});
})();
