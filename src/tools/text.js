/* Writing & text tools */
(function(){
var add = TB.add.bind(TB);
var SAMPLE = 'The quick brown fox jumps over the lazy dog. It was a bright, cold day in April.\n\nWriting is easier when you can see your numbers. Paste an essay, a caption or an email here and watch it count.';
function words(s){ var m = s.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu); return m ? m : []; }
function sentences(s){ var m = s.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g); return m ? m.filter(function(x){ return /[\p{L}\p{N}]/u.test(x); }) : []; }
function syll(w){
  w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  var m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1;
}
function mins(n, wpm){ var m = n / wpm; return m < 1 ? Math.max(1, Math.round(m * 60)) + ' sec' : Math.floor(m) + ' min ' + (Math.round((m % 1) * 60) ? Math.round((m % 1) * 60) + ' sec' : ''); }
function lines(s){ return s.split(/\r?\n/); }
var SMALL = /^(a|an|and|as|at|but|by|for|if|in|nor|of|on|or|per|so|the|to|up|via|vs?\.?|yet|with|from|into|over)$/i;
function titleCase(s){
  return s.replace(/[^\s\-—]+/g, function(w, i, all){
    var first = i === 0 || /[:.!?]\s*$/.test(all.slice(0, i)), last = i + w.length >= all.trimEnd().length;
    if (/[A-Z].*[A-Z]|\d/.test(w.slice(1)) || /\w\.\w/.test(w)) return w; // keep iPhone, NASA, U.S.
    if (!first && !last && SMALL.test(w)) return w.toLowerCase();
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  });
}
function sentenceCase(s){ return s.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)([\p{L}])/gu, function(m, a, b){ return a + b.toUpperCase(); }).replace(/\bi\b/g, 'I'); }
TB.text = {words: words, sentences: sentences, titleCase: titleCase, sentenceCase: sentenceCase, syll: syll};

add({id: 'word-counter', name: 'Word counter', cat: 'text', ic: '🔢', aud: 'csw', kw: 'count words characters essay length reading time pages',
  desc: 'Count words, characters, sentences and paragraphs as you type, with reading and speaking time.', type: 'text', sample: SAMPLE, spell: true, rows: 10,
  how: ['Type or paste your text.', 'The numbers update as you type. Tap any number to copy it.'],
  stats: function(s, o, h){
    var w = words(s).length, p = s.split(/\n\s*\n/).filter(function(x){ return x.trim(); }).length;
    return [['Words', h.n(w, 0)], ['Characters', h.n(s.length, 0)], ['Without spaces', h.n(s.replace(/\s/g, '').length, 0)], ['Sentences', h.n(sentences(s).length, 0)],
      ['Paragraphs', h.n(p, 0)], ['Reading time', w ? mins(w, 238) : '—'], ['Speaking time', w ? mins(w, 140) : '—'], ['Pages (single spaced)', w ? h.n(w / 500, 1) : '—'], ['Pages (double spaced)', w ? h.n(w / 250, 1) : '—']];
  }});

add({id: 'character-counter', name: 'Character counter', cat: 'text', ic: '🔤', aud: 'csw', kw: 'letters count characters limit sms tweet',
  desc: 'Count characters with and without spaces, letters, numbers and emoji, and see how many text messages it takes.', type: 'text', sample: SAMPLE,
  stats: function(s, o, h){
    var g = (typeof Intl !== 'undefined' && Intl.Segmenter) ? Array.from(new Intl.Segmenter().segment(s)).length : Array.from(s).length;
    var gsm = /^[\x20-\x7E\n\r£¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ¤¡ÄÖÑÜ§¿äöñüà€]*$/.test(s), per = gsm ? (g > 160 ? 153 : 160) : (g > 70 ? 67 : 70);
    return [['Characters', h.n(g, 0)], ['Without spaces', h.n(s.replace(/\s/g, '').length, 0)], ['Letters', h.n((s.match(/\p{L}/gu) || []).length, 0)], ['Numbers', h.n((s.match(/\p{N}/gu) || []).length, 0)],
      ['Emoji', h.n((s.match(/\p{Extended_Pictographic}/gu) || []).length, 0)], ['Lines', h.n(s ? lines(s).length : 0, 0)], ['Text messages', s ? h.n(Math.ceil(g / per), 0) : '—']];
  }});

add({id: 'case-converter', name: 'Case converter', cat: 'text', ic: '🔠', aud: 'csw', kw: 'uppercase lowercase title case sentence case capitalize caps lock fix',
  desc: 'Change text to UPPERCASE, lowercase, Title Case or Sentence case in one tap. Fixes caps lock accidents too.', type: 'text', sample: 'the QUICK brown fox. it JUMPED over the lazy dog!',
  opts: [{k: 'm', t: 'seg', d: 'title', ch: [['upper', 'UPPER'], ['lower', 'lower'], ['title', 'Title Case'], ['sentence', 'Sentence'], ['cap', 'Each Word'], ['alt', 'aLtErNaTe'], ['inv', 'iNVERT']]}],
  run: function(s, o){
    switch (o.m) {
      case 'upper': return s.toUpperCase(); case 'lower': return s.toLowerCase(); case 'title': return titleCase(s); case 'sentence': return sentenceCase(s);
      case 'cap': return s.toLowerCase().replace(/(^|[\s\-—(“"])(\p{L})/gu, function(m, a, b){ return a + b.toUpperCase(); });
      case 'alt': var i = 0; return s.replace(/\p{L}/gu, function(c){ return i++ % 2 ? c.toUpperCase() : c.toLowerCase(); });
      case 'inv': return s.replace(/\p{L}/gu, function(c){ var u = c.toUpperCase(); return c === u ? c.toLowerCase() : u; });
    }
    return s;
  }});

add({id: 'remove-line-breaks', name: 'Remove line breaks', cat: 'text', ic: '↩️', aud: 'csw', kw: 'join lines pdf copy paste fix broken lines unwrap',
  desc: 'Join text that was copied from a PDF or email with broken lines, and keep your paragraphs if you want.', type: 'text', sample: 'This sentence was copied\nfrom a PDF and the lines\nbreak in odd places.\n\nThis is a new paragraph\nthat also breaks.',
  opts: [{k: 'p', t: 'check', l: 'Keep paragraphs', d: true}, {k: 'w', t: 'seg', l: 'Join lines with', d: 'space', ch: [['space', 'A space'], ['none', 'Nothing']]}],
  run: function(s, o){
    var j = o.w === 'space' ? ' ' : '';
    function fix(t){ return t.replace(/-\r?\n(?=\p{Ll})/gu, '').replace(/[ \t]*\r?\n[ \t]*/g, j).replace(/ {2,}/g, ' ').trim(); }
    return o.p ? s.split(/\r?\n\s*\r?\n/).map(fix).filter(Boolean).join('\n\n') : fix(s);
  }});

add({id: 'remove-extra-spaces', name: 'Remove extra spaces', cat: 'text', ic: '␣', aud: 'csw', kw: 'double spaces trim whitespace tabs clean up',
  desc: 'Clean up double spaces, tabs, spaces at line ends and empty lines.', type: 'text', sample: 'Too   many    spaces  here.  \n\n\n\n   And   here.\t\tTabs too.',
  opts: [{k: 'e', t: 'check', l: 'Remove empty lines', d: false}, {k: 't', t: 'check', l: 'Turn tabs into spaces', d: true}],
  run: function(s, o){
    var r = s; if (o.t) r = r.replace(/\t+/g, ' ');
    r = r.split(/\r?\n/).map(function(l){ return l.replace(/ {2,}/g, ' ').trim(); }).join('\n');
    r = o.e ? r.replace(/\n{2,}/g, '\n') : r.replace(/\n{3,}/g, '\n\n');
    return r.trim();
  }});

add({id: 'sort-lines', name: 'Sort lines', cat: 'text', ic: '↕️', aud: 'csw', kw: 'alphabetize list sort a-z reverse shuffle randomize order',
  desc: 'Put a list in A to Z order, reverse it, sort by number or length, or shuffle it.', type: 'text', sample: 'banana\nApple\ncherry\n10 grapes\n2 pears\ndate', ph: 'One item per line',
  opts: [{k: 'm', t: 'seg', d: 'az', ch: [['az', 'A → Z'], ['za', 'Z → A'], ['num', '1 → 9'], ['len', 'Shortest first'], ['rev', 'Reverse'], ['rnd', 'Shuffle']]}, {k: 'b', t: 'check', l: 'Drop empty lines', d: true}],
  run: function(s, o){
    var L = lines(s); if (o.b) L = L.filter(function(x){ return x.trim(); });
    var c = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'});
    if (o.m === 'az') L.sort(c.compare); else if (o.m === 'za') L.sort(function(a, b){ return c.compare(b, a); });
    else if (o.m === 'num') L.sort(function(a, b){ var x = parseFloat(a.replace(/[^\d.\-]/g, '')), y = parseFloat(b.replace(/[^\d.\-]/g, '')); return (isNaN(x) ? Infinity : x) - (isNaN(y) ? Infinity : y) || c.compare(a, b); });
    else if (o.m === 'len') L.sort(function(a, b){ return a.length - b.length || c.compare(a, b); });
    else if (o.m === 'rev') L.reverse();
    else if (o.m === 'rnd') for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; }
    return L.join('\n');
  }});

add({id: 'remove-duplicate-lines', name: 'Remove duplicate lines', cat: 'text', ic: '🧹', aud: 'csw', kw: 'dedupe unique list duplicates emails',
  desc: 'Keep each line once and see how many repeats were removed. Order stays the same.', type: 'text', sample: 'apple\nbanana\nApple\napple\ncherry\nbanana',
  opts: [{k: 'i', t: 'check', l: 'Ignore upper and lower case', d: true}, {k: 't', t: 'check', l: 'Ignore spaces at the ends', d: true}],
  run: function(s, o){
    var seen = new Set(), out = [], L = lines(s);
    L.forEach(function(l){ var k = o.t ? l.trim() : l; if (o.i) k = k.toLowerCase(); if (!k && !l) { out.push(l); return; } if (!seen.has(k)) { seen.add(k); out.push(o.t ? l.trim() : l); } });
    return {text: out.join('\n'), stats: [['Removed', String(L.length - out.length)], ['Lines left', String(out.length), false]]};
  }});

add({id: 'reverse-text', name: 'Reverse text', cat: 'text', ic: '🔁', aud: 'cs', kw: 'backwards mirror flip words order',
  desc: 'Write text backwards, flip the order of words, or flip the order of lines.', type: 'text', sample: 'Hello world, this is fun.',
  opts: [{k: 'm', t: 'seg', d: 'c', ch: [['c', 'Letters'], ['w', 'Words'], ['l', 'Lines']]}],
  run: function(s, o){
    if (o.m === 'w') return lines(s).map(function(l){ return l.split(/(\s+)/).reverse().join(''); }).join('\n');
    if (o.m === 'l') return lines(s).reverse().join('\n');
    var seg = typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(s), function(x){ return x.segment; }) : Array.from(s);
    return seg.reverse().join('');
  }});

add({id: 'find-and-replace', name: 'Find and replace', cat: 'text', ic: '🔎', aud: 'csw', kw: 'search replace text bulk regex swap words',
  desc: 'Swap every match of a word or phrase in one go, with a count of how many changed.', type: 'text', sample: 'Our team meets on Monday. Monday is busy, so bring coffee on Monday.',
  opts: [{k: 'f', t: 'text', l: 'Find', d: 'Monday', keep: false}, {k: 'r', t: 'text', l: 'Replace with', d: 'Tuesday', keep: false}, {k: 'c', t: 'check', l: 'Match case', d: false}, {k: 'w', t: 'check', l: 'Whole words only', d: false}, {k: 'x', t: 'check', l: 'Pattern (regular expression)', d: false}],
  run: function(s, o){
    if (!o.f) return {text: s, stats: [['Replaced', '0']]};
    var src = o.x ? o.f : o.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); if (o.w) src = '\\b' + src + '\\b';
    var re; try { re = new RegExp(src, 'g' + (o.c ? '' : 'i') + 'u'); } catch(e){ return {err: 'That pattern has a mistake: ' + e.message}; }
    var n = 0, t = s.replace(re, function(){ n++; return o.x ? arguments[0].replace(re, o.r) : o.r; });
    return {text: t, stats: [['Replaced', String(n)]]};
  }});

add({id: 'text-compare', name: 'Compare two texts', cat: 'text', ic: '🆚', aud: 'csw', kw: 'diff difference changes compare versions checker',
  desc: 'Paste two versions and see exactly what was added and removed, word by word.', type: 'custom',
  mount: function(root, h){
    var a = h.el('textarea', {class: 'ta', rows: 6, placeholder: 'First version', 'aria-label': 'First version'}), b = h.el('textarea', {class: 'ta', rows: 6, placeholder: 'Second version', 'aria-label': 'Second version'});
    var out = h.el('div', {class: 'box', style: 'line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere'}), st = h.el('div');
    function tok(s){ return s.match(/\s+|[\p{L}\p{N}'’]+|[^\s\p{L}\p{N}]/gu) || []; }
    function run(){
      var x = tok(a.value), y = tok(b.value);
      if (x.length * y.length > 4e6) { out.textContent = 'These are too long to compare word by word here. Try a smaller part.'; return; }
      var m = x.length, n = y.length, L = new Array(m + 1);
      for (var i = 0; i <= m; i++) L[i] = new Uint16Array(n + 1);
      for (i = m - 1; i >= 0; i--) for (var j = n - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
      out.replaceChildren(); var ad = 0, rm = 0; i = 0; j = 0;
      function put(t, k){ var e = k ? h.el(k === '+' ? 'ins' : 'del', {style: k === '+' ? 'background:#1f9d5533;text-decoration:none;border-radius:4px' : 'background:#d6454533;border-radius:4px', text: t}) : document.createTextNode(t); out.appendChild(e); }
      while (i < m && j < n) { if (x[i] === y[j]) { put(x[i]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) { put(x[i], '-'); if (/\S/.test(x[i])) rm++; i++; } else { put(y[j], '+'); if (/\S/.test(y[j])) ad++; j++; } }
      while (i < m) { put(x[i], '-'); if (/\S/.test(x[i])) rm++; i++; } while (j < n) { put(y[j], '+'); if (/\S/.test(y[j])) ad++; j++; }
      st.replaceChildren(h.stats([['Added', String(ad), false], ['Removed', String(rm), false], ['Same?', ad + rm ? 'No' : 'Yes', false]]));
    }
    var go = h.debounce(run, 200); a.addEventListener('input', go); b.addEventListener('input', go);
    root.append(h.el('div', {class: 'box'}, a, h.el('div', {style: 'height:10px'}), b, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g sm', type: 'button', text: 'Try an example', onclick: function(){ a.value = 'The meeting is on Monday at 3 pm in room 4.'; b.value = 'The meeting is on Tuesday at 3 pm in room 12, with snacks.'; run(); }}))), st, out);
    h.el; run();
  }});

add({id: 'word-frequency', name: 'Word frequency', cat: 'text', ic: '📊', aud: 'csw', kw: 'most used words keyword density repeat overused count',
  desc: 'See which words you use most, so you can cut repeats or check keywords.', type: 'text', sample: SAMPLE + ' The fox is quick and the dog is lazy, but the fox is kind.',
  opts: [{k: 's', t: 'check', l: 'Skip small words (the, and, of…)', d: true}],
  run: function(s, o, h){
    var STOP = new Set('the a an and or but of to in on at for with is are was were be been it its this that as by from i you he she we they them his her our your my me so if not no do does did have has had will would can could there their than then too very just into about what which who'.split(' '));
    var m = new Map(), w = words(s.toLowerCase()); w.forEach(function(x){ if (o.s && STOP.has(x)) return; m.set(x, (m.get(x) || 0) + 1); });
    var top = Array.from(m).sort(function(a, b){ return b[1] - a[1] || a[0].localeCompare(b[0]); }).slice(0, 40);
    return {text: top.map(function(x){ return x[0] + ': ' + x[1]; }).join('\n'), stats: [{table: {head: ['Word', 'Times', 'Share'], rows: top.slice(0, 15).map(function(x){ return [x[0], String(x[1]), (x[1] / w.length * 100).toFixed(1) + '%']; })}}]};
  }});

add({id: 'extract-emails', name: 'Pull out email addresses', cat: 'text', ic: '📧', aud: 'w', kw: 'extract emails find emails list from text',
  desc: 'Paste any text and get a clean list of every email address in it, one per line, with repeats removed.', type: 'text', sample: 'Contact sam@example.com or SALES@example.org. Copy: sam@example.com, help@shop.example.co.uk.',
  opts: [{k: 'l', t: 'check', l: 'Make lowercase', d: true}, {k: 'j', t: 'seg', l: 'Separate with', d: 'line', ch: [['line', 'New lines'], ['comma', 'Commas']]}],
  run: function(s, o){ var m = s.match(/[\w.+%\-]+@[\w\-]+(\.[\w\-]+)+/g) || [], seen = new Set(), r = []; m.forEach(function(x){ x = x.replace(/\.+$/, ''); if (o.l) x = x.toLowerCase(); var k = x.toLowerCase(); if (!seen.has(k)) { seen.add(k); r.push(x); } }); return {text: r.join(o.j === 'line' ? '\n' : ', '), stats: [['Found', String(r.length)]]}; }});

add({id: 'extract-links', name: 'Pull out links', cat: 'text', ic: '🔗', aud: 'cw', kw: 'extract urls find links from text html',
  desc: 'Get every web link from a block of text or page source, one per line, with repeats removed.', type: 'text', sample: 'Read https://example.com/guide and www.example.org/help. Also <a href="https://example.net/x?y=1">this</a>.',
  run: function(s){ var m = s.match(/\b(?:https?:\/\/|www\.)[^\s<>"'()]+/gi) || [], seen = new Set(), r = []; m.forEach(function(x){ x = x.replace(/[.,;:!?]+$/, ''); if (!seen.has(x)) { seen.add(x); r.push(x); } }); return {text: r.join('\n'), stats: [['Found', String(r.length)]]}; }});

add({id: 'extract-numbers', name: 'Pull out numbers', cat: 'text', ic: '#️⃣', aud: 'sw', kw: 'extract numbers digits from text sum total',
  desc: 'Find every number in a block of text, list them and add them up.', type: 'text', sample: 'Lunch $12.50, taxi 23, coffee 4.25 and parking 8.',
  run: function(s, h){ var m = (s.match(/-?\d[\d,]*(?:\.\d+)?/g) || []).map(function(x){ return x.replace(/,/g, ''); }), sum = m.reduce(function(a, b){ return a + Number(b); }, 0);
    return {text: m.join('\n'), stats: [['Total', TB.h.n(sum, 6)], ['How many', String(m.length), false], ['Average', m.length ? TB.h.n(sum / m.length, 4) : '—', false]]}; }});

add({id: 'add-line-numbers', name: 'Number lines', cat: 'text', ic: '🔟', aud: 'csw', kw: 'add numbers to lines numbered list',
  desc: 'Put 1, 2, 3 in front of every line, in the style you like.', type: 'text', sample: 'Buy milk\nCall Sam\nFinish report',
  opts: [{k: 'f', t: 'seg', d: '1. ', ch: [['1. ', '1.'], ['1) ', '1)'], ['(1) ', '(1)'], ['1 - ', '1 -']]}, {k: 'b', t: 'check', l: 'Skip empty lines', d: true}],
  run: function(s, o){ var i = 0; return lines(s).map(function(l){ if (o.b && !l.trim()) return l; i++; return o.f.replace('1', i) + l; }).join('\n'); }});

add({id: 'add-prefix-suffix', name: 'Add text to every line', cat: 'text', ic: '➕', aud: 'cw', kw: 'prefix suffix wrap quotes bullet each line',
  desc: 'Add the same text to the start or end of every line, like bullets, quotes or a comma.', type: 'text', sample: 'apple\nbanana\ncherry',
  opts: [{k: 'p', t: 'text', l: 'Start of each line', d: '• '}, {k: 's', t: 'text', l: 'End of each line', d: ''}, {k: 'b', t: 'check', l: 'Skip empty lines', d: true}],
  run: function(s, o){ return lines(s).map(function(l){ return o.b && !l.trim() ? l : (o.p || '') + l + (o.s || ''); }).join('\n'); }});

add({id: 'list-to-commas', name: 'List to commas', cat: 'text', ic: '📝', aud: 'csw', kw: 'join lines comma separated list convert column to row',
  desc: 'Turn a list (one per line) into a single line with commas or any separator, and back again.', type: 'text', sample: 'red\ngreen\nblue',
  opts: [{k: 'd', t: 'seg', l: 'Direction', d: 'join', ch: [['join', 'List → one line'], ['split', 'One line → list']]}, {k: 'sep', t: 'sel', l: 'Separator', d: ', ', ch: [[', ', 'Comma'], [',', 'Comma, no space'], ['; ', 'Semicolon'], [' | ', 'Bar'], [' ', 'Space'], ['\t', 'Tab']]}, {k: 'q', t: 'seg', l: 'Quotes', d: '', ch: [['', 'None'], ['"', '"double"'], ["'", "'single'"]], show: function(o){ return o.d === 'join'; }}],
  run: function(s, o){
    if (o.d === 'split') return s.split(o.sep.trim() ? new RegExp('\\s*' + o.sep.trim().replace(/[|]/g, '\\|') + '\\s*') : /\s+/).map(function(x){ return x.trim().replace(/^["']|["']$/g, ''); }).filter(Boolean).join('\n');
    return lines(s).map(function(x){ return x.trim(); }).filter(Boolean).map(function(x){ return o.q + x + o.q; }).join(o.sep);
  }});

add({id: 'text-repeater', name: 'Repeat text', cat: 'text', ic: '🔂', aud: 'c', kw: 'repeat words copy many times duplicate',
  desc: 'Repeat a word or line as many times as you like, on one line or many.', type: 'text', sample: 'Hello! ',
  opts: [{k: 'n', t: 'int', l: 'Times', d: 10}, {k: 'nl', t: 'check', l: 'Each on a new line', d: false}],
  run: function(s, o){ var n = Math.min(10000, Math.max(0, parseInt(o.n) || 0)); return Array(n).fill(s).join(o.nl ? '\n' : ''); }});

add({id: 'remove-formatting', name: 'Clean up pasted text', cat: 'text', ic: '🧽', aud: 'csw', kw: 'plain text strip html tags smart quotes remove formatting invisible characters',
  desc: 'Strip HTML tags, curly quotes, hidden characters and odd spaces so text pastes cleanly anywhere.', type: 'text', sample: '<p>“Smart quotes” — and <b>bold</b>… non-breaking spaces​ and hidden marks.</p>',
  opts: [{k: 'h', t: 'check', l: 'Remove HTML tags', d: true}, {k: 'q', t: 'check', l: 'Straight quotes and dashes', d: true}, {k: 'z', t: 'check', l: 'Remove hidden characters', d: true}],
  run: function(s, o){
    var r = s;
    if (o.h) { r = r.replace(/<(br|\/p|\/div|\/li|\/h\d)\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''); r = r.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); }
    if (o.q) r = r.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...');
    if (o.z) r = r.replace(/[​-‍﻿­⁠]/g, '').replace(/[  -   　]/g, ' ');
    return r.replace(/\n{3,}/g, '\n\n').trim();
  }});

add({id: 'readability', name: 'Readability score', cat: 'text', ic: '📖', aud: 'csw', kw: 'flesch kincaid reading level grade score easy to read',
  desc: 'See how easy your writing is to read, with a reading grade level and the longest sentences to fix.', type: 'text', sample: SAMPLE, spell: true, rows: 9,
  stats: function(s, h){
    var w = words(s), S = sentences(s), sy = w.reduce(function(a, x){ return a + syll(x); }, 0);
    if (w.length < 10 || !S.length) return ['Write or paste at least a few sentences.'];
    var wps = w.length / S.length, spw = sy / w.length, fre = 206.835 - 1.015 * wps - 84.6 * spw, fk = 0.39 * wps + 11.8 * spw - 15.59;
    var label = fre >= 80 ? 'Very easy' : fre >= 70 ? 'Easy' : fre >= 60 ? 'Plain English' : fre >= 50 ? 'Fairly hard' : fre >= 30 ? 'Hard' : 'Very hard';
    var long = S.map(function(x){ return [x.trim(), words(x).length]; }).filter(function(x){ return x[1] > 25; }).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 3);
    var r = [['Reading ease', Math.round(fre) + ' · ' + label], ['Grade level', TB.h.n(Math.max(0, fk), 1)], ['Words per sentence', TB.h.n(wps, 1)], ['Syllables per word', TB.h.n(spw, 2)]];
    long.forEach(function(x){ r.push('Long sentence (' + x[1] + ' words): ' + x[0].slice(0, 140) + (x[0].length > 140 ? '…' : '')); });
    r.push('Scores use the Flesch formulas. 60 or more reads easily for most adults.');
    return r;
  }});

add({id: 'lorem-ipsum', name: 'Placeholder text', cat: 'text', ic: '📃', aud: 'cw', kw: 'lorem ipsum dummy filler text generator',
  desc: 'Make lorem ipsum filler text for designs and mockups: paragraphs, sentences or words.', type: 'gen', long: true,
  opts: [{k: 'n', t: 'int', l: 'How many', d: 3}, {k: 'u', t: 'seg', l: 'Of', d: 'p', ch: [['p', 'Paragraphs'], ['s', 'Sentences'], ['w', 'Words']]}, {k: 'l', t: 'check', l: 'Start with "Lorem ipsum…"', d: true}],
  run: function(o){
    var W = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
    var R = function(n){ return Math.floor(Math.random() * n); }, n = Math.min(500, Math.max(1, parseInt(o.n) || 1));
    function sent(){ var k = 6 + R(10), a = []; for (var i = 0; i < k; i++) a.push(W[R(W.length)]); if (k > 9) a[4] += ','; var s = a.join(' '); return s[0].toUpperCase() + s.slice(1) + '.'; }
    function para(){ var a = [], k = 4 + R(4); for (var i = 0; i < k; i++) a.push(sent()); return a.join(' '); }
    var out;
    if (o.u === 'w') { var a = []; for (var i = 0; i < n; i++) a.push(W[(o.l ? i : R(W.length)) % W.length]); out = a.join(' '); }
    else if (o.u === 's') { var b = []; for (i = 0; i < n; i++) b.push(sent()); out = b.join(' '); }
    else { var c = []; for (i = 0; i < n; i++) c.push(para()); out = c.join('\n\n'); }
    if (o.l && o.u !== 'w') out = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ' + out;
    return out;
  }});

add({id: 'text-to-speech', name: 'Read text aloud', cat: 'text', ic: '🔊', aud: 'csw', kw: 'text to speech tts voice read out loud listen proofread',
  desc: 'Hear any text read out loud with your device\'s voices. Great for proofreading and studying.', type: 'custom',
  mount: function(root, h, st){
    var o = st.get(); var ta = h.el('textarea', {class: 'ta', rows: 8, placeholder: 'Type or paste text to hear it', 'aria-label': 'Text to read'});
    ta.value = o.t || 'Hearing your writing out loud is the fastest way to catch mistakes. Tap Play to try it.';
    var sel = h.el('select', {'aria-label': 'Voice'}), rate = h.el('input', {type: 'range', min: .5, max: 2, step: .1, value: o.r || 1, 'aria-label': 'Speed'}), rv = h.el('output', {text: (o.r || 1) + '×'});
    if (!('speechSynthesis' in window)) { root.append(h.el('p', {class: 'err', text: 'This browser has no built-in voices. Try Safari or Chrome.'})); return; }
    function voices(){
      var v = speechSynthesis.getVoices().filter(function(x){ return !/Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Jester|Organ|Trinoids|Whisper|Zarvox|Superstar|Good News|Albert|Fred|Junior|Ralph|Kathy/.test(x.name); });
      v.sort(function(a, b){ var la = (navigator.language || 'en').slice(0, 2); return (b.lang.indexOf(la) === 0) - (a.lang.indexOf(la) === 0) || (/Premium|Enhanced|Natural/.test(b.name)) - (/Premium|Enhanced|Natural/.test(a.name)); });
      sel.replaceChildren(); v.forEach(function(x){ sel.appendChild(h.el('option', {value: x.name, text: x.name + ' (' + x.lang + ')', selected: x.name === o.v})); });
    }
    voices(); speechSynthesis.onvoiceschanged = voices;
    rate.addEventListener('input', function(){ rv.textContent = rate.value + '×'; });
    var play = h.el('button', {class: 'btn', type: 'button', text: '▶ Play', onclick: function(){
      speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(ta.value), vv = speechSynthesis.getVoices().find(function(x){ return x.name === sel.value; });
      if (vv) { u.voice = vv; u.lang = vv.lang; } u.rate = +rate.value; speechSynthesis.speak(u);
      st.set({t: ta.value.slice(0, 2000), r: +rate.value, v: sel.value});
    }});
    root.append(h.el('div', {class: 'box'}, ta, h.el('div', {class: 'row', style: 'margin-top:12px'}, h.el('div', {class: 'f'}, h.el('span', {class: 'lab', text: 'Voice'}), h.el('div', {class: 'inp'}, sel)), h.el('div', {class: 'f'}, h.el('span', {class: 'lab', text: 'Speed'}), h.el('div', {class: 'rng'}, rate, rv))),
      h.el('div', {class: 'btns'}, play, h.el('button', {class: 'btn g', type: 'button', text: '■ Stop', onclick: function(){ speechSynthesis.cancel(); }}))),
      h.el('p', {class: 'note', text: 'On iPhone, nicer voices can be added in Settings › Accessibility › Spoken Content › Voices.'}));
  }});

add({id: 'dictation', name: 'Speech to text', cat: 'text', ic: '🎙️', aud: 'csw', kw: 'dictate voice typing transcribe talk to type',
  desc: 'Talk and watch your words appear as text, then copy them anywhere.', type: 'custom',
  about: 'Speech is turned into text by your browser\'s own speech service (on some devices that service runs on the maker\'s servers, as when you dictate on the keyboard).',
  mount: function(root, h){
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var ta = h.el('textarea', {class: 'ta', rows: 9, placeholder: 'Your words will show up here', 'aria-label': 'Transcript'});
    if (!SR) { root.append(h.el('div', {class: 'box'}, h.el('p', {class: 'err', text: 'This browser can\'t turn speech into text. Try Safari on iPhone or Chrome on a computer. On a phone you can also tap the microphone on your keyboard.'}), ta)); return; }
    var rec, on = false, base = '';
    var btn = h.el('button', {class: 'btn', type: 'button', text: '🎙️ Start talking', onclick: function(){ on ? stop() : start(); }});
    function start(){
      rec = new SR(); rec.continuous = true; rec.interimResults = true; rec.lang = navigator.language || 'en-US';
      base = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
      rec.onresult = function(e){ var fin = '', tmp = ''; for (var i = 0; i < e.results.length; i++) { var t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else tmp += t; } ta.value = base + fin + tmp; };
      rec.onerror = function(e){ if (e.error === 'not-allowed') h.toast('Allow the microphone to use this'); stop(); };
      rec.onend = function(){ if (on) { base = ta.value.replace(/\s*$/, ' '); try { rec.start(); } catch(e){ stop(); } } };
      rec.start(); on = true; btn.textContent = '■ Stop'; 
    }
    function stop(){ on = false; try { rec.stop(); } catch(e){} btn.textContent = '🎙️ Start talking'; }
    root.append(h.el('div', {class: 'box'}, ta, h.el('div', {class: 'btns'}, btn, h.el('button', {class: 'btn g', type: 'button', text: 'Copy', onclick: function(){ h.copy(ta.value); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Clear', onclick: function(){ ta.value = ''; }}))));
  }});

add({id: 'morse-code', name: 'Morse code translator', cat: 'text', ic: '📡', aud: 'cs', kw: 'morse code translate decode encode dots dashes sos',
  desc: 'Turn text into Morse code and Morse code back into text, and play it as sound.', type: 'text', sample: 'SOS help',
  run: function(s){
    var M = {A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
      0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '"': '.-..-.', '@': '.--.-.'};
    if (/^[\s.\-\/·—_]+$/.test(s) && /[.\-]/.test(s)) { var B = {}; for (var k in M) B[M[k]] = k; return s.trim().replace(/[·]/g, '.').replace(/[—_]/g, '-').split(/\s*\/\s*|\s{3,}/).map(function(w){ return w.split(/\s+/).map(function(c){ return B[c] || '?'; }).join(''); }).join(' '); }
    TB._morse = s.toUpperCase().split(/\s+/).filter(Boolean).map(function(w){ return Array.from(w).map(function(c){ return M[c] || ''; }).filter(Boolean).join(' '); }).join(' / ');
    return TB._morse;
  }, outLabel: 'Result (paste dots and dashes to decode)', how: ['Type words to get Morse code, or paste dots and dashes to get words.', 'Letters are split by spaces and words by a slash.']});

add({id: 'nato-alphabet', name: 'Spell it out (NATO alphabet)', cat: 'text', ic: '🗣️', aud: 'w', kw: 'phonetic alphabet alpha bravo charlie spell name phone call',
  desc: 'Spell a name, code or email over the phone clearly: A as Alpha, B as Bravo, and so on.', type: 'text', sample: 'Boone 42B',
  run: function(s){
    var N = {A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu',
      0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', '@': 'At', '.': 'Dot', '-': 'Dash', '_': 'Underscore'};
    return Array.from(s.toUpperCase()).map(function(c){ return c === ' ' ? '(space)' : N[c] || c; }).join(' ').replace(/ \(space\) /g, '\n');
  }});

add({id: 'markdown-preview', name: 'Markdown preview', cat: 'text', ic: 'Ⓜ️', aud: 'cw', kw: 'markdown to html editor preview readme',
  desc: 'Write Markdown and see it formatted as you type, then copy the HTML.', type: 'custom',
  mount: function(root, h){
    var ta = h.el('textarea', {class: 'ta mono', rows: 10, 'aria-label': 'Markdown'}); ta.value = '# Hello\n\nThis is **bold**, this is *italic* and this is a [link](https://example.com).\n\n- One\n- Two\n\n> A quote';
    var pv = h.el('div', {class: 'box doc', style: 'margin:0'}), html = '';
    h.loadScript('/a/v/marked.js').then(function(){
      function run(){ html = window.marked.parse(ta.value, {gfm: true, breaks: false}); var d = new DOMParser().parseFromString(html, 'text/html'); d.querySelectorAll('script,iframe,object,embed,style').forEach(function(x){ x.remove(); }); d.querySelectorAll('*').forEach(function(x){ [].slice.call(x.attributes).forEach(function(a){ if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) x.removeAttribute(a.name); }); }); pv.innerHTML = d.body.innerHTML; }
      ta.addEventListener('input', h.debounce(run, 120)); run();
    }, function(e){ pv.textContent = e.message; });
    root.append(h.el('div', {class: 'box'}, ta), h.el('div', {class: 'lab', style: 'margin:14px 0 6px', text: 'Preview'}), pv, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy HTML', onclick: function(){ h.copy(html); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Copy Markdown', onclick: function(){ h.copy(ta.value); }})));
  }});
})();
