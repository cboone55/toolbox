// Vets every Toolbox tool page: loads it, feeds it real typing or a real file, and checks the result.
const {chromium} = require('playwright'); const fs = require('fs');
const B = 'http://localhost:8130/tools/', T = (process.env.TB_FIX || '/tmp/tb') + '/';
const ids = JSON.parse(fs.readFileSync((process.env.TB_FIX || '/tmp/tb') + '/ids.json', 'utf8'));
const only = process.argv[2] ? process.argv[2].split(',') : null;
function pickFiles(acc, multi){
  acc = (acc || '').toLowerCase(); let f;
  if (/pdf/.test(acc)) f = multi ? ['a.pdf', 'b.pdf'] : ['t3.pdf'];
  else if (/zip/.test(acc)) f = ['bundle.zip'];
  else if (/xlsx|spreadsheet/.test(acc)) f = ['grades.xlsx'];
  else if (/docx|word/.test(acc)) f = ['report.docx'];
  else if (/svg/.test(acc) && !/image\/\*/.test(acc)) f = ['logo.svg'];
  else if (/video/.test(acc)) f = ['clip.mp4'];
  else if (/audio/.test(acc)) f = ['clip.mp3'];
  else if (/image/.test(acc) || /heic/.test(acc)) f = multi ? ['small.jpg', 'small.png'] : ['small.jpg'];
  else if (/srt|vtt/.test(acc)) f = ['subs.srt'];
  else if (/csv/.test(acc)) f = ['class.csv'];
  else if (/json/.test(acc)) f = ['new.json'];
  else if (/text|txt/.test(acc)) f = ['note.txt'];
  else f = multi ? ['small.jpg', 't3.pdf'] : ['small.jpg'];
  return f.map(x => T + x);
}
// Tools that need a particular kind of file: a PDF with form boxes, a PDF big enough to shrink.
const FIX = {'fill-pdf-form': ['form.pdf'], 'compress-pdf': ['photos.pdf']};
const BAD = /\bNaN\b|Infinity|undefined|\[object Object\]|could not start/;
async function test(ctx, id){
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push('PE ' + e.message.slice(0, 150)));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|getUserMedia|NotAllowed|NotFound|Permission/i.test(m.text())) errs.push('CE ' + m.text().slice(0, 150)); });
  const r = {id, issues: []};
  try {
    await p.goto(B + id + '/', {waitUntil: 'load', timeout: 30000}); await p.waitForTimeout(250);
    const d = await p.evaluate(id => { const d = TB.defs[id]; return d ? {type: d.type} : null; }, id);
    if (!d) { r.issues.push('no def'); return r; }
    r.type = d.type;
    const toolTxt = () => p.evaluate(() => { const t = document.getElementById('tool'); return t ? t.innerText : ''; });
    if (d.type === 'text') {
      const ex = await p.$('#tool button:has-text("Try an example")');
      if (ex) await ex.click();
      else await p.fill('#tool textarea >> nth=0', 'The quick brown fox jumps over the lazy dog. 12, 45, 7\nSecond line here 2024-05-01 test@example.com https://example.com');
      await p.waitForTimeout(400);
      const out = await p.evaluate(() => { const ro = [...document.querySelectorAll('#tool textarea[readonly]')].map(x => x.value).join(''); const st = document.querySelector('#tool .res'); const err = [...document.querySelectorAll('#tool .err')].map(x => x.textContent).join(' '); const html = [...document.querySelectorAll('#tool .box')].slice(1).map(x => x.innerText).join(' '); return {ro, st: st ? st.innerText : '', err, html}; });
      if (!out.ro.trim() && !out.st.trim() && !out.html.trim()) r.issues.push('empty output');
      if (out.err) r.issues.push('err: ' + out.err.slice(0, 120));
      if (BAD.test(out.ro + out.st)) r.issues.push('BAD in output: ' + (out.ro + out.st).match(BAD)[0]);
    } else if (d.type === 'calc' || d.type === 'conv') {
      let t = await toolTxt(); if (BAD.test(t)) r.issues.push('BAD default: ' + t.match(BAD)[0]);
      const res = await p.evaluate(() => { const r = document.querySelector('#tool .res'); return {stats: [...document.querySelectorAll('#tool .res .stat b')].map(x => x.textContent), txt: r ? r.innerText : '', extra: r ? r.querySelectorAll('table, textarea, canvas, svg, img, .list').length : 0}; });
      if (!res.extra && (!res.stats.length || res.stats.every(x => x === '—'))) r.issues.push('no answer on defaults: ' + res.txt.slice(0, 80));
      const nums = await p.$$('#tool input[inputmode=decimal]:visible, #tool input[inputmode=numeric]:visible');
      for (const [i, n] of nums.entries()) await n.fill(String([12, 7, 3, 25, 5, 2, 10, 4][i % 8]));
      await p.waitForTimeout(300); t = await toolTxt(); if (BAD.test(t)) r.issues.push('BAD typed: ' + t.match(BAD)[0]);
    } else if (d.type === 'gen') {
      const b = await p.$('#tool .btns .btn:not(.g)'); if (b) await b.click(); await p.waitForTimeout(300);
      const t = await toolTxt(), err = await p.evaluate(() => [...document.querySelectorAll('#tool .err')].map(x => x.textContent).join(' '));
      if (err) r.issues.push('err: ' + err.slice(0, 120)); if (BAD.test(t)) r.issues.push('BAD: ' + t.match(BAD)[0]);
      if (!t.trim()) r.issues.push('empty');
    } else if (d.type === 'file') {
      const inp = await p.$('#tool input[type=file]'), acc = await inp.getAttribute('accept'), multi = await inp.evaluate(x => x.multiple);
      const files = FIX[id] ? FIX[id].map(x => T + x) : pickFiles(acc, multi); r.files = files.map(x => x.replace(T, ''));
      await inp.setInputFiles(files); await p.waitForTimeout(800);
      let state;
      for (let k = 0; k < 60; k++) {
        state = await p.evaluate(() => { const outs = document.querySelectorAll('#tool .outs > *').length, st = document.querySelector('#tool .status'), err = [...document.querySelectorAll('#tool .err')].map(x => x.textContent).join(' '), bar = document.querySelector('#tool .bar'); return {outs, st: st && !st.classList.contains('hide') ? st.textContent : '', err, busy: bar && !bar.classList.contains('hide')}; });
        if (state.outs || state.err) break;
        if (k === 3 && !state.busy) { const g = await p.$('#tool .box .btn:not(.g):not(.hide)'); if (g) { try { await g.click({timeout: 2000}); } catch (e) {} } }
        await p.waitForTimeout(500);
      }
      r.state = state.st.slice(0, 80);
      if (state.err) r.issues.push('err: ' + state.err.slice(0, 140));
      if (!state.outs && !state.err) r.issues.push('no output (' + (state.st || '').slice(0, 80) + ')');
      if (/couldn|could not|can't|failed|error/i.test(state.st)) r.issues.push('status: ' + state.st.slice(0, 100));
    } else if (d.type === 'custom') {
      const t = await toolTxt(); if (!t.trim()) r.issues.push('custom empty'); if (BAD.test(t)) r.issues.push('BAD: ' + t.match(BAD)[0]);
    }
  } catch (e) { r.issues.push('EXC ' + e.message.split('\n')[0].slice(0, 140)); }
  if (errs.length) r.issues.push(...errs.slice(0, 3));
  await p.close(); return r;
}
(async () => {
  const b = await chromium.launch(), N = 4;
  const ctxs = await Promise.all([...Array(N)].map(() => b.newContext({viewport: {width: 390, height: 844}})));
  const list = only || ids; let i = 0; const out = [];
  await Promise.all(ctxs.map(async ctx => { while (i < list.length) { const id = list[i++]; const r = await test(ctx, id); out.push(r); if (r.issues.length) console.log('FAIL', id, r.type, JSON.stringify(r.issues), r.files || ''); } }));
  fs.writeFileSync((process.env.TB_FIX || '/tmp/tb') + '/sweep.json', JSON.stringify(out, null, 1));
  console.log('DONE', out.length, 'fail', out.filter(r => r.issues.length).length); await b.close();
})();
