/* Phone gadgets (Dec 18, 2026): tools that use the phone's own sensors, camera and speaker.
   Nothing is recorded or sent: sensor readings and camera frames stay on the screen. */
(function(){
var add = TB.add.bind(TB);
function btn(h, t, fn, g){ return h.el('button', {class: 'btn' + (g ? ' g' : ''), type: 'button', text: t, onclick: fn}); }
/* iPhone asks for motion access, and only after a tap */
function motionOK(){ var D = window.DeviceOrientationEvent; return D && typeof D.requestPermission === 'function' ? D.requestPermission().then(function(r){ if (r !== 'granted') throw new Error('Motion access was not allowed. Allow it in Settings > Safari > Motion & Orientation Access.'); }) : Promise.resolve(); }
function stopOnLeave(fn){ window.addEventListener('pagehide', fn); }

/* ---------- bubble level ---------- */
add({id: 'bubble-level', name: 'Bubble level', cat: 'phone', ic: '🫧', aud: 'a', kw: 'bubble level spirit level app phone level tool angle tilt shelf picture frame straight',
  desc: 'Turn your phone into a spirit level. Lay it on a shelf or hold it against a frame to see if it is straight, with the angle in degrees.', type: 'custom',
  how: ['Tap Start and allow motion access if asked.', 'Lay the phone flat for a surface, or stand its long edge against a frame.', 'Tap Set zero on a surface you know is level to calibrate.'],
  mount: function(root, h, st){
    var z = st.get().z || {b: 0, g: 0}, cur = {b: 0, g: 0}, on = false;
    var bub = h.el('i', {class: 'lv-b'}), face = h.el('div', {class: 'lv', 'aria-hidden': 'true'}, h.el('span', {class: 'lv-x'}), h.el('span', {class: 'lv-y'}), bub), read = h.el('div', {class: 'big-out', 'aria-live': 'polite', text: 'Tap Start'});
    function onO(e){ if (e.beta == null) return; cur = {b: e.beta, g: e.gamma}; var b = e.beta - z.b, g = e.gamma - z.g, flat = Math.abs(e.beta) < 50;
      var ax = flat ? g : (e.gamma - z.g), ay = flat ? b : 0, deg = flat ? Math.hypot(b, g) : Math.abs(g), lvl = deg < .5;
      bub.style.transform = 'translate(' + Math.max(-1, Math.min(1, -ax / 15)) * 90 + 'px,' + Math.max(-1, Math.min(1, -ay / 15)) * 90 + 'px)';
      face.classList.toggle('ok', lvl); read.textContent = (lvl ? '✓ Level' : h.n(deg, 1) + '°') + (flat ? '' : ' (edge)'); }
    var go = btn(h, 'Start', function(){ if (on) return; motionOK().then(function(){ on = true; go.textContent = 'Running'; window.addEventListener('deviceorientation', onO); setTimeout(function(){ if (read.textContent === 'Tap Start') read.textContent = 'No motion sensor found. Open this on a phone.'; }, 1500); }).catch(function(e){ read.textContent = e.message; }); });
    root.append(h.el('div', {class: 'box', style: 'text-align:center'}, face, read, h.el('div', {class: 'btns'}, go, btn(h, 'Set zero here', function(){ z = {b: cur.b, g: cur.g}; st.set({z: z}); h.toast('Zero set'); }, true), btn(h, 'Reset zero', function(){ z = {b: 0, g: 0}; st.set({z: z}); }, true))));
    stopOnLeave(function(){ window.removeEventListener('deviceorientation', onO); });
  }});

/* ---------- compass ---------- */
var PTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
add({id: 'compass', name: 'Compass', cat: 'phone', ic: '🧭', aud: 'a', kw: 'compass online phone compass which way is north direction heading magnetic',
  desc: 'A compass on your phone: which way is north and your heading in degrees. Hold the phone flat, away from metal and magnets.', type: 'custom',
  mount: function(root, h){
    var dial = h.el('div', {class: 'cmp', 'aria-hidden': 'true'}, ['N', 'E', 'S', 'W'].map(function(t, i){ return h.el('b', {class: 'cmp-' + t, text: t}); }), h.el('i', {class: 'cmp-n'})), read = h.el('div', {class: 'big-out', 'aria-live': 'polite', text: 'Tap Start'}), got = false;
    function head(e){ var hd = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null; if (hd == null) return; got = true; hd = (hd + 360) % 360; dial.style.transform = 'rotate(' + (-hd) + 'deg)'; read.textContent = Math.round(hd) + '° ' + PTS[Math.round(hd / 45) % 8]; }
    var go = btn(h, 'Start', function(){ motionOK().then(function(){ window.addEventListener('deviceorientationabsolute', head); window.addEventListener('deviceorientation', head); go.textContent = 'Running'; setTimeout(function(){ if (!got) read.textContent = 'No compass found. Open this on a phone.'; }, 2000); }).catch(function(e){ read.textContent = e.message; }); });
    root.append(h.el('div', {class: 'box', style: 'text-align:center'}, h.el('div', {class: 'cmp-w'}, h.el('span', {class: 'cmp-tick', 'aria-hidden': 'true'}), dial), read, h.el('div', {class: 'btns'}, go), h.el('p', {class: 'note', text: 'Shows magnetic north. If it seems off, wave the phone in a figure 8 to calibrate it. Not for navigation where safety depends on it.'})));
    stopOnLeave(function(){ window.removeEventListener('deviceorientationabsolute', head); window.removeEventListener('deviceorientation', head); });
  }});

/* ---------- speedometer ---------- */
add({id: 'speedometer', name: 'GPS speedometer', cat: 'phone', ic: '🏎️', aud: 'a', kw: 'speedometer gps speed app how fast am i going mph kmh running cycling car boat',
  desc: 'See how fast you are going from your phone\'s GPS, with top speed, average and distance. Your location never leaves the phone.', type: 'custom',
  mount: function(root, h, st){
    var u = st.get().u || 'mph', id = null, max = 0, dist = 0, last = null, t0 = 0;
    var big = h.el('div', {class: 'big-out', style: 'font-size:clamp(64px,22vw,120px);font-variant-numeric:tabular-nums', text: '0'}), unit = h.el('div', {class: 'lab', style: 'text-align:center'}), info = h.el('div'), msg = h.el('p', {class: 'note'});
    var k = function(){ return u === 'mph' ? 2.236936 : u === 'kmh' ? 3.6 : 1.943844; };
    function hav(a, b){ var R = 6371e3, r = Math.PI / 180, dl = (b.latitude - a.latitude) * r, dn = (b.longitude - a.longitude) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
    function paint(s){ unit.textContent = {mph: 'mph', kmh: 'km/h', kn: 'knots'}[u]; big.textContent = Math.round(s * k()); var el = t0 ? (Date.now() - t0) / 1000 : 0; info.replaceChildren(h.stats([['Top speed', h.n(max * k(), 1), false], ['Average', el > 5 ? h.n(dist / el * k(), 1) : '—', false], ['Distance', u === 'mph' ? h.n(dist / 1609.344, 2) + ' mi' : u === 'kn' ? h.n(dist / 1852, 2) + ' nm' : h.n(dist / 1000, 2) + ' km', false]])); }
    function pos(p){ var c = p.coords, s = c.speed; if (last && c.accuracy < 40) { var d = hav(last.coords, c), dt = (p.timestamp - last.timestamp) / 1000; if (d > c.accuracy / 4) dist += d; if (s == null && dt > 0) s = d / dt; } if (!last || c.accuracy < 40) last = p; s = s > 0 ? s : 0; max = Math.max(max, s); msg.textContent = 'GPS accuracy about ' + Math.round(c.accuracy) + ' m'; paint(s); }
    var go = btn(h, 'Start', function(){
      if (id != null) { navigator.geolocation.clearWatch(id); id = null; go.textContent = 'Start'; return; }
      if (!navigator.geolocation) { msg.textContent = 'This browser has no GPS access.'; return; }
      t0 = t0 || Date.now(); id = navigator.geolocation.watchPosition(pos, function(e){ msg.textContent = e.code === 1 ? 'Location access was not allowed. Allow it for this site to use the speedometer.' : 'Waiting for a GPS signal. Go outside for a better fix.'; }, {enableHighAccuracy: true, maximumAge: 0, timeout: 20000}); go.textContent = 'Stop'; msg.textContent = 'Finding you…'; });
    var seg = h.el('div', {class: 'seg'}, [['mph', 'mph'], ['kmh', 'km/h'], ['kn', 'knots']].map(function(x){ return h.el('button', {type: 'button', 'aria-pressed': x[0] === u ? 'true' : 'false', text: x[1], onclick: function(){ u = x[0]; st.set({u: u}); seg.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', b.textContent === x[1] ? 'true' : 'false'); }); paint(0); }}); }));
    root.append(h.el('div', {class: 'box'}, big, unit, seg, h.el('div', {class: 'btns'}, go, btn(h, 'Reset', function(){ max = 0; dist = 0; last = null; t0 = id != null ? Date.now() : 0; paint(0); }, true)), msg), h.el('div', {class: 'box'}, info));
    paint(0); stopOnLeave(function(){ if (id != null) navigator.geolocation.clearWatch(id); });
  }});

/* ---------- camera tools: magnifier and mirror ---------- */
function camTool(front){
  return function(root, h){
    var v = h.el('video', {playsinline: true, muted: true, autoplay: true, class: 'cam' + (front ? ' mir' : ''), 'aria-label': front ? 'Mirror' : 'Magnified view'}), s = null, z = 2, msg = h.el('p', {class: 'note'}), torch = false, frozen = false;
    var zr = h.el('input', {type: 'range', min: 1, max: 8, step: .1, value: 2, 'aria-label': 'Zoom'}), zo = h.el('output', {text: '2×'});
    function zoom(){ z = +zr.value; zo.textContent = h.n(z, 1) + '×'; var t = s && s.getVideoTracks()[0], c = t && t.getCapabilities ? t.getCapabilities() : {};
      if (c.zoom) { t.applyConstraints({advanced: [{zoom: Math.min(c.zoom.max, Math.max(c.zoom.min, z))}]}).catch(function(){}); v.style.transform = front ? 'scaleX(-1)' : ''; } else v.style.transform = (front ? 'scaleX(-1) ' : '') + 'scale(' + z + ')'; }
    zr.addEventListener('input', zoom);
    function start(){ if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = 'This browser cannot open the camera.'; return; }
      navigator.mediaDevices.getUserMedia({video: {facingMode: front ? 'user' : {ideal: 'environment'}, width: {ideal: 1920}}, audio: false}).then(function(x){ s = x; v.srcObject = s; v.play(); msg.textContent = front ? 'Only you can see this. Nothing is recorded.' : 'Nothing is recorded or saved.'; zoom(); go.classList.add('hide'); ctl.classList.remove('hide'); })
        .catch(function(e){ msg.textContent = e && e.name === 'NotAllowedError' ? 'Camera access was not allowed. Allow it for this site and try again.' : 'Could not open the camera.'; }); }
    var go = btn(h, front ? 'Open the mirror' : 'Start the magnifier', start);
    var ctl = h.el('div', {class: 'hide'}, front ? null : h.el('div', {class: 'rng'}, zr, zo), h.el('div', {class: 'btns'},
      btn(h, 'Freeze', function(){ frozen = !frozen; frozen ? v.pause() : v.play(); this.textContent = frozen ? 'Unfreeze' : 'Freeze'; }, true),
      front ? null : btn(h, 'Light', function(){ var t = s && s.getVideoTracks()[0], c = t && t.getCapabilities ? t.getCapabilities() : {}; if (!c.torch) { h.toast('This phone does not let the browser use the light'); return; } torch = !torch; t.applyConstraints({advanced: [{torch: torch}]}).catch(function(){}); }, true)));
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'cam-w'}, v), go, ctl, msg));
    stopOnLeave(function(){ if (s) s.getTracks().forEach(function(t){ t.stop(); }); });
  };
}
add({id: 'magnifier', name: 'Magnifier', cat: 'phone', ic: '🔍', aud: 'a', kw: 'magnifier magnifying glass app zoom camera read small print light phone',
  desc: 'Use your phone camera as a magnifying glass for small print, with zoom, freeze and the light (where the phone allows it).', type: 'custom', mount: camTool(false)});
add({id: 'mirror', name: 'Mirror', cat: 'phone', ic: '🪞', aud: 'a', kw: 'mirror online mirror app front camera check my face selfie mirror',
  desc: 'A quick mirror using your front camera. Nothing is recorded or saved.', type: 'custom', mount: camTool(true)});

/* ---------- screen light ---------- */
add({id: 'screen-light', name: 'Screen light', cat: 'phone', ic: '💡', aud: 'a', kw: 'flashlight screen light reading light night light white screen soft light color ring light selfie',
  desc: 'Fill the screen with soft light: a night light, a reading light or a selfie fill light, in warm, white or any color.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'c', d: '#fff4e0'}], st.get()), full = h.el('button', {class: 'light hide', type: 'button', 'aria-label': 'Tap to close the light'}), lock = null;
    var cols = [['#ffffff', 'White'], ['#fff4e0', 'Warm'], ['#ffcf8a', 'Candle'], ['#ff6b6b', 'Red (night)'], ['#9ad7ff', 'Cool'], ['#ffd1ec', 'Pink']];
    var sw = h.el('div', {class: 'swatch'}, cols.map(function(c){ return h.el('button', {type: 'button', style: 'background:' + c[0] + ';color:#333', text: c[1], onclick: function(){ o.c = c[0]; st.set(o); on(); }}); }));
    function on(){ full.style.background = o.c; full.classList.remove('hide'); try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){}); } catch(e){} if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function(l){ lock = l; }).catch(function(){}); }
    full.addEventListener('click', function(){ full.classList.add('hide'); if (lock) { lock.release(); lock = null; } if (document.fullscreenElement) document.exitFullscreen().catch(function(){}); });
    document.body.appendChild(full);
    root.append(h.el('div', {class: 'box'}, sw, h.el('div', {class: 'btns'}, btn(h, 'Turn on the light', on)), h.el('p', {class: 'note', text: 'Turn your screen brightness up for more light. Tap the light to close it. The red light keeps your night vision.'})));
  }});

/* ---------- screen ruler ---------- */
add({id: 'screen-ruler', name: 'Ruler on your screen', cat: 'phone', ic: '📏', aud: 'a', kw: 'online ruler actual size ruler on screen measure cm inches phone ruler credit card calibrate',
  desc: 'A ruler in centimeters and inches on your screen. Set it once with any bank card so it is true to size on your phone.', type: 'custom',
  mount: function(root, h, st){
    var ppm = st.get().ppm || 96 / 25.4, cv = h.el('canvas', {class: 'ruler', 'aria-label': 'Ruler'}), card = h.el('div', {class: 'cardref'}, 'Bank card'), sl = h.el('input', {type: 'range', min: 2, max: 9, step: .01, value: ppm, 'aria-label': 'Size'});
    function draw(){ var W = Math.min(root.clientWidth || 340, 900), dpr = window.devicePixelRatio || 1; cv.width = W * dpr; cv.height = 150 * dpr; cv.style.width = W + 'px'; cv.style.height = '150px'; var x = cv.getContext('2d'); x.scale(dpr, dpr);
      var ink = getComputedStyle(document.body).color; x.fillStyle = ink; x.strokeStyle = ink; x.font = '12px system-ui'; x.lineWidth = 1;
      for (var mm = 0; mm * ppm <= W; mm++) { var px = Math.round(mm * ppm) + .5, L = mm % 10 === 0 ? 26 : mm % 5 === 0 ? 18 : 10; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, L); x.stroke(); if (mm % 10 === 0) x.fillText(mm / 10, px + 2, 38); }
      var ppi = ppm * 25.4; for (var s = 0; s * ppi / 16 <= W; s++) { var p = Math.round(s * ppi / 16) + .5, l = s % 16 === 0 ? 26 : s % 8 === 0 ? 20 : s % 4 === 0 ? 15 : 9; x.beginPath(); x.moveTo(p, 150); x.lineTo(p, 150 - l); x.stroke(); if (s % 16 === 0) x.fillText(s / 16, p + 2, 150 - 30); }
      x.fillText('cm', W - 22, 38); x.fillText('in', W - 18, 150 - 30); card.style.width = 85.6 * ppm + 'px'; card.style.height = 53.98 * ppm + 'px'; }
    sl.addEventListener('input', function(){ ppm = +sl.value; st.set({ppm: ppm}); draw(); });
    root.append(h.el('div', {class: 'box', style: 'overflow:hidden;padding-left:0;padding-right:0'}, cv), h.el('div', {class: 'box'}, h.el('div', {class: 'lab', text: 'Make it true to size: lay a bank or ID card on the screen and slide until the box matches it.'}), card, h.el('div', {class: 'rng'}, sl)));
    setTimeout(draw, 30); window.addEventListener('resize', h.debounce(draw, 150));
  }});

/* ---------- white noise ---------- */
add({id: 'white-noise', name: 'White noise and sleep sounds', cat: 'phone', ic: '🌊', aud: 'a', kw: 'white noise pink noise brown noise sleep sounds rain fan ocean focus baby sleep timer generator',
  desc: 'White, pink and brown noise, rain, ocean and fan sounds made live on your device, with a sleep timer. Free, no ads, no account.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'k', d: 'brown'}, {k: 'v', d: 60}, {k: 'm', d: 0}], st.get()), A = null, src = null, g = null, end = 0, tmr = null;
    var stat = h.el('p', {class: 'note', 'aria-live': 'polite'});
    function buf(k){ var n = A.sampleRate * 4, b = A.createBuffer(2, n, A.sampleRate);
      for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch), last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1, y;
          if (k === 'white') y = w * .5;
          else if (k === 'pink' || k === 'rain') { b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; y = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; if (k === 'rain' && Math.random() < .0009) y += (Math.random() - .5) * .9; }
          else { last = (last + .02 * w) / 1.02; y = last * 3.5; if (k === 'ocean') y *= .55 + .45 * Math.sin(2 * Math.PI * i / n); if (k === 'fan') y = y * .8 + Math.sin(2 * Math.PI * 110 * i / A.sampleRate) * .015; }
          d[i] = y; } }
      /* soften the loop point */ for (var c = 0; c < 2; c++) { var dd = b.getChannelData(c), f = 2000; for (var j = 0; j < f; j++) { var t = j / f; dd[j] = dd[j] * t + dd[n - f + j] * (1 - t); } }
      return b; }
    function play(){ stop(); A = A || new (window.AudioContext || window.webkitAudioContext)(); A.resume(); g = A.createGain(); g.gain.value = 0; g.connect(A.destination); src = A.createBufferSource(); src.buffer = buf(o.k); src.loop = true;
      if (o.k === 'fan' || o.k === 'ocean') { var lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.k === 'fan' ? 900 : 1200; src.connect(lp); lp.connect(g); } else src.connect(g);
      src.start(); g.gain.linearRampToValueAtTime(o.v / 100, A.currentTime + 1.5); pb.textContent = '❚❚ Pause';
      if (+o.m) { end = Date.now() + o.m * 60000; clearInterval(tmr); tmr = setInterval(function(){ var l = end - Date.now(); if (l <= 0) { fade(); return; } stat.textContent = 'Stops in ' + Math.ceil(l / 60000) + ' min'; }, 1000); } else stat.textContent = 'Playing. Keep this page open.'; }
    function fade(){ clearInterval(tmr); if (g && A) { g.gain.linearRampToValueAtTime(0, A.currentTime + 8); setTimeout(stop, 8200); } stat.textContent = 'Sleep timer finished.'; }
    function stop(){ if (src) { try { src.stop(); } catch(e){} src = null; } clearInterval(tmr); pb.textContent = '▶ Play'; }
    var pb = btn(h, '▶ Play', function(){ if (src) { stop(); stat.textContent = ''; } else play(); });
    var fields = [{k: 'k', t: 'seg', l: 'Sound', ch: [['white', 'White'], ['pink', 'Pink'], ['brown', 'Brown'], ['rain', 'Rain'], ['ocean', 'Ocean'], ['fan', 'Fan']]}, {k: 'v', t: 'range', l: 'Volume', min: 5, max: 100, u: '%'}, {k: 'm', t: 'seg', l: 'Sleep timer', ch: [[0, 'Off'], [15, '15 min'], [30, '30 min'], [60, '1 hour'], [120, '2 hours']]}];
    root.append(h.el('div', {class: 'box'}, h.form(fields, o, function(k){ if (k === 'v' && g) g.gain.value = o.v / 100; else if (src) play(); }, st), h.el('div', {class: 'btns'}, pb), stat));
    stopOnLeave(stop);
  }});

/* ---------- world clock ---------- */
add({id: 'world-clock', name: 'World clock', cat: 'time', ic: '🕰️', aud: 'a', kw: 'world clock current time in cities live time zones what time is it in london tokyo new york',
  desc: 'Live clocks for the cities you care about, with day or night at a glance. Saved on this device.', type: 'custom',
  mount: function(root, h, st){
    var mine = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', s = st.get(), Z = s.z || [mine, 'America/New_York', 'Europe/London', 'Asia/Tokyo'].filter(function(z, i, a){ return a.indexOf(z) === i; }), all = ['UTC', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'Europe/London', 'Europe/Paris', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Bangkok', 'Asia/Manila', 'Asia/Tokyo', 'Australia/Sydney'];
    try { if (Intl.supportedValuesOf) all = Intl.supportedValuesOf('timeZone'); } catch(e){}
    var grid = h.el('div', {class: 'wc'}), sel = h.el('select', {'aria-label': 'Add a city'}); sel.appendChild(h.el('option', {value: '', text: '+ Add a city'})); all.forEach(function(z){ sel.appendChild(h.el('option', {value: z, text: z.replace(/_/g, ' ').replace(/\//g, ' / ')})); });
    sel.addEventListener('change', function(){ if (sel.value && Z.indexOf(sel.value) < 0) { Z.push(sel.value); st.set({z: Z}); build(); } sel.value = ''; });
    var cells = [];
    function build(){ grid.replaceChildren(); cells = Z.map(function(z, i){ var t = h.el('b'), d = h.el('span'), c = h.el('div', {class: 'wc-c'}, h.el('small', {text: z.split('/').pop().replace(/_/g, ' ') + (z === mine ? ' · you' : '')}), t, d, h.el('button', {class: 'x', type: 'button', 'aria-label': 'Remove ' + z, text: '×', onclick: function(){ Z.splice(i, 1); st.set({z: Z}); build(); }})); grid.appendChild(c); return [z, t, d, c]; }); tick(); }
    function tick(){ var now = new Date(); cells.forEach(function(x){ try { x[1].textContent = now.toLocaleTimeString(undefined, {timeZone: x[0], hour: 'numeric', minute: '2-digit'}); var hr = +new Intl.DateTimeFormat('en-US', {timeZone: x[0], hour: 'numeric', hour12: false}).format(now) % 24; x[2].textContent = now.toLocaleDateString(undefined, {timeZone: x[0], weekday: 'short', month: 'short', day: 'numeric'}) + (hr < 6 || hr >= 20 ? ' · 🌙' : ' · ☀️'); x[3].classList.toggle('night', hr < 6 || hr >= 20); } catch(e){} }); }
    root.append(h.el('div', {class: 'box'}, grid, h.el('div', {class: 'inp', style: 'margin-top:10px'}, sel)));
    build(); setInterval(tick, 1000 * 15);
  }});
})();
