/* ============================================================================================
   SIC printing (v0.9.1): meal plans, shopping lists, recipes and workout logbook sheets
     Preview   a window that shows the page exactly as it will print (Letter or A4), with Print, Save as file and Share as text
     Print     in the Android app: the phone's own print screen (pick a printer, or "Save as PDF"), through a small native bridge ("sic:print")
               anywhere else (a desktop browser): the browser's print dialog
               If the print screen is not available the page can always be saved as a file (it is plain HTML: open it in any browser and print or save as PDF) or shared as text.
   The pages themselves are made by sic-printdoc.js (SICPRINT), which knows nothing about the app; this file turns the app's data into what they take.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, X = window.SICPRINT, P = window.SICPLAN, R = window.SICREC, DI = window.SICDIARY, S = SIC && SIC.diary, FD = SIC && SIC.food, h = SIC && SIC.h;
  if (!SIC || !X || !P || !R || !DI || !S || !FD) return;
  var ID = 'sicPrint', cur = null;
  var WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  SIC.cfg.def('paper', 'letter');

  function paper() { return SIC.cfg.get('paper') === 'a4' ? 'a4' : 'letter'; }
  function q2(v) { return String(Math.round((+v || 0) * 100) / 100); }
  function parts(d) { var x = String(d).split('-'), dt = new Date(+x[0], +x[1] - 1, +x[2]); return { wd: WDL[dt.getDay()], sh: WD[dt.getDay()], mon: MON[dt.getMonth()], day: dt.getDate(), yr: dt.getFullYear() }; }
  function dayLong(d) { var p = parts(d); return p.wd + ', ' + p.mon + ' ' + p.day; }
  function dayShort(d) { var p = parts(d); return p.sh + ' ' + p.mon + ' ' + p.day; }
  function fileSafe(s) { return String(s || 'sic').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'sic'; }
  function amountOf(e) { return e.q && e.ul ? q2(e.q) + ' ' + (e.ul === 'serving' && Math.abs(e.q - 1) > 0.001 ? 'servings' : e.ul) : ''; }

  // ------------------------------------------------------------------ the preview window
  // job = { title, name (file name without .html), build(paper, on) -> html, text (optional, for Share: a string, or a function of `on`), kind, land (a landscape page: the preview is wider than the phone and scrolls sideways), side (a landscape page whose preview scrolls inside the page itself),
  //         opts (optional): [{ id, label, on }] - tick boxes shown under the paper size; `on` is { id: true/false } for them }
  function open(job) {
    cur = job;
    cur.paper = paper();
    cur.on = {}; (job.opts || []).forEach(function (o) { cur.on[o.id] = !!o.on; });
    cur.html = job.build(cur.paper, cur.on);
    var m = SIC.modal(ID, job.title || 'Print', '', { z: 138, icon: 'fa-print' });
    if (!m.getAttribute('data-wired')) { m.setAttribute('data-wired', '1'); m.addEventListener('click', onClick); }
    draw(); SIC.openModal(ID);
  }
  function draw() {
    var b = SIC.body(ID), j = cur, fr;
    if (!b || !j) return;
    SIC.modal(ID, j.title || 'Print');
    b.innerHTML = '<div class="sic-fslots" style="padding-bottom:6px" data-ppaper><span class="sic-pplab">Paper</span>' +
      [['letter', 'Letter'], ['a4', 'A4']].map(function (x) { return '<button type="button" class="sic-fchip' + (j.paper === x[0] ? ' on' : '') + '" data-pr="paper" data-v="' + x[0] + '" aria-pressed="' + (j.paper === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      ((j.opts || []).length ? '<div class="sic-fslots" style="padding-bottom:6px" data-popts>' + j.opts.map(function (o) { var on = !!j.on[o.id]; return '<button type="button" class="sic-fchip' + (on ? ' on' : '') + '" data-pr="opt" data-v="' + h(o.id) + '" aria-pressed="' + on + '"><i class="' + (on ? 'fa-solid fa-square-check' : 'fa-regular fa-square') + '"></i> ' + h(o.label) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="sic-pframe' + (j.land ? ' land' : '') + '"><iframe title="Page preview" data-pframe sandbox="allow-same-origin allow-modals"></iframe></div>' +
      (j.land || j.side ? '<p class="sic-fhint" data-pland>This page prints sideways (landscape). Swipe the preview to see all of it. If the print screen shows it upright, switch it to landscape in its options.</p>' : '') +
      '<div class="sic-pbtns"><button type="button" class="sic-fbtn pri" data-pr="print"><i class="fa-solid fa-print"></i> Print</button>' +
      '<button type="button" class="sic-fbtn" data-pr="save"><i class="fa-regular fa-floppy-disk"></i> Save as file</button>' +
      (j.text ? '<button type="button" class="sic-fbtn" data-pr="share"><i class="fa-solid fa-share-nodes"></i> Share as text</button>' : '') + '</div>' +
      '<p class="sic-fhint">' + (SIC.native.available() ? 'Print opens your phone’s print screen: pick a printer, or choose Save as PDF.' : 'Print opens your browser’s print window.') + ' A saved file is a plain web page: open it in any browser to print or save as PDF.</p>';
    fr = b.querySelector('[data-pframe]');
    if (fr) fr.srcdoc = j.html;
  }
  function textOf() { return !cur || !cur.text ? '' : typeof cur.text === 'function' ? cur.text(cur.on) : cur.text; }
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-pr]') : null, a, r, fr;
    if (!t || !cur) return;
    a = t.getAttribute('data-pr');
    if (a === 'paper') {
      SIC.cfg.set('paper', t.getAttribute('data-v') === 'a4' ? 'a4' : 'letter');
      cur.paper = paper(); cur.html = cur.build(cur.paper, cur.on); draw();
    } else if (a === 'opt') {
      r = t.getAttribute('data-v'); cur.on[r] = !cur.on[r];
      cur.html = cur.build(cur.paper, cur.on); draw();
    } else if (a === 'print') {
      if (SIC.native.available()) {
        r = SIC.native.call('print', (cur.name || 'SIC') + '\n' + cur.html);
        if (r !== 'ok') SIC.toast('This version of the app cannot open the print screen. Use Save as file, then print it from your browser.');
        return;
      }
      fr = SIC.body(ID).querySelector('[data-pframe]');
      try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (x) { SIC.toast('Printing is not available here. Use Save as file.'); }
    } else if (a === 'save') {
      SIC.saveFile((cur.name || 'sic') + '.html', 'text/html', cur.html);
    } else if (a === 'share') {
      r = textOf(); if (r) SIC.share(cur.subject || cur.title || 'SIC', r);
    }
  }

  // ------------------------------------------------------------------ a meal plan: one day, or the week that day is in
  function planData(date, mode) {
    var PL = SIC.plan, store = SIC.planStore, meals = FD.meals(), days = [], i, a;
    if (!PL || !store) return null;
    if (mode === 'week') { a = P.weekStart(date, PL.weekStartDay()); for (i = 0; i < 7; i++) days.push(P.addDays(a, i)); }
    else days.push(date);
    return {
      title: 'Meal plan', mode: mode === 'week' ? 'week' : 'day', meals: meals, target: PL.target(),
      sub: mode === 'week' ? dayShort(days[0]) + ' – ' + dayShort(days[6]) : dayLong(date),
      days: days.map(function (d) {
        var p = parts(d);
        return { label: p.wd, short: p.mon + ' ' + p.day, entries: store.entries(d).map(function (e) { return { s: e.s, n: e.n, amount: amountOf(e), k: e.k, p: e.p, c: e.c, f: e.f }; }) };
      })
    };
  }
  function plan(date, mode) {
    var pd = planData(date, mode), wk = mode === 'week';
    if (!pd) { SIC.toast('Printing is not available'); return; }
    if (!pd.days.some(function (d) { return d.entries.length; })) { SIC.toast(wk ? 'Nothing is planned this week yet' : 'Nothing is planned for this day yet'); return; }
    open({ title: wk ? 'Print the week' : 'Print this day', subject: 'Meal plan - ' + pd.sub, name: 'SIC-meal-plan-' + (wk ? 'week-of-' : '') + (wk ? P.weekStart(date, SIC.plan.weekStartDay()) : date), kind: 'plan', side: wk,
      build: function (pp) { return X.mealPlan(pd, { paper: pp }); }, text: X.planText(pd) });
  }

  // ------------------------------------------------------------------ a shopping list (the data comes from SIC.shop.printData())
  function shopping(data) {
    var text = SIC.shop && SIC.shop.text ? SIC.shop.text(true) : '';
    open({ title: 'Print the shopping list', subject: 'Shopping list - ' + (data.sub || ''), name: 'SIC-shopping-list-' + fileSafe(data.sub), kind: 'shop', build: function (pp) { return X.shopping(data, { paper: pp }); }, text: text });
  }

  // ------------------------------------------------------------------ a recipe, for the number of servings it is open at
  function recipeCard(rec, servings) {
    var sv = servings > 0 ? servings : rec.servings, sc = R.scaleTo(rec, sv), ps = R.perServing(rec), lines = SIC.dishes && SIC.dishes.lines ? SIC.dishes.lines(rec, sv) : sc.items.map(function (it) { return { n: it.n, amount: it.q ? q2(it.q) + ' ' + (it.ul || '') : '' }; }), t = rec.mins ? (rec.mins[0] ? 'Prep ' + rec.mins[0] + ' min' : '') + (rec.mins[0] && rec.mins[1] ? ', ' : '') + (rec.mins[1] ? 'cook ' + rec.mins[1] + ' min' : '') : '';
    return {
      name: rec.name, servings: q2(sv) + (Math.abs(sv - 1) < 0.001 ? ' serving' : ' servings'), time: t, per: { k: ps.k, p: ps.p, c: ps.c, f: ps.f },
      tags: window.SICDISHES && SIC.dishes && SIC.dishes.norm ? (function () { var n = SIC.dishes.norm(rec.src === 'sic' ? 'sic:' + rec.id : rec); return n ? window.SICDISHES.DIETS.filter(function (d) { return n.diet && n.diet[d[0]]; }).map(function (d) { return d[1]; }) : []; })() : [],
      lines: lines, steps: (rec.steps || []).map(function (s) { return { t: s.t, s: s.s ? (SIC.dishes && SIC.dishes.timerText ? SIC.dishes.timerText(s.s) : Math.round(s.s / 60) + ' min') : '' }; }), staples: rec.staples || [], note: rec.note || ''
    };
  }
  function recipe(rec, servings) {
    var card = recipeCard(rec, servings);
    open({ title: 'Print the recipe', subject: rec.name, name: 'SIC-recipe-' + fileSafe(rec.name), kind: 'recipe', build: function (pp) { return X.recipe(card, { paper: pp }); }, text: X.recipeText(card) });
  }

  SIC.print = { open: open, plan: plan, shopping: shopping, recipe: recipe, paper: paper, planData: planData, recipeCard: recipeCard, fileSafe: fileSafe, state: function () { return cur ? { title: cur.title, subject: cur.subject || '', name: cur.name, paper: cur.paper, kind: cur.kind, land: !!cur.land, side: !!(cur.land || cur.side), html: cur.html, text: textOf(), on: cur.on } : null; } };
})();
