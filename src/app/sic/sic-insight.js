/* ============================================================================================
   SIC insights (v0.17.0): a third page in History next to Sessions and Records.
     - Weekly report: last week (Monday to Sunday) in a few lines from Sics: workouts, sets, records, what you missed, one focus for this week.
       On Monday morning a notification brings it (Settings > Sound & alerts > Notifications), and Sics mentions it the first time you open SIC that week.
     - Consistency calendar: the last 26 weeks, one square a day, brighter for more sets; your streaks.
     - Compare: this month against last month (or the last 4 weeks, or this year against last), with plain verdicts.
     - Lifetime: everything you have ever lifted, with milestone badges and what it weighs as much as. Crossing one is celebrated when you finish.
     - Data check: finds impossible or suspicious entries (a 1,500 lb curl, 300 reps, a date in the future, a workout logged twice) and opens them to fix.
   Everything is worked out from appState.history each time, so nothing extra is stored except which week's report you have seen.
   SIC.insight: { stats, range, calendar, compare, lifetime, milestones, weekReport, check, open }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5;
  SIC.cfg.def('insWho', 'batman'); SIC.cfg.def('insCmp', 'month'); SIC.cfg.def('weekRep', true); SIC.cfg.def('weekRepTime', '08:00'); SIC.cfg.def('weekRepSeen', '');

  function hist() { try { return appState.history || []; } catch (e) { return []; } }
  function tsOf(r) { try { var t = typeof historyTs === 'function' ? historyTs(r) : r.ts; return t == null ? 0 : t; } catch (e) { return r && r.ts || 0; } }
  function n(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function fmt(x) { return Math.round(x).toLocaleString(); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function dayStart(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function monday(t) { var d = new Date(dayStart(t)), k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return d.getTime(); }
  function dkey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function who() { var w = SIC.cfg.get('insWho'); return w === 'robin' || w === 'all' ? w : 'batman'; }
  function mine(e, p) { var ep = e.partner || 'batman'; return p === 'all' || ep === p; }
  function hasRobin() { return hist().some(function (r) { return (r.exercises || []).some(function (e) { return e.partner === 'robin'; }); }); }
  function pname(p) { try { return p === 'all' ? 'Both' : partnerName(p); } catch (e) { return p; } }

  // ------------------------------------------------------------------ numbers for a time range
  function stats(a, b, p) {
    p = p || who();
    var o = { workouts: 0, sets: 0, volume: 0, prs: 0, days: {}, muscles: {}, lifts: {}, reps: 0, cardioMin: 0 };
    hist().forEach(function (r) {
      var t = tsOf(r); if (!t || t < a || t >= b) return;
      var any = false;
      (r.exercises || []).forEach(function (e) {
        if (!mine(e, p)) return; any = true;
        if (e.pr) o.prs++;
        (e.sets || []).forEach(function (s) {
          if (e.muscle === 'CARDIO') { o.cardioMin += n(s.reps); return; }
          if (s.type === 'Warmup') return;
          o.sets++; o.reps += n(s.reps); o.volume += n(s.weight) * n(s.reps);
          o.muscles[e.muscle || 'OTHER'] = (o.muscles[e.muscle || 'OTHER'] || 0) + 1;
          var e1 = n(s.weight) * (1 + n(s.reps) / 30); if (!o.lifts[e.exercise] || e1 > o.lifts[e.exercise]) o.lifts[e.exercise] = e1;
        });
      });
      if (any) { o.workouts++; o.days[dkey(t)] = 1; }
    });
    o.activeDays = Object.keys(o.days).length; o.volume = Math.round(o.volume);
    return o;
  }
  function range(kind, now) {
    now = now || Date.now(); var d = new Date(now), a, b, c, e, la, lb;
    if (kind === 'weeks') { b = dayStart(now) + DAY; a = b - 28 * DAY; return { a: a, b: b, pa: a - 28 * DAY, pb: a, la: 'Last 4 weeks', lb: 'The 4 weeks before' }; }
    if (kind === 'year') { a = new Date(d.getFullYear(), 0, 1).getTime(); b = now + 1; c = new Date(d.getFullYear() - 1, 0, 1).getTime(); e = new Date(d.getFullYear() - 1, d.getMonth(), d.getDate() + 1).getTime(); return { a: a, b: b, pa: c, pb: e, la: String(d.getFullYear()) + ' so far', lb: 'Same days of ' + (d.getFullYear() - 1) }; }
    a = new Date(d.getFullYear(), d.getMonth(), 1).getTime(); b = now + 1; c = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
    e = Math.min(new Date(d.getFullYear(), d.getMonth(), 1).getTime(), new Date(d.getFullYear(), d.getMonth() - 1, d.getDate() + 1).getTime());
    la = d.toLocaleDateString(undefined, { month: 'long' }) + ' so far'; lb = 'Same days of ' + new Date(c).toLocaleDateString(undefined, { month: 'long' });
    return { a: a, b: b, pa: c, pb: e, la: la, lb: lb };
  }
  function verdicts(A, B) {
    var out = [];
    function pct(x, y) { return y > 0 ? Math.round((x - y) / y * 100) : null; }
    if (!A.workouts && !B.workouts) return ['Nothing logged in either period yet.'];
    if (A.workouts > B.workouts) out.push('You trained more often: ' + A.workouts + ' workouts against ' + B.workouts + '.');
    else if (A.workouts < B.workouts) out.push('Fewer workouts: ' + A.workouts + ' against ' + B.workouts + '.');
    else out.push('Same number of workouts: ' + A.workouts + '.');
    var v = pct(A.volume, B.volume);
    if (v !== null && Math.abs(v) >= 5) out.push('Total weight lifted is ' + (v > 0 ? 'up ' : 'down ') + Math.abs(v) + '%.');
    else if (v !== null) out.push('Total weight lifted is about the same.');
    if (A.prs || B.prs) out.push(A.prs > B.prs ? 'More records: ' + A.prs + ' against ' + B.prs + '.' : A.prs < B.prs ? 'Fewer records (' + A.prs + ' against ' + B.prs + '). They come in waves.' : A.prs + ' record' + (A.prs === 1 ? '' : 's') + ' in each.');
    var spw = A.workouts ? A.sets / A.workouts : 0, spw2 = B.workouts ? B.sets / B.workouts : 0;
    if (A.workouts && B.workouts && Math.abs(spw - spw2) >= 2) out.push(spw > spw2 ? 'Longer sessions: ' + Math.round(spw) + ' sets a workout against ' + Math.round(spw2) + '.' : 'Shorter sessions: ' + Math.round(spw) + ' sets a workout against ' + Math.round(spw2) + '.');
    return out;
  }
  function compare(kind, p) { var R = range(kind || SIC.cfg.get('insCmp')); var A = stats(R.a, R.b, p), B = stats(R.pa, R.pb, p); return { R: R, A: A, B: B, says: verdicts(A, B) }; }

  // ------------------------------------------------------------------ the calendar
  function calendar(weeks, p, now) {
    weeks = weeks || 26; now = now || Date.now();
    var end = dayStart(now), start = monday(now) - (weeks - 1) * 7 * DAY, per = {}, i, t;
    hist().forEach(function (r) {
      var tt = tsOf(r); if (!tt || tt < start || tt >= end + DAY) return;
      var k = dkey(tt), c = 0;
      (r.exercises || []).forEach(function (e) { if (mine(e, p || who())) (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup') c++; }); });
      if (c || (r.exercises || []).some(function (e) { return mine(e, p || who()); })) per[k] = (per[k] || 0) + Math.max(c, 1);
    });
    var days = [], cur = 0, best = 0, run = 0, wk = 0, wkRun = 0, wkBest = 0, wkCur = 0, total = 0;
    for (t = start; t <= end; t += DAY) { t = dayStart(t + 3600e3); var v = per[dkey(t)] || 0; days.push({ t: t, v: v }); if (v) { total++; run++; if (run > best) best = run; } else run = 0; }
    cur = run;
    for (i = 0; i < days.length; i += 7) { var any = days.slice(i, i + 7).some(function (d) { return d.v > 0; }); if (any) { wkRun++; if (wkRun > wkBest) wkBest = wkRun; } else if (i + 7 <= days.length) wkRun = 0; }
    wkCur = wkRun;
    return { start: start, days: days, curDays: cur, bestDays: best, curWeeks: wkCur, bestWeeks: wkBest, active: total };
  }
  function calHtml(C) {
    var weeks = Math.ceil(C.days.length / 7), cells = '', i, d, lvl, months = '', lastM = -1;
    for (i = 0; i < weeks * 7; i++) {
      d = C.days[i];
      if (!d) { cells += '<i class="sic-cal-x"></i>'; continue; }
      lvl = !d.v ? 0 : d.v < 10 ? 1 : d.v < 20 ? 2 : d.v < 30 ? 3 : 4;
      cells += '<i class="sic-cal-c l' + lvl + (dayStart(Date.now()) === d.t ? ' today' : '') + '" title="' + h(new Date(d.t).toDateString() + (d.v ? ': ' + d.v + ' sets' : '')) + '"></i>';
    }
    for (i = 0; i < weeks; i++) { var m = new Date(C.days[i * 7].t).getMonth(); months += '<span>' + (m !== lastM ? new Date(C.days[i * 7].t).toLocaleDateString(undefined, { month: 'short' }) : '') + '</span>'; lastM = m; }
    return '<div class="sic-cal-wrap"><div class="sic-cal-m" style="grid-template-columns:repeat(' + weeks + ',1fr)">' + months + '</div><div class="sic-cal" style="grid-template-columns:repeat(' + weeks + ',1fr)">' + cells + '</div>' +
      '<div class="sic-cal-key"><span>Less</span><i class="sic-cal-c l0"></i><i class="sic-cal-c l1"></i><i class="sic-cal-c l2"></i><i class="sic-cal-c l3"></i><i class="sic-cal-c l4"></i><span>More sets</span></div></div>';
  }

  // ------------------------------------------------------------------ lifetime and milestones
  var MILES = [10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2000000, 5000000, 10000000, 25000000];
  var THINGS = [['a grand piano', 1000], ['a car', 4000], ['an elephant', 13000], ['a school bus', 25000], ['a humpback whale', 80000], ['a blue whale', 300000], ['the Statue of Liberty', 450000], ['a jumbo jet', 900000], ['the Space Shuttle at launch', 4500000], ['the Eiffel Tower', 22000000]];
  function like(lb) {
    var best = null; THINGS.forEach(function (x) { if (lb >= x[1]) best = x; });
    if (!best) return lb >= 500 ? 'about ' + Math.max(1, Math.round(lb / 150)) + ' people' : '';
    var k = lb / best[1];
    return k < 1.15 ? 'about ' + best[0] : k < 1.75 ? 'about one and a half times ' + best[0] : 'about ' + (Math.round(k * 10) / 10 >= 10 ? Math.round(k) : Math.round(k * 10) / 10) + ' × ' + best[0];
  }
  function lifetime(p) { var s = stats(0, Date.now() + DAY, p); return { volume: s.volume, sets: s.sets, reps: s.reps, workouts: s.workouts, like: like(s.volume) }; }
  function milestones(vol) { return MILES.map(function (m) { return { at: m, got: vol >= m, like: like(m) }; }); }
  function short(x) { return x >= 1e6 ? (Math.round(x / 1e5) / 10) + 'M' : x >= 1000 ? Math.round(x / 1000) + 'k' : String(x); }

  // ------------------------------------------------------------------ last week's report
  var MUS = { CHEST: 'chest', BACK: 'back', SHOULDERS: 'shoulders', BICEPS: 'biceps', TRICEPS: 'triceps', QUADS: 'quads', HAMSTRINGS: 'hamstrings', GLUTES: 'glutes', CALVES: 'calves', CORE: 'core' };
  function weekReport(now, p) {
    now = now || Date.now(); p = p || who();
    var b = monday(now), a = b - 7 * DAY, W = stats(a, b, p), P = stats(a - 7 * DAY, a, p), usual = stats(b - 35 * DAY, a, p), lines = [], focus = '';
    var perWk = usual.workouts / 4;
    var label = new Date(a).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' – ' + new Date(b - DAY).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    if (!W.workouts) {
      lines.push(perWk >= 1 ? 'No workouts last week. You usually get ' + Math.round(perWk) + '. The streak resets; the plan doesn\'t.' : 'Nothing logged last week. This week is a clean page.');
    } else {
      lines.push(W.workouts + ' workout' + (W.workouts === 1 ? '' : 's') + ', ' + W.sets + ' working sets, ' + fmt(W.volume) + ' lb lifted' + (P.workouts ? ' (' + (W.volume >= P.volume ? 'up' : 'down') + ' from ' + fmt(P.volume) + ' the week before)' : '') + '.');
      if (W.prs) lines.push(W.prs + ' record' + (W.prs === 1 ? '' : 's') + '. ' + pick(['I logged them with a straight face.', 'Not bad for a human.', 'Noted, filed, slightly impressed.']));
      if (perWk >= 1 && W.workouts < Math.round(perWk)) lines.push('That\'s ' + (Math.round(perWk) - W.workouts) + ' fewer than usual.');
      else if (perWk >= 1 && W.workouts > Math.round(perWk)) lines.push('More sessions than usual. Recover like you mean it.');
    }
    var big = Object.keys(MUS).filter(function (m) { return ['CALVES', 'CORE'].indexOf(m) < 0; });
    var missed = big.filter(function (m) { return !(W.muscles[m] > 0); }), low = big.slice().sort(function (x, y) { return (W.muscles[x] || 0) - (W.muscles[y] || 0); });
    if (W.workouts && missed.length && missed.length < big.length) lines.push('Untouched: ' + missed.slice(0, 3).map(function (m) { return MUS[m]; }).join(', ') + '.');
    try { var sg = SIC.coach && SIC.coach.suggest ? SIC.coach.suggest() : null; if (sg && sg.picks && sg.picks.length) focus = sg.picks[0].name; } catch (e) {}
    if (!focus && low.length) focus = MUS[low[0]];
    var top = Object.keys(W.lifts).sort(function (x, y) { return W.lifts[y] - W.lifts[x]; })[0];
    return { label: label, from: a, to: b, week: W, prev: P, lines: lines, focus: focus, top: top || '', key: dkey(b) };
  }
  function reportText(R) { return R.lines.join(' ') + (R.focus ? ' This week: ' + R.focus + '.' : ''); }

  // ------------------------------------------------------------------ data check
  function median(a) { if (!a.length) return 0; a = a.slice().sort(function (x, y) { return x - y; }); var m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  function check() {
    var H = hist(), out = [], tops = {}, seen = {}, now = Date.now();
    H.forEach(function (r) { (r.exercises || []).forEach(function (e) { if (e.muscle === 'CARDIO') return; var t = 0; (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup') t = Math.max(t, n(s.weight)); }); if (t > 0) (tops[e.exercise] = tops[e.exercise] || []).push(t); }); });
    H.forEach(function (r) {
      var t = tsOf(r), when = t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'no date', where = (r.dayName || 'Workout') + ', ' + when;
      if (!t) out.push({ id: r.id, where: where, what: 'This workout has no date.', sev: 1 });
      else if (t > now + DAY) out.push({ id: r.id, where: where, what: 'The date is in the future.', sev: 2 });
      if (!(r.exercises || []).length) out.push({ id: r.id, where: where, what: 'No exercises in it.', sev: 1 });
      var sig = (t ? dkey(t) : '') + '|' + (r.dayName || '') + '|' + (r.exercises || []).map(function (e) { return e.exercise + ':' + (e.sets || []).map(function (s) { return s.weight + 'x' + s.reps; }).join(','); }).join(';');
      if (t && seen[sig]) out.push({ id: r.id, where: where, what: 'Looks like the same workout logged twice (same day, same sets).', sev: 1 }); seen[sig] = 1;
      (r.exercises || []).forEach(function (e) {
        var med = median(tops[e.exercise] || []), cardio = e.muscle === 'CARDIO';
        (e.sets || []).forEach(function (s, i) {
          var w = parseFloat(s.weight), rp = parseFloat(s.reps), lab = e.exercise + ' set ' + (i + 1);
          if (String(s.weight).trim() !== '' && !isFinite(w)) out.push({ id: r.id, where: where, what: lab + ': the weight isn\'t a number ("' + s.weight + '").', sev: 2 });
          else if (w < 0) out.push({ id: r.id, where: where, what: lab + ': a negative weight.', sev: 2 });
          if (String(s.reps).trim() === '' || !isFinite(rp) || rp <= 0) { if (!cardio || String(s.reps).trim() !== '') out.push({ id: r.id, where: where, what: lab + ': no reps (' + (String(s.reps).trim() || 'blank') + ').', sev: 1 }); }
          if (cardio) { if (w > 100) out.push({ id: r.id, where: where, what: lab + ': ' + w + ' miles in one go?', sev: 2 }); if (rp > 600) out.push({ id: r.id, where: where, what: lab + ': ' + rp + ' minutes?', sev: 1 }); return; }
          if (w > 1000) out.push({ id: r.id, where: where, what: lab + ': ' + fmt(w) + ' lb. That would be a world record.', sev: 2 });
          else if (med > 0 && w > 100 && w > med * 3 && (tops[e.exercise] || []).length >= 3) out.push({ id: r.id, where: where, what: lab + ': ' + fmt(w) + ' lb, over three times your usual ' + fmt(med) + ' lb. A typo?', sev: 1 });
          if (rp > 100) out.push({ id: r.id, where: where, what: lab + ': ' + rp + ' reps.', sev: 1 });
        });
      });
    });
    return out;
  }

  // ------------------------------------------------------------------ the page
  function card(title, icon, body, extra) { return '<div class="themed-card border rounded-xl p-3 space-y-2 sic-ins-card"' + (extra || '') + '><div class="flex items-center gap-2"><i class="fa-solid ' + icon + ' themed-accent-text"></i><h3 class="text-sm font-black flex-1">' + h(title) + '</h3></div>' + body + '</div>'; }
  function row(a, b, c) { return '<tr><td class="py-1 muted">' + h(a) + '</td><td class="py-1 text-right font-black">' + b + '</td><td class="py-1 text-right muted">' + c + '</td></tr>'; }
  var lastCheck = null;
  function duoLine() { var D = SIC.life && SIC.life.duoStreak ? SIC.life.duoStreak() : null; if (!D || !D.any) return ''; return '<p class="text-[11px] text-center"><i class="fa-solid fa-user-group themed-accent-text"></i> Duo streak: <b>' + D.cur + ' week' + (D.cur === 1 ? '' : 's') + '</b> together' + (D.best > D.cur ? ' (best ' + D.best + ')' : '') + (D.cur && !D.thisWeek ? '. Train together this week to keep it.' : '.') + '</p>'; }
  var EXTRA = [];
  function render(box) {
    var p = who(), out = '';
    if (hasRobin()) out += '<div class="flex gap-1.5 sic-chips" data-insw>' + ['batman', 'robin', 'all'].map(function (k) { return '<button type="button" class="sic-chip' + (p === k ? ' on' : '') + '" data-who="' + k + '">' + h(pname(k)) + '</button>'; }).join('') + '</div>';
    if (!hist().length) {
      box.innerHTML = out + '<div class="themed-card border rounded-2xl p-6 text-center space-y-2 sic-empty"><img src="sic/sics-still.png" alt="" class="sic-empty-sics"><p class="text-sm font-black">Nothing to crunch yet</p><p class="text-xs muted">Finish a workout and this page fills in: your week, a calendar of training days, this month against last, and everything you have lifted.</p></div>';
      return;
    }
    var R = weekReport(Date.now(), p);
    out += card('Last week · ' + R.label, 'fa-envelope-open-text', '<div class="flex gap-2.5 items-start"><img src="sic/sics-still.png" alt="" class="sic-ins-sics"><div class="text-xs leading-snug space-y-1">' + R.lines.map(function (l) { return '<p>' + h(l) + '</p>'; }).join('') + (R.focus ? '<p class="font-black themed-accent-text">This week: ' + h(R.focus) + '.</p>' : '') + '</div></div>', ' data-ins="week"');
    EXTRA.forEach(function (f) { try { out += f(p, card) || ''; } catch (e) { SIC.err(e, 'insight card'); } });   // 0.18.0: other files add cards (the rival scoreboard)
    var C = calendar(26, p);
    out += card('Consistency', 'fa-calendar-check', calHtml(C) + '<div class="grid grid-cols-3 gap-2 text-center">' +
      '<div><b class="text-base font-black">' + C.curWeeks + '</b><small class="block text-[9px] muted uppercase">weeks in a row</small></div>' +
      '<div><b class="text-base font-black">' + C.bestWeeks + '</b><small class="block text-[9px] muted uppercase">best run (weeks)</small></div>' +
      '<div><b class="text-base font-black">' + C.active + '</b><small class="block text-[9px] muted uppercase">days trained (26 wk)</small></div></div>' + duoLine(), ' data-ins="cal"');
    var kind = SIC.cfg.get('insCmp') || 'month', X = compare(kind, p);
    out += card('Compare', 'fa-scale-balanced', '<div class="flex gap-1.5 sic-chips" data-cmpk>' + [['month', 'Month'], ['weeks', '4 weeks'], ['year', 'Year']].map(function (k) { return '<button type="button" class="sic-chip' + (kind === k[0] ? ' on' : '') + '" data-cmp="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>' +
      '<table class="w-full text-xs"><thead><tr class="text-[9px] uppercase muted"><th></th><th class="text-right">' + h(X.R.la) + '</th><th class="text-right">' + h(X.R.lb) + '</th></tr></thead><tbody>' +
      row('Workouts', X.A.workouts, X.B.workouts) + row('Working sets', X.A.sets, X.B.sets) + row('Lifted (lb)', fmt(X.A.volume), fmt(X.B.volume)) + row('Records', X.A.prs, X.B.prs) + row('Days trained', X.A.activeDays, X.B.activeDays) + '</tbody></table>' +
      '<ul class="text-xs space-y-0.5 sic-ins-says">' + X.says.map(function (s) { return '<li>' + h(s) + '</li>'; }).join('') + '</ul>', ' data-ins="cmp"');
    var L = lifetime(p), M = milestones(L.volume), next = M.filter(function (m) { return !m.got; })[0];
    out += card('Lifetime', 'fa-mountain', '<div class="text-center"><div class="text-2xl font-black">' + fmt(L.volume) + ' lb</div><div class="text-[11px] muted">' + h(L.like ? 'That\'s ' + L.like + '.' : '') + ' ' + fmt(L.sets) + ' sets, ' + fmt(L.reps) + ' reps, ' + L.workouts + ' workouts.</div></div>' +
      '<div class="sic-miles">' + M.map(function (m) { return '<span class="sic-mile' + (m.got ? ' got' : '') + '" title="' + h(fmt(m.at) + ' lb: ' + m.like) + '"><i class="fa-solid ' + (m.got ? 'fa-medal' : 'fa-lock') + '"></i>' + short(m.at) + '</span>'; }).join('') + '</div>' +
      (next ? '<div class="sic-mile-bar"><i style="width:' + Math.min(100, Math.round(L.volume / next.at * 100)) + '%"></i></div><p class="text-[10px] muted text-center">' + fmt(next.at - L.volume) + ' lb to ' + short(next.at) + ' (' + h(next.like) + ').</p>' : '<p class="text-[10px] muted text-center">Every badge earned. Corey owes you a new one.</p>'), ' data-ins="life"');
    out += card('Data check', 'fa-stethoscope', '<p class="text-[11px] muted">Looks through every workout for numbers that can\'t be right: a typo of a weight, hundreds of reps, a date in the future, a workout saved twice.</p><button type="button" class="w-full py-2 themed-input border rounded-lg text-[11px] font-black themed-accent-text" data-inscheck><i class="fa-solid fa-magnifying-glass"></i> Check my data</button><div data-insres>' + (lastCheck ? checkHtml(lastCheck) : '') + '</div>', ' data-ins="check"');
    box.innerHTML = out;
  }
  function checkHtml(list) {
    if (!list.length) return '<p class="text-xs font-bold text-center py-1">All clear. Nothing odd in ' + hist().length + ' workouts.</p>';
    return '<p class="text-xs font-bold">' + list.length + ' thing' + (list.length === 1 ? '' : 's') + ' to look at:</p><div class="space-y-1.5">' + list.slice(0, 40).map(function (x) {
      return '<div class="flex items-center gap-2 themed-input border rounded-lg p-2"><i class="fa-solid ' + (x.sev > 1 ? 'fa-circle-exclamation text-red-400' : 'fa-triangle-exclamation text-amber-400') + '"></i><div class="flex-1 min-w-0 text-[11px]"><b class="block truncate">' + h(x.where) + '</b>' + h(x.what) + '</div><button type="button" class="text-[11px] font-black themed-accent-text" data-insfix="' + h(x.id) + '">Fix</button></div>';
    }).join('') + '</div>' + (list.length > 40 ? '<p class="text-[10px] muted">…and ' + (list.length - 40) + ' more.</p>' : '');
  }

  // ------------------------------------------------------------------ the History switch
  var BOX = null;
  function seg() {
    var s = $('hv-sessions'), r = $('hv-records'); if (!s || !r) return null;
    var b = $('hv-insights');
    if (!b) { b = document.createElement('button'); b.id = 'hv-insights'; b.className = 'seg'; b.innerHTML = '<i class="fa-solid fa-chart-line"></i> Insights'; b.setAttribute('onclick', "setHistoryView('insights')"); r.parentNode.appendChild(b); r.parentNode.classList.remove('grid-cols-2'); r.parentNode.classList.add('grid-cols-3'); }
    return b;
  }
  function box() {
    if (BOX && document.body.contains(BOX)) return BOX;
    var c = $('historyLogsContainer'); if (!c) return null;
    BOX = document.createElement('div'); BOX.id = 'sicInsights'; BOX.className = 'space-y-3 hidden'; c.parentNode.insertBefore(BOX, c.nextSibling);
    BOX.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-who')) { SIC.cfg.set('insWho', b.getAttribute('data-who')); render(BOX); }
      else if (b.hasAttribute('data-cmp')) { SIC.cfg.set('insCmp', b.getAttribute('data-cmp')); render(BOX); }
      else if (b.hasAttribute('data-inscheck')) { lastCheck = check(); BOX.querySelector('[data-insres]').innerHTML = checkHtml(lastCheck); }
      else if (b.hasAttribute('data-insfix')) { if (SIC.editWorkout) SIC.editWorkout(b.getAttribute('data-insfix')); }
    });
    return BOX;
  }
  var _shv = window.setHistoryView;
  window.setHistoryView = function (v) { if (v === 'insights') { appState.historyView = 'insights'; renderHistoryTab(); return; } return _shv.apply(this, arguments); };
  var _rht = window.renderHistoryTab;
  window.renderHistoryTab = function () {
    var b = seg(), bx = box(), ins = appState.historyView === 'insights';
    if (b) b.classList.toggle('active', ins);
    if (!ins) { if (bx) bx.classList.add('hidden'); var c0 = $('historyLogsContainer'); if (c0) c0.classList.remove('hidden'); return _rht.apply(this, arguments); }
    $('hv-sessions').classList.remove('active'); $('hv-records').classList.remove('active');
    $('historyStats').classList.add('hidden'); $('historyLogsContainer').classList.add('hidden');
    if (bx) { bx.classList.remove('hidden'); try { render(bx); } catch (e) { SIC.err(e, 'insights'); bx.innerHTML = '<p class="text-xs muted">Insights could not be drawn.</p>'; } }
  };
  SIC.on('saved', function () { if (BOX && !BOX.classList.contains('hidden') && SIC.tab && SIC.tab() === 'history') { lastCheck = null; try { render(BOX); } catch (e) {} } });
  function open(sec) {
    switchTab('history'); setHistoryView('insights');
    if (sec) setTimeout(function () { var el = BOX && BOX.querySelector('[data-ins="' + sec + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 80);
  }

  // ------------------------------------------------------------------ milestones when a workout is finished
  SIC.on('workout:finished', function (rec) {
    try {
      var add = 0; (rec.exercises || []).forEach(function (e) { if ((e.partner || 'batman') !== 'batman' || e.muscle === 'CARDIO') return; (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup') add += n(s.weight) * n(s.reps); }); });
      if (add <= 0) return;
      var now = lifetime('batman').volume, before = now - add, crossed = MILES.filter(function (m) { return before < m && now >= m; }).pop();
      if (!crossed) return;
      setTimeout(function () { celebrate(crossed); }, 1800);
    } catch (e) { SIC.err(e, 'milestone'); }
  });
  function celebrate(m) {
    var id = 'sicMilestone';
    SIC.modal(id, 'Milestone', '<div class="text-center space-y-2 sic-mile-pop"><div class="sic-mile-burst"><i class="fa-solid fa-medal"></i></div><div class="text-2xl font-black">' + fmt(m) + ' lb</div><p class="text-sm">lifted in total. That\'s ' + h(like(m)) + '.</p><p class="text-xs muted">' + h(pick((SIC.style && SIC.style.bank && SIC.style.bank('milestone')) || ['I ran the numbers twice. They hold.', 'Somewhere a forklift feels threatened.', 'Filed under: things I will bring up later.'])) + '</p><button type="button" class="w-full py-2.5 rounded-xl text-xs font-black themed-accent-bg" data-mileok>Nice</button></div>', { icon: 'fa-medal', z: 160 });
    SIC.openModal(id);
    var b = $(id).querySelector('[data-mileok]'); if (b) b.onclick = function () { SIC.closeModal(id); };
    SIC.haptic && SIC.haptic('milestone');
    if (SIC.quip) SIC.quip(short(m) + ' pounds, lifetime. I\'m not crying, that\'s coolant.');
  }

  // ------------------------------------------------------------------ the Monday report: a notification, and Sics brings it up once a week
  var NID = 7700;
  function nextMonday(time) {
    var hm = /^(\d{1,2}):(\d{2})$/.exec(time || '08:00') || [0, 8, 0], d = new Date(monday(Date.now()) + 7 * DAY); d.setHours(+hm[1], +hm[2], 0, 0);
    var thisWeek = new Date(monday(Date.now())); thisWeek.setHours(+hm[1], +hm[2], 0, 0);
    return thisWeek.getTime() > Date.now() + 20000 ? thisWeek.getTime() : d.getTime();
  }
  function syncNote() {
    if (!SIC.notify || !SIC.notify.call) return;
    SIC.notify.call('notifcancel', String(NID));
    if (!SIC.cfg.get('weekRep') || !hist().length) return;
    try { if (SIC.notify.allowed && !SIC.notify.allowed()) return; } catch (e) {}
    var at = nextMonday(SIC.cfg.get('weekRepTime')), R = weekReport(at);
    SIC.notify.call('notifset', NID + '\t' + Math.max(1, Math.round((at - Date.now()) / 1000)) + '\t' + 'Your week, from Sics' + '\t' + reportText(R).replace(/\t/g, ' ').slice(0, 300));
  }
  SIC.on('workout:finished', function () { setTimeout(syncNote, 2500); });
  SIC.on('cfg:weekRep', syncNote); SIC.on('cfg:weekRepTime', syncNote);
  SIC.ready(function () {
    setTimeout(syncNote, 4000);
    setTimeout(function () {                                                      // the first time SIC opens in a new week (Monday to Wednesday), Sics says the report is in
      try {
        if (!SIC.cfg.get('weekRep') || !hist().length) return;
        var k = dkey(monday(Date.now())); if (SIC.cfg.get('weekRepSeen') === k) return;
        if ((Date.now() - monday(Date.now())) > 3 * DAY) return;
        var R = weekReport(); if (!R.week.workouts && !R.prev.workouts) return;
        if (!SIC.coach || !SIC.coach.say || SIC.cfg.get('coachOn') === false) return;
        var d = $('sicCoach'); if (!d || d.classList.contains('hidden')) return;
        SIC.cfg.set('weekRepSeen', k);
        SIC.coach.say('Your weekly report is in. ' + R.lines[0], { quiet: true, chips: [['Show me', 'show my weekly report']] });
      } catch (e) { SIC.err(e, 'week report'); }
    }, 9000);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'weekrep', re: /\b(weekly report|week report|my week|last week|how was my week|monday report)\b/, run: function () { var R = weekReport(); return { say: reportText(R), fn: function () { open('week'); } }; } }, 'review');
    add({ id: 'calendar', re: /\b(calendar|consistency|streak|how consistent)\b/, run: function () { var C2 = calendar(26); return { say: C2.curWeeks ? C2.curWeeks + ' week' + (C2.curWeeks === 1 ? '' : 's') + ' in a row with at least one workout. Best run: ' + C2.bestWeeks + '.' : 'No workout this week yet. Best run so far: ' + C2.bestWeeks + ' weeks.', fn: function () { open('cal'); } }; } }, 'review');
    add({ id: 'lifetime', re: /\b(lifetime|all time|in total|total (weight|pounds|lbs)|how much have i lifted|milestones?)\b/, run: function () { var L = lifetime(); return { say: fmt(L.volume) + ' pounds lifted, all time' + (L.like ? '. That\'s ' + L.like : '') + '.', fn: function () { open('life'); } }; } }, 'review');
    add({ id: 'compare', re: /\b(compare|this month|last month|vs last|versus last)\b/, run: function () { var X = compare('month'); return { say: X.says.slice(0, 2).join(' '), fn: function () { SIC.cfg.set('insCmp', 'month'); open('cmp'); } }; } }, 'review');
    add({ id: 'datacheck', re: /\b(check my data|data check|data health|anything wrong with my (data|history|logs)|typos? in my)\b/, run: function () { lastCheck = check(); return { say: lastCheck.length ? lastCheck.length + ' thing' + (lastCheck.length === 1 ? '' : 's') + ' look off. They\'re listed under Data check.' : 'All clear. Nothing odd in your history.', fn: function () { open('check'); } }; } }, 'review');
  });

  SIC.settings.group({ id: 'weekrep', page: 'sound', title: 'Weekly report', icon: 'fa-envelope-open-text', rows: [
    { key: 'weekRep', type: 'toggle', label: 'Monday report from Sics', def: true, help: 'Every Monday a notification sums up last week: workouts, sets, records, what you skipped and one focus. It is also in History › Insights.' },
    { key: 'weekRepTime', type: 'select', label: 'Report time', def: '08:00', options: [['06:00', '6:00 AM'], ['07:00', '7:00 AM'], ['08:00', '8:00 AM'], ['09:00', '9:00 AM'], ['12:00', 'Noon'], ['18:00', '6:00 PM']] }
  ] });

  SIC.insight = { addCard: function (f) { EXTRA.push(f); }, monday: monday, stats: stats, range: range, compare: compare, verdicts: verdicts, calendar: calendar, lifetime: lifetime, milestones: milestones, like: like, weekReport: weekReport, reportText: reportText, check: check, open: open, celebrate: celebrate, syncNote: syncNote, MILES: MILES };
})();
