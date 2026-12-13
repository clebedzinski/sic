/* ============================================================================================
   SIC XP drops (v0.11.1): when a set is ticked on the Log a little "+N" floats up from the tick button for each skill the set trains
   (up to four, biggest first), the way XP drops float up in an RPG. Part of the secret Levels feature (sic-levels.js): nothing here exists
   until it is unlocked, and Settings > Extras & More > XP drops switches it off.
   - It is only a PREVIEW. Nothing is saved and nothing counts until the workout is finished: the XP is worked out with SICXP.preview from
     the levels as they stand (history only) and the sets that are ticked right now, exactly the way finishing the workout will count them.
     A drop is what the set adds on top of the other ticked sets (diminishing returns, the personal-best bonus and the day's Consistency
     credit are all part of it), so ticking sets in order, the drops add up to the XP the finish summary shows.
   - Un-ticking a set shows nothing; a workout that is never finished earns nothing.
   - The levels before today's sets are worked out once per lifter and kept for five minutes (it is warmed up a moment after the app opens),
     so a tap never waits for the history to be replayed.
   - The drops live in one fixed layer (#sicXpDrops) that ignores touches. Reduced motion: they fade in and out without moving.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, X = window.SICXP, L = SIC && SIC.levels, MU = window.SICMU;
  if (!SIC || !X || !L) return;
  var h = SIC.h, BOX = 'sicXpDrops', MAX = 4, GAP = 26, LIFE = 2200, cache = {}, live = [];

  function enabled() { try { return L.on() && SIC.cfg.get('xpDrops') !== false && !document.hidden; } catch (e) { return false; } }
  function sig(k) {
    var H = (typeof appState !== 'undefined' && appState.history) || [], a = H[0], b = H[H.length - 1];
    return k + '|' + H.length + '|' + (a ? (a.id || a.ts) : '') + '|' + (b ? (b.id || b.ts) : '') + '|' + new Date().toDateString() + '|' + (SIC.cfg.get('xpRust') === false ? 0 : 1);
  }
  function key(pk) { return appState.duoMode ? (pk === 'robin' ? 'robin' : 'batman') : 'all'; }
  // the levels as they stand (history only): once per lifter, for five minutes
  function base(pk) {
    var k = key(pk), s = sig(k), c = cache[k], now = Date.now(), R;
    if (c && c.sig === s && now - c.at < 300000) return c.R;
    R = L.compute(k, null, now);
    cache[k] = { sig: s, at: now, R: R };
    return R;
  }
  // the sets ticked right now, as the entries the finished workout will have (the same rules as completeWorkoutSession); skip one set to see what it adds
  function entries(pk, skipEi, skipSi) {
    var routine = appState.routines[appState.activeRoutineId], exs = (routine && routine.days[appState.activeDay]) || [], out = [];
    exs.forEach(function (ex, idx) {
      var data = appState.currentSession[sessionKeyFor(idx)], sets = [];
      if (!data || !data.sets) return;
      data.sets.forEach(function (s, si) {
        if (idx === skipEi && si === skipSi) return;
        if (isSetDone(s, pk) && setHasValues(s, pk).ok) sets.push({ type: s.type || 'Normal', weight: getSetWeight(s, pk), reps: getSetReps(s, pk) });
      });
      if (sets.length) out.push({ exercise: ex.name, muscle: ex.muscle, partner: pk, sets: sets });
    });
    return out;
  }
  // what the set at (ei, si) adds for each skill: [{id, name, xp, to, up}] biggest first (to: the level after it)
  function marginal(pk, ei, si) {
    var R = base(pk), o = { mu: MU, now: Date.now() }, a = X.preview(R, entries(pk), o), b = X.preview(R, entries(pk, ei, si), o), out = [];
    Object.keys(a.by).forEach(function (id) {
      var x = a.by[id], y = b.by[id], d = x.xp - (y ? y.xp : 0);
      if (d < 0.5) return;
      if (x.kind !== 'muscle' && SIC.cfg.get('xpHabits') === false) return;
      out.push({ id: id, name: x.name, xp: d, to: x.to, up: !!y && x.to > y.to });
    });
    return out.sort(function (p, q) { return q.xp - p.xp; });
  }

  function layer() {
    var el = document.getElementById(BOX);
    if (el) return el;
    el = document.createElement('div'); el.id = BOX; el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    return el;
  }
  function clear() {
    live.forEach(function (t) { clearTimeout(t); });
    live = [];
    var el = document.getElementById(BOX);
    if (el) el.innerHTML = '';
  }
  // float the drops up from a point on screen (the middle of the tick button): up to four, the biggest at the top, a little stagger between them
  function show(list, at) {
    var box, vw = window.innerWidth || 360, vh = window.innerHeight || 640, n, x, y0, t;
    list = (list || []).slice(0, MAX); n = list.length;
    if (!n || !at) return 0;
    box = layer();
    x = Math.max(58, Math.min(vw - 58, at.x));
    y0 = Math.max(48, Math.min(vh - 70, at.y)) - 8 - (n - 1) * GAP;
    list.forEach(function (d, i) {
      var el = document.createElement('div'), col = L.colorOf(d.id);
      el.className = 'sic-xpd'; el.setAttribute('data-skill', d.id);
      el.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + (y0 + i * GAP).toFixed(1) + 'px;--c:' + col + ';--cr:' + L.rgbOf(col) + ';--d:' + (i * 110) + 'ms';
      el.innerHTML = '<span class="ico">' + L.icon(d.id, 16) + '</span><span class="xp">+' + Math.round(d.xp).toLocaleString('en-US') + '</span>' + (d.up ? '<span class="lvl"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i> Level ' + d.to + '</span>' : '');
      box.appendChild(el);
      t = setTimeout(function () { try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e) { /* gone already */ } }, LIFE + i * 110);
      live.push(t);
    });
    return n;
  }

  // the tick button: drops come out of it. Measured right after the app has re-drawn the cards.
  function anchorOf(ei, si) {
    var b = document.querySelector('button[onclick="toggleSetDone(' + ei + ',' + si + ')"]'), r;
    if (!b) return null;
    r = b.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return null;
    return { x: r.left + r.width / 2, y: r.top };
  }

  var _tsd = window.toggleSetDone;
  if (typeof _tsd === 'function') window.toggleSetDone = function (ei, si) {
    var pk = null, was = null, r, set, list, at;
    try {                                                                     // before anything runs (Duo hands the turn to the other lifter afterwards)
      if (enabled()) {
        pk = activePartnerKey();
        set = (appState.currentSession[sessionKeyFor(ei)] || {}).sets;
        set = set && set[si];
        was = set ? isSetDone(set, pk) : null;
      }
    } catch (e) { SIC.err(e, 'xp drops before'); pk = null; }
    r = _tsd.apply(this, arguments);
    try {
      if (pk && was === false && SIC.tab() === 'log' && enabled()) {
        set = (appState.currentSession[sessionKeyFor(ei)] || {}).sets;
        set = set && set[si];
        if (set && isSetDone(set, pk)) {                                      // it really went to done (an empty set is refused)
          at = anchorOf(ei, si);
          if (at) { list = marginal(pk, ei, si); if (list.length) show(list, at); }
        }
      }
    } catch (e) { SIC.err(e, 'xp drops'); }
    return r;
  };

  function warm() { try { if (enabled()) base(typeof activePartnerKey === 'function' ? activePartnerKey() : 'batman'); } catch (e) { SIC.err(e, 'xp drops warm'); } }
  SIC.on('tab', function (t) { clear(); if (t === 'log') setTimeout(warm, 400); });
  SIC.on('workout:finished', function () { clear(); cache = {}; setTimeout(warm, 800); });
  SIC.on('levels:unlock', function () { cache = {}; setTimeout(warm, 400); });
  SIC.on('levels:lock', function () { clear(); cache = {}; });
  SIC.ready(function () { setTimeout(warm, 2500); });

  SIC.xpdrops = { enabled: enabled, base: base, entries: entries, marginal: marginal, show: show, clear: clear, anchorOf: anchorOf, reset: function () { cache = {}; } };
})();
