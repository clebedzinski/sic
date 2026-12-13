/* ============================================================================================
   SIC floating panel (v0.4): a tiny logger that floats OVER OTHER APPS (native "display over other apps" window).
   The panel page (overlay.html) shows: exercise name, the current set, weight +/-, reps +/-, LOG, and the rest timer
   (+/- 15 s) while resting. This file is the app side: it works out the current exercise/set, sends the panel a snapshot
   and applies the panel's commands with the app's OWN functions (updateSet / toggleSetDone / restTick ...), so every
   rule of the full screen (blank inputs, validation, rest timers, PRs, duo flips) applies unchanged.
   The panel decides nothing: no exercise/set navigation - the current exercise is the first one that still has sets
   to log for the lifter whose turn it is (double-tap the name in the panel to skip one).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$;
  SIC.cfg.def('miniStepW', 2.5); SIC.cfg.def('miniStepRest', 15); SIC.cfg.def('miniPos', null);
  SIC.cfg.def('floatAuto', true); SIC.cfg.def('floatSize', 0.85); SIC.cfg.def('buddyOn', true);                  // v0.15.2: on by default, small

  var st = { ex: -1 };                 // -1 = automatic
  var on = false, pendingStart = false, lastPush = '', armed = '', bArmed = '', saveT = null;

  function num(x) { return x !== '' && x != null && isFinite(Number(x)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function other(k) { return k === 'robin' ? 'batman' : 'robin'; }
  function dpr() { return window.devicePixelRatio || 1; }
  function size() { var s = Number(SIC.cfg.get('floatSize')); return isFinite(s) && s > 0 ? clamp(s, 0.8, 1.4) : 1; }

  // ------------------------------------------------------------------ current exercise / set
  function firstUndone(sets, pk) { for (var i = 0; i < sets.length; i++) if (!isSetDone(sets[i], pk)) return i; return -1; }
  function exDone(list, i, pk) {
    var d = appState.currentSession[sessionKeyFor(i)], sets = d ? d.sets : blankSetsFor(list[i]);
    return !sets.length || firstUndone(sets, pk) < 0;
  }
  function pick(list, pk) {
    if (st.ex >= 0 && st.ex < list.length && !exDone(list, st.ex, pk)) return st.ex;
    st.ex = -1;
    for (var i = 0; i < list.length; i++) if (!exDone(list, i, pk)) return i;
    return -1;
  }
  function ctx() {
    var routine = appState.routines[appState.activeRoutineId], list = (routine && routine.days[appState.activeDay]) || [], pk = activePartnerKey();
    if (!list.length) return { list: list, empty: true, pk: pk };
    var hn = SIC.flow && SIC.flow.hint(pk), ei = hn && hn.ei < list.length ? hn.ei : pick(list, pk);     // a superset / hand-over jump decides where the lifter is
    if (ei < 0) return { list: list, done: true, pk: pk };
    var ex = list[ei], key = sessionKeyFor(ei), data = appState.currentSession[key];
    if (!data) data = appState.currentSession[key] = { notes: '', sets: blankSetsFor(ex) };
    var si = hn && hn.ei === ei && data.sets[hn.si] && !isSetDone(data.sets[hn.si], pk) ? hn.si : firstUndone(data.sets, pk);
    return { list: list, ex: ex, ei: ei, data: data, sets: data.sets, si: si, set: data.sets[si], pk: pk };
  }
  function refVals(c) {                                  // what a blank set starts from: the last set typed this session, else PREV
    var warm = c.set && c.set.type === 'Warmup', i, s, w, r;
    for (i = c.si - 1; i >= 0; i--) {
      s = c.sets[i]; if ((s.type === 'Warmup') !== !!warm) continue;
      w = getSetWeight(s, c.pk); r = getSetReps(s, c.pk);
      if (num(w) && num(r)) return { w: Number(w), r: Number(r) };
    }
    var pv = getPreviousWeekDataForPartner(c.ex, c.pk), ps = pv && pv.sets && pv.sets[c.si];
    if (ps && num(ps.weight) && num(ps.reps)) return { w: Number(ps.weight), r: Number(ps.reps) };
    return null;
  }

  // ------------------------------------------------------------------ actions (the app's own functions)
  function saveSoon() { clearTimeout(saveT); saveT = setTimeout(function () { try { saveState(); } catch (e) {} }, 700); }
  function setField(c, field, v) {
    v = Number(v); if (!isFinite(v)) return;
    v = field === 'w' ? clamp(Math.round(v * 10) / 10, 0, 2000) : clamp(Math.round(v), 0, 999);
    updateSet(c.ei, c.si, field === 'w' ? 'weight' : 'reps', String(v), true);
    var inp = $((field === 'w' ? 'w_' : 'r_') + c.ei + '_' + c.si); if (inp) inp.value = String(v);
    saveSoon();
  }
  function log(c) {
    if (!c.set || isSetDone(c.set, c.pk)) return false;
    if (!setHasValues(c.set, c.pk).ok) return false;       // blank inputs are never logged
    toggleSetDone(c.ei, c.si);                              // beep, rest timer, metronome pause, duo flip, save, re-render: the app's own rules
    return true;
  }
  function adjustRest(k, d) {                                // the same - / + as on the rest timers in SIC (only while a rest is running)
    var t = partnerRestTimers[k]; if (!t || !t.endAt || !isFinite(d)) return;
    SIC.rest.adjust(k, d);
  }
  function skip() {
    var c = ctx(); if (!c.list || !c.list.length || c.done) return false;
    if (SIC.flow) SIC.flow.clear(c.pk);
    var n = c.list.length, k, i;
    for (k = 1; k < n; k++) { i = (c.ei + k) % n; if (!exDone(c.list, i, c.pk)) { st.ex = i; return true; } }
    return false;
  }

  // ------------------------------------------------------------------ what the panel is told
  function look() {
    var cs = getComputedStyle(document.documentElement), g = function (n) { return cs.getPropertyValue(n).trim(); };
    var cur = SIC.skins && SIC.skins.current && SIC.skins.current(), sk = cur && SIC.skins.get(cur.skin), p = (sk && sk.params) || {}, m = p.mini || {};
    var rr = m.radius != null ? m.radius : (p.radius != null ? Math.min(p.radius, 22) : 14);
    return { bg: g('--brand-bg'), card: g('--brand-card'), bd: g('--brand-border'), tx: g('--brand-text'), ac: g('--brand-accent'), on: g('--brand-on-accent'),
             acrgb: g('--brand-accent-rgb'), p2: g('--partner2'), fn: g('--brand-font'), r: rr, bw: p.border != null ? clamp(p.border, 1, 3) : 1,
             up: !!p.upper, hard: !!m.hard, dash: !!m.perforated, bar: m.titlebar !== false };
  }
  function sndSpec() {
    var s = { on: false, vol: 0.8, score: [] };
    try {
      s.on = SIC.cfg.get('sndRest') !== false && typeof soundEnabled !== 'undefined' && !!soundEnabled;
      s.vol = Number(SIC.cfg.get('sndVol')); if (!isFinite(s.vol)) s.vol = 0.8;
      if (s.on && SIC.snd && SIC.snd.score) s.score = SIC.snd.score('rest', { k: 'batman' });
    } catch (e) {}
    return s;
  }
  function restInfo(pk) {
    var order = appState.duoMode ? [pk, other(pk)] : ['batman'], i, k, t;
    for (i = 0; i < order.length; i++) {
      k = order[i]; t = partnerRestTimers[k];
      if (t && t.endAt > 0) return { k: k, end: t.endAt, total: t.total || t.duration || 0, name: appState.duoMode ? partnerName(k) : '' };
    }
    return null;
  }
  function geom() {
    var d = dpr(), sc = size(), w = Math.round(19.4 * 13 * sc * d) + 2, h = Math.round(176 * sc * d), p = SIC.cfg.get('miniPos');
    var sw = Math.round((screen.width || 360) * d), sh = Math.round((screen.height || 640) * d);
    var x = p && isFinite(p.x) ? p.x : sw - w - Math.round(10 * d), y = p && isFinite(p.y) ? p.y : Math.round(sh * 0.2);
    return { x: Math.round(clamp(x, 0, Math.max(0, sw - w))), y: Math.round(clamp(y, 0, Math.max(0, sh - h))), w: w, h: h };
  }
  // Atmosphere on the panel (v0.15.2): the app tells the panel which effects are on and how each one looks; overlay-wx.js draws them with the same engine as the app.
  // While the panel is up a Fire brighter than 30% opacity is drawn at 30%; the setting itself is not touched, so full mode keeps the user's own number.
  function fxSpec() {
    var o = { on: SIC.cfg.get('miniWeather') !== false, atmo: null, pal: { light: false, acc: [245, 158, 11] } };
    try {
      var st = SIC.atmo ? SIC.atmo.get() : null;
      if (st) {
        if (st.on.fire && st.f.fire.opa > 30) st.f.fire.opa = 30;
        var nOn = Object.keys(st.on).filter(function (k) { return st.on[k]; }).length, cap = nOn >= 3 ? 35 : 45;   // 0.21.1: on the small panel every effect is toned down, more so when several are on
        Object.keys(st.on).forEach(function (k) { if (st.on[k] && st.f[k]) { var op = st.f[k].opa == null ? 100 : st.f[k].opa; if (op > cap) st.f[k].opa = cap; } });
        o.atmo = st;
      }
      var cs = getComputedStyle(document.documentElement), m = /^#?([0-9a-f]{6})$/i.exec(cs.getPropertyValue('--brand-bg').trim());
      if (m) { var n = parseInt(m[1], 16); o.pal.light = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.5; }
      var a = cs.getPropertyValue('--brand-accent-rgb').trim().split(',').map(function (x) { return parseInt(x, 10); });
      if (a.length === 3 && !isNaN(a[0])) o.pal.acc = a;
    } catch (e) {}
    if (!o.on) return { on: false };
    return o;
  }
  function anyDone() {                                     // is at least one set logged (so "Finish workout" means something)
    try {
      var routine = appState.routines[appState.activeRoutineId], list = (routine && routine.days[appState.activeDay]) || [], pks = appState.duoMode ? ['batman', 'robin'] : ['batman'];
      return list.some(function (ex, idx) { var d = appState.currentSession[sessionKeyFor(idx)]; return !!(d && d.sets && d.sets.some(function (s) { return pks.some(function (p) { return isSetDone(s, p); }); })); });
    } catch (e) { return false; }
  }
  function snapshot() {
    var c = ctx(), g = geom();
    var s = { v: 1, ei: -1, si: 0, n: 0, ex: '', type: '', w: '', r: '', hw: '', hr: '', who: '', whoColor: '', done: !!c.done, empty: !!c.empty, any: anyDone(),
              stepW: Number(SIC.cfg.get('miniStepW')) || 2.5, restStep: Number(SIC.cfg.get('miniStepRest')) || 15, sc: size(), look: look(), fx: fxSpec(), adj: (SIC.adjust && SIC.adjust.panel()) || { f: '', o: 1 }, snd: sndSpec(), pos: { x: g.x, y: g.y } };
    if (appState.duoMode) { s.who = partnerName(c.pk); s.whoColor = c.pk === 'robin' ? (look().p2 || '') : (look().ac || ''); }
    if (c.set) {
      var w = getSetWeight(c.set, c.pk), r = getSetReps(c.set, c.pk), rf = refVals(c);
      s.ei = c.ei; s.si = c.si; s.n = c.sets.length; s.ex = c.ex.name; s.type = c.set.type || 'Normal';
      s.w = num(w) ? String(Number(w)) : ''; s.r = num(r) ? String(Number(r)) : '';
      if (rf) { s.hw = String(rf.w); s.hr = String(rf.r); }
    }
    s.rest = restInfo(c.pk);
    s.more = !!(c.list && c.list.length > 1);                // more than one exercise: previous / next mean something
    s.undo = !!(c.list && !c.empty && lastDone(c));          // a logged set that can be taken back
    s.pad = padInfo();
    return s;
  }
  // the controller as the panel needs to know it (v0.12.0): is one plugged in, which kind, what its buttons are called, and whether the panel may use it
  var PADLAB = ['a', 'b', 'x', 'y', 'l1', 'r1', 'l2', 'r2', 'start', 'select'];
  function padInfo() {
    var m = SIC.cfg.get('ctlMini'), p = { on: false, style: '', mode: m === 'auto' || m === 'off' ? m : 'tap', lab: {} };
    try {
      p.on = !!(SIC.ctl && SIC.ctl.connected()) && p.mode !== 'off';
      if (p.on) { p.style = SIC.input.padStyle() || 'xbox'; PADLAB.forEach(function (a) { p.lab[a] = SIC.input.short(a, p.style); }); }
    } catch (e) {}
    return p;
  }

  // ------------------------------------------------------------------ talking to the native side / the panel
  function native(cmd, payload) { return SIC.native.call(cmd, payload); }
  function push(force) {                                   // app -> panel (only while the app is visible; the panel's own commands return their answer directly)
    if (!on || document.hidden) return;
    var j = JSON.stringify(snapshot()); if (!force && j === lastPush) return; lastPush = j;
    native('ovjs', 'window.SICO&&SICO.set(' + j + ')');
  }
  function inProgress() {
    var cs = appState.currentSession || {};
    return Object.keys(cs).some(function (k) { var d = cs[k]; return d && d.sets && d.sets.some(function (s) { return s.done || s.p2Done; }); });
  }
  function arm() {                                         // "float automatically when I leave SIC" (only mid-workout)
    if (!SIC.native.available() || document.hidden) return;
    var want = !!SIC.cfg.get('floatAuto') && inProgress(), g = geom(), key = want ? '1 ' + g.x + ' ' + g.y + ' ' + g.w + ' ' + g.h : '0';
    if (key !== armed) { armed = key; native('ovarm', key); }
    armBuddy();
  }
  // Sics over other apps (v0.15.4): he comes out in a little window of his own whenever the panel does (Buddy.java + buddy.html)
  function buddyForce() { try { return localStorage.getItem('sic_buddy_force') || ''; } catch (e) { return ''; } }
  function armBuddy() {
    if (!SIC.native.available() || document.hidden) return;
    var key = '0';
    if (SIC.cfg.get('buddyOn') !== false) {
      var d = dpr(), g = geom(), W = screen.width || 360, H = screen.height || 640, right = (g.x + g.w / 2) / d > W / 2, reduced = false;
      try { reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
      var c = { sw: W, sh: H, dpr: d, start: { x: right ? 16 : W - 100, y: Math.round(H * 0.6) }, panel: { x: g.x / d, y: g.y / d, w: g.w / d, h: g.h / d },
        wander: SIC.cfg.get('coachWander') !== false, keyHigh: SIC.cfg.get('buddyHigh') !== false, reduced: reduced, force: buddyForce() };
      key = '1 ' + Math.round(c.start.x * d) + ' ' + Math.round(c.start.y * d) + '|' + JSON.stringify(c);
    }
    if (key !== bArmed) { bArmed = key; native('bdarm', key); }
  }
  function askPermission() {
    SIC.choose({ title: 'Allow floating over other apps', message: 'Android needs your OK once. On the next screen switch on <b>Allow display over other apps</b> for SIC, then come back.', options: [{ label: 'Open Android settings', kind: 'primary', value: 'ask' }] }, function (v) {
      if (v !== 'ask') return;
      pendingStart = true; native('ovask', '');
    });
  }

  var api = {
    supported: function () { return SIC.native.available(); },
    isOn: function () { return on; },
    start: function () {
      if (!SIC.native.available()) { SIC.toast('The floating panel needs the Android app'); return false; }
      if (native('ovperm', '') !== '1') { askPermission(); return false; }
      armBuddy();
      var g = geom();
      if (native('ovshow', g.x + ' ' + g.y + ' ' + g.w + ' ' + g.h) !== '1') { SIC.toast('Could not show the panel'); return false; }
      on = true; lastPush = '';
      setTimeout(function () { native('moveback', ''); }, 350);      // reveal whatever app was behind SIC
      SIC.emit('float:on');
      return true;
    },
    stop: function () { if (!SIC.native.available()) return; native('ovhide', ''); api.shown(false); },
    toggle: function () { return on ? api.stop() : api.start(); },
    shown: function (f) {
      if (!f && on && buddyForce()) { try { localStorage.removeItem('sic_buddy_force'); } catch (e) {} }    // the panel (and Sics) came out: the test joke has had its turn
      if (on === !!f) return; on = !!f; lastPush = ''; SIC.emit(on ? 'float:on' : 'float:off');
    },   // native tells us when the panel went away
    cmd: function (o) {                                    // panel -> app; returns the fresh snapshot for the panel
      try {
        var c = ctx(), t = o && o.t, ok = c.set && o.ei === c.ei && o.si === c.si;
        if (t === 'val') { if (ok) setField(c, o.f, o.v); }
        else if (t === 'log') { if (ok) log(c); }
        else if (t === 'rest') { adjustRest(o.k, Number(o.d)); }
        else if (t === 'restend') { if (typeof restTick === 'function') restTick(); }
        else if (t === 'skip') { skip(); }
        else if (t === 'finish') { api.quick.finish(); }
        else if (t === 'prev') { back(); }
        else if (t === 'undo') { api.quick.undo(); }
        else if (t === 'fill') { if (ok) api.quick.fill(); }
        else if (t === 'restskip') { api.quick.skipRest(); }
        else if (t === 'pos') { if (isFinite(o.x) && isFinite(o.y)) SIC.cfg.set('miniPos', { x: Math.round(o.x), y: Math.round(o.y) }); }
      } catch (e) { SIC.err(e, 'float cmd'); }
      return snapshot();
    },
    snapshot: snapshot, ctx: ctx, skip: skip, geom: geom, resetPos: function () { SIC.cfg.set('miniPos', null); },
    // exposed for tests / console
    _step: function (f, dir, mult) { var c = ctx(); if (!c.set) return; var cur = f === 'w' ? getSetWeight(c.set, c.pk) : getSetReps(c.set, c.pk), v; if (num(cur)) v = Number(cur); else { var rf = refVals(c); v = rf ? (f === 'w' ? rf.w : rf.r) : 0; } setField(c, f, v + dir * (f === 'w' ? Number(SIC.cfg.get('miniStepW')) || 2.5 : 1) * (mult || 1)); }
  };
  // ------------------------------------------------------------------ the same moves for a game controller (v0.12.0)
  // The panel's own buttons go through cmd() above; the controller layer (sic-ctl.js) calls these. One set of rules serves both: the app's own functions.
  function back() {                                          // the exercise before this one that still has sets to log
    var c = ctx(), n = c.list ? c.list.length : 0, k, i;
    if (!n || c.done || c.empty) return false;
    if (SIC.flow) SIC.flow.clear(c.pk);
    for (k = 1; k < n; k++) { i = (c.ei - k + n) % n; if (!exDone(c.list, i, c.pk)) { st.ex = i; return true; } }
    return false;
  }
  function lastDone(c) {                                     // the set logged just before the current one (or the last one logged when everything is done)
    var ei0 = c.done ? c.list.length - 1 : c.ei, si0 = c.done ? 1e9 : c.si, ei, d, from, si;
    for (ei = ei0; ei >= 0; ei--) {
      d = appState.currentSession[sessionKeyFor(ei)]; if (!d || !d.sets) continue;
      from = (ei === ei0 ? Math.min(si0, d.sets.length) : d.sets.length) - 1;
      for (si = from; si >= 0; si--) if (isSetDone(d.sets[si], c.pk)) return { ei: ei, si: si, set: d.sets[si] };
    }
    return null;
  }
  function restKey(c) { var r = restInfo(c.pk); return r ? r.k : ''; }
  api.quick = {
    info: function () {
      var c = ctx(), r = restInfo(c.pk), w, rr;
      if (c.set) { w = getSetWeight(c.set, c.pk); rr = getSetReps(c.set, c.pk); }
      return { ok: !!c.set, empty: !!c.empty, done: !!c.done, ex: c.ex ? c.ex.name : '', ei: c.ei, si: c.si, n: c.sets ? c.sets.length : 0, w: num(w) ? String(Number(w)) : '', r: num(rr) ? String(Number(rr)) : '',
               resting: !!r, rest: r ? r.k : '', more: !!(c.list && c.list.length > 1), undo: !!(c.list && !c.empty && lastDone(c)), step: Number(SIC.cfg.get('miniStepW')) || 2.5, restStep: Number(SIC.cfg.get('miniStepRest')) || 15 };
    },
    step: function (f, dir, mult) { var c = ctx(); if (!c.set) return false; api._step(f, dir, mult); return true; },
    // 0.15.5 (Sics by voice): the set just logged next to last week's same set, and what comes next, in plain numbers
    recap: function () {
      var c = ctx(); if (!c.list || c.empty) return null;
      var L = lastDone(c), out = { rest: restInfo(c.pk), done: !!c.done, unit: 'lbs' }, ex, d, pv, ps, w, r, rf;
      out.count = 0; c.list.forEach(function (x, i) { var dd = appState.currentSession[sessionKeyFor(i)]; if (dd && dd.sets) dd.sets.forEach(function (st) { if (isSetDone(st, c.pk)) out.count++; }); });
      if (L) {
        ex = c.list[L.ei]; d = appState.currentSession[sessionKeyFor(L.ei)]; w = getSetWeight(L.set, c.pk); r = getSetReps(L.set, c.pk);
        pv = getPreviousWeekDataForPartner(ex, c.pk); ps = pv && pv.sets && pv.sets[L.si];
        out.last = { ex: ex.name, n: L.si + 1, of: d && d.sets ? d.sets.length : 0, type: L.set.type || 'Normal', w: num(w) ? Number(w) : null, r: num(r) ? Number(r) : null,
                     lastWeek: ps && (num(ps.weight) || num(ps.reps)) ? { w: num(ps.weight) ? Number(ps.weight) : null, r: num(ps.reps) ? Number(ps.reps) : null } : null };
      }
      if (c.set) {
        w = getSetWeight(c.set, c.pk); r = getSetReps(c.set, c.pk); rf = refVals(c);
        pv = getPreviousWeekDataForPartner(c.ex, c.pk); ps = pv && pv.sets && pv.sets[c.si];
        out.next = { ex: c.ex.name, n: c.si + 1, of: c.sets.length, type: c.set.type || 'Normal', w: num(w) ? Number(w) : rf ? rf.w : null, r: num(r) ? Number(r) : null,
                     lastWeek: ps && (num(ps.weight) || num(ps.reps)) ? { w: num(ps.weight) ? Number(ps.weight) : null, r: num(ps.reps) ? Number(ps.reps) : null } : null };
      }
      return out;
    },
    // set the current set's weight / reps (either may be left out) and, with log true, tick it off; returns what happened
    put: function (w, r, doLog) {
      var c = ctx(); if (!c.set) return { ok: false, why: c.done ? 'every set is already done' : 'no workout running' };
      if (isSetDone(c.set, c.pk)) return { ok: false, why: 'that set is already done' };
      if (w != null && isFinite(w)) setField(c, 'w', Number(w));
      if (r != null && isFinite(r)) setField(c, 'r', Number(r));
      if (!doLog) return { ok: true };
      c = ctx(); if (!setHasValues(c.set, c.pk).ok) api.quick.fill();
      c = ctx(); if (!c.set || !setHasValues(c.set, c.pk).ok) return { ok: false, why: 'the set has no weight or reps yet' };
      return { ok: !!log(c) };
    },
    log: function () {
      var c = ctx(); if (!c.set) return 'none';
      if (isSetDone(c.set, c.pk)) return 'none';
      if (!setHasValues(c.set, c.pk).ok) return 'blank';
      return log(c) ? 'ok' : 'none';
    },
    skip: function () { return skip(); },
    prev: function () { return back(); },
    fill: function () {                                     // blank boxes of the current set take the last values (the same ones + / - start from)
      var c = ctx(); if (!c.set || c.done || c.empty) return false;
      var rf = refVals(c), w = getSetWeight(c.set, c.pk), r = getSetReps(c.set, c.pk), did = false;
      if (!rf) return false;
      if (!num(w)) { setField(c, 'w', rf.w); did = true; }
      if (!num(r)) { setField(c, 'r', rf.r); did = true; }
      return did;
    },
    undo: function () { var c = ctx(), d; if (!c.list || c.empty) return false; d = lastDone(c); if (!d) return false; toggleSetDone(d.ei, d.si); st.ex = -1; return true; },
    rest: function (dir) { var c = ctx(), k = restKey(c), step = Number(SIC.cfg.get('miniStepRest')) || 15; if (!k) return false; adjustRest(k, dir * step); return true; },
    skipRest: function () { var c = ctx(), k = restKey(c); if (!k) return false; stopRestTimer(k); return true; },
    finish: function () {                                   // the End button: it asks first
      if (typeof confirmEndWorkout === 'function') { confirmEndWorkout(); return true; }
      if (typeof completeWorkoutSession === 'function') { completeWorkoutSession(); return true; }
      return false;
    }
  };

  SIC.float = api; SIC.mini = api;

  // ------------------------------------------------------------------ keep the panel / arming current
  SIC.on('flow:logged', function () { try { push(); } catch (e) {} });       // a superset jump / hand-over decides which set the panel shows
  SIC.on('flow:jump', function () { try { push(); } catch (e) {} });
  ['renderExercises', 'updateRestUI', 'switchPartner', 'changeActiveDay'].forEach(function (name) {
    var f = window[name]; if (typeof f !== 'function') return;
    window[name] = function () { var r = f.apply(this, arguments); try { push(); arm(); } catch (e) {} return r; };
  });
  ['floatAuto', 'floatSize', 'miniStepW', 'miniStepRest', 'ctlMini', 'ctlOn', 'miniWeather', 'adj', 'atmo', 'buddyOn', 'buddyHigh', 'coachWander', 'miniPos'].forEach(function (k) { SIC.on('cfg:' + k, function () { push(true); armed = ''; bArmed = ''; arm(); }); });
  SIC.on('skin', function () { push(true); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (on) api.shown(false);                              // the app is in front again: native already took the panel down
    arm();
    if (pendingStart) {                                    // came back from the Android permission screen
      pendingStart = false;
      if (SIC.native.available() && native('ovperm', '') === '1') { SIC.toast('Permission granted'); api.start(); }
      else SIC.toast('Permission is still off');
    }
  });

  // ------------------------------------------------------------------ settings
  SIC.settings.group({ id: 'float', page: 'float', title: 'Floating panel', icon: 'fa-compress', rows: [
    { id: 'floatopen', type: 'button', label: 'Float over other apps now', help: 'Hides SIC and keeps a tiny logger on top of whatever app you open next: exercise, set, weight, reps, LOG and the rest timer.', btn: 'Float' },
    { id: 'floatperm', type: 'button', label: 'Display over other apps', help: 'Android asks for this permission once. Open the setting if the panel will not appear.', btn: 'Open' },
    { key: 'floatAuto', type: 'toggle', label: 'Float automatically', def: true, help: 'Mid-workout, when you leave SIC for another app, the panel appears by itself.' },
    { key: 'buddyOn', type: 'toggle', label: 'Sics comes along', def: true, help: 'While the panel is over other apps, Sics floats around your screen in his own little bubble, separate from the panel. He never takes your taps: they go straight through to whatever is underneath. Switch it off and the panel goes out alone.' },
    { key: 'buddyHigh', type: 'toggle', label: 'Keep Sics above the keyboard', def: true, help: 'Over other apps he stays in the top half of the screen, so he never sits on the keyboard when you type. Off lets him wander anywhere again.' },
    { key: 'floatSize', type: 'select', label: 'Panel size', def: 0.85, options: [[0.85, 'Small'], [1, 'Normal'], [1.2, 'Large']], onChange: function (v) { SIC.cfg.set('floatSize', Number(v)); } },
    { key: 'miniStepW', type: 'select', label: 'Weight step', def: 2.5, help: 'What the weight + / − buttons add. Hold a button to repeat and speed up.', options: [[1, '1 lb'], [2.5, '2.5 lb'], [5, '5 lb'], [10, '10 lb']], onChange: function (v) { SIC.cfg.set('miniStepW', Number(v)); } },
    { id: 'floatpos', type: 'button', label: 'Reset position', help: 'Drag the panel by its title bar. This puts it back at the top right.', btn: 'Reset' },
    { type: 'info', label: 'Good to know', help: 'The panel always shows the next set you have to log (after the first set of a superset it shows the partner exercise). The rest - / + step is in Settings &gt; Rest timers. Double-tap the exercise name to skip to the next exercise. Finishing the workout is done in SIC itself (tap the arrows icon to open it).' }
  ] });
  SIC.settings.action('floatopen', function () { if (typeof toggleSettingsModal === 'function' && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); api.start(); });
  SIC.settings.action('floatperm', function () { if (!SIC.native.available()) { SIC.toast('The floating panel needs the Android app'); return; } native('ovask', ''); });
  SIC.settings.action('floatpos', function () { api.resetPos(); SIC.toast('Position reset'); });
  // <android-only> a hidden test switch for Sics's very rare joke over other apps: /sicsprank makes it happen the next time the panel floats (the web editions cut this block out)
  // (registered once everything has loaded: the Console module comes after this one)
  SIC.ready(function () { if (SIC.console) SIC.console.register('sicsprank', { usage: '/sicsprank', help: 'Sics: his rare joke, next time the panel floats', hidden: true, run: function (a) {
    if (/^(off|cancel)$/i.test(a || '')) { try { localStorage.removeItem('sic_buddy_force'); } catch (e) {} bArmed = ''; arm(); return 'Never mind. Sics is behaving.'; }
    if (!SIC.native.available()) return 'That one needs the Android app: Sics only floats over other apps there.';
    if (SIC.cfg.get('buddyOn') === false) SIC.cfg.set('buddyOn', true);
    try { localStorage.setItem('sic_buddy_force', String(Date.now())); } catch (e) {}
    bArmed = ''; arm();
    return 'Sics is up to something. Float the panel (Settings > Floating panel > Float, or leave SIC mid-workout) and keep an eye on him. /sicsprank off cancels it.';
  } }); });
  // </android-only>
  SIC.ready(function () { arm(); });
})();
