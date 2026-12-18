/* More classroom tools (Dec 18, 2026): puzzles, printables, a points board and math visuals.
   Class lists stay in this browser only (localStorage), never sent anywhere. */
(function(){
var add = TB.add.bind(TB);
function lines(s){ return String(s || '').split('\n').map(function(x){ return x.trim(); }).filter(Boolean); }
function btn(h, t, fn, g){ return h.el('button', {class: 'btn' + (g ? ' g' : ''), type: 'button', text: t, onclick: fn}); }
function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ---------- crossword maker ---------- */
/* Places words so every crossing letter matches and no two words touch side by side. Pure, testable: TB.cross(list). */
function cross(words, tries){
  words = words.map(function(w){ return {w: w.w.toUpperCase().replace(/[^A-Z]/g, ''), c: w.c}; }).filter(function(w){ return w.w.length >= 2; });
  var best = null;
  for (var t = 0; t < (tries || 40); t++) {
    var order = t ? shuffle(words).sort(function(a, b){ return b.w.length - a.w.length + (Math.random() - .5) * 3; }) : words.slice().sort(function(a, b){ return b.w.length - a.w.length; });
    var G = {}, placed = [], left = [];
    var get = function(x, y){ return G[x + ',' + y]; };
    function fits(w, x, y, dx, dy){
      var hit = 0;
      if (get(x - dx, y - dy) || get(x + dx * w.length, y + dy * w.length)) return -1;
      for (var i = 0; i < w.length; i++) { var cx = x + dx * i, cy = y + dy * i, c = get(cx, cy);
        if (c) { if (c !== w[i]) return -1; hit++; continue; }
        if (get(cx + dy, cy + dx) || get(cx - dy, cy - dx)) return -1; }
      return hit;
    }
    function put(o, x, y, dx, dy){ for (var i = 0; i < o.w.length; i++) G[(x + dx * i) + ',' + (y + dy * i)] = o.w[i]; placed.push({w: o.w, c: o.c, x: x, y: y, d: dx ? 'a' : 'd'}); }
    order.forEach(function(o, k){
      if (!k) { put(o, 0, 0, 1, 0); return; }
      var opts = [];
      placed.forEach(function(p){ var pdx = p.d === 'a' ? 1 : 0, pdy = 1 - pdx;
        for (var i = 0; i < p.w.length; i++) for (var j = 0; j < o.w.length; j++) if (p.w[i] === o.w[j]) {
          var dx = pdy, dy = pdx, x = p.x + pdx * i - dx * j, y = p.y + pdy * i - dy * j, f = fits(o.w, x, y, dx, dy); if (f > 0) opts.push([f, x, y, dx, dy]); } });
      if (!opts.length) { left.push(o.w); return; }
      opts.sort(function(a, b){ return b[0] - a[0] || Math.random() - .5; }); var b = opts[0]; put(o, b[1], b[2], b[3], b[4]);
    });
    var xs = Object.keys(G).map(function(k){ return +k.split(',')[0]; }), ys = Object.keys(G).map(function(k){ return +k.split(',')[1]; }), W = Math.max.apply(0, xs) - Math.min.apply(0, xs) + 1, H = Math.max.apply(0, ys) - Math.min.apply(0, ys) + 1;
    var score = left.length * 1000 + W * H + Math.abs(W - H) * 3;
    if (!best || score < best.score) best = {score: score, placed: placed, left: left, x0: Math.min.apply(0, xs), y0: Math.min.apply(0, ys), W: W, H: H};
    if (!left.length && t > 12) break;
  }
  /* number the starts, reading order */
  var P = best.placed.map(function(p){ return {w: p.w, c: p.c, x: p.x - best.x0, y: p.y - best.y0, d: p.d}; }), starts = {};
  P.slice().sort(function(a, b){ return a.y - b.y || a.x - b.x; }).forEach(function(p){ var k = p.x + ',' + p.y; if (!starts[k]) starts[k] = Object.keys(starts).length + 1; p.n = starts[k]; });
  return {words: P, left: best.left, W: best.W, H: best.H};
}
TB.cross = cross;
add({id: 'crossword-maker', name: 'Crossword puzzle maker', cat: 'study', ic: '✏️', aud: 'st', kw: 'crossword maker crossword puzzle generator printable vocabulary crossword teacher worksheet free',
  desc: 'Type words and clues, get a real crossword with numbered clues, and print the puzzle and the answer key. Free, no watermark.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), ta = h.el('textarea', {class: 'ta', rows: 9, 'aria-label': 'Words and clues', placeholder: 'word | clue'}), ttl = h.el('input', {type: 'text', 'aria-label': 'Title', placeholder: 'Title'}), out = h.el('div'), cur = null, key = false;
    ta.value = s.t || 'planet | A large body that orbits a star\norbit | The curved path around a star or planet\ngravity | The force that pulls things toward each other\ncomet | Icy body with a glowing tail\nmoon | Earth\'s natural satellite\nstar | A ball of hot glowing gas, like the Sun\nasteroid | Rocky body found in a belt between Mars and Jupiter\ntelescope | Tool for seeing faraway things';
    ttl.value = s.n || 'Space words';
    function parse(){ return lines(ta.value).map(function(l){ var p = l.split('|'); return {w: p[0].trim(), c: (p[1] || '').trim() || '(no clue)'}; }); }
    function html(showKey, big){
      var G = {}, nums = {}; cur.words.forEach(function(p){ for (var i = 0; i < p.w.length; i++) G[(p.x + (p.d === 'a' ? i : 0)) + ',' + (p.y + (p.d === 'd' ? i : 0))] = p.w[i]; nums[p.x + ',' + p.y] = p.n; });
      var cs = big ? 'min(9vw,34px)' : '30px', g = '<div class="cw" style="grid-template-columns:repeat(' + cur.W + ',' + cs + ')">';
      for (var y = 0; y < cur.H; y++) for (var x = 0; x < cur.W; x++) { var c = G[x + ',' + y]; g += c ? '<span class="on">' + (nums[x + ',' + y] ? '<i>' + nums[x + ',' + y] + '</i>' : '') + (showKey ? c : '') + '</span>' : '<span></span>'; }
      g += '</div>';
      var cl = function(d){ return cur.words.filter(function(p){ return p.d === d; }).sort(function(a, b){ return a.n - b.n; }).map(function(p){ return '<li value="' + p.n + '">' + h.esc(p.c) + ' (' + p.w.length + ')</li>'; }).join(''); };
      return g + '<div class="cw-cl"><div><h3>Across</h3><ol>' + cl('a') + '</ol></div><div><h3>Down</h3><ol>' + cl('d') + '</ol></div></div>';
    }
    function make(){ st.set({t: ta.value, n: ttl.value}); var W = parse(); if (W.length < 2) { out.replaceChildren(h.el('p', {class: 'err', text: 'Add at least two words.'})); return; } cur = cross(W); draw(); }
    function draw(){ out.innerHTML = html(key, true); if (cur.left.length) out.appendChild(h.el('p', {class: 'err', text: 'Could not fit: ' + cur.left.join(', ') + '. Tap New layout, or add words that share letters.'})); }
    var CSS = '.cw{display:grid;gap:0;margin:10px auto;width:max-content}.cw span{aspect-ratio:1;position:relative;display:grid;place-items:center;font:700 18px system-ui}.cw span.on{border:1px solid #222;margin:-.5px}.cw i{position:absolute;left:2px;top:0;font:600 9px system-ui}.cw-cl{display:grid;grid-template-columns:1fr 1fr;gap:20px}.cw-cl ol{padding-left:22px}';
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'inp'}, ttl), h.el('p', {class: 'note', text: 'One word a line: word | clue'}), ta, h.el('div', {class: 'btns'}, btn(h, 'Make crossword', make), btn(h, 'New layout', make, true))),
      h.el('div', {class: 'box cwbox'}, out, h.el('div', {class: 'btns'}, btn(h, 'Print puzzle', function(){ if (cur) h.print(ttl.value, '<h1>' + h.esc(ttl.value) + '</h1><p class="muted">Name: ______________________</p>' + html(false), CSS); }), btn(h, 'Print answer key', function(){ if (cur) h.print(ttl.value + ' answers', '<h1>' + h.esc(ttl.value) + ': answers</h1>' + html(true), CSS); }, true), btn(h, 'Show answers', function(){ key = !key; this.textContent = key ? 'Hide answers' : 'Show answers'; if (cur) draw(); }, true))));
    make();
  }});

/* ---------- certificate maker ---------- */
add({id: 'certificate-maker', name: 'Certificate and award maker', cat: 'study', ic: '🏅', aud: 'st', kw: 'certificate maker award certificate printable student of the month certificate of achievement completion template free',
  desc: 'Make a certificate of achievement, completion or student of the month in three looks. Print it or save it as a picture. No watermark.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 't', d: 'Certificate of Achievement'}, {k: 'n', d: 'Jordan Rivera'}, {k: 'r', d: 'for outstanding effort in reading this term'}, {k: 'b', d: 'Ms. Lee, Room 12'}, {k: 'd', d: function(){ return new Date().toLocaleDateString(undefined, {month: 'long', day: 'numeric', year: 'numeric'}); }}, {k: 's', d: 'gold'}], st.get());
    var cv = h.el('canvas', {width: 1650, height: 1275, style: 'width:100%;height:auto;border-radius:8px;box-shadow:var(--sh)', 'aria-label': 'Certificate preview'});
    var LOOK = {gold: ['#fffaf0', '#b8862b', '#3a2a10'], navy: ['#f6f8ff', '#1f3a8a', '#101a3a'], fun: ['#fff6fb', '#e0457b', '#3a1030']};
    function fitText(x, t, max, size, font){ var s = size; do { x.font = font.replace('#', s + 'px'); s -= 2; } while (x.measureText(t).width > max && s > 20); }
    function draw(){ var x = cv.getContext('2d'), L = LOOK[o.s] || LOOK.gold, W = 1650, H = 1275; x.fillStyle = L[0]; x.fillRect(0, 0, W, H);
      x.strokeStyle = L[1]; x.lineWidth = 18; x.strokeRect(40, 40, W - 80, H - 80); x.lineWidth = 3; x.strokeRect(80, 80, W - 160, H - 160);
      if (o.s === 'fun') { var c = ['#ffb648', '#5bbf7a', '#3fa7d6', '#7b5be4', '#e45b9c']; for (var i = 0; i < 60; i++) { x.fillStyle = c[i % 5]; x.beginPath(); x.arc((i * 137) % W, i % 2 ? 110 + (i * 7) % 40 : H - 110 - (i * 11) % 40, 8, 0, 7); x.fill(); } }
      x.textAlign = 'center'; x.fillStyle = L[1]; fitText(x, o.t.toUpperCase(), 1300, 84, '700 #px Georgia,serif'); x.fillText(o.t.toUpperCase(), W / 2, 300);
      x.fillStyle = L[2]; x.font = 'italic 40px Georgia,serif'; x.fillText('This is proudly presented to', W / 2, 420);
      fitText(x, o.n, 1300, 120, '700 #px Georgia,serif'); x.fillText(o.n, W / 2, 590); x.strokeStyle = L[1]; x.lineWidth = 3; x.beginPath(); x.moveTo(400, 625); x.lineTo(1250, 625); x.stroke();
      x.font = '40px Georgia,serif'; var words = o.r.split(' '), ln = '', y = 720; words.forEach(function(w){ var t = ln ? ln + ' ' + w : w; if (x.measureText(t).width > 1200) { x.fillText(ln, W / 2, y); y += 54; ln = w; } else ln = t; }); x.fillText(ln, W / 2, y);
      x.font = '34px Georgia,serif'; [[460, o.d, 'Date'], [1190, o.b, 'Signed']].forEach(function(p){ x.fillText(p[1], p[0], 1040); x.beginPath(); x.moveTo(p[0] - 230, 1060); x.lineTo(p[0] + 230, 1060); x.stroke(); x.font = '26px system-ui,sans-serif'; x.fillText(p[2], p[0], 1100); x.font = '34px Georgia,serif'; });
      x.fillStyle = L[1]; x.beginPath(); x.arc(W / 2, 1060, 70, 0, 7); x.fill(); x.fillStyle = L[0]; x.font = '700 58px Georgia,serif'; x.fillText('★', W / 2, 1082); }
    var fields = [{k: 's', t: 'seg', l: 'Look', ch: [['gold', 'Classic gold'], ['navy', 'Navy'], ['fun', 'Fun']]}, {k: 't', t: 'text', l: 'Title', wide: true}, {k: 'n', t: 'text', l: 'Name', wide: true}, {k: 'r', t: 'text', l: 'For', wide: true}, {k: 'b', t: 'text', l: 'Signed by'}, {k: 'd', t: 'text', l: 'Date'}];
    root.append(h.el('div', {class: 'box'}, cv, h.el('div', {class: 'btns'}, btn(h, 'Print', function(){ h.print(o.t, '<img src="' + cv.toDataURL('image/png') + '" style="width:100%">', '@page{size:letter landscape;margin:8mm}'); }), btn(h, 'Save picture', function(){ h.blob(cv, 'image/png').then(function(b){ h.save(b, 'certificate.png'); }); }, true))), h.el('div', {class: 'box'}, h.form(fields, o, draw, st)));
    draw();
  }});

/* ---------- number line maker ---------- */
add({id: 'number-line-maker', name: 'Number line maker', cat: 'math', ic: '📐', aud: 'st', kw: 'number line maker printable number line generator fractions decimals negative numbers worksheet',
  desc: 'Make a printable number line with any start, end and step, including negatives, decimals and fractions. Leave some numbers blank for practice.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'a', d: -10}, {k: 'b', d: 10}, {k: 's', d: '1'}, {k: 'm', d: 'num'}, {k: 'bl', d: false}, {k: 'r', d: 3}], st.get()), out = h.el('div', {class: 'nl'});
    function gcd(a, b){ return b ? gcd(b, a % b) : a; }
    function lab(v, den){ if (o.m !== 'frac') return String(+v.toFixed(6)); var n = Math.round(v * den), g = gcd(Math.abs(n), den), w = Math.trunc(n / den); if (n % den === 0) return String(n / den); return (n < 0 ? '-' : '') + (Math.abs(w) ? Math.abs(w) + ' ' : '') + (Math.abs(n) % den) / gcd(Math.abs(n) % den, den) + '/' + den / gcd(Math.abs(n) % den, den); }
    function svg(){ var a = h.num(o.a), b = h.num(o.b), sp = String(o.s).split('/'), step = sp.length === 2 ? +sp[0] / +sp[1] : h.num(o.s), den = sp.length === 2 ? +sp[1] : 1;
      if (!(b > a) || !(step > 0) || (b - a) / step > 60) return '<p class="err">Pick an end bigger than the start, and at most 60 steps.</p>';
      var n = Math.round((b - a) / step), W = 1000, pad = 40, g = '<svg viewBox="0 0 ' + W + ' 110" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,sans-serif" font-size="' + (n > 30 ? 11 : 16) + '" text-anchor="middle"><path d="M' + (pad - 25) + ' 45H' + (W - pad + 25) + '" stroke="#111" stroke-width="2.5"/><path d="M' + (pad - 25) + ' 45l12-8v16zM' + (W - pad + 25) + ' 45l-12-8v16z" fill="#111"/>';
      for (var i = 0; i <= n; i++) { var x = pad + (W - 2 * pad) * i / n, v = a + step * i, blank = o.bl && i % (+o.r || 3) !== 0 && i !== 0 && i !== n; g += '<path d="M' + x + ' 33V57" stroke="#111" stroke-width="2"/>' + (blank ? '<rect x="' + (x - 16) + '" y="66" width="32" height="24" fill="none" stroke="#999" rx="3"/>' : '<text x="' + x + '" y="84">' + lab(v, den) + '</text>'); }
      return g + '</svg>'; }
    function draw(){ out.innerHTML = svg(); }
    var fields = [{k: 'a', l: 'Start'}, {k: 'b', l: 'End'}, {k: 's', t: 'text', l: 'Step (like 1, 0.5 or 1/4)'}, {k: 'm', t: 'seg', l: 'Labels', ch: [['num', 'Decimals'], ['frac', 'Fractions']]}, {k: 'bl', t: 'check', l: 'Leave blanks to fill in'}, {k: 'r', t: 'seg', l: 'Show every', ch: [[2, '2nd'], [3, '3rd'], [4, '4th'], [5, '5th']], show: function(o){ return o.bl; }}];
    root.append(h.el('div', {class: 'box'}, out, h.el('div', {class: 'btns'}, btn(h, 'Print 4 copies', function(){ var s = svg(); h.print('Number line', [1, 2, 3, 4].map(function(){ return '<div style="margin:28px 0">' + s + '</div>'; }).join('')); }))), h.el('div', {class: 'box'}, h.form(fields, o, draw, st)));
    draw();
  }});

/* ---------- exit tickets ---------- */
add({id: 'exit-ticket-maker', name: 'Exit ticket maker', cat: 'study', ic: '🎟️', aud: 't', kw: 'exit ticket template printable exit slips formative assessment end of class question teacher',
  desc: 'Type one to three questions and print a page of exit slips (4 or 6 to a page) with name and date lines.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'q', d: 'One thing I learned today:\nOne question I still have:\nHow sure do I feel? 1  2  3  4  5'}, {k: 'n', d: 4}, {k: 't', d: 'Exit ticket'}], st.get());
    var fields = [{k: 't', t: 'text', l: 'Title', wide: true}, {k: 'q', t: 'area', l: 'Questions, one a line', rows: 4}, {k: 'n', t: 'seg', l: 'Per page', ch: [[4, '4'], [6, '6']]}];
    function slip(){ return '<div class="sl"><b>' + h.esc(o.t) + '</b><div class="nm">Name ______________________ Date ________</div>' + lines(o.q).slice(0, 3).map(function(q){ return '<p>' + h.esc(q) + '</p><div class="ln"></div><div class="ln"></div>'; }).join('') + '</div>'; }
    var pv = h.el('div', {class: 'paper-prev', style: 'padding:14px;color:#111'});
    function draw(){ pv.innerHTML = slip().replace('class="sl"', 'class="sl" style="font-size:13px"'); }
    root.append(h.el('div', {class: 'box'}, pv, h.el('div', {class: 'btns'}, btn(h, 'Print slips', function(){ var n = +o.n; h.print(o.t, '<div class="g' + n + '">' + Array(n).fill(0).map(slip).join('') + '</div>', '.g4,.g6{display:grid;grid-template-columns:1fr 1fr;gap:0}.sl{border:1px dashed #999;padding:12px;height:' + (n === 4 ? '125mm' : '83mm') + ';overflow:hidden;box-sizing:border-box}.nm{font-size:12px;margin:6px 0}.sl p{margin:8px 0 2px;font-size:' + (n === 4 ? 14 : 12) + 'px}.ln{border-bottom:1px solid #aaa;height:' + (n === 4 ? 26 : 18) + 'px}'); }))), h.el('div', {class: 'box'}, h.form(fields, o, draw, st)));
    draw();
  }});

/* ---------- class points ---------- */
add({id: 'class-points', name: 'Class points board', cat: 'study', ic: '⭐', aud: 't', kw: 'class points tracker behavior points classroom reward chart class dojo alternative team points scoreboard',
  desc: 'Give students or teams points with one tap, show the board on the projector, and see the leaders. Saved on this device only, no accounts.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), P = Array.isArray(s.p) ? s.p : 'Ava Noah Mia Liam Zoe Ethan'.split(' ').map(function(n){ return {n: n, s: 0}; }), sort = !!s.sort;
    var grid = h.el('div', {class: 'cp'}), ta = h.el('textarea', {class: 'ta', rows: 4, 'aria-label': 'Names to add, one a line', placeholder: 'Add names or team names, one a line'});
    function save(){ st.set({p: P, sort: sort}); }
    function draw(){ grid.replaceChildren(); var top = Math.max.apply(0, P.map(function(x){ return x.s; }).concat([0]));
      (sort ? P.slice().sort(function(a, b){ return b.s - a.s; }) : P).forEach(function(x){ grid.appendChild(h.el('div', {class: 'cp-c' + (x.s === top && top > 0 ? ' lead' : '')}, h.el('b', {text: x.n}), h.el('div', {class: 'cp-s', 'aria-live': 'polite', text: x.s}),
        h.el('div', {class: 'cp-b'}, h.el('button', {type: 'button', 'aria-label': 'Take a point from ' + x.n, text: '−', onclick: function(){ x.s--; save(); draw(); }}), h.el('button', {type: 'button', class: 'plus1', 'aria-label': 'Give ' + x.n + ' a point', text: '+1', onclick: function(){ x.s++; save(); draw(); if (navigator.vibrate) navigator.vibrate(8); }})))); }); }
    root.append(h.el('div', {class: 'box'}, grid, h.el('div', {class: 'btns'}, btn(h, sort ? 'Keep my order' : 'Sort by points', function(){ sort = !sort; this.textContent = sort ? 'Keep my order' : 'Sort by points'; save(); draw(); }, true), btn(h, 'Reset all to 0', function(){ P.forEach(function(x){ x.s = 0; }); save(); draw(); }, true), btn(h, 'Full screen', function(){ var e = grid.parentNode; if (e.requestFullscreen) e.requestFullscreen().catch(function(){}); }, true))),
      h.el('div', {class: 'box'}, ta, h.el('div', {class: 'btns'}, btn(h, 'Add', function(){ lines(ta.value).forEach(function(n){ P.push({n: n, s: 0}); }); ta.value = ''; save(); draw(); }), btn(h, 'Remove everyone', function(){ if (!this.armed) { this.armed = 1; this.textContent = 'Tap again to remove all'; return; } P = []; save(); draw(); this.armed = 0; this.textContent = 'Remove everyone'; }, true))));
    draw();
  }});

/* ---------- reading log ---------- */
add({id: 'reading-log', name: 'Reading log', cat: 'study', ic: '📚', aud: 'st', kw: 'reading log printable reading tracker minutes read books pages student reading record parent signature',
  desc: 'Log reading by day with the book, pages and minutes, see this week\'s total, and print a log page for parents to sign. Saved on this device.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), L = Array.isArray(s.l) ? s.l : [], bk = h.el('input', {type: 'text', 'aria-label': 'Book', placeholder: 'Book title'}), pg = h.el('input', {type: 'text', inputmode: 'numeric', 'aria-label': 'Pages', placeholder: 'Pages'}), mn = h.el('input', {type: 'text', inputmode: 'numeric', 'aria-label': 'Minutes', placeholder: 'Minutes'});
    bk.value = s.last || ''; var sum = h.el('div'), list = h.el('div', {class: 'trk'});
    function day(o){ var d = new Date(); d.setDate(d.getDate() + (o || 0)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function save(){ st.set({l: L, last: bk.value}); }
    function draw(){ var wk = L.filter(function(x){ return x.d > day(-7); }), m = wk.reduce(function(a, x){ return a + x.m; }, 0), p = wk.reduce(function(a, x){ return a + x.p; }, 0);
      sum.replaceChildren(h.stats([['Minutes this week', String(m)], ['Pages this week', String(p), false], ['Days read this week', String(new Set(wk.map(function(x){ return x.d; })).size), false], ['All time', L.reduce(function(a, x){ return a + x.m; }, 0) + ' min', false]]));
      list.replaceChildren(); L.slice(0, 40).forEach(function(x, i){ list.appendChild(h.el('div', {class: 'trk-i'}, h.el('div', null, h.el('b', {text: x.b}), h.el('span', {text: x.d + ' · ' + x.p + ' pages · ' + x.m + ' min'})), h.el('button', {class: 'x', type: 'button', 'aria-label': 'Delete ' + x.b + ' ' + x.d, text: '×', onclick: function(){ L.splice(i, 1); save(); draw(); }}))); }); }
    function addIt(){ var p = Math.round(h.num(pg.value)) || 0, m = Math.round(h.num(mn.value)) || 0; if (!bk.value.trim() || !(p > 0 || m > 0)) { h.toast('Add the book and pages or minutes'); return; } L.unshift({d: day(), b: bk.value.trim(), p: p, m: m}); pg.value = mn.value = ''; save(); draw(); }
    function print(){ var rows = ''; for (var i = 0; i < 14; i++) rows += '<tr><td></td><td></td><td></td><td></td><td></td></tr>'; h.print('Reading log', '<h1>Reading log</h1><p>Name ____________________  Goal ______ minutes a day</p><table><thead><tr><th>Date</th><th>Book</th><th>Pages</th><th>Minutes</th><th>Grown-up</th></tr></thead><tbody>' + rows + '</tbody></table>', 'td{height:38px}'); }
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, h.el('div', {class: 'f w'}, h.el('div', {class: 'inp'}, bk)), h.el('div', {class: 'f'}, h.el('div', {class: 'inp'}, pg)), h.el('div', {class: 'f'}, h.el('div', {class: 'inp'}, mn))), h.el('div', {class: 'btns'}, btn(h, 'Log reading', addIt), btn(h, 'Print a blank log', print, true))), h.el('div', {class: 'box'}, sum), h.el('div', {class: 'box'}, list));
    draw();
  }});

/* ---------- Cornell notes ---------- */
add({id: 'cornell-notes', name: 'Cornell notes template', cat: 'study', ic: '🗂️', aud: 'st', kw: 'cornell notes template printable note taking cues summary study method pdf',
  desc: 'Print Cornell note paper (cues, notes and summary), blank or with your topic filled in. Letter or A4.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 't', d: ''}, {k: 'c', d: ''}, {k: 'l', d: 'college'}], st.get());
    var fields = [{k: 't', t: 'text', l: 'Topic (optional)', wide: true}, {k: 'c', t: 'text', l: 'Class (optional)'}, {k: 'l', t: 'seg', l: 'Lines', ch: [['college', 'College ruled'], ['wide', 'Wide ruled']]}];
    function page(){ var gap = o.l === 'wide' ? 8.7 : 7.1, n = Math.floor(170 / gap), ln = ''; for (var i = 0; i < n; i++) ln += '<div style="height:' + gap + 'mm;border-bottom:1px solid #bcd"></div>';
      return '<div class="hd"><span>Topic: <b>' + h.esc(o.t) + '</b></span><span>Class: <b>' + h.esc(o.c) + '</b></span><span>Date: ________</span></div><div class="cn"><div class="cue"><small>Cues and questions</small></div><div class="nt"><small>Notes</small>' + ln + '</div></div><div class="sm"><small>Summary</small></div>'; }
    var CSS = '.hd{display:flex;justify-content:space-between;border-bottom:2px solid #333;padding-bottom:6px;font-size:13px}.cn{display:grid;grid-template-columns:30% 70%;height:190mm}.cue{border-right:2px solid #333}.cue,.nt{padding:4px 6px}.sm{border-top:2px solid #333;height:45mm;padding:4px 6px}small{color:#666;font-size:11px;text-transform:uppercase;letter-spacing:.05em}';
    var pv = h.el('div', {class: 'paper-prev', style: 'padding:10px;color:#111;font-size:8px;height:300px;overflow:hidden'});
    function draw(){ pv.innerHTML = '<style>.pvc .hd{display:flex;justify-content:space-between;border-bottom:2px solid #333;font-size:10px}.pvc .cn{display:grid;grid-template-columns:30% 70%;height:210px}.pvc .cue{border-right:2px solid #333}.pvc .sm{border-top:2px solid #333;height:50px}.pvc small{color:#666}</style><div class="pvc">' + page().replace(/height:[\d.]+mm;border-bottom/g, 'height:9px;border-bottom') + '</div>'; }
    root.append(h.el('div', {class: 'box'}, pv, h.el('div', {class: 'btns'}, btn(h, 'Print', function(){ h.print('Cornell notes', page(), CSS); }))), h.el('div', {class: 'box'}, h.form(fields, o, draw, st)));
    draw();
  }});

/* ---------- desk name plates ---------- */
add({id: 'desk-name-plates', name: 'Desk name tents', cat: 'study', ic: '🪧', aud: 't', kw: 'name tent printable desk name plate name cards classroom meeting table tent cards folded',
  desc: 'Paste a list of names and print fold-in-half name tents, two to a page, with the name on both sides.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'l', d: 'Ava Johnson\nNoah Smith\nMia Garcia\nLiam Chen'}, {k: 's', d: ''}], st.get());
    var fields = [{k: 'l', t: 'area', l: 'Names, one a line', rows: 6}, {k: 's', t: 'text', l: 'Small line under the name (optional)', wide: true}];
    function tent(n){ var nm = '<div class="nm">' + h.esc(n) + '</div>' + (o.s ? '<div class="sb">' + h.esc(o.s) + '</div>' : ''); return '<div class="t"><div class="up">' + nm + '</div><div class="fold"></div><div class="dn">' + nm + '</div></div>'; }
    function print(){ var L = lines(o.l); if (!L.length) { h.toast('Add some names'); return; } h.print('Name tents', L.map(function(n, i){ return (i && i % 2 === 0 ? '<div class="pb"></div>' : '') + tent(n); }).join(''), '@page{size:letter;margin:8mm}.t{height:128mm;display:grid;grid-template-rows:1fr 0 1fr;border:1px dashed #ccc;box-sizing:border-box}.up{transform:rotate(180deg)}.up,.dn{display:grid;place-content:center;text-align:center}.nm{font:800 46px system-ui,sans-serif}.sb{font-size:18px;color:#555;margin-top:6px}.fold{border-top:1px dashed #999}'); }
    var pv = h.el('div', {class: 'paper-prev', style: 'padding:16px;text-align:center;color:#111'});
    function draw(){ var L = lines(o.l); pv.innerHTML = '<div style="transform:rotate(180deg);font:800 26px system-ui">' + h.esc(L[0] || 'Name') + '</div><div style="border-top:1px dashed #999;margin:14px 0"></div><div style="font:800 26px system-ui">' + h.esc(L[0] || 'Name') + '</div><p class="note">' + L.length + ' tents · ' + Math.ceil(L.length / 2) + ' pages</p>'; }
    root.append(h.el('div', {class: 'box'}, pv, h.el('div', {class: 'btns'}, btn(h, 'Print name tents', print))), h.el('div', {class: 'box'}, h.form(fields, o, draw, st)));
    draw();
  }});

/* ---------- quiz maker ---------- */
function quizParse(src){
  var Q = [], cur = null;
  lines(src).forEach(function(l){ var m = l.match(/^[-*•]?\s*(\*)?\s*([a-d][).:]|-)?\s*(.+)$/i);
    if (/^\d+[).:]?\s/.test(l) || !cur || (!/^[-*•]|^[a-d][).:]/i.test(l) && cur.ch.length >= 2)) { cur = {q: l.replace(/^\d+[).:]?\s*/, ''), ch: [], ok: -1}; Q.push(cur); return; }
    var t = l.replace(/^[-•]\s*/, '').replace(/^[a-d][).:]\s*/i, ''), star = /^\*|\*$/.test(t); t = t.replace(/^\*\s*|\s*\*$/g, ''); if (star) cur.ok = cur.ch.length; cur.ch.push(t); });
  return Q.filter(function(q){ return q.ch.length >= 2; });
}
TB.quizParse = quizParse;
add({id: 'quiz-maker', name: 'Multiple choice quiz maker', cat: 'study', ic: '❓', aud: 'st', kw: 'quiz maker multiple choice test generator printable quiz answer key teacher worksheet shuffle questions',
  desc: 'Type questions with answer choices (star the right one), shuffle them, print the quiz and answer key, or take it right here.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), ta = h.el('textarea', {class: 'ta mono', rows: 10, 'aria-label': 'Questions'}), out = h.el('div'), Qs = [], mode = 'take';
    ta.value = s.t || '1. What is the largest planet?\n- Earth\n- *Jupiter\n- Mars\n- Venus\n2. Water boils at what temperature at sea level?\n- 50°C\n- 90°C\n- *100°C\n- 120°C\n3. Who wrote Romeo and Juliet?\n- *William Shakespeare\n- Charles Dickens\n- Jane Austen';
    var shuf = h.el('button', {class: 'tog', type: 'button', 'aria-pressed': 'true'}, h.el('i'), 'Shuffle questions and choices');
    shuf.addEventListener('click', function(){ shuf.setAttribute('aria-pressed', shuf.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
    function build(){ st.set({t: ta.value}); var raw = quizParse(ta.value), sh = shuf.getAttribute('aria-pressed') === 'true';
      Qs = (sh ? shuffle(raw) : raw).map(function(q){ var idx = q.ch.map(function(_, i){ return i; }); if (sh) idx = shuffle(idx); return {q: q.q, ch: idx.map(function(i){ return q.ch[i]; }), ok: idx.indexOf(q.ok)}; }); draw(); }
    function draw(){ out.replaceChildren(); var miss = Qs.filter(function(q){ return q.ok < 0; }).length;
      if (!Qs.length) { out.appendChild(h.el('p', {class: 'err', text: 'Write a question, then its choices on lines starting with -, and put * before the right one.'})); return; }
      if (miss) out.appendChild(h.el('p', {class: 'err', text: miss + ' question' + (miss > 1 ? 's have' : ' has') + ' no right answer marked with *.'}));
      var score = h.el('p', {class: 'big-out', 'aria-live': 'polite'}), got = 0, done = 0;
      Qs.forEach(function(q, n){ var box = h.el('div', {class: 'qz'}, h.el('b', {text: (n + 1) + '. ' + q.q}));
        q.ch.forEach(function(c, i){ box.appendChild(h.el('button', {type: 'button', class: 'qz-c', text: 'ABCD'[i] + '. ' + c, onclick: function(){ if (box.dataset.done) return; box.dataset.done = 1; done++; if (i === q.ok) got++; this.classList.add(i === q.ok ? 'right' : 'wrong'); if (i !== q.ok && q.ok >= 0) box.querySelectorAll('.qz-c')[q.ok].classList.add('right'); if (done === Qs.length) score.textContent = got + ' / ' + Qs.length + ' (' + Math.round(got / Qs.length * 100) + '%)'; }})); });
        out.appendChild(box); }); out.appendChild(score); }
    function print(key){ var body = '<h1>Quiz' + (key ? ': answer key' : '') + '</h1>' + (key ? '' : '<p>Name ______________________  Date __________</p>') + Qs.map(function(q, n){ return '<p><b>' + (n + 1) + '. ' + h.esc(q.q) + '</b></p><p style="margin-left:18px">' + q.ch.map(function(c, i){ var on = key && i === q.ok; return (on ? '<b>✔ ' : '○ ') + 'ABCD'[i] + '. ' + h.esc(c) + (on ? '</b>' : ''); }).join('<br>') + '</p>'; }).join(''); h.print('Quiz', body); }
    root.append(h.el('div', {class: 'box'}, h.el('p', {class: 'note', style: 'margin:0 0 8px', text: 'A question on its own line, then choices starting with -. Put * before the right choice.'}), ta, shuf, h.el('div', {class: 'btns'}, btn(h, 'Make quiz', build), btn(h, 'Print quiz', function(){ print(false); }, true), btn(h, 'Print answer key', function(){ print(true); }, true))), h.el('div', {class: 'box'}, out));
    build();
  }});

/* ---------- fraction visualizer ---------- */
add({id: 'fraction-visualizer', name: 'Fraction visualizer', cat: 'math', ic: '🍕', aud: 'st', kw: 'fraction visualizer fraction bars pie chart compare fractions equivalent fractions visual model kids',
  desc: 'See fractions as bars and pies, compare two side by side, and list equivalent fractions. Great for explaining fractions on a projector.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'a', d: '3/4'}, {k: 'b', d: '2/3'}], st.get()), out = h.el('div');
    function fr(s){ var m = String(s).trim().match(/^(\d+)\s*\/\s*(\d+)$/); return m && +m[2] > 0 && +m[2] <= 24 && +m[1] <= 3 * +m[2] ? [+m[1], +m[2]] : null; }
    function bar(f, col){ var W = 300, s = '<svg viewBox="0 0 ' + (W + 4) + ' 44" role="img" aria-label="' + f[0] + ' out of ' + f[1] + '">'; for (var w = 0; w < Math.ceil(Math.max(f[0], 1) / f[1]); w++) for (var i = 0; i < f[1]; i++) { var on = w * f[1] + i < f[0]; s += '<rect x="' + (2 + i * W / f[1]) + '" y="' + (2 + w * 0) + '" width="' + W / f[1] + '" height="40" fill="' + (on ? col : 'none') + '" stroke="#555" stroke-width="2"/>'; } return s + '</svg>'; }
    function pie(f, col){ var s = '<svg viewBox="-52 -52 104 104" width="150" role="img" aria-label="' + f[0] + ' out of ' + f[1] + ' as a pie"><circle r="50" fill="none" stroke="#555" stroke-width="2"/>', k = Math.min(f[0], f[1]);
      for (var i = 0; i < f[1]; i++) { var a0 = i / f[1] * 2 * Math.PI - Math.PI / 2, a1 = (i + 1) / f[1] * 2 * Math.PI - Math.PI / 2; s += '<path d="M0 0L' + 50 * Math.cos(a0) + ' ' + 50 * Math.sin(a0) + 'A50 50 0 ' + (f[1] === 1 ? 1 : 0) + ' 1 ' + 50 * Math.cos(a1) + ' ' + 50 * Math.sin(a1) + 'Z" fill="' + (i < k ? col : 'none') + '" stroke="#555" stroke-width="2"/>'; } return s + '</svg>'; }
    function gcd(a, b){ return b ? gcd(b, a % b) : a; }
    function info(f){ var g = gcd(f[0], f[1]), eq = [2, 3, 4].map(function(m){ return f[0] / g * m + '/' + f[1] / g * m; }); return h.el('p', {class: 'note', text: 'Simplest: ' + f[0] / g + '/' + f[1] / g + ' · Decimal: ' + +(f[0] / f[1]).toFixed(4) + ' · ' + +(f[0] / f[1] * 100).toFixed(2) + '% · Same as ' + eq.join(', ')}); }
    function draw(){ var A = fr(o.a), B = fr(o.b); out.replaceChildren();
      [[A, o.a, '#ff7a45'], [B, o.b, '#3d8bff']].forEach(function(x){ if (!x[0]) { if (String(x[1]).trim()) out.appendChild(h.el('p', {class: 'err', text: '“' + x[1] + '” is not a fraction like 3/4 (bottom up to 24).'})); return; } var d = h.el('div', {class: 'fv'}); d.innerHTML = '<b>' + x[0][0] + '/' + x[0][1] + '</b>' + bar(x[0], x[2]) + pie(x[0], x[2]); d.appendChild(info(x[0])); out.appendChild(d); });
      if (A && B) { var c = A[0] * B[1] - B[0] * A[1]; out.appendChild(h.el('div', {class: 'big-out', text: A[0] + '/' + A[1] + (c > 0 ? ' > ' : c < 0 ? ' < ' : ' = ') + B[0] + '/' + B[1]})); } }
    root.append(h.el('div', {class: 'box'}, h.form([{k: 'a', t: 'text', l: 'Fraction 1'}, {k: 'b', t: 'text', l: 'Fraction 2 (optional)'}], o, draw, st)), h.el('div', {class: 'box'}, out));
    draw();
  }});

/* ---------- unit circle ---------- */
var EX = {0: ['0', '1', '0'], 30: ['1/2', '√3/2', '√3/3'], 45: ['√2/2', '√2/2', '1'], 60: ['√3/2', '1/2', '√3'], 90: ['1', '0', 'undefined']};
function exact(d){
  d = ((d % 360) + 360) % 360; var a = d % 180 > 90 ? 180 - d % 180 : d % 180; if (!(a in EX)) return null;
  var sS = d > 180 ? -1 : 1, sC = d > 90 && d < 270 ? -1 : 1, sg = function(v, n){ return v === '0' || n > 0 ? v : '−' + v; };
  return [sg(EX[a][0], sS), sg(EX[a][1], sC), EX[a][2] === 'undefined' ? 'undefined' : sg(EX[a][2], sS * sC)];
}
TB.unitExact = exact;
add({id: 'unit-circle', name: 'Unit circle', cat: 'math', ic: '⭕', aud: 'st', kw: 'unit circle interactive sin cos tan exact values radians degrees special angles trig',
  desc: 'Drag around the unit circle to see sine, cosine and tangent, in degrees and radians, with exact values at the special angles.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'd', d: 60}], st.get()), sv = h.el('div', {class: 'uc'}), res = h.el('div'), sl = h.el('input', {type: 'range', min: 0, max: 360, step: 15, value: o.d, 'aria-label': 'Angle in degrees'});
    function rad(d){ var g = function(a, b){ return b ? g(b, a % b) : a; }, k = g(d, 180), n = d / k, m = 180 / k; return d === 0 ? '0' : (n === 1 ? '' : n) + 'π' + (m === 1 ? '' : '/' + m); }
    function draw(){ var d = +o.d, r = d * Math.PI / 180, x = Math.cos(r), y = Math.sin(r), E = exact(d);
      sv.innerHTML = '<svg viewBox="-1.35 -1.35 2.7 2.7" role="img" aria-label="Unit circle at ' + d + ' degrees"><circle r="1" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width=".015"/><path d="M-1.3 0H1.3M0 -1.3V1.3" stroke="currentColor" stroke-opacity=".3" stroke-width=".01"/>' +
        '<path d="M0 0L' + x + ' ' + (-y) + '" stroke="#ef4b4b" stroke-width=".03"/><path d="M' + x + ' 0V' + (-y) + '" stroke="#3d8bff" stroke-width=".025" stroke-dasharray=".05 .03"/><path d="M0 0H' + x + '" stroke="#16b8a6" stroke-width=".025"/><circle cx="' + x + '" cy="' + (-y) + '" r=".05" fill="#ef4b4b"/>' +
        '<text x="' + (x * 1.15) + '" y="' + (-y * 1.15 + .04) + '" font-size=".12" text-anchor="middle" fill="currentColor">(' + (E ? E[1] : x.toFixed(3)) + ', ' + (E ? E[0] : y.toFixed(3)) + ')</text></svg>';
      var T = Math.abs(Math.cos(r)) < 1e-9 ? 'undefined' : h.n(Math.tan(r), 4);
      res.replaceChildren(h.stats([['Angle', d + '° = ' + rad(d) + ' rad'], ['sin (blue)', (E ? E[0] + '  ≈ ' : '') + h.n(Math.abs(y) < 1e-12 ? 0 : y, 4), false], ['cos (green)', (E ? E[1] + '  ≈ ' : '') + h.n(Math.abs(x) < 1e-12 ? 0 : x, 4), false], ['tan', E ? E[2] + (E[2] === 'undefined' ? '' : '  ≈ ' + T) : T, false]])); }
    sl.addEventListener('input', function(){ o.d = +sl.value; st.set(o); draw(); });
    root.append(h.el('div', {class: 'box'}, sv, h.el('div', {class: 'rng'}, sl), h.el('p', {class: 'note', text: 'Steps of 15°. Exact values show at the special angles (multiples of 30° and 45°).'})), h.el('div', {class: 'box'}, res));
    draw();
  }});

/* ---------- math facts drill ---------- */
add({id: 'math-facts-drill', name: 'Math facts speed drill', cat: 'math', ic: '⚡', aud: 'st', kw: 'math facts practice speed drill timed test multiplication addition subtraction division game kids fluency',
  desc: 'A one-minute math facts game: addition, subtraction, multiplication or division, with your best score saved. Big buttons for phones and tablets.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), op = s.op || '×', mx = s.mx || 10, best = s.best || {}, q = null, sc = 0, wr = 0, end = 0, tm = null;
    var qEl = h.el('div', {class: 'big-out', style: 'font-size:clamp(40px,12vw,72px)', 'aria-live': 'polite', text: 'Ready?'}), ans = h.el('input', {type: 'text', inputmode: 'numeric', 'aria-label': 'Answer', autocomplete: 'off', disabled: true}), info = h.el('p', {class: 'note', style: 'text-align:center'}), time = h.el('div', {class: 'bar'}, h.el('i'));
    function R(n){ return Math.floor(Math.random() * (n + 1)); }
    function next(){ var a = R(mx), b = R(mx); if (op === '−' && b > a) { var t = a; a = b; b = t; } if (op === '÷') { b = 1 + R(mx - 1); a = b * R(mx); } q = {t: a + ' ' + op + ' ' + b, a: op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b}; qEl.textContent = q.t + ' = ?'; ans.value = ''; }
    function key(){ return op + mx; }
    function stop(){ clearInterval(tm); tm = null; ans.disabled = true; var b = best[key()] || 0, nb = sc > b; if (nb) { best[key()] = sc; s.best = best; st.set(s); } qEl.textContent = sc + ' right'; info.textContent = (nb ? '🎉 New best! ' : 'Best: ' + b + '. ') + (wr ? wr + ' wrong.' : 'No mistakes!'); go.textContent = 'Play again'; }
    function start(){ sc = 0; wr = 0; end = Date.now() + 60000; ans.disabled = false; ans.focus(); next(); go.textContent = 'Restart'; clearInterval(tm); tm = setInterval(function(){ var l = end - Date.now(); time.firstChild.style.width = Math.max(0, l / 600) + '%'; info.textContent = sc + ' right · ' + Math.ceil(l / 1000) + ' s'; if (l <= 0) stop(); }, 100); }
    ans.addEventListener('input', function(){ if (!q || ans.disabled) return; var v = ans.value.trim(); if (v === String(q.a)) { sc++; next(); } else if (v.length >= String(q.a).length && v !== '-') { wr++; ans.classList.add('shake'); setTimeout(function(){ ans.classList.remove('shake'); ans.value = ''; }, 250); } });
    var go = btn(h, 'Start (60 seconds)', start);
    var pad = h.el('div', {class: 'kp'}, '1 2 3 4 5 6 7 8 9 ⌫ 0 ✓'.split(' ').map(function(k){ return h.el('button', {type: 'button', text: k, 'aria-label': k === '⌫' ? 'Delete' : k === '✓' ? 'Skip' : k, onclick: function(){ if (ans.disabled) return; if (k === '⌫') ans.value = ans.value.slice(0, -1); else if (k === '✓') { wr++; next(); return; } else ans.value += k; ans.dispatchEvent(new Event('input')); }}); }));
    var ops = h.el('div', {class: 'seg'}, ['+', '−', '×', '÷'].map(function(x){ return h.el('button', {type: 'button', 'aria-pressed': x === op ? 'true' : 'false', text: x, 'aria-label': {'+': 'Addition', '−': 'Subtraction', '×': 'Multiplication', '÷': 'Division'}[x], onclick: function(){ op = x; s.op = op; st.set(s); ops.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', b.textContent === x ? 'true' : 'false'); }); }}); }));
    var mxs = h.el('div', {class: 'seg'}, [5, 10, 12, 20].map(function(x){ return h.el('button', {type: 'button', 'aria-pressed': x === mx ? 'true' : 'false', text: 'Up to ' + x, onclick: function(){ mx = x; s.mx = mx; st.set(s); mxs.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', b.textContent === 'Up to ' + x ? 'true' : 'false'); }); }}); }));
    root.append(h.el('div', {class: 'box'}, ops, h.el('div', {style: 'margin-top:8px'}, mxs)), h.el('div', {class: 'box'}, time, qEl, h.el('div', {class: 'inp big'}, ans), info, h.el('div', {class: 'btns'}, go), pad));
  }});
})();
