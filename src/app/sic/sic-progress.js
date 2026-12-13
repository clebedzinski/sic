/* ============================================================================================
   SIC progress series (v0.8.1): the numbers and the picture behind the small line graph under the sets of every exercise card.
   SICPROG.series(history, name, o) -> { name, metric, mode, unit, pts: [ { ts, v, w, r, today } ], n, first, last, change, best } or null (nothing to draw)
   SICPROG.svg(series, o)           -> the line chart as SVG text (no DOM, so it can be tested in Node)
   SICPROG.say(series)              -> one plain sentence for screen readers and the caption ("Estimated 1RM went from 185 to 205 lb over 6 workouts")
   What it plots, one point per finished workout that contained the exercise (warm-ups never count):
     e1rm  the best estimated one-rep max of the workout (the same estimate the Records view uses: weight x (1 + reps / 30))
     top   the heaviest working weight
     vol   the workout's total volume for that exercise (weight x reps, added up)
   An exercise done with no weight at all (pull-ups, push-ups) plots reps instead: the best set (or the total, for volume).
   Pure and dependency free: loads in a browser and in Node.
   ============================================================================================ */
(function (root) {
  'use strict';
  var P = root.SICPROG = root.SICPROG || {};
  var METRICS = [['e1rm', 'Est. 1RM'], ['top', 'Weight'], ['vol', 'Volume']];
  var MAX_POINTS = 12;

  function num(x) { x = parseFloat(x); return isFinite(x) ? x : 0; }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function tsOf(rec) {
    var d;
    if (rec && rec.ts) return +rec.ts || 0;
    d = rec && rec.date ? Date.parse(rec.date) : NaN;
    return isFinite(d) ? d : 0;
  }
  function metricOf(m) { return m === 'top' || m === 'vol' ? m : 'e1rm'; }
  function work(sets) {                                                          // the sets that count: not a warm-up, with something in the reps box
    return (sets || []).filter(function (s) { return s && s.type !== 'Warmup' && num(s.reps) > 0; });
  }
  function est(w, r) { return r >= 2 ? w * (1 + r / 30) : w; }                  // (a single is the weight itself, exactly as on the Records cards)

  // one workout's value, and the set that earned it (for the tooltip)
  function score(sets, metric, weighted) {
    var best = null, v, tot = 0, tr = 0, i, s, w, r;
    for (i = 0; i < sets.length; i++) {
      s = sets[i]; w = num(s.weight); r = num(s.reps);
      v = !weighted ? r : metric === 'top' ? w : est(w, r);
      if (!best || v > best.v || (v === best.v && r > best.r)) best = { v: v, w: w, r: r };
      tot += w * r; tr += r;
    }
    if (metric === 'vol') return { v: weighted ? tot : tr, w: 0, r: tr };
    return best;
  }

  P.metrics = METRICS.map(function (m) { return m.slice(); });
  P.metric = metricOf;

  P.series = function (history, name, o) {
    o = o || {};
    var key = norm(name), pk = o.partner || 'batman', metric = metricOf(o.metric), max = o.max > 1 ? Math.min(o.max, 40) : MAX_POINTS, recs = [], weighted = false, pts, n, first, last, best = 0, i;
    if (!key) return null;
    (history || []).forEach(function (rec, ri) {
      (rec && rec.exercises || []).forEach(function (e) {
        var sets;
        if (!e || norm(e.exercise || e.name) !== key || e.muscle === 'CARDIO') return;
        if ((e.partner || 'batman') !== pk) return;                              // (old records carry no partner: they belong to the first lifter)
        sets = work(e.sets);
        if (sets.length) recs.push({ ts: tsOf(rec), at: ri, sets: sets });
      });
    });
    recs.sort(function (a, b) { return a.ts - b.ts || b.at - a.at; });           // oldest first (the history list itself is newest first)
    recs = recs.slice(-max);
    if (o.today && work(o.today).length) recs.push({ ts: o.now || Date.now(), sets: work(o.today), today: true });
    recs.forEach(function (r) { r.sets.forEach(function (s) { if (num(s.weight) > 0) weighted = true; }); });
    if (recs.length > max) recs = recs.slice(-max);
    pts = recs.map(function (r) { var sc = score(r.sets, metric, weighted); return { ts: r.ts, v: Math.round(sc.v * 10) / 10, w: sc.w, r: sc.r, today: !!r.today }; });
    n = pts.length;
    if (n < 2) return null;                                                      // one point is not a trend yet
    first = pts[0]; last = pts[n - 1];
    for (i = 0; i < n; i++) if (pts[i].v > best) best = pts[i].v;
    return { name: String(name), metric: metric, mode: weighted ? 'weight' : 'reps', unit: weighted ? 'lb' : 'reps', pts: pts, n: n, first: first, last: last, change: Math.round((last.v - first.v) * 10) / 10, best: best };
  };

  // ------------------------------------------------------------------ words
  function fmt(v, s) {
    if (s && s.metric === 'vol' && s.mode === 'weight') return v >= 10000 ? (Math.round(v / 100) / 10) + 'k' : Math.round(v).toLocaleString('en-US');
    return String(Math.round(v));
  }
  P.fmt = fmt;
  // 0.20.0 (#50): a straight-line trend through the last few workouts, and when it says the next best would land
  //   P.trend(series, now) -> { a, b (per day), x0, xn, i0 (first point it uses), perWeek, at (ms, 0 when there is no date to give), flat } or null
  P.trend = function (s, now) {
    var pts, x0, xs, ys, k, mx = 0, my = 0, sxx = 0, sxy = 0, a, b, xn, target, days, at = 0, unit;
    if (!s || s.n < 4) return null;
    pts = s.pts.slice(-8); k = pts.length; x0 = pts[0].ts;
    xs = pts.map(function (p) { return (p.ts - x0) / 864e5; }); ys = pts.map(function (p) { return p.v; });
    xn = xs[k - 1]; if (xn < 7) return null;                                     // a week at least, or it is just noise
    xs.forEach(function (x, i) { mx += x; my += ys[i]; }); mx /= k; my /= k;
    xs.forEach(function (x, i) { sxx += (x - mx) * (x - mx); sxy += (x - mx) * (ys[i] - my); });
    if (sxx <= 0) return null;
    b = sxy / sxx; a = my - b * mx; now = now || Date.now();
    unit = s.mode === 'reps' ? 1 : Math.max(2.5, s.best * 0.005);
    if (b > 1e-6 && now - pts[k - 1].ts < 21 * 864e5) {                         // (no forecast for a lift that hasn't been done in three weeks)
      target = s.best + unit; days = (target - (a + b * xn)) / b;
      if (days < 2) days = 2;
      if (days <= 120) { at = pts[k - 1].ts + days * 864e5; if (at < now + 864e5) at = now + 864e5; }
    }
    return { a: a, b: b, x0: x0, xn: xn, i0: s.n - k, perWeek: Math.round(b * 7 * 10) / 10, at: Math.round(at), flat: b <= 1e-6 };
  };
  P.forecast = function (s, now) {                                               // "New best around Jan 12 at this pace" or ''
    var t = P.trend(s, now); if (!t || !t.at) return '';
    return 'New best around ' + new Date(t.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' at this pace';
  };
  P.label = function (s) { return !s ? '' : s.metric === 'vol' ? (s.mode === 'reps' ? 'Total reps' : 'Volume') : s.mode === 'reps' ? 'Best reps' : s.metric === 'top' ? 'Top weight' : 'Est. 1RM'; };
  P.value = function (s) { return !s ? '' : fmt(s.last.v, s) + ' ' + s.unit; };
  P.delta = function (s) {
    var d;
    if (!s) return '';
    d = Math.round(s.change);
    return d === 0 ? 'no change' : (d > 0 ? '+' : '−') + fmt(Math.abs(s.change), s) + ' ' + s.unit;
  };
  P.say = function (s) {
    var what, d;
    if (!s) return '';
    what = s.metric === 'vol' ? (s.mode === 'reps' ? 'Total reps' : 'Total volume') : s.mode === 'reps' ? 'Best set' : s.metric === 'top' ? 'Top weight' : 'Estimated one-rep max';
    d = Math.round(s.change);
    return what + ' of ' + s.name + (d === 0 ? ' is unchanged at ' + fmt(s.last.v, s) + ' ' + s.unit : ' went from ' + fmt(s.first.v, s) + ' to ' + fmt(s.last.v, s) + ' ' + s.unit) + ' over ' + s.n + ' workouts' + (s.last.today ? ', counting today so far' : '') + '.';
  };

  // ------------------------------------------------------------------ the picture
  function f1(x) { return (Math.round(x * 10) / 10).toString(); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function trendPath(s, o, xs, lo, hi, T, H, B) {                              // the dashed trend line (0.20.0), from the first point it uses to the last
    var t = o.trend === false ? null : P.trend(s, o.now), y = function (v) { return Math.max(T - 4, Math.min(H - B + 4, T + (H - T - B) * (1 - (v - lo) / (hi - lo)))); };
    if (!t) return '';
    return '<path class="sic-pg-trend" d="M' + f1(xs[t.i0]) + ' ' + f1(y(t.a)) + 'L' + f1(xs[xs.length - 1]) + ' ' + f1(y(t.a + t.b * t.xn)) + '"/>';
  }
  P.svg = function (s, o) {
    o = o || {};
    var W = o.w || 300, H = o.h || 64, L = 8, R = 8, T = 9, B = 9, pts, n, lo, hi, pad, xs = [], ys = [], i, d, a, dots = '', y0;
    if (!s || s.n < 2) return '';
    pts = s.pts; n = pts.length;
    lo = Infinity; hi = -Infinity;
    pts.forEach(function (p) { if (p.v < lo) lo = p.v; if (p.v > hi) hi = p.v; });
    if (hi - lo < 1e-9) { lo -= 1; hi += 1; } else { pad = (hi - lo) * 0.14; lo -= pad; hi += pad; }
    for (i = 0; i < n; i++) {
      xs.push(L + (W - L - R) * i / (n - 1));
      ys.push(T + (H - T - B) * (1 - (pts[i].v - lo) / (hi - lo)));
    }
    d = 'M' + xs.map(function (x, k) { return f1(x) + ' ' + f1(ys[k]); }).join('L');
    y0 = H - B + 3;
    a = d + 'L' + f1(xs[n - 1]) + ' ' + f1(y0) + 'L' + f1(xs[0]) + ' ' + f1(y0) + 'Z';
    pts.forEach(function (p, k) {
      var last = k === n - 1;
      dots += '<circle class="sic-pg-dot' + (last ? ' last' : '') + (p.today ? ' today' : '') + '" cx="' + f1(xs[k]) + '" cy="' + f1(ys[k]) + '" r="' + (last ? 3.7 : 2.4) + '"/>';
    });
    return '<svg class="sic-pg-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(P.say(s)) + '">' +
      '<line class="sic-pg-base" x1="' + L + '" y1="' + f1(y0) + '" x2="' + (W - R) + '" y2="' + f1(y0) + '"/>' +
      '<path class="sic-pg-area" d="' + a + '"/>' + trendPath(s, o, xs, lo, hi, T, H, B) + '<path class="sic-pg-line" d="' + d + '"/>' + dots + '</svg>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
