/* ============================================================================================
   SIC training smarts (v0.20.0, wave 3 of the ideas list)
     #39 next weights: every card suggests today's weight and reps from last time and how hard it felt (double progression:
         stay at a weight until every set reaches the top of the rep range, then add a plate step and start at the bottom again).
         One tap on the "Next" chip fills the empty sets.
     #100 plateau buster: a lift whose estimated 1RM hasn't beaten its old best in 4+ workouts over 2+ weeks is "stalled";
         Sics offers two fixes: a different rep range for three weeks, or a close variation (same kind of lift, same muscle,
         equipment you have). Either one is one tap, with Undo.
     #58 records wall: the Records view gets a mini chart and Sics's reaction on every record; tap one for its trophy page
         (every time it was raised). From now on his reaction is the line he said; older records get one written for them.
   Pure part: window.SICTRAIN { range, step, next, stall, fixes } (no DOM; loads in Node for the tests).
   App part:  SIC.train { suggest(ei), fill(ei), stalled(p), plateau(name), openPlateau(name), wall(name), prLine(name, p) }
   ============================================================================================ */
(function (root) {
  'use strict';
  var T = root.SICTRAIN = root.SICTRAIN || {};
  var DAY = 864e5;
  function num(v) { v = parseFloat(v); return isFinite(v) ? v : NaN; }
  function int(v) { v = parseInt(v, 10); return isFinite(v) ? v : NaN; }
  function fw(w) { return String(Math.round(w * 10) / 10); }
  function maxOf(a) { return a.reduce(function (m, x) { return x > m ? x : m; }, -Infinity); }
  function minOf(a) { return a.reduce(function (m, x) { return x < m ? x : m; }, Infinity); }

  // the rep range of an exercise: its target ("4-6 Reps", "10") or the library's; null for timed work
  T.range = function (target, libReps) {
    var s = String(target == null ? '' : target).trim(), m;
    if (/sec|min/i.test(s)) return null;
    m = /(\d{1,3})\s*(?:[-–]\s*(\d{1,3}))?/.exec(s) || /(\d{1,3})\s*(?:[-–]\s*(\d{1,3}))?/.exec(String(libReps || ''));
    if (!m) return { lo: 8, hi: 12, guess: true };
    var a = +m[1], b = m[2] ? +m[2] : a;
    if (a < 1) return null;
    return { lo: a, hi: Math.max(a, b) };
  };
  // the smallest sensible jump: 10 lb for barbell and machine leg work, 5 lb for everything else
  var LOWER = /squat|deadlift|leg press|lunge|hip thrust|hack|romanian|rdl|good morning|step.?up|glute bridge|sled|calf/i;
  T.step = function (name, muscle, need) {
    var lower = LOWER.test(name || '') || /^(QUADS|HAMSTRINGS|GLUTES)$/.test(muscle || '');
    need = need || [];
    if (/leg press|hack squat|sled/i.test(name || '')) return 10;
    if (need.indexOf('bb') >= 0 || /barbell|trap bar|deadlift/i.test(name || '')) return lower ? 10 : 5;
    return 5;
  };
  function work(sets) { return (sets || []).filter(function (s) { return s && s.type !== 'Warmup' && int(s.reps) > 0; }); }
  function wOf(s) { var w = num(s.weight); return isNaN(w) ? 0 : w; }
  function rnd(x, st) { return Math.max(st, Math.round(x / st) * st); }

  // entries: that exercise's history entries for one lifter, newest first ({ sets: [{ type, weight, reps, rir }] })
  // o: { range: {lo, hi}, step } -> { w, r, kind: 'add' | 'reps' | 'hold' | 'drop', bw, why, from } or null
  T.next = function (entries, o) {
    o = o || {};
    var R = o.range, st = o.step || 5, last = null, before = null, i, ws;
    if (!R) return null;
    for (i = 0; i < (entries || []).length; i++) {
      ws = work(entries[i].sets);
      if (!ws.length) continue;
      if (!last) last = ws; else { before = ws; break; }
    }
    if (!last) return null;
    var W = maxOf(last.map(wOf));
    if (W <= 0) {                                                                // bodyweight: one more rep on the best set
      var br = maxOf(last.map(function (s) { return int(s.reps); }));
      return { w: 0, r: br + 1, kind: 'reps', bw: true, from: br, why: 'Last time your best set was ' + br + ' reps. Go for ' + (br + 1) + '.' };
    }
    var top = last.filter(function (s) { return wOf(s) === W; }), reps = top.map(function (s) { return int(s.reps); }), mn = minOf(reps);
    var rirs = top.map(function (s) { return s.rir; }).filter(function (v) { return typeof v === 'number'; });
    var easy = rirs.length > 0 && minOf(rirs) >= 4, maxed = rirs.some(function (v) { return v === 0; });
    var txt = fw(W) + ' × ' + reps.join(', ');
    if (mn >= R.hi) {
      var add = easy ? 2 * st : st;
      return { w: W + add, r: R.lo, kind: 'add', from: W, why: 'Last time ' + txt + (easy ? ', and it felt easy' : '') + ': every set reached ' + R.hi + '. Add ' + add + ' lb and start back at ' + R.lo + '.' };
    }
    if (mn < R.lo) {
      var shortBefore = false;
      if (before) {
        var bw = maxOf(before.map(wOf)), bt = before.filter(function (s) { return wOf(s) === bw; });
        shortBefore = bw >= W && minOf(bt.map(function (s) { return int(s.reps); })) < R.lo;
      }
      if (shortBefore) {
        var nw = rnd(W * 0.9, st); if (nw >= W) nw = Math.max(st, W - st);
        return { w: nw, r: Math.min(R.hi, R.lo + 2), kind: 'drop', from: W, why: 'Two workouts in a row under ' + R.lo + ' reps at ' + fw(W) + '. Drop to ' + fw(nw) + ' and build back up: it is quicker than grinding.' };
      }
      return { w: W, r: R.lo, kind: 'hold', from: W, why: 'Last time ' + txt + '. Stay at ' + fw(W) + ' and get ' + R.lo + ' on every set before adding weight.' };
    }
    var goal = Math.min(R.hi, mn + 1);
    return { w: W, r: goal, kind: 'reps', from: W, why: 'Last time ' + txt + (maxed ? ' (one went to max)' : '') + '. Stay at ' + fw(W) + ' and aim for ' + goal + ' on every set. When all of them reach ' + R.hi + ', the weight goes up.' };
  };

  // pts: one point per workout, oldest first ({ ts, v } with v the estimated 1RM)
  // -> { since, best, recent, sessions, weeks } when the lift has stalled, else null
  T.stall = function (pts, now) {
    now = now || Date.now();
    if (!pts || pts.length < 6) return null;
    var bi = 0, i;
    for (i = 1; i < pts.length; i++) if (pts[i].v > pts[bi].v * 1.0049) bi = i;  // the last real best (a tie doesn't count as new)
    var after = pts.slice(bi + 1);
    if (after.length < 4) return null;
    if ((after[after.length - 1].ts - after[0].ts) / DAY < 14) return null;
    if (now - after[after.length - 1].ts > 42 * DAY) return null;               // not done lately: nothing to fix
    return { since: pts[bi].ts, best: pts[bi].v, recent: maxOf(after.map(function (p) { return p.v; })), sessions: after.length, weeks: Math.max(2, Math.round((now - pts[bi].ts) / (7 * DAY))) };
  };

  // two ways out of a plateau. o: { lib: SICLIB, range, tok (equipment tokens or null), avoid: { name: 1 } }
  T.fixes = function (name, o) {
    o = o || {};
    var L = o.lib, R = o.range || { lo: 8, hi: 12 }, d = L && L.byName ? L.byName(name) : null, out = [], iso = d && d.t === 1;
    var to = iso ? (R.hi <= 12 ? '12-15' : '8-10') : R.hi <= 6 ? '8-10' : R.lo >= 10 ? '6-8' : '4-6';
    var why = R.hi <= 6 ? 'Three weeks of 8–10 reps at a lighter weight builds the base, then the old ' + R.lo + '–' + R.hi + ' number usually moves.'
      : to === '4-6' ? 'Three weeks heavier at 4–6 reps teaches the lift to handle more weight; then come back to ' + R.lo + '–' + R.hi + '.'
      : 'Three weeks at ' + to.replace('-', '–') + ' reps changes the stimulus; then come back to ' + R.lo + '–' + R.hi + '.';
    out.push({ kind: 'reps', target: to + ' Reps', label: 'Switch to ' + to.replace('-', '–') + ' reps for three weeks', why: why });
    if (d && L.LIB) {
      var tok = o.tok, ok = function (x) { return !tok || (x.need || []).every(function (n) { return tok.indexOf(n) >= 0; }); };
      var FILL = /^(barbell|dumbbell|dumbbells|cable|machine|medium|grip|side|the|with|and|or)$/, mch = function (x) { return (x.need || []).every(function (n) { return n === 'cable' || /^mch:/.test(n); }); };
      var core = function (n) { return String(n).toLowerCase().split(/[^a-z]+/).filter(function (t) { return t && !FILL.test(t); }); }, mine = core(d.name);
      var sub = function (a, b) { return a.every(function (t) { return b.indexOf(t) >= 0; }); }, same = function (x) {   // the same lift under another name (or on the machine next to it)
        var c = core(x.name), eqNeed = (x.need || []).join() === (d.need || []).join();
        return (eqNeed && (sub(c, mine) || sub(mine, c))) || (sub(c, mine) && sub(mine, c) && mch(x) && mch(d));
      };
      var sim = function (x) { var c = core(x.name); return c.filter(function (t) { return mine.indexOf(t) >= 0; }).length / Math.max(c.length, mine.length, 1); };
      var c = L.LIB.filter(function (x) { return x.name !== d.name && x.role === d.role && x.m === d.m && !same(x) && !(o.avoid && o.avoid[x.name]) && ok(x); })
        .sort(function (a, b) { return (a.q || 0) - (b.q || 0) || sim(b) - sim(a) || (a.name < b.name ? -1 : 1); });
      if (c.length) out.push({ kind: 'swap', to: c[0].name, label: 'Swap to ' + c[0].name + ' for three to four weeks', why: 'Same kind of lift for the same muscle, a slightly different angle. Most people come back to ' + name + ' stronger.' });
    }
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);

(function () {
  'use strict';
  var SIC = window.SIC, T = window.SICTRAIN, P = window.SICPROG, L = window.SICLIB; if (!SIC || !T) return;
  var $ = SIC.$, h = SIC.h;
  SIC.cfg.def('nextWeights', true); SIC.cfg.def('plateauOn', true); SIC.cfg.def('plateauSnooze', {}); SIC.cfg.def('plateauSaid', {});

  function pk() { try { return activePartnerKey(); } catch (e) { return 'batman'; } }
  function list() { try { var r = appState.routines[appState.activeRoutineId]; return (r && r.days[appState.activeDay]) || []; } catch (e) { return []; } }
  function sess(ei) { try { return appState.currentSession[sessionKeyFor(ei)] || null; } catch (e) { return null; } }
  function cardio(ei) { var ex = list()[ei]; return !!(ex && ex.muscle === 'CARDIO') || !!(SIC.cardio && SIC.cardio.isAt && SIC.cardio.isAt(ei)); }
  function hist() { try { return appState.history || []; } catch (e) { return []; } }
  function entries(name, p) {
    var out = [], key = String(name || '').toLowerCase();
    hist().forEach(function (rec) { (rec.exercises || []).forEach(function (e) { if (String(e.exercise || '').toLowerCase() === key && (e.partner || 'batman') === p) out.push(e); }); });
    return out;                                                                    // (history is newest first, so these are too)
  }
  function def(name) { try { return L && L.byName ? L.byName(name) : null; } catch (e) { return null; } }
  function rangeOf(ex) { var d = def(ex.name); return T.range(ex.target, d && d.reps); }
  function F(p, f) { return p === 'robin' ? 'p2' + f.charAt(0).toUpperCase() + f.slice(1) : f; }
  function isDone(s, p) { return p === 'robin' ? !!s.p2Done : !!s.done; }
  function blank(v) { return v == null || String(v).trim() === ''; }
  function fw(w) { return String(Math.round(w * 10) / 10); }

  // ------------------------------------------------------------------ #39 next weights
  function suggest(ei, p) {
    p = p || pk();
    var ex = list()[ei]; if (!ex || cardio(ei)) return null;
    var R = rangeOf(ex); if (!R) return null;
    var d = def(ex.name), n = T.next(entries(ex.name, p), { range: R, step: T.step(ex.name, ex.muscle || (d && d.m), d && d.need) });
    if (n) n.range = R;
    var sore = n && !n.bw && SIC.bodymap && SIC.bodymap.soreFor ? SIC.bodymap.soreFor(ex.name, ex.muscle) : [];   // #78: a sore muscle goes lighter today
    if (sore.length) {
      var st = T.step(ex.name, ex.muscle || (d && d.m), d && d.need), lw = Math.max(st, Math.round(n.w * 0.8 / st) * st);
      n = { w: lw, r: n.r, kind: 'sore', range: R, from: n.w, sore: sore, why: 'Your ' + sore.map(function (g) { return g.toLowerCase(); }).join(' and ') + (sore.length > 1 ? ' are' : ' is') + ' sore: ' + fw(lw) + ' instead of ' + fw(n.w) + ' today, same reps. It keeps the groove without digging the hole deeper.' };
    }
    var rd = !sore.length && n && !n.bw && SIC.floor && SIC.floor.ready ? SIC.floor.ready() : null;          // #77 (0.21.0): a low readiness day goes to 90%
    if (rd && rd.s != null && rd.s < 60) {
      var st2 = T.step(ex.name, ex.muscle || (d && d.m), d && d.need), w9 = Math.max(st2, Math.round(n.w * 0.9 / st2) * st2);
      if (w9 < n.w) n = { w: w9, r: n.r, kind: 'ready', range: R, from: n.w, why: 'Readiness ' + rd.s + ' today: ' + fw(w9) + ' instead of ' + fw(n.w) + ', same reps. A light day still counts.' };
    }
    return n;
  }
  function chipText(n) { return n.bw ? '× ' + n.r : fw(n.w) + ' × ' + n.r; }
  function fill(ei) {
    var p = pk(), d = sess(ei), n = suggest(ei, p);
    if (!d || !n) return null;
    var wk = F(p, 'weight'), rk = F(p, 'reps'), undo = [], changed = 0;
    d.sets.forEach(function (s) {
      if (s.type === 'Warmup' || isDone(s, p)) return;
      var u = { s: s, w: s[wk], r: s[rk] };
      if (!n.bw && blank(s[wk])) { s[wk] = fw(n.w); changed++; }
      if (blank(s[rk])) { s[rk] = String(n.r); changed++; }
      undo.push(u);
    });
    if (!changed) { SIC.toast(n.why); return n; }
    saveState(); try { renderExercises(); } catch (e) {}
    SIC.toast(n.why, 'Undo', function () { undo.forEach(function (u) { u.s[wk] = u.w; u.s[rk] = u.r; }); saveState(); try { renderExercises(); } catch (e) {} });
    SIC.emit('train:filled', { ei: ei, next: n });
    return n;
  }

  // ------------------------------------------------------------------ #100 plateau buster
  function points(name, p) { var s = P && P.series ? P.series(hist(), name, { partner: p, metric: 'e1rm', max: 40 }) : null; return s && s.mode === 'weight' ? s.pts : null; }
  function plateau(name, p) {
    p = p || pk();
    if (SIC.cfg.get('plateauOn') === false) return null;
    var sn = SIC.cfg.get('plateauSnooze') || {}; if (sn[p + '|' + name] && Date.now() - sn[p + '|' + name] < 21 * 864e5) return null;
    return T.stall(points(name, p));
  }
  function inRoutine() { var o = {}; try { var r = appState.routines[appState.activeRoutineId]; Object.keys(r.days).forEach(function (k) { r.days[k].forEach(function (e) { o[e.name] = 1; }); }); } catch (e) {} return o; }
  function tokens() { try { var w = SIC.cfg.get('wizLast'); return w && w.tok && w.tok.length ? w.tok : null; } catch (e) { return null; } }
  function fixesFor(name) {
    var ex = null; list().forEach(function (e) { if (e.name === name) ex = e; });
    var d = def(name);
    return T.fixes(name, { lib: L, range: T.range(ex ? ex.target : '', d && d.reps) || { lo: 8, hi: 12 }, tok: tokens(), avoid: inRoutine() });
  }
  function stalledAll(p) {                                                        // every lift in the history that has stalled, worst first
    p = p || pk();
    var names = {}, out = [];
    hist().slice(0, 120).forEach(function (rec) { (rec.exercises || []).forEach(function (e) { if ((e.partner || 'batman') === p && e.muscle !== 'CARDIO') names[e.exercise] = 1; }); });
    Object.keys(names).forEach(function (n) { var s = plateau(n, p); if (s) out.push({ name: n, st: s }); });
    return out.sort(function (a, b) { return b.st.sessions - a.st.sessions; });
  }
  function forEachInRoutine(name, fn) { try { var r = appState.routines[appState.activeRoutineId]; Object.keys(r.days).forEach(function (k) { r.days[k].forEach(function (e) { if (e.name === name) fn(e); }); }); } catch (e) { SIC.err(e, 'plateau apply'); } }
  function snooze(name) { var sn = Object.assign({}, SIC.cfg.get('plateauSnooze') || {}); sn[pk() + '|' + name] = Date.now(); SIC.cfg.set('plateauSnooze', sn); }
  function apply(name, fx) {
    var undo = [];
    if (fx.kind === 'reps') forEachInRoutine(name, function (e) { undo.push([e, 'target', e.target]); e.target = fx.target; });
    if (fx.kind === 'swap') forEachInRoutine(name, function (e) { undo.push([e, 'name', e.name]); e.name = fx.to; if (!e.swappedFrom) e.swappedFrom = name; });
    if (!undo.length) { SIC.toast('That lift isn\'t in your current routine.'); return false; }
    snooze(name); snooze(fx.kind === 'swap' ? fx.to : name);
    saveState(); try { renderExercises(); } catch (e) {}
    SIC.toast(fx.kind === 'swap' ? name + ' → ' + fx.to + ' in your routine.' : name + ': ' + fx.target.toLowerCase() + ' for now.', 'Undo', function () { undo.forEach(function (u) { u[0][u[1]] = u[2]; }); saveState(); try { renderExercises(); } catch (e) {} });
    SIC.emit('train:plateau', { name: name, fix: fx });
    return true;
  }
  function openPlateau(name) {
    var st = plateau(name) || T.stall(points(name, pk())), fx = fixesFor(name), id = 'sicPlateau';
    if (!st) { SIC.toast(name + ' isn\'t stuck. Keep going.'); return false; }
    var html = '<div class="space-y-3"><div class="flex gap-2.5 items-start"><img src="sic/sics-still.png" alt="" class="sic-ins-sics"><p class="text-xs leading-snug"><b>' + h(name) + '</b> hasn\'t beaten its best (estimated ' + Math.round(st.best) + ' lb) in ' + st.sessions + ' workouts. That\'s a plateau, not a verdict. Pick one:</p></div>' +
      fx.map(function (f, i) { return '<button type="button" class="w-full text-left themed-card border rounded-xl p-3 sic-platfix" data-platfix="' + i + '"><b class="text-sm block">' + h(f.label) + '</b><small class="text-[11px] muted block mt-0.5">' + h(f.why) + '</small></button>'; }).join('') +
      '<button type="button" class="w-full text-xs font-bold muted py-2" data-platfix="no">Not now (I\'ll ask again in three weeks)</button></div>';
    SIC.modal(id, 'Stuck on ' + name, html); SIC.openModal(id);
    $(id).querySelectorAll('[data-platfix]').forEach(function (b) {
      b.onclick = function () { var v = b.getAttribute('data-platfix'); SIC.closeModal(id); if (v === 'no') { snooze(name); SIC.toast('Okay. Three weeks.'); try { renderExercises(); } catch (e) {} } else apply(name, fx[+v]); };
    });
    return true;
  }

  // ------------------------------------------------------------------ the chips on each card (next to Warm-ups)
  function chips() {
    var p = pk(), on = SIC.cfg.get('nextWeights') !== false;
    document.querySelectorAll('#exerciseCardsContainer .sic-addset').forEach(function (box) {
      var old = box.querySelectorAll('[data-next],[data-plat]'); Array.prototype.forEach.call(old, function (b) { b.remove(); });
      var ab = box.querySelector('button[onclick^="addSet("]'), m = ab && /addSet\((\d+)\)/.exec(ab.getAttribute('onclick') || ''); if (!m) return;
      var ei = +m[1], d = sess(ei), ex = list()[ei]; if (!d || !ex || cardio(ei)) return;
      if (on && d.sets.some(function (s) { return s.type !== 'Warmup' && !isDone(s, p); })) {
        var n = suggest(ei, p);
        if (n) {
          var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-next', ei); b.className = 'text-xs font-black flex items-center gap-1 themed-accent-text px-3 py-1.5 sic-nextbtn sic-next-' + n.kind;
          b.title = n.why; b.setAttribute('aria-label', 'Next: ' + chipText(n) + '. ' + n.why);
          b.innerHTML = '<i class="fa-solid ' + (n.kind === 'add' ? 'fa-arrow-trend-up' : n.kind === 'drop' ? 'fa-arrow-rotate-left' : 'fa-bullseye') + '"></i> ' + h(chipText(n));
          box.appendChild(b);
        }
      }
      if (plateau(ex.name, p)) {
        var s = document.createElement('button'); s.type = 'button'; s.setAttribute('data-plat', ex.name); s.className = 'text-xs font-black flex items-center gap-1 px-3 py-1.5 sic-platbtn';
        s.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Stalled'; s.setAttribute('aria-label', ex.name + ' has stalled: see two fixes');
        box.appendChild(s);
      }
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-next],[data-plat]') : null; if (!b) return;
    e.preventDefault();
    if (b.hasAttribute('data-next')) fill(+b.getAttribute('data-next')); else openPlateau(b.getAttribute('data-plat'));
  });
  var _re = window.renderExercises;
  if (typeof _re === 'function') window.renderExercises = function () { var r = _re.apply(this, arguments); try { chips(); } catch (e) { SIC.err(e, 'train chips'); } return r; };

  // Sics brings a plateau up once (per lift, per plateau) when its card is on today's list
  function mention() {
    if (!SIC.quip || SIC.cfg.get('plateauOn') === false) return;
    var said = Object.assign({}, SIC.cfg.get('plateauSaid') || {}), p = pk(), hit = null;
    list().some(function (ex) { var s = plateau(ex.name, p); if (s && said[p + '|' + ex.name] !== s.since) { hit = { ex: ex, s: s }; return true; } return false; });
    if (!hit) return;
    if (SIC.quip(hit.ex.name + ' has been stuck for ' + hit.s.sessions + ' workouts. I have two fixes; tap Stalled on its card.')) { said[p + '|' + hit.ex.name] = hit.s.since; SIC.cfg.set('plateauSaid', said); }
  }
  SIC.on('tab', function (t) { if (t === 'log' || t === 'workout') setTimeout(mention, 4000); });

  // ------------------------------------------------------------------ #58 records wall: Sics's reaction on every record
  var PRL = 'sic_prlines';
  function prStore() { try { return JSON.parse(localStorage.getItem(PRL) || '{}') || {}; } catch (e) { return {}; } }
  var PR_LINES = ['New number. Frame it.', 'That bar didn\'t know what hit it.', 'I logged it twice to be sure. It\'s real.', 'Record. I\'m acting calm. I\'m not calm.', 'The old record called. It wants a rematch.', 'Heavier than last time. That\'s the whole job.', 'Put that one on the wall.', 'Write the date down. You\'ll want it later.', 'Clean. Heavy. Yours.', 'The plates are filing a complaint.'];
  function hashOf(s) { var x = 0, i; for (i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return Math.abs(x); }
  function prLine(name, p, ts) {
    var k = (p || 'batman') + '|' + name, st = prStore()[k];
    if (st && st.length) { var m = st.filter(function (x) { return !ts || x.ts === ts; }).pop() || st[st.length - 1]; return { line: m.line, said: true }; }
    return { line: PR_LINES[hashOf(k + (ts || '')) % PR_LINES.length], said: false };
  }
  SIC.on('workout:finished', function (rec) {
    try {
      var prs = (rec && rec.exercises || []).filter(function (e) { return e.pr; }); if (!prs.length) return;
      var st = prStore(), first = null;
      prs.forEach(function (e) {
        var k = (e.partner || 'batman') + '|' + e.exercise, line = PR_LINES[Math.floor(Math.random() * PR_LINES.length)];
        if (e.pr.prev > 0) line = e.exercise + ': ' + fw(e.pr.weight) + ', up from ' + fw(e.pr.prev) + '. ' + line;
        (st[k] = st[k] || []).push({ ts: rec.ts || Date.now(), w: e.pr.weight, r: e.pr.reps, line: line });
        if (st[k].length > 20) st[k] = st[k].slice(-20);
        if (!first) first = line;
      });
      localStorage.setItem(PRL, JSON.stringify(st));
      if (first) setTimeout(function () { if (SIC.quip) SIC.quip(first); }, 3200);
    } catch (e) { SIC.err(e, 'pr lines'); }
  });
  function raises(name, p) {                                                       // every workout that raised this record, oldest first
    var out = [];
    hist().forEach(function (rec) { (rec.exercises || []).forEach(function (e) { if (e.exercise === name && (e.partner || 'batman') === p && e.pr) out.push({ ts: rec.ts || Date.parse(rec.date) || 0, w: e.pr.weight, r: e.pr.reps, prev: e.pr.prev }); }); });
    return out.sort(function (a, b) { return a.ts - b.ts; });
  }
  function dstr(ts) { return ts ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''; }
  function wallDecorate(container) {
    var p = appState.recordsPartner || 'batman';
    Array.prototype.forEach.call(container.querySelectorAll('.record-card'), function (c) {
      if (c.querySelector('.sic-rw')) return;
      var nm = c.querySelector('.text-\\[11px\\].font-black'), name = nm ? nm.textContent.replace(/\s+/g, ' ').trim() : ''; if (!name) return;
      var bk = appState.personalRecords[p] || {}; if (!bk[name]) Object.keys(bk).forEach(function (k) { if (name.indexOf(k) === 0) name = k; });
      var rec = bk[name] || {}, s = P && P.series ? P.series(hist(), name, { partner: p, metric: 'e1rm' }) : null, L1 = prLine(name, p, rec.ts);
      var el = document.createElement('div'); el.className = 'sic-rw';
      el.innerHTML = (s ? '<div class="sic-rw-c">' + P.svg(s, { w: 140, h: 28, trend: false }) + '</div>' : '') + '<div class="sic-rw-q"><img src="sic/sics-still.png" alt=""><span>' + h(L1.line) + '</span></div>';
      c.appendChild(el); c.setAttribute('data-wall', name); c.setAttribute('role', 'button'); c.tabIndex = 0;
    });
  }
  function wall(name) {
    var p = appState.recordsPartner || 'batman', R = raises(name, p), rec = (appState.personalRecords[p] || {})[name] || {}, s = P && P.series ? P.series(hist(), name, { partner: p, metric: 'e1rm', max: 40 }) : null, id = 'sicWall';
    if (!R.length && rec.weight) R = [{ ts: rec.ts, w: rec.weight, r: rec.reps, prev: 0 }];
    var html = '<div class="space-y-3 sic-wall"><div class="text-center"><div class="sic-wall-cup"><i class="fa-solid fa-trophy"></i></div><div class="text-3xl font-black themed-accent-text">' + fw(rec.weight || 0) + ' <small class="text-xs muted">lb</small></div><div class="text-xs muted">' + (rec.reps ? '× ' + rec.reps + ' reps · ' : '') + h(dstr(rec.ts)) + '</div></div>' +
      (s ? '<div class="sic-wall-chart">' + P.svg(s, { w: 300, h: 70 }) + '<div class="text-[10px] muted">' + h(P.say(s)) + (P.forecast(s) ? '. ' + h(P.forecast(s)) : '') + '</div></div>' : '') +
      '<div class="text-[11px] font-black uppercase tracking-widest muted">Every time it went up</div><ol class="sic-wall-list">' + R.slice().reverse().map(function (x) { var q = prLine(name, p, x.ts); return '<li><b>' + fw(x.w) + ' × ' + (x.r || '?') + '</b> <small class="muted">' + h(dstr(x.ts)) + (x.prev ? ' · up from ' + fw(x.prev) : '') + '</small><div class="sic-rw-q"><img src="sic/sics-still.png" alt=""><span>' + h(q.line) + '</span></div></li>'; }).join('') + '</ol></div>';
    SIC.modal(id, name, html); SIC.openModal(id);
    return R.length;
  }
  if (typeof window.renderRecordsView === 'function') {
    var _rv = window.renderRecordsView;
    window.renderRecordsView = function (container) { var r = _rv.apply(this, arguments); try { wallDecorate(container); } catch (e) { SIC.err(e, 'records wall'); } return r; };
  }
  document.addEventListener('click', function (e) { var c = e.target.closest ? e.target.closest('[data-wall]') : null; if (c) wall(c.getAttribute('data-wall')); });

  // ------------------------------------------------------------------ Insights card, Sics's words, settings
  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(function (p, card) {
    if (p === 'all' || SIC.cfg.get('plateauOn') === false) return '';
    var S = stalledAll(p); if (!S.length) return '';
    return card('Stalled lifts', 'fa-triangle-exclamation', '<p class="text-xs">These haven\'t beaten their best in a while. Each one has two fixes.</p>' +
      S.slice(0, 5).map(function (x) { return '<button type="button" class="w-full flex justify-between items-center text-left text-xs py-1.5 border-b sic-ins-plat" data-plat="' + h(x.name) + '"><b>' + h(x.name) + '</b><span class="muted">' + x.st.sessions + ' workouts · best ' + Math.round(x.st.best) + '</span></button>'; }).join(''), ' data-ins="plateau"');
  });
  if (SIC.ai && SIC.ai.more && SIC.ai.more.context) SIC.ai.more.context(function () {
    var out = [], S = stalledAll();
    var nx = list().map(function (ex, i) { var n = suggest(i); return n ? ex.name + ' ' + (n.bw ? n.r + ' reps' : fw(n.w) + ' lb × ' + n.r) : ''; }).filter(Boolean);
    if (nx.length) out.push('TODAY\'S SUGGESTED NUMBERS (the Next chip on each card, from last time and how hard it felt): ' + nx.join('; ') + '.');
    if (S.length) out.push('STALLED LIFTS (no new best in 4+ workouts; the Stalled button on the card offers two fixes): ' + S.map(function (x) { return x.name + ' (' + x.st.sessions + ' workouts)'; }).join(', ') + '.');
    return out.join('\n');
  });
  function ready() {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'nextw', re: /\b(what (weight|should i (lift|use|do|go for))|next weights?|how (much|heavy) (should|do) i (lift|go)|suggest(ed)? weights?)\b/, run: function () {
      var nx = list().map(function (ex, i) { var n = suggest(i); return n ? ex.name + ': ' + (n.bw ? n.r + ' reps' : fw(n.w) + ' × ' + n.r) : ''; }).filter(Boolean);
      if (!nx.length) return { say: 'Nothing to go on yet. Log this one honestly and I\'ll have numbers for you next time.' };
      return { say: 'Today: ' + nx.slice(0, 5).join(', ') + '. Tap the number on a card and I fill it in.' };
    } }, 'help');
    add({ id: 'plateau', re: /\b(plateau|stalled|stuck on|not (getting|going) (up|stronger)|stopped progressing|can'?t (get|go) (past|over))\b/, run: function () {
      var S = stalledAll();
      if (!S.length) return { say: 'Nothing\'s stuck. Every lift has beaten its best in the last few workouts. Annoying for me, good for you.' };
      setTimeout(function () { openPlateau(S[0].name); }, 500);
      return { say: S.length === 1 ? S[0].name + ' is stuck: ' + S[0].st.sessions + ' workouts without a new best. Here are two ways out.' : S.map(function (x) { return x.name + ' (' + x.st.sessions + ' workouts)'; }).join(', ') + ' are stuck. Two ways out for ' + S[0].name + ' first.' };
    } }, 'help');
  }
  setTimeout(ready, 0);

  SIC.settings.group({ id: 'train20', page: 'workout', title: 'Smarter training', icon: 'fa-brain', rows: [
    { key: 'nextWeights', type: 'toggle', label: 'Suggested next weights', def: true, help: 'A chip next to Warm-ups on each card suggests today\'s weight and reps, worked out from last time and how hard it felt. Tap it to fill the empty sets (Undo puts them back).', onChange: function () { try { renderExercises(); } catch (e) {} } },
    { key: 'plateauOn', type: 'toggle', label: 'Spot stalled lifts', def: true, help: 'When a lift hasn\'t beaten its best in four workouts over two weeks, its card says Stalled and Sics offers two fixes.', onChange: function () { try { renderExercises(); } catch (e) {} } }
  ] });

  SIC.train = { suggest: suggest, fill: fill, plateau: plateau, stalled: stalledAll, fixes: fixesFor, apply: apply, openPlateau: openPlateau, wall: wall, prLine: prLine, raises: raises };
})();
