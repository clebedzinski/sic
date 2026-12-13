/* ============================================================================================
   SIC shopping list (v0.9.1)
   Everything you need to buy for the days you planned (a day, the week, any stretch up to two months) plus recipes you added from the recipe card plus anything you type in.
     Aisles    produce, meat & fish, dairy & eggs, bread, pantry, frozen; amounts in pounds and ounces (or grams), things you count as counts ("3 large eggs")
     Check off tap a line while you shop; the ticks are kept until you clear them
     Cupboard  salt, oil, spices... that the recipes use are listed apart ("check your cupboard"), so they do not pad the list
     Out       Copy / Share as plain text, Print (a clean page, with boxes to tick)
   Engine: sic-mealplan.js (SICPLAN.shopping).  The list's own settings (days, added recipes, typed items, ticks) live in SIC.cfg 'shopList'.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, F = window.SICFOODS, R = window.SICREC, P = window.SICPLAN, DI = window.SICDIARY, S = SIC && SIC.diary, FD = SIC && SIC.food, PL = SIC && SIC.plan, h = SIC && SIC.h;
  if (!SIC || !F || !R || !P || !DI || !S || !FD || !PL) return;
  var ID = 'sicShop', AID = 'sicShopAdd', KEY = 'shopList', MAX_DAYS = 62, MAX_RECIPES = 40, MAX_EXTRAS = 60, MAX_CHECKED = 400;
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  SIC.cfg.def(KEY, null);

  function today() { return DI.today(); }
  function dayShort(d) { var x = String(d).split('-'), dt = new Date(+x[0], +x[1] - 1, +x[2]); return WD[dt.getDay()] + ' ' + MON[dt.getMonth()] + ' ' + dt.getDate(); }
  function q2(v) { return String(Math.round((+v || 0) * 100) / 100); }
  function pluralN(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function snapshot() { return JSON.stringify(st); }

  // ------------------------------------------------------------------ the list's own state
  function load() {
    var o = SIC.cfg.get(KEY), s = { from: '', to: '', off: false, recipes: [], extras: [], checked: {} };
    if (o && typeof o === 'object') {
      if (DI.valid(o.from) && DI.valid(o.to) && DI.dayNum(o.from) <= DI.dayNum(o.to) && DI.dayNum(o.to) - DI.dayNum(o.from) < MAX_DAYS) { s.from = o.from; s.to = o.to; }
      s.off = !!o.off;
      (Array.isArray(o.recipes) ? o.recipes : []).slice(0, MAX_RECIPES).forEach(function (x) {
        var sv = x ? parseFloat(x.sv) : 0;
        if (x && typeof x.r === 'string' && x.r && sv > 0) s.recipes.push({ r: x.r.slice(0, 60), sv: Math.min(R.MAX_SERVINGS * 4, Math.round(sv * 100) / 100), n: String(x.n || '').slice(0, 60) });
      });
      (Array.isArray(o.extras) ? o.extras : []).slice(0, MAX_EXTRAS).forEach(function (x) {
        var t = x ? String(x.t || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
        if (t) s.extras.push({ t: t, d: !!x.d });
      });
      if (o.checked && typeof o.checked === 'object') Object.keys(o.checked).slice(0, MAX_CHECKED).forEach(function (k) { if (o.checked[k]) s.checked[String(k).slice(0, 90)] = 1; });
    }
    return s;
  }
  var st = load();
  function save() { SIC.cfg.set(KEY, st); }
  function reload() { st = load(); }

  // ------------------------------------------------------------------ building the list
  function recipeOf(id) { return P.recipeById(id, S.recipes()); }
  function planEntries() {
    var out = [];
    if (st.off || !st.from) return out;
    PL.store.days(st.from, st.to).forEach(function (x) { x.e.forEach(function (e) { if (e.id || e.r) out.push(e); }); });   // a quick-add ("lunch out") is not something to buy
    return out;
  }
  function basketEntries() { return st.recipes.map(function (x) { return { n: x.n, r: x.r, q: x.sv, ul: 'serving', g: 0 }; }); }
  function rangeLabel() {
    if (st.off || !st.from) return 'No planned days';
    if (st.from === st.to) return st.from === today() ? 'Today' : dayShort(st.from);
    return dayShort(st.from) + ' – ' + dayShort(st.to);
  }
  function build() {
    var pe = planEntries(), sh = P.shopping(pe.concat(basketEntries()), { recipe: recipeOf, food: FD.lookup, imperial: FD.imperial() });
    return { sh: sh, planned: pe.length };
  }
  function counts(sh) {
    var total = sh.count + st.extras.length, done = 0;
    sh.aisles.forEach(function (a) { a.rows.forEach(function (r) { if (st.checked[r.key]) done++; }); });
    st.extras.forEach(function (x) { if (x.d) done++; });
    return { total: total, done: done };
  }
  function title() { return 'Shopping list - ' + rangeLabel(); }
  // the list as text: what is still to buy (everything when nothing is ticked yet)
  function text(all) {
    var m = build(), sh = m.sh, c = counts(sh), skip = {}, extra = [], staples;
    if (!all && c.done) sh.aisles.forEach(function (a) { a.rows.forEach(function (r) { if (st.checked[r.key]) skip[r.key] = 1; }); });
    st.extras.forEach(function (x) { if (all || !c.done || !x.d) extra.push(x.t); });
    staples = (all || !c.done ? sh.staples : sh.staples.filter(function (w) { return !st.checked['s:' + w]; }));
    return P.shoppingText({ aisles: sh.aisles, staples: staples, count: sh.count }, title(), { skip: skip, extra: extra });
  }
  // the same list for the printed page: everything, with what is ticked marked as done
  function printData() {
    var m = build(), sh = m.sh;
    return {
      title: 'Shopping list', sub: rangeLabel(),
      aisles: sh.aisles.map(function (a) { return { name: a.name, rows: a.rows.map(function (r) { return { n: r.n, text: r.text || '', from: r.from.slice(0, 3).join(', '), done: !!st.checked[r.key] }; }) }; }),
      extras: st.extras.map(function (x) { return { t: x.t, done: !!x.d }; }),
      staples: sh.staples.map(function (w) { return { w: w, done: !!st.checked['s:' + w] }; }),
      recipes: st.recipes.map(function (x) { return x.n + ' (' + q2(x.sv) + (x.sv === 1 ? ' serving' : ' servings') + ')'; })
    };
  }

  // ------------------------------------------------------------------ the window
  function chk(on) { return '<i class="' + (on ? 'fa-solid fa-square-check' : 'fa-regular fa-square') + '"></i>'; }
  function fromText(list) { return list.length > 2 ? list.slice(0, 2).join(' · ') + ' +' + (list.length - 2) : list.join(' · '); }
  function rowHtml(r) {
    var on = !!st.checked[r.key];
    return '<button type="button" class="sic-shrow' + (on ? ' on' : '') + '" data-sh="chk" data-k="' + h(r.key) + '" aria-pressed="' + on + '">' + chk(on) + '<span class="tx"><span class="nm">' + h(r.n) + '</span>' + (r.from.length ? '<span class="sb">' + h(fromText(r.from)) + '</span>' : '') + '</span>' + (r.text ? '<span class="am">' + h(r.text) + '</span>' : '') + '</button>';
  }
  function draw() {
    var b = SIC.body(ID), m, sh, c, o, i;
    if (!b) return;
    m = build(); sh = m.sh; c = counts(sh);
    o = '<div class="sic-shsrc"><button type="button" class="sic-shchip days" data-sh="days" aria-label="Shopping for ' + h(rangeLabel()) + '. Change the days"><i class="fa-regular fa-calendar"></i> <span>' + h(rangeLabel()) + '</span> <i class="fa-solid fa-pen"></i></button>';
    st.recipes.forEach(function (x, j) {
      o += '<span class="sic-shchip"><span>' + h(x.n || 'Recipe') + ' × ' + q2(x.sv) + '</span><button type="button" data-sh="rmrec" data-i="' + j + '" aria-label="Remove ' + h(x.n || 'recipe') + ' from the list"><i class="fa-solid fa-xmark"></i></button></span>';
    });
    o += '</div>';
    if (!c.total && !sh.staples.length) {
      o += '<div class="sic-lnone"><b>Nothing to shop for yet</b><span>Choose the days you planned, add a recipe from the recipe card, or type what you need.</span><button type="button" data-sh="days">Choose days</button></div>';
    } else {
      o += '<div class="sic-shsum"><b>' + pluralN(c.total, 'thing') + '</b>' + (c.done ? ' · ' + c.done + ' ticked off' : '') + (m.planned ? ' · from ' + pluralN(m.planned, 'planned item') : '') + '</div>';
      sh.aisles.forEach(function (a) {
        o += '<section class="sic-fcard sic-shaisle"><h3 class="sic-fh3" style="margin:0 0 4px">' + h(a.name) + '</h3>' + a.rows.map(rowHtml).join('') + '</section>';
      });
      if (st.extras.length) {
        o += '<section class="sic-fcard sic-shaisle"><h3 class="sic-fh3" style="margin:0 0 4px">Also</h3>' + st.extras.map(function (x, j) {
          return '<div class="sic-shx"><button type="button" class="sic-shrow' + (x.d ? ' on' : '') + '" data-sh="xchk" data-i="' + j + '" aria-pressed="' + !!x.d + '">' + chk(x.d) + '<span class="tx"><span class="nm">' + h(x.t) + '</span></span></button>' +
            '<button type="button" class="rm" data-sh="xrm" data-i="' + j + '" aria-label="Remove ' + h(x.t) + '"><i class="fa-solid fa-xmark"></i></button></div>';
        }).join('') + '</section>';
      }
      if (sh.staples.length) {
        o += '<section class="sic-fcard sic-shaisle"><h3 class="sic-fh3" style="margin:0 0 2px">Check your cupboard</h3><p class="sic-fhint" style="margin:0 0 6px">The recipes use these. Tick the ones you already have.</p><div class="sic-shcup">' + sh.staples.map(function (w) {
          var on = !!st.checked['s:' + w];
          return '<button type="button" class="sic-fchip' + (on ? ' on' : '') + '" data-sh="chk" data-k="' + h('s:' + w) + '" aria-pressed="' + on + '">' + chk(on) + ' ' + h(w) + '</button>';
        }).join('') + '</div></section>';
      }
    }
    o += '<div class="sic-pbtns"><button type="button" class="sic-fbtn pri" data-sh="add"><i class="fa-solid fa-plus"></i> Add an item</button>' +
      '<button type="button" class="sic-fbtn" data-sh="copy"><i class="fa-regular fa-copy"></i> Copy</button>' +
      '<button type="button" class="sic-fbtn" data-sh="share"><i class="fa-solid fa-share-nodes"></i> Share</button>' +
      '<button type="button" class="sic-fbtn" data-sh="print"><i class="fa-solid fa-print"></i> Print</button>' +
      '<button type="button" class="sic-fbtn" data-sh="more"><i class="fa-solid fa-ellipsis"></i> More</button></div>';
    o += '<p class="sic-fhint">Amounts are what the recipes call for, rounded up to something you can buy. Cooked foods are turned back into what you buy raw or dry.</p>';
    b.innerHTML = o;
  }

  function open(o) {
    o = o || {};
    if (o.from && o.to && DI.valid(o.from) && DI.valid(o.to)) {
      var a = o.from, z = o.to;
      if (DI.dayNum(a) > DI.dayNum(z)) { var t = a; a = z; z = t; }
      if (DI.dayNum(z) - DI.dayNum(a) >= MAX_DAYS) z = P.addDays(a, MAX_DAYS - 1);
      st.from = a; st.to = z; st.off = false; save();
    } else if (st.to && DI.dayNum(st.to) < DI.dayNum(today())) { st.from = ''; st.to = ''; save(); }          // a stretch that is over is not shopped for again
    var m = SIC.modal(ID, 'Shopping list', '', { z: 137, icon: 'fa-basket-shopping' });
    if (!m.getAttribute('data-wired')) { m.setAttribute('data-wired', '1'); m.addEventListener('click', onClick); }
    draw(); SIC.openModal(ID);
  }
  // a recipe's ingredients go on the list (cooking it twice adds the servings together), and the list opens
  function addRecipe(id, servings, name) {
    var rec = recipeOf(id), sv = servings > 0 ? servings : (rec ? rec.servings : 1), i, hit = null;
    if (!rec) { SIC.toast('That recipe is gone'); return; }
    for (i = 0; i < st.recipes.length; i++) if (st.recipes[i].r === id) hit = st.recipes[i];
    if (hit) hit.sv = Math.min(R.MAX_SERVINGS * 4, Math.round((hit.sv + sv) * 100) / 100);
    else if (st.recipes.length >= MAX_RECIPES) { SIC.toast('The list holds up to ' + MAX_RECIPES + ' recipes'); return; }
    else st.recipes.push({ r: id, sv: Math.round(sv * 100) / 100, n: (name || rec.name || 'Recipe').slice(0, 60) });
    save();
    open();
    SIC.toast('Added ' + (name || rec.name) + ' to the list');
  }

  // typed items from elsewhere (cook mode: the ingredients you are missing). Quietly adds them without opening the list; returns how many went on.
  function addItems(texts) {
    var added = 0, have = {};
    st.extras.forEach(function (x) { have[x.t.toLowerCase()] = 1; });
    (texts || []).forEach(function (x) {
      var t = String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!t || have[t.toLowerCase()] || st.extras.length >= MAX_EXTRAS) return;
      st.extras.push({ t: t, d: false }); have[t.toLowerCase()] = 1; added++;
    });
    if (added) save();
    return added;
  }

  // ------------------------------------------------------------------ choosing the days
  function chooseDays() {
    var t = today(), ws = PL.weekStartDay(), wk = P.weekStart(t, ws), nx = P.addDays(wk, 7);
    SIC.choose({ title: 'Which days are you shopping for?', options: [
      { label: 'Today', value: 'today' }, { label: 'Tomorrow', value: 'tomorrow' }, { label: 'The next 3 days', sub: dayShort(t) + ' – ' + dayShort(P.addDays(t, 2)), value: 'three' },
      { label: 'This week', sub: dayShort(wk) + ' – ' + dayShort(P.addDays(wk, 6)), value: 'week', kind: 'primary' }, { label: 'Next week', sub: dayShort(nx) + ' – ' + dayShort(P.addDays(nx, 6)), value: 'next' },
      { label: 'Pick the first and last day', value: 'pick' }, { label: 'No planned days', sub: 'Only the recipes and items on this list', value: 'none' }] }, function (v) {
      var a, z;
      if (!v) return;
      if (v === 'today') { a = z = t; } else if (v === 'tomorrow') { a = z = P.addDays(t, 1); } else if (v === 'three') { a = t; z = P.addDays(t, 2); }
      else if (v === 'week') { a = wk; z = P.addDays(wk, 6); } else if (v === 'next') { a = nx; z = P.addDays(nx, 6); }
      else if (v === 'none') { st.off = true; save(); draw(); return; }
      else if (v === 'pick') {
        FD.pickDay(function (d1) {
          SIC.toast('Now pick the last day');
          setTimeout(function () { FD.pickDay(function (d2) { applyRange(d1, d2); }, d1); }, 350);
        }, st.from || t);
        return;
      }
      applyRange(a, z);
    });
  }
  function applyRange(a, z) {
    if (DI.dayNum(a) > DI.dayNum(z)) { var t = a; a = z; z = t; }
    if (DI.dayNum(z) - DI.dayNum(a) >= MAX_DAYS) { z = P.addDays(a, MAX_DAYS - 1); SIC.toast('A list covers up to ' + MAX_DAYS + ' days'); }
    st.from = a; st.to = z; st.off = false; save(); draw();
  }

  // ------------------------------------------------------------------ typing an item
  function addItem() {
    var m = SIC.modal(AID, 'Add an item', '', { z: 138, icon: 'fa-basket-shopping' });
    if (!m.getAttribute('data-wired')) { m.setAttribute('data-wired', '1'); m.addEventListener('click', onAdd); }
    SIC.body(AID).innerHTML = '<label class="sic-ffld"><span>What do you need? (separate several with commas)</span><input type="text" data-sh-new maxlength="120" placeholder="e.g. paper towels, coffee" autocomplete="off" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none w-full" aria-label="What do you need to buy"></label>' +
      '<button type="button" class="sic-fbtn pri w-full" data-sh-go>Add to the list</button>';
    SIC.openModal(AID);
  }
  function onAdd(e) {
    var t = e.target.closest ? e.target.closest('[data-sh-go]') : null, inp, parts, added = 0;
    if (!t) return;
    SIC.commitPad();
    inp = SIC.body(AID).querySelector('[data-sh-new]');
    parts = String(inp.value || '').split(/[,\n]/).map(function (x) { return x.replace(/\s+/g, ' ').trim().slice(0, 60); }).filter(Boolean);
    if (!parts.length) { SIC.toast('Type what you need first'); return; }
    parts.forEach(function (x) { if (st.extras.length < MAX_EXTRAS) { st.extras.push({ t: x, d: false }); added++; } });
    if (!added) { SIC.toast('The list holds up to ' + MAX_EXTRAS + ' typed items'); return; }
    save(); SIC.closeModal(AID); draw();
    SIC.toast('Added ' + pluralN(added, 'item'));
  }

  // ------------------------------------------------------------------ taps
  function undoable(msg, before) { SIC.toast(msg, 'Undo', function () { try { SIC.cfg.set(KEY, JSON.parse(before)); } catch (e) {} reload(); draw(); }); }
  function more() {
    var c = counts(build().sh), opts = [];
    if (c.done) opts.push({ label: 'Untick everything', value: 'untick' });
    if (st.recipes.length || st.extras.length) opts.push({ label: 'Remove the recipes and items I added', value: 'added' });
    opts.push({ label: 'Choose the days', value: 'days' }, { label: 'Start a new list', sub: 'No days, no recipes, no items, no ticks', value: 'reset', kind: 'danger' });
    SIC.choose({ title: 'Shopping list', options: opts }, function (v) {
      var before = snapshot();
      if (v === 'untick') { st.checked = {}; st.extras.forEach(function (x) { x.d = false; }); save(); draw(); undoable('Unticked everything', before); }
      else if (v === 'added') { st.recipes = []; st.extras = []; save(); draw(); undoable('Removed what you added', before); }
      else if (v === 'days') chooseDays();
      else if (v === 'reset') { st = { from: '', to: '', off: true, recipes: [], extras: [], checked: {} }; save(); draw(); undoable('Started a new list', before); }
    });
  }
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-sh]') : null, a, i, k, before, tx;
    if (!t) return;
    a = t.getAttribute('data-sh'); i = parseInt(t.getAttribute('data-i'), 10); k = t.getAttribute('data-k');
    if (a === 'chk') {
      if (st.checked[k]) delete st.checked[k]; else if (Object.keys(st.checked).length < MAX_CHECKED) st.checked[k] = 1;
      save(); draw();
    } else if (a === 'xchk') { if (st.extras[i]) { st.extras[i].d = !st.extras[i].d; save(); draw(); } }
    else if (a === 'xrm') { if (st.extras[i]) { before = snapshot(); tx = st.extras[i].t; st.extras.splice(i, 1); save(); draw(); undoable('Removed ' + tx, before); } }
    else if (a === 'rmrec') { if (st.recipes[i]) { before = snapshot(); tx = st.recipes[i].n; st.recipes.splice(i, 1); save(); draw(); undoable('Removed ' + tx, before); } }
    else if (a === 'days') chooseDays();
    else if (a === 'add') addItem();
    else if (a === 'more') more();
    else if (a === 'copy') { tx = text(); if (!/\S/.test(tx) || tx === title()) { SIC.toast('The list is empty'); return; } if (SIC.copy(tx)) SIC.toast('Copied the shopping list'); }
    else if (a === 'share') { tx = text(); if (!/\S/.test(tx) || tx === title()) { SIC.toast('The list is empty'); return; } SIC.share(title(), tx); }
    else if (a === 'print') {
      if (!(counts(build().sh).total || build().sh.staples.length)) { SIC.toast('The list is empty'); return; }
      if (SIC.print && SIC.print.shopping) SIC.print.shopping(printData()); else SIC.toast('Printing is not available');
    }
  }

  SIC.shop = {
    open: open, addRecipe: addRecipe, addItems: addItems, text: text, printData: printData, reload: reload, build: build, counts: function () { return counts(build().sh); },
    state: function () { return JSON.parse(JSON.stringify(st)); },
    set: function (o) { if (o && typeof o === 'object') { SIC.cfg.set(KEY, o); reload(); } }
  };
})();
