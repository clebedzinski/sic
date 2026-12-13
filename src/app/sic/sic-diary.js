/* ============================================================================================
   SIC food diary store (v0.9.0)  -  no DOM (window.SICDIARY.create(storage))
   Everything the Food tab remembers, kept in a storage object with getItem / setItem / removeItem (localStorage in the app, a plain object in the tests):
     'sic_foodcfg'     settings: units, calculator profile, targets, meal names, water goal, favourites, recent foods, your own foods, your recipes
     'sic_fd_YYYY-MM'  one month of diary:  { 'YYYY-MM-DD': { e: [ entry ], w: ml of water, n: note } }
   An entry is stored BY VALUE so editing a food later never rewrites what you logged:
     { i: id, s: meal slot, n: name, k: kcal, p, c, f: grams, q: quantity, ul: unit label, g: grams or ml, id: food id ('' for quick add), r: recipe id }
   ============================================================================================ */
(function (root) {
  'use strict';
  var CFG_KEY = 'sic_foodcfg', MONTH = 'sic_fd_', MAX_RECENT = 40, MAX_SLOTS = 8;
  var DEFAULT_MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

  // ------------------------------------------------------------------ dates (strings 'YYYY-MM-DD', no time zones involved)
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dstr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today(now) { return dstr(now || new Date()); }
  function valid(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d)); }
  function addDays(d, n) { var p = String(d).split('-'), t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); }
  function dayNum(d) { var p = String(d).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function monthOf(d) { return String(d).slice(0, 7); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function nz(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }

  function create(storage) {
    var cfg = null, cache = {}, uidN = 0;

    // ---------------------------------------------------------------- storage
    function readJSON(key, dflt) { try { var s = storage.getItem(key); if (!s) return dflt; var o = JSON.parse(s); return o == null ? dflt : o; } catch (e) { return dflt; } }
    function writeJSON(key, v) { try { storage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }
    function uid() { uidN++; return Date.now().toString(36) + '-' + uidN.toString(36) + '-' + Math.floor(Math.random() * 1296).toString(36); }

    function freshCfg() {
      return { v: 1, units: 'imperial', profile: null, targets: null, meals: DEFAULT_MEALS.slice(), waterGoalMl: 2500, fav: [], recent: [], custom: [], recipes: [] };
    }
    function loadCfg() {
      var c = readJSON(CFG_KEY, null), f = freshCfg(), k;
      if (!c || typeof c !== 'object') return f;
      for (k in f) if (c[k] === undefined || c[k] === null && (k === 'meals' || k === 'fav' || k === 'recent' || k === 'custom' || k === 'recipes')) c[k] = f[k];
      if (!Array.isArray(c.meals) || !c.meals.length) c.meals = DEFAULT_MEALS.slice();
      return c;
    }
    function C() { if (!cfg) cfg = loadCfg(); return cfg; }
    function saveCfg() { return writeJSON(CFG_KEY, C()); }

    function month(m) { if (!cache[m]) { cache[m] = readJSON(MONTH + m, {}); if (typeof cache[m] !== 'object' || Array.isArray(cache[m])) cache[m] = {}; } return cache[m]; }
    function saveMonth(m) { var obj = month(m), empty = Object.keys(obj).every(function (d) { var x = obj[d]; return !x || ((!x.e || !x.e.length) && !x.w && !x.n); }); if (empty) { try { storage.removeItem(MONTH + m); } catch (e) {} return true; } return writeJSON(MONTH + m, obj); }
    function dayObj(d, make) { var mo = month(monthOf(d)), x = mo[d]; if (!x && make) { x = mo[d] = { e: [] }; } if (x && !x.e) x.e = []; return x || null; }

    // ---------------------------------------------------------------- settings
    var cfgApi = {
      get: function () { return C(); },
      set: function (patch) { var c = C(), k; for (k in patch) c[k] = patch[k]; saveCfg(); return c; },
      meals: function () { return C().meals.slice(); },
      setMeals: function (list) {
        var out = (list || []).map(function (s) { return String(s == null ? '' : s).trim().slice(0, 24); }).filter(Boolean).slice(0, MAX_SLOTS);
        if (!out.length) out = DEFAULT_MEALS.slice();
        C().meals = out; saveCfg(); return out;
      },
      reset: function () { cfg = freshCfg(); saveCfg(); return cfg; }
    };

    // ---------------------------------------------------------------- entries
    function clean(e) {
      var o = { i: e.i || uid(), s: Math.max(0, Math.min(MAX_SLOTS - 1, parseInt(e.s, 10) || 0)), n: String(e.n || 'Quick add').slice(0, 80), k: Math.round(nz(e.k)), p: r1(nz(e.p)), c: r1(nz(e.c)), f: r1(nz(e.f)) };
      if (e.q != null && e.q !== '') o.q = nz(e.q) || 0;
      if (e.ul) o.ul = String(e.ul).slice(0, 40);
      if (e.g != null && e.g !== '') o.g = r1(nz(e.g));
      if (e.id) o.id = String(e.id).slice(0, 80);
      if (e.r) o.r = String(e.r).slice(0, 60);
      return o;
    }
    function find(d, i) { var x = dayObj(d, false), j; if (!x) return -1; for (j = 0; j < x.e.length; j++) if (x.e[j].i === i) return j; return -1; }
    function add(d, entry, o) {                               // o.noRecent: do not list it under Recent (imports)
      if (!valid(d)) return null;
      var x = dayObj(d, true), e = clean(entry);
      if (e.s >= C().meals.length) e.s = C().meals.length - 1;
      x.e.push(e); saveMonth(monthOf(d));
      if (!(o && o.noRecent)) touchRecent(e);
      return e;
    }
    function addMany(d, list, o) {                            // many entries into one day with ONE write; returns the entries made
      if (!valid(d)) return [];
      var x = dayObj(d, true), out = [];
      (list || []).forEach(function (entry) {
        var e = clean(entry);
        if (e.s >= C().meals.length) e.s = C().meals.length - 1;
        x.e.push(e); out.push(e);
        if (!(o && o.noRecent)) touchRecent(e);
      });
      saveMonth(monthOf(d));
      return out;
    }
    function update(d, i, patch) {
      var x = dayObj(d, false), j = find(d, i), cur, merged, k;
      if (j < 0) return null;
      cur = x.e[j]; merged = {};
      for (k in cur) merged[k] = cur[k];
      for (k in patch) merged[k] = patch[k];
      x.e[j] = clean(merged); x.e[j].i = i; saveMonth(monthOf(d));
      return x.e[j];
    }
    function remove(d, i) {
      var x = dayObj(d, false), j = find(d, i), gone;
      if (j < 0) return null;
      gone = x.e.splice(j, 1)[0]; saveMonth(monthOf(d)); return gone;
    }
    function entries(d, slot) { var x = dayObj(d, false); if (!x) return []; return slot == null ? x.e.slice() : x.e.filter(function (e) { return e.s === slot; }); }
    function totals(d) {
      var x = dayObj(d, false), out = { k: 0, p: 0, c: 0, f: 0, n: 0, bySlot: [], water: x && x.w ? x.w : 0, note: x && x.n ? x.n : '' }, i;
      for (i = 0; i < Math.max(C().meals.length, 1); i++) out.bySlot.push({ k: 0, p: 0, c: 0, f: 0, n: 0 });
      if (!x) return out;
      x.e.forEach(function (e) {
        var b = out.bySlot[Math.min(e.s, out.bySlot.length - 1)];
        out.k += e.k; out.p += e.p; out.c += e.c; out.f += e.f; out.n++;
        b.k += e.k; b.p += e.p; b.c += e.c; b.f += e.f; b.n++;
      });
      out.p = r1(out.p); out.c = r1(out.c); out.f = r1(out.f);
      out.bySlot.forEach(function (b) { b.p = r1(b.p); b.c = r1(b.c); b.f = r1(b.f); });
      return out;
    }
    function copyEntries(from, to, o) {                       // o = { slot: copy one meal only, toSlot }
      var src = entries(from, o && o.slot != null ? o.slot : null), n = 0;
      src.forEach(function (e) { var c = {}, k; for (k in e) c[k] = e[k]; delete c.i; if (o && o.toSlot != null) c.s = o.toSlot; if (add(to, c)) n++; });
      return n;
    }
    function clearDay(d) { var mo = month(monthOf(d)), x = mo[d]; if (!x) return 0; var n = x.e.length; delete mo[d]; saveMonth(monthOf(d)); return n; }
    function water(d) { var x = dayObj(d, false); return x && x.w ? x.w : 0; }
    function addWater(d, ml) { var x = dayObj(d, true); x.w = Math.max(0, Math.round((x.w || 0) + ml)); saveMonth(monthOf(d)); return x.w; }
    function setNote(d, text) { var x = dayObj(d, true); x.n = String(text || '').slice(0, 500); saveMonth(monthOf(d)); }

    // every logged date in [a, b] (inclusive), oldest first, with the day's totals - used for averages, streaks and the health export
    function range(a, b) {
      var out = [], d = a, guard = 0;
      while (dayNum(d) <= dayNum(b) && guard++ < 4000) {
        var x = dayObj(d, false);
        if (x && (x.e.length || x.w)) { var t = totals(d); out.push({ d: d, k: t.k, p: t.p, c: t.c, f: t.f, n: t.n, w: t.water }); }
        d = addDays(d, 1);
      }
      return out;
    }
    function average(a, b) {                                   // average of the days that have FOOD logged (not empty days)
      var days = range(a, b).filter(function (x) { return x.n > 0 && x.k > 0; }), n = days.length, s = { k: 0, p: 0, c: 0, f: 0 };
      if (!n) return { days: 0, k: 0, p: 0, c: 0, f: 0 };
      days.forEach(function (x) { s.k += x.k; s.p += x.p; s.c += x.c; s.f += x.f; });
      return { days: n, k: Math.round(s.k / n), p: Math.round(s.p / n), c: Math.round(s.c / n), f: Math.round(s.f / n) };
    }
    function allDays() {                                       // every month blob in storage
      var out = {}, i, key, n = 0;
      try { n = storage.length; } catch (e) { n = 0; }
      var keys = [];
      for (i = 0; i < n; i++) { key = storage.key(i); if (key && key.indexOf(MONTH) === 0) keys.push(key); }
      keys.sort();
      keys.forEach(function (k) { var m = k.slice(MONTH.length), o = month(m), d; for (d in o) if (o[d] && ((o[d].e && o[d].e.length) || o[d].w || o[d].n)) out[d] = o[d]; });
      return out;
    }

    // ---------------------------------------------------------------- recent + favourites
    function key(e) { return e.id ? 'f:' + e.id : e.r ? 'r:' + e.r : 'n:' + String(e.n).toLowerCase(); }
    function touchRecent(e) {
      if (!e || (e.n === 'Quick add' && !e.id && !e.r)) return;
      var c = C(), k = key(e), list = c.recent.filter(function (x) { return key(x) !== k; });
      list.unshift({ id: e.id || '', r: e.r || '', n: e.n, q: e.q || 0, ul: e.ul || '', g: e.g || 0, k: e.k, p: e.p, c: e.c, f: e.f, t: Date.now() });
      c.recent = list.slice(0, MAX_RECENT); saveCfg();
    }
    function toggleFav(id) { var c = C(), i = c.fav.indexOf(id); if (i >= 0) c.fav.splice(i, 1); else c.fav.unshift(id); saveCfg(); return i < 0; }
    function isFav(id) { return C().fav.indexOf(id) >= 0; }

    // ---------------------------------------------------------------- your own foods and recipes
    function customs() { return C().custom.slice(); }
    function addCustom(food) { var c = C(); food.src = 'user'; if (!food.id) food.id = 'u-' + uid(); c.custom = c.custom.filter(function (x) { return x.id !== food.id; }); c.custom.unshift(food); saveCfg(); return food; }
    function removeCustom(id) { var c = C(), n = c.custom.length; c.custom = c.custom.filter(function (x) { return x.id !== id; }); c.fav = c.fav.filter(function (x) { return x !== id; }); saveCfg(); return n !== c.custom.length; }
    function recipes() { return C().recipes.slice(); }
    function addRecipe(r) { var c = C(); if (!r.id) r.id = 'r-' + uid(); c.recipes = c.recipes.filter(function (x) { return x.id !== r.id; }); c.recipes.unshift(r); saveCfg(); return r; }
    function removeRecipe(id) { var c = C(), n = c.recipes.length; c.recipes = c.recipes.filter(function (x) { return x.id !== id; }); saveCfg(); return n !== c.recipes.length; }

    // ---------------------------------------------------------------- whole-store export / import (used by the health export)
    function exportAll() { return { cfg: JSON.parse(JSON.stringify(C())), days: JSON.parse(JSON.stringify(allDays())) }; }
    // mode 'merge' keeps what is there and adds entries for days that are empty; 'replace' wipes first. Returns counts.
    function importAll(data, mode) {
      var days = (data && data.days) || {}, n = 0, d, c = C();
      if (mode === 'replace') { Object.keys(allDays()).forEach(function (x) { clearDay(x); }); }
      for (d in days) {
        if (!valid(d)) continue;
        var cur = dayObj(d, false);
        if (cur && cur.e.length && mode !== 'replace') continue;
        var src = days[d]; if (!src) continue;
        (src.e || []).forEach(function (e) { var x = {}, k; for (k in e) x[k] = e[k]; delete x.i; add(d, x, { noRecent: true }); n++; });
        if (src.w) { var t = dayObj(d, true); t.w = src.w; saveMonth(monthOf(d)); }
        if (src.n) setNote(d, src.n);
      }
      if (data && data.cfg && (mode === 'replace' || !c.targets)) {
        var k2; for (k2 in data.cfg) { if (k2 === 'v') continue; if (mode === 'replace' || c[k2] == null || (Array.isArray(c[k2]) && !c[k2].length)) c[k2] = data.cfg[k2]; }
        saveCfg();
      }
      return n;
    }
    // days: { 'YYYY-MM-DD': { e: [entry], w: ml, n: note } }.  mode 'skip' leaves a day that already has food alone, 'replace' swaps the day's food for the imported food
    // (its water and note are kept unless the import has its own), 'add' appends. Returns { days, entries, skipped }.
    function importDays(days, mode) {
      var res = { days: 0, entries: 0, skipped: 0 }, d, x, cur, has, keepW, keepN, made, t;
      for (d in days || {}) {
        if (!valid(d) || !days[d]) continue;
        x = days[d]; cur = dayObj(d, false); has = !!(cur && cur.e.length);
        if (has && mode === 'skip') { res.skipped++; continue; }
        keepW = cur && cur.w ? cur.w : 0; keepN = cur && cur.n ? cur.n : '';
        if (mode === 'replace' && cur) clearDay(d);
        made = addMany(d, x.e || [], { noRecent: true });
        t = dayObj(d, true);
        if (x.w) t.w = Math.round(x.w); else if (keepW && mode === 'replace') t.w = keepW;
        if (x.n) t.n = String(x.n).slice(0, 500); else if (keepN && mode === 'replace') t.n = keepN;
        saveMonth(monthOf(d));
        if (made.length || x.w) { res.days++; res.entries += made.length; }
      }
      return res;
    }
    function wipe() { Object.keys(allDays()).forEach(function (d) { clearDay(d); }); cfg = freshCfg(); saveCfg(); }
    function reload() { cfg = null; cache = {}; }

    return {
      cfg: cfgApi, day: dayObj, entries: entries, add: add, addMany: addMany, importDays: importDays, update: update, remove: remove, totals: totals, copyEntries: copyEntries, clearDay: clearDay, find: find,
      water: water, addWater: addWater, setNote: setNote, range: range, average: average, allDays: allDays,
      recent: function () { return C().recent.slice(); }, touchRecent: touchRecent, toggleFav: toggleFav, isFav: isFav, favs: function () { return C().fav.slice(); },
      customs: customs, addCustom: addCustom, removeCustom: removeCustom, recipes: recipes, addRecipe: addRecipe, removeRecipe: removeRecipe,
      exportAll: exportAll, importAll: importAll, wipe: wipe, reload: reload, uid: uid
    };
  }

  root.SICDIARY = { create: create, today: today, addDays: addDays, dayNum: dayNum, valid: valid, monthOf: monthOf, DEFAULT_MEALS: DEFAULT_MEALS, MAX_SLOTS: MAX_SLOTS, CFG_KEY: CFG_KEY, MONTH: MONTH };
})(typeof window !== 'undefined' ? window : globalThis);
