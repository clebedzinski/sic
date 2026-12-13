/* ============================================================================================
   SIC goals + cardio planner (v0.7.0, goal rules reworked in v0.7.1)  -  pure functions, no DOM (window.SICGOALS)
   Turns "what do you want from training?" into numbers the routine generator (sic-lib.js) understands, and places cardio sessions on the week.
   Everything below is written in our own words.
     - at most TWO goals can be picked together (a main goal and one supporting goal); pairs that make no sense are refused with a reason
       (COMBO holds one written explanation per allowed pair, so nothing is ever stacked from per-goal sentences)
     - muscle building: 10-20 hard sets per muscle a week, heavy compounds first, a deload every ~8 weeks, step volume down one level on a long cut
     - strength: low reps, long rests, few big lifts;  fat loss: keep lifting heavy while the cardio goes up;  endurance / health / running: see PROFILES
   Cardio rules: 1-3 hours a week, mostly easy / moderate, at most ONE hard session a week by default ("more HIIT" is an opt-in for up to 3 non-consecutive
   sessions), high-impact work at most half of the total for the lifting-first goals, cardio after lifting and never before.
   ============================================================================================ */
(function (root) {
  'use strict';
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var LEVELS = ['beginner', 'intermediate', 'advanced'];
  var ORDER = ['muscle', 'strength', 'lean', 'weight', 'endurance', 'health', 'runner', 'calisthenics', 'maintain'];

  var GOALS = {
    muscle: { label: 'Build muscle', icon: 'fa-dumbbell', short: 'Bigger, fuller muscles',
      blurb: 'Heavy compound lifts first, smaller lifts after. Every muscle gets 10 to 20 hard sets a week, spread over at least two days.',
      src: 'Bigger Leaner Stronger, The Muscle & Strength Pyramid', suggest: { days: 4, maxMin: 75, cardio: 'light', types: ['walk', 'bike'] } },
    strength: { label: 'Get stronger', icon: 'fa-weight-hanging', short: 'Lift heavier',
      blurb: 'Fewer, heavier reps on the big lifts (3 to 5), long rests so every set is a real effort, and a little less total volume.',
      src: 'Starting Strength, The Muscle & Strength Pyramid', suggest: { days: 3, maxMin: 90, cardio: 'light', types: ['walk', 'bike'] } },
    lean: { label: 'Lose fat / get lean', icon: 'fa-fire-flame-curved', short: 'Lose fat, keep the muscle',
      blurb: 'Keep lifting heavy so your body holds on to muscle while you eat less. Volume is capped a little lower because recovery is tighter, and cardio is added.',
      src: 'Thinner Leaner Stronger, Bigger Leaner Stronger, The Muscle & Strength Pyramid', suggest: { days: 4, maxMin: 75, cardio: 'moderate', types: ['walk', 'bike', 'hiit'] } },
    weight: { label: 'Lose weight', icon: 'fa-scale-balanced', short: 'A simple plan you can stick to',
      blurb: 'Three easy-to-repeat full-body days with moderate reps (8 to 15) plus plenty of walking. Lifting keeps your muscle while the scale drops.',
      src: 'Thinner Leaner Stronger, Fitness For Dummies, Eat, Drink & Weigh Less', suggest: { days: 3, maxMin: 60, cardio: 'moderate', types: ['walk', 'bike'] } },
    endurance: { label: 'Build endurance', icon: 'fa-lungs', short: 'Keep going longer',
      blurb: 'Higher reps (12 to 25) with short rests so your muscles learn to keep working, and a solid dose of cardio every week.',
      src: 'Fitness Science Explained, Fitness For Dummies', suggest: { days: 3, maxMin: 60, cardio: 'moderate', types: ['run', 'bike', 'row'] } },
    health: { label: 'General health', icon: 'fa-heart-pulse', short: 'Feel good, stay capable',
      blurb: 'Two or three short full-body days that cover every major muscle, plus regular easy cardio. Enough to be healthy and strong, not enough to wear you out.',
      src: 'Fitness For Dummies, Bigger Leaner Stronger', suggest: { days: 3, maxMin: 45, cardio: 'moderate', types: ['walk', 'bike'] } },
    runner: { label: 'Become a better runner', icon: 'fa-person-running', short: 'Strength for running',
      blurb: 'Two or three strength days built around single-leg work, the back of the legs, calves and core, with just enough upper body to stay balanced. Easy, quality and long runs are placed around them.',
      src: 'Running Anatomy, Bigger Leaner Stronger', suggest: { days: 3, maxMin: 75, cardio: 'moderate', types: ['run', 'bike'] } },
    calisthenics: { label: 'Become the Ultimate Calisthenics Athlete', icon: 'fa-person-walking', short: 'Body weight, step by step',
      blurb: 'Push, pull, legs and core ladders with no equipment beyond a bar and a floor. You climb a rung when you reach the top reps and drop a rung if you cannot manage one clean rep.',
      src: 'Calisthenics: The True Bodyweight Training Guide, Bodyweight Strength Training Anatomy', suggest: { days: 4, maxMin: 60, cardio: 'light', types: ['walk', 'run'] }, program: 'calisthenics' },
    maintain: { label: 'Maintain what I have', icon: 'fa-shield-halved', short: 'Hold on to your gains',
      blurb: 'A short plan that keeps the weights heavy but trims the volume, enough to hold your muscle and strength while life is busy.',
      src: 'Bigger Leaner Stronger, The Muscle & Strength Pyramid', suggest: { days: 2, maxMin: 60, cardio: 'light', types: ['walk', 'bike'] } }
  };
  var NUTRITION = {
    maintain: { label: 'Eating to maintain', hint: 'Calories about equal to what you burn.' },
    bulk: { label: 'Bulking (eating a bit more)', hint: 'A small surplus to build muscle. The Food tab works out your calories and macros for it.' },
    cut: { label: 'Cutting (eating less)', hint: 'A deficit to lose fat. The Food tab works out your calories and macros for it.' }
  };

  // ------------------------------------------------------------------ the lifting profile (plain data for sic-lib.js: see profOf there)
  function lv3(a, b, c) { return { beginner: a, intermediate: b, advanced: c }; }
  function R(h, t3, t2, t1) { return { h: h, t3: t3, t2: t2, t1: t1 }; }
  function recipe(label, list) { return [label, list]; }
  var PROFILES = {
    muscle: null,
    // strength: heavy ranges, long rests, the big lifts only (arms, calves and abs get their work from the big lifts, so their weekly minimum is lower)
    strength: { min: 8, max: 16, lo: { BICEPS: 4, TRICEPS: 4, CALVES: 4, CORE: 4 }, goal: lv3(8, 9, 10), soft: lv3(8, 10, 11),
      reps: { 3: [3, 5], 2: [5, 8], 1: [8, 12] }, bump: 1, rest: R(210, 180, 120, 75), work: { 3: 35, 2: 35, 1: 35 }, maxEx: 6,
      recipes: { fullA: recipe('Strength A', [['squat', 3], ['hpress', 3], ['hrow', 3], ['hinge', 2], ['abs', 2]]), fullB: recipe('Strength B', [['deadlift', 3], ['vpress', 3], ['vpull', 3], ['lunge', 2], ['calf', 2]]),
        fullC: recipe('Strength C', [['squat', 3], ['ipress', 3], ['hrow', 3], ['hip', 2], ['abs', 2]]) } },
    // lean: same lifts and rep ranges as muscle building (heavy), volume capped lower
    lean: { min: 10, max: 16, goal: lv3(10, 12, 13), soft: lv3(10, 13, 15), maxEx: 9 },
    // weight: three simple full-body days, moderate reps, short rests
    weight: { min: 8, max: 14, goal: lv3(8, 10, 12), soft: lv3(10, 12, 13), reps: { 3: [8, 12], 2: [8, 12], 1: [10, 15] }, rest: R(90, 90, 75, 60), maxEx: 7,
      recipes: { fullA: recipe('Full Body A', [['squat', 3], ['hpress', 3], ['hrow', 3], ['hinge', 2], ['vpress', 2], ['abs', 2]]), fullB: recipe('Full Body B', [['lunge', 3], ['ipress', 3], ['vpull', 3], ['hip', 2], ['curl', 2], ['calf', 2]]),
        fullC: recipe('Full Body C', [['squat', 3], ['hpress', 3], ['hrow', 3], ['hinge', 2], ['ext', 2], ['abs', 2]]) } },
    endurance: { min: 8, max: 14, goal: lv3(8, 10, 12), soft: lv3(10, 12, 13), reps: { 3: [10, 15], 2: [12, 20], 1: [15, 25] }, rest: R(75, 75, 60, 45), work: { 3: 60, 2: 55, 1: 50 }, maxEx: 8,
      recipes: { fullA: recipe('Full Body A', [['squat', 3], ['hpress', 3], ['hrow', 3], ['hinge', 2], ['vpress', 2], ['abs', 2]]), fullB: recipe('Full Body B', [['lunge', 3], ['ipress', 3], ['vpull', 3], ['hip', 2], ['curl', 2], ['calf', 2]]),
        fullC: recipe('Full Body C', [['squat', 3], ['hpress', 3], ['hrow', 3], ['hinge', 2], ['ext', 2], ['abs', 2]]) } },
    // health: short full-body days that touch every major muscle
    health: { min: 6, max: 12, lo: { CALVES: 3, CORE: 4, BICEPS: 4, TRICEPS: 4 }, goal: lv3(6, 8, 10), soft: lv3(8, 10, 12), reps: { 3: [6, 10], 2: [8, 12], 1: [10, 15] }, rest: R(120, 90, 75, 60), maxEx: 6,
      recipes: { fullA: recipe('Full Body A', [['squat', 2], ['hpress', 2], ['hrow', 2], ['hinge', 2], ['vpress', 2], ['abs', 2]]), fullB: recipe('Full Body B', [['lunge', 2], ['ipress', 2], ['vpull', 2], ['hip', 2], ['lat', 2], ['calf', 2]]),
        fullC: recipe('Full Body C', [['squat', 2], ['hpress', 2], ['hrow', 2], ['hinge', 2], ['curl', 2], ['ext', 2]]) } },
    // runner: the lower body, single-leg work, calves and core are the priority; the upper body is kept ticking over
    runner: { min: 10, max: 16, lo: { CHEST: 4, BACK: 6, SHOULDERS: 4, BICEPS: 3, TRICEPS: 3 }, hi: { CHEST: 10, BACK: 12, SHOULDERS: 10, BICEPS: 8, TRICEPS: 8 }, share: { CHEST: 0.5, BACK: 0.6, SHOULDERS: 0.5, BICEPS: 0.4, TRICEPS: 0.4 },
      goal: lv3(10, 11, 12), soft: lv3(10, 12, 13), reps: { 3: [4, 6], 2: [6, 10], 1: [10, 15] }, rest: R(150, 120, 90, 60), maxEx: 8,
      recipes: { fullA: recipe('Runner Strength A', [['squat', 3], ['hrow', 3], ['hinge', 3], ['hpress', 2], ['lunge', 3], ['calf', 3], ['abs', 3]]), fullB: recipe('Runner Strength B', [['deadlift', 3], ['vpull', 3], ['hip', 3], ['vpress', 2], ['lunge', 3], ['calf', 3], ['abs', 3]]),
        fullC: recipe('Runner Strength C', [['squat', 3], ['hrow', 3], ['hinge', 3], ['ipress', 2], ['lunge', 3], ['calf', 3], ['abs', 3]]) },
      splitName: { 2: 'Strength for runners x2', 3: 'Strength for runners x3' } },
    calisthenics: null,
    // maintain: keep the weights heavy, cut the volume (a short list of big lifts)
    maintain: { min: 6, max: 10, lo: { BICEPS: 3, TRICEPS: 3, CALVES: 2, CORE: 3, HAMSTRINGS: 4, GLUTES: 4, SHOULDERS: 4 }, goal: lv3(6, 7, 8), soft: lv3(8, 9, 10), rest: R(150, 120, 90, 60), maxEx: 6,
      recipes: { fullA: recipe('Full Body A', [['squat', 3], ['hpress', 3], ['hrow', 3], ['vpress', 2]]), fullB: recipe('Full Body B', [['deadlift', 3], ['ipress', 3], ['vpull', 3], ['lunge', 2]]),
        fullC: recipe('Full Body C', [['squat', 3], ['hpress', 3], ['hrow', 3], ['hinge', 2]]) } }
  };
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function lvDown(l) { var i = LEVELS.indexOf(l); return i > 0 ? LEVELS[i - 1] : 'beginner'; }

  // ------------------------------------------------------------------ choosing goals: at most two, and only pairs that make sense together
  var MAXGOALS = 2;
  // one written explanation per allowed pair (the same text whichever of the two is the main goal)
  var COMBO = {
    'muscle+strength': 'Heavy, low-rep sets on the big lifts with long rests for strength, plus enough weekly sets for every muscle to grow.',
    'muscle+lean': 'Lift to build muscle while you lose fat: the weights stay heavy, weekly volume is held a little lower because you are eating less, and cardio is added.',
    'muscle+weight': 'Heavy compound lifts to keep and build muscle while the scale comes down, with plenty of walking and cardio around them.',
    'muscle+endurance': 'Muscle-building lifts with a solid dose of cardio every week. Cardio goes after lifting so it does not eat into your strength.',
    'muscle+health': 'The muscle-building plan with some easy cardio every week, so your heart and your recovery stay in good shape.',
    'muscle+runner': 'Muscle-building lifts with running sessions added. Runs are placed away from your leg days so neither one suffers.',
    'strength+lean': 'Keep the heavy, low-rep lifting that holds on to muscle and strength while you lose fat, with a little less total volume and more cardio.',
    'strength+weight': 'Heavy, low-rep lifts to keep your strength while the scale drops, with plenty of walking and cardio.',
    'strength+endurance': 'Strength work on the big lifts plus regular cardio for stamina. Cardio goes after lifting, never before.',
    'strength+health': 'Simple, heavy strength training with some easy cardio every week for a healthy heart.',
    'strength+runner': 'Heavy strength work with the legs, back and core in focus, plus running sessions that stay off your leg days.',
    'lean+endurance': 'Lose fat while your stamina climbs: heavy lifting to protect your muscle and a good dose of cardio every week.',
    'lean+health': 'Lose fat without overdoing it: heavy lifting to hold on to muscle, with easy to moderate cardio.',
    'lean+runner': 'Lose fat with running: heavy lifting protects your muscle, and the runs are placed around your leg days.',
    'lean+calisthenics': 'Lose fat with body-weight progressions: strength ladders to keep your muscle and extra cardio.',
    'weight+endurance': 'A simple full-body plan with moderate reps and a solid dose of cardio, for steady weight loss and better stamina.',
    'weight+health': 'A simple plan you can stick to: easy full-body days with plenty of walking and easy cardio.',
    'weight+runner': 'Simple full-body lifting days with running sessions added, to bring the scale down and build up your running.',
    'weight+calisthenics': 'Body-weight ladders with plenty of walking: simple, no gym needed, for steady weight loss.',
    'endurance+health': 'Higher-rep lifting with a regular dose of cardio, kept comfortable so it never wears you out.',
    'endurance+calisthenics': 'Body-weight ladders with a solid dose of cardio every week: more work capacity and no gym needed.',
    'health+runner': 'Short strength days built around single-leg and core work, easy cardio, and runs placed away from your leg days.',
    'health+calisthenics': 'Short body-weight sessions with easy cardio every week: healthy, capable and no gym needed.',
    'runner+calisthenics': 'Body-weight strength for runners: single-leg and core ladders, pulling and pushing, with runs placed around them.'
  };
  function pairKey(a, b) { return ORDER.indexOf(a) <= ORDER.indexOf(b) ? a + '+' + b : b + '+' + a; }
  // '' when the two goals can be picked together, otherwise the short reason that is shown on the goal that is greyed out
  function pairWhy(a, b) {
    if (!GOALS[a] || !GOALS[b] || a === b) return '';
    if (a === 'maintain' || b === 'maintain') return 'Maintain stands alone: it does not mix with a goal that pushes for change.';
    if (pairKey(a, b) === 'lean+weight') return 'Same job as ' + GOALS[a].label + '. Pick one.';                // (shown on the greyed-out goal b, so it names the goal a that is already picked)
    if (pairKey(a, b) === 'endurance+runner') return 'Running already builds endurance.';
    if (a === 'calisthenics' || b === 'calisthenics') { var o = a === 'calisthenics' ? b : a; if (o === 'muscle' || o === 'strength') return 'A body-weight plan already builds muscle and strength. Pick one.'; }
    return COMBO[pairKey(a, b)] ? '' : 'Those two do not combine.';
  }
  function comboText(a, b) { return pairWhy(a, b) ? '' : (COMBO[pairKey(a, b)] || ''); }
  // any list of goals -> a clean one: known goals only, no repeats, calisthenics is always the main goal, the main goal first, at most MAXGOALS, nothing that clashes with the main goal
  function normalizeGoals(goals, primary) {
    var list = (goals || []).filter(function (g, i, a) { return GOALS[g] && a.indexOf(g) === i; }), main = GOALS[primary] ? primary : (list[0] || 'muscle');
    if (list.indexOf('calisthenics') >= 0) main = 'calisthenics';
    return { goals: [main].concat(list.filter(function (g) { return g !== main && !pairWhy(main, g); })).slice(0, MAXGOALS), primary: main };
  }
  // the eating phases that make sense for a set of goals (the order is the order of the buttons)
  function phasesFor(goals) {
    var has = function (k) { return goals.indexOf(k) >= 0; }, main = goals[0];
    if (has('maintain')) return ['maintain'];
    if (has('lean') || has('weight')) return ['maintain', 'cut'];
    if (main === 'muscle') return ['maintain', 'bulk'];
    if (main === 'strength' || main === 'calisthenics' || has('muscle') || has('strength')) return ['maintain', 'bulk', 'cut'];
    return ['maintain', 'cut'];
  }
  function defaultPhase(goals) { return goals.indexOf('lean') >= 0 || goals.indexOf('weight') >= 0 ? 'cut' : 'maintain'; }
  function phaseNote(phase, primary, level) {
    var hard = primary === 'calisthenics' ? 'keep the progressions challenging' : 'keep the weights heavy';
    if (phase === 'cut') return primary === 'weight' || level === 'beginner' || primary === 'calisthenics' ? 'Cutting: ' + hard + ' so you hold on to muscle. Cardio goes up a little.' :
      'Cutting: ' + hard + ' so you hold on to muscle. Weekly volume steps down a level because recovery is tighter on less food, and cardio goes up a little.';
    if (phase === 'bulk') return 'Bulking: cardio stays modest so more of what you eat goes into growth.';
    return '';
  }
  var BULKCARDIO = 'A lot of cardio can work against a bulk, because it burns the extra food you are eating to grow. Light cardio is plenty while you bulk.';
  function bulkCardioNote(phase, cardioLevel) { return phase === 'bulk' && (cardioLevel === 'moderate' || cardioLevel === 'high') ? BULKCARDIO : ''; }

  // ------------------------------------------------------------------ profile(sel) -> everything the wizard needs from the chosen goals
  // sel = { goals: ['muscle', ...] (at most two are used), primary: 'muscle', level, nutrition: 'maintain'|'bulk'|'cut'|'' }
  function profile(sel) {
    sel = sel || {};
    var ng = normalizeGoals(sel.goals, sel.primary), goals = ng.goals, primary = ng.primary, level = LEVELS.indexOf(sel.level) >= 0 ? sel.level : 'beginner';
    var phases = phasesFor(goals), nutrition = phases.indexOf(sel.nutrition) >= 0 ? sel.nutrition : (phases.indexOf(defaultPhase(goals)) >= 0 ? defaultPhase(goals) : phases[0]);     // (only an eating phase that makes sense for these goals)
    var G = GOALS[primary], prof = clone(PROFILES[primary]), why = [], combo = '', cardio = { level: G.suggest.cardio, types: G.suggest.types.slice(), moreHiit: false }, others = goals.filter(function (g) { return g !== primary; }), levelEff = level;

    why.push(G.label + ': ' + G.blurb);
    if (others.length) { combo = comboText(primary, others[0]); if (combo) why.push(combo); }
    // ---- a supporting goal only adds extras to the main goal's plan
    others.forEach(function (g) {
      if (g === 'strength') {
        if (!prof) prof = { min: 10, max: 20 };
        prof.reps = prof.reps || {}; if (!prof.reps[3]) prof.reps[3] = [4, 6];
        prof.rest = prof.rest || R(210, 150, 120, 90);
      } else if (g === 'muscle') {
        if (prof) { prof.min = Math.max(prof.min || 0, 10); prof.max = Math.max(prof.max || 0, 16); prof.maxEx = Math.max(prof.maxEx || 0, 8); prof.lo = {}; prof.hi = {}; prof.share = {}; }
      } else if (g === 'lean' || g === 'weight') {
        cardio.level = bump(cardio.level, 'moderate'); if (cardio.types.indexOf('walk') < 0) cardio.types.push('walk');
      } else if (g === 'endurance') {
        cardio.level = bump(cardio.level, 'moderate');
      } else if (g === 'runner') {
        cardio.level = bump(cardio.level, 'moderate'); if (cardio.types.indexOf('run') < 0) cardio.types.unshift('run');
      } else if (g === 'health') {
        cardio.level = bump(cardio.level, 'light');
      }
    });
    // ---- the eating phase
    if (nutrition === 'cut') {
      cardio.level = bump(cardio.level, 'moderate');
      if (primary !== 'weight' && level !== 'beginner') levelEff = lvDown(level);
    } else if (nutrition === 'bulk') {
      if (cardio.level === 'high') cardio.level = 'moderate';
    }
    var note = phaseNote(nutrition, primary, level);
    if (note) why.push(note);
    if (primary === 'calisthenics') cardio.level = bump(cardio.level, 'light');
    if (prof) prof.key = primary;
    return { goals: goals, primary: primary, level: level, levelEff: levelEff, nutrition: nutrition, prof: prof, program: G.program || '', cardio: cardio, suggest: clone(G.suggest), why: why, combo: combo, phaseNote: note, phases: phases, notes: [], conflicts: [] };
  }
  var CL = ['none', 'light', 'moderate', 'high'];
  function bump(cur, atLeast) { return CL.indexOf(cur) >= CL.indexOf(atLeast) ? cur : atLeast; }
  // a running goal (the main one or the extra one) means running is part of the plan, so cardio can never be switched off: 'light' is the lowest level it can have ('none' is fine for every other set of goals)
  function cardioFloor(goals) { return (goals || []).indexOf('runner') >= 0 ? 'light' : 'none'; }

  // ------------------------------------------------------------------ the cardio planner
  var CARDIO_LEVELS = {
    none: { label: 'None', minutes: 0, sessions: 0, hint: 'Lifting only.' },
    light: { label: 'Light', minutes: 60, sessions: 2, hint: 'About an hour a week. The sensible minimum for heart and metabolic health.' },
    moderate: { label: 'Moderate', minutes: 120, sessions: 3, hint: 'About two hours a week. Plenty for most people and still kind to your lifting.' },
    high: { label: 'High', minutes: 180, sessions: 4, hint: 'About three hours a week. About as much as most lifters can add before cardio starts to cost strength and muscle.' }
  };
  var CARDIO_TYPES = {
    walk: { label: 'Walking', icon: 'fa-person-walking', impact: 'low', name: 'Brisk Walk' },
    run: { label: 'Running', icon: 'fa-person-running', impact: 'high', name: 'Easy Run' },
    bike: { label: 'Cycling', icon: 'fa-person-biking', impact: 'low', name: 'Cycling (easy)' },
    row: { label: 'Rowing', icon: 'fa-water', impact: 'low', name: 'Rowing (steady)' },
    hiit: { label: 'Intervals (HIIT)', icon: 'fa-bolt', impact: 'mixed', name: 'HIIT' }
  };
  var LEGDAY = { fullA: 1, fullB: 1, fullC: 1, lowerA: 1, lowerB: 1, legsA: 1, legsB: 1, extra: 0 };
  var HIITTXT = '2-3 minutes easy to warm up, then hard efforts of 30-60 seconds followed by the same time easy (1.5 to 2 times as long if you are new to this). Keep going 20-30 minutes in all, then 2-3 minutes easy to cool down. If you are still out of breath, take longer between efforts.';

  function hiitMode(types) {                                              // intervals on the gentlest mode the person picked
    if (types.indexOf('bike') >= 0) return 'bike';
    if (types.indexOf('row') >= 0) return 'row';
    if (types.indexOf('run') >= 0) return 'run';
    return 'walk';
  }
  var HNAME = { bike: 'HIIT Bike Intervals', row: 'HIIT Row Intervals', run: 'HIIT Run Intervals', walk: 'HIIT Brisk-Walk Intervals' };

  // plan: { days: [{ weekday, key, label }] }  prefs: { level, types:[...], moreHiit, goal, nutrition, runner }  ->  { level, types, sessions:[{weekday,type,mode,label,minutes,intensity,place,note,impact}], minutes, notes[], conflicts[] }
  function planCardio(plan, prefs) {
    prefs = prefs || {};
    var goal = prefs.goal || 'muscle', level = bump(CARDIO_LEVELS[prefs.level] ? prefs.level : 'none', prefs.runner || goal === 'runner' ? 'light' : 'none'), L = CARDIO_LEVELS[level], types = (prefs.types || []).filter(function (t) { return CARDIO_TYPES[t]; }), moreHiit = !!prefs.moreHiit;          // (prefs.runner = a running goal is picked as the extra goal: that keeps some cardio too)
    if (!Array.isArray(prefs.types) && (prefs.runner || goal === 'runner')) types = ['run'];          // (no list of kinds handed in at all, and running is a goal: running it is. An empty list the person left that way still gets the hint below.)
    var lift = {}, days = (plan && plan.days) || [], out = { level: level, types: types.slice(), sessions: [], minutes: 0, notes: [], conflicts: [] };
    days.forEach(function (d) { lift[d.weekday] = d; });
    if (!L.sessions || !types.length) { if (L.sessions && !types.length) out.notes.push('Pick at least one kind of cardio to get sessions on the plan.'); return out; }
    var runner = goal === 'runner', stack = goal === 'muscle' || goal === 'strength' || goal === 'lean' || goal === 'maintain' || goal === 'weight' || goal === 'calisthenics';
    var mul = runner || goal === 'endurance' ? 1.5 : 1, total = Math.round(L.minutes * mul / 5) * 5, n = Math.max(L.sessions, runner ? L.sessions : 0) + (mul > 1 && level === 'high' ? 1 : 0), list = [], i, s;
    var hiitMax = types.indexOf('hiit') >= 0 ? (moreHiit ? (level === 'high' ? 3 : level === 'moderate' ? 2 : 1) : 1) : 0, hiitN = runner && !types.some(function (t) { return t === 'hiit'; }) ? 0 : hiitMax;
    var steady = types.filter(function (t) { return t !== 'hiit'; });
    if (!steady.length) steady = ['walk'];
    if (hiitN > n - 1) hiitN = Math.max(0, n - 1);
    if (level === 'light' && hiitN > 1) hiitN = 1;

    // ---- the sessions (durations first)
    var hiitMin = 25, steadyN = n - hiitN, rest = Math.max(20, total - hiitN * hiitMin), each = steadyN > 0 ? Math.max(20, Math.round(rest / steadyN / 5) * 5) : 0;
    for (i = 0; i < hiitN; i++) { var m = hiitMode(types); list.push({ type: 'hiit', mode: m, label: HNAME[m], minutes: hiitMin, intensity: 'hard', impact: m === 'run' ? 'high' : 'low', note: HIITTXT }); }
    for (i = 0; i < steadyN; i++) {
      var t = steady[i % steady.length], mins = each, label = CARDIO_TYPES[t].name, inten = 'easy', note = 'Easy pace: you can talk in full sentences.';
      if (runner) {
        if (i === 0 && steadyN > 1) { label = 'Long Run'; mins = Math.max(each, 45); inten = 'easy'; t = 'run'; note = 'Slow and steady. Add a few minutes over the weeks, not a lot at once.'; }
        else { t = 'run'; label = 'Easy Run'; }
        if (i === 1 && steadyN > 2 && hiitN === 0) { label = 'Quality Run (tempo)'; inten = 'moderate'; mins = Math.min(each, 35); note = 'Comfortably hard: a few words at a time. 10 minutes easy, 15-20 at tempo, 5 easy.'; }
      } else if (t === 'walk' && each >= 40) note = 'Brisk walk. A good chance to get outside.';
      if (mins > 90) mins = 90;
      list.push({ type: t, mode: t, label: label, minutes: mins, intensity: inten, impact: CARDIO_TYPES[t].impact === 'high' ? 'high' : 'low', note: note });
    }
    // high-impact work stays at or under half of the total for the lifting-first goals (BLS)
    if (stack) {
      var hi = 0, sum = 0;
      list.forEach(function (x) { sum += x.minutes; if (x.impact === 'high') hi += x.minutes; });
      if (sum && hi > sum / 2) {
        list.forEach(function (x) { if (x.type === 'run' && hi > sum / 2) { x.type = 'walk'; x.mode = 'walk'; x.label = CARDIO_TYPES.walk.name; x.impact = 'low'; hi -= x.minutes; } });
        out.notes.push('Running is kept to half of your cardio time or less so it does not eat into your lifting recovery.');
      }
    }

    // ---- placing them: rest days first, spread out, hard sessions away from each other and from leg days
    var placed = {};
    function isLeg(d) { return lift[d] && !!(LEGDAY[lift[d].key] || /leg|lower|squat|full/i.test(lift[d].label || '')); }
    function near(d, f) { var k, c = 0; for (k = -1; k <= 1; k += 2) { var e = (d + k + 7) % 7; if (placed[e] && (!f || f(placed[e]))) c++; } return c; }
    function hardNear(d) { return near(d, function (x) { return x.intensity !== 'easy'; }); }
    function dist(d) { var best = 7, k; for (k in placed) { var g = Math.abs(+k - d); g = Math.min(g, 7 - g); if (g < best) best = g; } return best; }
    function cost(d, s) {
      var c = 0, tomorrow = (d + 1) % 7, yesterday = (d + 6) % 7;
      if (placed[d]) return 1e6;
      if (lift[d]) c += (s.type === 'walk' || s.type === 'bike' || s.type === 'row') ? 2.5 : (s.intensity === 'hard' ? 6 : 3);          // easy low-impact cardio fits a lifting day too, but a rest day is better
      if (s.intensity === 'hard') { c += hardNear(d) * 12; if (s.impact === 'high' && isLeg(tomorrow)) c += 5; else if (isLeg(tomorrow)) c += 1.5; }
      else if (s.type === 'run') { if (isLeg(tomorrow)) c += 4; if (isLeg(yesterday)) c += 1; c += near(d, function (x) { return x.type === 'run' || x.impact === 'high'; }) * 1.5; }
      else c += near(d) * 0.6;
      c -= Math.min(dist(d), 3) * 0.7;
      if (runner && s.label === 'Long Run') { if (lift[tomorrow]) c += 2; if (isLeg(yesterday)) c += 2; }
      return c;
    }
    var order = list.slice().sort(function (a, b) { return (b.intensity === 'hard') - (a.intensity === 'hard') || (b.label === 'Long Run') - (a.label === 'Long Run') || b.minutes - a.minutes; });
    var wdOrder = [1, 2, 3, 4, 5, 6, 0];
    order.forEach(function (x) {
      var best = null, bc = 1e9;
      wdOrder.forEach(function (d) { var c = cost(d, x); if (c < bc) { bc = c; best = d; } });
      x.weekday = best; x.place = lift[best] ? 'after lifting' : 'rest day'; placed[best] = x;
      if (lift[best]) x.note = x.note + ' On a lifting day: do it after lifting, never before, and a few hours apart if you can.';
    });
    list.sort(function (a, b) { return (a.weekday === 0 ? 7 : a.weekday) - (b.weekday === 0 ? 7 : b.weekday); });
    out.sessions = list; list.forEach(function (x) { out.minutes += x.minutes; });

    // ---- the explanations (kept short: the Cardio step already says that cardio goes after lifting, never before)
    out.notes.push('About ' + out.minutes + ' minutes of cardio a week (' + L.label.toLowerCase() + '). ' + L.hint.replace(/^[^.]*\.\s*/, ''));
    if (hiitN) out.notes.push('Interval sessions: ' + hiitN + ' a week, never on back-to-back days' + (hiitN === 1 ? '.' : ' and kept apart from each other.'));
    var bn = bulkCardioNote(prefs.nutrition, level);
    if (bn) out.notes.push(bn);
    if (prefs.nutrition === 'cut' && !moreHiit && level === 'high') out.notes.push('Cutting hard? You can allow more interval sessions with the "more HIIT" tick, if your lifting still feels strong.');
    return out;
  }

  // a cardio session -> a routine exercise the app can log (muscle CARDIO, target in minutes)
  function cardioEntry(s) {
    return { name: s.label, target: s.minutes + ' Min', muscle: 'CARDIO', cardio: true, note: s.note, sets: [{ type: 'Normal', weight: '', reps: '', p2Weight: '', p2Reps: '' }] };
  }

  root.SICGOALS = { GOALS: GOALS, ORDER: ORDER, NUTRITION: NUTRITION, MAXGOALS: MAXGOALS, COMBO: COMBO, pairWhy: pairWhy, comboText: comboText, normalizeGoals: normalizeGoals, phasesFor: phasesFor, defaultPhase: defaultPhase, phaseNote: phaseNote, bulkCardioNote: bulkCardioNote, PROFILES: PROFILES, CARDIO_LEVELS: CARDIO_LEVELS, CARDIO_TYPES: CARDIO_TYPES, LEVELS: LEVELS, profile: profile, planCardio: planCardio, cardioFloor: cardioFloor, cardioEntry: cardioEntry, lvDown: lvDown };
})(typeof window !== 'undefined' ? window : globalThis);
