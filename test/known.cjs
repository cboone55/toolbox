// Known-answer checks: type real values, compare with answers worked out by hand.
const {chromium} = require('playwright');
const B = 'http://localhost:8130/tools/';
// [tool, {field key: value}, text that must appear in the result]
const CASES = [
  ['percentage-calculator', null, null],
  ['tip-calculator', {bill: 64.5, tip: 18}, '11.61'],
  ['discount-calculator', null, null],
  ['stacked-discount', {p: 80, a: 20, b: 15}, '54.40'],
  ['stacked-discount', {p: 80, a: 20, b: 15}, '32%'],
  ['easy-grader', {q: 25, w: 3}, '88%'],
  ['class-rank-percentile', {r: 15, n: 320}, '4.7%'],
  ['words-to-pages', {w: 1000}, '3.6'],
  ['bmi-calculator', null, null],
  ['loan-calculator', null, null],
  ['gpa-calculator', null, null],
  ['final-grade-calculator', null, null],
  ['age-calculator', null, null],
  ['quadratic-solver', null, null],
  ['pythagorean-theorem', null, null],
  ['sales-tax-calculator', null, null],
  ['compound-interest', null, null],
  ['unit-price', null, null],
  ['fraction-calculator', null, null],
  ['average-calculator', null, null],
];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({viewport: {width: 390, height: 844}});
  for (const [id, vals, want] of CASES) {
    await p.goto(B + id + '/'); await p.waitForTimeout(200);
    if (vals) for (const k in vals) { const e = await p.$('#f-' + k); if (!e) { console.log('NOFIELD', id, k); continue; } await e.fill(String(vals[k])); }
    await p.waitForTimeout(300);
    const t = await p.evaluate(() => document.querySelector('#tool .res').innerText.replace(/\s+/g, ' '));
    console.log(want ? (t.includes(want) ? 'OK  ' : 'BAD ') : 'SEE ', id, want || '', '|', t.slice(0, 170));
  }
  await b.close();
})();
