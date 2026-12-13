/* ============================================================================================
   SIC body log store (v0.9.0)  -  no DOM (window.SICBODY.create(storage, nutri))
   One entry per day in localStorage 'sic_body':  { v: 1, e: { 'YYYY-MM-DD': { kg, bf, mu, wa, sl, st, hr, n } } }
     kg weight (kg)   bf body fat (%)   mu muscle mass (kg)   wa waist (cm)   sl sleep (hours)   st steps   hr resting heart rate (bpm)   n a short note
   Everything is kept in metric; the screens convert. Anything outside a sane range is refused (a typo should not wreck a trend line).
   ============================================================================================ */
(function (root) {
  'use strict';
  var KEY = 'sic_body';
  var RANGE = { kg: [20, 400], bf: [2, 70], mu: [10, 200], wa: [30, 250], sl: [0.5, 24], st: [0, 100000], hr: [25, 220] };
  var FIELDS = Object.keys(RANGE);

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today(now) { var d = now || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function valid(d) {                                       // a real calendar day written YYYY-MM-DD (no 2026-02-31)
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d)), t;
    if (!m) return false;
    t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return t.getUTCFullYear() === +m[1] && t.getUTCMonth() === +m[2] - 1 && t.getUTCDate() === +m[3];
  }
  function dayNum(d) { var p = String(d).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // a number in range (rounded sensibly) or null
  function field(k, v) {
    var x = parseFloat(v), r = RANGE[k];
    if (!isFinite(x) || !r || x < r[0] || x > r[1]) return null;
    return k === 'st' || k === 'hr' ? Math.round(x) : k === 'kg' || k === 'mu' ? r2(x) : r1(x);
  }

  function create(storage, nutri) {
    var data = null;
    function load() {
      var o = null;
      try { var s = storage.getItem(KEY); if (s) o = JSON.parse(s); } catch (e) { o = null; }
      if (!o || typeof o !== 'object' || !o.e || typeof o.e !== 'object') o = { v: 1, e: {} };
      return o;
    }
    function D() { if (!data) data = load(); return data; }
    function save() { try { storage.setItem(KEY, JSON.stringify(D())); return true; } catch (e) { return false; } }
    function reload() { data = null; }

    function get(d) { var x = D().e[d]; return x ? JSON.parse(JSON.stringify(x)) : null; }
    function all() { var e = D().e; return Object.keys(e).filter(valid).sort().map(function (d) { var o = JSON.parse(JSON.stringify(e[d])); o.d = d; return o; }); }
    function count() { return Object.keys(D().e).length; }

    // set(d, { kg, bf, ... n }): a field given as null / '' is removed; an out-of-range number is ignored. Returns the entry (null when the day ends up empty).
    function set(d, patch) {
      if (!valid(d)) return null;
      var cur = D().e[d] || {}, out = {}, k, v, any = false;
      FIELDS.forEach(function (f) { if (cur[f] != null) out[f] = cur[f]; });
      if (cur.n) out.n = cur.n;
      for (k in patch || {}) {
        v = patch[k];
        if (k === 'n') { v = v == null ? '' : String(v).trim().slice(0, 200); if (v) out.n = v; else delete out.n; continue; }
        if (RANGE[k]) { if (v === null || v === '') delete out[k]; else { var x = field(k, v); if (x != null) out[k] = x; } }
      }
      FIELDS.forEach(function (f) { if (out[f] != null) any = true; });
      if (out.n) any = true;
      if (any) D().e[d] = out; else delete D().e[d];
      save();
      return any ? get(d) : null;
    }
    function remove(d) { var had = !!D().e[d]; delete D().e[d]; if (had) save(); return had; }

    function series(f, from) {
      var out = [], e = D().e;
      Object.keys(e).filter(valid).sort().forEach(function (d) { if (e[d][f] != null && (!from || d >= from)) out.push({ d: d, v: e[d][f] }); });
      return out;
    }
    function latest(f) { var s = series(f); return s.length ? s[s.length - 1] : null; }
    function latestKg() { var l = latest('kg'); return l ? l.v : 0; }
    function weights() { return series('kg').map(function (x) { return { d: x.d, kg: x.v }; }); }

    // the average of the readings inside the last `win` days, for every reading (a smooth line through a noisy scale)
    function movingAvg(s, win) {
      win = win || 7;
      return s.map(function (p, i) { var n = 0, sum = 0, j; for (j = i; j >= 0 && dayNum(p.d) - dayNum(s[j].d) < win; j--) { sum += s[j].v; n++; } return { d: p.d, v: n ? sum / n : p.v }; });
    }
    // change in a field over the last `days` days: latest reading minus the newest reading that is at least `days` old (null when there is no such reading)
    function change(f, days) {
      var s = series(f), last = s[s.length - 1], i, ref = null;
      if (!last) return null;
      for (i = s.length - 2; i >= 0; i--) if (dayNum(last.d) - dayNum(s[i].d) >= days) { ref = s[i]; break; }
      return ref ? { delta: last.v - ref.v, from: ref.d, to: last.d } : null;
    }
    function checkin(goal) { return nutri ? nutri.checkin(weights(), goal) : { status: 'unknown', kcal: 0, text: '', trend: { ok: false } }; }

    // import: list of { d, kg, bf, ... }. mode 'merge' keeps what you already have for a day and fills the gaps; 'overwrite' lets the imported numbers win.
    function importList(list, mode) {
      var added = 0, updated = 0, skipped = 0;
      (list || []).forEach(function (r) {
        if (!r || !valid(r.d)) { skipped++; return; }
        var cur = D().e[r.d], patch = {}, any = false;
        FIELDS.concat(['n']).forEach(function (f) {
          if (r[f] == null || r[f] === '') return;
          if (f !== 'n' && field(f, r[f]) == null) return;
          if (cur && cur[f] != null && cur[f] !== '' && mode !== 'overwrite') return;
          patch[f] = r[f]; any = true;
        });
        if (!any) { skipped++; return; }
        set(r.d, patch);
        if (cur) updated++; else added++;
      });
      return { added: added, updated: updated, skipped: skipped };
    }
    function wipe() { data = { v: 1, e: {} }; save(); }

    return { get: get, all: all, count: count, set: set, remove: remove, series: series, latest: latest, latestKg: latestKg, weights: weights, movingAvg: movingAvg, change: change, checkin: checkin, importList: importList, wipe: wipe, reload: reload };
  }

  root.SICBODY = { create: create, KEY: KEY, RANGE: RANGE, FIELDS: FIELDS, today: today, valid: valid, dayNum: dayNum, field: field };
})(typeof window !== 'undefined' ? window : globalThis);
