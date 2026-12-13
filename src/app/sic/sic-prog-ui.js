/* ============================================================================================
   SIC Ready-made routines screen + deload weeks (v0.7.0; the routines got a screen of their own in v0.7.1)
   - Routines tab: a "Ready-made routines" button under "Build for me". It opens its own screen (SIC.progs.open): pick a routine, pick a phase where there are several,
     then "Use this routine" starts the wizard at "Which days" (the Routine Builder Wizard itself is a different thing and never shows this list)
   - Deload: a Deload button on every routine card (sicRoutineDeload) with three styles - Standard (same lifts and weights, 2 sets, very few reps),
     Light (40-50% weights, 8-10 reps, never to failure) and a Rest week. The Log tab asks "time for a deload?" from your logged history
     (weeks of hard training in a row, or missed target reps two sessions in a row) and offers to switch back when the week is over.
   - A five-question recovery check-up: two or more "yes" answers means a deload
   Every explanation is in our own words (credits: Settings > About & help > References).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, L = window.SICLIB, PG = window.SICPROGRAMS;
  if (!SIC || !L || !PG) return;
  var h = SIC.h, $ = SIC.$, DAY = 86400000, WEEK = 7 * DAY, BANNER = 'sicDeloadBanner', cache = { at: 0, res: null };

  SIC.cfg.def('deloadRemind', true);
  SIC.cfg.def('deloadEvery', 8);
  SIC.cfg.def('deloadSnooze', 0);                                          // no reminder before this time ("Later")
  SIC.cfg.def('deloadSince', 0);                                           // training before this time does not count towards "due" (the end of the last deload, or "not this phase")
  SIC.cfg.def('deloadState', null);                                        // { style: 'standard' | 'light' | 'rest', fromId, deloadId, startedAt }

  function routines() { try { return appState.routines || {}; } catch (e) { return {}; } }
  function active() { var r = routines(); try { return r[appState.activeRoutineId] || null; } catch (e) { return null; } }
  function sourceOf(r) { var all = routines(); return r && r.deloadOf && all[r.deloadOf] ? all[r.deloadOf] : r; }   // a deload copy points back at the routine it came from
  function every() { var n = parseInt(SIC.cfg.get('deloadEvery'), 10); return n >= 4 && n <= 12 ? n : 8; }
  function now() { return Date.now(); }
  function dateText(ts) { try { return new Date(ts).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }); } catch (e) { return ''; } }

  // the target of an exercise in the routine being followed: { sets, lo, hi } (rep targets only), or null
  function targetOf(name) {
    var r = sourceOf(active()), k, list, i, e, t;
    if (!r || !r.days) return null;
    for (k in r.days) {
      list = r.days[k] || [];
      for (i = 0; i < list.length; i++) {
        e = list[i];
        if (e.name !== name) continue;
        if (e.cardio || e.muscle === 'CARDIO') return null;
        t = PG.parseTarget(e.target);
        if (t.unit !== 'reps' || !t.lo) return null;
        return { sets: (e.sets || []).filter(function (s) { return s.type !== 'Warmup'; }).length, lo: t.lo, hi: t.hi };
      }
    }
    return null;
  }
  function check(force) {                                                  // PG.deloadCheck over the logged history (cached for a minute)
    var t = now(), hist;
    if (!force && cache.res && t - cache.at < 60000) return cache.res;
    try { hist = appState.history || []; } catch (e) { hist = []; }
    cache = { at: t, res: PG.deloadCheck(hist, t, { everyWeeks: every(), since: SIC.cfg.get('deloadSince') || 0, targetOf: targetOf }) };
    return cache.res;
  }

  // ------------------------------------------------------------------ making a deload week
  function setState(s) { SIC.cfg.set('deloadState', s); cache.at = 0; }
  function makeDeload(srcId, style) {
    var all = routines(), src = all[srcId], d, id, old, k;
    if (!src) return null;
    src = sourceOf(src);
    if (style === 'rest') {
      setState({ style: 'rest', fromId: src.id, deloadId: '', startedAt: now() });
      paint(); SIC.toast('Rest week started. No lifting; easy walks are fine.');
      return { rest: true };
    }
    d = PG.deloadOf(src, { style: style === 'light' ? 'light' : 'standard' });
    for (k in all) if (all[k].deloadOf === src.id && all[k].deloadStyle === d.deloadStyle) old = k;       // the same kind of deload for this routine already exists: use it again
    id = old || 'deload_' + now();
    d.id = id;
    appState.routines[id] = d;
    setState({ style: d.deloadStyle, fromId: src.id, deloadId: id, startedAt: now() });
    try { selectRoutine(id); } catch (e) { SIC.err(e, 'select deload'); }
    try { switchTab('log'); } catch (e) {}
    SIC.saveNow(); paint();
    SIC.toast('Deload week ready: ' + d.name);
    return d;
  }
  function deloadDialog(id) {
    var r = routines()[id], src = sourceOf(r);
    if (!r) return;
    SIC.choose({
      title: 'Make a deload week?',
      message: 'A deload is a lighter week every so often. Your joints, recovery and motivation catch up, and you come back stronger. <b>' + h(src.name) + '</b> stays exactly as it is; I make a copy for the light week and offer to switch you back afterwards. Hard or high-impact cardio in it turns into easy walking.',
      options: [
        { label: 'Standard deload (recommended)', sub: 'Same lifts and weights, 2 sets each, very few reps. About half the work.', value: 'standard', kind: 'primary' },
        { label: 'Light deload', sub: 'Lighter weights (40-50%), 8-10 easy reps, never to failure', value: 'light' },
        { label: 'Rest week', sub: 'No lifting at all this week. Easy walks are fine.', value: 'rest' }
      ]
    }, function (v) { if (v) makeDeload(src.id, v); });
  }
  window.sicRoutineDeload = deloadDialog;

  function backToTraining() {
    var s = SIC.cfg.get('deloadState'), all = routines();
    SIC.cfg.set('deloadSince', now());
    setState(null);
    if (s && s.fromId && all[s.fromId]) { try { selectRoutine(s.fromId); } catch (e) { SIC.err(e, 'switch back'); } SIC.toast('Back to ' + all[s.fromId].name + '. Go get it.'); }
    else SIC.toast('Back to training. Go get it.');
    paint();
  }

  // ------------------------------------------------------------------ the Log tab banner
  function banner() {
    var b = $(BANNER), tab = $('tab-log');
    if (b) return b;
    if (!tab) return null;
    b = document.createElement('div'); b.id = BANNER; b.className = 'hidden';
    tab.insertBefore(b, tab.firstChild);
    b.addEventListener('click', function (e) {
      var t = e.target.closest('[data-d]'), a;
      if (!t) return;
      a = t.getAttribute('data-d');
      if (a === 'start') { var r = active(); if (r) deloadDialog(r.id); }
      else if (a === 'later') { SIC.cfg.set('deloadSnooze', now() + 3 * DAY); cache.at = 0; paint(); SIC.toast('OK, I will ask again in a few days.'); }
      else if (a === 'skip') { SIC.cfg.set('deloadSince', now()); cache.at = 0; paint(); SIC.toast('Counting from today. I will not nag for another ' + every() + ' weeks.'); }
      else if (a === 'back') backToTraining();
      else if (a === 'stay') { SIC.cfg.set('deloadSince', now()); setState(null); paint(); }
      else if (a === 'end') backToTraining();
    });
    return b;
  }
  function card(icon, title, text, buttons) {
    return '<div class="themed-card border rounded-xl p-3"><div class="flex items-start gap-2"><i class="fa-solid ' + icon + ' themed-accent-text mt-0.5"></i><div class="min-w-0 flex-1"><div class="text-xs font-black">' + title + '</div><div class="text-[11px] muted leading-snug mt-0.5">' + text + '</div></div></div>' +
      '<div class="flex gap-2 mt-2">' + buttons + '</div></div>';
  }
  function btn(a, label, kind) { return '<button type="button" data-d="' + a + '" class="' + (kind === 'main' ? 'flex-1 py-2 themed-accent-bg rounded-lg text-[11px] font-black' : kind === 'dim' ? 'px-3 py-2 rounded-lg text-[11px] font-bold muted' : 'px-3 py-2 themed-input border rounded-lg text-[11px] font-black') + '">' + label + '</button>'; }
  function paint() {
    var b = banner(), s, html = '', res, r, left, src;
    if (!b) return;
    try {
      s = SIC.cfg.get('deloadState');
      if (s && s.startedAt) {
        src = routines()[s.fromId];
        left = Math.ceil((s.startedAt + WEEK - now()) / DAY);
        if (left > 0) {
          html = card('fa-battery-half', s.style === 'rest' ? 'Rest week' : 'Deload week in progress', (s.style === 'rest' ? 'No lifting this week; easy walks are fine.' : 'Keep every set easy: the weights stay the same but the sets and reps are small.') + ' About ' + left + ' day' + (left > 1 ? 's' : '') + ' left (until ' + dateText(s.startedAt + WEEK) + ').', btn('end', s.style === 'rest' ? 'Back to training now' : 'Switch back now', 'main'));
        } else {
          html = card('fa-flag-checkered', s.style === 'rest' ? 'Rest week over' : 'Deload week over', (src ? 'Switch back to <b>' + h(src.name) + '</b> and push again?' : 'Ready to push again?'), btn('back', s.style === 'rest' ? 'Back to training' : 'Switch back', 'main') + btn('stay', 'Stay on this', ''));
        }
      } else if (SIC.cfg.get('deloadRemind') && now() > (Number(SIC.cfg.get('deloadSnooze')) || 0)) {
        res = check(); r = active();
        if (res.due && r) html = card('fa-battery-quarter', 'Time for a deload week?', h(res.reasons[0].text), btn('start', 'Make a deload week', 'main') + btn('later', 'Later', '') + btn('skip', 'Not this phase', 'dim'));
      }
    } catch (e) { SIC.err(e, 'deload banner'); }
    b.innerHTML = html;
    b.classList.toggle('hidden', !html);
  }
  var _sw = window.switchTab;
  if (typeof _sw === 'function') window.switchTab = function (tab) { var r = _sw.apply(this, arguments); if (tab === 'log') { try { paint(); } catch (e) {} } return r; };
  var _sel = window.selectRoutine;
  if (typeof _sel === 'function') window.selectRoutine = function () { var r = _sel.apply(this, arguments); try { cache.at = 0; paint(); } catch (e) {} return r; };
  SIC.on('workout:finished', function () { cache.at = 0; paint(); });

  // ------------------------------------------------------------------ the recovery check-up
  var QS = [
    ['dread', 'Do you dread your next workouts, or feel flat and unmotivated?'],
    ['sleep', 'Is your sleep worse than usual, or do you wake up tired?'],
    ['loads', 'Are your weights or reps stuck, or even going backwards?'],
    ['stress', 'Is life stress (work, family, illness) higher than usual?'],
    ['aches', 'Do your joints or muscles ache more than usual, and a warm-up does not shake it off?']
  ];
  var CK = null;
  function openCheckup() {
    CK = {};
    try { SIC.closeModal('settingsModal'); } catch (e) {}
    var sm = $('settingsModal'); if (sm) sm.classList.add('hidden');
    drawCheckup(true);
  }
  function drawCheckup(first) {
    var res = PG.deloadAssess(CK), html = '<p class="text-xs muted mb-3">Five quick questions about the last couple of weeks. Tick what is true for you right now.</p><div class="space-y-1.5">', chk = check();
    QS.forEach(function (q) { html += '<button type="button" data-q="' + q[0] + '" class="sic-wz-opt' + (CK[q[0]] ? ' on' : '') + '"><span class="box">' + (CK[q[0]] ? '<i class="fa-solid fa-check"></i>' : '') + '</span><span class="min-w-0 flex-1 text-xs font-bold">' + h(q[1]) + '</span></button>'; });
    html += '</div><div class="sic-wz-tip mt-3' + (res.action === 'deload' ? ' warn' : '') + '"><i class="fa-solid ' + (res.action === 'deload' ? 'fa-battery-quarter text-amber-400' : res.action === 'highrep' ? 'fa-feather text-sky-400' : 'fa-circle-check text-emerald-400') + ' mr-1"></i>' + h(res.text) + '</div>';
    if (chk.weeks) html += '<p class="text-[10px] muted mt-2">From your log: about ' + chk.weeks + ' week' + (chk.weeks === 1 ? '' : 's') + ' of training in a row' + (chk.stalled.length ? ', and ' + chk.stalled.length + ' lift' + (chk.stalled.length > 1 ? 's' : '') + ' that missed the target twice' : '') + '.</p>';
    if (res.action === 'deload') html += '<button type="button" data-q="__go" class="w-full mt-3 py-2.5 themed-accent-bg rounded-xl text-xs font-black">Make a deload week</button>';
    var m = SIC.modal('sicCheckup', 'Recovery check-up', html, { icon: 'fa-battery-half', z: 110 });
    if (!m.getAttribute('data-ck')) {
      m.setAttribute('data-ck', '1');
      m.addEventListener('click', function (e) {
        var t = e.target.closest('[data-q]'), q;
        if (!t || !CK) return;
        q = t.getAttribute('data-q');
        if (q === '__go') { SIC.closeModal('sicCheckup'); var r = active(); if (r) deloadDialog(r.id); return; }
        CK[q] = !CK[q]; drawCheckup(false);
      });
    }
    SIC.openModal('sicCheckup');
  }

  // ------------------------------------------------------------------ the Ready-made routines screen (a screen of its own; the Routine Builder Wizard never shows this list)
  var PS = { open: '', phase: 1 }, PID = 'sicProgs';
  var FAMILIES = [
    { title: 'Push / Pull / Legs', sub: 'Heavy compound lifts first, a few smaller lifts after. Barbell and machine versions, or dumbbells only.', ids: ['bls5', 'bls4', 'bls3', 'bls5db', 'bls4db', 'bls3db'] },
    { title: 'Body-part split', sub: 'One or two muscle groups a day at 8-10 reps. Moderate weights, more variety.', ids: ['tls5', 'tls4', 'tls3'] },
    { title: 'Novice strength', sub: 'Three sets of five on the big lifts, adding a little weight every workout.', ids: ['novice3'] }
  ];
  function dayNames(id, phase) { try { return PG.dayList(id, phase).map(function (d) { return d.label; }).join(' · '); } catch (e) { return ''; } }
  function progCard(p) {
    var on = PS.open === p.id, i, ph = '', html;
    html = '<div class="themed-card border rounded-xl mb-2 overflow-hidden" data-card="' + p.id + '"><button type="button" data-pg="toggle" data-id="' + p.id + '" aria-expanded="' + (on ? 'true' : 'false') + '" class="w-full p-3 flex items-center gap-3 text-left">' +
      '<span class="w-9 h-9 rounded-lg themed-input border flex items-center justify-center shrink-0 text-sm font-black themed-accent-text">' + p.days + '</span>' +
      '<span class="min-w-0 flex-1"><span class="block text-xs font-black">' + h(p.name) + '</span><span class="block text-[10px] muted leading-snug">' + p.days + ' days a week &middot; ' + h(p.level) + ' &middot; ' + h(p.gear) + '</span></span>' +
      '<i class="fa-solid fa-chevron-' + (on ? 'up' : 'down') + ' muted text-[10px]"></i></button>';
    if (on) {
      if (p.phases > 1) {
        for (i = 1; i <= p.phases; i++) ph += '<button type="button" data-pg="phase" data-v="' + i + '" class="sic-chip' + (PS.phase === i ? ' on' : '') + '">Phase ' + i + '</button>';
        ph = '<div><div class="font-black mb-1">Which phase?</div><div class="flex flex-wrap gap-1.5">' + ph + '</div><div class="muted mt-1">Each phase swaps in new variations of the lifts. Do eight hard weeks, take a deload week, then move to the next phase.</div></div>';
      }
      html += '<div class="px-3 pb-3 text-[11px] leading-snug space-y-2"><div>' + h(p.blurb) + '</div><div><b>Workouts:</b> ' + h(dayNames(p.id, PS.phase)) + '</div>' + ph +
        (p.tips.length ? '<ul class="list-disc pl-4 space-y-1">' + p.tips.map(function (t) { return '<li>' + h(t) + '</li>'; }).join('') + '</ul>' : '') +
        '<button type="button" data-pg="use" data-id="' + p.id + '" class="w-full py-2.5 themed-accent-bg rounded-xl text-xs font-black">Use this routine</button></div>';
    }
    return html + '</div>';
  }
  function drawProgs(keep) {
    var m = SIC.modal(PID, 'Ready-made routines', null, { wide: true, icon: 'fa-clipboard-list', z: 100 }), top = m.scrollTop, html;
    html = '<p class="text-xs muted mb-3">Proven weekly plans, laid out exactly. You keep their lifts, sets and reps; I put them on your days, flag anything your equipment or injuries rule out, and add cardio if you want it. Prefer something made for your goals? Use <b>Build for me</b> instead.</p>';
    FAMILIES.forEach(function (f) {
      html += '<div class="mt-3 mb-1.5"><div class="text-[11px] font-black uppercase tracking-wider">' + h(f.title) + '</div><div class="text-[10px] muted">' + h(f.sub) + '</div></div>';
      f.ids.forEach(function (id) { var p = PG.get(id); if (p && !p.builder) html += progCard(p); });
    });
    SIC.modal(PID, null, html);
    if (!m.getAttribute('data-pg')) {
      m.setAttribute('data-pg', '1');
      m.addEventListener('click', function (e) {
        var t = e.target.closest('[data-pg]'), a, id, p;
        if (!t || t === m) return;
        a = t.getAttribute('data-pg'); id = t.getAttribute('data-id');
        if (a === 'toggle') { PS.open = PS.open === id ? '' : id; p = PG.get(id); if (p && PS.phase > (p.phases || 1)) PS.phase = 1; drawProgs(true); if (PS.open) { var c = m.querySelector('[data-card="' + id + '"]'); if (c && c.scrollIntoView) { try { c.scrollIntoView({ block: 'nearest' }); } catch (x) {} } } }
        else if (a === 'phase') { PS.phase = parseInt(t.getAttribute('data-v'), 10) || 1; drawProgs(true); }
        else if (a === 'use') { use(id); }
      });
    }
    SIC.openModal(PID);
    m.scrollTop = keep ? top : 0;
  }
  // "Use this routine" asks first (v0.8.1): start it as written, or walk through the changes (days, equipment, injuries, cardio) before it is made.
  // Jump right in (v0.9.0) is the routine exactly as it is printed, installed on the spot: no swaps, no cardio, no builder screen. Make changes opens the walkthrough.
  function use(id) {
    var p = PG.get(id), phase;
    if (!p) return;
    phase = p.phases > 1 ? PS.phase : 1;
    SIC.choose({
      title: p.name + (p.phases > 1 ? ' \u00b7 Phase ' + phase : ''),
      message: 'Do you want to start it as it is, or change it first?',
      options: [
        { label: 'Jump right in', value: 'jump', kind: 'primary' },
        { label: 'Make changes', sub: 'Choose your days, set your equipment and injuries, add or drop cardio.', value: 'change' }
      ]
    }, function (v) {
      var ok = false;
      if (v !== 'jump' && v !== 'change') return;                           // Cancel: the list stays open
      SIC.closeModal(PID);
      if (v === 'jump') {
        try { ok = !!SIC.wizard.install(id, phase); } catch (e) { SIC.err(e, 'programs'); }
        if (!ok) { SIC.toast('That routine could not be set up. Try Make changes.'); drawProgs(true); }
        return;
      }
      try { SIC.wizard.open({ program: id, phase: phase }); } catch (e) { SIC.err(e, 'programs'); }
    });
  }
  function openProgs() { drawProgs(false); }
  SIC.progs = { open: openProgs, close: function () { SIC.closeModal(PID); }, use: use, state: function () { return PS; }, families: function () { return FAMILIES.map(function (f) { return { title: f.title, ids: f.ids.slice() }; }); } };

  // ------------------------------------------------------------------ the Routines tab shortcut
  function addProgButton() {
    var w = $('sicWizBtn'), b;
    if (!w || $('sicProgBtn')) return;
    b = document.createElement('button'); b.id = 'sicProgBtn'; b.type = 'button';
    b.className = 'w-full themed-card border rounded-xl p-3 flex items-center gap-3 text-left';
    b.innerHTML = '<span class="w-9 h-9 rounded-lg themed-accent-bg flex items-center justify-center shrink-0"><i class="fa-solid fa-clipboard-list"></i></span>' +
      '<span class="flex-1 min-w-0"><span class="block text-sm font-black themed-accent-text">Ready-made routines</span>' +
      '<span class="block text-[11px] muted leading-snug">Proven 3, 4 and 5 day plans laid out exactly: push / pull / legs, body-part splits and a novice strength plan.</span></span>' +
      '<i class="fa-solid fa-chevron-right muted text-xs"></i>';
    b.addEventListener('click', function () { try { openProgs(); } catch (e) { SIC.err(e, 'programs'); } });
    w.parentNode.insertBefore(b, w.nextSibling);
  }
  var _rt = window.renderRoutinesTab;
  if (typeof _rt === 'function') window.renderRoutinesTab = function () { var r = _rt.apply(this, arguments); try { addProgButton(); } catch (e) {} return r; };

  SIC.settings.group({ id: 'deload', page: 'workout', title: 'Deload weeks', icon: 'fa-battery-half', rows: [
    { key: 'deloadRemind', type: 'toggle', label: 'Remind me when a deload is due', def: true, help: 'A lighter week every so often keeps your joints and recovery on top of things. I look at your log: many hard weeks in a row, or missing your target reps twice in a row on several lifts.' },
    { key: 'deloadEvery', type: 'select', label: 'Hard weeks between deloads', def: 8, help: 'Most people do well with a deload about every 8 weeks; some need one sooner.', options: [[6, '6 weeks'], [7, '7 weeks'], [8, '8 weeks'], [9, '9 weeks'], [10, '10 weeks'], [12, '12 weeks']], onChange: function () { cache.at = 0; paint(); } },
    { id: 'deloadcheck', type: 'button', label: 'Recovery check-up', help: 'Five quick questions about sleep, stress, aches and motivation. Two or more "yes" answers means a lighter week is a good idea.', btn: 'Start…' }
  ] });
  SIC.settings.action('deloadcheck', openCheckup);
  SIC.settings.group({ id: 'routines', title: 'Routines', icon: 'fa-calendar-days', rows: [
    { id: 'progsopen', type: 'button', label: 'Ready-made routines', help: 'Proven weekly plans laid out exactly: push / pull / legs (barbell or dumbbell), body-part splits and a novice strength plan. They have a screen of their own, apart from the Routine Builder Wizard.', btn: 'Browse…' },
    { id: 'blsload', type: 'button', label: 'Original 5-day plan', help: 'Load the 5-day plan SIC started with (Push, Pull, Upper Body A, Legs, Upper Body B).', btn: 'Load…' }
  ] });
  SIC.settings.action('progsopen', function () { try { SIC.closeModal('settingsModal'); } catch (e) {} var sm = $('settingsModal'); if (sm) sm.classList.add('hidden'); openProgs(); });
  SIC.settings.action('blsload', function () { try { SIC.routines.load(); } catch (e) { SIC.err(e, 'load plan'); } });

  SIC.deload = { check: check, make: makeDeload, state: function () { return SIC.cfg.get('deloadState'); }, paint: paint, checkup: openCheckup, back: backToTraining, assess: function (a) { return PG.deloadAssess(a); } };
  SIC.ready(function () { addProgButton(); paint(); });
})();
