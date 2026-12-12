/* QR and barcode scanner (zxing-wasm, MIT, wrapping zxing-cpp, Apache-2.0; the browser's own BarcodeDetector when it has one) and barcode maker (JsBarcode, MIT). */
(function(){
var add = TB.add.bind(TB);
function V(p){ return location.origin + TB.base + '/a/v/' + p; }
var zx = null;
function zxing(h){
  return zx || (zx = h.loadScript('/a/v/zxing.js').then(function(){ return fetch(V('zxing_reader.wasm')); }).then(function(r){ if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(function(b){ return window.ZXingWASM.prepareZXingModule({overrides: {wasmBinary: b}, fireImmediately: true}); }).then(function(){ return window.ZXingWASM; })
    .catch(function(){ zx = null; throw new Error('Could not load the scanner. Check your connection and try again.'); }));
}
function nice(f){ return String(f || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/^qr ?code$/i, 'QR code').replace(/^([A-Za-z]+)(\d+)$/, '$1 $2'); }
/* What a code holds, in plain words, with the right buttons */
function explain(t, h){
  var box = h.el('div'), m;
  function row(k, v){ return h.el('div', {class: 'stat', style: 'cursor:pointer', title: 'Tap to copy', onclick: function(){ h.copy(v); }}, h.el('small', {text: k}), h.el('b', {text: v})); }
  if ((m = /^WIFI:(.*)$/i.exec(t))) { var f = {}; m[1].replace(/([TSPH]):((?:\\.|[^;])*);/gi, function(_, k, v){ f[k.toUpperCase()] = v.replace(/\\(.)/g, '$1'); }); box.append(h.el('p', {class: 'note', text: 'Wi-Fi network'}), h.el('div', {class: 'res'}, row('Network', f.S || ''), row('Password', f.P || '(none)'), row('Security', f.T || 'open'))); return box; }
  if (/^https?:\/\//i.test(t)) { var u; try { u = new URL(t); } catch(e){} box.append(h.el('p', {class: 'note', text: u ? 'Link to ' + u.hostname + '. Check the address before you open it.' : 'Link'}), u ? h.el('a', {class: 'btn', href: u.href, target: '_blank', rel: 'noopener noreferrer nofollow', text: 'Open ' + u.hostname}) : null); return box; }
  if (/^mailto:/i.test(t)) { box.append(h.el('a', {class: 'btn', href: t, text: 'Write email'})); return box; }
  if (/^(tel|sms|smsto):/i.test(t)) { box.append(h.el('a', {class: 'btn', href: t.replace(/^smsto:/i, 'sms:'), text: /^tel/i.test(t) ? 'Call ' + t.slice(4) : 'Text'})); return box; }
  if (/^BEGIN:VCARD/i.test(t)) { var fn = /\nFN:(.*)/i.exec(t), tel = /\nTEL[^:]*:(.*)/i.exec(t), em = /\nEMAIL[^:]*:(.*)/i.exec(t); box.append(h.el('p', {class: 'note', text: 'Contact card'}), h.el('div', {class: 'res'}, fn ? row('Name', fn[1].trim()) : null, tel ? row('Phone', tel[1].trim()) : null, em ? row('Email', em[1].trim()) : null), h.el('button', {class: 'btn g', type: 'button', text: 'Save contact', onclick: function(){ h.save(new Blob([t], {type: 'text/vcard'}), 'contact.vcf'); }})); return box; }
  if (/^\d{8,14}$/.test(t)) { box.append(h.el('p', {class: 'note', text: 'A product number (barcode). Search it to see what it is.'})); return box; }
  return box;
}
function result(t, fmt, h){
  return h.el('div', {class: 'oc'}, h.el('div', {class: 'meta'}, h.el('span', {text: nice(fmt) || 'Code'}), h.el('b', {text: new Date().toLocaleTimeString()})),
    h.el('div', {class: 'big-out', style: 'font-size:18px;word-break:break-all;text-align:left', text: t}), explain(t, h),
    h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn g', type: 'button', text: 'Copy', onclick: function(){ h.copy(t); }})));
}
async function decode(src, h){
  if ('BarcodeDetector' in window) { try { var bd = new window.BarcodeDetector(), r = await bd.detect(src); if (r.length) return r.map(function(x){ return {t: x.rawValue, f: x.format}; }); } catch(e){} }
  var Z = await zxing(h), c = src;
  if (!(src instanceof HTMLCanvasElement)) { c = h.canvas(src.videoWidth || src.naturalWidth || src.width, src.videoHeight || src.naturalHeight || src.height); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); }
  var out = await Z.readBarcodes(c.getContext('2d').getImageData(0, 0, c.width, c.height), {tryHarder: true, maxNumberOfSymbols: 4});
  return out.filter(function(x){ return x.isValid !== false && x.text; }).map(function(x){ return {t: x.text, f: x.format}; });
}

add({id: 'qr-code-scanner', name: 'QR code and barcode scanner', cat: 'dev', ic: '📷', aud: 'swc', kw: 'qr code scanner online scan qr code from image barcode scanner read qr from screenshot scan wifi qr',
  desc: 'Scan a QR code or barcode with your camera, or read one from a photo or screenshot. Shows links, Wi-Fi passwords and contacts in plain words.', type: 'custom',
  mount: function(root, h){
    var video = h.el('video', {playsinline: true, muted: true, style: 'width:100%;border-radius:12px;background:#000;display:none;max-height:60vh;object-fit:cover'});
    var outs = h.el('div', {class: 'outs'}), status = h.el('p', {class: 'status hide', 'aria-live': 'polite'}), stream = null, seen = {}, timer = 0;
    var inp = h.el('input', {type: 'file', accept: 'image/*', class: 'vh', id: 'qpick'});
    var camBtn = h.el('button', {class: 'btn', type: 'button', text: '📷 Scan with camera', onclick: function(){ stream ? stop() : start(); }});
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'btns', style: 'margin-top:0'}, camBtn, h.el('label', {class: 'btn g', for: 'qpick', text: '🖼️ Read from a photo'})), inp, video, status, outs),
      h.el('p', {class: 'note', text: 'Everything is read on your device. Before opening a link from a code, check that the address is one you expect: fake QR codes are a common scam.'}));
    function say(t, err){ status.className = 'status' + (t ? '' : ' hide') + (err ? ' err' : ''); status.textContent = t || ''; }
    function show(list){ var any = false; list.forEach(function(r){ if (seen[r.t]) return; seen[r.t] = 1; any = true; outs.prepend(result(r.t, r.f, h)); }); if (any && navigator.vibrate) navigator.vibrate(60); return any; }
    async function start(){
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('This browser can\'t use the camera here. Take a photo of the code and use Read from a photo.');
        say('Starting the camera…'); stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1280}, height: {ideal: 720}}, audio: false});
        video.srcObject = stream; video.style.display = 'block'; await video.play(); camBtn.textContent = 'Stop camera'; say('Point the camera at a code.');
        if (!('BarcodeDetector' in window)) await zxing(h);
        loop();
      } catch(e){ stop(); say(e && e.name === 'NotAllowedError' ? 'Camera access was blocked. Allow the camera for this site in your browser settings, or use Read from a photo.' : e.message || 'The camera could not start.', true); }
    }
    async function loop(){ if (!stream) return; try { if (video.readyState >= 2) { var r = await decode(video, h); if (r.length && show(r)) say('Found it. Keep scanning, or stop the camera.'); } } catch(e){} timer = setTimeout(loop, 250); }
    function stop(){ clearTimeout(timer); if (stream) stream.getTracks().forEach(function(t){ t.stop(); }); stream = null; video.style.display = 'none'; camBtn.textContent = '📷 Scan with camera'; }
    inp.addEventListener('change', async function(){
      var f = inp.files[0]; inp.value = ''; if (!f) return;
      try { say('Reading…'); var im = await h.loadImg(f), sc = Math.min(1, 2400 / Math.max(im.width, im.height)), c = h.canvas(im.width * sc, im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        var r = await decode(c, h); seen = {}; if (!r.length) return say('No code found in that picture. Try a closer, sharper photo.', true); show(r); say(r.length === 1 ? 'Found 1 code.' : 'Found ' + r.length + ' codes.'); }
      catch(e){ say(e.message, true); }
    });
    window.addEventListener('pagehide', stop);
  }});

var BFMT = [['CODE128', 'Code 128 (any text)'], ['EAN13', 'EAN-13 (products)'], ['UPC', 'UPC-A (US products)'], ['EAN8', 'EAN-8'], ['CODE39', 'Code 39'], ['ITF14', 'ITF-14 (cartons)'], ['codabar', 'Codabar (libraries)']];
add({id: 'barcode-generator', name: 'Barcode generator', cat: 'dev', ic: '▥', aud: 'wc', kw: 'barcode generator free make barcode upc ean code 128 label inventory barcode png svg',
  desc: 'Make a scannable barcode (Code 128, UPC, EAN and more) for labels, inventory or a class library, and save it as a PNG or SVG.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'v', d: 'BOONE-0042'}, {k: 'f', d: 'CODE128'}, {k: 't', d: true}], st.get());
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.style.maxWidth = '100%'; svg.style.height = 'auto'; var err = h.el('p', {class: 'err hide'}), wrap = h.el('div', {style: 'background:#fff;border-radius:12px;padding:14px;text-align:center;overflow:auto'}, svg);
    var fields = [{k: 'v', t: 'text', l: 'What the barcode says', wide: true}, {k: 'f', t: 'sel', l: 'Type', ch: BFMT}, {k: 't', t: 'check', l: 'Show the text under it'}];
    var hint = h.el('p', {class: 'note'});
    root.append(h.el('div', {class: 'box'}, h.form(fields, o, draw, st)), h.el('div', {class: 'box'}, wrap, err, hint, h.el('div', {class: 'btns'},
      h.el('button', {class: 'btn', type: 'button', text: 'Save PNG', onclick: png}), h.el('button', {class: 'btn g', type: 'button', text: 'Save SVG', onclick: function(){ h.save(new Blob([new XMLSerializer().serializeToString(svg)], {type: 'image/svg+xml'}), 'barcode.svg'); }}))));
    var HINT = {EAN13: 'EAN-13 takes 12 digits (the 13th check digit is added for you). Real store products need numbers from GS1.', UPC: 'UPC-A takes 11 digits (the check digit is added for you). Real store products need numbers from GS1.', EAN8: 'EAN-8 takes 7 digits.', ITF14: 'ITF-14 takes 13 digits.', CODE39: 'Code 39: capital letters, digits and - . $ / + % space.', codabar: 'Codabar: digits and - $ : / . +, starting and ending with A, B, C or D (like A12345B).', CODE128: 'Code 128 holds any letters, numbers and symbols. Most scanners read it.'};
    var ok = true;
    function draw(){ hint.textContent = HINT[o.f] || ''; h.loadScript('/a/v/jsbarcode.js').then(function(){ ok = true;
      try { window.JsBarcode(svg, String(o.v || ''), {format: o.f, displayValue: !!o.t, margin: 10, height: 90, fontSize: 18, background: '#ffffff', valid: function(v){ ok = v; }}); } catch(e){ ok = false; }
      err.classList.toggle('hide', ok); err.textContent = ok ? '' : 'That text doesn\'t fit this barcode type. ' + (HINT[o.f] || ''); svg.style.opacity = ok ? 1 : .15; }); }
    function png(){ if (!ok) return h.toast('Fix the barcode text first'); var s = new XMLSerializer().serializeToString(svg), im = new Image(), w = +svg.getAttribute('width') || 300, hh = +svg.getAttribute('height') || 140;
      im.onload = function(){ var c = h.canvas(w * 3, hh * 3), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); h.blob(c, 'image/png').then(function(b){ h.save(b, 'barcode.png'); }); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }
    draw();
  }});
})();
