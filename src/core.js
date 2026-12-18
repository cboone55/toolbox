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
    get: function(){ var o; try { o = JSON.parse(localStorage.getItem(k)) || {}; } catch(e){ o = {}; }
      /* values handed in by the smart box or a shared link (?r=6&y=5) win over what was saved */
      if (TB.preFor && TB.preFor.id === id) { var p = TB.preFor.o, x; for (x in p) o[x] = p[x]; }
      return o; },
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
    var pre = TB.preFor && saved && TB.preFor.o && f.k in TB.preFor.o;
    var v = (pre || (f.keep !== false && saved && f.k in saved && f.t !== 'area')) ? saved[f.k] : d;
    if (pre && typeof v === 'string') { if (typeof d === 'boolean') v = v === '1' || v === 'true'; else if (typeof d === 'number' && v.trim() !== '' && isFinite(+v)) v = +v; }
    o[f.k] = v;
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

/* Print a clean page (worksheets, charts, sheets). A hidden frame works in the Home Screen app too, where pop-ups don't. */
function printDoc(title, body, css){
  var html = '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title || 'Print') + '</title><style>@page{margin:14mm}body{font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111;margin:0}h1{font-size:22px;margin:0 0 6px}h2{font-size:17px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:6px 8px;text-align:left;vertical-align:top}.pb{page-break-before:always;break-before:page}.muted{color:#555;font-size:13px}' + (css || '') + '</style></head><body>' + body + '</body></html>';
  var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  document.body.appendChild(f);
  var d = f.contentWindow.document; d.open(); d.write(html); d.close();
  setTimeout(function(){
    try { f.contentWindow.focus(); f.contentWindow.print(); }
    catch(e){ var w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups to print'); return; } w.document.write(html); w.document.close(); w.print(); }
    setTimeout(function(){ f.remove(); }, 60000);
  }, 250);
}

var H = TB.h = {el: el, esc: esc, toast: toast, copy: copy, save: save, download: download, size: size, n: n, money: money, num: num, store: store,
  debounce: debounce, blob: blobOf, loadImg: loadImg, canvas: canvas, base: base, readText: readText, readBuf: readBuf, loadScript: loadScript,
  form: form, defaults: defaults, stats: stats, table: table, touch: touch, cur: CUR, print: printDoc};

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
  root.appendChild(el('div', {class: 'box', 'aria-live': 'polite'}, res, shareRow(d, o)));
  run();
};
/* A link that opens this tool with these exact numbers filled in: for sending to a friend, a class or yourself. */
function linkFor(id, o, fields){
  var q = [];
  (fields || []).forEach(function(f){ var v = o[f.k]; if (v == null || v === '' || f.t === 'file') return; if (typeof v === 'boolean') v = v ? 1 : 0; if (String(v).length > 400) return; q.push(encodeURIComponent(f.k) + '=' + encodeURIComponent(v)); });
  return location.origin + TB.base + '/' + id + '/' + (q.length ? '?' + q.join('&') : '');
}
TB.linkFor = linkFor;
function shareRow(d, o){
  return el('div', {class: 'share-row'}, el('button', {class: 'btn g sm', type: 'button', text: '🔗 Copy a link to these numbers', onclick: function(){
    var u = linkFor(d.id, o, d.fields || d.opts);
    if (touch && navigator.share) navigator.share({title: d.name, url: u}).catch(function(){}); else copy(u, 'Link copied');
  }}));
}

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

/* ---------- hand-off: the smart box passes a file or text straight into the tool you pick ---------- */
function idb(){ return new Promise(function(res, rej){ if (!window.indexedDB) return rej(new Error('no idb')); var r = indexedDB.open('toolbox', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('kv'); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); }; }); }
function kv(mode, key, val){ return idb().then(function(db){ return new Promise(function(res, rej){ var tx = db.transaction('kv', mode), st = tx.objectStore('kv'), q = mode === 'readonly' ? st.get(key) : val === undefined ? st.delete(key) : st.put(val, key); tx.oncomplete = function(){ res(q.result); db.close(); }; tx.onerror = function(){ rej(tx.error); }; }); }); }
TB.hand = {
  put: function(x, key){ x.at = Date.now(); return kv('readwrite', key || 'hand', x); },
  take: function(key){ key = key || 'hand'; return kv('readonly', key).then(function(x){ kv('readwrite', key); return x && Date.now() - x.at < 36e5 ? x : null; }, function(){ return null; }); }
};
function setFiles(inp, files){
  try { var dt = new DataTransfer(); files.forEach(function(f){ dt.items.add(f instanceof File ? f : new File([f], f.name || 'file', {type: f.type})); }); inp.files = dt.files; inp.dispatchEvent(new Event('change', {bubbles: true})); return true; } catch(e){ return false; }
}
function handIn(root){
  TB.hand.take().then(function(x){
    if (!x) return;
    var inp = root.querySelector('input[type=file]');
    if (x.files && x.files.length && inp) { var fs = inp.multiple ? x.files : x.files.slice(0, 1); if (setFiles(inp, fs)) toast(fs.length > 1 ? fs.length + ' files added' : 'Added ' + (fs[0].name || 'your file')); return; }
    if (x.text) {
      var ta = [].filter.call(root.querySelectorAll('textarea, input[type=text], input:not([type])'), function(e){ return !e.readOnly && !e.disabled; })[0];
      if (ta) { ta.value = x.text; ta.dispatchEvent(new Event('input', {bubbles: true})); ta.dispatchEvent(new Event('change', {bubbles: true})); toast('Your text is in'); }
    }
  });
}
TB.setFiles = setFiles;

/* ---------- saved and recent tools ---------- */
function ls(k){ try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch(e){ return []; } }
function lsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
TB.saved = function(){ return ls('tb.fav'); };
TB.recent = function(){ return ls('tb.recent'); };
function favBtn(id){
  var on = TB.saved().indexOf(id) >= 0;
  var b = el('button', {class: 'fav', type: 'button', 'aria-pressed': on ? 'true' : 'false', 'aria-label': 'Save to My tools'});
  function paint(){ var on = b.getAttribute('aria-pressed') === 'true'; b.textContent = on ? '★ Saved' : '☆ Save'; }
  b.addEventListener('click', function(){
    var f = TB.saved().filter(function(x){ return x !== id; }), on = b.getAttribute('aria-pressed') !== 'true';
    if (on) f.unshift(id); lsSet('tb.fav', f.slice(0, 40)); b.setAttribute('aria-pressed', on ? 'true' : 'false'); paint();
    toast(on ? 'Saved. It shows first on the Toolbox home.' : 'Removed from My tools');
  });
  paint();
  return b;
}

/* ---------- bottom tab bar: light up where you are ---------- */
function markTab(){
  var p = location.pathname, sq = location.search, t = p === TB.base + '/' || p === TB.base + '/index.html' ? (/[?&]saved/.test(sq) ? 'saved' : /[?&]s\b/.test(sq) ? 'search' : 'home') : p.indexOf(TB.base + '/c/') === 0 ? 'browse' : '';
  document.querySelectorAll('.tabbar a').forEach(function(a){ if (a.getAttribute('data-tab') === t) a.setAttribute('aria-current', 'page'); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markTab); else markTab();

/* ---------- app: offline copy and Add to Home Screen ---------- */
TB.standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
if (TB.standalone) document.documentElement.classList.add('app');
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !/[?&]nosw/.test(location.search))
  window.addEventListener('load', function(){ navigator.serviceWorker.register(TB.base + '/sw.js', {scope: TB.base + '/'}).catch(function(){}); });
window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); TB.installEvt = e; document.dispatchEvent(new Event('tb-install')); });

/* Home card: Android gets the browser's own install prompt, iPhone gets the two taps to make. */
TB.getApp = function(){
  var c = document.getElementById('getapp'); if (!c || TB.standalone || ls('tb.appx') === 1) return;
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var btn = document.getElementById('getappbtn'), txt = c.querySelector('span');
  function show(){ c.classList.remove('hide'); }
  if (ios) show(); else if (TB.installEvt) show(); else document.addEventListener('tb-install', show);
  btn.addEventListener('click', function(){
    if (TB.installEvt) { TB.installEvt.prompt(); TB.installEvt.userChoice.then(function(r){ if (r.outcome === 'accepted') c.classList.add('hide'); TB.installEvt = null; }); return; }
    var safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    txt.innerHTML = safari ? '1. Tap the <b>Share</b> button <span aria-hidden="true">(□↑)</span> at the bottom of Safari.<br>2. Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.'
      : '1. Tap the <b>Share</b> button <span aria-hidden="true">(□↑)</span> in your browser.<br>2. Tap <b>Add to Home Screen</b>. If it is not there, open this page in Safari first.';
    btn.classList.add('hide');
  });
  document.getElementById('getappx').addEventListener('click', function(){ c.classList.add('hide'); lsSet('tb.appx', 1); });
};

/* ---------- mount + home search ---------- */
var NOPRE = {q: 1, s: 1, shared: 1, nosw: 1, full: 1, utm_source: 1, utm_medium: 1, utm_campaign: 1, fbclid: 1, gclid: 1};
/* Draw a tool into any box, with optional values filled in (o) and text put in (input). Used by tool pages and the smart box. */
TB.place = function(root, id, o, input){
  var d = TB.defs[id]; if (!d || !root) return false;
  TB.preFor = o && Object.keys(o).length ? {id: id, o: o} : null;
  root.replaceChildren();
  try { R[d.type](root, d); }
  catch(e){ root.appendChild(el('p', {class: 'err', text: 'This tool could not start in this browser: ' + e.message})); }
  TB.preFor = null;
  if (input) {
    var ta = [].filter.call(root.querySelectorAll('textarea, input[type=text], input:not([type])'), function(e){ return !e.readOnly && !e.disabled && !e.closest('.hide'); })[0];
    if (ta) { ta.value = input; ta.dispatchEvent(new Event('input', {bubbles: true})); ta.dispatchEvent(new Event('change', {bubbles: true})); }
  }
  return true;
};
TB.mount = function(id){
  var d = TB.defs[id], root = document.getElementById('tool');
  if (!d || !root) return;
  var pre = {}, input = null;
  try { new URLSearchParams(location.search).forEach(function(v, k){ if (k === 'in') input = v; else if (!NOPRE[k]) pre[k] = v; }); } catch(e){}
  if (TB.pre) for (var k in TB.pre) if (!(k in pre)) pre[k] = TB.pre[k];
  TB.place(root, id, Object.keys(pre).length ? pre : null, input);
  var h1 = document.querySelector('main h1');
  if (h1 && !document.querySelector('.fav')) h1.parentNode.insertBefore(el('div', {class: 'favrow'}, favBtn(id)), h1.nextSibling);
  if (location.hash === '#in') { try { history.replaceState(null, '', location.pathname + location.search); } catch(e){} setTimeout(function(){ handIn(root); }, 60); }
  var r = TB.recent().filter(function(x){ return x !== id; }); r.unshift(id); lsSet('tb.recent', r.slice(0, 12));
};

var STOP = ' a an the to of for and or my me i in on at with from by is it this that how do does can make get want need what which into some your you please help using use online free tool tools ';
function stem(w){ return w.length > 4 ? w.replace(/(ings|ing|ers|er|ies|es|s|ed)$/, '') : w; }
TB.home = function(){
  var q = document.getElementById('q'), cards = [].slice.call(document.querySelectorAll('section.cat [data-t]')), cats = [].slice.call(document.querySelectorAll('section.cat')), empty = document.getElementById('empty');
  var best = document.getElementById('best'), bestGrid = best && best.querySelector('.grid');
  var aud = 'a', conv = null, convBox = document.getElementById('convhits');
  function norm(s){ return s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function query(){ return TB.smartQuery ? TB.smartQuery() : q.value; }
  function apply(){
    var words = norm(query()).split(' ').filter(Boolean), shown = 0;
    cards.forEach(function(c){
      var hay = c.getAttribute('data-t'), ok = (aud === 'a' || c.getAttribute('data-a').indexOf(aud) >= 0) && words.every(function(w){ return hay.indexOf(w) >= 0; });
      c.classList.toggle('hide', !ok); if (ok) shown++;
    });
    /* plain-language questions ("how do i make my pdf smaller") rarely match every word: rank by the words that matter */
    if (bestGrid) {
      bestGrid.replaceChildren();
      var key = words.filter(function(w){ return STOP.indexOf(' ' + w + ' ') < 0; }).map(stem);
      if (key.length) {
        var seen = {}, sc = cards.map(function(c){
          var hay = c.getAttribute('data-t'), name = (c.querySelector('b') || {}).textContent || '', nm = norm(name), s = 0;
          if (aud !== 'a' && c.getAttribute('data-a').indexOf(aud) < 0) return null;
          key.forEach(function(w){ if (nm.indexOf(w) >= 0) s += 3; else if (hay.indexOf(' ' + w) >= 0 || hay.indexOf(w) === 0) s += 2; else if (w.length > 3 && hay.indexOf(w) >= 0) s += 1; });
          return s ? [s - nm.length / 400, c] : null;
        }).filter(Boolean).sort(function(a, b){ return b[0] - a[0]; });
        var top = sc.length ? sc[0][0] : 0;
        sc.forEach(function(x){ var href = x[1].getAttribute('href'); if (bestGrid.children.length < 6 && x[0] >= top * .5 && !seen[href]) { seen[href] = 1; var cl = x[1].cloneNode(true); cl.classList.remove('hide'); bestGrid.appendChild(cl); } });
      }
      best.classList.toggle('hide', !bestGrid.children.length);
      shown += bestGrid.children.length;
    }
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
    empty.classList.toggle('hide', shown > 0 || !words.length);
    document.body.classList.toggle('searching', !!words.length || aud !== 'a');
    var mine = document.getElementById('mine'); if (mine) mine.classList.toggle('hide', !!words.length || !mine.querySelector('.tc'));
  }
  TB.homeApply = apply;
  var convAsk = 0;
  function loadConv(){ if (conv || convAsk || !convBox) return; convAsk = 1; fetch(TB.base + '/convert/list.json').then(function(r){ return r.json(); }).then(function(j){ conv = j; apply(); }).catch(function(){ convAsk = 0; }); }
  TB.loadConv = loadConv;
  q.addEventListener('input', function(){ loadConv(); if (!TB.smartQuery) apply(); });
  q.addEventListener('focus', loadConv);
  document.querySelectorAll('[data-aud]').forEach(function(b){
    b.addEventListener('click', function(){
      aud = b.getAttribute('data-aud');
      document.querySelectorAll('[data-aud]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      apply();
    });
  });
  /* My tools: saved first, then recently used */
  var mine = document.getElementById('mine');
  if (mine) {
    var g = mine.querySelector('.grid'), sv = TB.saved(), ids = sv.concat(TB.recent().filter(function(x){ return sv.indexOf(x) < 0; })).slice(0, 8);
    ids.forEach(function(id){ var c = document.querySelector('section.cat a.tc[href="' + TB.base + '/' + id + '/"]'); if (c) { var k = c.cloneNode(true); if (sv.indexOf(id) >= 0) k.classList.add('star'); g.appendChild(k); } });
    mine.classList.toggle('hide', !g.children.length);
  }
  if (location.search.indexOf('saved') >= 0 && mine) {
    document.body.classList.add('saved-view'); mine.classList.remove('hide');
    var mh = mine.querySelector('h2'); if (mh) mh.textContent = 'Saved and recent';
    if (!mine.querySelector('.tc')) mine.appendChild(el('p', {class: 'empty', text: 'Nothing here yet. Open any tool and tap ☆ Save, and it will wait for you here. Tools you use show up here too.'}));
  }
  var p = new URLSearchParams(location.search);
  if (p.get('q')) { q.value = p.get('q'); loadConv(); }
  if (p.has('s') || location.hash === '#search') setTimeout(function(){ q.focus(); }, 50);
  apply();
};
})();
