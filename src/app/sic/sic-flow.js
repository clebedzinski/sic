/* ============================================================================================
   SIC workout flow (v0.4.1)
     - set types: Warm-up, Normal, To failure, Drop, Super (Super = one set of a superset)
     - a rest length for every set type, per lifter  (Normal is the lifter's own rest default, exactly as before)
     - supersets: logging a Super set whose partner exercise still has a Super set to do jumps straight to it - NO rest;
       logging that one (the closer) starts the rest, which then uses the Super length
     - SIC.flow.hint(pk): the set a lifter was sent to by a jump (the floating panel follows it)
   Supersets pair two exercises in the order they stand on the day: the 1st and 2nd exercise that has Super sets, the 3rd
   and 4th, ... (an odd one out simply behaves like a normal set).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$;
  var TYPES = ['Warmup', 'Normal', 'Failure', 'Drop', 'Super'];
  var LABEL = { Warmup: 'Warm-up', Normal: 'Normal', Failure: 'To failure', Drop: 'Drop', Super: 'Super' };
  var DEF = { Warmup: 60, Normal: 240, Failure: 300, Drop: 30, Super: 120 };     // starting points - all editable in Settings > Rest timers
  SIC.cfg.def('restBy', { batman: {}, robin: {} });                               // only what the lifter changed (Normal lives in partnerRestTimers[k].duration)
  SIC.cfg.def('flowJump', true);

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function norm(type) { return TYPES.indexOf(type) >= 0 ? type : 'Normal'; }

  // ------------------------------------------------------------------ rest length per set type
  function durationFor(k, type) {
    type = norm(type);
    if (type === 'Normal') return parseInt(partnerRestTimers[k].duration, 10) || DEF.Normal;
    var t = SIC.cfg.get('restBy'), v = t && t[k] ? parseInt(t[k][type], 10) : 0;
    return v > 0 ? v : DEF[type];
  }
  function setDuration(k, type, sec) {
    type = norm(type); sec = clamp(Math.round(Number(sec) || 0), 5, 3600);
    if (type === 'Normal') {
      partnerRestTimers[k].duration = sec; saveRestState(); updateRestUI();
      var m = $('restTimerModal'); if (m && !m.classList.contains('hidden')) renderRestModal();
    } else {
      var t = SIC.clone(SIC.cfg.get('restBy') || {}); t[k] = t[k] || {}; t[k][type] = sec; SIC.cfg.set('restBy', t);
    }
    SIC.emit('rest:cfg', k, type);
    return sec;
  }

  // ------------------------------------------------------------------ the day's exercises and sets
  function dayList() { var r = appState.routines[appState.activeRoutineId]; return (r && r.days[appState.activeDay]) || []; }
  function setsOf(i, list) { var d = appState.currentSession[sessionKeyFor(i)]; return d ? d.sets : blankSetsFor((list || dayList())[i]); }
  function firstUndone(i, pk, onlyType) {
    var sets = setsOf(i), n;
    for (n = 0; n < sets.length; n++) if (!isSetDone(sets[n], pk) && (!onlyType || sets[n].type === onlyType)) return n;
    return -1;
  }
  function superEx() {                                   // exercises that hold at least one Super set, in order
    var list = dayList(), out = [], i;
    for (i = 0; i < list.length; i++) if (setsOf(i, list).some(function (s) { return s.type === 'Super'; })) out.push(i);
    return out;
  }
  function pairOf(ei) {                                  // { role: 'open' | 'close', mate } or null
    var ix = superEx(), p = ix.indexOf(ei);
    if (p < 0) return null;
    if (p % 2 === 0) return p + 1 < ix.length ? { role: 'open', mate: ix[p + 1] } : null;
    return { role: 'close', mate: ix[p - 1] };
  }
  // 0.24.0 (#48): circuits. Exercises on a day that share a letter (entry.circ = 'A') are one loop: logging a set jumps to the next
  // exercise of the loop with no rest; the last one of the round starts the rest (the circuit's own length, else the Super length),
  // then it's back to the first exercise that has sets left. Two exercises = a superset. Warm-up sets don't jump.
  function circuitOf(ei, list) {
    list = list || dayList(); var e = list[ei], c = e && e.circ; if (!c) return null;
    var out = []; list.forEach(function (x, i) { if (x && x.circ === c) out.push(i); });
    return out.length >= 2 ? out : null;
  }
  function circRest(ei, k) { var C = circuitOf(ei), e = C && dayList()[C[0]], v = e ? parseInt(e.circRest, 10) : 0; return v > 0 ? v : durationFor(k, 'Super'); }
  function roleFor(ei, si, pk) {                         // what logging THIS set means
    var sets = setsOf(ei);
    var C = circuitOf(ei);
    if (C && sets[si] && sets[si].type !== 'Warmup') {
      var j = C.indexOf(ei), k2, m2;
      for (k2 = j + 1; k2 < C.length; k2++) { m2 = firstUndone(C[k2], pk); if (m2 >= 0) return { role: 'open', ei: C[k2], si: m2, circ: true }; }
      return { role: 'close', ei: C[0], circ: true, members: C };
    }
    if (!sets[si] || sets[si].type !== 'Super') return null;
    var p = pairOf(ei); if (!p) return null;
    if (p.role === 'open') { var m = firstUndone(p.mate, pk, 'Super'); return m >= 0 ? { role: 'open', ei: p.mate, si: m } : null; }   // the partner has nothing left: this one is the closer
    return { role: 'close', ei: p.mate };
  }
  function group(ei) { var C = circuitOf(ei); if (C) return C; var p = pairOf(ei); return !p ? [ei] : (p.role === 'open' ? [ei, p.mate] : [p.mate, ei]); }
  function startOf(pk, ei) {                             // where a lifter carries on in this exercise (or superset pair)
    var g = group(ei), i, f;
    for (i = 0; i < g.length; i++) { f = firstUndone(g[i], pk); if (f >= 0) return { ei: g[i], si: f }; }
    return null;
  }
  function nextFor(pk, ei) {                             // the next set a lifter has to do once exercise (or pair) ei is behind them: later exercises first, then back to the top
    var n = dayList().length, k, g;
    for (k = 1; k < n; k++) { g = startOf(pk, (ei + k) % n); if (g) return g; }
    return null;
  }
  function exName(i) { var e = dayList()[i]; return e ? e.name : ''; }

  // ------------------------------------------------------------------ "you are here": hints and the jump
  var cur = { batman: null, robin: null }, pending = null, last = null, ctx = null, jumpT = null;
  function hint(pk) {
    var h = cur[pk]; if (!h) return null;
    var sets = h.ei < dayList().length ? setsOf(h.ei) : null;
    if (!sets || !sets[h.si] || isSetDone(sets[h.si], pk)) { cur[pk] = null; return null; }
    return { ei: h.ei, si: h.si };
  }
  function clear(pk) { if (pk) cur[pk] = null; else cur = { batman: null, robin: null }; pending = null; }
  function focusSet(ei, si) {
    var w = $('w_' + ei + '_' + si), row = w && w.closest ? w.closest('tr') : null;
    if (!row) return false;
    var r = row.getBoundingClientRect(), vh = window.innerHeight || 600;
    if ((r.top < 70 || r.bottom > vh - 70) && row.scrollIntoView) { try { row.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { row.scrollIntoView(); } }
    row.classList.remove('sic-flash'); void row.offsetWidth; row.classList.add('sic-flash');
    return true;
  }
  function jump(pk, ei, si, msg) {                       // point a lifter at a set (the screen follows once the dust settles)
    cur[pk] = { ei: ei, si: si };
    pending = { pk: pk, ei: ei, si: si, msg: msg || '' };
    clearTimeout(jumpT); jumpT = setTimeout(settle, 30);
  }
  function settle() {
    var p = pending; pending = null; if (!p) return;
    if (SIC.cfg.get('flowJump') !== false && p.pk === activePartnerKey()) focusSet(p.ei, p.si);
    if (p.msg) SIC.toast(p.msg);
    SIC.emit('flow:jump', p);
  }

  // ------------------------------------------------------------------ the set that was just logged
  var _tsd = window.toggleSetDone;
  window.toggleSetDone = function (ei, si) {
    var pk = activePartnerKey(), data = appState.currentSession[sessionKeyFor(ei)], set = data && data.sets[si];
    var was = set ? isSetDone(set, pk) : true, info = null;
    if (set && !was) { info = roleFor(ei, si, pk); ctx = { pk: pk, type: norm(set.type), role: info ? info.role : null, circ: info && info.circ ? circRest(ei, pk) : 0 }; }
    var r;
    try { r = _tsd.apply(this, arguments); } finally { ctx = null; }
    var logged = !!(set && !was && isSetDone(set, pk));
    last = { logged: logged, pk: pk, ei: ei, si: si, type: set ? norm(set.type) : 'Normal', role: info ? info.role : null };
    if (logged) {
      cur[pk] = null;
      if (info && info.role === 'open') jump(pk, info.ei, info.si, (info.circ ? (circuitOf(ei).length > 2 ? 'Circuit' : 'Superset') : 'Superset') + ' - now ' + exName(info.ei));
      else if (info && info.role === 'close' && info.circ) { var st = null; info.members.some(function (m) { var f = firstUndone(m, pk); if (f >= 0) { st = { ei: m, si: f }; return true; } return false; }); if (st) jump(pk, st.ei, st.si, ''); SIC.emit('circuit:round', { pk: pk, members: info.members, done: !st }); }
      else if (info && info.role === 'close') { var nx = firstUndone(info.ei, pk, 'Super'); if (nx >= 0) jump(pk, info.ei, nx, ''); }
      SIC.emit('flow:logged', last);
    }
    return r;
  };
  // a superset opener: no rest and the metronome keeps going; every other set: the rest length of its type
  var _srt = window.startRestTimer;
  window.startRestTimer = function (k, sec) {
    if (ctx && ctx.pk === k) { if (ctx.role === 'open') return; sec = ctx.circ || durationFor(k, ctx.type); }
    return _srt.call(this, k, sec);
  };
  var _pmr = window.pauseMetronomeForRest;
  window.pauseMetronomeForRest = function () {
    if (ctx && ctx.role === 'open') return;
    return _pmr.apply(this, arguments);
  };
  ['changeActiveDay'].forEach(function (name) {
    var f = window[name]; if (typeof f !== 'function') return;
    window[name] = function () { clear(); return f.apply(this, arguments); };
  });
  SIC.on('workout:finished', function () { clear(); });

  SIC.flow = { TYPES: TYPES, LABEL: LABEL, DEF: DEF, norm: norm, durationFor: durationFor, setDuration: setDuration, pairOf: pairOf, circuitOf: circuitOf, circRest: circRest, roleFor: roleFor, group: group, startOf: startOf, next: nextFor,
    firstUndone: firstUndone, hint: hint, clear: clear, jump: jump, focus: focusSet, last: function () { return last; }, exName: exName };

  SIC.settings.group({ id: 'flow', page: 'workout', title: 'Set types & supersets', icon: 'fa-layer-group', rows: [
    { type: 'info', label: 'Set types', help: 'Pick Normal, Warm-up, To failure, Drop or Super in the TYPE column of a set. Every type has its own rest length (Settings &gt; Rest timers).' },
    { type: 'info', label: 'Supersets', help: 'Set the sets of two exercises to <b>Super</b>. Logging a Super set jumps straight to the next exercise\'s Super set with <b>no rest</b>; logging that one starts the rest. In Duo mode your partner is up next.' },
    { id: 'circBuild', type: 'button', label: 'Supersets and circuits', btn: 'Build', help: 'Link two to six of today\'s exercises into a loop: every set jumps to the next exercise with no rest, and one rest comes after each round. Also the Link button on a card.' },
    { key: 'flowJump', type: 'toggle', label: 'Jump to the next set', def: true, help: 'Scrolls to and highlights the set you are sent to by a superset or a Duo hand-over.' }
  ] });
})();
