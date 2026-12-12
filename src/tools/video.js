/* Video and audio tools. Videos are re-recorded with the device's own encoder (MediaRecorder): no upload, no big download. */
(function(){
var add = TB.add.bind(TB);
var VID = 'video/*,.mov,.mp4,.m4v,.webm';
var AC = null; function ac(){ if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); return AC; }
function recType(){ var c = ['video/mp4;codecs="avc1.42E01E,mp4a.40.2"', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']; for (var i = 0; i < c.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported(c[i])) return c[i]; return ''; }
function audType(){ var c = ['audio/mp4', 'audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']; for (var i = 0; i < c.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported(c[i])) return c[i]; return ''; }

/* One shared player per page: a video element can feed Web Audio only once. */
var P = null;
function player(){
  if (P) return P;
  var v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  P = {v: v}; return P;
}
function open(file){
  var p = player(), v = p.v; if (p.url) URL.revokeObjectURL(p.url); p.url = URL.createObjectURL(file); v.src = p.url;
  return new Promise(function(ok, no){ v.onloadedmetadata = function(){ ok(v); }; v.onerror = function(){ no(new Error('This browser can\'t open that video. Try another, or pick it from Files.')); }; });
}
/* Re-record [a, b] of the video at a size and bitrate, optionally muted. Plays in real time. */
async function rerecord(file, o, ui){
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw new Error('This browser can\'t re-make videos. On iPhone, update to iOS 16 or newer and use Safari.');
  var v = await open(file), p = P, d = v.duration; if (!isFinite(d) || d <= 0) d = 60;
  var a = Math.max(0, o.a || 0), b = Math.min(d, o.b > 0 ? o.b : d); if (b - a < .2) throw new Error('Pick a longer part of the video.');
  var len = b - a, w0 = v.videoWidth || 1280, h0 = v.videoHeight || 720, vbr, abr = o.mute ? 0 : 64e3;
  if (o.mb) { var tot = o.mb * 1048576 * 8 * .92 / len; abr = o.mute ? 0 : tot < 400e3 ? 32e3 : 64e3; vbr = Math.min(2.5e6, Math.max(100e3, tot - abr)); }
  else vbr = o.vbr || 4e6;
  var short = o.short || (vbr >= 1.2e6 ? 720 : vbr >= 600e3 ? 540 : vbr >= 300e3 ? 360 : 240), k = Math.min(1, short / Math.min(w0, h0));
  var W = Math.round(w0 * k / 2) * 2, H = Math.round(h0 * k / 2) * 2, c = TB.h.canvas(W, H), g = c.getContext('2d'), stream = c.captureStream(30);
  v.muted = !!o.mute;
  if (!o.mute) { try { var A = ac(); if (!p.src) p.src = A.createMediaElementSource(v); await A.resume(); var dst = A.createMediaStreamDestination(); p.src.disconnect(); p.src.connect(dst); dst.stream.getAudioTracks().forEach(function(t){ stream.addTrack(t); }); } catch(e){ v.muted = true; } }
  var mime = recType(), rec = new MediaRecorder(stream, Object.assign({videoBitsPerSecond: Math.round(vbr)}, abr ? {audioBitsPerSecond: abr} : {}, mime ? {mimeType: mime} : {})), parts = [];
  rec.ondataavailable = function(e){ if (e.data && e.data.size) parts.push(e.data); };
  var lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch(e){}
  var drawing = true; function draw(){ if (!drawing) return; g.drawImage(v, 0, 0, W, H); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(draw); else requestAnimationFrame(draw); }
  function onHide(){ if (document.hidden) { v.pause(); if (rec.state === 'recording') rec.pause(); } else if (rec.state === 'paused') { rec.resume(); v.play(); } }
  document.addEventListener('visibilitychange', onHide);
  v.currentTime = a; await new Promise(function(r){ v.onseeked = r; setTimeout(r, 1500); });
  var done = new Promise(function(r){ rec.onstop = r; });
  g.drawImage(v, 0, 0, W, H); rec.start(1000);
  try { await v.play(); } catch(e){ v.muted = true; try { await v.play(); } catch(e2){} }
  draw();
  var tick = setInterval(function(){ var f = (v.currentTime - a) / len; ui.progress(Math.min(1, f)); var left = Math.max(0, Math.round(b - v.currentTime)); ui.status('Working… ' + Math.round(f * 100) + '% · about ' + (left < 60 ? left + ' s' : Math.ceil(left / 60) + ' min') + ' left. Keep this screen open.'); if (v.currentTime >= b - .05 || v.ended) stop(); }, 120);
  var stopped = false; function stop(){ if (stopped) return; stopped = true; drawing = false; clearInterval(tick); v.pause(); if (rec.state !== 'inactive') rec.stop(); }
  v.onended = stop;
  await done; document.removeEventListener('visibilitychange', onHide); try { lock && lock.release(); } catch(e){}
  var type = (mime || (parts[0] && parts[0].type) || 'video/mp4').split(';')[0];
  return {blob: new Blob(parts, {type: type}), ext: /webm/.test(type) ? 'webm' : 'mp4', W: W, H: H};
}
TB.vid = {rerecord: rerecord, open: open};

/* custom page with a picker, fields, and a Go button (a tap, so the browser lets the sound play) */
function vidPage(root, h, st, cfg){
  var o = h.defaults(cfg.fields, st.get()), file = null, busy = false;
  var inp = h.el('input', {type: 'file', accept: cfg.accept || VID, class: 'vh', id: 'vf'});
  var pick = h.el('label', {class: 'pick', for: 'vf'}, h.el('div', {class: 'plus', text: '+'}), h.el('b', {text: cfg.pick || 'Pick a video'}), h.el('span', {text: 'Stays on your device'}));
  var info = h.el('p', {class: 'note hide'}), status = h.el('p', {class: 'status', 'aria-live': 'polite'}), bar = h.el('div', {class: 'bar hide'}, h.el('i')), outs = h.el('div', {class: 'outs'});
  var ui = {status: function(t, e){ status.className = 'status' + (e ? ' err' : ''); status.textContent = t || ''; }, progress: function(f){ bar.classList.toggle('hide', f == null); if (f != null) bar.firstChild.style.width = f * 100 + '%'; },
    out: function(b, name, extra){ var u = URL.createObjectURL(b), card = h.el('div', {class: 'oc'}); if (/^video/.test(b.type)) card.appendChild(h.el('video', {src: u, controls: true, playsinline: true})); else if (/^audio/.test(b.type)) card.appendChild(h.el('audio', {src: u, controls: true})); else if (/^image/.test(b.type)) card.appendChild(h.el('img', {src: u, alt: name}));
      card.appendChild(h.el('div', {class: 'meta'}, h.el('span', {text: name}), h.el('b', {text: (extra || '') + h.size(b.size)}))); card.appendChild(h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Save', onclick: function(){ h.save(b, name); }}))); outs.prepend(card); }};
  var go = h.el('button', {class: 'btn', type: 'button', disabled: true, text: cfg.go || 'Start', onclick: async function(){
    if (!file || busy) return; busy = true; go.disabled = true; outs.replaceChildren(); ui.progress(0);
    try { var msg = await cfg.run(file, o, ui, h); ui.status(typeof msg === 'string' ? msg : 'Done.'); } catch(e){ ui.status(e.message || 'Something went wrong.', true); }
    ui.progress(null); busy = false; go.disabled = false;
  }});
  inp.addEventListener('change', async function(){ var f = inp.files[0]; inp.value = ''; if (!f) return; file = f; pick.querySelector('b').textContent = f.name; pick.querySelector('span').textContent = h.size(f.size) + ' · tap to pick another'; go.disabled = false; ui.status(''); if (cfg.onPick) { try { await cfg.onPick(f, o, info, h); } catch(e){ ui.status(e.message, true); } } });
  root.append(pick, inp, info, cfg.fields && cfg.fields.length ? h.el('div', {class: 'box'}, h.form(cfg.fields, o, function(){}, st)) : '', h.el('div', {class: 'btns'}, go), status, bar, outs);
  if (cfg.note) root.appendChild(h.el('p', {class: 'note', text: cfg.note}));
}
async function vinfo(f, o, info, h){ var v = await open(f); info.classList.remove('hide'); info.textContent = (v.videoWidth ? v.videoWidth + '×' + v.videoHeight + ' · ' : '') + fmtT(v.duration) + ' long · ' + h.size(f.size); return v; }
function fmtT(s){ if (!isFinite(s)) return '?'; s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

add({id: 'shrink-video', name: 'Shrink a video', cat: 'video', ic: '📉', aud: 'csw', kw: 'compress video reduce video size smaller mp4 mov email discord whatsapp send', rel: ['trim-video', 'image-compressor', 'video-to-gif'],
  desc: 'Make a video small enough to send by text, email, Discord or WhatsApp, right on your phone. Nothing is uploaded.', type: 'custom',
  how: ['Pick a video.', 'Pick how small it needs to be, then tap Shrink.', 'Keep the screen open while it plays through once, then tap Save.'],
  mount: function(root, h, st){ vidPage(root, h, st, {go: 'Shrink', onPick: vinfo, fields: [{k: 'mb', t: 'seg', l: 'Make it', d: 20, ch: [[25, 'Under 25 MB'], [20, 'Under 20 MB'], [10, 'Under 10 MB'], [8, 'Under 8 MB'], [3, 'Under 3 MB']]}],
    note: 'It plays the video through once while it re-records it, so a 2-minute video takes about 2 minutes. Long videos get smaller by lowering the picture size.',
    run: async function(f, o, ui, h){ if (f.size <= o.mb * 1048576 * .97) return 'Good news: this video is already under ' + o.mb + ' MB (' + h.size(f.size) + '), so you can send it as it is.';
      var r = await rerecord(f, {mb: +o.mb}, ui); if (r.blob.size >= f.size) return 'This video is already as small as this tool can make it (' + h.size(f.size) + '). Try a smaller size above.'; ui.out(r.blob, h.base(f.name) + '-small.' + r.ext, h.size(f.size) + ' → '); return 'Done: ' + h.size(f.size) + ' → ' + h.size(r.blob.size) + ' (' + r.W + '×' + r.H + ').'; }}); }});

add({id: 'trim-video', name: 'Trim a video', cat: 'video', ic: '✂️', aud: 'cs', kw: 'cut video trim clip start end shorten video online',
  desc: 'Keep just the part you want: set where the clip starts and ends, and save the trimmed video.', type: 'custom',
  mount: function(root, h, st){ var dur = 0; vidPage(root, h, st, {go: 'Trim', fields: [{k: 'a', l: 'Start at', d: 0, u: 'seconds', keep: false}, {k: 'b', l: 'End at', d: '', u: 'seconds', keep: false, ph: 'end'}, {k: 'mute', t: 'check', l: 'Remove the sound', d: false, keep: false}, {k: 'q', t: 'seg', l: 'Quality', d: 'hi', ch: [['hi', 'High'], ['mid', 'Smaller file']]}],
    onPick: async function(f, o, info){ var v = await vinfo(f, o, info, h); dur = v.duration; info.textContent += ' · Tip: type the start and end in seconds.'; },
    run: async function(f, o, ui, h){ var r = await rerecord(f, {a: h.num(o.a) || 0, b: h.num(o.b) || 0, mute: o.mute, vbr: o.q === 'hi' ? 5e6 : 1.5e6, short: o.q === 'hi' ? 1080 : 720}, ui); ui.out(r.blob, h.base(f.name) + '-trim.' + r.ext); }}); }});

add({id: 'mute-video', name: 'Remove sound from video', cat: 'video', ic: '🔇', aud: 'c', kw: 'mute video remove audio silent video strip sound',
  desc: 'Make a silent copy of a video, for posting with music or sharing without background noise.', type: 'custom',
  mount: function(root, h, st){ vidPage(root, h, st, {go: 'Remove sound', onPick: vinfo, fields: [{k: 'q', t: 'seg', l: 'Quality', d: 'hi', ch: [['hi', 'High'], ['mid', 'Smaller file']]}],
    run: async function(f, o, ui, h){ var r = await rerecord(f, {mute: true, vbr: o.q === 'hi' ? 5e6 : 1.5e6, short: o.q === 'hi' ? 1080 : 720}, ui); ui.out(r.blob, h.base(f.name) + '-silent.' + r.ext); }}); }});

async function frameAt(v, t){ return new Promise(function(r){ var done = false; function ok(){ if (!done) { done = true; r(); } } v.onseeked = ok; v.currentTime = t; setTimeout(ok, 2500); }); }
async function primed(f){ var v = await open(f); v.muted = true; try { await v.play(); v.pause(); } catch(e){} return v; }

add({id: 'video-to-gif', name: 'Video to GIF', cat: 'video', ic: '🎞️', aud: 'cs', kw: 'video to gif convert mp4 to gif make gif from video clip reaction',
  desc: 'Turn a few seconds of any video into a looping GIF. Pick the start, length and size.', type: 'custom',
  mount: function(root, h, st){ vidPage(root, h, st, {go: 'Make GIF', onPick: vinfo, fields: [{k: 'a', l: 'Start at', d: 0, u: 'seconds', keep: false}, {k: 'len', t: 'seg', l: 'Length', d: 3, ch: [[2, '2 s'], [3, '3 s'], [5, '5 s'], [8, '8 s']]}, {k: 'fps', t: 'seg', l: 'Smoothness', d: 10, ch: [[8, 'Low'], [10, 'Medium'], [15, 'High']]}, {k: 'w', t: 'seg', l: 'Width', d: 360, ch: [[240, '240'], [360, '360'], [480, '480']]}],
    run: async function(f, o, ui, h){
      await h.loadScript('/a/v/gifenc.js'); var G = window.gifenc, v = await primed(f), a = Math.max(0, h.num(o.a) || 0), len = Math.min(+o.len, Math.max(.2, v.duration - a)), n = Math.max(2, Math.round(len * o.fps));
      var W = +o.w, H = Math.round(W * v.videoHeight / v.videoWidth / 2) * 2, c = h.canvas(W, H), x = c.getContext('2d', {willReadFrequently: true}), enc = G.GIFEncoder(), pal = null;
      for (var i = 0; i < n; i++) {
        await frameAt(v, a + i / o.fps); x.drawImage(v, 0, 0, W, H); var d = x.getImageData(0, 0, W, H).data;
        if (!pal || i % 10 === 0) pal = G.quantize(d, 256); enc.writeFrame(G.applyPalette(d, pal), W, H, {palette: pal, delay: Math.round(1000 / o.fps)});
        ui.progress(i / n); ui.status('Making frames… ' + (i + 1) + ' of ' + n);
      }
      enc.finish(); ui.out(new Blob([enc.bytes()], {type: 'image/gif'}), h.base(f.name) + '.gif', W + '×' + H + ' · ');
    }}); }});

add({id: 'video-frame', name: 'Save a frame from a video', cat: 'video', ic: '🖼️', aud: 'cs', kw: 'screenshot from video extract frame still image thumbnail from video',
  desc: 'Scrub to the perfect moment in a video and save it as a full-size photo. Great for thumbnails.', type: 'custom',
  mount: function(root, h){
    var v = h.el('video', {controls: true, playsinline: true, muted: true, style: 'width:100%;border-radius:14px;background:#000;max-height:60vh'}), name = 'frame', box = h.el('div', {class: 'hide'});
    var inp = h.el('input', {type: 'file', accept: VID, class: 'vh', id: 'vff'}); inp.addEventListener('change', function(){ var f = inp.files[0]; if (!f) return; name = h.base(f.name); v.src = URL.createObjectURL(f); box.classList.remove('hide'); inp.value = ''; });
    var step = function(s){ v.pause(); v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + s)); };
    box.append(v, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g sm', type: 'button', text: '◀ 1 s', onclick: function(){ step(-1); }}), h.el('button', {class: 'btn g sm', type: 'button', text: '◀ frame', onclick: function(){ step(-1 / 30); }}), h.el('button', {class: 'btn g sm', type: 'button', text: 'frame ▶', onclick: function(){ step(1 / 30); }}), h.el('button', {class: 'btn g sm', type: 'button', text: '1 s ▶', onclick: function(){ step(1); }})),
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: '📸 Save this frame', onclick: function(){ var c = h.canvas(v.videoWidth, v.videoHeight); c.getContext('2d').drawImage(v, 0, 0); h.blob(c, 'image/jpeg', .95).then(function(b){ h.save(b, name + '-' + v.currentTime.toFixed(2).replace('.', '_') + 's.jpg'); }); }})));
    root.append(h.el('label', {class: 'pick', for: 'vff'}, h.el('div', {class: 'plus', text: '+'}), h.el('b', {text: 'Pick a video'}), h.el('span', {text: 'Stays on your device'})), inp, box);
  }});

/* audio */
function wav(buf, a, b, mono, rate){
  var sr = buf.sampleRate, s0 = Math.floor(a * sr), s1 = Math.floor(b * sr), ch = mono ? 1 : Math.min(2, buf.numberOfChannels), step = rate ? sr / rate : 1, outR = rate || sr;
  var n = Math.floor((s1 - s0) / step), data = new DataView(new ArrayBuffer(44 + n * ch * 2)), C = [];
  for (var c = 0; c < buf.numberOfChannels; c++) C.push(buf.getChannelData(c));
  function S(o, s){ for (var i = 0; i < s.length; i++) data.setUint8(o + i, s.charCodeAt(i)); }
  S(0, 'RIFF'); data.setUint32(4, 36 + n * ch * 2, true); S(8, 'WAVEfmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true); data.setUint32(24, outR, true); data.setUint32(28, outR * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true); S(36, 'data'); data.setUint32(40, n * ch * 2, true);
  var p = 44;
  for (var i = 0; i < n; i++) { var idx = s0 + Math.floor(i * step); for (c = 0; c < ch; c++) { var v = mono && C.length > 1 ? (C[0][idx] + C[1][idx]) / 2 : C[Math.min(c, C.length - 1)][idx]; v = Math.max(-1, Math.min(1, v || 0)); data.setInt16(p, v < 0 ? v * 0x8000 : v * 0x7FFF, true); p += 2; } }
  return new Blob([data], {type: 'audio/wav'});
}
async function decode(f){ var ab = await TB.h.readBuf(f); return new Promise(function(ok, no){ var done = false; var p = ac().decodeAudioData(ab, function(b){ done = true; ok(b); }, function(){ no(new Error('This browser couldn\'t read the sound in that file.')); }); if (p && p.then) p.then(function(b){ if (!done) ok(b); }, function(){ no(new Error('This browser couldn\'t read the sound in that file.')); }); }); }
TB.aud = {wav: wav, decode: decode};
function wave(buf, cv, a, b){ var x = cv.getContext('2d'), W = cv.width, H = cv.height, d = buf.getChannelData(0), n = d.length, st = Math.max(1, Math.floor(n / W)); x.clearRect(0, 0, W, H); x.fillStyle = getComputedStyle(document.body).getPropertyValue('--acc') || '#ff6a3d';
  for (var i = 0; i < W; i++) { var mx = 0; for (var j = 0; j < st; j += 8) { var v = Math.abs(d[i * st + j] || 0); if (v > mx) mx = v; } var hh = Math.max(1, mx * H); x.globalAlpha = (i / W * buf.duration >= a && i / W * buf.duration <= b) ? 1 : .25; x.fillRect(i, (H - hh) / 2, 1, hh); } x.globalAlpha = 1; }

add({id: 'video-to-audio', name: 'Get the sound from a video', cat: 'video', ic: '🎵', aud: 'cs', kw: 'extract audio from video mp4 to wav video to mp3 sound only voice from video',
  desc: 'Pull the audio out of a video and save it as a sound file. Fast, and the video never leaves your phone.', type: 'custom',
  mount: function(root, h, st){ vidPage(root, h, st, {go: 'Get the sound', fields: [{k: 'q', t: 'seg', l: 'Quality', d: 'voice', ch: [['full', 'Full (big file)'], ['voice', 'Voice (smaller)']]}],
    run: async function(f, o, ui, h){ ui.status('Reading the sound…'); var buf = await decode(f); var b = o.q === 'full' ? wav(buf, 0, buf.duration, false) : wav(buf, 0, buf.duration, true, 22050); ui.out(b, h.base(f.name) + '.wav', fmtT(buf.duration) + ' · '); }}); }});

add({id: 'audio-trimmer', name: 'Trim audio', cat: 'video', ic: '🎚️', aud: 'cs', kw: 'cut audio trim mp3 ringtone clip sound voice memo shorten',
  desc: 'Cut a song, voice memo or recording down to the part you want, with a waveform to guide you.', type: 'custom',
  mount: function(root, h){
    var buf = null, name = 'audio', cv = h.el('canvas', {width: 900, height: 120, style: 'width:100%;height:110px;display:block'}), a = h.el('input', {type: 'range', min: 0, max: 1, step: .01, value: 0, 'aria-label': 'Start'}), b = h.el('input', {type: 'range', min: 0, max: 1, step: .01, value: 1, 'aria-label': 'End'}), lab = h.el('p', {class: 'status'}), box = h.el('div', {class: 'box hide'}), src = null;
    function upd(){ if (!buf) return; if (+a.value > +b.value - .01) a.value = +b.value - .01; var A = a.value * buf.duration, B = b.value * buf.duration; wave(buf, cv, A, B); lab.textContent = 'Keep ' + fmtT(A) + ' to ' + fmtT(B) + ' (' + (B - A).toFixed(1) + ' s)'; }
    a.addEventListener('input', upd); b.addEventListener('input', upd);
    var inp = h.el('input', {type: 'file', accept: 'audio/*,video/*,.m4a,.mp3,.wav,.aac,.mov,.mp4', class: 'vh', id: 'atf'});
    inp.addEventListener('change', function(){ var f = inp.files[0]; inp.value = ''; if (!f) return; name = h.base(f.name); lab.textContent = 'Reading…'; decode(f).then(function(x){ buf = x; box.classList.remove('hide'); upd(); }, function(e){ lab.textContent = e.message; }); });
    function play(){ if (src) try { src.stop(); } catch(e){} var A = ac(); A.resume(); src = A.createBufferSource(); src.buffer = buf; src.connect(A.destination); src.start(0, a.value * buf.duration, (b.value - a.value) * buf.duration); }
    box.append(cv, h.el('div', {class: 'f w', style: 'margin-top:8px'}, h.el('span', {class: 'lab', text: 'Start'}), a), h.el('div', {class: 'f w'}, h.el('span', {class: 'lab', text: 'End'}), b), lab,
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g', type: 'button', text: '▶ Listen', onclick: play}), h.el('button', {class: 'btn g', type: 'button', text: '■', 'aria-label': 'Stop', onclick: function(){ if (src) try { src.stop(); } catch(e){} }}), h.el('button', {class: 'btn', type: 'button', text: 'Save clip', onclick: function(){ h.save(wav(buf, a.value * buf.duration, b.value * buf.duration, false), name + '-clip.wav'); }})));
    root.append(h.el('label', {class: 'pick', for: 'atf'}, h.el('div', {class: 'plus', text: '+'}), h.el('b', {text: 'Pick a sound or video'}), h.el('span', {text: 'MP3, M4A, WAV, voice memos'})), inp, lab, box);
  }});

add({id: 'voice-recorder', name: 'Voice recorder', cat: 'video', ic: '🎤', aud: 'csw', kw: 'record audio online microphone voice memo recorder sound',
  desc: 'Record your voice with one tap and save it. Nothing is sent anywhere.', type: 'custom',
  mount: function(root, h){
    var rec = null, parts = [], t0 = 0, tm = null, stream = null, clock = h.el('div', {class: 'big-out', text: '0:00'}), outs = h.el('div', {class: 'outs'}), lvl = h.el('div', {class: 'bar'}, h.el('i')), an = null;
    var btn = h.el('button', {class: 'btn', type: 'button', text: '● Record', onclick: async function(){
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      if (!window.MediaRecorder) return h.toast('This browser can\'t record sound');
      try { stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); } catch(e){ return h.toast('Allow the microphone to record'); }
      var m = audType(); rec = new MediaRecorder(stream, m ? {mimeType: m} : {}); parts = [];
      rec.ondataavailable = function(e){ if (e.data.size) parts.push(e.data); };
      rec.onstop = function(){ clearInterval(tm); stream.getTracks().forEach(function(t){ t.stop(); }); btn.textContent = '● Record'; var type = (m || parts[0] && parts[0].type || 'audio/mp4').split(';')[0], b = new Blob(parts, {type: type}), name = 'recording-' + new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-') + '.' + (/webm/.test(type) ? 'webm' : /ogg/.test(type) ? 'ogg' : 'm4a');
        var card = h.el('div', {class: 'oc'}, h.el('audio', {src: URL.createObjectURL(b), controls: true}), h.el('div', {class: 'meta'}, h.el('span', {text: name}), h.el('b', {text: clock.textContent + ' · ' + h.size(b.size)})), h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Save', onclick: function(){ h.save(b, name); }}))); outs.prepend(card); };
      try { var A = ac(); await A.resume(); an = A.createAnalyser(); A.createMediaStreamSource(stream).connect(an); } catch(e){ an = null; }
      rec.start(500); t0 = Date.now(); btn.textContent = '■ Stop';
      tm = setInterval(function(){ var s = Math.floor((Date.now() - t0) / 1000); clock.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (an) { var d = new Uint8Array(an.fftSize); an.getByteTimeDomainData(d); var m2 = 0; for (var i = 0; i < d.length; i++) m2 = Math.max(m2, Math.abs(d[i] - 128)); lvl.firstChild.style.width = Math.min(100, m2 / 128 * 160) + '%'; } }, 100);
    }});
    root.append(h.el('div', {class: 'box'}, clock, lvl, h.el('div', {class: 'btns'}, btn)), outs);
  }});

add({id: 'tap-tempo', name: 'Tap tempo (BPM)', cat: 'video', ic: '🥁', aud: 'c', kw: 'bpm counter tap tempo beats per minute song speed music',
  desc: 'Tap along to any song to find its beats per minute, for editing videos to the beat.', type: 'custom',
  mount: function(root, h){
    var taps = [], out = h.el('div', {class: 'big-out', text: '—'}), sub = h.el('p', {class: 'note', style: 'text-align:center', text: 'Tap the button on every beat.'});
    var pad = h.el('button', {class: 'btn', type: 'button', style: 'min-height:160px;font-size:26px;width:100%', text: 'TAP', onpointerdown: function(e){ e.preventDefault(); tap(); }});
    function tap(){ var t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 2500) taps = []; taps.push(t); if (taps.length > 16) taps.shift(); if (taps.length > 1) { var bpm = 60000 * (taps.length - 1) / (taps[taps.length - 1] - taps[0]); out.textContent = Math.round(bpm) + ' BPM'; sub.textContent = taps.length + ' taps · ' + (60000 / bpm / 1000).toFixed(3) + ' s per beat'; } }
    document.addEventListener('keydown', function(e){ if (e.code === 'Space' || e.key === 't') { e.preventDefault(); tap(); } });
    root.append(h.el('div', {class: 'box'}, out, sub, pad, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g', type: 'button', text: 'Reset', onclick: function(){ taps = []; out.textContent = '—'; sub.textContent = 'Tap the button on every beat.'; }}))), h.el('p', {class: 'note', text: 'On a computer you can tap the space bar.'}));
  }});

add({id: 'metronome', name: 'Metronome', cat: 'video', ic: '🎼', aud: 'cs', kw: 'metronome online bpm click practice music beat',
  desc: 'A steady click for practice, with accents on the first beat. Set the tempo in one tap.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'bpm', d: 100}, {k: 'b', d: 4}], st.get()), on = false, next = 0, beat = 0, timer = null, dots = h.el('div', {style: 'display:flex;gap:10px;justify-content:center;margin:14px 0'});
    var big = h.el('div', {class: 'big-out', text: o.bpm + ' BPM'}), rng = h.el('input', {type: 'range', min: 30, max: 240, value: o.bpm, 'aria-label': 'Tempo'});
    function setB(v){ o.bpm = Math.max(30, Math.min(240, Math.round(v))); rng.value = o.bpm; big.textContent = o.bpm + ' BPM'; st.set(o); }
    rng.addEventListener('input', function(){ setB(+rng.value); });
    function drawDots(){ dots.replaceChildren(); for (var i = 0; i < o.b; i++) dots.appendChild(h.el('i', {style: 'width:18px;height:18px;border-radius:50%;background:var(--card2);box-shadow:inset 0 0 0 1px var(--line)'})); }
    function sched(){ var A = ac(); while (next < A.currentTime + .1) { var os = A.createOscillator(), g = A.createGain(), acc = beat % o.b === 0; os.frequency.value = acc ? 1500 : 1000; g.gain.setValueAtTime(.0001, next); g.gain.exponentialRampToValueAtTime(acc ? .6 : .35, next + .002); g.gain.exponentialRampToValueAtTime(.0001, next + .05); os.connect(g).connect(A.destination); os.start(next); os.stop(next + .06);
      (function(bb, t){ setTimeout(function(){ [].forEach.call(dots.children, function(d, i){ d.style.background = i === bb ? 'var(--acc)' : 'var(--card2)'; }); }, Math.max(0, (t - A.currentTime) * 1000)); })(beat % o.b, next);
      beat++; next += 60 / o.bpm; } }
    var btn = h.el('button', {class: 'btn', type: 'button', text: '▶ Start', onclick: function(){ on = !on; btn.textContent = on ? '■ Stop' : '▶ Start'; if (on) { var A = ac(); A.resume(); next = A.currentTime + .05; beat = 0; timer = setInterval(sched, 25); } else clearInterval(timer); }});
    var beatsF = h.form([{k: 'b', t: 'seg', l: 'Beats per bar', ch: [[2, '2'], [3, '3'], [4, '4'], [6, '6']]}], o, function(){ drawDots(); }, st);
    drawDots();
    root.append(h.el('div', {class: 'box'}, big, dots, rng, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g sm', type: 'button', text: '−5', onclick: function(){ setB(o.bpm - 5); }}), h.el('button', {class: 'btn g sm', type: 'button', text: '−1', onclick: function(){ setB(o.bpm - 1); }}), h.el('button', {class: 'btn g sm', type: 'button', text: '+1', onclick: function(){ setB(o.bpm + 1); }}), h.el('button', {class: 'btn g sm', type: 'button', text: '+5', onclick: function(){ setB(o.bpm + 5); }})), h.el('div', {style: 'margin-top:12px'}, beatsF), h.el('div', {class: 'btns'}, btn)));
  }});

add({id: 'tone-generator', name: 'Tone generator', cat: 'video', ic: '〰️', aud: 'cs', kw: 'frequency tone generator hz sine wave test speakers tuning 440',
  desc: 'Play a pure tone at any pitch, for testing speakers, tuning or science class.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'f', d: 440}, {k: 'w', d: 'sine'}, {k: 'v', d: 30}], st.get()), os = null, g = null;
    var big = h.el('div', {class: 'big-out', text: o.f + ' Hz'}), rng = h.el('input', {type: 'range', min: 0, max: 1, step: .001, value: Math.log(o.f / 20) / Math.log(1000), 'aria-label': 'Pitch'});
    function upd(){ big.textContent = Math.round(o.f) + ' Hz'; if (os) { os.frequency.setTargetAtTime(o.f, ac().currentTime, .02); os.type = o.w; g.gain.setTargetAtTime(o.v / 100 * .5, ac().currentTime, .02); } st.set(o); }
    rng.addEventListener('input', function(){ o.f = Math.round(20 * Math.pow(1000, +rng.value)); upd(); });
    var btn = h.el('button', {class: 'btn', type: 'button', text: '▶ Play', onclick: function(){ if (os) { g.gain.setTargetAtTime(0, ac().currentTime, .02); var x = os; setTimeout(function(){ x.stop(); }, 120); os = null; btn.textContent = '▶ Play'; return; } var A = ac(); A.resume(); os = A.createOscillator(); g = A.createGain(); g.gain.value = 0; os.connect(g).connect(A.destination); os.start(); btn.textContent = '■ Stop'; upd(); }});
    root.append(h.el('div', {class: 'box'}, big, rng, h.el('div', {style: 'margin-top:12px'}, h.form([{k: 'w', t: 'seg', l: 'Sound', ch: [['sine', 'Smooth'], ['square', 'Buzzy'], ['triangle', 'Soft'], ['sawtooth', 'Bright']]}, {k: 'v', t: 'range', l: 'Volume', min: 0, max: 100, u: '%'}, {k: 'f', l: 'Exact pitch', u: 'Hz'}], o, function(k){ o.f = Math.max(20, Math.min(20000, h.num(o.f) || 440)); if (k === 'f') rng.value = Math.log(o.f / 20) / Math.log(1000); upd(); }, st)), h.el('div', {class: 'btns'}, btn)),
      h.el('p', {class: 'note', text: 'Start with the volume low. Very high or very loud tones can hurt your ears.'}));
  }});
})();
