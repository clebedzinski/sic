/* ============================================================================================
   SIC recipes screens (v0.9.0): the "Recipes" view of the Food tab and the recipe editor.
     Recipes view   your recipes with their calories per serving; + logs a serving, tap to edit; New recipe; empty-state help
     Recipe editor  name, how many servings it makes, ingredients (picked with the same food window the diary uses, in "pick mode"),
                    live per-serving numbers, a note, Duplicate / Delete; an unsaved editor that is closed by accident can be reopened from the toast
     "Save this meal as a recipe" (the menu on any meal in the diary) opens the editor with that meal's foods as the ingredients
   v0.9.1: the Recipes view also opens the built-in recipes (sic-dishes-ui.js), and the editor takes cooking details (steps with timers, prep / cook minutes, which meal it suits, cupboard items)
   Engine: sic-recipes.js (SICREC). Storage: SIC.diary (recipes live in the same store as the diary, so they travel in the health file).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h, R = window.SICREC, F = window.SICFOODS, S = SIC.diary, FD = SIC.food;
  if (!R || !F || !S || !FD) return;
  var ID = 'sicRecipe', ed = null;

  function n0(v) { return FD.n0(v); }
  function g1(v) { return FD.g1(v); }
  function q2(v) { return String(Math.round((+v || 0) * 100) / 100); }
  function recs() { return S.recipes().map(R.clean).filter(function (r) { return r.id; }); }
  function asFood(r) { return R.asFood(r, F); }

  // a food made from a recipe, for the diary / add-food / serving windows (and the health file)
  SIC.rec = {
    asFood: asFood,
    list: recs,
    edit: function (id, o) { open(id, o); },
    fromEntries: function (entries, name) {
      var r = R.fromEntries(entries, 'My ' + String(name || 'meal').toLowerCase());
      open(null, { name: r.name, items: r.items });
    }
  };

  // ------------------------------------------------------------------ the Recipes view
  function rowSub(r) { return R.summary(r); }
  function builtInCount() { return window.SICDISHES && SIC.dishes ? window.SICDISHES.count() : 0; }
  function viewHtml() {
    var list = recs(), nb = builtInCount();
    return (nb ? '<section class="sic-fcard sic-dbrowse"><div class="sic-rhead"><div style="flex:1 1 auto;min-width:0"><h3 class="sic-fh3" style="margin:0">Built-in recipes</h3><p class="sic-fhint" style="margin:3px 0 0">' + nb + ' simple recipes with steps, timers and a shopping list. Cook one, plan it, or save a copy and change it.</p></div>' +
      '<button type="button" class="sic-fbtn pri" data-rc="browse"><i class="fa-solid fa-utensils"></i> Browse</button></div></section>' : '') +
      '<section class="sic-fcard"' + (nb ? ' style="margin-top:10px"' : '') + '><div class="sic-rhead"><h3 class="sic-fh3" style="flex:1 1 auto;margin:0">My recipes</h3><button type="button" class="sic-fbtn' + (nb ? '' : ' pri') + '" data-rc="new"><i class="fa-solid fa-plus"></i> New recipe</button></div>' +
      '<p class="sic-fhint" style="margin-top:8px">Build a recipe once, then log a serving in one tap. You can also turn any meal in your diary into a recipe: tap the <i class="fa-solid fa-ellipsis"></i> button on the meal.</p>' +
      (list.length ? '<div class="sic-flist" style="overflow:visible;padding:0">' + list.map(function (r) {
        return '<div class="sic-frow" data-rid="' + h(r.id) + '"><button type="button" class="main" data-rc="edit" data-id="' + h(r.id) + '"><span class="nm">' + h(r.name) + '</span><span class="sb">' + h(rowSub(r)) + '</span></button>' +
          (SIC.dishes ? '<button type="button" class="ed" data-rc="card" data-id="' + h(r.id) + '" aria-label="Open ' + h(r.name) + ' to cook, plan or print"><i class="fa-solid fa-book-open"></i></button>' : '') +
          '<button type="button" class="pl" data-rc="log" data-id="' + h(r.id) + '" aria-label="Log a serving of ' + h(r.name) + '"><i class="fa-solid fa-plus"></i></button></div>';
      }).join('') + '</div>' : '<div class="sic-lnone"><b>No recipes yet</b><span>Your own recipes live here. Pick the foods, say how many servings it makes, and SIC works out the calories and macros for one serving.</span><button type="button" data-rc="new">Create a recipe</button></div>') + '</section>';
  }
  function wireView(root) {
    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-rc]') : null, a, id, r;
      if (!t) return;
      a = t.getAttribute('data-rc'); id = t.getAttribute('data-id');
      if (a === 'new') open(null);
      else if (a === 'edit') open(id);
      else if (a === 'browse') { if (SIC.dishes) SIC.dishes.browse({}); }
      else if (a === 'card') { if (SIC.dishes) SIC.dishes.card(id); }
      else if (a === 'log') {
        r = recs().filter(function (x) { return x.id === id; })[0]; if (!r) return;
        FD.openServe({ food: asFood(r), slot: FD.defaultSlot(), date: FD.state().date });
      }
    });
  }
  FD.view({ id: 'recipes', label: 'Recipes', icon: 'fa-kitchen-set', html: viewHtml, wire: wireView });

  // ------------------------------------------------------------------ the editor
  function open(id, o) {
    o = o || {};
    var src = null, c;
    if (id) { src = recs().filter(function (r) { return r.id === id; })[0]; if (!src) { SIC.toast('That recipe is gone'); return; } }
    c = src || R.clean({ name: o.name || '', servings: o.servings || 1, items: o.items || [], steps: o.steps, mins: o.mins, slot: o.slot, staples: o.staples });
    ed = { id: src ? src.id : '', name: src ? src.name : (o.name || ''), servings: c.servings, items: c.items.slice(), note: src ? src.note : '', dirty: !!(o.items && o.items.length), saved: false, log: o.log || null,
      steps: (c.steps || []).map(function (x) { var y = { t: x.t }; if (x.s) y.s = x.s; return y; }), mins: c.mins ? c.mins.slice() : null, slot: c.slot || '', staples: (c.staples || []).slice(), more: false };
    ed.more = !!(ed.steps.length || ed.mins || ed.slot || ed.staples.length);
    var m = SIC.modal(ID, ed.id ? 'Edit recipe' : 'New recipe', '', { z: 125, icon: 'fa-kitchen-set' });
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.addEventListener('click', onClick);
      m.addEventListener('input', onInput);
    }
    draw(); SIC.openModal(ID);
  }
  // an editor closed by a stray tap or the Back button is not lost
  SIC.on('modal:close', function (id) {
    if (id !== ID || !ed || !ed.dirty || ed.saved || !(ed.items.length || String(ed.name).trim())) return;
    var keep = ed;
    SIC.toast('Recipe not saved', 'Reopen', function () { ed = keep; SIC.modal(ID, ed.id ? 'Edit recipe' : 'New recipe'); draw(); SIC.openModal(ID); });
  });

  function grab() {
    var b = SIC.body(ID), x;
    if (!b || !ed) return;
    x = b.querySelector('[data-r-n]'); if (x) ed.name = x.value;
    x = b.querySelector('[data-r-s]'); if (x) { var s = parseFloat(x.value); ed.servings = isFinite(s) && s > 0 ? s : ed.servings; }
    x = b.querySelector('[data-r-note]'); if (x) ed.note = x.value;
    x = b.querySelector('[data-r-prep]'); if (x) { var y = b.querySelector('[data-r-cook]'); ed.mins = R.minsOf([x.value, y ? y.value : 0]); }
    x = b.querySelector('[data-r-stap]'); if (x) ed.staples = R.staplesOf(String(x.value).split(','));
  }
  function current() { return R.clean({ id: ed.id, name: ed.name, servings: ed.servings, items: ed.items, note: ed.note, steps: ed.steps, mins: ed.mins, slot: ed.slot, staples: ed.staples }); }

  function itemSub(it) {
    var parts = [];
    if (it.q && it.ul) parts.push(q2(it.q) + ' ' + it.ul + (it.g > 0 && !/^(g|ml)$/i.test(it.ul) ? ' (' + Math.round(it.g) + ' g)' : ''));
    parts.push('P ' + g1(it.p) + ' · C ' + g1(it.c) + ' · F ' + g1(it.f));
    return parts.join(' · ');
  }
  function draw() {
    var b = SIC.body(ID), full = ed.items.length >= R.MAX_ITEMS;
    if (!b || !ed) return;
    b.innerHTML = '<label class="sic-ffld"><span>Name</span><input type="text" data-r-n maxlength="60" value="' + h(ed.name) + '" placeholder="e.g. Chicken and rice" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none" aria-label="Recipe name"></label>' +
      '<span class="sic-ffld"><span>This makes (servings)</span></span><div class="sic-fqty"><button type="button" data-r-step="-1" aria-label="One serving fewer">&minus;</button><input type="number" step="any" min="0.25" max="99" inputmode="decimal" data-r-s value="' + q2(ed.servings) + '" class="themed-input border rounded-lg outline-none" aria-label="Servings the recipe makes"><button type="button" data-r-step="1" aria-label="One serving more">+</button></div>' +
      '<div class="sic-fh3" style="margin:12px 0 2px">Ingredients <span class="muted" style="font-weight:700;text-transform:none;letter-spacing:0">(' + ed.items.length + ')</span></div>' +
      '<div data-r-items>' + (ed.items.length ? ed.items.map(function (it, i) {
        return '<button type="button" class="sic-ring" data-r-item="' + i + '"><span class="tx"><span class="nm">' + h(it.n) + '</span><span class="sb">' + h(itemSub(it)) + '</span></span><span class="kc">' + n0(it.k) + '</span></button>';
      }).join('') : '<div class="sic-fnone">No ingredients yet. Add the foods in the recipe, with the amounts you use for the WHOLE pot.</div>') + '</div>' +
      '<button type="button" class="sic-fbtn w-full mt-2" data-r-add' + (full ? ' disabled' : '') + '><i class="fa-solid fa-plus"></i> ' + (full ? 'Ingredient limit reached' : 'Add an ingredient') + '</button>' +
      '<div class="sic-fres" data-r-res></div><div class="sic-rtot" data-r-tot></div>' + moreHtml() +
      '<label class="sic-ffld"><span>Note (optional)</span><input type="text" data-r-note maxlength="400" value="' + h(ed.note) + '" placeholder="e.g. keeps 3 days in the fridge" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none" aria-label="Recipe note"></label>' +
      '<div class="flex gap-2 mt-1">' + (ed.id ? '<button type="button" class="sic-fbtn dng" data-r-del style="flex:0 0 auto" aria-label="Delete this recipe"><i class="fa-solid fa-trash"></i></button><button type="button" class="sic-fbtn" data-r-dup style="flex:0 0 auto">Duplicate</button>' : '') + '<button type="button" class="sic-fbtn pri flex-1" data-r-save>Save recipe</button></div>';
    panel();
  }
  // the cooking details: which meal it suits, prep / cook minutes, the steps (each can carry a timer) and the cupboard items
  var SLOT_NAMES = [['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner'], ['s', 'Snack']];
  function chk(on) { return '<i class="' + (on ? 'fa-solid fa-square-check' : 'fa-regular fa-square') + '"></i> '; }
  function timerText(sec) { return SIC.dishes && SIC.dishes.timerText ? SIC.dishes.timerText(sec) : Math.round(sec / 60) + ' min'; }
  function moreHtml() {
    var n = ed.steps.length, bits = [], o;
    if (n) bits.push(n + (n === 1 ? ' step' : ' steps'));
    if (ed.mins) bits.push((ed.mins[0] + ed.mins[1]) + ' min');
    o = '<button type="button" class="sic-rmore" data-r-more aria-expanded="' + ed.more + '"><span><b>Cooking details</b> <small>(optional' + (bits.length ? ' · ' + bits.join(' · ') : '') + ')</small></span><i class="fa-solid fa-chevron-' + (ed.more ? 'up' : 'down') + '"></i></button>';
    if (!ed.more) return o;
    o += '<div class="sic-rbox"><span class="sic-ffld"><span>Good for</span></span><div class="sic-fslots" style="flex-wrap:wrap">' + SLOT_NAMES.map(function (x) {
      var on = ed.slot.indexOf(x[0]) >= 0; return '<button type="button" class="sic-fchip' + (on ? ' on' : '') + '" data-r-slot="' + x[0] + '" aria-pressed="' + on + '">' + chk(on) + x[1] + '</button>';
    }).join('') + '</div>' +
      '<div class="sic-fgrid"><label class="sic-ffld"><span>Prep (minutes)</span><input type="number" step="1" min="0" max="600" inputmode="numeric" data-r-prep value="' + (ed.mins && ed.mins[0] ? ed.mins[0] : '') + '" placeholder="0" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none text-center" aria-label="Prep minutes"></label>' +
      '<label class="sic-ffld"><span>Cook (minutes)</span><input type="number" step="1" min="0" max="600" inputmode="numeric" data-r-cook value="' + (ed.mins && ed.mins[1] ? ed.mins[1] : '') + '" placeholder="0" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none text-center" aria-label="Cook minutes"></label></div>' +
      '<div class="sic-fh3" style="margin:6px 0 2px">Steps <span class="muted" style="font-weight:700;text-transform:none;letter-spacing:0">(' + n + ')</span></div><div data-r-steps>' + (n ? ed.steps.map(function (st, i) {
        return '<div class="sic-rstep"><button type="button" class="tx" data-r-stepedit="' + i + '" aria-label="Edit step ' + (i + 1) + '"><b>' + (i + 1) + '</b><span class="t">' + h(st.t) + '</span>' + (st.s ? '<span class="sic-dtimer"><i class="fa-regular fa-clock"></i> ' + timerText(st.s) + '</span>' : '') + '</button>' +
          '<button type="button" class="mv" data-r-stepmv="' + i + '" data-d="-1" aria-label="Move step ' + (i + 1) + ' up"' + (i === 0 ? ' disabled' : '') + '><i class="fa-solid fa-chevron-up"></i></button>' +
          '<button type="button" class="mv" data-r-stepmv="' + i + '" data-d="1" aria-label="Move step ' + (i + 1) + ' down"' + (i === n - 1 ? ' disabled' : '') + '><i class="fa-solid fa-chevron-down"></i></button></div>';
      }).join('') : '<div class="sic-fnone">No steps yet. Add them and SIC can read them out one at a time in cook mode, with a countdown where a step needs one.</div>') + '</div>' +
      '<button type="button" class="sic-fbtn w-full mt-2" data-r-addstep' + (n >= R.MAX_STEPS ? ' disabled' : '') + '><i class="fa-solid fa-plus"></i> ' + (n >= R.MAX_STEPS ? 'Step limit reached' : 'Add a step') + '</button>' +
      '<label class="sic-ffld" style="margin-top:10px"><span>From the cupboard (left off the shopping list)</span><input type="text" data-r-stap maxlength="300" value="' + h(ed.staples.join(', ')) + '" placeholder="e.g. salt, pepper, olive oil" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none" aria-label="Cupboard items, separated by commas"></label></div>';
    return o;
  }
  function panel() {
    var b = SIC.body(ID), r, per, t, res, tot;
    if (!b || !ed) return;
    r = current(); per = R.perServing(r); t = R.totals(r);
    res = b.querySelector('[data-r-res]'); tot = b.querySelector('[data-r-tot]');
    if (res) res.innerHTML = '<div class="k"><b>' + n0(per.k) + '</b><small>kcal / serving</small></div><div><b>' + g1(per.p) + '</b><small>Protein</small></div><div><b>' + g1(per.c) + '</b><small>Carbs</small></div><div><b>' + g1(per.f) + '</b><small>Fat</small></div>';
    if (tot) tot.textContent = 'Whole recipe: ' + n0(t.k) + ' kcal · P ' + g1(t.p) + ' · C ' + g1(t.c) + ' · F ' + g1(t.f) + (t.g > 0 && t.unknownG === 0 ? ' · ' + Math.round(t.g) + ' g' : '');
  }

  function onInput(e) {
    var t = e.target;
    if (!t || !ed || !t.hasAttribute) return;
    if (t.hasAttribute('data-r-s')) { var s = parseFloat(t.value); if (isFinite(s) && s > 0) { ed.servings = s; ed.dirty = true; panel(); } }
    else if (t.hasAttribute('data-r-n') || t.hasAttribute('data-r-note') || t.hasAttribute('data-r-prep') || t.hasAttribute('data-r-cook') || t.hasAttribute('data-r-stap')) ed.dirty = true;
  }
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-r-step],[data-r-item],[data-r-add],[data-r-save],[data-r-del],[data-r-dup],[data-r-more],[data-r-slot],[data-r-addstep],[data-r-stepedit],[data-r-stepmv]') : null, inp, s, i;
    if (!t || !ed) return;
    if (t.hasAttribute('data-r-step')) {
      inp = SIC.body(ID).querySelector('[data-r-s]'); s = parseFloat(inp.value); if (!isFinite(s) || s <= 0) s = ed.servings;
      var dir = parseInt(t.getAttribute('data-r-step'), 10), nx = Math.round((s + dir) * 100) / 100;
      if (dir < 0 && s >= 1) nx = Math.max(1, nx);                                      // stepping down stops at one serving (type a fraction if you need one)
      s = Math.min(R.MAX_SERVINGS, Math.max(R.MIN_SERVINGS, nx));
      ed.servings = s; inp.value = q2(s); ed.dirty = true; panel();
    } else if (t.hasAttribute('data-r-add')) {
      grab();
      FD.pick(function (item) {
        if (!ed || ed.items.length >= R.MAX_ITEMS) { SIC.toast('A recipe holds up to ' + R.MAX_ITEMS + ' ingredients'); return; }
        grab(); ed.items.push(R.item(item)); ed.dirty = true; draw();
      }, { title: 'Add an ingredient' });
    } else if (t.hasAttribute('data-r-item')) {
      grab(); i = parseInt(t.getAttribute('data-r-item'), 10);
      var it = ed.items[i]; if (!it) return;
      FD.editItem(it, function (ni) { grab(); ed.items[i] = R.item(ni); ed.dirty = true; draw(); }, function () { grab(); ed.items.splice(i, 1); ed.dirty = true; draw(); });
    } else if (t.hasAttribute('data-r-more')) { SIC.commitPad(); grab(); ed.more = !ed.more; draw(); }
    else if (t.hasAttribute('data-r-slot')) {
      SIC.commitPad(); grab(); var ch = t.getAttribute('data-r-slot');
      ed.slot = R.slotOf(ed.slot.indexOf(ch) >= 0 ? ed.slot.replace(ch, '') : ed.slot + ch); ed.dirty = true; draw();
    }
    else if (t.hasAttribute('data-r-addstep')) { SIC.commitPad(); grab(); editStep(-1); }
    else if (t.hasAttribute('data-r-stepedit')) { SIC.commitPad(); grab(); editStep(parseInt(t.getAttribute('data-r-stepedit'), 10)); }
    else if (t.hasAttribute('data-r-stepmv')) {
      SIC.commitPad(); grab(); i = parseInt(t.getAttribute('data-r-stepmv'), 10); var j = i + parseInt(t.getAttribute('data-d'), 10), tmp;
      if (j >= 0 && j < ed.steps.length) { tmp = ed.steps[i]; ed.steps[i] = ed.steps[j]; ed.steps[j] = tmp; ed.dirty = true; draw(); }
    }
    else if (t.hasAttribute('data-r-save')) save();
    else if (t.hasAttribute('data-r-del')) del();
    else if (t.hasAttribute('data-r-dup')) {
      SIC.commitPad(); grab();
      var c = current(); ed.saved = true;
      SIC.closeModal(ID);
      open(null, { name: (c.name + ' (copy)').slice(0, 60), servings: c.servings, items: c.items, steps: c.steps, mins: c.mins, slot: c.slot, staples: c.staples });
      SIC.toast('Copy opened - save it to keep it');
    }
  }

  // ------------------------------------------------------------------ one step: what to do, and an optional timer
  var SID = 'sicRecipeStep', se = null;
  function editStep(i) {
    var cur = i >= 0 ? ed.steps[i] : null;
    if (i >= 0 && !cur) return;
    if (i < 0 && ed.steps.length >= R.MAX_STEPS) { SIC.toast('A recipe holds up to ' + R.MAX_STEPS + ' steps'); return; }
    se = { i: i, t: cur ? cur.t : '', s: cur && cur.s ? cur.s : 0 };
    var m = SIC.modal(SID, cur ? 'Step ' + (i + 1) : 'New step', '', { z: 128, icon: 'fa-list-ol' });
    if (!m.getAttribute('data-wired')) { m.setAttribute('data-wired', '1'); m.addEventListener('click', onStep); }
    drawStep(); SIC.openModal(SID);
  }
  function drawStep() {
    var b = SIC.body(SID), mn = Math.floor(se.s / 60), sc = se.s % 60;
    if (!b) return;
    b.innerHTML = '<label class="sic-ffld"><span>What to do</span><textarea data-st-t maxlength="400" rows="4" placeholder="e.g. Cook the chicken until it is no longer pink in the middle." class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none w-full" aria-label="What to do in this step">' + h(se.t) + '</textarea></label>' +
      '<span class="sic-ffld"><span>Timer (optional)</span></span><div class="sic-fgrid"><label class="sic-ffld"><span>Minutes</span><input type="number" step="1" min="0" max="240" inputmode="numeric" data-st-m value="' + (mn || '') + '" placeholder="0" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none text-center" aria-label="Timer minutes"></label>' +
      '<label class="sic-ffld"><span>Seconds</span><input type="number" step="1" min="0" max="59" inputmode="numeric" data-st-s value="' + (sc || '') + '" placeholder="0" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none text-center" aria-label="Timer seconds"></label></div>' +
      '<p class="sic-fhint">Cook mode starts a countdown for a step that has a timer. Leave both empty for no timer.</p>' +
      '<div class="flex gap-2 mt-1">' + (se.i >= 0 ? '<button type="button" class="sic-fbtn dng" data-st-del style="flex:0 0 auto" aria-label="Delete this step"><i class="fa-solid fa-trash"></i></button>' : '') + '<button type="button" class="sic-fbtn pri flex-1" data-st-save>Save step</button></div>';
  }
  function onStep(e) {
    var t = e.target.closest ? e.target.closest('[data-st-save],[data-st-del]') : null, b = SIC.body(SID), text, mn, sc, sec, step;
    if (!t || !se || !ed) return;
    SIC.commitPad();
    if (t.hasAttribute('data-st-del')) {
      if (se.i >= 0) ed.steps.splice(se.i, 1);
      ed.dirty = true; SIC.closeModal(SID); draw(); return;
    }
    text = String(b.querySelector('[data-st-t]').value || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!text) { SIC.toast('Write what to do in this step'); return; }
    mn = parseInt(b.querySelector('[data-st-m]').value, 10); sc = parseInt(b.querySelector('[data-st-s]').value, 10);
    sec = (isFinite(mn) && mn > 0 ? mn : 0) * 60 + (isFinite(sc) && sc > 0 ? sc : 0);
    if (sec > R.MAX_TIMER) { SIC.toast('A timer can run up to ' + (R.MAX_TIMER / 3600) + ' hours'); return; }
    step = { t: text }; if (sec >= 1) step.s = sec;
    if (se.i >= 0) ed.steps[se.i] = step; else ed.steps.push(step);
    ed.dirty = true; SIC.closeModal(SID); draw();
  }

  function save() {
    SIC.commitPad(); grab();
    var probs = R.problems({ name: ed.name, items: ed.items, servings: ed.servings }), rec, made, log = ed.log;
    if (probs.length) { SIC.toast(probs[0]); return; }
    rec = R.clean({ id: ed.id, name: ed.name, servings: ed.servings, items: ed.items, note: ed.note, steps: ed.steps, mins: ed.mins, slot: ed.slot, staples: ed.staples, t: Date.now() });
    made = S.addRecipe(rec);
    ed.saved = true; ed.dirty = false; ed.id = made.id;
    SIC.closeModal(ID);
    FD.render();
    if (log) SIC.toast('Recipe saved', 'Log a serving', function () { FD.openServe({ food: asFood(made), slot: log.slot != null ? log.slot : FD.defaultSlot(), date: FD.state().date }); });
    else SIC.toast('Recipe saved');
    SIC.emit('food:recipes');
  }
  function del() {
    var snap = current(), id = ed.id;
    SIC.choose({ title: 'Delete "' + snap.name + '"?', message: 'Meals you already logged with it keep their numbers.', options: [{ label: 'Delete recipe', value: 'y', kind: 'danger' }] }, function (v) {
      if (v !== 'y') return;
      S.removeRecipe(id); ed.saved = true; SIC.closeModal(ID); FD.render();
      SIC.toast('Recipe deleted', 'Undo', function () { snap.id = id; S.addRecipe(snap); FD.render(); });
    });
  }
})();
