/* ============================================================================================
   SIC Routine Builder Wizard (v0.6.0; goals first since v0.7.0; one or two goals + a separate Ready-made routines screen since v0.7.1)
   Steps: your goals (one or two that go together, + eating phase) -> days a week -> which weekdays (spread evenly) -> equipment (check all that apply, with the follow-up questions)
          -> injuries / problem areas -> experience, longest workout, optional supersets / drop sets -> cardio (how much, what kind) -> review (light leg work switch) -> save.
   A ready-made routine (chosen on its own screen, sic-prog-ui.js) starts the same wizard at "Which days" and skips the goal, days-a-week and preferences steps.
   The lifting plan comes from SICLIB.generate (sic-lib.js) shaped by the goal profile (sic-goals.js), from a ready-made program (sic-programs.js) or from the calisthenics ladders;
   cardio sessions are placed on the week by SICGOALS.planCardio and saved into the routine as ordinary exercises (muscle CARDIO, target in minutes: see sic-cardio.js).
   Also here:
   - a saved wizard routine remembers its weekdays (day keys look like "Mon · Upper Body A"); the Log tab opens on today's workout
     (or the next one on a rest day)
   - the manual "New Routine" builder now REQUIRES target reps for every exercise and a type for every set
   - every routine is normalised (target reps + a type on every set) when it is shown, imported or created
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, L = window.SICLIB, G = window.SICGOALS, PG = window.SICPROGRAMS;
  if (!SIC || !L || !G || !PG) return;
  var h = SIC.h, $ = SIC.$, ID = 'sicWiz', DOT = '·';
  var ORDER = [1, 2, 3, 4, 5, 6, 0];                                       // Monday first
  var FLOW = ['goals', 'count', 'when', 'gear', 'body', 'prefs', 'cardio', 'review'];
  var FLOW_PROG = ['when', 'gear', 'body', 'cardio', 'review'];              // a ready-made program fixes the goals, the number of days, the lifts and the reps
  var LABEL = { goals: 'Your goals', count: 'Days a week', when: 'Which days', gear: 'Equipment', body: 'Injuries', prefs: 'Preferences', cardio: 'Cardio', review: 'Review' };
  var SHORT = { muscle: 'Muscle', strength: 'Strength', lean: 'Lean', weight: 'Weight loss', endurance: 'Endurance', health: 'Health', runner: 'Runner', calisthenics: 'Calisthenics', maintain: 'Maintain' };
  var CALI_LV = { beginner: 'You start on the easy rungs: incline push-ups, assisted pull-ups and body-weight squats.', intermediate: 'You start with full push-ups, chin-ups, dips and split squats.', advanced: 'You start on the hard rungs: archer push-ups, wide-grip pull-ups and box pistol squats.' };
  function prefNutr() {                                                    // already told us in Daily targets what you are aiming for? Then the eating phase starts there (one question, not two)
    try { var t = SIC.targets && SIC.targets.current && SIC.targets.current(), g = t && t.goal; return g && NUT[g] ? g : ''; } catch (e) { return ''; }
  }
  var NUT = { maintain: ['Maintaining', 'Eating about what you burn'], bulk: ['Bulking', 'Eating a bit more to grow'], cut: ['Cutting', 'Eating less to lose fat'] };
  var TIPS = {
    1: 'One day covers your whole body, but ten sets per muscle will not fit in a workout. Two or more days works much better.',
    2: 'Two full-body days: every muscle is trained twice, but the weekly set count stays on the low side.',
    3: 'Three full-body days is a solid minimum for steady progress.',
    4: 'Four days (upper and lower twice) is a great balance of volume and recovery.',
    5: 'Five days is the sweet spot for many people: upper / lower plus push, pull and legs.',
    6: 'Six days (push, pull, legs twice) gives you plenty of volume. Make sure you recover.',
    7: 'Seven days leaves no full rest day. Six works better; the seventh day here is only core, calves and weak spots.'
  };
  var st = null;

  // ------------------------------------------------------------------ state
  SIC.cfg.def('wizLast', null);
  function nearTime(m) { var best = L.TIMES[L.TIMES.length - 1]; L.TIMES.forEach(function (t) { if (Math.abs(t - m) < Math.abs(best - m)) best = t; }); return best; }
  function applySuggest(key) {                                             // a new main goal brings its own suggested days a week and workout length (a ready-made program keeps its own days)
    var g = G.GOALS[key], sg = g && g.suggest;
    if (!sg || st.program) return;
    st.count = sg.days; st.days = L.PRESET[sg.days].slice(); st.maxMin = nearTime(sg.maxMin); st.cTouched = false;
  }
  function fresh() {
    var last = null, ng, s = { step: 0, count: 4, days: L.PRESET[4].slice(), on: {}, tok: {}, worn: false, inj: {}, mus: {}, skip: '', level: 'intermediate', maxMin: 90, sup: false, drop: false, seed: 0, plan: null, cplan: null, name: '',
      goals: ['muscle'], main: 'muscle', nutr: prefNutr(), cTouched: false, clevel: 'light', ctypes: ['walk', 'bike'], hiit: false, touch: true, program: '', phase: 1, rungs: null, open: {} };
    try { last = SIC.cfg.get('wizLast'); } catch (e) { last = null; }
    if (last && typeof last === 'object') {
      ['count', 'days', 'on', 'tok', 'worn', 'inj', 'mus', 'skip', 'level', 'maxMin', 'goals', 'main', 'nutr', 'cTouched', 'clevel', 'ctypes', 'hiit', 'touch'].forEach(function (k) { if (last[k] !== undefined) s[k] = JSON.parse(JSON.stringify(last[k])); });
      if (!Array.isArray(s.days) || s.days.length !== s.count || s.count < 1 || s.count > 7) { s.count = 4; s.days = L.PRESET[4].slice(); }
      if (!L.LEVELS[s.level]) s.level = 'intermediate';
      if (L.TIMES.indexOf(s.maxMin) < 0) s.maxMin = 90;
      s.goals = (Array.isArray(s.goals) ? s.goals : []).filter(function (g, i, a) { return G.GOALS[g] && a.indexOf(g) === i; });
      if (!s.goals.length) s.goals = ['muscle'];
      if (!G.GOALS[s.main] || s.goals.indexOf(s.main) < 0) s.main = s.goals[0];
      ng = G.normalizeGoals(s.goals, s.main); s.goals = ng.goals; s.main = ng.primary;
      if (s.nutr && !G.NUTRITION[s.nutr]) s.nutr = '';
      s.cTouched = !!s.cTouched; s.hiit = !!s.hiit; s.touch = s.touch !== false;
      if (!G.CARDIO_LEVELS[s.clevel]) s.clevel = 'light';
      s.ctypes = (Array.isArray(s.ctypes) ? s.ctypes : []).filter(function (t) { return G.CARDIO_TYPES[t]; });
    }
    try {                                                                          // the experience level from Settings > Profile is where the wizard starts: on a first run, or once you have changed your profile since the last run (a level picked in the wizard itself sticks until then)
      if (SIC.profile && L.LEVELS[SIC.profile.level()] && (!last || last.profLevel !== SIC.profile.level())) s.level = SIC.profile.level();
    } catch (e) {}
    return s;
  }
  function cali() { return !!st && !st.program && st.main === 'calisthenics'; }       // the ultimate-calisthenics goal: your body, a bar, dip bars and worn weights. Nothing else makes sense for it.
  function tokens() {
    var t = [];
    L.EQ.forEach(function (g) {
      if (cali() ? g.id !== 'bw' : !st.on[g.id]) return;
      if (g.token) t.push(g.token);
      (g.subs || []).forEach(function (x) { if (st.tok[x[0]]) t.push(x[0]); });
      if (g.also) g.also.subs.forEach(function (x) { if (st.tok[x[0]]) t.push(x[0]); });
      if (g.worn && st.worn) g.worn.subs.forEach(function (x) { if (st.tok[x[0]]) t.push(x[0]); });
    });
    return t;
  }
  function flow() { return st && st.program ? FLOW_PROG : FLOW; }

  // ------------------------------------------------------------------ goals, plans, cardio
  function goalProf() { return G.profile({ goals: st.goals.slice(), primary: st.main, level: st.level, nutrition: st.nutr }); }
  function progId(gp) { gp = gp || goalProf(); return st.program || (gp.program === 'calisthenics' ? 'cali' : ''); }
  function cardioPrefs(gp) {                                               // what the person picked on the Cardio step, or what their goals suggest until they touch it
    gp = gp || goalProf();
    var c = st.cTouched ? { level: st.clevel, types: st.ctypes, moreHiit: st.hiit } : st.noCardio ? { level: 'none', types: [], moreHiit: false } : gp.cardio, run = G.cardioFloor(gp.goals) !== 'none';
    return { level: c.level === 'none' && run ? (gp.cardio.level !== 'none' ? gp.cardio.level : 'light') : c.level, types: c.types.slice(), moreHiit: !!c.moreHiit, goal: gp.primary, nutrition: gp.nutrition, runner: run };          // (a running goal, main or extra, always keeps some cardio: a "None" picked earlier or remembered from another routine becomes what the goals suggest)
  }
  function touchCardio() { if (!st.cTouched) { var c = cardioPrefs(); st.clevel = c.level; st.ctypes = c.types.slice(); st.hiit = c.moreHiit; st.cTouched = true; } st.cplan = null; }
  function touchOn() { return st.touch !== false && !cali(); }                    // light leg work on the days that have no leg work (not for the calisthenics ladders)
  function genOpts() {
    var gp = goalProf();
    return { days: st.days.slice(), equip: tokens(), seed: st.seed, maxMin: st.program ? 120 : st.maxMin, level: gp.levelEff, injuries: JSON.parse(JSON.stringify(st.inj)),
      avoidMuscles: Object.keys(st.mus).filter(function (m) { return st.mus[m]; }), skip: String(st.skip || '').split(/[,;\n]+/).map(function (x) { return x.trim(); }).filter(Boolean), supersets: !!st.sup, dropsets: !!st.drop, profile: gp.prof || undefined,
      legTouch: !st.program && touchOn() };
  }
  function makePlan() {                                                    // the lifting plan in the generator's report shape ({ ok: false, error } when nothing fits)
    var gp = goalProf(), o = genOpts(), id = progId(gp), pl;
    if (id === 'cali') return PG.caliBuild({ weekdays: st.days, level: st.level, rungs: st.rungs || undefined, equip: o.equip, injuries: o.injuries, avoidMuscles: o.avoidMuscles, skip: o.skip, maxMin: o.maxMin });
    if (id) { pl = PG.build(id, { phase: st.phase, weekdays: st.days, level: gp.levelEff, equip: o.equip, maxMin: 120 }); return touchOn() ? L.withLegTouches(pl, o) : pl; }
    return L.generate(o);
  }
  function ensurePlan() {                                                  // made once: the swap buttons change this working copy; the Shuffle button at the bottom makes a new one
    if (!st.plan) { st.planOpts = genOpts(); st.plan = makePlan(); st.cplan = null; }
    return st.plan;
  }
  function cardioPlan() {
    var p = ensurePlan();
    if (!p || !p.ok) return null;
    if (!st.cplan) st.cplan = G.planCardio({ days: p.days.map(function (d) { return { weekday: d.weekday, key: d.key, label: d.label }; }) }, cardioPrefs());
    return st.cplan;
  }
  function problem(id) {                                                   // '' when the step is complete, else what is missing
    var i, g, any, c;
    if (id === 'goals' && !st.goals.length) return 'Pick at least one goal.';
    if (id === 'when' && st.days.length !== st.count) return 'Pick exactly ' + st.count + ' day' + (st.count > 1 ? 's' : '') + ' (you have ' + st.days.length + ').';
    if (id === 'gear' && !cali()) {
      for (i = 0; i < L.EQ.length; i++) {
        g = L.EQ[i];
        if (!st.on[g.id] || !g.subs || g.id === 'bw') continue;
        any = g.subs.some(function (x) { return st.tok[x[0]]; });
        if (!any) return g.id === 'machines' ? 'Tick the machines you have (or untick Gym machines).' : 'Tick which free weights you have (or untick Free weights).';
      }
      if (!tokens().length) return 'Tick at least one kind of equipment. Body weight exercises needs nothing but you.';
    }
    if (id === 'cardio') { c = cardioPrefs(); if (c.level !== 'none' && !c.types.length) return c.runner ? 'Pick at least one kind of cardio.' : 'Pick at least one kind of cardio, or choose None.'; }
    return '';
  }

  // ------------------------------------------------------------------ rendering helpers
  function chip(act, v, label, on, extra) { return '<button type="button" data-a="' + act + '" data-v="' + h(v) + '"' + (extra || '') + ' class="sic-chip' + (on ? ' on' : '') + '">' + h(label) + '</button>'; }
  function opt(act, v, label, sub, on, icon) {
    return '<button type="button" data-a="' + act + '" data-v="' + h(v) + '" class="sic-wz-opt' + (on ? ' on' : '') + '"><span class="box">' + (on ? '<i class="fa-solid fa-check"></i>' : '') + '</span>' +
      (icon ? '<i class="fa-solid ' + icon + ' w-5 text-center opacity-80"></i>' : '') + '<span class="min-w-0 flex-1"><span class="block text-xs font-black">' + h(label) + '</span>' + (sub ? '<span class="block text-[10px] muted mt-0.5">' + sub + '</span>' : '') + '</span></button>';
  }
  function seg(act, v, label, sub, on, dis) { return '<button type="button" data-a="' + act + '" data-v="' + h(v) + '"' + (dis ? ' aria-disabled="true"' : '') + ' class="sic-wz-seg' + (on ? ' on' : '') + (dis ? ' dis' : '') + '">' + h(label) + '<span>' + h(sub) + '</span></button>'; }
  function fold(key, icon, title, inner) {                                 // a tip box that opens and closes (its state survives the re-draws)
    var on = !!(st.open && st.open[key]);
    return '<div class="sic-wz-tip mb-3"><button type="button" data-a="fold" data-v="' + key + '" class="w-full flex items-center gap-1 text-left font-black" aria-expanded="' + (on ? 'true' : 'false') + '">' + icon + '<span class="flex-1">' + title + '</span><i class="fa-solid fa-chevron-' + (on ? 'up' : 'down') + ' muted text-[10px]"></i></button>' +
      (on ? '<div class="mt-2 space-y-1.5">' + inner + '</div>' : '') + '</div>';
  }
  function fmt(n) { n = Math.round(n * 2) / 2; return n % 1 ? n.toFixed(1) : String(n); }
  function dayName(d) { return L.WD[d]; }
  function levelText(k, gp) {
    var P = gp.prof, v = L.LEVELS[k], a = P && P.goal ? P.goal[k] : v.goal, b = P && P.soft ? P.soft[k] : (k === 'advanced' ? 20 : v.goal + 2);
    return h(v.hint) + ' - aim for about ' + (a === b ? a : a + '-' + b) + ' sets per muscle a week';
  }

  // ------------------------------------------------------------------ the steps
  function blockedWhy(k) {                                                 // '' when the goal goes with the main goal (or is picked already), else the short reason it does not
    return st.goals.indexOf(k) >= 0 ? '' : G.pairWhy(st.main, k);
  }
  function goalTile(k) {                                                   // one goal tile: a picked goal carries its own tag, MAIN or ALSO (the ALSO tag is also the button that swaps the two)
    var g = G.GOALS[k], on = st.goals.indexOf(k) >= 0, isMain = on && st.main === k, why = blockedWhy(k), tag = '';
    if (isMain) tag = '<span class="role main">Main</span>';
    else if (on) tag = st.main === 'calisthenics' ? '<span class="role also">Also</span>' :                       // (Ultimate Calisthenics always leads, so there is nothing to swap)
      '<button type="button" data-a="main" data-v="' + k + '" class="role also" aria-label="Make ' + h(g.label) + ' the main goal" title="Make this the main goal">Also<i class="fa-solid fa-right-left"></i></button>';
    return '<div class="sic-gt' + (isMain ? ' on main' : on ? ' on also' : '') + (why ? ' dis' : '') + '"><button type="button" data-a="goal" data-v="' + k + '" class="tile" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + h(why || g.label) + '">' +
      '<i class="fa-solid ' + g.icon + ' ic"></i><span class="nm">' + h(SHORT[k]) + '</span></button>' + tag + '</div>';
  }
  function goalStats(gp) {                                                 // the suggested start for the main goal: days a week, longest workout, cardio
    var sg = G.GOALS[gp.primary].suggest;
    return '<div class="sic-gcap mt-3">Suggested start</div><div class="sic-gstats">' +
      '<div class="sic-gstat"><b>' + sg.days + '</b><span>day' + (sg.days > 1 ? 's' : '') + ' a week</span></div>' +
      '<div class="sic-gstat"><b>' + sg.maxMin + '<small>min</small></b><span>longest workout</span></div>' +
      '<div class="sic-gstat"><b class="wd">' + h(G.CARDIO_LEVELS[gp.cardio.level].label) + '</b><span>cardio</span></div></div>';
  }
  function stepGoals() {                                                   // a tile grid: the picked tiles say which goal is the main one and which is the extra, and one card says what you get
    var gp = goalProf(), two = gp.goals.length === 2;
    return '<p class="text-xs mb-0.5"><b>What do you want from training?</b></p><p class="text-[11px] muted mb-2">Pick your main goal. Add one more if you like.</p>' +
      '<div class="sic-gt-grid">' + G.ORDER.map(goalTile).join('') + '</div>' +
      (st.gnote ? '<p class="sic-gnote"><i class="fa-solid fa-circle-info"></i><span>' + h(st.gnote) + '</span></p>' : '') +
      '<div class="sic-gcard"><p>' + h(two && gp.combo ? gp.combo : G.GOALS[gp.primary].blurb) + '</p>' + goalStats(gp) + '</div>' + phaseBox(gp);
  }
  function phaseBox(gp) {                                                  // bulking / maintaining / cutting (only the phases that make sense for the goals) + one line about what it changes
    if (gp.phases.length < 2) return '';
    return '<div class="sic-gcap mt-3">Eating phase <span>shapes your volume and cardio</span></div><div class="flex gap-1.5">' +
      gp.phases.map(function (k) { return seg('nutr', k, NUT[k][0], NUT[k][1], gp.nutrition === k); }).join('') + '</div>' + (gp.phaseNote ? '<p class="text-[11px] muted mt-1.5">' + h(gp.phaseNote) + '</p>' : '');
  }
  function stepCount() {
    var i, b = '', gp = goalProf(), g0 = G.GOALS[gp.primary], sd = g0.suggest.days;
    for (i = 1; i <= 7; i++) b += '<button type="button" data-a="count" data-v="' + i + '" class="sic-wz-num' + (st.count === i ? ' on' : '') + '">' + i + '</button>';
    return '<p class="text-xs muted mb-3">How many days a week can you really train? Pick the number you will stick to.</p><div class="grid grid-cols-7 gap-1.5">' + b + '</div>' +
      '<div class="sic-wz-tip mt-3"><div><i class="fa-solid fa-lightbulb themed-accent-text mr-1"></i>' + h(TIPS[st.count]) + '</div>' +
      '<div class="mt-1.5"><i class="fa-solid ' + g0.icon + ' themed-accent-text mr-1"></i>' + (gp.goals.length > 1 ? 'Your main goal, ' : 'Your goal, ') + '<b>' + h(g0.label) + '</b>, suggests ' + sd + ' day' + (sd > 1 ? 's' : '') + ' a week.' +
      (sd !== st.count ? ' <button type="button" data-a="count" data-v="' + sd + '" class="themed-accent-text font-black underline">Use ' + sd + '</button>' : ' You are on it.') + '</div></div>';
  }
  function stepWhen() {
    var ev = st.days.length === st.count ? L.evenness(st.days) : null, b = '', pr = st.program ? PG.get(st.program) : null, ord = '';
    ORDER.forEach(function (d) { b += '<button type="button" data-a="day" data-v="' + d + '" class="sic-wz-day' + (st.days.indexOf(d) >= 0 ? ' on' : '') + '">' + dayName(d) + '</button>'; });
    if (pr && !pr.builder) { try { ord = PG.dayList(pr.id, st.phase).map(function (d) { return d.label; }).join(', then '); } catch (e) { ord = ''; } }
    return '<p class="text-xs muted mb-3">Which ' + st.count + ' day' + (st.count > 1 ? 's' : '') + ' will you train? Spread them out evenly through the week so each muscle gets a rest day or two between workouts.</p>' +
      (pr ? '<div class="sic-wz-tip mb-3"><i class="fa-solid fa-clipboard-list themed-accent-text mr-1"></i><b>' + h(pr.name) + '</b> has ' + pr.days + ' workouts' + (ord ? ': ' + h(ord) : '') + '. They go on your days in that order.</div>' : '') +
      '<div class="grid grid-cols-7 gap-1.5">' + b + '</div>' +
      '<div class="text-[11px] font-bold mt-2">' + st.days.length + ' of ' + st.count + ' picked</div>' +
      (ev ? '<div class="sic-wz-tip mt-2' + (ev.even ? '' : ' warn') + '"><i class="fa-solid ' + (ev.even ? 'fa-circle-check text-emerald-400' : 'fa-triangle-exclamation text-amber-400') + ' mr-1"></i>' + h(ev.tip) + '</div>' : '') +
      (st.count >= 2 && st.count <= 6 ? '<button type="button" data-a="spread" class="mt-3 px-3 py-1.5 rounded-lg themed-input border text-[11px] font-black themed-accent-text"><i class="fa-solid fa-arrows-left-right-to-line mr-1"></i>Spread them evenly for me</button>' : '');
  }
  function stepGearCali() {                                                // the ultimate-calisthenics goal: your body, a bar, dip bars and worn weights. Nothing else makes sense for it.
    var g = null, html;
    L.EQ.forEach(function (x) { if (x.id === 'bw') g = x; });
    html = '<p class="text-xs mb-1"><b>Ultimate Calisthenics runs on your own body.</b></p>' +
      '<p class="text-[11px] muted mb-3">Machines, cables, barbells and dumbbells are left out on purpose: the plan is built from body-weight ladders. A pull-up bar and dip bars open up the best pulling and pushing work, and worn weights give you something to keep climbing once the body-weight rungs get easy.</p>' +
      '<div class="sic-wz-sub"><div class="text-[11px] font-black mb-1.5">' + h(g.ask) + '</div><div class="flex flex-wrap gap-1.5">' + g.subs.map(function (x) { return chip('tok', x[0], x[1], !!st.tok[x[0]]); }).join('') + '</div></div>' +
      '<div class="sic-wz-sub"><div class="flex flex-wrap gap-1.5">' + chip('worn', '1', g.worn.label, st.worn) + '</div>' +
      (st.worn ? '<div class="text-[11px] font-black mt-2 mb-1.5">' + h(g.worn.ask) + '</div><div class="flex flex-wrap gap-1.5">' + g.worn.subs.map(function (x) { return chip('tok', x[0], x[1], !!st.tok[x[0]]); }).join('') + '</div>' : '') + '</div>';
    if (!st.tok.pullup) html += '<div class="sic-wz-tip mt-3"><i class="fa-solid fa-circle-info themed-accent-text mr-1"></i>No pull-up bar? Your pulling work will be rows under a sturdy table. A doorway bar adds a lot.</div>';
    return html;
  }
  function stepGear() {
    if (cali()) return stepGearCali();
    var html = '<p class="text-xs muted mb-2">' + (st.program ? 'Check all that apply. The routine keeps its own lifts; your equipment is used for the swap arrows and to flag any lift that needs gear you did not tick.' : 'Check all that apply. I only use what you tick: every exercise in your plan needs gear you have.') + '</p>' +
      '<div class="flex flex-wrap gap-1.5 mb-3">' + chip('eqpreset', 'full', 'Full gym') + chip('eqpreset', 'home', 'Dumbbells + bench') + chip('eqpreset', 'bw', 'Body weight only') + chip('eqpreset', 'clear', 'Clear all') + '</div><div class="space-y-2">';
    L.EQ.forEach(function (g) {
      var on = !!st.on[g.id], sub = '';
      if (on && g.subs) {
        sub += '<div class="sic-wz-sub"><div class="text-[11px] font-black mb-1.5">' + h(g.ask) + (g.id === 'machines' ? ' <span class="font-semibold muted">(<a href="#" data-a="allm" class="themed-accent-text underline">all</a> / <a href="#" data-a="nonem" class="themed-accent-text underline">none</a>)</span>' : '') + '</div><div class="flex flex-wrap gap-1.5">' +
          g.subs.map(function (x) { return chip('tok', x[0], x[1], !!st.tok[x[0]]); }).join('') + '</div></div>';
      }
      if (on && g.also) sub += '<div class="sic-wz-sub"><div class="text-[11px] font-black mb-1.5">' + h(g.also.ask) + '</div><div class="flex flex-wrap gap-1.5">' + g.also.subs.map(function (x) { return chip('tok', x[0], x[1], !!st.tok[x[0]]); }).join('') + '</div></div>';
      if (on && g.worn) {
        sub += '<div class="sic-wz-sub"><div class="flex flex-wrap gap-1.5">' + chip('worn', '1', g.worn.label, st.worn) + '</div>' +
          (st.worn ? '<div class="text-[11px] font-black mt-2 mb-1.5">' + h(g.worn.ask) + '</div><div class="flex flex-wrap gap-1.5">' + g.worn.subs.map(function (x) { return chip('tok', x[0], x[1], !!st.tok[x[0]]); }).join('') + '</div>' : '') + '</div>';
      }
      html += '<div>' + opt('eq', g.id, g.label, g.id === 'bw' ? 'Push-ups, squats, pull-ups: just you' : '', on, g.icon) + sub + '</div>';
    });
    return html + '</div>';
  }
  function stepBody() {
    var html = '<p class="text-xs mb-1"><b>Any prior injuries, or areas you want to avoid stressing?</b></p>' +
      '<p class="text-[11px] muted mb-3">This matters more than hitting every set target. Tap an area to protect it and I will leave out, or swap for something gentler, the exercises that load it.' + (st.program ? ' A ready-made routine keeps its own lifts, so here I flag the ones that load a protected area and the swap arrows offer gentler ones.' : '') + '</p><div class="grid grid-cols-2 gap-1.5">';
    L.AREAS.forEach(function (a) {
      var on = !!st.inj[a.id];
      html += '<button type="button" data-a="area" data-v="' + a.id + '" class="sic-wz-opt' + (on ? ' on' : '') + '"><span class="box">' + (on ? '<i class="fa-solid fa-check"></i>' : '') + '</span><span class="min-w-0 flex-1"><span class="block text-xs font-black">' + h(a.label) + '</span><span class="block text-[10px] muted mt-0.5 leading-tight">' + h(a.hint) + '</span></span></button>';
    });
    html += '</div>';
    L.AREAS.forEach(function (a) {
      if (!st.inj[a.id]) return;
      html += '<div class="sic-wz-lvl mt-2"><div class="text-[11px] font-black mb-1.5">' + h(a.label) + ':</div><div class="flex gap-1.5">' +
        '<button type="button" data-a="lvl" data-v="' + a.id + '" data-l="easy" class="sic-wz-seg' + (st.inj[a.id] === 'easy' ? ' on' : '') + '">Go easy<span>skip only the hardest lifts for it, keep the rest lighter</span></button>' +
        '<button type="button" data-a="lvl" data-v="' + a.id + '" data-l="avoid" class="sic-wz-seg' + (st.inj[a.id] === 'avoid' ? ' on' : '') + '">Avoid<span>leave out everything that loads it</span></button></div></div>';
    });
    html += '<div class="text-[11px] font-black mt-4 mb-1.5">A muscle you want to rest (for example a strained hamstring)</div><div class="flex flex-wrap gap-1.5">' +
      L.MU.map(function (m) { return chip('mus', m, L.MNAME[m], !!st.mus[m]); }).join('') + '</div>' +
      '<div class="text-[11px] font-black mt-4 mb-1.5">Exercises to leave out <span class="font-semibold muted">(optional, separate with commas)</span></div>' +
      '<input type="text" id="wzSkip" value="' + h(st.skip) + '" maxlength="120" placeholder="e.g. dips, lunges, overhead press" autocomplete="off" class="w-full themed-input border rounded-lg px-2.5 py-2 text-xs font-bold outline-none">' +
      '<p class="text-[10px] muted mt-3 leading-snug">Not medical advice. If an exercise hurts, stop and swap it for a comparable pain-free movement; if the pain lingers, see a doctor or physio. Nothing here to protect? Just tap Next.</p>';
    return html;
  }
  function stepPrefs() {
    var gp = goalProf(), isCali = progId(gp) === 'cali', html = '<div class="text-[11px] font-black mb-1.5">Your experience</div><div class="space-y-1.5">';
    Object.keys(L.LEVELS).forEach(function (k) { html += opt('level', k, L.LEVELS[k].label, isCali ? h(CALI_LV[k]) : levelText(k, gp), st.level === k); });
    html += '</div>' + (gp.levelEff !== st.level && !isCali ? '<div class="sic-wz-tip mt-2"><i class="fa-solid fa-scale-balanced themed-accent-text mr-1"></i>You are cutting, so the plan uses <b>' + h(L.LEVELS[gp.levelEff].label.toLowerCase()) + '</b> volume: recovery is tighter in a calorie deficit.</div>' : '') +
      '<div class="text-[11px] font-black mt-4 mb-1.5">Longest workout</div><div class="flex flex-wrap gap-1.5">' +
      L.TIMES.map(function (m) { return chip('time', m, m === 90 ? '90 min (max)' : m + ' min', st.maxMin === m); }).join('') + '</div>' +
      '<p class="text-[10px] muted mt-1.5">A workout is never planned past 90 minutes (rest time included). Shorter limits mean fewer sets, so some muscles may land under their weekly target.</p>';
    if (!isCali) html += '<div class="text-[11px] font-black mt-4 mb-1">Time savers <span class="font-semibold muted">(off unless you want them)</span></div><div class="space-y-1.5">' +
      opt('sup', '1', 'Supersets', 'Pair two lifts back to back to save time. Straight sets are the default.', st.sup) +
      opt('drop', '1', 'Drop sets', 'On the last set of the final accessory lifts, drop the weight and keep going.', st.drop) + '</div>';
    return html;
  }
  function stepCardio() {
    var gp = goalProf(), c = cardioPrefs(gp), cp = cardioPlan(), CLV = G.CARDIO_LEVELS, html;
    html = (st.program ? phaseBox(gp).replace('mt-4', 'mt-0') + '<div class="mb-4"></div>' : '') + '<p class="text-xs mb-1"><b>How much cardio each week?</b></p><p class="text-[11px] muted mb-2">Cardio is good for your heart and your recovery, but too much eats into muscle and strength. Each session goes where it costs your lifting least: a rest day when there is one, otherwise <b>after</b> lifting, never before.</p>' +
      '<div class="grid grid-cols-2 gap-1.5">' + ['none', 'light', 'moderate', 'high'].map(function (k) { var no = k === 'none' && c.runner; return seg('clevel', k, CLV[k].label, no ? 'Not with a running goal' : CLV[k].hint, c.level === k, no); }).join('') + '</div>';
    if (c.level !== 'none') {
      html += '<div class="text-[11px] font-black mt-4 mb-1.5">What kind? <span class="font-semibold muted">(pick one or more)</span></div><div class="flex flex-wrap gap-1.5">' +
        Object.keys(G.CARDIO_TYPES).map(function (k) { return chip('ctype', k, G.CARDIO_TYPES[k].label, c.types.indexOf(k) >= 0); }).join('') + '</div>';
      if (c.types.indexOf('hiit') >= 0) {
        html += '<div class="mt-2">' + opt('hiit', '1', 'More interval (HIIT) sessions', 'Up to two or three non-consecutive hard sessions a week instead of one.', c.moreHiit, 'fa-bolt') + '</div>';
      }
    }
    if (cp && cp.sessions.length) {
      html += '<div class="text-[11px] font-black mt-4 mb-1.5">Where it goes in your week</div><div class="themed-card border rounded-xl p-2.5 space-y-1.5">' + cp.sessions.map(function (s) {
        return '<div class="flex items-start gap-2 text-xs"><span class="w-9 font-black themed-accent-text">' + dayName(s.weekday) + '</span><i class="fa-solid ' + G.CARDIO_TYPES[s.type].icon + ' w-4 text-center text-rose-400 pt-0.5"></i><span class="flex-1 min-w-0 font-bold" style="overflow-wrap:anywhere">' + h(s.label) + '</span><span class="text-[10px] muted text-right" style="max-width:42%">' + s.minutes + ' min &middot; ' + h(s.place) + '</span></div>';
      }).join('') + '</div>';
    }
    if (cp && cp.notes.length) html += '<div class="sic-wz-tip mt-2">' + cp.notes.map(function (n) { return '<div class="mb-1">' + h(n) + '</div>'; }).join('') + '</div>';
    if (st.cTouched) html += '<button type="button" data-a="creset" class="mt-3 px-3 py-1.5 rounded-lg themed-input border text-[11px] font-black themed-accent-text"><i class="fa-solid fa-rotate-left mr-1"></i>Go back to what my goals suggest</button>';
    return html;
  }

  // ------------------------------------------------------------------ the review
  function weeklyTable(p) {
    var rows = '', skipped = {}, b = p.bounds || { min: L.MIN, max: L.MAX, lo: {}, hi: {} }, fixed = !!p.fixed;
    Object.keys(st.mus).forEach(function (m) { if (st.mus[m]) skipped[m] = 1; });
    L.MU.forEach(function (m) {
      var t = p.weekly[m], d = p.direct[m], lo = b.lo && b.lo[m] != null ? b.lo[m] : b.min, hi = b.hi && b.hi[m] != null ? b.hi[m] : b.max, cls = fixed ? 'ok' : t < lo ? 'low' : t > hi ? 'high' : 'ok';
      if (skipped[m]) { rows += '<div class="sic-wz-wk"><span>' + h(L.MNAME[m]) + '</span><em class="muted text-[10px]">resting</em></div>'; return; }
      rows += '<div class="sic-wz-wk"><span>' + h(L.MNAME[m]) + '</span><div class="sic-wz-bar ' + cls + '"><b style="width:' + Math.min(100, t / 24 * 100).toFixed(1) + '%"></b><u style="left:' + (lo / 24 * 100).toFixed(1) + '%"></u><u style="left:' + (hi / 24 * 100).toFixed(1) + '%"></u></div><em>' + fmt(t) + '<small> (' + fmt(d) + ' direct)</small></em></div>';
    });
    return rows;
  }
  var GOALNAME = { muscle: '', strength: 'Strength', lean: 'Lean', weight: 'Weight loss', endurance: 'Endurance', health: 'Health', runner: 'Runner', calisthenics: '', maintain: 'Maintain' };
  function defaultName(p) {
    if (p.fixed) return p.split;
    var pre = GOALNAME[st.main] ? GOALNAME[st.main] + ' ' + DOT + ' ' : '';
    return pre + p.split + ' (' + p.count + '-day)';
  }
  function swappedCount(p) { var n = 0; if (p && p.days) p.days.forEach(function (d) { d.exercises.forEach(function (e) { if (e.name !== e.orig) n++; }); }); return n; }
  var NOALT = 'Nothing else in your equipment list does this job. Tick more gear on the Equipment step for more choices.';
  function swapControls(e, di, i) {                                        // < > (previous / next similar exercise) and a shuffle button
    var none = e.alts < 1, at = ' data-a="swap" data-d="' + di + '" data-i="' + i + '"' + (none ? ' aria-disabled="true"' : ''), nm = ' for ' + h(e.name);
    return '<div class="sic-wz-sw"><span class="pair">' +
      '<button type="button"' + at + ' data-v="prev" aria-label="Previous similar exercise' + nm + '" title="' + (none ? NOALT : 'Previous similar exercise') + '"><i class="fa-solid fa-chevron-left"></i></button>' +
      '<button type="button"' + at + ' data-v="next" aria-label="Next similar exercise' + nm + '" title="' + (none ? NOALT : 'Next similar exercise') + '"><i class="fa-solid fa-chevron-right"></i></button></span>' +
      '<button type="button" class="shuf"' + at + ' data-v="rand" aria-label="Random similar exercise' + nm + '" title="' + (none ? NOALT : 'Swap for a random similar exercise') + '"><i class="fa-solid fa-shuffle"></i></button></div>';
  }
  var TOKNAME = null;
  function tokName(t) {                                                    // 'bb' -> 'barbell'
    if (!TOKNAME) {
      TOKNAME = {};
      L.EQ.forEach(function (g) {
        if (g.token) TOKNAME[g.token] = g.label;
        [g.subs, g.also && g.also.subs, g.worn && g.worn.subs].forEach(function (list) { (list || []).forEach(function (x) { TOKNAME[x[0]] = x[1]; }); });
      });
    }
    return String(TOKNAME[t] || (window.SICCAT && window.SICCAT.GEAR && window.SICCAT.GEAR[t]) || t).toLowerCase();
  }
  function programFlags(e) {                                               // what a ready-made program's lift needs or loads that the person said no to: [text]
    var d = L.byName(e.name), out = [], have = tokens(), miss, c, lv, s;
    if (!d) return out;
    miss = (d.need || []).filter(function (t) { return have.indexOf(t) < 0; });
    if (miss.length) out.push('Needs ' + miss.map(tokName).join(' + ') + ', which you did not tick. Swap it or tick the gear.');
    L.AREAS.forEach(function (a) { lv = st.inj[a.id]; s = d.str ? (d.str[a.code] || 0) : 0; if (lv === 'avoid' && s >= 2) out.push('Loads your ' + a.label.toLowerCase() + ', which you chose to avoid. Swap it.'); else if (lv === 'easy' && s >= 2) out.push('Go easy on your ' + a.label.toLowerCase() + ': start light and stay pain-free.'); });
    if (st.mus[d.m]) out.push('Works ' + L.MNAME[d.m].toLowerCase() + ', which you wanted to rest.');
    c = String(st.skip || '').split(/[,;\n]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(function (x) { return x.length > 1; });
    if (c.some(function (x) { return d.name.toLowerCase().indexOf(x) >= 0; })) out.push('On your leave-out list. Swap it.');
    return out;
  }
  function cardioRow(s, border) {
    var ty = G.CARDIO_TYPES[s.type] || G.CARDIO_TYPES.walk;
    return '<div class="sic-wz-cd flex items-start gap-2 py-1.5 ' + (border ? 'border-t sic-divide-t' : '') + '"><span class="w-6 text-center pt-0.5"><i class="fa-solid ' + ty.icon + ' text-rose-400"></i></span><div class="min-w-0 flex-1"><div class="text-xs font-bold">' + h(s.label) + '</div>' +
      '<div class="text-[10px] muted leading-snug">Cardio &middot; ' + h(s.place) + ' &middot; ' + h(s.intensity) + '</div><div class="text-[10px] muted leading-snug">' + h(s.note) + '</div></div><div class="text-[11px] font-black whitespace-nowrap">' + s.minutes + ' min</div></div>';
  }
  function weekOrder(d) { return d === 0 ? 7 : d; }
  function mergedDays(p, cp) {                                             // the lifting days plus the cardio sessions on the weekday each was placed, Monday first: [{ weekday, di (index in p.days or -1), lift, cardio: [session] }]
    var out = [], by = {};
    (p.days || []).forEach(function (d, di) { var m = { weekday: d.weekday, di: di, lift: d, cardio: [] }; by[d.weekday] = m; out.push(m); });
    ((cp && cp.sessions) || []).forEach(function (s) { var m = by[s.weekday]; if (!m) { m = { weekday: s.weekday, di: -1, lift: null, cardio: [] }; by[s.weekday] = m; out.push(m); } m.cardio.push(s); });
    return out.sort(function (a, b) { return weekOrder(a.weekday) - weekOrder(b.weekday); });
  }
  function exRow(p, e, di, i) {
    var warm = e.types[0] === 'Warmup', sup = e.types.indexOf('Super') >= 0, drop = e.types.indexOf('Drop') >= 0, swapped = e.name !== e.orig, flags = p.program && p.program !== 'cali' ? programFlags(e) : [], lad = e.ladder && !swapped ? e.ladder : null;
    return '<div class="sic-wz-ex py-1.5 ' + (i ? 'border-t sic-divide-t' : '') + '" data-d="' + di + '" data-i="' + i + '"><div class="flex items-start justify-between gap-2"><div class="min-w-0 flex-1">' +
      '<div class="text-xs font-bold">' + (i + 1) + '. ' + h(e.name) + (window.SIC && SIC.info ? ' ' + SIC.info.btn(e.name, 'sm') : '') + '</div>' +
      '<div class="text-[10px] muted leading-snug">' + h(e.main.charAt(0).toUpperCase() + e.main.slice(1)) + (e.helps.length ? ' &middot; helps: ' + h(e.helps.join(', ')) : '') + (sup ? ' &middot; <b>superset</b>' : '') + (drop ? ' &middot; <b>drop set on the last set</b>' : '') + (e.light ? ' &middot; <b>light touch</b>' : '') + '</div>' +
      (e.note ? '<div class="text-[10px] text-amber-400 leading-snug"><i class="fa-solid fa-triangle-exclamation mr-1"></i>' + h(e.note) + '</div>' : '') +
      flags.map(function (f) { return '<div class="text-[10px] text-amber-400 leading-snug"><i class="fa-solid fa-triangle-exclamation mr-1"></i>' + h(f) + '</div>'; }).join('') +
      (lad ? '<div class="text-[10px] leading-snug mt-1 flex items-center gap-1.5 flex-wrap"><span class="muted">' + h(lad.label) + ' ladder: step ' + (lad.idx + 1) + ' of ' + lad.len + '</span>' +
        '<button type="button" data-a="rung" data-k="' + h(lad.key) + '" data-v="-1" class="px-2 py-0.5 rounded-lg themed-input border font-black" aria-label="Easier version of ' + h(e.name) + '"><i class="fa-solid fa-arrow-down mr-1"></i>easier</button>' +
        '<button type="button" data-a="rung" data-k="' + h(lad.key) + '" data-v="1" class="px-2 py-0.5 rounded-lg themed-input border font-black" aria-label="Harder version of ' + h(e.name) + '"><i class="fa-solid fa-arrow-up mr-1"></i>harder</button></div>' : '') +
      (swapped ? '<div class="text-[10px] leading-snug mt-0.5">' + (e.canRevert ?
        '<button type="button" data-a="swap" data-v="revert" data-d="' + di + '" data-i="' + i + '" class="themed-accent-text font-bold text-left" aria-label="Put back ' + h(e.orig) + '"><i class="fa-solid fa-rotate-left mr-1"></i>swapped &middot; put back ' + h(e.orig) + '</button>' :
        '<span class="muted"><i class="fa-solid fa-right-left themed-accent-text mr-1"></i>swapped from ' + h(e.orig) + '</span>') + '</div>' : '') +
      '</div><div class="flex flex-col items-end gap-1 flex-none">' + swapControls(e, di, i) +
      '<div class="text-[11px] font-black whitespace-nowrap">' + (warm ? '<span class="muted font-semibold">warm-up + </span>' : '') + e.work + ' &times; ' + h(e.target.replace(/ Reps$/, '').replace(/ Sec$/, ' sec').replace(/ Min$/, ' min')) + '</div></div></div></div>';
  }
  function dayCards(p, cp) {                                               // the week as cards, Monday first (lifting days with their cardio, and cardio-only days)
    var html = '';
    mergedDays(p, cp).forEach(function (m) {
      var d = m.lift, cm = m.cardio.reduce(function (a, s) { return a + s.minutes; }, 0);
      html += '<div class="themed-card border rounded-xl p-3 mb-2" data-day="' + m.weekday + '"><div class="flex items-baseline justify-between mb-1.5"><div class="text-xs font-black"><span class="themed-accent-text">' + dayName(m.weekday) + '</span> ' + DOT + ' ' + h(d ? d.label : 'Cardio') + '</div><div class="text-[10px] muted">' + (d ? 'about ' + d.minutes + ' min' + (cm ? ' + ' + cm + ' min cardio' : '') : cm + ' min') + '</div></div>';
      if (d) d.exercises.forEach(function (e, i) { html += exRow(p, e, m.di, i); });
      m.cardio.forEach(function (s, k) { html += cardioRow(s, !!d || k > 0); });
      html += '</div>';
    });
    return html;
  }
  function touchCard(p) {                                                  // the switch for light leg work on the days that have no leg work, and what it did
    var days, can, on = touchOn(), sub;
    if (cali()) return '';
    days = L.legTouchDays(p); can = L.canTouchLegs(p);
    if (on && days.length) sub = 'On: ' + days.map(dayName).join(' and ') + ' got one or two easy leg lifts, two light sets each. Nothing heavy, so nothing to be sore from.';
    else if (on && can) sub = 'On, but there is no room for it: your workouts are already at the time limit. A longer workout limit on the Preferences step makes room.';
    else if (on) sub = L.legTouchWhy(p) === 'all' ? 'On, but every workout in this plan already includes leg work, so there is nothing to add.' : L.legTouchWhy(p) === 'heavy' ? 'On, but this plan has no hard leg day, so there is nothing to ease into.' : 'On, but there was nothing to add to this plan.';
    else sub = 'Off. Turn it on to give your legs a couple of easy sessions between the hard ones.';
    return '<div class="mb-3">' + opt('touch', '1', 'Light leg work on other days', h(sub) + ' <span class="block mt-0.5">Leg day hurts most when your legs sat idle all week.</span>', on, 'fa-person-walking') + '</div>';
  }
  function stepReview() {
    var p = ensurePlan(), gp = goalProf(), cp, html = '', pr, why = [], notes;
    if (!p.ok) return '<div class="sic-wz-tip warn"><i class="fa-solid fa-triangle-exclamation text-amber-400 mr-1"></i>' + h(p.error) + '</div><p class="text-[11px] muted mt-2">Go back and adjust your answers.</p>';
    cp = cardioPlan();
    if (!st.name) st.name = defaultName(p);
    pr = p.program ? PG.get(p.program) : null;
    html += '<label class="block text-[11px] font-black mb-1">Routine name</label><input type="text" id="wzName" value="' + h(st.name) + '" maxlength="60" class="w-full themed-input border rounded-lg px-2.5 py-2 text-sm font-bold outline-none mb-3">';
    html += '<div class="text-[11px] muted mb-2">' + (pr && pr.id !== 'cali' ? 'Ready-made routine' : h(gp.goals.map(function (k) { return G.GOALS[k].label; }).join(' + '))) + ' &middot; ' + h(p.split) + ' &middot; ' + p.count + ' day' + (p.count > 1 ? 's' : '') + ' a week' + (pr ? '' : ' &middot; ' + h(L.LEVELS[p.level].label.toLowerCase()) + ' volume &middot; ' + (st.sup ? 'supersets on' : 'straight sets') + (st.drop ? ' &middot; drop sets on' : '')) + '</div>';
    if (p.warnings.length) html += '<div class="sic-wz-tip warn mb-3">' + p.warnings.map(function (w) { return '<div><i class="fa-solid fa-triangle-exclamation text-amber-400 mr-1"></i>' + h(w.text) + '</div>'; }).join('') + '</div>';
    notes = p.notes.filter(function (n) { return !/^Light leg work/.test(n); });                  // (the light leg work card below says it)
    if (notes.length) html += '<div class="sic-wz-tip mb-3">' + notes.map(function (n) { return '<div>' + h(n) + '</div>'; }).join('') + '</div>';
    if (p.swaps.length) {
      html += '<details class="sic-wz-tip mb-3"><summary class="font-black cursor-pointer"><i class="fa-solid fa-shield-heart text-emerald-400 mr-1"></i>' + p.swaps.length + ' swap' + (p.swaps.length > 1 ? 's' : '') + ' to protect you</summary><div class="mt-2 space-y-1">' +
        p.swaps.slice(0, 40).map(function (s) { return '<div><s class="opacity-60">' + h(s.from) + '</s> &rarr; <b>' + h(s.to) + '</b> <span class="muted">(' + h(s.areas.join(', ')) + ')</span></div>'; }).join('') + '</div></details>';
    }
    // why this plan: ONE explanation of the goal (or of the pair), the eating phase, and what a ready-made routine asks of you (our own words; nothing is stacked)
    if (pr) { why = ['<b>' + h(pr.name) + '.</b> ' + h(pr.blurb)]; if (gp.goals.length > 1 && gp.combo) why.push(h(gp.combo)); pr.tips.forEach(function (t) { why.push(h(t)); }); }
    else why = [h(gp.goals.length > 1 && gp.combo ? gp.combo : G.GOALS[gp.primary].blurb)];
    if (gp.phaseNote) why.push(h(gp.phaseNote));
    gp.notes.forEach(function (n) { why.push(h(n)); });
    if (cp) cp.notes.forEach(function (n, i) { if (i || !/^About /.test(n)) why.push(h(n)); });          // (the cardio box below already says how many minutes)
    html += fold('why', '<i class="fa-solid fa-circle-question themed-accent-text mr-1"></i>', 'Why this plan', why.map(function (t) { return '<div>' + t + '</div>'; }).join(''));
    if (cp && cp.sessions.length) html += '<div class="sic-wz-tip mb-3"><i class="fa-solid fa-heart-pulse text-rose-400 mr-1"></i><b>Cardio:</b> about ' + cp.minutes + ' minutes a week in ' + cp.sessions.length + ' session' + (cp.sessions.length > 1 ? 's' : '') + ' (' + h(G.CARDIO_LEVELS[cp.level].label.toLowerCase()) + '). <button type="button" data-a="goto" data-v="cardio" class="themed-accent-text font-black underline">Change</button></div>';
    else html += '<div class="sic-wz-tip mb-3"><i class="fa-solid fa-heart-pulse text-rose-400 mr-1"></i>No cardio in this plan. <button type="button" data-a="goto" data-v="cardio" class="themed-accent-text font-black underline">Add some</button></div>';
    html += touchCard(p);
    html += '<div class="text-[11px] font-black mb-1">Hard sets per muscle each week <span class="font-semibold muted">(a helper muscle counts half a set or less' + (p.fixed ? '; this routine\'s sets are fixed, so the bars are information, not targets' : '') + ')</span></div><div class="sic-wz-wkbox mb-3">' + weeklyTable(p) + '</div>';
    html += '<div class="sic-wz-tip mb-2" id="wzSwapTip"><i class="fa-solid fa-arrows-rotate themed-accent-text mr-1"></i>Swap any exercise: <b>&lsaquo;</b> <b>&rsaquo;</b> step through similar ones, <i class="fa-solid fa-shuffle themed-accent-text"></i> picks one at random. Your equipment and injuries are still respected and the weekly totals above update. ' +
      (swappedCount(p) ? '<b>' + swappedCount(p) + ' swapped by you so far.</b>' : '') + '</div>';
    return html + dayCards(p, cp);
  }
  var STEPFN = { goals: stepGoals, count: stepCount, when: stepWhen, gear: stepGear, body: stepBody, prefs: stepPrefs, cardio: stepCardio, review: stepReview };

  // ------------------------------------------------------------------ the modal
  function render(keepScroll) {
    var fl = flow(), id = fl[st.step], last = id === 'review', m = SIC.modal(ID, 'Routine Builder', null, { wide: true, icon: 'fa-wand-magic-sparkles', z: 100 }), top = m.scrollTop, body, html, bar = '', i;
    for (i = 0; i < fl.length; i++) bar += '<i class="' + (i <= st.step ? 'on' : '') + '"></i>';
    body = STEPFN[id]();
    html = '<div class="sic-wz-steps">' + bar + '</div><div class="flex items-baseline justify-between mb-2"><div class="text-[11px] font-black uppercase tracking-wider muted">Step ' + (st.step + 1) + ' of ' + fl.length + '</div><div class="text-sm font-black">' + h(LABEL[id]) + '</div></div>' +
      '<div id="wzBody">' + body + '</div><div id="wzErr" class="text-[11px] font-bold text-red-400 mt-2 hidden"></div>' +
      '<div class="flex gap-2 mt-4 pt-3 divider-t">' +
      (st.step > 0 ? '<button type="button" data-a="back" class="px-4 py-2.5 themed-input border rounded-xl text-xs font-black">Back</button>' : st.program ? '<button type="button" data-a="toprogs" class="px-4 py-2.5 themed-input border rounded-xl text-xs font-black">Back</button>' : '<button type="button" data-a="close" class="px-4 py-2.5 themed-input border rounded-xl text-xs font-black">Cancel</button>') +
      (last ? (st.plan && st.plan.fixed ? '' : '<button type="button" data-a="shuffle" class="px-3 py-2.5 themed-input border rounded-xl text-xs font-black themed-accent-text" title="Pick different exercises"><i class="fa-solid fa-shuffle"></i></button>') +
        '<button type="button" data-a="save" class="flex-1 py-2.5 themed-accent-bg rounded-xl text-xs font-black">Save &amp; use this routine</button>' :
        '<button type="button" data-a="next" class="flex-1 py-2.5 themed-accent-bg rounded-xl text-xs font-black">' + (fl[st.step + 1] === 'review' ? 'Build my routine' : 'Next') + '</button>') + '</div>' +
      (last && st.plan && st.plan.ok ? '<button type="button" data-a="saveonly" class="w-full mt-2 py-2 text-[11px] font-bold muted">Save without switching to it</button>' : '');
    SIC.modal(ID, null, html);
    if (!m.getAttribute('data-wz')) {
      m.setAttribute('data-wz', '1');
      m.addEventListener('click', onClick);
      m.addEventListener('input', onInput);
      if (SIC.back) SIC.back.add(ID, androidBack);                          // (replaces the plain "close the window" that every window gets)
    }
    SIC.openModal(ID);
    m.scrollTop = keepScroll ? top : 0;
  }
  // The phone's Back button: one step back, exactly as the Back button on the screen does (v0.8.1). On the first step that button is Cancel, or Back to the program list it came from.
  function androidBack() {
    var m = $(ID), b = m && m.querySelector('[data-a="back"],[data-a="toprogs"],[data-a="close"]');
    if (b && st) b.click(); else SIC.closeModal(ID);
  }
  function err(msg) { var e = $('wzErr'); if (!e) return; e.textContent = msg || ''; e.classList.toggle('hidden', !msg); }
  function onInput(e) {
    var t = e.target;
    if (t.id === 'wzSkip') st.skip = t.value;
    else if (t.id === 'wzName') st.name = t.value;
  }
  function setCount(n) {
    if (n === st.count) return;
    st.count = n;
    st.days = L.PRESET[n].slice();
  }
  function applyPreset(v) {
    st.on = {}; st.tok = {}; st.worn = false;
    if (v === 'full') { L.EQ.forEach(function (g) { st.on[g.id] = true; }); L.MACHINES.forEach(function (x) { st.tok[x[0]] = true; }); ['db', 'bb', 'kb', 'bench', 'rack', 'pullup', 'dip'].forEach(function (k) { st.tok[k] = true; }); }
    else if (v === 'home') { st.on.free = true; st.on.bw = true; st.tok.db = true; st.tok.bench = true; }
    else if (v === 'bw') { st.on.bw = true; }
    else if (v === 'dbbar') { st.on.free = true; st.on.bw = true; st.tok.db = true; st.tok.bench = true; st.tok.pullup = true; st.tok.dip = true; }
    else if (v === 'barbell') { st.on.free = true; st.on.bw = true; st.tok.db = true; st.tok.bb = true; st.tok.bench = true; st.tok.rack = true; st.tok.pullup = true; }
  }
  var PGOAL = { bls: 'muscle', tls: 'lean', novice: 'strength' };           // the goal a ready-made routine is built for (it sets the cardio and the eating phases that make sense)
  function startProgram(o) {                                               // o = { program, phase, nutr }: a ready-made routine fixes its days, lifts and reps; the wizard then asks for the weekdays, gear, injuries and cardio
    var p = PG.get(o.program), g;
    if (!p || p.builder) return false;
    g = PGOAL[String(p.id).replace(/\d.*$/, '')] || 'muscle';
    st.program = p.id; st.phase = Math.max(1, Math.min(p.phases || 1, parseInt(o.phase, 10) || 1)); st.count = p.days; st.days = p.weekdays.slice();
    st.goals = [g]; st.main = g; st.nutr = o.nutr || ''; st.plan = null; st.cplan = null; st.step = 0;
    if (!Object.keys(st.on).length) applyPreset(/db$/.test(p.id) ? 'dbbar' : p.id === 'novice3' ? 'barbell' : 'full');          // first time: tick the gear the routine uses (the person can change it)
    return true;
  }
  function rungMove(key, dir) {                                            // the calisthenics plan with one ladder moved to the next rung that gear and injuries allow, or null
    var cur = st.plan && st.plan.rungs, j, o, p, o2 = genOpts();
    if (!cur || !PG.LADDERS[key]) return null;
    for (j = cur[key] + dir; j >= 0 && j < PG.LADDERS[key].names.length; j += dir) {
      o = JSON.parse(JSON.stringify(cur)); o[key] = j;
      p = PG.caliBuild({ weekdays: st.days, level: st.level, rungs: o, equip: o2.equip, injuries: o2.injuries, avoidMuscles: o2.avoidMuscles, skip: o2.skip, maxMin: o2.maxMin });
      if (p.ok && p.rungs[key] === j) return { rungs: p.rungs, plan: p };
    }
    return null;
  }
  function onClick(e) {
    var t = e.target.closest('[data-a]'), a, v, i, fl, id;
    if (!t || !st) return;
    if (t.tagName === 'A') e.preventDefault();
    a = t.getAttribute('data-a'); v = t.getAttribute('data-v');
    st.gnote = '';                                                         // (the little note under the goal tiles lasts until the next tap)
    var hadRun = st.goals.indexOf('runner') >= 0;
    switch (a) {
      case 'close': SIC.closeModal(ID); return;
      case 'back': st.step = Math.max(0, st.step - 1); st.plan = null; st.cplan = null; render(); return;
      case 'next': {
        fl = flow(); id = fl[st.step];
        var pr = problem(id);
        if (pr) { err(pr); return; }
        st.step = Math.min(fl.length - 1, st.step + 1); st.plan = null; st.cplan = null; if (fl[st.step] === 'review') st.name = '';
        render(); return;
      }
      case 'goto': i = flow().indexOf(v); if (i >= 0) { st.step = i; st.plan = null; st.cplan = null; render(); } return;
      case 'fold': st.open[v] = !st.open[v]; render(true); return;                 // (opening a box must not remake the plan: swaps stay)
      case 'goal': {                                                          // a goal tile: tap to pick it (a second goal has to go with the main one, and a third takes the second one's place), tap again to put it back
        i = st.goals.indexOf(v);
        if (i >= 0) {
          if (st.goals.length === 1) { st.gnote = 'Keep at least one goal. Tap another one to change it.'; break; }
          st.goals.splice(i, 1);
          if (st.main === v) { st.main = st.goals[0]; applySuggest(st.main); }
        } else {
          id = blockedWhy(v);
          if (id) {                                                           // does not go with the main goal: it becomes the main goal, and a picked goal that does go with it stays as the extra
            var keep = st.goals.filter(function (g) { return !G.pairWhy(v, g); }), ng2 = G.normalizeGoals([v].concat(keep), v);
            st.goals = ng2.goals; st.main = ng2.primary; applySuggest(st.main);
            st.gnote = 'Switched to ' + SHORT[v] + '. ' + id.replace(/ Pick one\.$/, '');
            break;
          }
          if (st.goals.length >= G.MAXGOALS) st.goals = [st.main];            // (two is the most: the new goal takes the extra one's place)
          st.goals.push(v);
          id = G.normalizeGoals(st.goals, st.main);                            // (calisthenics always leads)
          st.goals = id.goals;
          if (id.primary !== st.main) { st.main = id.primary; applySuggest(st.main); }
        }
        break;
      }
      case 'main': {
        if (st.goals.indexOf(v) < 0 || st.main === v) return;
        if (st.goals.indexOf('calisthenics') >= 0) { err('Ultimate Calisthenics always leads: the other goal adds extras around it.'); return; }
        id = G.normalizeGoals(st.goals, v); st.goals = id.goals; st.main = id.primary; applySuggest(st.main);
        break;
      }
      case 'nutr': st.nutr = v; break;
      case 'touch': {                                                         // light leg work on the other days: the week is built again (a hand swap would be lost)
        var nsw2 = swappedCount(st.plan), flip = function () { st.touch = !touchOn(); st.plan = null; st.cplan = null; render(true); };
        if (nsw2) {
          SIC.choose({ title: 'Change the leg work?', message: 'This builds the week again and replaces the ' + nsw2 + ' swap' + (nsw2 > 1 ? 's' : '') + ' you made by hand.', options: [{ label: 'Rebuild the week', value: 'go', kind: 'danger' }] }, function (val) { if (val === 'go' && st) flip(); });
          return;
        }
        flip(); return;
      }
      case 'toprogs': SIC.closeModal(ID); try { if (SIC.progs) SIC.progs.open(); } catch (e2) { SIC.err(e2, 'programs'); } return;
      case 'clevel':
        if (v === 'none' && G.cardioFloor(goalProf().goals) !== 'none') { err('Running is one of your goals, so there is always some cardio. Pick how much.'); return; }          // (dimmed, but it still answers when tapped)
        touchCardio(); st.clevel = v; break;
      case 'ctype': { touchCardio(); i = st.ctypes.indexOf(v); if (i >= 0) st.ctypes.splice(i, 1); else st.ctypes.push(v); st.ctypes = Object.keys(G.CARDIO_TYPES).filter(function (k) { return st.ctypes.indexOf(k) >= 0; }); break; }
      case 'hiit': touchCardio(); st.hiit = !st.hiit; break;
      case 'creset': st.cTouched = false; st.cplan = null; break;
      case 'count': setCount(parseInt(v, 10)); break;
      case 'day': i = parseInt(v, 10); if (st.days.indexOf(i) >= 0) st.days.splice(st.days.indexOf(i), 1); else if (st.days.length < st.count) st.days.push(i); else { err('You picked ' + st.count + ' day' + (st.count > 1 ? 's' : '') + ' already. Untick one first.'); return; } break;
      case 'spread': st.days = L.PRESET[st.count].slice(); break;
      case 'eq': st.on[v] = !st.on[v]; break;
      case 'tok': st.tok[v] = !st.tok[v]; break;
      case 'worn': st.worn = !st.worn; break;
      case 'allm': L.MACHINES.forEach(function (x) { st.tok[x[0]] = true; }); break;
      case 'nonem': L.MACHINES.forEach(function (x) { st.tok[x[0]] = false; }); break;
      case 'eqpreset': applyPreset(v); break;
      case 'area': if (st.inj[v]) delete st.inj[v]; else st.inj[v] = 'easy'; break;
      case 'lvl': st.inj[v] = t.getAttribute('data-l'); break;
      case 'mus': st.mus[v] = !st.mus[v]; break;
      case 'level': st.level = v; break;
      case 'time': st.maxMin = parseInt(v, 10); break;
      case 'sup': st.sup = !st.sup; break;
      case 'drop': st.drop = !st.drop; break;
      case 'shuffle': {
        var nsw = swappedCount(st.plan);
        if (nsw) {                                                          // a whole new plan would throw away what the person swapped by hand
          SIC.choose({ title: 'Shuffle everything?', message: 'This builds a whole new set of exercises and replaces the ' + nsw + ' you swapped by hand.', options: [{ label: 'Shuffle everything', value: 'go', kind: 'danger' }] },
            function (val) { if (val === 'go' && st) { st.seed++; st.plan = null; render(true); } });
          return;
        }
        st.seed++; st.plan = null; render(true); return;
      }
      case 'rung': {
        var mv = rungMove(t.getAttribute('data-k'), parseInt(v, 10));
        if (!mv) { SIC.toast(parseInt(v, 10) < 0 ? 'That is the easiest version your gear and injury settings allow.' : 'That is the hardest version your gear and injury settings allow.'); return; }
        st.rungs = mv.rungs; st.plan = mv.plan; st.planOpts = genOpts(); render(true); return;
      }
      case 'swap': {
        var di = parseInt(t.getAttribute('data-d'), 10), ei = parseInt(t.getAttribute('data-i'), 10), before = st.plan, ex = before && before.days && before.days[di] && before.days[di].exercises[ei], how, res, fw;
        if (!ex) return;
        if (t.getAttribute('aria-disabled') === 'true') { SIC.toast(NOALT); return; }
        how = v === 'prev' ? -1 : v === 'next' ? 1 : v === 'rand' ? 'shuffle' : { to: ex.orig };
        res = L.swap(before, st.planOpts || genOpts(), di, ei, how);
        if (!res.ok) { SIC.toast(res.error); return; }
        st.plan = res.plan;
        if (before.program === 'cali' && st.plan !== before) st.plan.days.forEach(function (d, x) { d.exercises.forEach(function (y, z) { var o = before.days[x] && before.days[x].exercises[z]; if (o && o.ladder) y.ladder = o.ladder; }); });          // (the ladder arrows survive a swap)
        fw = res.plan.warnings.filter(function (w) { return !before.warnings.some(function (x) { return x.text === w.text; }); })[0];
        render(true);
        if (fw) SIC.toast('Heads up: ' + fw.text.replace(/\. .*$/, '.'));
        return;
      }
      case 'save': save(true); return;
      case 'saveonly': save(false); return;
      default: return;
    }
    if (a === 'goal' && !hadRun && st.goals.indexOf('runner') >= 0 && st.cTouched && st.ctypes.indexOf('run') < 0) {          // a running goal picked after the cardio kinds were chosen brings Running into them (the untouched suggestion does the same); unticking it again is up to the person
      st.ctypes.push('run'); st.ctypes = Object.keys(G.CARDIO_TYPES).filter(function (k) { return st.ctypes.indexOf(k) >= 0; });
    }
    st.plan = null; st.cplan = null;                                       // (any answer changes what the plan would be)
    render(true);
  }
  // "Jump right in" (v0.9.0): a ready-made routine exactly as it is written. Its own days, lifts, sets, target reps and set types, and nothing else: no cardio, no light leg work, nothing swapped for your equipment or
  // injuries, nothing taken from the answers you gave the builder before. It is saved, made the active routine and opened on the Log tab without a single screen in between: the builder is only for "Make changes".
  // (installProgram does not touch the builder's own state at all.)
  function open(o) {
    if (o && o.program && o.jump) {
      if (!installProgram(o.program, o.phase)) { try { SIC.toast('That routine could not be set up. Try Make changes.'); } catch (e) {} }
      return;
    }
    st = fresh();
    if (o && o.program) startProgram(o);
    render();
  }

  // Smart Sics (0.15.3): answers gathered in a conversation become the wizard's own choices, then the Review page opens with the week built.
  // Nothing is saved: the person still looks it over and taps Save. Unknown values are ignored, so a half-filled answer keeps the wizard's own defaults.
  function fill(a) {
    a = a || {};
    if (!st || !document.querySelector('#' + ID + ':not(.hidden)')) { st = fresh(); }
    var gs, ng, n, eq;
    if (Array.isArray(a.goals) && a.goals.length) {
      gs = a.goals.filter(function (g, i, arr) { return G.GOALS[g] && arr.indexOf(g) === i; }).slice(0, G.MAXGOALS);
      if (gs.length) { ng = G.normalizeGoals(gs, gs.indexOf(a.main) >= 0 ? a.main : gs[0]); st.goals = ng.goals; st.main = ng.primary; }
    }
    if (a.nutrition === '' || a.nutrition === 'none') st.nutr = ''; else if (a.nutrition && G.NUTRITION[a.nutrition]) st.nutr = a.nutrition;
    n = parseInt(a.days_per_week, 10); if (n >= 1 && n <= 7) { st.count = n; st.days = L.PRESET[n].slice(); }
    if (Array.isArray(a.weekdays)) { var wd = a.weekdays.map(Number).filter(function (d, i, arr) { return d >= 0 && d <= 6 && arr.indexOf(d) === i; }); if (wd.length >= 1 && wd.length <= 7) { st.count = wd.length; st.days = wd; } }
    if (L.LEVELS[a.level]) st.level = a.level;
    if (Number(a.minutes) > 0) st.maxMin = nearTime(Number(a.minutes));
    if (Array.isArray(a.equipment) && a.equipment.length) {
      eq = a.equipment.map(String);
      if (eq.indexOf('full_gym') >= 0) applyPreset('full');
      else {
        applyPreset('none');
        eq.forEach(function (k) {
          if (k === 'machines') { st.on.machines = true; L.MACHINES.forEach(function (x) { st.tok[x[0]] = true; }); }
          else if (k === 'cable' || k === 'band' || k === 'bw') st.on[k] = true;
          else if (['db', 'bb', 'kb', 'bench', 'rack'].indexOf(k) >= 0) { st.on.free = true; st.tok[k] = true; }
          else if (k === 'pullup' || k === 'dip') { st.on.bw = true; st.tok[k] = true; }
          else if (['vest', 'ankle', 'wrist'].indexOf(k) >= 0) { st.on.bw = true; st.worn = true; st.tok[k] = true; }
          else if (/^mch:/.test(k)) { st.on.machines = true; st.tok[k] = true; }
        });
        if (!Object.keys(st.on).length) st.on.bw = true;
      }
    }
    if (a.injuries && typeof a.injuries === 'object') { st.inj = {}; L.AREAS.forEach(function (ar) { var v = a.injuries[ar.id]; if (v === 'easy' || v === 'avoid') st.inj[ar.id] = v; }); }
    if (a.cardio && typeof a.cardio === 'object') {
      st.cTouched = true; if (G.CARDIO_LEVELS[a.cardio.level]) st.clevel = a.cardio.level;
      if (Array.isArray(a.cardio.types)) st.ctypes = a.cardio.types.filter(function (t) { return G.CARDIO_TYPES[t]; });
      st.hiit = !!a.cardio.hiit;
    }
    if (a.supersets !== undefined) st.sup = !!a.supersets;
    if (a.dropsets !== undefined) st.drop = !!a.dropsets;
    st.program = ''; st.plan = null; st.cplan = null; st.name = a.name ? String(a.name).slice(0, 40) : '';
    st.step = flow().indexOf('review'); render();
    return { ok: true, goals: st.goals.slice(), days: st.days.slice(), level: st.level, minutes: st.maxMin, equipment: tokens(), injuries: JSON.parse(JSON.stringify(st.inj)) };
  }

  // ------------------------------------------------------------------ saving
  function uniqueId() { var id = 'wiz_' + Date.now(), n = 2, base = id; while (appState.routines[id]) id = base + '_' + (n++); return id; }
  function ensureInDb(e) {
    try { if (!exerciseDatabase.some(function (x) { return x.name.toLowerCase() === e.name.toLowerCase(); })) exerciseDatabase.push({ name: e.name, muscle: e.muscle }); } catch (x) { SIC.err(x, 'exercise database'); }
  }
  function cardioSet() { return { type: 'Normal', weight: '', reps: '', p2Weight: '', p2Reps: '' }; }
  function lightFlag(o, e) { if (e && e.light) o.light = true; return o; }
  function fillDays(r, p, cp) {                                            // r.days / r.weekdays from the plan: "Mon \u00b7 Push" keys, the lifts as they are, cardio sessions on their own day or after the lifts
    mergedDays(p, cp).forEach(function (m) {
      var key = dayName(m.weekday) + ' ' + DOT + ' ' + (m.lift ? m.lift.label : 'Cardio'), list = [];
      if (m.lift) m.lift.exercises.forEach(function (e) {
        ensureInDb(e);
        list.push(lightFlag({ name: e.name, target: e.target, muscle: e.muscle, sets: e.types.map(function (t) { return { type: t, weight: '', reps: '', p2Weight: '', p2Reps: '' }; }) }, e));
      });
      m.cardio.forEach(function (s) { var c = G.cardioEntry(s); c.sets = [cardioSet()]; list.push(c); });
      r.weekdays[key] = m.weekday;
      r.days[key] = list;
    });
  }
  function toRoutine(p, name, cp) {                                        // the plan (+ its cardio sessions) as a routine the app can log: lifting days, cardio on its own day or tacked on after the lifts
    var gp = goalProf(), r = { id: uniqueId(), name: name, days: {}, weekdays: {}, wizard: { split: p.split, level: p.level, days: st.days.slice(), equip: tokens(), injuries: JSON.parse(JSON.stringify(st.inj)), made: Date.now(),
      goals: st.goals.slice(), main: st.main, nutrition: gp.nutrition, program: p.program || '', phase: p.phase || 0, touches: L.legTouchDays(p), rungs: p.rungs ? JSON.parse(JSON.stringify(p.rungs)) : null, cardio: cp ? { level: cp.level, types: cp.types.slice(), minutes: cp.minutes } : null } };
    fillDays(r, p, cp);
    L.normalize(r);
    return r;
  }
  function installProgram(id, phase) {                                     // -> the routine that was made, or null (nothing is saved then)
    var p = PG.get(id), pl, r, lv = 'intermediate', gp, g;
    if (!p || p.builder) return null;
    phase = Math.max(1, Math.min(p.phases || 1, parseInt(phase, 10) || 1));
    g = PGOAL[String(p.id).replace(/\d.*$/, '')] || 'muscle';
    try { if (SIC.profile && L.LEVELS[SIC.profile.level()]) lv = SIC.profile.level(); } catch (e) {}
    gp = G.profile({ goals: [g], primary: g, level: lv, nutrition: '' });
    pl = PG.build(id, { phase: phase, level: gp.levelEff, maxMin: 120 });              // (no equipment, injuries, weekdays or leg touches: the routine as it is printed)
    if (!pl || !pl.ok) { SIC.err(new Error((pl && pl.error) || 'no plan'), 'ready-made routine'); return null; }
    r = { id: uniqueId(), name: pl.split, days: {}, weekdays: {}, wizard: { split: pl.split, level: pl.level, days: p.weekdays.slice(), equip: [], injuries: {}, made: Date.now(),
      goals: [g], main: g, nutrition: gp.nutrition, program: id, phase: pl.phase || 0, touches: [], rungs: null, cardio: null, asWritten: true } };
    fillDays(r, pl, null);
    L.normalize(r);
    appState.routines[r.id] = r;
    selectRoutine(r.id); try { switchTab('log'); } catch (e) {}
    SIC.saveNow();
    try { SIC.emit('routine:created', { id: r.id, wizard: r.wizard }); } catch (e) {}
    SIC.toast('Routine saved and ready to log');
    return r;
  }
  function save(activate) {
    var p = st.plan, name, r;
    if (!p || !p.ok) return;
    name = String(st.name || '').trim() || defaultName(p);
    r = toRoutine(p, name, cardioPlan());
    appState.routines[r.id] = r;
    try { SIC.cfg.set('wizLast', { count: st.count, days: st.days, on: st.on, tok: st.tok, worn: st.worn, inj: st.inj, mus: st.mus, skip: st.skip, level: st.level, maxMin: st.maxMin, goals: st.goals, main: st.main, nutr: st.nutr, cTouched: st.cTouched, clevel: st.clevel, ctypes: st.ctypes, hiit: st.hiit, touch: st.touch !== false, profLevel: SIC.profile ? SIC.profile.level() : '' }); } catch (e) {}
    SIC.closeModal(ID);
    if (activate) { selectRoutine(r.id); try { switchTab('log'); } catch (e) {} } else { SIC.saveNow(); try { renderRoutinesTab(); switchTab('routines'); } catch (e) {} }
    SIC.saveNow();
    try { SIC.emit('routine:created', { id: r.id, wizard: r.wizard }); } catch (e) {}
    SIC.toast(activate ? 'Routine saved and ready to log' : 'Routine saved');
  }

  // ------------------------------------------------------------------ the Log tab opens on today's workout (or the next one) for wizard routines
  function wdOfKey(k) { var m = /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) · /.exec(k); return m ? L.WD.indexOf(m[1]) : -1; }
  var _auto = window.autoSelectCurrentDay;
  window.autoSelectCurrentDay = function () {
    try {
      var r = appState.routines[appState.activeRoutineId], by = {}, any = false, today, i, wd;
      if (r && r.days) {
        Object.keys(r.days).forEach(function (k) { var d = wdOfKey(k); if (d >= 0) { by[d] = k; any = true; } });
        if (any) {
          today = new Date().getDay();
          for (i = 0; i < 7; i++) { wd = (today + i) % 7; if (by[wd]) { appState.activeDay = by[wd]; return; } }
        }
      }
    } catch (e) { SIC.err(e, 'auto day'); }
    return _auto.apply(this, arguments);
  };

  // ------------------------------------------------------------------ every routine has target reps and a type on every set
  function normalizeAll() {
    var n = 0;
    try { Object.keys(appState.routines).forEach(function (id) { var f = L.normalize(appState.routines[id]); n += f.target + f.sets + f.types; }); } catch (e) { SIC.err(e, 'normalize'); }
    if (n) SIC.saveNow();
    return n;
  }
  SIC.routines = SIC.routines || {};
  SIC.routines.normalize = normalizeAll;
  var _rt = window.renderRoutinesTab;
  window.renderRoutinesTab = function () { normalizeAll(); return _rt.apply(this, arguments); };
  var _ds = window.renderActiveDaySelector;
  window.renderActiveDaySelector = function () { normalizeAll(); return _ds.apply(this, arguments); };
  var _imp = window.processImportCode;
  window.processImportCode = function () { var r = _imp.apply(this, arguments); normalizeAll(); return r; };

  // ------------------------------------------------------------------ the manual builder: target reps for every exercise and a type for every set are REQUIRED
  var BD = null, QUICK = ['3-5', '4-6', '6-8', '8-10', '8-12', '10-12', '10-15', '12-15', '15-20', '30-60 Sec'];
  var MUSCLES = ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'QUADS', 'CALVES', 'CORE', 'CARDIO', 'OTHER'], bound = false, MINUTES = [10, 15, 20, 30, 45, 60];
  function isCardio(e) { return !!e && e.muscle === 'CARDIO'; }
  function cardioMin(t) { var m = /^\s*(\d{1,3})\s*(?:min(?:ute)?s?)?\s*$/i.exec(String(t == null ? '' : t)); return m && +m[1] >= 1 ? +m[1] + ' Min' : ''; }          // '30', '30 min' -> '30 Min', else ''
  function known(name) {
    var n = String(name || '').trim().toLowerCase(), d = null, lib = L.byName(name);
    try { d = exerciseDatabase.filter(function (x) { return x.name.toLowerCase() === n; })[0] || null; } catch (e) {}
    if (!d && !lib) return null;
    return { muscle: d ? d.muscle : L.APPMU[lib.m], target: lib ? L.targetText(lib, 0) : '' };
  }
  function newEx(name) {
    var k = known(name), e = { name: name || '', target: k ? k.target : '', muscle: k ? k.muscle : '', sets: ['Normal', 'Normal', 'Normal'] };
    if (isCardio(e)) fitCardio(e);
    return e;
  }
  function fitCardio(e) { e.sets = ['Normal']; e.target = cardioMin(e.target) || '30 Min'; }                       // (a cardio exercise is one block of minutes: no set types, no set count)
  function fitLifting(e) { if (e.sets.length < 2) e.sets = ['Normal', 'Normal', 'Normal']; if (/min$/i.test(String(e.target || '').trim())) e.target = ''; }
  function suggestions() {
    var seen = {}, out = [];
    try { exerciseDatabase.forEach(function (x) { if (!seen[x.name]) { seen[x.name] = 1; out.push(x.name); } }); } catch (e) {}
    L.LIB.forEach(function (d) { if (!seen[d.name]) { seen[d.name] = 1; out.push(d.name); } });
    return out;
  }
  function renderBuilder() {
    var box = $('builderDaysContainer'), dl = $('sicExNames');
    if (!box || !BD) return;
    if (!dl) { dl = document.createElement('datalist'); dl.id = 'sicExNames'; dl.innerHTML = suggestions().map(function (n) { return '<option value="' + h(n) + '">'; }).join(''); document.body.appendChild(dl); }
    box.innerHTML = BD.days.map(function (d, di) {
      return '<div class="themed-card border rounded-xl p-3 space-y-3" data-d="' + di + '"><div class="flex items-center gap-2"><input type="text" data-f="dname" data-d="' + di + '" value="' + h(d.name) + '" placeholder="Day name *" maxlength="40" class="flex-1 themed-input border rounded px-2 py-1.5 text-xs font-bold outline-none">' +
        '<button type="button" data-act="delday" data-d="' + di + '" class="icon-btn hover:text-red-400" aria-label="Remove day"><i class="fa-solid fa-trash-can"></i></button></div>' +
        d.ex.map(function (e, ei) {
          return '<div class="sic-bx" data-d="' + di + '" data-e="' + ei + '"><div class="flex items-center gap-2"><input type="text" list="sicExNames" data-f="name" data-d="' + di + '" data-e="' + ei + '" value="' + h(e.name) + '" placeholder="Exercise name *" class="flex-1 min-w-0 themed-input border rounded px-2 py-1.5 text-xs font-bold outline-none">' + (window.SIC && SIC.info ? SIC.info.btn(e.name, 'sm') : '') +
            '<select data-f="muscle" data-d="' + di + '" data-e="' + ei + '" class="themed-input border rounded px-1 py-1.5 text-[10px] font-bold outline-none"><option value=""' + (e.muscle ? '' : ' selected') + '>Muscle *</option>' + MUSCLES.map(function (m) { return '<option value="' + m + '"' + (m === e.muscle ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select>' +
            '<button type="button" data-act="delex" data-d="' + di + '" data-e="' + ei + '" class="icon-btn hover:text-red-400" aria-label="Remove exercise"><i class="fa-solid fa-xmark"></i></button></div>' +
            (isCardio(e) ?
              '<div class="flex items-center gap-2 mt-2"><label class="text-[10px] font-black muted whitespace-nowrap">Minutes *</label><input type="text" inputmode="numeric" data-f="target" data-d="' + di + '" data-e="' + ei + '" value="' + h(String(e.target || '').replace(/\s*min$/i, '')) + '" placeholder="e.g. 30" maxlength="3" class="w-28 themed-input border rounded px-2 py-1.5 text-xs font-bold outline-none"><span class="text-[10px] muted">Cardio is logged in miles and minutes: no sets.</span></div>' +
              '<div class="sic-chips flex flex-wrap gap-1 mt-1.5">' + MINUTES.map(function (q) { return '<button type="button" data-act="quick" data-d="' + di + '" data-e="' + ei + '" data-v="' + q + ' Min" class="sic-chip">' + q + ' min</button>'; }).join('') + '</div></div>' :
              '<div class="flex items-center gap-2 mt-2"><label class="text-[10px] font-black muted whitespace-nowrap">Target reps *</label><input type="text" data-f="target" data-d="' + di + '" data-e="' + ei + '" value="' + h(e.target) + '" placeholder="e.g. 8-12" maxlength="14" class="w-28 themed-input border rounded px-2 py-1.5 text-xs font-bold outline-none"></div>' +
              '<div class="sic-chips flex flex-wrap gap-1 mt-1.5">' + QUICK.map(function (q) { return '<button type="button" data-act="quick" data-d="' + di + '" data-e="' + ei + '" data-v="' + q + '" class="sic-chip">' + q + '</button>'; }).join('') + '</div>' +
              '<div class="flex items-center gap-1.5 flex-wrap mt-2"><span class="text-[10px] font-black muted">Sets *</span>' + e.sets.map(function (t, si) {
                return '<select data-f="stype" data-d="' + di + '" data-e="' + ei + '" data-i="' + si + '" class="themed-input border rounded px-1 py-1 text-[10px] font-bold outline-none">' + L.TYPES.map(function (x) { return '<option value="' + x + '"' + (x === t ? ' selected' : '') + '>' + (si + 1) + ' ' + x + '</option>'; }).join('') + '</select>';
              }).join('') +
              '<button type="button" data-act="delset" data-d="' + di + '" data-e="' + ei + '" class="px-2 py-1 rounded themed-input border text-xs font-black" aria-label="Remove a set">&minus;</button><button type="button" data-act="addset" data-d="' + di + '" data-e="' + ei + '" class="px-2 py-1 rounded themed-input border text-xs font-black" aria-label="Add a set">+</button></div></div>');
        }).join('') +
        '<button type="button" data-act="addex" data-d="' + di + '" class="text-xs themed-accent-text font-bold">+ Add Exercise</button></div>';
    }).join('');
    if (!bound) { bound = true; box.addEventListener('click', bClick); box.addEventListener('input', bInput); box.addEventListener('change', bChange); }
  }
  function ref(el) { return { d: BD.days[+el.getAttribute('data-d')], e: el.hasAttribute('data-e') ? BD.days[+el.getAttribute('data-d')].ex[+el.getAttribute('data-e')] : null, i: +el.getAttribute('data-i') }; }
  function bInput(ev) {
    var t = ev.target, f = t.getAttribute('data-f'), r;
    if (!f || !BD) return;
    r = ref(t);
    if (f === 'dname') r.d.name = t.value;
    else if (f === 'name') { r.e.name = t.value; var ib = t.parentNode && t.parentNode.querySelector('.sic-info'); if (ib) ib.setAttribute('data-info', t.value); }      // the (i) button follows what is typed
    else if (f === 'target') { r.e.target = t.value; t.classList.toggle('sic-bad', t.value.trim() !== '' && !(isCardio(r.e) ? cardioMin(t.value) : L.cleanTarget(t.value))); }
    if (f === 'dname' || f === 'name') t.classList.remove('sic-bad');
  }
  function bChange(ev) {
    var t = ev.target, f = t.getAttribute('data-f'), r, k, box, was;
    if (!f || !BD) return;
    r = ref(t);
    if (f === 'muscle') { was = isCardio(r.e); r.e.muscle = t.value; t.classList.remove('sic-bad'); if (was !== isCardio(r.e)) { if (isCardio(r.e)) fitCardio(r.e); else fitLifting(r.e); renderBuilder(); } }
    else if (f === 'stype') r.e.sets[r.i] = t.value;
    else if (f === 'name') {
      k = known(t.value);
      if (k) {
        was = isCardio(r.e); r.e.muscle = k.muscle; box = t.closest('.sic-bx');
        box.querySelector('[data-f="muscle"]').value = k.muscle;
        if (was !== isCardio(r.e)) { if (isCardio(r.e)) fitCardio(r.e); else fitLifting(r.e); if (!(isCardio(r.e) ? cardioMin(r.e.target) : L.cleanTarget(r.e.target)) || !r.e.target) r.e.target = k.target || r.e.target; renderBuilder(); return; }
        if (!(isCardio(r.e) ? cardioMin(r.e.target) : L.cleanTarget(r.e.target)) && k.target) { r.e.target = k.target; box.querySelector('[data-f="target"]').value = isCardio(r.e) ? String(k.target).replace(/\s*min$/i, '') : k.target; box.querySelector('[data-f="target"]').classList.remove('sic-bad'); }
      }
    }
  }
  function bClick(ev) {
    var t = ev.target.closest('[data-act]'), a, r, di, ei;
    if (!t || !BD) return;
    a = t.getAttribute('data-act'); di = +t.getAttribute('data-d'); ei = t.hasAttribute('data-e') ? +t.getAttribute('data-e') : -1;
    r = BD.days[di];
    if (a === 'addex') r.ex.push(newEx(''));
    else if (a === 'delex') r.ex.splice(ei, 1);
    else if (a === 'delday') BD.days.splice(di, 1);
    else if (a === 'addset') { var s = r.ex[ei].sets; if (s.length < 10) s.push(s[s.length - 1] || 'Normal'); }
    else if (a === 'delset') { var s2 = r.ex[ei].sets; if (s2.length > 1) s2.pop(); }
    else if (a === 'quick') { r.ex[ei].target = t.getAttribute('data-v'); }
    else return;
    renderBuilder();
  }
  window.openCustomRoutineBuilder = function () {
    BD = { days: [{ name: 'Push', ex: [newEx('Barbell Bench Press')] }] };
    $('builderRoutineName').value = ''; $('builderRoutineName').classList.remove('sic-bad');
    renderBuilder();
    $('routineBuilderModal').classList.remove('hidden');
  };
  window.renderBuilderDays = renderBuilder;
  window.builderAddDay = function () { if (!BD) return; BD.days.push({ name: '', ex: [] }); renderBuilder(); };
  function manualProblems() {                                             // [{el, msg}] : everything the builder still needs
    var out = [], box = $('builderDaysContainer'), nm = $('builderRoutineName'), seen = {};
    function bad(el, msg) { if (el) el.classList.add('sic-bad'); out.push({ el: el, msg: msg }); }
    box.querySelectorAll('.sic-bad').forEach(function (x) { x.classList.remove('sic-bad'); }); nm.classList.remove('sic-bad');
    if (!nm.value.trim()) bad(nm, 'Give the routine a name.');
    if (!BD.days.length) out.push({ el: null, msg: 'Add at least one workout day.' });
    BD.days.forEach(function (d, di) {
      var dn = box.querySelector('[data-f="dname"][data-d="' + di + '"]'), key = d.name.trim().toLowerCase();
      if (!key) bad(dn, 'Every day needs a name.');
      else if (seen[key]) bad(dn, 'Two days are both called "' + d.name.trim() + '".');
      seen[key] = 1;
      if (!d.ex.length) out.push({ el: dn, msg: (d.name.trim() || 'A day') + ' needs at least one exercise.' });
      d.ex.forEach(function (e, ei) {
        var q = '[data-d="' + di + '"][data-e="' + ei + '"]';
        if (!e.name.trim()) bad(box.querySelector('[data-f="name"]' + q), 'Every exercise needs a name.');
        if (MUSCLES.indexOf(e.muscle) < 0) bad(box.querySelector('[data-f="muscle"]' + q), (e.name.trim() || 'Every exercise') + ' needs a muscle group.');
        if (isCardio(e)) { if (!cardioMin(e.target)) bad(box.querySelector('[data-f="target"]' + q), (e.name.trim() || 'Every cardio exercise') + ' needs minutes, like 30.'); return; }
        if (!L.cleanTarget(e.target)) bad(box.querySelector('[data-f="target"]' + q), (e.name.trim() || 'Every exercise') + ' needs target reps, like 8-12 (or 30-60 Sec).');
        if (!e.sets.length || e.sets.some(function (x) { return L.TYPES.indexOf(x) < 0; })) bad(box.querySelector('[data-f="stype"]' + q), (e.name.trim() || 'Every exercise') + ' needs a type on every set.');
      });
    });
    return out;
  }
  window.saveCustomRoutine = function () {
    if (!BD) return;
    var errs = manualProblems(), id, days = {};
    if (errs.length) {
      SIC.toast(errs[0].msg + (errs.length > 1 ? ' (+' + (errs.length - 1) + ' more)' : ''));
      var el = errs[0].el; if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'center' }); } catch (e) {} }
      return;
    }
    BD.days.forEach(function (d) {
      days[d.name.trim()] = d.ex.map(function (e) {
        if (isCardio(e)) return { name: e.name.trim(), target: cardioMin(e.target), muscle: 'CARDIO', cardio: true, sets: [cardioSet()] };
        return { name: e.name.trim(), target: L.cleanTarget(e.target), muscle: e.muscle, sets: e.sets.map(function (t) { return { type: t, weight: '', reps: '', p2Weight: '', p2Reps: '' }; }) };
      });
    });
    id = 'custom_' + Date.now();
    appState.routines[id] = { id: id, name: $('builderRoutineName').value.trim(), days: days };
    saveState();
    closeRoutineBuilder();
    switchTab('routines');
  };

  // ------------------------------------------------------------------ entry points
  function addButton() {
    var list = $('routinesList'), b;
    if (!list || $('sicWizBtn')) return;
    b = document.createElement('button'); b.id = 'sicWizBtn'; b.type = 'button';
    b.className = 'w-full themed-card border rounded-xl p-3 flex items-center gap-3 text-left';
    b.innerHTML = '<span class="w-9 h-9 rounded-lg themed-accent-bg flex items-center justify-center shrink-0"><i class="fa-solid fa-wand-magic-sparkles"></i></span>' +
      '<span class="flex-1 min-w-0"><span class="block text-sm font-black themed-accent-text">Build for me</span>' +
      '<span class="block text-[11px] muted leading-snug">Pick your goals, days, equipment and injuries and get a full week of training, cardio included.</span></span>' +
      '<i class="fa-solid fa-chevron-right muted text-xs"></i>';
    b.addEventListener('click', function () { open(); });
    list.parentNode.insertBefore(b, list);
  }
  SIC.settings.group({ id: 'routines', title: 'Routines', icon: 'fa-calendar-days', rows: [
    { id: 'wizopen', type: 'button', label: 'Routine Builder Wizard', help: 'Pick one or two goals, your days, equipment and injuries, and get a full week of training with cardio and light leg work. Ready-made routines have their own screen: Settings > Routines.', btn: 'Start…' }
  ] });
  SIC.settings.action('wizopen', function () { try { SIC.closeModal('settingsModal'); } catch (e) {} var sm = $('settingsModal'); if (sm) sm.classList.add('hidden'); open(); });
  SIC.wizard = { open: open, fill: fill, isOpen: function () { return !!document.querySelector('#' + ID + ':not(.hidden)'); }, state: function () { return st; }, cali: cali, touchOn: touchOn, tokens: tokens, genOpts: genOpts, builder: function () { return BD; }, goalProfile: goalProf, cardioPrefs: cardioPrefs, flow: flow, plan: ensurePlan, cardioPlan: cardioPlan, toRoutine: toRoutine, dayCards: dayCards, mergedDays: mergedDays, install: installProgram };
  SIC.ready(function () { addButton(); normalizeAll(); });
})();
