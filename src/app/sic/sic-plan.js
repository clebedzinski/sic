/* ============================================================================================
   SIC meal plan screens (v0.9.1): the "Plan" view of the Food tab
     Day     the date strip, Plan vs target (Target / Planned / Over-Under), meals with the foods and recipes you chose, Suggest a day / Shuffle,
             Log this day to my diary, Shopping list, Print
     Week    the seven days at a glance (planned calories against the target), Suggest the week, Shopping list for the week, Print the week, Copy to next week
   Engine: sic-mealplan.js (SICPLAN).  Storage: SIC.planStore  ('sic_pl_YYYY-MM', one key a month; same by-value entries as the diary).
   Foods and recipes are chosen with the diary's own add-food window in pick mode, so every food SIC knows (and your recipes, and the built-in ones) can be planned.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, F = window.SICFOODS, R = window.SICREC, D = window.SICDISHES, P = window.SICPLAN, DI = window.SICDIARY, S = SIC && SIC.diary, FD = SIC && SIC.food, h = SIC && SIC.h;
  if (!SIC || !F || !R || !P || !DI || !S || !FD) return;
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function storage() {
    try { var t = window.localStorage; t.getItem('sic_foodcfg'); return t; } catch (e) {}
    var m = {};
    return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; }, key: function (i) { return Object.keys(m)[i] || null; }, get length() { return Object.keys(m).length; } };
  }
  var store = SIC.planStore = P.createStore(storage(), function () { return S.cfg.meals().length; });
  SIC.cfg.def('planWeekStart', 0); SIC.cfg.def('paper', 'letter');
  var DIET_KEYS = [['veg', 'dietVeg', 'Vegetarian'], ['vegan', 'dietVegan', 'Vegan'], ['dairyFree', 'dietDairyFree', 'Dairy-free'], ['glutenFree', 'dietGlutenFree', 'Gluten-free'], ['nutFree', 'dietNutFree', 'Nut-free']];
  DIET_KEYS.forEach(function (k) { SIC.cfg.def(k[1], false); });

  var st = { date: DI.today(), mode: 'day', sug: null };

  function n0(v) { return FD.n0(v); }
  function g1(v) { return FD.g1(v); }
  function q2(v) { return String(Math.round((+v || 0) * 100) / 100); }
  function imperial() { return FD.imperial(); }
  function today() { return DI.today(); }
  function diet() { var o = {}; DIET_KEYS.forEach(function (k) { if (SIC.cfg.get(k[1])) o[k[0]] = true; }); return o; }
  function target() { var t = FD.targets(); return t && t.kcal > 0 ? { k: t.kcal, p: t.p || 0, c: t.c || 0, f: t.f || 0 } : null; }
  function meals() { return FD.meals(); }
  function weekStartDay() { return parseInt(SIC.cfg.get('planWeekStart'), 10) === 1 ? 1 : 0; }
  function dayLabel(d) { var p = FD.dateParts(d); return p.first + ', ' + p.second; }
  function dayShort(d) { var x = d.split('-'), dt = new Date(+x[0], +x[1] - 1, +x[2]); return WD[dt.getDay()] + ' ' + MON[dt.getMonth()] + ' ' + dt.getDate(); }
  function recipeOf(id) { return P.recipeById(id, S.recipes()); }
  function copyEntry(e) { var c = {}, k; for (k in e) c[k] = e[k]; delete c.i; return c; }
  function paper() { return SIC.cfg.get('paper') === 'a4' ? 'a4' : 'letter'; }
  function pool() { return P.poolFrom(S.recipes()); }
  function roleOf(slot) { return P.roles(meals().length)[slot] || 'ld'; }
  function pluralN(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  // the meal that fits a recipe (by the letters it says it suits), for "Add to plan" defaults
  function slotFor(letters) {
    var rl = P.roles(meals().length), i, j;
    for (i = 0; i < rl.length; i++) for (j = 0; j < (letters || '').length; j++) if (rl[i].indexOf(letters[j]) >= 0) return i;
    return Math.min(rl.length - 1, FD.defaultSlot());
  }

  // ------------------------------------------------------------------ the view
  function render() { FD.render(); }
  function modeBar() {
    return '<div class="sic-pmode" role="tablist"><button type="button" role="tab" data-p="mode" data-m="day" aria-selected="' + (st.mode === 'day') + '" class="sic-fchip' + (st.mode === 'day' ? ' on' : '') + '">Day</button>' +
      '<button type="button" role="tab" data-p="mode" data-m="week" aria-selected="' + (st.mode === 'week') + '" class="sic-fchip' + (st.mode === 'week' ? ' on' : '') + '">Week</button></div>';
  }
  function statusWord(s) { return s === 'on' ? 'on target' : s === 'over' ? 'over' : s === 'under' ? 'under' : ''; }
  function sign(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + n0(Math.abs(v)); }
  function vsHtml(d, tot, tg) {
    var o = '<section class="sic-fcard sic-pvs" data-pvs><h3 class="sic-fh3" style="margin:0 0 8px">Plan vs target</h3>', vs, logged = S.totals(d);
    if (!tg) {
      return o + '<div class="sic-feq"><div><b data-pk>' + n0(tot.k) + '</b><small>Calories</small></div><div><b>' + g1(tot.p) + '</b><small>Protein g</small></div><div><b>' + g1(tot.c) + '</b><small>Carbs g</small></div><div><b>' + g1(tot.f) + '</b><small>Fat g</small></div></div>' +
        '<div class="sic-fcta"><span>Set your daily targets and SIC shows how this plan compares, and can suggest a day that fits.</span><button type="button" data-p="targets">Set targets</button></div></section>';
    }
    vs = P.vsTarget(tot, tg);
    function cell(k, unit) { return '<span class="c">' + n0(vs[k].got) + (unit || '') + '</span>'; }
    o += '<div class="sic-pgrid"><span></span><b>Calories</b><b>Protein</b><b>Carbs</b><b>Fat</b>' +
      '<span class="r">Target</span><span class="c">' + n0(tg.k) + '</span><span class="c">' + n0(tg.p) + ' g</span><span class="c">' + n0(tg.c) + ' g</span><span class="c">' + n0(tg.f) + ' g</span>' +
      '<span class="r">Planned</span>' + cell('k') + cell('p', ' g') + cell('c', ' g') + cell('f', ' g') +
      '<span class="r">Over / under</span>' + ['k', 'p', 'c', 'f'].map(function (k) { var x = vs[k]; return '<span class="c d ' + x.status + '" data-st="' + k + '"><b>' + (x.status === 'none' ? '' : sign(x.diff)) + '</b><small>' + statusWord(x.status) + '</small></span>'; }).join('') +
      (logged.k > 0 ? '<span class="r">Logged</span><span class="c">' + n0(logged.k) + '</span><span class="c">' + n0(logged.p) + ' g</span><span class="c">' + n0(logged.c) + ' g</span><span class="c">' + n0(logged.f) + ' g</span>' : '') + '</div>';
    return o + '</section>';
  }
  function entrySub(e) {
    var parts = [];
    if (e.q && e.ul) parts.push(q2(e.q) + ' ' + (e.ul === 'serving' && Math.abs(e.q - 1) > 0.001 ? 'servings' : e.ul));
    parts.push('P ' + g1(e.p) + ' · C ' + g1(e.c) + ' · F ' + g1(e.f));
    return parts.join(' · ');
  }
  // a planned recipe that has steps can be cooked along with (SIC.cook, sic-cook.js)
  function cookable(e) { var rec = e && e.r ? recipeOf(e.r) : null; return rec && rec.steps && rec.steps.length ? rec : null; }
  function cookEntry(i) {
    var d = st.date, e = store.entries(d).filter(function (x) { return String(x.i) === String(i); })[0], rec = e && cookable(e);
    if (!rec) { SIC.toast('That one has no steps to cook along with'); return; }
    if (!SIC.cook) { SIC.toast('Cooking mode is not available'); return; }
    SIC.cook.open(rec, P.servingsOf(e, rec), { id: e.r });
  }
  function mealHtml(i, name, list) {
    var kc = list.reduce(function (a, e) { return a + e.k; }, 0);
    return '<section class="sic-fcard sic-fmeal" data-pmeal="' + i + '"><div class="hd"><h3>' + h(name) + '</h3><span class="tot">' + n0(kc) + ' <small>kcal</small></span>' +
      '<button type="button" class="sic-fmore" data-p="meal" data-s="' + i + '" aria-label="' + h(name) + ' options"><i class="fa-solid fa-ellipsis"></i></button>' +
      '<button type="button" class="sic-fadd" data-p="add" data-s="' + i + '" aria-label="Plan food for ' + h(name) + '"><i class="fa-solid fa-plus"></i></button></div>' +
      (list.length ? list.map(function (e) {
        var row = '<button type="button" class="sic-fent" data-p="edit" data-i="' + h(e.i) + '"><span class="tx"><span class="nm">' + h(e.n) + '</span><span class="sb">' + h(entrySub(e)) + '</span></span><span class="kc">' + n0(e.k) + '</span></button>';
        return cookable(e) ? '<div class="sic-fentw">' + row + '<button type="button" class="sic-fcook" data-p="cook" data-i="' + h(e.i) + '" aria-label="Cook ' + h(e.n) + '"><i class="fa-solid fa-fire-burner"></i></button></div>' : row;
      }).join('') : '<div class="sic-fnone">Nothing planned yet.</div>') + '</section>';
  }
  function dayHtml() {
    var d = st.date, ents = store.entries(d), tot = P.totals(ents), tg = target(), ml = meals(), p = FD.dateParts(d), o, i, canShuffle = !!(st.sug && st.sug.date === d && ents.some(function (e) { return st.sug.ids.indexOf(e.i) >= 0; }));
    o = modeBar() + '<div class="sic-fdate"><button type="button" class="nv" data-p="prev" aria-label="Previous day"><i class="fa-solid fa-chevron-left"></i></button>' +
      '<button type="button" class="mid" data-p="pick" aria-label="Pick a date"><b>' + p.first + '</b><span>' + p.second + '</span></button>' +
      '<button type="button" class="nv" data-p="next" aria-label="Next day"><i class="fa-solid fa-chevron-right"></i></button>' +
      '<button type="button" class="nv" data-p="day" aria-label="Day options"><i class="fa-solid fa-ellipsis"></i></button></div>' + vsHtml(d, tot, tg);
    o += '<div class="sic-pbtns"><button type="button" class="sic-fbtn pri" data-p="suggest"><i class="fa-solid fa-wand-magic-sparkles"></i> Suggest a day</button>' +
      (canShuffle ? '<button type="button" class="sic-fbtn" data-p="shuffle"><i class="fa-solid fa-shuffle"></i> Shuffle</button>' : '') +
      '<button type="button" class="sic-fbtn" data-p="shop"><i class="fa-solid fa-basket-shopping"></i> Shopping list</button>' +
      '<button type="button" class="sic-fbtn" data-p="print"><i class="fa-solid fa-print"></i> Print</button></div>';
    for (i = 0; i < ml.length; i++) o += mealHtml(i, ml[i], store.entries(d).filter(function (e) { return Math.min(e.s, ml.length - 1) === i; }));
    o += '<div class="sic-pbtns"><button type="button" class="sic-fbtn" data-p="log"' + (ents.length ? '' : ' disabled') + '><i class="fa-solid fa-check"></i> Log this day to my diary</button></div>';
    return o;
  }
  function weekDays() { var a = P.weekStart(st.date, weekStartDay()), out = [], i; for (i = 0; i < 7; i++) out.push(P.addDays(a, i)); return out; }
  function weekHtml() {
    var days = weekDays(), tg = target(), o, planned = 0, sum = 0, a = days[0], b = days[6];
    o = modeBar() + '<div class="sic-fdate"><button type="button" class="nv" data-p="wprev" aria-label="Previous week"><i class="fa-solid fa-chevron-left"></i></button>' +
      '<button type="button" class="mid" data-p="pick" aria-label="Pick a date"><b>' + dayShort(a).replace(/^\w+ /, '') + ' &ndash; ' + dayShort(b).replace(/^\w+ /, '') + '</b><span>' + (days.indexOf(today()) >= 0 ? 'This week' : 'Week of ' + dayLabel(a)) + '</span></button>' +
      '<button type="button" class="nv" data-p="wnext" aria-label="Next week"><i class="fa-solid fa-chevron-right"></i></button>' +
      '<button type="button" class="nv" data-p="week" aria-label="Week options"><i class="fa-solid fa-ellipsis"></i></button></div>';
    o += '<section class="sic-fcard" data-pweek>';
    days.forEach(function (d) {
      var t = store.totals(d), pct = tg && tg.k > 0 ? Math.min(100, Math.round(t.k / tg.k * 100)) : (t.k > 0 ? 60 : 0), vs = tg && t.n ? P.vsTarget(t, tg).k : null;
      if (t.n) { planned++; sum += t.k; }
      o += '<button type="button" class="sic-pday' + (d === today() ? ' today' : '') + '" data-p="open" data-d="' + d + '"><span class="dn"><b>' + WD[P.weekday(d)] + '</b><small>' + dayShort(d).replace(/^\w+ /, '') + '</small></span>' +
        '<span class="bar"><span class="sic-fbar"><i style="width:' + pct + '%"></i></span><small>' + (t.n ? pluralN(t.n, 'item') + ' · P ' + g1(t.p) + ' g' : 'Nothing planned') + '</small></span>' +
        '<span class="kc">' + (t.n ? n0(t.k) : '&ndash;') + (vs && vs.status !== 'on' ? '<small class="' + vs.status + '">' + (vs.status === 'over' ? 'over' : 'under') + '</small>' : '') + '</span></button>';
    });
    o += '</section>';
    o += '<p class="sic-fhint" style="margin:8px 2px">' + (planned ? 'Planned ' + planned + ' of 7 days · average ' + n0(sum / planned) + ' kcal' + (tg ? ' (target ' + n0(tg.k) + ')' : '') : 'Nothing planned this week yet. Suggest the week, or open a day and add foods.') + '</p>';
    o += '<div class="sic-pbtns"><button type="button" class="sic-fbtn pri" data-p="wsuggest"><i class="fa-solid fa-wand-magic-sparkles"></i> Suggest the week</button>' +
      '<button type="button" class="sic-fbtn" data-p="wshop"><i class="fa-solid fa-basket-shopping"></i> Shopping list</button>' +
      '<button type="button" class="sic-fbtn" data-p="wprint"><i class="fa-solid fa-print"></i> Print the week</button>' +
      '<button type="button" class="sic-fbtn" data-p="wcopy"><i class="fa-regular fa-copy"></i> Copy to next week</button></div>';
    return o;
  }
  function html() { return st.mode === 'week' ? weekHtml() : dayHtml(); }
  function wire(root) {
    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-p]') : null, a, s, i;
      if (!t || t.disabled) return;
      a = t.getAttribute('data-p'); s = parseInt(t.getAttribute('data-s'), 10); i = t.getAttribute('data-i');
      if (a === 'mode') { st.mode = t.getAttribute('data-m'); render(); }
      else if (a === 'prev') { st.date = P.addDays(st.date, -1); render(); }
      else if (a === 'next') { st.date = P.addDays(st.date, 1); render(); }
      else if (a === 'wprev') { st.date = P.addDays(st.date, -7); render(); }
      else if (a === 'wnext') { st.date = P.addDays(st.date, 7); render(); }
      else if (a === 'pick') FD.pickDay(function (d) { st.date = d; render(); }, st.date);
      else if (a === 'open') { st.date = t.getAttribute('data-d'); st.mode = 'day'; render(); }
      else if (a === 'targets') { if (SIC.targets) SIC.targets.open(); }
      else if (a === 'suggest') suggestDay();
      else if (a === 'shuffle') shuffleDay();
      else if (a === 'shop') shopFor(st.date, st.date, dayLabel(st.date));
      else if (a === 'print') printDay(st.date);
      else if (a === 'add') addTo(s);
      else if (a === 'edit') editEntry(i);
      else if (a === 'cook') cookEntry(i);
      else if (a === 'meal') mealMenu(s);
      else if (a === 'day') dayMenu();
      else if (a === 'log') logDay(st.date);
      else if (a === 'wsuggest') suggestWeek();
      else if (a === 'wshop') { var w = weekDays(); shopFor(w[0], w[6], 'Week of ' + dayLabel(w[0])); }
      else if (a === 'wprint') printWeek();
      else if (a === 'wcopy') copyWeek();
      else if (a === 'week') weekMenu();
    });
  }
  FD.view({ id: 'plan', label: 'Plan', icon: 'fa-calendar-days', order: 20, html: html, wire: wire });

  // ------------------------------------------------------------------ adding, changing and removing what is planned
  function entryForRecipe(id, servings) {
    var food = FD.lookup(id), s, e;
    if (!food) return null;
    s = F.scale(food, servings, 'sv');
    e = { n: food.name, k: s.k, p: s.p, c: s.c, f: s.f, q: s.q, ul: s.ul, g: s.g, id: '', r: id };
    return e;
  }
  function addTo(slot) {
    var ml = meals(), name = ml[slot], d = st.date;
    FD.pick(function (item) { var e = copyEntry(item); e.s = slot; store.add(d, e); render(); }, {
      title: 'Plan ' + name, recipes: true, noun: 'item', addLabel: 'Add to ' + name,
      browse: function () {
        if (!SIC.dishes) return;
        SIC.dishes.browse({ slot: roleOf(slot).charAt(0) === 'l' ? 'l' : roleOf(slot).charAt(0), title: 'Recipes for ' + name, pick: { label: 'Add to ' + name, add: function (rec, sv, id) {
          var e = entryForRecipe(id, sv); if (!e) return;
          e.s = slot; store.add(d, e); render(); SIC.toast('Added ' + e.n + ' to ' + name);
        } } });
      }
    });
  }
  function editEntry(i) {
    var d = st.date, e = store.entries(d).filter(function (x) { return x.i === i; })[0];
    if (!e) return;
    FD.editItem(e, function (ne) { store.update(d, i, copyEntry(ne)); render(); SIC.toast('Saved'); }, function () {
      var snap = copyEntry(e); store.remove(d, i); render();
      SIC.toast('Removed ' + snap.n, 'Undo', function () { store.add(d, snap); render(); });
    }, { saveLabel: 'Save' });
  }

  // "Add to plan" for one recipe (from the recipe card): choose the day and the meal
  var PID = 'sicPlanPick', pp = null;
  function addRecipe(id, servings) {
    var rec = recipeOf(id), ml = meals();
    if (!rec) { SIC.toast('That recipe is gone'); return; }
    pp = { id: id, servings: servings > 0 ? servings : rec.servings, date: st.date >= today() ? st.date : today(), slot: slotFor(rec.slot) };
    var m = SIC.modal(PID, 'Add to plan', '', { z: 136, icon: 'fa-calendar-plus' });
    if (!m.getAttribute('data-wired')) { m.setAttribute('data-wired', '1'); m.addEventListener('click', onPick); }
    drawPick(); SIC.openModal(PID);
  }
  function drawPick() {
    var b = SIC.body(PID), ml = meals(), rec = recipeOf(pp.id), t = today(), tm = P.addDays(t, 1);
    if (!b || !rec) return;
    b.innerHTML = '<div class="sic-fnote" style="margin-top:0"><b>' + h(rec.name) + '</b></div>' +
      '<span class="sic-ffld"><span>Which day</span></span><div class="sic-fslots" data-pdays><button type="button" class="sic-fchip' + (pp.date === t ? ' on' : '') + '" data-pp="day" data-d="' + t + '">Today</button><button type="button" class="sic-fchip' + (pp.date === tm ? ' on' : '') + '" data-pp="day" data-d="' + tm + '">Tomorrow</button>' +
      '<button type="button" class="sic-fchip' + (pp.date !== t && pp.date !== tm ? ' on' : '') + '" data-pp="pick"><i class="fa-regular fa-calendar"></i> ' + (pp.date !== t && pp.date !== tm ? h(dayShort(pp.date)) : 'Pick a day') + '</button></div>' +
      '<span class="sic-ffld"><span>Which meal</span></span><div class="sic-fslots" data-pslots>' + ml.map(function (n, i) { return '<button type="button" class="sic-fchip' + (i === pp.slot ? ' on' : '') + '" data-pp="slot" data-s="' + i + '">' + h(n) + '</button>'; }).join('') + '</div>' +
      '<span class="sic-ffld"><span>Servings</span></span><div class="sic-fqty"><button type="button" data-pp="sv" data-d="-1" aria-label="Fewer servings">&minus;</button><input type="number" step="any" min="0.25" inputmode="decimal" data-pp-sv value="' + q2(pp.servings) + '" class="themed-input border rounded-lg outline-none" aria-label="Servings"><button type="button" data-pp="sv" data-d="1" aria-label="More servings">+</button></div>' +
      '<button type="button" class="sic-fbtn pri w-full mt-3" data-pp="go">Add to ' + h(ml[pp.slot]) + ' on ' + h(dayShort(pp.date)) + '</button>';
  }
  function onPick(e) {
    var t = e.target.closest ? e.target.closest('[data-pp]') : null, a, v, inp;
    if (!t || !pp) return;
    a = t.getAttribute('data-pp');
    if (a === 'day') { pp.date = t.getAttribute('data-d'); drawPick(); }
    else if (a === 'pick') FD.pickDay(function (d) { pp.date = d; drawPick(); }, pp.date);
    else if (a === 'slot') { pp.slot = parseInt(t.getAttribute('data-s'), 10); drawPick(); }
    else if (a === 'sv') {
      SIC.commitPad(); inp = SIC.body(PID).querySelector('[data-pp-sv]'); v = parseFloat(inp.value); if (!isFinite(v) || v <= 0) v = pp.servings;
      var dir = parseInt(t.getAttribute('data-d'), 10); v = v + dir * (v >= 1 || dir > 0 ? 1 : 0.25); pp.servings = Math.min(R.MAX_SERVINGS, Math.max(R.MIN_SERVINGS, Math.round(v * 100) / 100)); inp.value = q2(pp.servings);
    }
    else if (a === 'go') {
      SIC.commitPad(); inp = SIC.body(PID).querySelector('[data-pp-sv]'); v = parseFloat(inp.value); if (isFinite(v) && v > 0) pp.servings = v;
      var en = entryForRecipe(pp.id, pp.servings), made, date = pp.date, slot = pp.slot, ml = meals();
      if (!en) { SIC.toast('That recipe is gone'); return; }
      en.s = slot; made = store.add(date, en);
      SIC.closeModal(PID);
      SIC.toast('Added to ' + ml[slot] + ' on ' + dayShort(date), 'View', function () { try { SIC.closeModal('sicDishCard'); SIC.closeModal('sicDishBrowse'); } catch (x) {} open(date); });
      if (!$id('tab-food').classList.contains('hidden') && FD.state().view === 'plan') render();
    }
  }
  function $id(i) { return document.getElementById(i); }

  // ------------------------------------------------------------------ suggestions
  function askTargets() {
    SIC.choose({ title: 'Set your targets first', message: 'SIC suggests meals that add up to your daily calories and protein, so it needs to know them.', options: [{ label: 'Set my targets', value: 'go', kind: 'primary' }, { label: 'Use 2,000 calories for now', value: 'dflt' }] }, function (v) {
      if (v === 'go') { if (SIC.targets) SIC.targets.open(); }
      else if (v === 'dflt') { SIC.suggestTmp = { k: 2000, p: 120, c: 230, f: 70 }; suggestDay(); }
    });
  }
  function runSuggest(d, o) {
    // o = { replace: bool, onlyIds: ids to replace (shuffle) }
    var tg = target() || SIC.suggestTmp, ml = meals(), removed = [], ents = store.entries(d), keep, fill = [], i, res, made, ids, seed, avoid = [], prev;
    if (!tg) { askTargets(); return null; }
    SIC.suggestTmp = null;
    if (o.replace) { removed = ents.slice(); ents = []; }
    else if (o.onlyIds) { removed = ents.filter(function (e) { return o.onlyIds.indexOf(e.i) >= 0; }); ents = ents.filter(function (e) { return o.onlyIds.indexOf(e.i) < 0; }); }
    for (i = 0; i < ml.length; i++) if (!ents.some(function (e) { return Math.min(e.s, ml.length - 1) === i; })) fill.push(i);
    if (!fill.length) { SIC.toast('Every meal already has something planned'); return null; }
    keep = ents;
    prev = [P.addDays(d, -1), P.addDays(d, -2)];
    prev.forEach(function (pd) { store.entries(pd).forEach(function (e) { if (e.r) avoid.push(e.r); }); });
    if (o.avoid) avoid = avoid.concat(o.avoid);
    seed = o.seed != null ? o.seed : (Date.now() % 100000);
    res = P.suggest({ target: tg, meals: ml.length, fill: fill, keep: keep, pool: pool(), diet: diet(), avoid: avoid, seed: seed });
    if (!res.entries.length) { SIC.toast(res.notes && res.notes[0] === 'already-full' ? 'This day is already at your calories' : 'Nothing in the recipe list fits those diet choices'); return null; }
    removed.forEach(function (e) { store.remove(d, e.i); });
    made = store.addMany(d, res.entries);
    ids = made.map(function (e) { return e.i; });
    st.sug = { date: d, ids: ids, seed: seed, dishes: res.entries.map(function (e) { return e.r; }).filter(Boolean) };
    return { res: res, made: made, removed: removed, tg: tg };
  }
  function suggestMsg(x) {
    var t = x.res.totals, tg = x.tg, parts = ['Planned ' + pluralN(x.made.length, 'item') + ': ' + n0(t.k) + ' kcal, ' + n0(t.p) + ' g protein'];
    if (x.res.notes && x.res.notes.indexOf('other-time') >= 0) parts.push('some meals use dishes made for another time of day');
    if (x.res.status === 'far') parts.push('it could not get close to your calories with those diet choices');
    return parts.join(' - ');
  }
  function undoSuggest(d, x) {
    return function () { x.made.forEach(function (e) { store.remove(d, e.i); }); x.removed.forEach(function (e) { store.add(d, copyEntry(e)); }); st.sug = null; render(); };
  }
  function suggestDay() {
    var d = st.date, ents = store.entries(d), ml = meals(), empty = 0, i;
    if (!(target() || SIC.suggestTmp)) { askTargets(); return; }
    for (i = 0; i < ml.length; i++) if (!ents.some(function (e) { return Math.min(e.s, ml.length - 1) === i; })) empty++;
    function go(replace) { var x = runSuggest(d, { replace: replace }); if (x) { render(); SIC.toast(suggestMsg(x), 'Undo', undoSuggest(d, x)); } }
    if (!ents.length) go(false);
    else if (empty) SIC.choose({ title: 'Suggest a day', message: 'Some meals already have something planned.', options: [{ label: 'Fill the empty meals', sub: 'Keep what you planned', value: 'fill', kind: 'primary' }, { label: 'Start over', sub: 'Replace everything on this day', value: 'all', kind: 'danger' }] }, function (v) { if (v === 'fill') go(false); else if (v === 'all') go(true); });
    else SIC.choose({ title: 'Replace this day?', message: 'Every meal already has something planned.', options: [{ label: 'Replace the day with a suggestion', value: 'all', kind: 'danger' }] }, function (v) { if (v === 'all') go(true); });
  }
  function shuffleDay() {
    var d = st.date, sg = st.sug;
    if (!sg || sg.date !== d) { suggestDay(); return; }
    var ids = sg.ids.filter(function (i) { return store.entries(d).some(function (e) { return e.i === i; }); });
    if (!ids.length) { suggestDay(); return; }
    var x = runSuggest(d, { onlyIds: ids, avoid: sg.dishes, seed: sg.seed + 7919 });
    if (x) { render(); SIC.toast(suggestMsg(x), 'Undo', undoSuggest(d, x)); }
  }
  function suggestWeek() {
    var days = weekDays(), added = [], n = 0, seed0 = (Date.now() % 100000), cur = st.sug, skipped = 0;
    if (!(target() || SIC.suggestTmp)) { askTargets(); return; }
    days.forEach(function (d, i) {
      if (store.entries(d).length) { skipped++; return; }
      var x = runSuggest(d, { replace: false, seed: seed0 + i * 101 });
      if (x) { added.push({ d: d, made: x.made }); n++; }
    });
    st.sug = null;
    render();
    if (!n) { SIC.toast(skipped ? 'Every day this week already has a plan' : 'Could not plan the week with those diet choices'); return; }
    SIC.toast('Planned ' + pluralN(n, 'day') + (skipped ? ' (' + skipped + ' already had a plan)' : ''), 'Undo', function () { added.forEach(function (a) { a.made.forEach(function (e) { store.remove(a.d, e.i); }); }); render(); });
  }

  // ------------------------------------------------------------------ menus
  function logDay(d, slot) {
    var ents = store.entries(d).filter(function (e) { return slot == null || Math.min(e.s, meals().length - 1) === slot; });
    if (!ents.length) { SIC.toast('Nothing planned to log'); return; }
    var made = S.addMany(d, ents.map(copyEntry));
    SIC.toast('Logged ' + pluralN(made.length, 'item') + ' to your diary', 'Undo', function () { made.forEach(function (e) { S.remove(d, e.i); }); SIC.emit('food:changed'); });
    SIC.emit('food:changed');
  }
  function mealMenu(slot) {
    var ml = meals(), name = ml[slot], d = st.date, list = store.entries(d).filter(function (e) { return Math.min(e.s, ml.length - 1) === slot; }), opts = [{ label: 'Plan food for ' + name, value: 'add', kind: 'primary' }, { label: 'Copy ' + name + ' from another planned day', value: 'copy' }];
    if (list.length) opts.push({ label: 'Log ' + name + ' to my diary', value: 'log' }, { label: 'Clear ' + name, value: 'clear', kind: 'danger' });
    SIC.choose({ title: name, options: opts }, function (v) {
      if (v === 'add') addTo(slot);
      else if (v === 'log') logDay(d, slot);
      else if (v === 'copy') FD.pickDay(function (from) { var n = store.copyDay(from, d, { slot: slot, toSlot: slot }); SIC.toast(n ? 'Copied ' + pluralN(n, 'item') + ' into ' + name : 'Nothing planned for ' + name + ' on that day'); render(); }, P.addDays(d, -1));
      else if (v === 'clear') {
        var gone = list.map(copyEntry); list.forEach(function (e) { store.remove(d, e.i); }); render();
        SIC.toast('Cleared ' + name, 'Undo', function () { gone.forEach(function (e) { store.add(d, e); }); render(); });
      }
    });
  }
  function dayMenu() {
    var d = st.date, has = store.entries(d).length > 0, opts = [{ label: 'Copy a planned day into this one', value: 'copy', kind: 'primary' }, { label: 'Copy a diary day into this plan', sub: 'Plan again what you ate', value: 'fromdiary' }];
    if (has) opts.push({ label: 'Copy this day to another day', value: 'to' }, { label: 'Print this day', value: 'print' }, { label: 'Clear this day', value: 'clear', kind: 'danger' });
    opts.push({ label: 'Daily targets', value: 'targets' }, { label: 'Diet choices and paper size', sub: 'Settings', value: 'settings' });
    SIC.choose({ title: dayLabel(d), options: opts }, function (v) {
      if (v === 'copy') FD.pickDay(function (from) { var n = store.copyDay(from, d); SIC.toast(n ? 'Copied ' + pluralN(n, 'item') : 'Nothing planned on that day'); render(); }, P.addDays(d, -1));
      else if (v === 'fromdiary') FD.pickDay(function (from) {
        var src = S.entries(from).map(copyEntry), made = src.length ? store.addMany(d, src) : [];
        SIC.toast(made.length ? 'Copied ' + pluralN(made.length, 'item') + ' from your diary' : 'Nothing logged in your diary that day'); render();
      }, P.addDays(d, -1));
      else if (v === 'to') FD.pickDay(function (to) { var n = store.copyDay(d, to); SIC.toast('Copied ' + pluralN(n, 'item') + ' to ' + dayLabel(to)); }, P.addDays(d, 1));
      else if (v === 'print') printDay(d);
      else if (v === 'targets') { if (SIC.targets) SIC.targets.open(); }
      else if (v === 'settings') { if (SIC.settingsHub) SIC.settingsHub.open('food'); }
      else if (v === 'clear') {
        var gone = store.entries(d).map(copyEntry); store.clearDay(d); st.sug = null; render();
        SIC.toast('Cleared the day', 'Undo', function () { gone.forEach(function (e) { store.add(d, e); }); render(); });
      }
    });
  }
  function weekMenu() {
    var days = weekDays(), has = days.some(function (d) { return store.entries(d).length > 0; }), opts = [{ label: 'Copy this week to next week', value: 'copy', kind: 'primary' }];
    if (has) opts.push({ label: 'Clear this week', value: 'clear', kind: 'danger' });
    opts.push({ label: 'Diet choices, week start and paper size', sub: 'Settings', value: 'settings' });
    SIC.choose({ title: 'Week of ' + dayLabel(days[0]), options: opts }, function (v) {
      if (v === 'copy') copyWeek();
      else if (v === 'settings') { if (SIC.settingsHub) SIC.settingsHub.open('food'); }
      else if (v === 'clear') {
        var gone = []; days.forEach(function (d) { store.entries(d).forEach(function (e) { gone.push({ d: d, e: copyEntry(e) }); }); store.clearDay(d); }); st.sug = null; render();
        SIC.toast('Cleared the week', 'Undo', function () { gone.forEach(function (x) { store.add(x.d, x.e); }); render(); });
      }
    });
  }
  function copyWeek() {
    var days = weekDays(), n = 0, added = [], skipped = 0;
    days.forEach(function (d) {
      var to = P.addDays(d, 7);
      if (!store.entries(d).length) return;
      if (store.entries(to).length) { skipped++; return; }
      store.entries(d).forEach(function (e) { var made = store.add(to, copyEntry(e)); added.push({ d: to, i: made.i }); n++; });
    });
    render();
    if (!n) { SIC.toast(skipped ? 'Next week already has plans, so nothing was copied' : 'Nothing planned this week to copy'); return; }
    SIC.toast('Copied ' + pluralN(n, 'item') + ' to next week' + (skipped ? ' (' + pluralN(skipped, 'day') + ' already had plans)' : ''), 'Undo', function () { added.forEach(function (a) { store.remove(a.d, a.i); }); render(); });
  }

  // ------------------------------------------------------------------ shopping and printing
  function shopFor(a, b, title) { if (SIC.shop) SIC.shop.open({ from: a, to: b, title: title }); else SIC.toast('The shopping list is not available'); }
  function printDay(d) { if (SIC.print && SIC.print.plan) SIC.print.plan(d, 'day'); else SIC.toast('Printing is not available'); }
  function printWeek() { if (SIC.print && SIC.print.plan) SIC.print.plan(weekDays()[0], 'week'); else SIC.toast('Printing is not available'); }

  function open(d, mode) {
    if (d && DI.valid(d)) st.date = d;
    if (mode) st.mode = mode;
    FD.setView('plan');
    try { FD.open(); } catch (e) {}
  }

  SIC.plan = {
    store: store, diet: diet, open: open, render: render, addRecipe: addRecipe, target: target, weekDays: weekDays, weekStartDay: weekStartDay, paper: paper, pool: pool, entryForRecipe: entryForRecipe,
    suggest: function (d) { st.date = d || st.date; suggestDay(); }, state: function () { return { date: st.date, mode: st.mode, sug: st.sug ? { date: st.sug.date, n: st.sug.ids.length } : null }; },
    setDate: function (d) { if (DI.valid(d)) { st.date = d; render(); } }, setMode: function (m) { st.mode = m === 'week' ? 'week' : 'day'; render(); }
  };

  // ------------------------------------------------------------------ settings (added to Settings > Food & body)
  var rows = DIET_KEYS.map(function (k, i) {
    var r = { key: k[1], type: 'toggle', label: k[2], def: false };
    if (!i) r.help = 'Suggest a day and the recipe list only use recipes that fit. The tags come from the foods used, so check labels if you have an allergy.';
    return r;
  });
  rows.push({ key: 'planWeekStart', type: 'select', label: 'Week starts on', def: 0, options: [[0, 'Sunday'], [1, 'Monday']], help: 'For the Plan week view and "this week" on the shopping list.', onChange: function () { SIC.cfg.set('planWeekStart', parseInt(SIC.cfg.get('planWeekStart'), 10) === 1 ? 1 : 0); if (FD.state().view === 'plan') render(); } });
  rows.push({ key: 'paper', type: 'select', label: 'Paper size for printing', def: 'letter', options: [['letter', 'Letter (8.5 x 11 in)'], ['a4', 'A4']], help: 'Meal plans, shopping lists, recipes and workout sheets.' });
  SIC.settings.group({ id: 'food', page: 'food', title: 'Food & body', icon: 'fa-utensils', rows: rows });

  // the plan is part of the health file too (additive: schema stays sic.health/1)
  SIC.on('food:changed', function () { if (FD.state().view === 'plan' && !$id('tab-food').classList.contains('hidden')) render(); });
})();
