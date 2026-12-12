/* Home & kitchen tools */
(function(){
var add = TB.add.bind(TB);
var G = {flour: ['All-purpose flour', 120], bread: ['Bread flour', 127], whole: ['Whole wheat flour', 120], sugar: ['White sugar', 200], brown: ['Brown sugar (packed)', 213], powder: ['Powdered sugar', 120], butter: ['Butter', 227], oil: ['Vegetable oil', 218], water: ['Water', 236.6], milk: ['Milk', 242], honey: ['Honey', 340], rice: ['Rice (uncooked)', 185], oats: ['Rolled oats', 90], cocoa: ['Cocoa powder', 85], salt: ['Table salt', 292], chips: ['Chocolate chips', 170], yogurt: ['Yogurt', 245], cheese: ['Shredded cheese', 113]};
var VOL = [['cup', 'cups', 1], ['tbsp', 'tablespoons', 1 / 16], ['tsp', 'teaspoons', 1 / 48], ['ml', 'ml', 1 / 236.588], ['floz', 'fl oz', 1 / 8]];
function frac(x){ var w = Math.floor(x + 1e-9), r = x - w, F = [[0, ''], [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [3 / 8, '⅜'], [1 / 2, '½'], [5 / 8, '⅝'], [2 / 3, '⅔'], [3 / 4, '¾'], [7 / 8, '⅞'], [1, '']], b = F[0];
  F.forEach(function(f){ if (Math.abs(r - f[0]) < Math.abs(r - b[0])) b = f; }); if (b[0] === 1) { w++; b = F[0]; } return (w || !b[1] ? String(w || (b[1] ? '' : 0)) : '') + b[1]; }
TB.frac = frac;

add({id: 'cups-to-grams', name: 'Cups to grams (baking)', cat: 'home', ic: '🧁', aud: 'a', kw: 'cups to grams flour sugar butter baking converter tablespoons grams ounces',
  desc: 'Turn cups and spoons into grams and ounces for flour, sugar, butter and 15 more ingredients.', type: 'calc',
  fields: [{k: 'i', t: 'sel', l: 'Ingredient', d: 'flour', ch: Object.keys(G).map(function(k){ return [k, G[k][0]]; })}, {k: 'a', l: 'Amount', d: 1}, {k: 'u', t: 'sel', l: 'Unit', d: 'cup', ch: VOL.map(function(x){ return [x[0], x[1]]; })}],
  run: function(v, h){ var u = VOL.find(function(x){ return x[0] === v.u; }), g = v.a * u[2] * G[v.i][1]; if (!(g >= 0)) return null;
    return [['Grams', h.n(g, g < 10 ? 1 : 0) + ' g'], ['Ounces (weight)', h.n(g / 28.3495, 2) + ' oz', false], 'Flour is measured spooned and leveled. Scooping straight from the bag packs in up to 20% more.']; }});

add({id: 'grams-to-cups', name: 'Grams to cups (baking)', cat: 'home', ic: '🥄', aud: 'a', kw: 'grams to cups converter flour sugar butter baking recipe',
  desc: 'Turn grams from a recipe into cups, tablespoons and teaspoons for common ingredients.', type: 'calc',
  fields: [{k: 'i', t: 'sel', l: 'Ingredient', d: 'flour', ch: Object.keys(G).map(function(k){ return [k, G[k][0]]; })}, {k: 'g', l: 'Grams', d: 250}],
  run: function(v, h){ var c = v.g / G[v.i][1]; if (!(c >= 0)) return null; var tb = c * 16;
    return [['Cups', frac(c) + ' cups'], ['Tablespoons', h.n(tb, 1) + ' tbsp', false], ['Teaspoons', h.n(tb * 3, 0) + ' tsp', false]]; }});

add({id: 'recipe-scaler', name: 'Recipe scaler', cat: 'home', ic: '🍲', aud: 'a', kw: 'recipe scaler double half recipe multiply servings ingredient amounts',
  desc: 'Paste a recipe and change the servings. Every amount scales, fractions included.', type: 'text', rows: 9,
  sample: '2 cups flour\n1 1/2 tsp baking powder\n½ cup sugar\n3 eggs\n1/4 cup butter, melted\n250 ml milk',
  opts: [{k: 'from', l: 'Recipe serves', d: 4}, {k: 'to', l: 'I want to serve', d: 6}],
  run: function(s, o, h){ var f = h.num(o.to) / h.num(o.from); if (!(f > 0)) return {err: 'Enter the servings.'}; var U = {'½': .5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': .25, '¾': .75, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875};
    return s.split('\n').map(function(line){ return line.replace(/^(\s*)(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+(?:\s?[½⅓⅔¼¾⅛⅜⅝⅞])?|[½⅓⅔¼¾⅛⅜⅝⅞])/, function(m, sp, q){
      var x, mm; if ((mm = q.match(/^(\d+)\s+(\d+)\/(\d+)$/))) x = +mm[1] + mm[2] / mm[3]; else if ((mm = q.match(/^(\d+)\/(\d+)$/))) x = mm[1] / mm[2]; else { var u = q.slice(-1); x = U[u] ? U[u] + (+q.slice(0, -1).trim() || 0) : +q; }
      if (!isFinite(x)) return m; var y = x * f; return sp + (Math.abs(y - Math.round(y)) < 0.04 || y >= 10 ? String(Math.round(y)) : /^\s*(ml|g|grams?)\b/i.test(line.slice(m.length)) ? h.n(y, 0) : frac(y)); }); }).join('\n'); }});

add({id: 'oven-temperature', name: 'Oven temperature converter', cat: 'home', ic: '🌡️', aud: 'a', kw: 'oven temperature fahrenheit celsius gas mark fan oven convection',
  desc: 'Fahrenheit, Celsius, fan oven and gas mark in one go.', type: 'calc', fields: [{k: 't', l: 'Temperature', d: 350}, {k: 'u', t: 'seg', l: 'In', d: 'f', ch: [['f', '°F'], ['c', '°C']]}],
  run: function(v, h){ var c = v.u === 'f' ? (v.t - 32) * 5 / 9 : v.t, f = c * 9 / 5 + 32; if (!isFinite(c)) return null; var gm = c < 135 ? '¼ to ½' : String(Math.max(1, Math.min(10, Math.round((c - 121) / 14 + 0.5))));
    return [[v.u === 'f' ? 'Celsius' : 'Fahrenheit', v.u === 'f' ? h.n(c, 0) + ' °C' : h.n(f, 0) + ' °F'], ['Fan / convection', h.n(c - 20, 0) + ' °C · ' + h.n(f - 25, 0) + ' °F', false], ['Gas mark', gm, false]]; }});

add({id: 'meat-temperature', name: 'Safe cooking temperatures', cat: 'home', ic: '🍗', aud: 'a', kw: 'safe internal temperature chicken beef pork fish turkey usda meat thermometer',
  desc: 'The safe inside temperature for chicken, beef, pork, fish, eggs and leftovers.', type: 'calc',
  fields: [{k: 'm', t: 'sel', l: 'Food', d: 'poultry', ch: [['poultry', 'Chicken, turkey, any poultry'], ['ground', 'Ground beef, pork, lamb'], ['groundp', 'Ground chicken or turkey'], ['whole', 'Beef, pork, lamb steaks, chops, roasts'], ['fish', 'Fish and shellfish'], ['egg', 'Egg dishes'], ['ham', 'Ham, fresh or raw'], ['left', 'Leftovers and casseroles']]}],
  run: function(v){ var T = {poultry: [165, 0], ground: [160, 0], groundp: [165, 0], whole: [145, 3], fish: [145, 0], egg: [160, 0], ham: [145, 3], left: [165, 0]}[v.m];
    return [['Cook to at least', T[0] + ' °F · ' + Math.round((T[0] - 32) * 5 / 9) + ' °C'], T[1] ? ['Then rest', T[1] + ' minutes', false] : null, 'From the USDA safe minimum internal temperature chart. Check the thickest part with a food thermometer.']; }});

add({id: 'turkey-calculator', name: 'Turkey thaw and cook time', cat: 'home', ic: '🦃', aud: 'a', kw: 'turkey thawing time cooking time how long to cook a turkey per pound fridge thaw',
  desc: 'How long to thaw a turkey in the fridge or cold water, and roughly how long to roast it.', type: 'calc',
  fields: [{k: 'w', l: 'Turkey weight', d: 14, u: 'lb'}, {k: 's', t: 'seg', l: 'Stuffed?', d: 'n', ch: [['n', 'No'], ['y', 'Yes']]}],
  run: function(v, h){ if (!(v.w > 0)) return null; var w = v.w, lo, hi;
    var tab = v.s === 'y' ? [[12, 3, 3.5], [14, 3.5, 4], [18, 4, 4.25], [20, 4.25, 4.75], [24, 4.75, 5.25]] : [[12, 2.75, 3], [14, 3, 3.75], [18, 3.75, 4.25], [20, 4.25, 4.5], [24, 4.5, 5]];
    var r = tab.find(function(x){ return w <= x[0]; }) || tab[tab.length - 1]; lo = r[1]; hi = r[2];
    var hm = function(x){ return Math.floor(x) + ' h ' + Math.round((x % 1) * 60) + ' min'; };
    return [['Thaw in the fridge', Math.ceil(w / 4) + ' days'], ['Thaw in cold water', hm(w * 0.5) + ' (change the water every 30 min)', false], ['Roast at 325 °F (163 °C)', hm(lo) + ' to ' + hm(hi), false], 'Done when the thickest part of the thigh, wing and breast reads 165 °F. Times from the USDA.']; }});

add({id: 'pizza-dough', name: 'Pizza dough calculator', cat: 'home', ic: '🍕', aud: 'a', kw: 'pizza dough calculator neapolitan hydration flour water salt yeast grams bakers percentage',
  desc: 'Flour, water, salt and yeast in grams for any number of pizzas and dough ball size.', type: 'calc',
  fields: [{k: 'n', l: 'Pizzas', d: 4, t: 'int'}, {k: 'b', l: 'Dough ball', d: 250, u: 'g'}, {k: 'hy', l: 'Water (hydration)', d: 65, u: '%'}, {k: 's', l: 'Salt', d: 2.8, u: '%'}, {k: 'y', t: 'sel', l: 'Yeast', d: '0.4', ch: [['0.15', 'Slow rise (24 h in fridge)'], ['0.4', 'Same day (8 h)'], ['1', 'Quick (2 to 3 h)']]}],
  run: function(v, h){ var tot = v.n * v.b, f = tot / (1 + v.hy / 100 + v.s / 100 + +v.y / 100); if (!(f > 0)) return null;
    return [['Flour', h.n(f, 0) + ' g'], ['Water', h.n(f * v.hy / 100, 0) + ' g'], ['Salt', h.n(f * v.s / 100, 1) + ' g'], ['Instant yeast', h.n(f * +v.y / 100, 1) + ' g'], 'Fresh yeast: use 3 times as much. Active dry: about 1.25 times.']; }});

add({id: 'coffee-ratio', name: 'Coffee ratio calculator', cat: 'home', ic: '☕', aud: 'a', kw: 'coffee to water ratio calculator pour over french press cold brew grams',
  desc: 'How much coffee and water to use for pour-over, French press, drip or cold brew.', type: 'calc',
  fields: [{k: 'm', t: 'sel', l: 'Method', d: '16', ch: [['16', 'Pour-over or drip (1:16)'], ['15', 'Strong drip (1:15)'], ['12', 'French press (1:12)'], ['8', 'Cold brew concentrate (1:8)'], ['2', 'Espresso (1:2)']]}, {k: 'c', l: 'Cups to make', d: 2}, {k: 'cs', l: 'Cup size', d: 8, u: 'fl oz'}],
  run: function(v, h){ var w = v.c * v.cs * 29.5735, g = w / +v.m; if (!(g > 0)) return null; return [['Coffee', h.n(g, 0) + ' g'], ['That is about', h.n(g / 5.3, 1) + ' level tablespoons', false], ['Water', h.n(w, 0) + ' ml (g)', false]]; }});

add({id: 'rice-water-ratio', name: 'Rice and grain water ratio', cat: 'home', ic: '🍚', aud: 'a', kw: 'rice to water ratio how much water for rice quinoa oats cooking time',
  desc: 'How much water and how long to cook white rice, brown rice, quinoa, oats and more.', type: 'calc',
  fields: [{k: 'g', t: 'sel', l: 'Grain', d: 'white', ch: [['white', 'White rice'], ['brown', 'Brown rice'], ['jasmine', 'Jasmine or basmati'], ['quinoa', 'Quinoa'], ['oats', 'Rolled oats'], ['couscous', 'Couscous'], ['barley', 'Pearl barley'], ['farro', 'Farro']]}, {k: 'c', l: 'Dry amount', d: 1, u: 'cups'}],
  run: function(v, h){ var T = {white: [2, 18], brown: [2.25, 45], jasmine: [1.5, 15], quinoa: [2, 15], oats: [2, 5], couscous: [1.25, 5], barley: [3, 35], farro: [3, 30]}[v.g]; if (!(v.c > 0)) return null;
    return [['Water', frac(v.c * T[0]) + ' cups'], ['Simmer', T[1] + ' min', false], ['Makes about', frac(v.c * (v.g === 'oats' ? 2 : 3)) + ' cups cooked', false], 'Couscous only needs to sit off the heat, covered.']; }});

add({id: 'butter-converter', name: 'Butter converter', cat: 'home', ic: '🧈', aud: 'a', kw: 'butter sticks to cups grams tablespoons converter',
  desc: 'Sticks of butter to cups, tablespoons, grams and ounces.', type: 'calc', fields: [{k: 'a', l: 'Amount', d: 1}, {k: 'u', t: 'sel', l: 'Unit', d: 's', ch: [['s', 'sticks'], ['c', 'cups'], ['t', 'tablespoons'], ['g', 'grams'], ['o', 'ounces']]}],
  run: function(v, h){ var g = v.a * {s: 113.4, c: 226.8, t: 14.175, g: 1, o: 28.35}[v.u]; if (!(g >= 0)) return null; return [['Sticks', h.n(g / 113.4, 2)], ['Cups', frac(g / 226.8), false], ['Tablespoons', h.n(g / 14.175, 1), false], ['Grams', h.n(g, 0), false], ['Ounces', h.n(g / 28.35, 1), false]]; }});

add({id: 'pan-size-converter', name: 'Baking pan size converter', cat: 'home', ic: '🥧', aud: 'a', kw: 'baking pan size converter 9x13 to 8x8 round square cake pan substitute',
  desc: 'Swap one baking pan for another and see how much to scale the recipe.', type: 'calc',
  fields: [{k: 'a', t: 'sel', l: 'Recipe pan', d: '9x13', ch: [['9x13', '9 × 13 in'], ['8x8', '8 × 8 in square'], ['9x9', '9 × 9 in square'], ['r8', '8 in round'], ['r9', '9 in round'], ['r10', '10 in round'], ['11x7', '11 × 7 in'], ['loaf', '9 × 5 in loaf'], ['half', 'Half sheet 18 × 13'], ['bundt', '10 in bundt (12 cups)']]}, {k: 'b', t: 'sel', l: 'My pan', d: '8x8', ch: [['9x13', '9 × 13 in'], ['8x8', '8 × 8 in square'], ['9x9', '9 × 9 in square'], ['r8', '8 in round'], ['r9', '9 in round'], ['r10', '10 in round'], ['11x7', '11 × 7 in'], ['loaf', '9 × 5 in loaf'], ['half', 'Half sheet 18 × 13'], ['bundt', '10 in bundt (12 cups)']]}],
  run: function(v, h){ var A = {'9x13': 117, '8x8': 64, '9x9': 81, r8: 50.3, r9: 63.6, r10: 78.5, '11x7': 77, loaf: 45, half: 234, bundt: 117}, f = A[v.b] / A[v.a];
    return [['Scale the recipe by', '× ' + h.n(f, 2)], ['Or use', h.n(1 / f, 2) + ' of your pans', false], 'Same depth of batter keeps the bake time close. Start checking 5 to 10 minutes early in a smaller pan.']; }});

add({id: 'paint-calculator', name: 'Paint calculator', cat: 'home', ic: '🎨', aud: 'a', kw: 'how much paint do i need gallons room walls calculator coats',
  desc: 'How many gallons or liters of paint for a room, minus doors and windows.', type: 'calc',
  fields: [{k: 'u', t: 'seg', l: 'Units', d: 'ft', ch: [['ft', 'Feet'], ['m', 'Meters']]}, {k: 'l', l: 'Room length', d: 12}, {k: 'w', l: 'Room width', d: 10}, {k: 'ht', l: 'Wall height', d: 8}, {k: 'd', l: 'Doors', d: 1, t: 'int'}, {k: 'win', l: 'Windows', d: 2, t: 'int'}, {k: 'c', t: 'seg', l: 'Coats', d: 2, ch: [[1, '1'], [2, '2'], [3, '3']]}, {k: 'ceil', t: 'check', l: 'Paint the ceiling too', d: false}],
  run: function(v, h){ var m = v.u === 'm', k = m ? 10.7639 : 1, a = 2 * (v.l + v.w) * v.ht * k - (v.d || 0) * 21 - (v.win || 0) * 15; if (v.ceil) a += v.l * v.w * k; if (!(a > 0)) return null; var tot = a * v.c, gal = tot / 350;
    return [['Paint', h.n(Math.ceil(gal * 4) / 4, 2) + ' gallons'], ['Liters', h.n(gal * 3.785, 1) + ' L', false], ['Area to cover', h.n(a, 0) + ' sq ft (' + h.n(a / 10.7639, 1) + ' m²)', false], 'About 350 sq ft per gallon a coat. Rough or new drywall needs more.']; }});

add({id: 'flooring-calculator', name: 'Flooring and tile calculator', cat: 'home', ic: '🧱', aud: 'a', kw: 'flooring calculator tile how many boxes square feet waste laminate vinyl',
  desc: 'How much flooring or tile to buy, with waste, and how many boxes.', type: 'calc',
  fields: [{k: 'l', l: 'Room length', d: 12, u: 'ft'}, {k: 'w', l: 'Room width', d: 10, u: 'ft'}, {k: 'x', t: 'seg', l: 'Extra for cuts', d: 10, ch: [[5, '5%'], [10, '10%'], [15, '15% (diagonal)']]}, {k: 'b', l: 'Coverage per box', d: 20, u: 'sq ft'}, {k: 'p', l: 'Price per box (optional)', d: ''}],
  run: function(v, h){ var a = v.l * v.w, need = a * (1 + v.x / 100), box = Math.ceil(need / v.b); if (!(a > 0 && v.b > 0)) return null;
    return [['Boxes to buy', String(box)], ['Floor area', h.n(a, 0) + ' sq ft', false], ['With extra', h.n(need, 0) + ' sq ft', false], isFinite(v.p) ? ['Cost', h.money(box * v.p), false] : null]; }});

add({id: 'wallpaper-calculator', name: 'Wallpaper calculator', cat: 'home', ic: '🧻', aud: 'a', kw: 'wallpaper calculator how many rolls pattern repeat',
  desc: 'How many rolls of wallpaper for a wall or room, counting pattern repeat.', type: 'calc',
  fields: [{k: 'w', l: 'Total wall width', d: 44, u: 'ft'}, {k: 'ht', l: 'Wall height', d: 8, u: 'ft'}, {k: 'rw', l: 'Roll width', d: 20.5, u: 'in'}, {k: 'rl', l: 'Roll length', d: 33, u: 'ft'}, {k: 'rep', l: 'Pattern repeat', d: 0, u: 'in'}],
  run: function(v, h){ var drop = v.ht + (v.rep || 0) / 12 + 0.33, per = Math.floor(v.rl / drop), strips = Math.ceil(v.w * 12 / v.rw); if (!(per > 0 && strips > 0)) return null; var rolls = Math.ceil(strips / per);
    return [['Rolls', String(rolls)], ['Strips needed', String(strips), false], ['Strips per roll', String(per), false], 'Adds 4 inches a strip for trimming. Buy all rolls from one batch.']; }});

add({id: 'mulch-calculator', name: 'Mulch, soil and gravel calculator', cat: 'home', ic: '🪴', aud: 'a', kw: 'mulch calculator cubic yards soil gravel bags how much garden bed',
  desc: 'How many cubic yards or bags of mulch, soil or gravel for a bed or path.', type: 'calc',
  fields: [{k: 'l', l: 'Length', d: 20, u: 'ft'}, {k: 'w', l: 'Width', d: 4, u: 'ft'}, {k: 'd', l: 'Depth', d: 3, u: 'in'}, {k: 'b', t: 'seg', l: 'Bag size', d: 2, ch: [[1.5, '1.5 cu ft'], [2, '2 cu ft'], [3, '3 cu ft']]}],
  run: function(v, h){ var cf = v.l * v.w * v.d / 12; if (!(cf > 0)) return null; return [['Cubic yards', h.n(cf / 27, 2)], ['Bags', String(Math.ceil(cf / v.b)) + ' × ' + v.b + ' cu ft', false], ['Cubic feet', h.n(cf, 1), false], 'Mulch: 2 to 4 inches. Gravel weighs about 1.4 tons a cubic yard.']; }});

add({id: 'concrete-calculator', name: 'Concrete calculator', cat: 'home', ic: '🏗️', aud: 'a', kw: 'concrete calculator slab bags 60 lb 80 lb cubic yards footing',
  desc: 'Cubic yards and 60 or 80 lb bags of concrete for a slab, pad or post holes.', type: 'calc',
  fields: [{k: 's', t: 'seg', l: 'Shape', d: 'slab', ch: [['slab', 'Slab'], ['post', 'Post holes']]}, {k: 'l', l: 'Length', d: 10, u: 'ft', show: function(o){ return o.s === 'slab'; }}, {k: 'w', l: 'Width', d: 10, u: 'ft', show: function(o){ return o.s === 'slab'; }}, {k: 't', l: 'Thickness', d: 4, u: 'in', show: function(o){ return o.s === 'slab'; }},
    {k: 'dia', l: 'Hole width', d: 10, u: 'in', show: function(o){ return o.s === 'post'; }}, {k: 'dep', l: 'Hole depth', d: 36, u: 'in', show: function(o){ return o.s === 'post'; }}, {k: 'n', l: 'Holes', d: 6, t: 'int', show: function(o){ return o.s === 'post'; }}],
  run: function(v, h){ var cf = v.s === 'slab' ? v.l * v.w * v.t / 12 : Math.PI * Math.pow(v.dia / 24, 2) * v.dep / 12 * v.n; if (!(cf > 0)) return null; cf *= 1.1;
    return [['Cubic yards (with 10% extra)', h.n(cf / 27, 2)], ['80 lb bags', String(Math.ceil(cf / 0.6)), false], ['60 lb bags', String(Math.ceil(cf / 0.45)), false]]; }});

add({id: 'appliance-energy-cost', name: 'Appliance electricity cost', cat: 'home', ic: '🔌', aud: 'a', kw: 'electricity cost calculator appliance watts kwh per month space heater',
  desc: 'What an appliance costs to run per hour, day, month and year.', type: 'calc',
  fields: [{k: 'a', t: 'sel', l: 'Appliance', d: '1500', ch: [['1500', 'Space heater (1,500 W)'], ['1000', 'Window AC (1,000 W)'], ['150', 'Fridge (150 W average)'], ['100', 'TV (100 W)'], ['300', 'Gaming PC (300 W)'], ['200', 'Game console (200 W)'], ['10', 'LED bulb (10 W)'], ['60', 'Old bulb (60 W)'], ['1000', 'Microwave (1,000 W)'], ['3000', 'Clothes dryer (3,000 W)'], ['500', 'Washer (500 W)'], ['1800', 'Hair dryer (1,800 W)'], ['7000', 'EV charger, level 2 (7,000 W)'], ['x', 'Other']]}, {k: 'w', l: 'Watts', d: 500, show: function(o){ return o.a === 'x'; }}, {k: 'h', l: 'Hours a day', d: 4}, {k: 'r', l: 'Price per kWh', d: 0.17}],
  run: function(v, h){ var w = v.a === 'x' ? v.w : +v.a, kwh = w / 1000 * v.h; if (!(kwh >= 0 && v.r >= 0)) return null;
    return [['Per month', h.money(kwh * v.r * 30.4)], ['Per day', h.money(kwh * v.r), false], ['Per year', h.money(kwh * v.r * 365, 0), false], ['Energy a month', h.n(kwh * 30.4, 0) + ' kWh', false], 'Check your bill for your price per kWh.']; }});

add({id: 'ac-size-calculator', name: 'Air conditioner size (BTU)', cat: 'home', ic: '❄️', aud: 'a', kw: 'what size air conditioner btu room size calculator window ac',
  desc: 'What size air conditioner (BTU) a room needs, from its size and sun.', type: 'calc',
  fields: [{k: 'a', l: 'Room size', d: 300, u: 'sq ft'}, {k: 's', t: 'seg', l: 'Sun', d: 'n', ch: [['shade', 'Shady'], ['n', 'Normal'], ['sun', 'Very sunny']]}, {k: 'p', l: 'People usually in it', d: 2, t: 'int'}, {k: 'k', t: 'check', l: 'It is a kitchen', d: false}],
  run: function(v, h){ if (!(v.a > 0)) return null; var b = v.a * 20; b *= v.s === 'shade' ? 0.9 : v.s === 'sun' ? 1.1 : 1; if (v.p > 2) b += (v.p - 2) * 600; if (v.k) b += 4000; var S = [5000, 6000, 8000, 10000, 12000, 14000, 18000, 24000, 30000, 36000];
    return [['About', h.n(b, 0) + ' BTU'], ['Nearest common size', h.n(S.find(function(x){ return x >= b; }) || 36000, 0) + ' BTU', false], 'Rule of thumb from ENERGY STAR sizing guidance.']; }});

add({id: 'tv-size-distance', name: 'TV size for your room', cat: 'home', ic: '📺', aud: 'a', kw: 'tv size viewing distance calculator what size tv how far to sit',
  desc: 'The best TV size for how far away you sit, or how far to sit from your TV.', type: 'calc', fields: [{k: 'd', l: 'Distance to the screen', d: 8, u: 'ft'}],
  run: function(v, h){ if (!(v.d > 0)) return null; var inch = v.d * 12; return [['Best for movies (40°)', h.n(inch / 1.2, 0) + ' in'], ['Comfortable (30°)', h.n(inch / 1.6, 0) + ' in', false], 'Based on viewing-angle guidance; 4K lets you sit closer.']; }});

add({id: 'lumens-calculator', name: 'Light bulb watts to lumens', cat: 'home', ic: '💡', aud: 'a', kw: 'lumens to watts led equivalent bulb brightness calculator',
  desc: 'Which LED bulb replaces an old one, and how bright it is in lumens.', type: 'calc', fields: [{k: 'w', t: 'seg', l: 'Old bulb', d: 60, ch: [[40, '40 W'], [60, '60 W'], [75, '75 W'], [100, '100 W'], [150, '150 W']]}],
  run: function(v){ var L = {40: [450, 6], 60: [800, 9], 75: [1100, 12], 100: [1600, 16], 150: [2600, 25]}[v.w]; return [['Brightness', L[0] + ' lumens'], ['LED that matches', 'About ' + L[1] + ' W', false], ['Energy saved', Math.round((1 - L[1] / v.w) * 100) + '%', false]]; }});

add({id: 'room-area', name: 'Square footage calculator', cat: 'home', ic: '📐', aud: 'a', kw: 'square footage calculator room area sq ft square meters house',
  desc: 'Square feet and square meters for a room or several rooms, in feet and inches.', type: 'text', rows: 5, inLabel: 'Rooms, one per line',
  ph: 'One room per line, like:\n12 x 10\n14\'6" x 11\'\n4 x 3 m', sample: 'Living room 15 x 18\nBedroom 12\'6" x 11\'\nKitchen 10 x 12',
  stats: function(s, h){ h = TB.h; var tot = 0, rows = [];
    s.split('\n').forEach(function(line){ var m = line.match(/(\d+(?:\.\d+)?)\s*(?:'|ft)?\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in))?\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(?:'|ft)?\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in))?\s*(m\b)?/i); if (!m) return;
      var a = (+m[1] + (m[2] ? m[2] / 12 : 0)) * (+m[3] + (m[4] ? m[4] / 12 : 0)); if (m[5]) a = +m[1] * +m[3] * 10.7639; tot += a; rows.push([line.replace(m[0], '').trim() || m[0], h.n(a, 1) + ' sq ft']); });
    return [['Total', h.n(tot, 1) + ' sq ft'], ['In square meters', h.n(tot / 10.7639, 2) + ' m²', false], rows.length ? {table: {head: ['Room', 'Area'], rows: rows}} : null]; }});

add({id: 'moving-boxes', name: 'Moving box estimator', cat: 'home', ic: '📦', aud: 'a', kw: 'how many moving boxes do i need estimator apartment house tape',
  desc: 'How many small, medium and large boxes and rolls of tape for your move.', type: 'calc',
  fields: [{k: 'r', t: 'sel', l: 'Home', d: '2', ch: [['0', 'Studio'], ['1', '1 bedroom'], ['2', '2 bedrooms'], ['3', '3 bedrooms'], ['4', '4 bedrooms'], ['5', '5+ bedrooms']]}, {k: 's', t: 'seg', l: 'Stuff', d: 1, ch: [[0.75, 'Light'], [1, 'Average'], [1.3, 'Lots']]}],
  run: function(v){ var B = [[10, 8, 4], [15, 10, 5], [25, 15, 8], [35, 20, 12], [45, 25, 15], [55, 30, 18]][+v.r].map(function(x){ return Math.round(x * v.s); });
    return [['Boxes in all', String(B[0] + B[1] + B[2])], ['Small (books, kitchen)', String(B[0]), false], ['Medium', String(B[1]), false], ['Large (linens, light things)', String(B[2]), false], ['Rolls of tape', String(Math.ceil((B[0] + B[1] + B[2]) / 15)), false]]; }});

add({id: 'rent-split', name: 'Fair rent split', cat: 'home', ic: '🏘️', aud: 'a', kw: 'rent split calculator roommates by room size fair share',
  desc: 'Split rent between roommates fairly, by bedroom size, with shared space split evenly.', type: 'custom',
  mount: function(root, h, st){
    var s = st.get(), data = s.d || {rent: 2400, share: 40, rooms: [['Sam', 140], ['Alex', 120], ['Jo', 100]]};
    var res = h.el('div', {class: 'box', 'aria-live': 'polite'}), list = h.el('div', {class: 'list'});
    var top = h.form([{k: 'rent', l: 'Total rent'}, {k: 'share', l: 'Part that is shared space', u: '%'}], data, calc, null);
    function draw(){ list.replaceChildren(); data.rooms.forEach(function(r, i){ var a = h.el('input', {type: 'text', value: r[0], 'aria-label': 'Name ' + (i + 1)}), b = h.el('input', {type: 'text', inputmode: 'decimal', value: r[1], 'aria-label': 'Room size ' + (i + 1)});
      a.addEventListener('input', function(){ r[0] = a.value; calc(); }); b.addEventListener('input', function(){ r[1] = b.value; calc(); });
      list.appendChild(h.el('div', {class: 'li', style: 'gap:8px'}, h.el('div', {class: 'inp', style: 'flex:2'}, a), h.el('div', {class: 'inp', style: 'flex:1'}, b, h.el('em', {text: 'sq ft'})), h.el('button', {class: 'btn g sm', type: 'button', text: '✕', 'aria-label': 'Remove', onclick: function(){ data.rooms.splice(i, 1); draw(); calc(); }}))); }); }
    function calc(){ st.set({d: data}); var R = h.num(data.rent), S = h.num(data.share) / 100, tot = data.rooms.reduce(function(a, r){ return a + (h.num(r[1]) || 0); }, 0), n = data.rooms.length; if (!(R > 0 && n && tot > 0)) { res.replaceChildren(); return; }
      res.replaceChildren(h.stats([{table: {head: ['Who', 'Pays'], rows: data.rooms.map(function(r){ return [r[0] || '?', h.money(R * S / n + R * (1 - S) * (h.num(r[1]) || 0) / tot)]; })}}, 'Shared space is split evenly; the rest by bedroom size.'])); }
    root.append(h.el('div', {class: 'box'}, top), h.el('div', {class: 'box'}, h.el('div', {class: 'lab', text: 'Bedrooms'}), list, h.el('div', {class: 'btns'}, h.el('button', {class: 'btn g', type: 'button', text: '+ Add roommate', onclick: function(){ data.rooms.push(['', 100]); draw(); calc(); }}))), res);
    draw(); calc();
  }});

add({id: 'kitchen-timers', name: 'Multiple kitchen timers', cat: 'home', ic: '⏲️', aud: 'a', kw: 'multiple timers kitchen timer cooking several timers at once',
  desc: 'Run several named timers at once, for everything on the stove. Beeps when each is done.', type: 'custom',
  mount: function(root, h){
    var T = [], ac, list = h.el('div', {class: 'list'}), nm = h.el('input', {type: 'text', placeholder: 'Pasta', 'aria-label': 'Timer name'}), mn = h.el('input', {type: 'text', inputmode: 'numeric', value: '10', 'aria-label': 'Minutes'});
    function beep(){ try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(function(d){ var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .2; o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + .2); }); } catch(e){} if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
    function draw(){ list.replaceChildren(); T.forEach(function(t, i){ var left = Math.max(0, Math.ceil((t.end - Date.now()) / 1000)); if (!left && !t.done) { t.done = 1; beep(); }
      list.appendChild(h.el('div', {class: 'li'}, h.el('div', {class: 't'}, h.el('b', {text: (t.n || 'Timer') + ' '}), h.el('span', {text: t.done ? 'Done!' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')})), h.el('button', {class: 'btn g sm', type: 'button', text: '✕', 'aria-label': 'Remove ' + t.n, onclick: function(){ T.splice(i, 1); draw(); }}))); }); }
    setInterval(draw, 500);
    root.append(h.el('div', {class: 'box'}, h.el('div', {class: 'row'}, h.el('div', {class: 'f'}, h.el('label', {text: 'Name'}), h.el('div', {class: 'inp'}, nm)), h.el('div', {class: 'f'}, h.el('label', {text: 'Minutes'}), h.el('div', {class: 'inp'}, mn, h.el('em', {text: 'min'})))),
      h.el('div', {class: 'btns'}, h.el('button', {class: 'btn', type: 'button', text: 'Start timer', onclick: function(){ var m = h.num(mn.value); if (!(m > 0)) return h.toast('Enter minutes'); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} T.push({n: nm.value || 'Timer ' + (T.length + 1), end: Date.now() + m * 60000}); nm.value = ''; draw(); }}))), h.el('div', {class: 'box'}, list, h.el('p', {class: 'note', text: 'Keep this page open; phones may pause timers when the screen locks.'})));
  }});

add({id: 'grocery-list', name: 'Grocery list maker', cat: 'home', ic: '🛒', aud: 'a', kw: 'grocery list maker sort by aisle shopping list organizer',
  desc: 'Paste a messy shopping list and get it sorted by store section, ready to copy.', type: 'text', rows: 8, sample: 'milk\nbananas\nchicken breast\npasta\neggs\nspinach\nbread\ncheddar\ndish soap\ncoffee\napples\nfrozen peas\nrice',
  run: function(s){ var S = [['🥬 Produce', /apple|banana|berr|lettuce|spinach|kale|onion|garlic|potato|tomato|carrot|pepper|avocado|lemon|lime|orange|grape|cucumber|broccoli|mushroom|celery|fruit|herb|cilantro|basil|ginger|zucchini|squash|melon|pear|peach/i],
    ['🥩 Meat & fish', /chicken|beef|pork|steak|bacon|sausage|turkey|ham|fish|salmon|tuna|shrimp|lamb|ground/i], ['🧀 Dairy & eggs', /milk|cheese|cheddar|yogurt|butter|cream|egg/i], ['🍞 Bakery', /bread|bagel|bun|tortilla|roll|muffin|croissant/i],
    ['🧊 Frozen', /frozen|ice cream|pizza/i], ['🥫 Pantry', /pasta|rice|bean|flour|sugar|oil|sauce|soup|cereal|oat|coffee|tea|spice|salt|vinegar|peanut|honey|can|noodle|broth|snack|chip|cracker/i], ['🧴 Household', /soap|detergent|paper|towel|tissue|trash|bag|foil|wrap|sponge|shampoo|toothpaste|batter/i]];
    var out = {}, other = []; s.split(/\n|,/).map(function(x){ return x.trim(); }).filter(Boolean).forEach(function(x){ var c = S.find(function(c){ return c[1].test(x); }); if (c) (out[c[0]] = out[c[0]] || []).push(x); else other.push(x); });
    var r = []; S.forEach(function(c){ if (out[c[0]]) r.push(c[0] + '\n' + out[c[0]].map(function(x){ return '☐ ' + x; }).join('\n')); }); if (other.length) r.push('🛍️ Other\n' + other.map(function(x){ return '☐ ' + x; }).join('\n')); return r.join('\n\n'); }});

add({id: 'chore-chart', name: 'Chore chart maker', cat: 'home', ic: '🧹', aud: 'a', kw: 'chore chart rotation roommates family weekly chores schedule',
  desc: 'Share chores fairly: list people and chores, get a weekly rotation to copy or print.', type: 'gen',
  opts: [{k: 'p', t: 'area', l: 'People (one per line)', d: 'Sam\nAlex\nJo', rows: 3}, {k: 'c', t: 'area', l: 'Chores (one per line)', d: 'Dishes\nTrash and recycling\nBathroom\nVacuum\nKitchen counters', rows: 4}, {k: 'w', t: 'seg', l: 'Weeks', d: 4, ch: [[2, '2'], [4, '4'], [8, '8']]}],
  run: function(o, h){ var P = o.p.split('\n').map(function(x){ return x.trim(); }).filter(Boolean), C = o.c.split('\n').map(function(x){ return x.trim(); }).filter(Boolean); if (!P.length || !C.length) return {err: 'Add people and chores.'};
    var rows = [], txt = []; for (var w = 0; w < +o.w; w++) { var row = ['Week ' + (w + 1)]; P.forEach(function(p, i){ var mine = C.filter(function(c, j){ return (j + w) % P.length === i; }); row.push(mine.join(', ') || '—'); }); rows.push(row); txt.push(row[0] + ': ' + P.map(function(p, i){ return p + ' = ' + row[i + 1]; }).join('; ')); }
    return {node: h.table({head: [''].concat(P), rows: rows}), text: txt.join('\n')}; }, again: 'Make chart'});
})();
