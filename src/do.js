/* "Type what you need": reads a plain request ("car loan 20k at 6% for 5 years", "roll 2 dice",
   "uppercase: hello") and says which tool to run and what to fill in. The smart box then runs the
   real tool right there, already filled in. Nothing here does maths itself: the tools do. No DOM. */
(function(){
'use strict';
var TB = window.TB = window.TB || {};
var N = '(-?\\$?\\d[\\d,]*\\.?\\d*\\s*(?:k|m|thousand|million|grand)?)';
function amt(s){
  if (s == null) return NaN; s = String(s).toLowerCase().replace(/[$,\s]/g, '');
  var m = s.match(/^(-?\d*\.?\d+)(k|m|thousand|million|grand)?$/); if (!m) return NaN;
  return +m[1] * ({k: 1e3, thousand: 1e3, grand: 1e3, m: 1e6, million: 1e6}[m[2]] || 1);
}
function pct(s){ var m = s.match(/(\d*\.?\d+)\s*(?:%|percent|per cent)/); return m ? +m[1] : NaN; }
function years(s){
  var m = s.match(/(\d*\.?\d+)\s*(?:years?|yrs?|y\b)/); if (m) return +m[1];
  m = s.match(/(\d+)\s*(?:months?|mos?)\b/); return m ? +(m[1] / 12).toFixed(4) : NaN;
}
function money(s){
  /* the biggest money-looking number that is not the rate or the term */
  var t = s.replace(/\d*\.?\d+\s*(?:%|percent)/g, ' ').replace(/\d*\.?\d+\s*(?:years?|yrs?|months?|mos?)\b/g, ' '), best = NaN, re = /\$?\d[\d,]*\.?\d*\s*(?:k|m|thousand|million|grand)?\b/g, m;
  while ((m = re.exec(t))) { var v = amt(m[0]); if (isFinite(v) && !(v <= best)) best = v; }
  return best;
}
var WORDN = {one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20};
function wn(s){ return WORDN[s] != null ? WORDN[s] : +s; }
function list(s){ return s.split(/\s*(?:,|\n|;|\band\b|\bor\b)\s*/).map(function(x){ return x.trim(); }).filter(Boolean); }

var RULES = [
  /* money */
  function(s){ if (!/\bmortgage\b|\bhouse\b|\bhome loan\b/.test(s)) return; var p = money(s), r = pct(s.replace(/(\d*\.?\d+)\s*%\s*down/, '')), y = years(s), dn = s.match(/(\d*\.?\d+)\s*%\s*down/);
    if (!(p > 1000) || !(r >= 0)) return; var o = {price: p, r: r}; if (y) o.y = y <= 17 ? 15 : y <= 25 ? 20 : 30; if (dn) o.down = +dn[1];
    return {id: 'mortgage-calculator', o: o, title: 'Mortgage on ' + p.toLocaleString() + ' at ' + r + '%'}; },
  function(s){ if (!/\b(loan|borrow|finance|car payment|payment on|monthly payment)\b/.test(s)) return; var p = money(s), r = pct(s), y = years(s);
    if (!(p > 0) || !(r >= 0) || !(y > 0)) return;
    return {id: 'loan-calculator', o: {P: p, r: r, y: y}, title: 'Payment on ' + p.toLocaleString() + ' at ' + r + '% for ' + (y < 1 ? Math.round(y * 12) + ' months' : y + ' years')}; },
  function(s){ if (!/\b(invest|compound|grow|interest on|saving|save)\b/.test(s) || !/%/.test(s)) return; var r = pct(s), y = years(s); if (!(r >= 0) || !(y > 0)) return;
    var mo = s.match(new RegExp(N + '\\s*(?:a|per|each|every|/)\\s*(?:month|mo)\\b')), m = mo ? amt(mo[1]) : 0, rest = mo ? s.replace(mo[0], ' ') : s, p = money(rest);
    if (!(p >= 0) && !(m > 0)) return;
    return {id: 'compound-interest', o: {p: p > 0 ? p : 0, m: m, r: r, y: y}, title: (p > 0 ? p.toLocaleString() : '0') + (m ? ' + ' + m.toLocaleString() + ' a month' : '') + ' at ' + r + '% for ' + y + ' years'}; },
  function(s){ if (!/\btip\b/.test(s) || !/\b(split|ways|people|persons|of us)\b/.test(s)) return; var t = pct(s), ppl = s.match(/(\d+|two|three|four|five|six|seven|eight|nine|ten)\s*(?:ways|people|persons|of us)/) || s.match(/split\s*(?:it\s*)?(?:by|between|among|in)?\s*(\d+|two|three|four|five|six|seven|eight|nine|ten)/), b = money(s.replace(/(\d+)\s*(?:ways|people|persons|of us)/, ' '));
    if (!(b > 0) || !ppl) return; var o = {b: b, p: wn(ppl[1])}; if (t >= 0) o.t = t;
    return {id: 'tip-calculator', o: o, title: 'Tip on ' + b + ' split ' + o.p + ' ways'}; },
  function(s){ if (!/\btax\b/.test(s) || /\bincome tax|tax bracket|paycheck|take home\b/.test(s)) return; var r = pct(s), p = money(s); if (!(r >= 0) || !(p > 0)) return;
    return {id: 'sales-tax-calculator', o: {p: p, r: r, m: /\b(includ|with tax|after tax|total was)\b/.test(s) ? 'post' : 'pre'}, title: r + '% tax on ' + p}; },
  function(s){ var m = s.match(new RegExp(N + '\\s*(?:an?|per|/|each)\\s*(hour|hr|day|week|month|year|yr)\\b')); if (!m || !/\b(salary|hourly|an hour|a year|per year|per hour|yearly|annual|month|week|is that|how much)\b/.test(s)) return;
    var per = {hour: 'h', hr: 'h', day: 'd', week: 'w', month: 'm', year: 'y', yr: 'y'}[m[2]], x = amt(m[1]); if (!(x > 0)) return;
    var hr = s.match(/(\d+)\s*(?:hours?|hrs?)\s*(?:a|per)\s*week/);
    var o = {x: x, per: per}; if (hr) o.hrs = +hr[1];
    return {id: 'salary-converter', o: o, title: x.toLocaleString() + ' per ' + m[2]}; },
  function(s){ var m = s.match(new RegExp('(?:gas|fuel|trip|drive)\\b.*?' + '(\\d[\\d,]*\\.?\\d*)\\s*(miles?|mi|km|kilometers?)\\b')); if (!m) return; var e = s.match(/(\d*\.?\d+)\s*(mpg|l\/100\s*km|l\/100)/), p = s.match(/\$?(\d*\.?\d+)\s*(?:\/|a|per)\s*(gal|gallon|l|liter|litre)/) || s.match(/\$(\d*\.?\d+)/);
    if (!e) return; var metric = /km/.test(m[2]) || /l\/100/.test(e[2]); var o = {u: metric ? 'm' : 'us', d: amt(m[1]), e: +e[1]}; if (p) o.p = +p[1]; if (/round trip|there and back/.test(s)) o.r = true;
    return {id: 'fuel-cost', o: o, title: 'Fuel for ' + m[1] + ' ' + m[2]}; },
  function(s){ var m = s.match(/\$?(\d*\.?\d+)\s*(?:for|\/)\s*(\d*\.?\d+)\s*([a-z]+)?\s*(?:vs\.?|versus|or|compared to)\s*\$?(\d*\.?\d+)\s*(?:for|\/)\s*(\d*\.?\d+)/); if (!m) return;
    return {id: 'unit-price', o: {a: +m[1], as: +m[2], b: +m[4], bs: +m[5]}, title: 'Which is the better deal?'}; },
  function(s){ var m = s.match(/(?:have|current(?:ly)?|grade is|at)\s*(?:an?\s*)?(\d*\.?\d+)\s*%?.*?(?:want|need|get|end with)\s*(?:an?\s*)?(\d*\.?\d+)\s*%?.*?(?:final|exam|test)\s*(?:(?:is|worth|counts?|for|of my grade)\s*)*(\d*\.?\d+)\s*%/); if (!m) return;
    return {id: 'final-grade-calculator', o: {cur: +m[1], want: +m[2], w: +m[3]}, title: 'What you need on the final'}; },
  /* health */
  function(s){ if (!/\bbmi\b/.test(s)) return; var m;
    if ((m = s.match(/(\d)\s*(?:'|ft|feet|foot)\s*(\d{1,2})?\s*(?:"|in|inches)?.*?(\d{2,3}(?:\.\d+)?)\s*(?:lbs?|pounds)?/))) return {id: 'bmi-calculator', o: {u: 'i', ft: +m[1], inch: +(m[2] || 0), lb: +m[3]}, title: 'BMI'};
    if ((m = s.match(/(\d{3})\s*cm.*?(\d{2,3}(?:\.\d+)?)\s*kg/)) || (m = s.match(/(\d{2,3}(?:\.\d+)?)\s*kg.*?(\d{3})\s*cm/))) { var cm = /cm/.test(s.slice(s.indexOf(m[1]), s.indexOf(m[1]) + m[1].length + 4)) ? +m[1] : +m[2], kg = cm === +m[1] ? +m[2] : +m[1]; return {id: 'bmi-calculator', o: {u: 'm', cm: cm, kg: kg}, title: 'BMI'}; } },
  function(s){ var m = s.match(/\b(5k|10k|half marathon|marathon|mile|1 mile)\b\s*(?:in|time|at)?\s*(\d{1,2}:\d{2}(?::\d{2})?)/); if (!m) return;
    var d = {'5k': '5', '10k': '10', 'half marathon': '21.0975', marathon: '42.195', mile: '1.609344', '1 mile': '1.609344'}[m[1]];
    return {id: 'pace-calculator', o: {d: d, t: m[2]}, title: m[1] + ' in ' + m[2]}; },
  /* random and games */
  function(s){ var m = s.match(/(?:random number|pick a number|number between|number from|rng)\s*(?:between|from)?\s*(-?\d+)\s*(?:and|to|-|–)\s*(-?\d+)/); if (!m) { if (/^(random number|pick a number)$/.test(s)) m = [0, 1, 100]; else return; }
    var a = Math.min(+m[1], +m[2]), b = Math.max(+m[1], +m[2]); return {id: 'random-number', o: {a: a, b: b, n: 1}, title: 'A random number from ' + a + ' to ' + b}; },
  function(s){ var m = s.match(/^roll\s*(?:a|an|the)?\s*(\d+|one|two|three|four|five|six)?\s*(?:d(\d+)|dice|die)(?:\s*d?(\d+))?/) || s.match(/^roll\s*(\d+)?\s*d(\d+)/); if (!m) return;
    var n = m[1] ? wn(m[1]) : /dice/.test(s) ? 2 : 1, sd = +(m[2] || m[3] || 6); if (!(n >= 1 && n <= 6) || [4, 6, 8, 10, 12, 20, 100].indexOf(sd) < 0) return;
    return {id: 'dice-roller', o: {n: n, s: sd}, title: 'Rolling ' + n + (sd === 6 ? (n > 1 ? ' dice' : ' die') : ' d' + sd)}; },
  function(s){ if (/^(flip|toss)\s*(a\s*)?coin$|^heads or tails$|^coin (flip|toss)$/.test(s)) return {id: 'coin-flip', title: 'Flip a coin', autoTap: 'Flip'}; },
  function(s){ if (/^(yes or no|magic 8 ball|8 ball)$/.test(s)) return {id: 'yes-or-no', title: 'Yes or no?'}; },
  function(s, raw){ var m = raw.match(/^\s*(?:pick|choose|draw)\s+(?:a|one|1)?\s*(?:name|person|winner|student|someone|one)\s*(?:from|out of|between|among)\s*:?\s*([\s\S]+)$/i); if (!m) return; var l = list(m[1]); if (l.length < 2) return;
    return {id: 'random-name-picker', o: {l: l.join('\n'), n: 1}, title: 'Picking one of ' + l.length}; },
  function(s, raw){ var m = raw.match(/^\s*(?:split|divide|make|put)\s+([\s\S]+?)\s+into\s+(\d+|two|three|four|five|six)\s+(?:teams|groups)\s*$/i) || raw.match(/^\s*(\d+|two|three|four|five|six)\s+(?:teams|groups)\s*(?:from|of|with)\s*:?\s*([\s\S]+)$/i); if (!m) return;
    var names = isNaN(wn(m[1])) ? m[1] : m[2], n = isNaN(wn(m[1])) ? wn(m[2]) : wn(m[1]), l = list(names); if (l.length < 2) return;
    return {id: 'team-generator', o: {l: l.join('\n'), by: 't', n: n}, title: l.length + ' people in ' + n + ' teams'}; },
  function(s){ var m = s.match(/^(?:make|generate|create|give me|new)?\s*(?:a|an|me a)?\s*(?:strong|secure|random|good)?\s*(password|passphrase|pin)(?:\s*(?:with|of)?\s*(\d+)\s*(?:characters?|chars?|letters|digits|words)?)?$/); if (!m) return;
    var k = m[1] === 'password' ? 'pw' : m[1] === 'passphrase' ? 'pp' : 'pin', o = {m: k}, n = +m[2];
    if (n) { if (k === 'pw') o.n = Math.max(6, Math.min(64, n)); if (k === 'pp') o.w = Math.max(3, Math.min(10, n)); if (k === 'pin') o.pn = Math.max(4, Math.min(12, n)); }
    return {id: 'password-generator', o: o, title: 'A new ' + m[1]}; },
  /* time */
  function(s){ var m = s.match(/^(?:set\s*(?:a|an)?\s*)?(?:timer|alarm)\s*(?:for)?\s*(\d*\.?\d+)\s*(m|min|mins|minutes?|h|hr|hrs|hours?|s|sec|secs|seconds?)$/) || s.match(/^(\d*\.?\d+)\s*(m|min|mins|minutes?|h|hr|hours?|s|sec|seconds?)\s*timer$/); if (!m) return;
    var v = +m[1], min = /^h/.test(m[2]) ? v * 60 : /^s/.test(m[2]) ? v / 60 : v; if (!(min > 0) || min > 1440) return;
    return {id: 'timer', o: {m: +min.toFixed(4)}, title: 'Timer for ' + m[1] + ' ' + m[2], sub: 'Set. Tap Start and it chimes when it ends.'}; },
  /* make things */
  function(s, raw){ var m = raw.match(/^\s*(?:make|create|generate|give me)?\s*(?:a|an|me a)?\s*qr\s*(?:code)?\s*(?:for|to|of|with)?\s*:?\s*(\S[\s\S]*)$/i); if (!m) return; var t = m[1].trim();
    if (/^wi-?fi\b/i.test(t)) { var w = t.match(/wi-?fi\s*(?:network\s*)?(?:name\s*)?:?\s*(\S+)(?:\s*(?:password|pass|pw)\s*:?\s*(\S+))?/i); return {id: 'qr-code-generator', o: w ? {k: 'wifi', ss: w[1], pw: w[2] || '', sec: w[2] ? 'WPA' : 'nopass'} : {k: 'wifi'}, title: 'QR code for your Wi-Fi'}; }
    var url = /^(https?:\/\/|www\.)\S+$|^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t);
    return {id: 'qr-code-generator', o: url ? {k: 'url', u: t} : {k: 'text', tx: t}, title: 'QR code for ' + (t.length > 40 ? t.slice(0, 40) + '…' : t)}; },
  function(s, raw){ var m = raw.match(/^\s*(?:countdown|count down)\s*(?:to|until|till)\s+(.+)$/i); if (!m || !TB.smartDate) return; var d = TB.smartDate(m[1]); if (!d) return;
    var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + 'T00:00';
    return {id: 'countdown', o: {n: m[1].replace(/^./, function(c){ return c.toUpperCase(); }), d: iso}, title: 'Countdown to ' + m[1]}; }
];

/* text jobs: "uppercase: some text", or a command on the first line and the text below it */
var TEXTJOBS = [
  [/^(?:make (?:this|it) |convert (?:this |it )?(?:to |into )?|to )?(?:upper ?case|all caps|caps)$/, 'case-converter', {m: 'upper'}],
  [/^(?:make (?:this|it) |convert (?:this |it )?(?:to |into )?|to )?lower ?case$/, 'case-converter', {m: 'lower'}],
  [/^(?:make (?:this|it) |convert (?:this |it )?(?:to |into )?|to )?title ?case$/, 'case-converter', {m: 'title'}],
  [/^(?:make (?:this|it) |convert (?:this |it )?(?:to |into )?|to )?sentence ?case$/, 'case-converter', {m: 'sentence'}],
  [/^(?:sort|alphabeti[sz]e|a-?z|sort (?:this|these|lines|list|names)(?: a-?z| alphabetically)?)$/, 'sort-lines', {m: 'az'}],
  [/^(?:sort (?:this|these|lines|list)? ?(?:z-?a|backwards|reverse))$/, 'sort-lines', {m: 'za'}],
  [/^(?:remove|delete|get rid of) (?:the )?duplicates?(?: lines)?$|^dedupe$/, 'remove-duplicate-lines', {}],
  [/^(?:shuffle|randomi[sz]e)(?: (?:this|these|the list|names))?$/, 'shuffle-list', {}],
  [/^(?:remove|delete) (?:the )?line breaks$|^(?:make (?:it|this) )?one line$|^join lines$/, 'remove-line-breaks', {}],
  [/^(?:count (?:the )?words|word count|how many words)(?: in (?:this|it))?$/, 'word-counter', {}],
  [/^(?:count (?:the )?characters|character count|how many characters)(?: in (?:this|it))?$/, 'character-counter', {}],
  [/^(?:remove|strip) (?:the )?(?:extra )?spaces$/, 'remove-extra-spaces', {}],
  [/^(?:remove|strip) (?:the )?emojis?$/, 'remove-emoji', {}],
  [/^(?:reverse|backwards)(?: (?:this|text))?$/, 'reverse-text', {}],
  [/^(?:read (?:this|it)? ?(?:aloud|out loud)|say (?:this|it)|text to speech)$/, 'text-to-speech', {}],
  [/^(?:find (?:the )?emails?|extract emails?|pull out (?:the )?emails?)$/, 'extract-emails', {}],
  [/^(?:find (?:the )?links|extract links|pull out (?:the )?links)$/, 'extract-links', {}],
  [/^(?:morse(?: code)?|to morse)$/, 'morse-code', {}]
];
function textJob(raw){
  var m = raw.match(/^\s*([^:\n]{2,40}?)\s*[:\n]\s*([\s\S]+)$/); if (!m) m = raw.match(/^\s*((?:make (?:this|it) )?(?:upper ?case|lower ?case|title ?case|all caps|reverse|morse(?: code)?|read (?:this )?(?:aloud|out loud))) ([\s\S]+)$/i);
  if (!m) return null; var cmd = m[1].toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim(), body = m[2];
  for (var i = 0; i < TEXTJOBS.length; i++) if (TEXTJOBS[i][0].test(cmd)) return {id: TEXTJOBS[i][1], o: TEXTJOBS[i][2], input: body, title: 'Done', text: 1};
  return null;
}

TB.doIntent = function(raw){
  if (!raw || raw.length > 20000) return null;
  var t = textJob(raw); if (t) return t;
  if (raw.length > 300) return null;
  var s = raw.toLowerCase().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().replace(/[?.!]+$/, '').replace(/^(?:please |can you |could you |i want to |i need to |i need a |i need an |help me |hey |ok )+/, '').replace(/\s*(?:for me|please)$/, '');
  for (var i = 0; i < RULES.length; i++) { var r = null; try { r = RULES[i](s, raw); } catch(e){ r = null; } if (r) return r; }
  return null;
};
/* the text jobs, for the quick buttons under pasted text */
TB.textJobs = [['ABC', 'UPPERCASE', 'case-converter', {m: 'upper'}], ['abc', 'lowercase', 'case-converter', {m: 'lower'}], ['Aa', 'Title Case', 'case-converter', {m: 'title'}], ['↕', 'Sort A to Z', 'sort-lines', {m: 'az'}], ['✂', 'Remove duplicates', 'remove-duplicate-lines', {}], ['⟶', 'One line', 'remove-line-breaks', {}], ['#', 'Count words', 'word-counter', {}], ['🔊', 'Read aloud', 'text-to-speech', {}]];
})();
