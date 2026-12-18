/* Time and date tools */
(function(){
var add = TB.add.bind(TB);
function today(){ var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
function D(s){ var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
function days(a, b){ return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); }
function ymd(a, b){ var neg = b < a; if (neg) { var t = a; a = b; b = t; } var y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate(); if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); } if (m < 0) { y--; m += 12; } return [y, m, d]; }
function nice(d){ return d.toLocaleDateString(undefined, {weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'}); }
function pl(n, w){ return n + ' ' + w + (n === 1 ? '' : 's'); }

add({id: 'age-calculator', name: 'Age calculator', cat: 'time', ic: '🎂', aud: 'csw', kw: 'how old am i age calculator birthday exact age years months days next birthday',
  desc: 'Your exact age in years, months and days, plus total days lived and how long until your next birthday.', type: 'calc',
  fields: [{k: 'b', t: 'date', l: 'Birthday', d: '2000-01-01'}, {k: 'on', t: 'date', l: 'Age on', d: today, keep: false}],
  run: function(v, h){ var b = D(v.b), on = D(v.on); if (!b || !on || on < b) return [['Age', 'Pick a birthday before the date']]; var a = ymd(b, on), nb = new Date(on.getFullYear(), b.getMonth(), b.getDate()); if (nb < on) nb.setFullYear(on.getFullYear() + 1); var until = days(on, nb);
    return [['Age', pl(a[0], 'year') + ', ' + pl(a[1], 'month') + ', ' + pl(a[2], 'day')], ['Total days', h.n(days(b, on), 0), false], ['Total weeks', h.n(Math.floor(days(b, on) / 7), 0), false], ['Next birthday', until === 0 ? 'Today! 🎉' : 'in ' + pl(until, 'day') + ' (' + nb.toLocaleDateString(undefined, {weekday: 'long'}) + ')', false], ['Born on a', b.toLocaleDateString(undefined, {weekday: 'long'}), false]]; }});

add({id: 'date-difference', name: 'Days between dates', cat: 'time', ic: '📅', aud: 'csw', kw: 'days between dates date difference calculator how many days weeks months',
  desc: 'Count the days, weeks and months between two dates, with or without the end date.', type: 'calc',
  fields: [{k: 'a', t: 'date', l: 'From', d: today, keep: false}, {k: 'b', t: 'date', l: 'To', d: function(){ var x = new Date(); return new Date(x.getFullYear(), 11, 31).toISOString().slice(0, 10); }, keep: false}, {k: 'inc', t: 'check', l: 'Count the end date too', d: false}],
  run: function(v, h){ var a = D(v.a), b = D(v.b); if (!a || !b) return null; var n = days(a, b) + (v.inc ? Math.sign(days(a, b) || 1) : 0), y = ymd(a, b);
    return [['Days', h.n(n, 0)], ['Weeks', h.n(Math.floor(Math.abs(n) / 7), 0) + ' weeks ' + Math.abs(n) % 7 + ' days', false], ['Years, months, days', y.join(' y, ').replace(/, (\d+)$/, ' m, $1 d'), false], ['Hours', h.n(Math.abs(n) * 24, 0), false]]; }});

add({id: 'add-days', name: 'Add or subtract days', cat: 'time', ic: '➕', aud: 'sw', kw: 'add days to date subtract days date calculator 90 days from today deadline',
  desc: 'What date is 90 days from today, or 6 weeks before a deadline? Add or take away days, weeks, months or years.', type: 'calc',
  fields: [{k: 'a', t: 'date', l: 'Start date', d: today, keep: false}, {k: 'op', t: 'seg', l: '', d: '+', ch: [['+', 'Add'], ['-', 'Subtract']]}, {k: 'n', t: 'int', l: 'How many', d: 90}, {k: 'u', t: 'seg', l: 'Of', d: 'd', ch: [['d', 'Days'], ['w', 'Weeks'], ['m', 'Months'], ['y', 'Years'], ['b', 'Work days']]}],
  run: function(v, h){ var a = D(v.a), n = (v.op === '-' ? -1 : 1) * (Math.round(v.n) || 0); if (!a) return null; var r = new Date(a);
    if (v.u === 'd') r.setDate(r.getDate() + n); else if (v.u === 'w') r.setDate(r.getDate() + n * 7); else if (v.u === 'm') { var d0 = r.getDate(); r.setDate(1); r.setMonth(r.getMonth() + n); r.setDate(Math.min(d0, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); } else if (v.u === 'y') r.setFullYear(r.getFullYear() + n);
    else { var s = Math.sign(n), k = Math.abs(n); while (k > 0) { r.setDate(r.getDate() + s); if (r.getDay() % 6) k--; } }
    return [['Date', nice(r)]]; }});

add({id: 'business-days', name: 'Working days calculator', cat: 'time', ic: '💼', aud: 'w', kw: 'business days between dates working days calculator weekdays excluding weekends holidays',
  desc: 'Count the working days between two dates, skipping weekends and any days off you list.', type: 'calc',
  fields: [{k: 'a', t: 'date', l: 'From', d: today, keep: false}, {k: 'b', t: 'date', l: 'To (counted)', d: function(){ var x = new Date(); x.setDate(x.getDate() + 30); return x.toISOString().slice(0, 10); }, keep: false}, {k: 'off', t: 'area', l: 'Days off (one date per line, optional)', d: '', rows: 2, ph: '2026-12-25'}],
  run: function(v, h){ var a = D(v.a), b = D(v.b); if (!a || !b || b < a) return [['Working days', 'Pick an end date after the start']]; var off = new Set((v.off || '').match(/\d{4}-\d{2}-\d{2}/g) || []), n = 0, we = 0, ho = 0;
    for (var d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) { var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (!(d.getDay() % 6)) we++; else if (off.has(iso)) ho++; else n++; if (n + we + ho > 40000) break; }
    return [['Working days', h.n(n, 0)], ['Weekend days', String(we), false], ['Days off', String(ho), false], ['Calendar days', String(days(a, b) + 1), false]]; }});

add({id: 'countdown', name: 'Countdown to a date', cat: 'time', ic: '⏳', aud: 'csw', kw: 'countdown timer days until christmas birthday event vacation how many days left',
  desc: 'A live countdown to any day: a trip, exam, launch or holiday. Shows days, hours, minutes and seconds.', type: 'custom',
  mount: function(root, h, st){
    var y = new Date().getFullYear(), o = h.defaults([{k: 'n', d: 'New Year'}, {k: 'd', d: (y + 1) + '-01-01T00:00'}], st.get());
    var big = h.el('div', {style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center'}), title = h.el('h2', {style: 'text-align:center;margin:6px 0 12px'});
    function tick(){ var t = new Date(o.d) - Date.now(); title.textContent = (o.n || 'Countdown'); if (!isFinite(t)) return; var past = t < 0; t = Math.abs(t); var p = [Math.floor(t / 864e5), Math.floor(t / 36e5) % 24, Math.floor(t / 6e4) % 60, Math.floor(t / 1e3) % 60];
      big.replaceChildren.apply(big, p.map(function(x, i){ return h.el('div', {class: 'stat'}, h.el('b', {style: 'font-size:clamp(26px,8vw,44px)', text: x}), h.el('small', {text: ['days', 'hours', 'minutes', 'seconds'][i]})); })); if (past) title.textContent += ' (passed)'; }
    root.append(h.el('div', {class: 'box'}, h.form([{k: 'n', t: 'text', l: 'What for'}, {k: 'd', t: 'dt', l: 'When'}], o, tick, st)), h.el('div', {class: 'box'}, title, big)); tick(); setInterval(tick, 1000);
  }});

add({id: 'time-zone-converter', name: 'Time zone converter', cat: 'time', ic: '🌍', aud: 'cw', kw: 'time zone converter meeting planner what time is it in est pst gmt utc ist',
  desc: 'See a time in many places at once to plan calls, streams and launches across time zones.', type: 'custom',
  mount: function(root, h, st){
    var Z = ['Pacific/Honolulu', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'America/Sao_Paulo', 'UTC', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Africa/Lagos', 'Africa/Johannesburg', 'Europe/Moscow', 'Asia/Dubai', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Manila', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul', 'Australia/Sydney', 'Pacific/Auckland'];
    try { if (Intl.supportedValuesOf) Z = Intl.supportedValuesOf('timeZone'); } catch(e){}
    var mine = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', s = st.get(), picked = s.z || [mine, 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo'].filter(function(z, i, a){ return a.indexOf(z) === i; });
    var when = h.el('input', {type: 'datetime-local', 'aria-label': 'Time'}), now = new Date(); when.value = new Date(now.getTime() - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    var list = h.el('div', {class: 'list'}), sel = h.el('select', {'aria-label': 'Add a place'}); sel.appendChild(h.el('option', {value: '', text: '+ Add a place'})); Z.forEach(function(z){ sel.appendChild(h.el('option', {value: z, text: z.replace(/_/g, ' ').replace(/\//g, ' / ')})); });
    sel.addEventListener('change', function(){ if (sel.value && picked.indexOf(sel.value) < 0) { picked.push(sel.value); st.set({z: picked}); draw(); } sel.value = ''; });
    function draw(){ var t = new Date(when.value); list.replaceChildren(); if (isNaN(t)) return; picked.forEach(function(z, k){ var f; try { f = new Intl.DateTimeFormat(undefined, {timeZone: z, weekday: 'short', hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric', timeZoneName: 'short'}).format(t); } catch(e){ return; }
      var hr = +new Intl.DateTimeFormat('en-US', {timeZone: z, hour: 'numeric', hour12: false}).format(t) % 24, night = hr < 7 || hr >= 22;
      list.appendChild(h.el('div', {class: 'li'}, h.el('span', {text: night ? '🌙' : '☀️', 'aria-hidden': 'true'}), h.el('div', {class: 't'}, h.el('b', {text: z.split('/').pop().replace(/_/g, ' ') + (z === mine ? ' (you)' : '')}), h.el('div', {style: 'color:var(--soft)', text: f})), h.el('button', {class: 'btn g sm', type: 'button', text: '✕', 'aria-label': 'Remove ' + z, onclick: function(){ picked.splice(k, 1); st.set({z: picked}); draw(); }}))); }); }
    when.addEventListener('input', draw);
    root.append(h.el('div', {class: 'box'}, h.el('span', {class: 'lab', text: 'Time in your zone (' + mine + ')'}), h.el('div', {class: 'inp', style: 'margin-top:6px'}, when), h.el('div', {class: 'inp', style: 'margin-top:10px'}, sel)), list); draw();
  }});

add({id: 'stopwatch', name: 'Stopwatch', cat: 'time', ic: '⏱️', aud: 'csw', kw: 'stopwatch online lap timer',
  desc: 'A big, simple stopwatch with laps. Keeps running even if you switch apps.', type: 'custom',
  mount: function(root, h){
    var t0 = 0, acc = 0, run = false, raf, laps = [], big = h.el('div', {class: 'big-out', style: 'font-size:clamp(44px,14vw,80px);font-variant-numeric:tabular-nums'}), lb = h.el('div', {class: 'list'});
    function el(){ return acc + (run ? Date.now() - t0 : 0); }
    function f(ms){ var s = Math.floor(ms / 1000); return (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0') + '.' + String(Math.floor(ms % 1000 / 10)).padStart(2, '0'); }
    function loop(){ big.textContent = f(el()); if (run) raf = requestAnimationFrame(loop); }
    var go = h.el('button', {class: 'btn', type: 'button', text: '▶ Start', onclick: function(){ if (run) { acc = el(); run = false; go.textContent = '▶ Resume'; } else { t0 = Date.now(); run = true; go.textContent = '❚❚ Stop'; loop(); } }});
    var lap = h.el('button', {class: 'btn g', type: 'button', text: 'Lap', onclick: function(){ if (!el()) return; laps.unshift(el()); lb.prepend(h.el('div', {class: 'li'}, h.el('span', {class: 't', text: 'Lap ' + laps.length}), h.el('b', {class: 'mono', text: f(laps[0] - (laps[1] || 0))}), h.el('span', {class: 'mono', style: 'color:var(--dim)', text: f(laps[0])}))); }});
    root.append(h.el('div', {class: 'box'}, big, h.el('div', {class: 'btns'}, go, lap, h.el('button', {class: 'btn g', type: 'button', text: 'Reset', onclick: function(){ run = false; acc = 0; laps = []; lb.replaceChildren(); go.textContent = '▶ Start'; big.textContent = f(0); }}))), lb); big.textContent = f(0);
  }});

add({id: 'timer', name: 'Countdown timer', cat: 'time', ic: '⏲️', aud: 'csw', kw: 'timer online countdown minutes alarm kitchen timer',
  desc: 'Set a timer in one tap (1, 5, 10, 25 minutes or any time) with a chime when it ends.', type: 'custom',
  mount: function(root, h, st){
    var s0 = st.get(), left = (h.num(s0.m) > 0 ? h.num(s0.m) : 5) * 60000, end = 0, int = null, big = h.el('div', {class: 'big-out', style: 'font-size:clamp(48px,15vw,84px);font-variant-numeric:tabular-nums'});
    function show(){ var s = Math.max(0, Math.ceil(left / 1000)); big.textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); }
    function ring(){ try { var A = new (window.AudioContext || window.webkitAudioContext)(); for (var i = 0; i < 6; i++) { var os = A.createOscillator(), g = A.createGain(), t = A.currentTime + i * .45; os.frequency.value = i % 2 ? 880 : 1046; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .4); os.connect(g).connect(A.destination); os.start(t); os.stop(t + .42); } } catch(e){} if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]); }
    function tick(){ left = end - Date.now(); if (left <= 0) { left = 0; clearInterval(int); int = null; go.textContent = '▶ Start'; ring(); big.style.color = 'var(--acc)'; } show(); }
    var go = h.el('button', {class: 'btn', type: 'button', text: '▶ Start', onclick: function(){ if (int) { clearInterval(int); int = null; go.textContent = '▶ Resume'; return; } if (!left) return; big.style.color = ''; end = Date.now() + left; int = setInterval(tick, 200); go.textContent = '❚❚ Pause'; }});
    function set(m){ clearInterval(int); int = null; left = m * 60000; st.set({m: m}); go.textContent = '▶ Start'; big.style.color = ''; show(); }
    var custom = h.el('input', {type: 'text', inputmode: 'decimal', placeholder: 'Minutes', 'aria-label': 'Minutes'}); custom.addEventListener('change', function(){ var m = h.num(custom.value); if (m > 0) set(m); });
    root.append(h.el('div', {class: 'box'}, big, h.el('div', {class: 'seg', style: 'margin:8px 0'}, [1, 3, 5, 10, 15, 25, 30, 60].map(function(m){ return h.el('button', {type: 'button', text: m + ' min', onclick: function(){ set(m); }}); })), h.el('div', {class: 'inp'}, custom, h.el('em', {text: 'minutes'})), h.el('div', {class: 'btns'}, go, h.el('button', {class: 'btn g', type: 'button', text: 'Reset', onclick: function(){ set(st.get().m || 5); }}))));
    show(); if (s0.go) go.click();
  }});

add({id: 'time-calculator', name: 'Hours and minutes calculator', cat: 'time', ic: '🕐', aud: 'sw', kw: 'add time hours minutes calculator total time duration sum video length',
  desc: 'Add up times like 1:25 + 0:47 + 2:10, or find the time between a start and end time.', type: 'calc',
  fields: [{k: 'm', t: 'seg', l: 'Do', d: 'sum', ch: [['sum', 'Add up times'], ['span', 'Time between']]}, {k: 'x', t: 'area', l: 'Times (h:mm or m:ss), one per line', d: '1:25\n0:47\n2:10', rows: 4, show: function(o){ return o.m === 'sum'; }}, {k: 'a', t: 'time', l: 'Start', d: '09:15', show: function(o){ return o.m === 'span'; }}, {k: 'b', t: 'time', l: 'End', d: '17:40', show: function(o){ return o.m === 'span'; }}],
  run: function(v, h){
    if (v.m === 'span') { var p = function(t){ var m = /(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }, a = p(v.a), b = p(v.b); if (a == null || b == null) return null; var d = b - a; if (d < 0) d += 1440; return [['Time between', Math.floor(d / 60) + 'h ' + d % 60 + 'm'], ['In hours', h.n(d / 60, 2), false], ['In minutes', String(d), false]]; }
    var tot = 0; String(v.x).split(/[\n,+]+/).forEach(function(l){ l = l.trim(); if (!l) return; var parts = l.split(':').map(Number); if (parts.some(isNaN)) return; var s = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0] * 60; tot += s; });
    var H = Math.floor(tot / 3600), M = Math.floor(tot / 60) % 60, S = tot % 60;
    return [['Total', H + ':' + String(M).padStart(2, '0') + (S ? ':' + String(S).padStart(2, '0') : '')], ['In minutes', h.n(tot / 60, 2), false], ['In hours', h.n(tot / 3600, 3), false], 'Lines like 1:25 are read as hours:minutes; add seconds as 1:25:30. For video lengths (m:ss), read the total as minutes:seconds.'];
  }});

add({id: 'day-of-week', name: 'What day of the week?', cat: 'time', ic: '🗓️', aud: 'sw', kw: 'what day of the week was day finder calendar week number day of year',
  desc: 'Find the weekday of any date, plus its week number and day of the year.', type: 'calc',
  fields: [{k: 'd', t: 'date', l: 'Date', d: today, keep: false}],
  run: function(v, h){ var d = D(v.d); if (!d) return null; var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn); var wk = Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
    var doy = days(new Date(d.getFullYear(), 0, 1), d) + 1, leap = new Date(d.getFullYear(), 1, 29).getDate() === 29;
    return [['Day', d.toLocaleDateString(undefined, {weekday: 'long'})], ['Week number (ISO)', String(wk), false], ['Day of the year', doy + ' of ' + (leap ? 366 : 365), false], ['Leap year?', leap ? 'Yes' : 'No', false]]; }});

add({id: 'unix-timestamp', name: 'Unix timestamp converter', cat: 'dev', ic: '🕰️', aud: 'w', kw: 'unix timestamp epoch converter seconds milliseconds date iso 8601',
  desc: 'Turn a Unix timestamp into a readable date and back. Seconds or milliseconds, local time and UTC.', type: 'calc',
  fields: [{k: 'x', t: 'text', l: 'Timestamp or date', d: function(){ return String(Math.floor(Date.now() / 1000)); }, keep: false, ph: '1767225600 or 2026-12-08 14:30'}],
  run: function(v){ var s = String(v.x).trim(), d; if (/^-?\d{1,13}(\.\d+)?$/.test(s)) { var n = +s; d = new Date(Math.abs(n) < 1e11 ? n * 1000 : n); } else d = new Date(s); if (isNaN(d)) return [['Date', 'Type a timestamp or a date']];
    return [['Local time', d.toLocaleString(undefined, {dateStyle: 'full', timeStyle: 'long'})], ['UTC', d.toUTCString(), false], ['ISO 8601', d.toISOString(), false], ['Unix seconds', String(Math.floor(d / 1000)), false], ['Unix milliseconds', String(+d), false]]; }});
})();
