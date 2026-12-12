/* Random picks and fun */
(function(){
var add = TB.add.bind(TB);
function R(n){ var a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= lim); return a[0] % n; }
function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = R(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
TB.rand = {R: R, shuffle: shuffle};
function lines(s){ return s.split(/\n|,/).map(function(x){ return x.trim(); }).filter(Boolean); }

add({id: 'random-number', name: 'Random number generator', cat: 'random', ic: '🔢', aud: 'csw', kw: 'random number generator pick a number between 1 and 100 rng',
  desc: 'Pick a random number between any two numbers, one or many, with or without repeats.', type: 'gen',
  opts: [{k: 'a', l: 'From', d: 1, t: 'int'}, {k: 'b', l: 'To', d: 100, t: 'int'}, {k: 'n', t: 'seg', l: 'How many', d: 1, ch: [[1, '1'], [3, '3'], [5, '5'], [10, '10']]}, {k: 'u', t: 'check', l: 'No repeats', d: true, show: function(o){ return +o.n > 1; }}, {k: 's', t: 'check', l: 'Sort them', d: false, show: function(o){ return +o.n > 1; }}],
  run: function(o){ var a = Math.round(TB.h.num(o.a)), b = Math.round(TB.h.num(o.b)); if (a > b) { var t = a; a = b; b = t; } var span = b - a + 1, n = +o.n; if (span > 4e9) return {err: 'Pick a smaller range.'}; if (o.u && n > span) return {err: 'There are only ' + span + ' numbers in that range.'};
    var out = []; while (out.length < n) { var x = a + R(span); if (o.u && n > 1 && out.indexOf(x) >= 0) continue; out.push(x); } if (o.s) out.sort(function(x, y){ return x - y; }); return out.join(n > 1 ? ', ' : ''); }, again: 'Pick again'});

add({id: 'coin-flip', name: 'Flip a coin', cat: 'random', ic: '🪙', aud: 'csw', kw: 'coin flip toss heads or tails',
  desc: 'Heads or tails? A fair flip with a running count.', type: 'custom',
  mount: function(root, h, st){
    var c = st.get(); c.h = c.h || 0; c.t = c.t || 0; var coin = h.el('div', {style: 'width:150px;height:150px;border-radius:50%;margin:10px auto;display:grid;place-items:center;font-size:30px;font-weight:800;background:radial-gradient(circle at 35% 30%,#ffe9a8,#e0a526 70%,#b07a12);color:#6b4a00;box-shadow:0 6px 20px rgba(0,0,0,.2);transition:transform .6s', text: '?'}), cnt = h.el('p', {class: 'note', style: 'text-align:center'});
    function show(){ cnt.textContent = 'Heads ' + c.h + ' · Tails ' + c.t; }
    var spin = 0, btn = h.el('button', {class: 'btn', type: 'button', text: 'Flip', style: 'width:100%', onclick: function(){ var r = R(2); spin += 1080 + (r ? 180 : 0) - spin % 360; coin.style.transform = 'rotateY(' + spin + 'deg)'; coin.textContent = ''; btn.disabled = true; setTimeout(function(){ coin.style.transform = 'none'; spin = 0; coin.textContent = r ? 'TAILS' : 'HEADS'; r ? c.t++ : c.h++; st.set(c); show(); btn.disabled = false; if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(20); }, 620); }});
    root.append(h.el('div', {class: 'box'}, coin, cnt, h.el('div', {class: 'btns'}, btn, h.el('button', {class: 'btn g sm', type: 'button', text: 'Reset count', onclick: function(){ c.h = c.t = 0; st.set(c); show(); }})))); show();
  }});

add({id: 'dice-roller', name: 'Dice roller', cat: 'random', ic: '🎲', aud: 'csw', kw: 'roll dice online d6 d20 d4 d8 d10 d12 rpg board game',
  desc: 'Roll any number of dice: regular d6 or d4, d8, d10, d12, d20 and d100 for tabletop games.', type: 'gen',
  opts: [{k: 'n', t: 'seg', l: 'How many', d: 2, ch: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']]}, {k: 's', t: 'seg', l: 'Sides', d: 6, ch: [[4, 'd4'], [6, 'd6'], [8, 'd8'], [10, 'd10'], [12, 'd12'], [20, 'd20'], [100, 'd100']]}, {k: 'm', l: 'Add (+/-)', d: 0, t: 'int'}],
  run: function(o, h){ var F = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'], r = []; for (var i = 0; i < o.n; i++) r.push(1 + R(+o.s)); var m = Math.round(h.num(o.m)), sum = r.reduce(function(a, b){ return a + b; }, 0) + m;
    var node = h.el('div', {style: 'text-align:center'}, h.el('div', {style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:8px 0'}, r.map(function(x){ return h.el('div', {style: 'min-width:64px;height:64px;border-radius:14px;display:grid;place-items:center;font-size:' + (+o.s === 6 ? '54px' : '28px') + ';font-weight:800;background:var(--card2);border:1px solid var(--line)', text: +o.s === 6 ? F[x - 1] : String(x)}); })),
      h.el('div', {class: 'big-out', text: 'Total ' + sum + (m ? ' (' + (m > 0 ? '+' : '') + m + ')' : '')}));
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(15); return {node: node, text: r.join(', ') + ' = ' + sum}; }, again: 'Roll'});

add({id: 'spin-the-wheel', name: 'Spin the wheel', cat: 'random', ic: '🎡', aud: 'csw', kw: 'spin the wheel random picker wheel of names decision maker classroom',
  desc: 'Type your choices and spin a colorful wheel to pick one. Great for classrooms, games and decisions.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), ta = h.el('textarea', {class: 'ta', rows: 5, 'aria-label': 'Choices, one per line'}); ta.value = s.t || 'Pizza\nTacos\nSushi\nBurgers\nPasta\nSalad';
    var cv = h.el('canvas', {width: 640, height: 640, style: 'width:min(100%,340px);display:block;margin:0 auto', 'aria-label': 'Wheel'}), res = h.el('div', {class: 'big-out', style: 'text-align:center;min-height:1.4em', 'aria-live': 'polite'}), rm = h.el('input', {type: 'checkbox'});
    var ang = 0, busy = false, COL = ['#ff6a3d', '#ffb648', '#5bbf7a', '#3fa7d6', '#7b5be4', '#e45b9c', '#2fb5a8', '#f28c28'];
    function items(){ return lines(ta.value).slice(0, 60); }
    function draw(){ var it = items(), x = cv.getContext('2d'), n = it.length || 1, R0 = 300; x.clearRect(0, 0, 640, 640); x.save(); x.translate(320, 320);
      for (var i = 0; i < n; i++) { var a0 = ang + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R0, a0, a1); x.fillStyle = COL[i % COL.length] + (n % COL.length === 1 && i === n - 1 && n > 1 ? '' : ''); if (n > 1 && i === n - 1 && i % COL.length === 0) x.fillStyle = COL[3]; x.fill();
        x.save(); x.rotate(a0 + Math.PI / n); x.fillStyle = '#fff'; x.font = '700 ' + Math.max(14, Math.min(30, 260 / n + 10)) + 'px system-ui,sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; var t = it[i] || 'Add choices'; if (t.length > 18) t = t.slice(0, 17) + '…'; x.fillText(t, R0 - 18, 0); x.restore(); }
      x.restore(); x.beginPath(); x.arc(320, 320, 36, 0, 7); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.moveTo(598, 320); x.lineTo(640, 296); x.lineTo(640, 344); x.closePath(); x.fillStyle = '#1d1a16'; x.fill(); }
    function spin(){ var it = items(); if (busy || it.length < 2) { if (it.length < 2) h.toast('Add at least two choices'); return; } busy = true; res.textContent = ''; var start = ang, total = 2 * Math.PI * (5 + R(3)) + R(3600) / 3600 * 2 * Math.PI, t0 = performance.now(), D = 4200;
      (function step(t){ var p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 3); ang = start + total * e; draw(); if (p < 1) return requestAnimationFrame(step);
        busy = false; var n = it.length, a = ((-ang) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), i = Math.floor(a / (2 * Math.PI / n)) % n; res.textContent = '🎉 ' + it[i]; if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate([30, 40, 30]);
        if (rm.checked) setTimeout(function(){ var l = items(); l.splice(i, 1); ta.value = l.join('\n'); st.set({t: ta.value}); draw(); }, 1200); })(t0); }
    cv.addEventListener('click', spin); ta.addEventListener('input', function(){ st.set({t: ta.value}); draw(); });
    root.append(h.el('div', {class: 'box'}, cv, res, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Spin', style: 'flex:1', onclick: spin}))),
      h.el('div', {class: 'box'}, h.el('div', {class: 'lab', style: 'margin-bottom:6px', text: 'Choices (one per line)'}), ta, h.el('label', {class: 'tog', style: 'margin-top:10px'}, rm, h.el('span', {text: 'Remove the winner after each spin'})), h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g sm', type: 'button', text: 'Shuffle order', onclick: function(){ ta.value = shuffle(items()).join('\n'); st.set({t: ta.value}); draw(); }}))));
    draw();
  }});

add({id: 'random-name-picker', name: 'Random name picker', cat: 'random', ic: '🙋', aud: 'csw', kw: 'random name picker draw names from a hat classroom student picker who goes first',
  desc: 'Paste a list of names and draw one (or a few) at random, fairly. Perfect for classrooms, teams and turn order.', type: 'gen',
  opts: [{k: 'l', t: 'area', l: 'Names (one per line or commas)', d: 'Ava\nNoah\nMia\nLiam\nZoe\nEthan', rows: 5, wide: true}, {k: 'n', t: 'seg', l: 'How many to pick', d: 1, ch: [[1, '1'], [2, '2'], [3, '3'], [5, '5']]}],
  run: function(o){ var l = lines(o.l); if (!l.length) return {err: 'Add some names first.'}; return shuffle(l).slice(0, Math.min(+o.n, l.length)).join(', '); }, again: 'Pick again'});

add({id: 'team-generator', name: 'Random team generator', cat: 'random', ic: '👥', aud: 'csw', kw: 'random team generator group maker split class into groups pairs',
  desc: 'Split a list of names into fair random teams or groups, by number of teams or people per team.', type: 'gen',
  opts: [{k: 'l', t: 'area', l: 'Names (one per line or commas)', d: 'Ava\nNoah\nMia\nLiam\nZoe\nEthan\nOlivia\nLucas\nEmma\nJack', rows: 6, wide: true}, {k: 'by', t: 'seg', l: 'Split by', d: 't', ch: [['t', 'Number of teams'], ['p', 'People per team']]}, {k: 'n', t: 'int', l: 'How many', d: 2, min: 1}],
  run: function(o, h){ var l = shuffle(lines(o.l)), n = Math.max(1, Math.round(h.num(o.n))); if (!l.length) return {err: 'Add some names first.'}; var k = o.by === 't' ? Math.min(n, l.length) : Math.ceil(l.length / n), g = []; for (var i = 0; i < k; i++) g.push([]); l.forEach(function(x, i){ g[i % k].push(x); });
    return {node: h.el('div', {class: 'res'}, g.map(function(t, i){ return h.el('div', {class: 'stat'}, h.el('small', {text: 'Team ' + (i + 1) + ' (' + t.length + ')'}), h.el('b', {style: 'font-size:16px;line-height:1.5', text: t.join(', ')})); })), text: g.map(function(t, i){ return 'Team ' + (i + 1) + ': ' + t.join(', '); }).join('\n')}; }, again: 'Shuffle again'});

add({id: 'yes-or-no', name: 'Yes or no', cat: 'random', ic: '🤔', aud: 'a', kw: 'yes or no wheel decision maker random answer magic 8 ball',
  desc: 'Can\'t decide? Ask a question and get a random yes, no or maybe.', type: 'gen',
  opts: [{k: 'm', t: 'seg', l: 'Answers', d: 'yn', ch: [['yn', 'Yes or no'], ['ynm', 'Yes, no or maybe']]}],
  run: function(o){ var a = o.m === 'yn' ? ['Yes 👍', 'No 👎'] : ['Yes 👍', 'No 👎', 'Maybe 🤷']; return a[R(a.length)]; }, again: 'Ask again', noCopy: true});

add({id: 'shuffle-list', name: 'Shuffle a list', cat: 'random', ic: '🔀', aud: 'csw', kw: 'randomize list order shuffle lines random order presentation order',
  desc: 'Put any list in a random order: presentation order, turn order, seating and more.', type: 'text', sample: 'Ava\nNoah\nMia\nLiam\nZoe',
  opts: [{k: 'num', t: 'check', l: 'Number the result', d: true}],
  run: function(s, o){ var l = s.split('\n').filter(function(x){ return x.trim(); }); return shuffle(l).map(function(x, i){ return o.num ? (i + 1) + '. ' + x : x; }).join('\n'); }});

add({id: 'random-letter', name: 'Random letter and word', cat: 'random', ic: '🔤', aud: 'cs', kw: 'random letter generator alphabet random word game scattergories',
  desc: 'Get a random letter (for word games) or a random everyday word (for drawing and writing prompts).', type: 'gen',
  opts: [{k: 'm', t: 'seg', d: 'l', ch: [['l', 'Letter'], ['w', 'Word']]}, {k: 'x', t: 'check', l: 'Skip hard letters (Q X Z…)', d: true, show: function(o){ return o.m === 'l'; }}],
  run: function(o){ if (o.m === 'l') { var a = o.x ? 'ABCDEFGHIJKLMNOPRSTW' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; return a[R(a.length)]; } var W = 'apple balloon bicycle bridge butterfly cactus camera candle castle cloud compass cookie crown dinosaur dragon drum elephant feather fire fish flower forest garden ghost giraffe guitar hammer helicopter island jellyfish kite ladder lamp lighthouse lion map mermaid moon mountain mushroom octopus owl panda parrot penguin piano pirate pizza planet rainbow robot rocket sandwich shark ship snail snowman spider star submarine sun sunflower teapot tiger train treasure tree turtle umbrella unicorn volcano waterfall whale window wizard'.split(' '); return W[R(W.length)]; }, again: 'Another'});
})();
