// Hands-on checks of the new classroom and everyday tools.
const {chromium} = require('playwright');
const B = 'http://localhost:8130/tools/';
let fails = 0; function ok(c, msg){ console.log((c ? 'OK   ' : 'FAIL ') + msg); if (!c) fails++; }
async function printed(p){ await p.waitForTimeout(400); return p.evaluate(() => { const f = [...document.querySelectorAll('iframe')].pop(); return f ? f.contentDocument.body.innerText : ''; }); }
(async () => {
  const b = await chromium.launch({args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']});
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, permissions: ['microphone']}), p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const go = async id => { await p.goto(B + id + '/'); await p.waitForTimeout(300); };
  const txt = () => p.evaluate(() => document.getElementById('tool').innerText);

  await go('seating-chart');
  let seats = await p.$$eval('.seat:not(.empty)', s => s.map(x => x.textContent));
  ok(seats.length === 12 && new Set(seats).size === 12, 'seating: 12 students placed once each');
  await p.fill('.inp input[aria-label="Keep apart"]', 'Ava, Ben; Carlos, Dana'); await p.waitForTimeout(300);
  const adj = await p.evaluate(() => { const s = [...document.querySelectorAll('.seat')].map(x => x.textContent), C = 4, pos = n => { const i = s.indexOf(n); return [Math.floor(i / C), i % C]; }, nx = (a, b) => { const A = pos(a), B2 = pos(b); return A[0] === B2[0] && Math.abs(A[1] - B2[1]) === 1 || A[1] === B2[1] && Math.abs(A[0] - B2[0]) === 1; }; return nx('Ava', 'Ben') || nx('Carlos', 'Dana'); });
  ok(!adj, 'seating: keep-apart pairs are not next to each other');
  await p.fill('#f-r', '2'); await p.waitForTimeout(300); ok(/4 students have no seat/.test(await txt()), 'seating: warns when there are too few seats');
  await p.click('#tool button:text-is("Print")'); ok(/Front of the room/.test(await printed(p)), 'seating: print page made');

  await go('rubric-maker');
  ok(/4 criteria · Total 16 points/.test(await txt()), 'rubric: 4 criteria, 16 points');
  await p.click('.seg button:has-text("5")'); await p.waitForTimeout(200); ok(/Exceeds \(4\)/.test(await txt()), 'rubric: 5 levels relabel points');
  await p.click('#tool button:text-is("Print")'); ok(/Total/.test(await printed(p)), 'rubric: print page made');

  await go('lined-paper');
  ok(await p.$$eval('.paper-prev line', l => l.length) > 20, 'paper: wide ruled lines drawn');
  await p.selectOption('#f-k', 'dot'); await p.waitForTimeout(200); ok(await p.$$eval('.paper-prev circle', l => l.length) > 500, 'paper: dot grid drawn');

  await go('word-search-maker');
  const ws = await p.evaluate(() => { const g = [...document.querySelectorAll('.ws span')].map(x => x.textContent), n = Math.sqrt(g.length), words = document.querySelector('.ws-w').textContent.trim().split(/\s+/), grid = []; for (let i = 0; i < n; i++) grid.push(g.slice(i * n, i * n + n).join(''));
    const cols = []; for (let j = 0; j < n; j++) cols.push(grid.map(r => r[j]).join('')); const diag = []; for (let k = -n; k < n; k++) { let s = ''; for (let i = 0; i < n; i++) { const j = i + k; if (j >= 0 && j < n) s += grid[i][j]; } diag.push(s); }
    const all = grid.concat(cols, diag).join('|'); return {n, missing: words.filter(w => !all.includes(w))}; });
  ok(ws.n === 12 && !ws.missing.length, 'word search: every word really is in the grid (' + JSON.stringify(ws.missing) + ')');
  await p.click('text=Show answers'); ok(await p.$$eval('.ws span.on', s => s.length) > 30, 'word search: answer key highlights');

  await go('vocab-quiz-maker');
  const vq = await p.evaluate(() => { const rows = [...document.querySelectorAll('#tool table tbody tr')].map(tr => [...tr.cells].map(c => c.textContent)); const ans = document.querySelector('#tool .note').textContent.replace('Answers: ', '').split(', ').map(x => x.split(' ')[1]); return {rows, ans}; });
  const src = {abundant: 'more than enough', brief: 'short in time', cautious: 'careful to avoid danger', declare: 'to say something firmly', eager: 'wanting to do something very much', fragile: 'easily broken'};
  const right = vq.rows.every((r, i) => { const w = r[0].replace(/^\d+\.\s*/, ''), L = vq.ans[i], row = vq.rows.find(x => x[2].startsWith(L + '. ')); return row && row[2].slice(3) === src[w]; });
  ok(vq.rows.length === 6 && right, 'vocab quiz: answer key matches each word to its meaning');

  await go('word-scramble-maker'); await p.click('text=Try an example'); await p.waitForTimeout(300);
  const sc = await p.evaluate(() => document.querySelector('#tool textarea[readonly]').value);
  ok(/1\. [A-Z]+/.test(sc) && /Answers: 1 planet/.test(sc) && !/PLANET\s/.test(sc.split('\n')[0]), 'scramble: words scrambled with key');

  await go('class-grades'); await p.click('text=Try an example'); await p.waitForTimeout(300);
  let t = await txt(); ok(/Class average\s*79%/.test(t), 'class grades: average 79% (Ava 92, Ben 78 … Hiro 55)');
  ok(/A 2 · B 2 · C 2 · D 1 · F 1/.test(t), 'class grades: 2 A, 2 B, 2 C, 1 D, 1 F');

  await go('noise-meter');
  await p.click('button:has-text("Start")'); await p.waitForTimeout(1500);
  ok(/Good|Getting loud|Too loud/.test(await p.textContent('.nm')), 'noise meter: reads the (fake) microphone');
  await p.click('button:has-text("Stop")');

  await go('attendance-sheet');
  ok(await p.$$eval('#tool table th', t => t.length) === 11, 'attendance: name + 10 school days');
  await p.click('#tool button:text-is("Print")'); ok(/Ava/.test(await printed(p)), 'attendance: print page made');

  await go('lesson-plan-maker'); ok(/Total time: 45 minutes/.test(await txt()), 'lesson plan: adds step minutes (45)');
  await go('mla-heading'); await p.fill('#f-d', '2026-12-15'); await p.waitForTimeout(200); t = await txt(); ok(/15 December 2026/.test(t) && /Lee 1/.test(t), 'MLA: date "15 December 2026", header "Lee 1"');

  await go('graphing-calculator'); t = await p.textContent('#tool .note:nth-of-type(1)').catch(() => '');
  const gv = await p.evaluate(() => document.querySelectorAll('#tool .box')[1].innerText);
  ok(/x\^2 - 3 → 1\b/.test(gv) && /2x \+ 1 → 5\b/.test(gv), 'graph: at x=2, x^2-3 = 1 and 2x+1 = 5');
  await p.fill('input[aria-label="Equation 3"]', 'sin(pi/2)+x'); await p.fill('input[aria-label="Value at x"]', '0'); await p.waitForTimeout(300);
  ok(/sin\(pi\/2\)\+x → 1\b/.test(await p.evaluate(() => document.querySelectorAll('#tool .box')[1].innerText)), 'graph: sin(pi/2)+x at 0 = 1');
  await p.fill('input[aria-label="Equation 3"]', '2x+*'); await p.waitForTimeout(300); ok(/Equation 3/.test(await p.textContent('#tool .err')), 'graph: bad equation shows a plain error');

  await go('spelling-practice'); await p.click('text=Start the test'); await p.waitForTimeout(300);
  for (let i = 0; i < 6; i++) { await p.fill('input[aria-label="Type the word"]', i < 5 ? await p.evaluate(() => 'x') : 'x'); await p.keyboard.press('Enter'); await p.waitForTimeout(800); }
  ok(/Score: 0 of 6/.test(await txt()), 'spelling: scores a full test');

  await go('assignment-tracker'); await p.fill('input[aria-label="Assignment"]', 'Read chapter 4'); await p.click('button:has-text("Add")'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(300); ok(/Read chapter 4/.test(await txt()) && /Tomorrow/.test(await txt()), 'homework: saved across reloads, due tomorrow');

  await go('todo-list'); await p.fill('input[aria-label="New task"]', 'Buy milk'); await p.keyboard.press('Enter'); await p.fill('input[aria-label="New task"]', 'Call mom'); await p.keyboard.press('Enter');
  await p.click('button[aria-label="Done: Buy milk"]'); await p.reload(); await p.waitForTimeout(300); ok(/1 to do · 1 done/.test(await txt()), 'to-do: add, tick, survives reload');

  await go('quick-notes'); await p.fill('textarea[aria-label="Note"]', 'Locker code 12-34-56'); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(300);
  ok((await p.inputValue('textarea[aria-label="Note"]')) === 'Locker code 12-34-56', 'notes: saved across reload');

  await go('habit-tracker'); await p.click('.hab:first-child .hab-d button:nth-child(7)'); await p.click('.hab:first-child .hab-d button:nth-child(6)'); await p.waitForTimeout(200);
  ok(/2 day streak/.test(await txt()), 'habits: two days in a row = 2 day streak');

  await go('pros-and-cons'); ok(/pros win 12 to 5/.test(await txt()), 'pros and cons: 12 to 5');
  await go('gift-budget'); await p.click('text=Try an example'); await p.waitForTimeout(300); t = await txt();
  ok(/\$220\.00/.test(t) && /\$30\.00/.test(t) && /\$100\.00/.test(t), 'gift budget: total 220, left 30, bought 100');
  await go('packing-list'); ok(/Underwear \(5\)/.test(await txt()), 'packing: 4 days = 5 underwear');
  await go('thank-you-note'); ok(/Dear Aunt Rosa/.test(await p.inputValue('#tool textarea')), 'thank-you: note written');
  await go('school-absence-note'); ok(/Please excuse Maya Brooks/.test(await txt()), 'absence note written');
  await go('permission-slip-maker'); await p.click('#tool button:text-is("Print (2 per page)")'); ok(((await printed(p)).match(/Permission slip/g) || []).length === 2, 'permission slip: two per page');
  await go('reading-speed-test'); await p.click('text=Start reading'); await p.waitForTimeout(1200); await p.click('text=I\'m done'); ok(/words per minute/.test(await txt()), 'reading speed: wpm shown');

  ok(!errs.length, 'no page errors ' + JSON.stringify(errs));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await b.close();
})();
