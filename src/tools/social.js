/* Social media and creator tools */
(function(){
var add = TB.add.bind(TB);
function cp(s){ return Array.from(s); }
/* Unicode letter styles. Built from code point offsets so nothing is hand-typed wrong. */
function mk(up, lo, dg, ex){
  return function(s){ return cp(s).map(function(c){ var k = c.codePointAt(0);
    if (ex && ex[c]) return ex[c];
    if (k >= 65 && k <= 90 && up) return String.fromCodePoint(up + k - 65);
    if (k >= 97 && k <= 122 && lo) return String.fromCodePoint(lo + k - 97);
    if (k >= 48 && k <= 57 && dg) return String.fromCodePoint(dg + k - 48);
    return c; }).join(''); };
}
var STY = [
  ['Bold', mk(0x1D400, 0x1D41A, 0x1D7CE)], ['Italic', mk(0x1D434, 0x1D44E, 0, {h: 'ℎ'})], ['Bold italic', mk(0x1D468, 0x1D482)],
  ['Sans bold', mk(0x1D5D4, 0x1D5EE, 0x1D7EC)], ['Sans italic', mk(0x1D608, 0x1D622)], ['Sans', mk(0x1D5A0, 0x1D5BA, 0x1D7E2)],
  ['Script', mk(0x1D49C, 0x1D4B6, 0, {B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ'})], ['Bold script', mk(0x1D4D0, 0x1D4EA)],
  ['Gothic', mk(0x1D504, 0x1D51E, 0, {C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ'})], ['Bold gothic', mk(0x1D56C, 0x1D586)],
  ['Outline', mk(0x1D538, 0x1D552, 0x1D7D8, {C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ'})], ['Typewriter', mk(0x1D670, 0x1D68A, 0x1D7F6)],
  ['Circled', mk(0x24B6, 0x24D0, 0, {0: '⓪', 1: '①', 2: '②', 3: '③', 4: '④', 5: '⑤', 6: '⑥', 7: '⑦', 8: '⑧', 9: '⑨'})], ['Squared', function(s){ return mk(0x1F130, 0x1F130)(s); }],
  ['Wide', function(s){ return cp(s).map(function(c){ var k = c.codePointAt(0); return k > 32 && k < 127 ? String.fromCodePoint(k + 0xFEE0) : c === ' ' ? '　' : c; }).join(''); }],
  ['Small caps', function(s){ var M = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'; return cp(s).map(function(c){ var i = c.toLowerCase().charCodeAt(0) - 97; return i >= 0 && i < 26 && c.length === 1 ? M[i] : c; }).join(''); }],
  ['Upside down', function(s){ var F = {a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '.': '˙', ',': "'", '?': '¿', '!': '¡', "'": ',', '(': ')', ')': '(', '1': 'Ɩ', '3': 'Ɛ', '4': 'ㄣ', '6': '9', '7': 'ㄥ', '9': '6'}; return cp(s.toLowerCase()).reverse().map(function(c){ return F[c] || c; }).join(''); }],
  ['Strikethrough', function(s){ return cp(s).map(function(c){ return c === ' ' ? c : c + '̶'; }).join(''); }],
  ['Underline', function(s){ return cp(s).map(function(c){ return c + '̲'; }).join(''); }],
  ['Sparkles', function(s){ return '✦ ' + s + ' ✦'; }], ['Bubbles', function(s){ return '･ﾟ✧ ' + s + ' ✧ﾟ･'; }]];
TB.fancy = STY;

add({id: 'fancy-text', name: 'Fancy text for bios', cat: 'social', ic: '𝓐', aud: 'c', kw: 'fonts bold italic cursive instagram bio font generator copy paste unicode tiktok',
  desc: 'Type once and get your words in bold, italic, script, gothic and more. Tap one to copy it into a bio or caption.', type: 'custom',
  how: ['Type your words.', 'Tap a style to copy it, then paste it into Instagram, TikTok, X or anywhere.'], about: 'These are special Unicode letters, so screen readers may read them oddly. Use them for a name or a few words, not whole captions.',
  mount: function(root, h, st){
    var inp = h.el('input', {type: 'text', placeholder: 'Type something', 'aria-label': 'Your text', value: st.get().t || 'Your name here'});
    var list = h.el('div', {class: 'list'});
    function run(){ list.replaceChildren(); var v = inp.value || 'Your name here'; STY.forEach(function(x){ var t = x[1](v); list.appendChild(h.el('button', {type: 'button', class: 'li', style: 'width:100%;border:0;text-align:left;cursor:pointer;font-size:19px', onclick: function(){ h.copy(t, x[0] + ' copied'); }}, h.el('span', {class: 't', text: t}), h.el('small', {style: 'color:var(--dim);font-size:13px;flex:none', text: x[0]}))); }); st.set({t: inp.value}); }
    inp.addEventListener('input', h.debounce(run, 60));
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'inp'}, inp)), list); run();
  }});

var LIM = [['X post', 280, 'x'], ['X (Premium)', 25000, 'x'], ['Instagram caption', 2200], ['Instagram bio', 150], ['TikTok caption', 4000], ['TikTok bio', 80], ['YouTube title', 100], ['YouTube description', 5000], ['Threads post', 500], ['Bluesky post', 300, 'g'], ['LinkedIn post', 3000], ['Facebook post', 63206], ['Pinterest title', 100], ['Pinterest description', 500], ['Google title', 60], ['Google description', 160], ['Text message', 160]];
TB.LIM = LIM;
add({id: 'caption-checker', name: 'Caption length checker', cat: 'social', ic: '📏', aud: 'cw', kw: 'character limit twitter instagram tiktok youtube title description length count',
  desc: 'Paste a caption and see at a glance if it fits on X, Instagram, TikTok, YouTube, Threads, Bluesky and more.', type: 'custom',
  mount: function(root, h){
    var ta = h.el('textarea', {class: 'ta', rows: 7, placeholder: 'Paste your caption', 'aria-label': 'Caption', spellcheck: 'true'}), out = h.el('div', {class: 'list'});
    function xlen(s){ // X counts links as 23 and most emoji/CJK as 2
      s = s.replace(/https?:\/\/\S+/g, 'x'.repeat(23)); var n = 0; Array.from(s).forEach(function(c){ var k = c.codePointAt(0); n += (k <= 0x10FF || (k >= 0x2000 && k <= 0x200D) || (k >= 0x2010 && k <= 0x201F) || (k >= 0x2032 && k <= 0x2037)) ? 1 : 2; }); return n; }
    function run(){
      var s = ta.value, g = Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(s)).length : Array.from(s).length;
      out.replaceChildren(); LIM.forEach(function(l){
        var n = l[2] === 'x' ? xlen(s) : l[2] === 'g' ? g : s.length, ok = n <= l[1], left = l[1] - n;
        var bar = h.el('div', {class: 'bar', style: 'margin:6px 0 0'}, h.el('i', {style: 'width:' + Math.min(100, n / l[1] * 100) + '%;background:' + (ok ? 'var(--ok)' : 'var(--bad)')}));
        out.appendChild(h.el('div', {class: 'li', style: 'display:block'}, h.el('div', {style: 'display:flex;justify-content:space-between;gap:10px'}, h.el('b', {text: l[0]}), h.el('span', {class: ok ? 'okc' : 'err', text: ok ? left.toLocaleString() + ' left' : (-left).toLocaleString() + ' too many'})), bar));
      });
    }
    ta.addEventListener('input', h.debounce(run, 80));
    root.append(h.el('div', {class: 'box'}, ta), out, h.el('p', {class: 'note', text: 'X counts each link as 23 characters and most emoji as 2, and this checker does the same. Limits were checked in December 2026 and can change.'})); run();
  }});

add({id: 'hashtag-maker', name: 'Hashtag maker', cat: 'social', ic: '#️⃣', aud: 'c', kw: 'hashtags generator format camel case instagram tiktok tags',
  desc: 'Turn words and phrases into tidy hashtags in one tap, with repeats removed and a count for each app\'s limit.', type: 'text', sample: 'travel tips, beach day, summer vibes, travel tips, cheap flights', ph: 'Words or phrases, separated by commas or new lines',
  opts: [{k: 's', t: 'seg', l: 'Style', d: 'camel', ch: [['camel', '#BeachDay'], ['lower', '#beachday'], ['under', '#beach_day']]}, {k: 'j', t: 'seg', l: 'Separate with', d: ' ', ch: [[' ', 'Spaces'], ['\n', 'New lines']]}],
  run: function(s, o){
    var seen = new Set(), tags = [];
    s.split(/[,\n;]+|#/).forEach(function(p){
      var w = p.trim().replace(/[^\p{L}\p{N}\s_]/gu, '').split(/\s+/).filter(Boolean); if (!w.length) return;
      var t = o.s === 'camel' ? w.map(function(x){ return x[0].toUpperCase() + x.slice(1); }).join('') : o.s === 'under' ? w.join('_').toLowerCase() : w.join('').toLowerCase();
      if (!seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); tags.push('#' + t); }
    });
    return {text: tags.join(o.j), stats: [['Hashtags', String(tags.length)], 'Instagram allows up to 30 hashtags; most creators use 3 to 5 that fit the post.']};
  }});

add({id: 'thread-splitter', name: 'Thread splitter', cat: 'social', ic: '🧵', aud: 'c', kw: 'twitter thread maker split long text tweets posts numbered threads bluesky',
  desc: 'Paste a long post and split it into numbered posts that each fit X, Threads or Bluesky, breaking at sentences.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'lim', d: 280}, {k: 'num', d: true}], st.get());
    var ta = h.el('textarea', {class: 'ta', rows: 8, placeholder: 'Paste your long post', 'aria-label': 'Long post', spellcheck: 'true'}), out = h.el('div', {class: 'list'});
    ta.value = 'Five things I learned starting a channel. First, post on a schedule people can count on, even if it is only once a week. Second, the first three seconds decide everything, so open with the payoff. Third, reply to comments in the first hour. Fourth, reuse your best clips across every app. Fifth, keep going: most channels quit right before they grow.';
    function split(s, lim, num){
      var parts = [], sents = s.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [], cur = '';
      var room = lim - (num ? 8 : 0);
      sents.forEach(function(x){
        x = x.trim(); if (!x) return;
        if ((cur + ' ' + x).trim().length <= room) { cur = (cur + ' ' + x).trim(); return; }
        if (cur) parts.push(cur); cur = '';
        while (x.length > room) { var cut = x.lastIndexOf(' ', room); if (cut < room * .5) cut = room; parts.push(x.slice(0, cut).trim()); x = x.slice(cut).trim(); }
        cur = x;
      });
      if (cur) parts.push(cur);
      return num ? parts.map(function(p, i){ return p + ' ' + (i + 1) + '/' + parts.length; }) : parts;
    }
    function run(){ var p = split(ta.value, o.lim, o.num); out.replaceChildren(); p.forEach(function(x, i){ out.appendChild(h.el('div', {class: 'li'}, h.el('div', {class: 't', text: x}), h.el('button', {class: 'btn g sm', type: 'button', text: 'Copy ' + (i + 1), onclick: function(){ h.copy(x); }}))); }); }
    var fields = [{k: 'lim', t: 'seg', l: 'Fit for', d: 280, ch: [[280, 'X (280)'], [300, 'Bluesky (300)'], [500, 'Threads (500)']]}, {k: 'num', t: 'check', l: 'Add 1/5, 2/5…', d: true}];
    ta.addEventListener('input', h.debounce(run, 150));
    root.append(h.el('div', {class: 'box'}, ta, h.el('div', {style: 'margin-top:12px'}, h.form(fields, o, run, st))), out); run();
  }});

add({id: 'engagement-rate', name: 'Engagement rate calculator', cat: 'social', ic: '❤️', aud: 'c', kw: 'instagram tiktok engagement rate likes comments followers calculator influencer',
  desc: 'Work out a post\'s engagement rate from likes, comments, shares and saves, by followers or by views.', type: 'calc',
  fields: [{k: 'l', l: 'Likes', d: 420}, {k: 'c', l: 'Comments', d: 35}, {k: 's', l: 'Shares', d: 12}, {k: 'v', l: 'Saves', d: 20}, {k: 'f', l: 'Followers', d: 12000}, {k: 'r', l: 'Views or reach (optional)', d: ''}],
  run: function(v, h){
    var e = [v.l, v.c, v.s, v.v].reduce(function(a, b){ return a + (isFinite(b) ? b : 0); }, 0);
    var r = [];
    if (v.f > 0) r.push(['Engagement by followers', h.n(e / v.f * 100, 2) + '%']);
    if (v.r > 0) r.push(['Engagement by views', h.n(e / v.r * 100, 2) + '%', !r.length]);
    r.push(['Total interactions', h.n(e, 0), false]);
    if (v.f > 0) r.push((e / v.f * 100) >= 3 ? 'Above 3% by followers is strong for most accounts.' : 'Many accounts land between 1% and 3% by followers.');
    return r;
  }});

add({id: 'teleprompter', name: 'Teleprompter', cat: 'social', ic: '🎞️', aud: 'cw', kw: 'teleprompter script scroll reader video recording speech mirror',
  desc: 'Paste your script and let it scroll at a steady pace while you record or speak. Mirror mode included.', type: 'custom',
  mount: function(root, h, st){
    var o = st.get();
    var ta = h.el('textarea', {class: 'ta', rows: 7, 'aria-label': 'Script', spellcheck: 'true'}); ta.value = o.t || 'Hi, and welcome back. Today I want to show you three quick tips.\n\nFirst, look just under the lens, not at the screen.\n\nSecond, smile before you start talking.\n\nThird, slow down. It always feels slower than it sounds.';
    var sp = h.el('input', {type: 'range', min: 10, max: 120, value: o.s || 40, 'aria-label': 'Speed'}), fs = h.el('input', {type: 'range', min: 24, max: 80, value: o.f || 44, 'aria-label': 'Text size'});
    var mir = false, view = h.el('div', {style: 'position:fixed;inset:0;z-index:100;background:#000;color:#fff;overflow:hidden;display:none'}), txt = h.el('div', {style: 'padding:45vh 7vw 60vh;font-weight:700;line-height:1.35;white-space:pre-wrap'});
    var y = 0, raf, last, playing = false;
    var ctrl = h.el('div', {style: 'position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;padding:12px 12px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,#000c)'});
    var pb = h.el('button', {class: 'btn', type: 'button', text: 'Pause'});
    ctrl.append(pb, h.el('button', {class: 'btn g', type: 'button', text: 'Slower', onclick: function(){ sp.value = Math.max(10, +sp.value - 8); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Faster', onclick: function(){ sp.value = Math.min(120, +sp.value + 8); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Close', onclick: close}));
    view.append(txt, h.el('div', {style: 'position:absolute;left:0;right:0;top:40vh;height:3px;background:#ff6a3d66'}), ctrl); document.body.appendChild(view);
    pb.onclick = function(){ playing = !playing; pb.textContent = playing ? 'Pause' : 'Play'; last = null; };
    view.addEventListener('click', function(e){ if (e.target === view || e.target === txt) pb.onclick(); });
    function tick(t){ if (last != null && playing) { y += (t - last) / 1000 * (+sp.value) * 1.4; txt.style.transform = 'translateY(' + (-y) + 'px)' + (mir ? ' scaleX(-1)' : ''); if (y > txt.scrollHeight) playing = false; } last = t; raf = requestAnimationFrame(tick); }
    function open(m){ mir = m; st.set({t: ta.value, s: +sp.value, f: +fs.value}); txt.textContent = ta.value; txt.style.fontSize = fs.value + 'px'; y = 0; playing = true; pb.textContent = 'Pause'; view.style.display = 'block'; last = null; raf = requestAnimationFrame(tick); try { navigator.wakeLock && navigator.wakeLock.request('screen').then(function(l){ view._lock = l; }); } catch(e){} if (view.requestFullscreen) view.requestFullscreen().catch(function(){}); }
    function close(){ cancelAnimationFrame(raf); view.style.display = 'none'; if (view._lock) view._lock.release(); if (document.fullscreenElement) document.exitFullscreen().catch(function(){}); }
    root.append(h.el('div', {class: 'box'}, ta, h.el('div', {class: 'row', style: 'margin-top:12px'}, h.el('div', {class: 'f'}, h.el('span', {class: 'lab', text: 'Speed'}), sp), h.el('div', {class: 'f'}, h.el('span', {class: 'lab', text: 'Text size'}), fs)),
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: '▶ Start', onclick: function(){ open(false); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Start mirrored', onclick: function(){ open(true); }}))),
      h.el('p', {class: 'note', text: 'Tap the words to pause. The screen stays awake while it scrolls, where your browser allows it.'}));
  }});

function srtParse(s){
  var out = []; s.replace(/\r/g, '').split(/\n\s*\n/).forEach(function(b){
    var L = b.trim().split('\n'); var i = L.findIndex(function(l){ return /-->/.test(l); }); if (i < 0) return;
    var m = L[i].match(/(\d+:)?(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+:)?(\d+):(\d+)[,.](\d+)/); if (!m) return;
    function t(hh, mm, ss, ms){ return (parseInt(hh || '0') * 3600 + +mm * 60 + +ss) * 1000 + +(ms + '00').slice(0, 3); }
    out.push({a: t(m[1], m[2], m[3], m[4]), b: t(m[5], m[6], m[7], m[8]), t: L.slice(i + 1).join('\n')});
  }); return out;
}
function ts(ms, sep){ ms = Math.max(0, Math.round(ms)); var h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, r = ms % 1000; function p(x, n){ return String(x).padStart(n, '0'); } return p(h, 2) + ':' + p(m, 2) + ':' + p(s, 2) + sep + p(r, 3); }
var SRT = '1\n00:00:01,000 --> 00:00:03,500\nHey everyone, welcome back.\n\n2\n00:00:03,600 --> 00:00:06,000\nToday we are making pancakes.';
add({id: 'subtitle-converter', name: 'Subtitle converter (SRT ↔ VTT)', cat: 'social', ic: '💬', aud: 'cw', kw: 'srt to vtt vtt to srt captions subtitles convert webvtt',
  desc: 'Change subtitles between SRT and WebVTT so they load on YouTube, the web or your video editor.', type: 'text', mono: true, file: '.srt,.vtt,text/vtt', sample: SRT, ext: 'srt',
  opts: [{k: 'to', t: 'seg', l: 'Change to', d: 'vtt', ch: [['vtt', 'WebVTT (.vtt)'], ['srt', 'SRT (.srt)']]}],
  run: function(s, o){ var c = srtParse(s); if (!c.length) return s.trim() ? {err: 'No subtitle timings found. Each line should look like 00:00:01,000 --> 00:00:03,500.'} : '';
    this.ext = o.to; this.saveType = o.to === 'vtt' ? 'text/vtt' : 'application/x-subrip';
    return o.to === 'vtt' ? 'WEBVTT\n\n' + c.map(function(x){ return ts(x.a, '.') + ' --> ' + ts(x.b, '.') + '\n' + x.t; }).join('\n\n') + '\n' : c.map(function(x, i){ return (i + 1) + '\n' + ts(x.a, ',') + ' --> ' + ts(x.b, ',') + '\n' + x.t; }).join('\n\n') + '\n'; }});

add({id: 'subtitle-shift', name: 'Fix subtitle timing', cat: 'social', ic: '⏩', aud: 'c', kw: 'subtitle sync delay shift srt offset captions out of sync',
  desc: 'Subtitles too early or too late? Shift every line by a few seconds, or stretch them to fit.', type: 'text', mono: true, file: '.srt,.vtt', sample: SRT, ext: 'srt',
  opts: [{k: 'd', l: 'Move by', u: 'seconds', d: 1.5, hint: 'Use a minus number to make them earlier.'}, {k: 'k', l: 'Speed', u: '×', d: 1, hint: 'Leave at 1. Use 1.001 or 0.999 if they drift over time.'}],
  run: function(s, o){ var c = srtParse(s), d = (parseFloat(o.d) || 0) * 1000, k = parseFloat(o.k) || 1; if (!c.length) return s.trim() ? {err: 'No subtitle timings found.'} : '';
    var vtt = /^WEBVTT/.test(s.trim()); this.ext = vtt ? 'vtt' : 'srt';
    return (vtt ? 'WEBVTT\n\n' : '') + c.map(function(x, i){ return (vtt ? '' : (i + 1) + '\n') + ts(x.a * k + d, vtt ? '.' : ',') + ' --> ' + ts(x.b * k + d, vtt ? '.' : ',') + '\n' + x.t; }).join('\n\n') + '\n'; }});

add({id: 'transcript-cleaner', name: 'Transcript cleaner', cat: 'social', ic: '🧾', aud: 'csw', kw: 'remove timestamps transcript youtube captions to text clean srt to text',
  desc: 'Turn subtitles or a timestamped transcript into clean, readable paragraphs.', type: 'text', file: '.srt,.vtt,.txt', sample: SRT + '\n\n3\n00:00:06,100 --> 00:00:08,000\nFirst, the batter.',
  opts: [{k: 'p', t: 'check', l: 'Make paragraphs', d: true}],
  run: function(s, o){
    var c = srtParse(s), t = c.length ? c.map(function(x){ return x.t; }) : s.split('\n').map(function(l){ return l.replace(/^\s*\[?\(?\d{1,2}:\d{2}(:\d{2})?([.,]\d+)?\]?\)?\s*[-–:]?\s*/, ''); }).filter(function(l){ return l.trim() && !/^\d+$/.test(l.trim()) && !/^WEBVTT/.test(l); });
    var joined = t.join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!o.p) return joined;
    var S = joined.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || [], out = [], cur = [];
    S.forEach(function(x){ cur.push(x.trim()); if (cur.length >= 4) { out.push(cur.join(' ')); cur = []; } }); if (cur.length) out.push(cur.join(' '));
    return out.join('\n\n');
  }});

add({id: 'youtube-timestamp-link', name: 'YouTube link at a time', cat: 'social', ic: '▶️', aud: 'cs', kw: 'youtube timestamp link start at time share specific moment',
  desc: 'Make a YouTube link that starts at the exact moment you want to share.', type: 'calc',
  fields: [{k: 'u', t: 'url', l: 'YouTube link', d: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', wide: true}, {k: 'm', t: 'int', l: 'Minutes', d: 1}, {k: 's', t: 'int', l: 'Seconds', d: 30}],
  run: function(v, h){
    var m = String(v.u || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/); if (!m) return [['Link', 'Paste a YouTube link']];
    var t = (isFinite(v.m) ? v.m : 0) * 60 + (isFinite(v.s) ? v.s : 0), url = 'https://youtu.be/' + m[1] + (t > 0 ? '?t=' + t : '');
    return [['Your link (tap to copy)', url]];
  }});

add({id: 'utm-builder', name: 'Link tracker (UTM) builder', cat: 'social', ic: '🏷️', aud: 'cw', kw: 'utm campaign url builder tracking link google analytics source medium',
  desc: 'Add campaign tags to a link so you can see which post or email sent people to your site.', type: 'calc',
  fields: [{k: 'u', t: 'url', l: 'Your link', d: 'https://example.com/', wide: true}, {k: 's', t: 'text', l: 'Source', d: 'instagram', ph: 'instagram, newsletter'}, {k: 'm', t: 'text', l: 'Medium', d: 'social', ph: 'social, email'}, {k: 'c', t: 'text', l: 'Campaign', d: 'spring_sale'}, {k: 'n', t: 'text', l: 'Content (optional)', d: ''}],
  run: function(v){
    var u; try { u = new URL(/^https?:\/\//.test(v.u) ? v.u : 'https://' + v.u); } catch(e){ return [['Link', 'That link doesn\'t look right']]; }
    [['utm_source', v.s], ['utm_medium', v.m], ['utm_campaign', v.c], ['utm_content', v.n]].forEach(function(p){ if (p[1]) u.searchParams.set(p[0], p[1].trim().toLowerCase().replace(/\s+/g, '_')); else u.searchParams.delete(p[0]); });
    return [['Tagged link (tap to copy)', u.toString()]];
  }});

add({id: 'bio-line-breaks', name: 'Bio and caption spacer', cat: 'social', ic: '↵', aud: 'c', kw: 'instagram line breaks spaces caption formatting invisible character blank line',
  desc: 'Keep the blank lines and spacing in a caption or bio, so it pastes the way you wrote it.', type: 'text', sample: 'New video is up!\n\n\nLink in bio.\n\n.\n.\n#travel',
  opts: [{k: 'd', t: 'check', l: 'Remove lone dots used as spacers', d: true}],
  run: function(s, o){ var L = s.replace(/\r/g, '').split('\n'); if (o.d) L = L.map(function(l){ return /^\s*[.·•]\s*$/.test(l) ? '' : l; }); return L.map(function(l){ return l.trim() ? l.replace(/\s+$/, '') : '⠀'; }).join('\n').replace(/^(⠀\n)+|(\n⠀)+$/g, ''); },
  about: 'Blank lines are filled with an invisible braille blank (U+2800) that apps keep.'});
})();
