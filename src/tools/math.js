/* Math tools. A small safe expression reader is shared by the calculators (no eval). */
(function(){
var add = TB.add.bind(TB);
/* recursive-descent parser: + - * / ^ ( ) % ! functions constants, implied multiply */
function calc(src, deg){
  var s = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/,/g, ''), i = 0;
  var F = {sin: function(x){ return Math.sin(deg ? x * Math.PI / 180 : x); }, cos: function(x){ return Math.cos(deg ? x * Math.PI / 180 : x); }, tan: function(x){ return Math.tan(deg ? x * Math.PI / 180 : x); },
    asin: function(x){ var r = Math.asin(x); return deg ? r * 180 / Math.PI : r; }, acos: function(x){ var r = Math.acos(x); return deg ? r * 180 / Math.PI : r; }, atan: function(x){ var r = Math.atan(x); return deg ? r * 180 / Math.PI : r; },
    sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log: Math.log10, log2: Math.log2, abs: Math.abs, exp: Math.exp, round: Math.round, floor: Math.floor, ceil: Math.ceil};
  var K = {pi: Math.PI, e: Math.E, tau: 2 * Math.PI};
  function ws(){ while (s[i] === ' ') i++; }
  function peek(){ ws(); return s[i]; }
  function expr(){ var v = term(); for (;;) { var c = peek(); if (c === '+') { i++; v += term(); } else if (c === '-') { i++; v -= term(); } else return v; } }
  function term(){ var v = unary(); for (;;) { var c = peek(); if (c === '*') { i++; v *= unary(); } else if (c === '/') { i++; v /= unary(); } else if (c && /[a-z(\d.]/i.test(c)) { v *= unary(); } else return v; } }
  function unary(){ var c = peek(); if (c === '-') { i++; return -unary(); } if (c === '+') { i++; return unary(); } return pow(); }
  function pow(){ var b = post(); if (peek() === '^' || (s[i] === '*' && s[i + 1] === '*')) { i += s[i] === '^' ? 1 : 2; return Math.pow(b, unary()); } return b; }
  function post(){ var v = atom(); for (;;) { var c = peek(); if (c === '!') { i++; v = fact(v); } else if (c === '%') { i++; v /= 100; } else return v; } }
  function atom(){
    var c = peek();
    if (c === '(') { i++; var v = expr(); if (peek() !== ')') throw new Error('Missing )'); i++; return v; }
    var m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i); if (m) { i += m[0].length; return parseFloat(m[0]); }
    m = s.slice(i).match(/^[a-z]+\d?/i);
    if (m) { var w = m[0].toLowerCase(); i += m[0].length; if (w in K) return K[w]; if (w in F) { var a; if (peek() === '(') { i++; a = expr(); if (peek() !== ')') throw new Error('Missing )'); i++; } else a = post(); return F[w](a); } throw new Error('Unknown word: ' + m[0]); }
    throw new Error(c ? 'Unexpected ' + c : 'Unfinished sum');
  }
  function fact(n){ if (n < 0 || n !== Math.floor(n)) return gamma(n + 1); if (n > 170) return Infinity; var r = 1; for (var k = 2; k <= n; k++) r *= k; return r; }
  function gamma(z){ if (z < .5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z)); z -= 1; var g = 7, C = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61503916999185, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7], x = C[0]; for (var k = 1; k < 9; k++) x += C[k] / (z + k); var t = z + g + .5; return Math.sqrt(2 * Math.PI) * Math.pow(t, z + .5) * Math.exp(-t) * x; }
  var r = expr(); if (i < s.length && peek() !== undefined) throw new Error('Unexpected ' + s[i]); return r;
}
TB.calc = calc;
function fmt(x){ if (!isFinite(x)) return isNaN(x) ? 'Not a number' : (x > 0 ? '∞' : '−∞'); var r = +x.toPrecision(12); return Math.abs(r) >= 1e15 || (r !== 0 && Math.abs(r) < 1e-9) ? r.toExponential(8).replace(/\.?0+e/, 'e') : String(r); }
function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
function frac(x, maxD){ maxD = maxD || 10000; var s = Math.sign(x); x = Math.abs(x); var a = Math.floor(x), h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x; for (var n = 0; n < 40; n++) { a = Math.floor(b); var h2 = a * h1 + h0, k2 = a * k1 + k0; if (k2 > maxD) break; h0 = h1; h1 = h2; k0 = k1; k1 = k2; if (Math.abs(x - h1 / k1) < 1e-12) break; b = 1 / (b - a); } return [s * h1, k1]; }
TB.frac = frac;

add({id: 'calculator', name: 'Scientific calculator', cat: 'math', ic: '🧮', aud: 'sw', kw: 'calculator online scientific sin cos log square root exponent',
  desc: 'A clean calculator with sin, cos, log, powers and roots. Type the whole sum or tap the keys.', type: 'custom',
  mount: function(root, h, st){
    var o = st.get(), deg = o.deg !== false, hist = o.hist || [];
    var inp = h.el('input', {type: 'text', class: 'mono', 'aria-label': 'Sum', inputmode: h.touch ? 'none' : 'text', autocomplete: 'off', style: 'width:100%;border:0;background:none;font-size:28px;text-align:right;padding:8px 4px;outline:none;color:var(--ink)'}), res = h.el('div', {style: 'text-align:right;font-size:22px;color:var(--soft);min-height:32px;font-variant-numeric:tabular-nums', 'aria-live': 'polite'});
    var ans = 0;
    function live(){ try { var v = calc(inp.value.replace(/ans/gi, '(' + ans + ')'), deg); res.textContent = inp.value.trim() ? '= ' + fmt(v) : ''; return v; } catch(e){ res.textContent = ''; return null; } }
    function eq(){ var v; try { v = calc(inp.value.replace(/ans/gi, '(' + ans + ')'), deg); } catch(e){ res.textContent = e.message; return; } hist.unshift(inp.value + ' = ' + fmt(v)); hist = hist.slice(0, 20); ans = v; inp.value = fmt(v); res.textContent = ''; save(); drawH(); }
    function save(){ st.set({deg: deg, hist: hist}); }
    function put(t){ var a = inp.selectionStart == null ? inp.value.length : inp.selectionStart, b = inp.selectionEnd == null ? a : inp.selectionEnd; inp.value = inp.value.slice(0, a) + t + inp.value.slice(b); inp.selectionStart = inp.selectionEnd = a + t.length; live(); }
    inp.addEventListener('input', live); inp.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); eq(); } });
    var K = [['sin(', 'cos(', 'tan(', 'π', '^'], ['√(', 'ln(', 'log(', '(', ')'], ['7', '8', '9', '÷', '⌫'], ['4', '5', '6', '×', 'C'], ['1', '2', '3', '−', '%'], ['0', '.', 'ans', '+', '=']];
    var pad = h.el('div', {style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:10px'});
    K.forEach(function(row){ row.forEach(function(k){ var isOp = /[÷×−+=^]/.test(k), b = h.el('button', {type: 'button', class: 'btn' + (k === '=' ? '' : ' g'), style: 'min-height:54px;padding:0;font-size:' + (k.length > 2 ? 16 : 21) + 'px' + (isOp && k !== '=' ? ';color:var(--acc)' : ''), text: k.replace('(', ''), 'aria-label': k === '⌫' ? 'Delete' : k === 'C' ? 'Clear' : k,
      onclick: function(){ if (k === '=') eq(); else if (k === 'C') { inp.value = ''; live(); } else if (k === '⌫') { var a = inp.selectionStart || inp.value.length; if (inp.selectionStart !== inp.selectionEnd) put(''); else { inp.value = inp.value.slice(0, a - 1) + inp.value.slice(a); inp.selectionStart = inp.selectionEnd = a - 1; live(); } } else put(k === '−' ? '-' : k === '×' ? '×' : k); }}); pad.appendChild(b); }); });
    var dg = h.el('button', {type: 'button', class: 'btn g sm', text: deg ? 'Degrees' : 'Radians', onclick: function(){ deg = !deg; dg.textContent = deg ? 'Degrees' : 'Radians'; save(); live(); }});
    var hb = h.el('div', {class: 'list', style: 'margin-top:12px'});
    function drawH(){ hb.replaceChildren(); hist.slice(0, 6).forEach(function(x){ hb.appendChild(h.el('button', {type: 'button', class: 'li mono', style: 'border:0;text-align:right;width:100%;cursor:pointer;justify-content:flex-end', text: x, onclick: function(){ inp.value = x.split(' = ')[1]; live(); }})); }); }
    root.append(h.el('div', {class: 'box'}, h.el('div', {style: 'display:flex;justify-content:space-between;align-items:center'}, dg, h.el('span', {class: 'note', style: 'margin:0', text: 'Type or tap'})), inp, res, pad), hb); drawH();
  }});

add({id: 'percentage-calculator', name: 'Percentage calculator', cat: 'math', ic: '％', aud: 'csw', kw: 'percent of what percent percentage increase decrease change calculator',
  desc: 'What is 15% of 80? 12 is what percent of 50? How much did it go up? Every percent question in one place.', type: 'calc',
  fields: [{k: 'm', t: 'seg', l: 'Question', d: 'of', ch: [['of', 'X% of Y'], ['what', 'X is what % of Y'], ['chg', '% change from X to Y'], ['add', 'Y plus or minus X%']]}, {k: 'x', l: 'X', d: 15}, {k: 'y', l: 'Y', d: 80}],
  run: function(v, h){
    if (!isFinite(v.x) || !isFinite(v.y)) return null;
    if (v.m === 'of') return [[v.x + '% of ' + v.y, h.n(v.x / 100 * v.y)], [v.y + ' minus ' + v.x + '%', h.n(v.y * (1 - v.x / 100)), false], [v.y + ' plus ' + v.x + '%', h.n(v.y * (1 + v.x / 100)), false]];
    if (v.m === 'what') return [[v.x + ' is', v.y ? h.n(v.x / v.y * 100) + '% of ' + v.y : '—']];
    if (v.m === 'chg') { var c = (v.y - v.x) / Math.abs(v.x) * 100; return [['Change', v.x ? (c > 0 ? '+' : '') + h.n(c) + '%' : '—'], ['Difference', h.n(v.y - v.x), false], [c >= 0 ? 'It went up' : 'It went down', h.n(Math.abs(c)) + '%', false]]; }
    return [[v.y + ' + ' + v.x + '%', h.n(v.y * (1 + v.x / 100))], [v.y + ' − ' + v.x + '%', h.n(v.y * (1 - v.x / 100)), false]];
  }});

add({id: 'fraction-calculator', name: 'Fraction calculator', cat: 'math', ic: '½', aud: 's', kw: 'add subtract multiply divide fractions mixed numbers simplify',
  desc: 'Add, subtract, multiply and divide fractions and mixed numbers, with the answer simplified.', type: 'calc',
  fields: [{k: 'a', t: 'text', l: 'First fraction', d: '1 1/2', ph: '3/4 or 1 1/2'}, {k: 'op', t: 'seg', l: 'Do', d: '+', ch: [['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷']]}, {k: 'b', t: 'text', l: 'Second fraction', d: '2/3'}],
  run: function(v, h){
    function P(s){ s = String(s).trim(); var m = s.match(/^(-?\d+)\s+(\d+)\/(\d+)$/); if (m) { var w = +m[1]; return [w * +m[3] + (w < 0 ? -1 : 1) * +m[2], +m[3]]; } m = s.match(/^(-?\d+)\/(-?\d+)$/); if (m) return [+m[1], +m[2]]; if (/^-?\d*\.?\d+$/.test(s)) return frac(+s); return null; }
    var a = P(v.a), b = P(v.b); if (!a || !b || !a[1] || !b[1]) return [['Answer', 'Type fractions like 3/4 or 1 1/2']];
    var n, d; if (v.op === '+') { n = a[0] * b[1] + b[0] * a[1]; d = a[1] * b[1]; } else if (v.op === '-') { n = a[0] * b[1] - b[0] * a[1]; d = a[1] * b[1]; } else if (v.op === '*') { n = a[0] * b[0]; d = a[1] * b[1]; } else { n = a[0] * b[1]; d = a[1] * b[0]; }
    if (!d) return [['Answer', 'Can\'t divide by zero']]; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d) || 1; n /= g; d /= g;
    var whole = Math.trunc(n / d), rem = Math.abs(n % d);
    return [['Answer', d === 1 ? String(n) : n + '/' + d], ['Mixed number', d === 1 ? String(n) : whole ? whole + ' ' + rem + '/' + d : n + '/' + d, false], ['Decimal', h.n(n / d, 6), false]];
  }});

add({id: 'simplify-fraction', name: 'Simplify fraction / decimal to fraction', cat: 'math', ic: '⅞', aud: 's', kw: 'reduce fraction lowest terms decimal to fraction convert',
  desc: 'Reduce any fraction to lowest terms, or turn a decimal like 0.375 into a fraction.', type: 'calc',
  fields: [{k: 'x', t: 'text', l: 'Fraction or decimal', d: '18/24', ph: '18/24 or 0.375'}],
  run: function(v, h){
    var s = String(v.x).trim(), m = s.match(/^(-?\d+)\s*\/\s*(-?\d+)$/), n, d;
    if (m) { n = +m[1]; d = +m[2]; if (!d) return [['Answer', 'The bottom number can\'t be 0']]; var g = gcd(n, d); n /= g; d /= g; if (d < 0) { n = -n; d = -d; } }
    else if (/^-?\d*\.?\d+$/.test(s)) { var dec = (s.split('.')[1] || '').length; if (dec <= 9) { d = Math.pow(10, dec); n = Math.round(+s * d); var g2 = gcd(n, d); n /= g2; d /= g2; } else { var f = frac(+s); n = f[0]; d = f[1]; } }
    else return [['Answer', 'Type a fraction like 18/24 or a decimal like 0.375']];
    var w = Math.trunc(n / d), r = Math.abs(n % d);
    return [['Simplest form', d === 1 ? String(n) : n + '/' + d], d === 1 || !w ? null : ['Mixed number', w + ' ' + r + '/' + d, false], ['Decimal', h.n(n / d, 8), false], ['Percent', h.n(n / d * 100, 4) + '%', false]];
  }});

function nums(s){ return (String(s).match(/-?\d*\.?\d+(e[+-]?\d+)?/gi) || []).map(Number).filter(isFinite); }
add({id: 'average-calculator', name: 'Average, median and mode', cat: 'math', ic: '📊', aud: 'sw', kw: 'mean median mode range average calculator statistics list numbers',
  desc: 'Paste a list of numbers to get the mean, median, mode, range, sum and more at once.', type: 'calc',
  fields: [{k: 'x', t: 'area', l: 'Numbers (any separator)', d: '4, 8, 15, 16, 23, 42', wide: true, rows: 4}],
  run: function(v, h){
    var a = nums(v.x).sort(function(p, q){ return p - q; }), n = a.length; if (!n) return [['Mean', '—']];
    var sum = a.reduce(function(p, q){ return p + q; }, 0), mean = sum / n, med = n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2, cnt = {}, mx = 0;
    a.forEach(function(x){ cnt[x] = (cnt[x] || 0) + 1; mx = Math.max(mx, cnt[x]); }); var modes = Object.keys(cnt).filter(function(k){ return cnt[k] === mx; });
    return [['Mean (average)', h.n(mean, 6)], ['Median', h.n(med, 6)], ['Mode', mx > 1 ? modes.slice(0, 5).join(', ') : 'None (no repeats)'], ['Range', h.n(a[n - 1] - a[0], 6)], ['Sum', h.n(sum, 6)], ['Count', String(n)], ['Smallest', h.n(a[0], 6)], ['Largest', h.n(a[n - 1], 6)]];
  }});

add({id: 'standard-deviation', name: 'Standard deviation', cat: 'math', ic: 'σ', aud: 's', kw: 'standard deviation variance sample population statistics calculator',
  desc: 'Get the standard deviation and variance of a list, for a sample or a whole population, with the steps.', type: 'calc',
  fields: [{k: 'x', t: 'area', l: 'Numbers', d: '2, 4, 4, 4, 5, 5, 7, 9', wide: true, rows: 4}, {k: 't', t: 'seg', l: 'Data is', d: 's', ch: [['s', 'A sample'], ['p', 'The whole population']]}],
  run: function(v, h){
    var a = nums(v.x), n = a.length; if (n < 2) return [['Standard deviation', 'Enter at least 2 numbers']];
    var m = a.reduce(function(p, q){ return p + q; }, 0) / n, ss = a.reduce(function(p, q){ return p + (q - m) * (q - m); }, 0), va = ss / (v.t === 's' ? n - 1 : n);
    return [['Standard deviation', h.n(Math.sqrt(va), 6)], ['Variance', h.n(va, 6), false], ['Mean', h.n(m, 6), false], ['Count', String(n), false], ['Sum of squares', h.n(ss, 6), false], 'Formula: √(Σ(x − mean)² ÷ ' + (v.t === 's' ? '(n − 1)' : 'n') + ')'];
  }});

add({id: 'gcd-lcm', name: 'GCF and LCM', cat: 'math', ic: '🔗', aud: 's', kw: 'greatest common factor divisor least common multiple gcd lcm hcf',
  desc: 'Find the greatest common factor and least common multiple of two or more numbers.', type: 'calc',
  fields: [{k: 'x', t: 'text', l: 'Whole numbers', d: '12, 18, 30', wide: true}],
  run: function(v, h){ var a = nums(v.x).map(Math.round).filter(function(x){ return x; }); if (a.length < 2) return [['GCF', 'Enter two or more whole numbers']]; var g = a.reduce(gcd), l = a.reduce(function(p, q){ return Math.abs(p * q) / gcd(p, q); }); return [['Greatest common factor', h.n(g, 0)], ['Least common multiple', h.n(l, 0)]]; }});

function factor(n){ var f = [], d = 2; while (d * d <= n) { while (n % d === 0) { f.push(d); n /= d; } d += d === 2 ? 1 : 2; } if (n > 1) f.push(n); return f; }
add({id: 'prime-checker', name: 'Prime number checker', cat: 'math', ic: '🔢', aud: 's', kw: 'is it prime factorization prime factors factors of a number divisors',
  desc: 'Is it prime? Get the prime factors and every factor of any whole number.', type: 'calc',
  fields: [{k: 'n', t: 'int', l: 'Whole number', d: 360}],
  run: function(v, h){ var n = Math.round(v.n); if (!(n > 1) || n > 9007199254740991) return [['Prime?', 'Enter a whole number above 1']]; var f = factor(n), divs = [];
    if (n <= 1e10) { for (var i = 1; i * i <= n; i++) if (n % i === 0) { divs.push(i); if (i * i !== n) divs.push(n / i); } divs.sort(function(a, b){ return a - b; }); }
    var grp = {}; f.forEach(function(x){ grp[x] = (grp[x] || 0) + 1; });
    return [['Prime?', f.length === 1 ? 'Yes, ' + n + ' is prime' : 'No'], ['Prime factors', Object.keys(grp).map(function(k){ return grp[k] > 1 ? k + '^' + grp[k] : k; }).join(' × '), false], divs.length ? ['All factors (' + divs.length + ')', divs.length > 60 ? divs.slice(0, 60).join(', ') + '…' : divs.join(', '), false] : null]; }});

add({id: 'number-base-converter', name: 'Binary, hex and decimal converter', cat: 'math', ic: '💻', aud: 'sw', kw: 'binary to decimal decimal to binary hex octal base converter',
  desc: 'Convert numbers between decimal, binary, hexadecimal and octal as you type.', type: 'calc',
  fields: [{k: 'x', t: 'text', l: 'Number', d: '255'}, {k: 'b', t: 'seg', l: 'It is in', d: '10', ch: [['10', 'Decimal'], ['2', 'Binary'], ['16', 'Hex'], ['8', 'Octal']]}],
  run: function(v){
    var s = String(v.x).trim().toLowerCase().replace(/^0[xbo]/, '').replace(/[\s_]/g, ''), b = +v.b; if (!s) return null;
    var ok = {2: /^-?[01]+$/, 8: /^-?[0-7]+$/, 10: /^-?\d+$/, 16: /^-?[0-9a-f]+$/}[b]; if (!ok.test(s)) return [['Decimal', 'That isn\'t a ' + {2: 'binary', 8: 'octal', 10: 'whole', 16: 'hex'}[b] + ' number']];
    var neg = s[0] === '-'; if (neg) s = s.slice(1); var n = 0n; for (var i = 0; i < s.length; i++) n = n * BigInt(b) + BigInt(parseInt(s[i], 16));
    var sg = neg ? '-' : ''; return [['Decimal', sg + n.toString(10)], ['Binary', sg + n.toString(2).replace(/\B(?=(\d{4})+(?!\d))/g, ' '), false], ['Hex', sg + n.toString(16).toUpperCase(), false], ['Octal', sg + n.toString(8), false]];
  }});

add({id: 'roman-numerals', name: 'Roman numerals converter', cat: 'math', ic: 'Ⅻ', aud: 's', kw: 'roman numerals converter numbers to roman year tattoo',
  desc: 'Turn numbers into Roman numerals and back, from 1 to 3,999. Handy for years and dates.', type: 'calc',
  fields: [{k: 'x', t: 'text', l: 'Number or Roman numeral', d: '2026'}],
  run: function(v){
    var s = String(v.x).trim().toUpperCase(), V = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    if (/^\d+$/.test(s)) { var n = +s; if (n < 1 || n > 3999) return [['Roman numeral', 'Use 1 to 3,999']]; var r = ''; V.forEach(function(p){ while (n >= p[0]) { r += p[1]; n -= p[0]; } }); return [['Roman numeral', r]]; }
    if (/^[MDCLXVI]+$/.test(s)) { var t = 0, i = 0; V.forEach(function(p){ while (s.indexOf(p[1], i) === i) { t += p[0]; i += p[1].length; } }); if (i !== s.length) return [['Number', 'That isn\'t a valid Roman numeral']]; return [['Number', String(t)]]; }
    return [['Answer', 'Type a number or Roman numeral']];
  }});

add({id: 'scientific-notation', name: 'Scientific notation converter', cat: 'math', ic: '🔬', aud: 's', kw: 'scientific notation standard form e notation convert large small numbers',
  desc: 'Write any number in scientific notation, E notation and engineering notation, or turn them back.', type: 'calc',
  fields: [{k: 'x', t: 'text', l: 'Number', d: '0.000456', ph: '45600 or 4.56e-4 or 4.56 × 10^-4'}, {k: 'p', t: 'int', l: 'Significant figures', d: 3}],
  run: function(v, h){
    var s = String(v.x).replace(/,/g, '').replace(/\s*[x×]\s*10\s*\^\s*/i, 'e').trim(), n = Number(s); if (!s || !isFinite(n)) return [['Scientific notation', 'Type a number']];
    var p = Math.min(15, Math.max(1, Math.round(v.p) || 3)), e = n === 0 ? 0 : Math.floor(Math.log10(Math.abs(n))), m = n / Math.pow(10, e); if (+m.toPrecision(p) >= 10) { m /= 10; e++; }
    var ee = Math.floor(e / 3) * 3;
    return [['Scientific notation', m.toPrecision(p) + ' × 10^' + e], ['E notation', n.toExponential(p - 1), false], ['Engineering', (n / Math.pow(10, ee)).toPrecision(p) + ' × 10^' + ee, false], ['Standard form', Math.abs(e) < 21 ? h.n(+n.toPrecision(p), 20) : '—', false]];
  }});

add({id: 'rounding-calculator', name: 'Rounding calculator', cat: 'math', ic: '⭕', aud: 's', kw: 'round to nearest decimal places significant figures whole number tenth hundredth',
  desc: 'Round a number to decimal places, the nearest 10, 100 or 1,000, or significant figures.', type: 'calc',
  fields: [{k: 'x', l: 'Number', d: 3.14159}, {k: 'to', t: 'sel', l: 'Round to', d: '2', ch: [['0', 'Whole number'], ['1', '1 decimal place (tenths)'], ['2', '2 decimal places (hundredths)'], ['3', '3 decimal places'], ['-1', 'Nearest 10'], ['-2', 'Nearest 100'], ['-3', 'Nearest 1,000'], ['s2', '2 significant figures'], ['s3', '3 significant figures'], ['s4', '4 significant figures']]}],
  run: function(v){ if (!isFinite(v.x)) return null; var t = v.to, r; if (t[0] === 's') r = +v.x.toPrecision(+t.slice(1)); else { var d = +t, k = Math.pow(10, d); r = Math.round((v.x + Math.sign(v.x) * Number.EPSILON) * k) / k; } return [['Rounded', t[0] !== 's' && +t > 0 ? r.toFixed(+t) : String(r)], ['Rounded down', String(t[0] === 's' ? '—' : Math.floor(v.x * Math.pow(10, +t)) / Math.pow(10, +t)), false], ['Rounded up', String(t[0] === 's' ? '—' : Math.ceil(v.x * Math.pow(10, +t)) / Math.pow(10, +t)), false]]; }});

add({id: 'significant-figures', name: 'Significant figures counter', cat: 'math', ic: '🎯', aud: 's', kw: 'sig figs counter significant digits chemistry physics',
  desc: 'Count the significant figures in a number and see which digits count, with the rules spelled out.', type: 'calc',
  fields: [{k: 'x', t: 'text', l: 'Number', d: '0.004050'}],
  run: function(v){
    var s = String(v.x).trim().replace(/,/g, ''); if (!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return [['Significant figures', 'Type a number like 0.004050']];
    var m = s.replace(/^-/, '').split(/e/i)[0], dec = m.indexOf('.') >= 0, d = m.replace('.', '').replace(/^0+/, ''), count, note;
    if (dec) { count = d.length; note = 'Leading zeros never count. Because there is a decimal point, zeros at the end count.'; }
    else { var t = d.replace(/0+$/, ''); count = t.length; note = d.length !== t.length ? 'Zeros at the end of a whole number without a decimal point are not counted (they might only hold place). Write ' + m + '. to show they count.' : 'All the non-zero digits count, and zeros between them count.'; }
    if (!d) { count = dec ? Math.max(1, (m.split('.')[1] || '').length) : 1; note = 'For zero, the zeros after the decimal point count.'; }
    return [['Significant figures', String(count)], note];
  }});

add({id: 'quadratic-solver', name: 'Quadratic equation solver', cat: 'math', ic: '📈', aud: 's', kw: 'quadratic formula solver ax2+bx+c roots discriminant vertex',
  desc: 'Solve ax² + bx + c = 0 with the quadratic formula: roots, discriminant and vertex, real or complex.', type: 'calc',
  fields: [{k: 'a', l: 'a', d: 1}, {k: 'b', l: 'b', d: -3}, {k: 'c', l: 'c', d: 2}],
  run: function(v, h){
    var a = v.a, b = v.b, c = v.c; if (![a, b, c].every(isFinite)) return null; if (!a) return b ? [['x', h.n(-c / b, 8)], 'With a = 0 this is a straight line: x = −c ÷ b.'] : [['x', 'No single answer']];
    var D = b * b - 4 * a * c, vx = -b / (2 * a), vy = a * vx * vx + b * vx + c, r;
    if (D > 0) r = [['x₁', h.n((-b + Math.sqrt(D)) / (2 * a), 8)], ['x₂', h.n((-b - Math.sqrt(D)) / (2 * a), 8), true]];
    else if (D === 0) r = [['x (one repeated root)', h.n(vx, 8)]];
    else { var im = Math.sqrt(-D) / (2 * Math.abs(a)); r = [['x₁', h.n(vx, 6) + ' + ' + h.n(im, 6) + 'i'], ['x₂', h.n(vx, 6) + ' − ' + h.n(im, 6) + 'i', true]]; }
    return r.concat([['Discriminant (b² − 4ac)', h.n(D, 8), false], ['Vertex', '(' + h.n(vx, 6) + ', ' + h.n(vy, 6) + ')', false], D < 0 ? 'Negative discriminant: no real roots, so the answers are complex numbers.' : null]);
  }});

add({id: 'pythagorean-theorem', name: 'Pythagorean theorem', cat: 'math', ic: '📐', aud: 's', kw: 'right triangle hypotenuse a2+b2=c2 missing side calculator',
  desc: 'Find the missing side of a right triangle. Leave the side you want blank.', type: 'calc',
  fields: [{k: 'a', l: 'Side a', d: 3}, {k: 'b', l: 'Side b', d: 4}, {k: 'c', l: 'Hypotenuse c', d: ''}],
  run: function(v, h){
    var a = v.a, b = v.b, c = v.c;
    if (isFinite(a) && isFinite(b) && !isFinite(c)) c = Math.sqrt(a * a + b * b); else if (isFinite(a) && isFinite(c) && !isFinite(b)) b = Math.sqrt(c * c - a * a); else if (isFinite(b) && isFinite(c) && !isFinite(a)) a = Math.sqrt(c * c - b * b); else return [['Answer', 'Fill in two sides and leave one blank']];
    if (!isFinite(a + b + c)) return [['Answer', 'The hypotenuse must be the longest side']];
    return [['a', h.n(a, 6)], ['b', h.n(b, 6), false], ['c (hypotenuse)', h.n(c, 6), false], ['Area', h.n(a * b / 2, 6), false], ['Angle A', h.n(Math.atan2(a, b) * 180 / Math.PI, 4) + '°', false], ['Angle B', h.n(Math.atan2(b, a) * 180 / Math.PI, 4) + '°', false]];
  }});

add({id: 'area-calculator', name: 'Area calculator', cat: 'math', ic: '⬛', aud: 'sw', kw: 'area of rectangle circle triangle square trapezoid square feet room floor',
  desc: 'Area of a rectangle, circle, triangle, trapezoid or ellipse, in any unit. Good for rooms, flooring and homework.', type: 'calc',
  fields: [{k: 's', t: 'seg', l: 'Shape', d: 'rect', ch: [['rect', 'Rectangle'], ['circle', 'Circle'], ['tri', 'Triangle'], ['trap', 'Trapezoid'], ['ell', 'Ellipse']]}, {k: 'a', l: 'Length / radius / base', d: 12}, {k: 'b', l: 'Width / height', d: 10, show: function(o){ return o.s !== 'circle'; }}, {k: 'c', l: 'Second base', d: 6, show: function(o){ return o.s === 'trap'; }}, {k: 'u', t: 'sel', l: 'Unit', d: 'ft', ch: [['ft', 'feet'], ['m', 'meters'], ['in', 'inches'], ['cm', 'centimeters'], ['yd', 'yards']]}],
  run: function(v, h){
    var A = {rect: v.a * v.b, circle: Math.PI * v.a * v.a, tri: v.a * v.b / 2, trap: (v.a + v.c) / 2 * v.b, ell: Math.PI * v.a * v.b}[v.s];
    var P = {rect: 2 * (v.a + v.b), circle: 2 * Math.PI * v.a, tri: null, trap: null, ell: Math.PI * (3 * (v.a + v.b) - Math.sqrt((3 * v.a + v.b) * (v.a + 3 * v.b)))}[v.s];
    var toM = {ft: .3048, m: 1, in: .0254, cm: .01, yd: .9144}[v.u]; if (!isFinite(A)) return null;
    return [['Area', h.n(A, 4) + ' sq ' + v.u], P != null && isFinite(P) ? [v.s === 'circle' ? 'Circumference' : 'Perimeter', h.n(P, 4) + ' ' + v.u, false] : null, v.u !== 'm' ? ['In square meters', h.n(A * toM * toM, 4) + ' m²', false] : ['In square feet', h.n(A / .09290304, 4) + ' sq ft', false]];
  }});

add({id: 'volume-calculator', name: 'Volume calculator', cat: 'math', ic: '🧊', aud: 'sw', kw: 'volume of cube cylinder sphere cone box cubic feet liters gallons',
  desc: 'Volume of a box, cylinder, sphere, cone or pyramid, with liters and gallons too.', type: 'calc',
  fields: [{k: 's', t: 'seg', l: 'Shape', d: 'box', ch: [['box', 'Box'], ['cyl', 'Cylinder'], ['sph', 'Sphere'], ['cone', 'Cone'], ['pyr', 'Pyramid']]}, {k: 'a', l: 'Length / radius', d: 10}, {k: 'b', l: 'Width', d: 10, show: function(o){ return o.s === 'box' || o.s === 'pyr'; }}, {k: 'c', l: 'Height', d: 10, show: function(o){ return o.s !== 'sph'; }}, {k: 'u', t: 'sel', l: 'Unit', d: 'cm', ch: [['cm', 'centimeters'], ['m', 'meters'], ['in', 'inches'], ['ft', 'feet']]}],
  run: function(v, h){
    var V = {box: v.a * v.b * v.c, cyl: Math.PI * v.a * v.a * v.c, sph: 4 / 3 * Math.PI * Math.pow(v.a, 3), cone: Math.PI * v.a * v.a * v.c / 3, pyr: v.a * v.b * v.c / 3}[v.s]; if (!isFinite(V)) return null;
    var toL = {cm: .001, m: 1000, in: .016387064, ft: 28.316846592}[v.u] * V;
    return [['Volume', h.n(V, 4) + ' cubic ' + v.u], ['Liters', h.n(toL, 4), false], ['US gallons', h.n(toL / 3.785411784, 4), false]];
  }});

add({id: 'circle-calculator', name: 'Circle calculator', cat: 'math', ic: '⚪', aud: 's', kw: 'circle radius diameter circumference area calculator pi',
  desc: 'Know one thing about a circle (radius, diameter, circumference or area) and get all the others.', type: 'calc',
  fields: [{k: 'k', t: 'seg', l: 'I know the', d: 'r', ch: [['r', 'Radius'], ['d', 'Diameter'], ['c', 'Circumference'], ['a', 'Area']]}, {k: 'x', l: 'Value', d: 5}],
  run: function(v, h){ var r = {r: v.x, d: v.x / 2, c: v.x / (2 * Math.PI), a: Math.sqrt(v.x / Math.PI)}[v.k]; if (!isFinite(r)) return null; return [['Radius', h.n(r, 6), v.k !== 'r'], ['Diameter', h.n(2 * r, 6), false], ['Circumference', h.n(2 * Math.PI * r, 6), false], ['Area', h.n(Math.PI * r * r, 6), false]]; }});

add({id: 'ratio-calculator', name: 'Ratio and proportion solver', cat: 'math', ic: '⚖️', aud: 'sw', kw: 'ratio simplify proportion solve for x a:b = c:d scale recipe',
  desc: 'Simplify a ratio, or solve a proportion like 3 : 4 = 9 : x. Great for scaling recipes and maps.', type: 'calc',
  fields: [{k: 'a', l: 'A', d: 3}, {k: 'b', l: 'B', d: 4}, {k: 'c', l: 'C', d: 9}, {k: 'd', l: 'D (leave blank to solve)', d: ''}],
  run: function(v, h){
    var r = []; if (isFinite(v.a) && isFinite(v.b) && v.a && v.b) { var p = 1; while ((v.a * p % 1 || v.b * p % 1) && p < 1e6) p *= 10; var g = gcd(v.a * p, v.b * p); r.push(['A : B simplified', h.n(v.a * p / g, 6) + ' : ' + h.n(v.b * p / g, 6)]); }
    if (isFinite(v.c) && !isFinite(v.d) && v.a) r.unshift(['D', h.n(v.b * v.c / v.a, 8)]); else if (isFinite(v.d) && !isFinite(v.c) && v.b) r.unshift(['C', h.n(v.a * v.d / v.b, 8)]);
    else if (isFinite(v.c) && isFinite(v.d)) r.push(['Equal ratios?', Math.abs(v.a * v.d - v.b * v.c) < 1e-9 ? 'Yes' : 'No', false]);
    return r;
  }});

add({id: 'percent-error', name: 'Percent error', cat: 'math', ic: '🧪', aud: 's', kw: 'percent error calculator experimental theoretical lab chemistry physics',
  desc: 'Work out percent error from your measured value and the true value, for lab reports.', type: 'calc',
  fields: [{k: 'm', l: 'Measured (experimental)', d: 9.6}, {k: 't', l: 'True (accepted)', d: 9.81}],
  run: function(v, h){ if (!v.t) return null; var e = Math.abs(v.m - v.t) / Math.abs(v.t) * 100; return [['Percent error', h.n(e, 4) + '%'], ['Difference', h.n(v.m - v.t, 6), false], 'Percent error = |measured − true| ÷ |true| × 100']; }});

function nCr(n, r){ if (r < 0 || r > n) return 0; r = Math.min(r, n - r); var x = 1; for (var i = 1; i <= r; i++) x = x * (n - r + i) / i; return Math.round(x); }
add({id: 'permutations-combinations', name: 'Combinations and permutations', cat: 'math', ic: '🔀', aud: 's', kw: 'ncr npr combinations permutations calculator choose factorial probability',
  desc: 'How many ways can you choose or arrange r things from n? Get nCr, nPr and the factorial.', type: 'calc',
  fields: [{k: 'n', t: 'int', l: 'n (total)', d: 10}, {k: 'r', t: 'int', l: 'r (choose)', d: 3}],
  run: function(v, h){ var n = Math.round(v.n), r = Math.round(v.r); if (!(n >= 0) || !(r >= 0) || n > 1000) return [['Combinations', 'Use whole numbers up to 1,000']]; var P = 1; for (var i = 0; i < r; i++) P *= n - i; return [['Combinations (nCr)', h.n(r > n ? 0 : nCr(n, r), 0)], ['Permutations (nPr)', h.n(r > n ? 0 : P, 0), false], ['n!', n <= 170 ? h.n(calc(n + '!'), 0) : 'Too big', false], 'Combinations: order doesn\'t matter. Permutations: order matters.']; }});

add({id: 'slope-calculator', name: 'Slope and line calculator', cat: 'math', ic: '📉', aud: 's', kw: 'slope two points equation of line y=mx+b distance midpoint',
  desc: 'From two points get the slope, the line\'s equation, distance and midpoint.', type: 'calc',
  fields: [{k: 'x1', l: 'x₁', d: 1}, {k: 'y1', l: 'y₁', d: 2}, {k: 'x2', l: 'x₂', d: 4}, {k: 'y2', l: 'y₂', d: 8}],
  run: function(v, h){ var dx = v.x2 - v.x1, dy = v.y2 - v.y1; if (![dx, dy].every(isFinite)) return null; var m = dy / dx, b = v.y1 - m * v.x1;
    return [['Slope', dx ? h.n(m, 6) : 'Undefined (vertical line)'], ['Equation', dx ? 'y = ' + h.n(m, 6) + 'x ' + (b < 0 ? '− ' : '+ ') + h.n(Math.abs(b), 6) : 'x = ' + v.x1, false], ['Distance', h.n(Math.hypot(dx, dy), 6), false], ['Midpoint', '(' + h.n((v.x1 + v.x2) / 2, 6) + ', ' + h.n((v.y1 + v.y2) / 2, 6) + ')', false], ['Angle', h.n(Math.atan2(dy, dx) * 180 / Math.PI, 4) + '°', false]]; }});

var ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function words3(n){ var s = ''; if (n >= 100) { s += ONES[Math.floor(n / 100)] + ' hundred'; n %= 100; if (n) s += ' '; } if (n >= 20) { s += TENS[Math.floor(n / 10)]; if (n % 10) s += '-' + ONES[n % 10]; } else if (n) s += ONES[n]; return s; }
function toWords(n){ if (n === 0) return 'zero'; var S = ['', ' thousand', ' million', ' billion', ' trillion'], out = [], i = 0; while (n > 0 && i < S.length) { var c = n % 1000; if (c) out.unshift(words3(c) + S[i]); n = Math.floor(n / 1000); i++; } return out.join(' '); }
TB.toWords = toWords;
add({id: 'number-to-words', name: 'Number to words', cat: 'money', ic: '🧾', aud: 'sw', kw: 'number to words check writing spell out amount dollars cents',
  desc: 'Spell out any number in words, including the check-writing style for dollar amounts.', type: 'calc',
  fields: [{k: 'x', l: 'Number', d: 1250.75}],
  run: function(v){ if (!isFinite(v.x) || Math.abs(v.x) >= 1e15) return [['In words', 'Type a number under a quadrillion']]; var neg = v.x < 0, a = Math.abs(v.x), w = Math.floor(a), c = Math.round((a - w) * 100); if (c === 100) { w++; c = 0; }
    var dec = String(a).split('.')[1]; var plain = (neg ? 'minus ' : '') + toWords(w) + (dec ? ' point ' + dec.split('').map(function(d){ return d === '0' ? 'zero' : ONES[+d]; }).join(' ') : '');
    var check = toWords(w).replace(/^./, function(m){ return m.toUpperCase(); }) + ' and ' + String(c).padStart(2, '0') + '/100 dollars';
    return [['In words', plain], ['For a check', check, false]]; }});
})();
