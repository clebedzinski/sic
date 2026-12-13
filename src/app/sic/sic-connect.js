/* ============================================================================================
   SIC connections (v0.9.0): getting your food and body numbers in and out, honestly.
     Settings > Connections    import a file, export everything, export a spreadsheet, what is and is not possible with MyFitnessPal and Health Connect
     Import window             a MyFitnessPal-style calorie CSV, a weight / body-measurement CSV, or a SIC health file (sic.health/1); it says what it found BEFORE it
                               changes anything, asks how to treat days you already have, and the whole import can be undone
     Export                    ONE documented JSON file with the food diary, recipes, your foods, body log, targets, meal names and training history
                               (the base for anything that wants to read your data later), or a CSV of the diary / body log for a spreadsheet
     "Let's get you connected" a first-launch card: bring in a file, set targets, or skip it ("Not now" / "Don't ask again"); a switch in Settings turns it off or on
   What it does NOT do, and says so: there is no live link to MyFitnessPal (it has no way for other apps to read a diary). Health Connect has its own file since 0.26.0 (sic-hc.js, Android 14+ app only).
   Engine: sic-health.js (SICHEALTH). Stores: SIC.diary (sic-diary.js), SIC.bodylog (sic-body.js).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h, H = window.SICHEALTH, S = SIC.diary, FD = SIC.food, DI = window.SICDIARY;
  if (!H || !S || !DI) return;
  var IMP = 'sicConnImport', CARD = 'sicConnect', MAX_BYTES = 12 * 1024 * 1024, SHOW_TEXT = 60000;
  SIC.cfg.def('connectAsk', true); SIC.cfg.def('connectSkips', 0); SIC.cfg.def('connectLast', 0);

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function BD() { return SIC.bodylog && SIC.bodylog.importList ? SIC.bodylog : null; }
  function n0(v) { return String(Math.round(v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function plural(n, one, many) { return n0(n) + ' ' + (n === 1 ? one : many); }
  function dayText(d) { var p = String(d).split('-'); return MON[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; }
  function history() { try { return (window.appState && window.appState.history) || []; } catch (e) { return []; } }
  function tsOf(rec) { try { return typeof window.historyTs === 'function' ? window.historyTs(rec) : rec.ts; } catch (e) { return rec && rec.ts; } }
  function imperial() { return SIC.cfg.get('foodUnits') !== 'metric'; }
  function lb(kg) { return Math.round(kg / 0.45359237 * 10) / 10; }
  function closeSettings() { try { if (typeof window.toggleSettingsModal === 'function' && !$('settingsModal').classList.contains('hidden')) window.toggleSettingsModal(); } catch (e) {} }
  function ago(ts) {
    var d = Math.floor((Date.now() - ts) / 86400000);
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? d + ' days ago' : dayText(DI.today(new Date(ts)));
  }

  // ------------------------------------------------------------------ what SIC holds, and the health file
  function counts() {
    var days = S.allDays(), nd = 0, ne = 0, cfg = S.cfg.get();
    Object.keys(days).forEach(function (d) { var x = days[d]; if (x && x.e && x.e.length) { nd++; ne += x.e.length; } });
    return { days: nd, entries: ne, planDays: Object.keys(PS() ? SIC.planStore.allDays() : {}).length, body: BD() ? SIC.bodylog.count() : 0, recipes: cfg.recipes.length, foods: cfg.custom.length, sessions: history().length };
  }
  function countsText(c) {
    var bits = [];
    if (c.days) bits.push(plural(c.days, 'day', 'days') + ' of food');
    if (c.planDays) bits.push(plural(c.planDays, 'planned day', 'planned days'));
    if (c.body) bits.push(plural(c.body, 'body entry', 'body entries'));
    if (c.recipes) bits.push(plural(c.recipes, 'recipe', 'recipes'));
    if (c.foods) bits.push(plural(c.foods, 'food of yours', 'foods of yours'));
    if (c.sessions) bits.push(plural(c.sessions, 'workout', 'workouts'));
    return bits.length ? bits.join(' · ') : 'Nothing logged yet';
  }
  function PS() { return !!(SIC.planStore && SIC.planStore.allDays && SIC.planStore.importDays); }          // the meal plan (0.9.1)
  function build() {
    var cfg = S.cfg.get();
    return H.build({ app: { version: SIC.version }, profile: cfg.profile, targets: cfg.targets, meals: cfg.meals, body: BD() ? SIC.bodylog.all() : [], days: S.allDays(), plan: PS() ? SIC.planStore.allDays() : {}, foods: cfg.custom, recipes: cfg.recipes, training: H.sessions(history(), tsOf) });
  }
  function snapshot() { return { diary: S.exportAll(), body: BD() ? SIC.bodylog.all() : [], plan: PS() ? SIC.planStore.allDays() : {} }; }
  function restore(snap) {
    S.importAll(snap.diary, 'replace');
    if (PS()) { SIC.planStore.wipe(); SIC.planStore.importDays(snap.plan || {}, 'replace'); }
    if (BD()) { SIC.bodylog.wipe(); SIC.bodylog.importList(snap.body, 'overwrite'); }
    SIC.emit('food:changed'); if (FD && FD.render) FD.render();
  }

  // ------------------------------------------------------------------ reading what was given
  function defaultWeightUnit() { return imperial() ? 'lb' : 'kg'; }
  // text -> { kind: 'none' | 'json' | 'csv' | 'other', ok, error, warnings, parsed (json) | table (csv), summary }
  function analyze(text, o) {
    o = o || {};
    var t = String(text == null ? '' : text).replace(/^﻿/, ''), res = { kind: 'none', ok: false, error: '', warnings: [], summary: '' }, p, tb, nd, ne, i, days, keys;
    if (!t.trim()) return res;
    if (/^\s*</.test(t)) { res.kind = 'other'; res.error = 'This looks like a SIC workout export (XML). Workouts are imported in Settings > Saving & data. This window is for food and body data.'; return res; }
    if (/^\s*[\[{]/.test(t)) {
      res.kind = 'json'; p = H.parseJson(t);
      if (!p.ok) {
        res.error = /"(history|routines|personalRecords)"\s*:/.test(t.slice(0, 6000)) && /"sic\.health\//.test(t.slice(0, 6000)) === false
          ? 'This looks like a SIC workout backup. Workouts are imported in Settings > Saving & data. This window is for food and body data.' : p.error;
        return res;
      }
      res.parsed = p; res.summary = H.summarize(p);
      if (!res.summary && !p.data.targets && !p.data.profile && !(p.data.meals && p.data.meals.length)) { res.error = 'This SIC health file has no food, body or recipe data in it.'; return res; }
      if (p.counts.sessions) res.warnings.push('The ' + plural(p.counts.sessions, 'workout', 'workouts') + ' in this file are for reference. Workouts are restored with SIC\'s own backup (Settings > Saving & data).');
      res.ok = true;
      return res;
    }
    res.kind = 'csv'; tb = H.readTable(t, { weightUnit: o.weightUnit || defaultWeightUnit(), meals: S.cfg.meals() });
    res.table = tb; res.warnings = tb.warnings.slice();
    if (!tb.ok) { res.error = (tb.warnings[0] || 'This file could not be read.') + ' SIC needs a column called Date and either Calories or a body measurement such as Weight.'; res.warnings = []; return res; }
    res.ok = true; keys = Object.keys(tb.nutrition.days).sort(); nd = 0; ne = 0;
    keys.forEach(function (d) { var e = tb.nutrition.days[d].e.length; if (e) { nd++; ne += e; } });
    res.summary = [ne ? plural(ne, 'food entry', 'food entries') + ' on ' + plural(nd, 'day', 'days') : '', tb.body.length ? plural(tb.body.length, 'body entry', 'body entries') : ''].filter(Boolean).join(', ');
    if (!res.summary) { res.ok = false; res.error = 'No usable rows were found in this file.'; }
    return res;
  }
  var FIELD = { kg: 'weight', bf: 'body fat', mu: 'muscle', wa: 'waist', sl: 'sleep', st: 'steps', hr: 'resting pulse' };
  function bodyFields(list) { var seen = {}; list.forEach(function (r) { Object.keys(FIELD).forEach(function (k) { if (r[k] != null) seen[k] = 1; }); }); return Object.keys(FIELD).filter(function (k) { return seen[k]; }).map(function (k) { return FIELD[k]; }); }
  function overlapDays(days) { var n = 0; Object.keys(days || {}).forEach(function (d) { if (S.entries(d).length) n++; }); return n; }
  function overlapBody(list) { var n = 0; if (!BD()) return 0; (list || []).forEach(function (r) { if (SIC.bodylog.get(r.d)) n++; }); return n; }

  // ------------------------------------------------------------------ doing the import
  // a = analyze() result, o = { dayMode: 'skip' | 'replace' | 'add', bodyMode: 'merge' | 'overwrite', setMode: 'fill' | 'file' }
  function apply(a, o) {
    o = o || {};
    var res = { days: 0, entries: 0, skippedDays: 0, body: { added: 0, updated: 0, skipped: 0 }, recipes: 0, foods: 0, settings: [] }, days, body, d, mine, cfg = S.cfg.get(), r, R = window.SICREC, plan;
    if (!a || !a.ok) return null;
    var dayMode = o.dayMode || 'skip', bodyMode = o.bodyMode || 'merge', setMode = o.setMode || 'fill';
    if (a.kind === 'csv') { days = a.table.nutrition.days; body = a.table.body; }
    else {
      d = a.parsed.data;
      if (d.meals && d.meals.length && setMode === 'file') { S.cfg.setMeals(d.meals); res.settings.push('meal names'); }
      mine = S.cfg.meals(); days = {};
      Object.keys(d.days).forEach(function (k) {                               // meals are matched by NAME, so a different meal setup still lands in the right meal
        var x = d.days[k];
        days[k] = { w: x.w, n: x.n, e: x.e.map(function (e) { var c = {}, q; for (q in e) c[q] = e[q]; if (d.meals && d.meals[e.s]) c.s = H.mealSlot(d.meals[e.s], mine); return c; }) };
      });
      body = d.body;
      if (d.targets && (setMode === 'file' || !cfg.targets)) { S.cfg.set({ targets: d.targets }); res.settings.push('daily targets'); }
      if (d.profile && typeof d.profile === 'object' && (setMode === 'file' || !cfg.profile)) { S.cfg.set({ profile: d.profile }); res.settings.push('your profile'); }
      (d.recipes || []).forEach(function (x) { if (!cfg.recipes.some(function (y) { return y.id === x.id; })) { S.addRecipe(R && R.clean ? R.clean(x) : x); res.recipes++; } });
      (d.foods || []).forEach(function (x) { if (!cfg.custom.some(function (y) { return y.id === x.id; })) { S.addCustom(JSON.parse(JSON.stringify(x))); res.foods++; } });
    }
    r = S.importDays(days, dayMode); res.days = r.days; res.entries = r.entries; res.skippedDays = r.skipped;
    if (a.kind !== 'csv' && PS() && a.parsed.data.plan && Object.keys(a.parsed.data.plan).length) {
      plan = {};
      Object.keys(a.parsed.data.plan).forEach(function (k) {
        plan[k] = { e: a.parsed.data.plan[k].e.map(function (e) { var c = {}, q; for (q in e) c[q] = e[q]; if (a.parsed.data.meals && a.parsed.data.meals[e.s]) c.s = H.mealSlot(a.parsed.data.meals[e.s], S.cfg.meals()); return c; }) };
      });
      r = SIC.planStore.importDays(plan, dayMode); res.planDays = r.days; res.planEntries = r.entries; res.skippedPlan = r.skipped;
    }
    if (body && body.length && BD()) res.body = SIC.bodylog.importList(body, bodyMode);
    SIC.emit('food:changed');
    if (FD && FD.render) { try { FD.render(); } catch (e) { SIC.err(e, 'food render'); } }
    return res;
  }
  function resultLines(r) {
    var l = [];
    if (r.entries) l.push('Added ' + plural(r.entries, 'food entry', 'food entries') + ' on ' + plural(r.days, 'day', 'days') + '.');
    if (r.planEntries) l.push('Added ' + plural(r.planEntries, 'planned meal', 'planned meals') + ' on ' + plural(r.planDays, 'day', 'days') + ' to your meal plan.');
    if (r.skippedPlan) l.push(plural(r.skippedPlan, 'planned day was', 'planned days were') + ' left as they were because SIC already had a plan for them.');
    if (r.skippedDays) l.push(plural(r.skippedDays, 'day was', 'days were') + ' left as they were because SIC already had food on them.');
    if (r.body.added || r.body.updated) l.push('Body log: ' + (r.body.added ? plural(r.body.added, 'entry', 'entries') + ' added' : '') + (r.body.added && r.body.updated ? ', ' : '') + (r.body.updated ? plural(r.body.updated, 'day', 'days') + ' filled in' : '') + '.');
    else if (r.body.skipped) l.push('Body log: nothing new to add.');
    if (r.recipes) l.push('Added ' + plural(r.recipes, 'recipe', 'recipes') + '.');
    if (r.foods) l.push('Added ' + plural(r.foods, 'food of yours', 'foods of yours') + '.');
    if (r.settings.length) l.push('Also set: ' + r.settings.join(', ') + '.');
    if (!l.length) l.push('Nothing was added: everything in the file was already in SIC.');
    return l;
  }

  // ------------------------------------------------------------------ exporting
  function stamp() { return DI.today(); }
  function exportJson() {
    var text = H.stringify(build()), name = 'sic-health-' + stamp() + '.json', ok = SIC.saveFile(name, 'application/json', text);
    if (ok) SIC.cfg.set('connectLast', Date.now());
    return ok;
  }
  function exportCsv(kind) {
    var text, name;
    if (kind === 'body') { text = H.csvBody(BD() ? SIC.bodylog.all() : []); name = 'sic-body-log-' + stamp() + '.csv'; }
    else { text = H.csvNutrition(S.allDays(), S.cfg.meals()); name = 'sic-food-diary-' + stamp() + '.csv'; }
    return SIC.saveFile(name, 'text/csv', text);
  }
  function openExport() {
    var c = counts();
    SIC.choose({ title: 'Export your health data', message: h(countsText(c)) + '. One file with your food diary, recipes, your own foods, body log, targets, meal names and workout history.', options: [
      { label: 'Save as a file', sub: 'sic-health-' + stamp() + '.json', value: 'save', kind: 'primary' },
      { label: 'Share', sub: 'Send it to another app', value: 'share' },
      { label: 'Copy the text', value: 'copy' }
    ] }, function (v) {
      var text;
      if (v === 'save') { if (!exportJson()) SIC.toast('Could not save the file'); }
      else if (v === 'share' || v === 'copy') {
        text = H.stringify(build());
        if (v === 'share') { if (SIC.share('SIC health data', text)) SIC.cfg.set('connectLast', Date.now()); }
        else if (SIC.copy(text)) { SIC.cfg.set('connectLast', Date.now()); SIC.toast('Copied to the clipboard'); }
      }
    });
  }
  function openCsv() {
    SIC.choose({ title: 'Export for a spreadsheet', message: 'A CSV file opens in Excel, Google Sheets or Numbers, and SIC can read it back in.', options: [
      { label: 'Food diary', sub: 'Date, meal, food, calories, protein, carbs, fat, water', value: 'food', kind: 'primary' },
      { label: 'Body log', sub: 'Date, weight, body fat, muscle, waist, sleep, steps, resting pulse', value: 'body' }
    ] }, function (v) { if (v) { if (!exportCsv(v)) SIC.toast('Could not save the file'); } });
  }

  // ------------------------------------------------------------------ the import window
  var ui = null;
  function openImport(text, name) {
    var m = SIC.modal(IMP, 'Import a file', '', { z: 128, icon: 'fa-file-import' });
    ui = { text: '', name: '', res: null, wUnit: defaultWeightUnit(), dayMode: 'skip', bodyMode: 'merge', setMode: 'fill', done: null, timer: 0 };
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.addEventListener('click', onImpClick);
      m.addEventListener('input', onImpInput);
      m.addEventListener('change', onImpChange);
    }
    drawImport();
    SIC.openModal(IMP);
    if (text) setText(text, name || '');
  }
  function drawImport() {
    var b = SIC.body(IMP);
    if (!b) return;
    b.innerHTML = '<p class="sic-fhint">Bring in a calorie diary, a weight or body-measurement log, or a SIC health file. SIC reads <b>.csv</b> and <b>.json</b>. Nothing leaves your phone.</p>' +
      '<div class="flex items-center gap-2 mb-2"><label class="sic-filebtn themed-input" style="position:relative"><input type="file" data-ci-file accept=".csv,.json,.txt,text/csv,application/json,text/plain,text/comma-separated-values"><i class="fa-solid fa-file-import"></i> Choose a file</label><span class="text-[11px] muted truncate" data-ci-name></span></div>' +
      '<textarea data-ci-text rows="4" spellcheck="false" autocapitalize="off" autocomplete="off" class="sic-ta" placeholder="...or paste the text of the file here" aria-label="Pasted file text"></textarea>' +
      '<div data-ci-found></div><div data-ci-opts></div>' +
      '<button type="button" class="sic-fbtn pri w-full mt-2" data-ci-go disabled>Import</button>' +
      '<p class="sic-fhint" style="margin-top:8px">SIC keeps a copy of your food and body log first, so an import can be undone.</p>' +
      '<details class="sic-fmath"><summary>Getting a file out of MyFitnessPal and other apps</summary><div class="sic-fhint" style="padding-bottom:10px">' +
      'MyFitnessPal does not let other apps read your diary, so SIC cannot connect to it directly. What it can do is export your data as CSV files. Look for <b>Export Data</b> on myfitnesspal.com (it may need Premium, and MyFitnessPal can move or change it). Import the nutrition file here, and the measurements file if you want your weight log too.<br><br>' +
      'Most other calorie counters, scale apps and spreadsheets work too. SIC looks for columns called <b>Date</b>, <b>Meal</b>, <b>Calories</b>, <b>Protein</b>, <b>Carbs</b>, <b>Fat</b>, and for body data <b>Weight</b>, <b>Body Fat</b>, <b>Muscle</b>, <b>Waist</b>, <b>Sleep</b>, <b>Steps</b>, <b>Resting Heart Rate</b>.</div></details>';
    paintFound();
  }
  function setText(text, name) {
    ui.text = String(text == null ? '' : text); ui.name = name || '';
    var b = SIC.body(IMP), ta = b && b.querySelector('[data-ci-text]'), nm = b && b.querySelector('[data-ci-name]');
    if (ta) ta.value = ui.text.length <= SHOW_TEXT ? ui.text : '';
    if (ta && ui.text.length > SHOW_TEXT) ta.placeholder = 'A large file is loaded (' + Math.round(ui.text.length / 1024) + ' KB). Choose another file or paste new text to replace it.';
    if (nm) nm.textContent = ui.name;
    reanalyze();
  }
  function reanalyze() { ui.res = analyze(ui.text, { weightUnit: ui.wUnit }); ui.done = null; paintFound(); }

  function chips(name, cur, list) {
    return '<div class="sic-lchips mb-1" data-co-group="' + name + '">' + list.map(function (x) { return '<button type="button" data-co="' + name + ':' + x[0] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + h(x[1]) + '</button>'; }).join('') + '</div>';
  }
  function paintFound() {
    var b = SIC.body(IMP), f = b && b.querySelector('[data-ci-found]'), o = b && b.querySelector('[data-ci-opts]'), go = b && b.querySelector('[data-ci-go]'), r = ui && ui.res, html = '', opts = '', tb, nd, keys, first, last, newest, d, lab;
    if (!b || !ui) return;
    if (ui.done) {
      f.innerHTML = '<div class="sic-cfound ok"><b><i class="fa-solid fa-circle-check"></i> Imported</b>' + ui.done.lines.map(function (l) { return '<div>' + h(l) + '</div>'; }).join('') + '</div>';
      o.innerHTML = '<div class="flex gap-2 mt-2"><button type="button" class="sic-fbtn flex-1" data-ci-undo><i class="fa-solid fa-clock-rotate-left"></i> Undo import</button><button type="button" class="sic-fbtn pri flex-1" data-ci-close>Done</button></div>';
      go.classList.add('hidden');
      return;
    }
    go.classList.remove('hidden');
    if (!r || r.kind === 'none') { f.innerHTML = ''; o.innerHTML = ''; go.disabled = true; go.textContent = 'Import'; return; }
    if (!r.ok) {
      f.innerHTML = '<div class="sic-cfound bad"><b><i class="fa-solid fa-triangle-exclamation"></i> This file cannot be used</b><div>' + h(r.error || 'SIC could not read it.') + '</div></div>';
      o.innerHTML = ''; go.disabled = true; go.textContent = 'Import'; return;
    }
    if (r.kind === 'json') {
      html = '<div class="sic-cfound ok"><b><i class="fa-solid fa-circle-check"></i> SIC health file</b>' + (r.summary ? '<div>' + h(r.summary) + '</div>' : '') + (r.parsed.exportedAt ? '<div class="muted">Made ' + h(String(r.parsed.exportedAt).slice(0, 10)) + (r.parsed.app && r.parsed.app.version ? ' by SIC ' + h(r.parsed.app.version) : '') + '</div>' : '');
    } else {
      tb = r.table; keys = Object.keys(tb.nutrition.days).filter(function (k) { return tb.nutrition.days[k].e.length; }).sort();
      html = '<div class="sic-cfound ok"><b><i class="fa-solid fa-circle-check"></i> ' + (tb.kind === 'both' ? 'Calorie diary and body log' : tb.kind === 'nutrition' ? 'Calorie diary' : 'Body measurements') + '</b>';
      if (keys.length) html += '<div>' + h(plural(keys.reduce(function (a, k) { return a + tb.nutrition.days[k].e.length; }, 0), 'food entry', 'food entries') + ' on ' + plural(keys.length, 'day', 'days') + ' (' + dayText(keys[0]) + (keys.length > 1 ? ' to ' + dayText(keys[keys.length - 1]) : '') + ')') + '</div>';
      if (tb.body.length) {
        newest = null; tb.body.forEach(function (x) { if (x.kg != null) newest = x; });
        html += '<div>' + h(plural(tb.body.length, 'body entry', 'body entries') + ': ' + bodyFields(tb.body).join(', ')) + '</div>';
        if (newest) html += '<div class="muted">Newest weight: ' + h(newest.kg + ' kg (' + lb(newest.kg) + ' lb) on ' + dayText(newest.d)) + '</div>';
      }
    }
    if (r.warnings && r.warnings.length) html += '<div class="muted mt-1">' + r.warnings.slice(0, 6).map(function (w) { return '&bull; ' + h(w); }).join('<br>') + '</div>';
    f.innerHTML = html + '</div>';

    // how to treat what is already in SIC
    var days = r.kind === 'csv' ? r.table.nutrition.days : r.parsed.data.days, body = r.kind === 'csv' ? r.table.body : r.parsed.data.body, ov, nb;
    if (r.kind === 'csv' && r.table.body.length && r.warnings.some(function (w) { return /no unit/.test(w); })) {
      opts += '<div class="sic-fh3" style="margin:10px 0 4px">The weights in this file are</div>' + chips('w', ui.wUnit, [['lb', 'Pounds'], ['kg', 'Kilograms']]);
    }
    if (days && Object.keys(days).length) {
      ov = overlapDays(days);
      opts += '<div class="sic-fh3" style="margin:10px 0 4px">Days SIC already has food on' + (ov ? ' <span class="muted" style="font-weight:700;text-transform:none;letter-spacing:0">(' + ov + ' of ' + Object.keys(days).length + ')</span>' : '') + '</div>' + chips('d', ui.dayMode, [['skip', 'Keep mine'], ['replace', 'Replace'], ['add', 'Add on top']]);
    }
    if (body && body.length && BD()) {
      nb = overlapBody(body);
      opts += '<div class="sic-fh3" style="margin:10px 0 4px">Body numbers for days SIC has' + (nb ? ' <span class="muted" style="font-weight:700;text-transform:none;letter-spacing:0">(' + nb + ' of ' + body.length + ')</span>' : '') + '</div>' + chips('b', ui.bodyMode, [['merge', 'Fill the gaps'], ['overwrite', 'Imported wins']]);
    }
    if (r.kind === 'json' && (r.parsed.data.targets || r.parsed.data.profile || (r.parsed.data.meals && r.parsed.data.meals.length))) {
      opts += '<div class="sic-fh3" style="margin:10px 0 4px">Targets, profile and meal names</div>' + chips('s', ui.setMode, [['fill', 'Only if I have none'], ['file', 'Use the file\'s']]);
    }
    o.innerHTML = opts;
    go.disabled = false; go.textContent = 'Import';
  }

  function onImpInput(e) {
    var t = e.target;
    if (t && t.hasAttribute && t.hasAttribute('data-ci-text')) {
      ui.text = t.value; ui.name = ''; var nm = SIC.body(IMP).querySelector('[data-ci-name]'); if (nm) nm.textContent = '';
      clearTimeout(ui.timer); ui.timer = setTimeout(reanalyze, 250);
    }
  }
  function onImpChange(e) {
    var t = e.target, f;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-ci-file')) return;
    f = t.files && t.files[0]; if (!f) return;
    if (f.size > MAX_BYTES) { SIC.toast('That file is too big (over 12 MB)'); t.value = ''; return; }
    var rd = new FileReader();
    rd.onload = function () { setText(String(rd.result || ''), f.name); };
    rd.onerror = function () { SIC.toast('Could not read that file'); };
    rd.readAsText(f);
    t.value = '';
  }
  function onImpClick(e) {
    var t = e.target.closest ? e.target.closest('[data-co],[data-ci-go],[data-ci-undo],[data-ci-close]') : null, p, snap, res, a;
    if (!t || !ui) return;
    if (t.hasAttribute('data-co')) {
      p = t.getAttribute('data-co').split(':');
      if (p[0] === 'w') { ui.wUnit = p[1]; reanalyze(); return; }
      if (p[0] === 'd') ui.dayMode = p[1]; else if (p[0] === 'b') ui.bodyMode = p[1]; else if (p[0] === 's') ui.setMode = p[1];
      t.parentNode.querySelectorAll('[data-co]').forEach(function (c) { c.classList.toggle('on', c === t); });
    } else if (t.hasAttribute('data-ci-go')) {
      a = ui.res; if (!a || !a.ok) return;
      if (ui.dayMode === 'replace' && a.kind !== 'none') {
        var dd = a.kind === 'csv' ? a.table.nutrition.days : a.parsed.data.days, ov = overlapDays(dd);
        if (ov && !ui.replaceOk) {
          SIC.choose({ title: 'Replace ' + plural(ov, 'day', 'days') + '?', message: 'The food SIC has on those days is swapped for the food in the file. You can undo the import afterwards.', options: [{ label: 'Replace them', value: 'y', kind: 'danger' }] }, function (v) { if (v === 'y') { ui.replaceOk = true; onImpClick({ target: t }); ui.replaceOk = false; } });
          return;
        }
      }
      snap = snapshot();
      try { res = apply(a, { dayMode: ui.dayMode, bodyMode: ui.bodyMode, setMode: ui.setMode }); } catch (err) { SIC.err(err, 'import'); SIC.toast('The import failed - nothing was changed'); restore(snap); return; }
      if (!res) return;
      ui.done = { lines: resultLines(res), snap: snap, res: res };
      SIC.cfg.set('connectAsk', false);
      paintFound();
    } else if (t.hasAttribute('data-ci-undo')) {
      if (ui.done && ui.done.snap) { restore(ui.done.snap); ui.done = null; SIC.toast('Import undone'); reanalyze(); }
    } else if (t.hasAttribute('data-ci-close')) SIC.closeModal(IMP);
  }

  // ------------------------------------------------------------------ Settings > Connections
  function badge(t) { return '<span class="sic-cbadge">' + h(t) + '</span>'; }
  SIC.settings.group({ id: 'connect', page: 'connect', title: 'Connections', icon: 'fa-plug', rows: [
    { id: 'connHold', type: 'html', label: 'Your health data', help: 'Food, recipes, body log, targets, workouts. All of it stays on this phone.',
      html: function () { return '<div class="text-xs font-bold">Your health data</div><div class="text-[10px] muted mt-0.5">Food, recipes, body log, targets and workouts. All of it stays on this phone; SIC never sends it anywhere.</div><div class="sic-cstat" data-conn-counts>' + h(countsText(counts())) + '</div>'; } },
    { id: 'connImport', type: 'button', label: 'Import a file', help: 'A MyFitnessPal export, a weight log from a scale app or a sheet, or a SIC health file.', btn: 'Import' },
    { id: 'connExport', type: 'button', label: 'Export everything', help: 'One file (sic.health/1): food diary, recipes, your foods, body log, targets and workouts. Keep it, move it to another phone, or give it to another tool.', btn: 'Export' },
    { id: 'connCsv', type: 'button', label: 'Export for a spreadsheet', help: 'Your food diary or body log as a CSV file.', btn: 'Choose' },
    { id: 'connMfp', type: 'html', label: 'MyFitnessPal', help: 'MyFitnessPal has no way for other apps to read your diary, so there is no live link. Export your data from MyFitnessPal and import the file here.',
      html: function () { return '<div class="text-xs font-bold">MyFitnessPal ' + badge('File import only') + '</div><div class="text-[10px] muted mt-0.5">MyFitnessPal does not let other apps read your diary, so there is no live link. Export your data from MyFitnessPal (look for Export Data on their website) and import the file here.</div>'; } },
    { id: 'connHc', type: 'html', label: 'Health Connect (Android)', help: 'Live sync with Health Connect (and through it Google Fit, Samsung Health, your watch or scale): in the Android app on Android 14 and newer.',
      html: function () { if (SIC.hc && SIC.hc.connRow) return SIC.hc.connRow(); return '<div class="flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-xs font-bold">Health Connect ' + badge('Not in this build') + '</div><div class="text-[10px] muted mt-0.5">Nothing flows in from your watch, scale or Health Connect by itself yet. If your health app can export a CSV, import it here: weight, body fat, muscle, waist, sleep, steps and resting pulse are read.</div></div><button type="button" class="switch sic-sw" disabled aria-disabled="true" aria-label="Health Connect sync is not available in this build" style="opacity:.45"><span class="dot"></span></button></div>'; } },
    { key: 'connectAsk', type: 'toggle', label: 'Show the connect screen at start', def: true, help: 'The "Let\'s get you connected" card. It shows a few times at most, and never again once you import something or tap Don\'t ask again.' }
  ] });
  SIC.settings.action('connImport', function () { closeSettings(); openImport(); });
  SIC.settings.action('connExport', function () { closeSettings(); openExport(); });
  SIC.settings.action('connCsv', function () { closeSettings(); openCsv(); });

  // ------------------------------------------------------------------ the first-launch card
  function wantAsk() { return SIC.cfg.get('connectAsk') !== false && SIC.cfg.get('foodTab') !== false && !(navigator.webdriver && !window.__SIC_FIRSTRUN__); }
  function busy() { var s = $('settingsModal'); return !!document.querySelector('.sic-modal:not(.hidden)') || !!(s && !s.classList.contains('hidden')); }
  var cardDecided = false;
  function openCard(force) {
    if (!force && !wantAsk()) return false;
    cardDecided = false;
    SIC.modal(CARD, 'Let\'s get you connected', '', { z: 150, icon: 'fa-plug' });
    var b = SIC.body(CARD);
    b.innerHTML = '<p class="sic-fhint" style="font-size:12px">SIC can keep your food and body numbers next to your training. Where are you starting from?</p>' +
      '<button type="button" class="sic-copt" data-cc="import"><i class="fa-solid fa-file-import"></i><span><b>Bring in a file</b><small>A MyFitnessPal export, a weight log, or a SIC health file</small></span></button>' +
      '<button type="button" class="sic-copt" data-cc="targets"><i class="fa-solid fa-bullseye"></i><span><b>Set my daily targets</b><small>Work out calories and macros for a cut, a bulk or maintenance</small></span></button>' +
      '<button type="button" class="sic-copt" data-cc="food"><i class="fa-solid fa-utensils"></i><span><b>Just start logging</b><small>Open the Food tab and add what you ate</small></span></button>' +
      '<div class="sic-cnote">' + (SIC.hc && SIC.hc.state() === 'ok' ? '<b>Health Connect works on this phone.</b> Steps, sleep, resting heart rate and weight can come in by themselves. MyFitnessPal has no way for other apps to read it, so for that, use a file.' : '<b>Live sync is not here yet' + (SIC.hc ? ' on this phone' : '') + '.</b> MyFitnessPal has no way for other apps to read it, and Health Connect needs the Android app on Android 14 or newer. Files are how data gets in and out here.') + ' <button type="button" class="underline font-bold" data-cc="settings">See Settings &gt; Connections</button></div>' +
      '<div class="flex gap-2"><button type="button" class="sic-fbtn flex-1" data-cc="later">Not now</button><button type="button" class="sic-fbtn flex-1" data-cc="never">Don\'t ask again</button></div>';
    if (!b.getAttribute('data-wired')) { b.setAttribute('data-wired', '1'); b.addEventListener('click', onCard); }
    SIC.openModal(CARD);
    return true;
  }
  function decide(kind) {
    cardDecided = true;
    if (kind === 'later') { var n = (parseInt(SIC.cfg.get('connectSkips'), 10) || 0) + 1; SIC.cfg.set('connectSkips', n); if (n >= 3) SIC.cfg.set('connectAsk', false); }
    else SIC.cfg.set('connectAsk', false);
  }
  function onCard(e) {
    var t = e.target.closest ? e.target.closest('[data-cc]') : null, a;
    if (!t) return;
    a = t.getAttribute('data-cc');
    decide(a === 'later' ? 'later' : 'done');
    SIC.closeModal(CARD);
    if (a === 'import') openImport();
    else if (a === 'targets') { if (SIC.targets) SIC.targets.open(); }
    else if (a === 'food') { if (FD && FD.open) FD.open(); }
    else if (a === 'settings') { if (SIC.settingsHub) SIC.settingsHub.open('connect'); }
    else if (a === 'never') SIC.toast('OK. You can turn it back on in Settings > Connections');
  }
  SIC.on('modal:close', function (id) { if (id === CARD && !cardDecided) decide('later'); });          // the X, Back or a tap outside counts as "Not now"

  var tries = 0, waitProfile = false;
  function maybeAsk() {
    if (!wantAsk()) return;
    if (busy()) { if (tries++ < 8) setTimeout(maybeAsk, 3000); return; }
    openCard(false);
  }
  SIC.on('tour:end', function () { if (waitProfile) { waitProfile = false; setTimeout(maybeAsk, 900); } });
  SIC.on('modal:close', function (id) { if (id === 'sicExp' && waitProfile) { waitProfile = false; setTimeout(maybeAsk, 900); } });   // the welcome question comes first
  SIC.ready(function () {
    setTimeout(function () {
      try {
        if (!wantAsk()) return;
        if (!SIC.cfg.get('expAsked')) { waitProfile = true; return; }
        maybeAsk();
      } catch (e) { SIC.err(e, 'connect card'); }
    }, 1800);
  });

  SIC.connect = {
    build: build, counts: counts, summary: function () { var l = SIC.cfg.get('connectLast'); return l ? 'Last export ' + ago(l) : 'Import & export'; },
    analyze: analyze, apply: apply, snapshot: snapshot, restore: restore, openImport: openImport, openExport: openExport, openCsv: openCsv, exportJson: exportJson, exportCsv: exportCsv, ask: function (force) { return openCard(!!force); },
    resultLines: resultLines
  };
})();
