/* ============================================================================================
   SIC recipes (v0.9.0)  -  pure functions, no DOM (window.SICREC)
   A recipe is  { id, name, servings, items: [item], note, t }  (v0.9.1 adds optional steps [{t, s}], mins [prep, cook], slot 'blds', staples [words])  and an ITEM keeps its numbers BY VALUE, exactly like a diary entry,
   so editing or deleting a food later never changes a recipe you already built:
     { n: name, k: kcal, p, c, f: grams of protein / carbs / fat for the amount used, q: amount, ul: unit label, u: unit id, g: grams or ml of it (0 when unknown), id: food id ('' for a quick item) }
   asFood() turns a recipe into an ordinary food whose household unit is ONE SERVING (and "whole recipe"), so the add-food and serving windows,
   the diary and the health file need no special cases.  When every ingredient has a weight the recipe can also be measured in grams / ounces.
   ============================================================================================ */
(function (root) {
  'use strict';
  var MAX_ITEMS = 40, MAX_SERVINGS = 99, MIN_SERVINGS = 0.25, MAX_STEPS = 30, MAX_TIMER = 14400, MAX_STAPLES = 20;

  function nz(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function str(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }

  // one ingredient, cleaned
  function item(x) {
    x = x || {};
    var o = { n: str(x.n != null ? x.n : x.name, 80) || 'Ingredient', k: Math.round(nz(x.k)), p: r1(nz(x.p)), c: r1(nz(x.c)), f: r1(nz(x.f)) };
    if (x.q != null && x.q !== '') o.q = r2(nz(x.q));
    if (x.ul) o.ul = str(x.ul, 40);
    if (x.u) o.u = str(x.u, 40);
    o.g = r1(nz(x.g));
    if (x.id) o.id = str(x.id, 80);
    if (x.r) o.r = str(x.r, 60);
    return o;
  }
  // a diary entry / scaled food is already the right shape
  function fromEntry(e) { return item(e); }

  function servingsOf(v) { var s = parseFloat(v); if (!isFinite(s) || s <= 0) return 1; return r2(Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, s))); }

  // how-to steps (v0.9.1): [{ t: 'text', s: seconds for a timer (optional) }], at most MAX_STEPS
  function stepsOf(list) {
    var out = [];
    (Array.isArray(list) ? list : []).slice(0, MAX_STEPS).forEach(function (x) {
      var t = str(x && typeof x === 'object' ? x.t : x, 400), s = x && typeof x === 'object' ? Math.round(+x.s) : 0, o;
      if (!t) return;
      o = { t: t };
      if (isFinite(s) && s >= 1 && s <= MAX_TIMER) o.s = s;
      out.push(o);
    });
    return out;
  }
  // [prep, cook] minutes
  function minsOf(m) {
    if (!Array.isArray(m)) return null;
    var a = Math.round(+m[0]), b = Math.round(+m[1]);
    a = isFinite(a) && a > 0 ? Math.min(a, 600) : 0; b = isFinite(b) && b > 0 ? Math.min(b, 600) : 0;
    return a || b ? [a, b] : null;
  }
  // which meals it suits: letters of 'blds' (breakfast, lunch, dinner, snack), in that order, once each
  function slotOf(v) { var s = String(v == null ? '' : v).toLowerCase(), o = ''; 'blds'.split('').forEach(function (ch) { if (s.indexOf(ch) >= 0) o += ch; }); return o; }
  function staplesOf(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (x) { var t = str(x, 30).toLowerCase(); if (t && out.indexOf(t) < 0 && out.length < MAX_STAPLES) out.push(t); });
    return out;
  }

  // a stored (or imported) recipe, made safe.  steps / mins / slot / staples are kept only when there is something to keep, so a recipe without them is exactly what it was in 0.9.0
  function clean(r) {
    r = r || {};
    var list = Array.isArray(r.items) ? r.items : [], o = { id: str(r.id, 60), name: str(r.name, 60) || 'Recipe', servings: servingsOf(r.servings), items: list.slice(0, MAX_ITEMS).map(item), note: str(r.note, 400), t: isFinite(+r.t) ? +r.t : 0 }, st = stepsOf(r.steps), mn = minsOf(r.mins), sl = slotOf(r.slot), sp = staplesOf(r.staples);
    if (st.length) o.steps = st;
    if (mn) o.mins = mn;
    if (sl) o.slot = sl;
    if (sp.length) o.staples = sp;
    return o;
  }

  function totals(r) {
    var t = { k: 0, p: 0, c: 0, f: 0, g: 0, n: 0, unknownG: 0 };
    ((r && r.items) || []).forEach(function (it) {
      t.k += it.k || 0; t.p += it.p || 0; t.c += it.c || 0; t.f += it.f || 0; t.n++;
      if (it.g > 0) t.g += it.g; else t.unknownG++;
    });
    t.k = Math.round(t.k); t.p = r1(t.p); t.c = r1(t.c); t.f = r1(t.f); t.g = r1(t.g);
    return t;
  }
  function perServing(r) {
    var t = totals(r), s = servingsOf(r && r.servings);
    return { k: Math.round(t.k / s), p: r1(t.p / s), c: r1(t.c / s), f: r1(t.f / s), g: r1(t.g / s), servings: s };
  }
  function summary(r) {
    var s = perServing(r), n = (r && r.items ? r.items.length : 0);
    return (s.servings === 1 ? '1 serving' : s.servings + ' servings') + ' · ' + s.k + ' kcal each · P ' + s.p + ' · C ' + s.c + ' · F ' + s.f + (n ? '' : ' · no ingredients yet');
  }

  // the recipe as a food:  per-100 numbers from the whole pot, one unit called "serving" (and "whole recipe" when it makes more than one)
  // F is SICFOODS (used to index the food for searching); without it the plain object comes back
  function asFood(r, F) {
    r = clean(r);
    var t = totals(r), sv = r.servings, known = t.n > 0 && t.unknownG === 0 && t.g > 0, refG = known ? t.g : 100 * sv, m = 100 / refG, units = [{ id: 'sv', l: 'serving', g: refG / sv }], food;
    if (sv !== 1) units.push({ id: 'whole', l: 'whole recipe', g: refG });
    food = { id: r.id, name: r.name, cat: 'meal', base: 'g', k: t.k * m, p: t.p * m, c: t.c * m, f: t.f * m, units: units, tags: 'recipe', src: 'user', recipe: true, servings: sv, noBase: !known };
    return F && F.index ? F.index(food) : food;
  }

  // the same recipe for a different number of servings: every ingredient is multiplied (amounts to 2 places, calories whole, macros to 0.1)
  function scaleTo(r, servings) {
    r = clean(r);
    var to = servingsOf(servings), m = to / r.servings, o = { id: r.id, name: r.name, servings: to, items: [], note: r.note, t: r.t };
    if (r.steps) o.steps = r.steps.map(function (x) { var y = { t: x.t }; if (x.s) y.s = x.s; return y; });
    if (r.mins) o.mins = r.mins.slice();
    if (r.slot) o.slot = r.slot;
    if (r.staples) o.staples = r.staples.slice();
    r.items.forEach(function (it) {
      var x = {}, k;
      for (k in it) x[k] = it[k];
      x.k = it.k * m; x.p = it.p * m; x.c = it.c * m; x.f = it.f * m; x.g = it.g * m;
      if (it.q != null) x.q = it.q * m;
      o.items.push(item(x));
    });
    return o;
  }

  // a meal from the diary becomes a recipe (the entries are the ingredients); `servings` defaults to 1
  function fromEntries(entries, name, servings) {
    return clean({ id: '', name: name || 'My recipe', servings: servings || 1, items: (entries || []).map(fromEntry), note: '', t: Date.now() });
  }

  // problems worth telling the person about before saving: [] when fine
  function problems(r) {
    var out = [], c = clean(r);
    if (!str(r && r.name, 60)) out.push('Give the recipe a name.');
    if (!c.items.length) out.push('Add at least one ingredient.');
    if (r && r.items && r.items.length > MAX_ITEMS) out.push('A recipe holds up to ' + MAX_ITEMS + ' ingredients.');
    return out;
  }

  root.SICREC = { MAX_ITEMS: MAX_ITEMS, MAX_STEPS: MAX_STEPS, MAX_TIMER: MAX_TIMER, MAX_SERVINGS: MAX_SERVINGS, MIN_SERVINGS: MIN_SERVINGS, stepsOf: stepsOf, minsOf: minsOf, slotOf: slotOf, staplesOf: staplesOf, item: item, fromEntry: fromEntry, fromEntries: fromEntries, clean: clean, servingsOf: servingsOf, totals: totals, perServing: perServing, summary: summary, asFood: asFood, scaleTo: scaleTo, problems: problems };
})(typeof window !== 'undefined' ? window : globalThis);
