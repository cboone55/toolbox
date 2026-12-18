// Builds the Toolbox site into public/ from src/. Run: node build.mjs
// Every tool is a TB.add({...}) in src/tools/*.js; this reads them in a sandbox (no DOM) for names and pages.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto';
const ROOT = path.dirname(new URL(import.meta.url).pathname), SRC = ROOT + '/src';
// Default: the copy served at theboonebros.com/tools/, written to public/tools/ (serve public/ to test it).
// Your own copy: TB_BASE='' TB_SITE=https://your.site node build.mjs (writes public/ with tools at the root).
const BASE = process.env.TB_BASE ?? '/tools';
const OUT = process.env.TB_OUT || ROOT + '/public' + BASE;
export const SITE = process.env.TB_SITE || (BASE ? 'https://theboonebros.com' : 'https://bbtoolbox.pages.dev');
const NAME = 'Toolbox';
const INDEX = process.env.TB_INDEX ? process.env.TB_INDEX === '1' : !!BASE;   // TB_INDEX=1 lets search engines index the pages
const CATS = [
  ['image', 'Photos & images', '🖼️', '#ffe3d6', '#ff7a45'], ['video', 'Video & audio', '🎬', '#ffe0ea', '#f2508b'], ['social', 'Social & creators', '📣', '#efe3ff', '#9b6bff'],
  ['text', 'Writing & text', '✍️', '#fff0c8', '#f5b01f'], ['study', 'Study & school', '🎓', '#dcecff', '#3d8bff'], ['math', 'Math', '➗', '#d9f4f0', '#16b8a6'],
  ['money', 'Money & work', '💼', '#e3f5d6', '#3dbb5c'], ['time', 'Time & dates', '⏱️', '#ffe9d1', '#ff9a2e'], ['pdf', 'PDF & files', '📄', '#ffdcdc', '#ef4b4b'],
  ['dev', 'Code & data', '🧩', '#e4e7ff', '#5b6cff'], ['health', 'Health & fitness', '💪', '#e0f2e6', '#2fb36b'], ['home', 'Home & kitchen', '🏡', '#fbeedd', '#e08a3c'], ['phone', 'Phone gadgets', '📱', '#dff1ff', '#1fa4e8'], ['random', 'Random & fun', '🎲', '#fbe1f4', '#e255c4'], ['convert', 'Unit converters', '📏', '#dff3ea', '#24a77a']];
const AUD = [['a', 'Everyone'], ['s', 'Students'], ['t', 'Teachers'], ['w', 'Work'], ['c', 'Creators']];
// Older tools that suit teachers too (new classroom tools carry 't' in their own aud).
const TEACH = new Set(['random-name-picker', 'team-generator', 'grade-curve', 'math-worksheet', 'bingo-card', 'bingo-caller', 'attendance-calculator', 'percent-to-letter-grade', 'grade-calculator', 'test-score-calculator', 'flashcards', 'times-tables', 'timer', 'stopwatch', 'countdown', 'spin-the-wheel', 'dice-roller', 'coin-flip', 'icebreaker-questions', 'writing-prompt', 'drawing-prompt', 'readability', 'word-counter', 'text-to-speech', 'qr-code-generator', 'calendar-maker', 'class-schedule-maker', 'pdf-to-text', 'image-to-text', 'scan-to-pdf', 'merge-pdf', 'compress-pdf', 'citation-generator', 'tally-counter', 'scoreboard', 'kitchen-timers', 'interval-timer', 'would-you-rather', 'random-number', 'shuffle-list', 'periodic-table', 'multiplication-table']);
const RESERVED = new Set(['a', 'c', 'convert', 'terms', 'privacy', 'about']);

// ---- read tools
const defs = [], ctx = {console, Math, Date, JSON, Intl, Number, String, Array, Object, RegExp, isFinite, parseFloat, parseInt};
ctx.window = ctx; ctx.TB = {add(d){ defs.push(d); }, runners: {}, h: {}};
vm.createContext(ctx);
const toolFiles = fs.readdirSync(SRC + '/tools').filter(f => f.endsWith('.js')).sort();
for (const f of toolFiles) {
  const before = defs.length;
  vm.runInContext(fs.readFileSync(SRC + '/tools/' + f, 'utf8'), ctx, {filename: f});
  for (const d of defs.slice(before)) d.file = f;
}
const seen = new Set();
for (const d of defs) {
  for (const k of ['id', 'name', 'cat', 'desc', 'ic', 'type']) if (!d[k]) throw new Error(`${d.id || '?'}: missing ${k}`);
  if (seen.has(d.id)) throw new Error('duplicate id ' + d.id); seen.add(d.id);
  if (RESERVED.has(d.id)) throw new Error('reserved id ' + d.id);
  if (!CATS.find(c => c[0] === d.cat)) throw new Error(d.id + ': unknown cat ' + d.cat);
  if (!/^[a-z0-9-]+$/.test(d.id)) throw new Error('bad id ' + d.id);
}
const U = ctx.TB.U || {};   // unit families from tools/convert.js

// ---- assets with content hashes
fs.rmSync(OUT, {recursive: true, force: true});
fs.mkdirSync(OUT + '/a/v', {recursive: true});
const ver = {};
function asset(from, to){ const b = fs.readFileSync(from); fs.writeFileSync(OUT + to, b); ver[to] = crypto.createHash('sha1').update(b).digest('hex').slice(0, 10); return to + '?v=' + ver[to]; }
const CSS = asset(SRC + '/core.css', '/a/core.css'), CORE = asset(SRC + '/core.js', '/a/core.js');
const TFILE = {}; for (const f of toolFiles) TFILE[f] = asset(SRC + '/tools/' + f, '/a/t-' + f);
fs.cpSync(SRC + '/vendor', OUT + '/a/v', {recursive: true});
fs.copyFileSync(SRC + '/fav.svg', OUT + '/fav.svg'); fs.copyFileSync(SRC + '/og.png', OUT + '/a/og.png');
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) fs.copyFileSync(SRC + '/' + f, OUT + '/a/' + f);
const SMART = asset(SRC + '/smart.js', '/a/smart.js'), DO = asset(SRC + '/do.js', '/a/do.js');
const TF = JSON.stringify(Object.fromEntries(defs.map(d => [d.id, [...(d.deps || []), d.file]])));
const FILES = JSON.stringify(Object.fromEntries(Object.entries(TFILE).map(([k, v]) => [k, v])));

// ---- page shell
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const catOf = id => CATS.find(c => c[0] === id);
const fit = (...ts) => ts.find(t => t.length <= 62) || ts[ts.length - 1];
const meta = d => { let m = d.meta || (d.desc + ' Free, no sign-up, and it runs on your device.'); return m.length > 160 ? d.desc : m; };
function page({title, desc, url, body, scripts = '', h1}){
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${INDEX ? '' : '<meta name="robots" content="noindex,nofollow">\n'}<link rel="canonical" href="${SITE}${BASE}${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${BASE}${url}"><meta property="og:site_name" content="${NAME}"><meta property="og:type" content="website"><meta property="og:image" content="${SITE}${BASE}/a/og.png"><meta name="twitter:card" content="summary_large_image">${BASE ? `<meta name="tb-base" content="${BASE}">` : ''}
<meta name="theme-color" content="#f5f3ef" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#121110" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/fav.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/a/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Toolbox"><meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="stylesheet" href="${CSS}">
</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="/"><i aria-hidden="true">✦</i>${NAME}</a><span class="sp"></span><a class="hlink" href="/c/">Browse</a><a class="hlink" href="/?saved">Saved</a><a class="sbtn" href="/?s" aria-label="Search all tools"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M16 16l6 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>Search</a></div></header>
<main class="wrap">
${body}
</main>
<nav class="tabbar" aria-label="Toolbox"><a href="/" data-tab="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>Home</a><a href="/?s" data-tab="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>Search</a><a href="/c/" data-tab="browse"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>Browse</a><a href="/?saved" data-tab="saved"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>Saved</a></nav>
<footer class="bot"><div class="wrap"><nav aria-label="Site"><a href="/">All tools</a><a href="/convert/">Unit converters</a><a href="${BASE ? '~/terms/#toolbox' : '/terms/'}">Terms</a><a href="${BASE ? '~/privacy/#toolbox' : '/privacy/'}">Privacy</a><a href="mailto:support@theboonebros.com">Contact</a><a href="${BASE ? '~/' : 'https://theboonebros.com/'}">Our games and apps</a></nav>© 2026 The Boone Bros. All rights reserved. Free tools, no sign-up. Your files stay on your device.</div></footer>
${scripts}</body>
</html>
`;
}
function card(d){
  const c = catOf(d.cat), hay = (d.name + ' ' + d.desc + ' ' + (d.kw || '') + ' ' + c[1]).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ');
  return `<a class="tc" href="/${d.id}/" data-t="${esc(hay)}" data-a="${esc((d.aud || 'csw') + (TEACH.has(d.id) ? 't' : ''))}"><div class="ti" style="--tint:${c[3]};--v:${c[4]}" aria-hidden="true">${d.ic}</div><div><b>${esc(d.name)}</b><span>${esc(d.desc)}</span></div></a>`;
}
function based(html){ return BASE ? html.replace(/((?:href|src|action)=")\/(?!\/)/g, '$1' + BASE + '/').replace(/href="~\//g, 'href="/') : html; }
function write(rel, html){ const p = OUT + rel + (rel.endsWith('/') ? 'index.html' : ''); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, based(html)); }

// ---- converter pairs (each a real page: converter + table)
const pairs = [];
for (const [fam, F] of Object.entries(U)) {
  const tool = defs.find(d => d.type === 'conv' && d.fam === fam); if (!tool) continue;
  const us = F.units.filter(u => !u.rare);
  for (const a of us) for (const b of us) if (a.k !== b.k) pairs.push({fam, F, tool, a, b, slug: `${a.slug || a.k}-to-${b.slug || b.k}`});
}
const pslugs = new Set(); for (const p of pairs) { if (pslugs.has(p.slug)) throw new Error('dup pair ' + p.slug); pslugs.add(p.slug); }

// ---- home
const live = defs.filter(d => !d.hidden);
const total = live.length;
const TRY = [['car loan 20k at 6% for 5 years', 'Car loan 20k at 6%'], ['tip 20% on 86 split 4 ways', 'Split a bill'], ['roll 2 dice', 'Roll 2 dice'], ['qr code for https://theboonebros.com', 'QR code for a link'], ['5 km to miles', '5 km to miles'], ['days until christmas', 'Days until Christmas'], ['https://paypal-login-secure.com/verify', 'A link to check'], ['their going to recieve the the package tommorow', 'Check my writing'], ['(3+4)*12/7', '(3+4)×12÷7']];
let home = `<section class="hero"><div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div><p class="kicker">${total} free tools · nothing uploaded</p><h1>Type it. Drop it. <span class="grad">Done.</span></h1><p class="lead">Say what you need, like “car loan 20k at 6% for 5 years” or “roll 2 dice”, and the right tool runs right here, filled in. Or drop a file and see what you can do with it.</p>
<div class="smart"><svg class="smi" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M16 16l6 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg><textarea id="q" rows="1" placeholder="Drop a file, paste text, or type: merge PDFs, 15% of 60…" aria-label="Type, paste or search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></textarea><div class="smbar" id="smbar"></div><div class="drop" aria-hidden="true">Drop it anywhere</div></div>
<div class="try"><span>Try:</span>${TRY.map(([v, t]) => `<button type="button" class="chip sm" data-try="${esc(v)}">${esc(t)}</button>`).join('')}</div>
<div id="smart" class="smart-res hide" aria-live="polite"></div>
<nav class="cats-row" aria-label="Sections">${CATS.filter(c => live.some(d => d.cat === c[0])).map(c => `<a class="cr" href="#c-${c[0]}" style="--tint:${c[3]};--v:${c[4]}"><span class="ti" aria-hidden="true">${c[2]}</span><b>${esc(c[1].split(' & ')[0])}</b><small>${live.filter(d => d.cat === c[0]).length}</small></a>`).join('')}</nav>
<div class="chips" role="group" aria-label="Show tools for">${AUD.map(([k, t], i) => `<button class="chip" type="button" data-aud="${k}" aria-pressed="${i ? 'false' : 'true'}">${t}</button>`).join('')}</div></section>
<section class="app-card hide" id="getapp"><div class="ti" aria-hidden="true">📲</div><div><b>Get the Toolbox app</b><span>Free, no store needed. Opens from your Home Screen, works offline once you've used a tool.</span></div><button class="btn sm" type="button" id="getappbtn">Add it</button><button class="x" type="button" aria-label="Not now" id="getappx">×</button></section>
<section class="mine hide" id="mine"><h2>My tools</h2><div class="grid"></div></section>
<section class="best hide" id="best"><h2>Best matches</h2><div class="grid"></div></section>
<section class="cat hide"><h2>Unit converters</h2><div class="grid" id="convhits"></div></section>
<p class="empty hide" id="empty">No tool for that yet. Try other words, or <a href="mailto:support@theboonebros.com?subject=Tool%20idea">tell us what you need</a>.</p>
`;
for (const [cid, cname, cic] of CATS) {
  const ts = live.filter(d => d.cat === cid); if (!ts.length) continue;
  home += `<section class="cat" id="c-${cid}"><h2><span aria-hidden="true">${cic}</span><a href="/c/${cid}/">${cname}</a> <small>${ts.length}</small><a class="all" href="/c/${cid}/">See all</a></h2><div class="grid rail">${ts.map(card).join('')}</div></section>\n`;
}
write('/', page({title: `${NAME}: ${total} free tools for creators, students and work`, desc: `${total} free online tools: shrink videos, resize photos, count words, cite sources, merge PDFs, make QR codes and more. No sign-up, no ads, nothing uploaded.`, url: '/', body: home,
  scripts: `<script src="${CORE}"></script><script src="${TFILE['convert.js']}"></script><script src="${DO}"></script><script src="${SMART}"></script><script>TB.files=${FILES};TB.tf=${TF};TB.home();TB.smart();TB.getApp()</script>\n`}));

// ---- category pages
for (const [cid, cname, cic] of CATS) {
  const ts = live.filter(d => d.cat === cid); if (!ts.length) continue;
  write(`/c/${cid}/`, page({title: `Free ${cname.toLowerCase()} tools · ${NAME}`, desc: `${ts.length} free ${cname.toLowerCase()} tools that run in your browser: ${ts.slice(0, 4).map(d => d.name.toLowerCase()).join(', ')} and more. No sign-up.`.slice(0, 160), url: `/c/${cid}/`,
    body: `<a class="crumb" href="/c/">← Browse</a><div class="thero" style="--tint:${catOf(cid)[3]};--v:${catOf(cid)[4]}"><div class="ti big" aria-hidden="true">${cic}</div><div><h1>${esc(cname)}</h1></div></div><p class="lead">${ts.length} free tools. Nothing to install, nothing uploaded.</p><div class="grid">${ts.map(card).join('')}</div>`}));
}

// ---- browse: every section as a big tile (the app's Browse tab)
write('/c/', page({title: `Browse ${total} free tools by section · ${NAME}`, desc: `Every Toolbox section: photos, video, PDF, writing, study, math, money, health, home, phone gadgets and more. ${total} free tools, no sign-up.`, url: '/c/',
  body: `<div class="thero"><div><h1>Browse</h1></div></div><p class="lead">${total} free tools in ${CATS.filter(c => live.some(d => d.cat === c[0])).length} sections.</p><div class="bento">${CATS.filter(c => live.some(d => d.cat === c[0])).map(c => { const ts = live.filter(d => d.cat === c[0]); return `<a class="bt" href="/c/${c[0]}/" style="--tint:${c[3]};--v:${c[4]}"><span class="ti big" aria-hidden="true">${c[2]}</span><b>${esc(c[1])}</b><small>${ts.length} tools · ${esc(ts.slice(0, 3).map(d => d.name).join(', '))}</small></a>`; }).join('')}</div>`}));

// ---- tool pages
const BLURB = '<p class="pill">🔒 Runs on your device. Nothing is uploaded.</p>';
function related(d){
  const same = live.filter(x => x.cat === d.cat && x.id !== d.id);
  const pick = (d.rel || []).map(id => live.find(x => x.id === id)).filter(Boolean);
  for (const x of same) if (pick.length < 6 && !pick.includes(x)) pick.push(x);
  return `<section class="rel"><h2>More ${esc(catOf(d.cat)[1].toLowerCase())} tools</h2><div class="grid">${pick.slice(0, 6).map(card).join('')}</div></section>`;
}
const PROMO = `<a class="promo" href="https://theboonebros.com/"><div class="ti" style="--tint:#ffe3d6" aria-hidden="true">🎮</div><div><b>Made by The Boone Bros.</b><span>We also make games and apps. Take a look.</span></div></a>`;
function howHtml(d){
  const how = d.how || [];
  return `<section class="how"><h2>How it works</h2>${how.length ? '<ol>' + how.map(s => `<li>${esc(s)}</li>`).join('') + '</ol>' : ''}<p>${esc(d.about || 'It is free, needs no account, and works on phones and computers.')} Everything happens in your browser, so your ${d.type === 'file' ? 'files' : 'text and numbers'} never leave your device.</p></section>`;
}
function toolPage(d, {url, title, h1, lead, pre, extra = ''}){
  const c = catOf(d.cat);
  return page({title, desc: lead.length >= 70 ? lead.slice(0, 160) : meta(d), url,
    body: `<div class="thero" style="--tint:${c[3]};--v:${c[4]}"><div class="ti big" aria-hidden="true">${d.ic}</div><div><a class="crumb" href="/c/${d.cat}/">${esc(c[1])}</a><h1>${esc(h1)}</h1></div></div><p class="lead">${esc(lead)}</p>${BLURB}<div id="tool"><noscript><p class="err">This tool needs JavaScript turned on.</p></noscript></div>${extra}${howHtml(d)}${related(d)}${PROMO}`,
    scripts: `<script src="${CORE}"></script>${(d.deps || []).map(f => `<script src="${TFILE[f]}"></script>`).join('')}<script src="${TFILE[d.file]}"></script><script>${pre ? 'TB.pre=' + JSON.stringify(pre) + ';' : ''}TB.mount(${JSON.stringify(d.id)})</script>\n`});
}
for (const d of defs) write(`/${d.id}/`, toolPage(d, {url: `/${d.id}/`, title: fit(`${d.title || d.name} · Free, no sign-up · ${NAME}`, `${d.title || d.name} · Free · ${NAME}`, `${d.name} · Free · ${NAME}`, `${d.name} · ${NAME}`), h1: d.name, lead: d.desc}));

// ---- converters hub + pairs
const fmt = x => { if (!isFinite(x)) return '—'; const a = Math.abs(x); if (a !== 0 && (a >= 1e12 || a < 1e-6)) return x.toExponential(4); return (+x.toPrecision(7)).toLocaleString('en-US', {maximumFractionDigits: 8}); };
const conv = (F, a, b, v) => F.from ? F.to[b.k](F.from[a.k](v)) : v * a.f / b.f;
const plural = u => u.pl || u.n + 's';
for (const p of pairs) {
  const {F, tool, a, b} = p, one = conv(F, a, b, 1);
  const vals = F.tbl || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 250, 500, 1000];
  const rows = vals.map(v => `<tr><td>${fmt(v)} ${esc(a.s)}</td><td>${fmt(conv(F, a, b, v))} ${esc(b.s)}</td></tr>`).join('');
  const formula = F.from ? (F.formula && F.formula[a.k + '>' + b.k]) || '' : `1 ${a.n} = ${fmt(one)} ${one === 1 ? b.n : plural(b)}`;
  const title = `${cap(plural(a))} to ${plural(b)} (${a.s} to ${b.s}) converter`;
  const extra = `<section class="box"><h2 style="margin-top:0">${esc(cap(plural(a)))} to ${esc(plural(b))}</h2>${formula ? `<p><b>${esc(formula)}</b></p>` : ''}<div class="scroll"><table class="tb"><thead><tr><th>${esc(cap(plural(a)))}</th><th>${esc(cap(plural(b)))}</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  write(`/convert/${p.slug}/`, toolPage(tool, {url: `/convert/${p.slug}/`, title: fit(`${title} · ${NAME}`, `${cap(plural(a))} to ${plural(b)} · ${NAME}`, `${a.s} to ${b.s} converter · ${NAME}`), h1: `${cap(plural(a))} to ${plural(b)}`,
    lead: `Convert ${plural(a)} (${a.s}) to ${plural(b)} (${b.s}) as you type, with a quick table. ${formula ? formula + '.' : ''}`.trim(), pre: {a: a.k, b: b.k}, extra}));
}
function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
fs.writeFileSync(OUT + '/convert/list.json', JSON.stringify(pairs.map(p => [`${BASE}/convert/${p.slug}/`, `${cap(plural(p.a))} to ${plural(p.b)}`, `${p.a.n} ${plural(p.a)} ${p.a.s} to ${p.b.n} ${plural(p.b)} ${p.b.s} ${p.a.k} ${p.b.k} ${p.fam} convert`.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ')])));
let hub = `<a class="crumb" href="/">← All tools</a><h1>📏 Unit converters</h1><p class="lead">${pairs.length} converters in ${Object.keys(U).length} groups. Type a number, get the answer.</p><div class="grid">${live.filter(d => d.type === 'conv').map(card).join('')}</div>`;
for (const [fam, F] of Object.entries(U)) {
  const ps = pairs.filter(p => p.fam === fam);
  hub += `<h2>${esc(F.name)}</h2><p class="note" style="margin-top:-4px">${ps.map(p => `<a href="/convert/${p.slug}/">${esc(p.a.s)} to ${esc(p.b.s)}</a>`).join(' · ')}</p>`;
}
write('/convert/', page({title: `${pairs.length} free unit converters · ${NAME}`, desc: `Convert length, weight, volume, temperature, area, speed, time, data and more. ${pairs.length} quick converters with tables. Free, no sign-up.`, url: '/convert/', body: hub}));

// ---- legal + misc pages
for (const f of fs.readdirSync(SRC + '/pages')) {
  const raw = fs.readFileSync(SRC + '/pages/' + f, 'utf8'), m = raw.match(/^<!--\s*title:(.*?)\|(.*?)-->\n/);
  write(`/${f.replace('.html', '')}/`, page({title: m[1].trim(), desc: m[2].trim(), url: `/${f.replace('.html', '')}/`, body: `<div class="doc">${raw.slice(m[0].length)}</div>`}));
}
if (!BASE) fs.writeFileSync(OUT + '/404.html', page({title: `Not found · ${NAME}`, desc: 'That page is not here.', url: '/404', body: `<h1>Not here</h1><p class="lead">That page doesn't exist. Try searching for the tool you need.</p><p><a class="btn" href="/?s">Search all tools</a></p>`}));
if (!BASE) fs.writeFileSync(OUT + '/robots.txt', INDEX ? `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
// ---- app: manifest, offline worker
const SCOPE = (BASE || '') + '/';
fs.writeFileSync(OUT + '/manifest.webmanifest', JSON.stringify({name: NAME + ': free tools', short_name: NAME, description: `${total} free tools for school, work and everyday life. Drop a file or type anything.`, id: SCOPE, start_url: SCOPE + '?app=1', scope: SCOPE, display: 'standalone', background_color: '#f5f3ef', theme_color: '#ff6a3d',
  icons: [{src: SCOPE + 'a/icon-192.png', sizes: '192x192', type: 'image/png'}, {src: SCOPE + 'a/icon-512.png', sizes: '512x512', type: 'image/png'}, {src: SCOPE + 'a/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'}],
  share_target: {action: SCOPE + 'share-in/', method: 'POST', enctype: 'multipart/form-data', params: {title: 'title', text: 'text', url: 'url', files: [{name: 'files', accept: ['*/*', 'image/*', 'application/pdf', 'video/*', 'audio/*', '.docx', '.xlsx', '.csv', '.txt']}]}},
  shortcuts: [{name: 'Compress PDF', url: SCOPE + 'compress-pdf/'}, {name: 'Word counter', url: SCOPE + 'word-counter/'}, {name: 'Calculator', url: SCOPE + 'calculator/'}]}, null, 1));
const VERSION = crypto.createHash('sha1').update(JSON.stringify(ver)).digest('hex').slice(0, 10);
fs.writeFileSync(OUT + '/sw.js', fs.readFileSync(SRC + '/sw.js', 'utf8').replace('__VERSION__', VERSION).replace(/__SCOPE__/g, SCOPE).replace('__SHELL__', JSON.stringify([SCOPE, BASE + CSS, BASE + CORE, BASE + SMART, BASE + DO, BASE + TFILE['convert.js'], SCOPE + 'a/icon-192.png', SCOPE + 'offline/'])));
const urls = ['/', '/convert/', '/c/', ...CATS.filter(c => live.some(d => d.cat === c[0])).map(c => `/c/${c[0]}/`), ...defs.map(d => `/${d.id}/`), ...pairs.map(p => `/convert/${p.slug}/`)];
fs.writeFileSync(OUT + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${BASE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
if (!BASE) fs.writeFileSync(OUT + '/_headers', `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(self), microphone=(self), geolocation=()
  X-Frame-Options: SAMEORIGIN
${INDEX ? '' : '  X-Robots-Tag: noindex, nofollow\n'}
/a/*
  Cache-Control: public, max-age=31536000, immutable
`);
console.log(`Toolbox: ${defs.length} tools, ${pairs.length} converter pages, ${urls.length} URLs -> ${OUT}`);
