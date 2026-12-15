/* Everyday tools (Dec 13, 2026): lists, notes, habits, decisions, shopping math, notes to send.
   Lists and notes are saved in this browser only (localStorage), never sent anywhere. */
(function(){
var add = TB.add.bind(TB);
function lines(s){ return String(s || '').split('\n').map(function(x){ return x.trim(); }).filter(Boolean); }
function btn(h, text, fn, ghost){ return h.el('button', {class: 'btn' + (ghost ? ' g' : ''), type: 'button', text: text, onclick: fn}); }
function today(off){ var d = new Date(); d.setDate(d.getDate() + (off || 0)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

/* ---------- to-do list ---------- */
add({id: 'todo-list', name: 'To-do list', cat: 'home', ic: '☑️', aud: 'a', kw: 'to do list todo checklist tasks simple list offline no account',
  desc: 'A simple to-do list that works offline. Add, tick off, reorder by dragging the top items first. Saved on this device only.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), items = Array.isArray(sv.items) ? sv.items : [], inp = h.el('input', {type: 'text', 'aria-label': 'New task', placeholder: 'Add a task and press Enter', enterkeyhint: 'done'}), list = h.el('div', {class: 'trk'}), left = h.el('p', {class: 'note'});
    function save(){ st.set({items: items}); }
    function draw(){
      list.replaceChildren(); var n = items.filter(function(x){ return !x.d; }).length; left.textContent = items.length ? n + ' to do · ' + (items.length - n) + ' done' : 'Nothing here yet.';
      items.forEach(function(it, i){ list.appendChild(h.el('div', {class: 'trk-i' + (it.d ? ' done' : '')},
        h.el('button', {class: 'tick', type: 'button', 'aria-pressed': it.d ? 'true' : 'false', 'aria-label': 'Done: ' + it.t, onclick: function(){ it.d = !it.d; save(); draw(); }}, it.d ? '✓' : ''),
        h.el('div', null, h.el('b', {text: it.t})),
        i ? h.el('button', {class: 'x', type: 'button', 'aria-label': 'Move up: ' + it.t, text: '↑', onclick: function(){ items.splice(i - 1, 0, items.splice(i, 1)[0]); save(); draw(); }}) : null,
        h.el('button', {class: 'x', type: 'button', 'aria-label': 'Delete: ' + it.t, text: '×', onclick: function(){ items.splice(i, 1); save(); draw(); }}))); });
    }
    function addIt(){ var t = inp.value.trim(); if (!t) return inp.focus(); lines(t).forEach(function(x){ items.push({t: x, d: false}); }); inp.value = ''; save(); draw(); inp.focus(); }
    inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') addIt(); });
    root.appendChild(h.el('div', {class: 'box'}, h.el('div', {class: 'inp big'}, inp), h.el('div', {class: 'btns'}, btn(h, 'Add', addIt), btn(h, 'Clear done', function(){ items = items.filter(function(x){ return !x.d; }); save(); draw(); }, true), btn(h, 'Copy list', function(){ h.copy(items.map(function(x){ return (x.d ? '☑ ' : '☐ ') + x.t; }).join('\n')); }, true))));
    root.appendChild(h.el('div', {class: 'box'}, left, list));
    draw();
  }});

/* ---------- quick notes ---------- */
add({id: 'quick-notes', name: 'Quick notes', cat: 'text', ic: '🗒️', aud: 'a', kw: 'notes notepad quick note scratch pad offline write save text memo',
  desc: 'A notepad that saves as you type, works offline and never leaves your device. Keep several notes, copy or save any of them.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), notes = Array.isArray(sv.notes) && sv.notes.length ? sv.notes : [{t: '', at: Date.now()}], cur = Math.min(sv.cur || 0, notes.length - 1);
    var ta = h.el('textarea', {class: 'ta', rows: 12, 'aria-label': 'Note', placeholder: 'Start typing. It saves by itself.', spellcheck: 'true'}), tabs = h.el('div', {class: 'chips'}), info = h.el('p', {class: 'note'});
    function title(n){ return (n.t.trim().split('\n')[0] || 'Empty note').slice(0, 24); }
    function save(){ st.set({notes: notes, cur: cur}); }
    function draw(){ tabs.replaceChildren(); notes.forEach(function(n, i){ tabs.appendChild(h.el('button', {class: 'chip', type: 'button', 'aria-pressed': i === cur ? 'true' : 'false', text: title(n), onclick: function(){ cur = i; ta.value = notes[cur].t; save(); draw(); }})); }); tabs.appendChild(h.el('button', {class: 'chip', type: 'button', text: '+ New', onclick: function(){ notes.unshift({t: '', at: Date.now()}); cur = 0; ta.value = ''; save(); draw(); ta.focus(); }}));
      var w = notes[cur].t.trim() ? notes[cur].t.trim().split(/\s+/).length : 0; info.textContent = w + ' words · saved on this device'; }
    ta.value = notes[cur].t;
    ta.addEventListener('input', h.debounce(function(){ notes[cur].t = ta.value; notes[cur].at = Date.now(); save(); draw(); }, 250));
    root.appendChild(h.el('div', {class: 'box'}, tabs, ta, info, h.el('div', {class: 'btns'}, btn(h, 'Copy', function(){ h.copy(ta.value); }), btn(h, 'Save as file', function(){ h.save(new Blob([ta.value], {type: 'text/plain;charset=utf-8'}), (title(notes[cur]).replace(/[^\w\- ]+/g, '').trim() || 'note') + '.txt'); }, true),
      btn(h, 'Delete note', function(){ if (!confirmDel()) return; notes.splice(cur, 1); if (!notes.length) notes.push({t: '', at: Date.now()}); cur = 0; ta.value = notes[0].t; save(); draw(); }, true))));
    var armed = 0; function confirmDel(){ if (!ta.value.trim() || Date.now() - armed < 3000) return true; armed = Date.now(); h.toast('Tap Delete note again to delete it'); return false; }
    draw();
  }});

/* ---------- habit tracker ---------- */
add({id: 'habit-tracker', name: 'Habit tracker', cat: 'health', ic: '🔥', aud: 'a', kw: 'habit tracker streak daily habits checklist goals routine water reading exercise',
  desc: 'Track daily habits with one tap a day. See this week, your current streak and your best. Saved on this device only.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), H = Array.isArray(sv.h) ? sv.h : [{n: 'Drink water', d: {}}, {n: 'Read 20 minutes', d: {}}], inp = h.el('input', {type: 'text', 'aria-label': 'New habit', placeholder: 'New habit, like Walk 20 minutes'}), box = h.el('div');
    function save(){ st.set({h: H}); }
    function streak(x){ var s = 0, i = x.d[today()] ? 0 : -1; while (x.d[today(i)]) { s++; i--; } return s; }
    function best(x){ var k = Object.keys(x.d).filter(function(d){ return x.d[d]; }).sort(), b = 0, run = 0, prev = null; k.forEach(function(d){ var t = new Date(d + 'T12:00'); run = prev && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1; prev = t; b = Math.max(b, run); }); return b; }
    function draw(){
      box.replaceChildren(); var days = [-6, -5, -4, -3, -2, -1, 0].map(function(o){ return today(o); });
      if (!H.length) box.appendChild(h.el('p', {class: 'note', text: 'Add a habit to start.'}));
      H.forEach(function(x, i){ box.appendChild(h.el('div', {class: 'hab'}, h.el('div', {class: 'hab-h'}, h.el('b', {text: x.n}), h.el('span', {text: '🔥 ' + streak(x) + ' day streak · best ' + best(x)}), h.el('button', {class: 'x', type: 'button', 'aria-label': 'Remove ' + x.n, text: '×', onclick: function(){ H.splice(i, 1); save(); draw(); }})),
        h.el('div', {class: 'hab-d'}, days.map(function(d){ var dt = new Date(d + 'T12:00'); return h.el('button', {type: 'button', class: x.d[d] ? 'on' : '', 'aria-pressed': x.d[d] ? 'true' : 'false', 'aria-label': x.n + ', ' + dt.toLocaleDateString(undefined, {weekday: 'long'}), onclick: function(){ if (x.d[d]) delete x.d[d]; else x.d[d] = 1; save(); draw(); }}, h.el('small', {text: dt.toLocaleDateString(undefined, {weekday: 'narrow'})}), h.el('i', {text: x.d[d] ? '✓' : String(dt.getDate())})); })))); });
    }
    function addIt(){ var t = inp.value.trim(); if (!t) return inp.focus(); H.push({n: t, d: {}}); inp.value = ''; save(); draw(); }
    inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') addIt(); });
    root.appendChild(h.el('div', {class: 'box'}, box));
    root.appendChild(h.el('div', {class: 'box'}, h.el('div', {class: 'inp'}, inp), h.el('div', {class: 'btns'}, btn(h, 'Add habit', addIt))));
    draw();
  }});

/* ---------- pros and cons ---------- */
add({id: 'pros-and-cons', name: 'Pros and cons decision maker', cat: 'home', ic: '⚖️', aud: 'a', kw: 'pros and cons list decision maker weighted should i choose between options help me decide',
  desc: 'List the pros and cons, give each one a weight from 1 to 5, and see which side wins and by how much.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), q = h.el('input', {type: 'text', 'aria-label': 'The decision'}); q.value = sv.q || 'Take the new job?';
    var P = h.el('textarea', {class: 'ta', rows: 5, 'aria-label': 'Pros'}), C = h.el('textarea', {class: 'ta', rows: 5, 'aria-label': 'Cons'}), out = h.el('div');
    P.value = sv.p || 'Higher pay 5\nShorter commute 3\nLearn new skills 4'; C.value = sv.c || 'Leave my team 3\nLess vacation 2';
    function parse(t){ return lines(t).map(function(l){ var m = l.match(/^(.*?)\s*[(\[]?\s*([1-5])\s*[)\]]?\s*$/); return m && m[1] ? {t: m[1].replace(/[-:,]\s*$/, '').trim(), w: +m[2]} : {t: l, w: 3}; }); }
    function draw(){
      st.set({q: q.value, p: P.value, c: C.value}); var p = parse(P.value), c = parse(C.value), sp = p.reduce(function(a, x){ return a + x.w; }, 0), sc = c.reduce(function(a, x){ return a + x.w; }, 0), tot = sp + sc || 1;
      var verdict = !p.length && !c.length ? 'Add some pros and cons.' : sp === sc ? 'It\'s a tie. Sleep on it, or ask what would tip it.' : (sp > sc ? 'Leaning yes: the pros win ' : 'Leaning no: the cons win ') + Math.max(sp, sc) + ' to ' + Math.min(sp, sc) + '.';
      out.replaceChildren(h.el('h3', {text: q.value, style: 'margin:0 0 6px'}), h.el('div', {class: 'pc-bar'}, h.el('i', {class: 'pro', style: 'width:' + (sp / tot * 100) + '%'}), h.el('i', {class: 'con', style: 'width:' + (sc / tot * 100) + '%'})),
        h.stats([['Verdict', verdict, true], ['Pros', String(sp)], ['Cons', String(sc)], ['Biggest reason', p.concat(c).sort(function(a, b){ return b.w - a.w; }).map(function(x){ return x.t; })[0] || '—']]),
        h.el('p', {class: 'note', text: 'A tool to think with, not a judge. If the answer feels wrong, a reason is probably missing or weighted too low.'}));
    }
    [q, P, C].forEach(function(e){ e.addEventListener('input', h.debounce(draw, 120)); });
    root.appendChild(h.el('div', {class: 'box'}, h.el('div', {class: 'lab', style: 'margin-bottom:6px', text: 'What are you deciding?'}), h.el('div', {class: 'inp'}, q),
      h.el('div', {class: 'row', style: 'margin-top:12px'}, h.el('div', {class: 'f'}, h.el('div', {class: 'lab', text: 'Pros (one per line, weight 1 to 5 at the end)'}), P), h.el('div', {class: 'f'}, h.el('div', {class: 'lab', text: 'Cons (one per line, weight 1 to 5)'}), C))));
    root.appendChild(h.el('div', {class: 'box', 'aria-live': 'polite'}, out));
    draw();
  }});

/* ---------- stacked discounts ---------- */
add({id: 'stacked-discount', name: 'Stacked discount calculator', cat: 'money', ic: '🏷️', aud: 'a', kw: 'stacked discount calculator extra percent off sale price double discount coupon 20% off then 10% off',
  desc: '"20% off, plus an extra 15%": see the real price, the real total discount (it\'s not 35%) and what you save, with tax.', type: 'calc',
  fields: [{k: 'p', l: 'Price', d: 80, u: '$'}, {k: 'a', l: 'First discount', d: 20, u: '%'}, {k: 'b', l: 'Extra discount', d: 15, u: '%'}, {k: 'c', l: 'Coupon (money off, optional)', d: '', u: '$'}, {k: 't', l: 'Sales tax (optional)', d: '', u: '%'}],
  run: function(v, h){ if (!(v.p > 0)) return null; var a = isFinite(v.a) ? v.a : 0, b = isFinite(v.b) ? v.b : 0, c = isFinite(v.c) ? v.c : 0, t = isFinite(v.t) ? v.t : 0;
    var x = v.p * (1 - a / 100) * (1 - b / 100), y = Math.max(0, x - c), tot = y * (1 + t / 100), off = (1 - y / v.p) * 100;
    return [['You pay', h.money(tot)], ['Price after discounts', h.money(y)], ['You save', h.money(v.p - y)], ['Real total discount', h.n(off, 1) + '%'], ['Not ' + h.n(a + b, 0) + '%', 'Discounts multiply: ' + a + '% then ' + b + '% is ' + h.n((1 - (1 - a / 100) * (1 - b / 100)) * 100, 1) + '% off', false]]; }});

/* ---------- packing list ---------- */
var PACK = {
  base: ['Phone and charger', 'Wallet, ID and cards', 'Keys', 'Medicines', 'Toothbrush and toothpaste', 'Deodorant', 'Hairbrush or comb', 'Glasses or contacts', 'Headphones'],
  clothes: ['Underwear (one a day + 1)', 'Socks (one pair a day + 1)', 'T-shirts or tops', 'Pants, shorts or skirts', 'Pajamas', 'Comfortable shoes'],
  beach: ['Swimsuit', 'Sunscreen', 'Sunglasses', 'Hat', 'Flip-flops', 'Beach towel', 'After-sun lotion'],
  cold: ['Warm coat', 'Gloves', 'Hat or beanie', 'Scarf', 'Thermal layers', 'Boots', 'Lip balm'],
  fly: ['Boarding pass', 'Passport (if abroad)', 'Travel pillow', 'Snacks for the trip', 'Empty water bottle', 'Liquids in a clear bag (3.4 oz / 100 ml each)'],
  camp: ['Tent', 'Sleeping bag', 'Flashlight or headlamp', 'Bug spray', 'Water bottle', 'First aid kit', 'Matches or lighter', 'Rain jacket'],
  work: ['Laptop and charger', 'Work clothes', 'Notebook and pen', 'Business cards', 'Power bank'],
  kids: ['Diapers or pull-ups', 'Wipes', 'Snacks', 'Favorite toy or blanket', 'Change of clothes in the bag', 'Kids\' medicine']
};
add({id: 'packing-list', name: 'Packing list maker', cat: 'home', ic: '🧳', aud: 'a', kw: 'packing list maker trip vacation checklist what to pack travel beach camping flight',
  desc: 'Pick the kind of trip and how many days. Get a packing checklist you can tick off, add to and keep on this device.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), o = {days: sv.days || 4, kinds: sv.kinds || ['fly']}, ticks = sv.ticks || {}, extra = h.el('textarea', {class: 'ta', rows: 3, 'aria-label': 'Your own items', placeholder: 'Your own items, one per line'}), out = h.el('div', {class: 'pack'});
    extra.value = sv.extra || '';
    var K = [['fly', '✈️ Flying'], ['beach', '🏖️ Beach'], ['cold', '❄️ Cold'], ['camp', '⛺ Camping'], ['work', '💼 Work'], ['kids', '🧸 With kids']];
    var chips = h.el('div', {class: 'chips'}, K.map(function(k){ var b = h.el('button', {class: 'chip', type: 'button', 'aria-pressed': o.kinds.indexOf(k[0]) >= 0 ? 'true' : 'false', text: k[1], onclick: function(){ var i = o.kinds.indexOf(k[0]); if (i >= 0) o.kinds.splice(i, 1); else o.kinds.push(k[0]); b.setAttribute('aria-pressed', i >= 0 ? 'false' : 'true'); draw(); }}); return b; }));
    function list(){ var d = Math.max(1, Math.min(60, Math.round(o.days) || 1)), L = [['Essentials', PACK.base], ['Clothes', PACK.clothes.map(function(x){ return x.replace('one a day + 1', (d + 1) + '').replace('one pair a day + 1', (d + 1) + ' pairs'); })]];
      o.kinds.forEach(function(k){ var n = K.filter(function(x){ return x[0] === k; })[0]; if (n) L.push([n[1].replace(/^\S+\s/, ''), PACK[k]]); }); var ex = lines(extra.value); if (ex.length) L.push(['My items', ex]); return L; }
    function draw(){
      st.set({days: o.days, kinds: o.kinds, ticks: ticks, extra: extra.value}); out.replaceChildren(); var all = 0, done = 0;
      list().forEach(function(g){ out.appendChild(h.el('h3', {text: g[0]})); g[1].forEach(function(it){ all++; if (ticks[it]) done++; var id = 'pk-' + all; out.appendChild(h.el('label', {class: 'pk' + (ticks[it] ? ' on' : ''), for: id}, h.el('input', {type: 'checkbox', id: id, checked: ticks[it] ? true : null, onchange: function(e){ if (e.target.checked) ticks[it] = 1; else delete ticks[it]; draw(); }}), h.el('span', {text: it}))); }); });
      out.insertBefore(h.el('p', {class: 'note', text: done + ' of ' + all + ' packed'}), out.firstChild);
    }
    extra.addEventListener('input', h.debounce(draw, 200));
    root.appendChild(h.el('div', {class: 'box'}, h.form([{k: 'days', t: 'int', l: 'Days away', d: o.days}], o, draw), h.el('div', {class: 'lab', style: 'margin:12px 0 6px', text: 'Trip type (pick any)'}), chips, h.el('div', {class: 'lab', style: 'margin:12px 0 6px', text: 'Add your own'}), extra));
    root.appendChild(h.el('div', {class: 'box'}, out, h.el('div', {class: 'btns'}, btn(h, 'Untick all', function(){ ticks = {}; draw(); }, true), btn(h, 'Copy list', function(){ h.copy(list().map(function(g){ return g[0] + '\n' + g[1].map(function(x){ return (ticks[x] ? '☑ ' : '☐ ') + x; }).join('\n'); }).join('\n\n')); }, true))));
    draw();
  }});

/* ---------- gift budget ---------- */
add({id: 'gift-budget', name: 'Gift budget planner', cat: 'money', ic: '🎁', aud: 'a', kw: 'gift budget planner christmas holiday birthday gifts list spending how much per person',
  desc: 'List who you\'re buying for and what you plan to spend. See the total, what\'s left of your budget and who\'s still to buy for.', type: 'text', rows: 8, ph: 'Name and amount on each line, like: Mom 50 (add ✓ when bought)', sample: 'Mom 60 ✓\nDad 50\nSister 40 ✓\nGrandma 30\nBest friend 25\nTeacher 15',
  opts: [{k: 'b', l: 'Total budget', d: 250, u: '$'}],
  stats: function(s, o, h){
    var R = lines(s).map(function(l){ var done = /✓|✔|\bx\b|\bdone\b|\bbought\b/i.test(l), m = l.replace(/✓|✔|\bdone\b|\bbought\b/gi, '').match(/^(.*?)[\s:,-]*\$?\s*(\d+(?:\.\d+)?)\s*\$?\s*(?:x)?\s*$/i); return m ? {n: m[1].trim() || '—', v: +m[2], d: done} : null; }).filter(Boolean);
    if (!R.length) return ['Put a name and an amount on each line.'];
    var tot = R.reduce(function(a, r){ return a + r.v; }, 0), spent = R.filter(function(r){ return r.d; }).reduce(function(a, r){ return a + r.v; }, 0), b = +o.b || 0;
    return [['Planned total', h.money(tot)], b ? [tot > b ? 'Over budget by' : 'Left in budget', h.money(Math.abs(b - tot))] : null, ['Bought so far', h.money(spent)], ['Still to buy', h.money(tot - spent) + ' for ' + R.filter(function(r){ return !r.d; }).length + ' people'], ['Average per person', h.money(tot / R.length)],
      {table: {head: ['For', 'Amount', 'Bought'], rows: R.map(function(r){ return [r.n, h.money(r.v), r.d ? '✓' : '']; })}}];
  }});

/* ---------- thank-you note ---------- */
var TY = {
  gift: ['Thank you so much for the {x}. It was such a thoughtful gift, and I\'ve already put it to good use.', 'I love the {x}! Thank you for thinking of me. It means a lot.'],
  help: ['Thank you for your help with {x}. I couldn\'t have done it without you, and I really appreciate the time you gave.', 'I wanted to say thank you for helping with {x}. Your kindness made a real difference.'],
  teacher: ['Thank you for everything you did this year, especially {x}. You made learning fun, and we\'re so grateful.', 'Thank you for being such a caring teacher. {x} meant so much to our family.'],
  interview: ['Thank you for taking the time to talk with me about {x}. I enjoyed learning more about the team, and I\'m excited about the chance to contribute.', 'Thank you for meeting with me about {x}. Our conversation made me even more interested in the role.'],
  host: ['Thank you for having us for {x}. Everything was wonderful, from the food to the company.', 'We had such a great time at {x}. Thank you for being such a generous host.']
};
add({id: 'thank-you-note', name: 'Thank-you note writer', cat: 'text', ic: '💌', aud: 'a', kw: 'thank you note writer card message gift teacher interview host help wording what to write',
  desc: 'Pick what you\'re thanking someone for and get a warm, short thank-you note to copy into a card, text or email.', type: 'gen',
  opts: [{k: 'k', t: 'sel', l: 'For', d: 'gift', ch: [['gift', 'A gift'], ['help', 'Help or a favor'], ['teacher', 'A teacher'], ['interview', 'A job interview'], ['host', 'Hosting you']]}, {k: 'to', t: 'text', l: 'To', d: 'Aunt Rosa'}, {k: 'x', t: 'text', l: 'What for', d: 'cozy blue scarf'}, {k: 'from', t: 'text', l: 'From', d: 'Sam'}],
  run: function(o){ var T = TY[o.k] || TY.gift, i = Math.floor(Math.random() * T.length), x = String(o.x || '').trim() || 'everything';
    var body = T[i].replace('{x}', x); if (/^\{x\}/.test(T[i])) body = body.charAt(0).toUpperCase() + body.slice(1);
    return 'Dear ' + (String(o.to || '').trim() || 'friend') + ',\n\n' + body + '\n\n' + (o.k === 'interview' ? 'Best regards,' : 'With thanks,') + '\n' + (String(o.from || '').trim() || ''); }, long: true, again: 'Try other words'});

/* ---------- permission slip ---------- */
add({id: 'permission-slip-maker', name: 'Permission slip maker', cat: 'study', ic: '🖊️', aud: 'st', kw: 'permission slip maker field trip form printable teacher parent signature consent template',
  desc: 'Fill in the trip details and print a permission slip with a tear-off part for the parent\'s signature. Two to a page.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), F = [['ev', 'Event or trip', 'Field trip to the science museum'], ['dt', 'Date', today(14)], ['tm', 'Time', '9:00 AM to 2:30 PM'], ['wh', 'Where', 'City Science Museum'], ['cost', 'Cost (optional)', '$8'], ['bring', 'Bring', 'A packed lunch and a water bottle'], ['due', 'Return by', today(7)], ['from', 'Teacher or group', 'Ms. Rivera, Room 12']];
    var v = {}, box = h.el('div', {class: 'row'});
    F.forEach(function(f){ v[f[0]] = sv[f[0]] != null ? sv[f[0]] : f[2]; var i = h.el('input', {type: f[0] === 'dt' || f[0] === 'due' ? 'date' : 'text', id: 'ps-' + f[0]}); i.value = v[f[0]]; i.addEventListener('input', function(){ v[f[0]] = i.value; st.set(v); }); box.appendChild(h.el('div', {class: 'f' + (f[0] === 'ev' || f[0] === 'bring' ? ' w' : '')}, h.el('label', {for: 'ps-' + f[0], text: f[1]}), h.el('div', {class: 'inp'}, i))); });
    function fd(d){ var x = new Date(d + 'T12:00'); return isNaN(x) ? d : x.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}); }
    function slip(){ var e = h.esc; return '<div class="slip"><h1>Permission slip</h1><p><b>' + e(v.ev) + '</b></p><p>' + e(fd(v.dt)) + (v.tm ? ', ' + e(v.tm) : '') + (v.wh ? '<br>' + e(v.wh) : '') + '</p>' + (v.cost ? '<p>Cost: ' + e(v.cost) + '</p>' : '') + (v.bring ? '<p>Please bring: ' + e(v.bring) + '</p>' : '') + '<p>Please sign and return by <b>' + e(fd(v.due)) + '</b>.<br><span class="muted">' + e(v.from) + '</span></p><div class="cut">✂ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -</div><p>I give permission for my child, ______________________________, to attend <b>' + e(v.ev) + '</b> on ' + e(fd(v.dt)) + '.</p><p>Parent or guardian signature: ______________________________ &nbsp; Date: __________</p><p>Phone in case of emergency: ______________________________</p></div>'; }
    root.appendChild(h.el('div', {class: 'box'}, box));
    root.appendChild(h.el('div', {class: 'box'}, h.el('div', {class: 'btns'}, btn(h, 'Print (2 per page)', function(){ h.print('Permission slip', slip() + slip(), '.slip{height:48vh;box-sizing:border-box;padding:4px 0 10px;border-bottom:1px dashed #999;margin-bottom:12px}.slip h1{font-size:19px}.slip p{margin:6px 0}.cut{color:#777;overflow:hidden;white-space:nowrap;margin:10px 0}'); })), h.el('p', {class: 'note', text: 'Print or save as PDF. On iPhone: tap Print, then Share, then Save to Files.'})));
  }});
})();
