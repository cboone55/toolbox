/* Code, data and web tools */
(function(){
var add = TB.add.bind(TB);
add({id: 'json-formatter', name: 'JSON formatter and checker', cat: 'dev', ic: '{ }', aud: 'w', kw: 'json beautifier validator pretty print minify json lint',
  desc: 'Make JSON readable, check it for mistakes (with the line number), or squash it onto one line.', type: 'text', mono: true, file: '.json,application/json,text/plain', ext: 'json', saveType: 'application/json', sample: '{"name":"Toolbox","tools":[1,2,3],"free":true,"owner":{"team":"Boone Bros."}}',
  opts: [{k: 'm', t: 'seg', d: '2', ch: [['2', 'Pretty (2 spaces)'], ['4', '4 spaces'], ['t', 'Tabs'], ['min', 'One line']]}, {k: 's', t: 'check', l: 'Sort keys A to Z', d: false}],
  run: function(s, o){ if (!s.trim()) return ''; var v; try { v = JSON.parse(s); } catch(e){ var m = /position (\d+)/.exec(e.message), at = m ? +m[1] : null, ln = at != null ? s.slice(0, at).split('\n').length : null; return {err: 'Not valid JSON' + (ln ? ' (line ' + ln + ')' : '') + ': ' + e.message}; }
    function sort(x){ return Array.isArray(x) ? x.map(sort) : x && typeof x === 'object' ? Object.keys(x).sort().reduce(function(a, k){ a[k] = sort(x[k]); return a; }, {}) : x; } if (o.s) v = sort(v);
    return {text: JSON.stringify(v, null, o.m === 'min' ? 0 : o.m === 't' ? '\t' : +o.m), stats: [['Valid JSON ✓', Array.isArray(v) ? v.length + ' items' : typeof v === 'object' && v ? Object.keys(v).length + ' keys' : typeof v]]}; }});

function csvParse(s, d){ var rows = [], row = [], f = '', q = false; for (var i = 0; i < s.length; i++) { var c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === d) { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c; } if (f || row.length) { row.push(f); rows.push(row); } return rows.filter(function(r){ return r.length > 1 || r[0] !== ''; }); }
function guessD(s){ var l = s.split('\n')[0]; return [',', '\t', ';', '|'].sort(function(a, b){ return l.split(b).length - l.split(a).length; })[0]; }
TB.csv = csvParse;
add({id: 'csv-to-json', name: 'CSV to JSON', cat: 'dev', ic: '🔄', aud: 'w', kw: 'csv to json convert spreadsheet to json excel export',
  desc: 'Turn a CSV or spreadsheet copy-paste into JSON. The separator is detected for you.', type: 'text', mono: true, file: '.csv,.tsv,text/csv', ext: 'json', saveType: 'application/json', sample: 'name,age,city\nAva,29,Austin\nNoah,34,"Portland, OR"',
  opts: [{k: 'h', t: 'check', l: 'First row is headers', d: true}, {k: 'n', t: 'check', l: 'Turn numbers into numbers', d: true}],
  run: function(s, o){ if (!s.trim()) return ''; var r = csvParse(s.trim(), guessD(s)), conv = function(v){ return o.n && /^-?\d+(\.\d+)?$/.test(v) ? +v : v; };
    var out = o.h ? r.slice(1).map(function(row){ var x = {}; r[0].forEach(function(k, i){ x[k.trim() || 'col' + (i + 1)] = conv(row[i] == null ? '' : row[i]); }); return x; }) : r.map(function(row){ return row.map(conv); });
    return {text: JSON.stringify(out, null, 2), stats: [['Rows', String(out.length)]]}; }});

add({id: 'json-to-csv', name: 'JSON to CSV', cat: 'dev', ic: '📊', aud: 'w', kw: 'json to csv convert json to excel spreadsheet table',
  desc: 'Turn a JSON list into a CSV you can open in Excel, Numbers or Google Sheets.', type: 'text', mono: true, file: '.json', ext: 'csv', saveType: 'text/csv', sample: '[{"name":"Ava","age":29},{"name":"Noah","age":34,"city":"Portland"}]',
  run: function(s){ if (!s.trim()) return ''; var v; try { v = JSON.parse(s); } catch(e){ return {err: 'That isn\'t valid JSON: ' + e.message}; } if (!Array.isArray(v)) v = v && typeof v === 'object' ? (Object.values(v).find(Array.isArray) || [v]) : [v];
    function flat(o, p, out){ for (var k in o) { var val = o[k], key = p ? p + '.' + k : k; if (val && typeof val === 'object' && !Array.isArray(val)) flat(val, key, out); else out[key] = Array.isArray(val) ? JSON.stringify(val) : val; } return out; }
    var rows = v.map(function(x){ return x && typeof x === 'object' ? flat(x, '', {}) : {value: x}; }), keys = []; rows.forEach(function(r){ Object.keys(r).forEach(function(k){ if (keys.indexOf(k) < 0) keys.push(k); }); });
    var q = function(x){ x = x == null ? '' : String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    return {text: [keys.map(q).join(',')].concat(rows.map(function(r){ return keys.map(function(k){ return q(r[k]); }).join(','); })).join('\n'), stats: [['Rows', String(rows.length)], ['Columns', String(keys.length), false]]}; }});

add({id: 'base64', name: 'Base64 encode and decode', cat: 'dev', ic: '🔐', aud: 'w', kw: 'base64 encode decode text converter',
  desc: 'Encode text to Base64 or decode Base64 back to text. Handles emoji and accents correctly.', type: 'text', mono: true, sample: 'Hello, Toolbox! 👋',
  opts: [{k: 'm', t: 'seg', d: 'e', ch: [['e', 'Encode'], ['d', 'Decode']]}, {k: 'u', t: 'check', l: 'URL-safe', d: false}],
  run: function(s, o){ try { if (o.m === 'e') { var b = btoa(Array.from(new TextEncoder().encode(s), function(c){ return String.fromCharCode(c); }).join('')); return o.u ? b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b; }
    var t = s.trim().replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, ''); while (t.length % 4) t += '='; var bin = atob(t); return new TextDecoder().decode(Uint8Array.from(bin, function(c){ return c.charCodeAt(0); })); } catch(e){ return {err: 'That isn\'t valid Base64.'}; } }});

add({id: 'url-encode', name: 'URL encode and decode', cat: 'dev', ic: '🌐', aud: 'w', kw: 'url encode decode percent encoding uri component',
  desc: 'Make text safe for a web address (spaces to %20 and so on), or read an encoded link.', type: 'text', mono: true, sample: 'name=Jane Doe&city=São Paulo',
  opts: [{k: 'm', t: 'seg', d: 'e', ch: [['e', 'Encode'], ['d', 'Decode']]}],
  run: function(s, o){ try { return o.m === 'e' ? encodeURIComponent(s) : decodeURIComponent(s.replace(/\+/g, ' ')); } catch(e){ return {err: 'That text has a broken % code.'}; } }});

add({id: 'html-entities', name: 'HTML escape and unescape', cat: 'dev', ic: '🏷️', aud: 'w', kw: 'html entities encode decode escape special characters &amp;',
  desc: 'Turn < > & and quotes into HTML-safe codes, or turn codes like &amp;amp; back into characters.', type: 'text', mono: true, sample: '<p class="x">Fish & chips</p>',
  opts: [{k: 'm', t: 'seg', d: 'e', ch: [['e', 'Escape'], ['d', 'Unescape']]}],
  run: function(s, o){ if (o.m === 'e') return s.replace(/[&<>"']/g, function(c){ return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); var t = document.createElement('textarea'); t.innerHTML = s; return t.value; }});

function md5(str){ /* compact MD5 (public domain algorithm) on UTF-8 bytes */
  var b = new TextEncoder().encode(str), n = b.length, w = new Array(((n + 8 >> 6) + 1) * 16).fill(0), i;
  for (i = 0; i < n; i++) w[i >> 2] |= b[i] << (i % 4 * 8); w[n >> 2] |= 0x80 << (n % 4 * 8); w[w.length - 2] = n * 8;
  var K = [], S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]; for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
  var a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
  for (var c = 0; c < w.length; c += 16) { var A = a0, B = b0, C = c0, D = d0; for (i = 0; i < 64; i++) { var F, g; if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = 7 * i % 16; } F = (F + A + K[i] + w[c + g]) | 0; A = D; D = C; C = B; var s = S[(i >> 4) * 4 + i % 4]; B = (B + ((F << s) | (F >>> (32 - s)))) | 0; } a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0; }
  return [a0, b0, c0, d0].map(function(x){ var s = ''; for (var j = 0; j < 4; j++) s += ((x >>> (j * 8)) & 255).toString(16).padStart(2, '0'); return s; }).join('');
}
TB.md5 = md5;
function hex(buf){ return Array.from(new Uint8Array(buf), function(x){ return x.toString(16).padStart(2, '0'); }).join(''); }
add({id: 'hash-generator', name: 'Hash generator (SHA-256, MD5)', cat: 'dev', ic: '#️⃣', aud: 'w', kw: 'sha256 md5 sha1 sha512 hash checksum generator text file verify',
  desc: 'Get the SHA-256, SHA-1, SHA-512 and MD5 of text or a file, to check a download or compare data.', type: 'custom',
  mount: function(root, h){
    var ta = h.el('textarea', {class: 'ta mono', rows: 4, 'aria-label': 'Text', placeholder: 'Type text, or pick a file below'}), out = h.el('div'), cmp = h.el('input', {type: 'text', placeholder: 'Paste a hash to compare (optional)', 'aria-label': 'Compare', class: 'mono'});
    var last = null;
    async function run(buf, label){ if (!crypto.subtle) { out.textContent = 'This browser can\'t make hashes on an insecure page.'; return; } var r = [['SHA-256', hex(await crypto.subtle.digest('SHA-256', buf))], ['SHA-1', hex(await crypto.subtle.digest('SHA-1', buf)), false], ['SHA-512', hex(await crypto.subtle.digest('SHA-512', buf)), false]]; if (label === 'text') r.push(['MD5', md5(ta.value), false]); last = r; show(); }
    function show(){ if (!last) return; var c = cmp.value.trim().toLowerCase(), r = last.slice(); if (c) r.unshift(['Match?', r.some(function(x){ return x[1] === c; }) ? '✓ Matches ' + r.find(function(x){ return x[1] === c; })[0] : '✗ No match']); out.replaceChildren(h.stats(r)); out.querySelectorAll('.stat b').forEach(function(b){ b.style.fontSize = '14px'; b.classList.add('mono'); }); }
    ta.addEventListener('input', h.debounce(function(){ run(new TextEncoder().encode(ta.value), 'text'); }, 150)); cmp.addEventListener('input', show);
    var inp = h.el('input', {type: 'file', class: 'vh', id: 'hf'}); inp.addEventListener('change', async function(){ var f = inp.files[0]; inp.value = ''; if (!f) return; if (f.size > 1.5e9) return h.toast('Pick a file under 1.5 GB'); out.textContent = 'Reading ' + f.name + '…'; run(await h.readBuf(f), f.name); });
    root.append(h.el('div', {class: 'box'}, ta, h.el('div', {class: 'btns'}, h.el('label', {class: 'btn g sm', for: 'hf', style: 'cursor:pointer'}, 'Pick a file instead'), inp), h.el('div', {class: 'inp', style: 'margin-top:10px'}, cmp)), out);
    run(new TextEncoder().encode(''), 'text');
  }});

add({id: 'uuid-generator', name: 'UUID generator', cat: 'dev', ic: '🆔', aud: 'w', kw: 'uuid v4 guid generator random unique id',
  desc: 'Make random UUIDs (version 4) for databases, tests and IDs, one or many at a time.', type: 'gen', mono: true,
  opts: [{k: 'n', t: 'seg', l: 'How many', d: 1, ch: [[1, '1'], [5, '5'], [10, '10'], [50, '50']]}, {k: 'u', t: 'check', l: 'UPPERCASE', d: false}, {k: 'd', t: 'check', l: 'No dashes', d: false}],
  run: function(o){ var a = []; for (var i = 0; i < o.n; i++) { var u = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c){ var r = crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); if (o.d) u = u.replace(/-/g, ''); a.push(o.u ? u.toUpperCase() : u); } return +o.n === 1 ? a[0] : a; }});

add({id: 'jwt-decoder', name: 'JWT decoder', cat: 'dev', ic: '🎫', aud: 'w', kw: 'jwt decode json web token header payload expiry',
  desc: 'Read the header and payload of a JSON Web Token, with expiry times in plain dates. Nothing is sent anywhere.', type: 'text', mono: true, sample: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NSIsIm5hbWUiOiJBdmEiLCJpYXQiOjE3NjUxNTIwMDAsImV4cCI6MTc5NjY4ODAwMH0.signature',
  run: function(s){ var p = s.trim().split('.'); if (p.length < 2) return s.trim() ? {err: 'A JWT has parts separated by dots.'} : ''; function dec(x){ x = x.replace(/-/g, '+').replace(/_/g, '/'); while (x.length % 4) x += '='; return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x), function(c){ return c.charCodeAt(0); }))); }
    try { var hd = dec(p[0]), pl = dec(p[1]), st = []; ['iat', 'nbf', 'exp'].forEach(function(k){ if (pl[k]) st.push([{iat: 'Issued', nbf: 'Valid from', exp: 'Expires'}[k], new Date(pl[k] * 1000).toLocaleString() + (k === 'exp' ? (pl.exp * 1000 < Date.now() ? ' (expired)' : ' (still valid)') : ''), false]); }); st.push('The signature is not checked here.');
      return {text: '// Header\n' + JSON.stringify(hd, null, 2) + '\n\n// Payload\n' + JSON.stringify(pl, null, 2), stats: st}; } catch(e){ return {err: 'Couldn\'t read that token.'}; } }});

add({id: 'regex-tester', name: 'Regex tester', cat: 'dev', ic: '🧪', aud: 'w', kw: 'regular expression tester regex match highlight javascript',
  desc: 'Try a regular expression on your text and see every match and group highlighted as you type.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), re = h.el('input', {type: 'text', class: 'mono', value: s.r || '\\b\\w+@\\w+\\.\\w+\\b', 'aria-label': 'Pattern', autocapitalize: 'off', spellcheck: 'false'}), fl = h.el('input', {type: 'text', class: 'mono', value: s.f || 'g', 'aria-label': 'Flags', style: 'max-width:80px'});
    var ta = h.el('textarea', {class: 'ta mono', rows: 6, 'aria-label': 'Test text'}); ta.value = s.t || 'Write to ava@example.com or noah@test.org for help.';
    var out = h.el('div', {class: 'box mono', style: 'white-space:pre-wrap;overflow-wrap:anywhere;margin:0'}), info = h.el('div');
    function run(){ st.set({r: re.value, f: fl.value, t: ta.value}); var rx; try { rx = new RegExp(re.value, fl.value.replace(/[^gimsuy]/g, '').replace(/g?/, 'g')); } catch(e){ info.replaceChildren(h.el('p', {class: 'err', text: e.message})); out.textContent = ta.value; return; }
      out.replaceChildren(); var last = 0, m, n = 0, groups = []; if (!re.value) { out.textContent = ta.value; info.replaceChildren(); return; }
      while ((m = rx.exec(ta.value)) && n < 1000) { if (m[0] === '') { rx.lastIndex++; continue; } out.appendChild(document.createTextNode(ta.value.slice(last, m.index))); out.appendChild(h.el('mark', {style: 'background:color-mix(in srgb,var(--acc) 35%,transparent);color:inherit;border-radius:3px', text: m[0]})); last = m.index + m[0].length; n++; if (m.length > 1 && groups.length < 8) groups.push(m.slice(1).join(' | ')); }
      out.appendChild(document.createTextNode(ta.value.slice(last))); info.replaceChildren(h.stats([['Matches', String(n)], groups.length ? ['Groups', groups.join(' · '), false] : null])); }
    [re, fl, ta].forEach(function(x){ x.addEventListener('input', h.debounce(run, 100)); });
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, h.el('div', {class: 'f'}, h.el('span', {class: 'lab', text: 'Pattern'}), h.el('div', {class: 'inp'}, h.el('em', {text: '/', style: 'padding:0 0 0 12px'}), re, h.el('em', {text: '/'}))), h.el('div', {class: 'f', style: 'flex:0 0 90px'}, h.el('span', {class: 'lab', text: 'Flags'}), h.el('div', {class: 'inp'}, fl))), h.el('div', {style: 'height:10px'}), ta), info, out); run();
  }});

/* colors */
function hsl(r, g, b){ r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = 0, hh = 0; if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; } return [Math.round(hh), Math.round(s * 100) + '%', Math.round(l * 100) + '%']; }
function parseColor(s){ s = String(s).trim().toLowerCase(); var m; if ((m = s.match(/^#?([0-9a-f]{3,8})$/))) { var x = m[1]; if (x.length <= 4) x = x.split('').map(function(c){ return c + c; }).join(''); return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)]; }
  if ((m = s.match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/))) return [+m[1], +m[2], +m[3]];
  if ((m = s.match(/hsla?\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/))) { var H = +m[1] / 360, S = +m[2] / 100, L = +m[3] / 100, q = L < .5 ? L * (1 + S) : L + S - L * S, p = 2 * L - q; function f(t){ t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; } return [f(H + 1 / 3), f(H), f(H - 1 / 3)].map(function(v){ return Math.round(v * 255); }); }
  var c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#010203'; c.fillStyle = s; if (c.fillStyle !== '#010203' || s === '#010203') return parseColor(c.fillStyle); return null; }
function hexOf(c){ return '#' + c.map(function(v){ return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join('').toUpperCase(); }
function lum(c){ var a = c.map(function(v){ v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }
TB.color = {hsl: hsl, parse: parseColor, hex: hexOf, lum: lum};
add({id: 'color-converter', name: 'Color code converter', cat: 'dev', ic: '🌈', aud: 'cw', kw: 'hex to rgb rgb to hex hsl color converter color codes picker',
  desc: 'Convert colors between HEX, RGB and HSL, pick one from a wheel, and get lighter and darker shades.', type: 'custom',
  mount: function(root, h, st){
    var inp = h.el('input', {type: 'text', value: st.get().c || '#FF6A3D', 'aria-label': 'Color', class: 'mono'}), pk = h.el('input', {type: 'color', 'aria-label': 'Pick a color', style: 'width:60px;height:50px;border:0;background:none'}), out = h.el('div'), sh = h.el('div', {class: 'swatch'});
    function run(){ var c = parseColor(inp.value); if (!c) { out.replaceChildren(h.el('p', {class: 'err', text: 'Type a color like #ff6a3d, rgb(255,106,61) or coral'})); return; } st.set({c: inp.value}); var hx = hexOf(c); pk.value = hx.toLowerCase(); var hs = hsl(c[0], c[1], c[2]);
      out.replaceChildren(h.el('div', {style: 'height:80px;border-radius:14px;margin:12px 0;background:' + hx}), h.stats([['HEX', hx], ['RGB', 'rgb(' + c.join(', ') + ')', false], ['HSL', 'hsl(' + hs.join(', ') + ')', false], ['Text on it', lum(c) > .18 ? 'Use dark text' : 'Use white text', false, false]]));
      sh.replaceChildren(); [-.8, -.6, -.4, -.2, 0, .2, .4, .6, .8].forEach(function(t){ var cc = c.map(function(v){ return t < 0 ? v * (1 + t) : v + (255 - v) * t; }), x = hexOf(cc); sh.appendChild(h.el('button', {type: 'button', style: 'background:' + x + ';color:' + (lum(cc) > .18 ? '#000' : '#fff') + ';min-height:60px;flex-basis:60px', text: x, onclick: function(){ h.copy(x); }})); }); }
    inp.addEventListener('input', h.debounce(run, 80)); pk.addEventListener('input', function(){ inp.value = pk.value.toUpperCase(); run(); });
    root.append(h.el('div', {class: 'box'}, h.el('div', {style: 'display:flex;gap:10px;align-items:center'}, h.el('div', {class: 'inp', style: 'flex:1'}, inp), pk), out), h.el('div', {class: 'lab', style: 'margin:6px 0', text: 'Shades and tints (tap to copy)'}), sh); run();
  }});

add({id: 'contrast-checker', name: 'Color contrast checker', cat: 'dev', ic: '👁️', aud: 'cw', kw: 'wcag contrast ratio checker accessibility text background aa aaa',
  desc: 'Check if text is readable on its background (WCAG AA and AAA), with a live preview.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'f', d: '#1D1A16'}, {k: 'b', d: '#FFE3D6'}], st.get()), out = h.el('div'), pv = h.el('div', {style: 'padding:20px;border-radius:14px;margin-top:12px'});
    function run(){ var f = parseColor(o.f), b = parseColor(o.b); if (!f || !b) return; var L1 = lum(f), L2 = lum(b), r = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05), ok = function(x){ return r >= x ? '✓ Pass' : '✗ Fail'; };
      pv.style.cssText += ';color:' + hexOf(f) + ';background:' + hexOf(b); pv.innerHTML = '<div style="font-size:15px">Normal text looks like this.</div><div style="font-size:24px;font-weight:700">Large text looks like this.</div>';
      out.replaceChildren(h.stats([['Contrast ratio', r.toFixed(2) + ' : 1'], ['Normal text AA (4.5)', ok(4.5), false], ['Normal text AAA (7)', ok(7), false], ['Large text AA (3)', ok(3), false], ['Large text AAA (4.5)', ok(4.5), false], ['Buttons and icons (3)', ok(3), false]])); }
    root.append(h.el('div', {class: 'box'}, h.form([{k: 'f', t: 'color', l: 'Text color'}, {k: 'b', t: 'color', l: 'Background'}], o, run, st), pv), out); run();
  }});

add({id: 'gradient-generator', name: 'CSS gradient maker', cat: 'dev', ic: '🎨', aud: 'cw', kw: 'css gradient generator linear radial background code',
  desc: 'Pick two or three colors and an angle to make a smooth gradient, then copy the CSS or save it as an image.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'a', d: '#FF6A3D'}, {k: 'b', d: '#7B3FE4'}, {k: 'c', d: ''}, {k: 'ang', d: 135}, {k: 't', d: 'linear'}], st.get()), pv = h.el('div', {style: 'height:180px;border-radius:16px;margin:12px 0'}), code = h.el('pre', {class: 'mono box', style: 'white-space:pre-wrap;margin:0'});
    function css(){ var cs = [o.a, o.c, o.b].filter(Boolean).join(', '); return o.t === 'radial' ? 'radial-gradient(circle, ' + cs + ')' : 'linear-gradient(' + o.ang + 'deg, ' + cs + ')'; }
    function run(){ pv.style.background = css(); code.textContent = 'background: ' + css() + ';'; }
    root.append(h.el('div', {class: 'box'}, h.form([{k: 'a', t: 'color', l: 'Start'}, {k: 'b', t: 'color', l: 'End'}, {k: 't', t: 'seg', l: 'Type', ch: [['linear', 'Straight'], ['radial', 'Round']]}, {k: 'ang', t: 'range', l: 'Angle', min: 0, max: 360, u: '°', show: function(o){ return o.t === 'linear'; }}], o, run, st)), pv, code,
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy CSS', onclick: function(){ h.copy('background: ' + css() + ';'); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Save as image', onclick: function(){ var c = h.canvas(1920, 1080), x = c.getContext('2d'), g; if (o.t === 'radial') g = x.createRadialGradient(960, 540, 0, 960, 540, 1100); else { var r = (o.ang - 90) * Math.PI / 180, L = 1101; g = x.createLinearGradient(960 - Math.cos(r) * L, 540 - Math.sin(r) * L, 960 + Math.cos(r) * L, 540 + Math.sin(r) * L); } var cs = [o.a, o.c, o.b].filter(Boolean); cs.forEach(function(cc, i){ g.addColorStop(i / (cs.length - 1), cc); }); x.fillStyle = g; x.fillRect(0, 0, 1920, 1080); h.blob(c, 'image/png').then(function(b){ h.save(b, 'gradient.png'); }); }})));
    run();
  }});

add({id: 'code-case-converter', name: 'camelCase, snake_case and more', cat: 'dev', ic: '🐍', aud: 'w', kw: 'camelcase snake case kebab case pascal case constant case variable name converter',
  desc: 'Turn words into camelCase, PascalCase, snake_case, kebab-case or CONSTANT_CASE, line by line.', type: 'text', mono: true, sample: 'user first name\nTotal Order Count\napi-response-time',
  opts: [{k: 'm', t: 'seg', d: 'camel', ch: [['camel', 'camelCase'], ['pascal', 'PascalCase'], ['snake', 'snake_case'], ['kebab', 'kebab-case'], ['const', 'CONSTANT'], ['dot', 'dot.case']]}],
  run: function(s, o){ return s.split('\n').map(function(l){ var w = l.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[^A-Za-z0-9]+/g, ' ').trim().toLowerCase().split(' ').filter(Boolean); if (!w.length) return ''; var C = function(x){ return x[0].toUpperCase() + x.slice(1); };
    return {camel: w[0] + w.slice(1).map(C).join(''), pascal: w.map(C).join(''), snake: w.join('_'), kebab: w.join('-'), const: w.join('_').toUpperCase(), dot: w.join('.')}[o.m]; }).join('\n'); }});

add({id: 'slug-generator', name: 'URL slug maker', cat: 'dev', ic: '🔗', aud: 'cw', kw: 'slug generator url friendly permalink seo title to slug',
  desc: 'Turn a title into a clean, short web address part like my-first-blog-post.', type: 'text', sample: 'My First Blog Post: 10 Tips & Tricks (2026)!',
  opts: [{k: 'sep', t: 'seg', l: 'Join with', d: '-', ch: [['-', 'Dashes'], ['_', 'Underscores']]}, {k: 'stop', t: 'check', l: 'Drop small words (a, the, and…)', d: false}],
  run: function(s, o){ return s.split('\n').map(function(l){ var w = l.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean); if (o.stop) w = w.filter(function(x){ return !/^(a|an|and|the|of|to|in|on|for|or|with|at|by)$/.test(x); }); return w.join(o.sep).slice(0, 80).replace(/[-_]$/, ''); }).join('\n'); }});

add({id: 'text-to-binary', name: 'Text to binary', cat: 'dev', ic: '0️⃣', aud: 'cs', kw: 'text to binary binary to text translator ascii hex',
  desc: 'Turn words into binary (0s and 1s) or hex, and turn binary back into text.', type: 'text', mono: true, sample: 'Hi!',
  opts: [{k: 'm', t: 'seg', d: 'b', ch: [['b', 'Text → binary'], ['h', 'Text → hex'], ['t', 'Binary or hex → text']]}],
  run: function(s, o){ var B = new TextEncoder().encode(s); if (o.m === 'b') return Array.from(B, function(x){ return x.toString(2).padStart(8, '0'); }).join(' '); if (o.m === 'h') return Array.from(B, function(x){ return x.toString(16).padStart(2, '0'); }).join(' ');
    var t = s.trim(), bytes; if (/^[01\s]+$/.test(t)) bytes = (t.replace(/\s/g, '').match(/.{1,8}/g) || []).map(function(x){ return parseInt(x, 2); }); else if (/^[0-9a-f\s]+$/i.test(t)) bytes = (t.replace(/\s/g, '').match(/.{1,2}/g) || []).map(function(x){ return parseInt(x, 16); }); else return {err: 'Paste 0s and 1s, or hex like 48 69.'};
    try { return new TextDecoder('utf-8', {fatal: true}).decode(new Uint8Array(bytes)); } catch(e){ return {err: 'Those bytes aren\'t readable text.'}; } }});

add({id: 'url-parser', name: 'Link inspector', cat: 'dev', ic: '🔎', aud: 'w', kw: 'url parser query string decode link parts parameters remove tracking',
  desc: 'Break a link into its parts, read every parameter, and get a clean copy without tracking tags.', type: 'calc',
  fields: [{k: 'u', t: 'url', l: 'Link', d: 'https://shop.example.com/item/42?color=blue&utm_source=newsletter&fbclid=abc123#reviews', wide: true}],
  run: function(v){ var u; try { u = new URL(/^\w+:/.test(v.u) ? v.u : 'https://' + v.u); } catch(e){ return [['Link', 'That doesn\'t look like a link']]; } var rows = [], clean = new URL(u);
    Array.from(u.searchParams).forEach(function(p){ rows.push([p[0], p[1]]); if (/^(utm_|fbclid|gclid|mc_|igshid|si$|ref$|_hs|yclid|msclkid|twclid|ttclid)/i.test(p[0])) clean.searchParams.delete(p[0]); });
    return [['Clean link (tracking removed)', clean.toString()], ['Site', u.hostname, false], ['Path', u.pathname, false], u.hash ? ['Anchor', u.hash, false] : null, rows.length ? {table: {head: ['Parameter', 'Value'], rows: rows}} : 'No parameters.']; }});

add({id: 'device-info', name: 'My screen and browser', cat: 'dev', ic: '📱', aud: 'cw', kw: 'what is my screen size resolution viewport browser version device pixel ratio user agent',
  desc: 'See your screen size, browser window size, pixel density, browser and more. Handy for design and support tickets.', type: 'custom',
  mount: function(root, h){
    var out = h.el('div');
    function run(){ var ua = navigator.userAgent, br = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other', os = /iPhone|iPad|iPod/.test(ua) ? 'iOS / iPadOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Other';
      out.replaceChildren(h.stats([['Screen', screen.width + ' × ' + screen.height], ['Browser window', innerWidth + ' × ' + innerHeight, false], ['Pixel ratio', String(devicePixelRatio), false], ['Real pixels', Math.round(screen.width * devicePixelRatio) + ' × ' + Math.round(screen.height * devicePixelRatio), false], ['Browser', br, false], ['System', os, false], ['Language', navigator.language, false], ['Time zone', Intl.DateTimeFormat().resolvedOptions().timeZone, false], ['Dark mode', matchMedia('(prefers-color-scheme: dark)').matches ? 'On' : 'Off', false], ['Touch screen', navigator.maxTouchPoints > 0 ? 'Yes' : 'No', false], {node: h.el('div', {class: 'li mono', style: 'font-size:13px;word-break:break-all', text: ua})}])); }
    addEventListener('resize', h.debounce(run, 100)); root.append(out, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy all', onclick: function(){ h.copy(out.innerText); }}))); run();
  }});

/* passwords */
add({id: 'password-generator', name: 'Password generator', cat: 'dev', ic: '🔑', aud: 'csw', kw: 'strong password generator random secure passphrase',
  desc: 'Make strong random passwords or easy-to-type passphrases, made on your device with secure randomness.', type: 'gen', mono: true,
  opts: [{k: 'm', t: 'seg', l: 'Kind', d: 'pw', ch: [['pw', 'Password'], ['pp', 'Passphrase'], ['pin', 'PIN']]}, {k: 'n', t: 'range', l: 'Length', d: 18, min: 6, max: 64, show: function(o){ return o.m === 'pw'; }}, {k: 'w', t: 'range', l: 'Words', d: 5, min: 3, max: 10, show: function(o){ return o.m === 'pp'; }}, {k: 'pn', t: 'range', l: 'Digits', d: 6, min: 4, max: 12, show: function(o){ return o.m === 'pin'; }}, {k: 's', t: 'check', l: 'Symbols (!@#…)', d: true, show: function(o){ return o.m === 'pw'; }}, {k: 'x', t: 'check', l: 'Skip look-alikes (0 O l 1)', d: true, show: function(o){ return o.m === 'pw'; }}],
  run: function(o){ function R(n){ var a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= lim); return a[0] % n; }
    if (o.m === 'pin') { var p = ''; for (var i = 0; i < o.pn; i++) p += R(10); return p; }
    if (o.m === 'pp') { var W = 'acid acorn actor agent alarm album alien alpha amber anchor angle apple apron arena armor arrow aspen atlas attic audio autumn award bacon badge bagel baker bamboo banjo barn basil beach beacon beard berry bison blade blank blaze bloom board bonus boost brave bread brick bridge brook brush bucket buddy bugle cabin cable cactus camel candle canoe canyon carbon cargo castle cedar chalk charm cheek chess chili chorus cider cinema circus citrus clay cliff clock cloud clover cobalt cocoa comet coral cotton cousin crane crater crisp crown crystal cube cycle daisy dance delta denim desert diesel dingo disco dolphin donut dragon dream drift drum eagle earth echo eclipse elbow ember engine equal fabric falcon fancy feast fern fiber fiesta film flame flask fleet flint flute focus forest fossil fox frost fruit galaxy garden garlic gecko giant ginger glacier globe glove goat gold gravel guitar habit hammer harbor hazel heron hippo honey horizon hotel humble igloo indigo iron island ivory jacket jaguar jelly jewel jungle kayak kettle kiwi koala ladder lagoon lantern laser lemon lilac lime linen lion llama lobster lotus lunar magnet mango maple marble meadow melon meteor mint mirror mocha monkey moose mosaic motor muffin mural nectar needle neon nickel noble nutmeg oasis ocean olive onion opal orbit otter oyster paddle panda paper parrot pasta peach pebble pepper piano pickle pilot pixel planet plaza plum polar pony poppy prism puzzle quartz quill radar radish raven reef rhino ribbon river robin rocket rodeo ruby saddle salmon salsa sandal satin scarf scout shadow shell sierra silver sketch sloth snow solar sonic spark spice spider spruce squid stable star stone storm sugar summit sunny swan tango teapot tiger timber toast topaz torch tower tulip tundra turtle twig ultra umbrella unicorn urban valley velvet violet vista volcano waffle walnut walrus water willow window winter wizard wolf yacht yarn yeti yogurt zebra zenith zesty zinc'.split(' ');
      var a = []; for (var j = 0; j < o.w; j++) a.push(W[R(W.length)]); a[R(a.length)] += R(90) + 10; return a.join('-'); }
    var sets = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*-_=+?']; if (!o.x) { sets[0] += 'l'; sets[1] += 'IO'; sets[2] += '01'; } if (!o.s) sets.pop();
    var all = sets.join(''), out = sets.map(function(s){ return s[R(s.length)]; }); while (out.length < o.n) out.push(all[R(all.length)]); for (var k = out.length - 1; k > 0; k--) { var q = R(k + 1), t = out[k]; out[k] = out[q]; out[q] = t; } return out.join('');
  }, about: 'Passwords are made with your browser\'s secure random numbers and are never stored or sent.'});

add({id: 'password-strength', name: 'Password strength checker', cat: 'dev', ic: '🛡️', aud: 'csw', kw: 'password strength test how strong is my password crack time',
  desc: 'See roughly how long a password would take to guess, and what would make it stronger. It never leaves your device.', type: 'custom',
  mount: function(root, h){
    var inp = h.el('input', {type: 'password', 'aria-label': 'Password', autocomplete: 'off', placeholder: 'Type a password'}), show = h.el('button', {type: 'button', class: 'btn g sm', text: 'Show', onclick: function(){ inp.type = inp.type === 'password' ? 'text' : 'password'; show.textContent = inp.type === 'password' ? 'Show' : 'Hide'; }}), out = h.el('div'), bar = h.el('div', {class: 'bar'}, h.el('i'));
    var COMMON = /^(password|123456|12345678|qwerty|abc123|111111|letmein|iloveyou|admin|welcome|monkey|dragon|football|baseball|sunshine|princess|starwars|passw0rd|trustno1|000000|654321)/i;
    function run(){ var p = inp.value, pool = 0; if (/[a-z]/.test(p)) pool += 26; if (/[A-Z]/.test(p)) pool += 26; if (/\d/.test(p)) pool += 10; if (/[^A-Za-z0-9]/.test(p)) pool += 33;
      var bits = p.length * Math.log2(pool || 1); if (/(.)\1{2,}/.test(p)) bits -= 10; if (/(0123|1234|2345|3456|abcd|qwer|asdf)/i.test(p)) bits -= 12; if (COMMON.test(p)) bits = Math.min(bits, 10); if (/^[A-Za-z]+\d{1,4}[!.]?$/.test(p)) bits -= 15; bits = Math.max(0, bits);
      var sec = Math.pow(2, bits) / 1e10 / 2, t = sec < 1 ? 'instantly' : sec < 3600 ? Math.round(sec / 60) + ' minutes' : sec < 86400 * 2 ? Math.round(sec / 3600) + ' hours' : sec < 3.15e7 * 2 ? Math.round(sec / 86400) + ' days' : sec < 3.15e7 * 1e6 ? h.n(sec / 3.15e7, 0) + ' years' : 'millions of years +';
      var lvl = bits < 28 ? 0 : bits < 45 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4, L = ['Very weak', 'Weak', 'Okay', 'Strong', 'Very strong'], C = ['#d64545', '#e8833a', '#d9b400', '#5bb04f', '#1f9d55'];
      bar.firstChild.style.cssText = 'width:' + (p ? (lvl + 1) * 20 : 0) + '%;background:' + C[lvl];
      var tips = []; if (p.length < 12) tips.push('Make it at least 12 characters (longer beats clever).'); if (pool < 60) tips.push('Mix lowercase, capitals, numbers and a symbol.'); if (COMMON.test(p)) tips.push('This starts like a very common password.'); if (/(.)\1{2,}/.test(p)) tips.push('Avoid repeating the same character.'); tips.push('Use a different password for every site, kept in a password manager.');
      out.replaceChildren(p ? h.stats([['Strength', L[lvl]], ['Time to guess', t, false], ['Length', p.length + ' characters', false]].concat(tips)) : ''); }
    inp.addEventListener('input', run);
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'inp'}, inp, show), bar), out, h.el('p', {class: 'note', text: 'A rough guide, assuming a fast offline guessing attack (10 billion tries a second). What you type is never stored or sent.'}));
  }});

/* QR codes (qrcode-generator, MIT) */
add({id: 'qr-code-generator', name: 'QR code maker', cat: 'social', ic: '🔳', aud: 'csw', kw: 'qr code generator free link wifi qr code contact vcard email sms no expiry',
  desc: 'Make a QR code for a link, Wi-Fi, contact card, email or text. The code never expires. No sign-up.', type: 'custom',
  how: ['Pick what the code should do and fill in the details.', 'Save the picture. It works forever: there is no redirect link that could stop working.'],
  mount: function(root, h, st){
    var o = h.defaults([{k: 'k', d: 'url'}, {k: 'u', d: 'https://example.com'}, {k: 'ss', d: ''}, {k: 'pw', d: ''}, {k: 'sec', d: 'WPA'}, {k: 'n', d: ''}, {k: 'ph', d: ''}, {k: 'em', d: ''}, {k: 'org', d: ''}, {k: 'tx', d: ''}, {k: 'fg', d: '#000000'}, {k: 'bg', d: '#ffffff'}, {k: 'ec', d: 'M'}], st.get());
    var cv = h.el('canvas', {'aria-label': 'QR code', style: 'width:min(100%,320px);display:block;margin:0 auto;border-radius:12px;image-rendering:pixelated'}), err = h.el('p', {class: 'err'});
    function esc(s){ return String(s || '').replace(/([\;,:"])/g, '\\$1'); }
    function data(){ switch (o.k) { case 'url': return /^\w+:/.test(o.u) || !o.u ? o.u : 'https://' + o.u; case 'wifi': return 'WIFI:T:' + (o.sec === 'nopass' ? 'nopass' : o.sec) + ';S:' + esc(o.ss) + ';' + (o.sec === 'nopass' ? '' : 'P:' + esc(o.pw) + ';') + ';';
      case 'vcard': return 'BEGIN:VCARD\nVERSION:3.0\nFN:' + o.n + '\nN:' + o.n.split(' ').reverse().join(';') + '\n' + (o.org ? 'ORG:' + o.org + '\n' : '') + (o.ph ? 'TEL:' + o.ph + '\n' : '') + (o.em ? 'EMAIL:' + o.em + '\n' : '') + (o.u && o.u !== 'https://example.com' ? 'URL:' + o.u + '\n' : '') + 'END:VCARD';
      case 'email': return 'mailto:' + o.em + (o.tx ? '?subject=' + encodeURIComponent(o.tx) : ''); case 'sms': return 'SMSTO:' + o.ph + ':' + o.tx; case 'tel': return 'tel:' + o.ph.replace(/[^\d+]/g, ''); default: return o.tx; } }
    var ready = h.loadScript('/a/v/qrcode.js');
    function draw(){ ready.then(function(){ var d = data(); err.textContent = ''; if (!d) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); return; } window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8']; var q; try { q = window.qrcode(0, o.ec); q.addData(d); q.make(); } catch(e){ err.textContent = 'That is too much for one QR code. Shorten it.'; return; }
      var n = q.getModuleCount(), quiet = 4, s = Math.max(4, Math.floor(1024 / (n + 2 * quiet))), W = (n + 2 * quiet) * s; cv.width = cv.height = W; var x = cv.getContext('2d'); x.fillStyle = o.bg; x.fillRect(0, 0, W, W); x.fillStyle = o.fg;
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + quiet) * s, (r + quiet) * s, s, s);
      var L1 = TB.color.lum(TB.color.parse(o.fg)), L2 = TB.color.lum(TB.color.parse(o.bg)); if ((Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05) < 4 || L1 > L2) err.textContent = L1 > L2 ? 'Light codes on dark backgrounds don\'t scan on some phones. Use a dark color on light.' : 'These colors are too close; some phones won\'t scan it.'; }, function(e){ err.textContent = e.message; }); }
    var fields = [{k: 'k', t: 'seg', l: 'QR code for', ch: [['url', 'Link'], ['wifi', 'Wi-Fi'], ['vcard', 'Contact'], ['email', 'Email'], ['sms', 'Text message'], ['tel', 'Phone call'], ['text', 'Plain text']]},
      {k: 'u', t: 'url', l: 'Link', wide: true, show: function(o){ return o.k === 'url' || o.k === 'vcard'; }}, {k: 'ss', t: 'text', l: 'Wi-Fi name', show: function(o){ return o.k === 'wifi'; }}, {k: 'pw', t: 'text', l: 'Wi-Fi password', show: function(o){ return o.k === 'wifi' && o.sec !== 'nopass'; }}, {k: 'sec', t: 'seg', l: 'Security', ch: [['WPA', 'WPA/WPA2/WPA3'], ['WEP', 'WEP'], ['nopass', 'None']], show: function(o){ return o.k === 'wifi'; }},
      {k: 'n', t: 'text', l: 'Full name', show: function(o){ return o.k === 'vcard'; }}, {k: 'org', t: 'text', l: 'Company', show: function(o){ return o.k === 'vcard'; }}, {k: 'ph', t: 'tel', l: 'Phone', show: function(o){ return /vcard|sms|tel/.test(o.k); }}, {k: 'em', t: 'email', l: 'Email', show: function(o){ return o.k === 'vcard' || o.k === 'email'; }},
      {k: 'tx', t: 'area', l: 'Message', rows: 3, show: function(o){ return /email|sms|text/.test(o.k); }}, {k: 'fg', t: 'color', l: 'Code color'}, {k: 'bg', t: 'color', l: 'Background'}, {k: 'ec', t: 'seg', l: 'Damage resistance', ch: [['L', 'Low'], ['M', 'Medium'], ['Q', 'High'], ['H', 'Highest']]}];
    root.append(h.el('div', {class: 'box'}, cv, err, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Save QR code', onclick: function(){ h.blob(cv, 'image/png').then(function(b){ h.save(b, 'qr-code.png'); }); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Copy as SVG', onclick: function(){ ready.then(function(){ var d = data(); if (!d) return h.toast('Fill in the details first'); var q; try { q = window.qrcode(0, o.ec); q.addData(d); q.make(); } catch(e){ return h.toast('That is too much for one QR code'); } var n = q.getModuleCount(), m = 4, p = ''; for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) p += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z'; h.copy('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="' + o.bg + '"/><path d="' + p + '" fill="' + o.fg + '"/></svg>'); }); }}))),
      h.el('div', {class: 'box'}, h.form(fields, o, draw, st)));
    draw();
  }});
})();
