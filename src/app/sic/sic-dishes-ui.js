/* ============================================================================================
   SIC recipes you can browse and cook (v0.9.1): the built-in recipes (web/sic-dishes.js) and your own, side by side
     SIC.dishes.browse(o)   a window with search, meal chips (Breakfast / Lunch / Dinner / Snack), diet chips and "under 20 minutes"
     SIC.dishes.card(x, o)  one recipe: servings stepper, ingredients scaled to it, the steps, then Start cooking / Add to plan / Log / Shopping list / Print / Save to My recipes
   x = a recipe id ('sic:<dish>' or one of yours) or a recipe object.  o = { servings, pick: { label, add(rec, servings) } }  (pick: the card's main button hands the recipe back, used by the plan)
   Nothing here copies a cookbook: the built-in recipes are SIC's own, written for it.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, F = window.SICFOODS, R = window.SICREC, D = window.SICDISHES, P = window.SICPLAN, S = SIC && SIC.diary, FD = SIC && SIC.food;
  if (!SIC || !F || !R || !D || !P || !S || !FD) return;
  var h = SIC.h, BID = 'sicDishBrowse', CID = 'sicDishCard';
  var bs = null, cs = null;

  function n0(v) { return FD.n0(v); }
  function g1(v) { return FD.g1(v); }
  function q2(v) { return String(Math.round((+v || 0) * 100) / 100); }
  function imperial() { return FD.imperial(); }
  function dietNow() { return SIC.plan && SIC.plan.diet ? SIC.plan.diet() : {}; }
  function minsText(m) { var t = (m && m[0] || 0) + (m && m[1] || 0); return t ? t + ' min' : ''; }
  function timerText(sec) {
    sec = Math.round(sec);
    if (sec < 60) return sec + ' sec';
    var m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) { var hr = Math.floor(m / 60); m = m % 60; return hr + ' hr' + (m ? ' ' + m + ' min' : ''); }
    return m + ' min' + (s ? ' ' + s + ' sec' : '');
  }

  // a recipe id or object -> { r: id, rec, builtIn, diet }
  function norm(x) {
    var rec, id, built;
    if (!x) return null;
    if (typeof x === 'string') { id = x; rec = P.recipeById(x, S.recipes()); }
    else { rec = x.items ? x : null; id = x.r || (x.src === 'sic' ? 'sic:' + x.id : x.id); }
    if (!rec) return null;
    built = P.isRecipeId(id) || rec.src === 'sic';
    if (built && String(id).indexOf('sic:') !== 0) id = 'sic:' + rec.id;
    return { r: id, rec: rec, builtIn: built, diet: built ? rec.diet : D.flagsOfItems(rec.items) };
  }
  function everyRecipe() {
    var out = [];
    S.recipes().map(R.clean).forEach(function (r) { if (r.id) out.push(norm(r)); });
    out.sort(function (a, b) { return a.rec.name.toLowerCase() < b.rec.name.toLowerCase() ? -1 : 1; });
    D.all().slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }).forEach(function (d) { out.push(norm('sic:' + d.id)); });
    return out;
  }
  function dietLine(n) {
    var o = [];
    D.DIETS.forEach(function (d) { if (n.diet && n.diet[d[0]]) o.push(d[1]); });
    return o;
  }
  function subLine(n) {
    var ps = R.perServing(n.rec), t = n.rec.mins ? minsText(n.rec.mins) : '';
    return n0(ps.k) + ' kcal · P ' + g1(ps.p) + ' · C ' + g1(ps.c) + ' · F ' + g1(ps.f) + (t ? ' · ' + t : '');
  }
  function chk(on) { return '<i class="' + (on ? 'fa-solid fa-square-check' : 'fa-regular fa-square') + '"></i> '; }

  // ------------------------------------------------------------------ the browser
  function browse(o) {
    o = o || {};
    bs = { q: '', slot: o.slot || '', diet: {}, quick: false, o: o };
    var d = dietNow(), k;
    for (k in d) if (d[k]) bs.diet[k] = true;
    var m = SIC.modal(BID, o.title || 'Recipes', '', { z: 132, icon: 'fa-utensils' });
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.addEventListener('click', onBrowse);
      m.addEventListener('input', function (e) { var t = e.target; if (bs && t && t.hasAttribute && t.hasAttribute('data-dq')) { bs.q = t.value; paintList(); } });
    }
    SIC.modal(BID, o.title || 'Recipes');
    drawBrowse(); SIC.openModal(BID);
  }
  SIC.on('modal:close', function (id) { if (id === BID) bs = null; if (id === CID) cs = null; if (id === 'sicCook' && cs) drawCard(); });
  function drawBrowse() {
    var b = SIC.body(BID), slots = [['', 'All']].concat(D.SLOTS.map(function (s) { return [s[0], s[1] === 'Snack' ? 'Snacks' : s[1]]; }));
    if (!b || !bs) return;
    b.innerHTML = '<input type="search" data-dq placeholder="Search: chicken, oats, curry..." autocomplete="off" autocapitalize="off" value="' + h(bs.q) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none w-full" aria-label="Search recipes">' +
      '<div class="sic-fslots" style="padding-top:8px" data-bslots>' + slots.map(function (s) { return '<button type="button" class="sic-fchip' + (bs.slot === s[0] ? ' on' : '') + '" data-bslot="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
      '<div class="sic-fslots" data-bdiets>' + D.DIETS.map(function (d) { return '<button type="button" class="sic-fchip' + (bs.diet[d[0]] ? ' on' : '') + '" data-bdiet="' + d[0] + '" aria-pressed="' + !!bs.diet[d[0]] + '">' + chk(bs.diet[d[0]]) + d[1] + '</button>'; }).join('') +
      '<button type="button" class="sic-fchip' + (bs.quick ? ' on' : '') + '" data-bquick aria-pressed="' + bs.quick + '">' + chk(bs.quick) + '20 min or less</button></div>' +
      '<div class="sic-fhint" data-bcount style="margin:0 0 4px"></div><div class="sic-flist" data-blist></div>';
    paintList();
  }
  function matching() {
    var q = F.tokens(bs.q || '');
    return everyRecipe().filter(function (n) {
      var rec = n.rec, hay, i;
      if (bs.slot && !(rec.slot && rec.slot.indexOf(bs.slot) >= 0)) return false;
      if (!D.fits(n.diet, bs.diet)) return false;
      if (bs.quick && !(rec.mins && rec.mins[0] + rec.mins[1] <= 20)) return false;
      hay = F.tokens(rec.name + ' ' + (rec.tags || '') + ' ' + rec.items.map(function (it) { return it.n; }).join(' ')).join(' ');
      for (i = 0; i < q.length; i++) if (hay.indexOf(q[i]) < 0) return false;
      return true;
    });
  }
  function paintList() {
    var b = SIC.body(BID), box = b && b.querySelector('[data-blist]'), cnt = b && b.querySelector('[data-bcount]'), list;
    if (!box || !bs) return;
    list = matching();
    if (cnt) cnt.textContent = list.length + (list.length === 1 ? ' recipe' : ' recipes');
    box.innerHTML = list.length ? list.map(function (n) {
      return '<div class="sic-frow"><button type="button" class="main" data-dopen="' + h(n.r) + '"><span class="nm">' + h(n.rec.name) + (n.builtIn ? '' : ' <span class="sic-ytag">Yours</span>') + '</span><span class="sb">' + h(subLine(n)) + '</span></button>' +
        '<button type="button" class="ed" data-dopen="' + h(n.r) + '" aria-label="Open ' + h(n.rec.name) + '"><i class="fa-solid fa-chevron-right"></i></button></div>';
    }).join('') : '<div class="sic-lnone"><b>No recipes match</b><span>Try fewer filters, or a shorter word.</span></div>';
  }
  function onBrowse(e) {
    var t = e.target.closest ? e.target.closest('[data-bslot],[data-bdiet],[data-bquick],[data-dopen]') : null;
    if (!t || !bs) return;
    if (t.hasAttribute('data-bslot')) { bs.slot = t.getAttribute('data-bslot'); drawBrowse(); }
    else if (t.hasAttribute('data-bdiet')) { var k = t.getAttribute('data-bdiet'); bs.diet[k] = !bs.diet[k]; drawBrowse(); }
    else if (t.hasAttribute('data-bquick')) { bs.quick = !bs.quick; drawBrowse(); }
    else if (t.hasAttribute('data-dopen')) card(t.getAttribute('data-dopen'), { pick: bs.o.pick || null });
  }

  // ------------------------------------------------------------------ one recipe
  function card(x, o) {
    o = o || {};
    var n = norm(x);
    if (!n) { SIC.toast('That recipe is gone'); return; }
    cs = { n: n, servings: o.servings > 0 ? o.servings : (o.pick ? 1 : n.rec.servings), o: o };
    var m = SIC.modal(CID, n.rec.name, '', { z: 134, icon: 'fa-utensils' });
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.addEventListener('click', onCard);
      m.addEventListener('input', function (e) { var t = e.target; if (cs && t && t.hasAttribute && t.hasAttribute('data-cs')) { var v = parseFloat(t.value); if (isFinite(v) && v > 0) { cs.servings = Math.min(R.MAX_SERVINGS, v); paintScale(); } } });
    }
    SIC.modal(CID, n.rec.name);
    drawCard(); SIC.openModal(CID);
  }
  function ingText(it, scale) {
    var food = it.id ? FD.lookup(it.id) : null, g = (it.g || 0) * scale;
    if (food && g > 0) return P.amountText(food, g, imperial());
    if (g > 0) return (g >= 1000 ? Math.round(g) : Math.round(g * 10) / 10) + ' g';
    if (it.q > 0 && it.ul) return q2(it.q * scale) + ' ' + it.ul;
    return '';
  }
  function drawCard() {
    var b = SIC.body(CID), n = cs && cs.n, rec, ps, steps, flags, hasSteps, pick = cs && cs.o.pick, o;
    if (!b || !n) return;
    rec = n.rec; ps = R.perServing(rec); steps = rec.steps || []; hasSteps = steps.length > 0; flags = dietLine(n);
    o = '<div class="sic-dmeta">' + (rec.mins && minsText(rec.mins) ? '<span><i class="fa-regular fa-clock"></i> ' + minsText(rec.mins) + (rec.mins[0] && rec.mins[1] ? ' (' + rec.mins[0] + ' prep, ' + rec.mins[1] + ' cook)' : '') + '</span>' : '') +
      '<span><i class="fa-solid fa-utensils"></i> makes ' + q2(rec.servings) + (rec.servings === 1 ? ' serving' : ' servings') + '</span>' + (n.builtIn ? '' : '<span class="sic-ytag">Yours</span>') + '</div>';
    o += '<div class="sic-fres" style="margin:8px 0"><div class="k"><b>' + n0(ps.k) + '</b><small>kcal / serving</small></div><div><b>' + g1(ps.p) + '</b><small>Protein</small></div><div><b>' + g1(ps.c) + '</b><small>Carbs</small></div><div><b>' + g1(ps.f) + '</b><small>Fat</small></div></div>';
    if (flags.length) o += '<div class="sic-dtags">' + flags.map(function (f) { return '<span>' + h(f) + '</span>'; }).join('') + '<span class="sic-dnote">from the foods used; check labels</span></div>';
    o += '<span class="sic-ffld" style="margin-top:10px"><span>' + (pick ? 'Servings for this meal' : 'I am making (servings)') + '</span></span><div class="sic-fqty"><button type="button" data-cs-step="-1" aria-label="Fewer servings">&minus;</button><input type="number" step="any" min="0.25" max="99" inputmode="decimal" data-cs value="' + q2(cs.servings) + '" class="themed-input border rounded-lg outline-none" aria-label="Servings to make"><button type="button" data-cs-step="1" aria-label="More servings">+</button></div>';
    o += '<div class="sic-fh3" style="margin:14px 0 4px">Ingredients</div><ul class="sic-ding" data-cing></ul>';
    if (rec.staples && rec.staples.length) o += '<p class="sic-fhint" style="margin:6px 0 0">Also from the cupboard: ' + h(rec.staples.join(', ')) + '.</p>';
    o += '<div class="sic-fh3" style="margin:14px 0 4px">Steps</div>';
    o += hasSteps ? '<ol class="sic-dsteps">' + steps.map(function (s) { return '<li>' + h(s.t) + (s.s ? ' <span class="sic-dtimer"><i class="fa-regular fa-clock"></i> ' + timerText(s.s) + '</span>' : '') + '</li>'; }).join('') + '</ol>' :
      '<p class="sic-fhint">No steps written for this one yet.' + (n.builtIn ? '' : ' Open it with Edit to add them.') + '</p>';
    if (rec.note) o += '<p class="sic-fhint" style="margin:8px 0 0">' + h(rec.note) + '</p>';
    o += '<div class="sic-dact">';
    if (pick) o += '<button type="button" class="sic-fbtn pri" style="grid-column:1/-1" data-cact="pick">' + h(pick.label || 'Add to the plan') + '</button>';
    if (hasSteps) o += '<button type="button" class="sic-fbtn' + (pick ? '' : ' pri') + '" style="grid-column:1/-1" data-cact="cook"><i class="fa-solid fa-play"></i> ' + (SIC.cook && SIC.cook.active && SIC.cook.active(n.r) ? 'Resume cooking' : 'Start cooking') + '</button>';
    if (!pick) o += '<button type="button" class="sic-fbtn" data-cact="plan"><i class="fa-regular fa-calendar-plus"></i> Add to plan</button>';
    o += '<button type="button" class="sic-fbtn" data-cact="log"><i class="fa-solid fa-plus"></i> Log it</button>' +
      '<button type="button" class="sic-fbtn" data-cact="shop"><i class="fa-solid fa-basket-shopping"></i> Shopping list</button>' +
      '<button type="button" class="sic-fbtn" data-cact="print"><i class="fa-solid fa-print"></i> Print</button>' +
      (n.builtIn ? '<button type="button" class="sic-fbtn" data-cact="save" style="grid-column:1/-1"><i class="fa-regular fa-floppy-disk"></i> Save to My recipes (then you can change it)</button>' : '<button type="button" class="sic-fbtn" data-cact="edit" style="grid-column:1/-1"><i class="fa-solid fa-pen"></i> Edit recipe</button>') + '</div>';
    b.innerHTML = o;
    paintScale();
  }
  function paintScale() {
    var b = SIC.body(CID), ul = b && b.querySelector('[data-cing]'), n = cs && cs.n, scale;
    if (!ul || !n) return;
    scale = cs.servings / (n.rec.servings || 1);
    ul.innerHTML = n.rec.items.map(function (it) {
      var t = ingText(it, scale);
      return '<li><span class="nm">' + h(it.n) + '</span><span class="am">' + h(t) + '</span></li>';
    }).join('');
  }
  function onCard(e) {
    var t = e.target.closest ? e.target.closest('[data-cs-step],[data-cact]') : null, n = cs && cs.n, a, inp, v, dir;
    if (!t || !n) return;
    if (t.hasAttribute('data-cs-step')) {
      SIC.commitPad();
      inp = SIC.body(CID).querySelector('[data-cs]'); v = parseFloat(inp.value); if (!isFinite(v) || v <= 0) v = cs.servings;
      dir = parseInt(t.getAttribute('data-cs-step'), 10);
      v = v + dir * (v >= 1 || dir > 0 ? 1 : 0.25); if (v < 1 && dir < 0) v = Math.max(0.25, v);
      cs.servings = Math.min(R.MAX_SERVINGS, Math.max(R.MIN_SERVINGS, Math.round(v * 100) / 100)); inp.value = q2(cs.servings); paintScale();
      return;
    }
    SIC.commitPad();
    a = t.getAttribute('data-cact');
    if (a === 'pick') { var p = cs.o.pick, sv = cs.servings, nn = n; SIC.closeModal(CID); if (p && p.add) p.add(nn.rec, sv, nn.r); }
    else if (a === 'cook') { if (SIC.cook) SIC.cook.open(n.rec, cs.servings, { id: n.r }); else SIC.toast('Cooking mode is not available'); }
    else if (a === 'plan') { if (SIC.plan && SIC.plan.addRecipe) SIC.plan.addRecipe(n.r, 1); }
    else if (a === 'log') {
      var food = FD.lookup(n.r);
      if (!food) { SIC.toast('That recipe is gone'); return; }
      FD.openServe({ food: food, slot: FD.defaultSlot(), date: FD.state().date, qty: 1, unitId: 'sv' });
    }
    else if (a === 'shop') { if (SIC.shop && SIC.shop.addRecipe) SIC.shop.addRecipe(n.r, cs.servings, n.rec.name); }
    else if (a === 'print') { if (SIC.print && SIC.print.recipe) SIC.print.recipe(n.rec, cs.servings, n.r); else SIC.toast('Printing is not available'); }
    else if (a === 'save') {
      var mine = S.addRecipe(D.toUser(n.rec, ''));
      SIC.toast('Saved to My recipes', 'Open', function () { if (SIC.rec && SIC.rec.edit) { SIC.closeModal(CID); SIC.rec.edit(mine.id); } });
      FD.render(); SIC.emit('food:recipes');
    }
    else if (a === 'edit') { var id = n.r; SIC.closeModal(CID); SIC.closeModal(BID); if (SIC.rec && SIC.rec.edit) SIC.rec.edit(id); }
  }

  // the ingredient lines of a recipe for a number of servings: [{ n, amount }]
  function lines(rec, servings) {
    var scale = (servings > 0 ? servings : rec.servings) / (rec.servings || 1);
    return rec.items.map(function (it) { return { n: it.n, amount: ingText(it, scale) }; });
  }

  SIC.dishes = {
    browse: browse, card: card, norm: norm, all: everyRecipe, timerText: timerText, minsText: minsText, lines: lines,
    state: function () { return { browse: bs ? { q: bs.q, slot: bs.slot, diet: JSON.parse(JSON.stringify(bs.diet)), quick: bs.quick } : null, card: cs ? { r: cs.n.r, servings: cs.servings } : null }; }
  };
})();
