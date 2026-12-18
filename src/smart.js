/* Smart box (home page): drop a file or type anything. It works out what you have, points out problems,
   answers simple things on the spot and lists the tools that fit, with your file or text handed straight in.
   Everything here runs in the browser; nothing is sent anywhere. */
(function(){
'use strict';
var TB = window.TB, h = TB.h, el = h.el;
var q, panel, pickIn, state = {files: null, text: ''}, mode = 'search', seq = 0;

/* ---------- small helpers ---------- */
function card(id){ return document.querySelector('section.cat a.tc[href="' + TB.base + '/' + id + '/"]'); }
function num(s){ return Number(String(s).replace(/[,\s$€£]/g, '')); }
function fmt(x, dp){ if (!isFinite(x)) return '—'; var a = Math.abs(x); if (a !== 0 && (a >= 1e15 || a < 1e-6)) return x.toExponential(6).replace(/\.?0+e/, 'e'); return (+x.toPrecision(12)).toLocaleString('en-US', {maximumFractionDigits: dp == null ? 10 : dp}); }
function plural(n, w, p){ return fmt(n, 0) + ' ' + (n === 1 ? w : (p || w + 's')); }
function days(a, b){ return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); }
var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MO = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function longDate(d){ return WD[d.getDay()] + ', ' + MO[d.getMonth()].charAt(0).toUpperCase() + MO[d.getMonth()].slice(1) + ' ' + d.getDate() + ', ' + d.getFullYear(); }
function fileFile(path){ return (TB.files || {})[path]; }
function loadTool(f){ var p = fileFile(f); return p ? h.loadScript(p) : Promise.reject(new Error('missing ' + f)); }

/* ---------- math: a small, safe expression reader (no eval) ---------- */
var FN = {sqrt: Math.sqrt, sin: function(x){ return Math.sin(x * Math.PI / 180); }, cos: function(x){ return Math.cos(x * Math.PI / 180); }, tan: function(x){ return Math.tan(x * Math.PI / 180); },
  log: Math.log10, ln: Math.log, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil, cbrt: Math.cbrt};
function calc(src){
  var s = src.toLowerCase().replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/√/g, 'sqrt').replace(/π/g, 'pi').replace(/,(?=\d{3}\b)/g, '').replace(/\s+/g, '');
  s = s.replace(/(\d)x(?=[\d(])/g, '$1*').replace(/^(what'?s|whatis|calculate|=)/, '').replace(/[=?]+$/, '');
  if (!/^[0-9.+\-*/^%()a-z]+$/.test(s) || !/[+\-*/^%]|sqrt|sin|cos|tan|log|ln|!/.test(s.replace(/^-/, '')) || !/\d/.test(s)) return null;
  var i = 0;
  function peek(){ return s.charAt(i); }
  function expr(){ var v = term(); while (peek() === '+' || peek() === '-') { var o = s.charAt(i++), r = term(); v = o === '+' ? v + r : v - r; } return v; }
  function term(){ var v = power(); for (;;) { var c = peek(); if (c === '*' || c === '/') { i++; var r = power(); v = c === '*' ? v * r : v / r; } else if (c === '(' || /[a-z]/.test(c)) { v *= power(); } else return v; } }
  function power(){ var v = unary(); if (peek() === '^') { i++; v = Math.pow(v, power()); } return v; }
  function unary(){ if (peek() === '-') { i++; return -unary(); } if (peek() === '+') { i++; return unary(); } return post(atom()); }
  function post(v){ for (;;) { if (peek() === '%') { i++; v /= 100; } else if (peek() === '!') { i++; if (v < 0 || v > 170 || v % 1) throw 0; var f = 1; for (var k = 2; k <= v; k++) f *= k; v = f; } else return v; } }
  function atom(){
    var m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/);
    if (m) { i += m[0].length; return parseFloat(m[0]); }
    if (peek() === '(') { i++; var v = expr(); if (peek() !== ')') throw 0; i++; return v; }
    var w = s.slice(i).match(/^[a-z]+/); if (!w) throw 0; i += w[0].length;
    if (w[0] === 'pi') return Math.PI; if (w[0] === 'e') return Math.E;
    if (!FN[w[0]]) throw 0; return FN[w[0]](unary());
  }
  try { var v = expr(); if (i !== s.length || !isFinite(v)) return null; return v; } catch(e){ return null; }
}

/* ---------- units: "5 km to miles", "72 f in c", "3 cups" ---------- */
var UA = null;
function unitIndex(){
  if (UA || !TB.U) return UA;
  UA = {};
  Object.keys(TB.U).forEach(function(fam){
    TB.U[fam].units.forEach(function(u){
      var names = [u.k, u.n, u.pl || u.n + 's', u.s, u.s.replace(/[°]/g, ''), u.n.replace(/^degree /, ''), (u.pl || '').replace(/^degrees /, '')];
      if (fam === 'temperature') names.push(u.k === 'c' ? 'centigrade' : u.k === 'f' ? 'fahrenheit' : 'kelvin');
      names.forEach(function(nm){ nm = String(nm || '').toLowerCase().replace(/\.$/, '').trim(); if (nm && !(nm in UA)) UA[nm] = [fam, u]; });
    });
  });
  var x = {lbs: 'lb', pounds: 'lb', kgs: 'kg', kilos: 'kg', kms: 'km', miles: 'mi', mile: 'mi', feet: 'ft', foot: 'ft', inch: 'in', inches: 'in', yards: 'yd', meters: 'm', metres: 'm', metre: 'm', centimetres: 'cm', millimetres: 'mm', kilometres: 'km', litres: 'l', litre: 'l', liters: 'l', ounces: 'oz', grams: 'g', gallons: 'gal', cups: 'cup', quarts: 'qt', pints: 'pt', tablespoons: 'tbsp', teaspoons: 'tsp', 'fl oz': 'floz', hours: 'h', hrs: 'h', hr: 'h', mins: 'min', minutes: 'min', secs: 's', seconds: 's', days: 'd', weeks: 'wk', years: 'yr', months: 'mo', 'km/h': 'kph', kmh: 'kph', sqft: 'ft2', 'sq ft': 'ft2', 'square feet': 'ft2', 'sq m': 'm2', acres: 'ac', hectares: 'ha'};
  Object.keys(x).forEach(function(k){ Object.keys(TB.U).forEach(function(fam){ TB.U[fam].units.forEach(function(u){ if (u.k === x[k] && !(k in UA)) UA[k] = [fam, u]; }); }); });
  return UA;
}
function conv(F, a, b, v){ return F.from ? F.to[b.k](F.from[a.k](v)) : v * a.f / b.f; }
function units(t){
  var A = unitIndex(); if (!A) return null;
  var m = t.toLowerCase().trim().replace(/^(convert|how many)\s+/, '').match(/^(-?[\d,]*\.?\d+)\s*([a-z°²³/ .]+?)\s*(?:(?:to|in|into|as|=|in to)\s+([a-z°²³/ .]+?))?\s*\??$/);
  if (!m) return null;
  var v = num(m[1]), ua = A[m[2].trim()], ub = m[3] ? A[m[3].trim()] : null;
  if (!ua || (m[3] && !ub) || (ub && ub[0] !== ua[0])) return null;
  var F = TB.U[ua[0]], fam = ua[0];
  var outs = ub ? [ub[1]] : F.units.filter(function(u){ return !u.rare && u.k !== ua[1].k; }).slice(0, 6);
  var rows = outs.map(function(u){ return [u, conv(F, ua[1], u, v)]; });
  var first = rows[0];
  return {ic: F.ic, title: fmt(v) + ' ' + ua[1].s + (ub ? ' in ' + ub[1].s : ''), answer: fmt(first[1], 6) + ' ' + first[0].s, answers: rows.slice(ub ? 1 : 1).map(function(r){ return fmt(r[1], 6) + ' ' + r[0].s; }),
    tools: [fam + '-converter'], link: ub ? TB.base + '/convert/' + (ua[1].slug || ua[1].k) + '-to-' + (ub[1].slug || ub[1].k) + '/' : null};
}

/* ---------- percentages and money in plain words ---------- */
function percent(t){
  var s = t.toLowerCase().replace(/\$/g, '').replace(/,(?=\d{3})/g, '').trim().replace(/\?$/, '').replace(/^(?:what(?:'s| is)|whats|how much is|calculate|work out|find)\s+(?:a |an |the )?/, ''), m, N = '(-?\\d*\\.?\\d+)';
  if ((m = s.match(new RegExp('^(?:what is |whats |what\'s )?' + N + '\\s*%\\s*(?:of|x|times)\\s*' + N + '$')))) return {ic: '％', title: m[1] + '% of ' + m[2], answer: fmt(m[1] / 100 * m[2], 4), tools: ['percentage-calculator']};
  if ((m = s.match(new RegExp('^' + N + '\\s*(?:is )?(?:what|wat) (?:percent|%|percentage) of\\s*' + N + '$')))) return {ic: '％', title: m[1] + ' out of ' + m[2], answer: fmt(m[1] / m[2] * 100, 2) + '%', tools: ['percentage-calculator', 'test-score-calculator']};
  if ((m = s.match(new RegExp('^' + N + '\\s*(?:/|out of)\\s*' + N + '\\s*(?:as a )?(?:%|percent|as percent|grade|score)$')))) return {ic: '％', title: m[1] + ' out of ' + m[2], answer: fmt(m[1] / m[2] * 100, 2) + '%', tools: ['test-score-calculator', 'percent-to-letter-grade']};
  if ((m = s.match(new RegExp('^' + N + '\\s*%\\s*off\\s*(?:of\\s*)?' + N + '$'))) || (m = s.match(new RegExp('^' + N + '\\s*(?:-|minus|less)\\s*' + N + '\\s*%$')))) {
    var off = /off/.test(s), pct = off ? +m[1] : +m[2], base = off ? +m[2] : +m[1];
    return {ic: '🏷️', title: pct + '% off ' + fmt(base, 2), answer: fmt(base * (1 - pct / 100), 2), answers: ['You save ' + fmt(base * pct / 100, 2)], tools: ['discount-calculator']};
  }
  if ((m = s.match(new RegExp('^' + N + '\\s*(?:\\+|plus|and)\\s*' + N + '\\s*%$')))) return {ic: '％', title: m[1] + ' plus ' + m[2] + '%', answer: fmt(m[1] * (1 + m[2] / 100), 2), tools: ['percentage-calculator', 'sales-tax-calculator']};
  if (/\btip\b/.test(s) && (m = s.match(new RegExp('^(?:(?:a|an|the|what)\\s+)?(?:is\\s+)?(?:(?:a|an|the)\\s+)?tip\\s*(?:of\\s*)?' + N + '\\s*%\\s*(?:on|of|for)\\s*\\$?' + N + '$')))) {
    return {ic: '💵', title: m[1] + '% tip on ' + fmt(+m[2], 2), answer: fmt(m[2] * m[1] / 100, 2) + ' tip', answers: ['Total ' + fmt(m[2] * (1 + m[1] / 100), 2)], tools: ['tip-calculator']};
  }
  if ((m = s.match(new RegExp('^(?:tip\\s*)?' + N + '\\s*%\\s*tip\\s*(?:on|of|for)\\s*' + N + '$'))) || (m = s.match(new RegExp('^tip\\s*(?:on|of|for)?\\s*' + N + '\\s*(?:at)?\\s*' + N + '\\s*%$')))) {
    var tp = /^tip\s*(on|of|for)?\s*\d/.test(s) ? [+m[2], +m[1]] : [+m[1], +m[2]];
    return {ic: '💵', title: tp[0] + '% tip on ' + fmt(tp[1], 2), answer: fmt(tp[1] * tp[0] / 100, 2) + ' tip', answers: ['Total ' + fmt(tp[1] * (1 + tp[0] / 100), 2)], tools: ['tip-calculator']};
  }
  if ((m = s.match(new RegExp('^(?:percent(?:age)? change |% change |change )?from\\s*' + N + '\\s*to\\s*' + N + '$')))) { var ch = (m[2] - m[1]) / Math.abs(m[1]) * 100; return {ic: '📈', title: 'From ' + m[1] + ' to ' + m[2], answer: (ch > 0 ? '+' : '') + fmt(ch, 2) + '%', answers: [(ch >= 0 ? 'Up ' : 'Down ') + fmt(Math.abs(m[2] - m[1]), 4)], tools: ['percentage-calculator']}; }
  return null;
}

/* ---------- dates ---------- */
function nthWd(y, mo, wd, n){ var d = new Date(y, mo, 1); d.setDate(1 + (wd - d.getDay() + 7) % 7 + (n - 1) * 7); return d; }
function easter(y){ var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), hh = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - hh - k) % 7, m = Math.floor((a + 11 * hh + 22 * l) / 451), mo = Math.floor((hh + l - 7 * m + 114) / 31), da = ((hh + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }
var HOL = {christmas: function(y){ return new Date(y, 11, 25); }, 'new year': function(y){ return new Date(y + 1, 0, 1); }, 'new years': function(y){ return new Date(y + 1, 0, 1); }, halloween: function(y){ return new Date(y, 9, 31); },
  valentines: function(y){ return new Date(y, 1, 14); }, 'valentines day': function(y){ return new Date(y, 1, 14); }, thanksgiving: function(y){ return nthWd(y, 10, 4, 4); }, easter: easter, 'fourth of july': function(y){ return new Date(y, 6, 4); }, 'july 4th': function(y){ return new Date(y, 6, 4); },
  'mothers day': function(y){ return nthWd(y, 4, 0, 2); }, 'fathers day': function(y){ return nthWd(y, 5, 0, 3); }, summer: function(y){ return new Date(y, 5, 21); }, 'st patricks day': function(y){ return new Date(y, 2, 17); }};
function parseDate(s){
  s = s.toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
  var now = new Date(), m, y;
  if (s === 'today') return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (s === 'tomorrow') return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  var hk = s.replace(/['’]/g, '').replace(/^(the )/, '');
  if (HOL[hk]) { var d0 = HOL[hk](now.getFullYear()); if (days(now, d0) < 0) d0 = HOL[hk](now.getFullYear() + (hk.indexOf('new year') === 0 ? 0 : 1)); if (hk.indexOf('new year') === 0 && days(now, d0) < 0) d0 = new Date(now.getFullYear() + 1, 0, 1); return d0; }
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return new Date(+m[1], m[2] - 1, +m[3]);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/))) { y = +m[3]; if (y < 100) y += 2000; return new Date(y, m[1] - 1, +m[2]); }
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})$/))) { var d1 = new Date(now.getFullYear(), m[1] - 1, +m[2]); if (days(now, d1) < 0) d1.setFullYear(d1.getFullYear() + 1); return d1; }
  if ((m = s.match(/^([a-z]{3,9})\.? (\d{1,2})(?: (\d{4}))?$/)) || (m = s.match(/^(\d{1,2}) ([a-z]{3,9})(?: (\d{4}))?$/))) {
    var mon = isNaN(m[1]) ? m[1] : m[2], day = isNaN(m[1]) ? +m[2] : +m[1], mi = MO.findIndex(function(x){ return x.indexOf(mon.slice(0, 3)) === 0 && x.indexOf(mon) === 0; });
    if (mi < 0 || day < 1 || day > 31) return null;
    var d2 = new Date(m[3] ? +m[3] : now.getFullYear(), mi, day); if (!m[3] && days(now, d2) < 0) d2.setFullYear(d2.getFullYear() + 1); return d2;
  }
  return null;
}
function dates(t){
  var s = t.trim().toLowerCase().replace(/\?$/, ''), m, now = new Date(), d;
  if ((m = s.match(/^(?:how many )?(?:days|weeks|sleeps) (?:until|till|til|to|before) (.+)$/))) { d = parseDate(m[1]); if (!d) return null; var n = days(now, d);
    return {ic: '📅', title: 'Until ' + longDate(d), answer: n >= 0 ? plural(n, 'day') : plural(-n, 'day') + ' ago', answers: n > 13 ? [fmt(Math.floor(n / 7), 0) + ' weeks and ' + plural(n % 7, 'day')] : [], tools: ['days-until', 'date-difference', 'countdown']}; }
  if ((m = s.match(/^(?:(?:i was )?born (?:on )?|age (?:if born )?|how old (?:am i )?(?:if )?(?:born )?(?:on )?)(.+)$/))) { d = parseDate(m[1]); if (!d || d > now) return null;
    var yrs = now.getFullYear() - d.getFullYear() - ((now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) ? 1 : 0);
    return {ic: '🎂', title: 'Born ' + longDate(d), answer: plural(yrs, 'year') + ' old', answers: [plural(days(d, now), 'day') + ' alive'], tools: ['age-calculator']}; }
  if ((m = s.match(/^(\d+) (days?|weeks?|months?) (?:from (?:today|now)|later)$/))) { d = new Date(now); var k = +m[1]; if (/day/.test(m[2])) d.setDate(d.getDate() + k); else if (/week/.test(m[2])) d.setDate(d.getDate() + 7 * k); else d.setMonth(d.getMonth() + k);
    return {ic: '📅', title: s, answer: longDate(d), tools: ['add-days']}; }
  d = parseDate(s); if (!d || isNaN(d)) return null;
  var nn = days(now, d);
  return {ic: '📅', title: s, answer: longDate(d), answers: [nn === 0 ? 'That is today' : nn > 0 ? 'In ' + plural(nn, 'day') : plural(-nn, 'day') + ' ago'], tools: ['day-of-week', 'date-difference', 'days-until']};
}

/* ---------- writing check ---------- */
var TYPO = {teh: 'the', recieve: 'receive', recieved: 'received', seperate: 'separate', definately: 'definitely', definatly: 'definitely', occured: 'occurred', untill: 'until', wich: 'which', alot: 'a lot', becuase: 'because', becasue: 'because', thier: 'their', goverment: 'government', arguement: 'argument', enviroment: 'environment', tommorow: 'tomorrow', tommorrow: 'tomorrow', tomorow: 'tomorrow', wierd: 'weird', beleive: 'believe', accross: 'across', begining: 'beginning', calender: 'calendar', embarass: 'embarrass', existance: 'existence', foriegn: 'foreign', garantee: 'guarantee', independant: 'independent', neccessary: 'necessary', necessery: 'necessary', occurence: 'occurrence', persue: 'pursue', publically: 'publicly', reccomend: 'recommend', recomend: 'recommend', refered: 'referred', relevent: 'relevant', sucess: 'success', succesful: 'successful', truely: 'truly', writting: 'writing', adress: 'address', aquire: 'acquire', basicly: 'basically', comming: 'coming', commitee: 'committee', completly: 'completely', concious: 'conscious', curiousity: 'curiosity', dissapoint: 'disappoint', experiance: 'experience', familar: 'familiar', finaly: 'finally', freind: 'friend', freinds: 'friends', grammer: 'grammar', happend: 'happened', immediatly: 'immediately', intresting: 'interesting', knowlege: 'knowledge', libary: 'library', mispell: 'misspell', noticable: 'noticeable', occassion: 'occasion', posession: 'possession', prefered: 'preferred', probaly: 'probably', realy: 'really', rember: 'remember', remeber: 'remember', responsability: 'responsibility', sence: 'sense', similiar: 'similar', sincerly: 'sincerely', speach: 'speech', strenght: 'strength', suprise: 'surprise', thru: 'through', togather: 'together', tounge: 'tongue', truley: 'truly', unfortunatly: 'unfortunately', usualy: 'usually', vaccum: 'vacuum', wether: 'whether', youre: "you're", dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't", isnt: "isn't", im: "I'm", ive: "I've", shouldnt: "shouldn't", wouldnt: "wouldn't", couldnt: "couldn't", thats: "that's", whats: "what's", lets: null};
var FILL = ['very', 'really', 'just', 'actually', 'basically', 'literally', 'totally', 'honestly', 'kind of', 'sort of', 'a lot of', 'in order to', 'stuff', 'things'];
function syl(w){ w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); var m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; }
function writing(t){
  var words = t.match(/[A-Za-z][A-Za-z'’-]*/g) || [], sents = t.split(/(?<=[.!?])\s+|\n{2,}/).map(function(x){ return x.trim(); }).filter(function(x){ return /[A-Za-z]/.test(x); });
  var wc = words.length, sc = Math.max(1, sents.length), sy = words.reduce(function(a, w){ return a + syl(w); }, 0);
  var grade = Math.max(0, 0.39 * wc / sc + 11.8 * sy / Math.max(1, wc) - 15.59);
  var finds = [], fixed = t, fixes = 0;
  function fixAll(re, rep){ var n = 0; fixed = fixed.replace(re, function(){ n++; return typeof rep === 'function' ? rep.apply(null, arguments) : rep; }); fixes += n; return n; }
  var typos = []; words.forEach(function(w){ var k = w.toLowerCase(); if (TYPO[k] && typos.indexOf(k) < 0) typos.push(k); });
  if (typos.length) { typos.forEach(function(k){ fixAll(new RegExp('\\b' + k + '\\b', 'gi'), function(m){ var r = TYPO[k]; return m.charAt(0) === m.charAt(0).toUpperCase() && r.charAt(0) !== 'I' ? r.charAt(0).toUpperCase() + r.slice(1) : r; }); });
    finds.push({k: 'bad', t: 'Spelling: ' + typos.slice(0, 6).map(function(k){ return k + ' → ' + TYPO[k]; }).join(', ') + (typos.length > 6 ? ' and ' + (typos.length - 6) + ' more' : '')}); }
  var rep = t.match(/\b(\w+)\s+\1\b/gi); if (rep && rep.filter(function(x){ return !/^(had had|that that)$/i.test(x); }).length) { fixAll(/\b(\w+)\s+\1\b/gi, function(m, a){ return /^(had|that)$/i.test(a) ? m : a; }); finds.push({k: 'bad', t: 'Repeated word: "' + rep[0] + '"' + (rep.length > 1 ? ' and ' + (rep.length - 1) + ' more' : '')}); }
  if (/(^|[\s(])i(?=[\s,.!?;:']|$)/.test(t)) { fixAll(/(^|[\s(])i(?=[\s,.!?;:']|$)/g, '$1I'); finds.push({k: 'bad', t: 'Lowercase "i" should be "I"'}); }
  var low = sents.filter(function(x){ return /^[a-z]/.test(x); }).length; if (low) { fixAll(/(^|[.!?]\s+)([a-z])/g, function(m, a, b){ return a + b.toUpperCase(); }); finds.push({k: 'warn', t: plural(low, 'sentence') + ' start with a small letter'}); }
  if (/ {2,}/.test(t)) { fixAll(/([^\n ]) {2,}/g, '$1 '); finds.push({k: 'warn', t: 'Double spaces'}); }
  if (/\s+[,.!?;:](?!\d)/.test(t)) { fixAll(/[ \t]+([,.!?;:])(?!\d)/g, '$1'); finds.push({k: 'warn', t: 'Space before punctuation'}); }
  var longS = sents.filter(function(x){ return x.split(/\s+/).length > 35; }); if (longS.length) finds.push({k: 'warn', t: plural(longS.length, 'very long sentence') + ' (over 35 words). Splitting them makes it easier to read.'});
  var fc = 0, fw = []; FILL.forEach(function(f){ var n = (t.toLowerCase().match(new RegExp('\\b' + f + '\\b', 'g')) || []).length; if (n) { fc += n; fw.push(f); } });
  if (fc >= 3) finds.push({k: 'info', t: plural(fc, 'filler word') + ' (' + fw.slice(0, 4).join(', ') + '). Cutting some makes it punchier.', tool: 'filler-words'});
  var pv = (t.match(/\b(am|is|are|was|were|be|been|being)\s+(\w+ed|written|done|made|given|taken|seen|known|shown|told|found|built|sent|kept|held|left|lost|paid)\b/gi) || []).length;
  if (pv >= 2) finds.push({k: 'info', t: plural(pv, 'possible passive sentence', 'possible passive sentences') + ' ("was made by…"). Active voice is usually clearer.', tool: 'passive-voice'});
  var caps = (t.match(/\b[A-Z]{4,}\b/g) || []).filter(function(w){ return !/^(USA|NASA|HTML|JSON|ASAP|FAQ|NATO|UNESCO|COVID|LLC|CEO|PDF)$/.test(w); }); if (caps.length >= 3) finds.push({k: 'info', t: plural(caps.length, 'word') + ' in ALL CAPS can read as shouting'});
  if (wc >= 12 && !/[.!?…"”')\]]\s*$/.test(t.trim())) { fixed = fixed.replace(/\s*$/, '') + '.'; fixes++; finds.push({k: 'warn', t: 'The last sentence has no full stop'}); }
  if (!finds.length) finds.push({k: 'ok', t: 'No spelling slips, repeated words or spacing problems found'});
  var gl = grade < 1 ? 'Very easy' : grade < 6 ? 'Easy (about grade ' + Math.round(grade) + ')' : grade < 9 ? 'Plain English (grade ' + Math.round(grade) + ')' : grade < 13 ? 'Grade ' + Math.round(grade) + ' (high school)' : 'College level';
  return {ic: '✍️', title: 'Your writing', stats: [['Words', fmt(wc, 0)], ['Characters', fmt(t.length, 0)], ['Sentences', fmt(sents.length, 0)], ['Reading time', wc < 238 ? Math.max(1, Math.round(wc / 238 * 60)) + ' sec' : Math.round(wc / 238) + ' min'], ['Speaking time', wc < 150 ? Math.max(1, Math.round(wc / 150 * 60)) + ' sec' : Math.round(wc / 150) + ' min'], ['Reading level', gl]],
    finds: finds, fixed: fixes ? fixed : null, tools: ['word-counter', 'readability', 'text-to-speech', 'case-converter', 'text-to-word', 'text-to-pdf', 'citation-generator', 'sentence-length', 'filler-words', 'passive-voice', 'text-compare'], pass: true, jobs: true};
}

/* ---------- links, emails, colours, data ---------- */
var SHORT = /^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly|rebrand\.ly|cutt\.ly|shorturl\.at|rb\.gy|tiny\.cc|s\.id|lnkd\.in)$/;
var BRANDS = ['paypal', 'apple', 'icloud', 'amazon', 'microsoft', 'outlook', 'office365', 'netflix', 'google', 'gmail', 'facebook', 'instagram', 'chase', 'wellsfargo', 'bankofamerica', 'usps', 'fedex', 'ups', 'dhl', 'irs', 'venmo', 'cashapp', 'coinbase', 'steam', 'roblox', 'discord'];
function regDomain(host){ var p = host.split('.'); return p.length > 2 && /^(co|com|org|net|gov|ac|edu)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? p.slice(-3).join('.') : p.slice(-2).join('.'); }
function link(t){
  var s = t.trim(); if (/\s/.test(s) || s.length > 2000) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) { if (!/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/|$|\?)/i.test(s) || /@/.test(s)) return null; s = 'https://' + s; }
  var u; try { u = new URL(s); } catch(e){ return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  var finds = [], host = u.hostname.toLowerCase(), reg = regDomain(host), raw = t.trim();
  if (u.protocol === 'http:') finds.push({k: 'warn', t: 'Not secure (http, not https): anything you type there can be read on the way'});
  if (/@/.test(raw.replace(/^[a-z]+:\/\//i, '').split('/')[0])) finds.push({k: 'bad', t: 'Has an @ before the address: the real site is ' + host + ', not what you see first'});
  if (/xn--/.test(host) || /[^\x00-\x7f]/.test(raw.split('/')[2] || '')) finds.push({k: 'bad', t: 'Uses look-alike letters from other alphabets, a common phishing trick'});
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) finds.push({k: 'warn', t: 'Goes to a bare number address instead of a site name'});
  if (SHORT.test(host)) finds.push({k: 'info', t: 'Short link: it hides where it really goes'});
  var bn = BRANDS.filter(function(b){ return host.replace(/[-.]/g, '').indexOf(b) >= 0 && reg.split('.')[0] !== b; });
  if (bn.length) finds.push({k: 'bad', t: 'Mentions "' + bn[0] + '" but the site is really ' + reg + '. Real ' + bn[0] + ' links end in their own name.'});
  if (host.split('.').length > 4 || (host.match(/-/g) || []).length > 3) finds.push({k: 'warn', t: 'Unusually long or busy site name'});
  var track = [], clean = new URL(u.href);
  u.searchParams.forEach(function(v, k){ if (/^(utm_|fbclid|gclid|igshid|mc_|_hs|si$|ref_?src|yclid|msclkid|ttclid)/i.test(k)) track.push(k); });
  track.forEach(function(k){ clean.searchParams.delete(k); });
  if (track.length) finds.push({k: 'info', t: 'Has ' + plural(track.length, 'tracking tag') + ' (' + track.slice(0, 3).join(', ') + '). A clean link is below.'});
  if (!finds.length) finds.push({k: 'ok', t: 'No common warning signs. That can\'t prove a link is safe, so only log in on sites you typed yourself.'});
  else finds.push({k: 'info', t: 'These checks spot common warning signs. They can\'t prove a link is safe.'});
  return {ic: '🔗', title: host, stats: [['Site', reg], ['Secure', u.protocol === 'https:' ? 'Yes (https)' : 'No (http)'], ['Path', (u.pathname + u.search).slice(0, 60) || '/']], finds: finds, answer: track.length ? clean.href : null, answerLab: 'Clean link', tools: ['url-parser', 'qr-code-generator', 'utm-builder', 'url-encode'], pass: true};
}
var MAILFIX = {'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.con': 'gmail.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'outloo.com': 'outlook.com', 'iclod.com': 'icloud.com', 'icloud.co': 'icloud.com', 'icoud.com': 'icloud.com', 'aol.co': 'aol.com'};
function emails(t){
  var list = t.match(/[^\s,;<>"()]+@[^\s,;<>"()]+/g); if (!list) return null;
  var rest = t.replace(/[^\s,;<>"()]+@[^\s,;<>"()]+/g, '').replace(/[\s,;<>"()]/g, '');
  if (rest.length > 6) return null;
  var bad = [], typo = [], seen = {}, dup = 0;
  list.forEach(function(e){ var lo = e.toLowerCase().replace(/[.]$/, ''); if (seen[lo]) dup++; seen[lo] = 1; if (!/^[^@\s]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(lo) || /\.\./.test(lo)) bad.push(e); var d = lo.split('@')[1]; if (MAILFIX[d]) typo.push(e + ' → ' + lo.split('@')[0] + '@' + MAILFIX[d]); });
  var finds = [];
  if (bad.length) finds.push({k: 'bad', t: plural(bad.length, 'address', 'addresses') + ' won\'t work: ' + bad.slice(0, 3).join(', ')});
  if (typo.length) finds.push({k: 'bad', t: 'Likely typo: ' + typo.slice(0, 3).join(', ')});
  if (dup) finds.push({k: 'warn', t: plural(dup, 'duplicate')});
  if (!finds.length) finds.push({k: 'ok', t: list.length > 1 ? 'All ' + list.length + ' addresses look right' : 'Looks like a valid address'});
  return {ic: '✉️', title: list.length > 1 ? plural(list.length, 'email address', 'email addresses') : list[0], finds: finds, tools: list.length > 1 ? ['email-list-cleaner', 'extract-emails', 'remove-duplicate-lines', 'sort-lines'] : ['email-signature', 'qr-code-generator'], pass: list.length > 1, jobs: list.length > 1};
}
function phone(t){
  var s = t.trim(); if (!/^[+()\d\s.\-]{7,20}$/.test(s)) return null;
  var d = s.replace(/\D/g, ''); if (d.length < 7 || d.length > 15) return null;
  var us = d.length === 10 ? d : d.length === 11 && d[0] === '1' ? d.slice(1) : null;
  return {ic: '📞', title: 'Phone number', answer: us ? '(' + us.slice(0, 3) + ') ' + us.slice(3, 6) + '-' + us.slice(6) : '+' + d, answers: us ? ['+1 ' + us.slice(0, 3) + ' ' + us.slice(3, 6) + ' ' + us.slice(6)] : [], finds: us && /^[01]/.test(us) ? [{k: 'warn', t: 'US area codes never start with 0 or 1'}] : [], tools: ['phone-formatter', 'qr-code-generator'], pass: true};
}
function lum(r, g, b){ return [r, g, b].map(function(v){ v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function(a, v, i){ return a + v * [.2126, .7152, .0722][i]; }, 0); }
function color(t){
  var s = t.trim().toLowerCase(), m, r, g, b;
  if ((m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/)) && (s.charAt(0) === '#' || /[a-f]/.test(m[1]) && m[1].length === 6)) { var x = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]; r = parseInt(x.slice(0, 2), 16); g = parseInt(x.slice(2, 4), 16); b = parseInt(x.slice(4), 16); }
  else if ((m = s.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/))) { r = +m[1]; g = +m[2]; b = +m[3]; if (r > 255 || g > 255 || b > 255) return null; }
  else return null;
  var hex = '#' + [r, g, b].map(function(v){ return ('0' + v.toString(16)).slice(-2); }).join(''), L = lum(r, g, b), cw = 1.05 / (L + .05), cb = (L + .05) / .05;
  var sw = el('div', {class: 'sm-sw', style: 'background:' + hex}, el('span', {style: 'color:#fff', text: 'Aa white ' + cw.toFixed(1) + ':1'}), el('span', {style: 'color:#000', text: 'Aa black ' + cb.toFixed(1) + ':1'}));
  return {ic: '🎨', title: hex.toUpperCase(), node: sw, stats: [['Hex', hex.toUpperCase()], ['RGB', 'rgb(' + r + ', ' + g + ', ' + b + ')'], ['Best text on it', cw >= cb ? 'White' : 'Black']],
    finds: Math.max(cw, cb) < 4.5 ? [{k: 'warn', t: 'Neither black nor white text is easy to read on this colour (under 4.5:1)'}] : [], tools: ['color-converter', 'contrast-checker', 'color-shades', 'gradient-generator'], pass: true};
}
function json(t){
  var s = t.trim(); if (!/^[[{]/.test(s) || !/[\]}]$/.test(s)) return null;
  try { var v = JSON.parse(s); var n = Array.isArray(v) ? plural(v.length, 'item') : plural(Object.keys(v).length, 'key');
    return {ic: '🧩', title: 'JSON', finds: [{k: 'ok', t: 'Valid JSON: ' + n}], answer: JSON.stringify(v, null, 2).slice(0, 4000), answerLab: 'Tidied', tools: ['json-formatter', 'json-to-csv', 'json-to-yaml', 'json-to-typescript', 'json-minify'], pass: true};
  } catch(e){
    var pos = +((e.message.match(/position (\d+)/) || [])[1]), where = '';
    if (isFinite(pos)) { var before = s.slice(0, pos), line = before.split('\n').length, col = pos - before.lastIndexOf('\n'); where = ' at line ' + line + ', column ' + col + ': "' + s.slice(Math.max(0, pos - 12), pos + 8).replace(/\s+/g, ' ') + '"'; }
    var hint = /,\s*[\]}]/.test(s) ? ' A comma before } or ] is not allowed.' : /'[^']*'\s*:/.test(s) ? ' Use double quotes, not single quotes.' : /[{,]\s*[A-Za-z_]\w*\s*:/.test(s) ? ' Names need double quotes.' : '';
    return {ic: '🧩', title: 'JSON', finds: [{k: 'bad', t: 'Not valid JSON' + where + '.' + hint}], tools: ['json-formatter'], pass: true};
  }
}
function jwt(t){
  var s = t.trim(); if (!/^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*$/.test(s)) return null;
  try { var p = JSON.parse(decodeURIComponent(escape(atob(s.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); } catch(e){ return null; }
  var finds = [];
  if (p.exp) { var e = new Date(p.exp * 1000); finds.push(e < new Date() ? {k: 'bad', t: 'Expired ' + e.toLocaleString()} : {k: 'ok', t: 'Valid until ' + e.toLocaleString()}); }
  finds.push({k: 'info', t: 'Login tokens are like passwords: don\'t paste real ones into sites you don\'t trust. This one stayed on your device.'});
  return {ic: '🎫', title: 'Login token (JWT)', finds: finds, answer: JSON.stringify(p, null, 2), answerLab: 'What it says', tools: ['jwt-decoder'], pass: true};
}
var MORSE = {'.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E', '..-.': 'F', '--.': 'G', '....': 'H', '..': 'I', '.---': 'J', '-.-': 'K', '.-..': 'L', '--': 'M', '-.': 'N', '---': 'O', '.--.': 'P', '--.-': 'Q', '.-.': 'R', '...': 'S', '-': 'T', '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X', '-.--': 'Y', '--..': 'Z', '-----': '0', '.----': '1', '..---': '2', '...--': '3', '....-': '4', '.....': '5', '-....': '6', '--...': '7', '---..': '8', '----.': '9'};
function coded(t){
  var s = t.trim();
  if (/^([01]{8}\s*){2,}$/.test(s)) return {ic: '0️⃣', title: 'Binary', answer: s.match(/[01]{8}/g).map(function(b){ return String.fromCharCode(parseInt(b, 2)); }).join(''), answerLab: 'Says', tools: ['text-to-binary'], pass: true};
  if (/^[.\-·−_ /|]+$/.test(s) && /[.·]/.test(s) && /[-−_]/.test(s) && /\s/.test(s)) return {ic: '📡', title: 'Morse code', answer: s.replace(/·/g, '.').replace(/[−_]/g, '-').split(/\s*[/|]\s*|\s{3,}/).map(function(w){ return w.trim().split(/\s+/).map(function(c){ return MORSE[c] || '?'; }).join(''); }).join(' '), answerLab: 'Says', tools: ['morse-code'], pass: true};
  if (/^\d{10}$|^\d{13}$/.test(s) && /^1[5-9]|^2[0-1]/.test(s)) { var d = new Date(s.length === 13 ? +s : s * 1000); return {ic: '⏱️', title: 'Unix time', answer: longDate(d) + ', ' + d.toLocaleTimeString(), answers: [d.toISOString()], tools: ['unix-timestamp'], pass: true}; }
  if (s.length >= 16 && s.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(s) && /[0-9+/=]/.test(s) && /[a-z]/.test(s) && /[A-Z]/.test(s)) {
    try { var dec = decodeURIComponent(escape(atob(s))); if (/^[\x20-\x7e\n\r\t\u00a0-\uffff]*$/.test(dec) && !/[\x00-\x08]/.test(dec)) return {ic: '🔤', title: 'Base64', answer: dec.slice(0, 4000), answerLab: 'Decoded', tools: ['base64'], pass: true}; } catch(e){}
  }
  return null;
}
function table(t){
  var lines = t.replace(/\r/g, '').split('\n').filter(function(l){ return l.trim(); }); if (lines.length < 2) return null;
  var best = null; [',', '\t', ';', '|'].forEach(function(d){ var c = lines.map(function(l){ return l.split(d).length - 1; }); if (c[0] >= 1 && c.filter(function(x){ return x === c[0]; }).length >= lines.length * .8 && (!best || c[0] > best[1])) best = [d, c[0]]; });
  if (!best) return null;
  var d = best[0], cols = best[1] + 1, rows = lines.map(function(l){ return TB.parseCsv && d !== '|' ? (TB.parseCsv(l, d)[0] || []) : l.split(d); });
  var odd = rows.filter(function(r){ return r.length !== cols; }).length, empty = 0, seen = {}, dup = 0;
  rows.forEach(function(r){ r.forEach(function(c){ if (!String(c).trim()) empty++; }); var k = r.join('\u0001'); if (seen[k]) dup++; seen[k] = 1; });
  var finds = [];
  if (odd) finds.push({k: 'bad', t: plural(odd, 'row') + ' with a different number of columns (often a stray comma or quote)'});
  if (dup) finds.push({k: 'warn', t: plural(dup, 'duplicate row')});
  if (empty) finds.push({k: 'info', t: plural(empty, 'empty cell')});
  if (!finds.length) finds.push({k: 'ok', t: 'Clean table: every row has ' + cols + ' columns'});
  return {ic: '📊', title: 'Table: ' + plural(rows.length, 'row') + ' × ' + plural(cols, 'column'), finds: finds, tools: ['csv-viewer', 'csv-to-excel', 'csv-to-json', 'csv-to-markdown-table', 'csv-to-html-table', 'remove-duplicate-lines'], pass: true};
}
function numbers(t){
  var parts = t.split(/[\s,;]+/).filter(Boolean); if (parts.length < 3 || !parts.every(function(p){ return /^-?\$?\d*\.?\d+%?$/.test(p); })) return null;
  var v = parts.map(function(p){ return parseFloat(p.replace(/[$%]/g, '')); }), n = v.length, sum = v.reduce(function(a, b){ return a + b; }, 0), mean = sum / n, so = v.slice().sort(function(a, b){ return a - b; });
  var med = n % 2 ? so[(n - 1) / 2] : (so[n / 2 - 1] + so[n / 2]) / 2, sd = Math.sqrt(v.reduce(function(a, x){ return a + (x - mean) * (x - mean); }, 0) / (n > 1 ? n - 1 : 1));
  return {ic: '🔢', title: plural(n, 'number'), stats: [['Average', fmt(mean, 4)], ['Total', fmt(sum, 4)], ['Middle (median)', fmt(med, 4)], ['Lowest', fmt(so[0], 4)], ['Highest', fmt(so[n - 1], 4)], ['Spread (SD)', fmt(sd, 4)]],
    tools: ['average-calculator', 'standard-deviation', 'quartile-calculator', 'grade-curve', 'weighted-average'], pass: true};
}
function list(t){
  var lines = t.replace(/\r/g, '').split('\n').map(function(l){ return l.trim(); }); if (lines.filter(Boolean).length < 3) return null;
  var items = lines.filter(Boolean); if (items.some(function(l){ return l.split(/\s+/).length > 8; })) return null;
  var seen = {}, dup = []; items.forEach(function(l){ var k = l.toLowerCase(); if (seen[k] && dup.indexOf(l) < 0) dup.push(l); seen[k] = 1; });
  var finds = []; if (dup.length) finds.push({k: 'warn', t: plural(dup.length, 'item') + ' listed twice: ' + dup.slice(0, 3).join(', ')}); if (lines.length !== items.length) finds.push({k: 'info', t: plural(lines.length - items.length, 'empty line')});
  if (!finds.length) finds.push({k: 'ok', t: 'No duplicates'});
  return {ic: '📋', title: 'A list of ' + items.length, finds: finds, tools: ['random-name-picker', 'team-generator', 'shuffle-list', 'sort-lines', 'remove-duplicate-lines', 'list-to-commas', 'secret-santa', 'seating-chart'], pass: true, jobs: true};
}

/* ---------- text: try each reader in turn ---------- */
function readText(t){
  var s = t.trim(); if (!s) return null;
  var oneLine = s.indexOf('\n') < 0, wc = s.split(/\s+/).length;
  var tries = [json, jwt, link, emails, color, coded];
  if (oneLine) tries = tries.concat([phone, percent, units, dates, function(x){ var v = calc(x); return v == null ? null : {ic: '🧮', title: x.trim().replace(/\s+/g, ' '), answer: fmt(v), tools: ['calculator', 'scientific-notation']}; }]);
  tries = tries.concat([table, numbers]);
  if (!oneLine) tries.push(phone, list);
  for (var i = 0; i < tries.length; i++) { var r = tries[i](s); if (r) return r; }
  if (wc >= 12 || (!oneLine && wc >= 6)) return writing(t);
  return null;
}

/* ---------- files ---------- */
function ext(f){ return (String(f.name || '').match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase(); }
function kind(f){
  var t = f.type || '', e = ext(f);
  if (t === 'application/pdf' || e === 'pdf') return 'pdf';
  if (e === 'heic' || e === 'heif' || /heic|heif/.test(t)) return 'heic';
  if (t === 'image/svg+xml' || e === 'svg') return 'svg';
  if (/^image\//.test(t) || /^(jpe?g|png|webp|gif|bmp|avif|tiff?)$/.test(e)) return 'image';
  if (/^video\//.test(t) || /^(mp4|mov|m4v|webm|avi|mkv)$/.test(e)) return 'video';
  if (/^audio\//.test(t) || /^(mp3|m4a|wav|aac|ogg|flac|opus)$/.test(e)) return 'audio';
  if (e === 'docx') return 'docx';
  if (e === 'xlsx') return 'xlsx';
  if (e === 'zip' || /zip/.test(t)) return 'zip';
  if (/^(csv|tsv|txt|md|json|srt|vtt|html?|xml|ya?ml|log)$/.test(e) || /^text\//.test(t)) return 'text';
  if (/^(doc|xls|ppt|pptx|pages|key|numbers)$/.test(e)) return 'office';
  return 'other';
}
var KIC = {pdf: '📄', image: '🖼️', heic: '🖼️', svg: '🖼️', video: '🎬', audio: '🎵', docx: '📝', xlsx: '📊', zip: '🗜️', text: '📃', office: '📎', other: '📎'};
function media(f, tag){ return new Promise(function(res){ var u = URL.createObjectURL(f), m = document.createElement(tag); m.preload = 'metadata'; m.muted = true; var done = function(ok){ res(ok ? {d: m.duration, w: m.videoWidth, h: m.videoHeight} : null); URL.revokeObjectURL(u); }; m.onloadedmetadata = function(){ done(1); }; m.onerror = function(){ done(0); }; setTimeout(function(){ done(0); }, 6000); m.src = u; }); }
function dur(s){ if (!isFinite(s)) return '—'; s = Math.round(s); var m = Math.floor(s / 60); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m ? m + ' min ' + (s % 60) + ' s' : s + ' s'; }
async function oneFile(f){
  var k = kind(f), sz = f.size, r = {ic: KIC[k], title: f.name || 'Your file', stats: [['Size', h.size(sz)]], finds: [], tools: []};
  if (k === 'image' || k === 'heic') {
    r.stats.unshift(['Type', (ext(f) || f.type.split('/')[1] || 'image').toUpperCase()]);
    try { await loadTool('image.js'); var info = TB.exif && TB.exif(await h.readBuf(f.slice(0, 262144))); if (info && info.gps) r.finds.push({k: 'bad', t: 'This photo has the place it was taken saved inside it. Anyone you send it to can see where.', tool: 'remove-photo-location'}); if (info && (info.make || info.model)) r.stats.push(['Camera', [info.make, info.model].filter(Boolean).join(' ').slice(0, 30)]); } catch(e){}
    var im = null; try { im = await h.loadImg(f); } catch(e){}
    if (im) { var w = im.naturalWidth || im.width, hh = im.naturalHeight || im.height; r.stats.push(['Size in pixels', w + ' × ' + hh]); if (w * hh > 16e6) r.finds.push({k: 'info', t: 'Very large picture (' + Math.round(w * hh / 1e6) + ' megapixels). Most uses need far less.', tool: 'image-resizer'}); }
    if (k === 'heic') r.finds.push({k: 'warn', t: 'HEIC is the iPhone photo format. Many websites, forms and Windows PCs can\'t open it.', tool: 'heic-to-jpg'});
    if (sz > 3e6) r.finds.push({k: 'warn', t: 'Big for email and upload forms (' + h.size(sz) + '). It can be made much smaller and still look the same.', tool: 'image-compressor'});
    if (/png/.test(f.type) && sz > 1.5e6) r.finds.push({k: 'info', t: 'A photo saved as PNG is usually 5 to 10 times bigger than the same photo as JPG.', tool: 'image-converter'});
    r.tools = (k === 'heic' ? ['heic-to-jpg'] : []).concat(['image-compressor', 'image-resizer', 'crop-image', 'image-to-text', 'images-to-pdf', 'scan-to-pdf', 'image-converter', 'remove-photo-location', 'rotate-image', 'watermark-image', 'add-border', 'blur-image', 'palette-from-image', 'meme-maker', 'qr-code-scanner']);
  } else if (k === 'svg') { r.tools = ['svg-to-png', 'favicon-maker'];
  } else if (k === 'pdf') {
    r.stats.unshift(['Type', 'PDF']);
    try {
      await loadTool('pdf2.js');
      var doc = await TB.pdfjs.open(f, h), n = doc.numPages, txt = 0, sizes = {};
      r.stats.push(['Pages', fmt(n, 0)]);
      for (var i = 1; i <= Math.min(n, 3); i++) { var pg = await doc.getPage(i), tc = await pg.getTextContent(); txt += tc.items.map(function(x){ return x.str; }).join('').trim().length; }
      var fields = 0, img = 0, OPS = (await TB.pdfjs.load()).OPS || {};
      for (var j = 1; j <= Math.min(n, 30); j++) {
        var p2 = await doc.getPage(j), vp = p2.getViewport({scale: 1}); sizes[Math.round(Math.min(vp.width, vp.height)) + 'x' + Math.round(Math.max(vp.width, vp.height))] = 1;
        try { (await p2.getAnnotations()).forEach(function(a){ if (a.fieldType && !a.readOnly) fields++; }); } catch(e){}
        if (j <= 3 && OPS.paintImageXObject) try { var ol = await p2.getOperatorList(); ol.fnArray.forEach(function(fn){ if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintJpegXObject) img++; }); } catch(e){}
      }
      TB.pdfjs.close(doc);
      if (txt < 20 && !fields && (img || !OPS.paintImageXObject)) r.finds.push({k: 'warn', t: 'This looks like a scan or photo: you can\'t search or copy its text yet. Text recognition can read it.', tool: 'pdf-to-text'});
      else if (txt >= 20) r.finds.push({k: 'ok', t: 'Has real text you can search and copy'});
      if (fields) r.finds.push({k: 'info', t: 'Has ' + plural(fields, 'form field') + ' you can fill in here', tool: 'fill-pdf-form'});
      if (Object.keys(sizes).length > 1) r.finds.push({k: 'info', t: 'Pages are different sizes. Printing or merging looks neater when they match.', tool: 'resize-pdf'});
    } catch(e){ r.finds.push({k: 'bad', t: e.message}); }
    if (sz > 10e6) r.finds.push({k: 'warn', t: 'Big file (' + h.size(sz) + '). Many email and school or job upload limits are 10 to 25 MB.', tool: 'compress-pdf'});
    r.tools = ['compress-pdf', 'sign-pdf', 'fill-pdf-form', 'organize-pdf', 'merge-pdf', 'extract-pdf-pages', 'pdf-to-images', 'pdf-to-text', 'number-pdf-pages', 'watermark-pdf', 'rotate-pdf', 'resize-pdf', 'pdf-info'];
    if (r.finds.some(function(x){ return x.tool === 'pdf-to-text'; })) r.tools = ['pdf-to-text'].concat(r.tools.filter(function(x){ return x !== 'pdf-to-text'; }));
  } else if (k === 'video' || k === 'audio') {
    var md = await media(f, k);
    if (md) { r.stats.push(['Length', dur(md.d)]); if (md.w) r.stats.push(['Size in pixels', md.w + ' × ' + md.h]); }
    else if (k === 'video') r.finds.push({k: 'info', t: 'This browser can\'t play this video type, so some tools may not open it'});
    if (k === 'video') { if (sz > 25e6) r.finds.push({k: 'warn', t: 'Too big for most email (' + h.size(sz) + '; the usual limit is about 25 MB).', tool: 'shrink-video'}); r.tools = ['shrink-video', 'trim-video', 'mute-video', 'video-to-gif', 'video-to-audio', 'video-frame']; }
    else r.tools = ['audio-trimmer', 'audio-file-size'];
  } else if (k === 'docx') { r.tools = ['word-to-pdf', 'word-to-text'];
  } else if (k === 'xlsx') { r.tools = ['excel-to-csv'];
  } else if (k === 'zip') { r.tools = ['unzip-files'];
  } else if (k === 'office') { r.finds.push({k: 'info', t: 'Older Office files (.doc, .xls) and Apple Pages files can\'t be opened here. Save it as .docx or PDF first.'}); r.tools = ['zip-files'];
  } else if (k === 'text' && sz < 2e6) {
    var t = await h.readText(f), tr = readText(t);
    if (tr) { tr.title = f.name; tr.stats = [['Size', h.size(sz)]].concat(tr.stats || []); state.text = t; return tr; }
    r.tools = ['word-counter', 'find-and-replace', 'text-to-pdf']; state.text = t; r.pass = true;
  } else r.tools = ['zip-files'];
  return r;
}
async function manyFiles(fs){
  var ks = fs.map(kind), all = function(x){ return ks.every(function(k){ return x.indexOf(k) >= 0; }); }, tot = fs.reduce(function(a, f){ return a + f.size; }, 0);
  var r = {ic: '🗂️', title: fs.length + ' files', stats: [['Total size', h.size(tot)]], finds: [], tools: []};
  if (all(['image', 'heic'])) r.tools = ['images-to-pdf', 'collage-maker', 'image-compressor', 'image-resizer', 'gif-maker', 'heic-to-jpg', 'zip-files'];
  else if (all(['pdf'])) r.tools = ['merge-pdf', 'compress-pdf', 'zip-files'];
  else r.tools = ['zip-files'];
  if (tot > 25e6) r.finds.push({k: 'warn', t: 'Together they\'re ' + h.size(tot) + ', over most email limits. A zip or a smaller version helps.'});
  var heic = ks.filter(function(k){ return k === 'heic'; }).length; if (heic) r.finds.push({k: 'warn', t: plural(heic, 'photo') + ' in iPhone HEIC format, which many sites can\'t open', tool: 'heic-to-jpg'});
  r.list = fs.map(function(f){ return (KIC[kind(f)] || '📎') + ' ' + f.name + ' · ' + h.size(f.size); });
  return r;
}

/* ---------- drawing the answer ---------- */
function go(id, e){
  var c = card(id); if (!c) return;
  if (e) e.preventDefault();
  var x = state.files ? {files: state.files} : state.text ? {text: state.text} : null;
  if (!x) { location.href = c.href; return; }
  TB.hand.put(x).then(function(){ location.href = c.href + '#in'; }, function(){ location.href = c.href; });
}
function show(r){
  panel.replaceChildren(); panel.classList.toggle('hide', !r); if (!r) return;
  var head = el('div', {class: 'sm-head'}, el('div', {class: 'ti', 'aria-hidden': 'true', text: r.ic || '✦'}), el('div', null, el('b', {text: r.title}), r.sub ? el('span', {text: r.sub}) : null));
  panel.appendChild(head);
  if (r.answer != null && !r.answerLab) {
    var big = el('button', {class: 'sm-ans', type: 'button', title: 'Tap to copy', onclick: function(){ h.copy(String(r.answer)); }}, el('b', {text: r.answer}), el('small', {text: 'Tap to copy'}));
    panel.appendChild(big);
    if (r.answers && r.answers.length) panel.appendChild(el('p', {class: 'sm-more', text: r.answers.join(' · ')}));
    if (r.link) panel.appendChild(el('p', {class: 'sm-more'}, el('a', {href: r.link, text: 'Full converter and table →'})));
  }
  if (r.node) panel.appendChild(r.node);
  if (r.mount) panel.appendChild(inlineTool(r.mount));
  if (r.jobs && state.text && /\S\s+\S/.test(state.text.trim()) && TB.textJobs) {
    var jobs = el('div', {class: 'jobs', role: 'group', 'aria-label': 'Do something with this text'}), spot = el('div');
    TB.textJobs.forEach(function(j){ if (!card(j[2])) return; jobs.appendChild(el('button', {class: 'chip sm', type: 'button', onclick: function(){ var t = state.text; jobs.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', 'false'); }); this.setAttribute('aria-pressed', 'true'); spot.replaceChildren(inlineTool({id: j[2], o: j[3], input: t})); }}, el('b', {'aria-hidden': 'true', text: j[0]}), ' ' + j[1])); });
    panel.appendChild(el('h3', {class: 'sm-h', text: 'Do it now'})); panel.appendChild(jobs); panel.appendChild(spot);
  }
  if (r.stats && r.stats.length) panel.appendChild(h.stats(r.stats.map(function(x){ return [x[0], x[1], false]; })));
  if (r.list) panel.appendChild(el('ul', {class: 'sm-list'}, r.list.slice(0, 12).map(function(t){ return el('li', {text: t}); })));
  if (r.finds && r.finds.length) {
    var ul = el('ul', {class: 'sm-find', 'aria-label': 'What we found'});
    r.finds.forEach(function(f){
      var li = el('li', {class: f.k}, el('i', {'aria-hidden': 'true', text: {bad: '!', warn: '!', ok: '✓', info: 'i'}[f.k]}), el('span', {text: f.t}));
      if (f.tool && card(f.tool)) li.appendChild(el('a', {class: 'btn sm', href: card(f.tool).getAttribute('href'), text: f.k === 'info' ? 'Open' : 'Fix it', onclick: function(e){ go(f.tool, e); }}));
      ul.appendChild(li);
    });
    panel.appendChild(ul);
  }
  if (r.fixed) panel.appendChild(el('div', {class: 'btns'}, el('button', {class: 'btn', type: 'button', text: 'Copy the fixed text', onclick: function(){ h.copy(r.fixed); }}), el('button', {class: 'btn g', type: 'button', text: 'Put the fixes in the box', onclick: function(){ q.value = r.fixed; fit(); run(); }})));
  if (r.answer != null && r.answerLab) {
    var ta = el('textarea', {class: 'ta mono', rows: Math.min(10, String(r.answer).split('\n').length + 1), readonly: true, 'aria-label': r.answerLab}); ta.value = r.answer;
    panel.appendChild(el('div', {class: 'lab', style: 'margin:12px 0 6px', text: r.answerLab})); panel.appendChild(ta);
    panel.appendChild(el('div', {class: 'btns'}, el('button', {class: 'btn sm', type: 'button', text: 'Copy', onclick: function(){ h.copy(String(r.answer)); }})));
  }
  var lead = (r.finds || []).map(function(f){ return f.tool; }).filter(Boolean);
  var ids = lead.concat((r.tools || []).filter(function(id){ return lead.indexOf(id) < 0; })).filter(function(id, i, a){ return card(id) && a.indexOf(id) === i; });
  if (ids.length) {
    panel.appendChild(el('h3', {class: 'sm-h', text: state.files ? 'Open it in' : r.pass ? 'Open your text in' : 'More tools for this'}));
    var g = el('div', {class: 'grid'});
    ids.slice(0, 9).forEach(function(id){ var c = card(id).cloneNode(true); c.classList.remove('hide'); c.hidden = false; c.removeAttribute('style'); c.addEventListener('click', function(e){ if (state.files || r.pass) go(id, e); }); g.appendChild(c); });
    panel.appendChild(g);
  }
}

/* ---------- run the real tool right here, already filled in ---------- */
function toolUrl(m){
  var c = card(m.id), q = [], k; if (!c) return '#';
  for (k in m.o || {}) { var v = m.o[k]; if (k === 'go') continue; if (typeof v === 'boolean') v = v ? 1 : 0; q.push(encodeURIComponent(k) + '=' + encodeURIComponent(v)); }
  if (m.input && m.input.length < 1500) q.push('in=' + encodeURIComponent(m.input));
  return c.getAttribute('href') + (q.length ? '?' + q.join('&') : '');
}
function inlineTool(m){
  var c = card(m.id), box = el('div', {class: 'inline-tool'}), body = el('div', {class: 'it-body'}, el('p', {class: 'status', text: 'Opening ' + (c ? c.querySelector('b').textContent : 'the tool') + '…'}));
  var name = c ? c.querySelector('b').textContent : m.id, ic = c ? c.querySelector('.ti').textContent : '✦';
  box.appendChild(el('div', {class: 'it-head'}, el('span', {class: 'ti', 'aria-hidden': 'true', text: ic}), el('b', {text: name}), el('a', {class: 'btn g sm', href: toolUrl(m), text: 'Full page ↗'})));
  box.appendChild(body);
  var files = (TB.tf || {})[m.id] || [];
  files.reduce(function(pr, f){ return pr.then(function(){ return loadTool(f); }); }, Promise.resolve()).then(function(){
    var d = TB.defs[m.id]; if (!d) throw new Error('missing');
    var root = el('div'); body.replaceChildren(root);
    TB.place(root, m.id, m.o, m.input);
    if (m.autoTap) { var b = [].filter.call(root.querySelectorAll('button'), function(x){ return x.textContent.trim() === m.autoTap; })[0]; if (b) setTimeout(function(){ b.click(); }, 120); }
  }).catch(function(){ body.replaceChildren(el('p', {class: 'note'}, 'Tap ', el('a', {href: toolUrl(m), text: 'Full page'}), ' to open it.')); });
  return box;
}
var lastDo = '';

/* ---------- the box ---------- */
function fit(){ q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight + 2, 320) + 'px'; }
function setMode(m){ mode = m; document.body.classList.toggle('sm-on', m !== 'search'); }
function run(){
  var t = q.value, my = ++seq;
  state.files = null; state.text = t;
  var r = null, dz = null;
  try { dz = TB.doIntent ? TB.doIntent(t) : null; } catch(e){ dz = null; }
  if (dz && card(dz.id)) {
    state.text = dz.input || '';
    var sig = JSON.stringify(dz); setMode('text'); clearBtn.classList.remove('hide'); TB.homeApply && TB.homeApply();
    if (sig === lastDo && !panel.classList.contains('hide')) return my;
    lastDo = sig; var cd = card(dz.id);
    show({ic: cd.querySelector('.ti').textContent, title: dz.title || cd.querySelector('b').textContent, sub: dz.sub || (dz.text ? 'Here it is. Copy it or change anything below.' : 'Filled in for you. Change anything below.'), mount: dz});
    return my;
  }
  lastDo = '';
  try { r = readText(t); } catch(e){ r = null; }
  if (r) { if (!r.pass) state.text = ''; setMode('text'); show(r); }
  else { setMode('search'); show(null); state.text = ''; }
  clearBtn.classList.toggle('hide', !t);
  TB.homeApply && TB.homeApply();
  return my;
}
function takeFiles(list){
  var fs = [].slice.call(list || []).filter(function(f){ return f && f.size >= 0; }); if (!fs.length) return;
  var my = ++seq; q.value = ''; fit(); setMode('file'); clearBtn.classList.remove('hide');
  state.files = fs; state.text = '';
  panel.classList.remove('hide'); panel.replaceChildren(el('div', {class: 'sm-head'}, el('div', {class: 'ti', text: KIC[kind(fs[0])]}), el('div', null, el('b', {text: fs.length > 1 ? fs.length + ' files' : fs[0].name}), el('span', {text: 'Taking a look…'}))));
  TB.homeApply && TB.homeApply();
  (fs.length > 1 ? manyFiles(fs) : oneFile(fs[0])).then(function(r){ if (my !== seq) return; if (r.pass && state.text && fs.length === 1 && kind(fs[0]) === 'text') { state.files = fs; } show(r); panel.scrollIntoView({block: 'nearest', behavior: 'smooth'}); },
    function(e){ if (my === seq) show({ic: '📎', title: fs[0].name, finds: [{k: 'bad', t: e.message || 'Could not read that file'}], tools: []}); });
}
var clearBtn;
TB.smart = function(){
  q = document.getElementById('q'); panel = document.getElementById('smart'); if (!q || !panel) return;
  TB.smartQuery = function(){ return mode === 'search' ? q.value : ''; };
  pickIn = el('input', {type: 'file', multiple: true, class: 'vh', id: 'smpick', 'aria-label': 'Add a file'});
  pickIn.addEventListener('change', function(){ takeFiles(pickIn.files); pickIn.value = ''; });
  clearBtn = el('button', {class: 'btn g sm hide', type: 'button', text: 'Clear', onclick: function(){ q.value = ''; state.files = null; fit(); run(); q.focus(); }});
  var bar = document.getElementById('smbar');
  bar.appendChild(el('label', {class: 'btn sm', for: 'smpick'}, '📎 Add a file'));
  bar.appendChild(pickIn);
  if (navigator.clipboard && navigator.clipboard.readText) bar.appendChild(el('button', {class: 'btn g sm', type: 'button', text: 'Paste', onclick: function(){ navigator.clipboard.readText().then(function(t){ q.value = t; fit(); run(); }, function(){ h.toast('Press and hold in the box, then Paste'); q.focus(); }); }}));
  bar.appendChild(clearBtn);
  document.querySelectorAll('[data-try]').forEach(function(b){ b.addEventListener('click', function(){ q.value = b.getAttribute('data-try'); fit(); run(); }); });
  q.addEventListener('input', function(){ fit(); run(); });
  q.addEventListener('keydown', function(e){ if (e.key === 'Enter' && !e.shiftKey && mode === 'search' && q.value.indexOf('\n') < 0) { var c = document.querySelector('#best:not(.hide) a.tc, section.cat:not(.hide) a.tc:not(.hide)'); if (c) { e.preventDefault(); location.href = c.href; } } });
  q.addEventListener('paste', function(e){ var fs = e.clipboardData && e.clipboardData.files; if (fs && fs.length) { e.preventDefault(); takeFiles(fs); } });
  var zone = document.querySelector('.smart');
  ['dragenter', 'dragover'].forEach(function(t){ document.addEventListener(t, function(e){ if (e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); zone.classList.add('over'); } }); });
  document.addEventListener('dragleave', function(e){ if (!e.relatedTarget) zone.classList.remove('over'); });
  document.addEventListener('drop', function(e){ if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); zone.classList.remove('over'); takeFiles(e.dataTransfer.files); } });
  var p = new URLSearchParams(location.search);
  if (p.has('shared')) TB.hand.take('shared').then(function(x){ if (x && x.files && x.files.length) takeFiles(x.files); else if (x && x.text) { q.value = x.text; fit(); run(); } });
  fit(); run();
};
TB.smartRead = readText; TB.smartCalc = calc; TB.smartDate = parseDate;
})();
