/* ============================================================================================
   SIC meal plan engine (v0.9.1)  -  pure functions + a small store, no DOM (window.SICPLAN)
   A plan is the diary's twin: the same entries (by value: { i, s: meal slot, n, k, p, c, f, q, ul, g, id: food id, r: recipe id }) but for days that have not happened yet.
     'sic_pl_YYYY-MM'   one month of plan:  { 'YYYY-MM-DD': { e: [ entry ] } }
   What it does
     totals / vsTarget      the day against the targets: Target, Planned, Over (+) / Under (-)
     suggest                fills the empty meals of a day with built-in or your own recipes (and a few simple add-on foods) so calories and protein land on the targets
     shopping               every ingredient of every planned meal added up by food, sorted into store aisles, in pounds and ounces or grams, countable things as counts
   Recipes: a built-in recipe has the id 'sic:<dish id>' (SICDISHES), your own recipes keep their ids.  Nothing here reads or writes the diary.
   ============================================================================================ */
(function (root) {
  'use strict';
  var F = root.SICFOODS, R = root.SICREC, D = root.SICDISHES;
  var MONTH = 'sic_pl_', MAX_SLOTS = 8;
  var OZ = 28.3495, LB = 453.592;

  // ------------------------------------------------------------------ small helpers
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function valid(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d)); }
  function addDays(d, n) { var p = String(d).split('-'), t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); }
  function dayNum(d) { var p = String(d).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function weekday(d) { var p = String(d).split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay(); }       // 0 = Sunday
  function monthOf(d) { return String(d).slice(0, 7); }
  function weekStart(d, first) { var w = weekday(d), f = first === 0 ? 0 : 1; return addDays(d, -((w - f + 7) % 7)); }          // first: 0 = Sunday, 1 = Monday
  function r1(v) { return Math.round(v * 10) / 10; }
  function nz(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }
  function isRecipeId(id) { return String(id || '').indexOf('sic:') === 0; }

  // ------------------------------------------------------------------ totals against targets
  function totals(list) {
    var t = { k: 0, p: 0, c: 0, f: 0, n: 0 };
    (list || []).forEach(function (e) { t.k += nz(e.k); t.p += nz(e.p); t.c += nz(e.c); t.f += nz(e.f); t.n++; });
    t.k = Math.round(t.k); t.p = r1(t.p); t.c = r1(t.c); t.f = r1(t.f);
    return t;
  }
  // goal = { k, p, c, f };  each row: { goal, got, diff, pct, status: 'on' (within 5% for calories, 10% for macros) | 'over' | 'under' | 'none' }
  function vsTarget(t, goal) {
    function row(key, tol) {
      var g = nz(goal && goal[key]), got = nz(t && t[key]), diff = got - g, pct = g > 0 ? diff / g : 0;
      return { goal: g, got: got, diff: r1(diff), pct: pct, status: !g ? 'none' : Math.abs(pct) <= tol ? 'on' : diff > 0 ? 'over' : 'under' };
    }
    return { k: row('k', 0.05), p: row('p', 0.10), c: row('c', 0.10), f: row('f', 0.10) };
  }

  // ------------------------------------------------------------------ meals: which kind of meal each slot is, and how much of the day it carries
  // the person names their meals however they like, so the kind comes from the position: first = breakfast, then lunch, dinner, snacks
  function roles(n) {
    n = Math.max(1, Math.min(MAX_SLOTS, n | 0 || 4));
    if (n === 1) return ['ld'];
    if (n === 2) return ['b', 'ld'];
    if (n === 3) return ['b', 'l', 'd'];
    if (n === 4) return ['b', 'l', 'd', 's'];
    return ['b', 's', 'l', 's', 'd'].concat(new Array(n - 5).fill('s')).slice(0, n);
  }
  function mealShares(n) {
    var rl = roles(n), w = { b: 0.25, l: 0.30, d: 0.35, s: 0.10, ld: 0.65 }, sum = 0, out = [];
    rl.forEach(function (r) { sum += w[r]; });
    rl.forEach(function (r) { out.push(w[r] / sum); });
    return out;
  }

  // ------------------------------------------------------------------ the plan store
  // storage: getItem / setItem / removeItem (localStorage in the app, a plain object in the tests); slotCount(): how many meals the diary has
  function createStore(storage, slotCount) {
    var cache = {}, uidN = 0;
    function readJSON(key, dflt) { try { var s = storage.getItem(key); if (!s) return dflt; var o = JSON.parse(s); return o == null ? dflt : o; } catch (e) { return dflt; } }
    function writeJSON(key, v) { try { storage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }
    function uid() { uidN++; return 'p' + Date.now().toString(36) + uidN.toString(36) + Math.floor(Math.random() * 1296).toString(36); }
    function slots() { var n = slotCount ? slotCount() : 4; return Math.max(1, Math.min(MAX_SLOTS, n | 0 || 4)); }

    function month(m) { if (!cache[m]) { cache[m] = readJSON(MONTH + m, {}); if (typeof cache[m] !== 'object' || Array.isArray(cache[m])) cache[m] = {}; } return cache[m]; }
    function saveMonth(m) {
      var obj = month(m), empty = Object.keys(obj).every(function (d) { var x = obj[d]; return !x || !x.e || !x.e.length; });
      if (empty) { try { storage.removeItem(MONTH + m); } catch (e) {} return true; }
      return writeJSON(MONTH + m, obj);
    }
    function dayObj(d, make) { var mo = month(monthOf(d)), x = mo[d]; if (!x && make) x = mo[d] = { e: [] }; if (x && !x.e) x.e = []; return x || null; }

    function clean(e) {
      var o = { i: e.i || uid(), s: Math.max(0, Math.min(slots() - 1, parseInt(e.s, 10) || 0)), n: String(e.n || 'Item').slice(0, 80), k: Math.round(nz(e.k)), p: r1(nz(e.p)), c: r1(nz(e.c)), f: r1(nz(e.f)) };
      if (e.q != null && e.q !== '') o.q = nz(e.q) || 0;
      if (e.ul) o.ul = String(e.ul).slice(0, 40);
      if (e.g != null && e.g !== '') o.g = r1(nz(e.g));
      if (e.id) o.id = String(e.id).slice(0, 80);
      if (e.r) o.r = String(e.r).slice(0, 60);
      return o;
    }
    function find(d, i) { var x = dayObj(d, false), j; if (!x) return -1; for (j = 0; j < x.e.length; j++) if (x.e[j].i === i) return j; return -1; }
    function entries(d, slot) { var x = dayObj(d, false); if (!x) return []; return slot == null ? x.e.slice() : x.e.filter(function (e) { return e.s === slot; }); }
    function add(d, entry) { if (!valid(d)) return null; var x = dayObj(d, true), e = clean(entry); x.e.push(e); saveMonth(monthOf(d)); return e; }
    function addMany(d, list) {
      if (!valid(d)) return [];
      var x = dayObj(d, true), out = [];
      (list || []).forEach(function (entry) { var e = clean(entry); x.e.push(e); out.push(e); });
      saveMonth(monthOf(d));
      return out;
    }
    function update(d, i, patch) {
      var x = dayObj(d, false), j = find(d, i), merged = {}, k;
      if (j < 0) return null;
      for (k in x.e[j]) merged[k] = x.e[j][k];
      for (k in patch) merged[k] = patch[k];
      if (!patch.id && 'id' in patch) delete merged.id;
      if (!patch.r && 'r' in patch) delete merged.r;
      x.e[j] = clean(merged); x.e[j].i = i; saveMonth(monthOf(d));
      return x.e[j];
    }
    function remove(d, i) { var x = dayObj(d, false), j = find(d, i), gone; if (j < 0) return null; gone = x.e.splice(j, 1)[0]; saveMonth(monthOf(d)); return gone; }
    function clearDay(d, slot) {
      var mo = month(monthOf(d)), x = mo[d], n;
      if (!x) return 0;
      if (slot == null) { n = x.e.length; delete mo[d]; }
      else { n = x.e.length; x.e = x.e.filter(function (e) { return e.s !== slot; }); n -= x.e.length; if (!x.e.length) delete mo[d]; }
      saveMonth(monthOf(d)); return n;
    }
    // copy a day (or one meal of it) onto another day; entries are copied by value with new ids
    function copyDay(from, to, o) {
      var src = entries(from, o && o.slot != null ? o.slot : null), n = 0;
      src.forEach(function (e) { var c = {}, k; for (k in e) c[k] = e[k]; delete c.i; if (o && o.toSlot != null) c.s = o.toSlot; if (add(to, c)) n++; });
      return n;
    }
    function dayTotals(d) { return totals(entries(d)); }
    // every planned day in [a, b], oldest first: [{ d, k, p, c, f, n }]
    function range(a, b) {
      var out = [], d = a, guard = 0, t;
      while (dayNum(d) <= dayNum(b) && guard++ < 800) {
        t = dayTotals(d);
        if (t.n) out.push({ d: d, k: t.k, p: t.p, c: t.c, f: t.f, n: t.n });
        d = addDays(d, 1);
      }
      return out;
    }
    // the entries of every planned day in [a, b]: [{ d, e: [entry] }] (days with nothing are left out)
    function days(a, b) {
      var out = [], d = a, guard = 0, e;
      while (dayNum(d) <= dayNum(b) && guard++ < 800) { e = entries(d); if (e.length) out.push({ d: d, e: e }); d = addDays(d, 1); }
      return out;
    }
    function allDays() {
      var out = {}, i, key, n = 0, keys = [];
      try { n = storage.length; } catch (e) { n = 0; }
      for (i = 0; i < n; i++) { key = storage.key(i); if (key && key.indexOf(MONTH) === 0) keys.push(key); }
      keys.sort();
      keys.forEach(function (k) { var o = month(k.slice(MONTH.length)), d; for (d in o) if (o[d] && o[d].e && o[d].e.length) out[d] = { e: o[d].e.map(function (x) { var y = {}, kk; for (kk in x) y[kk] = x[kk]; return y; }) }; });
      return out;
    }
    // days: { 'YYYY-MM-DD': { e: [entry] } }; mode 'skip' leaves a day that already has a plan alone, 'replace' swaps it, 'add' appends. Returns { days, entries, skipped }
    function importDays(src, mode) {
      var res = { days: 0, entries: 0, skipped: 0 }, d, made;
      for (d in src || {}) {
        if (!valid(d) || !src[d] || !Array.isArray(src[d].e)) continue;
        if (entries(d).length && mode === 'skip') { res.skipped++; continue; }
        if (mode === 'replace') clearDay(d);
        made = addMany(d, src[d].e.map(function (x) { var y = {}, k; for (k in x) y[k] = x[k]; delete y.i; return y; }));
        if (made.length) { res.days++; res.entries += made.length; }
      }
      return res;
    }
    function wipe() { Object.keys(allDays()).forEach(function (d) { clearDay(d); }); }
    function reload() { cache = {}; }
    return { entries: entries, add: add, addMany: addMany, update: update, remove: remove, clearDay: clearDay, copyDay: copyDay, totals: dayTotals, range: range, days: days, allDays: allDays, importDays: importDays, exportDays: allDays, wipe: wipe, reload: reload, find: find, uid: uid, slots: slots };
  }

  // ------------------------------------------------------------------ recipes as the plan sees them
  // a recipe by id: built-in ('sic:...') or one of yours (userRecipes: the list from SIC.diary.recipes())
  function recipeById(id, userRecipes) {
    var i;
    if (isRecipeId(id)) return D ? D.get(String(id).slice(4)) : null;
    for (i = 0; i < (userRecipes || []).length; i++) if (userRecipes[i].id === id) return R.clean(userRecipes[i]);
    return null;
  }
  // how many servings of the recipe an entry stands for
  function servingsOf(e, rec) {
    var per;
    if (!rec) return e.q > 0 ? e.q : 1;
    per = R.perServing(rec);
    if (e.ul === 'serving') return e.q > 0 ? e.q : 1;
    if (e.ul === 'whole recipe') return (e.q > 0 ? e.q : 1) * rec.servings;
    if (e.g > 0 && per.g > 0) return e.g / per.g;
    return e.q > 0 ? e.q : 1;
  }
  // an entry as ingredient lines: [{ id, n, g, from }]  (g = grams, or ml for drinks; 0 when not known)
  function entryLines(e, rec) {
    var sv, m;
    if (e.r) {
      if (!rec || !rec.items) return [{ id: '', n: e.n, g: 0, from: e.n }];
      sv = servingsOf(e, rec); m = sv / (rec.servings || 1);
      return rec.items.map(function (it) { return { id: it.id || '', n: it.n, g: nz(it.g) * m, from: e.n }; });
    }
    return [{ id: e.id || '', n: e.n, g: nz(e.g), from: '' }];
  }

  // ------------------------------------------------------------------ writing quantities for a shopping list
  function fracText(v, step) {                                   // 1.25 -> '1 1/4'  (step: 4 = quarters, 2 = halves); never '0'
    var st = step || 4, q = Math.max(1, Math.round(v * st)), whole = Math.floor(q / st), part = q % st, txt;
    if (part === 0) return String(whole);
    txt = st === 2 ? '1/2' : (part === 2 ? '1/2' : part + '/4');
    return (whole ? whole + ' ' : '') + txt;
  }
  function weightText(g, imperial) {
    var oz, lb, rest;
    g = nz(g);
    if (!g) return '';
    if (!imperial) {
      if (g >= 1000) return (Math.round(g / 10) / 100) + ' kg';
      return (g >= 100 ? Math.round(g / 5) * 5 : Math.round(g)) + ' g';
    }
    if (g < OZ * 0.95) return Math.max(1, Math.round(g)) + ' g';
    oz = g / OZ;
    if (g >= LB) {
      lb = Math.floor(g / LB); rest = Math.round((g - lb * LB) / OZ);
      if (rest >= 16) { lb++; rest -= 16; }
      return lb + ' lb' + (rest ? ' ' + rest + ' oz' : '');
    }
    return (oz >= 10 ? String(Math.round(oz)) : String(Math.round(oz * 2) / 2)) + ' oz';
  }
  function volText(ml, imperial) {
    ml = nz(ml);
    if (!ml) return '';
    if (!imperial) return ml >= 1000 ? (Math.round(ml / 10) / 100) + ' L' : (ml >= 100 ? Math.round(ml / 5) * 5 : Math.round(ml)) + ' ml';
    if (ml < 14) return fracText(ml / 4.93, 2) + ' tsp';
    if (ml < 59) return fracText(ml / 14.79, 2) + ' tbsp';
    if (ml < 950) return fracText(ml / 236.6, 4) + ' cup' + (ml / 236.6 > 1.12 ? 's' : '');
    return fracText(ml / 946.35, 4) + ' qt';
  }
  var COUNT_RE = /^(extra large|large|medium|small|slice|clove|breast|thigh|fillet|tortilla|pita|whole|stalk|ear|white|container|bag|block|can)\b/i;
  var PLURAL = { clove: 1, slice: 1, tortilla: 1, breast: 1, thigh: 1, fillet: 1, pita: 1, stalk: 1, ear: 1, container: 1, bag: 1, block: 1, can: 1, white: 1, cup: 1, scoop: 1, handful: 1, spear: 1, cake: 1, square: 1, olive: 1, mushroom: 1, cherry: 1, baby: 1, pinch: 1, link: 1 };
  function countUnit(food) {
    var us = (food && food.units) || [], i, c = food.cat, id = food.id;
    var produce = c === 'veg' || c === 'fruit', bakery = c === 'grain' && /^(bread|bagel|tortilla|english-muffin|pita|croissant)/.test(id), cut = c === 'protein', pack = c === 'dairy';
    if (!(produce || bakery || cut || pack)) return null;
    for (i = 0; i < us.length; i++) {
      if (!COUNT_RE.test(us[i].l)) continue;
      if (pack && !/^container/i.test(us[i].l)) continue;
      return us[i];
    }
    return null;
  }
  // '2' + 'clove' -> 'cloves', 'cup chopped' -> 'cups chopped', 'tortilla (8 in)' -> 'tortillas (8 in)'; adjectives (large, medium) stay as they are
  function plural(label, n) {
    var m = /^(\S+)(.*)$/.exec(label);
    if (!m || n <= 1 || !PLURAL[m[1]]) return label;
    return m[1] + 's' + m[2];
  }
  function unitNamed(food, label) { var us = (food && food.units) || [], i; for (i = 0; i < us.length; i++) if (us[i].l === label) return us[i]; return null; }
  // what to write on a shopping list for `g` grams (ml for a drink) of a food: counts for things you count, spoons for oils and sauces, else weight
  function buyText(food, g, imperial) {
    var cu, n, c, tb, ts, sc, n2;
    g = nz(g);
    if (!g) return '';
    if (!food) return weightText(g, imperial);
    cu = countUnit(food);
    if (cu) {
      n = g / cu.g;
      if (n >= 0.4 && n <= 80) {
        c = Math.max(1, Math.ceil(n - 0.08));
        return c + ' ' + plural(cu.l, c) + (food.cat === 'protein' && cu.g >= 40 && !/\(/.test(cu.l) && !/^egg-/.test(food.id) ? ' (' + weightText(g, imperial) + ')' : '');      // meat and fish also say how much it weighs
      }
    }
    if (food.cat === 'supp') { sc = unitNamed(food, 'scoop'); if (sc && g / sc.g >= 0.4) { c = Math.ceil(g / sc.g - 0.08); return c + ' scoop' + (c > 1 ? 's' : ''); } }
    if (imperial && (food.cat === 'oil' || food.cat === 'sauce')) {
      tb = unitNamed(food, 'tbsp'); ts = unitNamed(food, 'tsp');
      if (tb) {
        n = g / tb.g;
        if (n >= 16) return fracText(n / 16, 4) + ' cup' + (n / 16 > 1.12 ? 's' : '');
        if (n < 1 && ts) { n2 = g / ts.g; if (n2 >= 0.4) return fracText(n2, 2) + ' tsp'; }
        if (n >= 0.4) return fracText(n, 2) + ' tbsp';
      }
    }
    if (food.base === 'ml') return volText(g, imperial);
    return weightText(g, imperial);
  }

  // an amount for COOKING: a household measure when the weight comes out even in one (2 large, 1/2 cup, 3 tbsp), else the weight; the weight follows in brackets
  function niceQuarter(n) { var q = Math.round(n * 4) / 4; return q >= 0.25 && Math.abs(n - q) <= Math.max(0.03, q * 0.04) ? q : 0; }
  function weightBoth(g, imperial) {                           // cooking: grams first, with the ounces beside them for imperial
    var w = weightText(g, imperial);
    return imperial && g >= OZ * 0.95 ? (g >= 1000 ? w : Math.round(g) + ' g (' + w + ')') : w;
  }
  function amountText(food, g, imperial) {
    var us, i, u, q, best = null, bestScore = 1e9, score, label, wt, txt;
    g = nz(g);
    if (!g) return '';
    if (!food) return weightBoth(g, imperial);
    us = food.units || [];
    for (i = 0; i < us.length; i++) {
      u = us[i];
      if (/^(half|quarter) |serving|^(half|whole)$/i.test(u.l)) continue;
      q = niceQuarter(g / u.g);
      if (!q || (q < 1 && !/^(cup|tbsp|tsp|scoop|handful)/.test(u.l))) continue;           // you do not use 1/2 of an egg or a slice: only measures come in fractions
      score = (q % 1 === 0 ? 0 : q % 0.5 === 0 ? 1 : 2) + (q < 1 ? 1.5 : 0) + (q > 8 ? 2 : 0) + i * 0.1;
      if (score < bestScore) { bestScore = score; best = { u: u, q: q }; }
    }
    if (!best) return food.base === 'ml' ? volText(g, imperial) : weightBoth(g, imperial);
    label = plural(best.u.l, best.q);
    txt = fracText(best.q, 4) + ' ' + label;
    wt = food.base === 'ml' ? volText(g, imperial) : weightText(g, imperial);
    if (!/\(/.test(best.u.l) && wt !== txt && (g >= 40 || /^(cup|tbsp|tsp|scoop|handful)/.test(best.u.l) && g >= 10)) txt += ' (' + wt + ')';
    return txt;
  }

  // ------------------------------------------------------------------ shopping lists
  var AISLES = [['produce', 'Produce'], ['meat', 'Meat & fish'], ['dairy', 'Dairy & eggs'], ['bakery', 'Bread & bakery'], ['pantry', 'Pantry'], ['frozen', 'Frozen'], ['other', 'Everything else']];
  function aisleOf(food) {
    var id, c;
    if (!food) return 'other';
    id = food.id; c = food.cat;
    if (c === 'protein') return /^(egg-|tofu|tempeh)/.test(id) ? 'dairy' : /canned|jerky/.test(id) ? 'pantry' : 'meat';
    if (c === 'dairy') return 'dairy';
    if (c === 'veg') return /frozen/.test(id) ? 'frozen' : /canned|pickles|olives/.test(id) ? 'pantry' : 'produce';
    if (c === 'fruit') return /canned|dried|raisins|dates|figs|prunes|dried-coconut|applesauce|juice|cranberries-sweetened/.test(id) ? 'pantry' : 'produce';
    if (c === 'grain') return /^(bread|bagel|tortilla|english-muffin|pita|croissant)/.test(id) ? 'bakery' : 'pantry';
    if (c === 'meal') return 'other';
    return 'pantry';
  }
  // 'Chicken Breast (skinless, boneless, raw)' -> 'Chicken Breast, skinless, boneless';  how it is cooked does not matter in a shop
  function shopName(food) {
    var m, base, parts, keep;
    if (!food) return '';
    m = /^([^(]+?)\s*\(([^)]*)\)\s*$/.exec(food.name);
    if (!m) return food.name;
    base = m[1]; parts = m[2].split(/,\s*/);
    keep = parts.filter(function (p) { return !/^(raw|uncooked|cooked|typical|drained|roasted|grilled|baked|boiled|hard-boiled|broiled|jar)$/i.test(p); });
    return keep.length ? base + ', ' + keep.join(', ') : base;
  }
  // cooked foods turned back into what you buy: the same calories, so  grams cooked x (kcal per 100 g cooked / kcal per 100 g raw)  grams raw
  var RAW_TWIN = {
    'white-rice-cooked': 'white-rice-uncooked', 'brown-rice-cooked': 'brown-rice-uncooked', 'quinoa-cooked': 'quinoa-uncooked', 'pasta-white-cooked': 'pasta-white-uncooked',
    'pasta-whole-wheat-cooked': 'pasta-whole-wheat-uncooked', 'lentils-cooked': 'lentils-uncooked', 'oatmeal-cooked-with-water': 'oats-uncooked', 'chicken-breast-roasted-skinless': 'chicken-breast-skinless-boneless-raw',
    'chicken-breast-skinless-boneless-grilled': 'chicken-breast-skinless-boneless-raw', 'chicken-thigh-skinless-boneless-grilled': 'chicken-thigh-skinless-boneless-raw', 'ground-turkey-93-lean-cooked': 'ground-turkey-93-lean-raw',
    'pork-tenderloin-roasted': 'pork-tenderloin-raw', 'salmon-atlantic-wild-cooked': 'salmon-atlantic-wild-raw', 'salmon-atlantic-farmed-cooked': 'salmon-atlantic-farmed-raw', 'tilapia-cooked': 'tilapia-raw', 'egg-whole-hard-boiled': 'egg-whole-raw', 'egg-whole-fried': 'egg-whole-raw',
    'broccoli-cooked': 'broccoli-raw', 'spinach-cooked': 'spinach-raw', 'asparagus-cooked': 'asparagus-raw', 'carrots-cooked': 'carrots-raw', 'green-beans-cooked': 'green-beans-raw', 'cabbage-cooked': 'cabbage-raw',
    'sweet-potato-baked': 'sweet-potato-raw', 'white-potato-baked': 'white-potato-raw', 'shrimp-cooked': 'shrimp-raw', 'crab-cooked': 'crab-raw', 'clams-cooked': 'clams-raw', 'catfish-farmed-cooked': 'catfish-farmed-raw',
    'tuna-yellowfin-cooked': 'tuna-yellowfin-raw', 'ground-beef-85-lean-broiled': 'ground-beef-85-lean-raw', 'ground-beef-93-lean-broiled': 'ground-beef-93-lean-raw', 'ground-beef-97-lean-broiled': 'ground-beef-97-lean-raw'
  };
  function toBuyable(food, g) {
    var raw, f2;
    if (!food || !RAW_TWIN[food.id]) return { food: food, g: g };
    f2 = F.get(RAW_TWIN[food.id]);
    if (!f2) return { food: food, g: g };
    return { food: f2, g: /^egg-/.test(food.id) ? g : g * (food.k / (f2.k || 1)) };
  }

  // list: [{ e: entry }] or plain entries;  o = { recipe(id) -> recipe, food(id) -> food, imperial }
  // -> { aisles: [{ id, name, rows: [{ key, id, n, g, text, cat, from: [meal names], aisle }] }], staples: [words], count }
  function shopping(list, o) {
    o = o || {};
    var lookup = o.food || function (id) { return F.get(id); }, getRec = o.recipe || function () { return null; }, imperial = o.imperial !== false;
    var rows = {}, staples = {}, order = [], aisles = {}, out = [], count = 0;
    (list || []).forEach(function (x) {
      var e = x && x.e ? x.e : x, rec;
      if (!e) return;
      rec = e.r ? getRec(e.r) : null;
      if (rec && rec.staples) rec.staples.forEach(function (s) { staples[s] = 1; });
      entryLines(e, rec).forEach(function (ln) {
        var food = ln.id ? lookup(ln.id) : null, g = ln.g, key, row, b;
        if (food) { b = toBuyable(food, g); food = b.food; g = b.g; key = food.id; }
        else key = 'n:' + String(ln.n || '').toLowerCase();
        row = rows[key];
        if (!row) { row = rows[key] = { key: key, id: food ? food.id : '', n: food ? shopName(food) : ln.n, g: 0, from: [], cat: food ? food.cat : 'meal', food: food, aisle: aisleOf(food) }; order.push(key); }
        row.g += g;
        if (ln.from && row.from.indexOf(ln.from) < 0) row.from.push(ln.from);
      });
    });
    order.forEach(function (k) {
      var row = rows[k];
      row.g = r1(row.g);
      row.text = row.food ? buyText(row.food, row.g, imperial) : '';
      (aisles[row.aisle] = aisles[row.aisle] || []).push(row);
      count++;
    });
    AISLES.forEach(function (a) {
      var rs = aisles[a[0]];
      if (!rs || !rs.length) return;
      rs.sort(function (x, y) { var u = x.n.toLowerCase(), v = y.n.toLowerCase(); return u < v ? -1 : u > v ? 1 : 0; });
      rs.forEach(function (r) { delete r.food; });
      out.push({ id: a[0], name: a[1], rows: rs });
    });
    return { aisles: out, staples: Object.keys(staples).sort(), count: count };
  }
  // the list as plain text (to share or paste): aisle headings, one line per thing, "[ ]" boxes
  function shoppingText(sh, title, o) {
    var lines = [], skip = (o && o.skip) || {};
    if (title) lines.push(title, '');
    sh.aisles.forEach(function (a) {
      var rs = a.rows.filter(function (r) { return !skip[r.key]; });
      if (!rs.length) return;
      lines.push(a.name.toUpperCase());
      rs.forEach(function (r) { lines.push('[ ] ' + r.n + (r.text ? ' - ' + r.text : '')); });
      lines.push('');
    });
    ((o && o.extra) || []).forEach(function (x, i, arr) { if (!i) lines.push('ALSO'); lines.push('[ ] ' + x); if (i === arr.length - 1) lines.push(''); });
    if (sh.staples && sh.staples.length && !(o && o.noStaples)) lines.push('CHECK YOUR CUPBOARD', sh.staples.join(', '));
    return lines.join('\n').replace(/\n+$/, '');
  }

  // ------------------------------------------------------------------ suggesting a day
  function prng(seed) {
    var a = (seed | 0) || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // a candidate for the pool: a built-in dish or one of your recipes that says which meals it suits
  function candidateOf(rec, builtIn) {
    var ps = R.perServing(rec);
    return { r: builtIn ? 'sic:' + rec.id : rec.id, n: rec.name, slot: rec.slot || '', per: ps, flags: builtIn ? rec.diet : (D ? D.flagsOfItems(rec.items) : {}), mine: !builtIn };
  }
  // every dish and every one of your recipes that has a meal set, as candidates
  function poolFrom(userRecipes) {
    var out = [];
    if (D) D.all().forEach(function (d) { out.push(candidateOf(d, true)); });
    (userRecipes || []).forEach(function (r) { var c = R.clean(r); if (c.slot && c.items.length) out.push(candidateOf(c, false)); });
    return out;
  }
  var GRID = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
  // small foods that close a gap: [food id, grams, kind]
  var ADDONS = [
    ['whey-protein-powder-typical', 31, 'p'], ['plant-protein-powder-typical', 33, 'p'], ['greek-yogurt-plain-nonfat', 170, 'p'], ['egg-white-raw', 99, 'p'], ['chicken-breast-roasted-skinless', 113, 'p'], ['tofu-uncooked', 85, 'p'], ['cottage-cheese-plain-fat-free', 113, 'p'],
    ['banana', 118, 'c'], ['apple', 182, 'c'], ['orange', 131, 'c'], ['white-rice-cooked', 158, 'c'], ['oats-uncooked', 40, 'c'], ['bread-whole-wheat', 56, 'c'],
    ['almonds', 28, 'f'], ['peanut-butter', 32, 'f'], ['olive-oil', 13.5, 'f'], ['avocado-raw', 100, 'f']
  ];
  function dishEntry(c, mult, slot) {
    return { s: slot, n: c.n, k: Math.round(c.per.k * mult), p: r1(c.per.p * mult), c: r1(c.per.c * mult), f: r1(c.per.f * mult), q: mult, ul: 'serving', g: r1(c.per.g * mult), id: '', r: c.r };
  }
  function foodEntry(food, g, slot) {
    var s = F.scale(food, g, food.base === 'ml' ? 'ml' : 'g'), us = food.units || [], i, u, n, ul = food.base === 'ml' ? 'ml' : 'g', q = g;
    for (i = 0; i < us.length; i++) {
      u = us[i]; n = g / u.g;
      if (n >= 0.5 && Math.abs(n * 4 - Math.round(n * 4)) < 0.04) { ul = u.l; q = Math.round(n * 4) / 4; break; }
    }
    return { s: slot, n: food.name, k: s.k, p: s.p, c: s.c, f: s.f, q: q, ul: ul, g: s.g, id: food.id, r: '' };
  }
  // the day: how far the totals t are from the goal g (smaller is better); protein short of goal costs the most, going over costs little
  function dayCost(t, g) {
    var ek = Math.abs(t.k - g.k) / g.k, ep = g.p > 0 ? (t.p < g.p ? (g.p - t.p) / g.p : 0.35 * (t.p - g.p) / g.p) : 0, ec = g.c > 0 ? Math.abs(t.c - g.c) / g.c : 0, ef = g.f > 0 ? Math.abs(t.f - g.f) / g.f : 0;
    return 4 * ek + 2 * ep + 0.5 * ec + 0.5 * ef;
  }
  // o = { target: {k,p,c,f}, meals: number of meals, fill: [slot,...] (default all), keep: [entries already in the day], pool: candidates (poolFrom), diet: {veg:true,...}, avoid: [recipe ids],
  //       seed: number, tries: number, addons: false to switch the simple foods off }
  // returns { entries: [new entries], totals: of keep + new, goal: what was aimed at, status: 'ok' | 'near' | 'far', missing: [slots with nothing to suggest], notes: [text] }
  function suggest(o) {
    o = o || {};
    var tg = o.target || {}, n = o.meals || 4, rl = roles(n), sh = mealShares(n), keep = o.keep || [], kt = totals(keep), diet = o.diet || {}, avoid = {}, pool = o.pool || poolFrom([]), rnd = prng(o.seed == null ? 7 : o.seed), tries = o.tries || 360;
    var goal = { k: nz(tg.k) - kt.k, p: Math.max(0, nz(tg.p) - kt.p), c: Math.max(0, nz(tg.c) - kt.c), f: Math.max(0, nz(tg.f) - kt.f) }, fill = (o.fill || rl.map(function (x, i) { return i; })).filter(function (s) { return s >= 0 && s < n; }), res, best = [], missing = [], notes = [];
    var order = fill.slice().sort(function (a, b) { var w = { d: 0, ld: 1, l: 1, b: 2, s: 3 }; return (w[rl[a]] - w[rl[b]]) || (a - b); });
    var shareSum = 0, perSlot = {}, cands = {}, ai;
    (o.avoid || []).forEach(function (id) { avoid[id] = 1; });
    if (!(nz(tg.k) > 0)) return { entries: [], totals: kt, goal: goal, status: 'far', missing: fill.slice(), notes: ['no-target'] };
    if (goal.k < 80 || !fill.length) return { entries: [], totals: kt, goal: goal, status: 'ok', missing: [], notes: [fill.length ? 'already-full' : 'nothing-to-fill'] };
    fill.forEach(function (s) { shareSum += sh[s]; });
    fill.forEach(function (s) { perSlot[s] = goal.k * sh[s] / shareSum; });

    // who may fill which meal: suits the meal, fits the diet.  level 0 also skips the avoid list, 1 ignores it, 2 also takes dishes made for another time of day (a tight diet can leave a meal with nothing)
    var OTHER = { b: 'lds', l: 'dbs', d: 'lbs', s: 'bld', ld: 'bs' };
    function eligible(slot, level) {
      var letters = rl[slot] + (level >= 2 ? OTHER[rl[slot]] : '');
      return pool.filter(function (c) {
        var ok = false, i;
        for (i = 0; i < letters.length; i++) if (c.slot.indexOf(letters[i]) >= 0) ok = true;
        if (!ok) return false;
        if (D && !D.fits(c.flags, diet)) return false;
        if (level < 1 && avoid[c.r]) return false;
        return true;
      });
    }
    function bestMult(c, slot) {
      var want = perSlot[slot], b = 1, bd = 1e9, i, d, top = rl[slot] === 's' ? 2 : 3;
      for (i = 0; i < GRID.length; i++) { if (GRID[i] > top) continue; d = Math.abs(c.per.k * GRID[i] - want) + Math.abs(GRID[i] - 1) * 12; if (d < bd) { bd = d; b = GRID[i]; } }
      return b;
    }
    fill.forEach(function (s) {
      var list = eligible(s, 0);
      if (list.length < 3) list = eligible(s, 1);
      if (!list.length) { list = eligible(s, 2); if (list.length) notes.push('other-time'); }
      if (!list.length) { missing.push(s); return; }
      // the ten that sit best on this meal's share of the day (so the draw is varied but never silly)
      list = list.map(function (c) { var m = bestMult(c, s); return { c: c, m: m, d: Math.abs(c.per.k * m - perSlot[s]) / perSlot[s] + (c.per.p * m / Math.max(1, c.per.k * m)) * -1.2 }; }).sort(function (x, y) { return x.d - y.d; });
      cands[s] = list.slice(0, 10).map(function (x) { return x.c; });
    });
    order = order.filter(function (s) { return cands[s] && cands[s].length; });
    if (!order.length) return { entries: [], totals: kt, goal: goal, status: 'far', missing: missing, notes: ['nothing-fits'] };

    var none = { k: 0, p: 0, c: 0, f: 0 };
    // one way of filling the meals (a recipe each, how many servings of it) plus whatever simple foods are already added (extra), as a number: smaller is better
    function evalCombo(pick, mult, extra) {
      var t = { k: extra.k, p: extra.p, c: extra.c, f: extra.f }, pen = 0;
      order.forEach(function (s, i) {
        var c = pick[i], m = mult[i];
        t.k += c.per.k * m; t.p += c.per.p * m; t.c += c.per.c * m; t.f += c.per.f * m;
        pen += 0.35 * Math.abs(c.per.k * m - perSlot[s]) / goal.k + 0.02 * Math.abs(m - 1) + (avoid[c.r] ? 0.12 : 0);
      });
      return dayCost(t, goal) + pen;
    }
    // nudge the servings of each meal up or down a step while that helps
    function polish(pick, mult, extra) {
      var cur = evalCombo(pick, mult, extra), pass, i, j, trial, c2, top, moved;
      for (pass = 0; pass < 4; pass++) {
        moved = false;
        for (i = 0; i < order.length; i++) {
          top = rl[order[i]] === 's' ? 2 : 3;
          for (j = 0; j < GRID.length; j++) {
            if (GRID[j] > top || GRID[j] === mult[i]) continue;
            trial = mult.slice(); trial[i] = GRID[j]; c2 = evalCombo(pick, trial, extra);
            if (c2 < cur - 1e-9) { cur = c2; mult = trial; moved = true; }
          }
        }
        if (!moved) break;
      }
      return { pick: pick, mult: mult, cost: cur };
    }
    for (ai = 0; ai < tries; ai++) {
      var pick = [], used = {}, mult, ok = true;
      order.forEach(function (s) {
        var list = cands[s].filter(function (c) { return !used[c.r]; }), c;
        if (!list.length) { ok = false; return; }
        c = list[Math.floor(rnd() * list.length)]; used[c.r] = 1; pick.push(c);
      });
      if (!ok) continue;
      mult = pick.map(function (c, i) { return bestMult(c, order[i]); });
      best.push(polish(pick, mult, none));
    }
    best.sort(function (a, b) { return a.cost - b.cost; });
    if (!best.length) return { entries: [], totals: kt, goal: goal, status: 'far', missing: missing, notes: ['nothing-fits'] };
    // the draw: the best few are near-equal, so a different seed gives a different (still good) day
    var seen = {}, uniq = [];
    best.forEach(function (b) { var key = b.pick.map(function (c, i) { return c.r + '@' + b.mult[i]; }).join('|'); if (!seen[key]) { seen[key] = 1; uniq.push(b); } });
    var choice = uniq[o.pickBest ? 0 : Math.min(uniq.length - 1, Math.floor(rnd() * Math.min(3, uniq.length)))], extra = none, adds = [], addSlot = order.slice().sort(function (a, b) { return (rl[b] === 's') - (rl[a] === 's') || b - a; })[0];

    // a gap is left?  try one or two simple foods (each tried with the meals re-balanced around it)
    if (o.addons !== false) {
      var round, bestAdd, cur = choice.cost;
      for (round = 0; round < 2; round++) {
        bestAdd = null;
        ADDONS.forEach(function (ad) {
          var food = F.get(ad[0]), m, sc, ex, pol;
          if (!food || !(D && D.fits(D.foodFlags(food), diet)) || adds.some(function (a) { return a.food.id === food.id; })) return;
          for (m = 1; m <= 3; m++) {
            sc = F.scale(food, ad[1] * m, food.base === 'ml' ? 'ml' : 'g');
            ex = { k: extra.k + sc.k, p: extra.p + sc.p, c: extra.c + sc.c, f: extra.f + sc.f };
            pol = polish(choice.pick, choice.mult, ex);
            if (!bestAdd || pol.cost < bestAdd.cost) bestAdd = { cost: pol.cost, food: food, g: ad[1] * m, ex: ex, mult: pol.mult };
          }
        });
        if (bestAdd && bestAdd.cost < cur - 0.03) { adds.push(bestAdd); extra = bestAdd.ex; choice = { pick: choice.pick, mult: bestAdd.mult, cost: bestAdd.cost }; cur = bestAdd.cost; } else break;
      }
    }
    var made = choice.pick.map(function (c, i) { return dishEntry(c, choice.mult[i], order[i]); });
    adds.forEach(function (a) { made.push(foodEntry(a.food, a.g, addSlot)); });
    var tot = totals(keep.concat(made)), vs = vsTarget(tot, { k: nz(tg.k), p: nz(tg.p), c: nz(tg.c), f: nz(tg.f) });
    var status = vs.k.status === 'on' && vs.p.status !== 'under' ? 'ok' : Math.abs(vs.k.pct) <= 0.10 ? 'near' : 'far';
    return { entries: made, totals: tot, goal: goal, vs: vs, status: status, missing: missing, notes: notes };
  }

  root.SICPLAN = {
    createStore: createStore, totals: totals, vsTarget: vsTarget, roles: roles, mealShares: mealShares, recipeById: recipeById, servingsOf: servingsOf, entryLines: entryLines,
    shopping: shopping, shoppingText: shoppingText, buyText: buyText, amountText: amountText, weightText: weightText, volText: volText, fracText: fracText, shopName: shopName, aisleOf: aisleOf, AISLES: AISLES,
    poolFrom: poolFrom, suggest: suggest, ADDONS: ADDONS, isRecipeId: isRecipeId, weekStart: weekStart, addDays: addDays, dayNum: dayNum, weekday: weekday, valid: valid, monthOf: monthOf, MONTH: MONTH, RAW_TWIN: RAW_TWIN, toBuyable: toBuyable
  };
})(typeof window !== 'undefined' ? window : globalThis);
