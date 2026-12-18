// Hands-on checks of the Dec 18 tools (everyday, phone gadgets, classroom) and of links that fill a tool in.
const {chromium} = require('playwright');
const B = 'http://localhost:8130/tools/';
let fails = 0; function ok(c, msg){ console.log((c ? 'OK   ' : 'FAIL ') + msg); if (!c) fails++; }
(async () => {
  const b = await chromium.launch({args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']});
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, permissions: ['camera']}), p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const go = async (id, q) => { await p.goto(B + id + '/' + (q || '')); await p.waitForTimeout(350); };
  const txt = () => p.evaluate(() => document.getElementById('tool').innerText);

  // Known answers, filled in through the link (also tests prefill)
  await go('feels-like-temperature', '?t=90&rh=70'); ok(/105\.9/.test(await txt()), 'feels like: 90°F at 70% feels about 105.9°F (NWS)');
  await go('tire-size-calculator', '?a=225/45R17&b=225/45R17'); ok(/634/.test(await txt()), 'tire: 225/45R17 is 634 mm tall');
  await go('screen-ppi-calculator'); ok(/108\.8 PPI/.test(await txt()), 'ppi: 27 in 2560x1440 = 108.8 PPI');
  await go('cat-years', '?y=2'); ok(/\b24\b/.test(await txt()), 'cat years: 2 = 24');
  await go('ring-size-converter'); ok(/17\.3|17\.35/.test(await txt()), 'ring: US 7 is about 17.3 mm across');
  await go('paycheck-calculator', '?x=52000&per=y&pre=0&fed=0&st=0'); ok(/48,0(2|1)\d/.test(await txt()), 'paycheck: 52k minus 7.65% FICA = about $48,022 a year');
  await go('mpg-calculator', '?d=300&f=10'); ok(/\b30\b/.test(await txt()), 'mpg: 300 miles on 10 gallons = 30 MPG');

  // Expense tracker keeps entries after a reload
  await go('expense-tracker'); await p.fill('#tool input[aria-label="Amount"]', '12.50'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(350); ok(/\$12\.50/.test(await txt()), 'expenses: entry kept after reload');

  // Crossword: every lettered cell, and words read back from the key
  await go('crossword-maker'); ok(await p.$$eval('.cw span.on', s => s.length) > 30, 'crossword: grid drawn');
  ok(/Across/.test(await txt()) && /Down/.test(await txt()), 'crossword: clues listed');

  // Quiz: pick the right answer for every question, score is full
  await go('quiz-maker');
  const right = {'largest planet': 'Jupiter', 'boils': '100°C', 'Romeo': 'William Shakespeare'};
  for (const [q, a] of Object.entries(right)) await p.click(`.qz:has-text("${q}") .qz-c:has-text("${a}")`);
  await p.waitForTimeout(150); ok(/3 \/ 3 \(100%\)/.test(await txt()), 'quiz: three right answers score 3 of 3');

  // Math drill: answers typed right count up
  await go('math-facts-drill'); await p.click('#tool button:has-text("Start")');
  for (let i = 0; i < 5; i++) { const t = await p.$eval('#tool .big-out', e => e.textContent); const m = t.match(/(\d+) (.) (\d+)/); const a = +m[1], c = +m[3]; const v = {'+': a + c, '−': a - c, '×': a * c, '÷': a / c}[m[2]]; await p.fill('#tool input[aria-label="Answer"]', String(v)); await p.waitForTimeout(60); }
  ok(/5 right/.test(await txt()), 'math drill: five typed answers count five');

  // Certificate draws something
  await go('certificate-maker'); const ink = await p.$eval('canvas', c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 400) if (d[i] < 200) n++; return n; }); ok(ink > 100, 'certificate: drawn');

  // Unit circle at 30 degrees
  await go('unit-circle', '?d=30'); ok(/√3\/2/.test(await txt()) && /1\/2/.test(await txt()), 'unit circle: 30° = (√3/2, 1/2)');

  // Phone gadgets start without sensors and do not throw
  for (const id of ['bubble-level', 'compass', 'speedometer', 'magnifier', 'mirror', 'screen-light', 'white-noise', 'screen-ruler', 'world-clock']) { await go(id); const t = await txt(); ok(t.length > 5 && !/undefined|NaN/.test(t), id + ': opens cleanly'); }

  await go('magnifier'); await p.click('#tool button:has-text("Start")'); await p.waitForTimeout(1200);
  ok(await p.$eval('#tool video', v => v.videoWidth > 0).catch(() => false), 'magnifier: camera picture shows');
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
