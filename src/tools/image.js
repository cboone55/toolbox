/* Photo and image tools. Everything is drawn on a canvas in the browser; files never leave the device. */
(function(){
var add = TB.add.bind(TB);
var IMG = 'image/*,.heic,.heif';
var FMT = [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']];
function ext(t){ return {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'}[t] || 'png'; }
function webpOK(){ var c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').indexOf('image/webp') > 0; }
function draw(im, w, h, bg){ var c = TB.h.canvas(w, h), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c; }
/* step down in halves for sharper big reductions */
function scale(im, w, h, bg){
  var sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height, src = im;
  while (sw / 2 > w * 1.05 && sh / 2 > h * 1.05) { sw = Math.round(sw / 2); sh = Math.round(sh / 2); src = draw(src, sw, sh); }
  return draw(src, w, h, bg);
}
async function enc(c, type, q, h){ if (type === 'image/webp' && !webpOK()) type = 'image/jpeg'; return h.blob(c, type, type === 'image/png' ? undefined : q); }
async function toTarget(c, type, maxBytes, h){
  if (type === 'image/png') type = 'image/jpeg';
  var lo = .3, hi = .95, best = null;
  for (var i = 0; i < 7; i++) { var q = (lo + hi) / 2, b = await enc(c, type, q, h); if (b.size <= maxBytes) { best = b; lo = q; } else hi = q; }
  var cur = c;
  while (!best && cur.width > 200) { cur = scale(cur, cur.width * .8, cur.height * .8); var b2 = await enc(cur, type, .7, h); if (b2.size <= maxBytes) best = b2; }
  return best || enc(cur, type, .5, h);
}
function bgFor(type, o){ return type === 'image/jpeg' ? (o && o.bg) || '#ffffff' : null; }
TB.img = {scale: scale, enc: enc, draw: draw, ext: ext, toTarget: toTarget};

add({id: 'image-resizer', name: 'Resize image', cat: 'image', ic: '📐', aud: 'csw', kw: 'resize photo picture dimensions pixels smaller bigger width height', rel: ['image-compressor', 'crop-image', 'social-image-sizes'],
  desc: 'Make photos smaller or bigger by pixels or percent. Many at once, nothing uploaded.', type: 'file', accept: IMG, multi: true, pick: 'Pick photos',
  opts: [{k: 'm', t: 'seg', l: 'Resize by', d: 'w', ch: [['w', 'Width'], ['h', 'Height'], ['p', 'Percent'], ['long', 'Longest side']]}, {k: 'v', l: 'Size', d: 1080, u: 'px or %'}, {k: 'f', t: 'sel', l: 'Save as', d: 'same', ch: [['same', 'Same type']].concat(FMT)}, {k: 'q', t: 'range', l: 'Quality', d: 88, min: 40, max: 100, u: '%', show: function(o){ return o.f !== 'image/png'; }}],
  run: async function(files, o, ui, h, stale){
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; ui.progress(i / files.length);
      var im = await h.loadImg(files[i]), W = im.naturalWidth, H = im.naturalHeight, v = h.num(o.v) || 1080, w, hh;
      if (o.m === 'p') { w = W * v / 100; hh = H * v / 100; } else if (o.m === 'h') { hh = v; w = W * v / H; } else if (o.m === 'long') { var k = v / Math.max(W, H); w = W * k; hh = H * k; } else { w = v; hh = H * v / W; }
      w = Math.min(w, 16384); hh = Math.min(hh, 16384);
      var type = o.f === 'same' ? (/png|webp/.test(files[i].type) ? files[i].type : 'image/jpeg') : o.f;
      var b = await enc(scale(im, w, hh, bgFor(type)), type, o.q / 100, h);
      ui.out(b, h.base(files[i].name) + '-' + Math.round(w) + 'x' + Math.round(hh) + '.' + ext(type), {info: Math.round(w) + '×' + Math.round(hh)});
    }
  }});

add({id: 'image-compressor', name: 'Compress image', cat: 'image', ic: '🗜️', aud: 'csw', kw: 'compress jpg png reduce photo file size smaller kb mb upload limit email', rel: ['image-resizer', 'shrink-video'],
  desc: 'Shrink photo file size to fit an upload limit or email, and keep it looking sharp.', type: 'file', accept: IMG, multi: true, pick: 'Pick photos',
  opts: [{k: 't', t: 'seg', l: 'Make each photo', d: '500', ch: [['1000', 'Under 1 MB'], ['500', 'Under 500 KB'], ['200', 'Under 200 KB'], ['100', 'Under 100 KB'], ['q', 'Pick quality']]}, {k: 'q', t: 'range', l: 'Quality', d: 75, min: 20, max: 95, u: '%', show: function(o){ return o.t === 'q'; }}, {k: 'mx', t: 'seg', l: 'Also limit size', d: '2560', ch: [['0', 'Keep size'], ['2560', '2560 px'], ['1920', '1920 px'], ['1280', '1280 px']]}],
  run: async function(files, o, ui, h, stale){
    var saved = 0, before = 0;
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; ui.progress(i / files.length);
      var f = files[i], im = await h.loadImg(f), W = im.naturalWidth, H = im.naturalHeight, mx = +o.mx, k = mx && Math.max(W, H) > mx ? mx / Math.max(W, H) : 1;
      var type = f.type === 'image/webp' ? 'image/webp' : 'image/jpeg', c = scale(im, W * k, H * k, type === 'image/jpeg' ? '#fff' : null);
      var b = o.t === 'q' ? await enc(c, type, o.q / 100, h) : await toTarget(c, type, +o.t * 1000, h);
      if (b.size >= f.size && k === 1 && /jpe?g|webp/.test(f.type)) b = f;
      before += f.size; saved += f.size - b.size;
      ui.out(b, h.base(f.name) + '-small.' + ext(b.type || type), {info: h.size(f.size) + ' → ', note: b === f ? 'This photo was already small, so it was kept as it is.' : null});
    }
    if (before) return 'Saved ' + h.size(Math.max(0, saved)) + ' (' + Math.round(Math.max(0, saved) / before * 100) + '% smaller).';
  }});

add({id: 'image-converter', name: 'Convert image (JPG, PNG, WebP)', cat: 'image', ic: '🔄', aud: 'csw', kw: 'convert png to jpg jpg to png webp to jpg webp to png image format change',
  desc: 'Change photos between JPG, PNG and WebP. Pick many at once.', type: 'file', accept: IMG, multi: true, pick: 'Pick images',
  opts: [{k: 'f', t: 'seg', l: 'Change to', d: 'image/jpeg', ch: FMT}, {k: 'q', t: 'range', l: 'Quality', d: 92, min: 40, max: 100, u: '%', show: function(o){ return o.f !== 'image/png'; }}, {k: 'bg', t: 'color', l: 'Background for see-through parts', d: '#ffffff', show: function(o){ return o.f === 'image/jpeg'; }}],
  run: async function(files, o, ui, h, stale){
    for (var i = 0; i < files.length; i++) { if (stale()) return; ui.progress(i / files.length); var im = await h.loadImg(files[i]); var b = await enc(draw(im, im.naturalWidth, im.naturalHeight, bgFor(o.f, o)), o.f, o.q / 100, h); ui.out(b, h.base(files[i].name) + '.' + ext(b.type), {info: im.naturalWidth + '×' + im.naturalHeight}); }
  }});

add({id: 'heic-to-jpg', name: 'HEIC to JPG', cat: 'image', ic: '🍏', aud: 'csw', kw: 'heic to jpg iphone photo convert heif jpeg',
  desc: 'Turn iPhone HEIC photos into JPGs that open everywhere. Works in Safari on iPhone and Mac.', type: 'file', accept: '.heic,.heif,image/heic,image/heif,image/*', multi: true, pick: 'Pick iPhone photos',
  about: 'Your browser decodes the photo itself, so this works where the browser can open HEIC (Safari on iPhone, iPad and Mac). Tip: on iPhone, the photo picker often hands over a JPG already.',
  opts: [{k: 'q', t: 'range', l: 'Quality', d: 92, min: 50, max: 100, u: '%'}],
  run: async function(files, o, ui, h, stale){ for (var i = 0; i < files.length; i++) { if (stale()) return; ui.progress(i / files.length); var im = await h.loadImg(files[i]); var b = await enc(draw(im, im.naturalWidth, im.naturalHeight, '#fff'), 'image/jpeg', o.q / 100, h); ui.out(b, h.base(files[i].name) + '.jpg', {info: im.naturalWidth + '×' + im.naturalHeight}); } }});

/* ---------- cropper: drag to move, slider or pinch to zoom ---------- */
function cropper(root, h, st, presets, opt){
  opt = opt || {};
  var o = h.defaults([{k: 'p', d: presets[0][0]}, {k: 'fit', d: 'crop'}, {k: 'bg', d: '#ffffff'}, {k: 'f', d: 'image/jpeg'}], st.get());
  if (!presets.some(function(p){ return p[0] === o.p; })) o.p = presets[0][0];
  var im = null, file = null, zoom = 1, cx = .5, cy = .5;
  var inp = h.el('input', {type: 'file', accept: IMG, class: 'vh', id: 'cpf'}), pick = h.el('label', {class: 'pick', for: 'cpf'}, h.el('div', {class: 'plus', text: '+'}), h.el('b', {text: 'Pick a photo'}), h.el('span', {text: 'Stays on your device'}));
  var cv = h.el('canvas', {'aria-label': 'Preview. Drag to move the photo.'}), stage = h.el('div', {class: 'stage hide'}, cv);
  var zr = h.el('input', {type: 'range', min: 1, max: 4, step: .01, value: 1, 'aria-label': 'Zoom'});
  var tools = h.el('div', {class: 'box hide'});
  function P(){ return presets.find(function(p){ return p[0] === o.p; }); }
  function size(){ var p = P(); if (p[2] === 'orig') return [im.naturalWidth, im.naturalHeight]; return [p[2], p[3]]; }
  function render(c, W, H){
    var x = c.getContext('2d'), iw = im.naturalWidth, ih = im.naturalHeight;
    x.clearRect(0, 0, W, H);
    if (o.fit === 'fit' || o.fit === 'blur') {
      if (o.fit === 'blur') { var s0 = Math.max(W / iw, H / ih); x.save(); x.filter = 'blur(' + Math.round(W / 30) + 'px) brightness(.85)'; x.drawImage(im, (W - iw * s0) / 2, (H - ih * s0) / 2, iw * s0, ih * s0); x.restore(); if (!('filter' in x)) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, W, H); } }
      else { x.fillStyle = o.bg; x.fillRect(0, 0, W, H); }
      var s1 = Math.min(W / iw, H / ih) * zoom; x.drawImage(im, (W - iw * s1) / 2 + (cx - .5) * W, (H - ih * s1) / 2 + (cy - .5) * H, iw * s1, ih * s1);
    } else {
      if (o.f === 'image/jpeg' || opt.circle) { x.fillStyle = o.bg; x.fillRect(0, 0, W, H); }
      var s = Math.max(W / iw, H / ih) * zoom, dw = iw * s, dh = ih * s;
      var mx = Math.max(0, dw - W), my = Math.max(0, dh - H);
      x.drawImage(im, -mx * cx, -my * cy, dw, dh);
    }
    if (opt.circle) { x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(W / 2, H / 2, Math.min(W, H) / 2, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; }
  }
  function preview(){
    if (!im) return; var sz = size(), k = Math.min(1, 900 / Math.max(sz[0], sz[1]));
    cv.width = Math.round(sz[0] * k); cv.height = Math.round(sz[1] * k); render(cv, cv.width, cv.height);
    stage.style.maxWidth = Math.min(100, sz[0] / sz[1] * 70) + 'vh'; stage.style.margin = '0 auto';
  }
  var drag = null, pts = {};
  cv.addEventListener('pointerdown', function(e){ cv.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; drag = {x: e.clientX, y: e.clientY, cx: cx, cy: cy, z: zoom, d: dist()}; });
  cv.addEventListener('pointermove', function(e){
    if (!drag || !pts[e.pointerId]) return; pts[e.pointerId] = [e.clientX, e.clientY];
    var r = cv.getBoundingClientRect(), n = Object.keys(pts).length;
    if (n >= 2 && drag.d) { zoom = Math.min(4, Math.max(1, drag.z * dist() / drag.d)); zr.value = zoom; }
    else { var sgn = (o.fit === 'crop') ? -1 : 1; cx = Math.min(o.fit === 'crop' ? 1 : 1.5, Math.max(o.fit === 'crop' ? 0 : -.5, drag.cx + sgn * (e.clientX - drag.x) / r.width * (o.fit === 'crop' ? 2 / zoom : 1))); cy = Math.min(o.fit === 'crop' ? 1 : 1.5, Math.max(o.fit === 'crop' ? 0 : -.5, drag.cy + sgn * (e.clientY - drag.y) / r.height * (o.fit === 'crop' ? 2 / zoom : 1))); }
    preview();
  });
  function up(e){ delete pts[e.pointerId]; drag = Object.keys(pts).length ? {x: 0, y: 0, cx: cx, cy: cy, z: zoom, d: dist()} : null; if (drag) { var k = Object.keys(pts)[0]; drag.x = pts[k][0]; drag.y = pts[k][1]; } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function dist(){ var k = Object.keys(pts); if (k.length < 2) return 0; var a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  zr.addEventListener('input', function(){ zoom = +zr.value; preview(); });
  inp.addEventListener('change', function(){ var f = inp.files[0]; inp.value = ''; if (!f) return; h.loadImg(f).then(function(i){ im = i; file = f; zoom = 1; zr.value = 1; cx = cy = .5; stage.classList.remove('hide'); tools.classList.remove('hide'); pick.querySelector('b').textContent = f.name; pick.querySelector('span').textContent = 'Tap to pick another'; preview(); }, function(e){ h.toast(e.message); }); });
  var fields = [{k: 'p', t: opt.sel ? 'sel' : 'seg', l: opt.label || 'Shape', ch: presets.map(function(p){ return [p[0], p[1]]; })}];
  if (opt.fit !== false) fields.push({k: 'fit', t: 'seg', l: 'Fill', ch: [['crop', 'Crop to fill'], ['fit', 'Fit with color'], ['blur', 'Fit with blur']]}, {k: 'bg', t: 'color', l: 'Color', show: function(o){ return o.fit === 'fit'; }});
  if (!opt.circle) fields.push({k: 'f', t: 'seg', l: 'Save as', ch: [['image/jpeg', 'JPG'], ['image/png', 'PNG']]});
  var saveBtn = h.el('button', {class: 'btn', type: 'button', text: 'Save', onclick: async function(){
    var sz = size(), c = h.canvas(sz[0], sz[1]); render(c, c.width, c.height);
    var type = opt.circle ? 'image/png' : o.f, b = await enc(c, type, .92, h); h.save(b, h.base(file.name) + '-' + (opt.suffix || P()[0]).replace(/[^\w-]/g, '') + '.' + ext(type));
  }});
  tools.append(h.form(fields, o, function(){ cx = cy = .5; preview(); }, st), h.el('div', {class: 'f w', style: 'margin-top:12px'}, h.el('span', {class: 'lab', text: 'Zoom (or pinch the picture)'}), zr), h.el('div', {class: 'btns'}, saveBtn));
  root.append(pick, inp, stage, h.el('p', {class: 'note', text: 'Drag the picture to choose what shows.'}), tools);
}
TB.cropper = cropper;
add({id: 'crop-image', name: 'Crop image', cat: 'image', ic: '✂️', aud: 'csw', kw: 'crop photo square 16:9 9:16 aspect ratio cut picture', rel: ['social-image-sizes', 'image-resizer', 'circle-crop'],
  desc: 'Crop a photo to square, portrait, widescreen or any common shape. Drag to choose what stays.', type: 'custom',
  mount: function(root, h, st){ cropper(root, h, st, [['1:1', 'Square', 1080, 1080], ['4:5', '4:5', 1080, 1350], ['9:16', '9:16', 1080, 1920], ['16:9', '16:9', 1920, 1080], ['3:2', '3:2', 1800, 1200], ['4:3', '4:3', 1600, 1200], ['2:3', '2:3', 1200, 1800]], {fit: false}); }});

add({id: 'social-image-sizes', name: 'Photo sizer for social media', cat: 'social', ic: '📱', aud: 'c', kw: 'instagram post size story size youtube thumbnail size twitter header linkedin banner tiktok resize for social', rel: ['crop-image', 'image-compressor', 'thumbnail-text'],
  desc: 'Fit any photo to the exact size each app wants: Instagram post or story, YouTube thumbnail, X header, LinkedIn banner and more.', type: 'custom',
  mount: function(root, h, st){ cropper(root, h, st, [['ig-post', 'Instagram post (1080×1350)', 1080, 1350], ['ig-sq', 'Instagram square (1080×1080)', 1080, 1080], ['story', 'Story or Reel (1080×1920)', 1080, 1920], ['tiktok', 'TikTok (1080×1920)', 1080, 1920], ['yt-thumb', 'YouTube thumbnail (1280×720)', 1280, 720], ['yt-banner', 'YouTube banner (2560×1440)', 2560, 1440], ['x-post', 'X post (1600×900)', 1600, 900], ['x-header', 'X header (1500×500)', 1500, 500], ['li-banner', 'LinkedIn banner (1584×396)', 1584, 396], ['li-post', 'LinkedIn post (1200×1200)', 1200, 1200], ['fb-cover', 'Facebook cover (1640×624)', 1640, 624], ['pin', 'Pinterest pin (1000×1500)', 1000, 1500], ['profile', 'Profile picture (800×800)', 800, 800], ['og', 'Link preview (1200×630)', 1200, 630]], {sel: true, label: 'Size for'}); }});

add({id: 'circle-crop', name: 'Round profile picture', cat: 'image', ic: '⭕', aud: 'cw', kw: 'circle crop profile picture round avatar pfp transparent png',
  desc: 'Crop a photo into a circle with a see-through background, ready for a profile picture or slide.', type: 'custom',
  mount: function(root, h, st){ cropper(root, h, st, [['1000', '1000 px', 1000, 1000], ['500', '500 px', 500, 500], ['2000', '2000 px', 2000, 2000]], {fit: false, circle: true, label: 'Size', suffix: 'round'}); }});

add({id: 'rotate-image', name: 'Rotate or flip image', cat: 'image', ic: '🔃', aud: 'csw', kw: 'rotate photo 90 degrees flip mirror image sideways upside down',
  desc: 'Turn a photo a quarter turn, upside down, or mirror it. Many at once.', type: 'file', accept: IMG, multi: true, pick: 'Pick photos',
  opts: [{k: 'r', t: 'seg', l: 'Turn', d: 90, ch: [[0, 'None'], [90, '↻ Right'], [270, '↺ Left'], [180, 'Upside down']]}, {k: 'fx', t: 'check', l: 'Mirror left to right', d: false}, {k: 'fy', t: 'check', l: 'Flip top to bottom', d: false}],
  run: async function(files, o, ui, h, stale){
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; var im = await h.loadImg(files[i]), W = im.naturalWidth, H = im.naturalHeight, r = +o.r, sw = r % 180 ? H : W, sh = r % 180 ? W : H;
      var c = h.canvas(sw, sh), x = c.getContext('2d'); x.translate(sw / 2, sh / 2); x.rotate(r * Math.PI / 180); x.scale(o.fx ? -1 : 1, o.fy ? -1 : 1); x.drawImage(im, -W / 2, -H / 2);
      var type = /png|webp/.test(files[i].type) ? files[i].type : 'image/jpeg', b = await enc(c, type, .93, h); ui.out(b, h.base(files[i].name) + '-turned.' + ext(type));
    }
  }});

/* small EXIF reader: is there GPS, camera, date? (JPEG only) */
function exif(buf){
  var v = new DataView(buf), r = {};
  if (v.getUint16(0) !== 0xFFD8) return null;
  var o = 2;
  while (o < v.byteLength - 4) {
    var m = v.getUint16(o), len = v.getUint16(o + 2);
    if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) { parse(o + 10); break; }
    if ((m & 0xFF00) !== 0xFF00) break; o += 2 + len;
  }
  return r;
  function parse(t){
    var le = v.getUint16(t) === 0x4949; function u16(p){ return v.getUint16(p, le); } function u32(p){ return v.getUint32(p, le); }
    function str(p, n){ var s = ''; for (var i = 0; i < n - 1 && p + i < v.byteLength; i++) { var c = v.getUint8(p + i); if (!c) break; s += String.fromCharCode(c); } return s; }
    function rat(p){ return u32(p) / (u32(p + 4) || 1); }
    function ifd(p, cb){ if (p + 2 > v.byteLength) return; var n = u16(p); for (var i = 0; i < n; i++) { var e = p + 2 + i * 12; if (e + 12 > v.byteLength) return; cb(u16(e), u16(e + 2), u32(e + 4), e + 8); } }
    function val(type, cnt, vp){ var size = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8}[type] * cnt; return size > 4 ? t + u32(vp) : vp; }
    ifd(t + u32(t + 4), function(tag, type, cnt, vp){
      var p = val(type, cnt, vp);
      if (tag === 0x010F) r.make = str(p, cnt); if (tag === 0x0110) r.model = str(p, cnt); if (tag === 0x0132) r.date = str(p, cnt); if (tag === 0x0131) r.software = str(p, cnt);
      if (tag === 0x8825) { r.gps = true; ifd(t + u32(vp), function(g, gt, gc, gv){ var gp = val(gt, gc, gv); if (g === 1) r.latR = str(gv, 2); if (g === 3) r.lonR = str(gv, 2); if (g === 2) r.lat = rat(gp) + rat(gp + 8) / 60 + rat(gp + 16) / 3600; if (g === 4) r.lon = rat(gp) + rat(gp + 8) / 60 + rat(gp + 16) / 3600; }); }
      if (tag === 0x8769) ifd(t + u32(vp), function(e2, et, ec, ev){ if (e2 === 0x9003) r.date = str(val(et, ec, ev), ec); });
    });
  }
}
TB.exif = exif;
add({id: 'remove-photo-location', name: 'Remove photo location', cat: 'image', ic: '📍', aud: 'csw', kw: 'remove exif metadata gps location from photo privacy strip camera data',
  desc: 'See what a photo gives away (where it was taken, camera, date) and save a clean copy without it.', type: 'file', accept: IMG, multi: true, pick: 'Pick photos',
  run: async function(files, o, ui, h, stale){
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; var f = files[i], info = null; try { info = exif(await h.readBuf(f)); } catch(e){}
      var lines = [];
      if (info) { if (info.gps && info.lat != null) lines.push('📍 Location: ' + (info.latR === 'S' ? -info.lat : info.lat).toFixed(5) + ', ' + (info.lonR === 'W' ? -info.lon : info.lon).toFixed(5)); else if (info.gps) lines.push('📍 Has location data'); if (info.make || info.model) lines.push('📷 ' + [info.make, info.model].filter(Boolean).join(' ')); if (info.date) lines.push('🕒 ' + info.date); if (info.software) lines.push('💻 ' + info.software); }
      var im = await h.loadImg(f), type = f.type === 'image/png' ? 'image/png' : 'image/jpeg', b = await enc(draw(im, im.naturalWidth, im.naturalHeight, type === 'image/jpeg' ? '#fff' : null), type, .95, h);
      ui.out(b, h.base(f.name) + '-clean.' + ext(type), {note: (lines.length ? 'Found and removed: ' + lines.join(' · ') : 'No hidden details found' + (/jpe?g/.test(f.type) ? '' : ' (only JPG photos are read)') + '. The clean copy has none either.')});
    }
  }, about: 'The clean copy is redrawn from the pixels, so no hidden data comes along.'});

add({id: 'meme-maker', name: 'Meme maker', cat: 'social', ic: '😂', aud: 'cs', kw: 'meme generator top text bottom text caption on photo impact font',
  desc: 'Put bold top and bottom text on any of your photos and save it, ready to post.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 't', d: 'WHEN THE WIFI WORKS'}, {k: 'b', d: 'ON THE FIRST TRY'}, {k: 'sz', d: 10}, {k: 'up', d: true}], st.get());
    var im = null, name = 'meme', cv = h.el('canvas', {'aria-label': 'Meme preview'}), stage = h.el('div', {class: 'stage'}, cv);
    function blank(){ var c = h.canvas(1080, 1080), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 1080, 1080); g.addColorStop(0, '#ff6a3d'); g.addColorStop(1, '#7b3fe4'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1080); return c; }
    function render(c){
      var src = im || blank(), W = src.naturalWidth || src.width, H = src.naturalHeight || src.height, k = Math.min(1, 1600 / Math.max(W, H));
      c.width = Math.round(W * k); c.height = Math.round(H * k); var x = c.getContext('2d'); x.drawImage(src, 0, 0, c.width, c.height);
      var fs = Math.round(c.width * o.sz / 100); x.textAlign = 'center'; x.lineJoin = 'round'; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = fs / 7;
      x.font = '900 ' + fs + 'px Impact, "Anton", "Arial Black", "Helvetica Neue", sans-serif';
      function wrap(t){ var w = t.split(' '), L = [], cur = ''; w.forEach(function(q){ var test = cur ? cur + ' ' + q : q; if (x.measureText(test).width > c.width * .92 && cur) { L.push(cur); cur = q; } else cur = test; }); if (cur) L.push(cur); return L; }
      function put(t, top){ if (!t) return; var L = wrap(o.up ? t.toUpperCase() : t), lh = fs * 1.08; L.forEach(function(l, i){ var y = top ? fs * 1.05 + i * lh : c.height - fs * .3 - (L.length - 1 - i) * lh; x.strokeText(l, c.width / 2, y); x.fillText(l, c.width / 2, y); }); }
      put(o.t, true); put(o.b, false);
    }
    var inp = h.el('input', {type: 'file', accept: IMG, class: 'vh', id: 'mmf'});
    inp.addEventListener('change', function(){ var f = inp.files[0]; if (!f) return; name = h.base(f.name); h.loadImg(f).then(function(i){ im = i; render(cv); }); inp.value = ''; });
    var fields = [{k: 't', t: 'text', l: 'Top text', wide: true}, {k: 'b', t: 'text', l: 'Bottom text', wide: true}, {k: 'sz', t: 'range', l: 'Text size', min: 5, max: 18}, {k: 'up', t: 'check', l: 'ALL CAPS'}];
    root.append(h.el('label', {class: 'btn g', for: 'mmf', style: 'margin:12px 0;width:100%'}, '🖼️ Pick your photo'), inp, stage, h.el('div', {class: 'box'}, h.form(fields, o, function(){ render(cv); }, st)),
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save meme', onclick: function(){ var c = h.canvas(1, 1); render(c); h.blob(c, 'image/jpeg', .92).then(function(b){ h.save(b, name + '-meme.jpg'); }); }})));
    render(cv);
  }});

add({id: 'thumbnail-text', name: 'Text on photo', cat: 'social', ic: '🅰️', aud: 'c', kw: 'add text to image youtube thumbnail maker caption on picture write on photo title',
  desc: 'Add a big, bold title to a photo for a thumbnail, cover or post, with an outline or a color band so it reads at a glance.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 't', d: 'I tried it for 30 days'}, {k: 'pos', d: 'bl'}, {k: 'sty', d: 'band'}, {k: 'col', d: '#ffd400'}, {k: 'sz', d: 9}], st.get());
    var im = null, name = 'photo', cv = h.el('canvas', {'aria-label': 'Preview'});
    function render(c){
      var W = im ? im.naturalWidth : 1280, H = im ? im.naturalHeight : 720, k = Math.min(1, 1920 / Math.max(W, H)); c.width = Math.round(W * k); c.height = Math.round(H * k);
      var x = c.getContext('2d'); if (im) x.drawImage(im, 0, 0, c.width, c.height); else { var g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, '#22303f'); g.addColorStop(1, '#0d1117'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
      var fs = Math.round(Math.min(c.width, c.height * 1.6) * o.sz / 100); x.font = '900 ' + fs + 'px "Arial Black", Impact, "Helvetica Neue", system-ui, sans-serif'; x.textBaseline = 'alphabetic';
      var words = (o.t || '').toUpperCase().split(/\s+/).filter(Boolean), L = [], cur = '', maxW = c.width * .86;
      words.forEach(function(w){ var tt = cur ? cur + ' ' + w : w; if (x.measureText(tt).width > maxW && cur) { L.push(cur); cur = w; } else cur = tt; }); if (cur) L.push(cur);
      var lh = fs * 1.05, block = L.length * lh, pad = c.width * .05, al = o.pos[1] === 'c' ? 'center' : o.pos[1] === 'r' ? 'right' : 'left';
      var y0 = o.pos[0] === 't' ? pad + fs : o.pos[0] === 'm' ? (c.height - block) / 2 + fs : c.height - pad - block + fs * .85;
      var ax = al === 'center' ? c.width / 2 : al === 'right' ? c.width - pad : pad; x.textAlign = al;
      L.forEach(function(l, i){
        var y = y0 + i * lh, w = x.measureText(l).width;
        if (o.sty === 'band') { var bx = al === 'center' ? ax - w / 2 : al === 'right' ? ax - w : ax; x.fillStyle = o.col; x.fillRect(bx - fs * .18, y - fs * .86, w + fs * .36, fs * 1.02); x.fillStyle = '#111'; x.fillText(l, ax, y); }
        else { x.lineJoin = 'round'; x.lineWidth = fs / 5; x.strokeStyle = '#000'; x.strokeText(l, ax, y); x.fillStyle = o.col; x.fillText(l, ax, y); }
      });
    }
    var inp = h.el('input', {type: 'file', accept: IMG, class: 'vh', id: 'ttf'}); inp.addEventListener('change', function(){ var f = inp.files[0]; if (!f) return; name = h.base(f.name); h.loadImg(f).then(function(i){ im = i; render(cv); }); inp.value = ''; });
    var fields = [{k: 't', t: 'text', l: 'Title', wide: true}, {k: 'sty', t: 'seg', l: 'Style', ch: [['band', 'Color band'], ['out', 'Outline']]}, {k: 'pos', t: 'sel', l: 'Where', ch: [['tl', 'Top left'], ['tc', 'Top middle'], ['ml', 'Middle left'], ['mc', 'Center'], ['bl', 'Bottom left'], ['bc', 'Bottom middle'], ['br', 'Bottom right']]}, {k: 'col', t: 'color', l: 'Color'}, {k: 'sz', t: 'range', l: 'Size', min: 4, max: 16}];
    root.append(h.el('label', {class: 'btn g', for: 'ttf', style: 'margin:12px 0;width:100%'}, '🖼️ Pick your photo'), inp, h.el('div', {class: 'stage'}, cv), h.el('div', {class: 'box'}, h.form(fields, o, function(){ render(cv); }, st)),
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save', onclick: function(){ var c = h.canvas(1, 1); render(c); h.blob(c, 'image/jpeg', .92).then(function(b){ h.save(b, name + '-title.jpg'); }); }})));
    render(cv);
  }});

add({id: 'watermark-image', name: 'Watermark photos', cat: 'image', ic: '©️', aud: 'cw', kw: 'watermark photo add name logo text copyright protect images',
  desc: 'Put your name or handle on photos before you post them, in a corner or across the middle. Many at once.', type: 'file', accept: IMG, multi: true, pick: 'Pick photos',
  opts: [{k: 't', t: 'text', l: 'Watermark text', d: '© Your name', wide: true}, {k: 'p', t: 'seg', l: 'Where', d: 'br', ch: [['br', 'Bottom right'], ['bl', 'Bottom left'], ['c', 'Center'], ['tile', 'All over']]}, {k: 'op', t: 'range', l: 'Strength', d: 55, min: 10, max: 100, u: '%'}, {k: 'sz', t: 'range', l: 'Size', d: 4, min: 2, max: 12}],
  run: async function(files, o, ui, h, stale){
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; var im = await h.loadImg(files[i]), c = draw(im, im.naturalWidth, im.naturalHeight), x = c.getContext('2d'), fs = Math.round(Math.max(c.width, c.height) * o.sz / 100);
      x.font = '700 ' + fs + 'px system-ui, -apple-system, sans-serif'; x.globalAlpha = o.op / 100; x.fillStyle = '#fff'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = Math.max(1, fs / 14);
      var pad = fs * .8, t = o.t || '';
      function put(px, py, al){ x.textAlign = al; x.strokeText(t, px, py); x.fillText(t, px, py); }
      if (o.p === 'tile') { x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-Math.PI / 6); var w = x.measureText(t).width + fs * 2; for (var yy = -c.height * 1.2; yy < c.height * 1.2; yy += fs * 3.2) for (var xx = -c.width * 1.2; xx < c.width * 1.2; xx += w) put(xx, yy, 'left'); x.restore(); }
      else if (o.p === 'c') put(c.width / 2, c.height / 2 + fs / 3, 'center'); else if (o.p === 'bl') put(pad, c.height - pad, 'left'); else put(c.width - pad, c.height - pad, 'right');
      var type = files[i].type === 'image/png' ? 'image/png' : 'image/jpeg'; ui.out(await enc(c, type, .92, h), h.base(files[i].name) + '-marked.' + ext(type));
    }
  }});

function px(c, fn){ var x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data; for (var i = 0; i < a.length; i += 4) fn(a, i); x.putImageData(d, 0, 0); return c; }
add({id: 'photo-filters', name: 'Photo filters and fixes', cat: 'image', ic: '🎨', aud: 'cs', kw: 'black and white grayscale sepia brightness contrast saturation invert photo editor filter',
  desc: 'Black and white, warm vintage, brighter, more contrast, richer color: quick photo fixes with a live preview.', type: 'file', accept: IMG, multi: true, pick: 'Pick photos',
  opts: [{k: 'pre', t: 'seg', l: 'Look', d: 'none', ch: [['none', 'Original'], ['bw', 'Black & white'], ['sepia', 'Vintage'], ['pop', 'Pop'], ['cool', 'Cool'], ['warm', 'Warm'], ['inv', 'Invert']]}, {k: 'b', t: 'range', l: 'Brightness', d: 0, min: -50, max: 50}, {k: 'c', t: 'range', l: 'Contrast', d: 0, min: -50, max: 50}, {k: 's', t: 'range', l: 'Color', d: 0, min: -100, max: 100}],
  run: async function(files, o, ui, h, stale){
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; var im = await h.loadImg(files[i]), W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 4096 / Math.max(W, H)), c = draw(im, W * k, H * k);
      var B = o.b * 2.55, C = (259 * (o.c * 2.55 + 255)) / (255 * (259 - o.c * 2.55)), S = 1 + o.s / 100 + (o.pre === 'pop' ? .35 : 0);
      px(c, function(a, j){
        var r = a[j], g = a[j + 1], bl = a[j + 2];
        if (o.pre === 'bw') { r = g = bl = .299 * r + .587 * g + .114 * bl; }
        else if (o.pre === 'sepia') { var rr = .393 * r + .769 * g + .189 * bl, gg = .349 * r + .686 * g + .168 * bl, bb = .272 * r + .534 * g + .131 * bl; r = rr; g = gg; bl = bb; }
        else if (o.pre === 'inv') { r = 255 - r; g = 255 - g; bl = 255 - bl; }
        else if (o.pre === 'cool') { r *= .92; bl = bl * 1.08 + 6; } else if (o.pre === 'warm') { r = r * 1.08 + 6; bl *= .9; }
        if (S !== 1) { var L = .299 * r + .587 * g + .114 * bl; r = L + (r - L) * S; g = L + (g - L) * S; bl = L + (bl - L) * S; }
        r = C * (r + B - 128) + 128; g = C * (g + B - 128) + 128; bl = C * (bl + B - 128) + 128;
        a[j] = r; a[j + 1] = g; a[j + 2] = bl;
      });
      var type = files[i].type === 'image/png' ? 'image/png' : 'image/jpeg'; ui.out(await enc(c, type, .92, h), h.base(files[i].name) + '-edit.' + ext(type));
    }
  }});

add({id: 'add-border', name: 'Add border or rounded corners', cat: 'image', ic: '🖼️', aud: 'cw', kw: 'add border frame padding white border photo rounded corners margin',
  desc: 'Give photos a clean white or colored border, extra space around them, or rounded corners.', type: 'file', accept: IMG, multi: true, pick: 'Pick photos',
  opts: [{k: 'w', t: 'range', l: 'Border', d: 5, min: 0, max: 30, u: '%'}, {k: 'col', t: 'color', l: 'Border color', d: '#ffffff'}, {k: 'r', t: 'range', l: 'Round corners', d: 0, min: 0, max: 50, u: '%'}, {k: 'sq', t: 'check', l: 'Make it square (good for Instagram)', d: false}],
  run: async function(files, o, ui, h, stale){
    for (var i = 0; i < files.length; i++) {
      if (stale()) return; var im = await h.loadImg(files[i]), W = im.naturalWidth, H = im.naturalHeight, b = Math.round(Math.max(W, H) * o.w / 100);
      var CW = W + 2 * b, CH = H + 2 * b; if (o.sq) CW = CH = Math.max(CW, CH);
      var c = h.canvas(CW, CH), x = c.getContext('2d'), rad = Math.min(CW, CH) * o.r / 100;
      function rr(xx, yy, w, hh, r){ x.beginPath(); x.moveTo(xx + r, yy); x.arcTo(xx + w, yy, xx + w, yy + hh, r); x.arcTo(xx + w, yy + hh, xx, yy + hh, r); x.arcTo(xx, yy + hh, xx, yy, r); x.arcTo(xx, yy, xx + w, yy, r); x.closePath(); }
      if (o.w > 0) { rr(0, 0, CW, CH, rad); x.fillStyle = o.col; x.fill(); }
      x.save(); rr((CW - W) / 2, (CH - H) / 2, W, H, o.w > 0 ? Math.max(0, rad - b) : rad); x.clip(); x.drawImage(im, (CW - W) / 2, (CH - H) / 2); x.restore();
      var type = o.r > 0 ? 'image/png' : (files[i].type === 'image/png' ? 'image/png' : 'image/jpeg'); ui.out(await enc(c, type, .93, h), h.base(files[i].name) + '-framed.' + ext(type));
    }
  }});

add({id: 'color-picker', name: 'Pick a color from a photo', cat: 'image', ic: '💧', aud: 'cw', kw: 'eyedropper color picker from image hex code rgb get color',
  desc: 'Tap any spot on a photo or screenshot to get its exact color code (HEX, RGB, HSL).', type: 'custom',
  mount: function(root, h){
    var cv = h.el('canvas', {'aria-label': 'Tap to pick a color'}), info = h.el('div'), hist = h.el('div', {class: 'swatch', style: 'margin-top:10px'});
    var inp = h.el('input', {type: 'file', accept: IMG, class: 'vh', id: 'cpk'});
    inp.addEventListener('change', function(){ var f = inp.files[0]; if (!f) return; h.loadImg(f).then(function(im){ var k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)); cv.width = im.naturalWidth * k; cv.height = im.naturalHeight * k; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); }); inp.value = ''; });
    function pickAt(e){ var r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * cv.width), y = Math.floor((e.clientY - r.top) / r.height * cv.height); var d = cv.getContext('2d').getImageData(x, y, 1, 1).data; show(d[0], d[1], d[2]); }
    function show(r, g, b){
      var hex = '#' + [r, g, b].map(function(v){ return v.toString(16).padStart(2, '0'); }).join(''), hsl = TB.color ? TB.color.hsl(r, g, b) : null;
      info.replaceChildren(h.el('div', {style: 'height:70px;border-radius:14px;margin:12px 0;background:' + hex + ';box-shadow:inset 0 0 0 1px var(--line)'}), h.stats([['HEX', hex.toUpperCase()], ['RGB', 'rgb(' + r + ', ' + g + ', ' + b + ')', false], hsl ? ['HSL', 'hsl(' + hsl.join(', ') + ')', false] : null]));
      var sw = h.el('button', {type: 'button', style: 'background:' + hex + ';color:' + ((r * .299 + g * .587 + b * .114) > 150 ? '#000' : '#fff'), text: hex.toUpperCase(), onclick: function(){ h.copy(hex.toUpperCase()); }}); hist.prepend(sw); while (hist.children.length > 8) hist.lastChild.remove();
    }
    cv.addEventListener('pointerdown', function(e){ cv.setPointerCapture(e.pointerId); pickAt(e); }); cv.addEventListener('pointermove', function(e){ if (e.buttons || e.pointerType === 'touch') pickAt(e); });
    root.append(h.el('label', {class: 'btn g', for: 'cpk', style: 'margin:12px 0;width:100%'}, '🖼️ Pick a photo or screenshot'), inp, h.el('div', {class: 'stage'}, cv), info, hist);
  }});

add({id: 'palette-from-image', name: 'Color palette from photo', cat: 'image', ic: '🎨', aud: 'cw', kw: 'extract colors palette from image dominant colors brand colors scheme',
  desc: 'Get the main colors of any photo as a palette you can copy, for brand kits, thumbnails and slides.', type: 'file', accept: IMG, pick: 'Pick a photo',
  opts: [{k: 'n', t: 'seg', l: 'Colors', d: 6, ch: [[4, '4'], [6, '6'], [8, '8'], [10, '10']]}],
  run: async function(files, o, ui, h){
    var im = await h.loadImg(files[0]), k = Math.min(1, 160 / Math.max(im.naturalWidth, im.naturalHeight)), c = draw(im, im.naturalWidth * k, im.naturalHeight * k), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, P = [];
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 128) P.push([d[i], d[i + 1], d[i + 2]]);
    var n = +o.n, C = []; for (i = 0; i < n; i++) C.push(P[Math.floor((i + .5) / n * P.length)] .slice());
    // k-means, a few rounds
    for (var it = 0; it < 10; it++) { var S = C.map(function(){ return [0, 0, 0, 0]; }); P.forEach(function(p){ var bi = 0, bd = 1e9; C.forEach(function(q, j){ var dd = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]); if (dd < bd) { bd = dd; bi = j; } }); var s = S[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }); C = S.map(function(s, j){ return s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3], s[3]] : C[j]; }); }
    C.sort(function(a, b){ return (b[3] || 0) - (a[3] || 0); });
    var sw = h.el('div', {class: 'swatch'}), hexes = [];
    C.forEach(function(q){ var hex = '#' + q.slice(0, 3).map(function(v){ return Math.round(v).toString(16).padStart(2, '0'); }).join('').toUpperCase(); hexes.push(hex); sw.appendChild(h.el('button', {type: 'button', style: 'background:' + hex + ';color:' + ((q[0] * .299 + q[1] * .587 + q[2] * .114) > 150 ? '#000' : '#fff'), text: hex, onclick: function(){ h.copy(hex); }})); });
    ui.node(h.el('div', {class: 'oc'}, h.el('img', {src: URL.createObjectURL(files[0]), alt: 'Your photo'}), sw, h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy all codes', onclick: function(){ h.copy(hexes.join(', ')); }}))));
  }});

add({id: 'favicon-maker', name: 'Favicon and app icon maker', cat: 'dev', ic: '⭐', aud: 'cw', kw: 'favicon generator website icon apple touch icon 16x16 32x32 180 192 512 png',
  desc: 'Turn a logo or photo into every icon size a website needs: 16, 32, 48, 180, 192 and 512 pixels.', type: 'file', accept: IMG, pick: 'Pick a square logo',
  opts: [{k: 'r', t: 'range', l: 'Round corners', d: 0, min: 0, max: 50, u: '%'}, {k: 'pad', t: 'range', l: 'Space around', d: 0, min: 0, max: 30, u: '%'}, {k: 'bg', t: 'color', l: 'Background', d: '#ffffff'}, {k: 'tr', t: 'check', l: 'See-through background', d: true}],
  run: async function(files, o, ui, h){
    var im = await h.loadImg(files[0]);
    var sizes = [[16, 'favicon-16.png'], [32, 'favicon-32.png'], [48, 'favicon-48.png'], [180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png']];
    for (var i = 0; i < sizes.length; i++) {
      var s = sizes[i][0], c = h.canvas(s, s), x = c.getContext('2d'), r = s * o.r / 100, p = s * o.pad / 100;
      x.beginPath(); x.moveTo(r, 0); x.arcTo(s, 0, s, s, r); x.arcTo(s, s, 0, s, r); x.arcTo(0, s, 0, 0, r); x.arcTo(0, 0, s, 0, r); x.closePath(); x.clip();
      if (!o.tr || s === 180) { x.fillStyle = o.bg; x.fillRect(0, 0, s, s); }
      var iw = im.naturalWidth, ih = im.naturalHeight, k = Math.min((s - 2 * p) / iw, (s - 2 * p) / ih); x.imageSmoothingQuality = 'high';
      x.drawImage(s < 64 ? scale(im, iw * k * 2, ih * k * 2) : im, (s - iw * k) / 2, (s - ih * k) / 2, iw * k, ih * k);
      ui.out(await h.blob(c, 'image/png'), sizes[i][1], {info: s + '×' + s});
    }
    ui.node(h.el('div', {class: 'box'}, h.el('div', {class: 'lab', text: 'Paste this into your page\'s <head>'}), h.el('pre', {class: 'mono', style: 'white-space:pre-wrap;margin:8px 0 0', text: '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">'})));
  }});

add({id: 'image-to-base64', name: 'Image to Base64', cat: 'dev', ic: '🧬', aud: 'w', kw: 'image to base64 data uri convert embed css html',
  desc: 'Turn an image into a Base64 data link you can paste into HTML, CSS or JSON.', type: 'file', accept: 'image/*', pick: 'Pick an image',
  run: async function(files, o, ui, h){
    var f = files[0]; if (f.size > 5e6) throw new Error('Pick an image under 5 MB; Base64 makes files a third bigger.');
    var url = await new Promise(function(res){ var r = new FileReader(); r.onload = function(){ res(r.result); }; r.readAsDataURL(f); });
    var ta = h.el('textarea', {class: 'ta mono', rows: 6, readonly: true, 'aria-label': 'Base64'}); ta.value = url;
    ui.node(h.el('div', {class: 'oc'}, h.el('img', {src: url, alt: 'Your image'}), ta, h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy data link', onclick: function(){ h.copy(url); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Copy <img> tag', onclick: function(){ h.copy('<img src="' + url + '" alt="">'); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Copy CSS', onclick: function(){ h.copy('background-image: url("' + url + '");'); }})), h.el('p', {class: 'note', style: 'margin:0', text: h.size(url.length) + ' of text'})));
  }});

add({id: 'collage-maker', name: 'Photo collage', cat: 'image', ic: '🧩', aud: 'cs', kw: 'collage maker photo grid combine photos side by side before after',
  desc: 'Put 2 to 9 photos together in a neat grid, side by side or stacked. Great for before and after.', type: 'file', accept: IMG, multi: true, max: 9, pick: 'Pick 2 to 9 photos',
  opts: [{k: 'l', t: 'seg', l: 'Layout', d: 'auto', ch: [['auto', 'Grid'], ['row', 'Side by side'], ['col', 'Stacked']]}, {k: 'shape', t: 'seg', l: 'Shape', d: '1', ch: [['1', 'Square'], ['0.8', 'Portrait 4:5'], ['1.7778', 'Wide 16:9'], ['0.5625', 'Story 9:16']]}, {k: 'gap', t: 'range', l: 'Gap', d: 2, min: 0, max: 8}, {k: 'col', t: 'color', l: 'Background', d: '#ffffff'}],
  run: async function(files, o, ui, h){
    var ims = []; for (var i = 0; i < files.length; i++) ims.push(await h.loadImg(files[i]));
    var n = ims.length, cols = o.l === 'row' ? n : o.l === 'col' ? 1 : n <= 2 ? 2 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
    var W = 2160, H = Math.round(W / (+o.shape)), c = h.canvas(W, H), x = c.getContext('2d'), g = W * o.gap / 100;
    x.fillStyle = o.col; x.fillRect(0, 0, W, H);
    var cw = (W - g * (cols + 1)) / cols, ch = (H - g * (rows + 1)) / rows;
    ims.forEach(function(im, k){
      var r = Math.floor(k / cols), cc = k % cols, inRow = r === rows - 1 ? n - r * cols : cols, off = (cols - inRow) * (cw + g) / 2;
      var X = g + cc * (cw + g) + off, Y = g + r * (ch + g), s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      x.save(); x.beginPath(); x.rect(X, Y, cw, ch); x.clip(); x.drawImage(im, X + (cw - dw) / 2, Y + (ch - dh) / 2, dw, dh); x.restore();
    });
    ui.out(await h.blob(c, 'image/jpeg', .92), 'collage.jpg', {info: W + '×' + H});
  }});

add({id: 'image-splitter', name: 'Split photo for carousel', cat: 'social', ic: '🪟', aud: 'c', kw: 'instagram carousel splitter panorama split grid swipe seamless tiles',
  desc: 'Cut a wide photo into equal slides for a seamless Instagram carousel, or into a grid of tiles.', type: 'file', accept: IMG, pick: 'Pick a wide photo',
  opts: [{k: 'n', t: 'seg', l: 'Slides across', d: 3, ch: [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']]}, {k: 'r', t: 'seg', l: 'Rows', d: 1, ch: [[1, '1'], [2, '2'], [3, '3']]}, {k: 'sh', t: 'seg', l: 'Each slide', d: '1.25', ch: [['1', 'Square'], ['1.25', 'Portrait 4:5'], ['0', 'Keep photo shape']]}],
  run: async function(files, o, ui, h){
    var im = await h.loadImg(files[0]), n = +o.n, rows = +o.r, W = im.naturalWidth, H = im.naturalHeight, tw, th, sx = 0, sy = 0;
    if (+o.sh) { var asp = 1 / (+o.sh); var want = n * asp / rows; if (W / H > want) { th = H / rows; tw = th * asp; sx = (W - tw * n) / 2; } else { tw = W / n; th = tw / asp; sy = (H - th * rows) / 2; } } else { tw = W / n; th = H / rows; }
    var out = Math.min(1080, tw) / tw, k = 0;
    for (var r = 0; r < rows; r++) for (var i = 0; i < n; i++) { var c = h.canvas(tw * out, th * out); c.getContext('2d').drawImage(im, sx + i * tw, sy + r * th, tw, th, 0, 0, c.width, c.height); k++; ui.out(await h.blob(c, 'image/jpeg', .93), h.base(files[0].name) + '-' + k + '.jpg', {info: 'Slide ' + k}); }
  }});

add({id: 'gif-maker', name: 'GIF maker from photos', cat: 'social', ic: '🎞️', aud: 'cs', kw: 'gif maker photos to gif animated slideshow create gif',
  desc: 'Turn a few photos into a looping animated GIF. Pick the speed and size.', type: 'file', accept: IMG, multi: true, max: 40, pick: 'Pick 2 or more photos', working: 'Making your GIF…',
  opts: [{k: 'd', t: 'range', l: 'Each photo shows for', d: 0.6, min: 0.1, max: 3, step: 0.1, u: ' s'}, {k: 'w', t: 'seg', l: 'Width', d: 480, ch: [[320, '320'], [480, '480'], [720, '720']]}],
  run: async function(files, o, ui, h, stale){
    await h.loadScript('/a/v/gifenc.js'); var G = window.gifenc, ims = [];
    for (var i = 0; i < files.length; i++) ims.push(await h.loadImg(files[i]));
    var W = +o.w, H = Math.round(W * ims[0].naturalHeight / ims[0].naturalWidth), enc = G.GIFEncoder();
    for (i = 0; i < ims.length; i++) {
      if (stale()) return; ui.progress(i / ims.length);
      var c = h.canvas(W, H), x = c.getContext('2d'), im = ims[i], s = Math.max(W / im.naturalWidth, H / im.naturalHeight); x.drawImage(im, (W - im.naturalWidth * s) / 2, (H - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
      var data = x.getImageData(0, 0, W, H).data, pal = G.quantize(data, 256), idx = G.applyPalette(data, pal);
      enc.writeFrame(idx, W, H, {palette: pal, delay: Math.round(o.d * 1000)}); await new Promise(function(r){ setTimeout(r, 0); });
    }
    enc.finish(); ui.out(new Blob([enc.bytes()], {type: 'image/gif'}), 'animation.gif', {info: W + '×' + H});
  }});

add({id: 'pretty-screenshot', name: 'Pretty screenshot', cat: 'social', ic: '✨', aud: 'cw', kw: 'screenshot beautifier mockup background gradient shadow frame code screenshot post',
  desc: 'Put a screenshot on a soft gradient with rounded corners and a shadow, so it looks great in a post or slide.', type: 'file', accept: IMG, pick: 'Pick a screenshot',
  opts: [{k: 'g', t: 'seg', l: 'Background', d: 'sun', ch: [['sun', 'Sunset'], ['sea', 'Ocean'], ['mint', 'Mint'], ['grape', 'Grape'], ['night', 'Night'], ['paper', 'Paper']]}, {k: 'p', t: 'range', l: 'Space around', d: 8, min: 2, max: 20, u: '%'}, {k: 'sh', t: 'seg', l: 'Shape', d: 'auto', ch: [['auto', 'Fit'], ['1', 'Square'], ['1.7778', '16:9'], ['0.8', '4:5']]}],
  run: async function(files, o, ui, h){
    var G = {sun: ['#ff9a5a', '#ff5e8a'], sea: ['#3aa0ff', '#2adbc0'], mint: ['#c6f6d5', '#7ee0c0'], grape: ['#8e6bff', '#e86bd8'], night: ['#1c2541', '#0b132b'], paper: ['#f2efe9', '#e4dfd6']}[o.g];
    var im = await h.loadImg(files[0]), W = im.naturalWidth, H = im.naturalHeight, pad = Math.max(W, H) * o.p / 100, CW = W + 2 * pad, CH = H + 2 * pad;
    if (o.sh !== 'auto') { var a = +o.sh; if (CW / CH > a) CH = CW / a; else CW = CH * a; }
    var c = h.canvas(CW, CH), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, G[0]); gr.addColorStop(1, G[1]); x.fillStyle = gr; x.fillRect(0, 0, CW, CH);
    var X = (CW - W) / 2, Y = (CH - H) / 2, r = Math.min(W, H) * .03;
    function path(){ x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
    x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = pad * .6; x.shadowOffsetY = pad * .15; path(); x.fillStyle = '#fff'; x.fill(); x.restore();
    x.save(); path(); x.clip(); x.drawImage(im, X, Y); x.restore();
    ui.out(await h.blob(c, 'image/png'), h.base(files[0].name) + '-pretty.png', {info: Math.round(CW) + '×' + Math.round(CH)});
  }});

add({id: 'blur-image', name: 'Hide part of a photo', cat: 'image', ic: '🙈', aud: 'csw', kw: 'blur pixelate censor hide face name address screenshot redact',
  desc: 'Cover names, faces, addresses or numbers on a photo or screenshot. Drag over what to hide.', type: 'custom',
  mount: function(root, h){
    var im = null, name = 'photo', boxes = [], mode = 'pix', cv = h.el('canvas', {'aria-label': 'Drag over the parts to hide'}), cur = null;
    function render(c, scale){
      var x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
      boxes.forEach(function(b){
        var X = b.x * c.width, Y = b.y * c.height, W = b.w * c.width, H = b.h * c.height; if (W < 2 || H < 2) return;
        if (b.m === 'black') { x.fillStyle = '#000'; x.fillRect(X, Y, W, H); return; }
        var blk = Math.max(6, Math.round(Math.max(c.width, c.height) / 60)), t = h.canvas(Math.max(1, W / blk), Math.max(1, H / blk)), tx = t.getContext('2d');
        tx.drawImage(c, X, Y, W, H, 0, 0, t.width, t.height); x.save(); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, t.width, t.height, X, Y, W, H); x.restore();
      });
    }
    function show(){ if (!im) return; var k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)); cv.width = im.naturalWidth * k; cv.height = im.naturalHeight * k; render(cv); }
    function at(e){ var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
    cv.addEventListener('pointerdown', function(e){ if (!im) return; cv.setPointerCapture(e.pointerId); var p = at(e); cur = {x: p[0], y: p[1], w: 0, h: 0, m: mode, sx: p[0], sy: p[1]}; boxes.push(cur); });
    cv.addEventListener('pointermove', function(e){ if (!cur) return; var p = at(e); cur.x = Math.min(cur.sx, p[0]); cur.y = Math.min(cur.sy, p[1]); cur.w = Math.abs(p[0] - cur.sx); cur.h = Math.abs(p[1] - cur.sy); show(); });
    cv.addEventListener('pointerup', function(){ if (cur && cur.w < .01 && cur.h < .01) boxes.pop(); cur = null; show(); });
    var inp = h.el('input', {type: 'file', accept: IMG, class: 'vh', id: 'blf'}); inp.addEventListener('change', function(){ var f = inp.files[0]; if (!f) return; name = h.base(f.name); h.loadImg(f).then(function(i){ im = i; boxes = []; show(); }); inp.value = ''; });
    var seg = h.form([{k: 'm', t: 'seg', l: 'Cover with', ch: [['pix', 'Pixels'], ['black', 'Black box']]}], {m: 'pix'}, function(){}, null);
    seg.querySelectorAll('button').forEach(function(b, i){ b.addEventListener('click', function(){ mode = i ? 'black' : 'pix'; }); });
    root.append(h.el('label', {class: 'btn g', for: 'blf', style: 'margin:12px 0;width:100%'}, '🖼️ Pick a photo or screenshot'), inp, h.el('div', {class: 'stage'}, cv), h.el('div', {class: 'box'}, seg),
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save', onclick: function(){ if (!im) return h.toast('Pick a photo first'); var c = h.canvas(im.naturalWidth, im.naturalHeight); render(c); h.blob(c, 'image/png').then(function(b){ h.save(b, name + '-hidden.png'); }); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Undo', onclick: function(){ boxes.pop(); show(); }})),
      h.el('p', {class: 'note', text: 'Black boxes hide text for sure. Pixels look softer but very small text can sometimes still be guessed, so use black boxes for passwords and account numbers.'}));
  }});

add({id: 'signature-maker', name: 'Signature maker', cat: 'money', ic: '✍️', aud: 'w', kw: 'draw signature online transparent png e-signature sign documents',
  desc: 'Draw your signature with your finger or mouse and save it as a clean see-through image for documents.', type: 'custom',
  mount: function(root, h){
    var cv = h.el('canvas', {width: 1200, height: 450, style: 'background:#fff;touch-action:none;border-radius:14px;width:100%;box-shadow:inset 0 0 0 1px var(--line)', 'aria-label': 'Sign here'}), x = cv.getContext('2d'), col = '#111111', strokes = [], cur = null;
    function redraw(){ x.clearRect(0, 0, cv.width, cv.height); x.lineCap = x.lineJoin = 'round'; strokes.forEach(function(s){ x.strokeStyle = s.c; x.beginPath(); s.p.forEach(function(p, i){ x.lineWidth = p[2]; if (i) { x.quadraticCurveTo(s.p[i - 1][0], s.p[i - 1][1], (p[0] + s.p[i - 1][0]) / 2, (p[1] + s.p[i - 1][1]) / 2); x.stroke(); x.beginPath(); x.moveTo((p[0] + s.p[i - 1][0]) / 2, (p[1] + s.p[i - 1][1]) / 2); } else x.moveTo(p[0], p[1]); }); x.stroke(); }); }
    function pt(e){ var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height, 5 + (e.pressure && e.pressure !== .5 ? e.pressure * 6 : 2)]; }
    cv.addEventListener('pointerdown', function(e){ cv.setPointerCapture(e.pointerId); cur = {c: col, p: [pt(e)]}; strokes.push(cur); });
    cv.addEventListener('pointermove', function(e){ if (!cur) return; var p = pt(e), l = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2) { cur.p.push(p); redraw(); } });
    cv.addEventListener('pointerup', function(){ cur = null; });
    var colors = h.el('div', {class: 'seg'}); [['#111111', 'Black'], ['#1a3fb0', 'Blue']].forEach(function(c, i){ var b = h.el('button', {type: 'button', 'aria-pressed': i ? 'false' : 'true', text: c[1], onclick: function(){ col = c[0]; colors.querySelectorAll('button').forEach(function(z){ z.setAttribute('aria-pressed', z === b ? 'true' : 'false'); }); }}); colors.appendChild(b); });
    function trimmed(){ var d = x.getImageData(0, 0, cv.width, cv.height).data, a = cv.width, b = cv.height, c2 = 0, d2 = 0; for (var y = 0; y < cv.height; y++) for (var xx = 0; xx < cv.width; xx++) if (d[(y * cv.width + xx) * 4 + 3]) { a = Math.min(a, xx); b = Math.min(b, y); c2 = Math.max(c2, xx); d2 = Math.max(d2, y); } if (c2 <= a) return null; var p = 16, o = h.canvas(c2 - a + 2 * p, d2 - b + 2 * p); o.getContext('2d').drawImage(cv, a - p, b - p, o.width, o.height, 0, 0, o.width, o.height); return o; }
    root.append(h.el('div', {class: 'box'}, cv, h.el('div', {style: 'margin-top:10px'}, colors), h.el('div', {class: 'btns'},
      h.el('button', {class: 'btn', type: 'button', text: 'Save signature', onclick: function(){ var t = trimmed(); if (!t) return h.toast('Sign in the box first'); h.blob(t, 'image/png').then(function(b){ h.save(b, 'signature.png'); }); }}),
      h.el('button', {class: 'btn g', type: 'button', text: 'Undo', onclick: function(){ strokes.pop(); redraw(); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Clear', onclick: function(){ strokes = []; redraw(); }}))),
      h.el('p', {class: 'note', text: 'Your signature is a PNG with a see-through background, so it sits cleanly on any document. It is never sent anywhere.'}));
  }});
})();
