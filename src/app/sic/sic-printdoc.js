/* ============================================================================================
   SIC printable pages (v0.9.1)  -  pure functions, no DOM (window.SICPRINT)
   Every page is a complete little HTML document: black on white, system fonts, nothing loaded from anywhere, a print stylesheet for Letter or A4.
     mealPlan(plan, o)    one day (what you eat, with Targets / Totals / Over-Under) or the week as a grid (a meal on each row, a day in each column)
     shopping(list, o)    the shopping list by aisle with a box to tick beside every line
     recipe(card, o)      one recipe: time, servings, calories and macros per serving, ingredients and numbered steps
     workout(sheets, o)   workout logbook sheets: blank (a box for the weight and one for the reps, for every set, to fill in at the gym) or filled (the sets you did); several sheets make several pages
     planText / recipeText / workoutText  the same things as plain text, to share
   The app turns its own data into the small plain shapes these take (strings already written the way they should read), so this file never reads the app and is tested on its own.
   ============================================================================================ */
(function (root) {
  'use strict';

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nz(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }
  function n0(v) { return String(Math.round(nz(v))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function g1(v) { return String(Math.round(nz(v) * 10) / 10); }
  function sgn(v) { v = Math.round(v); return (v > 0 ? '+' : v < 0 ? '−' : '') + n0(Math.abs(v)); }
  function paperName(p) { return p === 'a4' ? 'A4' : 'Letter'; }

  var CSS = [
    '*{box-sizing:border-box}',
    'html,body{margin:0;padding:0;background:#fff;color:#111}',
    'body{font:10.5pt/1.38 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;padding:14px}',
    '@media print{body{padding:0}}',
    'h1{font-size:19pt;line-height:1.15;margin:0 0 2pt;letter-spacing:-.01em}',
    'h2{font-size:10.5pt;text-transform:uppercase;letter-spacing:.07em;margin:13pt 0 4pt;padding-bottom:2pt;border-bottom:1.5pt solid #111}',
    'h3{font-size:10.5pt;margin:0 0 2pt}',
    '.sub{margin:0 0 9pt;color:#333;font-size:10.5pt}',
    '.meta{display:flex;flex-wrap:wrap;gap:2pt 14pt;margin:0 0 8pt;font-size:10pt;color:#222}',
    'table{width:100%;border-collapse:collapse}',
    'th,td{border:.75pt solid #777;padding:3pt 5pt;text-align:left;vertical-align:top}',
    'th{font-size:8pt;text-transform:uppercase;letter-spacing:.05em;border-bottom:1.5pt solid #111}',
    '.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}',
    '.c{text-align:center}',
    '.tot td,.tot th{font-weight:700;border-top:1.5pt solid #111}',
    '.sm{font-size:8.5pt;color:#444}',
    '.avoid{break-inside:avoid;page-break-inside:avoid}',
    '.box{display:inline-block;flex:0 0 auto;width:10pt;height:10pt;border:1.2pt solid #111;margin-right:7pt;vertical-align:-1.5pt;text-align:center;font-size:9pt;line-height:8.5pt;font-weight:700}',
    '.lines div{border-bottom:.75pt solid #999;height:17pt}',
    '.foot{margin-top:12pt;padding-top:4pt;border-top:.5pt solid #aaa;font-size:8pt;color:#444}',
    '.wrap{overflow-x:auto}'
  ].join('');
  // a phone-sized preview (never applied when printing): smaller type and tighter cells so a table fits
  var CSS_NARROW = '@media screen and (max-width:560px){body{font-size:9.5pt;padding:10px}h1{font-size:16pt}th,td{padding:2pt 3pt}.vs th:first-child,.vs td:first-child{width:auto}.vs td{font-size:9.5pt}th{font-size:7pt}}';
  var CSS_PLAN = '.vs th:first-child,.vs td:first-child{width:22%}.vs td{font-size:11pt}.vs .d{font-weight:700}.it{margin:0 0 3pt}.it .am{color:#444;font-size:8.5pt}.cell .kc{margin-top:3pt;font-size:8pt;color:#444}.grid{table-layout:fixed;min-width:640px}.grid th.m,.grid td.m{width:11%;font-weight:700}';
  var CSS_SHOP = '.cols{column-count:2;column-gap:20pt}@media (max-width:520px){.cols{column-count:1}}.aisle{break-inside:avoid;page-break-inside:avoid;margin:0 0 9pt}.aisle h2{margin-top:0}.row{display:flex;align-items:baseline;gap:6pt;padding:2.5pt 0;border-bottom:.5pt dotted #999}.row .n{flex:1 1 auto;min-width:0}.row .a{flex:0 0 auto;text-align:right;font-variant-numeric:tabular-nums;font-weight:600}.row.done .n,.row.done .a{text-decoration:line-through;color:#555}.row .f{display:block;font-size:8pt;color:#555}.cup{font-size:10pt}';
  var CSS_RECIPE = '.two{display:flex;flex-wrap:wrap;gap:0 22pt}.two>div{flex:1 1 240px;min-width:0}.ing{list-style:none;margin:0;padding:0}.ing li{display:flex;justify-content:space-between;gap:10pt;padding:3pt 0;border-bottom:.5pt dotted #999}.ing .a{white-space:nowrap;font-weight:600;text-align:right}ol.steps{margin:0;padding:0;list-style:none;counter-reset:s}ol.steps li{counter-increment:s;position:relative;padding:4pt 0 4pt 24pt;break-inside:avoid;page-break-inside:avoid}ol.steps li::before{content:counter(s);position:absolute;left:0;top:3pt;width:16pt;height:16pt;border:1.2pt solid #111;border-radius:50%;text-align:center;font-size:8.5pt;line-height:13.5pt;font-weight:700}.tm{font-size:8.5pt;font-weight:700;border:.75pt solid #111;border-radius:8pt;padding:0 5pt;white-space:nowrap}.nut{margin:0 0 8pt}.nut td{text-align:center;font-size:12pt;font-weight:700}.nut th{text-align:center}';
  var CSS_WORK = [
    '.sheet+.sheet{break-before:page;page-break-before:always}',
    '.wk{table-layout:fixed}',
    '.wk col.ce{width:22%}',
    '.wk td{height:30pt;padding:2pt 3pt}',
    '.wk.blank td{height:38pt}',
    '.wk th.u{font-size:7pt;text-align:center;font-weight:600;color:#333;padding:1pt 2pt}',
    '.wk td.e b{display:block;font-size:10pt;line-height:1.2}',
    '.wk td.e .sm,.wk td.e .last{display:block}',
    '.wk td.e .last{font-size:7pt;color:#555;margin-top:1pt;line-height:1.25}',
    '.wk td.w{border-right:.5pt solid #bbb}',
    '.wk td.r{border-left:.5pt solid #bbb}',
    '.wk td small{display:block;font-size:6.5pt;color:#888;text-align:center}',
    '.wk td.na{background:#ececec}',
    '.wk td.w{position:relative}',
    '.wk td.w .ty{position:absolute;left:2pt;top:1pt}',
    '.wk td.set{text-align:center;font-size:10pt;font-weight:600;white-space:nowrap}',
    '.wk td.cardio{font-size:10pt;font-weight:600}',
    '.wk .ty{font-style:normal;font-size:6.5pt;font-weight:700;color:#333}',
    '.pr{display:inline-block;margin-left:5pt;border:.75pt solid #111;border-radius:6pt;padding:0 4pt;font-size:7pt;font-weight:700;vertical-align:1pt}',
    '.leg{margin:3pt 0 0}',
    '.fields{display:flex;flex-wrap:wrap;gap:6pt 18pt;margin:0 0 8pt}',
    '.fields span{flex:1 1 140px;border-bottom:.75pt solid #111;padding-bottom:2pt;font-size:9pt;min-height:16pt}',
    '.fields b{font-weight:700}'
  ].join('');

  // a complete document.  o = { title, paper: 'letter' | 'a4', landscape, body, css }
  function page(o) {
    var size = (o.paper === 'a4' ? 'A4' : 'letter') + (o.landscape ? ' landscape' : '');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(o.title || 'SIC') + '</title><style>@page{size:' + size + ';margin:' + (o.landscape ? '0.45in' : '0.55in') + '}' + CSS + (o.css || '') + CSS_NARROW + '</style></head><body>' + o.body + '</body></html>';
  }
  function footer(extra) { return '<div class="foot">Made with SIC (Strength in Character)' + (extra ? ' · ' + esc(extra) : '') + '</div>'; }

  // ------------------------------------------------------------------ meal plan
  // plan = { title, mode: 'day' | 'week', sub, meals: [names], days: [{ label, short, entries: [{ s, n, amount, k, p, c, f }] }], target: { k, p, c, f } | null }
  function sumOf(list) {
    var t = { k: 0, p: 0, c: 0, f: 0, n: 0 };
    (list || []).forEach(function (e) { t.k += nz(e.k); t.p += nz(e.p); t.c += nz(e.c); t.f += nz(e.f); t.n++; });
    return t;
  }
  function inMeal(list, i, n) { return (list || []).filter(function (e) { return Math.min(Math.max(0, e.s | 0), n - 1) === i; }); }
  function vsRows(t, tg) {
    var o = '<table class="vs avoid"><tr><th></th><th class="num">Calories</th><th class="num">Protein g</th><th class="num">Carbs g</th><th class="num">Fat g</th></tr>';
    if (tg) o += '<tr><th>Target</th><td class="num">' + n0(tg.k) + '</td><td class="num">' + n0(tg.p) + '</td><td class="num">' + n0(tg.c) + '</td><td class="num">' + n0(tg.f) + '</td></tr>';
    o += '<tr><th>' + (tg ? 'Planned' : 'Total') + '</th><td class="num">' + n0(t.k) + '</td><td class="num">' + g1(t.p) + '</td><td class="num">' + g1(t.c) + '</td><td class="num">' + g1(t.f) + '</td></tr>';
    if (tg) o += '<tr class="tot"><th>Over / under</th><td class="num d">' + sgn(t.k - tg.k) + '</td><td class="num d">' + sgn(t.p - tg.p) + '</td><td class="num d">' + sgn(t.c - tg.c) + '</td><td class="num d">' + sgn(t.f - tg.f) + '</td></tr>';
    return o + '</table>';
  }
  function dayPage(plan, o) {
    var d = plan.days[0] || { entries: [] }, n = (plan.meals || []).length || 1, tot = sumOf(d.entries), body = '<h1>' + esc(plan.title || 'Meal plan') + '</h1><p class="sub">' + esc(plan.sub || d.label || '') + '</p>' + vsRows(tot, plan.target);
    (plan.meals || ['Meals']).forEach(function (name, i) {
      var list = inMeal(d.entries, i, n), mt = sumOf(list);
      body += '<h2>' + esc(name) + '</h2><table class="avoid"><tr><th>Food</th><th>Amount</th><th class="num">Cal</th><th class="num">P</th><th class="num">C</th><th class="num">F</th></tr>';
      if (!list.length) body += '<tr><td colspan="6" class="sm">Nothing planned</td></tr>';
      list.forEach(function (e) { body += '<tr><td>' + esc(e.n) + '</td><td>' + esc(e.amount || '') + '</td><td class="num">' + n0(e.k) + '</td><td class="num">' + g1(e.p) + '</td><td class="num">' + g1(e.c) + '</td><td class="num">' + g1(e.f) + '</td></tr>'; });
      body += '<tr class="tot"><td colspan="2">' + esc(name) + ' total</td><td class="num">' + n0(mt.k) + '</td><td class="num">' + g1(mt.p) + '</td><td class="num">' + g1(mt.c) + '</td><td class="num">' + g1(mt.f) + '</td></tr></table>';
    });
    body += '<h2>Notes</h2><div class="lines"><div></div><div></div><div></div></div>' + footer('calories and macros from the foods listed');
    return page({ title: (plan.title || 'Meal plan') + ' - ' + (plan.sub || ''), paper: o.paper, body: body, css: CSS_PLAN });
  }
  function weekPage(plan, o) {
    var days = plan.days || [], meals = plan.meals || ['Meals'], n = meals.length || 1, tg = plan.target, i, body, tots = days.map(function (d) { return sumOf(d.entries); });
    body = '<h1>' + esc(plan.title || 'Meal plan') + '</h1><p class="sub">' + esc(plan.sub || '') + (tg ? ' · target ' + n0(tg.k) + ' cal, ' + n0(tg.p) + ' g protein' : '') + '</p><div class="wrap"><table class="grid"><tr><th class="m"></th>' + days.map(function (d) { return '<th>' + esc(d.label) + '<br><span class="sm" style="text-transform:none;letter-spacing:0;font-weight:400">' + esc(d.short || '') + '</span></th>'; }).join('') + '</tr>';
    for (i = 0; i < n; i++) {
      body += '<tr><td class="m">' + esc(meals[i]) + '</td>' + days.map(function (d) {
        var list = inMeal(d.entries, i, n), kc = list.reduce(function (a, e) { return a + nz(e.k); }, 0);
        return '<td class="cell">' + (list.length ? list.map(function (e) { return '<div class="it">' + esc(e.n) + (e.amount ? ' <span class="am">(' + esc(e.amount) + ')</span>' : '') + '</div>'; }).join('') + '<div class="kc">' + n0(kc) + ' cal</div>' : '<span class="sm">&ndash;</span>') + '</td>';
      }).join('') + '</tr>';
    }
    [['Calories', 'k', n0], ['Protein g', 'p', g1], ['Carbs g', 'c', g1], ['Fat g', 'f', g1]].forEach(function (r, ri) {
      body += '<tr class="' + (ri === 0 ? 'tot' : '') + '"><td class="m">' + r[0] + '</td>' + tots.map(function (t) { return '<td class="num">' + (t.n ? r[2](t[r[1]]) : '&ndash;') + '</td>'; }).join('') + '</tr>';
    });
    if (tg) body += '<tr><td class="m">Target</td>' + tots.map(function () { return '<td class="num">' + n0(tg.k) + '</td>'; }).join('') + '</tr>';
    body += '</table></div>' + footer('calories and macros from the foods listed');
    return page({ title: (plan.title || 'Meal plan') + ' - ' + (plan.sub || ''), paper: o.paper, landscape: true, body: body, css: CSS_PLAN });
  }
  function mealPlan(plan, o) { o = o || {}; return plan && plan.mode === 'week' ? weekPage(plan, o) : dayPage(plan || { days: [], meals: [] }, o); }

  function planText(plan) {
    var lines = [], meals = plan.meals || [], n = meals.length || 1, tg = plan.target;
    (plan.days || []).forEach(function (d, di) {
      var tot = sumOf(d.entries);
      if (di) lines.push('');
      lines.push((plan.mode === 'week' ? (d.label + ' ' + (d.short || '')).trim() : (plan.title || 'Meal plan') + ' - ' + (plan.sub || d.label || '')).toUpperCase());
      if (tg && (plan.mode !== 'week' || !di)) lines.push('Target: ' + n0(tg.k) + ' cal, P ' + n0(tg.p) + ' g, C ' + n0(tg.c) + ' g, F ' + n0(tg.f) + ' g');
      meals.forEach(function (name, i) {
        var list = inMeal(d.entries, i, n);
        if (!list.length) return;
        lines.push('', name + ' (' + n0(sumOf(list).k) + ' cal)');
        list.forEach(function (e) { lines.push('- ' + e.n + (e.amount ? ' - ' + e.amount : '')); });
      });
      lines.push('', 'Total: ' + n0(tot.k) + ' cal, P ' + g1(tot.p) + ' g, C ' + g1(tot.c) + ' g, F ' + g1(tot.f) + ' g');
    });
    return lines.join('\n');
  }

  // ------------------------------------------------------------------ shopping list
  // list = { title, sub, aisles: [{ name, rows: [{ n, text, from, done }] }], extras: [{ t, done }], staples: [{ w, done }], recipes: [names] }
  function box(done) { return '<span class="box">' + (done ? '✓' : '') + '</span>'; }
  function shopping(list, o) {
    o = o || {};
    var body = '<h1>' + esc(list.title || 'Shopping list') + '</h1><p class="sub">' + esc(list.sub || '') + '</p>';
    if (list.recipes && list.recipes.length) body += '<p class="sm" style="margin:0 0 6pt">Includes: ' + list.recipes.map(esc).join(', ') + '</p>';
    body += '<div class="cols">';
    (list.aisles || []).forEach(function (a) {
      if (!a.rows || !a.rows.length) return;
      body += '<div class="aisle"><h2>' + esc(a.name) + '</h2>' + a.rows.map(function (r) {
        return '<div class="row' + (r.done ? ' done' : '') + '">' + box(r.done) + '<span class="n">' + esc(r.n) + (r.from ? '<span class="f">' + esc(r.from) + '</span>' : '') + '</span>' + (r.text ? '<span class="a">' + esc(r.text) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    });
    if (list.extras && list.extras.length) body += '<div class="aisle"><h2>Also</h2>' + list.extras.map(function (x) { return '<div class="row' + (x.done ? ' done' : '') + '">' + box(x.done) + '<span class="n">' + esc(x.t) + '</span></div>'; }).join('') + '</div>';
    if (list.staples && list.staples.length) body += '<div class="aisle cup"><h2>Check your cupboard</h2>' + list.staples.map(function (s) { return '<div class="row' + (s.done ? ' done' : '') + '">' + box(s.done) + '<span class="n">' + esc(s.w) + '</span></div>'; }).join('') + '</div>';
    body += '</div>' + footer('amounts are what the recipes need, rounded up');
    return page({ title: (list.title || 'Shopping list') + ' - ' + (list.sub || ''), paper: o.paper, body: body, css: CSS_SHOP });
  }

  // ------------------------------------------------------------------ one recipe
  // card = { name, servings (what it is scaled to), time: 'Prep 5 min, cook 20 min' | '', per: { k, p, c, f }, tags: [words], lines: [{ n, amount }], steps: [{ t, s: 'text for a timer' }], staples: [words], note }
  function recipe(card, o) {
    o = o || {};
    var per = card.per || {}, body = '<h1>' + esc(card.name) + '</h1><div class="meta">' + (card.time ? '<span>' + esc(card.time) + '</span>' : '') + '<span>Makes ' + esc(card.servings) + '</span>' + (card.tags && card.tags.length ? '<span>' + card.tags.map(esc).join(' · ') + '</span>' : '') + '</div>';
    body += '<table class="nut avoid"><tr><th>Calories</th><th>Protein</th><th>Carbs</th><th>Fat</th></tr><tr><td>' + n0(per.k) + '</td><td>' + g1(per.p) + ' g</td><td>' + g1(per.c) + ' g</td><td>' + g1(per.f) + ' g</td></tr></table><p class="sm" style="margin:-4pt 0 6pt">Per serving.</p>';
    body += '<div class="two"><div><h2>Ingredients</h2><ul class="ing">' + (card.lines || []).map(function (l) { return '<li><span>' + esc(l.n) + '</span><span class="a">' + esc(l.amount) + '</span></li>'; }).join('') + '</ul>' +
      (card.staples && card.staples.length ? '<p class="sm" style="margin:6pt 0 0">From the cupboard: ' + card.staples.map(esc).join(', ') + '.</p>' : '') + '</div>' +
      '<div><h2>Steps</h2>' + (card.steps && card.steps.length ? '<ol class="steps">' + card.steps.map(function (s) { return '<li>' + esc(s.t) + (s.s ? ' <span class="tm">' + esc(s.s) + '</span>' : '') + '</li>'; }).join('') + '</ol>' : '<p class="sm">No steps written.</p>') + '</div></div>';
    if (card.note) body += '<p class="sm" style="margin-top:8pt">' + esc(card.note) + '</p>';
    body += footer('calories and macros from the foods listed');
    return page({ title: card.name, paper: o.paper, body: body, css: CSS_RECIPE });
  }
  function recipeText(card) {
    var lines = [String(card.name).toUpperCase(), (card.time ? card.time + ' · ' : '') + 'Makes ' + card.servings, 'Per serving: ' + n0((card.per || {}).k) + ' cal, P ' + g1((card.per || {}).p) + ' g, C ' + g1((card.per || {}).c) + ' g, F ' + g1((card.per || {}).f) + ' g', '', 'INGREDIENTS'];
    (card.lines || []).forEach(function (l) { lines.push('- ' + l.n + (l.amount ? ' - ' + l.amount : '')); });
    if (card.staples && card.staples.length) lines.push('From the cupboard: ' + card.staples.join(', ') + '.');
    if (card.steps && card.steps.length) { lines.push('', 'STEPS'); card.steps.forEach(function (s, i) { lines.push((i + 1) + '. ' + s.t + (s.s ? ' (' + s.s + ')' : '')); }); }
    if (card.note) lines.push('', card.note);
    return lines.join('\n');
  }

  // ------------------------------------------------------------------ workout logbook sheets
  // sheets: one sheet or an array of them (every sheet starts on a new page)
  // sheet = { title, sub, stats, fields: ['Date', ...], values: { Date: '...' }, unit: 'lbs' | 'kg', cols: set columns, filled: bool, notes: bool,
  //           exercises: [{ name, target, note, last, cardio, pr, sets: [{ w, r, t }] }] }
  //   blank:  a box for the weight and a box for the reps for every set the exercise plans (t = a one-letter set type, printed in the corner of the box);
  //           the columns it does not plan are shaded; "last" is a small line of what was lifted last time; a cardio exercise gets miles and minutes
  //   filled: the sets that were done ("135 × 8", the set type as a small letter beside it), a PR marked; a cardio exercise is one line ("30 min · 1.5 mi")
  var TYPE_NAME = { W: 'warm-up', D: 'drop set', F: 'to failure', S: 'super set' };
  function cardioLine(sets) {
    return (sets || []).map(function (s) {
      var m = nz(s.r), mi = nz(s.w);
      return (m ? g1(m) + ' min' : '') + (mi ? (m ? ' · ' : '') + g1(mi) + ' mi' : '');
    }).filter(function (t) { return t; }).join('   ');
  }
  function sheetHtml(sheet) {
    var ex = sheet.exercises || [], filled = !!sheet.filled, max = filled ? 12 : 8, unit = sheet.unit || 'lbs', cols = (sheet.cols | 0) || 0, used = {}, body, i, k;
    ex.forEach(function (e) { var n = e.cardio ? 0 : (e.sets || []).length; if (n > cols) cols = n; });
    cols = Math.max(3, Math.min(max, cols));
    body = '<section class="sheet"><h1>' + esc(sheet.title || 'Workout log') + '</h1><p class="sub">' + esc(sheet.sub || '') + '</p>';
    if (sheet.stats) body += '<p class="meta">' + esc(sheet.stats) + '</p>';
    if (sheet.fields && sheet.fields.length) body += '<div class="fields">' + sheet.fields.map(function (f) { return '<span><b>' + esc(f) + (sheet.values && sheet.values[f] ? ':</b> ' + esc(sheet.values[f]) : ':</b>') + '</span>'; }).join('') + '</div>';
    body += '<table class="wk' + (filled ? '' : ' blank') + '"><colgroup><col class="ce">';
    for (i = 0; i < (filled ? cols : cols * 2); i++) body += '<col>';
    body += '</colgroup><thead><tr><th class="e"' + (filled ? '' : ' rowspan="2"') + '>Exercise</th>';
    for (i = 1; i <= cols; i++) body += '<th class="c"' + (filled ? '' : ' colspan="2"') + '>Set ' + i + '</th>';
    body += '</tr>';
    if (!filled) { body += '<tr>'; for (i = 0; i < cols; i++) body += '<th class="u">' + esc(unit) + '</th><th class="u">reps</th>'; body += '</tr>'; }
    body += '</thead><tbody>';
    ex.forEach(function (e) {
      var sets = e.sets || [], planned, s;
      body += '<tr class="avoid"><td class="e"><b>' + esc(e.name || '') + (e.pr ? '<span class="pr">PR</span>' : '') + '</b>' +
        (e.target ? '<span class="sm">' + esc(e.target) + '</span>' : '') + (e.note ? '<span class="sm">' + esc(e.note) + '</span>' : '') +
        (!filled && e.last ? '<span class="last">' + esc(e.last) + '</span>' : '') + '</td>';
      if (filled && e.cardio) { body += '<td class="cardio" colspan="' + cols + '">' + esc(cardioLine(sets)) + '</td></tr>'; return; }
      for (i = 0; i < cols; i++) {
        s = sets[i];
        if (s && s.t) used[s.t] = 1;
        if (filled) { body += '<td class="set">' + (s ? esc(s.w) + ' × ' + esc(s.r) + (s.t ? '<sup class="ty">' + esc(s.t) + '</sup>' : '') : '') + '</td>'; continue; }
        planned = e.cardio ? i === 0 : (!e.name ? true : i < sets.length);
        body += '<td class="w' + (planned ? '' : ' na') + '">' + (s && s.t ? '<i class="ty">' + esc(s.t) + '</i>' : '') + (e.cardio && i === 0 ? '<small>mi</small>' : '') + '</td>' +
          '<td class="r' + (planned ? '' : ' na') + '">' + (e.cardio && i === 0 ? '<small>min</small>' : '') + '</td>';
      }
      body += '</tr>';
    });
    if (!ex.length) body += '<tr><td colspan="' + ((filled ? cols : cols * 2) + 1) + '" class="sm">No exercises</td></tr>';
    body += '</tbody></table>';
    k = Object.keys(used).filter(function (t) { return TYPE_NAME[t]; });
    if (k.length) body += '<p class="sm leg">' + k.map(function (t) { return '<b>' + esc(t) + '</b> ' + TYPE_NAME[t]; }).join(' · ') + '</p>';
    if (sheet.notes !== false) body += '<div class="avoid"><h2>Notes</h2><div class="lines"><div></div><div></div></div></div>';
    return body + footer('') + '</section>';
  }
  function workout(sheets, o) {
    var list = Array.isArray(sheets) ? sheets : [sheets], first = list[0] || {};
    o = o || {};
    return page({ title: (first.title || 'Workout log') + (first.sub ? ' - ' + first.sub : '') + (list.length > 1 ? ' (+' + (list.length - 1) + ' more)' : ''), paper: o.paper, landscape: true, body: list.map(sheetHtml).join(''), css: CSS_WORK });
  }
  function workoutText(sheets) {
    var out = [];
    (Array.isArray(sheets) ? sheets : [sheets]).forEach(function (sh, n) {
      var vals = sh.values || {}, ks = Object.keys(vals).filter(function (k) { return vals[k]; });
      if (n) out.push('');
      out.push((sh.title || 'Workout') + (sh.sub ? ' - ' + sh.sub : ''));
      if (ks.length) out.push(ks.map(function (k) { return k + ': ' + vals[k]; }).join(' · '));
      if (sh.stats) out.push(sh.stats);
      out.push('');
      (sh.exercises || []).forEach(function (e) {
        var sets = e.sets || [];
        if (sh.filled) out.push('• ' + e.name + ': ' + (e.cardio ? cardioLine(sets) : sets.map(function (s) { return s.w + ' × ' + s.r + (s.t ? ' ' + s.t : ''); }).join(', ')) + (e.pr ? '  (PR)' : ''));
        else out.push('• ' + (e.name || '') + (e.target ? ' - ' + e.target : '') + (e.last ? '  [' + e.last + ']' : ''));
      });
    });
    return out.join('\n');
  }

  root.SICPRINT = { esc: esc, page: page, mealPlan: mealPlan, planText: planText, shopping: shopping, recipe: recipe, recipeText: recipeText, workout: workout, workoutText: workoutText, paperName: paperName, CSS: CSS };
})(typeof window !== 'undefined' ? window : globalThis);
