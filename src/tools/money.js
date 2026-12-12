/* Money and work tools */
(function(){
var add = TB.add.bind(TB);
function pmt(P, r, n){ return r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n; }

add({id: 'tip-calculator', name: 'Tip and split calculator', cat: 'money', ic: '🍽️', aud: 'sw', kw: 'tip calculator split bill gratuity restaurant per person',
  desc: 'Work out the tip and split the bill between friends in one step.', type: 'calc',
  fields: [{k: 'b', l: 'Bill', d: 64.50}, {k: 't', t: 'seg', l: 'Tip', d: 18, ch: [[0, '0%'], [10, '10%'], [15, '15%'], [18, '18%'], [20, '20%'], [25, '25%']]}, {k: 'p', t: 'int', l: 'People', d: 2}, {k: 'r', t: 'check', l: 'Round each share up', d: false}],
  run: function(v, h){ if (!(v.b >= 0)) return null; var tip = v.b * v.t / 100, tot = v.b + tip, p = Math.max(1, Math.round(v.p) || 1), each = tot / p; if (v.r) each = Math.ceil(each);
    return [['Each person pays', h.money(each)], ['Tip', h.money(tip), false], ['Total', h.money(v.r ? each * p : tot), false]]; }});

add({id: 'discount-calculator', name: 'Sale price calculator', cat: 'money', ic: '🏷️', aud: 'sw', kw: 'discount calculator percent off sale price savings coupon',
  desc: 'See the price after a discount and how much you save, including "extra % off" deals.', type: 'calc',
  fields: [{k: 'p', l: 'Price', d: 80}, {k: 'd', l: 'Discount', d: 25, u: '% off'}, {k: 'x', l: 'Extra discount (optional)', d: '', u: '% off'}, {k: 't', l: 'Sales tax (optional)', d: '', u: '%'}],
  run: function(v, h){ if (!(v.p >= 0)) return null; var a = v.p * (1 - (v.d || 0) / 100), b = isFinite(v.x) ? a * (1 - v.x / 100) : a, tax = isFinite(v.t) ? b * v.t / 100 : 0;
    return [['You pay', h.money(b + tax)], ['You save', h.money(v.p - b) + ' (' + h.n((v.p - b) / v.p * 100, 1) + '%)', false], tax ? ['Tax', h.money(tax), false] : null, isFinite(v.x) ? 'Two discounts stack: ' + v.d + '% then ' + v.x + '% is ' + h.n((1 - b / v.p) * 100, 1) + '% off in total, not ' + (v.d + v.x) + '%.' : null]; }});

add({id: 'sales-tax-calculator', name: 'Sales tax calculator', cat: 'money', ic: '🧾', aud: 'w', kw: 'sales tax vat gst add remove tax reverse calculator price before tax',
  desc: 'Add tax to a price, or take the tax back out of a total. Works for sales tax, VAT and GST.', type: 'calc',
  fields: [{k: 'p', l: 'Amount', d: 100}, {k: 'r', l: 'Tax rate', d: 8.25, u: '%'}, {k: 'm', t: 'seg', l: 'The amount is', d: 'pre', ch: [['pre', 'Before tax'], ['post', 'Tax included']]}],
  run: function(v, h){ if (!isFinite(v.p) || !isFinite(v.r)) return null; var pre = v.m === 'pre' ? v.p : v.p / (1 + v.r / 100), tax = pre * v.r / 100; return [[v.m === 'pre' ? 'Total with tax' : 'Price before tax', h.money(v.m === 'pre' ? pre + tax : pre)], ['Tax', h.money(tax), false]]; }});

add({id: 'loan-calculator', name: 'Loan payment calculator', cat: 'money', ic: '🏦', aud: 'w', kw: 'loan calculator monthly payment car loan personal loan interest amortization',
  desc: 'Monthly payment, total interest and a payoff table for a car loan, personal loan or any fixed-rate loan.', type: 'calc',
  fields: [{k: 'P', l: 'Loan amount', d: 25000}, {k: 'r', l: 'Interest rate', d: 7.5, u: '% a year'}, {k: 'y', l: 'Length', d: 5, u: 'years'}],
  run: function(v, h){ var n = Math.round(v.y * 12), r = v.r / 1200; if (!(v.P > 0 && n > 0 && v.r >= 0)) return null; var m = pmt(v.P, r, n), bal = v.P, rows = [], yi = 0, yp = 0;
    for (var i = 1; i <= n; i++) { var it = bal * r, pr = m - it; bal -= pr; yi += it; yp += pr; if (i % 12 === 0 || i === n) { rows.push(['Year ' + Math.ceil(i / 12), h.money(yp, 0), h.money(yi, 0), h.money(Math.max(0, bal), 0)]); yi = yp = 0; } }
    return [['Monthly payment', h.money(m)], ['Total interest', h.money(m * n - v.P), false], ['Total paid', h.money(m * n), false], {table: {head: ['', 'Principal', 'Interest', 'Left'], rows: rows}}]; }});

add({id: 'mortgage-calculator', name: 'Mortgage calculator', cat: 'money', ic: '🏠', aud: 'w', kw: 'mortgage payment calculator home loan down payment property tax insurance',
  desc: 'Your monthly home payment with taxes and insurance, from the price, down payment and rate.', type: 'calc',
  fields: [{k: 'price', l: 'Home price', d: 350000}, {k: 'down', l: 'Down payment', d: 20, u: '%'}, {k: 'r', l: 'Interest rate', d: 6.5, u: '%'}, {k: 'y', t: 'seg', l: 'Term', d: 30, ch: [[15, '15 years'], [20, '20 years'], [30, '30 years']]}, {k: 'tax', l: 'Property tax', d: 1.1, u: '% a year'}, {k: 'ins', l: 'Home insurance', d: 1500, u: 'a year'}, {k: 'hoa', l: 'HOA (optional)', d: '', u: 'a month'}],
  run: function(v, h){ var P = v.price * (1 - v.down / 100), n = v.y * 12, m = pmt(P, v.r / 1200, n), tx = v.price * (v.tax || 0) / 100 / 12, ins = (v.ins || 0) / 12, hoa = isFinite(v.hoa) ? v.hoa : 0; if (!(P > 0)) return null;
    return [['Monthly payment', h.money(m + tx + ins + hoa)], ['Loan payment', h.money(m), false], ['Property tax', h.money(tx), false], ['Insurance', h.money(ins), false], ['Loan amount', h.money(P, 0), false], ['Total interest', h.money(m * n - P, 0), false], v.down < 20 ? 'With less than 20% down, most lenders also add mortgage insurance (PMI), which isn\'t included here.' : null]; }});

add({id: 'compound-interest', name: 'Compound interest calculator', cat: 'money', ic: '📈', aud: 'sw', kw: 'compound interest savings growth investment calculator monthly contributions',
  desc: 'See how savings grow with regular deposits and compound interest, year by year.', type: 'calc',
  fields: [{k: 'p', l: 'Starting amount', d: 1000}, {k: 'm', l: 'Added each month', d: 200}, {k: 'r', l: 'Yearly return', d: 6, u: '%'}, {k: 'y', l: 'Years', d: 20}],
  run: function(v, h){ var n = Math.min(100, Math.round(v.y)), r = (v.r || 0) / 1200, bal = v.p || 0, put = bal, rows = []; if (!(n > 0)) return null;
    for (var i = 1; i <= n * 12; i++) { bal = bal * (1 + r) + (v.m || 0); put += v.m || 0; if (i % 12 === 0 && (n <= 10 || (i / 12) % Math.ceil(n / 10) === 0 || i === n * 12)) rows.push(['Year ' + i / 12, h.money(put, 0), h.money(bal, 0)]); }
    return [['After ' + n + ' years', h.money(bal, 0)], ['You put in', h.money(put, 0), false], ['Growth', h.money(bal - put, 0), false], {table: {head: ['', 'Put in', 'Worth'], rows: rows}}, 'Returns are never guaranteed; this assumes the same return every year.']; }});

add({id: 'savings-goal', name: 'Savings goal planner', cat: 'money', ic: '🎯', aud: 'sw', kw: 'how much to save per month goal planner by date vacation emergency fund',
  desc: 'How much do you need to put away each month or week to reach a goal by a date?', type: 'calc',
  fields: [{k: 'g', l: 'Goal', d: 3000}, {k: 'h', l: 'Saved already', d: 500}, {k: 'd', t: 'date', l: 'By', d: function(){ var x = new Date(); x.setMonth(x.getMonth() + 10); return x.toISOString().slice(0, 10); }}, {k: 'r', l: 'Interest (optional)', d: '', u: '% a year'}],
  run: function(v, h){ var end = new Date(v.d), mo = (end - new Date()) / 2629746000; if (!(mo > 0)) return [['Per month', 'Pick a date in the future']]; var need = v.g - (v.h || 0); if (need <= 0) return [['Per month', 'You\'re already there 🎉']];
    var r = isFinite(v.r) ? v.r / 1200 : 0, n = mo, per = r ? (v.g - (v.h || 0) * Math.pow(1 + r, n)) * r / (Math.pow(1 + r, n) - 1) : need / n;
    return [['Save each month', h.money(Math.max(0, per))], ['Each week', h.money(Math.max(0, per) * 12 / 52), false], ['Each day', h.money(Math.max(0, per) * 12 / 365), false], ['Months left', h.n(mo, 1), false]]; }});

add({id: 'salary-converter', name: 'Salary to hourly (and back)', cat: 'money', ic: '💵', aud: 'w', kw: 'salary to hourly hourly to salary annual income weekly monthly paycheck converter',
  desc: 'Turn any pay into hourly, daily, weekly, every-two-weeks, monthly and yearly amounts.', type: 'calc',
  fields: [{k: 'x', l: 'Pay', d: 52000}, {k: 'per', t: 'sel', l: 'Per', d: 'y', ch: [['h', 'Hour'], ['d', 'Day'], ['w', 'Week'], ['b', 'Two weeks'], ['m', 'Month'], ['y', 'Year']]}, {k: 'hrs', l: 'Hours a week', d: 40}, {k: 'wk', l: 'Weeks worked a year', d: 52}],
  run: function(v, h){ var H = v.hrs || 40, W = v.wk || 52, f = {h: H * W, d: W * H / 8 * 1, w: W, b: W / 2, m: 12, y: 1}; f.d = W * 5 * (H / 40); var yr = v.x * {h: H * W, d: W * 5 * (H / 40), w: W, b: W / 2, m: 12, y: 1}[v.per]; if (!isFinite(yr)) return null;
    return [['Yearly', h.money(yr, 0), v.per !== 'y'], ['Monthly', h.money(yr / 12), false], ['Every two weeks', h.money(yr / (W / 2)), false], ['Weekly', h.money(yr / W), false], ['Daily', h.money(yr / (W * 5 * (H / 40))), false], ['Hourly', h.money(yr / (H * W)), v.per === 'y'], 'Before taxes.']; }});

add({id: 'overtime-calculator', name: 'Overtime pay calculator', cat: 'money', ic: '⏰', aud: 'w', kw: 'overtime pay time and a half double time calculator weekly pay',
  desc: 'Your pay for the week with overtime at time and a half (or double time) after 40 hours.', type: 'calc',
  fields: [{k: 'r', l: 'Hourly rate', d: 22}, {k: 'h', l: 'Hours worked this week', d: 46}, {k: 'after', l: 'Overtime starts after', d: 40, u: 'hours'}, {k: 'x', t: 'seg', l: 'Overtime rate', d: 1.5, ch: [[1.5, '1.5×'], [2, '2×']]}],
  run: function(v, h){ var reg = Math.min(v.h, v.after), ot = Math.max(0, v.h - v.after); if (!isFinite(reg)) return null; return [['Pay this week', h.money(reg * v.r + ot * v.r * v.x)], ['Regular pay', h.money(reg * v.r) + ' (' + h.n(reg, 2) + ' h)', false], ['Overtime pay', h.money(ot * v.r * v.x) + ' (' + h.n(ot, 2) + ' h)', false], ['Overtime rate', h.money(v.r * v.x) + ' an hour', false], 'Before taxes. Overtime rules differ by state and country.']; }});

add({id: 'time-card-calculator', name: 'Time card calculator', cat: 'money', ic: '🕘', aud: 'w', kw: 'time card calculator hours worked timesheet clock in out breaks weekly total',
  desc: 'Enter clock-in and clock-out times for each day, minus breaks, to get total hours and pay.', type: 'custom',
  mount: function(root, h, st){
    var D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], s = st.get(), rows = s.rows || D.map(function(d, i){ return {i: i < 5 ? '09:00' : '', o: i < 5 ? '17:30' : '', b: i < 5 ? 30 : 0}; }), rate = h.el('input', {type: 'text', inputmode: 'decimal', value: s.rate || '', placeholder: 'optional', 'aria-label': 'Hourly rate'});
    var list = h.el('div', {class: 'list'}), res = h.el('div', {class: 'box'});
    function mins(t){ var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }
    function calc(){ var tot = 0; rows.forEach(function(r, k){ var a = mins(r.i), b = mins(r.o), m = 0; if (a != null && b != null) { m = b - a; if (m < 0) m += 1440; m -= +r.b || 0; } r.m = Math.max(0, m); tot += r.m; list.children[k].querySelector('b').textContent = r.m ? Math.floor(r.m / 60) + 'h ' + String(r.m % 60).padStart(2, '0') + 'm' : '—'; });
      st.set({rows: rows, rate: rate.value}); var R = h.num(rate.value); res.replaceChildren(h.stats([['Total hours', Math.floor(tot / 60) + 'h ' + String(tot % 60).padStart(2, '0') + 'm'], ['In decimal hours', h.n(tot / 60, 2), false], R > 0 ? ['Pay', h.money(tot / 60 * R), false] : null])); }
    D.forEach(function(d, k){ var r = rows[k], i = h.el('input', {type: 'time', value: r.i, 'aria-label': d + ' in'}), o = h.el('input', {type: 'time', value: r.o, 'aria-label': d + ' out'}), b = h.el('input', {type: 'text', inputmode: 'numeric', value: r.b, 'aria-label': d + ' break minutes'});
      [i, o, b].forEach(function(x){ x.addEventListener('input', function(){ r.i = i.value; r.o = o.value; r.b = b.value; calc(); }); });
      list.appendChild(h.el('div', {class: 'li', style: 'flex-wrap:wrap;gap:8px'}, h.el('span', {style: 'width:38px;font-weight:700', text: d}), h.el('div', {class: 'inp', style: 'flex:1 1 100px;min-height:44px'}, i), h.el('div', {class: 'inp', style: 'flex:1 1 100px;min-height:44px'}, o), h.el('div', {class: 'inp', style: 'flex:0 1 110px;min-height:44px'}, b, h.el('em', {text: 'min break'})), h.el('b', {style: 'min-width:66px;text-align:right'}))); });
    rate.addEventListener('input', calc);
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'lab', style: 'margin-bottom:8px', text: 'In · Out · Break'}), list, h.el('div', {class: 'f', style: 'margin-top:12px'}, h.el('span', {class: 'lab', text: 'Hourly rate'}), h.el('div', {class: 'inp'}, rate))), res); calc();
  }});

add({id: 'meeting-cost', name: 'Meeting cost calculator', cat: 'money', ic: '👥', aud: 'w', kw: 'meeting cost calculator how much does this meeting cost salary time',
  desc: 'How much does this meeting cost? People, average pay and length in, dollars out.', type: 'calc',
  fields: [{k: 'p', t: 'int', l: 'People', d: 8}, {k: 's', l: 'Average yearly pay', d: 75000}, {k: 'm', l: 'Length', d: 60, u: 'minutes'}, {k: 'w', t: 'seg', l: 'How often', d: 52, ch: [[1, 'Once'], [52, 'Weekly'], [260, 'Daily']]}],
  run: function(v, h){ var hourly = v.s / 2080 * 1.3, c = v.p * hourly * v.m / 60; if (!isFinite(c)) return null; return [['This meeting costs', h.money(c, 0)], v.w > 1 ? ['Per year', h.money(c * v.w, 0), false] : null, ['Per minute', h.money(c / v.m), false], 'Counts pay plus about 30% for benefits and overhead.']; }});

add({id: 'profit-margin', name: 'Profit margin and markup', cat: 'money', ic: '💹', aud: 'w', kw: 'profit margin calculator markup gross margin selling price cost',
  desc: 'From cost and price get margin, markup and profit. Or set a target margin to find your price.', type: 'calc',
  fields: [{k: 'm', t: 'seg', l: 'I know', d: 'both', ch: [['both', 'Cost and price'], ['mg', 'Cost and margin %'], ['mk', 'Cost and markup %']]}, {k: 'c', l: 'Cost', d: 12}, {k: 'p', l: 'Selling price', d: 20, show: function(o){ return o.m === 'both'; }}, {k: 'x', l: 'Percent', d: 40, u: '%', show: function(o){ return o.m !== 'both'; }}],
  run: function(v, h){ var p = v.m === 'both' ? v.p : v.m === 'mg' ? v.c / (1 - v.x / 100) : v.c * (1 + v.x / 100); if (!isFinite(p) || !v.c) return null; var pr = p - v.c;
    return [[v.m === 'both' ? 'Margin' : 'Selling price', v.m === 'both' ? h.n(pr / p * 100, 2) + '%' : h.money(p)], ['Profit', h.money(pr), false], ['Margin', h.n(pr / p * 100, 2) + '%', false], ['Markup', h.n(pr / v.c * 100, 2) + '%', false], 'Margin is profit ÷ price. Markup is profit ÷ cost.']; }});

add({id: 'break-even', name: 'Break-even calculator', cat: 'money', ic: '⚖️', aud: 'w', kw: 'break even point units sales fixed costs variable small business',
  desc: 'How many sales until you cover your costs? Enter fixed costs, price and cost per item.', type: 'calc',
  fields: [{k: 'f', l: 'Fixed costs', d: 5000, u: 'a month'}, {k: 'p', l: 'Price per item', d: 25}, {k: 'c', l: 'Cost per item', d: 10}],
  run: function(v, h){ var u = v.p - v.c; if (!(u > 0)) return [['Break-even', 'Price must be more than the cost per item']]; var n = v.f / u; return [['Sales to break even', h.n(Math.ceil(n), 0) + ' items'], ['In revenue', h.money(Math.ceil(n) * v.p, 0), false], ['Profit per item', h.money(u), false]]; }});

add({id: 'unit-price', name: 'Which is the better deal?', cat: 'money', ic: '🛒', aud: 'sw', kw: 'unit price comparison per ounce per item grocery best value bulk',
  desc: 'Compare two or three sizes by price per unit to see which pack is really cheaper.', type: 'calc',
  fields: [{k: 'a', l: 'A: price', d: 4.99}, {k: 'as', l: 'A: amount', d: 16}, {k: 'b', l: 'B: price', d: 8.49}, {k: 'bs', l: 'B: amount', d: 32}, {k: 'c', l: 'C: price (optional)', d: ''}, {k: 'cs', l: 'C: amount', d: ''}],
  run: function(v, h){ var L = [['A', v.a, v.as], ['B', v.b, v.bs], ['C', v.c, v.cs]].filter(function(x){ return x[1] > 0 && x[2] > 0; }).map(function(x){ return [x[0], x[1] / x[2]]; }); if (L.length < 2) return null; L.sort(function(p, q){ return p[1] - q[1]; });
    var r = [[L[0][0] + ' is the better deal', 'saves ' + h.n((1 - L[0][1] / L[1][1]) * 100, 1) + '% per unit']]; L.forEach(function(x){ r.push([x[0] + ' per unit', h.money(x[1], 4), false]); }); return r; }});

add({id: 'fuel-cost', name: 'Trip fuel cost', cat: 'money', ic: '⛽', aud: 'sw', kw: 'gas cost calculator road trip fuel mpg miles per gallon split',
  desc: 'How much will the gas for a trip cost, and what is each person\'s share?', type: 'calc',
  fields: [{k: 'u', t: 'seg', l: 'Units', d: 'us', ch: [['us', 'Miles, MPG, $/gal'], ['m', 'km, L/100 km, per L']]}, {k: 'd', l: 'Distance', d: 300}, {k: 'e', l: 'Fuel use', d: 28}, {k: 'p', l: 'Fuel price', d: 3.40}, {k: 'r', t: 'check', l: 'Round trip', d: false}, {k: 'n', t: 'int', l: 'People sharing', d: 1}],
  run: function(v, h){ var d = v.d * (v.r ? 2 : 1), fuel = v.u === 'us' ? d / v.e : d * v.e / 100, c = fuel * v.p; if (!isFinite(c)) return null; return [['Fuel cost', h.money(c)], v.n > 1 ? ['Each person', h.money(c / v.n), false] : null, ['Fuel needed', h.n(fuel, 1) + (v.u === 'us' ? ' gallons' : ' liters'), false]]; }});

add({id: 'budget-planner', name: '50/30/20 budget', cat: 'money', ic: '🪙', aud: 'sw', kw: 'budget calculator 50 30 20 rule monthly needs wants savings',
  desc: 'Split your take-home pay into needs, wants and savings with the simple 50/30/20 rule.', type: 'calc',
  fields: [{k: 'x', l: 'Take-home pay', d: 3800, u: 'a month'}, {k: 'n', l: 'Needs', d: 50, u: '%'}, {k: 'w', l: 'Wants', d: 30, u: '%'}, {k: 's', l: 'Savings and debt', d: 20, u: '%'}],
  run: function(v, h){ if (!(v.x > 0)) return null; var t = v.n + v.w + v.s; return [['Needs (rent, bills, food)', h.money(v.x * v.n / 100, 0)], ['Wants (fun, eating out)', h.money(v.x * v.w / 100, 0)], ['Savings and extra debt payments', h.money(v.x * v.s / 100, 0)], t !== 100 ? 'Your percents add to ' + t + '%, not 100%.' : 'Start here, then adjust to fit your life.']; }});

add({id: 'freelance-rate', name: 'Freelance rate calculator', cat: 'money', ic: '🧑‍💻', aud: 'cw', kw: 'freelance hourly rate calculator what to charge creator day rate contractor',
  desc: 'What should you charge? Start from the income you want, your costs and billable hours.', type: 'calc',
  fields: [{k: 'i', l: 'Income you want', d: 60000, u: 'a year'}, {k: 'c', l: 'Business costs', d: 6000, u: 'a year'}, {k: 't', l: 'Set aside for taxes', d: 25, u: '%'}, {k: 'h', l: 'Billable hours a week', d: 25}, {k: 'w', l: 'Weeks off a year', d: 4}],
  run: function(v, h){ var gross = (v.i + (v.c || 0)) / (1 - (v.t || 0) / 100), hrs = v.h * (52 - (v.w || 0)); if (!(hrs > 0)) return null; var r = gross / hrs;
    return [['Charge at least', h.money(r, 0) + ' an hour'], ['Day rate (8 h)', h.money(r * 8, 0), false], ['You need to bill', h.money(gross, 0) + ' a year', false], 'Billable hours are the ones a client pays for; admin, emails and pitching aren\'t.']; }});

add({id: 'credit-card-payoff', name: 'Credit card payoff', cat: 'money', ic: '💳', aud: 'sw', kw: 'credit card payoff calculator debt months to pay off interest apr',
  desc: 'How long until a card is paid off, and how much interest you\'ll pay, at your monthly payment.', type: 'calc',
  fields: [{k: 'b', l: 'Balance', d: 4000}, {k: 'r', l: 'APR', d: 24, u: '%'}, {k: 'p', l: 'Monthly payment', d: 200}],
  run: function(v, h){ var r = v.r / 1200, bal = v.b, m = 0, int = 0; if (!(bal > 0 && v.p > 0)) return null; if (v.p <= bal * r) return [['Payoff', 'Never at this payment'], 'Your payment is less than the interest each month (' + h.money(bal * r) + '). Pay more to make progress.'];
    while (bal > 0 && m < 1200) { var it = bal * r; int += it; bal = bal + it - v.p; m++; }
    var need24 = pmt(v.b, r, 24); return [['Paid off in', Math.floor(m / 12) + ' years ' + (m % 12) + ' months'], ['Interest paid', h.money(int), false], ['To be done in 2 years, pay', h.money(need24) + ' a month', false]]; }});

add({id: 'invoice-generator', name: 'Invoice maker', cat: 'money', ic: '🧾', aud: 'cw', kw: 'invoice generator free printable pdf freelancer bill template',
  desc: 'Make a clean invoice with your items, tax and total, then print it or save it as a PDF. Your details are remembered on this device.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), today = new Date(), due = new Date(Date.now() + 14 * 864e5), iso = function(d){ return d.toISOString().slice(0, 10); };
    var o = {from: s.from || 'Your name\nyour@email.com', to: '', no: s.no || 'INV-001', d: iso(today), due: iso(due), tax: s.tax || '', notes: s.notes || 'Thank you!', items: s.items || [{d: 'Video editing', q: 1, p: 250}]};
    var sheet = h.el('div', {class: 'box', style: 'background:#fff;color:#111;padding:28px'}), list = h.el('div', {class: 'list'});
    function M(x){ return h.money(x); }
    function draw(){
      var sub = o.items.reduce(function(a, i){ return a + (h.num(i.q) || 0) * (h.num(i.p) || 0); }, 0), tx = sub * (h.num(o.tax) || 0) / 100, E = h.esc;
      sheet.innerHTML = '<div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap"><div style="white-space:pre-line;font-weight:600">' + E(o.from) + '</div><div style="text-align:right"><div style="font-size:28px;font-weight:800;letter-spacing:-.02em">INVOICE</div><div>' + E(o.no) + '</div></div></div>' +
        '<div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;margin:22px 0"><div><div style="color:#777;font-size:13px">BILL TO</div><div style="white-space:pre-line">' + (E(o.to) || '<span style="color:#aaa">Client name</span>') + '</div></div><div style="text-align:right"><div><span style="color:#777">Date</span> ' + E(o.d) + '</div><div><span style="color:#777">Due</span> ' + E(o.due) + '</div></div></div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:15px"><thead><tr style="border-bottom:2px solid #111"><th style="text-align:left;padding:8px 4px">Item</th><th style="text-align:right;padding:8px 4px">Qty</th><th style="text-align:right;padding:8px 4px">Price</th><th style="text-align:right;padding:8px 4px">Amount</th></tr></thead><tbody>' +
        o.items.map(function(i){ var q = h.num(i.q) || 0, p = h.num(i.p) || 0; return '<tr style="border-bottom:1px solid #eee"><td style="padding:8px 4px">' + E(i.d || '') + '</td><td style="text-align:right;padding:8px 4px">' + q + '</td><td style="text-align:right;padding:8px 4px">' + M(p) + '</td><td style="text-align:right;padding:8px 4px">' + M(q * p) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<div style="margin-left:auto;max-width:260px;margin-top:14px"><div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>' + M(sub) + '</span></div>' + (tx ? '<div style="display:flex;justify-content:space-between"><span>Tax (' + E(o.tax) + '%)</span><span>' + M(tx) + '</span></div>' : '') + '<div style="display:flex;justify-content:space-between;font-size:20px;font-weight:800;border-top:2px solid #111;margin-top:6px;padding-top:6px"><span>Total</span><span>' + M(sub + tx) + '</span></div></div>' +
        (o.notes ? '<p style="margin-top:26px;color:#555;white-space:pre-line">' + E(o.notes) + '</p>' : '');
      st.set({from: o.from, no: o.no, tax: o.tax, notes: o.notes, items: o.items});
    }
    function items(){ list.replaceChildren(); o.items.forEach(function(it, k){ var line = h.el('div', {class: 'li', style: 'flex-wrap:wrap;gap:8px'}); [['d', 'Item', 3, 'text'], ['q', 'Qty', 1, 'decimal'], ['p', 'Price', 1, 'decimal']].forEach(function(c){ var x = h.el('input', {type: 'text', inputmode: c[3], value: it[c[0]], placeholder: c[1], 'aria-label': c[1]}); x.addEventListener('input', function(){ it[c[0]] = x.value; draw(); }); line.appendChild(h.el('div', {class: 'inp', style: 'flex:' + c[2] + ' 1 70px;min-height:44px'}, x)); }); line.appendChild(h.el('button', {class: 'btn g sm', type: 'button', text: '✕', 'aria-label': 'Remove', onclick: function(){ o.items.splice(k, 1); items(); draw(); }})); list.appendChild(line); }); }
    var f = h.form([{k: 'from', t: 'area', l: 'From (you)', rows: 3}, {k: 'to', t: 'area', l: 'Bill to', rows: 3}, {k: 'no', t: 'text', l: 'Invoice number'}, {k: 'd', t: 'date', l: 'Date'}, {k: 'due', t: 'date', l: 'Due'}, {k: 'tax', l: 'Tax', u: '%'}, {k: 'notes', t: 'area', l: 'Notes (payment details, thanks)', rows: 2}], o, draw, null);
    root.append(h.el('div', {class: 'box noprint'}, f, h.el('div', {class: 'lab', style: 'margin:14px 0 8px', text: 'Items'}), list, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g', type: 'button', text: '+ Add item', onclick: function(){ o.items.push({d: '', q: 1, p: ''}); items(); draw(); }}))), sheet,
      h.el('div', {class: 'btns noprint'}, h.el('button', {class: 'btn', type: 'button', text: 'Print or save as PDF', onclick: function(){ window.print(); }})), h.el('p', {class: 'note noprint', text: 'In the print screen, choose "Save as PDF" (on iPhone: tap Share, then Save to Files).'}));
    items(); draw();
  }});

add({id: 'email-signature', name: 'Email signature maker', cat: 'money', ic: '📇', aud: 'cw', kw: 'email signature generator gmail outlook professional html signature',
  desc: 'Make a tidy email signature with your name, role, phone and links, then paste it into Gmail, Outlook or Apple Mail.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'n', d: 'Alex Rivera'}, {k: 'r', d: 'Video Editor'}, {k: 'c', d: ''}, {k: 'p', d: ''}, {k: 'e', d: 'alex@example.com'}, {k: 'w', d: 'example.com'}, {k: 'col', d: '#ff6a3d'}], st.get());
    var pv = h.el('div', {class: 'box', style: 'background:#fff;color:#111'});
    function html(){ var E = h.esc, l = function(u){ return /^https?:/.test(u) ? u : 'https://' + u; }; return '<table cellpadding="0" cellspacing="0" style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#222;line-height:1.4"><tr><td style="border-left:3px solid ' + E(o.col) + ';padding-left:12px"><div style="font-size:16px;font-weight:bold;color:#111">' + E(o.n) + '</div>' + (o.r || o.c ? '<div style="color:#555">' + E([o.r, o.c].filter(Boolean).join(' · ')) + '</div>' : '') + '<div style="margin-top:4px">' + [o.p ? '<a href="tel:' + E(o.p.replace(/[^\d+]/g, '')) + '" style="color:#222;text-decoration:none">' + E(o.p) + '</a>' : '', o.e ? '<a href="mailto:' + E(o.e) + '" style="color:' + E(o.col) + ';text-decoration:none">' + E(o.e) + '</a>' : '', o.w ? '<a href="' + E(l(o.w)) + '" style="color:' + E(o.col) + ';text-decoration:none">' + E(o.w.replace(/^https?:\/\//, '')) + '</a>' : ''].filter(Boolean).join(' &nbsp;|&nbsp; ') + '</div></td></tr></table>'; }
    function draw(){ pv.innerHTML = html(); }
    root.append(h.el('div', {class: 'box'}, h.form([{k: 'n', t: 'text', l: 'Name'}, {k: 'r', t: 'text', l: 'Role'}, {k: 'c', t: 'text', l: 'Company'}, {k: 'p', t: 'tel', l: 'Phone'}, {k: 'e', t: 'email', l: 'Email'}, {k: 'w', t: 'text', l: 'Website'}, {k: 'col', t: 'color', l: 'Accent color'}], o, draw, st)), pv,
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Copy signature', onclick: function(){ var t = html(); if (window.ClipboardItem && navigator.clipboard.write) navigator.clipboard.write([new ClipboardItem({'text/html': new Blob([t], {type: 'text/html'}), 'text/plain': new Blob([pv.textContent], {type: 'text/plain'})})]).then(function(){ h.toast('Copied ✓ Paste it in your mail settings'); }, function(){ h.copy(t); }); else h.copy(t); }}), h.el('button', {class: 'btn g', type: 'button', text: 'Copy HTML code', onclick: function(){ h.copy(html()); }})),
      h.el('p', {class: 'note', text: 'Gmail: Settings › See all settings › Signature › paste. Outlook: Settings › Mail › Compose › Signature. iPhone Mail: Settings › Apps › Mail › Signature.'}));
    draw();
  }});
})();
