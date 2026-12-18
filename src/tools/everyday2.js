/* Everyday calculators and trackers (Dec 18, 2026). Formulas name their source in the note line.
   Trackers save in this browser only (localStorage), never sent anywhere. */
(function(){
var add = TB.add.bind(TB);
function lines(s){ return String(s || '').split('\n').map(function(x){ return x.trim(); }).filter(Boolean); }
function today(){ var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

/* ---------- feels like: heat index, wind chill, dew point ---------- */
function heatIndex(T, RH){
  var s = 0.5 * (T + 61 + (T - 68) * 1.2 + RH * 0.094);
  if ((s + T) / 2 < 80) return s;
  var hi = -42.379 + 2.04901523 * T + 10.14333127 * RH - .22475541 * T * RH - .00683783 * T * T - .05481717 * RH * RH + .00122874 * T * T * RH + .00085282 * T * RH * RH - .00000199 * T * T * RH * RH;
  if (RH < 13 && T >= 80 && T <= 112) hi -= ((13 - RH) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
  if (RH > 85 && T >= 80 && T <= 87) hi += ((RH - 85) / 10) * ((87 - T) / 5);
  return hi;
}
function windChill(T, V){ return 35.74 + 0.6215 * T - 35.75 * Math.pow(V, .16) + 0.4275 * T * Math.pow(V, .16); }
function dewPoint(C, RH){ var g = Math.log(RH / 100) + 17.62 * C / (243.12 + C); return 243.12 * g / (17.62 - g); }
TB.wx = {heatIndex: heatIndex, windChill: windChill, dewPoint: dewPoint};
add({id: 'feels-like-temperature', name: 'Feels like temperature', cat: 'home', ic: '🌡️', aud: 'a', kw: 'feels like temperature heat index wind chill dew point humidity real feel calculator weather',
  desc: 'Heat index, wind chill and dew point from the temperature, humidity and wind. Uses the National Weather Service formulas.', type: 'calc',
  fields: [{k: 'u', t: 'seg', l: 'Units', d: 'f', ch: [['f', '°F, mph'], ['c', '°C, km/h']]}, {k: 't', l: 'Air temperature', d: 90}, {k: 'rh', l: 'Humidity', d: 60, u: '%'}, {k: 'w', l: 'Wind speed', d: 5}],
  run: function(v, h){
    if (!isFinite(v.t) || !(v.rh >= 0 && v.rh <= 100)) return null;
    var c = v.u === 'c', T = c ? v.t * 9 / 5 + 32 : v.t, V = (isFinite(v.w) ? v.w : 0) / (c ? 1.609344 : 1), fl = T, how = 'Same as the air: no heat index or wind chill applies';
    if (T <= 50 && V > 3) { fl = windChill(T, V); how = 'Wind chill (NWS formula, 50°F or colder with wind over 3 mph)'; }
    else if (T >= 80) { fl = heatIndex(T, v.rh); how = 'Heat index (NWS formula, 80°F or warmer)'; }
    var Cair = (T - 32) * 5 / 9, dp = v.rh > 0 ? dewPoint(Cair, v.rh) : NaN, out = function(F){ return c ? h.n((F - 32) * 5 / 9, 1) + '°C' : h.n(F, 1) + '°F'; };
    var dpF = dp * 9 / 5 + 32, feel = dpF < 55 ? 'dry and comfortable' : dpF < 65 ? 'a little sticky' : dpF < 70 ? 'humid' : 'very humid and oppressive';
    var warn = T >= 80 ? (fl >= 125 ? 'Extreme danger: heat stroke is likely.' : fl >= 103 ? 'Danger: heat cramps and heat exhaustion are likely; heat stroke is possible with long exposure.' : fl >= 90 ? 'Extreme caution: heat cramps and exhaustion are possible.' : 'Caution: fatigue is possible with long exposure and activity.') : fl <= -18 ? 'Frostbite can start in 30 minutes or less on bare skin.' : null;
    return [['Feels like', out(fl)], ['How it was worked out', how, false, false], ['Dew point', isFinite(dp) ? out(dpF) + ' (' + feel + ')' : '—', false], warn, 'Heat index assumes shade and a light wind; full sun can add up to 15°F. Source: U.S. National Weather Service.'];
  }});

/* ---------- tire size ---------- */
function tire(s){ var m = String(s || '').toUpperCase().replace(/\s+/g, '').match(/^P?(\d{3})\/(\d{2})Z?R?F?-?(\d{2}(?:\.\d)?)/); if (!m) return null; var w = +m[1], a = +m[2], r = +m[3], side = w * a / 100, d = r * 25.4 + 2 * side; return {w: w, a: a, r: r, side: side, d: d, c: Math.PI * d, rev: 1609344 / (Math.PI * d)}; }
TB.tire = tire;
add({id: 'tire-size-calculator', name: 'Tire size calculator', cat: 'home', ic: '🛞', aud: 'a', kw: 'tire size calculator compare tire sizes diameter sidewall speedometer difference 225/45r17 wheel',
  desc: 'Read a tire size like 225/45R17: sidewall, overall diameter and revolutions per mile. Compare two sizes and see how far off the speedometer will be.', type: 'calc',
  fields: [{k: 'a', t: 'text', l: 'Tire now', d: '225/45R17'}, {k: 'b', t: 'text', l: 'New tire (to compare)', d: '235/40R18'}],
  run: function(v, h){
    var A = tire(v.a), B = tire(v.b); if (!A) return [['Tire now', 'Type it like 225/45R17']];
    var row = function(T){ return h.n(T.d / 25.4, 2) + ' in (' + h.n(T.d, 0) + ' mm)'; }, r = [['Overall diameter', row(A)], ['Sidewall', h.n(A.side / 25.4, 2) + ' in (' + h.n(A.side, 0) + ' mm)', false], ['Width', h.n(A.w / 25.4, 2) + ' in', false], ['Revolutions per mile', h.n(A.rev, 0), false]];
    if (B) { var p = (B.d - A.d) / A.d * 100; r.push(['New tire diameter', row(B), false], ['Difference', (p > 0 ? '+' : '') + h.n(p, 2) + '%', true], ['When the speedometer says 60', h.n(60 * B.d / A.d, 1) + ' mph real speed', false], Math.abs(p) > 3 ? 'More than 3% off: many shops advise staying within 3% of the original size.' : 'Within 3% of the original size.'); }
    return r;
  }});

/* ---------- screen size and PPI ---------- */
add({id: 'screen-ppi-calculator', name: 'Screen size and PPI', cat: 'home', ic: '🖥️', aud: 'cw', kw: 'ppi calculator pixels per inch screen size dpi monitor phone tv width height diagonal resolution',
  desc: 'From a screen\'s diagonal and resolution, get pixels per inch, its width and height and the aspect ratio.', type: 'calc',
  fields: [{k: 'd', l: 'Diagonal', d: 27, u: 'in'}, {k: 'w', t: 'int', l: 'Width', d: 2560, u: 'px'}, {k: 'h', t: 'int', l: 'Height', d: 1440, u: 'px'}],
  run: function(v, h){
    if (!(v.d > 0 && v.w > 0 && v.h > 0)) return null;
    var px = Math.hypot(v.w, v.h), ppi = px / v.d, W = v.d * v.w / px, H = v.d * v.h / px, g = function(a, b){ return b ? g(b, a % b) : a; }, k = g(v.w, v.h);
    return [['Pixels per inch', h.n(ppi, 1) + ' PPI'], ['Width', h.n(W, 2) + ' in (' + h.n(W * 2.54, 1) + ' cm)', false], ['Height', h.n(H, 2) + ' in (' + h.n(H * 2.54, 1) + ' cm)', false], ['Aspect ratio', v.w / k + ':' + v.h / k, false], ['Dot size', h.n(25.4 / ppi, 3) + ' mm', false]];
  }});

/* ---------- download time ---------- */
add({id: 'download-time-calculator', name: 'Download time calculator', cat: 'dev', ic: '⬇️', aud: 'a', kw: 'download time calculator how long to download upload file size internet speed mbps gb',
  desc: 'How long a download or upload takes at your internet speed. Type the file size and the speed in Mbps.', type: 'calc',
  fields: [{k: 's', l: 'File size', d: 50}, {k: 'su', t: 'seg', l: 'Size in', d: 'GB', ch: [['MB', 'MB'], ['GB', 'GB'], ['TB', 'TB']]}, {k: 'sp', l: 'Speed', d: 100}, {k: 'spu', t: 'seg', l: 'Speed in', d: 'Mbps', ch: [['Mbps', 'Mbps'], ['Gbps', 'Gbps'], ['MB/s', 'MB/s']]}],
  run: function(v, h){
    if (!(v.s > 0 && v.sp > 0)) return null;
    var bits = v.s * {MB: 1e6, GB: 1e9, TB: 1e12}[v.su] * 8, bps = v.sp * {Mbps: 1e6, Gbps: 1e9, 'MB/s': 8e6}[v.spu], t = bits / bps;
    function f(s){ s = Math.round(s); var d = Math.floor(s / 86400), H = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, x = s % 60; return (d ? d + 'd ' : '') + (d || H ? H + 'h ' : '') + (d || H || m ? m + 'm ' : '') + (d ? '' : x + 's'); }
    return [['At full speed', f(t)], ['At a real-world 80%', f(t / .8), false], 'Internet speeds are in bits (Mbps); file sizes are in bytes. 1 byte = 8 bits, so 100 Mbps moves about 12.5 MB a second.'];
  }});

/* ---------- battery life ---------- */
add({id: 'battery-life-calculator', name: 'Battery life calculator', cat: 'home', ic: '🔋', aud: 'a', kw: 'battery life calculator mah hours power bank runtime how long will battery last charge phone',
  desc: 'How long a battery or power bank lasts: capacity in mAh and the device\'s draw in mA, or how many phone charges a power bank gives.', type: 'calc',
  fields: [{k: 'm', t: 'seg', l: 'Work out', d: 'run', ch: [['run', 'How long it runs'], ['bank', 'Power bank charges']]}, {k: 'c', l: 'Battery capacity', d: 10000, u: 'mAh'}, {k: 'l', l: 'Device draws', d: 500, u: 'mA', show: function(o){ return o.m === 'run'; }}, {k: 'p', l: 'Phone battery', d: 3500, u: 'mAh', show: function(o){ return o.m === 'bank'; }}],
  run: function(v, h){
    if (!(v.c > 0)) return null;
    if (v.m === 'bank') { if (!(v.p > 0)) return null; var n = v.c * 3.7 / 5 * .85 / v.p; return [['Full phone charges', '≈ ' + h.n(n, 1)], 'Power banks are rated at 3.7 V inside but charge at 5 V, and some energy is lost as heat, so about 60% of the rated mAh reaches the phone.']; }
    if (!(v.l > 0)) return null; var hr = v.c / v.l;
    return [['Runs for about', h.n(hr * .85, 1) + ' hours'], ['On paper (100%)', h.n(hr, 1) + ' hours', false], 'Real batteries give about 85% of their rated capacity, less in the cold or when old.'];
  }});

/* ---------- miles per gallon ---------- */
add({id: 'mpg-calculator', name: 'Gas mileage (MPG) calculator', cat: 'money', ic: '⛽', aud: 'a', kw: 'mpg calculator gas mileage fuel economy miles per gallon l/100km km per liter fill up',
  desc: 'Work out your real gas mileage from a fill-up: miles per gallon, L/100 km, and cost per mile.', type: 'calc',
  fields: [{k: 'u', t: 'seg', l: 'Units', d: 'us', ch: [['us', 'Miles, gallons'], ['m', 'Km, liters']]}, {k: 'd', l: 'Distance since last fill-up', d: 320}, {k: 'f', l: 'Fuel to fill it back up', d: 11.2}, {k: 'p', l: 'Price per gallon or liter', d: 3.4}],
  run: function(v, h){
    if (!(v.d > 0 && v.f > 0)) return null;
    var mi = v.u === 'm' ? v.d / 1.609344 : v.d, gal = v.u === 'm' ? v.f / 3.785411784 : v.f, mpg = mi / gal, cost = v.p > 0 ? v.f * v.p : NaN;
    return [['Miles per gallon', h.n(mpg, 1) + ' mpg'], ['Liters per 100 km', h.n(235.214583 / mpg, 2), false], ['Km per liter', h.n(mpg * 0.425143707, 2), false], ['Cost per ' + (v.u === 'm' ? 'km' : 'mile'), isFinite(cost) ? h.money(cost / v.d, 3) : '—', false], ['This fill-up', isFinite(cost) ? h.money(cost) : '—', false]];
  }});

/* ---------- cat years ---------- */
add({id: 'cat-years', name: 'Cat age in human years', cat: 'random', ic: '🐱', aud: 'a', kw: 'cat years calculator cat age human years how old is my cat kitten',
  desc: 'How old your cat is in human years: 15 in the first year, 24 at two, then about 4 a year.', type: 'calc',
  fields: [{k: 'y', l: 'Cat\'s age', d: 6, u: 'years'}],
  run: function(v, h){
    if (!(v.y >= 0) || v.y > 40) return null;
    var y = v.y, hy = y <= 1 ? y * 15 : y <= 2 ? 15 + (y - 1) * 9 : 24 + (y - 2) * 4, st = y < .5 ? 'Kitten' : y < 2 ? 'Junior' : y < 7 ? 'Prime adult' : y < 11 ? 'Mature' : y < 15 ? 'Senior' : 'Super senior';
    return [['In human years', '≈ ' + h.n(hy, 0)], ['Life stage', st, false], 'The common vet chart (as used by International Cat Care): a year-old cat is like a 15-year-old person, two is like 24, then each year is about 4. A guide, not exact.'];
  }});

/* ---------- ring size ---------- */
var UKL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function ukSize(circ){ var i = (circ - 37.5) / 1.25; if (i < -.25) return '—'; var r = Math.round(i * 2) / 2; if (r > 25) return 'Z+' + Math.round(r - 25); var L = UKL[Math.floor(r)]; return L + (r % 1 ? '½' : ''); }
add({id: 'ring-size-converter', name: 'Ring size converter', cat: 'home', ic: '💍', aud: 'a', kw: 'ring size converter chart us uk eu iso ring size from circumference diameter mm measure finger',
  desc: 'Convert a ring size between US, UK, Europe (ISO) and the inside diameter and circumference in mm. Or find your size from a string around your finger.', type: 'calc',
  fields: [{k: 'm', t: 'seg', l: 'I know', d: 'us', ch: [['us', 'My US size'], ['circ', 'Around my finger (mm)'], ['dia', 'A ring\'s inside width (mm)']]}, {k: 'x', l: 'Number', d: 7}],
  run: function(v, h){
    if (!(v.x > 0)) return null;
    var d = v.m === 'us' ? 11.63 + 0.8128 * v.x : v.m === 'circ' ? v.x / Math.PI : v.x, us = (d - 11.63) / 0.8128, c = Math.PI * d;
    if (us < 0 || us > 16) return [['US size', 'Out of the normal range (0 to 16)']];
    return [['US and Canada', h.n(Math.round(us * 4) / 4, 2)], ['UK and Australia', ukSize(c), false], ['Europe (ISO)', h.n(Math.round(c * 2) / 2, 1), false], ['Inside diameter', h.n(d, 1) + ' mm', false], ['Inside circumference', h.n(c, 1) + ' mm', false],
      'To measure: wrap a strip of paper around the base of your finger, mark where it meets, and measure that length in mm. Fingers are bigger when warm; measure at the end of the day.'];
  }});

/* ---------- shoe size ---------- */
add({id: 'shoe-size-converter', name: 'Shoe size converter', cat: 'home', ic: '👟', aud: 'a', kw: 'shoe size converter us uk eu mens womens foot length cm inches shoe size chart',
  desc: 'Convert shoe sizes between US men\'s and women\'s, UK and EU, or find your size from your foot length.', type: 'calc',
  fields: [{k: 'm', t: 'sel', l: 'I know', d: 'usm', ch: [['usm', 'US men\'s size'], ['usw', 'US women\'s size'], ['uk', 'UK size'], ['eu', 'EU size'], ['cm', 'Foot length (cm)'], ['in', 'Foot length (inches)']]}, {k: 'x', l: 'Number', d: 10}],
  run: function(v, h){
    if (!(v.x > 0)) return null;
    var L = {usm: (v.x + 22) / 3, usw: (v.x + 20.5) / 3, uk: (v.x + 23) / 3, eu: (v.x - 2) / 1.5 / 2.54, cm: v.x / 2.54, in: v.x}[v.m];
    if (!(L > 6 && L < 15)) return [['Foot length', 'Out of the adult range']];
    var hf = function(x){ return h.n(Math.round(x * 2) / 2, 1); };
    return [['US men\'s', hf(3 * L - 22)], ['US women\'s', hf(3 * L - 20.5), false], ['UK', hf(3 * L - 23), false], ['EU', h.n(Math.round(1.5 * L * 2.54 + 2), 0), false], ['Foot length', h.n(L * 2.54, 1) + ' cm (' + h.n(L, 2) + ' in)', false],
      'Standard formulas (US, UK and Paris point systems). Brands differ by half a size or more, so check the brand\'s own chart when you can.'];
  }});

/* ---------- paycheck ---------- */
add({id: 'paycheck-calculator', name: 'Take-home pay estimator', cat: 'money', ic: '💵', aud: 'w', kw: 'paycheck calculator take home pay net pay after taxes hourly salary fica deductions estimate',
  desc: 'Estimate take-home pay per paycheck from your pay, how often you are paid, pre-tax deductions and your tax rates.', type: 'calc',
  fields: [{k: 'x', l: 'Pay', d: 52000}, {k: 'per', t: 'seg', l: 'That is per', d: 'y', ch: [['h', 'Hour'], ['y', 'Year']]}, {k: 'hrs', l: 'Hours a week', d: 40, show: function(o){ return o.per === 'h'; }}, {k: 'f', t: 'sel', l: 'Paid', d: '26', ch: [['52', 'Every week'], ['26', 'Every 2 weeks'], ['24', 'Twice a month'], ['12', 'Monthly']]},
    {k: 'pre', l: '401(k) and other pre-tax', d: 5, u: '% of pay'}, {k: 'fed', l: 'Federal income tax (effective)', d: 9, u: '%'}, {k: 'st', l: 'State and local tax', d: 4, u: '%'}, {k: 'fica', t: 'check', l: 'Take out Social Security and Medicare (7.65%)', d: true}],
  run: function(v, h){
    if (!(v.x > 0)) return null;
    var yr = v.per === 'h' ? v.x * (v.hrs > 0 ? v.hrs : 40) * 52 : v.x, n = +v.f, gross = yr / n, pre = gross * (v.pre > 0 ? v.pre : 0) / 100, taxable = gross - pre;
    var fed = taxable * (v.fed > 0 ? v.fed : 0) / 100, st = taxable * (v.st > 0 ? v.st : 0) / 100, fica = v.fica ? gross * .0765 : 0, net = gross - pre - fed - st - fica;
    return [['Take-home per paycheck', h.money(net)], ['Gross per paycheck', h.money(gross), false], ['Pre-tax deductions', h.money(pre), false], ['Federal tax', h.money(fed), false], ['State and local', h.money(st), false], ['Social Security and Medicare', h.money(fica), false], ['Take-home per year', h.money(net * n), false],
      'An estimate. Use your effective (average) tax rate, not your bracket. Your real paycheck depends on your W-4, benefits and local rules.'];
  }});

/* ---------- expense tracker ---------- */
var ECAT = ['Food', 'Groceries', 'Transport', 'Bills', 'Fun', 'Shopping', 'Health', 'Other'];
add({id: 'expense-tracker', name: 'Expense tracker', cat: 'money', ic: '🧾', aud: 'a', kw: 'expense tracker spending tracker budget daily expenses log money where does my money go offline',
  desc: 'Log what you spend in two taps and see this month by category. Works offline and stays on this device. Export to a spreadsheet any time.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), E = Array.isArray(sv.e) ? sv.e : [], cat = ECAT[0];
    var amt = h.el('input', {type: 'text', inputmode: 'decimal', 'aria-label': 'Amount', placeholder: '0.00', enterkeyhint: 'done'}), note = h.el('input', {type: 'text', 'aria-label': 'What for (optional)', placeholder: 'What for (optional)'});
    var chips = h.el('div', {class: 'seg'}), sum = h.el('div'), list = h.el('div', {class: 'trk'});
    function save(){ st.set({e: E}); }
    ECAT.forEach(function(c){ chips.appendChild(h.el('button', {type: 'button', 'aria-pressed': c === cat ? 'true' : 'false', text: c, onclick: function(){ cat = c; chips.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', b.textContent === c ? 'true' : 'false'); }); }})); });
    function addIt(){ var a = h.num(amt.value); if (!(a > 0)) { h.toast('Type an amount first'); return amt.focus(); } E.unshift({a: Math.round(a * 100) / 100, c: cat, n: note.value.trim(), d: today()}); amt.value = ''; note.value = ''; save(); draw(); h.toast('Added ' + h.money(a)); }
    amt.addEventListener('keydown', function(e){ if (e.key === 'Enter') addIt(); });
    function draw(){
      var mo = today().slice(0, 7), m = E.filter(function(x){ return x.d.slice(0, 7) === mo; }), tot = m.reduce(function(s, x){ return s + x.a; }, 0), by = {};
      m.forEach(function(x){ by[x.c] = (by[x.c] || 0) + x.a; });
      sum.replaceChildren(h.stats([['Spent this month', h.money(tot)]].concat(Object.keys(by).sort(function(a, b){ return by[b] - by[a]; }).map(function(k){ return [k, h.money(by[k]) + ' · ' + Math.round(by[k] / tot * 100) + '%', false]; }))));
      list.replaceChildren(); if (!E.length) list.appendChild(h.el('p', {class: 'note', text: 'Nothing logged yet.'}));
      E.slice(0, 60).forEach(function(x, i){ list.appendChild(h.el('div', {class: 'trk-i'}, h.el('div', null, h.el('b', {text: h.money(x.a) + ' · ' + x.c}), h.el('span', {text: (x.n ? x.n + ' · ' : '') + x.d})), h.el('button', {class: 'x', type: 'button', 'aria-label': 'Delete ' + h.money(x.a) + ' ' + x.c, text: '×', onclick: function(){ E.splice(i, 1); save(); draw(); }}))); });
    }
    function csv(){ return 'Date,Category,Amount,Note\n' + E.map(function(x){ return [x.d, x.c, x.a.toFixed(2), '"' + x.n.replace(/"/g, '""') + '"'].join(','); }).join('\n'); }
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'inp big'}, amt), h.el('div', {style: 'margin:10px 0'}, chips), h.el('div', {class: 'inp'}, note), h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Add', onclick: addIt}), h.el('button', {class: 'btn g', type: 'button', text: 'Export CSV', onclick: function(){ h.save(new Blob([csv()], {type: 'text/csv'}), 'expenses.csv'); }}))),
      h.el('div', {class: 'box'}, sum), h.el('div', {class: 'box'}, list));
    draw();
  }});

/* ---------- bills tracker ---------- */
add({id: 'bill-tracker', name: 'Bill tracker', cat: 'money', ic: '📆', aud: 'a', kw: 'bill tracker monthly bills due dates paid checklist rent utilities subscriptions reminder',
  desc: 'List your monthly bills with their due day, tick them off as you pay, and see what is still due this month. Saved on this device only.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), B = Array.isArray(sv.b) ? sv.b : [{n: 'Rent', a: 1200, d: 1, p: {}}, {n: 'Phone', a: 45, d: 15, p: {}}], mo = today().slice(0, 7), day = new Date().getDate();
    var n = h.el('input', {type: 'text', 'aria-label': 'Bill name', placeholder: 'Bill, like Internet'}), a = h.el('input', {type: 'text', inputmode: 'decimal', 'aria-label': 'Amount', placeholder: 'Amount'}), dd = h.el('input', {type: 'text', inputmode: 'numeric', 'aria-label': 'Due day of the month', placeholder: 'Due day (1-31)'});
    var sum = h.el('div'), list = h.el('div', {class: 'trk'});
    function save(){ st.set({b: B}); }
    function draw(){
      B.sort(function(x, y){ return x.d - y.d; }); list.replaceChildren();
      var due = 0, paid = 0;
      B.forEach(function(x, i){ var p = !!(x.p && x.p[mo]); if (p) paid += x.a; else due += x.a; var late = !p && x.d < day, soon = !p && x.d >= day && x.d - day <= 5;
        list.appendChild(h.el('div', {class: 'trk-i' + (p ? ' done' : late ? ' late' : soon ? ' soon' : '')}, h.el('button', {class: 'tick', type: 'button', 'aria-pressed': p ? 'true' : 'false', 'aria-label': 'Paid: ' + x.n, onclick: function(){ x.p = x.p || {}; if (x.p[mo]) delete x.p[mo]; else x.p[mo] = 1; save(); draw(); }}, p ? '✓' : ''),
          h.el('div', null, h.el('b', {text: x.n}), h.el('span', {text: h.money(x.a)})), h.el('em', {text: p ? 'Paid' : late ? 'Was due the ' + x.d : 'Due the ' + x.d}), h.el('button', {class: 'x', type: 'button', 'aria-label': 'Remove ' + x.n, text: '×', onclick: function(){ B.splice(i, 1); save(); draw(); }}))); });
      sum.replaceChildren(h.stats([['Still due this month', h.money(due)], ['Paid so far', h.money(paid), false], ['All bills a month', h.money(due + paid), false]]));
    }
    function addIt(){ var A = h.num(a.value), D = Math.round(h.num(dd.value)); if (!n.value.trim() || !(A >= 0) || !(D >= 1 && D <= 31)) { h.toast('Fill in the name, amount and due day'); return; } B.push({n: n.value.trim(), a: A, d: D, p: {}}); n.value = a.value = dd.value = ''; save(); draw(); }
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, h.el('div', {class: 'f w'}, h.el('div', {class: 'inp'}, n)), h.el('div', {class: 'f'}, h.el('div', {class: 'inp'}, a)), h.el('div', {class: 'f'}, h.el('div', {class: 'inp'}, dd))), h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Add bill', onclick: addIt}))), h.el('div', {class: 'box'}, sum), h.el('div', {class: 'box'}, list));
    draw();
  }});

/* ---------- meal planner ---------- */
var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MEALS = ['Breakfast', 'Lunch', 'Dinner'];
add({id: 'meal-planner', name: 'Weekly meal planner', cat: 'home', ic: '🥗', aud: 'a', kw: 'meal planner weekly meal plan printable menu planner breakfast lunch dinner shopping list',
  desc: 'Plan the week\'s breakfasts, lunches and dinners, then print it for the fridge or copy the shopping list. Saved on this device.', type: 'custom',
  mount: function(root, h, st){
    var sv = st.get(), P = sv.p && typeof sv.p === 'object' ? sv.p : {}, shop = h.el('textarea', {class: 'ta', rows: 5, 'aria-label': 'Shopping list', placeholder: 'Shopping list, one item a line'}); shop.value = sv.s || '';
    function save(){ st.set({p: P, s: shop.value}); }
    shop.addEventListener('input', h.debounce(save, 300));
    var grid = h.el('div', {class: 'mp'});
    DAYS.forEach(function(d){ grid.appendChild(h.el('h3', {text: d})); MEALS.forEach(function(m){ var k = d + '|' + m, i = h.el('input', {type: 'text', 'aria-label': d + ' ' + m, placeholder: m}); i.value = P[k] || ''; i.addEventListener('input', h.debounce(function(){ P[k] = i.value; save(); }, 300)); grid.appendChild(h.el('div', {class: 'inp'}, i)); }); });
    function print(){ var rows = DAYS.map(function(d){ return '<tr><th>' + d + '</th>' + MEALS.map(function(m){ return '<td>' + h.esc(P[d + '|' + m] || '') + '</td>'; }).join('') + '</tr>'; }).join('');
      h.print('Meal plan', '<h1>This week\'s meals</h1><table><thead><tr><th></th>' + MEALS.map(function(m){ return '<th>' + m + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table>' + (shop.value.trim() ? '<h2>Shopping list</h2><ul>' + lines(shop.value).map(function(x){ return '<li>☐ ' + h.esc(x) + '</li>'; }).join('') + '</ul>' : ''), 'td,th{height:46px}ul{columns:2;list-style:none;padding:0}'); }
    root.append(h.el('div', {class: 'box'}, grid), h.el('div', {class: 'box'}, h.el('div', {class: 'lab', style: 'margin-bottom:8px', text: 'Shopping list'}), shop, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Print', onclick: print}), h.el('button', {class: 'btn g', type: 'button', text: 'Copy shopping list', onclick: function(){ h.copy(lines(shop.value).join('\n')); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Clear week', onclick: function(){ P = {}; save(); grid.querySelectorAll('input').forEach(function(i){ i.value = ''; }); }}))));
  }});

/* ---------- daily planner (printable) ---------- */
add({id: 'daily-planner', name: 'Printable daily planner', cat: 'home', ic: '🗓️', aud: 'a', kw: 'daily planner printable day planner schedule to do list top priorities hourly planner page',
  desc: 'Fill in today\'s top three, your schedule and to-dos, then print a clean one-page planner. Or print it blank.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'd', d: today}, {k: 'a', d: 7}, {k: 'b', d: 21}, {k: 't', d: ''}, {k: 'n', d: ''}], st.get());
    var fields = [{k: 'd', t: 'date', l: 'Date'}, {k: 'a', t: 'sel', l: 'Day starts', ch: [5, 6, 7, 8, 9].map(function(x){ return [x, x + ' AM']; })}, {k: 'b', t: 'sel', l: 'Day ends', ch: [17, 18, 19, 20, 21, 22, 23].map(function(x){ return [x, (x - 12) + ' PM']; })}, {k: 't', t: 'area', l: 'Top three and to-dos (one a line, first three are your top three)', rows: 6}, {k: 'n', t: 'area', l: 'Notes', rows: 3}];
    function print(){
      var dt = new Date(o.d + 'T12:00'), L = lines(o.t), hr = function(x){ return (x % 12 || 12) + (x < 12 ? ' AM' : ' PM'); }, sched = '';
      for (var i = +o.a; i <= +o.b; i++) sched += '<tr><td class="h">' + hr(i) + '</td><td></td></tr>';
      var top = [0, 1, 2].map(function(i){ return '<li>' + h.esc(L[i] || '') + '</li>'; }).join(''), todo = L.slice(3).concat(Array(Math.max(0, 10 - L.slice(3).length)).fill('')).map(function(x){ return '<li>☐ ' + h.esc(x) + '</li>'; }).join('');
      h.print('Daily planner', '<h1>' + (isNaN(dt) ? 'Today' : dt.toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'})) + '</h1><div class="g"><div><h2>Schedule</h2><table>' + sched + '</table></div><div><h2>Top three</h2><ol class="top">' + top + '</ol><h2>To do</h2><ul>' + todo + '</ul><h2>Notes</h2><div class="nt">' + h.esc(o.n).replace(/\n/g, '<br>') + '</div></div></div>',
        '.g{display:grid;grid-template-columns:1fr 1fr;gap:18px}td{border:0;border-bottom:1px solid #bbb;height:30px}td.h{width:56px;color:#555;font-size:12px}.top li{border-bottom:1px solid #bbb;min-height:30px;padding:6px 0}ul{list-style:none;padding:0}ul li{border-bottom:1px solid #ddd;min-height:26px;padding:4px 0}.nt{border:1px solid #bbb;min-height:120px;padding:8px;border-radius:6px}');
    }
    root.append(h.el('div', {class: 'box'}, h.form(fields, o, function(){}, st), h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Print my planner', onclick: print}))));
  }});
})();
