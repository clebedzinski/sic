/* ============================================================================================
   SIC Navy PRT scorer (v0.10.0): a PRACTICE scorer for the Navy Physical Readiness Test, using the standards printed in Guide 5 (JAN 2016).
   Pure JS (loads in Node for tests); needs sic-prt-data.js (SICPRTDATA, generated from the guide) first.
   It is not an official score: the real test is judged and scored by your command, and the standards can change.

   The test: curl-ups and push-ups (as many as you can in 2 minutes each) and one cardio event (1.5-mile run or walk, 500-yard swim or 450-meter swim).
   Every event gets points from the table for your sex and age group (under or over 5,000 ft): 100, 95, ... 45 for Outstanding High down to Probationary.
   Below Probationary on any event is a fail. The overall score is the category and level that matches the average of the three event scores.

   SICPRT.score(result) -> { events:[{event, value, points, label, pass, ...}], overall:{pass, avg, label, ...}, bracket }
   SICPRT.encode(record) / SICPRT.decode(code): a short code a friend can paste in to compare results (checksummed, nothing is sent anywhere).
   ============================================================================================ */
(function (root) {
  'use strict';
  var D = root.SICPRTDATA;
  if (!D && typeof require !== 'undefined') { try { D = require('./sic-prt-data.js'); } catch (e) { D = null; } }
  if (!D) return;

  var POINTS = D.points;
  var LEVELS = [['Outstanding', 'High'], ['Outstanding', 'Medium'], ['Outstanding', 'Low'], ['Excellent', 'High'], ['Excellent', 'Medium'], ['Excellent', 'Low'],
    ['Good', 'High'], ['Good', 'Medium'], ['Good', 'Low'], ['Satisfactory', 'High'], ['Satisfactory', 'Medium'], ['Probationary', '']];
  // idx = which list in a table entry; more = a bigger number is better
  var EVENTS = {
    curl: { name: 'Curl-ups', short: 'Curl-ups', unit: 'reps', more: true, idx: 2, cardio: false },
    push: { name: 'Push-ups', short: 'Push-ups', unit: 'reps', more: true, idx: 3, cardio: false },
    run: { name: '1.5-mile run or walk', short: '1.5-mile run', unit: 'time', more: false, idx: 4, cardio: true },
    swim500: { name: '500-yard swim', short: '500-yd swim', unit: 'time', more: false, idx: 5, cardio: true },
    swim450: { name: '450-meter swim', short: '450-m swim', unit: 'time', more: false, idx: 6, cardio: true }
  };
  var CARDIO = ['run', 'swim500', 'swim450'];

  function labelOf(i) { var l = LEVELS[i]; return l[1] ? l[0] + ' ' + l[1] : l[0]; }
  function levelInfo(i) { return { index: i, category: LEVELS[i][0], level: LEVELS[i][1], points: POINTS[i], label: labelOf(i) }; }

  // ------------------------------------------------------------------ the table for one person
  function bracketOf(sex, age, alt) {
    var list = (alt === 'high' ? D.high : D.low)[sex === 'F' ? 'F' : 'M'], a = Math.floor(+age), i, lo = list[0][0];
    if (!(a >= 0)) return null;
    if (a < lo) return { entry: list[0], clamped: true };                    // younger than the guide's first group: the 17-19 table, flagged
    for (i = 0; i < list.length; i++) if (a >= list[i][0] && a <= list[i][1]) return { entry: list[i], clamped: false };
    return null;
  }
  function brackets() { return D.low.M.map(function (e) { return { from: e[0], to: e[1] >= 99 ? null : e[1], label: e[1] >= 99 ? e[0] + '+' : e[0] + '-' + e[1] }; }); }

  // ------------------------------------------------------------------ times
  function fmtTime(s) {
    s = Math.round(+s);
    if (!(s >= 0)) return '';
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function parseTime(t) {                                                    // "9:45", "09:45", "9.45" and "9 45" -> seconds; null when it is not a time
    var m = /^\s*(\d{1,2})\s*[:.\s]\s*(\d{1,2})\s*$/.exec(String(t == null ? '' : t));
    if (!m || +m[2] > 59) return null;
    return +m[1] * 60 + +m[2];
  }

  // ------------------------------------------------------------------ one event
  function scoreEvent(event, value, o) {                                     // o = { sex, age, alt }
    var ev = EVENTS[event], b = ev && bracketOf(o.sex, o.age, o.alt), v = +value, list, i, best = -1, nextIdx;
    if (!ev || !b || !(v >= 0) || value === '' || value === null || value === undefined) return null;
    list = b.entry[ev.idx];
    for (i = 0; i < 12; i++) if (ev.more ? v >= list[i] : v <= list[i]) { best = i; break; }
    nextIdx = best < 0 ? 11 : best - 1;                                      // the level to aim for next (a failed event aims for Probationary)
    return {
      event: event, name: ev.name, short: ev.short, unit: ev.unit, value: v, text: ev.unit === 'time' ? fmtTime(v) : String(v),
      index: best, points: best < 0 ? 0 : POINTS[best], category: best < 0 ? 'Failure' : LEVELS[best][0], level: best < 0 ? '' : LEVELS[best][1], label: best < 0 ? 'Below Probationary' : labelOf(best), pass: best >= 0,
      next: nextIdx < 0 ? null : { index: nextIdx, label: labelOf(nextIdx), points: POINTS[nextIdx], target: list[nextIdx], targetText: ev.unit === 'time' ? fmtTime(list[nextIdx]) : String(list[nextIdx]),
        gap: ev.more ? list[nextIdx] - v : v - list[nextIdx], gapText: ev.unit === 'time' ? fmtTime(Math.abs(v - list[nextIdx])) : String(Math.abs(list[nextIdx] - v)) },
      clamped: b.clamped
    };
  }
  function targets(index, o) {                                               // what every event needs for one level: { curl, push, run, swim500, swim450 }
    var b = bracketOf(o.sex, o.age, o.alt), out = {}, k;
    if (!b || !(index >= 0 && index < 12)) return null;
    for (k in EVENTS) out[k] = b.entry[EVENTS[k].idx][index];
    return out;
  }

  // ------------------------------------------------------------------ the whole test
  // result = { sex, age, alt:'low'|'high', curl, push, cardio:'run'|'swim500'|'swim450', time (seconds) }; missing events are simply not scored
  function score(r) {
    var o = { sex: r.sex === 'F' ? 'F' : 'M', age: r.age, alt: r.alt === 'high' ? 'high' : 'low' }, cardio = CARDIO.indexOf(r.cardio) >= 0 ? r.cardio : 'run', events = [], sum = 0, n = 0, pass = true, missing = [], b = bracketOf(o.sex, o.age, o.alt), i, e, avg, idx;
    if (!b) return null;
    [['curl', r.curl], ['push', r.push], [cardio, r.time]].forEach(function (x) {
      e = scoreEvent(x[0], x[1], o);
      if (!e) { missing.push(x[0]); return; }
      events.push(e); n++; sum += e.points; if (!e.pass) pass = false;
    });
    if (n < 3) return { events: events, bracket: { from: b.entry[0], to: b.entry[1], clamped: b.clamped }, overall: { complete: false, pass: null, avg: null, label: '', missing: missing }, options: o };
    if (!pass) return { events: events, bracket: { from: b.entry[0], to: b.entry[1], clamped: b.clamped }, overall: { complete: true, pass: false, avg: null, label: 'Failure', failed: events.filter(function (x) { return !x.pass; }).map(function (x) { return x.event; }), missing: [] }, options: o };
    avg = sum / 3;
    idx = 0; while (idx < 11 && avg < POINTS[idx]) idx++;
    return { events: events, bracket: { from: b.entry[0], to: b.entry[1], clamped: b.clamped }, options: o,
      overall: { complete: true, pass: true, avg: Math.round(avg * 10) / 10, index: idx, points: POINTS[idx], category: LEVELS[idx][0], level: LEVELS[idx][1], label: labelOf(idx), missing: [], next: idx > 0 ? { index: idx - 1, label: labelOf(idx - 1), points: POINTS[idx - 1], more: Math.round((POINTS[idx - 1] - avg) * 10) / 10 } : null } };
  }

  // the easiest next steps: for each event, what it takes to reach the next level; the cheapest (fewest points away) first
  function nextSteps(res) {
    return res.events.filter(function (e) { return e.next; }).map(function (e) {
      return { event: e.event, name: e.short, label: e.next.label, points: e.next.points, gap: e.next.gap, gapText: e.next.gapText, unit: e.unit, text: (e.unit === 'time' ? e.next.gapText + ' faster' : e.next.gap + ' more') + ' for ' + e.next.label };
    }).sort(function (a, b) { return a.points - b.points || 0; });
  }

  // ------------------------------------------------------------------ comparing two results
  function compare(a, b) {                                                   // positive numbers mean `a` did better
    var out = [], ea = {}, eb = {};
    a.events.forEach(function (e) { ea[e.event] = e; }); b.events.forEach(function (e) { eb[e.event] = e; });
    ['curl', 'push'].concat(CARDIO).forEach(function (k) {
      if (!ea[k] || !eb[k]) { if (ea[k] || eb[k]) out.push({ event: k, same: false, a: ea[k] || null, b: eb[k] || null, diff: null }); return; }
      var more = EVENTS[k].more, d = more ? ea[k].value - eb[k].value : eb[k].value - ea[k].value;
      out.push({ event: k, a: ea[k], b: eb[k], diff: d, pointsDiff: ea[k].points - eb[k].points, diffText: EVENTS[k].unit === 'time' ? fmtTime(Math.abs(d)) : String(Math.abs(d)), same: d === 0 });
    });
    return out;
  }

  // ------------------------------------------------------------------ share codes
  // bytes: version, flags (bit0 female, bit1 high altitude, bits2-3 cardio), age, curl (2), push (2), time (2), day number (2, days since 2026-01-01), name (length byte + up to 16 UTF-8 bytes), check (2)
  var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function utf8(s) { var out = [], i, c; s = unescape(encodeURIComponent(s)); for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); out.push(c); } return out; }
  function fromUtf8(a) { var s = '', i; for (i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); try { return decodeURIComponent(escape(s)); } catch (e) { return null; } }
  function check(bytes) { var a = 0x5a, b = 0xa5, i; for (i = 0; i < bytes.length; i++) { a = (a * 31 + bytes[i] + i) & 255; b = (b * 17 + bytes[i] * 3 + a) & 255; } return [a, b]; }
  function dayNumber(d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? Math.max(0, Math.min(65535, Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(2026, 0, 1)) / 86400000))) : 0; }
  function dayText(n) { var d = new Date(Date.UTC(2026, 0, 1) + n * 86400000); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function toB32(bytes) {
    var bits = 0, val = 0, out = '', i;
    for (i = 0; i < bytes.length; i++) { val = (val << 8) | bytes[i]; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } val &= (1 << bits) - 1; }
    if (bits > 0) out += B32[(val << (5 - bits)) & 31];
    return out;
  }
  function fromB32(s) {
    var bits = 0, val = 0, out = [], i, k;
    for (i = 0; i < s.length; i++) { k = B32.indexOf(s[i]); if (k < 0) return null; val = (val << 5) | k; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; val &= (1 << bits) - 1; } }
    return out;
  }
  function encode(r) {
    var name = String(r.name || '').replace(/[\u0000-\u001f]/g, ' ').trim(), nb = utf8(name), cardio = Math.max(0, CARDIO.indexOf(r.cardio)), bytes, c, s, g = [], i;
    while (nb.length > 16) { name = name.slice(0, -1); nb = utf8(name); }
    bytes = [1, (r.sex === 'F' ? 1 : 0) | (r.alt === 'high' ? 2 : 0) | (cardio << 2), Math.max(0, Math.min(120, Math.floor(+r.age) || 0)),
      (Math.min(999, Math.max(0, Math.floor(+r.curl) || 0))) >> 8, Math.min(999, Math.max(0, Math.floor(+r.curl) || 0)) & 255,
      (Math.min(999, Math.max(0, Math.floor(+r.push) || 0))) >> 8, Math.min(999, Math.max(0, Math.floor(+r.push) || 0)) & 255,
      (Math.min(5999, Math.max(0, Math.floor(+r.time) || 0))) >> 8, Math.min(5999, Math.max(0, Math.floor(+r.time) || 0)) & 255,
      dayNumber(r.date) >> 8, dayNumber(r.date) & 255, nb.length].concat(nb);
    c = check(bytes); bytes = bytes.concat(c);
    s = toB32(bytes);
    for (i = 0; i < s.length; i += 5) g.push(s.slice(i, i + 5));
    return 'PRT-' + g.join('-');
  }
  function decode(code) {
    var s = String(code == null ? '' : code).toUpperCase().replace(/\s+/g, '').replace(/^SIC-?/, '').replace(/^PRT-?/, '').replace(/-/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'), bytes, n, c, nm, cardio, curl, push, time;
    if (!s) return null;
    bytes = fromB32(s);
    if (!bytes || bytes.length < 14 || bytes[0] !== 1) return null;
    n = bytes[11];
    if (n > 16 || bytes.length < 12 + n + 2) return null;
    c = check(bytes.slice(0, 12 + n));
    if (bytes[12 + n] !== c[0] || bytes[13 + n] !== c[1]) return null;
    nm = fromUtf8(bytes.slice(12, 12 + n));
    if (nm === null) return null;
    cardio = (bytes[1] >> 2) & 3; if (cardio > 2) return null;
    curl = bytes[3] * 256 + bytes[4]; push = bytes[5] * 256 + bytes[6]; time = bytes[7] * 256 + bytes[8];
    return { v: 1, name: nm, sex: bytes[1] & 1 ? 'F' : 'M', alt: bytes[1] & 2 ? 'high' : 'low', cardio: CARDIO[cardio], age: bytes[2], curl: curl, push: push, time: time, date: dayText(bytes[9] * 256 + bytes[10]) };
  }

  root.SICPRT = {
    DATA: D, LEVELS: LEVELS, POINTS: POINTS, EVENTS: EVENTS, CARDIO: CARDIO,
    labelOf: labelOf, levelInfo: levelInfo, bracketOf: bracketOf, brackets: brackets, fmtTime: fmtTime, parseTime: parseTime,
    scoreEvent: scoreEvent, targets: targets, score: score, nextSteps: nextSteps, compare: compare, encode: encode, decode: decode
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SICPRT;
})(typeof window !== 'undefined' ? window : globalThis);
