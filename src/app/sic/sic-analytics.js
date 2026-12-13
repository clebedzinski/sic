/* ============================================================================================
   SIC Analytics (v0.6.1): the muscle donut, in detail
   - the original 8-slice, all-time set count is now a donut with up to 25 specific muscles (upper / mid / lower chest, lats, mid-back, traps,
     lower back, front / side / rear delts, hamstrings and glutes apart from the quads, two calf muscles, abs, lower abs, obliques, deep core ...)
     or the 11 muscle groups; colours stay in families so the groups still read at a glance
   - what is measured: sets, volume (weight x reps) or reps; over 7 days, 30 days, 90 days or everything
   - "Helper muscles": a bench press also works the triceps and front delts. Off = only the muscle a set is mainly for (a row is split between lats and
     mid-back); on = helpers get half a set (a quarter for rear delts on rows and pulls, and front delts on flies), exactly like the routine wizard
   - warm-up sets are left out unless you switch them on
   - "Weekly sets per muscle" shows the average per week against the usual 10-20 sets (always counted with helper credit, like the wizard)
   - tap a slice, a row or a bar: a sheet with the share, weekly average, workouts, last trained, the last 8 weeks and the exercises behind the number
   Which muscles an exercise works comes from sic-muscles.js; the data is the workout history, nothing new is stored except these view settings.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, MU = window.SICMU;
  if (!SIC || !MU) return;
  var h = SIC.h, $ = SIC.$, SHEET = 'sicAnSheet';
  var DAY = 864e5, WEEK = 7 * DAY;
  var RANGES = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['all', 'All']];
  var MEASURES = [['sets', 'Sets'], ['volume', 'Volume'], ['reps', 'Reps']];
  var BASE = { CHEST: '#F59E0B', BACK: '#3B82F6', SHOULDERS: '#10B981', BICEPS: '#6366F1', TRICEPS: '#8B5CF6', FOREARMS: '#84CC16', QUADS: '#EC4899', HAMSTRINGS: '#F43F5E', GLUTES: '#D946EF', CALVES: '#F97316', CORE: '#14B8A6', OTHER: '#64748B' };
  var QUIET = { forearms: 1, other: 1, back_x: 1, delt_x: 1, core_x: 1 };   // never listed under "nothing logged for"
  var sel = null, cache = null;

  SIC.cfg.def('anRange', 'all');
  SIC.cfg.def('anMeasure', 'sets');
  SIC.cfg.def('anDetail', 'detail');
  SIC.cfg.def('anHelp', false);
  SIC.cfg.def('anWarm', false);
  SIC.cfg.def('anOpts', false);                                            // the Options box (Groups / Detail, helper muscles, warm-up sets) is folded away until asked for (v0.8.1)
  SIC.cfg.def('anAll', false);                                             // the muscle list shows the biggest few; "Show all" opens the rest
  var TOP_ROWS = 6;
  function opt() {
    var o = { range: String(SIC.cfg.get('anRange')), measure: String(SIC.cfg.get('anMeasure')), detail: SIC.cfg.get('anDetail') === 'group' ? 'group' : 'detail', help: !!SIC.cfg.get('anHelp'), warm: !!SIC.cfg.get('anWarm') };
    if (['7', '30', '90', 'all'].indexOf(o.range) < 0) o.range = 'all';
    if (['sets', 'volume', 'reps'].indexOf(o.measure) < 0) o.measure = 'sets';
    o.partner = appState.duoMode ? (appState.analyticsPartner || 'all') : 'all';
    return o;
  }

  // ------------------------------------------------------------------ colours: one hue per muscle group, lighter / darker for the parts of it
  function hsl(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = 0, hh = 0, d = mx - mn;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60;
    }
    return [hh, s * 100, l * 100];
  }
  var colorOf = (function () {
    var memo = {};
    return function (id) {
      if (memo[id]) return memo[id];
      var g = MU.DGROUP[id], mem = MU.DETAIL.filter(function (d) { return d[2] === g; }).map(function (d) { return d[0]; }), i = mem.indexOf(id), n = mem.length, c = hsl(BASE[g] || '#64748B');
      var l = Math.max(30, Math.min(75, c[2] + (n > 1 ? (i - (n - 1) / 2) * 9 : 0)));
      return (memo[id] = 'hsl(' + Math.round(c[0]) + ',' + Math.round(c[1]) + '%,' + Math.round(l) + '%)');
    };
  })();
  function colorOfGroup(g) { return BASE[g] || '#64748B'; }

  // ------------------------------------------------------------------ the numbers
  function tsOf(rec) { var t = null; try { t = typeof historyTs === 'function' ? historyTs(rec) : rec.ts; } catch (e) { t = rec && rec.ts; } return t == null ? 0 : t; }
  function num(x) { x = parseFloat(x); return isFinite(x) ? x : 0; }
  // every (workout, exercise, muscle) pair with what it is worth; the view settings only decide which of them are added up
  function contributions(o) {
    var rows = [], first = Infinity, now = Date.now();
    (appState.history || []).forEach(function (rec) {
      var ts = tsOf(rec);
      (rec.exercises || []).forEach(function (e) {
        if (o.partner !== 'all' && (e.partner || 'batman') !== o.partner) return;
        if (e.muscle === 'CARDIO') return;                                          // cardio logs miles and minutes, not muscle work
        var sets = (e.sets || []).filter(function (s) { return o.warm || s.type !== 'Warmup'; }), n = sets.length, vol = 0, reps = 0, res;
        if (!n) return;
        sets.forEach(function (s) { var r = num(s.reps); reps += r; vol += num(s.weight) * r; });
        res = MU.resolve(e.exercise || e.name, e.muscle);
        if (ts && ts < first) first = ts;
        var base = o.measure === 'volume' ? vol : o.measure === 'reps' ? reps : n;
        res.main.concat(res.help).forEach(function (c, i) {
          var main = i < res.main.length;
          rows.push({ ts: ts, rid: rec.id, ex: e.exercise || e.name || res.name || '?', id: c.id, g: c.g, main: main, src: res.src, v: base * c.w, s: n * c.w });
        });
      });
    });
    return { rows: rows, first: first, now: now };
  }
  function crunch(o) {
    var C = contributions(o), now = C.now, since = o.range === 'all' ? 0 : now - parseInt(o.range, 10) * DAY, span = since ? now - Math.max(since, C.first === Infinity ? now : C.first) : (C.first === Infinity ? 0 : now - C.first);
    var R = { o: o, rows: C.rows, now: now, since: since, weeks: Math.max(1, span / WEEK), det: {}, grp: {}, tgt: {}, dir: {}, total: 0, sets: 0, unknown: 0, unknownSets: 0 };
    function val(r) { return (r.main || o.help) ? r.v : 0; }
    R.val = val;
    C.rows.forEach(function (r) {
      if (since && r.ts < since) return;
      var v = val(r);
      if (v) { R.det[r.id] = (R.det[r.id] || 0) + v; R.grp[r.g] = (R.grp[r.g] || 0) + v; R.total += v; }
      R.tgt[r.g] = (R.tgt[r.g] || 0) + r.s;
      if (r.main) { R.dir[r.g] = (R.dir[r.g] || 0) + r.s; R.sets += r.s; if (r.src === 'label') R.unknownSets += r.s; }
    });
    return R;
  }

  // ------------------------------------------------------------------ formatting
  function fmt(v, m) {
    if (m === 'volume') return v >= 100000 ? Math.round(v / 1000) + 'k' : v >= 10000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(v).toLocaleString('en-US');
    if (m === 'reps') return Math.round(v).toLocaleString('en-US');
    return String(Math.round(v * 10) / 10);
  }
  function unit(m, v) { return m === 'volume' ? 'lb' : m === 'reps' ? 'reps' : (Math.round(v * 10) / 10 === 1 ? 'set' : 'sets'); }
  function pct(v, t) { return t > 0 ? (v / t * 100) : 0; }
  function pctText(p) { return p >= 10 ? Math.round(p) + '%' : p >= 0.95 ? (Math.round(p * 10) / 10) + '%' : p > 0 ? '<1%' : '0%'; }
  function ago(ts) {
    var d = Math.floor((Date.now() - ts) / DAY);
    if (!ts) return 'never';
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? d + ' days ago' : d < 60 ? Math.round(d / 7) + ' weeks ago' : Math.round(d / 30) + ' months ago';
  }

  // ------------------------------------------------------------------ the donut
  function pt(r, a) { return (120 + r * Math.cos(a)).toFixed(2) + ',' + (120 + r * Math.sin(a)).toFixed(2); }
  function arc(r0, r1, a0, a1) {
    if (a1 - a0 >= Math.PI * 2 - 1e-4) {
      return 'M' + (120 + r1) + ',120 A' + r1 + ',' + r1 + ' 0 1 1 ' + (120 - r1) + ',120 A' + r1 + ',' + r1 + ' 0 1 1 ' + (120 + r1) + ',120 Z M' + (120 + r0) + ',120 A' + r0 + ',' + r0 + ' 0 1 0 ' + (120 - r0) + ',120 A' + r0 + ',' + r0 + ' 0 1 0 ' + (120 + r0) + ',120 Z';
    }
    var big = a1 - a0 > Math.PI ? 1 : 0;
    return 'M' + pt(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 ' + big + ' 1 ' + pt(r1, a1) + ' L' + pt(r0, a1) + ' A' + r0 + ',' + r0 + ' 0 ' + big + ' 0 ' + pt(r0, a0) + ' Z';
  }
  function items(R) {                                                      // what the donut and the list show, in the order of the body
    var o = R.o, out = [];
    if (o.detail === 'group') MU.GROUPS.forEach(function (g) { out.push({ k: 'g', id: g, label: MU.GNAME[g], v: R.grp[g] || 0, color: colorOfGroup(g), g: g }); });
    else MU.DETAIL.forEach(function (d) { out.push({ k: 'd', id: d[0], label: d[1], v: R.det[d[0]] || 0, color: colorOf(d[0]), g: d[2] }); });
    return out;
  }
  function selKey(s) { return s ? s.k + ':' + s.id : ''; }
  function donut(R, list) {
    var o = R.o, a = -Math.PI / 2, svg = '', chosen = null, k;
    list.forEach(function (it) { if (selKey(sel) === it.k + ':' + it.id) chosen = it; });
    list.forEach(function (it) {
      if (it.v <= 0) return;
      var sweep = it.v / R.total * Math.PI * 2, a1 = a + sweep, mid = (a + a1) / 2, dx = 0, dy = 0, on = chosen && chosen === it;
      if (on) { dx = Math.cos(mid) * 5; dy = Math.sin(mid) * 5; }
      svg += '<path d="' + arc(66, 112, a, a1) + '" fill="' + it.color + '" fill-rule="evenodd" stroke="var(--brand-card)" stroke-width="1.5" tabindex="0" role="button" data-sel="' + it.k + ':' + it.id + '"' +
        ' aria-label="' + h(it.label + ', ' + fmt(it.v, o.measure) + ' ' + unit(o.measure, it.v) + ', ' + pctText(pct(it.v, R.total))) + '"' +
        (on ? ' transform="translate(' + dx.toFixed(2) + ',' + dy.toFixed(2) + ')"' : '') + (chosen && !on ? ' opacity="0.4"' : '') + '/>';
      a = a1;
    });
    var cx = '';
    if (chosen && chosen.v > 0) {
      cx = '<text x="120" y="102" text-anchor="middle" class="sic-an-c1" fill="currentColor">' + h(chosen.label) + '</text>' +
        '<text x="120" y="130" text-anchor="middle" class="sic-an-c2" fill="currentColor">' + fmt(chosen.v, o.measure) + '</text>' +
        '<text x="120" y="148" text-anchor="middle" class="sic-an-c3" fill="currentColor">' + unit(o.measure, chosen.v) + ' · ' + pctText(pct(chosen.v, R.total)) + '</text>';
    } else {
      cx = '<text x="120" y="124" text-anchor="middle" class="sic-an-c2" fill="currentColor">' + fmt(R.total, o.measure) + '</text>' +
        '<text x="120" y="144" text-anchor="middle" class="sic-an-c3" fill="currentColor">' + (o.help && o.measure === 'sets' ? 'credited sets' : unit(o.measure, R.total)) + '</text>';
    }
    return '<svg class="sic-an-donut" viewBox="0 0 240 240" role="group" aria-label="Muscle distribution donut">' + svg + '<circle cx="120" cy="120" r="60" fill="transparent" data-clear="1"/>' + cx + '</svg>';
  }

  // ------------------------------------------------------------------ the page
  function seg(name, list, cur, cols) {
    return '<div class="grid grid-cols-' + cols + ' gap-1 p-1 rounded-xl themed-input border" role="group" data-grp="' + name + '">' + list.map(function (x) {
      return '<button type="button" class="seg' + (String(cur) === x[0] ? ' active' : '') + '" data-set="' + name + '" data-v="' + x[0] + '" aria-pressed="' + (String(cur) === x[0]) + '">' + h(x[1]) + '</button>';
    }).join('') + '</div>';
  }
  function tog(name, on, label, icon) {
    return '<button type="button" class="chip flex-1' + (on ? ' active' : '') + '" data-tog="' + name + '" aria-pressed="' + on + '"><i class="fa-solid ' + (on ? 'fa-square-check' : 'fa-square') + '"></i> ' + h(label) + '</button>';
  }
  function controls(o) {
    var open = !!SIC.cfg.get('anOpts'), sum = [o.detail === 'group' ? 'Groups' : 'Detail', o.help ? 'helpers on' : '', o.warm ? 'warm-ups on' : ''].filter(Boolean).join(' \u00b7 ');
    return '<div class="space-y-2">' + seg('range', RANGES, o.range, 4) + seg('measure', MEASURES, o.measure, 3) +
      '<button type="button" class="sic-an-opt" data-opts aria-expanded="' + open + '"><span class="font-black"><i class="fa-solid fa-sliders"></i> Options</span><span class="muted flex-1 truncate text-right">' + h(sum) + '</span><i class="fa-solid fa-chevron-' + (open ? 'up' : 'down') + ' text-[10px]"></i></button>' +
      (open ? '<div class="space-y-2 sic-an-optbox">' + seg('detail', [['group', 'Groups'], ['detail', 'Detail']], o.detail, 2) +
        '<div class="flex gap-2">' + tog('help', o.help, 'Helper muscles') + tog('warm', o.warm, 'Warm-up sets') + '</div></div>' : '') + '</div>';
  }
  function legend(R, list) {
    var o = R.o, rows = list.filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }), max = rows.length ? rows[0].v : 1, zero = [], all = !!SIC.cfg.get('anAll'), more = rows.length > TOP_ROWS + 1, shown = more && !all ? rows.slice(0, TOP_ROWS) : rows;
    list.forEach(function (x) { if (x.v <= 0 && !QUIET[x.id] && !(x.k === 'g' && (x.id === 'FOREARMS' || x.id === 'OTHER'))) zero.push(x.label); });
    return '<div class="themed-card rounded-xl p-3 border"><div class="space-y-0.5">' + shown.map(function (x) {
      var on = selKey(sel) === x.k + ':' + x.id;
      return '<button type="button" class="sic-an-row' + (on ? ' sel' : '') + '" data-sel="' + x.k + ':' + x.id + '"><span class="flex items-center gap-2 text-xs"><i class="sic-an-dot" style="background:' + x.color + '"></i>' +
        '<span class="font-bold flex-1 truncate">' + h(x.label) + '</span><span class="font-black">' + fmt(x.v, o.measure) + '</span><span class="muted w-9 text-right">' + pctText(pct(x.v, R.total)) + '</span></span>' +
        '<span class="sic-an-bar mt-1"><i style="width:' + Math.max(1.5, x.v / max * 100).toFixed(1) + '%;background:' + x.color + '"></i></span></button>';
    }).join('') + '</div>' +
      (more ? '<button type="button" class="sic-an-more" data-all aria-expanded="' + all + '">' + (all ? 'Show fewer' : 'Show all ' + rows.length + (o.detail === 'group' ? ' groups' : ' muscles')) + ' <i class="fa-solid fa-chevron-' + (all ? 'up' : 'down') + ' text-[10px]"></i></button>' : '') +
      (zero.length && (all || !more) ? '<p class="text-[11px] muted mt-2 leading-snug"><i class="fa-solid fa-circle-info"></i> Nothing logged for: ' + h(zero.join(', ')) + '.</p>' : '') + '</div>';
  }
  function weekly(R) {
    var rows = MU.TARGETED.map(function (g) { return { g: g, v: (R.tgt[g] || 0) / R.weeks, d: (R.dir[g] || 0) / R.weeks }; }), mx = 0, scale;
    rows.forEach(function (r) { if (r.v > mx) mx = r.v; });
    scale = Math.max(24, Math.ceil(mx) + 2);
    return '<div class="themed-card rounded-xl p-3 border"><h3 class="text-sm font-black">' + (R.o.range === '7' ? 'Sets per muscle this week' : 'Weekly sets per muscle') + '</h3>' +
      '<p class="text-[11px] muted mb-2 leading-snug">' + (R.o.range === '7' ? 'Your last 7 days' : 'Average per week') + '. The shaded band is the 10 to 20 hard sets a week most lifters aim for.</p>' +
      '<div class="space-y-1.5">' + rows.map(function (r) {
        var st = r.v <= 0 ? 'none' : r.v < 10 ? 'low' : r.v <= 20 ? 'ok' : 'high', col = st === 'ok' ? '#10B981' : st === 'low' ? '#F59E0B' : st === 'high' ? '#F43F5E' : 'transparent';
        return '<button type="button" class="sic-an-wk" data-sel="g:' + r.g + '"><span class="text-xs font-bold w-20 shrink-0 text-left truncate">' + h(MU.GNAME[r.g]) + '</span>' +
          '<span class="sic-an-track flex-1"><i class="sic-an-band" style="left:' + (10 / scale * 100).toFixed(2) + '%;width:' + (10 / scale * 100).toFixed(2) + '%"></i><i class="sic-an-fill" style="width:' + Math.min(100, r.v / scale * 100).toFixed(2) + '%;background:' + col + '"></i></span>' +
          '<span class="text-xs font-black w-10 text-right" style="color:' + (st === 'none' ? 'inherit' : col) + '">' + (Math.round(r.v * 10) / 10) + '</span></button>';
      }).join('') + '</div></div>';
  }
  function help(R) {
    return '<details class="themed-card rounded-xl p-3 border text-[11px] leading-relaxed"><summary class="text-xs font-black cursor-pointer">How this is counted</summary><div class="space-y-1.5 mt-2 muted">' +
      '<p>Each logged set counts for the muscle it is mainly for. A row or a deadlift works two muscles about equally, so it is split between them.</p>' +
      '<p><b>Helper muscles:</b> a bench press also works your triceps and front delts. Switch this on and helpers get half a set (a quarter for rear delts on rows and pulls, and front delts on flies). Stabilisers such as grip and abs are never counted.</p>' +
      '<p>Warm-up sets are left out unless you switch them on. Volume is weight times reps. Exercises SIC does not know are matched by their name; if that fails, the muscle group you logged them under is used (shown as "other").</p>' +
      '<p>The weekly bars always include helper credit, so they match the numbers in the routine wizard. A big drop between the donut and the bars just means helpers are switched off above.</p></div></details>';
  }
  function render() {
    var box = $('sicAn'), o, R, list, html;
    if (!box) return;
    try {
      filterRow();
      o = opt(); R = crunch(o); cache = R; list = items(R);
      if (sel && !list.some(function (x) { return x.k + ':' + x.id === selKey(sel) && x.v > 0; })) sel = null;
      html = controls(o);
      if (R.total <= 0) {
        html += '<div class="themed-card rounded-xl p-4 border text-center"><p class="text-xs muted py-4">' + ((appState.history || []).length ? 'Nothing logged in this time range.' : 'Log a workout to see your muscle split.') + '</p></div>';
      } else {
        html += '<div class="themed-card rounded-xl p-3 border">' + donut(R, list) +
          '<p class="text-[11px] muted text-center mt-1">Tap a slice or a row for the details.' + (o.help ? ' Helper muscles count half a set, so the total is higher than the sets you did.' : '') + '</p></div>' + legend(R, list) + weekly(R);
        if (R.unknownSets > 0) html += '<p class="text-[11px] muted px-1"><i class="fa-solid fa-circle-info"></i> ' + (Math.round(R.unknownSets * 10) / 10) + ' set' + (R.unknownSets === 1 ? '' : 's') + ' of exercises SIC does not know are counted under the muscle group you logged them with.</p>';
      }
      html += help(R);
      box.innerHTML = html;
    } catch (e) { SIC.err(e, 'analytics'); }
  }
  function filterRow() {                                                   // the Duo partner chips (same as the original)
    var row = $('analyticsFilter');
    if (!row) return;
    if (appState.duoMode) {
      row.classList.remove('hidden');
      row.innerHTML = [['all', 'Both'], ['batman', partnerName('batman')], ['robin', partnerName('robin')]].map(function (p) {
        return '<button onclick="setAnalyticsPartner(\'' + p[0] + '\')" class="chip flex-1 ' + (appState.analyticsPartner === p[0] ? 'active' : '') + '">' + h(p[1]) + '</button>';
      }).join('');
    } else { row.classList.add('hidden'); appState.analyticsPartner = 'all'; }
  }

  // ------------------------------------------------------------------ the details sheet
  function rowsFor(R, s) { return R.rows.filter(function (r) { return s.k === 'g' ? r.g === s.id : r.id === s.id; }); }
  function bars(R, s, rs) {
    var o = R.o, vals = [], i, mx = 0, band = o.measure === 'sets' && o.help && s.k === 'g' && MU.TARGETED.indexOf(s.id) >= 0, W = 320, H = 110, top = 14, bot = 18, bw = 28, gap = 12, x0 = 4, max, svg = '', k;
    for (i = 7; i >= 0; i--) {
      var lo = R.now - (i + 1) * WEEK, hi = R.now - i * WEEK, t = 0;
      rs.forEach(function (r) { if (r.ts >= lo && r.ts < hi) t += R.val(r); });
      vals.push(t); if (t > mx) mx = t;
    }
    max = Math.max(band ? 24 : 1, mx * 1.1);
    function y(v) { return top + (H - top - bot) * (1 - v / max); }
    if (band) svg += '<rect x="0" y="' + y(20).toFixed(1) + '" width="' + W + '" height="' + (y(10) - y(20)).toFixed(1) + '" fill="rgba(16,185,129,.18)"/><text x="' + (W - 2) + '" y="' + (y(20) - 2).toFixed(1) + '" text-anchor="end" class="sic-an-t" fill="currentColor" opacity=".6">10 to 20 sets</text>';
    vals.forEach(function (v, j) {
      var x = x0 + j * (bw + gap), yy = y(v);
      svg += '<rect x="' + x + '" y="' + (v > 0 ? yy.toFixed(1) : (H - bot - 1)) + '" width="' + bw + '" height="' + (v > 0 ? (H - bot - yy).toFixed(1) : 1) + '" rx="3" fill="' + (s.k === 'g' ? colorOfGroup(s.id) : colorOf(s.id)) + '" opacity="' + (j === 7 ? 1 : 0.8) + '"/>';
      if (v > 0) svg += '<text x="' + (x + bw / 2) + '" y="' + (yy - 3).toFixed(1) + '" text-anchor="middle" class="sic-an-t" fill="currentColor">' + fmt(v, o.measure) + '</text>';
    });
    svg += '<text x="' + x0 + '" y="' + (H - 4) + '" class="sic-an-t" fill="currentColor" opacity=".6">8 weeks ago</text><text x="' + (W - 4) + '" y="' + (H - 4) + '" text-anchor="end" class="sic-an-t" fill="currentColor" opacity=".6">this week</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="w-full" role="img" aria-label="Last 8 weeks">' + svg + '</svg>';
  }
  function sheet(s) {
    var R = cache || crunch(opt()), o = R.o, rs = rowsFor(R, s), inR = rs.filter(function (r) { return !R.since || r.ts >= R.since; }), label, color, total = 0, sessions = {}, last = 0, byEx = {}, parts = {}, html, tgtV = 0, dirV = 0, list;
    label = s.k === 'g' ? MU.GNAME[s.id] : MU.DLABEL[s.id];
    color = s.k === 'g' ? colorOfGroup(s.id) : colorOf(s.id);
    inR.forEach(function (r) {
      var v = R.val(r);
      if (v) {
        total += v; sessions[r.rid] = 1;
        var e = byEx[r.ex] || (byEx[r.ex] = { v: 0, mainV: 0, helpV: 0 }); e.v += v; if (r.main) e.mainV += v; else e.helpV += v;
        if (s.k === 'g') parts[r.id] = (parts[r.id] || 0) + v;
      }
      tgtV += r.s; if (r.main) dirV += r.s;
    });
    rs.forEach(function (r) { if (R.val(r) && r.ts > last) last = r.ts; });
    var share = pct(total, R.total), top = Object.keys(byEx).sort(function (a, b) { return byEx[b].v - byEx[a].v; }).slice(0, 8), tip = '';
    if (s.k === 'g' && MU.TARGETED.indexOf(s.id) >= 0) {
      var wk = tgtV / R.weeks;
      tip = wk <= 0 ? 'Nothing logged for ' + label.toLowerCase() + ' in this time range. Most lifters aim for 10 to 20 hard sets a week.' :
        wk < 10 ? 'About ' + (Math.round(wk * 10) / 10) + ' sets a week (' + (Math.round(dirV / R.weeks * 10) / 10) + ' direct), counted like the wizard does. That is under the usual 10-set minimum; about ' + Math.ceil(10 - wk) + ' more a week would get you there.' :
        wk <= 20 ? 'About ' + (Math.round(wk * 10) / 10) + ' sets a week (' + (Math.round(dirV / R.weeks * 10) / 10) + ' direct): inside the usual 10 to 20 range.' :
        'About ' + (Math.round(wk * 10) / 10) + ' sets a week (' + (Math.round(dirV / R.weeks * 10) / 10) + ' direct): above the usual ceiling of 20. More is not always better; watch your recovery.';
    }
    html = '<div class="flex items-center gap-2 mb-3"><i class="sic-an-dot" style="background:' + color + ';width:14px;height:14px"></i><span class="text-xs muted">' + (s.k === 'g' ? 'Muscle group' : h(MU.GNAME[MU.DGROUP[s.id]]) + ' group') + '</span></div>' +
      '<div class="grid grid-cols-3 gap-2 text-center mb-3">' +
      '<div class="themed-input border rounded-lg p-2"><div class="text-lg font-black leading-tight">' + fmt(total, o.measure) + '</div><div class="text-[10px] muted">' + unit(o.measure, total) + ' · ' + pctText(share) + '</div></div>' +
      '<div class="themed-input border rounded-lg p-2"><div class="text-lg font-black leading-tight">' + fmt(total / R.weeks, o.measure) + '</div><div class="text-[10px] muted">' + (o.measure === 'volume' ? 'lb' : o.measure) + ' a week</div></div>' +
      '<div class="themed-input border rounded-lg p-2"><div class="text-lg font-black leading-tight">' + Object.keys(sessions).length + '</div><div class="text-[10px] muted">workout' + (Object.keys(sessions).length === 1 ? '' : 's') + '</div></div></div>' +
      '<p class="text-xs mb-3"><i class="fa-solid fa-clock muted"></i> Last trained <b>' + ago(last) + '</b></p>' +
      '<h4 class="text-xs font-black mb-1">Last 8 weeks</h4>' + bars(R, s, rs);
    if (s.k === 'g') {
      list = Object.keys(parts).sort(function (a, b) { return parts[b] - parts[a]; });
      if (list.length > 1) html += '<h4 class="text-xs font-black mt-3 mb-1">Made up of</h4><div class="space-y-1.5">' + list.map(function (id) {
        return '<div class="text-xs"><div class="flex items-center gap-2"><i class="sic-an-dot" style="background:' + colorOf(id) + '"></i><span class="font-bold flex-1">' + h(MU.DLABEL[id]) + '</span><span class="font-black">' + fmt(parts[id], o.measure) + '</span><span class="muted w-9 text-right">' + pctText(pct(parts[id], total)) + '</span></div></div>';
      }).join('') + '</div>';
    }
    html += '<h4 class="text-xs font-black mt-3 mb-1">Top exercises</h4>' + (top.length ? '<div class="space-y-1">' + top.map(function (n) {
      var e = byEx[n], role = e.mainV && e.helpV ? 'main + helper' : e.helpV ? 'helper' : 'main';
      return '<div class="flex items-center gap-2 text-xs"><span class="flex-1 truncate font-bold">' + h(n) + '</span>' + (SIC.info && n !== '?' ? SIC.info.btn(n, 'sm') : '') + '<span class="text-[10px] muted">' + role + '</span><span class="font-black w-12 text-right">' + fmt(e.v, o.measure) + '</span><span class="muted w-9 text-right">' + pctText(pct(e.v, total)) + '</span></div>';
    }).join('') + '</div>' : '<p class="text-xs muted">Nothing logged in this time range.</p>');
    if (tip) html += '<p class="text-[11px] leading-snug mt-3 p-2 rounded-lg themed-soft">' + h(tip) + '</p>';
    html += '<p class="text-[10px] muted mt-3">' + h(rangeText(o)) + (o.help ? ' · helper muscles counted' : ' · helper muscles not counted') + (o.warm ? ' · warm-ups counted' : ' · warm-ups not counted') + '</p>';
    SIC.modal(SHEET, label, html, { icon: 'fa-chart-pie' });
    SIC.openModal(SHEET);
  }
  function rangeText(o) { return o.range === 'all' ? 'All time' : 'Last ' + o.range + ' days'; }

  // ------------------------------------------------------------------ events
  function parseSel(v) { var i = String(v).indexOf(':'); return { k: String(v).slice(0, i), id: String(v).slice(i + 1) }; }
  function choose(v) {
    var s = typeof v === 'string' ? parseSel(v) : v;
    sel = s; render(); sheet(s);
  }
  function bind() {
    var box = $('sicAn');
    if (!box || box._bound) return;
    box._bound = true;
    box.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-sel],[data-set],[data-tog],[data-clear],[data-opts],[data-all]') : null;
      if (!t) return;
      if (t.hasAttribute('data-opts')) { SIC.cfg.set('anOpts', !SIC.cfg.get('anOpts')); render(); return; }
      if (t.hasAttribute('data-all')) { SIC.cfg.set('anAll', !SIC.cfg.get('anAll')); render(); return; }
      if (t.hasAttribute('data-clear')) { if (sel) { sel = null; render(); } return; }
      if (t.hasAttribute('data-sel')) { choose(t.getAttribute('data-sel')); return; }
      if (t.hasAttribute('data-set')) {
        var n = t.getAttribute('data-set'), v = t.getAttribute('data-v');
        SIC.cfg.set(n === 'range' ? 'anRange' : n === 'measure' ? 'anMeasure' : 'anDetail', v);
        if (n === 'detail') sel = null;
        render(); return;
      }
      if (t.hasAttribute('data-tog')) { var key = t.getAttribute('data-tog') === 'help' ? 'anHelp' : 'anWarm'; SIC.cfg.set(key, !SIC.cfg.get(key)); render(); }
    });
    box.addEventListener('keydown', function (e) {
      var t = e.target;
      if ((e.key === 'Enter' || e.key === ' ') && t && t.getAttribute && t.getAttribute('data-sel') && t.tagName.toLowerCase() === 'path') { e.preventDefault(); choose(t.getAttribute('data-sel')); }
    });
  }
  function init() {
    var cv = $('muscleChart'), card, box;
    if ($('sicAn')) return;
    card = cv && cv.closest ? cv.closest('.themed-card') : null;
    box = document.createElement('div'); box.id = 'sicAn'; box.className = 'sic-an space-y-3';
    if (card && card.parentNode) card.parentNode.replaceChild(box, card);
    else { var tab = $('tab-analytics'); if (tab) tab.appendChild(box); }
    bind();
  }

  var _orig = window.renderAnalyticsTab;
  window.renderAnalyticsTab = function () { init(); render(); };
  SIC.analytics = { render: render, crunch: crunch, opt: opt, items: items, choose: choose, state: function () { return { sel: sel, R: cache }; }, colorOf: colorOf, fmt: fmt };
  SIC.ready(function () { init(); });
})();
