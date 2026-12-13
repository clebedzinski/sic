/* ============================================================================================
   SIC routines (v0.3): the updated "Bigger Leaner Stronger 5-Day" plan is the built-in default.
     Push / Pull / Upper Body A / Legs / Upper Body B - the first lift of every day has a warm-up set + 3 hard sets,
     the other lifts 3 hard sets (4-6 or 6-8 reps).
   - A routine copy that is still the old built-in plan is swapped for the new one automatically (weight hints and
     PREV data of lifts that carry over are kept); an edited copy is never touched - Settings > Routines offers the update.
   - The PREV column lines up by set TYPE (warm-up with warm-up, hard sets with hard sets), so adding or skipping a
     warm-up never shifts last time's numbers onto the wrong row.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC;
  var VERSION = 2;                                   // bump when the built-in plan changes again
  var OLD = JSON.parse(JSON.stringify(defaultRoutines.bls5));      // the plan this build replaces

  function mk(name, target, muscle, warm) {
    var sets = [], i;
    if (warm) sets.push({ type: 'Warmup', weight: '', reps: '', p2Weight: '', p2Reps: '' });
    for (i = 0; i < 3; i++) sets.push({ type: 'Normal', weight: '', reps: '', p2Weight: '', p2Reps: '' });
    return { name: name, target: target, muscle: muscle, sets: sets };
  }
  function plan() {
    return {
      id: 'bls5', name: 'Bigger Leaner Stronger (5-Day)', days: {
        'Push': [mk('Barbell Bench Press', '4-6 Reps', 'CHEST', true), mk('Incline Barbell Bench Press', '4-6 Reps', 'CHEST'), mk('Dumbbell Bench Press', '4-6 Reps', 'CHEST'), mk('Triceps Pushdown', '6-8 Reps', 'TRICEPS')],
        'Pull': [mk('Barbell Deadlift', '4-6 Reps', 'BACK', true), mk('One-Arm Dumbbell Row', '4-6 Reps', 'BACK'), mk('Lat Pulldown (Medium-Grip)', '6-8 Reps', 'BACK'), mk('Alternating Dumbbell Curl', '6-8 Reps', 'BICEPS')],
        'Upper Body A': [mk('Seated Dumbbell Press', '4-6 Reps', 'SHOULDERS', true), mk('Dumbbell Side Lateral Raise', '6-8 Reps', 'SHOULDERS'), mk('Dumbbell Rear Lateral Raise', '6-8 Reps', 'SHOULDERS'), mk('Seated Triceps Press', '6-8 Reps', 'TRICEPS')],
        'Legs': [mk('Barbell Squat', '4-6 Reps', 'QUADS', true), mk('Leg Curl', '6-8 Reps', 'QUADS'), mk('Leg Press', '4-6 Reps', 'QUADS'), mk('Dumbbell Lunge (Walking or In-Place)', '6-8 Reps', 'QUADS')],
        'Upper Body B': [mk('Close-Grip Bench Press', '4-6 Reps', 'CHEST', true), mk('Chin-up', '4-6 Reps', 'BACK'), mk('Seated Cable Row (Close-Grip)', '6-8 Reps', 'BACK'), mk('Barbell Curl', '6-8 Reps', 'BICEPS')]
      }
    };
  }

  // ------------------------------------------------------------------ carrying numbers over from an older copy
  var DAYMAP = { 'Upper Body A': 'Uppers', 'Upper Body B': 'Upper B' };
  function findOld(r, day, name) {
    var days = (r && r.days) || {}, lists = [days[DAYMAP[day] || day], days[day]], key = name.toLowerCase(), alt = key.replace(/^triceps /, 'tricep '), i, j;
    for (i = 0; i < lists.length; i++) {
      if (!lists[i]) continue;
      for (j = 0; j < lists[i].length; j++) { var n = String(lists[i][j].name).toLowerCase(); if (n === key || n === alt) return lists[i][j]; }
    }
    return null;
  }
  function build(from) {                              // the new plan + weight hints / PREV data of lifts found in `from`
    var p = plan();
    Object.keys(p.days).forEach(function (day) {
      p.days[day].forEach(function (e) {
        var o = findOld(from, day, e.name);
        if (!o) return;
        var work = e.sets.filter(function (s) { return s.type === 'Normal'; });
        var os = (o.sets || []).filter(function (s) { return (s.type || 'Normal') !== 'Warmup'; });
        work.forEach(function (s, i) {
          var src = os[i] || os[os.length - 1];
          if (!src) return;
          ['weight', 'reps', 'p2Weight', 'p2Reps'].forEach(function (k) { if (src[k] !== undefined) s[k] = src[k]; });
        });
        if (o.prevDataByPartner) e.prevDataByPartner = SIC.clone(o.prevDataByPartner);
      });
    });
    return p;
  }
  function sig(r) {
    return JSON.stringify(Object.keys((r && r.days) || {}).map(function (d) {
      return [d, r.days[d].map(function (e) { return [e.name, e.target, (e.sets || []).map(function (s) { return s.type; })]; })];
    }));
  }
  function untouched(d) {
    return !d || (!d.notes && (d.sets || []).every(function (s) { return !s.done && !s.p2Done && !s.weight && !s.reps && !s.p2Weight && !s.p2Reps; }));
  }
  function cleanSessions(rid) {                       // drop empty in-progress sessions of the routine (logged sets are never dropped)
    Object.keys(appState.currentSession).forEach(function (k) { if (k.indexOf(rid + '_') === 0 && untouched(appState.currentSession[k])) delete appState.currentSession[k]; });
  }

  // ------------------------------------------------------------------ one-time migration at start-up
  SIC.cfg.def('blsVer', 0); SIC.cfg.def('blsPending', false);
  defaultRoutines.bls5 = build(OLD);                  // fresh installs / "reset" use the new plan
  SIC.routines = { plan: plan, build: build, sig: sig, version: VERSION, migrated: false };
  (function migrate() {
    var cur = appState.routines && appState.routines.bls5;
    if (!cur || (SIC.cfg.get('blsVer') || 0) >= VERSION) return;
    if (sig(cur) === sig(OLD)) {
      appState.routines.bls5 = build(cur);
      cleanSessions('bls5');
      SIC.routines.migrated = true;
    } else {
      SIC.cfg.set('blsPending', true);               // the user edited their copy: leave it alone, offer the update
    }
    SIC.cfg.set('blsVer', VERSION);
  })();

  // ------------------------------------------------------------------ names the Append-exercise search should know
  [['Triceps Pushdown', 'TRICEPS'], ['Lat Pulldown (Medium-Grip)', 'BACK'], ['Alternating Dumbbell Curl', 'BICEPS'], ['Seated Dumbbell Press', 'SHOULDERS'],
   ['Dumbbell Side Lateral Raise', 'SHOULDERS'], ['Dumbbell Rear Lateral Raise', 'SHOULDERS'], ['Seated Triceps Press', 'TRICEPS'], ['Leg Curl', 'QUADS'],
   ['Dumbbell Lunge (Walking or In-Place)', 'QUADS'], ['Chin-up', 'BACK'], ['Seated Cable Row (Close-Grip)', 'BACK'], ['Barbell Curl', 'BICEPS']
  ].forEach(function (a) {
    if (!exerciseDatabase.some(function (e) { return e.name.toLowerCase() === a[0].toLowerCase(); })) exerciseDatabase.push({ name: a[0], muscle: a[1] });
  });

  // ------------------------------------------------------------------ PREV column: line up by set type
  var _prev = window.getPreviousWeekDataForPartner;
  window.getPreviousWeekDataForPartner = function (ex, partnerKey) {
    var base = _prev.apply(this, arguments);
    try {
      var routine = appState.routines[appState.activeRoutineId], list = (routine && routine.days[appState.activeDay]) || [], idx = list.indexOf(ex);
      var cs = idx >= 0 ? appState.currentSession[sessionKeyFor(idx)] : null;
      if (!cs || !cs.sets || !base || !Array.isArray(base.sets)) return base;
      var warm = [], work = [];
      base.sets.forEach(function (s, i) {
        if (!s) return;
        if (s.type === undefined && ex.sets && ex.sets[i]) s = Object.assign({}, s, { type: ex.sets[i].type || 'Normal' });   // routine hints carry no type: take it from the routine's own set
        ((s.type === 'Warmup') ? warm : work).push(s);
      });
      var wi = 0, ki = 0, out = cs.sets.map(function (s) { return ((s.type === 'Warmup') ? warm[wi++] : work[ki++]) || null; });
      return Object.assign({}, base, { sets: out });
    } catch (e) { SIC.err(e, 'prev align'); return base; }
  };

  // ------------------------------------------------------------------ Settings > Routines
  function uniqueId(base) { var id = base, i = 2; while (appState.routines[id]) id = base + '_' + (i++); return id; }
  function refresh() {
    SIC.cfg.set('blsPending', false);
    SIC.saveNow();
    renderActiveDaySelector(); renderExercises();
    if (!document.getElementById('tab-routines').classList.contains('hidden')) renderRoutinesTab();
  }
  function load() {
    SIC.choose({
      title: 'The original 5-day plan',
      message: 'Push, Pull, Upper Body A, Legs, Upper Body B. The first lift of each day has a warm-up set plus 3 hard sets; the rest have 3 hard sets.',
      options: [
        { label: 'Replace my copy', sub: 'Your history and records are kept; edits to the routine are overwritten.', kind: 'danger', value: 'replace' },
        { label: 'Add as a new routine', sub: 'Your current routines stay as they are.', kind: 'primary', value: 'add' }
      ]
    }, function (v) {
      if (v === 'replace') {
        var np = build(appState.routines.bls5 || { days: {} });
        appState.routines.bls5 = np; cleanSessions('bls5');
        appState.activeRoutineId = 'bls5'; autoSelectCurrentDay(); refresh(); SIC.toast('Routine updated');
      } else if (v === 'add') {
        var id = uniqueId('bls5_new'), p = build({ days: OLD.days });
        p.id = id; p.name = 'Bigger Leaner Stronger (5-Day) - new';
        appState.routines[id] = p; appState.activeRoutineId = id; autoSelectCurrentDay(); refresh(); SIC.toast('Routine added');
      }
    });
  }
  SIC.routines.load = load;                                                  // (its Settings row, "Original 5-day plan", is registered by sic-prog-ui.js next to the Ready-made routines row)

  // ---- delete a routine (trash button on every card in the Routines tab) ----
  function deleteRoutine(id) {
    var r = appState.routines[id], keys = Object.keys(appState.routines), idx = keys.indexOf(id), wasActive = appState.activeRoutineId === id, days;
    if (!r) return;
    if (keys.length <= 1) { SIC.toast('You need at least one routine. Make another one first.'); return; }
    days = Object.keys(r.days || {}).length;
    SIC.choose({
      title: 'Delete this routine?',
      message: '<b>' + SIC.h(r.name) + '</b> (' + days + ' day' + (days === 1 ? '' : 's') + ') will be removed.' + (wasActive ? ' It is your active routine, so another one will take its place.' : '') + ' Workouts you already logged stay in History.',
      options: [{ label: 'Delete routine', value: 'del', kind: 'danger' }]
    }, function (v) {
      var next, order = keys.slice(), copy;
      if (v !== 'del' || !appState.routines[id]) return;
      copy = appState.routines[id];
      delete appState.routines[id];
      if (wasActive) {
        keys = Object.keys(appState.routines);
        next = keys[Math.min(idx, keys.length - 1)];
        selectRoutine(next);                                                        // sets it active, picks today's day, saves and redraws
      } else { saveState(); renderRoutinesTab(); }
      SIC.toast('Deleted "' + copy.name + '"', 'Undo', function () {
        var back = {};
        if (appState.routines[id]) return;                                          // (already restored)
        order.forEach(function (k) { if (k === id) back[k] = copy; else if (appState.routines[k]) back[k] = appState.routines[k]; });
        Object.keys(appState.routines).forEach(function (k) { if (!back[k]) back[k] = appState.routines[k]; });
        appState.routines = back;                                                   // (back in the place it was, not at the end of the list)
        if (wasActive) selectRoutine(id); else { saveState(); renderRoutinesTab(); }
      });
    });
  }
  window.sicRoutineDelete = deleteRoutine;
  SIC.routines.remove = deleteRoutine;
  SIC.ready(function () {
    if (SIC.cfg.get('blsPending')) { SIC.cfg.set('blsPending', false); setTimeout(function () { SIC.toast('A new version of the 5-day plan is available', 'See', load); }, 1200); }
  });
})();
