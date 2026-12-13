/* ============================================================================================
   SIC dishes (v0.9.1)  -  the built-in recipes: pure functions + a registry, no DOM (window.SICDISHES)
   A dish is a normal SICREC recipe ({ id, name, servings, items, note }) plus
     slot   'b' breakfast, 'l' lunch, 'd' dinner, 's' snack  (a dish can fit several: 'ld')
     tags   words people search by ('quick batch high-protein no-cook')
     mins   [prep, cook] minutes
     steps  [{ t: 'text', s: seconds (optional timer) }]
     staples  things to have in the cupboard that carry no calories worth counting ('salt', 'black pepper')
     diet   { veg, vegan, dairyFree, glutenFree, nutFree }  worked out from the foods used (see foodFlags)
   Rows are written  [id, name, slots, servings, tags, prep, cook, [[foodId, grams], ...], [step | [step, seconds], ...], [staples], note]
   and every ingredient is a SICFOODS id, so the numbers come from the food table and cannot drift from it.
   The recipes are my own, written in plain words; nothing here comes from any cookbook.
   ============================================================================================ */
(function (root) {
  'use strict';
  var F = root.SICFOODS, R = root.SICREC;
  var SLOTS = [['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner'], ['s', 'Snack']];
  var DIETS = [['veg', 'Vegetarian'], ['vegan', 'Vegan'], ['dairyFree', 'Dairy-free'], ['glutenFree', 'Gluten-free'], ['nutFree', 'Nut-free']];
  var list = [], byId = {};

  function set(a) { var o = {}; a.forEach(function (x) { o[x] = 1; }); return o; }
  // foods that are not obvious from their category (conservative: when unsure, the flag is OFF)
  var VEG_PROTEIN = /^(egg-|tofu|tempeh)/;
  var NOT_VEG = set(['hot-dog-beef', 'cheeseburger-fast-food-typical', 'chicken-nuggets-fast-food-typical', 'marshmallows', 'gummy-candy', 'beef-jerky', 'bacon-cooked']);
  var DAIRY_MADE = set(['butter-salted', 'butter-unsalted', 'ghee', 'whey-protein-powder-typical', 'protein-bar-typical', 'milk-chocolate', 'dark-chocolate-60-to-85-cocoa', 'ice-cream-vanilla', 'ranch-dressing-typical', 'cookies-chocolate-chip',
    'pancakes-from-mix-prepared', 'croissant', 'pizza-cheese-typical', 'cheeseburger-fast-food-typical']);
  var EGG_MADE = set(['mayonnaise-low-fat', 'mayonnaise-full-fat', 'pancakes-from-mix-prepared', 'croissant', 'cookies-chocolate-chip']);
  var NON_VEGAN_EXTRA = set(['honey', 'milk-chocolate']);
  var GLUTEN = set(['barley-uncooked', 'pasta-whole-wheat-uncooked', 'pasta-white-uncooked', 'pasta-white-cooked', 'pasta-whole-wheat-cooked', 'bagel-wheat', 'bagel-plain', 'bread-white', 'bread-whole-wheat', 'bread-rye', 'wheat-germ',
    'white-flour-all-purpose', 'couscous-cooked', 'tortilla-flour', 'english-muffin', 'pita-bread-white', 'corn-flakes-cereal', 'granola-typical', 'pancakes-from-mix-prepared', 'bulgur-cooked', 'croissant', 'crackers-saltine',
    'pretzels-hard-salted', 'soy-sauce', 'teriyaki-sauce', 'beer-regular', 'beer-light', 'oats-uncooked', 'oatmeal-cooked-with-water', 'oat-milk', 'protein-bar-typical', 'cookies-chocolate-chip', 'pizza-cheese-typical',
    'cheeseburger-fast-food-typical', 'chicken-nuggets-fast-food-typical', 'hot-dog-beef', 'a1-steak-sauce', 'bbq-sauce', 'trail-mix-typical']);
  var NUTS = set(['almonds', 'cashews', 'walnuts', 'peanuts', 'pecans', 'pistachios', 'macadamias', 'hazelnuts', 'peanut-butter', 'almond-butter', 'almond-flour', 'almond-milk-unsweetened', 'trail-mix-typical', 'granola-typical',
    'protein-bar-typical']);

  // what one food means for each diet flag ({} = unknown, nothing is claimed)
  function foodFlags(f) {
    var id, veg, dairy, egg;
    if (!f) return { veg: false, vegan: false, dairyFree: false, glutenFree: false, nutFree: false };
    if (f.src === 'user') return { veg: false, vegan: false, dairyFree: false, glutenFree: false, nutFree: false };
    id = f.id;
    veg = f.cat === 'protein' ? VEG_PROTEIN.test(id) : !NOT_VEG[id];
    dairy = f.cat === 'dairy' || !!DAIRY_MADE[id];
    egg = /^egg-/.test(id) || !!EGG_MADE[id];
    return { veg: veg, vegan: veg && !dairy && !egg && !NON_VEGAN_EXTRA[id], dairyFree: !dairy, glutenFree: !GLUTEN[id], nutFree: !NUTS[id] };
  }
  function flagsOfItems(items) {
    var o = { veg: true, vegan: true, dairyFree: true, glutenFree: true, nutFree: true }, any = false;
    (items || []).forEach(function (it) {
      var fl = foodFlags(it.id ? F.get(it.id) : null), k;
      any = true;
      for (k in o) if (!fl[k]) o[k] = false;
    });
    if (!any) return { veg: false, vegan: false, dairyFree: false, glutenFree: false, nutFree: false };
    return o;
  }
  // does a dish (or a food-flag object) satisfy the chosen diet flags? `want` = { veg: true, glutenFree: true ... }
  function fits(flags, want) { var k; for (k in (want || {})) if (want[k] && !(flags && flags[k])) return false; return true; }

  function build(r) {
    var items = [], steps = [], i, x, food, st;
    for (i = 0; i < r[7].length; i++) {
      x = r[7][i]; food = F.get(x[0]);
      if (!food) throw new Error('dish ' + r[0] + ': unknown food ' + x[0]);
      st = F.scale(food, x[1], food.base === 'ml' ? 'ml' : 'g');
      items.push(R.item({ n: food.name, k: st.k, p: st.p, c: st.c, f: st.f, q: x[1], ul: food.base === 'ml' ? 'ml' : 'g', u: food.base === 'ml' ? 'ml' : 'g', g: x[1], id: food.id }));
    }
    (r[8] || []).forEach(function (s) { steps.push(typeof s === 'string' ? { t: s } : { t: s[0], s: s[1] }); });
    return { id: r[0], name: r[1], slot: r[2], servings: r[3], tags: r[4] || '', mins: [r[5] || 0, r[6] || 0], items: items, steps: steps, staples: (r[9] || []).slice(), note: r[10] || '', diet: flagsOfItems(items), src: 'sic', t: 0 };
  }
  function add(rows) {
    rows.forEach(function (r) {
      var d = build(r);
      if (byId[d.id]) throw new Error('duplicate dish id ' + d.id);
      byId[d.id] = d; list.push(d);
    });
  }
  function all() { return list; }
  function get(id) { return byId[id] || null; }
  function bySlot(slot) { return list.filter(function (d) { return d.slot.indexOf(slot) >= 0; }); }
  function perServing(d) { return R.perServing(d); }

  // a built-in dish becomes the person's own recipe (they can then change it): new id, everything by value
  function toUser(d, id) {
    var o = R.clean({ id: id || '', name: d.name, servings: d.servings, items: d.items, note: d.note || '', t: Date.now() });
    o.steps = (d.steps || []).map(function (s) { return s.s ? { t: s.t, s: s.s } : { t: s.t }; });
    o.mins = (d.mins || [0, 0]).slice(); o.slot = d.slot; o.staples = (d.staples || []).slice();
    return o;
  }

  // search by words in the name, tags and ingredient names; filters: slot, diet flags, max total minutes
  function search(q, o) {
    o = o || {};
    var qt = F.tokens(q || ''), out = [];
    list.forEach(function (d) {
      var hay, ok = true, i;
      if (o.slot && d.slot.indexOf(o.slot) < 0) return;
      if (o.diet && !fits(d.diet, o.diet)) return;
      if (o.maxMin && d.mins[0] + d.mins[1] > o.maxMin) return;
      hay = F.tokens(d.name + ' ' + d.tags + ' ' + d.items.map(function (it) { return it.n; }).join(' ')).join(' ');
      for (i = 0; i < qt.length && ok; i++) if (hay.indexOf(qt[i]) < 0) ok = false;
      if (ok) out.push(d);
    });
    return out;
  }

  root.SICDISHES = { SLOTS: SLOTS, DIETS: DIETS, add: add, all: all, get: get, bySlot: bySlot, perServing: perServing, toUser: toUser, search: search, foodFlags: foodFlags, flagsOfItems: flagsOfItems, fits: fits, count: function () { return list.length; } };
})(typeof window !== 'undefined' ? window : globalThis);
