/* Toolbox core: one shell for every tool. A tool is a plain object passed to TB.add();
   its `type` picks a runner here (text, calc, gen, file, custom, conv). Nothing leaves the device. */
(function(){
'use strict';
var TB = window.TB = window.TB || {};
TB.base = (function(){ var m = document.querySelector('meta[name="tb-base"]'); return m ? m.content : ''; })();
TB.defs = TB.defs || {};
TB.add = function(d){ TB.defs[d.id] = d; };

/* ---------- small helpers ---------- */
function el(tag, a){
  var e = document.createElement(tag), k;
  if (a) for (k in a){
    var v = a[k]; if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.slice(0,2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
  return e;
}
function add(e, c){
  if (c == null || c === false) return;
  if (Array.isArray(c)) { c.forEach(function(x){ add(e, x); }); return; }
  e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
}
var esc = function(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
var touch = window.matchMedia && matchMedia('(pointer:coarse)').matches;

var toastT;
function toast(msg){
  var t = document.querySelector('.toast') || document.body.appendChild(el('div', {class:'toast', role:'status', 'aria-live':'polite'}));
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(function(){ t.classList.remove('on'); }, 1600);
}
function copy(text, what){
  var done = function(){ toast((what || 'Copied') + ' ✓'); };
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(done, function(){ fallback(); });
  fallback();
  function fallback(){
    var ta = el('textarea', {style:'position:fixed;top:0;left:0;opacity:0'}); ta.value = text;
    document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch(e){ toast('Press and hold to copy'); }
    ta.remove();
  }
}
function download(blob, name){
  var u = URL.createObjectURL(blob), a = el('a', {href:u, download:name});
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(u); }, 60000);
}
/* Save: on a phone the share sheet offers "Save Image" / "Save to Files"; on a computer it downloads. */
function save(blob, name){
  var files = Array.isArray(blob) ? blob : [new File([blob], name, {type: blob.type})];
  if (touch && navigator.canShare && navigator.canShare({files: files})) {
    return navigator.share({files: files}).catch(function(e){ if (e && e.name !== 'AbortError') files.forEach(function(f){ download(f, f.name); }); });
  }
  files.forEach(function(f, i){ setTimeout(function(){ download(f, f.name); }, i * 350); });
  toast(files.length > 1 ? 'Saving ' + files.length + ' files to your downloads' : 'Saved to your downloads');
}
function size(b){ if (b < 1024) return b + ' B'; if (b < 1048576) return (b/1024).toFixed(b < 10240 ? 1 : 0) + ' KB'; if (b < 1073741824) return (b/1048576).toFixed(1) + ' MB'; return (b/1073741824).toFixed(2) + ' GB'; }
function n(x, dp){
  if (x == null || !isFinite(x)) return '—';
  var auto = dp == null;
  if (auto) dp = Math.abs(x) >= 1000 ? 2 : Math.abs(x) >= 1 ? 4 : 6;
  if (x !== 0 && (Math.abs(x) >= 1e15 || (auto && Math.abs(x) < Math.pow(10, -dp)))) return x.toExponential(4).replace('e+', ' × 10^').replace('e-', ' × 10^-');
  return x.toLocaleString(undefined, {maximumFractionDigits: dp});
}
var CUR = (function(){
  var l = (navigator.language || 'en-US'), r = (l.split('-')[1] || '').toUpperCase();
  var m = {US:'USD',GB:'GBP',CA:'CAD',AU:'AUD',NZ:'NZD',IN:'INR',JP:'JPY',CN:'CNY',KR:'KRW',PH:'PHP',TH:'THB',SG:'SGD',MX:'MXN',BR:'BRL',ZA:'ZAR',CH:'CHF',SE:'SEK',NO:'NOK',DK:'DKK',PL:'PLN',IE:'EUR',DE:'EUR',FR:'EUR',ES:'EUR',IT:'EUR',NL:'EUR',BE:'EUR',AT:'EUR',PT:'EUR',FI:'EUR',GR:'EUR'};
  return m[r] || 'USD';
})();
function money(x, dp){
  if (x == null || !isFinite(x)) return '—';
  try { return x.toLocaleString(undefined, {style:'currency', currency: CUR, maximumFractionDigits: dp == null ? 2 : dp, minimumFractionDigits: dp == null ? 2 : dp}); }
  catch(e){ return '$' + x.toFixed(2); }
}
function num(v){ if (typeof v === 'number') return v; if (v == null) return NaN; v = String(v).replace(/[,\s$€£¥%]/g, ''); return v === '' ? NaN : Number(v); }
function store(id){
  var k = 'tb.o.' + id;
  return {
    get: function(){ try { return JSON.parse(localStorage.getItem(k)) || {}; } catch(e){ return {}; } },
    set: function(o){ try { localStorage.setItem(k, JSON.stringify(o)); } catch(e){} }
  };
}
function debounce(f, ms){ var t; return function(){ var a = arguments, s = this; clearTimeout(t); t = setTimeout(function(){ f.apply(s, a); }, ms); }; }
function blobOf(c, type, q){ return new Promise(function(res, rej){ c.toBlob(function(b){ b ? res(b) : rej(new Error('Could not make the file')); }, type || 'image/png', q); }); }
function loadImg(file){
  return new Promise(function(res, rej){
    var u = URL.createObjectURL(file), im = new Image();
    im.onload = function(){ res(im); };
    im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('This browser can\'t open that picture.' + (/heic|heif/i.test(file.type + file.name) ? ' HEIC photos open in Safari on iPhone and Mac.' : ''))); };
    im.src = u;
  });
}
function canvas(w, h){ var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function base(name){ return String(name || 'file').replace(/\.[^.]+$/, '').replace(/[^\w\- ]+/g, '').trim().slice(0, 60) || 'file'; }
function readText(f){ return new Promise(function(res, rej){ var r = new FileReader(); r.onload = function(){ res(r.result); }; r.onerror = rej; r.readAsText(f); }); }
function readBuf(f){ return f.arrayBuffer ? f.arrayBuffer() : new Promise(function(res, rej){ var r = new FileReader(); r.onload = function(){ res(r.result); }; r.onerror = rej; r.readAsArrayBuffer(f); }); }
function loadScript(src){
  if (src.charAt(0) === '/' && src.charAt(1) !== '/') src = TB.base + src;
  TB._ls = TB._ls || {};
  return TB._ls[src] || (TB._ls[src] = new Promise(function(res, rej){ var s = el('script', {src: src}); s.onload = res; s.onerror = function(){ rej(new Error('Could not load part of this tool. Check your connection.')); }; document.head.appendChild(s); }));
}

/* ---------- option controls ---------- */
function ctl(f, val, change){
  var id = 'f-' + f.k, wrap = el('div', {class: 'f' + (f.wide || f.t === 'area' || f.t === 'seg' && f.ch.length > 3 ? ' w' : '')}), c;
  var lab = f.l ? el('label', {for: id, text: f.l}) : null;
  if (f.t === 'seg') {
    lab = f.l ? el('span', {class: 'lab', id: id + '-l', text: f.l}) : null;
    c = el('div', {class: 'seg', role: 'group', 'aria-labelledby': f.l ? id + '-l' : null});
    f.ch.forEach(function(o){
      var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o;
      var b = el('button', {type: 'button', 'aria-pressed': String(v) === String(val) ? 'true' : 'false', text: t, onclick: function(){
        c.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true'); change(f.k, v);
      }});
      c.appendChild(b);
    });
  } else if (f.t === 'check') {
    lab = null;
    c = el('button', {type: 'button', class: 'tog', 'aria-pressed': val ? 'true' : 'false', onclick: function(){
      var on = c.getAttribute('aria-pressed') !== 'true'; c.setAttribute('aria-pressed', on ? 'true' : 'false'); change(f.k, on);
    }}, el('i'), f.l);
  } else if (f.t === 'range') {
    var out = el('output', {text: fmtR(val)}), r = el('input', {type: 'range', id: id, min: f.min, max: f.max, step: f.step || 1, value: val});
    function fmtR(v){ return (f.fmt ? f.fmt(+v) : v) + (f.u || ''); }
    r.addEventListener('input', function(){ out.textContent = fmtR(r.value); change(f.k, +r.value); });
    c = el('div', {class: 'rng'}, r, out);
  } else if (f.t === 'area') {
    c = el('textarea', {id: id, class: 'ta' + (f.mono ? ' mono' : ''), rows: f.rows || 5, placeholder: f.ph || '', spellcheck: f.spell ? 'true' : 'false'});
    c.value = val == null ? '' : val;
    c.addEventListener('input', function(){ change(f.k, c.value); });
  } else {
    var box = el('div', {class: 'inp'});
    if (f.t === 'sel') {
      c = el('select', {id: id});
      f.ch.forEach(function(o){ var v = Array.isArray(o) ? o[0] : o; c.appendChild(el('option', {value: v, text: Array.isArray(o) ? o[1] : o, selected: String(v) === String(val)})); });
      var sc = c; c.addEventListener('change', function(){ change(f.k, sc.value); });
    } else {
      var typ = {num: 'text', int: 'text', date: 'date', time: 'time', dt: 'datetime-local', color: 'color', text: 'text', url: 'url', email: 'email', tel: 'tel', pw: 'text'}[f.t || 'num'] || 'text';
      c = el('input', {id: id, type: typ, placeholder: f.ph || '', autocomplete: 'off', autocapitalize: f.t === 'text' ? null : 'off', spellcheck: 'false',
        inputmode: f.t === 'int' ? 'numeric' : (!f.t || f.t === 'num') ? 'decimal' : f.t === 'url' ? 'url' : null});
      c.value = val == null ? '' : val;
      var ic = c; c.addEventListener('input', function(){ change(f.k, ic.value); });
    }
    box.appendChild(c);
    if (f.u) box.appendChild(el('em', {text: f.u}));
    c = box;
  }
  if (lab) wrap.appendChild(lab);
  wrap.appendChild(c);
  if (f.hint) wrap.appendChild(el('small', {class: 'note', style: 'margin:0', text: f.hint}));
  return wrap;
}
function defaults(fields, saved){
  var o = {};
  (fields || []).forEach(function(f){
    var d = typeof f.d === 'function' ? f.d() : f.d;
    o[f.k] = (f.keep !== false && saved && f.k in saved && f.t !== 'area') ? saved[f.k] : d;
  });
  return o;
}
function form(fields, o, onchange, st){
  var box = el('div', {class: 'row'}), items = {};
  (fields || []).forEach(function(f){
    var w = ctl(f, o[f.k], function(k, v){ o[k] = v; sync(); if (st) st.set(o); onchange(k); });
    items[f.k] = w; box.appendChild(w);
  });
  function sync(){ (fields || []).forEach(function(f){ if (f.show) items[f.k].classList.toggle('hide', !f.show(o)); }); }
  sync();
  return box;
}
function stats(rows){
  var r = el('div', {class: 'res'});
  rows.forEach(function(x, i){
    if (x == null) return;
    if (typeof x === 'string') { r.appendChild(el('p', {class: 'note', style: 'grid-column:1/-1;margin:2px 0', text: x})); return; }
    if (x.table) { r.appendChild(el('div', {class: 'scroll', style: 'grid-column:1/-1'}, table(x.table))); return; }
    if (x.node) { r.appendChild(el('div', {style: 'grid-column:1/-1'}, x.node)); return; }
    var s = el('div', {class: 'stat' + ((x[2] || (i === 0 && x[2] !== false && rows.big !== false)) ? ' big' : '')}, el('small', {text: x[0]}), el('b', {text: x[1]}));
    if (x[3] !== false && x[1] !== '—') { s.style.cursor = 'pointer'; s.title = 'Tap to copy'; s.addEventListener('click', function(){ copy(String(x[1])); }); }
    r.appendChild(s);
  });
  return r;
}
function table(t){
  var tb = el('table', {class: 'tb'});
  if (t.head) tb.appendChild(el('thead', null, el('tr', null, t.head.map(function(h){ return el('th', {text: h}); }))));
  tb.appendChild(el('tbody', null, t.rows.map(function(r){ return el('tr', null, r.map(function(c){ return el('td', {text: c}); })); })));
  return tb;
}

var H = TB.h = {el: el, esc: esc, toast: toast, copy: copy, save: save, download: download, size: size, n: n, money: money, num: num, store: store,
  debounce: debounce, blob: blobOf, loadImg: loadImg, canvas: canvas, base: base, readText: readText, readBuf: readBuf, loadScript: loadScript,
  form: form, defaults: defaults, stats: stats, table: table, touch: touch, cur: CUR};

/* ---------- runners ---------- */
var R = TB.runners = {};

/* text: type or paste text, get text (and/or numbers) back as you type */
R.text = function(root, d){
  var st = store(d.id), o = defaults(d.opts, st.get());
  var ta = el('textarea', {class: 'ta' + (d.mono ? ' mono' : ''), rows: d.rows || 7, placeholder: d.ph || 'Type or paste your text here', 'aria-label': d.inLabel || 'Your text', spellcheck: d.spell ? 'true' : 'false'});
  var outBox = el('div'), statBox = el('div');
  var outTa = d.run && d.out !== 'html' && d.out !== 'none' ? el('textarea', {class: 'ta' + (d.mono || d.outMono ? ' mono' : ''), rows: d.outRows || 7, readonly: true, 'aria-label': 'Result'}) : null;
  var outHtml = d.out === 'html' ? el('div', {class: 'box', style: 'margin:0;overflow-wrap:anywhere'}) : null;
  var last = '';
  var go = debounce(run, 90);
  function run(){
    var s = ta.value, r;
    try { r = d.run ? d.run(s, o, H) : null; } catch(e){ r = {err: e.message}; }
    if (r && r.err) { if (outTa) outTa.value = ''; statBox.replaceChildren(el('p', {class: 'err', text: r.err})); return; }
    var txt = r && typeof r === 'object' ? r.text : r;
    if (outTa) { last = txt == null ? '' : txt; outTa.value = last; }
    if (outHtml) { if (r && r.html && r.html.nodeType) outHtml.replaceChildren(r.html); else outHtml.innerHTML = r && r.html != null ? r.html : (txt || ''); last = txt || ''; }
    var sr = d.stats ? d.stats(s, o, H) : (r && r.stats);
    statBox.replaceChildren(sr ? stats(sr) : '');
  }
  ta.addEventListener('input', go);
  var tools = el('div', {class: 'btns', style: 'margin-top:10px'},
    d.sample ? el('button', {class: 'btn g sm', type: 'button', text: 'Try an example', onclick: function(){ ta.value = typeof d.sample === 'function' ? d.sample() : d.sample; run(); }}) : null,
    navigator.clipboard && navigator.clipboard.readText ? el('button', {class: 'btn g sm', type: 'button', text: 'Paste', onclick: function(){ navigator.clipboard.readText().then(function(t){ ta.value = t; run(); }, function(){ toast('Press and hold in the box to paste'); }); }}) : null,
    d.file ? fileBtn(d.file, function(t){ ta.value = t; run(); }) : null,
    el('button', {class: 'btn g sm', type: 'button', text: 'Clear', onclick: function(){ ta.value = ''; run(); ta.focus(); }}));
  root.appendChild(el('div', {class: 'box'}, ta, tools, d.opts ? el('div', {style: 'margin-top:14px'}, form(d.opts, o, run, st)) : null));
  if (d.stats && !d.run) root.appendChild(statBox);
  if (outTa || outHtml) {
    root.appendChild(el('div', {class: 'box'}, el('div', {class: 'lab', style: 'margin-bottom:8px', text: d.outLabel || 'Result'}), outTa || outHtml,
      el('div', {class: 'btns'},
        el('button', {class: 'btn', type: 'button', text: 'Copy', onclick: function(){ copy(last); }}),
        el('button', {class: 'btn g', type: 'button', text: 'Save as file', onclick: function(){ save(new Blob([last], {type: (d.saveType || 'text/plain') + ';charset=utf-8'}), (d.saveName || d.id) + '.' + (d.ext || 'txt')); }}))));
    if (d.run && d.stats) root.appendChild(statBox); else root.appendChild(statBox);
  }
  run();
};
function fileBtn(accept, cb){
  var inp = el('input', {type: 'file', accept: accept, class: 'vh', 'aria-label': 'Open a file'});
  inp.addEventListener('change', function(){ if (inp.files[0]) readText(inp.files[0]).then(cb); inp.value = ''; });
  return el('label', {class: 'btn g sm', style: 'cursor:pointer'}, 'Open file', inp);
}

/* calc: fill a few boxes, answers update as you type */
R.calc = function(root, d){
  var st = store(d.id), o = defaults(d.fields, st.get());
  var res = el('div');
  function run(){
    var v = {}, k;
    for (k in o) v[k] = o[k];
    (d.fields || []).forEach(function(f){ if (!f.t || f.t === 'num' || f.t === 'int') v[f.k] = num(o[f.k]); });
    var r;
    try { r = d.run(v, H); } catch(e){ r = [e.message]; }
    if (!r || !r.length) r = [[d.empty || 'Answer', '—']];
    res.replaceChildren(stats(r));
  }
  root.appendChild(el('div', {class: 'box'}, form(d.fields, o, debounce(run, 60), st)));
  root.appendChild(el('div', {class: 'box', 'aria-live': 'polite'}, res));
  run();
};

/* gen: pick options, get something new each tap */
R.gen = function(root, d){
  var st = store(d.id), o = defaults(d.opts, st.get());
  var out = el('div', {'aria-live': 'polite'}), cur = '';
  function run(){
    var r;
    try { r = d.run(o, H); } catch(e){ r = {err: e.message}; }
    out.replaceChildren();
    if (r && r.err) { out.appendChild(el('p', {class: 'err', text: r.err})); return; }
    if (r && r.node) { out.appendChild(r.node); cur = r.text || ''; return; }
    if (Array.isArray(r)) {
      cur = r.join('\n');
      out.appendChild(el('div', {class: 'list'}, r.map(function(x){
        return el('div', {class: 'li'}, el('div', {class: 't' + (d.mono ? ' mono' : ''), text: x}), el('button', {class: 'btn g sm', type: 'button', text: 'Copy', onclick: function(){ copy(x); }}));
      })));
    } else {
      cur = String(r);
      out.appendChild(d.long ? el('textarea', {class: 'ta' + (d.mono ? ' mono' : ''), rows: 8, readonly: true, 'aria-label': 'Result'}, cur) : el('div', {class: 'big-out' + (d.mono ? ' mono' : ''), text: cur}));
      if (d.long) out.lastChild.value = cur;
    }
  }
  if (d.opts) root.appendChild(el('div', {class: 'box'}, form(d.opts, o, run, st)));
  root.appendChild(el('div', {class: 'box'}, out, el('div', {class: 'btns'},
    el('button', {class: 'btn', type: 'button', text: d.again || 'Make another', onclick: run}),
    d.noCopy ? null : el('button', {class: 'btn g', type: 'button', text: Array.isArray(cur) ? 'Copy all' : 'Copy', onclick: function(){ copy(cur); }}))));
  run();
};

/* file: pick files, get new files back. run(files, o, ui) */
R.file = function(root, d){
  var st = store(d.id), o = defaults(d.opts, st.get()), files = [];
  var inp = el('input', {type: 'file', accept: d.accept || '', multiple: d.multi ? true : null, class: 'vh', id: 'pickf'});
  var pick = el('label', {class: 'pick', for: 'pickf'}, el('div', {class: 'plus', 'aria-hidden': 'true', text: '+'}), el('b', {text: d.pick || 'Pick a file'}), el('span', {text: d.pickSub || 'Stays on your device'}));
  var status = el('p', {class: 'status hide', 'aria-live': 'polite'}), bar = el('div', {class: 'bar hide'}, el('i')), outs = el('div', {class: 'outs'});
  var allBtn = el('button', {class: 'btn hide', type: 'button', text: 'Save all', onclick: function(){ save(results.map(function(r){ return new File([r.b], r.name, {type: r.b.type}); })); }});
  var results = [], runId = 0;
  var ui = {
    status: function(t, isErr){ status.classList.toggle('hide', !t); status.className = 'status' + (t ? '' : ' hide') + (isErr ? ' err' : ''); status.textContent = t || ''; },
    progress: function(p){ bar.classList.toggle('hide', p == null); if (p != null) bar.firstChild.style.width = Math.round(p * 100) + '%'; },
    clear: function(){ outs.replaceChildren(); results = []; allBtn.classList.add('hide'); },
    node: function(nd){ outs.appendChild(nd); return nd; },
    out: function(b, name, opt){
      opt = opt || {};
      results.push({b: b, name: name});
      var card = el('div', {class: 'oc'}), u = URL.createObjectURL(b);
      var kind = opt.preview || (/^image\//.test(b.type) ? 'img' : /^video\//.test(b.type) ? 'video' : /^audio\//.test(b.type) ? 'audio' : 'none');
      if (kind === 'img') card.appendChild(el('img', {src: u, alt: opt.alt || 'Result: ' + name}));
      if (kind === 'video') card.appendChild(el('video', {src: u, controls: true, playsinline: true, muted: true}));
      if (kind === 'audio') card.appendChild(el('audio', {src: u, controls: true}));
      card.appendChild(el('div', {class: 'meta'}, el('span', {text: name}), el('b', {text: (opt.info ? opt.info + ' · ' : '') + size(b.size)})));
      if (opt.note) card.appendChild(el('p', {class: 'note', style: 'margin:0', text: opt.note}));
      card.appendChild(el('div', {class: 'btns', style: 'margin:0'},
        el('button', {class: 'btn', type: 'button', text: opt.saveText || 'Save', onclick: function(){ save(b, name); }}),
        opt.open ? el('a', {class: 'btn g', href: u, target: '_blank', rel: 'noopener', text: 'Open'}) : null));
      outs.appendChild(card);
      allBtn.classList.toggle('hide', results.length < 2);
      return card;
    },
    o: o, runId: function(){ return runId; }
  };
  function run(){
    if (!files.length) return;
    var my = ++runId;
    ui.clear(); ui.status(d.working || 'Working…'); ui.progress(null);
    /* a run that was replaced (new file or option) must not add its late results to the new run's */
    var mine = {}; Object.keys(ui).forEach(function(k){ mine[k] = typeof ui[k] !== 'function' || k === 'runId' ? ui[k] : function(){ return my === runId ? ui[k].apply(ui, arguments) : (k === 'out' || k === 'node' ? document.createElement('div') : undefined); }; });
    Promise.resolve().then(function(){ return d.run(files, o, mine, H, function(){ return my !== runId; }); })
      .then(function(msg){ if (my === runId) { ui.status(typeof msg === 'string' ? msg : ''); ui.progress(null); } })
      .catch(function(e){ if (my === runId) { ui.progress(null); ui.status(e && e.message || 'Something went wrong with that file.', true); } });
  }
  function take(list){
    files = Array.prototype.slice.call(list || []);
    if (d.max) files = files.slice(0, d.max);
    if (!files.length) return;
    pick.querySelector('b').textContent = files.length > 1 ? files.length + ' files picked' : files[0].name;
    pick.querySelector('span').textContent = 'Tap to pick ' + (d.multi ? 'others' : 'another');
    if (d.onPick) d.onPick(files, o, ui, H);
    run();
  }
  inp.addEventListener('change', function(){ take(inp.files); inp.value = ''; });
  ['dragenter', 'dragover'].forEach(function(t){ pick.addEventListener(t, function(e){ e.preventDefault(); pick.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function(t){ pick.addEventListener(t, function(e){ e.preventDefault(); pick.classList.remove('over'); if (t === 'drop') take(e.dataTransfer.files); }); });
  root.appendChild(pick); root.appendChild(inp);
  if (d.opts) root.appendChild(el('div', {class: 'box'}, form(d.opts, o, debounce(run, 250), st)));
  root.appendChild(status); root.appendChild(bar); root.appendChild(outs);
  root.appendChild(el('div', {class: 'btns'}, allBtn));
  if (d.setup) d.setup(root, o, ui, H);
};

R.custom = function(root, d){ d.mount(root, H, store(d.id)); };

/* ---------- mount + home search ---------- */
TB.mount = function(id){
  var d = TB.defs[id], root = document.getElementById('tool');
  if (!d || !root) return;
  root.replaceChildren();
  try { R[d.type](root, d); }
  catch(e){ root.appendChild(el('p', {class: 'err', text: 'This tool could not start in this browser: ' + e.message})); }
  try { var r = JSON.parse(localStorage.getItem('tb.recent') || '[]').filter(function(x){ return x !== id; }); r.unshift(id); localStorage.setItem('tb.recent', JSON.stringify(r.slice(0, 8))); } catch(e){}
};

TB.home = function(){
  var q = document.getElementById('q'), cards = [].slice.call(document.querySelectorAll('[data-t]')), cats = [].slice.call(document.querySelectorAll('.cat')), empty = document.getElementById('empty');
  var aud = 'a', conv = null, convBox = document.getElementById('convhits');
  function norm(s){ return s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function apply(){
    var words = norm(q.value).split(' ').filter(Boolean), shown = 0;
    cards.forEach(function(c){
      var hay = c.getAttribute('data-t'), ok = (aud === 'a' || c.getAttribute('data-a').indexOf(aud) >= 0) && words.every(function(w){ return hay.indexOf(w) >= 0; });
      c.classList.toggle('hide', !ok); if (ok) shown++;
    });
    cats.forEach(function(c){ c.classList.toggle('hide', !c.querySelector('[data-t]:not(.hide)')); });
    if (convBox) {
      convBox.replaceChildren();
      if (words.length && conv) {
        var hits = conv.filter(function(x){ return words.every(function(w){ return x[2].indexOf(w) >= 0; }); }).slice(0, 8);
        hits.forEach(function(x){ convBox.appendChild(el('a', {class: 'tc', href: x[0]}, el('div', {class: 'ti', style: '--tint:#dff3ea', text: '📏'}), el('div', null, el('b', {text: x[1]}), el('span', {text: 'Unit converter'})))); });
        shown += hits.length;
      }
      convBox.parentNode.classList.toggle('hide', !convBox.children.length);
    }
    empty.classList.toggle('hide', shown > 0);
    try { history.replaceState(null, '', q.value ? '?q=' + encodeURIComponent(q.value) : location.pathname); } catch(e){}
  }
  var convAsk = 0;
  function loadConv(){ if (conv || convAsk || !convBox) return; convAsk = 1; fetch(TB.base + '/convert/list.json').then(function(r){ return r.json(); }).then(function(j){ conv = j; apply(); }).catch(function(){ convAsk = 0; }); }
  q.addEventListener('input', function(){ loadConv(); apply(); });
  q.addEventListener('focus', loadConv);
  document.querySelectorAll('[data-aud]').forEach(function(b){
    b.addEventListener('click', function(){
      aud = b.getAttribute('data-aud');
      document.querySelectorAll('[data-aud]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      apply();
    });
  });
  var p = new URLSearchParams(location.search);
  if (p.get('q')) { q.value = p.get('q'); loadConv(); }
  if (p.has('s') || location.hash === '#search') setTimeout(function(){ q.focus(); }, 50);
  apply();
};
})();
