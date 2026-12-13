/* ============================================================================================
   SIC daily targets window (v0.9.0)  -  "how many calories and how much protein, carbs and fat should I eat?"
     Calculate for me   sex, age, height, weight, body fat (blank = an estimate, flagged), activity, goal (cut / maintain / bulk) + pace -> SICNUTRI.plan
     Type my own        four numbers, with a check that the macros add up to the calories
   Saved into SIC.diary.cfg  { profile, targets: { kcal, p, c, f, mode, goal, pct, maint, bmr } }.   SIC.targets.adjust(kcal) applies a weekly check-in nudge.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h, N = window.SICNUTRI, ID = 'sicTargets';
  var st = null;

  function S() { return SIC.diary; }
  function imperial() { return SIC.cfg.get('foodUnits') !== 'metric'; }
  function n0(v) { return String(Math.round(v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function routineGoal() { try { var r = appState.routines[appState.activeRoutineId]; return N.goalFromPhase(r && r.wizard && r.wizard.nutrition); } catch (e) { return 'maintain'; } }
  function routinePhase() { try { var r = appState.routines[appState.activeRoutineId]; return (r && r.wizard && r.wizard.nutrition) || ''; } catch (e) { return ''; } }
  function bodyKg() { try { return SIC.bodylog && SIC.bodylog.latestKg ? SIC.bodylog.latestKg() : 0; } catch (e) { return 0; } }
  function targets() { var t = S().cfg.get().targets; return t && t.kcal > 0 ? t : null; }

  // ------------------------------------------------------------------ state
  function load() {
    var c = S().cfg.get(), saved = c.profile, t = c.targets, p = {}, k, d = N.defaults(), own;
    for (k in d) p[k] = d[k];
    if (saved) for (k in saved) if (saved[k] != null) p[k] = saved[k];
    if (!saved) { p.goal = routineGoal(); p.weightKg = bodyKg() > 0 ? bodyKg() : 0; }                  // the weight starts blank unless your body log has one: a made-up weight must never become a plan
    if (!N.GOALS[p.goal]) p.goal = 'maintain';
    if (p.pct == null || !isFinite(+p.pct)) p.pct = N.GOALS[p.goal].pct;
    own = t ? { k: t.kcal, p: t.p, c: t.c, f: t.f } : { k: '', p: '', c: '', f: '' };
    st = { mode: t && t.mode === 'own' ? 'own' : 'auto', p: p, own: own, startKg: p.weightKg, logW: !(bodyKg() > 0), fromRoutine: !saved && !!routinePhase(), askGoal: false };   // the eating phase was already answered in the Routine Builder: do not ask again
  }
  function input() {
    var p = st.p;
    return { sex: p.sex, age: p.age, heightCm: p.heightCm, weightKg: p.weightKg, bfPct: p.bfPct, activity: p.activity, goal: p.goal, pct: p.pct };
  }
  function valid() { var w = +st.p.weightKg; return w >= 30 && w <= 300; }
  function perWeek(plan) {                                                           // how fast the weight should move at this target
    var d = (plan.kcal - plan.maintenance) * 7 / 7700;                              // kg a week (about 7,700 kcal per kg of body weight)
    return d;
  }
  function weekText(kg) {
    var a = Math.abs(kg);
    if (a < 0.05) return '';
    return imperial() ? 'about ' + r1(N.kgToLb(a)) + ' lb a week' : 'about ' + (Math.round(a * 100) / 100) + ' kg a week';
  }

  // ------------------------------------------------------------------ the window
  function chip(attr, val, label, on, sub) {
    return '<button type="button" class="sic-fchip' + (on ? ' on' : '') + '" data-' + attr + '="' + h(val) + '" aria-pressed="' + (!!on) + '">' + h(label) + (sub ? '<span class="sub">' + h(sub) + '</span>' : '') + '</button>';
  }
  function fld(label, attrs, val, extra) {
    return '<label class="sic-ffld"><span>' + label + '</span><input type="number" step="any" min="0" inputmode="decimal" ' + attrs + ' value="' + h(val) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"' + (extra || '') + '></label>';
  }
  var PACE = { cut: [[-0.10, 'Gentle'], [-0.15, 'Steady'], [-0.20, 'Standard'], [-0.25, 'Fast']], bulk: [[0.05, 'Lean'], [0.10, 'Standard'], [0.15, 'Quick']] };

  function open() {
    var m = SIC.modal(ID, 'Daily targets', '', { z: 130, icon: 'fa-bullseye' });
    load();
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.addEventListener('click', onClick); m.addEventListener('input', onInput); m.addEventListener('change', onInput);
    }
    draw(); SIC.openModal(ID);
  }
  function draw() {
    var b = SIC.body(ID), p = st.p, g = N.GOALS, ft = N.cmToFtIn(p.heightCm), imp = imperial(), has = !!targets(), o;
    if (!b) return;
    o = '<div class="sic-ftabs mb-3" role="tablist"><button type="button" role="tab" data-mode="auto" aria-selected="' + (st.mode === 'auto') + '" class="' + (st.mode === 'auto' ? 'on' : '') + '">Calculate for me</button><button type="button" role="tab" data-mode="own" aria-selected="' + (st.mode === 'own') + '" class="' + (st.mode === 'own' ? 'on' : '') + '">Type my own</button></div>' +
      (st.fromRoutine && !st.askGoal ?
        '<div class="sic-fhint" data-goalline style="margin:0 0 6px"><b>Aiming for: ' + h(g[p.goal].label) + '</b> (the eating phase you picked in the Routine Builder) <button type="button" data-askgoal class="sic-flink" style="text-decoration:underline;font-weight:800;background:none;border:0;color:inherit;padding:0 0 0 4px">Change</button></div><p class="sic-fhint" data-goalhint style="display:none">' + h(g[p.goal].blurb) + '</p>' :
        '<span class="sic-ffld"><span>What are you aiming for?</span></span><div class="sic-fslots" style="flex-wrap:wrap;overflow:visible">' + ['cut', 'maintain', 'bulk'].map(function (k) { return chip('goal', k, g[k].label, p.goal === k); }).join('') + '</div>' +
        '<p class="sic-fhint" data-goalhint>' + h(g[p.goal].blurb) + '</p>');
    if (st.mode === 'auto') {
      o += '<div data-pacebox>' + paceHtml() + '</div>' +
        '<span class="sic-ffld"><span>Sex</span></span><div class="sic-fslots">' + chip('sex', 'm', 'Male', p.sex === 'm') + chip('sex', 'f', 'Female', p.sex === 'f') + '</div>' +
        '<div class="sic-fgrid" style="grid-template-columns:repeat(' + (imp ? 3 : 2) + ',1fr)">' + fld('Age', 'data-t="age"', p.age) + (imp ? fld('Feet', 'data-t="ft"', ft.ft) + fld('Inches', 'data-t="in"', ft.inch) : fld('Height (cm)', 'data-t="cm"', Math.round(p.heightCm))) + '</div>' +
        '<div class="sic-fgrid">' + fld('Weight (' + (imp ? 'lb' : 'kg') + ')', 'data-t="wt"', p.weightKg > 0 ? (imp ? r1(N.kgToLb(p.weightKg)) : r1(p.weightKg)) : '', ' placeholder="Type yours"') + fld('Body fat % (optional)', 'data-t="bf"', p.bfPct === '' || p.bfPct == null ? '' : p.bfPct, ' placeholder="Leave blank"') + '</div>' +
        '<label class="sic-ffld"><span>Exercise each week</span><select data-t="act" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none w-full">' + N.ACTIVITY.map(function (a) { return '<option value="' + a.id + '"' + (a.id === p.activity ? ' selected' : '') + '>' + h(a.label) + '</option>'; }).join('') + '</select></label>' +
        '<p class="sic-fhint" data-acthint></p>' +
        '<div data-res></div>' +
        (bodyKg() > 0 || (SIC.bodylog && SIC.bodylog.add) ? '<div data-logw></div>' : '');
    } else {
      o += '<div class="sic-fgrid">' + fld('Calories', 'data-o="k"', st.own.k) + fld('Protein (g)', 'data-o="p"', st.own.p) + fld('Carbs (g)', 'data-o="c"', st.own.c) + fld('Fat (g)', 'data-o="f"', st.own.f) + '</div>' +
        '<p class="sic-fhint" data-owncheck></p>';
    }
    o += '<div class="flex gap-2 mt-2">' + (has ? '<button type="button" class="sic-fbtn dng" data-clear style="flex:0 0 auto">Remove</button>' : '') + '<button type="button" class="sic-fbtn pri flex-1" data-save>Use these targets</button></div>';
    b.innerHTML = o;
    calc();
  }
  function paceHtml() {
    var p = st.p, list = PACE[p.goal];
    if (!list) return '';
    return '<span class="sic-ffld"><span>How fast?</span></span><div class="sic-fslots">' + list.map(function (x) { return chip('pace', x[0], (x[0] > 0 ? '+' : '−') + Math.abs(Math.round(x[0] * 100)) + '%', Math.abs(p.pct - x[0]) < 0.001, x[1]); }).join('') + '</div>';
  }

  // the live result (never re-draws the inputs, so the number pad keeps its focus)
  function calc() {
    var b = SIC.body(ID), box = b && b.querySelector('[data-res]'), p = st.p, pl, o, a, wk, line, hint = b && b.querySelector('[data-acthint]');
    if (!b) return;
    if (st.mode === 'own') { ownCheck(); return; }
    if (!box) return;
    if (hint) { a = N.activityOf(p.activity); hint.textContent = a.sub; }
    if (!valid()) { box.innerHTML = '<div class="sic-fhint" style="text-align:center;padding:10px 0">Type your weight and your numbers appear here.</div>'; setSave(false); return; }
    pl = N.plan(input()); st.plan = pl;
    wk = weekText(perWeek(pl)); line = 'You burn about ' + n0(pl.maintenance) + ' calories a day.';
    if (pl.pct) line += ' This target is ' + Math.abs(Math.round((pl.kcal / pl.maintenance - 1) * 100)) + '% ' + (pl.kcal > pl.maintenance ? 'over' : 'under') + (wk ? ', so expect to ' + (pl.kcal > pl.maintenance ? 'gain' : 'lose') + ' ' + wk + '.' : '.');
    o = '<div class="sic-fres" style="margin-top:4px"><div class="k"><b>' + n0(pl.kcal) + '</b><small>kcal</small></div><div><b>' + pl.protein + '</b><small>Protein g</small></div><div><b>' + pl.carbs + '</b><small>Carbs g</small></div><div><b>' + pl.fat + '</b><small>Fat g</small></div></div>' +
      '<p class="sic-fhint" style="text-align:center">' + line + '</p>' +
      pl.notes.map(function (n) { return '<p class="sic-fnote">' + h(n) + '</p>'; }).join('') +
      '<details class="sic-fmath"><summary>Show the maths</summary><dl>' +
      '<dt>Lean mass</dt><dd>' + r1(pl.lbmKg) + ' kg <small>(body fat ' + r1(pl.bf) + '%' + (pl.bfEstimated ? ', estimated' : '') + ')</small></dd>' +
      '<dt>Resting burn</dt><dd>370 + 21.6 × ' + r1(pl.lbmKg) + ' = ' + n0(pl.bmr) + ' kcal</dd>' +
      '<dt>Maintenance</dt><dd>' + n0(pl.bmr) + ' × ' + pl.mult + ' = ' + n0(pl.maintenance) + ' kcal</dd>' +
      '<dt>Your goal</dt><dd>' + (pl.pct ? (pl.pct > 0 ? '+' : '−') + Math.abs(Math.round(pl.pct * 100)) + '% = ' : 'same as maintenance = ') + n0(pl.kcal) + ' kcal' + (pl.floored ? ' <small>(raised to the safe minimum)</small>' : '') + '</dd>' +
      '<dt>Protein</dt><dd>' + pl.perLb.protein + ' g per lb of body weight = ' + pl.protein + ' g <small>(' + pl.shares.protein + '% of calories)</small></dd>' +
      '<dt>Fat</dt><dd>' + pl.shares.fat + '% of calories = ' + pl.fat + ' g</dd>' +
      '<dt>Carbs</dt><dd>what is left = ' + pl.carbs + ' g <small>(' + pl.shares.carbs + '%)</small></dd></dl></details>';
    box.innerHTML = o; setSave(true);
    logwBox();
  }
  function logwBox() {
    var b = SIC.body(ID), box = b && b.querySelector('[data-logw]');
    if (!box) return;
    var changed = !bodyKg() || Math.abs(bodyKg() - st.p.weightKg) > 0.2;
    if (!(SIC.bodylog && SIC.bodylog.add)) { box.innerHTML = ''; return; }
    if (!changed) { st.logW = false; box.innerHTML = ''; return; }
    box.innerHTML = '<button type="button" class="sic-fchip' + (st.logW ? ' on' : '') + '" data-logw-btn aria-pressed="' + st.logW + '" style="margin:4px 0 8px"><i class="' + (st.logW ? 'fa-solid fa-square-check' : 'fa-regular fa-square') + '"></i>&nbsp; Also log this weight in my body log today</button>';
  }
  function ownVals() {
    var o = st.own;
    return { k: parseFloat(o.k), p: parseFloat(o.p) || 0, c: parseFloat(o.c) || 0, f: parseFloat(o.f) || 0 };
  }
  function ownCheck() {
    var b = SIC.body(ID), msg = b.querySelector('[data-owncheck]'), v = ownVals(), calc, ok = isFinite(v.k) && v.k > 0;
    if (!ok) { msg.textContent = 'Type your calories. Protein, carbs and fat are optional but they fill the bars on the diary.'; setSave(false); return; }
    calc = 4 * v.p + 4 * v.c + 9 * v.f;
    msg.textContent = (v.p || v.c || v.f) ? 'Protein, carbs and fat come to ' + n0(calc) + ' kcal' + (Math.abs(calc - v.k) > Math.max(40, v.k * 0.05) ? ' - ' + (calc > v.k ? 'over' : 'under') + ' your ' + n0(v.k) + '. They do not have to match exactly, but a gap this big usually means a typo.' : ', which matches.') : '';
    setSave(true);
  }
  function setSave(on) { var b = SIC.body(ID), s = b && b.querySelector('[data-save]'); if (s) { s.disabled = !on; s.style.opacity = on ? '' : '.5'; } }

  // ------------------------------------------------------------------ events
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-mode],[data-goal],[data-askgoal],[data-pace],[data-sex],[data-save],[data-clear],[data-logw-btn]') : null, p = st && st.p, b;
    if (!t || !st) return;
    if (t.hasAttribute('data-askgoal')) { grab(); st.askGoal = true; draw(); return; }
    if (t.hasAttribute('data-mode')) { grab(); st.mode = t.getAttribute('data-mode'); draw(); }
    else if (t.hasAttribute('data-goal')) {
      p.goal = t.getAttribute('data-goal'); p.pct = N.GOALS[p.goal].pct; b = SIC.body(ID);
      b.querySelectorAll('[data-goal]').forEach(function (c) { var on = c === t; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
      b.querySelector('[data-goalhint]').textContent = N.GOALS[p.goal].blurb;
      var pb = b.querySelector('[data-pacebox]'); if (pb) pb.innerHTML = paceHtml();
      calc();
    }
    else if (t.hasAttribute('data-pace')) {
      p.pct = parseFloat(t.getAttribute('data-pace')); b = SIC.body(ID);
      b.querySelectorAll('[data-pace]').forEach(function (c) { var on = c === t; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }); calc();
    }
    else if (t.hasAttribute('data-sex')) {
      p.sex = t.getAttribute('data-sex'); b = SIC.body(ID);
      b.querySelectorAll('[data-sex]').forEach(function (c) { var on = c === t; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }); calc();
    }
    else if (t.hasAttribute('data-logw-btn')) { st.logW = !st.logW; logwBox(); }
    else if (t.hasAttribute('data-clear')) {
      SIC.choose({ title: 'Remove your targets?', message: 'The diary goes back to showing totals only. Your food log is not touched.', options: [{ label: 'Remove them', value: 'y', kind: 'danger' }] }, function (v) {
        if (v === 'y') { S().cfg.set({ targets: null }); SIC.emit('food:changed'); SIC.closeModal(ID); SIC.toast('Targets removed'); }
      });
    }
    else if (t.hasAttribute('data-save')) save();
  }
  function grab() {                                                                  // read the fields once more (the number pad may not have fired every event)
    var b = SIC.body(ID); if (!b) return;
    b.querySelectorAll('[data-t],[data-o]').forEach(function (el) { apply(el); });
  }
  function apply(el) {
    var p = st.p, imp = imperial(), v = parseFloat(el.value), t = el.getAttribute('data-t'), o = el.getAttribute('data-o'), b = SIC.body(ID), ft, inch;
    if (o) { st.own[o] = el.value; return; }
    if (!t) return;
    if (t === 'act') { p.activity = el.value; return; }
    if (t === 'bf') { p.bfPct = isFinite(v) && v > 0 ? v : ''; return; }
    if (!isFinite(v)) { if (t === 'wt') p.weightKg = 0; return; }
    if (t === 'age') p.age = v;
    else if (t === 'wt') p.weightKg = imp ? N.lbToKg(v) : v;
    else if (t === 'cm') p.heightCm = v;
    else if (t === 'ft' || t === 'in') {
      ft = parseFloat(b.querySelector('[data-t="ft"]').value) || 0; inch = parseFloat(b.querySelector('[data-t="in"]').value) || 0;
      p.heightCm = N.ftInToCm(ft, inch);
    }
  }
  function onInput(e) {
    var el = e.target;
    if (!st || !el || !el.getAttribute || !(el.hasAttribute('data-t') || el.hasAttribute('data-o'))) return;
    apply(el); calc();
  }

  function save() {
    var c = S().cfg.get(), t, pl, v, prof;
    if (SIC.commitPad) SIC.commitPad();
    grab();
    if (st.mode === 'own') {
      v = ownVals(); if (!(v.k > 0)) { SIC.toast('Type your calories first'); return; }
      t = { kcal: Math.round(v.k), p: Math.round(v.p), c: Math.round(v.c), f: Math.round(v.f), mode: 'own', goal: st.p.goal, pct: 0, at: Date.now() };
    } else {
      if (!valid()) { SIC.toast('Check your weight - it looks out of range'); return; }
      pl = N.plan(input());
      t = { kcal: pl.kcal, p: pl.protein, c: pl.carbs, f: pl.fat, mode: 'auto', goal: pl.goal, pct: pl.pct, maint: pl.maintenance, bmr: pl.bmr, at: Date.now() };
    }
    prof = clone(st.p);
    S().cfg.set({ profile: prof, targets: t });
    if (st.mode === 'auto' && st.logW && SIC.bodylog && SIC.bodylog.add) SIC.bodylog.add({ kg: st.p.weightKg, bf: st.p.bfPct === '' ? null : st.p.bfPct });
    SIC.emit('food:changed'); SIC.emit('targets:changed', t);
    SIC.closeModal(ID);
    SIC.toast('Targets saved: ' + n0(t.kcal) + ' kcal');
  }

  // ------------------------------------------------------------------ a weekly check-in nudge (from the body log): change the calories, keep protein, move carbs/fat
  function adjust(delta) {
    var c = S().cfg.get(), t = c.targets, p = c.profile, pl, nk, sex, floor, nt;
    if (!t || !(t.kcal > 0) || !isFinite(+delta)) return null;
    sex = p && p.sex === 'f' ? 'f' : 'm'; floor = t.goal === 'cut' ? N.FLOOR[sex] : 800;
    nk = Math.max(floor, Math.round(t.kcal + +delta));
    if (nk === t.kcal) return t;
    if (p && p.weightKg > 0 && t.mode !== 'own') {
      pl = N.plan({ sex: p.sex, age: p.age, heightCm: p.heightCm, weightKg: p.weightKg, bfPct: p.bfPct, activity: p.activity, goal: t.goal, pct: t.pct, kcal: nk });
      nt = { kcal: pl.kcal, p: pl.protein, c: pl.carbs, f: pl.fat, mode: 'auto', goal: t.goal, pct: t.pct, maint: t.maint, bmr: t.bmr, at: Date.now(), adj: (t.adj || 0) + (nk - t.kcal) };
    } else {
      nt = { kcal: nk, p: t.p, c: Math.max(0, Math.round(t.c + (nk - t.kcal) / 4)), f: t.f, mode: t.mode || 'own', goal: t.goal, pct: t.pct || 0, at: Date.now(), adj: (t.adj || 0) + (nk - t.kcal) };
    }
    S().cfg.set({ targets: nt });
    SIC.emit('food:changed'); SIC.emit('targets:changed', nt);
    return nt;
  }

  SIC.targets = {
    open: open, current: targets, adjust: adjust, goal: function () { var t = targets(); return t && t.goal ? t.goal : routineGoal(); },
    summary: function () { var t = targets(); return t ? n0(t.kcal) + ' kcal · ' + N.GOALS[t.goal || 'maintain'].short : 'Not set yet'; },
    state: function () { return st ? { mode: st.mode, p: clone(st.p), own: clone(st.own), plan: st.plan || null } : null; }
  };
})();
