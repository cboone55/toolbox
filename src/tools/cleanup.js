/* Cleanup tools: find old X posts worth deleting.
   It reads the person's own data download in the browser. Nothing is uploaded, and nothing is
   deleted for them: X doesn't let other sites do that safely, so the tool ends in a
   tap-by-tap list for the person to work through in the official app. */
(function(){
var add = TB.add.bind(TB);

/* ---------- a small ZIP reader (stored + deflate, ZIP64), so a whole archive can be dropped in.
   Only the central directory and the entries we need are read, so a multi-gigabyte archive full of
   photos costs a few megabytes of memory. Inflating uses the browser's own DecompressionStream. */
function u16(d, o){ return d.getUint16(o, true); }
function u32(d, o){ return d.getUint32(o, true); }
function u64(d, o){ return d.getUint32(o, true) + d.getUint32(o + 4, true) * 4294967296; }
function slice(f, a, b){ return f.slice(a, b).arrayBuffer().then(function(b){ return new DataView(b); }); }
function zipOpen(file){
  var n = file.size, tail = Math.min(n, 65557);
  return slice(file, n - tail, n).then(function(d){
    var p = -1; for (var i = d.byteLength - 22; i >= 0; i--) if (u32(d, i) === 0x06054b50) { p = i; break; }
    if (p < 0) throw new Error('This file is not a ZIP archive.');
    var cnt = u16(d, p + 10), cdSize = u32(d, p + 12), cdOff = u32(d, p + 16);
    var need64 = cnt === 0xFFFF || cdSize === 0xFFFFFFFF || cdOff === 0xFFFFFFFF;
    var loc = p - 20;
    if (need64 && loc >= 0 && u32(d, loc) === 0x07064b50) {
      return slice(file, u64(d, loc + 8), u64(d, loc + 8) + 56).then(function(e){
        if (u32(e, 0) !== 0x06064b50) throw new Error('This ZIP archive looks damaged.');
        return [u64(e, 32), u64(e, 40), u64(e, 48)];
      });
    }
    return [cnt, cdSize, cdOff];
  }).then(function(c){
    return slice(file, c[2], c[2] + c[1]).then(function(d){
      var out = [], o = 0, td = new TextDecoder();
      while (o + 46 <= d.byteLength && u32(d, o) === 0x02014b50) {
        var m = u16(d, o + 10), cs = u32(d, o + 20), us = u32(d, o + 24), nl = u16(d, o + 28), el = u16(d, o + 30), cl = u16(d, o + 32), off = u32(d, o + 42);
        var name = td.decode(new Uint8Array(d.buffer, d.byteOffset + o + 46, nl));
        var x = o + 46 + nl, xe = x + el;
        while (x + 4 <= xe) {
          var id = u16(d, x), sz = u16(d, x + 2), q = x + 4;
          if (id === 1) { if (us === 0xFFFFFFFF) { us = u64(d, q); q += 8; } if (cs === 0xFFFFFFFF) { cs = u64(d, q); q += 8; } if (off === 0xFFFFFFFF) { off = u64(d, q); } }
          x += 4 + sz;
        }
        out.push({name: name, m: m, cs: cs, us: us, off: off});
        o += 46 + nl + el + cl;
      }
      return out;
    });
  });
}
function zipRead(file, e){
  return slice(file, e.off, e.off + 30).then(function(h){
    var start = e.off + 30 + u16(h, 26) + u16(h, 28), blob = file.slice(start, start + e.cs);
    if (e.m === 0) return blob.text();
    if (e.m !== 8) throw new Error('This archive uses a kind of compression the tool can\'t open. Unzip it and pick the file inside.');
    if (typeof DecompressionStream === 'undefined') throw new Error('Your browser can\'t open ZIP files. Unzip the archive and pick the file inside instead.');
    return new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  });
}
/* Read the matching files out of whatever was picked: ZIPs, loose .js/.json files, or both. */
function gather(files, want){
  var found = [];
  return files.reduce(function(p, f){
    return p.then(function(){
      if (/\.zip$/i.test(f.name) || f.type === 'application/zip') {
        return zipOpen(f).then(function(es){
          var hits = es.filter(function(e){ return want(e.name); });
          return hits.reduce(function(q, e){ return q.then(function(){ return zipRead(f, e).then(function(t){ found.push({name: e.name, text: t}); }); }); }, Promise.resolve());
        });
      }
      return f.text().then(function(t){ found.push({name: f.name, text: t}); });
    });
  }, Promise.resolve()).then(function(){ return found; });
}
TB.zip = {open: zipOpen, read: zipRead, gather: gather};

function jsonOf(t){ var i = t.indexOf('['), j = t.indexOf('{'); var k = i < 0 ? j : j < 0 ? i : Math.min(i, j); return JSON.parse(t.slice(k)); }
function b64(s){ return atob(s).split('|'); }
function words(list){ return new RegExp('\\b(' + list.map(function(w){ return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\b', 'gi'); }
var MON = {Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11};
function xDate(s){ var m = /\w{3} (\w{3}) (\d+) (\d+):(\d+):(\d+) ([+-]\d{4}) (\d{4})/.exec(s || ''); if (!m) { var t = Date.parse(s); return isNaN(t) ? 0 : t; }
  var z = +m[6], off = (Math.floor(Math.abs(z) / 100) * 60 + Math.abs(z) % 100) * (z < 0 ? -1 : 1);
  return Date.UTC(+m[7], MON[m[1]], +m[2], +m[3], +m[4], +m[5]) - off * 60000; }
function day(t){ return new Date(t).toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'}); }
function clock(t){ return new Date(t).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'}); }
function unent(s){ return String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'); }
function idSet(key){
  var k = 'tb.' + key, s; try { s = new Set(JSON.parse(localStorage.getItem(k)) || []); } catch(e){ s = new Set(); }
  return {has: function(i){ return s.has(i); }, flip: function(i){ if (s.has(i)) s.delete(i); else s.add(i); try { localStorage.setItem(k, JSON.stringify(Array.from(s).slice(-20000))); } catch(e){} return s.has(i); }, size: function(){ return s.size; }};
}
function csvCell(v){ v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function picker(h, opts, onFiles){
  var inp = h.el('input', {type: 'file', class: 'vh', id: opts.id, multiple: true, accept: opts.accept});
  var lab = h.el('label', {class: 'pick', for: opts.id}, h.el('div', {class: 'plus', 'aria-hidden': 'true', text: '+'}), h.el('b', {text: opts.title}), h.el('span', {text: opts.sub}));
  inp.addEventListener('change', function(){ if (inp.files.length) onFiles(Array.from(inp.files)); inp.value = ''; });
  ['dragenter', 'dragover'].forEach(function(t){ lab.addEventListener(t, function(e){ e.preventDefault(); lab.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function(t){ lab.addEventListener(t, function(e){ e.preventDefault(); lab.classList.remove('over'); }); });
  lab.addEventListener('drop', function(e){ var f = Array.from(e.dataTransfer.files || []); if (f.length) onFiles(f); });
  return [inp, lab];
}
function chip(h, label, on, fn){ var b = h.el('button', {class: 'chip', type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: fn}); b.textContent = label; return b; }

/* ---------- X: what each kind of risky post looks like ---------- */
var RX = {}; function lazy(k, f){ return function(){ return RX[k] || (RX[k] = f()); }; }
var HURT_ = lazy('h', function(){ return words(b64('bmlnZ2VyfG5pZ2dhfGZhZ2dvdHxmYWd8cmV0YXJkfHJldGFyZGVkfHRyYW5ueXxjaGlua3xzcGljfGtpa2V8d2V0YmFja3xkeWtlfGdvb2t8YmVhbmVyfHRvd2VsaGVhZHxyYWdoZWFkfGNvb258cGFraXxjdW50')); });
var SWEAR_ = lazy('s', function(){ return new RegExp('\\b(' + b64('ZnVja3xmdWNraW5nfGZ1Y2tlZHxmdWNrZXJ8bW90aGVyZnVja2VyfHNoaXR8c2hpdHR5fGJ1bGxzaGl0fGJpdGNofGJpdGNoZXN8YXNzaG9sZXxkaWNrfGRpY2toZWFkfHB1c3N5fGJhc3RhcmR8ZGFtbnxnb2RkYW1ufHd0ZnxzdGZ1fGFmfHBpc3N8cGlzc2VkfGNyYXB8d2hvcmV8c2x1dHxjb2NrfGRvdWNoZXx0d2F0').join('|') + ')\\b', 'gi'); });
var INSULT = words(['idiot', 'idiots', 'stupid', 'moron', 'morons', 'loser', 'losers', 'dumb', 'dumbass', 'pathetic', 'trash', 'garbage', 'clown', 'shut up', 'hate you', 'i hate', 'kill yourself', 'kys', 'go die', 'ugly', 'disgusting', 'worthless', 'fight me', 'cry about it', 'ratio', 'cope', 'get a life', 'nobody asked', 'you suck', 'sucks']);
var PARTY = words(['drunk', 'wasted', 'hammered', 'hungover', 'hangover', 'blackout', 'blacked out', 'shots', 'tequila', 'vodka', 'beer pong', 'keg', 'weed', 'stoned', 'blazed', 'high af', '420', 'edibles', 'pills', 'molly', 'coke', 'vape', 'smoking']);
var WORK = words(['my boss', 'hate my job', 'hate work', 'quit my job', 'got fired', 'called in sick', 'call in sick', 'calling in sick', 'skipping class', 'skip class', 'skipped class', 'my manager', 'my teacher', 'cheated on', 'cheat on the test', 'payday', 'clocked out', 'coworker', 'coworkers', 'this job']);
var TOPICS = words(['politics', 'political', 'democrat', 'democrats', 'republican', 'republicans', 'liberal', 'liberals', 'conservative', 'conservatives', 'leftist', 'right wing', 'left wing', 'election', 'vote for', 'president', 'congress', 'senate', 'abortion', 'gun control', 'immigration', 'immigrants', 'protest', 'religion', 'atheist', 'church', 'god hates', 'woke', 'maga', 'antifa']);
var DEAD = /\b(vine\.co|plus\.google\.com|periscope\.tv|pscp\.tv|twitpic\.com|yfrog\.com|formspring\.me|path\.com|klout\.com|tumblr\.co\/|instagr\.am|myspace\.com|picplz\.com|lockerz\.com)\b/gi;
var PHONE = /(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g, EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g,
  ADDR = /\b\d{2,6}\s+(?:[A-Z][a-z]+\s){1,3}(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Dr|Drive|Ln|Lane|Ct|Court|Way|Pl|Place)\b\.?/g,
  PINFO = words(['my address', 'my number', 'text me at', 'call me at', 'my phone number', 'my birthday is', 'i live at', 'i live on', 'my school is', 'my license', 'my ssn', 'social security']);
function caps(t){ var l = t.replace(/https?:\/\/\S+|@\w+|#\w+/g, '').replace(/[^A-Za-z]/g, ''); return l.length >= 18 && l.replace(/[^A-Z]/g, '').length / l.length > 0.75; }
var XCATS = [
  ['hurt', 'Hurtful words', '🚫', 6, function(t){ return t.match(HURT_()); }, 'Hurtful'],
  ['personal', 'Personal info', '🔐', 5, function(t){ var m = [].concat(t.match(PHONE) || [], t.match(EMAIL) || [], t.match(ADDR) || [], t.match(PINFO) || []); return m.length ? m : null; }, 'Personal'],
  ['heated', 'Insults and shouting', '🔥', 4, function(t, p){ var m = t.match(INSULT) || []; if (caps(t)) m = m.concat(['ALL CAPS']); if (/!{3,}|\?{3,}/.test(t) && p.rep) m = m.concat(['!!!']); return m.length ? m : null; }, 'Insults'],
  ['swear', 'Swearing', '🤬', 3, function(t){ return t.match(SWEAR_()); }, 'Swearing'],
  ['party', 'Drinking and drugs', '🍺', 3, function(t){ return t.match(PARTY); }, 'Party'],
  ['work', 'Work or school rants', '💼', 3, function(t){ return t.match(WORK); }, 'Work rants'],
  ['topics', 'Hot-button topics', '🗳️', 2, function(t){ return t.match(TOPICS); }, 'Hot topics'],
  ['late', 'Posted between 1 and 5 AM', '🌙', 1, function(t, p){ var hr = new Date(p.t).getHours(); return hr >= 1 && hr < 5 ? [] : null; }, '1–5 AM'],
  ['dead', 'Links to sites that closed', '🔗', 1, function(t, p){ var m = (t + ' ' + p.urls.join(' ')).match(DEAD); return m; }, 'Dead links'],
  ['quiet', 'No likes or reposts', '🫥', 0.5, function(t, p){ return !p.rt && p.likes === 0 && p.rts === 0 ? [] : null; }, 'No likes'],
  ['rt', 'Reposts of others', '🔁', 0.5, function(t, p){ return p.rt ? [] : null; }, 'Reposts']];
TB.xcats = XCATS;
function xScan(p, mine){
  var t = p.text, hits = [], terms = [];
  XCATS.forEach(function(c){ var m = c[4](t, p); if (m) { hits.push(c[0]); terms = terms.concat(m.filter(function(x){ return x && x !== 'ALL CAPS' && x !== '!!!'; })); } });
  if (mine) { var m = t.match(mine); if (m) { hits.push('mine'); terms = terms.concat(m); } }
  var w = 0; hits.forEach(function(k){ var c = XCATS.find(function(c){ return c[0] === k; }); w = Math.max(w, c ? c[3] : 4); });
  p.hits = hits; p.terms = terms; p.sev = w + hits.length * 0.2;
  return p;
}
TB.xScan = xScan;
function xPost(o){
  var tw = o.tweet || o, ent = tw.entities || {}, text = unent(tw.full_text || tw.text || '');
  return {id: tw.id_str || String(tw.id || ''), text: text, t: xDate(tw.created_at), likes: +tw.favorite_count || 0, rts: +tw.retweet_count || 0,
    rt: /^RT @\w+:/.test(text), rep: !!tw.in_reply_to_status_id_str || !!tw.in_reply_to_screen_name,
    urls: (ent.urls || []).map(function(u){ return u.expanded_url || u.url || ''; })};
}
TB.xPost = xPost;
var XSAMPLE = [
  ['Mon Jun 02 02:41:10 +0000 2014', 'cant believe i have to work tomorrow. my boss is the worst, calling in sick lol', 0, 0],
  ['Sat Jul 12 23:15:00 +0000 2014', 'text me at 555-201-7788 if ur coming tonight', 1, 0],
  ['Fri Oct 03 05:20:00 +0000 2014', 'SO DRUNK RIGHT NOW WHO IS STILL OUT', 2, 0],
  ['Tue Mar 17 18:02:00 +0000 2015', 'check out my new vine https://vine.co/v/abc123', 3, 1],
  ['Wed Nov 09 16:44:00 +0000 2016', 'anyone who votes for the other side is an idiot. dont @ me', 4, 2],
  ['Thu Feb 08 13:10:00 +0000 2018', 'Just finished my first half marathon! So proud of this one 🏃', 58, 4],
  ['Sun Aug 19 20:30:00 +0000 2018', 'RT @someone: this is the best thread you will read today', 0, 0],
  ['Mon Jan 06 15:00:00 +0000 2020', 'you are honestly so stupid, shut up', 0, 0],
  ['Tue Apr 13 09:30:00 +0000 2021', 'Starting a new job today. Nervous and excited!', 40, 1],
  ['Wed Sep 01 12:12:00 +0000 2021', 'testing testing', 0, 0],
  ['Fri May 05 22:05:00 +0000 2023', 'Made pancakes for the whole family this morning 🥞', 12, 0],
  ['Sat Dec 02 17:45:00 +0000 2023', 'Booked our trip! Leaving from 1420 Maple Street at 6 am, house will be empty all week', 3, 0]];
function xSample(){ return XSAMPLE.map(function(r, i){ return {tweet: {id_str: String(1000000000000000000 + i * 7919), created_at: r[0], full_text: r[1], favorite_count: String(r[2]), retweet_count: String(r[3]), entities: {urls: []}}}; }); }

add({id: 'x-post-cleanup', name: 'Old X post finder', title: 'Find old X (Twitter) posts to delete', cat: 'social', ic: '🧹', aud: 'cw',
  kw: 'twitter old tweets delete cleanup scrub find bad tweets embarrassing posts archive x posts review job hunt',
  desc: 'Drop in your X data archive and see the old posts worth deleting: swearing, insults, personal info, party posts and more. Nothing is uploaded.',
  how: ['On X, open Settings, then Your account, then Download an archive of your data. X emails you when it\'s ready (it can take a day or more).', 'Pick the ZIP file here. The tool reads only your posts, on your device.', 'Tap a group to see those posts, open each one on X and delete it there. Tick Done as you go.'],
  type: 'custom',
  mount: function(root, h, st){
    var o = st.get(), posts = [], handle = '', cat = 'all', age = o.age || 0, hideDone = o.hd !== false, shown = 60;
    var done = idSet('xclean.done');
    var status = h.el('p', {class: 'status hide', 'aria-live': 'polite'});
    var pk = picker(h, {id: 'xarch', accept: '.zip,.js,.json,application/zip', title: 'Pick your X archive', sub: 'The ZIP from X, or tweets.js from inside it. Stays on your device.'}, load);
    var sample = h.el('button', {class: 'btn g', type: 'button', text: 'Try it with a made-up archive', onclick: function(){ use(xSample(), ''); }});
    var intro = h.el('div', {}, pk, h.el('div', {class: 'btns'}, sample));
    var res = h.el('div', {class: 'hide'}), chips = h.el('div', {class: 'chips', role: 'group', 'aria-label': 'Kinds of posts'}), list = h.el('div', {class: 'list'}), sum = h.el('p', {class: 'lead', style: 'margin:6px 0 4px'}), more = h.el('button', {class: 'btn g hide', type: 'button', text: 'Show more', onclick: function(){ shown += 60; draw(); }});
    var ageSel = h.el('select', {'aria-label': 'How old'}, [[0, 'Any age'], [1, 'Over 1 year old'], [3, 'Over 3 years old'], [5, 'Over 5 years old'], [10, 'Over 10 years old']].map(function(a){ return h.el('option', {value: a[0], text: a[1], selected: +a[0] === +age}); }));
    ageSel.onchange = function(){ age = +ageSel.value; o.age = age; st.set(o); shown = 60; draw(); };
    var hd = h.el('input', {type: 'checkbox', checked: hideDone}); hd.onchange = function(){ hideDone = hd.checked; o.hd = hideDone; st.set(o); draw(); };
    var mineIn = h.el('input', {type: 'text', placeholder: 'Also look for… (words, comma between)', 'aria-label': 'Your own words to look for', value: o.mine || ''});
    mineIn.addEventListener('input', h.debounce(function(){ o.mine = mineIn.value; st.set(o); rescan(); draw(); }, 300));
    function mineRe(){ var w = (mineIn.value || '').split(',').map(function(s){ return s.trim(); }).filter(Boolean); return w.length ? words(w) : null; }
    var exp = h.el('button', {class: 'btn g', type: 'button', text: 'Save the list (CSV)', onclick: function(){
      var rows = [['date', 'link', 'why', 'likes', 'post']].concat(view().map(function(p){ return [new Date(p.t).toISOString().slice(0, 10), link(p), why(p).join('; '), p.likes, p.text]; }));
      h.download(new Blob([rows.map(function(r){ return r.map(csvCell).join(','); }).join('\n')], {type: 'text/csv'}), 'x-posts-to-review.csv'); h.toast('Saved to your downloads'); }});
    var again = h.el('button', {class: 'btn g', type: 'button', text: 'Pick another archive', onclick: function(){ res.classList.add('hide'); intro.classList.remove('hide'); }});
    res.append(sum, chips, h.el('div', {class: 'row', style: 'margin:6px 0 10px'}, h.el('div', {class: 'f'}, h.el('div', {class: 'inp'}, ageSel)), h.el('label', {class: 'f', style: 'flex-direction:row;align-items:center;gap:8px;min-height:44px'}, hd, 'Hide posts marked done')),
      h.el('div', {class: 'f w', style: 'margin-bottom:12px'}, h.el('div', {class: 'inp'}, mineIn)), list, more, h.el('div', {class: 'btns'}, exp, again),
      h.el('p', {class: 'note', text: 'Open a post, tap ••• and Delete on X. This tool can\'t delete for you: X only allows that from your own account. It looks for words and patterns, so read each post before you decide. Not made by or connected to X Corp.'}));
    root.append(h.el('div', {class: 'box'}, intro, status, res));

    function say(t, err){ status.textContent = t || ''; status.className = 'status' + (t ? '' : ' hide') + (err ? ' err' : ''); }
    function load(files){
      say('Reading your archive…');
      gather(files, function(n){ return /(^|\/)(data\/)?(tweets?(-part\d+)?|account)\.js$/i.test(n); }).then(function(fs){
        var all = [], h2 = '';
        fs.forEach(function(f){
          var j; try { j = jsonOf(f.text); } catch(e){ return; }
          if (/account\.js$/i.test(f.name)) { try { h2 = j[0].account.username || ''; } catch(e){} return; }
          if (Array.isArray(j)) all = all.concat(j);
        });
        if (!all.length) { say(files.length && /\.zip$/i.test(files[0].name) ? 'No posts found in this ZIP. If X split your archive into parts, pick the part that has data/tweets.js.' : 'No posts found. Pick the ZIP from X, or the tweets.js file inside its data folder.', true); return; }
        use(all, h2);
      }).catch(function(e){ say(e.message || 'Could not read that file.', true); });
    }
    function use(raw, hn){
      handle = hn; var seen = {};
      posts = raw.map(xPost).filter(function(p){ if (!p.id || seen[p.id]) return false; seen[p.id] = 1; return true; });
      rescan(); say(''); intro.classList.add('hide'); res.classList.remove('hide'); cat = 'all'; shown = 60; draw();
    }
    function rescan(){ var m = mineRe(); posts.forEach(function(p){ xScan(p, m); }); }
    function link(p){ return 'https://x.com/' + (handle || 'i/web') + '/status/' + p.id; }
    function why(p){ return p.hits.map(function(k){ var c = XCATS.find(function(c){ return c[0] === k; }); return c ? c[1] : 'Your words'; }); }
    function base(){ var cut = age ? Date.now() - age * 365.25 * 864e5 : Infinity; return posts.filter(function(p){ return p.t <= cut && !(hideDone && done.has(p.id)); }); }
    function view(){ return base().filter(function(p){ return cat === 'all' ? p.hits.some(function(k){ return k !== 'quiet' && k !== 'rt'; }) : p.hits.indexOf(cat) >= 0; }).sort(function(a, b){ return b.sev - a.sev || b.t - a.t; }); }
    function draw(){
      var b = base(), flagged = b.filter(function(p){ return p.hits.some(function(k){ return k !== 'quiet' && k !== 'rt'; }); }).length;
      sum.textContent = posts.length.toLocaleString() + ' posts read' + (handle ? ' for @' + handle : '') + '. ' + flagged.toLocaleString() + ' worth a look.';
      var cats = [['all', 'All flagged', '⚠️']].concat(XCATS.map(function(c){ return [c[0], c[5], c[2]]; }));
      if (mineRe()) cats.push(['mine', 'Your words', '🔎']);
      chips.replaceChildren.apply(chips, cats.map(function(c){
        var n = c[0] === 'all' ? flagged : b.filter(function(p){ return p.hits.indexOf(c[0]) >= 0; }).length;
        if (!n && c[0] !== 'all' && cat !== c[0]) return null;
        return chip(h, c[2] + ' ' + c[1] + ' ' + n.toLocaleString(), cat === c[0], function(){ cat = c[0]; shown = 60; draw(); });
      }).filter(Boolean));
      var v = view();
      list.replaceChildren.apply(list, v.length ? v.slice(0, shown).map(card) : [h.el('p', {class: 'note', text: 'Nothing here. Nice.'})]);
      more.classList.toggle('hide', v.length <= shown);
    }
    function marked(p){
      var box = h.el('p', {style: 'margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere'});
      var terms = p.terms.filter(function(t){ return t && t.length > 1; });
      if (!terms.length) { box.textContent = p.text; return box; }
      var re = new RegExp('(' + terms.map(function(w){ return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
      p.text.split(re).forEach(function(s, i){ box.append(i % 2 ? h.el('mark', {text: s}) : s); });
      return box;
    }
    function card(p){
      var d = done.has(p.id), tick = h.el('button', {class: 'btn g', type: 'button', 'aria-pressed': d ? 'true' : 'false', text: d ? '✓ Done' : 'Mark done'});
      var c = h.el('div', {class: 'box', style: 'margin:0' + (d ? ';opacity:.55' : '')},
        h.el('div', {style: 'font-size:14px;color:var(--dim)', text: day(p.t) + ' · ' + clock(p.t) + ' · ♥ ' + p.likes + ' · ↻ ' + p.rts + (p.rep ? ' · reply' : '')}),
        marked(p), h.el('div', {style: 'font-size:13.5px;font-weight:600;color:var(--acc2)', text: why(p).join(' · ')}),
        h.el('div', {class: 'btns', style: 'margin-top:8px'}, h.el('a', {class: 'btn', href: link(p), target: '_blank', rel: 'noopener', text: 'Open on X'}), tick));
      tick.onclick = function(){ var on = done.flip(p.id); tick.setAttribute('aria-pressed', on ? 'true' : 'false'); tick.textContent = on ? '✓ Done' : 'Mark done'; c.style.opacity = on ? '.55' : ''; };
      return c;
    }
  }});

})();
