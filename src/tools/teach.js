/* Classroom tools for teachers and students (Dec 13, 2026): printables, grading, practice.
   Everything is built on the device. Print uses TB.h.print (a hidden frame), so it works in the Home Screen app. */
(function(){
var add = TB.add.bind(TB);
function lines(s){ return String(s || '').split('\n').map(function(x){ return x.trim(); }).filter(Boolean); }
function shuffle(a, rnd){ a = a.slice(); rnd = rnd || Math.random; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function seeded(n){ var s = n >>> 0 || 1; return function(){ s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function btns(h){ return h.el('div', {class: 'btns'}, [].slice.call(arguments, 1)); }
function btn(h, text, fn, ghost){ return h.el('button', {class: 'btn' + (ghost ? ' g' : ''), type: 'button', text: text, onclick: fn}); }
function area(h, label, val, rows, ph){ var t = h.el('textarea', {class: 'ta', rows: rows || 5, 'aria-label': label, placeholder: ph || ''}); t.value = val; return t; }
function lab(h, text){ return h.el('div', {class: 'lab', style: 'margin:12px 0 6px', text: text}); }
var PNOTE = 'Print or save as PDF. On iPhone: tap Print, then Share, then Save to Files.';
TB.teach = {lines: lines, shuffle: shuffle, seeded: seeded};

/* ---------- seating chart ---------- */
add({id: 'seating-chart', name: 'Seating chart maker', cat: 'study', ic: '🪑', aud: 'st', kw: 'seating chart classroom seats desks random seat plan teacher students keep apart',
  desc: 'Paste your class list, pick rows and seats, and get a fair random seating chart. Keep two students apart. Print it.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), names = area(h, 'Students, one per line', sv.n || 'Ava\nBen\nCarlos\nDana\nEli\nFatima\nGrace\nHiro\nIsla\nJamal\nKai\nLena', 8, 'One name per line');
    var o = {r: sv.r || 3, c: sv.c || 4, apart: sv.apart || '', seed: sv.seed || 1};
    var box = h.el('div'), apart = h.el('input', {type: 'text', class: 'inp1', 'aria-label': 'Keep apart', placeholder: 'Ben, Eli; Ava, Kai'}); apart.value = o.apart;
    var form = h.form([{k: 'r', t: 'int', l: 'Rows', d: o.r}, {k: 'c', t: 'int', l: 'Seats in a row', d: o.c}], o, draw);
    function next(a, b){ return a && b && (a.r === b.r && Math.abs(a.c - b.c) === 1 || a.c === b.c && Math.abs(a.r - b.r) === 1); }
    function plan(){
      var N = lines(names.value), R = Math.max(1, Math.min(20, Math.round(o.r) || 1)), C = Math.max(1, Math.min(12, Math.round(o.c) || 1));
      var pairs = apart.value.split(';').map(function(p){ return p.split(',').map(function(x){ return x.trim().toLowerCase(); }).filter(Boolean); }).filter(function(p){ return p.length === 2; });
      var best = null, bad = 1e9, rnd = seeded(o.seed * 7919);
      for (var t = 0; t < 400 && bad; t++) {
        var s = shuffle(N, rnd), pos = {}; s.forEach(function(n, i){ pos[n.toLowerCase()] = {r: Math.floor(i / C), c: i % C}; });
        var b = pairs.filter(function(p){ return next(pos[p[0]], pos[p[1]]); }).length; if (b < bad) { bad = b; best = s; }
      }
      return {N: N, R: R, C: C, s: best || [], bad: bad, pairs: pairs};
    }
    function draw(){
      st.set({n: names.value, r: o.r, c: o.c, apart: apart.value, seed: o.seed});
      var p = plan(), room = p.R * p.C;
      var g = h.el('div', {class: 'seats', style: 'grid-template-columns:repeat(' + p.C + ',minmax(0,1fr))'});
      for (var i = 0; i < room; i++) g.appendChild(h.el('div', {class: 'seat' + (p.s[i] ? '' : ' empty'), text: p.s[i] || '—'}));
      box.replaceChildren(h.el('div', {class: 'front', text: 'Front of the room'}), g,
        p.N.length > room ? h.el('p', {class: 'err', text: (p.N.length - room) + ' students have no seat. Add rows or seats.'}) : h.el('p', {class: 'note', text: p.N.length + ' students, ' + room + ' seats' + (p.pairs.length ? (p.bad ? '. Could not keep every pair apart; try Shuffle again.' : '. Kept apart: ' + p.pairs.length + (p.pairs.length > 1 ? ' pairs' : ' pair') + '.') : '.')}));
    }
    names.addEventListener('input', h.debounce(draw, 150)); apart.addEventListener('input', h.debounce(draw, 150));
    root.appendChild(h.el('div', {class: 'box'}, lab(h, 'Students (one per line)'), names, h.el('div', {style: 'margin-top:12px'}, form), lab(h, 'Keep apart (optional): two names with a comma, pairs split by ;'), h.el('div', {class: 'inp'}, apart)));
    root.appendChild(h.el('div', {class: 'box'}, box, btns(h, btn(h, 'Shuffle again', function(){ o.seed++; draw(); }), btn(h, 'Print', function(){
      var p = plan(), rows = []; for (var r = 0; r < p.R; r++) { var tr = []; for (var c = 0; c < p.C; c++) tr.push('<td>' + h.esc(p.s[r * p.C + c] || '') + '</td>'); rows.push('<tr>' + tr.join('') + '</tr>'); }
      h.print('Seating chart', '<h1>Seating chart</h1><p class="muted">Front of the room</p><table>' + rows.join('') + '</table>', 'td{height:70px;text-align:center;font-weight:700;font-size:16px}');
    }, true)), h.el('p', {class: 'note', text: PNOTE})));
    draw();
  }});

/* ---------- rubric ---------- */
add({id: 'rubric-maker', name: 'Rubric maker', cat: 'study', ic: '📋', aud: 'st', kw: 'rubric maker grading rubric criteria levels points teacher printable assignment',
  desc: 'Make a grading rubric: list what you grade, pick the levels and points, and print a clean table with a total.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), title = h.el('input', {type: 'text', 'aria-label': 'Rubric title'}); title.value = sv.t || 'Persuasive essay';
    var crit = area(h, 'Criteria', sv.c || 'Thesis is clear | States a clear position in the first paragraph\nEvidence | Uses facts, examples or quotes that back up each point\nOrganization | Paragraphs follow a logical order with transitions\nConventions | Spelling, grammar and punctuation are correct', 6, 'Criterion | What a top score looks like');
    var o = {lv: sv.lv || 4, pts: sv.pts || 4}, out = h.el('div');
    var LV = {3: ['Beginning', 'Developing', 'Meets'], 4: ['Beginning', 'Developing', 'Proficient', 'Exceeds'], 5: ['Not yet', 'Beginning', 'Developing', 'Proficient', 'Exceeds']};
    function model(){
      var n = +o.lv, top = Math.max(1, +o.pts || n), L = LV[n], C = lines(crit.value).map(function(l){ var p = l.split('|'); return {n: p[0].trim(), d: (p[1] || '').trim()}; });
      var pts = L.map(function(x, i){ return Math.round(top * (i + 1) / n * 10) / 10; });
      return {L: L, C: C, pts: pts, total: C.length * pts[n - 1]};
    }
    function draw(){
      st.set({t: title.value, c: crit.value, lv: o.lv, pts: o.pts}); var m = model();
      out.replaceChildren(h.el('h3', {text: title.value || 'Rubric', style: 'margin:0 0 8px'}), h.el('div', {class: 'scroll'}, h.table({head: ['Criteria'].concat(m.L.map(function(l, i){ return l + ' (' + m.pts[i] + ')'; })), rows: m.C.map(function(c){ return [c.n].concat(m.L.map(function(l, i){ return i === m.L.length - 1 ? (c.d || '') : ''; })); })})),
        h.el('p', {class: 'note', text: m.C.length + ' criteria · Total ' + m.total + ' points'}));
    }
    var f = h.form([{k: 'lv', t: 'seg', l: 'Levels', d: o.lv, ch: [[3, '3'], [4, '4'], [5, '5']]}, {k: 'pts', t: 'int', l: 'Points for the top level', d: o.pts}], o, draw);
    title.addEventListener('input', h.debounce(draw, 120)); crit.addEventListener('input', h.debounce(draw, 120));
    root.appendChild(h.el('div', {class: 'box'}, lab(h, 'Title'), h.el('div', {class: 'inp'}, title), lab(h, 'What you grade (one per line; add | and what a top score looks like)'), crit, h.el('div', {style: 'margin-top:12px'}, f)));
    root.appendChild(h.el('div', {class: 'box'}, out, btns(h, btn(h, 'Print', function(){
      var m = model(), head = '<tr><th style="width:22%">Criteria</th>' + m.L.map(function(l, i){ return '<th>' + h.esc(l) + '<br><span class="muted">' + m.pts[i] + ' pts</span></th>'; }).join('') + '<th style="width:9%">Score</th></tr>';
      var rows = m.C.map(function(c){ return '<tr><td><b>' + h.esc(c.n) + '</b></td>' + m.L.map(function(l, i){ return '<td>' + (i === m.L.length - 1 ? h.esc(c.d) : '') + '</td>'; }).join('') + '<td></td></tr>'; }).join('');
      h.print(title.value || 'Rubric', '<h1>' + h.esc(title.value || 'Rubric') + '</h1><p class="muted">Name: ________________________ &nbsp; Date: ____________</p><table>' + head + rows + '<tr><td colspan="' + (m.L.length + 1) + '" style="text-align:right"><b>Total</b></td><td><b>/ ' + m.total + '</b></td></tr></table>', 'td{height:64px}');
    }), btn(h, 'Copy as text', function(){ var m = model(); h.copy((title.value || 'Rubric') + '\n' + m.C.map(function(c){ return c.n + (c.d ? ': ' + c.d : '') + ' (/' + m.pts[m.pts.length - 1] + ')'; }).join('\n') + '\nTotal: /' + m.total); }, true)), h.el('p', {class: 'note', text: PNOTE})));
    draw();
  }});

/* ---------- paper ---------- */
add({id: 'lined-paper', name: 'Printable lined and graph paper', cat: 'study', ic: '📝', aud: 'st', kw: 'lined paper printable graph paper grid paper dot grid handwriting paper wide ruled college ruled kindergarten writing paper',
  desc: 'Print wide ruled, college ruled, handwriting practice, graph or dot grid paper on Letter or A4. Free, no watermark.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), o = {k: sv.k || 'wide', p: sv.p || 'letter', g: sv.g || 5, m: sv.m !== false};
    var K = {wide: ['Wide ruled', 8.7], college: ['College ruled', 7.1], narrow: ['Narrow ruled', 6.35], hand: ['Handwriting practice', 0], graph: ['Graph paper', 0], dot: ['Dot grid', 0]};
    var prev = h.el('div', {class: 'paper-prev'});
    function svg(){
      var W = o.p === 'a4' ? 210 : 215.9, Hh = o.p === 'a4' ? 297 : 279.4, top = 22, s = [], c = '#7aa7d8';
      if (o.k === 'graph' || o.k === 'dot') {
        var g = Math.max(2, +o.g || 5), x0 = 10, y0 = 12;
        for (var x = x0; x <= W - 10 + .01; x += g) for (var y = y0; y <= Hh - 12 + .01; y += g) if (o.k === 'dot') s.push('<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r=".35" fill="#888"/>');
        if (o.k === 'graph') {
          var i = 0; for (x = x0; x <= W - 10 + .01; x += g, i++) s.push('<line x1="' + x.toFixed(2) + '" y1="' + y0 + '" x2="' + x.toFixed(2) + '" y2="' + (Hh - 12) + '" stroke="' + c + '" stroke-width="' + (i % 5 ? .15 : .35) + '"/>');
          i = 0; for (y = y0; y <= Hh - 12 + .01; y += g, i++) s.push('<line x1="' + x0 + '" y1="' + y.toFixed(2) + '" x2="' + (W - 10) + '" y2="' + y.toFixed(2) + '" stroke="' + c + '" stroke-width="' + (i % 5 ? .15 : .35) + '"/>');
        }
      } else if (o.k === 'hand') {
        for (var yy = top + 6; yy + 18 < Hh - 10; yy += 24) { s.push('<line x1="12" y1="' + yy + '" x2="' + (W - 12) + '" y2="' + yy + '" stroke="' + c + '" stroke-width=".4"/>', '<line x1="12" y1="' + (yy + 7.5) + '" x2="' + (W - 12) + '" y2="' + (yy + 7.5) + '" stroke="#e07a7a" stroke-width=".3" stroke-dasharray="2 1.5"/>', '<line x1="12" y1="' + (yy + 15) + '" x2="' + (W - 12) + '" y2="' + (yy + 15) + '" stroke="' + c + '" stroke-width=".5"/>'); }
      } else {
        var sp = K[o.k][1]; for (var y2 = top + sp; y2 < Hh - 10; y2 += sp) s.push('<line x1="0" y1="' + y2.toFixed(2) + '" x2="' + W + '" y2="' + y2.toFixed(2) + '" stroke="' + c + '" stroke-width=".25"/>');
        if (o.m) s.push('<line x1="32" y1="0" x2="32" y2="' + Hh + '" stroke="#e07a7a" stroke-width=".35"/>');
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + Hh + '" width="' + W + 'mm" height="' + Hh + 'mm">' + s.join('') + '</svg>';
    }
    function draw(){ st.set(o); prev.innerHTML = svg(); var sv2 = prev.firstChild; sv2.removeAttribute('width'); sv2.removeAttribute('height'); }
    var f = h.form([{k: 'k', t: 'sel', l: 'Paper', d: o.k, ch: Object.keys(K).map(function(k){ return [k, K[k][0]]; })}, {k: 'p', t: 'seg', l: 'Size', d: o.p, ch: [['letter', 'Letter'], ['a4', 'A4']]},
      {k: 'g', t: 'seg', l: 'Grid size', d: o.g, ch: [[4, '4 mm'], [5, '5 mm'], [6.35, '¼ inch'], [10, '1 cm']], show: function(x){ return x.k === 'graph' || x.k === 'dot'; }},
      {k: 'm', t: 'check', l: 'Red margin line', d: o.m, show: function(x){ return x.k === 'wide' || x.k === 'college' || x.k === 'narrow'; }}], o, draw);
    root.appendChild(h.el('div', {class: 'box'}, f));
    root.appendChild(h.el('div', {class: 'box'}, prev, btns(h, btn(h, 'Print', function(){ h.print(K[o.k][0], svg(), '@page{size:' + (o.p === 'a4' ? 'A4' : 'letter') + ';margin:0}body{margin:0}svg{display:block}'); })), h.el('p', {class: 'note', text: 'In the print screen, set margins to None and scale to 100% for exact lines. ' + PNOTE})));
    draw();
  }});

/* ---------- word search ---------- */
function wordSearch(words, n, seed, hard){
  var rnd = seeded(seed), D = hard ? [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] : [[0, 1], [1, 0], [1, 1]];
  var g = [], i, placed = [], left = [];
  for (i = 0; i < n; i++) g.push(new Array(n).fill(''));
  words.slice().sort(function(a, b){ return b.length - a.length; }).forEach(function(w){
    for (var t = 0; t < 300; t++) {
      var d = D[Math.floor(rnd() * D.length)], r = Math.floor(rnd() * n), c = Math.floor(rnd() * n), ok = true;
      for (var k = 0; k < w.length; k++) { var rr = r + d[0] * k, cc = c + d[1] * k; if (rr < 0 || cc < 0 || rr >= n || cc >= n || (g[rr][cc] && g[rr][cc] !== w[k])) { ok = false; break; } }
      if (ok) { var cells = []; for (k = 0; k < w.length; k++) { g[r + d[0] * k][c + d[1] * k] = w[k]; cells.push((r + d[0] * k) * n + c + d[1] * k); } placed.push({w: w, cells: cells}); return; }
    }
    left.push(w);
  });
  var A = 'ABCDEFGHIJKLMNOPRSTUVWY', key = {};
  placed.forEach(function(p){ p.cells.forEach(function(x){ key[x] = 1; }); });
  for (i = 0; i < n; i++) for (var j = 0; j < n; j++) if (!g[i][j]) g[i][j] = A[Math.floor(rnd() * A.length)];
  return {g: g, placed: placed, left: left, key: key};
}
TB.teach.wordSearch = wordSearch;
add({id: 'word-search-maker', name: 'Word search maker', cat: 'study', ic: '🔎', aud: 'st', kw: 'word search maker puzzle generator printable vocabulary spelling words worksheet answer key',
  desc: 'Type your words and get a printable word search with an answer key. Easy (across and down) or hard (every direction).', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), title = h.el('input', {type: 'text', 'aria-label': 'Title'}); title.value = sv.t || 'Winter words';
    var words = area(h, 'Words', sv.w || 'snow\nmitten\nsled\nicicle\nscarf\nblizzard\nsnowman\ncocoa\nfrost\nwinter', 6, 'One word per line');
    var o = {n: sv.n || 12, hard: !!sv.hard, seed: sv.seed || 3}, out = h.el('div'), showKey = false;
    function make(){ var W = lines(words.value).map(function(w){ return w.toUpperCase().replace(/[^A-Z]/g, ''); }).filter(function(w){ return w.length > 1; }).slice(0, 40); var n = Math.max(6, Math.min(25, Math.round(o.n) || 12, 99)); n = Math.max(n, W.reduce(function(a, w){ return Math.max(a, w.length); }, 0)); return {W: W, n: n, r: wordSearch(W, n, o.seed, o.hard)}; }
    function draw(){
      st.set({t: title.value, w: words.value, n: o.n, hard: o.hard, seed: o.seed}); var m = make();
      var t = h.el('div', {class: 'ws', style: 'grid-template-columns:repeat(' + m.n + ',1fr)'});
      m.r.g.forEach(function(row, i){ row.forEach(function(ch, j){ t.appendChild(h.el('span', {class: showKey && m.r.key[i * m.n + j] ? 'on' : null, text: ch})); }); });
      out.replaceChildren(h.el('h3', {text: title.value, style: 'margin:0 0 8px'}), t, h.el('p', {class: 'ws-w', text: m.r.placed.map(function(p){ return p.w; }).sort().join('   ')}),
        m.r.left.length ? h.el('p', {class: 'err', text: 'Did not fit: ' + m.r.left.join(', ') + '. Make the grid bigger.'}) : null);
    }
    words.addEventListener('input', h.debounce(draw, 200)); title.addEventListener('input', h.debounce(draw, 200));
    var f = h.form([{k: 'n', t: 'seg', l: 'Grid', d: o.n, ch: [[10, '10×10'], [12, '12×12'], [15, '15×15'], [20, '20×20']]}, {k: 'hard', t: 'check', l: 'Hard: words go every direction', d: o.hard}], o, draw);
    root.appendChild(h.el('div', {class: 'box'}, lab(h, 'Title'), h.el('div', {class: 'inp'}, title), lab(h, 'Words (one per line, up to 40)'), words, h.el('div', {style: 'margin-top:12px'}, f)));
    root.appendChild(h.el('div', {class: 'box'}, out, btns(h, btn(h, 'New puzzle', function(){ o.seed++; draw(); }), btn(h, 'Show answers', function(e){ showKey = !showKey; e.target.textContent = showKey ? 'Hide answers' : 'Show answers'; draw(); }, true), btn(h, 'Print', function(){
      var m = make(), grid = function(key){ return '<table class="g">' + m.r.g.map(function(row, i){ return '<tr>' + row.map(function(ch, j){ return '<td' + (key && m.r.key[i * m.n + j] ? ' class="k"' : '') + '>' + ch + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; };
      h.print(title.value, '<h1>' + h.esc(title.value) + '</h1><p class="muted">Name: ______________________</p>' + grid(false) + '<p class="w">' + m.r.placed.map(function(p){ return p.w; }).sort().join(' &nbsp; ') + '</p><div class="pb"><h1>Answer key</h1>' + grid(true) + '</div>',
        'table.g{width:auto;margin:10px auto}table.g td{border:0;width:' + (m.n > 15 ? 26 : 34) + 'px;height:' + (m.n > 15 ? 26 : 34) + 'px;text-align:center;font:700 ' + (m.n > 15 ? 15 : 19) + 'px ui-monospace,monospace;padding:0}td.k{background:#ffe08a}.w{font:600 16px system-ui;text-align:center;line-height:2}');
    }, true))));
    draw();
  }});

/* ---------- vocabulary quiz ---------- */
add({id: 'vocab-quiz-maker', name: 'Vocabulary quiz maker', cat: 'study', ic: '🔤', aud: 'st', kw: 'vocabulary quiz maker matching test worksheet word definition printable answer key spelling',
  desc: 'Paste words and meanings, get a printable matching quiz with the answers mixed up, plus an answer key.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), title = h.el('input', {type: 'text', 'aria-label': 'Quiz title'}); title.value = sv.t || 'Vocabulary quiz';
    var src = area(h, 'Words and meanings', sv.s || 'abundant - more than enough\nbrief - short in time\ncautious - careful to avoid danger\ndeclare - to say something firmly\neager - wanting to do something very much\nfragile - easily broken', 7, 'word - meaning');
    var o = {seed: sv.seed || 1}, out = h.el('div');
    function make(){
      var P = lines(src.value).map(function(l){ var m = l.match(/^(.+?)\s*(?:\s[-–—:=]\s|\t|:\s*|\s-\s?)\s*(.+)$/); return m ? {w: m[1].trim(), d: m[2].trim()} : null; }).filter(Boolean);
      var L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', D = shuffle(P.map(function(p, i){ return i; }), seeded(o.seed * 131 + P.length));
      var ans = P.map(function(p, i){ return L[D.indexOf(i)]; });
      return {P: P, D: D, ans: ans, L: L};
    }
    function draw(){
      st.set({t: title.value, s: src.value, seed: o.seed}); var m = make();
      if (!m.P.length) { out.replaceChildren(h.el('p', {class: 'err', text: 'Write each line as: word - meaning'})); return; }
      out.replaceChildren(h.el('h3', {text: title.value, style: 'margin:0 0 8px'}), h.el('div', {class: 'scroll'}, h.table({head: ['Word', '', 'Meaning'], rows: m.P.map(function(p, i){ return [(i + 1) + '. ' + p.w, '____', m.L[i] + '. ' + m.P[m.D[i]].d]; })})),
        h.el('p', {class: 'note', text: 'Answers: ' + m.ans.map(function(a, i){ return (i + 1) + ' ' + a; }).join(', ')}));
    }
    src.addEventListener('input', h.debounce(draw, 200)); title.addEventListener('input', h.debounce(draw, 200));
    root.appendChild(h.el('div', {class: 'box'}, lab(h, 'Title'), h.el('div', {class: 'inp'}, title), lab(h, 'One per line: word - meaning (up to 26)'), src));
    root.appendChild(h.el('div', {class: 'box'}, out, btns(h, btn(h, 'Mix again', function(){ o.seed++; draw(); }, true), btn(h, 'Print', function(){
      var m = make(); if (!m.P.length) return;
      var rows = m.P.slice(0, 26).map(function(p, i){ return '<tr><td style="width:6%">' + (i + 1) + '.</td><td style="width:26%"><b>' + h.esc(p.w) + '</b></td><td style="width:10%">____</td><td><b>' + m.L[i] + '.</b> ' + h.esc(m.P[m.D[i]].d) + '</td></tr>'; }).join('');
      h.print(title.value, '<h1>' + h.esc(title.value) + '</h1><p class="muted">Name: ______________________ &nbsp; Write the letter of the right meaning next to each word.</p><table class="q">' + rows + '</table><div class="pb"><h1>Answer key</h1><p>' + m.ans.map(function(a, i){ return (i + 1) + '. ' + a; }).join(' &nbsp; ') + '</p></div>', 'table.q td{border:0;border-bottom:1px solid #ddd;padding:10px 6px}');
    }))));
    draw();
  }});

/* ---------- word scramble ---------- */
function scramble(w, rnd){ if (w.length < 2 || new Set(w).size < 2) return w; for (var t = 0; t < 20; t++) { var s = shuffle(w.split(''), rnd).join(''); if (s !== w) return s; } return w.split('').reverse().join(''); }
TB.teach.scramble = scramble;
add({id: 'word-scramble-maker', name: 'Word scramble worksheet', cat: 'study', ic: '🔀', aud: 'st', kw: 'word scramble maker unscramble worksheet spelling words jumble printable answer key',
  desc: 'Turn a spelling or vocabulary list into an unscramble worksheet with an answer key. Copy it or print it.', type: 'text', rows: 6, ph: 'One word per line', sample: 'planet\norbit\ngravity\ncomet\nasteroid\ntelescope',
  opts: [{k: 'seed', t: 'int', l: 'Puzzle number (change for a new mix)', d: 1}], outLabel: 'Worksheet', outRows: 10,
  run: function(s, o, h){ var W = lines(s), rnd = seeded((+o.seed || 1) * 977); if (!W.length) return '';
    var q = W.map(function(w, i){ return (i + 1) + '. ' + scramble(w.toLowerCase(), rnd).toUpperCase() + '   ________________'; });
    return q.join('\n') + '\n\nAnswers: ' + W.map(function(w, i){ return (i + 1) + ' ' + w.toLowerCase(); }).join(', '); }});

/* ---------- class grades ---------- */
function letter(p){ return p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F'; }
TB.teach.letter = letter;
add({id: 'class-grades', name: 'Class grade summary', cat: 'study', ic: '📊', aud: 'st', kw: 'class grades summary gradebook average median highest lowest letter grade distribution test results teacher',
  desc: 'Paste names and scores and get the class average, median, highest and lowest, and how many A, B, C, D and F.', type: 'text', rows: 8, ph: 'Name and score on each line, like: Ava 92', sample: 'Ava 92\nBen 78\nCarlos 85\nDana 64\nEli 99\nFatima 71\nGrace 88\nHiro 55',
  opts: [{k: 'out', t: 'int', l: 'Out of', d: 100}],
  stats: function(s, o, h){
    var out = +o.out > 0 ? +o.out : 100, R = lines(s).map(function(l){ var m = l.match(/^(.*?)[\s,:;\t]+(-?\d+(?:\.\d+)?)\s*%?\s*$/) || l.match(/^()(-?\d+(?:\.\d+)?)\s*%?$/); return m ? {n: m[1].trim() || '—', v: +m[2]} : null; }).filter(Boolean);
    if (!R.length) return ['Put a name and a score on each line.'];
    var v = R.map(function(r){ return r.v; }).sort(function(a, b){ return a - b; }), sum = v.reduce(function(a, b){ return a + b; }, 0), n = v.length, avg = sum / n, med = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
    var sd = Math.sqrt(v.reduce(function(a, x){ return a + (x - avg) * (x - avg); }, 0) / n), pc = function(x){ return x / out * 100; }, dist = {A: 0, B: 0, C: 0, D: 0, F: 0};
    R.forEach(function(r){ dist[letter(pc(r.v))]++; });
    return [['Class average', h.n(avg, 1) + (out !== 100 ? ' / ' + out + ' (' + h.n(pc(avg), 1) + '%)' : '%')], ['Median', h.n(med, 1)], ['Highest', h.n(v[n - 1], 1)], ['Lowest', h.n(v[0], 1)], ['Students', String(n)], ['Spread (SD)', h.n(sd, 1)],
      ['Grades', 'A ' + dist.A + ' · B ' + dist.B + ' · C ' + dist.C + ' · D ' + dist.D + ' · F ' + dist.F, false],
      {table: {head: ['Student', 'Score', '%', 'Grade'], rows: R.slice().sort(function(a, b){ return b.v - a.v; }).map(function(r){ return [r.n, String(r.v), h.n(pc(r.v), 1) + '%', letter(pc(r.v))]; })}}];
  }});

/* ---------- easy grader ---------- */
add({id: 'easy-grader', name: 'Easy grader', cat: 'study', ic: '✅', aud: 'st', kw: 'easy grader e-z grader teacher grading chart number wrong percent score quick grade scale',
  desc: 'Enter how many questions there are and get the score for every number missed, with the letter grade. A teacher\'s grading chart.', type: 'calc',
  fields: [{k: 'q', t: 'int', l: 'Questions (or points)', d: 25}, {k: 'w', t: 'int', l: 'Number wrong (optional)', d: ''}],
  run: function(v, h){ var q = Math.round(v.q); if (!(q > 0) || q > 500) return null; var rows = [];
    for (var w = 0; w <= q; w++) { var p = (q - w) / q * 100; rows.push([String(w), String(q - w), h.n(p, 1) + '%', letter(p)]); }
    var r = []; if (isFinite(v.w) && v.w >= 0 && v.w <= q) { var p2 = (q - v.w) / q * 100; r.push(['Score', h.n(p2, 1) + '% (' + letter(p2) + ')']); r.push(['Right', (q - v.w) + ' of ' + q]); }
    else r.push(['Each question is worth', h.n(100 / q, 2) + '%']);
    r.push({table: {head: ['Wrong', 'Right', 'Score', 'Grade'], rows: rows}}); return r; }});

/* ---------- noise meter ---------- */
add({id: 'noise-meter', name: 'Classroom noise meter', cat: 'study', ic: '🔊', aud: 'st', kw: 'classroom noise meter sound level monitor too loud volume meter quiet class mic decibel',
  desc: 'Shows how loud the room is with a big green, yellow or red light. Set how sensitive it is. Sound is never recorded or sent.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), o = {lim: sv.lim || 60}, run = null, peak = 0, loudFor = 0;
    var face = h.el('div', {class: 'nm', text: 'Tap Start'}), bar = h.el('div', {class: 'nm-bar'}, h.el('i')), info = h.el('p', {class: 'note', text: 'Uses your microphone only to measure how loud it is.'});
    var go = btn(h, 'Start', function(){ if (run) stop(); else start(); });
    function stop(){ if (!run) return; run.stream.getTracks().forEach(function(t){ t.stop(); }); run.ctx.close(); cancelAnimationFrame(run.raf); run = null; go.textContent = 'Start'; face.textContent = 'Paused'; face.className = 'nm'; }
    function start(){
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { info.textContent = 'This browser can\'t use the microphone.'; return; }
      navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}).then(function(s){
        var ctx = new (window.AudioContext || window.webkitAudioContext)(), an = ctx.createAnalyser(); an.fftSize = 2048; ctx.createMediaStreamSource(s).connect(an);
        var buf = new Float32Array(an.fftSize), lv = 0; run = {stream: s, ctx: ctx}; go.textContent = 'Stop';
        (function tick(){ if (!run) return; an.getFloatTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          var db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-9) + 100; lv = lv * .85 + Math.max(0, Math.min(100, db)) * .15; peak = Math.max(peak * .995, lv);
          var lim = +o.lim, k = lv < lim - 10 ? 'ok' : lv < lim ? 'warn' : 'bad'; loudFor = k === 'bad' ? loudFor + 1 : 0;
          face.className = 'nm ' + k; face.textContent = k === 'ok' ? 'Good' : k === 'warn' ? 'Getting loud' : 'Too loud!'; bar.firstChild.style.width = lv + '%'; bar.firstChild.className = k;
          run.raf = requestAnimationFrame(tick); })();
      }, function(){ info.textContent = 'Microphone blocked. Allow it in your browser settings, then tap Start.'; });
    }
    var f = h.form([{k: 'lim', t: 'range', l: 'Too loud at', min: 35, max: 90, d: o.lim, fmt: function(x){ return x < 50 ? x + ' (strict)' : x > 72 ? x + ' (relaxed)' : x; }}], o, function(){ st.set(o); });
    root.appendChild(h.el('div', {class: 'box'}, face, bar, btns(h, go), info));
    root.appendChild(h.el('div', {class: 'box'}, f, h.el('p', {class: 'note', text: 'The scale is relative to this device\'s microphone, not exact decibels. Try it during a quiet moment and set the line just above.'})));
    window.addEventListener('pagehide', stop);
  }});

/* ---------- attendance and sign-in sheets ---------- */
add({id: 'attendance-sheet', name: 'Attendance and sign-in sheet maker', cat: 'study', ic: '🗓️', aud: 'stw', kw: 'attendance sheet printable sign in sheet sign up sheet roster class list checklist template',
  desc: 'Print an attendance sheet with your names and dates, or a blank sign-in or sign-up sheet for any event.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), title = h.el('input', {type: 'text', 'aria-label': 'Title'}); title.value = sv.t || 'Period 3 attendance';
    var names = area(h, 'Names', sv.n || 'Ava\nBen\nCarlos\nDana\nEli', 6, 'One name per line (leave empty for a blank sheet)');
    var o = {k: sv.k || 'att', start: sv.start || new Date().toISOString().slice(0, 10), days: sv.days || 10, wk: sv.wk !== false, blank: sv.blank || 20};
    var prev = h.el('div', {class: 'scroll'});
    function dates(){ var d = new Date(o.start + 'T12:00'), out = []; if (isNaN(d)) d = new Date(); while (out.length < Math.min(31, Math.max(1, +o.days || 10))) { var w = d.getDay(); if (!o.wk || (w && w < 6)) out.push(new Date(d)); d.setDate(d.getDate() + 1); } return out; }
    function model(){
      var N = lines(names.value);
      if (o.k === 'att') { var D = dates(); return {head: ['Name'].concat(D.map(function(d){ return (d.getMonth() + 1) + '/' + d.getDate(); })), rows: (N.length ? N : new Array(20).fill('')).map(function(n){ return [n].concat(D.map(function(){ return ''; })); })}; }
      var cols = o.k === 'in' ? ['Name', 'Time in', 'Time out', 'Signature'] : ['Name', 'Email or phone', 'Notes'], n = N.length || Math.max(1, Math.min(60, +o.blank || 20));
      return {head: ['#'].concat(cols), rows: Array.from({length: n}, function(_, i){ return [String(i + 1), N[i] || ''].concat(cols.slice(1).map(function(){ return ''; })); })};
    }
    function draw(){ st.set({t: title.value, n: names.value, k: o.k, start: o.start, days: o.days, wk: o.wk, blank: o.blank}); var m = model(); prev.replaceChildren(h.table({head: m.head, rows: m.rows.slice(0, 8)})); }
    var f = h.form([{k: 'k', t: 'seg', l: 'Sheet', d: o.k, ch: [['att', 'Attendance'], ['in', 'Sign-in'], ['up', 'Sign-up']]},
      {k: 'start', t: 'date', l: 'First day', d: o.start, show: function(x){ return x.k === 'att'; }}, {k: 'days', t: 'int', l: 'Days', d: o.days, show: function(x){ return x.k === 'att'; }},
      {k: 'wk', t: 'check', l: 'School days only (skip weekends)', d: o.wk, show: function(x){ return x.k === 'att'; }}, {k: 'blank', t: 'int', l: 'Blank lines (when no names)', d: o.blank, show: function(x){ return x.k !== 'att'; }}], o, draw);
    title.addEventListener('input', h.debounce(draw, 150)); names.addEventListener('input', h.debounce(draw, 150));
    root.appendChild(h.el('div', {class: 'box'}, lab(h, 'Title'), h.el('div', {class: 'inp'}, title), lab(h, 'Names (optional)'), names, h.el('div', {style: 'margin-top:12px'}, f)));
    root.appendChild(h.el('div', {class: 'box'}, lab(h, 'Preview (first rows)'), prev, btns(h, btn(h, 'Print', function(){ var m = model();
      h.print(title.value, '<h1>' + h.esc(title.value) + '</h1><table><tr>' + m.head.map(function(x){ return '<th>' + h.esc(x) + '</th>'; }).join('') + '</tr>' + m.rows.map(function(r){ return '<tr>' + r.map(function(c){ return '<td>' + h.esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>',
        '@page{size:' + (o.k === 'att' && dates().length > 10 ? 'landscape' : 'portrait') + '}td,th{height:26px;font-size:13px;padding:3px 6px}th{background:#f2f2f2}');
    })), h.el('p', {class: 'note', text: PNOTE})));
    draw();
  }});

/* ---------- lesson plan ---------- */
add({id: 'lesson-plan-maker', name: 'Lesson plan maker', cat: 'study', ic: '🍎', aud: 'st', kw: 'lesson plan template maker teacher objective materials activities assessment printable',
  desc: 'Fill in a simple lesson plan (goal, materials, steps with times, check for understanding) and print or copy it.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), F = [['t', 'Lesson', 'Fractions on a number line'], ['g', 'Grade and subject', 'Grade 3 math'], ['d', 'Date', ''], ['obj', 'Students will be able to…', 'Place fractions like 1/2 and 3/4 on a number line.'],
      ['mat', 'Materials', 'Number line strips, markers, sticky notes'], ['steps', 'Steps (minutes | what happens)', '5 | Warm-up: fold a paper strip in half\n15 | Model placing 1/4, 1/2, 3/4\n15 | Pairs place fraction cards\n10 | Share and discuss'], ['chk', 'Check for understanding', 'Exit ticket: place 2/3 on a number line.'], ['notes', 'Notes', '']];
    var v = {}, inputs = {};
    var box = h.el('div', {class: 'box'});
    F.forEach(function(f){ v[f[0]] = sv[f[0]] != null ? sv[f[0]] : f[2]; var i = f[0] === 'steps' || f[0] === 'notes' || f[0] === 'obj' || f[0] === 'chk' ? area(h, f[1], v[f[0]], f[0] === 'steps' ? 5 : 2) : h.el('input', {type: f[0] === 'd' ? 'date' : 'text', 'aria-label': f[1]});
      if (i.tagName === 'INPUT') i.value = v[f[0]]; inputs[f[0]] = i; i.addEventListener('input', function(){ v[f[0]] = i.value; st.set(v); sum(); });
      box.appendChild(lab(h, f[1])); box.appendChild(i.tagName === 'INPUT' ? h.el('div', {class: 'inp'}, i) : i); });
    var tot = h.el('p', {class: 'note'});
    function steps(){ return lines(v.steps).map(function(l){ var m = l.match(/^(\d+)\s*(?:min|m)?\s*[|:-]\s*(.+)$/); return m ? [+m[1], m[2]] : [0, l]; }); }
    function sum(){ var t = steps().reduce(function(a, s){ return a + s[0]; }, 0); tot.textContent = t ? 'Total time: ' + t + ' minutes' : ''; }
    function text(){ return [v.t, v.g, v.d, '', 'Objective: ' + v.obj, 'Materials: ' + v.mat, '', 'Steps:'].concat(steps().map(function(s){ return (s[0] ? s[0] + ' min: ' : '- ') + s[1]; }), ['', 'Check for understanding: ' + v.chk], v.notes ? ['Notes: ' + v.notes] : []).filter(function(x, i){ return x || i > 2; }).join('\n'); }
    root.appendChild(box);
    root.appendChild(h.el('div', {class: 'box'}, tot, btns(h, btn(h, 'Print', function(){
      var S = steps(); h.print(v.t || 'Lesson plan', '<h1>' + h.esc(v.t || 'Lesson plan') + '</h1><p class="muted">' + h.esc([v.g, v.d].filter(Boolean).join(' · ')) + '</p><h2>Objective</h2><p>' + h.esc(v.obj) + '</p><h2>Materials</h2><p>' + h.esc(v.mat) + '</p><h2>Steps</h2><table><tr><th style="width:14%">Minutes</th><th>What happens</th></tr>' + S.map(function(s){ return '<tr><td>' + (s[0] || '') + '</td><td>' + h.esc(s[1]) + '</td></tr>'; }).join('') + '</table><h2>Check for understanding</h2><p>' + h.esc(v.chk) + '</p>' + (v.notes ? '<h2>Notes</h2><p>' + h.esc(v.notes) + '</p>' : ''));
    }), btn(h, 'Copy as text', function(){ h.copy(text()); }, true))));
    sum();
  }});

/* ---------- MLA heading ---------- */
var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
add({id: 'mla-heading', name: 'MLA heading and header maker', cat: 'study', ic: '🏷️', aud: 's', kw: 'mla heading format essay header name teacher class date mla 9 apa title page student paper',
  desc: 'Get the MLA heading for your paper (name, teacher, class, date in the right order and format) and the page header.', type: 'calc',
  fields: [{k: 'n', t: 'text', l: 'Your full name', d: 'Jordan Lee'}, {k: 't', t: 'text', l: 'Teacher', d: 'Ms. Rivera'}, {k: 'c', t: 'text', l: 'Class', d: 'English 10'}, {k: 'd', t: 'date', l: 'Date', d: function(){ return new Date().toISOString().slice(0, 10); }}, {k: 'ti', t: 'text', l: 'Title (optional)', d: ''}],
  run: function(v){ var d = new Date(String(v.d) + 'T12:00'), ds = isNaN(d) ? '' : d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(), last = String(v.n || '').trim().split(/\s+/).pop();
    var head = [v.n, v.t, v.c, ds].map(function(x){ return String(x || '').trim(); }).join('\n') + (String(v.ti || '').trim() ? '\n' + String(v.ti).trim() : '');
    return [['Heading (left side, double spaced)', head, true], ['Page header (top right)', last + ' 1'], 'MLA 9: day month year, no comma. The title is centered on the next line, not bold or underlined. Check your teacher\'s rules too.']; }});

/* ---------- words to pages ---------- */
add({id: 'words-to-pages', name: 'Words to pages', cat: 'study', ic: '📄', aud: 'sw', kw: 'words to pages how many pages is 1000 words essay length page count double spaced single spaced font size',
  desc: 'How many pages your words fill, single or double spaced, in common fonts. Also works the other way: pages to words.', type: 'calc',
  fields: [{k: 'w', l: 'Words', d: 1000}, {k: 'sp', t: 'seg', l: 'Spacing', d: 2, ch: [[1, 'Single'], [1.5, '1.5'], [2, 'Double']]}, {k: 'f', t: 'sel', l: 'Font', d: 'tnr', ch: [['tnr', 'Times New Roman 12'], ['arial', 'Arial 12'], ['calibri', 'Calibri 11']]}],
  run: function(v, h){ if (!(v.w > 0)) return null; var per1 = {tnr: 550, arial: 500, calibri: 575}[v.f] || 550, per = per1 / v.sp, p = v.w / per;
    return [['Pages', '≈ ' + h.n(p, 1)], ['Words per page', '≈ ' + Math.round(per)], ['1 page is about', Math.round(per) + ' words'], ['5 pages is about', Math.round(per * 5) + ' words'], 'Estimates with 1-inch margins. Headings, short paragraphs and dialogue add pages.']; }});

/* ---------- graphing calculator ---------- */
function compile(src){
  var s = String(src).toLowerCase().replace(/\s+/g, '').replace(/^y=/, '').replace(/\*\*/g, '^').replace(/π/g, 'pi'), i = 0;
  var F = {sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round};
  function peek(){ return s[i]; }
  function expr(){ var a = term(); while (peek() === '+' || peek() === '-') { var op = s[i++], b = term(); a = (function(a, b, op){ return op === '+' ? function(x){ return a(x) + b(x); } : function(x){ return a(x) - b(x); }; })(a, b, op); } return a; }
  function term(){ var a = unary(); for (;;) { var c = peek(); if (c === '*' || c === '/') { i++; var b = unary(); a = (function(a, b, c){ return c === '*' ? function(x){ return a(x) * b(x); } : function(x){ return a(x) / b(x); }; })(a, b, c); } else if (c && /[a-z0-9.(]/.test(c)) { var b2 = unary(); a = (function(a, b){ return function(x){ return a(x) * b(x); }; })(a, b2); } else return a; } }
  function unary(){ if (peek() === '-') { i++; var a = unary(); return function(x){ return -a(x); }; } if (peek() === '+') { i++; return unary(); } return pow(); }
  function pow(){ var a = atom(); if (peek() === '^') { i++; var b = unary(); return function(x){ return Math.pow(a(x), b(x)); }; } return a; }
  function atom(){
    var c = peek(), m;
    if (c === '(') { i++; var a = expr(); if (s[i++] !== ')') throw new Error('Missing )'); return a; }
    if ((m = s.slice(i).match(/^\d*\.?\d+(e[-+]?\d+)?/))) { i += m[0].length; var n = +m[0]; return function(){ return n; }; }
    if ((m = s.slice(i).match(/^[a-z]+/))) {
      var w = m[0];
      for (var k in F) if (w.indexOf(k) === 0 && s[i + k.length] === '(') { i += k.length; i++; var arg = expr(); if (s[i++] !== ')') throw new Error('Missing )'); return (function(f, arg){ return function(x){ return f(arg(x)); }; })(F[k], arg); }
      if (w.indexOf('pi') === 0) { i += 2; return function(){ return Math.PI; }; }
      if (w[0] === 'x') { i++; return function(x){ return x; }; }
      if (w[0] === 'e') { i++; return function(){ return Math.E; }; }
      throw new Error('Unknown: ' + w);
    }
    throw new Error(c ? 'Unexpected ' + c : 'Unfinished');
  }
  if (!s) throw new Error('Type an equation');
  var f = expr(); if (i < s.length) throw new Error('Unexpected ' + s[i]); return f;
}
TB.teach.compile = compile;
add({id: 'graphing-calculator', name: 'Graphing calculator', cat: 'math', ic: '📈', aud: 's', kw: 'graphing calculator graph function plot y= equation parabola line sine online free desmos',
  desc: 'Type equations like y = x^2 - 3 or sin(x) and see them graphed. Up to three at once, with zoom and the value at any x.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), C = ['#ff6a3d', '#2f7de1', '#1f9d55'], ins = [0, 1, 2].map(function(k){ var e = h.el('input', {type: 'text', 'aria-label': 'Equation ' + (k + 1), placeholder: k ? 'Another equation (optional)' : 'y = x^2 - 3', autocapitalize: 'off', spellcheck: 'false'}); e.value = (sv.e || ['x^2 - 3', '2x + 1', ''])[k] || ''; return e; });
    var o = {z: sv.z || 10}, cv = h.canvas(800, 600), err = h.el('p', {class: 'err hide'}), at = h.el('input', {type: 'text', inputmode: 'decimal', 'aria-label': 'Value at x'}), atOut = h.el('div', {class: 'note'});
    cv.style.cssText = 'width:100%;height:auto;border-radius:12px;background:#fff;touch-action:none'; at.value = sv.at || '2';
    var cx = 0, cy = 0;
    function fns(){ var out = [], bad = []; ins.forEach(function(e, k){ if (!e.value.trim()) return; try { out.push([compile(e.value), C[k], e.value]); } catch(x){ bad.push('Equation ' + (k + 1) + ': ' + x.message); } }); err.textContent = bad.join(' · '); err.classList.toggle('hide', !bad.length); return out; }
    function draw(){
      st.set({e: ins.map(function(e){ return e.value; }), z: o.z, at: at.value});
      var g = cv.getContext('2d'), W = cv.width, Hh = cv.height, sx = W / (2 * o.z), sy = sx, X = function(x){ return W / 2 + (x - cx) * sx; }, Y = function(y){ return Hh / 2 - (y - cy) * sy; };
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); var step = Math.pow(10, Math.floor(Math.log10(o.z))) / (o.z / Math.pow(10, Math.floor(Math.log10(o.z))) > 4 ? 1 : 2);
      g.lineWidth = 1; g.strokeStyle = '#eceae6'; g.fillStyle = '#888'; g.font = '20px system-ui';
      for (var x = Math.ceil((cx - o.z) / step) * step; x <= cx + o.z; x += step) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), Hh); g.stroke(); if (Math.abs(x) > 1e-9) g.fillText(+x.toFixed(6), X(x) + 3, Math.min(Hh - 6, Math.max(20, Y(0) + 22))); }
      var yr = o.z * Hh / W; for (var y = Math.ceil((cy - yr) / step) * step; y <= cy + yr; y += step) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(W, Y(y)); g.stroke(); if (Math.abs(y) > 1e-9) g.fillText(+y.toFixed(6), Math.min(W - 40, Math.max(4, X(0) + 4)), Y(y) - 4); }
      g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(0), Hh); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke();
      var list = fns(), xv = +at.value, lines2 = [];
      list.forEach(function(f){ g.strokeStyle = f[1]; g.lineWidth = 3.5; g.beginPath(); var pen = false, last = null;
        for (var px = 0; px <= W; px += 1) { var xx = cx + (px - W / 2) / sx, yy = f[0](xx); if (!isFinite(yy) || (last != null && Math.abs(yy - last) * sy > Hh)) { pen = false; last = isFinite(yy) ? yy : null; continue; } var py = Y(yy); if (pen) g.lineTo(px, py); else g.moveTo(px, py); pen = true; last = yy; }
        g.stroke(); if (isFinite(xv)) { var yv = f[0](xv); if (isFinite(yv)) { g.fillStyle = f[1]; g.beginPath(); g.arc(X(xv), Y(yv), 7, 0, 7); g.fill(); } lines2.push('y = ' + f[2].replace(/^\s*y\s*=\s*/i, '') + ' → ' + (isFinite(yv) ? h.n(yv, 6) : 'undefined')); } });
      atOut.textContent = lines2.join('   ·   ');
    }
    var drag = null;
    cv.addEventListener('pointerdown', function(e){ drag = [e.clientX, e.clientY, cx, cy]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function(e){ if (!drag) return; var k = cv.width / cv.getBoundingClientRect().width, s = cv.width / (2 * o.z); cx = drag[2] - (e.clientX - drag[0]) * k / s; cy = drag[3] + (e.clientY - drag[1]) * k / s; draw(); });
    cv.addEventListener('pointerup', function(){ drag = null; });
    ins.forEach(function(e){ e.addEventListener('input', h.debounce(draw, 120)); }); at.addEventListener('input', h.debounce(draw, 120));
    root.appendChild(h.el('div', {class: 'box'}, ins.map(function(e, k){ return h.el('div', {class: 'inp', style: 'margin-bottom:8px;box-shadow:inset 4px 0 0 ' + C[k] + ',inset 0 0 0 1px var(--line)'}, h.el('em', {text: 'y =', style: 'order:-1;margin:0 0 0 12px'}), e); }), err,
      h.el('p', {class: 'note', text: 'Use x, + − * / ^, sqrt( ), sin( ) (radians), abs( ), log( ), ln( ), pi. 2x means 2*x.'})));
    root.appendChild(h.el('div', {class: 'box'}, cv, btns(h, btn(h, 'Zoom in', function(){ o.z = Math.max(.01, o.z / 2); draw(); }, true), btn(h, 'Zoom out', function(){ o.z = Math.min(1e6, o.z * 2); draw(); }, true), btn(h, 'Center', function(){ cx = cy = 0; o.z = 10; draw(); }, true)),
      lab(h, 'Value at x ='), h.el('div', {class: 'inp'}, at), atOut, h.el('p', {class: 'note', text: 'Drag the graph to move around.'})));
    draw();
  }});

/* ---------- spelling practice ---------- */
add({id: 'spelling-practice', name: 'Spelling test practice', cat: 'study', ic: '🐝', aud: 's', kw: 'spelling test practice spelling words read aloud listen and type spelling bee quiz kids',
  desc: 'Type this week\'s spelling list. The words are read aloud one at a time and you type them. See your score and practice the misses.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), list = area(h, 'Spelling words', sv.w || 'because\nfriend\nthrough\nbeautiful\nnecessary\nseparate', 6, 'One word per line');
    var stage = h.el('div', {class: 'box hide'}), q = [], i = 0, right = 0, miss = [], ans = h.el('input', {type: 'text', 'aria-label': 'Type the word', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false'});
    var msg = h.el('p', {class: 'note'}), count = h.el('b');
    function say(w){ if (!window.speechSynthesis) { msg.textContent = 'This browser can\'t read aloud. The word is: ' + w.replace(/./g, '•'); return; } speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(w); u.rate = .8; u.lang = 'en-US'; speechSynthesis.speak(u); }
    function show(){ if (i >= q.length) return done(); count.textContent = 'Word ' + (i + 1) + ' of ' + q.length; ans.value = ''; ans.focus(); say(q[i]); }
    function check(){ var a = ans.value.trim().toLowerCase(); if (!a) return; if (a === q[i].toLowerCase()) { right++; h.toast('✓ Right'); } else { miss.push(q[i]); h.toast('✗ It\'s ' + q[i]); } i++; setTimeout(show, 700); }
    function done(){ stage.replaceChildren(h.el('h3', {text: 'Score: ' + right + ' of ' + q.length + ' (' + Math.round(right / q.length * 100) + '%)', style: 'margin:0 0 8px'}), miss.length ? h.el('p', {text: 'Practice these: ' + miss.join(', ')}) : h.el('p', {text: 'Every word right. 🎉'}),
      btns(h, miss.length ? btn(h, 'Practice the misses', function(){ start(miss.slice()); }) : null, btn(h, 'Start over', function(){ start(lines(list.value)); }, true))); }
    function start(words){ q = shuffle(words); i = 0; right = 0; miss = []; if (!q.length) return h.toast('Add some words first'); stage.classList.remove('hide');
      stage.replaceChildren(count, h.el('div', {class: 'inp big', style: 'margin:10px 0'}, ans), btns(h, btn(h, 'Check', check), btn(h, '🔊 Hear it again', function(){ say(q[i]); }, true)), msg); show(); }
    ans.addEventListener('keydown', function(e){ if (e.key === 'Enter') check(); });
    list.addEventListener('input', function(){ st.set({w: list.value}); });
    root.appendChild(h.el('div', {class: 'box'}, lab(h, 'Your spelling words (one per line)'), list, btns(h, btn(h, 'Start the test', function(){ start(lines(list.value)); })), h.el('p', {class: 'note', text: 'Words are read by your device\'s own voice. Turn the sound up.'})));
    root.appendChild(stage);
  }});

/* ---------- reading speed ---------- */
var PASS = 'The lighthouse keeper climbed the spiral stairs every evening at sunset. There were one hundred and twelve steps, and he knew each one by the sound it made under his boots. At the top he wiped the great glass lens with a soft cloth, trimmed the wick, and struck a match. For a moment the flame was small and shy. Then the lens caught it, bent it, and threw a bright beam far across the dark water. Ships he would never meet saw that light and turned away from the rocks. He liked to think of them out there, passing safely, never knowing his name. When the storms came, the wind howled around the tower and the waves leapt high enough to splash the windows. Still the light turned, steady and patient, sweeping the sea from dusk until dawn. In the morning he climbed down, made a pot of tea, and wrote one line in his logbook: light kept, all well.';
add({id: 'reading-speed-test', name: 'Reading speed test', cat: 'study', ic: '📖', aud: 'sw', kw: 'reading speed test words per minute wpm how fast do i read comprehension timer',
  desc: 'Read a short story (or paste your own text), tap when you finish, and see your words per minute with a quick question to check you understood.', type: 'custom',
  mount: function(root, h, st){
    var txt = area(h, 'Text to read', PASS, 6), t0 = 0, res = h.el('div'), read = h.el('div', {class: 'box hide', style: 'font-size:19px;line-height:1.7'});
    var go = btn(h, 'Start reading', function(){
      var words = txt.value.trim().split(/\s+/).filter(Boolean).length; if (words < 20) return h.toast('Use at least 20 words');
      read.classList.remove('hide'); read.replaceChildren(h.el('p', {text: txt.value.trim()}), btns(h, btn(h, 'I\'m done', function(){
        var sec = (performance.now() - t0) / 1000, wpm = Math.round(words / sec * 60); read.classList.add('hide');
        var lvl = wpm < 150 ? 'slower than most adults (about 200 to 260 wpm for study reading)' : wpm < 300 ? 'about average for adults' : wpm < 450 ? 'faster than most adults' : 'very fast; make sure you understood it';
        var qn = txt.value.trim() === PASS ? h.el('div', null, h.el('p', {text: 'Quick check: how many steps did he climb?'}), btns(h, ['92', '112', '120'].map(function(a){ return btn(h, a, function(){ h.toast(a === '112' ? '✓ Right, 112 steps' : '✗ It was 112'); }, true); }))) : null;
        res.replaceChildren(h.stats([['Your speed', wpm + ' words per minute'], ['Time', h.n(sec, 1) + ' seconds'], ['Words', String(words)]]), h.el('p', {class: 'note', text: 'That is ' + lvl + '.'}), qn);
      })));
      t0 = performance.now(); read.scrollIntoView({block: 'start', behavior: 'smooth'});
    });
    root.appendChild(h.el('div', {class: 'box'}, lab(h, 'Read this (or paste your own), then tap Start'), txt, btns(h, go)));
    root.appendChild(read); root.appendChild(h.el('div', {class: 'box', 'aria-live': 'polite'}, res));
  }});

/* ---------- assignment tracker ---------- */
add({id: 'assignment-tracker', name: 'Homework and assignment tracker', cat: 'study', ic: '🎒', aud: 's', kw: 'homework tracker assignment planner due dates student planner to do school deadlines',
  desc: 'Add homework and due dates. See what\'s due soonest with days left, tick things off. Saved on this device only.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), items = Array.isArray(sv.items) ? sv.items : [], what = h.el('input', {type: 'text', 'aria-label': 'Assignment', placeholder: 'Math worksheet p. 42'}), cls = h.el('input', {type: 'text', 'aria-label': 'Class', placeholder: 'Class (optional)'}), due = h.el('input', {type: 'date', 'aria-label': 'Due date'});
    var list = h.el('div', {class: 'trk'}), d0 = new Date(); d0.setDate(d0.getDate() + 1); due.value = d0.toISOString().slice(0, 10);
    function save(){ st.set({items: items}); }
    function days(d){ var a = new Date(); a.setHours(0, 0, 0, 0); return Math.round((new Date(d + 'T00:00') - a) / 864e5); }
    function draw(){
      items.sort(function(a, b){ return (a.done - b.done) || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0); }); list.replaceChildren();
      if (!items.length) list.appendChild(h.el('p', {class: 'note', text: 'Nothing yet. Add your first assignment above.'}));
      items.forEach(function(it){ var n = days(it.d), tag = it.done ? 'Done' : n < 0 ? Math.abs(n) + (n === -1 ? ' day' : ' days') + ' late' : n === 0 ? 'Due today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days';
        list.appendChild(h.el('div', {class: 'trk-i' + (it.done ? ' done' : n < 0 ? ' late' : n <= 1 ? ' soon' : '')},
          h.el('button', {class: 'tick', type: 'button', 'aria-pressed': it.done ? 'true' : 'false', 'aria-label': 'Done: ' + it.w, onclick: function(){ it.done = !it.done; save(); draw(); }}, it.done ? '✓' : ''),
          h.el('div', null, h.el('b', {text: it.w}), h.el('span', {text: [it.c, new Date(it.d + 'T12:00').toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric'})].filter(Boolean).join(' · ')})),
          h.el('em', {text: tag}), h.el('button', {class: 'x', type: 'button', 'aria-label': 'Delete ' + it.w, text: '×', onclick: function(){ items.splice(items.indexOf(it), 1); save(); draw(); }}))); });
    }
    function addIt(){ if (!what.value.trim()) return what.focus(); items.push({w: what.value.trim(), c: cls.value.trim(), d: due.value || new Date().toISOString().slice(0, 10), done: false}); what.value = ''; save(); draw(); what.focus(); }
    what.addEventListener('keydown', function(e){ if (e.key === 'Enter') addIt(); });
    root.appendChild(h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, h.el('div', {class: 'f w'}, h.el('div', {class: 'inp'}, what)), h.el('div', {class: 'f'}, h.el('div', {class: 'inp'}, cls)), h.el('div', {class: 'f'}, h.el('div', {class: 'inp'}, due))), btns(h, btn(h, 'Add', addIt), btn(h, 'Clear done', function(){ items = items.filter(function(x){ return !x.done; }); save(); draw(); }, true))));
    root.appendChild(h.el('div', {class: 'box'}, list));
    draw();
  }});

/* ---------- essay outline ---------- */
add({id: 'essay-outline', name: 'Essay outline maker', cat: 'study', ic: '🧱', aud: 's', kw: 'essay outline maker five paragraph essay template thesis body paragraphs conclusion structure writing',
  desc: 'Fill in your topic, thesis and main points. Get a clean five-paragraph outline with the parts each paragraph needs.', type: 'calc',
  fields: [{k: 't', t: 'text', l: 'Topic', d: 'School uniforms', wide: true}, {k: 'th', t: 'area', l: 'Thesis (your main claim)', d: 'Schools should not require uniforms because they limit self-expression, cost families money, and don\'t improve behavior.', rows: 2}, {k: 'p', t: 'area', l: 'Main points (one per line)', d: 'Limit self-expression\nCost families money\nDon\'t improve behavior', rows: 3}],
  run: function(v){ var P = lines(v.p); if (!String(v.th || '').trim() || !P.length) return [['Outline', 'Add a thesis and at least one point.']];
    var R = ['I. Introduction', '   A. Hook: a question, fact or short story about ' + (v.t || 'the topic'), '   B. Background: what the reader needs to know', '   C. Thesis: ' + String(v.th).trim()];
    P.forEach(function(p, i){ var n = ['II', 'III', 'IV', 'V', 'VI', 'VII'][i] || (i + 2); R.push('', n + '. ' + p, '   A. Topic sentence: state this point', '   B. Evidence: a fact, example or quote', '   C. Explain how the evidence proves the point', '   D. Link back to the thesis'); });
    var c = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][P.length] || (P.length + 2);
    R.push('', c + '. Conclusion', '   A. Restate the thesis in new words', '   B. Sum up: ' + P.join('; '), '   C. Final thought: why it matters');
    return [['Outline', R.join('\n'), true]]; }});

/* ---------- class rank ---------- */
add({id: 'class-rank-percentile', name: 'Class rank to percentile', cat: 'study', ic: '🏅', aud: 's', kw: 'class rank percentile top percent rank out of class size college application',
  desc: 'Turn your class rank (like 15 of 320) into a percentile and "top %" for applications.', type: 'calc',
  fields: [{k: 'r', t: 'int', l: 'Your rank', d: 15}, {k: 'n', t: 'int', l: 'Class size', d: 320}],
  run: function(v, h){ if (!(v.r >= 1) || !(v.n >= 1) || v.r > v.n) return null; var top = v.r / v.n * 100, pct = (v.n - v.r) / v.n * 100;
    return [['You are in the top', h.n(Math.ceil(top * 10) / 10, 1) + '%'], ['Percentile', h.n(pct, 1)], ['Students ahead of you', String(v.r - 1)], ['Top 10% cutoff', 'rank ' + Math.floor(v.n * .1) + ' or better']]; }});

/* ---------- absence note and permission slip ---------- */
add({id: 'school-absence-note', name: 'School absence note', cat: 'study', ic: '✉️', aud: 'a', kw: 'school absence note excuse letter parent sick note late note early dismissal template',
  desc: 'Write a short, polite note to the school for an absence, late arrival or early pick-up. Copy it or print it.', type: 'calc',
  fields: [{k: 'k', t: 'seg', l: 'Note for', d: 'abs', ch: [['abs', 'Absence'], ['late', 'Late arrival'], ['early', 'Early pick-up']]}, {k: 's', t: 'text', l: 'Student', d: 'Maya Brooks'}, {k: 'g', t: 'text', l: 'Grade or class', d: '4th grade, Mr. Diaz'},
    {k: 'd1', t: 'date', l: 'Date', d: function(){ return new Date().toISOString().slice(0, 10); }}, {k: 'd2', t: 'date', l: 'Last day (if more than one)', d: '', show: function(o){ return o.k === 'abs'; }}, {k: 'tm', t: 'time', l: 'Time', d: '13:30', show: function(o){ return o.k !== 'abs'; }},
    {k: 'r', t: 'text', l: 'Reason', d: 'a doctor\'s appointment'}, {k: 'p', t: 'text', l: 'Parent or guardian', d: 'Jordan Brooks'}, {k: 'ph', t: 'text', l: 'Phone (optional)', d: ''}],
  run: function(v){ var fd = function(x){ var d = new Date(String(x) + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}); };
    var tm = String(v.tm || '').match(/^(\d+):(\d+)/), t = tm ? ((+tm[1] % 12) || 12) + ':' + tm[2] + (+tm[1] < 12 ? ' AM' : ' PM') : '';
    var when = v.k === 'abs' ? (v.d2 && v.d2 !== v.d1 ? 'from ' + fd(v.d1) + ' to ' + fd(v.d2) : 'on ' + fd(v.d1)) : 'on ' + fd(v.d1) + (t ? ' at ' + t : '');
    var line = v.k === 'abs' ? 'Please excuse ' + v.s + ' (' + v.g + ') for being absent ' + when : v.k === 'late' ? 'Please excuse ' + v.s + ' (' + v.g + ') for arriving late ' + when : 'Please allow ' + v.s + ' (' + v.g + ') to leave school early ' + when;
    var note = fd(new Date().toISOString().slice(0, 10)) + '\n\nDear ' + (String(v.g).split(',')[1] ? String(v.g).split(',')[1].trim() : 'Teacher') + ',\n\n' + line + (v.r ? ' because of ' + String(v.r).replace(/\.$/, '') : '') + '.' + (v.k === 'abs' ? ' Please let me know about any work ' + String(v.s).split(' ')[0] + ' needs to make up.' : '') + '\n\nThank you,\n' + v.p + (v.ph ? '\n' + v.ph : '');
    return [['Note', note, true], 'Schools may ask for a doctor\'s note for longer absences. Check your school\'s rules.']; }});
})();
