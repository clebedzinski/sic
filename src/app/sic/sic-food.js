/* ============================================================================================
   SIC Food tab (v0.9.0): the food diary.
     Diary     a date strip, "calories remaining" with macro bars, meals (add / edit / delete), water, copy a day or a meal
     Add food  Search (the built-in foods + yours), Recent, Favourites, Mine (your foods and recipes), Quick add; a serving editor with live numbers
     Views     other modules add views next to the Diary through SIC.food.view({ id, label, icon, html(), wire(root) }) - Recipes, Body
   Data: SIC.diary (web/sic-diary.js, keys sic_foodcfg / sic_fd_YYYY-MM); foods: SICFOODS; targets: SICNUTRI (targets window in sic-targets.js).
   Everything is in your theme colours; text boxes get SIC's own keyboard and number boxes the number pad (sic-kbd.js / sic-pad.js), dates the themed calendar.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h, F = window.SICFOODS, DI = window.SICDIARY;
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // storage: localStorage, or a plain in-memory object when the page may not use it
  function storage() {
    try { var t = window.localStorage; t.getItem('sic_foodcfg'); return t; } catch (e) {}
    var m = {};
    return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; }, key: function (i) { return Object.keys(m)[i] || null; }, get length() { return Object.keys(m).length; } };
  }
  var S = SIC.diary = DI.create(storage());
  SIC.cfg.def('foodTab', true); SIC.cfg.def('foodUnits', 'imperial');

  // a number typed on the pad but not yet confirmed is committed before a window reads its fields (tapping Save with the pad still open)
  SIC.commitPad = function () { try { if (SIC.pad && SIC.pad.isOpen()) SIC.pad.close(); } catch (e) {} };

  var st = { date: DI.today(), view: 'diary', add: null, serve: null };
  var views = [];

  // ------------------------------------------------------------------ small helpers
  function n0(v) { return String(Math.round(v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function g1(v) { return String(Math.round((v || 0) * 10) / 10); }
  function q2(v) { return String(Math.round((+v || 0) * 100) / 100); }
  function imperial() { return SIC.cfg.get('foodUnits') !== 'metric'; }
  function targets() { var t = S.cfg.get().targets; return t && t.kcal > 0 ? t : null; }
  function dayNum(d) { return DI.dayNum(d); }
  function dateParts(d) {
    var diff = dayNum(d) - dayNum(DI.today()), p = d.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]), yr = dt.getFullYear() !== new Date().getFullYear();
    return { first: diff === 0 ? 'Today' : diff === -1 ? 'Yesterday' : diff === 1 ? 'Tomorrow' : WD[dt.getDay()], second: MON[dt.getMonth()] + ' ' + dt.getDate() + (yr ? ', ' + dt.getFullYear() : '') };
  }
  function waterText(ml) { return imperial() ? Math.round(ml / 29.5735) + ' fl oz' : (ml >= 1000 ? (Math.round(ml / 100) / 10) + ' L' : Math.round(ml) + ' ml'); }
  function waterStep() { return imperial() ? 237 : 250; }
  function waterGoal() { var g = S.cfg.get().waterGoalMl; return !g || (g === 2500 && imperial()) ? (imperial() ? 2366 : 2500) : g; }      // the untouched default reads as 80 fl oz or 2.5 L
  function waterOptions() {
    var cur = waterGoal(), list = imperial() ? [64, 80, 96, 112, 128].map(function (o) { return [Math.round(o * 29.5735), o + ' fl oz']; }) : [1500, 2000, 2500, 3000, 3500, 4000].map(function (m) { return [m, (m / 1000) + ' L']; }), best = 0, i;
    for (i = 1; i < list.length; i++) if (Math.abs(list[i][0] - cur) < Math.abs(list[best][0] - cur)) best = i;
    return list.map(function (o, j) { return '<option value="' + o[0] + '"' + (j === best ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
  }
  function stepLabel() { return imperial() ? '8 oz' : '250 ml'; }

  // your own foods, as searchable foods (copies: indexing a food adds search fields that must never be saved back into storage)
  function customFoods() {
    return S.customs().map(function (c) { var o = {}, k; for (k in c) if (k !== '_t' && k !== '_n') o[k] = c[k]; return F.index(o); });
  }
  // a food by id: built-in, yours, or a recipe (as a food whose unit is one serving)
  function lookup(id) {
    var f = F.get(id), i, list;
    if (f) return f;
    if (String(id).indexOf('sic:') === 0) return dishFood(String(id).slice(4));
    list = customFoods();
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    if (SIC.rec && SIC.rec.asFood) { list = S.recipes(); for (i = 0; i < list.length; i++) if (list[i].id === id) return SIC.rec.asFood(list[i]); }
    return null;
  }
  // a built-in recipe (SICDISHES, ids 'sic:<dish>') as a food whose unit is one serving - used by the plan, the diary search and the serving window
  function dishFood(slug) {
    var d = window.SICDISHES && window.SICDISHES.get(slug), f;
    if (!d || !SIC.rec || !SIC.rec.asFood) return null;
    f = SIC.rec.asFood({ id: 'sic:' + d.id, name: d.name, servings: d.servings, items: d.items, note: '' });
    f.src = 'sic'; f.dish = true; f.tags = 'recipe ' + (d.tags || '');
    return F.index(f);
  }
  function dishFoods() { var out = []; if (window.SICDISHES) window.SICDISHES.all().forEach(function (d) { var f = dishFood(d.id); if (f) out.push(f); }); return out; }
  // an entry whose food is gone (deleted, or a recipe that was removed): rebuild a food from the entry itself so it can still be viewed and changed
  function foodFromEntry(e) {
    var ul = e.ul || 'serving', std = /^(g|oz|ml|fl oz)$/i.test(ul), ml = /^(ml|fl oz)$/i.test(ul), tot = e.g > 0 ? e.g : 100, m = 100 / tot, per = e.q > 0 && e.g > 0 ? e.g / e.q : 0;
    return F.index({ id: e.id || e.r || 'e-' + e.i, name: e.n, cat: 'meal', base: ml ? 'ml' : 'g', k: e.k * m, p: e.p * m, c: e.c * m, f: e.f * m, units: std || !(per > 0) ? [] : [{ id: 'h0', l: ul, g: per }], tags: '', src: 'user', gone: true });
  }
  // the food + amount + unit to show again for something you logged or chose: the same unit you used, else its weight
  function itemEdit(e) {
    var f = lookup(e.id || e.r) || foodFromEntry(e), u = F.unitsOf(f).filter(function (x) { return x.l === e.ul; })[0], qty = null, uid = null;
    if (u && e.q > 0) { qty = e.q; uid = u.id; }
    else if (e.g > 0) { qty = e.g; uid = f.base === 'ml' ? 'ml' : 'g'; }
    return { food: f, qty: qty, unitId: uid };
  }
  function mealsOf() { return S.cfg.meals(); }
  function slotEntries(d, i, n) { return S.entries(d).filter(function (e) { return Math.min(e.s, n - 1) === i; }); }

  // ------------------------------------------------------------------ the tab
  SIC.food = {
    store: S, targets: targets, lookup: lookup, state: function () { return { date: st.date, view: st.view, add: st.add ? { slot: st.add.slot, tab: st.add.tab, q: st.add.q } : null, serve: st.serve ? { id: st.serve.food.id, qty: st.serve.qty, unit: st.serve.unitId, edit: !!st.serve.entryId } : null }; },
    view: function (v) { views = views.filter(function (x) { return x.id !== v.id; }); views.push(v); views.sort(function (a, b) { return (a.order || 50) - (b.order || 50); }); },
    render: render, open: function (d) { if (d) st.date = d; if (!$('tab-food')) return; try { switchTab('food'); } catch (e) { render(); } },
    setDate: function (d) { if (DI.valid(d)) { st.date = d; render(); } }, setView: function (v) { st.view = v; render(); },
    openAdd: function (slot, tab) { openAdd(slot, tab); }, openServe: function (o) { openServe(o); }, imperial: imperial, waterText: waterText, n0: n0, g1: g1,
    // pick mode (recipes): the add-food window without meals - every food you choose is handed to cb(item) instead of being logged. item = { n, k, p, c, f, q, ul, u, g, id }
    // o = { title, recipes: true (your recipes and the built-in ones can be chosen too), noun: 'item' (the Done button counts these), addLabel, browse: fn (adds a "Browse recipes" button to Mine) }
    pick: function (cb, o) { o = o || {}; openAdd(0, 'search', { cb: cb, title: o.title || 'Add an ingredient', recipes: !!o.recipes, noun: o.noun || 'ingredient', addLabel: o.addLabel || '', browse: o.browse || null }); },
    // an ingredient you already chose, opened in the serving editor again: save(item), remove() (both optional); o = { saveLabel }
    editItem: function (item, save, remove, o) { var x = itemEdit(item); openServe({ food: x.food, qty: x.qty, unitId: x.unitId, pick: { cb: save, onRemove: remove, edit: true, saveLabel: (o && o.saveLabel) || '' } }); },
    itemFood: function (item) { return itemEdit(item).food; }, defaultSlot: function () { return defaultSlot(); },
    meals: function () { return mealsOf(); }, pickDay: function (cb, cur) { pickDay(cb, cur); }, dateParts: dateParts, dishFood: dishFood, dishFoods: dishFoods, close: function () { try { SIC.closeModal('sicFoodAdd'); } catch (e) {} }
  };

  function viewList() { return [{ id: 'diary', label: 'Diary', icon: 'fa-book-open' }].concat(views.filter(function (v) { return !v.hidden || !v.hidden(); })); }
  function viewById(id) { return views.filter(function (v) { return v.id === id; })[0] || null; }

  function render() {
    var host = $('tab-food'), main, top, list, body, v;
    if (!host) return;
    main = document.querySelector('main'); top = main ? main.scrollTop : 0;
    list = viewList();
    if (!list.some(function (x) { return x.id === st.view; })) st.view = 'diary';
    v = viewById(st.view);
    body = v ? v.html() : diaryHtml();
    host.innerHTML = (list.length > 1 ? '<div class="sic-fnav themed-input border" style="grid-template-columns:repeat(' + list.length + ',1fr)" role="tablist">' + list.map(function (x) {
      return '<button type="button" role="tab" data-fv="' + x.id + '" aria-selected="' + (x.id === st.view) + '" class="seg' + (x.id === st.view ? ' active' : '') + '"><i class="fa-solid ' + x.icon + '"></i> ' + h(x.label) + '</button>';
    }).join('') + '</div>' : '') + '<div data-fview>' + body + '</div>';
    if (v && v.wire) { try { v.wire(host.querySelector('[data-fview]')); } catch (e) { SIC.err(e, 'food view ' + v.id); } }
    if (main) main.scrollTop = top;
  }

  // ------------------------------------------------------------------ the diary
  function macroRow(label, key, got, goal) {
    var pct = goal > 0 ? Math.min(100, Math.round(got / goal * 100)) : 0, over = key !== 'p' && goal > 0 && got > goal * 1.1;
    return '<div class="sic-fmac ' + key + (over ? ' over' : '') + '" data-mac="' + key + '"><b>' + label + '</b><div class="sic-fbar"><i style="width:' + pct + '%"></i></div><span class="num">' + n0(got) + (goal > 0 ? ' / ' + n0(goal) : '') + ' g</span></div>';
  }
  function calHtml(t, tg) {
    var o = '<section class="sic-fcard sic-fcal" data-cal><h3>Calories</h3>', left, over, pct;
    if (tg) {
      left = tg.kcal - t.k; over = left < 0; pct = Math.min(100, Math.round(t.k / tg.kcal * 100));
      o += '<div class="sic-feq"><div><b data-goal>' + n0(tg.kcal) + '</b><small>Goal</small></div><span class="op">&minus;</span><div><b data-food>' + n0(t.k) + '</b><small>Food</small></div><span class="op">=</span><div class="left' + (over ? ' over' : '') + '"><b data-left>' + n0(Math.abs(left)) + '</b><small>' + (over ? 'Over' : 'Remaining') + '</small></div></div>' +
        '<div class="sic-fbar" style="margin-top:12px"><i style="width:' + pct + '%"></i></div>' + macroRow('Protein', 'p', t.p, tg.p) + macroRow('Carbs', 'c', t.c, tg.c) + macroRow('Fat', 'f', t.f, tg.f) +
        '<button type="button" data-f="targets" class="text-[11px] font-bold underline mt-3" style="opacity:.85">Change my targets</button>';
    } else {
      o += '<div class="sic-feq"><div><b data-food>' + n0(t.k) + '</b><small>Calories</small></div><div><b>' + g1(t.p) + '</b><small>Protein g</small></div><div><b>' + g1(t.c) + '</b><small>Carbs g</small></div><div><b>' + g1(t.f) + '</b><small>Fat g</small></div></div>' +
        '<div class="sic-fcta"><span>Tell SIC about you and it works out your daily calories and macros.</span><button type="button" data-f="targets">Set targets</button></div>';
    }
    return o + '</section>';
  }
  function entrySub(e) {
    var parts = [];
    if (e.q && e.ul) parts.push(q2(e.q) + ' ' + (e.ul === 'serving' && Math.abs(e.q - 1) > 0.001 ? 'servings' : e.ul));
    parts.push('P ' + g1(e.p) + ' · C ' + g1(e.c) + ' · F ' + g1(e.f));
    return parts.join(' · ');
  }
  function mealHtml(i, name, list, tot) {
    return '<section class="sic-fcard sic-fmeal" data-meal="' + i + '"><div class="hd"><h3>' + h(name) + '</h3><span class="tot">' + n0(tot) + ' <small>kcal</small></span>' +
      '<button type="button" class="sic-fmore" data-f="meal" data-s="' + i + '" aria-label="' + h(name) + ' options"><i class="fa-solid fa-ellipsis"></i></button>' +
      '<button type="button" class="sic-fadd" data-f="add" data-s="' + i + '" aria-label="Add food to ' + h(name) + '"><i class="fa-solid fa-plus"></i></button></div>' +
      (list.length ? list.map(function (e) {
        return '<button type="button" class="sic-fent" data-f="edit" data-i="' + h(e.i) + '"><span class="tx"><span class="nm">' + h(e.n) + '</span><span class="sb">' + h(entrySub(e)) + '</span></span><span class="kc">' + n0(e.k) + '</span></button>';
      }).join('') : '<div class="sic-fnone">Nothing logged yet.</div>') + '</section>';
  }
  function waterHtml(t) {
    var goal = waterGoal();
    return '<section class="sic-fcard"><div class="sic-fwater"><i class="fa-solid fa-droplet" style="color:#38bdf8;font-size:20px"></i><div class="tx">Water<small data-water>' + waterText(t.water) + ' of ' + waterText(goal) + '</small></div>' +
      '<button type="button" data-f="water" data-d="-1" aria-label="Remove ' + stepLabel() + ' of water">&minus;</button><button type="button" class="pl" data-f="water" data-d="1" aria-label="Add ' + stepLabel() + ' of water">+ ' + stepLabel() + '</button></div></section>';
  }
  function diaryHtml() {
    var d = st.date, t = S.totals(d), tg = targets(), meals = mealsOf(), p = dateParts(d), by = [], i, o;
    for (i = 0; i < meals.length; i++) by.push(slotEntries(d, i, meals.length));
    o = '<div class="sic-fdate"><button type="button" class="nv" data-f="prev" aria-label="Previous day"><i class="fa-solid fa-chevron-left"></i></button>' +
      '<button type="button" class="mid" data-f="pick" aria-label="Pick a date"><b>' + p.first + '</b><span>' + p.second + '</span></button>' +
      '<button type="button" class="nv" data-f="next" aria-label="Next day"><i class="fa-solid fa-chevron-right"></i></button>' +
      '<button type="button" class="nv" data-f="day" aria-label="Day options"><i class="fa-solid fa-ellipsis"></i></button></div>' + calHtml(t, tg);
    for (i = 0; i < meals.length; i++) o += mealHtml(i, meals[i], by[i], by[i].reduce(function (a, e) { return a + e.k; }, 0));
    return o + waterHtml(t);
  }

  function onHost(e) {
    var t = e.target.closest ? e.target.closest('[data-f],[data-fv]') : null, a, s, i;
    if (!t) return;
    if (t.hasAttribute('data-fv')) { st.view = t.getAttribute('data-fv'); render(); return; }
    a = t.getAttribute('data-f'); s = parseInt(t.getAttribute('data-s'), 10); i = t.getAttribute('data-i');
    if (a === 'prev') { st.date = DI.addDays(st.date, -1); render(); }
    else if (a === 'next') { st.date = DI.addDays(st.date, 1); render(); }
    else if (a === 'pick') pickDay(function (d) { st.date = d; render(); }, st.date);
    else if (a === 'add') openAdd(s);
    else if (a === 'edit') editEntry(i);
    else if (a === 'meal') mealMenu(s);
    else if (a === 'day') dayMenu();
    else if (a === 'targets') { if (SIC.targets) SIC.targets.open(); }
    else if (a === 'water') { S.addWater(st.date, parseInt(t.getAttribute('data-d'), 10) * waterStep()); render(); }
  }
  function pickDay(cb, cur) {
    var inp = document.createElement('input'); inp.type = 'date'; inp.value = cur || st.date;
    inp.addEventListener('change', function () { if (DI.valid(inp.value)) cb(inp.value); });
    if (SIC.ui && SIC.ui.pickDate) SIC.ui.pickDate(inp);
  }

  // ------------------------------------------------------------------ menus: meal / day
  function mealMenu(slot) {
    var meals = mealsOf(), name = meals[slot], list = slotEntries(st.date, slot, meals.length), opts = [{ label: 'Add food', value: 'add', kind: 'primary' }, { label: 'Copy ' + name + ' from another day', value: 'copy' }];
    if (list.length && SIC.rec && SIC.rec.fromEntries) opts.push({ label: 'Save ' + name + ' as a recipe', sub: 'Log all of it again in one tap', value: 'recipe' });
    if (list.length) opts.push({ label: 'Clear ' + name, value: 'clear', kind: 'danger' });
    SIC.choose({ title: name, options: opts }, function (v) {
      if (v === 'add') openAdd(slot);
      else if (v === 'recipe') SIC.rec.fromEntries(list, name);
      else if (v === 'copy') pickDay(function (d) {
        var n = S.copyEntries(d, st.date, { slot: slot, toSlot: slot });
        SIC.toast(n ? 'Copied ' + n + (n === 1 ? ' item' : ' items') + ' into ' + name : 'Nothing logged in ' + name + ' on that day'); render();
      }, DI.addDays(st.date, -1));
      else if (v === 'clear') {
        var gone = list.slice();
        gone.forEach(function (e) { S.remove(st.date, e.i); });
        render();
        SIC.toast('Cleared ' + name, 'Undo', function () { gone.forEach(function (e) { var c = {}, k; for (k in e) c[k] = e[k]; delete c.i; S.add(st.date, c); }); render(); });
      }
    });
  }
  function dayMenu() {
    var has = S.entries(st.date).length > 0, opts = [{ label: 'Copy a day into this one', value: 'copy', kind: 'primary' }, { label: 'Daily targets', value: 'targets' }, { label: 'Meal names', value: 'meals' }];
    if (SIC.connect && SIC.settingsHub) opts.push({ label: 'Import or export food data', sub: 'MyFitnessPal files, spreadsheets, your health file', value: 'connect' });
    if (has) opts.push({ label: 'Clear this day', value: 'clear', kind: 'danger' });
    SIC.choose({ title: dateParts(st.date).first + ' - ' + dateParts(st.date).second, options: opts }, function (v) {
      if (v === 'copy') pickDay(function (d) {
        var n = S.copyEntries(d, st.date);
        SIC.toast(n ? 'Copied ' + n + (n === 1 ? ' item' : ' items') : 'Nothing logged on that day'); render();
      }, DI.addDays(st.date, -1));
      else if (v === 'targets') { if (SIC.targets) SIC.targets.open(); }
      else if (v === 'meals') openMeals();
      else if (v === 'connect') SIC.settingsHub.open('connect');
      else if (v === 'clear') {
        var gone = S.entries(st.date).slice(), water = S.water(st.date);
        S.clearDay(st.date); render();
        SIC.toast('Cleared the day', 'Undo', function () { gone.forEach(function (e) { var c = {}, k; for (k in e) c[k] = e[k]; delete c.i; S.add(st.date, c); }); if (water) S.addWater(st.date, water); render(); });
      }
    });
  }

  // meal names
  function openMeals() {
    var id = 'sicFoodMeals', m = SIC.modal(id, 'Meal names', '', { z: 135, icon: 'fa-utensils' }), b = SIC.body(id), meals = mealsOf();
    function paint() {
      b.innerHTML = '<p class="sic-fhint">Up to eight meals. If you remove a meal, the foods in it move to the last meal.</p><div data-rows>' + meals.map(function (n, i) {
        return '<div class="flex items-center gap-2 mb-2"><input type="text" data-n="' + i + '" maxlength="24" value="' + h(n) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none flex-1 min-w-0" aria-label="Meal ' + (i + 1) + ' name">' +
          (meals.length > 1 ? '<button type="button" class="icon-btn" data-rm="' + i + '" aria-label="Remove meal ' + (i + 1) + '" style="width:40px;height:40px"><i class="fa-solid fa-trash"></i></button>' : '') + '</div>';
      }).join('') + '</div>' + (meals.length < DI.MAX_SLOTS ? '<button type="button" class="sic-fbtn w-full mb-2" data-add><i class="fa-solid fa-plus"></i> Add a meal</button>' : '') +
        '<div class="flex gap-2"><button type="button" class="sic-fbtn flex-1" data-reset>Back to the usual four</button><button type="button" class="sic-fbtn pri flex-1" data-save>Save</button></div>';
    }
    function grab() { b.querySelectorAll('[data-n]').forEach(function (el) { meals[parseInt(el.getAttribute('data-n'), 10)] = el.value; }); }
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('[data-rm],[data-add],[data-reset],[data-save]') : null;
        if (!t) return;
        grab();
        if (t.hasAttribute('data-rm')) { meals.splice(parseInt(t.getAttribute('data-rm'), 10), 1); paint(); }
        else if (t.hasAttribute('data-add')) { meals.push('Meal ' + (meals.length + 1)); paint(); }
        else if (t.hasAttribute('data-reset')) { meals = DI.DEFAULT_MEALS.slice(); paint(); }
        else { S.cfg.setMeals(meals); SIC.closeModal(id); render(); SIC.toast('Meals saved'); }
      });
    }
    paint(); SIC.openModal(id);
  }

  // ------------------------------------------------------------------ the add-food window
  var TABS = [['search', 'Search'], ['recent', 'Recent'], ['fav', 'Favourites'], ['mine', 'Mine'], ['quick', 'Quick']];
  function openAdd(slot, tab, pick) {
    var m = SIC.modal('sicFoodAdd', 'Add food', '', { z: 130, icon: 'fa-utensils' });
    st.add = { slot: Math.max(0, Math.min(mealsOf().length - 1, slot == null ? defaultSlot() : slot)), tab: tab || 'search', q: '', cat: 'all', lim: 40, added: 0, kcal: 0, pick: pick || null };
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.addEventListener('click', onAdd);
      m.addEventListener('input', onAddInput);
    }
    drawAdd(); SIC.openModal('sicFoodAdd');
  }
  SIC.on('modal:close', function (id) { if (id === 'sicFoodAdd') st.add = null; });          // however it was closed: X, outside tap, Back, Done
  function defaultSlot() {                                                              // the meal that fits the time of day
    var hr = new Date().getHours(), n = mealsOf().length;
    if (n < 3) return 0;
    return hr < 11 ? 0 : hr < 15 ? 1 : hr < 21 ? 2 : Math.min(3, n - 1);
  }
  function doneLabel() { var a = st.add, nn = a && a.pick ? (a.pick.noun || 'ingredient') : 'item'; return a && a.added ? 'Done - ' + a.added + ' ' + (a.added === 1 ? nn : nn + 's') + ' added (' + n0(a.kcal) + ' kcal)' : 'Close'; }
  function drawAdd() {
    var a = st.add, b = SIC.body('sicFoodAdd'), meals = mealsOf();
    if (!a || !b) return;
    SIC.modal('sicFoodAdd', a.pick ? a.pick.title : 'Add to ' + meals[a.slot]);
    b.innerHTML = (a.pick ? '' : '<div class="sic-fslots" data-slots>' + meals.map(function (n, i) { return '<button type="button" class="sic-fchip' + (i === a.slot ? ' on' : '') + '" data-slot="' + i + '">' + h(n) + '</button>'; }).join('') + '</div>') +
      '<div class="sic-ftabs" role="tablist">' + TABS.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === a.tab) + '" class="' + (t[0] === a.tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="sic-fpane" data-pane></div><div class="sic-fdone"><button type="button" data-done>' + h(doneLabel()) + '</button></div>';
    paintPane();
  }
  function paintDone() { var b = SIC.body('sicFoodAdd'), d = b && b.querySelector('[data-done]'); if (d) d.textContent = doneLabel(); }

  function subFor(food, q, unit) {
    var u = unit || F.defaultUnit(food), qty = q != null ? q : F.defaultQty(food, u), s = F.scale(food, qty, u.id), what = u.base ? q2(qty) + ' ' + u.l : q2(qty) + ' ' + u.l + (u.g ? ' (' + Math.round(u.g * qty) + ' ' + (food.base === 'ml' ? 'ml' : 'g') + ')' : '');
    return what + ' · ' + n0(s.k) + ' kcal · P ' + g1(s.p) + ' · C ' + g1(s.c) + ' · F ' + g1(s.f);
  }
  function rowHtml(food, o) {
    o = o || {};
    return '<div class="sic-frow" data-id="' + h(food.id) + '"><button type="button" class="main" data-pick="' + h(food.id) + '"' + (o.q != null ? ' data-q="' + h(o.q) + '" data-u="' + h(o.u || '') + '"' : '') + '><span class="nm">' + h(food.name) + '</span><span class="sb">' + h(o.sub || subFor(food)) + '</span></button>' +
      (o.edit ? '<button type="button" class="ed" data-edit-food="' + h(food.id) + '" aria-label="Edit ' + h(food.name) + '"><i class="fa-solid fa-pen"></i></button>' : '') +
      '<button type="button" class="pl" data-quick="' + h(food.id) + '"' + (o.q != null ? ' data-q="' + h(o.q) + '" data-u="' + h(o.u || '') + '"' : '') + ' aria-label="Add ' + h(food.name) + ' now"><i class="fa-solid fa-plus"></i></button></div>';
  }
  function allRecipesAsFoods() { var pk = st.add && st.add.pick; return SIC.rec && SIC.rec.asFood && !(pk && !pk.recipes) ? S.recipes().map(SIC.rec.asFood) : []; }
  function builtInFoods() { var pk = st.add && st.add.pick; return pk && !pk.recipes ? [] : dishFoods(); }
  function usable(f) { return !(st.add && st.add.pick && f.recipe && !st.add.pick.recipes); }

  function paintPane() {
    var a = st.add, pane = SIC.body('sicFoodAdd').querySelector('[data-pane]'), b = SIC.body('sicFoodAdd'), o, list;
    if (!a || !pane) return;
    b.querySelectorAll('[data-tab]').forEach(function (t) { var on = t.getAttribute('data-tab') === a.tab; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
    if (a.tab === 'search') {
      pane.innerHTML = '<input type="search" id="sicFQ" data-fq placeholder="Search foods: chicken, rice, banana..." autocomplete="off" autocapitalize="off" value="' + h(a.q) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none w-full">' +
        '<div class="sic-lchips mt-2" data-cats>' + F.CATS.map(function (c) { return '<button type="button" data-cat="' + c[0] + '" class="' + (c[0] === a.cat ? 'on' : '') + '">' + h(c[1]) + '</button>'; }).join('') + '</div><div class="sic-flist" data-list></div>';
      paintList();
    } else if (a.tab === 'recent') {
      list = S.recent().map(function (r) { var f = r.id ? lookup(r.id) : r.r ? lookup(r.r) : null; return f && usable(f) ? { f: f, r: r } : null; }).filter(Boolean);
      pane.innerHTML = '<div class="sic-flist" data-list>' + (list.length ? list.map(function (x) {
        var us = F.unitsOf(x.f), u = us.filter(function (y) { return y.l === x.r.ul; })[0];
        return rowHtml(x.f, { q: x.r.q || null, u: u ? u.id : '', sub: (x.r.q ? q2(x.r.q) + ' ' + (x.r.ul || '') + ' · ' : '') + n0(x.r.k) + ' kcal · P ' + g1(x.r.p) + ' · C ' + g1(x.r.c) + ' · F ' + g1(x.r.f) });
      }).join('') : '<div class="sic-lnone"><b>Nothing here yet</b><span>The foods you log show up here, with the amount you last used.</span></div>') + '</div>';
    } else if (a.tab === 'fav') {
      list = S.favs().map(lookup).filter(function (f) { return f && usable(f); });
      pane.innerHTML = '<div class="sic-flist" data-list>' + (list.length ? list.map(function (f) { return rowHtml(f, { edit: f.src === 'user' && !f.recipe }); }).join('') : '<div class="sic-lnone"><b>No favourites yet</b><span>Open a food and tap the star to keep it here.</span></div>') + '</div>';
    } else if (a.tab === 'mine') {
      list = customFoods(); var rec = allRecipesAsFoods();
      pane.innerHTML = '<div class="flex gap-2 mb-2"><button type="button" class="sic-fbtn flex-1" data-create><i class="fa-solid fa-plus"></i> Create food</button>' + (a.pick ? (a.pick.browse ? '<button type="button" class="sic-fbtn flex-1" data-browse><i class="fa-solid fa-utensils"></i> Browse recipes</button>' : '') : '<button type="button" class="sic-fbtn flex-1" data-recipe><i class="fa-solid fa-plus"></i> Create recipe</button>') + '</div><div class="sic-flist" data-list>' +
        (list.length || rec.length ? rec.map(function (f) { return rowHtml(f, { edit: true }); }).join('') + list.map(function (f) { return rowHtml(f, { edit: true }); }).join('') : '<div class="sic-lnone"><b>Your own foods live here</b><span>Make one from a label (serving size, calories, protein, carbs, fat), or build a recipe from the foods you already have.</span></div>') + '</div>';
    } else {
      pane.innerHTML = quickHtml({ n: '', k: '', p: '', c: '', f: '' }, false);
    }
  }
  function paintList() {
    var a = st.add, box = SIC.body('sicFoodAdd').querySelector('[data-list]'), res, o, rec, more;
    if (!a || !box || a.tab !== 'search') return;
    SIC.body('sicFoodAdd').querySelectorAll('[data-cat]').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-cat') === a.cat); });
    rec = allRecipesAsFoods().concat(builtInFoods());
    if (a.q.trim()) res = F.search(a.q, { cat: a.cat, extra: customFoods().concat(rec), limit: a.lim + 1 });
    else if (a.cat !== 'all') res = F.all().filter(function (f) { return f.cat === a.cat; }).sort(function (x, y) { return x.name < y.name ? -1 : 1; }).slice(0, a.lim + 1);
    else res = [];
    if (!a.q.trim() && a.cat === 'all') {
      box.innerHTML = '<div class="sic-lnone"><b>Type a food, or pick a type above</b><span>' + n0(F.count()) + ' built-in foods. Anything with a label is quickest with <b>Mine &gt; Create food</b>.</span></div>';
      return;
    }
    more = res.length > a.lim; if (more) res = res.slice(0, a.lim);
    o = res.map(function (f) { return rowHtml(f); }).join('');
    if (!res.length) o = '<div class="sic-lnone"><b>Nothing matches "' + h(a.q) + '"</b><span>Try a shorter word, or make it yourself.</span><button type="button" data-create="' + h(a.q) + '">Create "' + h(a.q.trim()) + '"</button></div>';
    else if (more) o += '<button type="button" class="sic-lmore" data-more>Show more</button>';
    box.innerHTML = o;
  }
  function quickHtml(e, edit) {
    return '<div class="sic-flist" data-list>' + '<p class="sic-fhint">Just know the calories? Log them here. Protein, carbs and fat are optional.</p>' +
      '<label class="sic-ffld"><span>Name (optional)</span><input type="text" data-q-n maxlength="60" value="' + h(e.n === 'Quick add' ? '' : e.n) + '" placeholder="Quick add" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<div class="sic-fgrid"><label class="sic-ffld"><span>Calories</span><input type="number" step="any" min="0" inputmode="decimal" data-q-k value="' + h(e.k) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<label class="sic-ffld"><span>Protein (g)</span><input type="number" step="any" min="0" inputmode="decimal" data-q-p value="' + h(e.p) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<label class="sic-ffld"><span>Carbs (g)</span><input type="number" step="any" min="0" inputmode="decimal" data-q-c value="' + h(e.c) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<label class="sic-ffld"><span>Fat (g)</span><input type="number" step="any" min="0" inputmode="decimal" data-q-f value="' + h(e.f) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label></div>' +
      '<button type="button" class="sic-fbtn pri w-full mt-1" data-quick-go>' + (edit ? 'Save changes' : st.add && st.add.pick ? h(st.add.pick.addLabel || 'Add to the recipe') : 'Add to ' + h(mealsOf()[st.add ? st.add.slot : 0])) + '</button>' + '</div>';
  }

  function onAddInput(e) {
    var t = e.target;
    if (t && t.hasAttribute && t.hasAttribute('data-fq')) { st.add.q = t.value; st.add.lim = 40; paintList(); }
  }
  function onAdd(e) {
    var t = e.target.closest ? e.target.closest('[data-slot],[data-tab],[data-cat],[data-pick],[data-quick],[data-edit-food],[data-create],[data-recipe],[data-browse],[data-more],[data-done],[data-quick-go]') : null, a = st.add, id, f, q, u, n;
    if (!t || !a) return;
    if (t.hasAttribute('data-slot')) { a.slot = parseInt(t.getAttribute('data-slot'), 10); SIC.modal('sicFoodAdd', 'Add to ' + mealsOf()[a.slot]); SIC.body('sicFoodAdd').querySelectorAll('[data-slot]').forEach(function (c) { c.classList.toggle('on', c === t); }); var qb = SIC.body('sicFoodAdd').querySelector('[data-quick-go]'); if (qb) qb.textContent = 'Add to ' + mealsOf()[a.slot]; }
    else if (t.hasAttribute('data-tab')) { a.tab = t.getAttribute('data-tab'); paintPane(); }
    else if (t.hasAttribute('data-cat')) { a.cat = t.getAttribute('data-cat'); a.lim = 40; paintList(); }
    else if (t.hasAttribute('data-more')) { a.lim += 40; paintList(); }
    else if (t.hasAttribute('data-done')) { SIC.closeModal('sicFoodAdd'); st.add = null; render(); }
    else if (t.hasAttribute('data-pick')) {
      id = t.getAttribute('data-pick'); f = lookup(id); if (!f) return;
      q = t.hasAttribute('data-q') ? parseFloat(t.getAttribute('data-q')) : null; u = t.getAttribute('data-u') || '';
      openServe({ food: f, slot: a.slot, date: st.date, qty: q, unitId: u || null, pick: a.pick });
    }
    else if (t.hasAttribute('data-quick')) {
      id = t.getAttribute('data-quick'); f = lookup(id); if (!f) return;
      q = t.hasAttribute('data-q') ? parseFloat(t.getAttribute('data-q')) : null; u = t.getAttribute('data-u') || '';
      var unit = u ? F.unitById(f, u) : F.defaultUnit(f); quickAdd(f, q != null ? q : F.defaultQty(f, unit), unit.id);
    }
    else if (t.hasAttribute('data-edit-food')) { id = t.getAttribute('data-edit-food'); f = lookup(id); if (f && f.recipe && SIC.rec && SIC.rec.edit) { leaveAdd(); SIC.rec.edit(id); } else if (f) openCreate({ edit: f }); }
    else if (t.hasAttribute('data-create')) openCreate({ name: t.getAttribute('data-create') || '' });
    else if (t.hasAttribute('data-browse')) { if (a.pick && a.pick.browse) a.pick.browse(); }
    else if (t.hasAttribute('data-recipe')) { if (SIC.rec && SIC.rec.edit) { var sl = a.slot; leaveAdd(); SIC.rec.edit(null, { log: { slot: sl } }); } }
    else if (t.hasAttribute('data-quick-go')) {
      SIC.commitPad();
      var b = SIC.body('sicFoodAdd'), k = parseFloat(b.querySelector('[data-q-k]').value);
      if (!(k >= 0) || !isFinite(k) || b.querySelector('[data-q-k]').value === '') { SIC.toast('Type the calories first'); return; }
      if (a.pick) { pickDone({ n: b.querySelector('[data-q-n]').value.trim() || 'Quick item', k: k, p: b.querySelector('[data-q-p]').value, c: b.querySelector('[data-q-c]').value, f: b.querySelector('[data-q-f]').value }); a.tab = 'search'; drawAdd(); return; }
      var ent = S.add(st.date, { s: a.slot, n: b.querySelector('[data-q-n]').value.trim() || 'Quick add', k: k, p: b.querySelector('[data-q-p]').value, c: b.querySelector('[data-q-c]').value, f: b.querySelector('[data-q-f]').value });
      noteAdded(ent); a.tab = 'search'; drawAdd();
    }
  }
  function leaveAdd() { SIC.closeModal('sicFoodAdd'); st.add = null; render(); }            // the recipe editor opens above the diary, not under this window
  function noteAdded(ent) {
    var a = st.add; if (!a || !ent) return;
    a.added++; a.kcal += ent.k; paintDone();
    SIC.toast('Added ' + ent.n + ' to ' + mealsOf()[Math.min(ent.s, mealsOf().length - 1)], 'Undo', function () { S.remove(st.date, ent.i); if (st.add) { st.add.added = Math.max(0, st.add.added - 1); st.add.kcal = Math.max(0, st.add.kcal - ent.k); paintDone(); } render(); });
    render();
  }
  function entryFrom(food, qty, unitId, slot) {
    var s = F.scale(food, qty, unitId);
    return { s: slot, n: food.name, k: s.k, p: s.p, c: s.c, f: s.f, q: s.q, ul: s.ul, g: s.g, id: food.recipe ? '' : food.id, r: food.recipe ? food.id : '' };
  }
  function quickAdd(food, qty, unitId) { if (st.add.pick) { pickDone(entryFrom(food, qty, unitId, 0)); return; } noteAdded(S.add(st.date, entryFrom(food, qty, unitId, st.add.slot))); }
  // pick mode: hand the chosen ingredient to the caller (the recipe editor) and keep the window open for the next one
  function pickDone(item) {
    var a = st.add; if (!a || !a.pick) return;
    var o = {}, k; for (k in item) o[k] = item[k]; delete o.s; delete o.i;
    a.added++; a.kcal += Math.round(parseFloat(o.k) || 0); paintDone();
    try { a.pick.cb(o); } catch (e) { SIC.err(e, 'food pick'); }
    SIC.toast('Added ' + (o.n || 'ingredient'));
  }

  // ------------------------------------------------------------------ the serving editor (add a food, or change a logged one)
  function stepFor(u) { return u.base ? 10 : 0.5; }                                  // 10 g / 10 ml, otherwise half a unit (an ounce, a slice, a cup ...)
  function openServe(o) {
    var food = o.food, unit = o.unitId ? F.unitById(food, o.unitId) : F.defaultUnit(food), qty = o.qty != null ? o.qty : F.defaultQty(food, unit);
    st.serve = { food: food, unitId: unit.id, qty: qty, slot: o.slot != null ? o.slot : 0, entryId: o.entry ? o.entry.i : '', date: o.date || st.date, entry: o.entry || null, pick: o.pick || null };
    var m = SIC.modal('sicFoodServe', food.name, '', { z: 135, icon: 'fa-bowl-food' });
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.addEventListener('click', onServe); m.addEventListener('input', onServeInput);
    }
    drawServe(); SIC.openModal('sicFoodServe');
  }
  function drawServe() {
    var s = st.serve, f = s.food, us = F.unitsOf(f), meals = mealsOf(), b = SIC.body('sicFoodServe'), fav = !f.gone && !!f.id;
    SIC.modal('sicFoodServe', f.name);
    b.innerHTML = '<div class="flex items-center gap-2 mb-1"><div class="flex-1 min-w-0 text-[11px] muted">' + (f.src === 'user' ? (f.recipe ? 'Your recipe' : 'Your food') : f.dish ? 'Built-in recipe' : h((F.CATS.filter(function (c) { return c[0] === f.cat; })[0] || ['', ''])[1])) + '</div>' + (fav ? '<button type="button" class="sic-fstar' + (S.isFav(f.id) ? ' on' : '') + '" data-fav aria-label="Favourite" aria-pressed="' + S.isFav(f.id) + '"><i class="fa-solid fa-star"></i></button>' : '') + '</div>' +
      '<span class="sic-ffld"><span>Amount</span></span><div class="sic-fqty"><button type="button" data-step="-1" aria-label="Less">&minus;</button><input type="number" step="any" min="0" inputmode="decimal" id="sicFQty" value="' + q2(s.qty) + '" class="themed-input border rounded-lg outline-none" aria-label="Amount"><button type="button" data-step="1" aria-label="More">+</button></div>' +
      '<div class="sic-lchips mt-2" data-units>' + us.map(function (u) { return '<button type="button" data-unit="' + h(u.id) + '" class="' + (u.id === s.unitId ? 'on' : '') + '">' + h(u.base ? u.l : u.l + ' (' + Math.round(u.g * 10) / 10 + ' ' + (f.base === 'ml' ? 'ml' : 'g') + ')') + '</button>'; }).join('') + '</div>' +
      '<div class="sic-fres" data-res></div>' +
      (s.pick ? '' : '<div class="sic-fslots" data-sslots>' + meals.map(function (n, i) { return '<button type="button" class="sic-fchip' + (i === s.slot ? ' on' : '') + '" data-sslot="' + i + '">' + h(n) + '</button>'; }).join('') + '</div>') +
      '<div class="flex gap-2 mt-1">' + (s.pick && s.pick.edit ? (s.pick.onRemove ? '<button type="button" class="sic-fbtn dng" data-del style="flex:0 0 auto"><i class="fa-solid fa-trash"></i> Remove</button>' : '') + '<button type="button" class="sic-fbtn pri flex-1" data-go>' + h(s.pick.saveLabel || 'Save ingredient') + '</button>' : s.pick ? '<button type="button" class="sic-fbtn pri flex-1" data-go data-go-add>' + h(s.pick.addLabel || 'Add to the recipe') + '</button>' : s.entryId ? '<button type="button" class="sic-fbtn dng" data-del style="flex:0 0 auto"><i class="fa-solid fa-trash"></i> Delete</button><button type="button" class="sic-fbtn pri flex-1" data-go>Save changes</button>' : '<button type="button" class="sic-fbtn pri flex-1" data-go data-go-add>Add to ' + h(meals[s.slot]) + '</button>') + '</div>';
    updateRes();
  }
  function updateRes() {
    var s = st.serve, b = SIC.body('sicFoodServe'), r = F.scale(s.food, s.qty, s.unitId), tg = targets(), box = b.querySelector('[data-res]');
    box.innerHTML = '<div class="k"><b>' + n0(r.k) + '</b><small>kcal</small></div><div><b>' + g1(r.p) + '</b><small>Protein</small></div><div><b>' + g1(r.c) + '</b><small>Carbs</small></div><div><b>' + g1(r.f) + '</b><small>Fat</small></div>';
    var go = b.querySelector('[data-go-add]'); if (go) go.textContent = s.pick ? (s.pick.addLabel || 'Add to the recipe') : 'Add to ' + mealsOf()[s.slot];
  }
  function onServeInput(e) {
    var t = e.target;
    if (t && t.id === 'sicFQty') { var v = parseFloat(t.value); st.serve.qty = isFinite(v) && v >= 0 ? v : 0; updateRes(); }
  }
  function onServe(e) {
    var t = e.target.closest ? e.target.closest('[data-step],[data-unit],[data-sslot],[data-fav],[data-go],[data-del]') : null, s = st.serve, f, u, inp;
    if (!t || !s) return;
    f = s.food;
    if (t.hasAttribute('data-step')) {
      u = F.unitById(f, s.unitId); inp = $('sicFQty');
      s.qty = Math.max(0, Math.round((s.qty + parseInt(t.getAttribute('data-step'), 10) * stepFor(u)) * 100) / 100); inp.value = q2(s.qty); updateRes();
    } else if (t.hasAttribute('data-unit')) {
      var old = F.unitById(f, s.unitId), nu = F.unitById(f, t.getAttribute('data-unit')), grams = s.qty * old.g;
      s.unitId = nu.id; s.qty = nu.base ? Math.round(grams) : Math.round(grams / nu.g * 100) / 100;             // keep the same amount of food when the unit changes
      if (!(s.qty > 0)) s.qty = F.defaultQty(f, nu);
      $('sicFQty').value = q2(s.qty);
      SIC.body('sicFoodServe').querySelectorAll('[data-unit]').forEach(function (c) { c.classList.toggle('on', c === t); }); updateRes();
    } else if (t.hasAttribute('data-sslot')) {
      s.slot = parseInt(t.getAttribute('data-sslot'), 10);
      SIC.body('sicFoodServe').querySelectorAll('[data-sslot]').forEach(function (c) { c.classList.toggle('on', c === t); }); updateRes();
    } else if (t.hasAttribute('data-fav')) {
      var on = S.toggleFav(f.id); t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); SIC.toast(on ? 'Added to favourites' : 'Removed from favourites');
    } else if (t.hasAttribute('data-go')) {
      SIC.commitPad();
      if (!(s.qty > 0)) { SIC.toast('Type an amount first'); return; }
      var ent = entryFrom(f, s.qty, s.unitId, s.slot);
      if (s.pick) {
        SIC.closeModal('sicFoodServe');
        if (st.add && st.add.pick === s.pick) pickDone(ent);
        else if (s.pick.cb) { delete ent.s; s.pick.cb(ent); }
        return;
      }
      if (s.entryId) {
        S.update(s.date, s.entryId, ent); SIC.closeModal('sicFoodServe'); SIC.toast('Saved'); render();
      } else {
        SIC.closeModal('sicFoodServe');
        if (st.add) { noteAdded(S.add(s.date, ent)); }
        else { var made = S.add(s.date, ent); SIC.toast('Added ' + made.n, 'Undo', function () { S.remove(s.date, made.i); render(); }); render(); }
      }
    } else if (t.hasAttribute('data-del')) {
      if (s.pick) { SIC.closeModal('sicFoodServe'); if (s.pick.onRemove) s.pick.onRemove(); return; }
      var snap = s.entry ? JSON.parse(JSON.stringify(s.entry)) : null, d = s.date;
      S.remove(d, s.entryId); SIC.closeModal('sicFoodServe'); render();
      if (snap) SIC.toast('Deleted ' + snap.n, 'Undo', function () { delete snap.i; S.add(d, snap); render(); });
    }
  }

  // tapping a logged entry
  function editEntry(i) {
    var e = S.entries(st.date).filter(function (x) { return x.i === i; })[0], f, u, qty = null, uid = null;
    if (!e) return;
    if (!e.id && !e.r) { openQuickEdit(e); return; }
    var x = itemEdit(e);                                                              // the same unit you logged it in; if that unit is gone, its weight
    openServe({ food: x.food, slot: e.s, date: st.date, entry: e, qty: x.qty, unitId: x.unitId });
  }
  function openQuickEdit(e) {
    var id = 'sicFoodQuick', m = SIC.modal(id, 'Edit quick add', '', { z: 135, icon: 'fa-pen' }), b = SIC.body(id);
    b.innerHTML = quickHtml(e, true).replace('<div class="sic-flist" data-list>', '<div>') + '<button type="button" class="sic-fbtn dng w-full mt-2" data-qdel><i class="fa-solid fa-trash"></i> Delete</button>';
    m.onclick = function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-quick-go],[data-qdel]') : null;
      if (!t) return;
      SIC.commitPad();
      if (t.hasAttribute('data-qdel')) { var snap = JSON.parse(JSON.stringify(e)); S.remove(st.date, e.i); SIC.closeModal(id); render(); SIC.toast('Deleted ' + snap.n, 'Undo', function () { delete snap.i; S.add(st.date, snap); render(); }); return; }
      var k = b.querySelector('[data-q-k]').value;
      if (k === '' || !(parseFloat(k) >= 0)) { SIC.toast('Type the calories first'); return; }
      S.update(st.date, e.i, { n: b.querySelector('[data-q-n]').value.trim() || 'Quick add', k: parseFloat(k), p: b.querySelector('[data-q-p]').value, c: b.querySelector('[data-q-c]').value, f: b.querySelector('[data-q-f]').value });
      SIC.closeModal(id); render(); SIC.toast('Saved');
    };
    SIC.openModal(id);
  }

  // ------------------------------------------------------------------ create / edit your own food (from a label)
  function openCreate(o) {
    o = o || {};
    var id = 'sicFoodNew', ed = o.edit || null, m = SIC.modal(id, ed ? 'Edit food' : 'Create food', '', { z: 138, icon: 'fa-pen-to-square' }), b = SIC.body(id), sv = ed && ed.units && ed.units[0] ? ed.units[0] : null, sg = sv ? sv.g : 100, mult = sg / 100;
    function val(v) { return v === undefined || v === null ? '' : String(Math.round(v * 100) / 100); }
    b.innerHTML = '<p class="sic-fhint">Copy the numbers from the label. They are per ONE serving.</p>' +
      '<label class="sic-ffld"><span>Name</span><input type="text" data-c-n maxlength="60" value="' + h(ed ? ed.name : (o.name || '')) + '" placeholder="e.g. Protein bar" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<div class="sic-fgrid"><label class="sic-ffld"><span>One serving is called</span><input type="text" data-c-l maxlength="24" value="' + h(sv ? sv.l : 'serving') + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<label class="sic-ffld"><span>Serving size (' + (ed && ed.base === 'ml' ? 'ml' : 'g') + ')</span><input type="number" step="any" min="0" inputmode="decimal" data-c-g value="' + val(sg) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label></div>' +
      '<div class="sic-lchips mb-2" data-c-base><button type="button" data-b="g" class="' + (!ed || ed.base !== 'ml' ? 'on' : '') + '">Measured in grams</button><button type="button" data-b="ml" class="' + (ed && ed.base === 'ml' ? 'on' : '') + '">Measured in ml (a drink)</button></div>' +
      '<div class="sic-fgrid"><label class="sic-ffld"><span>Calories</span><input type="number" step="any" min="0" inputmode="decimal" data-c-k value="' + (ed ? val(ed.k * mult) : '') + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<label class="sic-ffld"><span>Protein (g)</span><input type="number" step="any" min="0" inputmode="decimal" data-c-p value="' + (ed ? val(ed.p * mult) : '') + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<label class="sic-ffld"><span>Carbs (g)</span><input type="number" step="any" min="0" inputmode="decimal" data-c-c value="' + (ed ? val(ed.c * mult) : '') + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<label class="sic-ffld"><span>Fat (g)</span><input type="number" step="any" min="0" inputmode="decimal" data-c-f value="' + (ed ? val(ed.f * mult) : '') + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label></div>' +
      '<div class="flex gap-2 mt-1">' + (ed ? '<button type="button" class="sic-fbtn dng" data-c-del style="flex:0 0 auto"><i class="fa-solid fa-trash"></i></button>' : '') + '<button type="button" class="sic-fbtn pri flex-1" data-c-save>Save food</button></div>';
    var base = ed && ed.base === 'ml' ? 'ml' : 'g';
    m.onclick = function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-b],[data-c-save],[data-c-del]') : null;
      if (!t) return;
      if (t.hasAttribute('data-b')) { base = t.getAttribute('data-b'); b.querySelectorAll('[data-b]').forEach(function (c) { c.classList.toggle('on', c === t); }); b.querySelector('[data-c-g]').parentNode.firstChild.textContent = 'Serving size (' + base + ')'; return; }
      if (t.hasAttribute('data-c-del')) {
        SIC.choose({ title: 'Delete this food?', message: 'Entries you already logged keep their numbers.', options: [{ label: 'Delete', value: 'y', kind: 'danger' }] }, function (v) { if (v === 'y') { S.removeCustom(ed.id); SIC.closeModal(id); if (st.add) paintPane(); SIC.toast('Deleted'); } });
        return;
      }
      SIC.commitPad();
      var name = b.querySelector('[data-c-n]').value.trim(), gsz = parseFloat(b.querySelector('[data-c-g]').value), k = parseFloat(b.querySelector('[data-c-k]').value), p = parseFloat(b.querySelector('[data-c-p]').value) || 0, c = parseFloat(b.querySelector('[data-c-c]').value) || 0, f = parseFloat(b.querySelector('[data-c-f]').value) || 0;
      if (!name) { SIC.toast('Give the food a name'); return; }
      if (!(gsz > 0)) { SIC.toast('Type the serving size (a number above zero)'); return; }
      if (!(k >= 0) || !isFinite(k) || b.querySelector('[data-c-k]').value === '') { SIC.toast('Type the calories'); return; }
      function save() {
        var food = F.fromServing({ name: name, servingG: gsz, servingLabel: b.querySelector('[data-c-l]').value.trim() || 'serving', base: base, k: k, p: p, c: c, f: f, cat: 'meal', id: ed ? ed.id : '' });
        if (!ed) food.id = 'u-' + S.uid();
        S.addCustom({ id: food.id, name: food.name, cat: food.cat, base: food.base, k: food.k, p: food.p, c: food.c, f: food.f, units: food.units, tags: '', src: 'user' });
        SIC.closeModal(id);
        if (st.add) { st.add.tab = 'mine'; paintPane(); var nf = lookup(food.id); if (!ed && nf) openServe({ food: nf, slot: st.add.slot, date: st.date, pick: st.add.pick }); }
        SIC.toast(ed ? 'Food saved' : 'Food created');
      }
      var calc = 4 * p + 4 * c + 9 * f;
      if (k > 0 && calc > 0 && Math.abs(calc - k) > Math.max(30, k * 0.25)) {
        SIC.choose({ title: 'These numbers do not add up', message: 'Protein, carbs and fat come to about ' + Math.round(calc) + ' calories, but you typed ' + Math.round(k) + '. Labels round and fibre counts a little differently, but check you copied them right.', options: [{ label: 'Save it anyway', value: 'y', kind: 'primary' }, { label: 'Go back and check', value: 'n' }] }, function (v) { if (v === 'y') save(); });
      } else save();
    };
    SIC.openModal(id);
  }

  // ------------------------------------------------------------------ wiring + the fifth tab
  function applyTab() {
    var on = SIC.cfg.get('foodTab') !== false, btn = $('tab-btn-food'), nav = btn && btn.closest('nav'), sec = $('tab-food');
    if (btn) btn.classList.toggle('hidden', !on);
    if (nav) nav.classList.toggle('sic-nav5', on);
    if (!on && sec && !sec.classList.contains('hidden')) { try { switchTab('log'); } catch (e) {} }
  }
  var _sw = window.switchTab;
  if (typeof _sw === 'function') window.switchTab = function (tab) {
    var r = _sw.apply(this, arguments);
    if (tab === 'food') { try { render(); } catch (e) { SIC.err(e, 'food tab'); } }
    return r;
  };
  SIC.ready(function () {
    var host = $('tab-food');
    if (host && !host.getAttribute('data-wired')) { host.setAttribute('data-wired', '1'); host.addEventListener('click', onHost); }
    applyTab();
  });

  SIC.settings.group({ id: 'food', page: 'food', title: 'Food & body', icon: 'fa-utensils', rows: [
    { key: 'foodTab', type: 'toggle', label: 'Show the Food tab', def: true, help: 'The food diary, your daily targets and your body log. Turn it off for the original four-tab look; nothing you logged is lost.', onChange: applyTab },
    { key: 'foodUnits', type: 'select', label: 'Units', def: 'imperial', options: [['imperial', 'Pounds, feet and inches'], ['metric', 'Kilograms and centimetres']], help: 'For weight, height and water.',
      onChange: function () { var w = document.querySelector('[data-water-goal]'); if (w) w.innerHTML = waterOptions(); if (!$('tab-food').classList.contains('hidden')) render(); } },
    { id: 'foodWater', type: 'html', label: 'Daily water goal', help: 'What the water bar counts towards.',
      html: function () { return '<div class="flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-xs font-bold">Daily water goal</div><div class="text-[10px] muted mt-0.5">What the water bar counts towards.</div></div><select data-water-goal aria-label="Daily water goal" class="themed-input border rounded-lg px-2 py-1.5 text-xs font-bold outline-none sic-sel">' + waterOptions() + '</select></div>'; },
      bind: function (el) { el.querySelector('select').addEventListener('change', function () { S.cfg.set({ waterGoalMl: parseInt(this.value, 10) }); if (!$('tab-food').classList.contains('hidden')) render(); }); } },
    { id: 'foodTargetsBtn', type: 'button', label: 'Daily calorie and macro targets', help: 'Work them out from your body and your goal, or type your own.', btn: 'Open' },
    { id: 'foodMealsBtn', type: 'button', label: 'Meal names', help: 'Breakfast, Lunch, Dinner and Snacks by default; up to eight.', btn: 'Edit' }
  ] });
  function closeSettings() { try { if (typeof toggleSettingsModal === 'function' && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); } catch (e) {} }
  SIC.settings.action('foodTargetsBtn', function () { closeSettings(); if (SIC.targets) SIC.targets.open(); });
  SIC.settings.action('foodMealsBtn', function () { closeSettings(); openMeals(); });

  SIC.on('food:changed', function () { if (!$('tab-food').classList.contains('hidden') && st.view === 'diary') render(); });
})();
