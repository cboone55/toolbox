/* Work and school builders (Dec 12): resume, cover letter, class schedule, screen recorder, camera and mic checks. Drafts stay in this browser only. */
(function(){
var add = TB.add.bind(TB);
function inp(h, id, lab, val, ph, on, area){ var c = area ? h.el('textarea', {id: id, class: 'ta', rows: area, placeholder: ph || ''}) : h.el('input', {id: id, type: 'text', placeholder: ph || '', autocomplete: 'off'}); c.value = val || ''; c.addEventListener('input', function(){ on(c.value); }); return h.el('div', {class: 'f' + (area ? ' w' : '')}, h.el('label', {for: id, text: lab}), area ? c : h.el('div', {class: 'inp'}, c)); }
function seg(h, lab, ch, v, fn){ var s = h.el('div', {class: 'seg', role: 'group', 'aria-label': lab}); ch.forEach(function(c){ var b = h.el('button', {type: 'button', 'aria-pressed': String(c[0] === v), text: c[1], onclick: function(){ s.querySelectorAll('button').forEach(function(z){ z.setAttribute('aria-pressed', String(z === b)); }); fn(c[0]); }}); s.appendChild(b); }); return h.el('div', {class: 'f w'}, h.el('span', {class: 'lab', text: lab}), s); }
function lines(s){ return String(s || '').split('\n').map(function(x){ return x.replace(/^\s*[-•*]\s*/, '').trim(); }).filter(Boolean); }
function fileName(s){ return (String(s || 'resume').trim() || 'resume').replace(/[\\/:*?"<>|]+/g, '').slice(0, 60); }

/* ---------- Resume ---------- */
var SAMPLE = {name: 'Jordan Rivera', title: 'Customer service and retail', email: 'jordan.rivera@example.com', phone: '(555) 010-2234', place: 'Columbus, OH', link: '',
  summary: 'Friendly, reliable high school senior with two years of part-time retail experience. Quick learner who stays calm with busy lines and enjoys helping customers find what they need.',
  exp: [{role: 'Sales Associate', org: 'Corner Market', dates: 'June 2025 – Present', pts: 'Help 80+ customers a shift at the register and on the floor\nTrained 3 new team members on opening and closing\nKept the produce section stocked and tidy'}, {role: 'Volunteer', org: 'City Food Bank', dates: 'Summers 2024 – 2025', pts: 'Sorted and packed food for 200 families a week'}],
  edu: [{school: 'Lincoln High School', deg: 'High school diploma, expected May 2027', dates: '', notes: 'GPA 3.6 · Honor roll'}],
  skills: 'Cash handling, Customer service, Microsoft Word and Excel, Spanish (conversational)', extra: 'Food handler certificate (2025)'};
function resumeBlocks(d, st){
  var B = [], R = function(s, b, i){ return {s: s, b: b, i: i}; };
  B.push({t: 'h', lv: 1, runs: [R(d.name || 'Your Name')]});
  var contact = [d.place, d.phone, d.email, d.link].filter(Boolean).join('  |  '); if (d.title) B.push({t: 'p', runs: [R(d.title, false, true)]}); if (contact) B.push({t: 'p', runs: [R(contact)]});
  if (d.summary) { B.push({t: 'h', lv: 2, runs: [R(st === 'classic' ? 'SUMMARY' : 'Summary')]}); B.push({t: 'p', runs: [R(d.summary)]}); }
  var ex = (d.exp || []).filter(function(e){ return e.role || e.org; });
  if (ex.length) { B.push({t: 'h', lv: 2, runs: [R(st === 'classic' ? 'EXPERIENCE' : 'Experience')]}); ex.forEach(function(e, k){ if (k) B.push({t: 'sp'}); B.push({t: 'p', runs: [R(e.role || '', true)].concat(e.org ? [R((e.role ? ', ' : '') + e.org)] : []).concat(e.dates ? [R('  ·  ' + e.dates, false, true)] : [])}); lines(e.pts).forEach(function(p){ B.push({t: 'p', runs: [R(p)], li: {n: null, d: 0}}); }); }); }
  var ed = (d.edu || []).filter(function(e){ return e.school || e.deg; });
  if (ed.length) { B.push({t: 'h', lv: 2, runs: [R(st === 'classic' ? 'EDUCATION' : 'Education')]}); ed.forEach(function(e, k){ if (k) B.push({t: 'sp'}); B.push({t: 'p', runs: [R(e.school || '', true)].concat(e.deg ? [R((e.school ? ', ' : '') + e.deg)] : []).concat(e.dates ? [R('  ·  ' + e.dates, false, true)] : [])}); lines(e.notes).forEach(function(p){ B.push({t: 'p', runs: [R(p)], li: {n: null, d: 0}}); }); }); }
  if (d.skills) { B.push({t: 'h', lv: 2, runs: [R(st === 'classic' ? 'SKILLS' : 'Skills')]}); B.push({t: 'p', runs: [R(d.skills.split(/\s*[,\n]\s*/).filter(Boolean).join('  ·  '))]}); }
  if (d.extra) { B.push({t: 'h', lv: 2, runs: [R(st === 'classic' ? 'CERTIFICATES AND ACTIVITIES' : 'Certificates and activities')]}); lines(d.extra).forEach(function(p){ B.push({t: 'p', runs: [R(p)], li: {n: null, d: 0}}); }); }
  return B;
}
add({id: 'resume-builder', name: 'Resume builder', cat: 'money', ic: '📄', aud: 'sw', kw: 'free resume builder no sign up resume maker pdf first job resume student resume template word',
  desc: 'Fill in a few boxes and get a clean, one-page resume as a PDF or Word file. Free, no sign-up, no watermark, and your details never leave your device.', type: 'custom', deps: ['docs.js'],
  mount: function(root, h, store){
    var d = store.get(); if (!d || !d.exp) d = {name: '', title: '', email: '', phone: '', place: '', link: '', summary: '', exp: [{}], edu: [{}], skills: '', extra: '', look: 'modern', paper: 'letter'};
    var save = h.debounce(function(){ store.set(d); }, 300), box = h.el('div');
    function set(k){ return function(v){ d[k] = v; save(); }; }
    function list(key, fields, label){ var wrap = h.el('div');
      function draw(){ wrap.replaceChildren(); (d[key] = d[key] || [{}]).forEach(function(e, i){ var card = h.el('div', {class: 'box', style: 'margin:8px 0'}, h.el('b', {text: label + ' ' + (i + 1)}), h.el('div', {class: 'row'}, fields.map(function(f){ return inp(h, key + i + f[0], f[1], e[f[0]], f[2], function(v){ e[f[0]] = v; save(); }, f[3]); })),
          d[key].length > 1 ? h.el('button', {class: 'btn g sm', type: 'button', text: 'Remove', onclick: function(){ d[key].splice(i, 1); save(); draw(); }}) : null); wrap.appendChild(card); });
        wrap.appendChild(h.el('button', {class: 'btn g sm', type: 'button', text: '+ Add ' + label.toLowerCase(), onclick: function(){ d[key].push({}); save(); draw(); }})); }
      draw(); return wrap; }
    function render(){
      box.replaceChildren(
        h.el('div', {class: 'box'}, h.el('h2', {style: 'font-size:17px;margin:0 0 8px', text: 'About you'}), h.el('div', {class: 'row'}, inp(h, 'rn', 'Full name', d.name, 'Jordan Rivera', set('name')), inp(h, 'rt', 'Headline (optional)', d.title, 'Customer service and retail', set('title')), inp(h, 're', 'Email', d.email, 'you@example.com', set('email')), inp(h, 'rp', 'Phone', d.phone, '', set('phone')), inp(h, 'rc', 'City, state', d.place, '', set('place')), inp(h, 'rl', 'Website or LinkedIn (optional)', d.link, '', set('link'))),
          inp(h, 'rs', 'Short summary (2 or 3 sentences)', d.summary, 'Who you are, what you are good at, and what you want next.', set('summary'), 3)),
        h.el('div', {class: 'box'}, h.el('h2', {style: 'font-size:17px;margin:0 0 8px', text: 'Experience'}), h.el('p', {class: 'note', text: 'Jobs, volunteering, clubs or big school projects all count. Start each point with an action word: led, built, helped, trained.'}), list('exp', [['role', 'Job title'], ['org', 'Where'], ['dates', 'When', 'June 2025 – Present'], ['pts', 'What you did (one per line)', '', 3]], 'Job')),
        h.el('div', {class: 'box'}, h.el('h2', {style: 'font-size:17px;margin:0 0 8px', text: 'Education'}), list('edu', [['school', 'School'], ['deg', 'Diploma, degree or course'], ['dates', 'When'], ['notes', 'Honors, GPA, activities (one per line)', '', 2]], 'School')),
        h.el('div', {class: 'box'}, h.el('h2', {style: 'font-size:17px;margin:0 0 8px', text: 'Skills and more'}), inp(h, 'rk', 'Skills (separate with commas)', d.skills, 'Excel, Spanish, customer service', set('skills'), 2), inp(h, 'rx', 'Certificates, awards, activities (one per line, optional)', d.extra, '', set('extra'), 2)),
        h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, seg(h, 'Look', [['modern', 'Modern'], ['classic', 'Classic']], d.look || 'modern', function(v){ d.look = v; save(); }), seg(h, 'Paper', [['letter', 'Letter'], ['a4', 'A4']], d.paper || 'letter', function(v){ d.paper = v; save(); })),
          h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save PDF', onclick: function(){ make('pdf'); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Save Word file', onclick: function(){ make('docx'); }}))),
        h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g sm', type: 'button', text: 'Fill with an example', onclick: function(){ if (d.name && !confirmClear()) return; d = JSON.parse(JSON.stringify(SAMPLE)); d.look = 'modern'; d.paper = 'letter'; store.set(d); render(); }}), h.el('button', {class: 'btn g sm', type: 'button', text: 'Clear everything', onclick: function(){ if (!confirmClear()) return; d = {exp: [{}], edu: [{}], look: d.look, paper: d.paper}; store.set(d); render(); }})));
    }
    var armed = 0; function confirmClear(){ if (Date.now() - armed < 4000) { armed = 0; return true; } armed = Date.now(); h.toast('Tap again to replace what you typed'); return false; }
    async function make(kind){
      if (!d.name) return h.toast('Add your name first');
      var B = resumeBlocks(d, d.look), nm = fileName(d.name) + ' resume';
      try {
        if (kind === 'docx') return h.save(await TB.doc.docx(B, h, {font: d.look === 'classic' ? 'Georgia' : 'Calibri', a4: d.paper === 'a4', color: d.look === 'classic' ? '000000' : '1F4E79', title: nm}), nm + '.docx');
        var r = await TB.doc.pdf(B, h, {serif: d.look === 'classic', accent: d.look === 'classic' ? [0, 0, 0] : [.12, .31, .47], rule: true, margin: 50, size: 10.5, gap: .35, lead: 1.35, a4: d.paper === 'a4', title: nm});
        h.save(new Blob([r.bytes], {type: 'application/pdf'}), nm + '.pdf'); if (r.pages > 1) h.toast('Your resume runs to ' + r.pages + ' pages. Most first resumes fit on one: trim a few points.');
      } catch(e){ h.toast('Couldn\'t make the file: ' + e.message); }
    }
    root.append(box, h.el('p', {class: 'note', text: 'What you type is kept only in this browser so you can come back and edit. Clear everything removes it. Tip: save as PDF to send; save as Word if a job site asks for .docx.'}));
    render();
  }});

/* ---------- Cover letter ---------- */
add({id: 'cover-letter-builder', name: 'Cover letter builder', cat: 'money', ic: '✉️', aud: 'sw', kw: 'cover letter generator free cover letter template maker pdf word job application letter',
  desc: 'Write a proper cover letter with a guided outline (why this job, what you bring, a strong close) and save it as a PDF or Word file.', type: 'custom', deps: ['docs.js'],
  mount: function(root, h, store){
    var d = store.get() || {}, save = h.debounce(function(){ store.set(d); }, 300), set = function(k){ return function(v){ d[k] = v; save(); }; };
    var GUIDE = [['open', 'Why you are writing', 'I\'m excited to apply for the Sales Associate job at Corner Market. I\'ve shopped there for years and love how friendly the team is.'], ['fit', 'What you bring (1 or 2 examples)', 'At my current job I help more than 80 customers a shift and trained three new team members, so I know how to keep a line moving and stay calm when it\'s busy.'], ['close', 'Your close', 'I\'d love to talk about how I can help. I\'m available weekends and after 3 PM on weekdays. Thank you for your time.']];
    async function make(kind){
      if (!d.name) return h.toast('Add your name first');
      var R = function(s, b){ return {s: s, b: b}; }, B = [{t: 'p', runs: [R(d.name, true)]}];
      [d.contact, new Date().toLocaleDateString(undefined, {year: 'numeric', month: 'long', day: 'numeric'})].forEach(function(x){ if (x) B.push({t: 'p', runs: [R(x)]}); });
      if (d.to) B.push({t: 'p', runs: [R(d.to)]});
      B.push({t: 'p', runs: [R((d.greet || 'Dear Hiring Manager') + ',')]});
      GUIDE.forEach(function(g){ String(d[g[0]] || '').split(/\n\s*\n/).forEach(function(p){ if (p.trim()) B.push({t: 'p', runs: [R(p.replace(/\s*\n\s*/g, ' ').trim())]}); }); });
      B.push({t: 'p', runs: [R('Sincerely,')]}); B.push({t: 'p', runs: [R(d.name)]});
      var nm = fileName(d.name) + ' cover letter';
      if (kind === 'docx') return h.save(await TB.doc.docx(B, h, {font: 'Calibri', title: nm}), nm + '.docx');
      var r = await TB.doc.pdf(B, h, {margin: 72, size: 11.5, gap: .9, title: nm}); h.save(new Blob([r.bytes], {type: 'application/pdf'}), nm + '.pdf');
    }
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, inp(h, 'cn', 'Your name', d.name, '', set('name')), inp(h, 'cc', 'Your email and phone', d.contact, 'you@example.com · (555) 010-2234', set('contact')), inp(h, 'ct', 'Company (and person, if you know them)', d.to, 'Corner Market', set('to')), inp(h, 'cg', 'Greeting', d.greet, 'Dear Hiring Manager', set('greet')))),
      h.el('div', {class: 'box'}, GUIDE.map(function(g){ return inp(h, 'c' + g[0], g[1], d[g[0]], g[2], set(g[0]), 4); }),
        h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save PDF', onclick: function(){ make('pdf'); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Save Word file', onclick: function(){ make('docx'); }}))),
      h.el('p', {class: 'note', text: 'Keep it under a page: three short paragraphs is plenty. Name the job and the company, give one real example, and say when you can start. Your draft is kept only in this browser.'}));
  }});

/* ---------- Class schedule ---------- */
var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], COLS = ['#4f7cff', '#ff7a59', '#2bb673', '#b26bff', '#f2b705', '#ff5c8a', '#14b8c4', '#8d6e63'];
function mins(t){ var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }
function clock(m, h24){ var hh = Math.floor(m / 60), mm = m % 60; return h24 ? hh + ':' + String(mm).padStart(2, '0') : ((hh + 11) % 12 + 1) + (mm ? ':' + String(mm).padStart(2, '0') : '') + (hh < 12 ? ' AM' : ' PM'); }
add({id: 'class-schedule-maker', name: 'Class schedule maker', cat: 'study', ic: '🗓️', aud: 's', kw: 'class schedule maker weekly timetable college schedule builder printable school timetable work schedule',
  desc: 'Add your classes (or shifts) and get a colorful weekly timetable to save as a picture for your lock screen or print.', type: 'custom',
  mount: function(root, h, store){
    var d = store.get(); if (!d || !Array.isArray(d.items)) d = {items: [{n: 'Biology', days: [0, 2, 4], s: '09:00', e: '09:50', r: 'Room 204'}, {n: 'Algebra II', days: [1, 3], s: '10:30', e: '11:45', r: 'Hall B'}, {n: 'Work', days: [5], s: '12:00', e: '17:00', r: ''}], week: 5, h24: false};
    var save = h.debounce(function(){ store.set(d); draw(); }, 200), listBox = h.el('div'), cv = h.el('canvas', {style: 'width:100%;border-radius:10px;box-shadow:0 1px 6px rgba(0,0,0,.15);background:#fff', 'aria-label': 'Your weekly schedule'});
    function rows(){ listBox.replaceChildren(); d.items.forEach(function(it, i){
      var dayBtns = h.el('div', {class: 'seg', role: 'group', 'aria-label': 'Days'}, DAYS.slice(0, d.week).map(function(dn, k){ var on = it.days.indexOf(k) >= 0, b = h.el('button', {type: 'button', 'aria-pressed': String(on), text: dn, onclick: function(){ var j = it.days.indexOf(k); j >= 0 ? it.days.splice(j, 1) : it.days.push(k); b.setAttribute('aria-pressed', String(j < 0)); save(); }}); return b; }));
      var t = function(k, lab){ var c = h.el('input', {type: 'time', id: 'cs' + k + i, value: it[k] || ''}); c.addEventListener('input', function(){ it[k] = c.value; save(); }); return h.el('div', {class: 'f'}, h.el('label', {for: 'cs' + k + i, text: lab}), h.el('div', {class: 'inp'}, c)); };
      listBox.appendChild(h.el('div', {class: 'box', style: 'margin:8px 0;border-left:6px solid ' + COLS[i % COLS.length]}, h.el('div', {class: 'row'}, inp(h, 'csn' + i, 'Class or shift', it.n, 'Biology', function(v){ it.n = v; save(); }), inp(h, 'csr' + i, 'Room (optional)', it.r, '', function(v){ it.r = v; save(); }), t('s', 'Starts'), t('e', 'Ends')), dayBtns,
        h.el('button', {class: 'btn g sm', type: 'button', text: 'Remove', style: 'margin-top:8px', onclick: function(){ d.items.splice(i, 1); save(); rows(); }}))); }); }
    function draw(){
      var it = d.items.filter(function(x){ return x.n && x.days.some(function(k){ return k < d.week; }) && mins(x.s) != null && mins(x.e) > mins(x.s); }), lo = 8 * 60, hi = 15 * 60;
      it.forEach(function(x){ lo = Math.min(lo, Math.floor(mins(x.s) / 60) * 60); hi = Math.max(hi, Math.ceil(mins(x.e) / 60) * 60); });
      var W = 1600, top = 90, left = 110, colW = (W - left - 20) / d.week, pxm = Math.max(1.2, Math.min(2.4, 900 / (hi - lo))), H = top + (hi - lo) * pxm + 30;
      cv.width = W; cv.height = H; var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.font = '600 34px -apple-system,"Segoe UI",Roboto,Arial'; x.fillStyle = '#222'; x.textBaseline = 'middle';
      x.fillText(d.title || 'My week', 24, 36);
      x.font = '600 24px -apple-system,"Segoe UI",Roboto,Arial'; DAYS.slice(0, d.week).forEach(function(dn, k){ x.fillStyle = '#444'; x.textAlign = 'center'; x.fillText(dn, left + colW * k + colW / 2, top - 20); });
      x.textAlign = 'right'; x.font = '20px -apple-system,"Segoe UI",Roboto,Arial';
      for (var m = lo; m <= hi; m += 60) { var y = top + (m - lo) * pxm; x.fillStyle = '#777'; x.fillText(clock(m, d.h24), left - 12, y); x.strokeStyle = '#e6e6e6'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(left, y); x.lineTo(W - 20, y); x.stroke(); }
      for (var k = 0; k <= d.week; k++) { x.strokeStyle = '#eee'; x.beginPath(); x.moveTo(left + colW * k, top); x.lineTo(left + colW * k, H - 30); x.stroke(); }
      x.textAlign = 'left';
      it.forEach(function(c){ var i = d.items.indexOf(c), col = COLS[i % COLS.length]; c.days.forEach(function(k){ if (k >= d.week) return; var y0 = top + (mins(c.s) - lo) * pxm, y1 = top + (mins(c.e) - lo) * pxm, x0 = left + colW * k + 5, w = colW - 10, hh = y1 - y0 - 2;
        x.fillStyle = col; x.beginPath(); if (x.roundRect) x.roundRect(x0, y0 + 1, w, hh, 10); else x.rect(x0, y0 + 1, w, hh); x.fill();
        x.save(); x.beginPath(); x.rect(x0, y0, w, hh); x.clip(); x.fillStyle = '#fff'; x.textBaseline = 'top'; x.font = '600 22px -apple-system,"Segoe UI",Roboto,Arial'; x.fillText(c.n, x0 + 10, y0 + 8, w - 20);
        x.font = '18px -apple-system,"Segoe UI",Roboto,Arial'; if (hh > 54) x.fillText(clock(mins(c.s), d.h24) + '–' + clock(mins(c.e), d.h24), x0 + 10, y0 + 36, w - 20); if (hh > 80 && c.r) x.fillText(c.r, x0 + 10, y0 + 60, w - 20); x.restore(); x.textBaseline = 'middle'; }); });
    }
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, inp(h, 'cst', 'Title', d.title, 'Spring semester', function(v){ d.title = v; save(); }), seg(h, 'Days', [[5, 'Mon–Fri'], [6, 'Mon–Sat'], [7, 'All week']], d.week, function(v){ d.week = v; save(); rows(); }), seg(h, 'Clock', [['12', '12-hour'], ['24', '24-hour']], d.h24 ? '24' : '12', function(v){ d.h24 = v === '24'; save(); }))),
      listBox, h.el('button', {class: 'btn g', type: 'button', text: '+ Add a class', onclick: function(){ var last = d.items[d.items.length - 1] || {}; d.items.push({n: '', days: [], s: last.e || '09:00', e: '', r: ''}); save(); rows(); }}),
      h.el('div', {class: 'box'}, cv, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save picture', onclick: function(){ h.blob(cv, 'image/png').then(function(b){ h.save(b, 'schedule.png'); }); }}))),
      h.el('p', {class: 'note', text: 'Your schedule is kept only in this browser. Classes that overlap show side by side in the same spot, so check for clashes.'}));
    rows(); draw();
  }});

/* ---------- Screen recorder (computers) ---------- */
add({id: 'screen-recorder', name: 'Screen recorder', cat: 'video', ic: '🖥️', aud: 'wc', kw: 'screen recorder online free record screen with audio no download record tab chrome tutorial recording',
  desc: 'Record your screen, a window or a browser tab, with your voice if you like, and save the video. No install, no watermark, no time limit.', type: 'custom',
  mount: function(root, h){
    var can = navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && window.MediaRecorder;
    if (!can) { root.append(h.el('div', {class: 'box'}, h.el('p', {text: 'Phone and tablet browsers can\'t record the screen.'}), h.el('p', {class: 'note', text: 'On iPhone or iPad: open Control Center and tap the Screen Recording button (add it in Settings › Control Center if you don\'t see it). On Android: swipe down twice and tap Screen record. Then use Shrink a video or Trim a video here to tidy it up.'}))); return; }
    var mic = true, rec = null, chunks = [], streams = [], t0 = 0, tick = 0;
    var micT = h.el('button', {type: 'button', class: 'tog', 'aria-pressed': 'true', onclick: function(){ mic = micT.getAttribute('aria-pressed') !== 'true'; micT.setAttribute('aria-pressed', String(mic)); }}, h.el('i'), 'Record my microphone too');
    var go = h.el('button', {class: 'btn', type: 'button', text: '● Start recording', onclick: function(){ rec ? stop() : start(); }}), time = h.el('b', {style: 'font-variant-numeric:tabular-nums'}), out = h.el('div', {class: 'outs'}), st = h.el('p', {class: 'status hide', 'aria-live': 'polite'});
    root.append(h.el('div', {class: 'box'}, micT, h.el('div', {class: 'btns'}, go, time), st, out), h.el('p', {class: 'note', text: 'Your browser asks what to share: the whole screen, one window or one tab. To include a tab\'s sound in Chrome or Edge, pick the tab and turn on "Share tab audio". The video is made on your computer and never uploaded.'}));
    function say(t, e){ st.className = 'status' + (t ? '' : ' hide') + (e ? ' err' : ''); st.textContent = t || ''; }
    async function start(){
      try {
        var scr = await navigator.mediaDevices.getDisplayMedia({video: {frameRate: 30}, audio: true}); streams = [scr];
        var tracks = scr.getVideoTracks(), auds = scr.getAudioTracks();
        if (mic) { try { var m = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); streams.push(m); auds = auds.concat(m.getAudioTracks()); } catch(e){ say('Microphone not available; recording the screen only.'); } }
        if (auds.length > 1) { var ac = new AudioContext(), dst = ac.createMediaStreamDestination(); auds.forEach(function(t){ ac.createMediaStreamSource(new MediaStream([t])).connect(dst); }); auds = dst.stream.getAudioTracks(); streams.push({getTracks: function(){ ac.close(); return []; }}); }
        var type = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].filter(function(t){ return MediaRecorder.isTypeSupported(t); })[0];
        rec = new MediaRecorder(new MediaStream(tracks.concat(auds)), type ? {mimeType: type, videoBitsPerSecond: 4e6} : undefined); chunks = [];
        rec.ondataavailable = function(e){ if (e.data.size) chunks.push(e.data); };
        rec.onstop = function(){ var b = new Blob(chunks, {type: rec.mimeType || 'video/webm'}), ext = /mp4/.test(b.type) ? 'mp4' : 'webm'; out.prepend(cardFor(b, 'screen-recording-' + new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-') + '.' + ext)); rec = null; go.textContent = '● Start recording'; clearInterval(tick); time.textContent = ''; say(ext === 'webm' ? 'Saved as WebM. If an app can\'t open it, try VLC, or Shrink a video here.' : ''); };
        tracks[0].addEventListener('ended', stop);
        rec.start(1000); t0 = Date.now(); go.textContent = '■ Stop'; say('Recording…'); tick = setInterval(function(){ var s = Math.floor((Date.now() - t0) / 1000); time.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 500);
      } catch(e){ streams.forEach(function(s){ s.getTracks().forEach(function(t){ t.stop(); }); }); rec = null; say(e && e.name === 'NotAllowedError' ? 'Sharing was cancelled.' : 'Couldn\'t start: ' + (e.message || e), !(e && e.name === 'NotAllowedError')); }
    }
    function stop(){ if (rec && rec.state !== 'inactive') rec.stop(); streams.forEach(function(s){ s.getTracks().forEach(function(t){ t.stop(); }); }); streams = []; }
    function cardFor(b, name){ var u = URL.createObjectURL(b); return h.el('div', {class: 'oc'}, h.el('video', {src: u, controls: true, playsinline: true}), h.el('div', {class: 'meta'}, h.el('span', {text: name}), h.el('b', {text: h.size(b.size)})), h.el('div', {class: 'btns', style: 'margin:0'}, h.el('button', {class: 'btn', type: 'button', text: 'Save', onclick: function(){ h.save(b, name); }}))); }
  }});

/* ---------- Camera and microphone checks ---------- */
add({id: 'webcam-test', name: 'Camera test', cat: 'video', ic: '📹', aud: 'wc', kw: 'webcam test camera test online check camera before zoom call test front camera resolution',
  desc: 'Check your camera before a video call or class: see yourself, switch cameras, and read the real picture size and frame rate.', type: 'custom',
  mount: function(root, h){
    var v = h.el('video', {playsinline: true, muted: true, autoplay: true, style: 'width:100%;border-radius:12px;background:#000;transform:scaleX(-1)'}), info = h.el('div', {class: 'res'}), st = h.el('p', {class: 'status hide'}), s = null, face = 'user', fr = 0, ft = 0;
    var go = h.el('button', {class: 'btn', type: 'button', text: 'Start camera', onclick: function(){ s ? off() : on(); }});
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'btns', style: 'margin-top:0'}, go, h.el('button', {class: 'btn g', type: 'button', text: 'Switch camera', onclick: function(){ face = face === 'user' ? 'environment' : 'user'; v.style.transform = face === 'user' ? 'scaleX(-1)' : ''; if (s) { off(); on(); } }}), h.el('button', {class: 'btn g', type: 'button', text: 'Take a snapshot', onclick: snap})), st, v, info), h.el('p', {class: 'note', text: 'Nothing is recorded or sent. Tip: light in front of you (not behind) and the camera at eye level look best on calls.'}));
    async function on(){ try { s = await navigator.mediaDevices.getUserMedia({video: {facingMode: face, width: {ideal: 1920}, height: {ideal: 1080}}, audio: false}); v.srcObject = s; go.textContent = 'Stop camera'; st.className = 'status hide'; count(); } catch(e){ st.className = 'status err'; st.textContent = e && e.name === 'NotAllowedError' ? 'Camera access was blocked. Allow the camera for this site in your browser settings and try again.' : e && e.name === 'NotFoundError' ? 'No camera was found.' : 'The camera could not start: ' + (e.message || e); s = null; } }
    function off(){ if (s) s.getTracks().forEach(function(t){ t.stop(); }); s = null; v.srcObject = null; go.textContent = 'Start camera'; }
    function count(){ fr = 0; ft = performance.now(); var cb = function(){ if (!s) return; fr++; var dt = performance.now() - ft; if (dt > 1000) { var tr = s.getVideoTracks()[0], set = tr.getSettings(); info.replaceChildren(h.stats([['Picture', v.videoWidth + ' × ' + v.videoHeight], ['Frame rate', Math.round(fr * 1000 / dt) + ' fps'], ['Camera', tr.label || '—']])); fr = 0; ft = performance.now(); } v.requestVideoFrameCallback ? v.requestVideoFrameCallback(cb) : requestAnimationFrame(cb); }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(cb) : requestAnimationFrame(cb); }
    function snap(){ if (!s || !v.videoWidth) return h.toast('Start the camera first'); var c = h.canvas(v.videoWidth, v.videoHeight), x = c.getContext('2d'); if (face === 'user') { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0); h.blob(c, 'image/jpeg', .92).then(function(b){ h.save(b, 'snapshot.jpg'); }); }
    window.addEventListener('pagehide', off);
  }});

add({id: 'mic-test', name: 'Microphone test', cat: 'video', ic: '🎙️', aud: 'wc', kw: 'mic test online microphone test check mic before call is my mic working headset test',
  desc: 'Check that your microphone works before a call: watch the level move as you talk, then hear a 5-second playback.', type: 'custom',
  mount: function(root, h){
    var bar = h.el('div', {style: 'height:22px;border-radius:11px;background:var(--line);overflow:hidden'}, h.el('i', {style: 'display:block;height:100%;width:0;background:#2bb673;transition:width .05s'})), lab = h.el('p', {class: 'note', text: ''}), st = h.el('p', {class: 'status hide'}), s = null, ac = null, raf = 0, peak = 0;
    var go = h.el('button', {class: 'btn', type: 'button', text: 'Start mic test', onclick: function(){ s ? off() : on(); }}), recB = h.el('button', {class: 'btn g', type: 'button', text: 'Record 5 seconds and play back', onclick: rec5}), outs = h.el('div', {class: 'outs'});
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'btns', style: 'margin-top:0'}, go, recB), st, bar, lab, outs), h.el('p', {class: 'note', text: 'Nothing is uploaded. If the bar doesn\'t move, check the mute switch on your headset and that this browser is allowed to use the microphone.'}));
    async function on(){ try { s = await navigator.mediaDevices.getUserMedia({audio: true}); ac = new (window.AudioContext || window.webkitAudioContext)(); var an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(s).connect(an); var buf = new Float32Array(an.fftSize); go.textContent = 'Stop'; st.className = 'status hide';
      (function loop(){ an.getFloatTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i]; var rms = Math.sqrt(sum / buf.length), db = 20 * Math.log10(rms || 1e-6), pct = Math.max(0, Math.min(100, (db + 60) * 100 / 60)); peak = Math.max(peak * .97, pct); bar.firstChild.style.width = pct + '%'; bar.firstChild.style.background = pct > 92 ? '#e5484d' : '#2bb673'; lab.textContent = peak < 8 ? 'Very quiet: is the mic muted, or far away?' : peak > 95 ? 'Very loud: you may sound distorted. Move back a little.' : 'Working. Talk normally and the bar should reach about the middle.'; raf = requestAnimationFrame(loop); })();
      lab.textContent = 'Using: ' + (s.getAudioTracks()[0].label || 'your microphone'); } catch(e){ st.className = 'status err'; st.textContent = e && e.name === 'NotAllowedError' ? 'Microphone access was blocked. Allow it for this site in your browser settings.' : 'The microphone could not start: ' + (e.message || e); s = null; } }
    function off(){ cancelAnimationFrame(raf); if (s) s.getTracks().forEach(function(t){ t.stop(); }); if (ac) ac.close(); s = null; ac = null; go.textContent = 'Start mic test'; bar.firstChild.style.width = 0; }
    async function rec5(){ try { if (!s) await on(); if (!s) return; var r = new MediaRecorder(s), ch = []; r.ondataavailable = function(e){ ch.push(e.data); }; r.onstop = function(){ var b = new Blob(ch, {type: r.mimeType}); outs.replaceChildren(h.el('div', {class: 'oc'}, h.el('audio', {src: URL.createObjectURL(b), controls: true, autoplay: true}))); recB.disabled = false; recB.textContent = 'Record 5 seconds and play back'; }; r.start(); recB.disabled = true; var n = 5; recB.textContent = 'Recording… 5'; var iv = setInterval(function(){ n--; recB.textContent = 'Recording… ' + n; if (!n) { clearInterval(iv); r.stop(); } }, 1000); } catch(e){ h.toast('Recording isn\'t available in this browser'); } }
    window.addEventListener('pagehide', off);
  }});
})();
