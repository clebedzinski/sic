/* ============================================================================================
   SIC muscle model for Analytics (v0.6.1)
   "Which muscles does this logged exercise work?"  Pure JS (loads in Node for tests); needs sic-lib.js (SICLIB) first.

   SICMU.resolve(name, appLabel) -> { src, name, main:[{id,g,w}], help:[{id,g,w}], stab:[...], what:{main,helps,stabilises} }
     main  = the muscle(s) the set is mainly for; the weights add up to 1 per set (an "X and Y" exercise such as a row is split in half)
     help  = helper muscles, counted half a set (a quarter for rear delts on rows / pulls and front delts on flies) - the same numbers the wizard uses
     stab  = stabilisers: listed for information, never counted
   Where the answer comes from (src): 'catalog' (the wizard's exercise catalog), 'extra' (a few more exercises Analytics knows),
     'alias' (the app's own built-in names and common spellings), 'match' (matched by the words in the name, only if it agrees with the
     muscle group the exercise was logged under) or 'label' (nothing matched: the group the exercise was logged under is used).
   ============================================================================================ */
(function (root) {
  'use strict';
  var L = root.SICLIB;
  if (!L) return;

  // ------------------------------------------------------------------ the muscles Analytics can show: [id, label, group]
  var DETAIL = [
    ['chest_up', 'Upper chest', 'CHEST'], ['chest_mid', 'Mid chest', 'CHEST'], ['chest_low', 'Lower chest', 'CHEST'],
    ['lats', 'Lats', 'BACK'], ['midback', 'Mid-back', 'BACK'], ['traps', 'Traps', 'BACK'], ['lowback', 'Lower back', 'BACK'], ['back_x', 'Back (other)', 'BACK'],
    ['delt_f', 'Front delts', 'SHOULDERS'], ['delt_s', 'Side delts', 'SHOULDERS'], ['delt_r', 'Rear delts', 'SHOULDERS'], ['delt_x', 'Shoulders (other)', 'SHOULDERS'],
    ['biceps', 'Biceps', 'BICEPS'], ['triceps', 'Triceps', 'TRICEPS'], ['forearms', 'Forearms', 'FOREARMS'],
    ['quads', 'Quads', 'QUADS'], ['hams', 'Hamstrings', 'HAMSTRINGS'], ['glutes', 'Glutes', 'GLUTES'],
    ['calf_g', 'Calves (gastroc.)', 'CALVES'], ['calf_s', 'Calves (soleus)', 'CALVES'],
    ['abs', 'Abs', 'CORE'], ['abs_low', 'Lower abs', 'CORE'], ['obliques', 'Obliques', 'CORE'], ['deep', 'Deep core', 'CORE'], ['core_x', 'Core (other)', 'CORE'],
    ['other', 'Other', 'OTHER']
  ];
  var GROUPS = ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'FOREARMS', 'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'CORE', 'OTHER'];
  var GNAME = { CHEST: 'Chest', BACK: 'Back', SHOULDERS: 'Shoulders', BICEPS: 'Biceps', TRICEPS: 'Triceps', FOREARMS: 'Forearms', QUADS: 'Quads', HAMSTRINGS: 'Hamstrings', GLUTES: 'Glutes', CALVES: 'Calves', CORE: 'Abs / core', OTHER: 'Other' };
  var TARGETED = ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'CORE'];   // the groups the 10-20 sets a week rule is about
  var DGROUP = {}, DLABEL = {};
  DETAIL.forEach(function (d) { DGROUP[d[0]] = d[2]; DLABEL[d[0]] = d[1]; });
  var FALLBACK = { CHEST: 'chest_mid', BACK: 'back_x', SHOULDERS: 'delt_x', BICEPS: 'biceps', TRICEPS: 'triceps', QUADS: 'quads', HAMSTRINGS: 'hams', GLUTES: 'glutes', CALVES: 'calf_g', CORE: 'core_x', FOREARMS: 'forearms', OTHER: 'other' };
  var ABBR = { CH: 'CHEST', BK: 'BACK', SH: 'SHOULDERS', BI: 'BICEPS', TR: 'TRICEPS', FA: 'FOREARMS', QD: 'QUADS', HM: 'HAMSTRINGS', GL: 'GLUTES', CF: 'CALVES', AB: 'CORE' };

  function detailOf(g, d) {
    d = String(d || '').toLowerCase();
    switch (g) {
      case 'CHEST': return /upper/.test(d) ? 'chest_up' : /lower/.test(d) ? 'chest_low' : 'chest_mid';
      case 'BACK': return /erector/.test(d) ? 'lowback' : /trap/.test(d) ? 'traps' : /mid/.test(d) ? 'midback' : /lat/.test(d) ? 'lats' : 'back_x';
      case 'SHOULDERS': return /rear/.test(d) ? 'delt_r' : /side/.test(d) ? 'delt_s' : /front/.test(d) ? 'delt_f' : 'delt_x';
      case 'BICEPS': return 'biceps';
      case 'TRICEPS': return 'triceps';
      case 'FOREARMS': return 'forearms';
      case 'QUADS': return 'quads';
      case 'HAMSTRINGS': return 'hams';
      case 'GLUTES': return 'glutes';
      case 'CALVES': return /soleus/.test(d) ? 'calf_s' : 'calf_g';
      case 'CORE': return /lower/.test(d) ? 'abs_low' : /deep/.test(d) ? 'deep' : /oblique/.test(d) ? 'obliques' : /abs/.test(d) ? 'abs' : 'core_x';
    }
    return 'other';
  }
  function mainCredits(g, d) {                                             // "lats and mid-back" counts half a set for each
    var parts = (g === 'GLUTES' || !d) ? [d || ''] : String(d).split(' and '), out = {}, order = [], n = parts.length, i, id;
    for (i = 0; i < n; i++) { id = detailOf(g, parts[i]); if (out[id] === undefined) { out[id] = 0; order.push(id); } out[id] += 1 / n; }
    return order.map(function (k) { return { id: k, g: DGROUP[k], w: out[k] }; });
  }
  function helpCredits(list) {
    var out = {}, order = [];
    (list || []).forEach(function (x) { var id = detailOf(x.g, x.d); if (out[id] === undefined) { out[id] = 0; order.push(id); } out[id] += x.w; });
    return order.map(function (k) { return { id: k, g: DGROUP[k], w: out[k] }; });
  }

  // ------------------------------------------------------------------ a few exercises that are not in the wizard's catalog:  [name, main, helpers]  (same notation as sic-lib.js)
  var EXTRA = [
    ['Decline Barbell Bench Press', 'CH:lower chest', 'SH:front delts,TR:triceps'],
    ['Front Plate Raise', 'SH:front delts', 'CH:upper chest*.25'],
    ['Upright Row', 'SH:side delts', 'BK:upper traps,BI:biceps*.25'],
    ['Concentration Curl', 'BI:biceps', ''],
    ['Reverse Curl', 'BI:brachialis and biceps', 'FA:forearms'],
    ['Wrist Curl', 'FA:forearms', ''],
    ["Farmer's Walk", 'FA:forearms', 'BK:upper traps,~abs'],
    ['Rack Pull', 'BK:erectors and traps', 'GL:glutes,HM:hamstrings,~grip'],
    ['Good Morning', 'HM:hamstrings', 'BK:erectors,GL:glutes'],
    ['Crunch', 'AB:abs', ''],
    ['Sit-up', 'AB:abs', '~hip flexors']
  ];
  function mu(x) {
    x = String(x).trim();
    if (x.charAt(0) === '~') return { st: x.slice(1) };
    var wt = x.split('*'), p = wt[0].split(':');
    return { g: ABBR[p[0]], d: p[1] || '', w: wt[1] ? parseFloat(wt[1]) : 0.5 };
  }
  var XBY = {};
  EXTRA.forEach(function (r) {
    var pm = mu(r[1]), helpers = [], stab = [];
    (r[2] ? r[2].split(',') : []).forEach(function (x) { var p = mu(x); if (p.st) stab.push(p.st); else helpers.push(p); });
    XBY[r[0].toLowerCase()] = { name: r[0], m: pm.g, md: pm.d, sx: helpers, st: stab, extra: true };
  });
  function lookup(name) { var k = norm(name); return L.byName(k) || XBY[k] || null; }

  // ------------------------------------------------------------------ the app's own names (and common spellings) -> catalog names
  var ALIAS = {
    'dumbbell flyes': 'Dumbbell Fly', 'push-ups': 'Push-up', 'dips (chest)': 'Chest Dips',
    'conventional deadlift': 'Barbell Deadlift', 'sumo deadlift': 'Barbell Deadlift',
    'wide-grip lat pulldown': 'Lat Pulldown', 'close-grip lat pulldown': 'Lat Pulldown', 'lat pulldown (medium-grip)': 'Lat Pulldown',
    't-bar row': 'Barbell Row', 'pull-ups': 'Pull-up', 'chin-ups': 'Chin-up', 'seated cable row (close-grip)': 'Seated Cable Row',
    'standing overhead shoulder press': 'Standing Barbell Overhead Press', 'seated dumbbell shoulder press': 'Dumbbell Shoulder Press', 'seated dumbbell press': 'Dumbbell Shoulder Press',
    'side lateral raise': 'Dumbbell Lateral Raise', 'dumbbell side lateral raise': 'Dumbbell Lateral Raise',
    'rear delt lateral raise': 'Bent-Over Dumbbell Rear Delt Fly', 'dumbbell rear lateral raise': 'Bent-Over Dumbbell Rear Delt Fly',
    'barbell squat': 'Barbell Back Squat', 'goblet squat': 'Dumbbell Goblet Squat', 'leg extension': 'Leg Extension Machine',
    'lying leg curl': 'Leg Curl Machine', 'seated leg curl': 'Leg Curl Machine', 'leg curl': 'Leg Curl Machine',
    'standing calf raise': 'Standing Calf Raise Machine', 'seated calf raise': 'Seated Calf Raise Machine',
    'barbell bicep curl': 'Barbell Curl', 'dumbbell bicep curl': 'Dumbbell Curl', 'alternating dumbbell curl': 'Dumbbell Curl', 'hammer curls': 'Hammer Curl',
    'tricep pushdown': 'Triceps Pushdown', 'skull crushers': 'Skull Crusher', 'dumbbell kickbacks': 'Dumbbell Kickback', 'seated triceps press': 'Overhead Dumbbell Extension',
    "captain's chair leg raise": 'Hanging Leg Raise', 'russian twist': 'Dumbbell Russian Twist', 'ab wheel rollout': 'Barbell Rollout',
    'dumbbell lunge (walking or in-place)': 'Dumbbell Walking Lunge', 'bench press': 'Barbell Bench Press', 'overhead press': 'Standing Barbell Overhead Press',
    'squat': 'Barbell Back Squat', 'deadlift': 'Barbell Deadlift', 'bent over row': 'Barbell Row', 'bicep curl': 'Dumbbell Curl', 'lat pulldown (cable)': 'Cable Lat Pulldown'
  };

  // ------------------------------------------------------------------ words in a name -> catalog name (first rule whose pattern matches wins; inside a rule the first matching condition wins)
  //   [pattern, labels the rule may be used for (null = any), [[condition, catalog name], ...]]
  //   a condition is a RegExp, 'lab=A,B' (the logged muscle group), an array of conditions that must ALL hold, or null (always)
  var DB = /\b(dumbbells?|db)\b/, BB = /\b(barbell|bb)\b/, CABLE = /\bcable/, MACH = /\b(machine|selectorized|hammer strength|plate[- ]loaded)\b/, SMITH = /\bsmith\b/, KB = /kettlebell|\bkb\b/, BAND = /\bbands?\b|banded/;
  var RULES = [
    [/rack pull/, null, [[null, 'Rack Pull']]],
    [/good ?morning/, null, [[null, 'Good Morning']]],
    [/romanian|\brdl\b|stiff[- ]?leg/, null, [[DB, 'Dumbbell Romanian Deadlift'], [KB, 'Kettlebell Romanian Deadlift'], [BAND, 'Banded Romanian Deadlift'], [null, 'Romanian Deadlift']]],
    [/deadlift/, null, [[DB, 'Dumbbell Deadlift'], [KB, 'Kettlebell Deadlift'], [null, 'Barbell Deadlift']]],
    [/\bcalf|\bcalve/, null, [[/seated|soleus/, 'Seated Calf Raise Machine'], [/single|one[- ]leg/, 'Single-Leg Calf Raise'], [null, 'Standing Calf Raise Machine']]],
    [/split squat|bulgarian/, null, [[null, 'Bulgarian Split Squat']]],
    [/goblet/, null, [[KB, 'Kettlebell Goblet Squat'], [null, 'Dumbbell Goblet Squat']]],
    [/hack squat/, null, [[null, 'Hack Squat']]],
    [/front squat/, null, [[null, 'Front Squat']]],
    [/squat/, null, [[SMITH, 'Smith Machine Squat'], [/body ?weight|air squat|\bbw\b/, 'Bodyweight Squat'], [BAND, 'Banded Squat'], [null, 'Barbell Back Squat']]],
    [/lunge/, null, [[/reverse/, 'Barbell Reverse Lunge'], [KB, 'Kettlebell Lunge'], [null, 'Dumbbell Walking Lunge']]],
    [/step[- ]?ups?\b/, null, [[null, 'Dumbbell Step-up']]],
    [/leg press/, null, [[null, 'Leg Press']]],
    [/leg extension|knee extension/, null, [[null, 'Leg Extension Machine']]],
    [/leg curl|hamstring curl|ham curl/, null, [[null, 'Leg Curl Machine']]],
    [/hip thrust|glute bridge|hip bridge/, null, [[/thrust/, 'Barbell Hip Thrust'], [null, 'Glute Bridge']]],
    [/abduction/, null, [[null, 'Hip Abduction Machine']]],
    [/pull[- ]?through/, null, [[null, 'Cable Pull-Through']]],
    [/\bswings?\b/, null, [[null, 'Kettlebell Swing']]],
    [/glute.*kick|donkey kick|kick ?back.*glute/, null, [[CABLE, 'Cable Glute Kickback'], [null, 'Donkey Kick']]],
    [/reverse (fly|flye)|rear delt|rear lateral|bent[- ]over (lateral|raise|fly|flye)|reverse pec/, null, [[MACH, 'Reverse Pec Deck'], [null, 'Bent-Over Dumbbell Rear Delt Fly']]],
    [/pec ?deck|pec fly|machine fly|butterfly/, null, [[null, 'Pec Deck Fly']]],
    [/fly\b|flye|crossover/, ['CHEST', 'OTHER', ''], [[MACH, 'Pec Deck Fly'], [CABLE, 'Cable Crossover'], [BAND, 'Band Chest Fly'], [null, 'Dumbbell Fly']]],
    [/\bdips?\b/, null, [[/bench/, 'Bench Dip'], [/tricep/, 'Triceps Dips'], ['lab=TRICEPS', 'Triceps Dips'], [null, 'Chest Dips']]],
    [/push[- ]?ups?\b/, null, [[/diamond|close/, 'Diamond Push-up'], [/pike/, 'Pike Push-up'], [/incline|feet|decline/, 'Feet-Elevated Push-up'], [null, 'Push-up']]],
    [/pull[- ]?ups?\b|chin[- ]?ups?\b|chinups?\b/, null, [[/chin/, 'Chin-up'], [/assist/, 'Assisted Pull-up'], [/weighted/, 'Weighted Pull-up'], [null, 'Pull-up']]],
    [/pull[- ]?downs?\b|pulldowns?\b/, null, [[/straight[- ]arm/, 'Straight-Arm Pulldown'], [/neutral|close/, 'Neutral-Grip Cable Pulldown'], [CABLE, 'Cable Lat Pulldown'], [null, 'Lat Pulldown']]],
    [/pullover/, null, [[null, 'Dumbbell Pullover']]],
    [/upright row/, null, [[null, 'Upright Row']]],
    [/\brows?\b/, null, [[/pendlay/, 'Pendlay Row'], [CABLE, 'Seated Cable Row'], [/chest[- ]supported/, 'Chest-Supported Dumbbell Row'], [/seated|machine|hammer/, 'Seated Row Machine'], [DB, 'One-Arm Dumbbell Row'], [KB, 'Kettlebell Row'], [BAND, 'Band Row'], [/invert/, 'Inverted Row (sturdy table or low bar)'], [null, 'Barbell Row']]],
    [/shrug/, null, [[DB, 'Dumbbell Shrug'], [null, 'Barbell Shrug']]],
    [/back extension|hyper ?extension/, null, [[null, 'Back Extension']]],
    [/superman/, null, [[null, 'Superman']]],
    [/close[- ]grip bench|\bcgbp\b/, null, [[null, 'Close-Grip Bench Press']]],
    [/bench|chest press|press.*chest/, null, [[[/incline/, DB], 'Incline Dumbbell Bench Press'], [/incline/, 'Incline Barbell Bench Press'], [/decline/, 'Decline Barbell Bench Press'], [SMITH, 'Smith Machine Bench Press'], [MACH, 'Machine Chest Press'], [BAND, 'Band Chest Press'], [DB, 'Dumbbell Bench Press'], [null, 'Barbell Bench Press']]],
    [/face ?pull/, null, [[BAND, 'Band Face Pull'], [null, 'Cable Face Pull']]],
    [/lateral raise|side raise|side lateral|\blat raise/, null, [[CABLE, 'Cable Lateral Raise'], [BAND, 'Band Lateral Raise'], [null, 'Dumbbell Lateral Raise']]],
    [/front raise|plate raise/, null, [[null, 'Front Plate Raise']]],
    [/arnold/, null, [[null, 'Arnold Press']]],
    [/overhead press|shoulder press|military press|\bohp\b|push press|seated (dumbbell )?press|standing press/, null, [[SMITH, 'Smith Machine Shoulder Press'], [MACH, 'Machine Shoulder Press'], [KB, 'Kettlebell Press'], [BAND, 'Band Overhead Press'], [DB, 'Dumbbell Shoulder Press'], [/seated/, 'Dumbbell Shoulder Press'], [null, 'Standing Barbell Overhead Press']]],
    [/wrist curl/, null, [[null, 'Wrist Curl']]],
    [/reverse curl/, null, [[null, 'Reverse Curl']]],
    [/curl/, ['BICEPS', 'OTHER', ''], [[/hammer/, 'Hammer Curl'], [/preacher/, 'Preacher Curl'], [/concentration/, 'Concentration Curl'], [/incline/, 'Incline Dumbbell Curl'], [CABLE, 'Cable Curl'], [BAND, 'Band Curl'], [KB, 'Kettlebell Curl'], [/\bez\b|\bbar\b|barbell|\bbb\b/, 'Barbell Curl'], [null, 'Dumbbell Curl']]],
    [/push ?down|press ?down/, null, [[BAND, 'Band Pushdown'], [/rope/, 'Cable Rope Pushdown'], [null, 'Triceps Pushdown']]],
    [/skull ?crusher|lying triceps|french press/, null, [[DB, 'Dumbbell Skull Crusher'], [null, 'Skull Crusher']]],
    [/kick ?back/, ['TRICEPS', 'OTHER', ''], [[null, 'Dumbbell Kickback']]],
    [/(overhead|french).*extension|tricep?s? extension/, null, [[CABLE, 'Overhead Cable Extension'], [KB, 'Kettlebell Overhead Extension'], [null, 'Overhead Dumbbell Extension']]],
    [/plank/, null, [[/side/, 'Side Plank'], [/vest|weighted/, 'Weighted-Vest Plank'], [null, 'Plank']]],
    [/crunch/, null, [[CABLE, 'Cable Crunch'], [/reverse/, 'Reverse Crunch'], [/bicycle/, 'Bicycle Crunch'], [MACH, 'Ab Crunch Machine'], [null, 'Crunch']]],
    [/sit[- ]?ups?\b/, null, [[null, 'Sit-up']]],
    [/knee raise/, null, [[null, 'Hanging Knee Raise']]],
    [/leg raise/, null, [[/hanging|captain|hang/, 'Hanging Leg Raise'], [null, 'Reverse Crunch']]],
    [/russian twist|\btwist\b/, null, [[null, 'Dumbbell Russian Twist']]],
    [/wood ?chop/, null, [[null, 'Cable Woodchop']]],
    [/roll ?out|ab wheel/, null, [[null, 'Barbell Rollout']]],
    [/pallof/, null, [[null, 'Pallof Press']]],
    [/dead bug/, null, [[null, 'Dead Bug']]],
    [/bird dog/, null, [[null, 'Bird Dog']]],
    [/farmer/, null, [[null, "Farmer's Walk"]]]
  ];
  function holds(c, nm, lab) {
    var i;
    if (c === null) return true;
    if (c instanceof RegExp) return c.test(nm);
    if (typeof c === 'string') return c.indexOf('lab=') === 0 && c.slice(4).split(',').indexOf(lab) >= 0;
    for (i = 0; i < c.length; i++) if (!holds(c[i], nm, lab)) return false;
    return true;
  }
  function guess(nm, lab) {                                                // the catalog name the words in `nm` point to, or null
    var i, j, r;
    nm = norm(nm); lab = String(lab || '').toUpperCase();
    for (i = 0; i < RULES.length; i++) {
      r = RULES[i];
      if (!r[0].test(nm)) continue;
      if (r[1] && lab && r[1].indexOf(lab) < 0) continue;
      for (j = 0; j < r[2].length; j++) if (holds(r[2][j][0], nm, lab)) return r[2][j][1];
    }
    return null;
  }
  function norm(n) { return String(n == null ? '' : n).toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim(); }
  function compatible(d, lab) {                                            // a name match must agree with the group the exercise was logged under
    if (!lab || lab === 'OTHER') return true;
    if (L.APPMU[d.m] === lab) return true;
    if (d.m === 'FOREARMS' && lab === 'BICEPS') return true;
    if (lab === 'BACK' && /deadlift|good morning|rack pull/.test(d.name.toLowerCase())) return true;
    return false;
  }

  // ------------------------------------------------------------------ resolve
  var cache = {};
  function fromDef(d, src) {
    return { src: src, name: d.name, group: d.m, main: mainCredits(d.m, d.md), help: helpCredits(d.sx), stab: (d.st || []).slice(),
      what: { main: d.md || GNAME[d.m].toLowerCase(), helps: d.sx.map(function (x) { return x.d || GNAME[x.g].toLowerCase(); }), stabilises: (d.st || []).slice() } };
  }
  function resolve(name, label) {
    var nm = norm(name), lab = String(label || '').trim().toUpperCase(), ck = nm + '|' + lab, r = cache[ck], d, g, id;
    if (r) return r;
    if ((d = L.byName(nm))) r = fromDef(d, 'catalog');
    else if ((d = XBY[nm])) r = fromDef(d, 'extra');
    else if (ALIAS[nm] && (d = lookup(ALIAS[nm]))) r = fromDef(d, 'alias');
    else if ((g = guess(nm, lab)) && (d = lookup(g)) && compatible(d, lab)) r = fromDef(d, 'match');
    else {
      id = FALLBACK[lab] || 'other';
      r = { src: 'label', name: null, group: DGROUP[id], main: [{ id: id, g: DGROUP[id], w: 1 }], help: [], stab: [], what: { main: DLABEL[id].toLowerCase(), helps: [], stabilises: [] } };
    }
    cache[ck] = r;
    return r;
  }

  root.SICMU = {
    DETAIL: DETAIL, GROUPS: GROUPS, GNAME: GNAME, TARGETED: TARGETED, DGROUP: DGROUP, DLABEL: DLABEL, FALLBACK: FALLBACK, EXTRA: EXTRA, ALIAS: ALIAS, RULES: RULES,
    resolve: resolve, guess: guess, detailOf: detailOf, lookup: lookup, norm: norm
  };
})(typeof window !== 'undefined' ? window : globalThis);
