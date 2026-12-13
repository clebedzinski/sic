/* ============================================================================================
   SIC levels (v0.10.0): XP and levels for every muscle and a few habits.
   Pure JS (loads in Node for tests); needs sic-muscles.js (SICMU) for the muscle credits, but only when it is asked to compute.

   The idea: every working set earns XP for the muscles it works, and XP turns into levels 1 to 99 with the table in levels.html
   (level 99 = 16,281,992 XP). Later levels need far more XP, and a set is worth more as you level up, so for a lifter who does about
   15 sets a week for a muscle the pace is: level 30 in about 3 weeks, level 50 in about half a year, level 70 in about 1.7 years,
   level 90 in about 3.3 years and level 99 in about 5 years (v0.11.1: a set is worth about 3.2 times what it was in 0.10.0, which took 16 years).
   SICXP.paceTable() prints exactly that.

   What counts (every number can be changed through opts.cfg):
     - working sets only: warm-ups never count, a drop set counts half, a set needs at least one rep;
     - helper muscles get the credit Analytics gives them (SICMU: the muscle the set is for counts 1, helpers a half or a quarter);
     - more than 20 credit-sets a week for one skill earn half, more than 30 earn a fifth (diminishing returns);
     - a personal record (the best estimated max for that lift, 1% better than before, after two earlier sessions with it) earns that set's XP again;
     - a skill that goes untrained for more than 4 weeks slowly rusts: 1% of its XP a week, never below 70% of the most XP it has had.
   Five habit skills use the same levels and pace, with their own units (15 units a week is the reference week):
     Endurance (10 minutes of cardio = 1), Running (half a mile = 1), Mobility (1 set = 1), Nutrition (a day logged = 1, a day on target = 2),
     Consistency (a workout day = 3, +10% for every week in a row with 3 or more workout days, up to +100%; it never rusts).

   SICXP.compute(history, opts) works everything out again from the history, so nothing is stored and an edited or imported history is always right.
   ============================================================================================ */
(function (root) {
  'use strict';

  // XP needed to reach each level (the first number is level 1, the last is level 99), copied from levels.html
  var TABLE = [
    0, 83, 174, 276, 388, 512, 650, 801, 969,
    1154, 1358, 1584, 1833, 2107, 2411, 2746, 3115, 3523,
    3973, 4470, 5018, 5624, 6298, 7049, 7883, 8811, 9842,
    10987, 12265, 13689, 15278, 17048, 19018, 21213, 23656, 26375,
    29408, 32787, 36547, 40701, 45298, 50377, 55992, 62215, 69114,
    76765, 85251, 94657, 105090, 116694, 129623, 144055, 160165, 178162,
    198287, 220776, 245888, 273889, 305039, 339598, 377882, 420286, 467110,
    518690, 575372, 637516, 705531, 779808, 860771, 948828, 1044978, 1149411,
    1262912, 1386599, 1521976, 1670477, 1833373, 2012242, 2208605, 2424960, 2663892,
    2928576, 3222294, 3548446, 3910247, 4311221, 4755377, 5247883, 5794845, 6403884,
    7083723, 7842501, 8689484, 9635394, 10691617, 11870265, 13184281, 14647381, 16281992
  ];
  var MAXL = 99, DAY = 86400000;

  var DEF = {
    ref: 15,                                    // credit-sets (or units) a week the pace table is written for
    knots: [[1, 285], [50, 285], [70, 1485], [90, 7270], [99, 7270]],  // XP one credit-set is worth at that level, straight lines in between
    full: 20, half: 30, halfRate: 0.5, restRate: 0.2,                  // after `full` credit-sets in a week a set earns half; after `half` a fifth
    drop: 0.5,                                  // a drop set counts this much of a set
    pr: 1, prGain: 0.01, prMin: 2, prReps: 15,  // a record earns this much again; it must beat the old best by 1%; needs 2 earlier sessions; with a weight, reps above 15 are not counted in the estimate
    active: 2,                                  // credit-sets in a week for a skill to count as trained that week
    grace: 4, graceNutrition: 2, rust: 0.01, floor: 0.7,
    dayUnits: 3, streakDays: 3, streakStep: 0.1, streakMax: 10,
    minutesPerUnit: 10, milesPerUnit: 0.5, walkMin: 20, runMin: 12
  };

  var MUSCLES = [['CHEST', 'Chest'], ['BACK', 'Back'], ['SHOULDERS', 'Shoulders'], ['BICEPS', 'Biceps'], ['TRICEPS', 'Triceps'], ['FOREARMS', 'Forearms'],
    ['QUADS', 'Quads'], ['HAMSTRINGS', 'Hamstrings'], ['GLUTES', 'Glutes'], ['CALVES', 'Calves'], ['CORE', 'Abs / core']];
  var SKILLS = MUSCLES.map(function (m) { return { id: m[0], name: m[1], kind: 'muscle' }; }).concat([
    { id: 'endurance', name: 'Endurance', kind: 'habit' }, { id: 'running', name: 'Running', kind: 'habit' }, { id: 'mobility', name: 'Mobility', kind: 'habit' },
    { id: 'nutrition', name: 'Nutrition', kind: 'habit' }, { id: 'consistency', name: 'Consistency', kind: 'habit', noRust: true }
  ]);
  var BYID = {};
  SKILLS.forEach(function (s) { BYID[s.id] = s; });

  // ------------------------------------------------------------------ levels
  function xpFor(L) { L = Math.floor(L); return TABLE[Math.max(1, Math.min(MAXL, L)) - 1]; }
  function levelOf(xp) {
    var L;
    xp = +xp || 0;
    for (L = MAXL; L > 1; L--) if (xp >= TABLE[L - 1]) return L;
    return 1;
  }
  function progress(xp) {
    var L = levelOf(xp), base = TABLE[L - 1], next = L < MAXL ? TABLE[L] : null;
    xp = Math.max(0, +xp || 0);
    return { level: L, xp: xp, base: base, next: next, into: xp - base, need: next === null ? 0 : next - base, left: next === null ? 0 : Math.max(0, next - xp),
      frac: next === null ? 1 : Math.max(0, Math.min(1, (xp - base) / (next - base))), max: L === MAXL };
  }
  function xpSet(L, cfg) {                                                // what one credit-set is worth at level L
    var k = (cfg || DEF).knots, i;
    if (L <= k[0][0]) return k[0][1];
    for (i = 1; i < k.length; i++) if (L <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (L - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
    return k[k.length - 1][1];
  }
  function dimSum(c0, w, cfg) {                                           // how many full sets `w` more credit-sets are worth when `c0` were already done this week
    var a = Math.max(0, c0), b = a + w, cuts = [0, cfg.full, cfg.half, Infinity], rates = [1, cfg.halfRate, cfg.restRate], out = 0, i, lo, hi;
    for (i = 0; i < 3; i++) { lo = Math.max(a, cuts[i]); hi = Math.min(b, cuts[i + 1]); if (hi > lo) out += (hi - lo) * rates[i]; }
    return out;
  }
  function merge(a, b) {
    var o = {}, k;
    for (k in a) o[k] = a[k];
    if (b) for (k in b) if (b[k] !== undefined) o[k] = b[k];
    return o;
  }

  // ------------------------------------------------------------------ dates (calendar weeks that start on Monday; whole days, so a clock change never moves a set into another week)
  function dayNum(ts) { var d = new Date(ts); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }
  function weekOf(ts) { return Math.floor((dayNum(ts) + 3) / 7); }

  // ------------------------------------------------------------------ reading a workout
  function num(x) { x = parseFloat(x); return isFinite(x) ? x : 0; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function norm(n) { return String(n == null ? '' : n).toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim(); }
  var MOB = /stretch|mobility|foam ?roll|pigeon|cat[- ]?cow|\b90[-\/ ]?90\b|world'?s greatest|thoracic|ankle rock|\byoga\b|child'?s pose|band distraction|lacrosse|shoulder dislocate|pass[- ]?through/;
  var RUN = /\b(run|running|jog|jogging|sprint|sprints|treadmill)\b/;
  function isMobility(name) { return MOB.test(norm(name)); }
  function isRunning(name) { var n = norm(name); return RUN.test(n) && !/walk|incline|hike/.test(n); }
  function creditsOf(mu, name, label) {                                   // { GROUP: credit } for one set of this exercise
    var r = mu.resolve(name, label), out = {};
    r.main.concat(r.help).forEach(function (c) { if (c.g && c.g !== 'OTHER' && BYID[c.g]) out[c.g] = (out[c.g] || 0) + c.w; });
    return out;
  }
  function score(s, cfg) {                                                // a rough "how much did that set show" number, to spot records
    var w = num(s.weight), r = num(s.reps);
    return w > 0 ? w * (1 + Math.min(r, cfg.prReps) / 30) : r;
  }

  // ------------------------------------------------------------------ compute
  function compute(history, o) {
    o = o || {};
    var cfg = merge(DEF, o.cfg), mu = o.mu || root.SICMU, tsf = o.ts || function (r) { return r && r.ts; };
    var now = o.now == null ? Date.now() : o.now, nowWk = weekOf(now), partner = o.partner || 'all';
    var mob = o.isMobility || isMobility, run = o.isRunning || isRunning;
    var list = [], ev = [], seq = 0, undated = 0, best = {}, seen = {}, days = {}, wkDays = {}, S = {}, events = [], sessions = 0;

    SKILLS.forEach(function (d) {
      S[d.id] = { id: d.id, name: d.name, kind: d.kind, xp: 0, peak: 0, level: 1, top: 1, last: 0, lastWk: null, firstWk: null, cum: 0, units: 0, lost: 0, wkXp: {}, wkUnits: {}, noRust: !!d.noRust };
    });
    function push(t, skill, u, extra) {
      var e = extra || {};
      e.t = t; e.wk = Math.min(weekOf(t), nowWk); e.skill = skill; e.u = u; e.seq = seq++;
      ev.push(e);
    }

    arr(history).forEach(function (rec, n) {
      var t = rec ? tsf(rec) : null;
      if (!(t > 0)) { undated++; return; }
      list.push({ r: rec, t: +t, n: n });
    });
    list.sort(function (a, b) { return a.t - b.t || a.n - b.n; });

    list.forEach(function (it) {
      var t = it.t, any = false, dk;
      arr(it.r.exercises).forEach(function (e) {
        if (!e || (partner !== 'all' && (e.partner || 'batman') !== partner)) return;
        var name = e.exercise || e.name || '', sets = arr(e.sets).filter(function (s) { return s && s.type !== 'Warmup'; }), mins = 0, miles = 0, cr, n = 0, top = 0, loaded = false, key, p;
        if (e.muscle === 'CARDIO') {
          sets.forEach(function (s) { mins += num(s.reps); miles += num(s.weight); });
          if (mins <= 0 && miles <= 0) return;
          if (run(name)) { if (mins <= 0) mins = miles * cfg.runMin; if (miles <= 0) miles = mins / cfg.runMin; push(t, 'running', miles / cfg.milesPerUnit); }
          else if (mins <= 0) mins = miles * cfg.walkMin;
          push(t, 'endurance', mins / cfg.minutesPerUnit);
          any = true;
          return;
        }
        if (mob(name)) {
          sets.forEach(function (s) { if (num(s.reps) > 0 || num(s.weight) > 0) n++; });
          if (n) { push(t, 'mobility', n); any = true; }
          return;
        }
        cr = null;
        sets.forEach(function (s) {
          if (!(num(s.reps) > 0)) return;
          if (!cr) cr = creditsOf(mu, name, e.muscle);
          push(t, '', 0, { kind: 'set', cr: cr, f: s.type === 'Drop' ? cfg.drop : 1 });
          n++; any = true;
          if (num(s.weight) > 0) loaded = true;
          if (score(s, cfg) > top) top = score(s, cfg);
        });
        if (!n) return;
        key = norm(name) + (loaded ? '|ld' : '|bw');
        p = best[key] || 0;
        if ((seen[key] || 0) >= cfg.prMin && top > p * (1 + cfg.prGain)) push(t, '', 0, { kind: 'pr', cr: cr, ex: name });
        if (top > p) best[key] = top;
        seen[key] = (seen[key] || 0) + 1;
      });
      if (any) { dk = dayNum(t); if (!days[dk]) { days[dk] = { t: t, wk: Math.min(weekOf(t), nowWk) }; wkDays[days[dk].wk] = (wkDays[days[dk].wk] || 0) + 1; } sessions++; }
    });

    Object.keys(days).map(Number).sort(function (a, b) { return a - b; }).forEach(function (dk) {          // Consistency: a workout day, with a bonus for every week in a row that had enough of them
      var d = days[dk], streak = 0, w = d.wk - 1;
      while (streak < cfg.streakMax && (wkDays[w] || 0) >= cfg.streakDays) { streak++; w--; }
      push(d.t, 'consistency', cfg.dayUnits * (1 + streak * cfg.streakStep));
    });
    arr(o.units).forEach(function (x) { if (x && x.t > 0 && BYID[x.skill] && x.u > 0) push(+x.t, x.skill, +x.u); });          // other skills (Nutrition) come in as ready-made units

    ev.sort(function (a, b) { return a.t - b.t || a.seq - b.seq; });

    function award(s, t, wk, units, eff) {
      var x = eff * xpSet(s.level, cfg);
      s.xp += x; s.units += units; s.last = t;
      if (s.firstWk === null) s.firstWk = wk;
      s.wkXp[wk] = (s.wkXp[wk] || 0) + x; s.wkUnits[wk] = (s.wkUnits[wk] || 0) + units;
      if (s.xp > s.peak) s.peak = s.xp;
      while (s.level < MAXL && s.xp >= TABLE[s.level]) {
        s.level++;
        if (s.level > s.top) { s.top = s.level; events.push({ skill: s.id, level: s.level, t: t, wk: wk }); }
      }
      return x;
    }
    function credit(s, t, wk, units, mult) {
      var eff = dimSum(s.cum, units, cfg);
      s.cum += units;
      return award(s, t, wk, units, eff * (mult || 1));
    }

    var i = 0, wk, first = ev.length ? ev[0].wk : nowWk;
    SKILLS.forEach(function (d) { S[d.id].cum = 0; });
    for (wk = first; wk <= nowWk; wk++) {
      SKILLS.forEach(function (d) { S[d.id].cum = 0; });
      while (i < ev.length && ev[i].wk === wk) {
        var e = ev[i++], g, s, k;
        if (e.kind === 'set') { for (g in e.cr) credit(S[g], e.t, wk, e.cr[g] * e.f); }
        else if (e.kind === 'pr') { for (g in e.cr) { s = S[g]; award(s, e.t, wk, 0, e.cr[g] * cfg.pr); } }
        else credit(S[e.skill], e.t, wk, e.u);
      }
      for (k = 0; k < SKILLS.length; k++) {                                // the end of a week: was the skill trained, and has it been away for too long?
        s = S[SKILLS[k].id];
        if (s.cum >= cfg.active) s.lastWk = wk;
        if (wk < nowWk && !s.noRust && s.lastWk !== null) {
          var idle = wk - s.lastWk, gr = s.id === 'nutrition' ? cfg.graceNutrition : cfg.grace, floor = s.peak * cfg.floor;
          if (idle > gr && s.xp > floor) { var nx = Math.max(floor, s.xp * (1 - cfg.rust)); s.lost += s.xp - nx; s.xp = nx; s.level = levelOf(s.xp); }
        }
      }
    }

    var res = SKILLS.map(function (d) {
      var s = S[d.id], p = progress(s.xp), recent = 0, recentU = 0, n = 0, w, idleW = s.lastWk === null ? null : nowWk - s.lastWk, wkTop = [], lo = Math.max(nowWk - 4, s.firstWk === null ? nowWk : s.firstWk);
      for (w = lo; w < nowWk; w++) { recent += s.wkXp[w] || 0; recentU += s.wkUnits[w] || 0; n++; }     // the usual week: the full weeks since this skill started, at most four
      if (n === 0) { recent = s.wkXp[nowWk] || 0; recentU = s.wkUnits[nowWk] || 0; n = 1; }          // started this week: this week so far
      for (w = nowWk - 7; w <= nowWk; w++) wkTop.push(Math.round((s.wkXp[w] || 0) * 10) / 10);
      s.level = p.level;
      return { id: d.id, name: d.name, kind: d.kind, xp: Math.floor(s.xp), level: p.level, top: Math.max(s.top, p.level), base: p.base, next: p.next, into: Math.floor(s.xp) - p.base, need: p.need, left: p.next === null ? 0 : Math.ceil(p.next - s.xp), frac: p.frac, max: p.max,
        peak: Math.floor(s.peak), last: s.last, weekUnits: Math.round((s.wkUnits[nowWk] || 0) * 100) / 100, weekXp: Math.floor(s.wkXp[nowWk] || 0), perWeek: Math.round(recent / n), perWeekUnits: Math.round(recentU / n * 10) / 10, units: Math.round(s.units * 100) / 100,
        idle: idleW, lost: Math.floor(s.lost), rusty: !s.noRust && s.lost > 0 && idleW !== null && idleW > (d.id === 'nutrition' ? cfg.graceNutrition : cfg.grace), recent: wkTop };
    });
    var tl = 0, tx = 0;
    res.forEach(function (a) { tl += a.level; tx += a.xp; });
    var base = { xp: {}, cum: {}, bests: best, seen: seen, days: days, wkDays: wkDays, nowWk: nowWk };            // where a workout that is not saved yet would start from (see preview)
    SKILLS.forEach(function (d) { base.xp[d.id] = S[d.id].xp; base.cum[d.id] = S[d.id].cum; });
    return { skills: res, by: res.reduce(function (m, a) { m[a.id] = a; return m; }, {}), total: { level: tl, xp: tx, max: tl >= res.length * MAXL, count: res.length }, events: events, sessions: sessions, undated: undated, nowWk: nowWk, cfg: cfg, base: base };
  }

  // what a workout that is NOT saved yet would earn, from the sets ticked so far. Nothing is stored and nothing counts until the workout is finished:
  // this is for the XP drops. `res` is a compute() result for the lifter (it carries where each skill stands now and this week's sets so far),
  // `entries` the ticked sets in workout order: [{ exercise, muscle, sets: [{ type, weight, reps }] }]. It follows exactly the rules compute() uses
  // (working sets only, drop sets count half, helper muscles, diminishing returns, a record earns a set again, cardio / mobility), so the numbers
  // add up to what the finished workout is worth. Returns { by: { id: { id, name, xp, from, to } }, list: [...biggest first], total }.
  function preview(res, entries, o) {
    o = o || {};
    var cfg = merge(DEF, o.cfg), mu = o.mu || root.SICMU, mob = o.isMobility || isMobility, run = o.isRunning || isRunning;
    var b = (res && res.base) || { xp: {}, cum: {}, bests: {}, seen: {} }, xp = {}, cum = {}, lv = {}, got = {}, best = {}, seen = {}, k, list = [], total = 0, any = false;
    SKILLS.forEach(function (d) { xp[d.id] = +b.xp[d.id] || 0; cum[d.id] = +b.cum[d.id] || 0; lv[d.id] = levelOf(xp[d.id]); got[d.id] = { id: d.id, name: d.name, kind: d.kind, xp: 0, from: lv[d.id], to: lv[d.id], pr: false }; });
    for (k in (b.bests || {})) best[k] = b.bests[k];
    for (k in (b.seen || {})) seen[k] = b.seen[k];
    function award(id, eff, isPr) {
      var x = eff * xpSet(lv[id], cfg);
      xp[id] += x; got[id].xp += x; if (isPr) got[id].pr = true;
      while (lv[id] < MAXL && xp[id] >= TABLE[lv[id]]) lv[id]++;
      got[id].to = lv[id];
    }
    function credit(id, units, mult) { var eff = dimSum(cum[id], units, cfg); cum[id] += units; award(id, eff * (mult || 1), false); }
    arr(entries).forEach(function (e) {
      if (!e) return;
      var name = e.exercise || e.name || '', sets = arr(e.sets).filter(function (s) { return s && s.type !== 'Warmup'; }), mins = 0, miles = 0, cr = null, n = 0, top = 0, loaded = false, key, p, g;
      if (e.muscle === 'CARDIO') {
        sets.forEach(function (s) { mins += num(s.reps); miles += num(s.weight); });
        if (mins <= 0 && miles <= 0) return;
        if (run(name)) { if (mins <= 0) mins = miles * cfg.runMin; if (miles <= 0) miles = mins / cfg.runMin; credit('running', miles / cfg.milesPerUnit); }
        else if (mins <= 0) mins = miles * cfg.walkMin;
        credit('endurance', mins / cfg.minutesPerUnit);
        any = true;
        return;
      }
      if (mob(name)) {
        sets.forEach(function (s) { if (num(s.reps) > 0 || num(s.weight) > 0) n++; });
        if (n) { credit('mobility', n); any = true; }
        return;
      }
      sets.forEach(function (s) {
        if (!(num(s.reps) > 0)) return;
        if (!cr) cr = creditsOf(mu, name, e.muscle);
        for (g in cr) credit(g, cr[g] * (s.type === 'Drop' ? cfg.drop : 1));
        n++; any = true;
        if (num(s.weight) > 0) loaded = true;
        if (score(s, cfg) > top) top = score(s, cfg);
      });
      if (!n) return;
      key = norm(name) + (loaded ? '|ld' : '|bw');
      p = best[key] || 0;
      if ((seen[key] || 0) >= cfg.prMin && top > p * (1 + cfg.prGain)) for (g in cr) award(g, cr[g] * cfg.pr, true);
      if (top > p) best[key] = top;
      seen[key] = (seen[key] || 0) + 1;
    });
    if (any) {                                                          // Consistency: the first workout of a day earns the day's units (3, and 10% more for every week in a row with enough workout days)
      var now = o.now == null ? Date.now() : o.now, dk = dayNum(now), nowWk = b.nowWk != null ? b.nowWk : weekOf(now), wkd = b.wkDays || {}, streak = 0, w = nowWk - 1;
      if (!(b.days && b.days[dk])) {
        while (streak < cfg.streakMax && (wkd[w] || 0) >= cfg.streakDays) { streak++; w--; }
        credit('consistency', cfg.dayUnits * (1 + streak * cfg.streakStep));
      }
    }
    SKILLS.forEach(function (d) { var r = got[d.id]; if (r.xp > 0) { r.up = r.to > r.from; list.push(r); total += r.xp; } });
    list.sort(function (x, y) { return y.xp - x.xp; });
    return { by: got, list: list, total: total };
  }

  // what changed between two results (before and after a workout): [{id, name, xp, from, to}] biggest first
  function diff(a, b) {
    var out = [];
    b.skills.forEach(function (s) {
      var p = a && a.by ? a.by[s.id] : null, was = p ? p.xp : 0, lv = p ? p.level : 1;
      if (s.xp > was) out.push({ id: s.id, name: s.name, xp: s.xp - was, from: lv, to: s.level, up: s.level > lv });
    });
    return out.sort(function (x, y) { return y.xp - x.xp; });
  }

  // ------------------------------------------------------------------ the pace table: how long a steady lifter takes
  function simulate(perWeek, o) {                                         // weeks to reach each level doing `perWeek` credit-sets a week for one skill (o.xp: start from this much XP)
    var cfg = merge(DEF, o && o.cfg), xp = Math.max(0, +(o && o.xp) || 0), level = levelOf(xp), weeks = 0, reach = { 1: 0 }, left, n, d, per, maxWeeks = (o && o.maxWeeks) || 3000;
    for (n = 2; n <= level; n++) reach[n] = 0;                              // levels already reached take no time
    while (level < MAXL && weeks < maxWeeks) {
      left = perWeek; per = 0;
      while (left > 1e-9) {
        d = Math.min(1, left);
        xp += dimSum(per, d, cfg) * xpSet(level, cfg); per += d; left -= d;
        while (level < MAXL && xp >= TABLE[level]) { level++; reach[level] = weeks + per / perWeek; }
      }
      weeks++;
    }
    return reach;
  }
  function paceTable(perWeeks, levels) {
    perWeeks = perWeeks || [8, 12, 15, 20, 30]; levels = levels || [10, 20, 30, 40, 50, 60, 70, 80, 90, 99];
    return perWeeks.map(function (p) { var r = simulate(p); return { perWeek: p, weeks: levels.map(function (L) { return { level: L, weeks: r[L] === undefined ? null : r[L] }; }) }; });
  }
  function fmtTime(weeks) {                                               // "10 weeks", "1.7 years"
    if (weeks == null) return 'never';
    if (weeks < 1) return 'under a week';
    if (weeks < 14) return Math.round(weeks) + (Math.round(weeks) === 1 ? ' week' : ' weeks');
    if (weeks < 104) return Math.round(weeks / 4.345) + ' months';
    return (Math.round(weeks / 5.218) / 10) + ' years';
  }

  root.SICXP = {
    TABLE: TABLE, MAXL: MAXL, DEF: DEF, SKILLS: SKILLS, MUSCLES: MUSCLES, BYID: BYID,
    xpFor: xpFor, levelOf: levelOf, progress: progress, xpSet: xpSet, dimSum: dimSum, weekOf: weekOf, dayNum: dayNum, isMobility: isMobility, isRunning: isRunning, creditsOf: creditsOf,
    compute: compute, diff: diff, preview: preview, simulate: simulate, paceTable: paceTable, fmtTime: fmtTime
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SICXP;
})(typeof window !== 'undefined' ? window : globalThis);
