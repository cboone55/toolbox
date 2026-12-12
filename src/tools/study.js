/* Study and school tools */
(function(){
var add = TB.add.bind(TB);
/* editable rows helper for GPA and weighted grades */
function rows(root, h, st, cfg){
  var data = st.get().rows || cfg.start, list = h.el('div', {class: 'list'}), res = h.el('div', {class: 'box', 'aria-live': 'polite'});
  function draw(){
    list.replaceChildren();
    data.forEach(function(r, i){
      var line = h.el('div', {class: 'li', style: 'flex-wrap:wrap;gap:8px'});
      cfg.cols.forEach(function(c){
        var ctl;
        if (c.ch) { ctl = h.el('select', {'aria-label': c.l + ' ' + (i + 1)}); c.ch.forEach(function(o){ var v = Array.isArray(o) ? o[0] : o; ctl.appendChild(h.el('option', {value: v, text: Array.isArray(o) ? o[1] : o, selected: String(v) === String(r[c.k])})); }); ctl.addEventListener('change', function(){ r[c.k] = ctl.value; calc(); }); }
        else { ctl = h.el('input', {type: 'text', inputmode: c.t === 'text' ? 'text' : 'decimal', value: r[c.k] == null ? '' : r[c.k], placeholder: c.l, 'aria-label': c.l + ' ' + (i + 1)}); ctl.addEventListener('input', function(){ r[c.k] = ctl.value; calc(); }); }
        line.appendChild(h.el('div', {class: 'inp', style: 'flex:' + (c.w || 1) + ' 1 ' + (c.min || 70) + 'px;min-height:44px'}, ctl));
      });
      line.appendChild(h.el('button', {type: 'button', class: 'btn g sm', 'aria-label': 'Remove row ' + (i + 1), text: '✕', onclick: function(){ data.splice(i, 1); draw(); calc(); }}));
      list.appendChild(line);
    });
  }
  function calc(){ st.set({rows: data}); res.replaceChildren(h.stats(cfg.run(data, h))); }
  root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'lab', style: 'margin-bottom:8px', text: cfg.title}), list, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g', type: 'button', text: '+ Add ' + cfg.one, onclick: function(){ data.push(JSON.parse(JSON.stringify(cfg.blank))); draw(); calc(); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Start over', onclick: function(){ data = JSON.parse(JSON.stringify(cfg.start)); draw(); calc(); }}))), res);
  draw(); calc();
}
var LET = [['4.0', 'A / A+'], ['3.7', 'A−'], ['3.3', 'B+'], ['3.0', 'B'], ['2.7', 'B−'], ['2.3', 'C+'], ['2.0', 'C'], ['1.7', 'C−'], ['1.3', 'D+'], ['1.0', 'D'], ['0.7', 'D−'], ['0', 'F']];
add({id: 'gpa-calculator', name: 'GPA calculator', cat: 'study', ic: '🎓', aud: 's', kw: 'gpa calculator college high school weighted unweighted credits semester cumulative',
  desc: 'Add your classes, grades and credits to get your GPA, weighted or unweighted. Saved on your device for next time.', type: 'custom',
  mount: function(root, h, st){
    rows(root, h, st, {title: 'Your classes', one: 'class', cols: [{k: 'n', l: 'Class (optional)', t: 'text', w: 3, min: 110}, {k: 'g', l: 'Grade', ch: LET, w: 2, min: 90}, {k: 'c', l: 'Credits', w: 1, min: 64}, {k: 'x', l: 'Level', ch: [['0', 'Regular'], ['0.5', 'Honors +0.5'], ['1', 'AP / IB +1']], w: 2, min: 100}],
      start: [{n: 'English', g: '4.0', c: 3, x: '0'}, {n: 'Math', g: '3.3', c: 4, x: '0'}, {n: 'Biology', g: '3.7', c: 4, x: '0'}, {n: 'History', g: '3.0', c: 3, x: '0'}], blank: {n: '', g: '4.0', c: 3, x: '0'},
      run: function(d, h){ var cr = 0, pts = 0, w = 0; d.forEach(function(r){ var c = h.num(r.c); if (!(c > 0)) return; cr += c; pts += c * +r.g; w += c * (+r.g + (+r.g > 0 ? +r.x : 0)); });
        if (!cr) return [['GPA', '—']]; return [['GPA (unweighted)', (pts / cr).toFixed(2)], ['Weighted GPA', (w / cr).toFixed(2), false], ['Credits', h.n(cr, 1), false], 'Uses the common 4.0 scale. Schools differ, so check yours for exact rules.']; }});
  }});

add({id: 'final-grade-calculator', name: 'Final exam grade calculator', cat: 'study', ic: '📝', aud: 's', kw: 'what do i need on my final exam grade needed calculator',
  desc: 'What score do you need on the final to get the grade you want? Find out in seconds.', type: 'calc',
  fields: [{k: 'cur', l: 'Your grade now', d: 84, u: '%'}, {k: 'want', l: 'Grade you want', d: 90, u: '%'}, {k: 'w', l: 'The final is worth', d: 25, u: '% of the grade'}],
  run: function(v, h){ if (!(v.w > 0 && v.w <= 100)) return [['You need', 'Enter how much the final is worth']]; var need = (v.want - v.cur * (1 - v.w / 100)) / (v.w / 100);
    return [['You need on the final', h.n(need, 1) + '%'], need > 100 ? 'That is above 100%, so this grade may be out of reach unless there is extra credit.' : need <= 0 ? 'You already have it, even with a 0 on the final.' : 'You can do this.', ['If you get 100%', h.n(v.cur * (1 - v.w / 100) + v.w, 1) + '%', false], ['If you get 70%', h.n(v.cur * (1 - v.w / 100) + .7 * v.w, 1) + '%', false]]; }});

function letter(p){ return p >= 97 ? 'A+' : p >= 93 ? 'A' : p >= 90 ? 'A−' : p >= 87 ? 'B+' : p >= 83 ? 'B' : p >= 80 ? 'B−' : p >= 77 ? 'C+' : p >= 73 ? 'C' : p >= 70 ? 'C−' : p >= 67 ? 'D+' : p >= 63 ? 'D' : p >= 60 ? 'D−' : 'F'; }
add({id: 'grade-calculator', name: 'Weighted grade calculator', cat: 'study', ic: '🧮', aud: 's', kw: 'weighted grade calculator class grade categories homework tests percent',
  desc: 'Work out your class grade from categories like homework, quizzes and tests, each with its own weight.', type: 'custom',
  mount: function(root, h, st){
    rows(root, h, st, {title: 'Categories', one: 'category', cols: [{k: 'n', l: 'Category', t: 'text', w: 3, min: 110}, {k: 's', l: 'Score %', w: 1, min: 72}, {k: 'w', l: 'Weight %', w: 1, min: 72}],
      start: [{n: 'Homework', s: 95, w: 20}, {n: 'Quizzes', s: 85, w: 20}, {n: 'Tests', s: 82, w: 40}, {n: 'Project', s: 90, w: 20}], blank: {n: '', s: '', w: ''},
      run: function(d, h){ var tw = 0, t = 0; d.forEach(function(r){ var s = h.num(r.s), w = h.num(r.w); if (isFinite(s) && w > 0) { tw += w; t += s * w; } }); if (!tw) return [['Grade', '—']]; var g = t / tw;
        return [['Your grade', h.n(g, 2) + '% · ' + letter(g)], ['Weights entered', h.n(tw, 1) + '%', false], tw !== 100 ? 'Your weights add to ' + h.n(tw, 1) + '%, so this is your grade on what is graded so far.' : null]; }});
  }});

add({id: 'test-score-calculator', name: 'Test score to percent', cat: 'study', ic: '💯', aud: 's', kw: 'test score percentage grade points out of quiz score letter grade teacher',
  desc: 'Turn points (like 42 out of 50) into a percent and letter grade. Teachers: see a whole grading scale.', type: 'calc',
  fields: [{k: 'g', l: 'Points earned', d: 42}, {k: 't', l: 'Points possible', d: 50}],
  run: function(v, h){ if (!(v.t > 0)) return null; var p = v.g / v.t * 100, tbl = []; for (var w = 0; w <= Math.min(v.t, 20); w++) tbl.push([String(v.t - w), h.n((v.t - w) / v.t * 100, 1) + '%', letter((v.t - w) / v.t * 100)]);
    return [['Score', h.n(p, 2) + '% · ' + letter(p)], ['Missed', h.n(v.t - v.g, 2) + ' points', false], {table: {head: ['Points', 'Percent', 'Grade'], rows: tbl}}]; }});

/* Citations: APA 7, MLA 9, Chicago (notes-bibliography style bibliography entries) */
function names(s){ return String(s || '').split(/\s*(?:;|\n|\band\b)\s*/).map(function(x){ return x.trim(); }).filter(Boolean).map(function(n){ var p = n.indexOf(',') > 0 ? [n.split(',')[1].trim(), n.split(',')[0].trim()] : [n.split(/\s+/).slice(0, -1).join(' '), n.split(/\s+/).slice(-1)[0]]; return {f: p[0], l: p[1]}; }); }
function ini(f){ return f.split(/[\s-]+/).filter(Boolean).map(function(x){ return x[0].toUpperCase() + '.'; }).join(' '); }
function apaN(a){ if (!a.length) return ''; var L = a.map(function(x){ return x.f ? x.l + ', ' + ini(x.f) : x.l; }); if (L.length === 1) return L[0]; if (L.length <= 20) return L.slice(0, -1).join(', ') + ', & ' + L[L.length - 1]; return L.slice(0, 19).join(', ') + ', . . . ' + L[L.length - 1]; }
function mlaN(a){ if (!a.length) return ''; var first = a[0].f ? a[0].l + ', ' + a[0].f : a[0].l; if (a.length === 1) return first; if (a.length === 2) return first + ', and ' + (a[1].f ? a[1].f + ' ' : '') + a[1].l; return first + ', et al'; }
function chiN(a){ if (!a.length) return ''; var first = a[0].f ? a[0].l + ', ' + a[0].f : a[0].l; if (a.length === 1) return first; var rest = a.slice(1).map(function(x){ return (x.f ? x.f + ' ' : '') + x.l; }); if (a.length > 10) return [first].concat(rest.slice(0, 6)).join(', ') + ', et al'; return [first].concat(rest.slice(0, -1)).join(', ') + ', and ' + rest[rest.length - 1]; }
var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], MSH = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
function dt(s){ var m = String(s || '').match(/^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?/); return m ? {y: m[1], m: m[2] ? +m[2] - 1 : null, d: m[3] ? +m[3] : null} : null; }
function sentenceTitle(t){ return t ? t.charAt(0).toUpperCase() + t.slice(1).replace(/(:\s*)(\w)/, function(a, b, c){ return b + c.toUpperCase(); }) : ''; }
var SMALLW = /^(a|an|and|as|at|but|by|for|if|in|nor|of|on|or|per|so|the|to|up|via|vs|yet|with|from|into|over)$/i;
function headline(s){ return s.replace(/[^\s\-]+/g, function(w, i, all){ var first = i === 0 || /[:.!?]\s*$/.test(all.slice(0, i)), last = i + w.length >= all.trimEnd().length; if (/[A-Z].*[A-Z]|\d/.test(w.slice(1))) return w; if (!first && !last && SMALLW.test(w)) return w.toLowerCase(); return w.charAt(0).toUpperCase() + w.slice(1); }); }
function cite(o0, style){
  var o = {}; for (var k in o0) o[k] = String(o0[k] == null ? '' : o0[k]).replace(/[&<>"]/g, function(c){ return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; });
  var A = names(o.a), d = dt(o.d), acc = dt(o.acc), t = (o.t || '').trim(); if (style !== 'apa') t = headline(t); var site = (o.s || '').trim(), url = (o.u || '').trim(), pub = (o.p || '').trim(), end = function(x){ return x && !/[.?!]$/.test(x) ? x + '.' : x; };
  if (style === 'apa') {
    var who = apaN(A) || (o.k === 'web' ? site : '') || t, date = d ? '(' + d.y + (d.m != null && o.k !== 'book' ? ', ' + MON[d.m] + (d.d ? ' ' + d.d : '') : '') + ')' : '(n.d.)';
    var title = sentenceTitle(t), it = function(x){ return '<i>' + x + '</i>'; };
    if (o.k === 'book') return end(who) + ' ' + date + '. ' + it(end(title)) + (pub ? ' ' + end(pub) : '') + (url ? ' ' + url : '');
    if (o.k === 'article') return end(who) + ' ' + date + '. ' + end(title) + ' ' + it(o.j || '') + (o.v ? ', ' + it(o.v) : '') + (o.n ? '(' + o.n + ')' : '') + (o.pg ? ', ' + o.pg : '') + '.' + (url ? ' ' + url : '');
    if (o.k === 'video') return end(who) + ' ' + date + '. ' + it(title) + ' [Video]. ' + (site || 'YouTube') + '.' + (url ? ' ' + url : '');
    return end(who) + ' ' + date + '. ' + it(end(title)) + (site && site !== who ? ' ' + end(site) : '') + (url ? ' ' + url : '');
  }
  if (style === 'mla') {
    var who2 = mlaN(A), dm = d ? (d.d ? d.d + ' ' : '') + (d.m != null ? MSH[d.m] + ' ' : '') + d.y : '', q = function(x){ return '“' + end(x).replace(/\.$/, '.') + '”'; }, it2 = function(x){ return '<i>' + x + '</i>'; }, u = url.replace(/^https?:\/\//, '');
    var accs = acc ? ' Accessed ' + (acc.d ? acc.d + ' ' : '') + (acc.m != null ? MSH[acc.m] + ' ' : '') + acc.y + '.' : '';
    if (o.k === 'book') return (who2 ? end(who2) + ' ' : '') + it2(end(t)) + ' ' + [pub, dm].filter(Boolean).join(', ') + '.';
    if (o.k === 'article') return (who2 ? end(who2) + ' ' : '') + q(t) + ' ' + it2(o.j || '') + (o.v ? ', vol. ' + o.v : '') + (o.n ? ', no. ' + o.n : '') + (dm ? ', ' + dm : '') + (o.pg ? ', pp. ' + o.pg : '') + '.' + (u ? ' ' + u + '.' : '');
    if (o.k === 'video') return (who2 ? end(who2) + ' ' : '') + q(t) + ' ' + it2(site || 'YouTube') + (dm ? ', ' + dm : '') + (u ? ', ' + u : '') + '.';
    return (who2 ? end(who2) + ' ' : '') + q(t) + ' ' + (site ? it2(site) + ', ' : '') + (dm ? dm + ', ' : '') + (u || '') + '.' + accs;
  }
  var who3 = chiN(A), dc = d ? (d.m != null ? MON[d.m] + ' ' + (d.d ? d.d + ', ' : '') : '') + d.y : '';
  if (o.k === 'book') return (who3 ? end(who3) + ' ' : '') + '<i>' + end(t) + '</i> ' + [pub, d ? d.y : ''].filter(Boolean).join(', ') + '.';
  if (o.k === 'article') return (who3 ? end(who3) + ' ' : '') + '“' + end(t) + '” <i>' + (o.j || '') + '</i>' + (o.v ? ' ' + o.v : '') + (o.n ? ', no. ' + o.n : '') + (d ? ' (' + dc + ')' : '') + (o.pg ? ': ' + o.pg : '') + '.' + (url ? ' ' + url + '.' : '');
  var accc = !d && acc ? ' Accessed ' + MON[acc.m || 0] + ' ' + (acc.d ? acc.d + ', ' : '') + acc.y + '.' : '';
  return (who3 ? end(who3) + ' ' : '') + '“' + end(t) + '” ' + (site ? (o.k === 'video' ? site : site) + (dc ? ', ' : '. ') : '') + (dc ? dc + '. ' : '') + accc + (url ? (accc ? ' ' : '') + url + '.' : '');
}
TB.cite = cite;
add({id: 'citation-generator', name: 'Citation generator (APA, MLA, Chicago)', cat: 'study', ic: '📚', aud: 's', kw: 'citation generator apa 7 mla 9 chicago bibliography works cited reference cite website book article',
  desc: 'Make APA, MLA or Chicago citations for websites, books, articles and videos, and keep a sorted list you can copy.', type: 'custom',
  about: 'Check citations against your teacher\'s or school\'s guide; small rules (like how many authors to list) vary.',
  mount: function(root, h, st){
    var saved = st.get(), list = saved.list || [], style = saved.st || 'apa';
    var today = new Date().toISOString().slice(0, 10);
    var o = {k: 'web', a: '', t: '', s: '', d: '', u: '', acc: today, p: '', j: '', v: '', n: '', pg: ''};
    var fields = [{k: 'k', t: 'seg', l: 'Citing a', ch: [['web', 'Website'], ['book', 'Book'], ['article', 'Journal article'], ['video', 'Video']]},
      {k: 'a', t: 'text', l: 'Authors (separate with ;)', ph: 'Jane Smith; Lee, Ana', wide: true}, {k: 't', t: 'text', l: 'Title', wide: true},
      {k: 's', t: 'text', l: 'Website or channel name', show: function(o){ return o.k === 'web' || o.k === 'video'; }}, {k: 'j', t: 'text', l: 'Journal', show: function(o){ return o.k === 'article'; }},
      {k: 'v', t: 'text', l: 'Volume', show: function(o){ return o.k === 'article'; }}, {k: 'n', t: 'text', l: 'Issue', show: function(o){ return o.k === 'article'; }}, {k: 'pg', t: 'text', l: 'Pages', ph: '12-34', show: function(o){ return o.k === 'article'; }},
      {k: 'p', t: 'text', l: 'Publisher', show: function(o){ return o.k === 'book'; }}, {k: 'd', t: 'text', l: 'Date published', ph: '2024-05-17 or 2024'}, {k: 'u', t: 'url', l: 'Link (URL or DOI)', wide: true, show: function(o){ return o.k !== 'book'; }}, {k: 'acc', t: 'date', l: 'Date you read it', show: function(o){ return o.k === 'web'; }}];
    var styleSeg = h.form([{k: 'st', t: 'seg', l: 'Style', ch: [['apa', 'APA 7'], ['mla', 'MLA 9'], ['chi', 'Chicago']]}], {st: style}, function(){}, null);
    var prev = h.el('div', {class: 'box', style: 'margin:0;font-size:17px;line-height:1.6;padding-left:2em;text-indent:-2em'}), listBox = h.el('div', {class: 'list'});
    function plain(html){ var d = document.createElement('div'); d.innerHTML = html; return d.textContent; }
    function rich(html){ return html; }
    function cp(html){ var plainT = plain(html); if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) { navigator.clipboard.write([new ClipboardItem({'text/html': new Blob([html], {type: 'text/html'}), 'text/plain': new Blob([plainT], {type: 'text/plain'})})]).then(function(){ h.toast('Copied with italics ✓'); }, function(){ h.copy(plainT); }); } else h.copy(plainT); }
    function draw(){ prev.innerHTML = o.t ? cite(o, style) : '<span style="color:var(--dim)">Fill in the title to see your citation.</span>';
      listBox.replaceChildren(); var sorted = list.slice().sort(function(a, b){ return plain(cite(a, style)).localeCompare(plain(cite(b, style))); });
      sorted.forEach(function(x){ var html = cite(x, style); listBox.appendChild(h.el('div', {class: 'li', style: 'align-items:flex-start'}, h.el('div', {class: 't', html: html, style: 'padding-left:1.5em;text-indent:-1.5em'}), h.el('button', {class: 'btn g sm', type: 'button', text: '✕', 'aria-label': 'Remove', onclick: function(){ list.splice(list.indexOf(x), 1); save(); draw(); }}))); });
      allB.classList.toggle('hide', !list.length);
    }
    function save(){ st.set({list: list, st: style}); }
    styleSeg.querySelectorAll('button').forEach(function(b, i){ b.addEventListener('click', function(){ style = ['apa', 'mla', 'chi'][i]; save(); draw(); }); });
    var allB = h.el('button', {class: 'btn', type: 'button', text: 'Copy whole list', onclick: function(){ var sorted = list.map(function(x){ return cite(x, style); }).sort(function(a, b){ return plain(a).localeCompare(plain(b)); }); cp(sorted.map(function(x){ return '<p style="padding-left:2em;text-indent:-2em">' + x + '</p>'; }).join('')); }});
    root.append(h.el('div', {class: 'box'}, styleSeg), h.el('div', {class: 'box'}, h.form(fields, o, draw, null)), h.el('div', {class: 'lab', style: 'margin:6px 0', text: 'Your citation'}), prev,
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy', onclick: function(){ if (o.t) cp(cite(o, style)); }}), h.el('button', {class: 'btn g', type: 'button', text: '+ Add to my list', onclick: function(){ if (!o.t) return h.toast('Add a title first'); list.push(JSON.parse(JSON.stringify(o))); save(); draw(); h.toast('Added'); }})),
      h.el('h2', {text: 'My list (sorted A to Z)'}), listBox, h.el('div', {class: 'btns'}, allB));
    draw();
  }});

add({id: 'pomodoro-timer', name: 'Pomodoro study timer', cat: 'study', ic: '🍅', aud: 'sw', kw: 'pomodoro timer study focus 25 minutes break productivity',
  desc: 'Focus for 25 minutes, rest for 5, repeat. A calm timer with a soft chime and a count of sessions done.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'f', d: 25}, {k: 's', d: 5}, {k: 'l', d: 15}], st.get()), mode = 'f', left = o.f * 60, end = 0, timer = null, done = +(st.get().done || 0);
    var big = h.el('div', {class: 'big-out', style: 'font-size:72px;font-variant-numeric:tabular-nums'}), lab = h.el('p', {style: 'text-align:center;font-weight:700;margin:0;color:var(--soft)'}), cnt = h.el('p', {class: 'note', style: 'text-align:center'});
    function show(){ var s = Math.max(0, Math.ceil(left)); big.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); lab.textContent = {f: 'Focus', s: 'Short break', l: 'Long break'}[mode]; cnt.textContent = done + ' focus session' + (done === 1 ? '' : 's') + ' done today'; document.title = big.textContent + ' · ' + lab.textContent; }
    function chime(){ try { var A = new (window.AudioContext || window.webkitAudioContext)(); [660, 880, 990].forEach(function(f, i){ var os = A.createOscillator(), g = A.createGain(); os.frequency.value = f; g.gain.setValueAtTime(.0001, A.currentTime + i * .25); g.gain.exponentialRampToValueAtTime(.3, A.currentTime + i * .25 + .02); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + i * .25 + 1.2); os.connect(g).connect(A.destination); os.start(A.currentTime + i * .25); os.stop(A.currentTime + i * .25 + 1.3); }); } catch(e){} if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
    function tick(){ left = (end - Date.now()) / 1000; if (left <= 0) { clearInterval(timer); timer = null; chime(); if (mode === 'f') { done++; var dd = st.get(); dd.done = done; st.set(dd); mode = done % 4 === 0 ? 'l' : 's'; } else mode = 'f'; left = o[mode] * 60; btn.textContent = '▶ Start ' + {f: 'focus', s: 'break', l: 'long break'}[mode]; } show(); }
    var btn = h.el('button', {class: 'btn', type: 'button', text: '▶ Start', onclick: function(){ if (timer) { clearInterval(timer); timer = null; btn.textContent = '▶ Resume'; return; } end = Date.now() + left * 1000; timer = setInterval(tick, 250); btn.textContent = '❚❚ Pause'; }});
    var reset = h.el('button', {class: 'btn g', type: 'button', text: 'Reset', onclick: function(){ clearInterval(timer); timer = null; mode = 'f'; left = o.f * 60; btn.textContent = '▶ Start'; show(); }});
    var f = h.form([{k: 'f', t: 'seg', l: 'Focus', ch: [[15, '15'], [25, '25'], [45, '45'], [50, '50']]}, {k: 's', t: 'seg', l: 'Break', ch: [[5, '5'], [10, '10']]}], o, function(){ if (!timer) { left = o[mode] * 60; show(); } }, st);
    root.append(h.el('div', {class: 'box'}, lab, big, cnt, h.el('div', {class: 'btns'}, btn, reset)), h.el('div', {class: 'box'}, f), h.el('p', {class: 'note', text: 'Every 4th break is a 15-minute long break. Keep this tab open; the timer keeps time even if your phone dims.'}));
    show();
  }});

add({id: 'flashcards', name: 'Flashcard maker', cat: 'study', ic: '🃏', aud: 's', kw: 'flashcards online study cards quiz yourself vocabulary terms definitions spaced',
  desc: 'Type terms and answers, then flip through them, shuffle, and keep the ones you missed coming back.', type: 'custom',
  mount: function(root, h, st){
    var saved = st.get(), ta = h.el('textarea', {class: 'ta', rows: 8, 'aria-label': 'Cards', placeholder: 'One card per line: term - answer'});
    ta.value = saved.t || 'Photosynthesis - How plants turn light into food\nMitochondria - The cell\'s power plant\nOsmosis - Water moving through a membrane\nDNA - Molecule that carries genetic code';
    var deck = [], i = 0, flip = false, known = 0;
    var card = h.el('button', {type: 'button', style: 'width:100%;min-height:220px;border:0;border-radius:20px;background:var(--card);box-shadow:var(--sh),inset 0 0 0 1px var(--line);font-size:24px;font-weight:700;padding:24px;cursor:pointer;color:var(--ink)'}), pos = h.el('p', {class: 'note', style: 'text-align:center'});
    function parse(){ return ta.value.split('\n').map(function(l){ var m = l.split(/\s+[-–—:=|]\s+|\t/); return m.length > 1 ? [m[0].trim(), m.slice(1).join(' - ').trim()] : null; }).filter(Boolean); }
    function start(sh){ deck = parse(); if (sh) for (var k = deck.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), t = deck[k]; deck[k] = deck[j]; deck[j] = t; } i = 0; flip = false; known = 0; st.set({t: ta.value}); show(); study.classList.remove('hide'); }
    function show(){ if (!deck.length) { card.textContent = 'Add some cards above'; pos.textContent = ''; return; } if (i >= deck.length) { card.textContent = '🎉 Done! You knew ' + known + ' of them.'; pos.textContent = 'Tap Shuffle to go again.'; return; } card.textContent = deck[i][flip ? 1 : 0]; card.style.background = flip ? 'color-mix(in srgb,var(--acc) 10%,var(--card))' : ''; pos.textContent = 'Card ' + (i + 1) + ' of ' + deck.length + ' · tap the card to flip'; }
    card.onclick = function(){ flip = !flip; show(); };
    var study = h.el('div', {class: 'hide'}, card, pos, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g', type: 'button', text: '✗ Again', onclick: function(){ if (i < deck.length) { deck.push(deck[i]); i++; flip = false; show(); } }}), h.el('button', {class: 'btn', type: 'button', text: '✓ Got it', onclick: function(){ if (i < deck.length) { known++; i++; flip = false; show(); } }})));
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'lab', style: 'margin-bottom:8px', text: 'Your cards (term - answer, one per line)'}), ta, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Study in order', onclick: function(){ start(false); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Shuffle', onclick: function(){ start(true); }}))), study,
      h.el('p', {class: 'note', text: 'Cards you mark "Again" come back at the end. Your cards are saved in this browser only.'}));
  }});

add({id: 'typing-test', name: 'Typing speed test', cat: 'study', ic: '⌨️', aud: 'sw', kw: 'typing test wpm words per minute accuracy keyboard practice',
  desc: 'Check your typing speed in words per minute and your accuracy, in one minute or less.', type: 'custom',
  mount: function(root, h, st){
    var P = ['The best way to get better at typing is to practice a little every day and to keep your eyes on the screen instead of the keys.', 'A small boat sailed across the quiet bay as the sun went down behind the hills, painting the water gold and orange.', 'Good notes are short and clear. Write the main idea first, then add the details that help you remember why it matters.', 'Our team finished the project early, so we spent the extra time testing every page on phones, tablets and laptops.', 'Science starts with a question. You make a guess, test it with care, write down what happens, and share what you learn.'];
    var text = '', t0 = 0, timer = null, lim = 60, best = +(st.get().best || 0);
    var shown = h.el('div', {style: 'font-size:20px;line-height:1.7;padding:14px;border-radius:14px;background:var(--card2);font-family:ui-monospace,Menlo,monospace;user-select:none'}), inp = h.el('textarea', {class: 'ta mono', rows: 3, 'aria-label': 'Type here', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', placeholder: 'Start typing to begin'}), res = h.el('div');
    var clock = h.el('div', {class: 'big-out', style: 'padding:6px', text: lim + 's'});
    function newText(){ text = P[Math.floor(Math.random() * P.length)] + ' ' + P[Math.floor(Math.random() * P.length)]; inp.value = ''; inp.disabled = false; t0 = 0; clearInterval(timer); clock.textContent = lim + 's'; res.replaceChildren(); paint(); }
    function paint(){ var v = inp.value; shown.replaceChildren(); for (var k = 0; k < text.length; k++) { var c = text[k], s = h.el('span', {text: c}); if (k < v.length) s.style.color = v[k] === c ? 'var(--ok)' : 'var(--bad)', s.style.background = v[k] === c ? '' : 'color-mix(in srgb,var(--bad) 18%,transparent)'; else if (k === v.length) s.style.boxShadow = 'inset 0 -3px 0 var(--acc)'; else s.style.color = 'var(--dim)'; shown.appendChild(s); } }
    function finish(){ clearInterval(timer); inp.disabled = true; var v = inp.value, sec = Math.max(1, (Date.now() - t0) / 1000), ok = 0; for (var k = 0; k < v.length; k++) if (v[k] === text[k]) ok++; var wpm = Math.round(ok / 5 / (sec / 60)), acc = v.length ? Math.round(ok / v.length * 100) : 0; if (wpm > best) { best = wpm; st.set({best: best}); }
      res.replaceChildren(h.stats([['Speed', wpm + ' WPM'], ['Accuracy', acc + '%', false], ['Your best', best + ' WPM', false], wpm >= 40 ? 'Above 40 WPM is faster than most people.' : 'Most people type around 40 WPM. Keep practicing!'])); }
    inp.addEventListener('input', function(){ if (!t0) { t0 = Date.now(); timer = setInterval(function(){ var l = lim - Math.floor((Date.now() - t0) / 1000); clock.textContent = Math.max(0, l) + 's'; if (l <= 0) finish(); }, 200); } paint(); if (inp.value.length >= text.length) finish(); });
    root.append(h.el('div', {class: 'box'}, clock, shown, h.el('div', {style: 'height:10px'}), inp, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g', type: 'button', text: 'New text', onclick: newText}))), res);
    newText();
  }});

add({id: 'times-tables', name: 'Times tables practice', cat: 'study', ic: '✖️', aud: 's', kw: 'multiplication practice times tables quiz kids math facts',
  desc: 'Quick multiplication practice: pick the tables, answer as many as you can, and beat your streak.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 't', d: 'all'}], st.get()), a = 0, b = 0, streak = 0, best = +(st.get().best || 0), right = 0, tries = 0;
    var q = h.el('div', {class: 'big-out', style: 'font-size:48px'}), inp = h.el('input', {type: 'text', inputmode: 'numeric', 'aria-label': 'Answer', style: 'font-size:32px;text-align:center'}), fb = h.el('p', {style: 'text-align:center;font-weight:700;min-height:24px;margin:8px 0'}), sc = h.el('p', {class: 'note', style: 'text-align:center'});
    function next(){ a = o.t === 'all' ? 2 + Math.floor(Math.random() * 11) : +o.t; b = 1 + Math.floor(Math.random() * 12); if (Math.random() < .5) { var t = a; a = b; b = t; } q.textContent = a + ' × ' + b; inp.value = ''; sc.textContent = 'Streak ' + streak + ' · Best ' + best + ' · ' + right + '/' + tries + ' right'; }
    function check(){ if (!inp.value) return; tries++; if (+inp.value === a * b) { right++; streak++; if (streak > best) { best = streak; st.set({t: o.t, best: best}); } fb.textContent = '✓ Yes!'; fb.style.color = 'var(--ok)'; next(); } else { fb.textContent = '✗ ' + a + ' × ' + b + ' = ' + a * b; fb.style.color = 'var(--bad)'; streak = 0; next(); } }
    inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') check(); });
    inp.addEventListener('input', function(){ if (String(a * b).length === inp.value.length && +inp.value === a * b) check(); });
    var f = h.form([{k: 't', t: 'sel', l: 'Practice', ch: [['all', 'All tables (2 to 12)']].concat([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function(n){ return [String(n), 'The ' + n + ' times table']; }))}], o, function(){ streak = 0; next(); }, st);
    root.append(h.el('div', {class: 'box'}, f), h.el('div', {class: 'box'}, q, h.el('div', {class: 'inp'}, inp), fb, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Check', onclick: check})), sc)); next();
  }});
})();
