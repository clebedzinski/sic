/* ============================================================================================
   SIC foods (v0.9.0)  -  pure functions + data registry, no DOM (window.SICFOODS)
   A food is  { id, name, cat, base: 'g' | 'ml', k, p, c, f  (per 100 g or 100 ml), units: [{ id, l, g }], tags }.
   The data files (sic-foods-data.js, sic-foods-data2.js) call SICFOODS.add(rows); a row is
     [name, category, kcal, protein g, carbs g, fat g, 'label:grams|label:grams', 'ml' (liquids only), 'extra search words'].
   Every food can also be measured in g / oz (or ml / fl oz), plus its own household measures (1 medium, 1 slice, 1 cup ...).
   A diary entry keeps its numbers BY VALUE (so editing a food later never changes what you logged); scale() makes them.
   ============================================================================================ */
(function (root) {
  'use strict';
  var CATS = [['all', 'All'], ['protein', 'Meat, fish & eggs'], ['dairy', 'Dairy'], ['grain', 'Grains & bread'], ['veg', 'Vegetables'], ['bean', 'Beans & lentils'], ['fruit', 'Fruit'], ['nuts', 'Nuts & seeds'], ['oil', 'Oils & fats'],
    ['drink', 'Drinks'], ['snack', 'Snacks & sweets'], ['sauce', 'Sauces & extras'], ['meal', 'Meals & takeaway'], ['supp', 'Supplements']];
  var OZ = 28.3495, FLOZ = 29.5735;
  var list = [], byId = {}, STOP = { of: 1, and: 1, the: 1, a: 1, with: 1, in: 1 };

  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function stem(t) { if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + 'y'; if (t.length > 4 && /(ches|shes|oes|xes)$/.test(t)) return t.slice(0, -2); if (t.length > 3 && /s$/.test(t) && !/ss$/.test(t)) return t.slice(0, -1); return t; }
  function tokens(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(function (t) { return t && !STOP[t]; }).map(stem); }
  function round(v, d) { var m = Math.pow(10, d); return Math.round(v * m) / m; }

  function parseUnits(str) {
    var out = [];
    String(str || '').split('|').forEach(function (u, i) {
      var j = u.lastIndexOf(':'), g;
      if (j < 1) return;
      g = parseFloat(u.slice(j + 1));
      if (g > 0) out.push({ id: 'h' + i, l: u.slice(0, j), g: g });
    });
    return out;
  }
  function make(r) {
    var ml = r[7] === 'ml';
    return { id: slug(r[0]), name: r[0], cat: r[1], base: ml ? 'ml' : 'g', k: +r[2], p: +r[3], c: +r[4], f: +r[5], units: parseUnits(r[6]), tags: r[8] || '', src: 'sic' };
  }
  function index(f) { f._t = tokens(f.name + ' ' + (f.tags || '')); f._n = f._t.join(' '); return f; }
  function add(rows) {
    rows.forEach(function (r) {
      var f = index(make(r));
      if (byId[f.id]) throw new Error('duplicate food id ' + f.id);
      byId[f.id] = f; list.push(f);
    });
  }

  // every way a food can be measured: its base unit, the ounce, then the household measures
  // (a food with noBase - a recipe whose ingredients have no weights - is measured ONLY in its own units)
  function unitsOf(food) {
    var ml = food.base === 'ml', out = [{ id: ml ? 'ml' : 'g', l: ml ? 'ml' : 'g', g: 1, base: true }, { id: ml ? 'floz' : 'oz', l: ml ? 'fl oz' : 'oz', g: ml ? FLOZ : OZ }];
    if (food.noBase && food.units && food.units.length) return food.units.slice();
    return out.concat(food.units || []);
  }
  function unitById(food, id) { var us = unitsOf(food), i; for (i = 0; i < us.length; i++) if (us[i].id === id) return us[i]; return us[0]; }
  function defaultUnit(food) { var us = unitsOf(food); return food.noBase ? us[0] : (food.units && food.units.length) ? us[2] : us[0]; }          // the first household measure, else grams
  function defaultQty(food, unit) { return unit && unit.base ? 100 : 1; }

  // qty of a unit -> the entry numbers { g, k, p, c, f } (kcal whole, grams to 0.1)
  function scale(food, qty, unitId) {
    var u = unitById(food, unitId), g = (+qty || 0) * u.g, m = g / 100;
    return { g: round(g, 1), k: Math.round(food.k * m), p: round(food.p * m, 1), c: round(food.c * m, 1), f: round(food.f * m, 1), u: u.id, ul: u.l, q: +qty || 0 };
  }
  function label(qty, ul) { var q = round(+qty || 0, 2); return q + ' ' + ul; }

  // ------------------------------------------------------------------ search
  // every typed word must start a word of the name (plural-insensitive); names that START with what you type rank first, then shorter names
  function search(q, o) {
    o = o || {};
    var qt = tokens(q), cat = o.cat && o.cat !== 'all' ? o.cat : '', pool = (o.extra || []).concat(list), lim = o.limit || 60, out = [], i, j, k, f, ok, sc, w, qs;
    if (!qt.length) return [];
    qs = qt.join(' ');
    for (i = 0; i < pool.length; i++) {
      f = pool[i];
      if (cat && f.cat !== cat) continue;
      if (!f._t) index(f);
      ok = true; sc = 0;
      for (j = 0; j < qt.length && ok; j++) {
        w = -1;
        for (k = 0; k < f._t.length; k++) { if (f._t[k] === qt[j]) { w = 2; break; } if (f._t[k].indexOf(qt[j]) === 0 && w < 1) w = 1; }
        if (w < 0) ok = false; else sc += w;
      }
      if (!ok) continue;
      if (f._n.indexOf(qs) === 0) sc += 6;
      else if (f._t[0] === qt[0]) sc += 3;
      if (f.src === 'user') sc += 4;                                   // your own foods float up
      sc -= f.name.length * 0.04;
      out.push({ f: f, s: sc });
    }
    out.sort(function (a, b) { return b.s - a.s || (a.f.name < b.f.name ? -1 : 1); });
    return out.slice(0, lim).map(function (x) { return x.f; });
  }

  // ------------------------------------------------------------------ user foods
  // a food made from a label: per SERVING numbers -> a food whose only household unit is that serving
  function fromServing(o) {
    var sg = +o.servingG > 0 ? +o.servingG : 100, ml = o.base === 'ml', m = 100 / sg, id = o.id || 'u-' + slug(o.name) + '-' + (o.stamp || Date.now().toString(36));
    return index({ id: id, name: String(o.name).trim(), cat: o.cat || 'meal', base: ml ? 'ml' : 'g', k: round((+o.k || 0) * m, 2), p: round((+o.p || 0) * m, 2), c: round((+o.c || 0) * m, 2), f: round((+o.f || 0) * m, 2),
      units: [{ id: 'h0', l: String(o.servingLabel || 'serving').trim(), g: sg }], tags: '', src: 'user' });
  }

  root.SICFOODS = {
    CATS: CATS, OZ: OZ, FLOZ: FLOZ, add: add, all: function () { return list; }, get: function (id) { return byId[id] || null; }, count: function () { return list.length; },
    slug: slug, tokens: tokens, search: search, unitsOf: unitsOf, unitById: unitById, defaultUnit: defaultUnit, defaultQty: defaultQty, scale: scale, label: label, fromServing: fromServing, index: index
  };
})(typeof window !== 'undefined' ? window : globalThis);
