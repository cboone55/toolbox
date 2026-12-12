/* Health & fitness tools. Standard published formulas only; every result says it is an estimate, not medical advice. */
(function(){
var add = TB.add.bind(TB);
var NOTE = 'An estimate from a standard formula, not medical advice.';
var UNIT = {k: 'u', t: 'seg', l: 'Units', d: 'i', ch: [['i', 'lb, ft, in'], ['m', 'kg, cm']]};
var isM = function(o){ return o.u === 'm'; }, isI = function(o){ return o.u !== 'm'; };
var HW = [UNIT,
  {k: 'ft', l: 'Height', d: 5, u: 'ft', t: 'int', show: isI}, {k: 'inch', l: '', d: 9, u: 'in', show: isI}, {k: 'lb', l: 'Weight', d: 165, u: 'lb', show: isI},
  {k: 'cm', l: 'Height', d: 175, u: 'cm', show: isM}, {k: 'kg', l: 'Weight', d: 75, u: 'kg', show: isM}];
function hw(v){ return v.u === 'm' ? {cm: v.cm, kg: v.kg} : {cm: ((v.ft || 0) * 12 + (v.inch || 0)) * 2.54, kg: v.lb * 0.45359237}; }
function wt(kg, v, h){ return v.u === 'm' ? h.n(kg, 1) + ' kg' : h.n(kg / 0.45359237, 1) + ' lb'; }
var SEX = {k: 'sex', t: 'seg', l: 'Sex', d: 'f', ch: [['f', 'Female'], ['m', 'Male']]};
var AGE = {k: 'age', l: 'Age', d: 30, t: 'int', u: 'years'};
var ACT = {k: 'act', t: 'sel', l: 'Activity', d: '1.55', ch: [['1.2', 'Little or no exercise'], ['1.375', 'Light: 1 to 3 days a week'], ['1.55', 'Moderate: 3 to 5 days a week'], ['1.725', 'Hard: 6 to 7 days a week'], ['1.9', 'Very hard or a physical job']]};
function bmr(v, x){ return 10 * x.kg + 6.25 * x.cm - 5 * v.age + (v.sex === 'm' ? 5 : -161); }
function hms(s){ s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }
function secs(t){ var p = String(t).trim().split(':').map(Number); if (p.some(function(x){ return !isFinite(x); })) return NaN; return p.reduce(function(a, b){ return a * 60 + b; }, 0); }

add({id: 'bmi-calculator', name: 'BMI calculator', cat: 'health', ic: '⚖️', aud: 'a', kw: 'bmi body mass index calculator healthy weight range adult',
  desc: 'Body mass index for adults, with the healthy weight range for your height.', type: 'calc', fields: HW,
  run: function(v, h){ var x = hw(v); if (!(x.cm > 50 && x.kg > 10)) return null; var m = x.cm / 100, b = x.kg / (m * m), c = b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy weight' : b < 30 ? 'Overweight' : 'Obesity';
    return [['BMI', h.n(b, 1)], ['Category', c, false], ['Healthy range for your height', wt(18.5 * m * m, v, h) + ' to ' + wt(24.9 * m * m, v, h), false], 'BMI does not tell muscle from fat and is not used the same way for children or teens. ' + NOTE]; }});

add({id: 'calorie-calculator', name: 'Calorie calculator (TDEE)', cat: 'health', ic: '🔥', aud: 'a', kw: 'calories per day tdee bmr maintenance calories lose weight gain mifflin st jeor',
  desc: 'How many calories you burn a day, and rough targets to lose or gain weight.', type: 'calc', fields: [SEX, AGE].concat(HW, [ACT]),
  run: function(v, h){ var x = hw(v); if (!(x.cm > 50 && x.kg > 10 && v.age > 0)) return null; var b = bmr(v, x), t = b * +v.act;
    return [['Calories a day to stay the same', h.n(t, 0)], ['Resting (BMR)', h.n(b, 0), false], ['Lose about 0.5 kg (1 lb) a week', h.n(t - 500, 0), false], ['Gain slowly', h.n(t + 300, 0), false], 'Uses the Mifflin-St Jeor formula. ' + NOTE]; }});

add({id: 'bmr-calculator', name: 'BMR calculator', cat: 'health', ic: '🫀', aud: 'a', kw: 'bmr basal metabolic rate resting calories calculator',
  desc: 'Your basal metabolic rate: the calories your body uses at rest.', type: 'calc', fields: [SEX, AGE].concat(HW),
  run: function(v, h){ var x = hw(v); if (!(x.cm > 50 && x.kg > 10 && v.age > 0)) return null; var b = bmr(v, x), hb = v.sex === 'm' ? 88.362 + 13.397 * x.kg + 4.799 * x.cm - 5.677 * v.age : 447.593 + 9.247 * x.kg + 3.098 * x.cm - 4.33 * v.age;
    return [['BMR (Mifflin-St Jeor)', h.n(b, 0) + ' kcal a day'], ['BMR (Harris-Benedict)', h.n(hb, 0) + ' kcal a day', false], NOTE]; }});

add({id: 'body-fat-calculator', name: 'Body fat calculator', cat: 'health', ic: '📏', aud: 'a', kw: 'body fat percentage tape measure waist neck hip calculator',
  desc: 'Estimate body fat from a tape measure: waist, neck, height (and hips for women).', type: 'calc',
  fields: [SEX, {k: 'u', t: 'seg', l: 'Units', d: 'in', ch: [['in', 'Inches'], ['cm', 'cm']]}, {k: 'ht', l: 'Height', d: 69}, {k: 'w', l: 'Waist (at the navel)', d: 34}, {k: 'n', l: 'Neck', d: 15}, {k: 'hip', l: 'Hips', d: 40, show: function(o){ return o.sex === 'f'; }}],
  run: function(v, h){ var f = v.u === 'cm' ? 1 / 2.54 : 1, H = v.ht * f, W = v.w * f, N = v.n * f, P = v.hip * f, bf;
    if (v.sex === 'm') { if (!(W > N)) return null; bf = 86.010 * Math.log10(W - N) - 70.041 * Math.log10(H) + 36.76; }
    else { if (!(W + P > N)) return null; bf = 163.205 * Math.log10(W + P - N) - 97.684 * Math.log10(H) - 78.387; }
    if (!isFinite(bf)) return null;
    return [['Body fat', h.n(Math.max(2, bf), 1) + '%'], 'Uses the Hodgdon-Beckett tape formula. Measure on bare skin, tape level, not pulled tight. ' + NOTE]; }});

add({id: 'ideal-weight', name: 'Ideal weight calculator', cat: 'health', ic: '🎯', aud: 'a', kw: 'ideal body weight calculator devine robinson miller healthy weight for height',
  desc: 'Ideal body weight for your height from four common formulas, side by side.', type: 'calc', fields: [SEX, {k: 'u', t: 'seg', l: 'Units', d: 'i', ch: [['i', 'ft, in'], ['m', 'cm']]}, {k: 'ft', l: 'Height', d: 5, t: 'int', u: 'ft', show: isI}, {k: 'inch', l: '', d: 9, u: 'in', show: isI}, {k: 'cm', l: 'Height', d: 175, u: 'cm', show: isM}],
  run: function(v, h){ var inch = v.u === 'm' ? v.cm / 2.54 : (v.ft || 0) * 12 + (v.inch || 0), o = inch - 60, m = v.sex === 'm'; if (!(inch > 48)) return null;
    var F = [['Devine', m ? 50 + 2.3 * o : 45.5 + 2.3 * o], ['Robinson', m ? 52 + 1.9 * o : 49 + 1.7 * o], ['Miller', m ? 56.2 + 1.41 * o : 53.1 + 1.36 * o], ['Hamwi', m ? 48 + 2.7 * o : 45.5 + 2.2 * o]];
    var mm = inch * 0.0254; return [['Healthy BMI range', wt(18.5 * mm * mm, v, h) + ' to ' + wt(24.9 * mm * mm, v, h)]].concat(F.map(function(x){ return [x[0], wt(x[1], v, h), false]; }), ['These formulas were made for dosing medicine, not as goals. ' + NOTE]); }});

add({id: 'water-intake', name: 'Water intake calculator', cat: 'health', ic: '💧', aud: 'a', kw: 'how much water should i drink a day hydration calculator',
  desc: 'A rough daily water target from your weight and how much you exercise.', type: 'calc',
  fields: [{k: 'u', t: 'seg', l: 'Units', d: 'i', ch: [['i', 'lb, oz'], ['m', 'kg, liters']]}, {k: 'w', l: 'Weight', d: 165}, {k: 'ex', l: 'Exercise a day', d: 30, u: 'min'}],
  run: function(v, h){ var kg = v.u === 'm' ? v.w : v.w * 0.45359237; if (!(kg > 10)) return null; var ml = kg * 33 + (v.ex || 0) / 30 * 350;
    return [['Drink about', v.u === 'm' ? h.n(ml / 1000, 1) + ' liters' : h.n(ml / 29.5735, 0) + ' oz'], ['Glasses (250 ml / 8 oz)', h.n(ml / 250, 0), false], 'Food gives you some water too. Drink more in heat. ' + NOTE]; }});

add({id: 'heart-rate-zones', name: 'Heart rate zone calculator', cat: 'health', ic: '❤️', aud: 'a', kw: 'heart rate zones max heart rate karvonen target training zones cardio',
  desc: 'Your five training heart rate zones from your age, and resting pulse if you know it.', type: 'calc', fields: [AGE, {k: 'rhr', l: 'Resting heart rate (optional)', d: '', u: 'bpm'}],
  run: function(v, h){ if (!(v.age > 0 && v.age < 110)) return null; var mx = 220 - v.age, r = isFinite(v.rhr) && v.rhr > 30 ? v.rhr : null, z = [[50, 60, 'Zone 1: easy'], [60, 70, 'Zone 2: steady'], [70, 80, 'Zone 3: tempo'], [80, 90, 'Zone 4: hard'], [90, 100, 'Zone 5: max']];
    var bpm = function(p){ return Math.round(r ? r + (mx - r) * p / 100 : mx * p / 100); };
    return [['Max heart rate', mx + ' bpm'], {table: {head: ['Zone', 'Range'], rows: z.map(function(x){ return [x[2], bpm(x[0]) + ' to ' + bpm(x[1]) + ' bpm']; })}}, (r ? 'Uses the Karvonen method with your resting pulse. ' : 'Uses 220 minus age. ') + NOTE]; }});

add({id: 'pace-calculator', name: 'Running pace calculator', cat: 'health', ic: '🏃', aud: 'a', kw: 'running pace calculator min per mile per km 5k 10k half marathon marathon time',
  desc: 'Pace per mile and per km from a distance and time, with split times for common races.', type: 'calc',
  fields: [{k: 'd', t: 'sel', l: 'Distance', d: '5', ch: [['5', '5K'], ['10', '10K'], ['21.0975', 'Half marathon'], ['42.195', 'Marathon'], ['1.609344', '1 mile'], ['x', 'Other']]}, {k: 'km', l: 'Distance in km', d: 8, show: function(o){ return o.d === 'x'; }}, {k: 't', t: 'text', l: 'Time (h:mm:ss)', d: '28:30'}],
  run: function(v, h){ var km = v.d === 'x' ? v.km : +v.d, s = secs(v.t); if (!(km > 0 && s > 0)) return null; var pk = s / km;
    return [['Pace per mile', hms(pk * 1.609344) + ' /mi'], ['Pace per km', hms(pk) + ' /km', false], ['Speed', h.n(km / s * 3600, 2) + ' km/h · ' + h.n(km / s * 3600 / 1.609344, 2) + ' mph', false],
      {table: {head: ['At this pace', 'Time'], rows: [['1 mile', hms(pk * 1.609344)], ['5K', hms(pk * 5)], ['10K', hms(pk * 10)], ['Half marathon', hms(pk * 21.0975)], ['Marathon', hms(pk * 42.195)]]}}]; }});

add({id: 'race-time-predictor', name: 'Race time predictor', cat: 'health', ic: '🏁', aud: 'a', kw: 'race time predictor riegel marathon prediction from 5k 10k half',
  desc: 'Predict your time for other race distances from one recent race (Riegel formula).', type: 'calc',
  fields: [{k: 'd', t: 'sel', l: 'Race you ran', d: '10', ch: [['5', '5K'], ['10', '10K'], ['21.0975', 'Half marathon'], ['42.195', 'Marathon'], ['1.609344', '1 mile']]}, {k: 't', t: 'text', l: 'Your time (h:mm:ss)', d: '52:00'}],
  run: function(v, h){ var d = +v.d, s = secs(v.t); if (!(s > 0)) return null; var R = [['1 mile', 1.609344], ['5K', 5], ['10K', 10], ['Half marathon', 21.0975], ['Marathon', 42.195]];
    return [{table: {head: ['Race', 'Predicted time'], rows: R.map(function(x){ return [x[0], hms(s * Math.pow(x[1] / d, 1.06))]; })}}, 'Predictions assume you train for the distance. Longer races are usually slower than this for newer runners.']; }});

add({id: 'calories-burned', name: 'Calories burned calculator', cat: 'health', ic: '🚴', aud: 'a', kw: 'calories burned walking running cycling swimming exercise met calculator',
  desc: 'Calories burned by walking, running, cycling, swimming and more, from your weight and time.', type: 'calc',
  fields: [{k: 'a', t: 'sel', l: 'Activity', d: '3.5', ch: [['3.5', 'Walking, moderate'], ['5', 'Walking, brisk'], ['8.3', 'Running, 5 mph (12 min/mi)'], ['9.8', 'Running, 6 mph (10 min/mi)'], ['11.5', 'Running, 7.5 mph (8 min/mi)'], ['6.8', 'Cycling, moderate'], ['10', 'Cycling, fast'], ['5.8', 'Swimming, easy'], ['9.8', 'Swimming, hard laps'], ['3.5', 'Weight lifting, light'], ['6', 'Weight lifting, hard'], ['7.3', 'Dancing, fast'], ['8', 'Basketball game'], ['7', 'Soccer, casual'], ['12.3', 'Jump rope'], ['5', 'Yoga, power'], ['3', 'Housework'], ['4', 'Gardening']]},
    {k: 'u', t: 'seg', l: 'Weight in', d: 'lb', ch: [['lb', 'lb'], ['kg', 'kg']]}, {k: 'w', l: 'Weight', d: 165}, {k: 'm', l: 'Time', d: 30, u: 'min'}],
  run: function(v, h){ var kg = v.u === 'kg' ? v.w : v.w * 0.45359237; if (!(kg > 0 && v.m > 0)) return null; var c = +v.a * 3.5 * kg / 200 * v.m;
    return [['Calories burned', h.n(c, 0)], ['Per hour', h.n(c / v.m * 60, 0), false], 'Uses MET values from the Compendium of Physical Activities. ' + NOTE]; }});

add({id: 'one-rep-max', name: 'One rep max calculator', cat: 'health', ic: '🏋️', aud: 'a', kw: '1rm one rep max calculator epley brzycki bench squat deadlift percentages',
  desc: 'Estimate your one rep max from a set you did, with a table of training percentages.', type: 'calc', fields: [{k: 'w', l: 'Weight lifted', d: 185}, {k: 'r', l: 'Reps done', d: 5, t: 'int'}],
  run: function(v, h){ if (!(v.w > 0 && v.r >= 1 && v.r <= 15)) return [['One rep max', 'Enter 1 to 15 reps']]; var e = v.r === 1 ? v.w : v.w * (1 + v.r / 30), b = v.w * 36 / (37 - v.r), m = (e + b) / 2;
    return [['Estimated 1RM', h.n(m, 0)], ['Epley', h.n(e, 0), false], ['Brzycki', h.n(b, 0), false], {table: {head: ['%', 'Weight', 'About reps'], rows: [[95, 2], [90, 4], [85, 6], [80, 8], [75, 10], [70, 12], [65, 15], [60, 18]].map(function(x){ return [x[0] + '%', h.n(m * x[0] / 100, 0), String(x[1])]; })}}, 'Same units as you entered.']; }});

add({id: 'protein-calculator', name: 'Protein calculator', cat: 'health', ic: '🥚', aud: 'a', kw: 'how much protein per day grams calculator muscle',
  desc: 'How many grams of protein a day for your weight and goal.', type: 'calc',
  fields: [{k: 'u', t: 'seg', l: 'Weight in', d: 'lb', ch: [['lb', 'lb'], ['kg', 'kg']]}, {k: 'w', l: 'Weight', d: 165}, {k: 'g', t: 'sel', l: 'Goal', d: '1.2', ch: [['0.8', 'General health'], ['1.2', 'Active, staying fit'], ['1.6', 'Building muscle'], ['1.8', 'Losing fat, keeping muscle']]}],
  run: function(v, h){ var kg = v.u === 'kg' ? v.w : v.w * 0.45359237; if (!(kg > 0)) return null; var g = kg * +v.g;
    return [['Protein a day', h.n(g, 0) + ' g'], ['Per meal (3 meals)', h.n(g / 3, 0) + ' g', false], ['Eggs that would take', h.n(g / 6, 0) + ' eggs (about 6 g each)', false], '0.8 g per kg is the adult minimum; active people often use more. ' + NOTE]; }});

add({id: 'macro-calculator', name: 'Macro calculator', cat: 'health', ic: '🥗', aud: 'a', kw: 'macros calculator protein carbs fat grams split diet',
  desc: 'Split a daily calorie target into grams of protein, carbs and fat.', type: 'calc',
  fields: [{k: 'c', l: 'Calories a day', d: 2000}, {k: 's', t: 'sel', l: 'Split', d: '30/40/30', ch: [['30/40/30', 'Balanced 30/40/30'], ['40/30/30', 'Higher protein 40/30/30'], ['25/50/25', 'Higher carb 25/50/25'], ['30/20/50', 'Lower carb 30/20/50']]}],
  run: function(v, h){ if (!(v.c > 0)) return null; var p = v.s.split('/').map(Number);
    return [['Protein', h.n(v.c * p[0] / 100 / 4, 0) + ' g'], ['Carbs', h.n(v.c * p[1] / 100 / 4, 0) + ' g'], ['Fat', h.n(v.c * p[2] / 100 / 9, 0) + ' g'], 'Protein and carbs have 4 calories a gram, fat has 9.']; }});

add({id: 'sleep-calculator', name: 'Sleep calculator', cat: 'health', ic: '😴', aud: 'a', kw: 'sleep calculator what time to go to bed wake up sleep cycles 90 minutes',
  desc: 'When to go to bed to wake up between sleep cycles, or when to wake if you sleep now.', type: 'calc',
  fields: [{k: 'm', t: 'seg', l: 'I want to', d: 'w', ch: [['w', 'Wake up at'], ['b', 'Go to bed at']]}, {k: 't', t: 'time', l: 'Time', d: '07:00'}, {k: 'f', l: 'Time to fall asleep', d: 15, u: 'min'}],
  run: function(v, h){ var p = String(v.t).split(':'); if (p.length < 2) return null; var base = (+p[0]) * 60 + (+p[1]), f = isFinite(v.f) ? v.f : 15, out = [];
    var fmt = function(m){ m = ((m % 1440) + 1440) % 1440; var d = new Date(2000, 0, 1, Math.floor(m / 60), m % 60); return d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}); };
    for (var c = 6; c >= 3; c--) out.push([c + ' cycles (' + h.n(c * 1.5, 1) + ' h)', v.m === 'w' ? 'Bed at ' + fmt(base - c * 90 - f) : 'Wake at ' + fmt(base + f + c * 90), c === 6 || c === 5]);
    return out.concat(['A sleep cycle is about 90 minutes. Adults need 7 or more hours.']); }});

add({id: 'due-date-calculator', name: 'Pregnancy due date calculator', cat: 'health', ic: '🤰', aud: 'a', kw: 'due date calculator pregnancy weeks pregnant last period naegele',
  desc: 'Estimated due date and how many weeks along, from the first day of the last period.', type: 'calc',
  fields: [{k: 'd', t: 'date', l: 'First day of last period', d: function(){ var x = new Date(); x.setDate(x.getDate() - 70); return x.toISOString().slice(0, 10); }}, {k: 'c', l: 'Cycle length', d: 28, u: 'days'}],
  run: function(v, h){ var d = new Date(v.d + 'T12:00'); if (isNaN(d)) return null; var c = isFinite(v.c) ? v.c : 28, due = new Date(d.getTime() + (280 + c - 28) * 864e5), now = new Date(), g = Math.floor((now - d) / 864e5) - (c - 28);
    var f = function(x){ return x.toLocaleDateString(undefined, {weekday: 'short', month: 'long', day: 'numeric', year: 'numeric'}); };
    return [['Estimated due date', f(due)], g >= 0 && g < 300 ? ['Weeks along today', Math.floor(g / 7) + ' weeks ' + (g % 7) + ' days', false] : null, ['End of first trimester', f(new Date(d.getTime() + (91 + c - 28) * 864e5)), false], ['End of second trimester', f(new Date(d.getTime() + (196 + c - 28) * 864e5)), false], 'Only about 1 in 20 babies arrive on the due date. Your doctor or midwife may use an ultrasound date instead.']; }});

add({id: 'steps-to-distance', name: 'Steps to miles and km', cat: 'health', ic: '👟', aud: 'a', kw: 'steps to miles steps to km how many steps in a mile stride length 10000 steps',
  desc: 'Turn a step count into miles, km and calories, using your height for stride length.', type: 'calc',
  fields: [{k: 's', l: 'Steps', d: 10000, t: 'int'}, {k: 'u', t: 'seg', l: 'Height in', d: 'in', ch: [['in', 'Inches'], ['cm', 'cm']]}, {k: 'ht', l: 'Height', d: 69}],
  run: function(v, h){ var cm = v.u === 'cm' ? v.ht : v.ht * 2.54; if (!(v.s > 0 && cm > 50)) return null; var km = v.s * cm * 0.414 / 100000;
    return [['Distance', h.n(km / 1.609344, 2) + ' mi'], ['Kilometers', h.n(km, 2) + ' km', false], ['Steps in a mile', h.n(160934.4 / (cm * 0.414), 0), false], 'Stride length is estimated as 41.4% of height.']; }});

add({id: 'waist-to-height', name: 'Waist-to-height ratio', cat: 'health', ic: '📐', aud: 'a', kw: 'waist to height ratio calculator whtr',
  desc: 'A simple check: is your waist less than half your height?', type: 'calc', fields: [{k: 'w', l: 'Waist', d: 32}, {k: 'ht', l: 'Height (same units)', d: 68}],
  run: function(v, h){ if (!(v.w > 0 && v.ht > 0)) return null; var r = v.w / v.ht; return [['Ratio', h.n(r, 2)], ['Rule of thumb', r < 0.5 ? 'Under 0.5: keep it up' : 'Over 0.5: worth talking to a doctor', false], NOTE]; }});

add({id: 'caffeine-calculator', name: 'Caffeine wear-off calculator', cat: 'health', ic: '☕', aud: 'a', kw: 'caffeine half life how long does caffeine last sleep coffee',
  desc: 'How much caffeine is still in your system hours later (about a 5-hour half-life).', type: 'calc',
  fields: [{k: 'mg', t: 'sel', l: 'Drink', d: '95', ch: [['95', 'Coffee, 8 oz (95 mg)'], ['63', 'Espresso shot (63 mg)'], ['47', 'Black tea, 8 oz (47 mg)'], ['28', 'Green tea, 8 oz (28 mg)'], ['34', 'Cola, 12 oz (34 mg)'], ['80', 'Energy drink, 8 oz (80 mg)'], ['160', 'Energy drink, 16 oz (160 mg)']]}, {k: 'n', l: 'How many', d: 1}, {k: 'hl', l: 'Half-life', d: 5, u: 'hours'}],
  run: function(v, h){ var t = +v.mg * (v.n || 1), hl = v.hl > 0 ? v.hl : 5; return [['Caffeine', h.n(t, 0) + ' mg'], {table: {head: ['After', 'Left'], rows: [2, 4, 6, 8, 10, 12].map(function(x){ return [x + ' hours', h.n(t * Math.pow(0.5, x / hl), 0) + ' mg']; })}}, 'Half-life ranges from about 2 to 10 hours between people. Adults are advised to stay under 400 mg a day.']; }});

add({id: 'calorie-deficit-planner', name: 'Weight goal date planner', cat: 'health', ic: '📆', aud: 'a', kw: 'weight loss goal date calorie deficit how long to lose weight',
  desc: 'How long a goal takes at a daily calorie deficit, and the date you would get there.', type: 'calc',
  fields: [{k: 'u', t: 'seg', l: 'Units', d: 'lb', ch: [['lb', 'lb'], ['kg', 'kg']]}, {k: 'a', l: 'Weight to lose', d: 10}, {k: 'd', l: 'Daily deficit', d: 500, u: 'kcal'}],
  run: function(v, h){ if (!(v.a > 0 && v.d > 0)) return null; var kcal = v.a * (v.u === 'kg' ? 7700 : 3500), days = kcal / v.d, end = new Date(Date.now() + days * 864e5);
    return [['Goal date', end.toLocaleDateString(undefined, {month: 'long', day: 'numeric', year: 'numeric'})], ['Weeks', h.n(days / 7, 1), false], v.d > 1000 ? 'More than 1,000 calories a day below your needs is hard to keep up; check with a doctor.' : 'Real progress is rarely a straight line. ' + NOTE]; }});

add({id: 'plate-calculator', name: 'Barbell plate calculator', cat: 'health', ic: '🏋️‍♀️', aud: 'a', kw: 'barbell plate calculator plates per side loading lb kg',
  desc: 'Which plates to put on each side of the bar to hit a target weight.', type: 'calc',
  fields: [{k: 'u', t: 'seg', l: 'Units', d: 'lb', ch: [['lb', 'lb'], ['kg', 'kg']]}, {k: 't', l: 'Target weight', d: 225}, {k: 'b', l: 'Bar weight', d: 45}],
  run: function(v, h){ var P = v.u === 'kg' ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5], side = (v.t - v.b) / 2, out = [], left = side; if (!(side >= 0)) return [['Plates per side', 'Target is less than the bar']];
    P.forEach(function(p){ var c = Math.floor((left + 1e-9) / p); if (c) { out.push(c + ' × ' + p); left -= c * p; } });
    return [['Each side', out.length ? out.join(' + ') : 'Just the bar'], left > 0.01 ? ['Left over', h.n(left * 2, 2) + ' ' + v.u + ' (no plate that small)', false] : null, ['Total', h.n(v.t - left * 2, 2) + ' ' + v.u, false]]; }});

add({id: 'lean-body-mass', name: 'Lean body mass calculator', cat: 'health', ic: '💪', aud: 'a', kw: 'lean body mass calculator boer formula fat free mass',
  desc: 'Estimate your lean body mass (everything but fat) from height and weight.', type: 'calc', fields: [SEX].concat(HW),
  run: function(v, h){ var x = hw(v); if (!(x.cm > 50 && x.kg > 10)) return null; var l = v.sex === 'm' ? 0.407 * x.kg + 0.267 * x.cm - 19.2 : 0.252 * x.kg + 0.473 * x.cm - 48.3;
    return [['Lean body mass', wt(l, v, h)], ['Body fat (by difference)', h.n((1 - l / x.kg) * 100, 0) + '%', false], 'Uses the Boer formula. ' + NOTE]; }});

add({id: 'breathing-exercise', name: 'Box breathing timer', cat: 'health', ic: '🫁', aud: 'a', kw: 'box breathing 4 7 8 breathing exercise calm down anxiety timer',
  desc: 'A calm, guided breathing timer: box breathing, 4-7-8, or your own counts.', type: 'custom',
  mount: function(root, h, st){
    var P = {box: [4, 4, 4, 4], '478': [4, 7, 8, 0], calm: [4, 0, 6, 0]}, s = st.get(), mode = s.m || 'box', run = 0, t0, timer;
    var ring = h.el('div', {style: 'width:200px;height:200px;margin:16px auto;border-radius:50%;display:grid;place-items:center;background:var(--card2);border:2px solid var(--line);transition:transform 1s linear;font-size:22px;font-weight:700;text-align:center'}, 'Ready');
    var sub = h.el('p', {class: 'note', style: 'text-align:center;min-height:1.4em'});
    var seg = h.el('div', {class: 'seg', role: 'group', 'aria-label': 'Pattern'});
    [['box', 'Box 4-4-4-4'], ['478', '4-7-8'], ['calm', 'Calm 4-6']].forEach(function(x){ var b = h.el('button', {type: 'button', 'aria-pressed': x[0] === mode ? 'true' : 'false', text: x[1], onclick: function(){ mode = x[0]; st.set({m: mode}); seg.querySelectorAll('button').forEach(function(y){ y.setAttribute('aria-pressed', y === b ? 'true' : 'false'); }); }}); seg.appendChild(b); });
    var btn = h.el('button', {class: 'btn', type: 'button', text: 'Start', style: 'width:100%', onclick: function(){ if (run) stop(); else start(); }});
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function start(){ run = 1; btn.textContent = 'Stop'; t0 = Date.now(); tick(); timer = setInterval(tick, 250); }
    function stop(){ run = 0; clearInterval(timer); btn.textContent = 'Start'; ring.textContent = 'Ready'; ring.style.transform = 'none'; sub.textContent = ''; }
    function tick(){ var p = P[mode], tot = p[0] + p[1] + p[2] + p[3], e = ((Date.now() - t0) / 1000) % tot, names = ['Breathe in', 'Hold', 'Breathe out', 'Hold'], i = 0, acc = 0;
      while (i < 4 && e >= acc + p[i]) { acc += p[i]; i++; } var left = Math.ceil(acc + p[i] - e); ring.textContent = names[i] + '\n' + left;
      ring.style.whiteSpace = 'pre-line'; if (!reduce) ring.style.transform = 'scale(' + (i === 0 ? 0.8 + 0.3 * (e - acc) / p[0] : i === 1 ? 1.1 : i === 2 ? 1.1 - 0.3 * (e - acc) / p[2] : 0.8) + ')';
      sub.textContent = 'Rounds: ' + Math.floor((Date.now() - t0) / 1000 / tot); }
    root.append(h.el('div', {class: 'box'}, seg, ring, sub, btn));
  }});

add({id: 'interval-timer', name: 'Interval timer (HIIT)', cat: 'health', ic: '⏱️', aud: 'a', kw: 'interval timer hiit tabata workout timer work rest rounds',
  desc: 'A workout timer with work and rest rounds, beeps and a big countdown. Tabata ready.', type: 'custom',
  mount: function(root, h, st){
    var o = h.defaults([{k: 'w', d: 20}, {k: 'r', d: 10}, {k: 'n', d: 8}], st.get()), run = 0, timer, ac;
    var big = h.el('div', {class: 'big-out', style: 'font-size:64px;text-align:center', text: '0:20'}), lab = h.el('p', {style: 'text-align:center;font-weight:700;font-size:20px;margin:4px', text: 'Ready'});
    var f = h.form([{k: 'w', l: 'Work', u: 'sec', t: 'int'}, {k: 'r', l: 'Rest', u: 'sec', t: 'int'}, {k: 'n', l: 'Rounds', t: 'int'}], o, function(){}, st);
    function beep(hz, ms){ try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var os = ac.createOscillator(), g = ac.createGain(); os.frequency.value = hz; g.gain.value = 0.15; os.connect(g); g.connect(ac.destination); os.start(); os.stop(ac.currentTime + ms / 1000); } catch(e){} }
    var btn = h.el('button', {class: 'btn', type: 'button', text: 'Start', style: 'width:100%', onclick: function(){ run ? stop() : start(); }});
    var plan, i, end, lastS;
    function start(){ var w = +o.w || 20, r = +o.r || 0, n = Math.max(1, +o.n || 1); plan = [['Get ready', 5]]; for (var k = 1; k <= n; k++) { plan.push(['Work · round ' + k + ' of ' + n, w]); if (r && k < n) plan.push(['Rest', r]); } plan.push(['Done! 🎉', 0]);
      i = 0; end = Date.now() + plan[0][1] * 1000; run = 1; btn.textContent = 'Stop'; timer = setInterval(tick, 100); tick(); }
    function stop(){ run = 0; clearInterval(timer); btn.textContent = 'Start'; lab.textContent = 'Ready'; }
    function tick(){ var left = Math.max(0, end - Date.now()), s = Math.ceil(left / 1000);
      if (left <= 0) { i++; if (i >= plan.length - 1) { lab.textContent = plan[plan.length - 1][0]; big.textContent = '0:00'; beep(880, 600); stop(); lab.textContent = 'Done! 🎉'; return; } end = Date.now() + plan[i][1] * 1000; beep(/Work/.test(plan[i][0]) ? 880 : 440, 300); s = plan[i][1]; }
      if (s <= 3 && s > 0 && s !== lastS) beep(660, 90); lastS = s; lab.textContent = plan[i][0]; big.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    root.append(h.el('div', {class: 'box'}, f), h.el('div', {class: 'box'}, lab, big, btn));
  }});
})();
