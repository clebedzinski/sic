/* ============================================================================================
   SIC nutrition engine (v0.9.0)  -  pure functions, no DOM (window.SICNUTRI)
   Turns "who are you and what do you want?" into a daily calorie and macro target, and turns a few weeks of weigh-ins into
   a plain "on track / slow / fast" check with a small calorie nudge. Everything written here is our own wording.

   The numbers (the Free Meal Planning Tool is the reference for a pure cut or bulk):
     lean mass (kg)      = weight x (1 - body fat)
     BMR                 = 370 + 21.6 x lean mass (kg)                      (Katch-McArdle)
     maintenance (TDEE)  = BMR x an activity multiplier                     (6+ hours a week = 1.45, as in the tool)
     target              = maintenance x (1 + goal)                         (cut -20%, maintain 0%, lean bulk +10%)
   Check of the first one against the tool's own blank sheet: weight 0, body fat 15%, 1.45 -> BMR 370, TDEE 537, cut -> 429.
   Macros (protein per lb of body weight, fat as a share of calories, carbs fill what is left):
     cut: 1.2 g/lb (1 g per lb of LEAN mass when body fat is above 25% men / 35% women)   maintain 0.9   bulk 1.0
     fat: 25% of calories (20 to 35% allowed), never under 0.2 g per lb
   Safety floors: a cut never goes under 1,200 kcal (women) / 1,500 kcal (men) - the plan says so when that happens.
   ============================================================================================ */
(function (root) {
  'use strict';
  var KG_PER_LB = 0.45359237, CM_PER_IN = 2.54;

  // ------------------------------------------------------------------ constants (every number is tunable here)
  var ACTIVITY = [
    { id: 'none', mult: 1.15, label: 'Almost no exercise', sub: 'Under an hour of exercise a week' },
    { id: 'light', mult: 1.2, label: '1 to 3 hours a week', sub: 'A few workouts or walks' },
    { id: 'mod', mult: 1.35, label: '4 to 5 hours a week', sub: 'Training most weeks' },
    { id: 'high', mult: 1.45, label: '6 or more hours a week', sub: 'Training hard, most days' },
    { id: 'very', mult: 1.55, label: '6+ hours and an active job', sub: 'Hard training plus a job on your feet' }
  ];
  var GOALS = {
    cut: { label: 'Lose fat', short: 'Cut', pct: -0.20, min: -0.25, max: -0.10, step: 0.05, blurb: 'Eat about a fifth under what you burn. Keep lifting heavy and keep protein high so what you lose is fat.' },
    maintain: { label: 'Maintain', short: 'Maintain', pct: 0, min: 0, max: 0, step: 0.05, blurb: 'Eat about what you burn. Good for holding a weight, or for slow progress when you are already lean.' },
    bulk: { label: 'Build muscle', short: 'Bulk', pct: 0.10, min: 0.05, max: 0.15, step: 0.05, blurb: 'Eat about a tenth over what you burn. A small surplus builds nearly as much muscle as a big one with far less fat.' }
  };
  var FLOOR = { m: 1500, f: 1200 };                         // lowest calories a CUT will set
  var OBESE_BF = { m: 25, f: 35 };                          // above this, protein is counted on lean mass instead of body weight
  var PROTEIN_PER_LB = { cut: 1.2, maintain: 0.9, bulk: 1.0 };
  var FAT_SHARE = 0.25, FAT_MIN = 0.20, FAT_MAX = 0.35, FAT_FLOOR_PER_LB = 0.2;
  var KCAL = { p: 4, c: 4, f: 9 };

  // ------------------------------------------------------------------ units
  function lbToKg(lb) { return lb * KG_PER_LB; }
  function kgToLb(kg) { return kg / KG_PER_LB; }
  function inToCm(i) { return i * CM_PER_IN; }
  function cmToIn(cm) { return cm / CM_PER_IN; }
  function ftInToCm(ft, inch) { return ((+ft || 0) * 12 + (+inch || 0)) * CM_PER_IN; }
  function cmToFtIn(cm) { var t = Math.round(cm / CM_PER_IN), ft = Math.floor(t / 12); return { ft: ft, inch: t - ft * 12 }; }
  function num(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function kcalOf(p, c, f) { return KCAL.p * p + KCAL.c * c + KCAL.f * f; }

  // ------------------------------------------------------------------ the body maths
  function lbm(weightKg, bfPct) { return weightKg * (1 - clamp(bfPct, 0, 100) / 100); }
  function bmr(lbmKg) { return 370 + 21.6 * lbmKg; }
  function tdee(b, mult) { return b * mult; }
  function activityOf(a) {
    var i, m = parseFloat(a);
    if (typeof a === 'string') for (i = 0; i < ACTIVITY.length; i++) if (ACTIVITY[i].id === a) return ACTIVITY[i];
    if (isFinite(m)) return { id: 'custom', mult: m, label: 'Custom', sub: '' };
    return ACTIVITY[1];
  }
  // a rough body-fat guess from height, weight, age and sex (it misjudges muscular people: the plan says it is an estimate)
  function estimateBF(o) {
    var h = num(o.heightCm, 0) / 100, w = num(o.weightKg, 0), age = num(o.age, 30), bmi, bf;
    if (h <= 0 || w <= 0) return o.sex === 'f' ? 28 : 18;
    bmi = w / (h * h);
    bf = 1.2 * bmi + 0.23 * age - 10.8 * (o.sex === 'm' ? 1 : 0) - 5.4;
    return clamp(Math.round(bf * 10) / 10, 5, 55);
  }

  // ------------------------------------------------------------------ macros
  function proteinPerLbFor(goal, lbmLb, wLb, bf, sex) {
    if (goal === 'cut' && bf > OBESE_BF[sex === 'f' ? 'f' : 'm']) return clamp(lbmLb / wLb, 0.6, 1.2);       // 1 g per lb of lean mass, shown per lb of body weight
    return PROTEIN_PER_LB[goal] || 1.0;
  }
  // kcal + body -> {protein, fat, carbs} in whole grams (carbs fill what is left; the kcal of the three add up to within 2 of the target)
  function macros(kcal, o) {
    var wLb = o.weightLb, goal = o.goal, pPerLb = o.proteinPerLb != null ? o.proteinPerLb : proteinPerLbFor(goal, o.lbmLb != null ? o.lbmLb : wLb, wLb, o.bf, o.sex),
      fatShare = clamp(o.fatShare != null ? o.fatShare : FAT_SHARE, FAT_MIN, FAT_MAX), P, F, C, minF = FAT_FLOOR_PER_LB * wLb, minC = 0.10 * kcal / 4, notes = [];
    P = pPerLb * wLb;
    F = Math.max(fatShare * kcal / 9, minF);
    C = (kcal - 4 * P - 9 * F) / 4;
    if (C < minC) {                                           // very low calories: give fat back down to its floor first, then protein down to 0.8 g/lb
      F = Math.max(minF, (kcal - 4 * P - 4 * minC) / 9); C = (kcal - 4 * P - 9 * F) / 4;
      if (C < minC) { P = Math.max(0.8 * wLb, (kcal - 9 * F - 4 * minC) / 4); C = (kcal - 4 * P - 9 * F) / 4; }
      if (C < 0) { C = 0; }
      notes.push('Calories are low enough that carbs are squeezed. A smaller deficit would leave room for them.');
    }
    return { protein: Math.round(P), fat: Math.round(F), carbs: Math.round(C), notes: notes };
  }

  // ------------------------------------------------------------------ the plan
  // inp: { sex:'m'|'f', age, heightCm, weightKg, bfPct (blank = estimate), activity: id | multiplier, goal: 'cut'|'maintain'|'bulk',
  //        pct (optional: the goal's own percentage, e.g. -0.15), proteinPerLb (optional), fatShare (optional), kcal (optional: fixed calories) }
  function plan(inp) {
    var sex = inp.sex === 'f' ? 'f' : 'm', goal = GOALS[inp.goal] ? inp.goal : 'maintain', g = GOALS[goal],
      w = num(inp.weightKg, 0), bfIn = num(inp.bfPct, NaN), est = !(isFinite(bfIn) && bfIn > 0 && bfIn < 70), bf = est ? estimateBF({ sex: sex, age: inp.age, heightCm: inp.heightCm, weightKg: w }) : bfIn,
      act = activityOf(inp.activity), lm = lbm(w, bf), b = bmr(lm), maint = tdee(b, act.mult), pct, tgt, floored = false, notes = [], m, wLb = kgToLb(w);
    pct = inp.pct != null && isFinite(+inp.pct) ? clamp(+inp.pct, g.min, g.max) : g.pct;
    tgt = maint * (1 + pct);
    if (inp.kcal != null && isFinite(+inp.kcal) && +inp.kcal > 0) tgt = +inp.kcal;
    if (goal === 'cut' && w > 0 && tgt < FLOOR[sex]) { tgt = FLOOR[sex]; floored = true; notes.push('That is the lowest calorie target SIC will set for a cut (' + FLOOR[sex] + '). A slower cut is kinder to your muscle, your sleep and your mood.'); }
    if (goal === 'bulk' && act.mult <= 1.15) notes.push('Extra calories without regular lifting mostly turn into fat. Pair a bulk with at least three workouts a week.');
    if (est) notes.push('Body fat is an estimate from your height, weight and age. It guesses high for muscular people, so enter your own number if you have one.');
    tgt = Math.round(tgt);
    m = macros(tgt, { weightLb: wLb, lbmLb: kgToLb(lm), goal: goal, bf: bf, sex: sex, proteinPerLb: inp.proteinPerLb, fatShare: inp.fatShare });
    notes = notes.concat(m.notes);
    return {
      sex: sex, goal: goal, bf: bf, bfEstimated: est, weightKg: w, lbmKg: lm, bmr: Math.round(b), maintenance: Math.round(maint), pct: pct, kcal: tgt, floored: floored,
      protein: m.protein, fat: m.fat, carbs: m.carbs, mult: act.mult, activity: act.id,
      perLb: wLb > 0 ? { protein: r1(m.protein / wLb), fat: r1(m.fat / wLb), carbs: r1(m.carbs / wLb) } : { protein: 0, fat: 0, carbs: 0 },
      shares: tgt > 0 ? { protein: Math.round(m.protein * 4 / tgt * 100), carbs: Math.round(m.carbs * 4 / tgt * 100), fat: Math.round(m.fat * 9 / tgt * 100) } : { protein: 0, carbs: 0, fat: 0 },
      notes: notes
    };
  }

  // ------------------------------------------------------------------ weekly check-in from the weigh-ins
  // entries: [{ d: 'YYYY-MM-DD', kg }]. Needs 4+ weigh-ins that span 10+ days; fits a straight line to the last 21 days.
  function dayNum(d) { var p = String(d).split('-'); return Math.round(Date.UTC(+p[0], (+p[1]) - 1, +p[2]) / 86400000); }
  function trend(entries, days) {
    var last = dayNum(entries.reduce(function (a, e) { return e.d > a ? e.d : a; }, '0000-00-00')), pts, n, i, sx = 0, sy = 0, sxx = 0, sxy = 0, slope, mean, span, a, b;
    days = days || 21;
    pts = entries.filter(function (e) { return isFinite(+e.kg) && +e.kg > 0 && last - dayNum(e.d) < days; }).map(function (e) { return { x: dayNum(e.d) - last, y: +e.kg }; });
    n = pts.length;
    if (n < 4) return { ok: false, n: n };
    span = Math.max.apply(null, pts.map(function (p) { return p.x; })) - Math.min.apply(null, pts.map(function (p) { return p.x; }));
    if (span < 10) return { ok: false, n: n, span: span };
    for (i = 0; i < n; i++) { sx += pts[i].x; sy += pts[i].y; sxx += pts[i].x * pts[i].x; sxy += pts[i].x * pts[i].y; }
    a = n * sxx - sx * sx; if (!a) return { ok: false, n: n };
    slope = (n * sxy - sx * sy) / a; b = (sy - slope * sx) / n;                     // kg per day; b = fitted weight on the last day
    mean = sy / n;
    return { ok: true, n: n, span: span, kgWeek: slope * 7, pctWeek: slope * 7 / b * 100, now: b };
  }
  var CHECK = {
    cut: { lo: -1.0, hi: -0.5 },                              // % of body weight per week
    maintain: { lo: -0.25, hi: 0.25 },
    bulk: { lo: 0.25, hi: 0.5 }
  };
  function checkin(entries, goal) {
    var t = trend(entries || []), band = CHECK[goal] || CHECK.maintain, p, out;
    if (!t.ok) return { status: 'unknown', trend: t, kcal: 0, text: 'Log your weight four or more times over at least ten days and SIC will tell you whether your calories are doing their job.' };
    p = t.pctWeek;
    out = { trend: t, status: 'on', kcal: 0 };
    if (goal === 'cut') {
      if (p > -0.25) { out.status = 'slow'; out.kcal = p > 0.1 ? -200 : -150; out.text = p > 0.1 ? 'Your weight is creeping up while you are cutting. Check that your logging is complete, then trim about 200 calories a day.' : 'Your weight is barely moving. Trim about 150 calories a day, or add a little easy cardio, and check again in two weeks.'; }
      else if (p > band.hi) { out.status = 'slow'; out.kcal = -100; out.text = 'You are losing, just a little slower than planned. Trim about 100 calories a day if you want to speed it up.'; }
      else if (p < -1.25) { out.status = 'fast'; out.kcal = 150; out.text = 'You are losing faster than needed. Add about 150 calories a day to protect your muscle and your energy.'; }
      else out.text = 'On track. You are losing about ' + r1(Math.abs(t.kgWeek)) + ' kg a week, which is a pace that keeps your muscle.';
    } else if (goal === 'bulk') {
      if (p < 0.1) { out.status = 'slow'; out.kcal = 150; out.text = 'You are not gaining yet. Add about 150 calories a day and check again in two weeks.'; }
      else if (p < band.lo) { out.status = 'slow'; out.kcal = 100; out.text = 'Gaining a touch slowly. Add about 100 calories a day if you want it faster.'; }
      else if (p > 0.75) { out.status = 'fast'; out.kcal = -150; out.text = 'You are gaining faster than muscle can be built, so some of it will be fat. Take off about 150 calories a day.'; }
      else out.text = 'On track. You are gaining about ' + r1(t.kgWeek) + ' kg a week, a pace that mostly builds muscle.';
    } else {
      if (p < band.lo) { out.status = 'fast'; out.kcal = p < -0.5 ? 200 : 100; out.text = 'Your weight is drifting down. Add about ' + out.kcal + ' calories a day to hold it.'; }
      else if (p > band.hi) { out.status = 'slow'; out.kcal = p > 0.5 ? -200 : -100; out.text = 'Your weight is drifting up. Take off about ' + Math.abs(out.kcal) + ' calories a day to hold it.'; }
      else out.text = 'On track. Your weight is holding steady.';
    }
    return out;
  }

  // ------------------------------------------------------------------ small helpers for the UI
  function defaults() { return { sex: 'm', age: 30, heightCm: 175, weightKg: 80, bfPct: '', activity: 'light', goal: 'maintain' }; }
  function goalFromPhase(ph) { return ph === 'cut' || ph === 'bulk' ? ph : 'maintain'; }

  root.SICNUTRI = {
    ACTIVITY: ACTIVITY, GOALS: GOALS, FLOOR: FLOOR, OBESE_BF: OBESE_BF, PROTEIN_PER_LB: PROTEIN_PER_LB, FAT_SHARE: FAT_SHARE, FAT_MIN: FAT_MIN, FAT_MAX: FAT_MAX, CHECK: CHECK,
    lbToKg: lbToKg, kgToLb: kgToLb, inToCm: inToCm, cmToIn: cmToIn, ftInToCm: ftInToCm, cmToFtIn: cmToFtIn, kcalOf: kcalOf,
    lbm: lbm, bmr: bmr, tdee: tdee, activityOf: activityOf, estimateBF: estimateBF, macros: macros, plan: plan, trend: trend, checkin: checkin, defaults: defaults, goalFromPhase: goalFromPhase
  };
})(typeof window !== 'undefined' ? window : globalThis);
