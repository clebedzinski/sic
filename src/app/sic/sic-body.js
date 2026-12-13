/* ============================================================================================
   SIC Body log (v0.9.0)  -  the "Body" view of the Food tab, and SIC.bodylog (the store, web/sic-bodystore.js)
     Summary       latest weight, change over 7 / 30 days, the trend per week, body fat and lean mass
     Log           weight, body fat, and (folded away) muscle, waist, sleep, steps, resting pulse, a note - for any day
     Check-in      "is my eating doing its job?" from the weigh-ins (SICNUTRI.checkin) with a one-tap calorie nudge
     Chart         weigh-ins and a smooth 7-day line, 30 days / 90 days / a year / everything
     History       every entry, tap to change or delete
   Everything is stored in kg / cm; this screen shows pounds and inches (or kg and cm) by the Units setting.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h, BD = window.SICBODY, N = window.SICNUTRI, F = SIC.food;
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function storage() {
    try { var t = window.localStorage; t.getItem(BD.KEY); return t; } catch (e) {}
    var m = {};
    return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } };
  }
  var store = BD.create(storage(), N);
  function imperial() { return SIC.cfg.get('foodUnits') !== 'metric'; }

  // the public store: every change tells the rest of the app
  SIC.bodylog = {
    store: store, get: store.get, all: store.all, count: store.count, series: store.series, latest: store.latest, latestKg: store.latestKg, weights: store.weights, change: store.change, checkin: store.checkin, movingAvg: store.movingAvg,
    set: function (d, p) { var r = store.set(d, p); SIC.emit('body:changed'); return r; },
    remove: function (d) { var r = store.remove(d); SIC.emit('body:changed'); return r; },
    importList: function (l, m) { var r = store.importList(l, m); SIC.emit('body:changed'); return r; },
    wipe: function () { store.wipe(); SIC.emit('body:changed'); },
    add: function (o) {                                                                          // add({ kg, bf, ... d? }) for today (or d)
      var p = {}, d = o && o.d && BD.valid(o.d) ? o.d : BD.today();
      BD.FIELDS.concat(['n']).forEach(function (k) { if (o && o[k] != null && o[k] !== '') p[k] = o[k]; });
      var r = store.set(d, p); SIC.emit('body:changed'); return r;
    }
  };

  var ui = { d: BD.today(), range: 90, more: false, all: false };

  // ------------------------------------------------------------------ units
  function wOut(kg) { return imperial() ? N.kgToLb(kg) : kg; }
  function wIn(v) { return imperial() ? N.lbToKg(v) : v; }
  function lOut(cm) { return imperial() ? N.cmToIn(cm) : cm; }
  function lIn(v) { return imperial() ? N.inToCm(v) : v; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function fmt1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function wU() { return imperial() ? 'lb' : 'kg'; }
  function lU() { return imperial() ? 'in' : 'cm'; }
  function signed(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + fmt1(Math.abs(v)); }
  function parts(d) { var p = d.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]); return { wd: WD[dt.getDay()], mon: MON[dt.getMonth()], day: dt.getDate(), yr: dt.getFullYear() }; }
  function dateText(d, short) {
    var p = parts(d), diff = BD.dayNum(d) - BD.dayNum(BD.today()), yr = p.yr !== new Date().getFullYear();
    if (!short && diff === 0) return 'Today';
    if (!short && diff === -1) return 'Yesterday';
    return p.wd + ', ' + p.mon + ' ' + p.day + (yr ? ', ' + p.yr : '');
  }
  function ago(d) {
    var n = BD.dayNum(BD.today()) - BD.dayNum(d);
    return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 14 ? n + ' days ago' : n < 70 ? Math.round(n / 7) + ' weeks ago' : Math.round(n / 30) + ' months ago';
  }

  // ------------------------------------------------------------------ the screen
  var LAB = { kg: 'Weight', bf: 'Body fat %', mu: 'Muscle mass', wa: 'Waist', sl: 'Sleep (hours)', st: 'Steps', hr: 'Resting pulse (bpm)' };
  function inp(k, label, val, extra) {
    return '<label class="sic-ffld"><span>' + label + '</span><input type="number" step="any" min="0" inputmode="decimal" data-b="' + k + '" value="' + h(val) + '" class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"' + (extra || '') + '></label>';
  }
  function summaryHtml() {
    var last = store.latest('kg'), bf = store.latest('bf'), c7 = store.change('kg', 7), c30 = store.change('kg', 30), tr = N.trend(store.weights()), o, chips = [];
    if (!last) return '<section class="sic-fcard sic-fcal"><h3>Weight</h3><div class="sic-fcta" style="margin-top:0"><span>No weigh-ins yet. Log your weight a few times a week: SIC watches the trend, never a single day.</span></div></section>';
    if (c7) chips.push(signed(wOut(c7.delta)) + ' ' + wU() + ' in a week');
    if (c30) chips.push(signed(wOut(c30.delta)) + ' ' + wU() + ' in a month');
    if (tr.ok) chips.push('trend ' + signed(wOut(tr.kgWeek)) + ' ' + wU() + ' a week');
    o = '<section class="sic-fcard sic-fcal"><h3>Weight</h3><div class="sic-bbig"><b>' + fmt1(wOut(last.v)) + '</b><span>' + wU() + '</span><small>' + h(ago(last.d)) + '</small></div>';
    if (chips.length) o += '<div class="sic-bchips">' + chips.map(function (c) { return '<span>' + h(c) + '</span>'; }).join('') + '</div>';
    if (bf) o += '<p class="sic-fhint" style="margin:8px 0 0">Body fat ' + fmt1(bf.v) + '%' + (last ? ' · lean mass about ' + fmt1(wOut(last.v * (1 - bf.v / 100))) + ' ' + wU() : '') + ' <span style="opacity:.8">(' + h(ago(bf.d)) + ')</span></p>';
    return o + '</section>';
  }
  function formHtml() {
    var e = store.get(ui.d) || {}, p = parts(ui.d), has = !!store.get(ui.d), more = ui.more || e.mu != null || e.wa != null || e.sl != null || e.st != null || e.hr != null || !!e.n;
    return '<section class="sic-fcard" data-bform><h3 class="sic-fh3">' + (has ? 'Change this entry' : 'Log a weigh-in') + '</h3>' +
      '<div class="sic-fdate" style="margin-bottom:10px"><button type="button" class="nv" data-b-prev aria-label="Previous day"><i class="fa-solid fa-chevron-left"></i></button><button type="button" class="mid" data-b-pick aria-label="Pick a date"><b>' + h(dateText(ui.d)) + '</b><span>' + p.mon + ' ' + p.day + ', ' + p.yr + '</span></button><button type="button" class="nv" data-b-next aria-label="Next day"><i class="fa-solid fa-chevron-right"></i></button></div>' +
      '<div class="sic-fgrid">' + inp('kg', 'Weight (' + wU() + ')', e.kg != null ? fmt1(wOut(e.kg)) : '', ' placeholder="' + (store.latest('kg') ? fmt1(wOut(store.latest('kg').v)) : '') + '"') + inp('bf', 'Body fat % (optional)', e.bf != null ? e.bf : '') + '</div>' +
      '<button type="button" class="sic-bmore" data-b-more aria-expanded="' + more + '"><i class="fa-solid fa-chevron-' + (more ? 'up' : 'down') + '"></i> More: muscle, waist, sleep, steps, a note</button>' +
      '<div data-b-extra' + (more ? '' : ' hidden') + '><div class="sic-fgrid">' + inp('mu', 'Muscle mass (' + wU() + ')', e.mu != null ? fmt1(wOut(e.mu)) : '') + inp('wa', 'Waist (' + lU() + ')', e.wa != null ? fmt1(lOut(e.wa)) : '') +
      inp('sl', 'Sleep (hours)', e.sl != null ? e.sl : '') + inp('hr', 'Resting pulse (bpm)', e.hr != null ? e.hr : '') + '</div>' + inp('st', 'Steps', e.st != null ? e.st : '') +
      '<label class="sic-ffld"><span>Note</span><input type="text" data-b="n" maxlength="200" value="' + h(e.n || '') + '" placeholder="Slept badly, after a big dinner..." class="themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label></div>' +
      '<div class="flex gap-2 mt-1">' + (has ? '<button type="button" class="sic-fbtn dng" data-b-del style="flex:0 0 auto"><i class="fa-solid fa-trash"></i></button>' : '') + '<button type="button" class="sic-fbtn pri flex-1" data-b-save>' + (has ? 'Save changes' : 'Save') + '</button></div></section>';
  }
  function checkinHtml() {
    var T = SIC.targets, t = T && T.current(), goal = T ? T.goal() : 'maintain', res = store.checkin(goal), S = SIC.diary, at = S.cfg.get().checkAt, snoozed = at && BD.dayNum(BD.today()) - BD.dayNum(at) < 7, o, label;
    if (!store.latest('kg')) return '';
    // when you are holding your weight, "slow" and "fast" mean drifting up or down, so say that
    label = (goal === 'maintain' ? { on: 'On track', slow: 'Drifting up', fast: 'Drifting down', unknown: 'Not enough data yet' } : { on: 'On track', slow: 'A little slow', fast: 'A little fast', unknown: 'Not enough data yet' })[res.status] || '';
    o = '<section class="sic-fcard" data-bcheck><h3 class="sic-fh3">Weekly check-in <span class="sic-bbadge ' + res.status + '">' + h(label) + '</span></h3><p class="sic-bp">' + h(res.text) + '</p>';
    if (res.status !== 'unknown') {
      if (!t) o += '<p class="sic-fhint">Set your daily targets and SIC can adjust them for you here.</p><button type="button" class="sic-fbtn" data-b-targets>Set targets</button>';
      else if (res.kcal && snoozed) o += '<p class="sic-fhint">You changed your targets on ' + h(dateText(at, true)) + '. Give a change one to two weeks before the next one.</p>';
      else if (res.kcal) o += '<div class="flex gap-2"><button type="button" class="sic-fbtn pri flex-1" data-b-apply="' + res.kcal + '">Change my calories by ' + signed(res.kcal).replace(/\.0$/, '') + ' a day</button><button type="button" class="sic-fbtn" data-b-skip>Not now</button></div>';
    }
    return o + '</section>';
  }
  function niceRange(lo, hi) {
    var span = Math.max(hi - lo, 1), step = span <= 4 ? 1 : span <= 10 ? 2 : span <= 25 ? 5 : 10;
    return { lo: Math.floor((lo - span * 0.08) / step) * step, hi: Math.ceil((hi + span * 0.08) / step) * step, step: step };
  }
  function chartHtml() {
    var all = store.series('kg'), from = ui.range ? addDays(BD.today(), -ui.range) : '', s = all.filter(function (p) { return !from || p.d >= from; }), o;
    o = '<section class="sic-fcard"><h3 class="sic-fh3">Weight over time</h3><div class="sic-fslots">' + [[30, '30 days'], [90, '90 days'], [365, '1 year'], [0, 'All']].map(function (r) { return '<button type="button" class="sic-fchip' + (ui.range === r[0] ? ' on' : '') + '" data-b-range="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div>';
    if (s.length < 2) return o + '<p class="sic-fhint" style="margin:6px 0 0">' + (all.length < 2 ? 'Log at least two weigh-ins to see a chart.' : 'Fewer than two weigh-ins in this time. Try a longer range.') + '</p></section>';
    return o + svg(s) + '</section>';
  }
  function addDays(d, n) { var p = d.split('-'), t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0'); }
  function svg(s) {
    var W = 320, H = 156, L = 36, R = 8, T = 10, Bt = 22, vals = s.map(function (p) { return wOut(p.v); }), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), nr = niceRange(lo, hi), x0 = BD.dayNum(s[0].d), x1 = BD.dayNum(s[s.length - 1].d),
      xs = function (d) { return L + (x1 === x0 ? 0 : (BD.dayNum(d) - x0) / (x1 - x0)) * (W - L - R); }, ys = function (v) { return T + (1 - (v - nr.lo) / (nr.hi - nr.lo)) * (H - T - Bt); }, ma = store.movingAvg(s, 7), g = '', raw, line, dots = '', y, i;
    for (y = nr.lo; y <= nr.hi + 1e-9; y += nr.step) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + ys(y).toFixed(1) + '" y2="' + ys(y).toFixed(1) + '" stroke="currentColor" stroke-opacity=".16"/><text x="' + (L - 5) + '" y="' + (ys(y) + 3).toFixed(1) + '" text-anchor="end" font-size="9" fill="currentColor" fill-opacity=".8">' + Math.round(y) + '</text>';
    raw = s.map(function (p) { return xs(p.d).toFixed(1) + ',' + ys(wOut(p.v)).toFixed(1); }).join(' ');
    line = ma.map(function (p) { return xs(p.d).toFixed(1) + ',' + ys(wOut(p.v)).toFixed(1); }).join(' ');
    if (s.length <= 90) for (i = 0; i < s.length; i++) dots += '<circle cx="' + xs(s[i].d).toFixed(1) + '" cy="' + ys(wOut(s[i].v)).toFixed(1) + '" r="2.4" fill="var(--brand-accent)" fill-opacity=".55"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Weight from ' + h(dateText(s[0].d, true)) + ' to ' + h(dateText(s[s.length - 1].d, true)) + ', ' + fmt1(wOut(s[0].v)) + ' to ' + fmt1(wOut(s[s.length - 1].v)) + ' ' + wU() + '" style="display:block;color:var(--brand-text)">' + g +
      '<polyline points="' + raw + '" fill="none" stroke="var(--brand-accent)" stroke-opacity=".35" stroke-width="1"/>' + dots + '<polyline points="' + line + '" fill="none" stroke="var(--brand-accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<text x="' + L + '" y="' + (H - 6) + '" font-size="9" fill="currentColor" fill-opacity=".8">' + h(parts(s[0].d).mon + ' ' + parts(s[0].d).day) + '</text><text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end" font-size="9" fill="currentColor" fill-opacity=".8">' + h(parts(s[s.length - 1].d).mon + ' ' + parts(s[s.length - 1].d).day) + '</text></svg>' +
      '<p class="sic-fhint" style="margin:4px 0 0">The bold line is a 7-day average, so one salty dinner does not move it.</p>';
  }
  function historyHtml() {
    var all = store.all().slice().reverse(), list = ui.all ? all : all.slice(0, 12);
    if (!all.length) return '';
    return '<section class="sic-fcard"><h3 class="sic-fh3">History</h3>' + list.map(function (e) {
      var sub = [];
      if (e.bf != null) sub.push('Body fat ' + fmt1(e.bf) + '%');
      if (e.mu != null) sub.push('Muscle ' + fmt1(wOut(e.mu)) + ' ' + wU());
      if (e.wa != null) sub.push('Waist ' + fmt1(lOut(e.wa)) + ' ' + lU());
      if (e.sl != null) sub.push('Sleep ' + e.sl + ' h');
      if (e.st != null) sub.push(Math.round(e.st).toLocaleString('en-US') + ' steps');
      if (e.hr != null) sub.push('Pulse ' + e.hr);
      if (e.n) sub.push('“' + e.n + '”');
      return '<button type="button" class="sic-fent" data-b-edit="' + e.d + '"><span class="tx"><span class="nm">' + h(dateText(e.d, true)) + '</span><span class="sb">' + h(sub.join(' · ') || ' ') + '</span></span><span class="kc">' + (e.kg != null ? fmt1(wOut(e.kg)) + ' <small style="font-weight:700;opacity:.8">' + wU() + '</small>' : '') + '</span></button>';
    }).join('') + (all.length > 12 && !ui.all ? '<button type="button" class="sic-lmore" data-b-all>Show all ' + all.length + ' entries</button>' : '') + '</section>';
  }
  function html() { return summaryHtml() + formHtml() + checkinHtml() + chartHtml() + historyHtml(); }

  // ------------------------------------------------------------------ events
  function pickDay(cb) {
    var i = document.createElement('input'); i.type = 'date'; i.value = ui.d;
    i.addEventListener('change', function () { if (BD.valid(i.value)) cb(i.value); });
    if (SIC.ui && SIC.ui.pickDate) SIC.ui.pickDate(i);
  }
  function save(root) {
    var patch = {}, bad = '', any = false;
    if (SIC.commitPad) SIC.commitPad();
    root.querySelectorAll('[data-b]').forEach(function (el) {
      var k = el.getAttribute('data-b'), raw = el.value.trim(), v, m;
      if (k === 'n') { patch.n = raw; if (raw) any = true; return; }
      if (raw === '') { patch[k] = null; return; }
      v = parseFloat(raw);
      m = k === 'kg' || k === 'mu' ? wIn(v) : k === 'wa' ? lIn(v) : v;
      if (!isFinite(v) || BD.field(k, m) == null) { if (!bad) bad = LAB[k] || k; return; }
      patch[k] = m; any = true;
    });
    if (bad) { SIC.toast('Check the ' + bad.toLowerCase() + ' - that number looks off'); return; }
    if (!any && !store.get(ui.d)) { SIC.toast('Type a weight or another number first'); return; }
    SIC.bodylog.set(ui.d, patch);
    SIC.toast(store.get(ui.d) ? 'Saved' : 'Entry removed');
    F.render();
  }
  function wire(root) {
    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-b-prev],[data-b-next],[data-b-pick],[data-b-more],[data-b-save],[data-b-del],[data-b-range],[data-b-edit],[data-b-all],[data-b-apply],[data-b-skip],[data-b-targets]') : null, v, S, kc, nt;
      if (!t) return;
      if (t.hasAttribute('data-b-prev')) { ui.d = addDays(ui.d, -1); F.render(); }
      else if (t.hasAttribute('data-b-next')) { ui.d = addDays(ui.d, 1); F.render(); }
      else if (t.hasAttribute('data-b-pick')) pickDay(function (d) { ui.d = d; F.render(); });
      else if (t.hasAttribute('data-b-more')) { ui.more = !ui.more; var x = root.querySelector('[data-b-extra]'); x.hidden = !ui.more; t.setAttribute('aria-expanded', ui.more); t.firstChild.className = 'fa-solid fa-chevron-' + (ui.more ? 'up' : 'down'); }
      else if (t.hasAttribute('data-b-save')) save(root);
      else if (t.hasAttribute('data-b-del')) {
        var snap = store.get(ui.d), d = ui.d;
        SIC.bodylog.remove(d); F.render();
        SIC.toast('Entry deleted', 'Undo', function () { if (snap) { SIC.bodylog.set(d, snap); F.render(); } });
      }
      else if (t.hasAttribute('data-b-range')) { ui.range = parseInt(t.getAttribute('data-b-range'), 10); F.render(); }
      else if (t.hasAttribute('data-b-edit')) { ui.d = t.getAttribute('data-b-edit'); F.render(); var f = document.querySelector('[data-bform]'); if (f) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
      else if (t.hasAttribute('data-b-all')) { ui.all = true; F.render(); }
      else if (t.hasAttribute('data-b-targets')) { if (SIC.targets) SIC.targets.open(); }
      else if (t.hasAttribute('data-b-skip')) { SIC.diary.cfg.set({ checkAt: BD.today() }); F.render(); }
      else if (t.hasAttribute('data-b-apply')) {
        kc = parseInt(t.getAttribute('data-b-apply'), 10); nt = SIC.targets && SIC.targets.adjust(kc);
        if (nt) { SIC.diary.cfg.set({ checkAt: BD.today() }); SIC.toast('Calories are now ' + String(nt.kcal).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' a day'); F.render(); }
      }
    });
  }

  F.view({ id: 'body', label: 'Body', icon: 'fa-weight-scale', html: html, wire: wire });
  SIC.on('body:changed', function () { var s = $('tab-food'); if (s && !s.classList.contains('hidden') && document.querySelector('[data-bform]')) F.render(); });
})();
