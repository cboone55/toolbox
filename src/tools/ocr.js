/* Text recognition (OCR) with Tesseract.js (Apache-2.0) and tessdata_best_int language files (Apache-2.0), all served from our site and run on the device. */
(function(){
var LANGS = [['eng', 'English'], ['spa', 'Spanish'], ['fra', 'French'], ['deu', 'German'], ['por', 'Portuguese']];
TB.ocrLangs = LANGS;
function V(p){ return location.origin + TB.base + '/a/v/' + p; }
/* Scanner look: divide out the uneven lighting (a blurred copy of the page), then stretch contrast; black & white also thresholds. */
function clean(x, w, h0, bw){
  var d = x.getImageData(0, 0, w, h0), a = d.data, n = w * h0, g = new Float32Array(n), i;
  for (i = 0; i < n; i++) g[i] = a[i * 4] * .299 + a[i * 4 + 1] * .587 + a[i * 4 + 2] * .114;
  var r = Math.max(8, Math.round(Math.max(w, h0) / 40)), S = new Float64Array((w + 1) * (h0 + 1));
  for (var y = 0; y < h0; y++) { var row = 0; for (var xx = 0; xx < w; xx++) { row += g[y * w + xx]; S[(y + 1) * (w + 1) + xx + 1] = S[y * (w + 1) + xx + 1] + row; } }
  var out = new Float32Array(n);
  for (y = 0; y < h0; y++) for (xx = 0; xx < w; xx++) {
    var x0 = Math.max(0, xx - r), x1 = Math.min(w, xx + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h0, y + r + 1);
    var m = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    var bg = Math.max(m, 1), v = g[y * w + xx] / bg * 235;
    out[y * w + xx] = bw ? (g[y * w + xx] < m * .82 ? 0 : 255) : Math.max(0, Math.min(255, (v - 40) * 255 / 175));
  }
  for (i = 0; i < n; i++) a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = out[i];
  x.putImageData(d, 0, 0);
}
TB.scanClean = clean;
function simd(){ try { return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11])); } catch(e){ return false; } }
// The engine's .wasm sits next to worker.min.js: Emscripten looks for it beside the worker script.
TB.ocr = {
  worker: async function(lang, h, prog){
    await h.loadScript('/a/v/tesseract.min.js');
    try {
      return await window.Tesseract.createWorker(lang, 1, {workerPath: V('worker.min.js'), corePath: V(simd() ? 'tesseract-core-simd-lstm.js' : 'tesseract-core-lstm.js'), langPath: V('ocr/lang'), gzip: true, cacheMethod: 'write', workerBlobURL: false,
        logger: function(m){ if (prog && m && typeof m.progress === 'number' && m.status === 'recognizing text') prog(m.progress); }});
    } catch(e){ throw new Error('Text recognition could not start. Check your connection and try again.'); }
  }
};

TB.add({id: 'image-to-text', name: 'Image to text (OCR)', cat: 'image', ic: '🔤', aud: 'swc', kw: 'image to text ocr copy text from picture photo to text screenshot to text extract text from image scan to text',
  desc: 'Copy the words out of a photo, screenshot or scan: notes on a whiteboard, a page of a book, a sign or a receipt.', type: 'file', accept: 'image/*', multi: true, pick: 'Pick photos or screenshots', pickSub: 'Read on your device; nothing is uploaded',
  opts: [{k: 'l', t: 'sel', l: 'Language', d: 'eng', ch: LANGS}, {k: 'c', t: 'check', l: 'Clean up shadows first (photos of paper)', d: true}, {k: 'p', t: 'seg', l: 'Line breaks', d: 'keep', ch: [['keep', 'Keep as in picture'], ['join', 'Join into paragraphs']]}],
  working: 'Getting text recognition ready (a one-time download of a few MB)…',
  run: async function(files, o, ui, h, stale){
    var w = null, parts = [], conf = [], k = 0;
    try {
      w = await TB.ocr.worker(o.l, h, function(p){ ui.progress((k + p) / files.length); });
      for (k = 0; k < files.length; k++) {
        if (stale()) return; ui.status('Reading ' + (files.length > 1 ? 'picture ' + (k + 1) + ' of ' + files.length : files[k].name) + '…');
        var im = await h.loadImg(files[k]), s = Math.min(3, Math.max(1, 1600 / Math.max(im.width, im.height))), sc = Math.min(s, 4000 / Math.max(im.width, im.height)), c = h.canvas(im.width * sc, im.height * sc), x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); if (o.c) clean(x, c.width, c.height, false);
        var r = (await w.recognize(c)).data, t = (r.text || '').trim(); conf.push(r.confidence || 0);
        if (o.p === 'join') t = t.split(/\n\s*\n/).map(function(p){ return p.replace(/-\n(?=[a-z])/g, '').replace(/\s*\n\s*/g, ' '); }).join('\n\n');
        parts.push((files.length > 1 ? '--- ' + files[k].name + ' ---\n' : '') + t); c.width = 1;
      }
    } finally { if (w) w.terminate(); }
    var all = parts.join('\n\n').trim(), words = (all.match(/\S+/g) || []).length, avg = conf.reduce(function(a, b){ return a + b; }, 0) / (conf.length || 1);
    if (!words) throw new Error('No words were found. Try a sharper, brighter picture with the text straight, or pick the right language.');
    var ta = h.el('textarea', {class: 'ta', rows: 12, 'aria-label': 'Text from the picture'}); ta.value = all;
    ui.node(h.el('div', {class: 'oc'}, ta, h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy all', onclick: function(){ h.copy(ta.value); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Save as .txt', onclick: function(){ h.save(new Blob([ta.value], {type: 'text/plain'}), 'text.txt'); }}))));
    return h.n(words) + ' words found.' + (avg < 70 ? ' The picture was hard to read, so check the text: a sharper photo taken straight on helps.' : ' Give it a quick read; OCR can misread a letter here and there.') + ' Handwriting is hard for OCR; printed text works best.';
  }});
})();
