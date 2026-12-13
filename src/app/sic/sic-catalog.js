/* ============================================================================================
   SIC exercise catalog (v0.8.0)  -  every exercise the app can explain, and how to find one by name (window.SICCAT, pure, loads in Node)

   An ENTRY says which movement family an exercise belongs to, what is in the hands, which variations apply, plus optional lines of its own:
       { name, fam, impl, mods[], pos, tip, err[], cues[], what, need, stop[], aka[], easier[], harder[], motion, mp }
   The guide text itself is composed by web/sic-guide.js from the family + implement + variations (see there). The rows themselves
   live in web/sic-catalog-data.js (this file is the machinery).
   find(name) resolves, in this order:  the exact name -> a spelling we know (aka / the app's own names in SICMU.ALIAS) -> the same words in another order
   ("Bench Press (Barbell)") -> a catalog name SICMU recognises -> a keyword guess at the movement (flagged guess:true so the window can say "general guide") -> null.
   ============================================================================================ */
(function (root) {
  'use strict';
  var E = {}, KEYS = {}, AKA = {}, ORDER = [], cache = {};
  var STOP = { the: 1, a: 1, an: 1, of: 1, with: 1, and: 1, on: 1, in: 1, to: 1, for: 1 };
  var SYN = { flye: 'fly', flyes: 'fly', fly: 'fly', db: 'dumbbell', dumbell: 'dumbbell', dumbel: 'dumbbell', bb: 'barbell', kb: 'kettlebell', bicep: 'biceps', tricep: 'triceps', quad: 'quads', ez: 'ezbar', ezbar: 'ezbar', lbs: 'lb', bodyweight: 'bodyweight', pullups: 'pullup', skullcrushers: 'skullcrusher', crushers: 'crusher' };

  function lc(s) { return String(s == null ? '' : s).toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim(); }
  function stem(t) {
    if (SYN[t]) return SYN[t];
    if (t.length > 3 && /ies$/.test(t)) return t.slice(0, -3) + 'y';
    if (t.length > 4 && /(sses|ches|shes|xes)$/.test(t)) return t.slice(0, -2);
    if (t.length > 3 && /s$/.test(t) && !/(ss|us|is)$/.test(t)) return t.slice(0, -1);
    return t;
  }
  // 'Push-ups', 'push ups' and 'pushup' are one word; 'E-Z bar', 'EZ-bar' and 'EZ bar' too
  function key(s) {
    var t = lc(s).replace(/e-z/g, 'ez').replace(/[–—]/g, '-').replace(/-/g, ' ').replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '');
    t = t.replace(/\b(push|pull|chin|sit|step|press|hang)\s+ups?\b/g, '$1up').replace(/\bbody\s+weight\b/g, 'bodyweight').replace(/\bez\s+bar\b/g, 'ezbar');
    return t.split(' ').filter(function (w) { return w && !STOP[w]; }).map(stem).sort().join(' ');
  }

  function add(name, fam, impl, mods, o) {
    var e = { name: name, fam: fam, impl: impl || 'none', mods: mods ? String(mods).split(/\s+/).filter(Boolean) : [] }, k;
    for (k in (o || {})) e[k] = o[k];
    E[lc(name)] = e; ORDER.push(name);
    KEYS[key(name)] = e;
    (e.aka || []).forEach(function (a) { AKA[lc(a)] = e; KEYS[key(a)] = KEYS[key(a)] || e; });
    cache = {};
    return e;
  }

  // ------------------------------------------------------------------ keyword guess for names we have no entry for (custom names a person typed)
  // [pattern, family, variations]; first match wins; the implement is read from the words (dumbbell / barbell / cable / band / machine / kettlebell / body weight)
  var GUESS = [];
  function guessRule(re, fam, mods) { GUESS.push([re, fam, mods || '']); }
  function guessImpl(n) {
    if (/\b(dumbbell|db)\b/.test(n)) return 'db';
    if (/\b(barbell|bb|ez[- ]?bar)\b/.test(n)) return 'bb';
    if (/\b(kettlebell|kb)\b/.test(n)) return 'kb';
    if (/\bcable\b/.test(n)) return 'cable';
    if (/\b(band|banded)\b/.test(n)) return 'band';
    if (/\bsmith\b/.test(n)) return 'smith';
    if (/\b(machine|pec deck|leg press)\b/.test(n)) return 'mch';
    if (/\bvest\b/.test(n)) return 'vest';
    return 'bw';
  }
  function guess(name) {
    var n = lc(name), i, r, fam = root.SICGUIDE && root.SICGUIDE.FAM;
    for (i = 0; i < GUESS.length; i++) {
      r = GUESS[i];
      if (r[0].test(n) && (!fam || fam[r[1]])) return { name: String(name), fam: r[1], impl: guessImpl(n), mods: r[2] ? r[2].split(' ') : [], guess: true };
    }
    return null;
  }

  function find(name) {
    var k = lc(name), e, M = root.SICMU, L = root.SICLIB, a, g, kk;
    if (!k) return null;
    if (cache.hasOwnProperty(k)) return cache[k];
    e = E[k] || AKA[k] || null;
    if (!e && M && M.ALIAS && M.ALIAS[k] && E[lc(M.ALIAS[k])]) e = E[lc(M.ALIAS[k])];
    if (!e) { kk = key(name); e = KEYS[kk] || null; }
    if (!e && M && M.lookup) {                                                      // a catalog exercise we have not written an entry for: guess from its role
      a = M.lookup(name);
      if (a && E[lc(a.name)]) e = E[lc(a.name)];
    }
    if (!e) {
      g = guess(name);
      if (g) { e = g; }
    }
    if (e && L && L.byName && !e.def) { var d = L.byName(e.name); if (d) { if (e.guess) { e = Object.assign({}, e); } e.def = d; } }
    cache[k] = e || null;
    return cache[k];
  }


  // ------------------------------------------------------------------ the rows of the exercises that are NEW to the app (not in the wizard's own library)
  // Each family has default muscles / tier / reps / strain, so a new exercise only has to say what is different.
  //   [main, helpers, tier (3 heavy compound, 2 compound, 1 isolation), reps, strain on body areas, role]
  var FD = {
    squat: ['QD:quads', 'GL:glutes,~adductors,~spinal erectors,~abs', 3, '6-10', 'K2 H2 L2 A1', 'squat'],
    legpress: ['QD:quads', 'GL:glutes,~adductors', 3, '8-12', 'K2 H1 L1', 'squat'],
    sleg: ['QD:quads', 'GL:glutes,~adductors,~calves', 2, '5-10', 'K3 H2 A2', 'lunge'],
    lunge: ['QD:quads', 'GL:glutes,HM:hamstrings,~adductors', 2, '8-12', 'K2 H2 A1', 'lunge'],
    sidelunge: ['GL:glutes', 'QD:quads,~adductors', 2, '8-12', 'K2 H2 A1', 'lunge'],
    stepup: ['QD:quads', 'GL:glutes', 2, '8-12', 'K2 H1 A1', 'lunge'],
    hinge: ['HM:hamstrings', 'GL:glutes,~spinal erectors,~grip', 3, '6-10', 'L2 H2 K1', 'hinge'],
    deadlift: ['BK:erectors and traps', 'HM:hamstrings,GL:glutes,~quads,~grip', 3, '4-8', 'L3 H2 K1 W2', 'deadlift'],
    pullthru: ['GL:glutes', 'HM:hamstrings', 2, '10-15', 'L1 H1', 'hip'],
    hipthrust: ['GL:glutes', 'HM:hamstrings,~quads', 3, '8-12', 'H2 L1 K1', 'hip'],
    bridge: ['GL:glutes', 'HM:hamstrings', 1, '12-20', 'L1 H1', 'hip'],
    glutekick: ['GL:glutes', '', 1, '12-20', 'H1 L1', 'gluteiso'],
    hipabd: ['GL:glute med and min', '~tensor fasciae latae', 1, '12-20', 'H1', 'gluteiso'],
    adduct: ['QD:adductors', '', 1, '10-15', 'H2', 'legext'],
    legcurl: ['HM:hamstrings', '~calves', 1, '8-15', 'K1', 'legcurl'],
    slidecurl: ['HM:hamstrings', '~glutes,~abs,~calves', 1, '8-12', 'K1 L1', 'legcurl'],
    nordic: ['HM:hamstrings', '~glutes,~calves', 2, '3-8', 'K2 L1', 'legcurl'],
    legext: ['QD:quads', '', 1, '10-15', 'K2', 'legext'],
    wallsit: ['QD:quads', 'GL:glutes', 1, '30-60s', 'K1', 'legext'],
    calf: ['CF:calves', '', 1, '10-20', 'A1', 'calf'],
    ankle: ['CF:shins and ankles', '', 1, '12-20', 'A1', 'calf'],
    jump: ['QD:quads', 'GL:glutes,CF:calves,~abs', 2, '8-15', 'K2 A2 H1', 'jump'],
    backext: ['BK:erectors', 'GL:glutes,HM:hamstrings', 1, '10-15', 'L2 H1', 'bkiso'],
    hpress: ['CH:chest', 'SH:front delts,TR:triceps', 3, '6-10', 'S2 E1 W1', 'hpress'],
    pushup: ['CH:chest', 'SH:front delts,TR:triceps,~abs', 2, '8-20', 'S1 E1 W2', 'hpress'],
    fly: ['CH:chest', 'SH:front delts*.25', 1, '10-15', 'S1 E1', 'fly'],
    dip: ['CH:lower chest', 'TR:triceps,SH:front delts', 2, '6-12', 'S3 E2 W1', 'ipress'],
    vpress: ['SH:front delts', 'TR:triceps,~side delts,~abs', 3, '6-10', 'S2 L1 E1 W1', 'vpress'],
    hspu: ['SH:front delts', 'TR:triceps,~side delts,~abs', 2, '5-12', 'S2 W2 E1 N1', 'vpress'],
    pushpress: ['SH:front delts', 'TR:triceps,QD:quads*.25,GL:glutes*.25,~abs', 3, '3-6', 'S2 L2 K1 W1', 'vpress'],
    latraise: ['SH:side delts', '', 1, '10-20', 'S1', 'lat'],
    frontraise: ['SH:front delts', 'CH:upper chest*.25', 1, '10-15', 'S1', 'lat'],
    rearfly: ['SH:rear delts', 'BK:mid-back*.25', 1, '12-20', 'S1', 'rear'],
    facepull: ['SH:rear delts', 'BK:upper traps*.25,~rotator cuff', 1, '12-20', 'S1', 'rear'],
    rotcuff: ['SH:rotator cuff', '', 1, '12-20', 'S1', 'rear'],
    triext: ['TR:triceps', '', 1, '8-15', 'E2 S1', 'ext'],
    pushdown: ['TR:triceps', '', 1, '10-15', 'E1', 'ext'],
    kickback: ['TR:triceps', '', 1, '10-15', 'E1', 'ext'],
    wrist: ['FA:forearms', '', 1, '12-20', 'W2', 'curl'],
    curl: ['BI:biceps', '~forearms', 1, '8-12', 'E1 W1', 'curl'],
    row: ['BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25,~spinal erectors,~grip', 2, '8-12', 'L1 S1 E1 W1', 'hrow'],
    invrow: ['BK:lats and mid-back', 'BI:biceps,SH:rear delts*.25,~abs', 2, '8-15', 'S1 E1 W1', 'hrow'],
    pulldown: ['BK:lats', 'BI:biceps,SH:rear delts*.25', 2, '8-12', 'S1 E1', 'vpull'],
    pullup: ['BK:lats', 'BI:biceps,SH:rear delts*.25,~grip', 3, '5-10', 'S2 E2 W1', 'vpull'],
    pullover: ['BK:lats', 'TR:triceps,CH:chest', 1, '10-15', 'S2 E1', 'bkiso'],
    shrug: ['BK:upper traps', '~grip', 1, '8-15', 'N1 W1', 'bkiso'],
    upright: ['SH:side delts', 'BK:upper traps,BI:biceps*.25', 2, '8-12', 'S2 W2', 'lat'],
    plank: ['AB:deep core', '~shoulders', 1, '30-60s', 'W1 S1 L1', 'abs'],
    crunch: ['AB:abs', '', 1, '12-20', 'L1 N1', 'abs'],
    situp: ['AB:abs', '~hip flexors', 1, '10-20', 'L1 N1', 'abs'],
    legraise: ['AB:abs (lower)', '~hip flexors,~grip', 1, '10-15', 'S1 W1 H1', 'abs'],
    rollout: ['AB:abs', '~lats,~shoulders', 1, '8-12', 'L2 S2 W1', 'abs'],
    twist: ['AB:obliques', '', 1, '16-24', 'L2', 'abs'],
    sidebend: ['AB:obliques', '', 1, '10-15', 'L1', 'abs'],
    antirot: ['AB:obliques (anti-rotation)', '~shoulders', 1, '10-12', '', 'abs'],
    crawl: ['AB:deep core', '~spinal erectors,~glutes,~shoulders', 1, '10-15', 'W1 K1', 'abs'],
    vup: ['AB:abs', '~hip flexors,~quads', 1, '8-15', 'L2 H1', 'abs'],
    carry: ['FA:forearms', 'BK:upper traps,~abs', 2, '30-60s', 'W1 L1', 'carry'],
    getup: ['AB:deep core', 'SH:front delts,GL:glutes,QD:quads*.25', 2, '3-5', 'S2 W1 K1 L1', 'getup'],
    swing: ['GL:glutes', 'HM:hamstrings,~spinal erectors,~abs,~grip', 2, '10-20', 'L2 H1 K1 W1 S1', 'hip'],
    clean: ['GL:glutes', 'HM:hamstrings,BK:upper traps,QD:quads*.5,~grip', 3, '3-6', 'L2 W2 S1 K1', 'clean'],
    snatch: ['GL:glutes', 'HM:hamstrings,SH:front delts*.5,BK:upper traps,~grip', 3, '3-6', 'L2 W2 S2 K1', 'snatch'],
    kbmob: ['SH:rotator cuff', '~obliques,~upper back', 1, '6-10', 'S1 W1', 'abs'],
    special: ['AB:deep core', '', 2, '3-8', '', 'abs'],
    neck: ['BK:upper traps', '~neck muscles', 1, '10-15s', 'N2', 'bkiso']
  };
  // what each implement means for the "equipment needed" tokens of the app's library
  var IMP_NEED = { bb: 'bb', db: 'db', kb: 'kb', cable: 'cable', band: 'band', bw: 'bw', vest: 'bw,vest', smith: 'mch:smith', ankle: 'ankle', wrist: 'wrist', mch: 'mch', none: 'bw', slider: 'bw,slider', partner: 'bw,partner', box: 'bw,box', ball: 'ball', bosu: 'bosu', sheet: 'bw,sheet', rings: 'rings', med: 'med', sandbag: 'sandbag', plate: 'plate', dowel: 'dowel', wheel: 'wheel', trap: 'trap' };
  // plain names for the extra gear tokens the catalog's rows can need (the wizard's own list covers the rest)
  var GEAR = { slider: 'sliders or towels', partner: 'a partner', box: 'a box or step', ball: 'a stability ball', bosu: 'a balance trainer', sheet: 'a bed sheet or towel', rings: 'gymnastic rings', med: 'a medicine ball', sandbag: 'a sandbag', plate: 'a weight plate', dowel: 'a broomstick or dowel', wheel: 'an ab wheel', trap: 'a trap bar', 'mch:deadlift': 'a deadlift machine', 'mch:ghr': 'a glute-ham bench' };
  var pending = [], finished = false;

  // A = a guide entry for an exercise the app's library already has (its muscles etc. stay as they are)
  function A(fam, impl, name, mods, o) { return add(name, fam, impl, mods, o); }
  // X = a NEW exercise: a guide entry plus the library row that goes with it. o: m (main), s (helpers), t (tier), r (reps), k (strain), g (more gear: bench, rack, pullup, dip), mc (machine id)
  function X(fam, impl, name, mods, o) {
    o = o || {};
    var d = FD[fam] || FD.special, need = [], e;
    if (impl === 'mch') need.push('mch:' + (o.mc || 'row'));
    else if (IMP_NEED[impl]) need.push(IMP_NEED[impl]);
    if (o.g) need.push(o.g);
    pending.push([name, o.m || d[0], o.s != null ? o.s : d[1], o.t || d[2], need.join(','), d[5], o.r || d[3], o.k != null ? o.k : d[4]]);
    e = add(name, fam, impl, mods, o);
    e.extra = true;
    return e;
  }
  // put the new exercises into the app's library as program-only entries (the routine generator and the swap buttons never pick them, so the plans it makes stay exactly as they were)
  function finish() {
    var L = root.SICLIB, rows;
    if (finished || !L || !L.addProgRows) return 0;
    finished = true;
    rows = pending.filter(function (r) { return !L.byName(r[0]); });
    L.addProgRows(rows);
    rows.forEach(function (r) { var d = L.byName(r[0]); if (d) d.cat = true; });
    cache = {};
    return rows.length;
  }

  root.SICCAT = { add: add, A: A, X: X, FD: FD, finish: finish, find: find, key: key, lc: lc, guessRule: guessRule, guess: guess, entries: E, order: ORDER, aliases: AKA, keys: KEYS, GEAR: GEAR,
    names: function () { return ORDER.slice(); }, pending: function () { return pending.slice(); } };
})(typeof window !== 'undefined' ? window : globalThis);
