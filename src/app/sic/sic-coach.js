/* ============================================================================================
   SIC coach (v0.15.0): Sics, the little floating robot, as a coach that can also drive the app.
     - he floats at the edge of the screen (drag him anywhere, tap him to talk); Settings > Sics hides him or lets him speak up once a day
     - you can tap a question or type one: "How am I doing?", "What should I train today?", "Show me my records", "Review my analytics", "Open History",
       "Push the rest timer", "Take me to settings", "Build me a routine", "Show me around"
     - when the answer lives somewhere in the app he flies over to it, rings it, taps it and opens it for you: the tabs, the Rest Timers button, Settings,
       the muscle chart and weekly sets on Analytics, your last workout in History, the Routine builder
     - he reads your own history on this phone (workouts, sets, muscles, records) to say what is under-trained, how consistent you have been and what you beat last
     HONEST NOTE: he is not an online chatbot and nothing leaves the phone. He is a set of plain rules over your own numbers plus the words he recognises; for anything else he says
     so and offers what he can do. Rules and numbers are in this file and are tested (tests/v0150_coach_test.js).
   SIC.coach: open() close() isOpen() ask(text) intents() stats() suggest() records() review() goTab(name) fly(el, o) poke(el) say(text, o) stop() status() dock(on)
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5;
  SIC.cfg.def('installAsk', ''); SIC.cfg.def('installAskAt', 0); SIC.cfg.def('coachOn', true); SIC.cfg.def('coachTips', true); SIC.cfg.def('coachPos', null); SIC.cfg.def('coachWander', true); SIC.cfg.def('coachTipDay', ''); SIC.cfg.def('seenVersion', ''); SIC.cfg.def('coachFan', true);

  var SW = 84, SH = 102;                                                          // the same size as the Sics in the first-run walkthrough
  var S = { dock: null, panel: null, ring: null, say: null, sics: null, open: false, guide: 0, token: 0, pos: null, flip: false, msgs: [], kind: '', clickT: 0, tipT: 0, drag: null };
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, reduced() ? Math.min(ms, 30) : ms); }); }
  function vw() { return window.innerWidth; } function vh() { return window.innerHeight; }

  // ------------------------------------------------------------------ what the coach knows (all from appState.history on this phone)
  function hist() { try { return (typeof appState !== 'undefined' && appState && appState.history) || []; } catch (e) { return []; } }
  function tsOf(rec) { var t = 0; try { t = typeof window.historyTs === 'function' ? window.historyTs(rec) : rec.ts; } catch (e) { t = rec && rec.ts; } return t || 0; }
  function ago(ts) { var d = Math.floor((Date.now() - ts) / DAY); return !ts ? 'never' : d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? d + ' days ago' : Math.round(d / 7) + ' weeks ago'; }
  var MAJOR = [['CHEST', 'chest'], ['BACK', 'back'], ['SHOULDERS', 'shoulders'], ['QUADS', 'quads'], ['HAMSTRINGS', 'hamstrings'], ['GLUTES', 'glutes'], ['BICEPS', 'biceps'], ['TRICEPS', 'triceps'], ['CORE', 'abs and core']];
  function groups(range) {
    var out = {}, R = null, i;
    try { if (SIC.analytics && SIC.analytics.crunch) R = SIC.analytics.crunch({ range: range || '30', measure: 'sets', help: true, warm: false, partner: 'all' }); } catch (e) { R = null; }
    for (i = 0; i < MAJOR.length; i++) out[MAJOR[i][0]] = { sets: 0, last: 0 };
    if (R) {
      Object.keys(R.dir || {}).forEach(function (g) { if (out[g]) out[g].sets = R.dir[g]; });
      (R.rows || []).forEach(function (r) { if (r.main && out[r.g] && r.ts > out[r.g].last) out[r.g].last = r.ts; });
    }
    return out;
  }
  function lastTrained(g) {                                                       // all time, so "never" really means never
    var R = null, best = 0;
    try { R = SIC.analytics.crunch({ range: 'all', measure: 'sets', help: true, warm: false, partner: 'all' }); } catch (e) {}
    if (R) (R.rows || []).forEach(function (r) { if (r.main && r.g === g && r.ts > best) best = r.ts; });
    return best;
  }
  function stats() {
    var H = hist(), now = Date.now(), n7 = 0, n30 = 0, last = 0, sets30 = 0, days = {}, wk = {}, i, t, w, streak = 0, k;
    H.forEach(function (rec) {
      t = tsOf(rec); if (!t) return; if (t > last) last = t;
      if (now - t <= 7 * DAY) n7++; if (now - t <= 30 * DAY) { n30++; (rec.exercises || []).forEach(function (e) { sets30 += (e.sets || []).filter(function (s) { return s.type !== 'Warmup'; }).length; }); }
      days[Math.floor(t / DAY)] = 1; w = Math.floor((now - t) / (7 * DAY)); wk[w] = (wk[w] || 0) + 1;
    });
    for (k = 0; wk[k] >= 2 || (k === 0 && wk[1] >= 2); k++) { if (wk[k] >= 2) streak++; else if (k === 0) continue; else break; }
    return { total: H.length, n7: n7, n30: n30, last: last, daysSince: last ? Math.floor((now - last) / DAY) : null, sets30: sets30, perWeek: Math.round(n30 / (30 / 7) * 10) / 10, streakWeeks: streak };
  }
  function records() {                                                            // top sets that beat everything before them, newest first
    var H = hist().slice().sort(function (a, b) { return tsOf(a) - tsOf(b); }), best = {}, out = [], now = Date.now();
    H.forEach(function (rec) {
      (rec.exercises || []).forEach(function (e) {
        var name = e.exercise || e.name, top = SIC.data && SIC.data.topSet ? SIC.data.topSet(e) : null, key;
        if (!name || !top) return; key = (e.partner || 'batman') + '|' + name;
        if (best[key] !== undefined && top.weight > best[key].weight) out.push({ name: name, weight: top.weight, reps: top.reps, prev: best[key].weight, ts: tsOf(rec) });
        if (best[key] === undefined || top.weight > best[key].weight) best[key] = top;
      });
    });
    out.sort(function (a, b) { return b.ts - a.ts; });
    return { recent: out.filter(function (r) { return now - r.ts <= 45 * DAY; }), all: out };
  }
  function suggest() {                                                            // which muscles are due
    var G = groups('30'), arr = [], i, g, none = hist().length === 0;
    if (none) return { none: true, picks: [], text: 'I have nothing to go on yet. Log your first workout and I can start suggesting what to train next.' };
    MAJOR.forEach(function (m) { var o = G[m[0]], l = o.last || lastTrained(m[0]); arr.push({ g: m[0], name: m[1], sets: o.sets, last: l, days: l ? Math.floor((Date.now() - l) / DAY) : 999 }); });
    arr.sort(function (a, b) { return (a.sets - b.sets) || (b.days - a.days); });
    var picks = arr.slice(0, 2), txt = picks.map(function (p) { return p.name + (p.last ? ' (last trained ' + ago(p.last) + ', ' + Math.round(p.sets * 10) / 10 + ' sets this month)' : ' (nothing logged yet)'); });
    var s = stats();
    return { none: false, picks: picks, all: arr, text: 'Going by the last 30 days, ' + txt.join(' and ') + ' ' + (picks.length > 1 ? 'are' : 'is') + ' due the most attention.' + (s.daysSince !== null && s.daysSince >= 4 ? ' It has been ' + s.daysSince + ' days since your last workout, so any session helps.' : '') };
  }
  function review() {
    var s = stats(), sg = suggest(), r = records(), lines = [], top = null, G;
    if (!s.total) return { text: 'There is nothing to review yet. Log a workout and tick DONE on your sets, and Analytics will fill in.', empty: true };
    lines.push('You have logged ' + s.total + ' workout' + (s.total === 1 ? '' : 's') + ': ' + s.n7 + ' in the last 7 days and ' + s.n30 + ' in the last 30 (about ' + s.perWeek + ' a week).');
    G = groups('30'); MAJOR.forEach(function (m) { if (!top || G[m[0]].sets > top.sets) top = { name: m[1], sets: G[m[0]].sets }; });
    if (top && top.sets > 0) lines.push('Most of your sets go to ' + top.name + ' (' + Math.round(top.sets * 10) / 10 + ' sets this month).');
    lines.push(sg.none ? '' : 'Lagging: ' + sg.picks.map(function (p) { return p.name; }).join(' and ') + '.');
    if (r.recent.length) lines.push('Newest record: ' + r.recent[0].name + ' ' + r.recent[0].weight + ' x ' + r.recent[0].reps + ' (was ' + r.recent[0].prev + ').');
    return { text: lines.filter(Boolean).join(' '), stats: s, sg: sg, rec: r };
  }

  // ------------------------------------------------------------------ the picture, the flight and the ring
  function build() {
    if (S.dock) return;
    var d = document.createElement('div'); d.id = 'sicCoach'; d.className = 'sic-co-dock hidden'; d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'Sics, your coach. Tap to talk.'); d.tabIndex = 0;
    d.innerHTML = '<div class="sic-co-sics"></div><div class="sic-co-say themed-card hidden" data-say></div>';
    document.body.appendChild(d); S.dock = d; S.sics = d.querySelector('.sic-co-sics'); S.say = d.querySelector('[data-say]');
    var r = document.createElement('div'); r.id = 'sicCoachRing'; r.className = 'sic-co-ring hidden'; document.body.appendChild(r); S.ring = r;
    var p = document.createElement('div'); p.id = 'sicCoachPanel'; p.className = 'sic-co-panel hidden themed-card'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Sics the coach');
    p.innerHTML = '<div class="sic-co-head"><b>Sics</b><span class="muted text-xs" data-sub>your coach, from your own numbers</span><button type="button" data-x aria-label="Close" class="sic-co-x">✕</button></div>' +
      '<div class="sic-co-log" data-log aria-live="polite"></div><div class="sic-co-chips" data-chips></div>' +
      '<form class="sic-co-form" data-form><input type="text" class="themed-input border" data-in placeholder="Ask me or tell me where to go" autocomplete="off" maxlength="500"><button type="submit" class="themed-accent-bg">Go</button></form>';
    document.body.appendChild(p); S.panel = p;
    p.querySelector('[data-x]').addEventListener('click', function () { close(); });
    p.querySelector('[data-form]').addEventListener('submit', function (e) { e.preventDefault(); var i = p.querySelector('[data-in]'), v = i.value.trim(); if (v) { i.value = ''; ask(v, true); } });
    p.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-q]') : null; if (b) ask(b.getAttribute('data-q'), true); });
    S.say.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-sayq]') : null; e.stopPropagation(); if (b) { var q = b.getAttribute('data-sayq'); if (q === '__stop') stop(); else if (q === '__x') hideSay(); else if (q === '__talk') open(); else if (q === '__off') { SIC.cfg.set('coachTips', false); hideSay(); } else if (q.indexOf('__inst') === 0) instAct(q); else ask(q, true); } else if (!S.guide) hideSay(); });
    dragSetup(d);
    window.addEventListener('resize', function () { if (S.dock && !S.guide) placeDock(); });
    if (SIC.back) SIC.back.add('sicCoachPanel', function () { if (S.open) close(); else if (S.guide) stop(); });
    sprite('idle'); placeDock(); watchKbd();
  }
  var FILES = { idle: ['sics-idle.webp', 'sics-still.png'], look: ['sics-look.webp', 'sics-look-still.png'], click: ['sics-click.webp', 'sics-still.png'] };
  var PRE = {};
  function preload(src) { if (!PRE[src]) { var i = new Image(); i.src = src; PRE[src] = (i.decode ? i.decode() : Promise.resolve()).catch(function () {}).then(function () { return i; }); } return PRE[src]; }
  function sprite(kind) {                                                        // 0.15.3: one picture, re-pointed only once the next animation is decoded; the float sits on its own wrapper
    if (!S.sics || S.kind === kind) return;
    var src = 'sic/' + FILES[kind][reduced() ? 1 : 0], fl = S.sics.querySelector('.fl'), bob, im;
    S.kind = kind;
    if (!fl) {
      fl = document.createElement('span'); fl.className = 'fl' + (S.flip ? ' on' : ''); bob = document.createElement('span'); bob.className = 'bob';
      im = document.createElement('img'); im.alt = ''; im.width = SW; im.height = SH; im.draggable = false; im.src = src;
      bob.appendChild(im); fl.appendChild(bob); S.sics.innerHTML = ''; S.sics.appendChild(fl); preload(src);
      Object.keys(FILES).forEach(function (k) { preload('sic/' + FILES[k][reduced() ? 1 : 0]); });
      return;
    }
    if (SIC.rig && SIC.rig.on() && SIC.rig.play(kind)) return;                     // 0.18.0: his rig plays the frames itself (faces and props stay in step)
    im = fl.querySelector('img:not(.sic-talkimg)');
    preload(src).then(function () { if (S.kind === kind && im.getAttribute('src') !== src) im.src = src; });
  }
  function faceTo(tx, cx) { var d = tx - cx; if (Math.abs(d) > 14 || S.flip === undefined) face(d < 0); }   // a dead zone: a target right above or below him never makes him flip back and forth
  function face(flip) { S.flip = !!flip; var sp = S.sics && S.sics.querySelector('.fl'); if (sp) sp.classList.toggle('on', S.flip); }
  function defaultPos() { return { x: vw() - SW - 8, y: Math.round(vh() * 0.58) }; }
  function placeDock() {
    if (S.park) { S.pos = { x: S.park.x, y: S.park.y }; S.dock.style.transform = 'translate(' + Math.round(S.pos.x) + 'px,' + Math.round(S.pos.y) + 'px)'; return; }   // 0.19.0: parked out of a game's way
    var p = S.pos || SIC.cfg.get('coachPos') || defaultPos();
    if (p.fx !== undefined) p = { x: p.fx * (vw() - SW), y: p.fy * (vh() - SH) };
    S.pos = { x: Math.max(0, Math.min(vw() - SW, p.x)), y: Math.max(40, Math.min(vh() - SH - 60, p.y)) };
    S.dock.style.transform = 'translate(' + Math.round(S.pos.x) + 'px,' + Math.round(S.pos.y) + 'px)';
    face(S.pos.x + SW / 2 > vw() / 2);                                            // the pictures face right: turn him round when he is on the right, so he always looks in at the screen
    if (S.say && !S.say.classList.contains('hidden')) bubbleSide();
  }
  function bubbleSide() {                                                          // the speech bubble goes where there is room: left of him, right of him, or above / below
    var b = S.say; if (!b || !S.pos) return; b.style.left = b.style.right = b.style.top = b.style.bottom = 'auto';
    if (S.park) { var pw = b.offsetWidth || 214, k = S.park.k; b.style.left = (S.pos.x - pw - 6 >= 4 ? -pw - 6 : SW * k + 6) + 'px'; b.style.top = '0px'; b.setAttribute('data-side', 'beside'); return; }   // 0.19.0: parked: beside him, in his corner
    var bw = b.offsetWidth || 214, bh = b.offsetHeight || 60, x = S.pos.x, y = S.pos.y, W = vw(), Hh = vh(), side;
    if (x - bw - 6 >= 4) b.style.left = (-bw - 6) + 'px';
    else if (x + SW + 6 + bw <= W - 4) b.style.left = (SW + 6) + 'px';
    else b.style.left = (Math.max(4, Math.min(W - bw - 4, x - 40)) - x) + 'px';
    if (x - bw - 6 >= 4 || x + SW + 6 + bw <= W - 4) { b.style.top = Math.max(-y + 44, Math.min(SH - bh, Hh - y - bh - 60)) + 'px'; side = 'beside'; }
    else {
      var rg = S.ring && !S.ring.classList.contains('hidden') ? S.ring.getBoundingClientRect() : null, canUp = y - bh - 6 >= 44, canDn = y + SH + 6 + bh <= Hh - 4, hitUp = rg && (y - bh - 6 < rg.bottom && y - 6 > rg.top), hitDn = rg && (y + SH + 6 < rg.bottom && y + SH + 6 + bh > rg.top);
      if (canUp && !hitUp) side = 'above'; else if (canDn && !hitDn) side = 'below'; else side = canUp ? 'above' : 'below';
      b.style.top = side === 'above' ? (-bh - 6) + 'px' : (SH + 6) + 'px';
    }
    b.setAttribute('data-side', side);
  }
  function dragSetup(d) {
    var sx, sy, ox, oy, moved, id, trail = [];
    d.addEventListener('pointerdown', function (e) { if (S.park) unparkGame(true); if (S.guide || S.fling || (e.target.closest && e.target.closest('[data-say]'))) return; moved = false; sx = e.clientX; sy = e.clientY; ox = S.pos.x; oy = S.pos.y; id = e.pointerId; trail = [{ t: Date.now(), x: e.clientX, y: e.clientY }]; swingReset(); try { d.setPointerCapture(id); } catch (x) {} S.drag = true; });
    d.addEventListener('pointermove', function (e) { if (S.drag) { trail.push({ t: Date.now(), x: e.clientX, y: e.clientY }); if (trail.length > 6) trail.shift(); swingMove(e.clientX, e.clientY); } });
    d.addEventListener('pointermove', function (e) { if (!S.drag) return; if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 8) moved = true; if (moved) { d.classList.add('drag'); S.pos = { x: Math.max(0, Math.min(vw() - SW, ox + e.clientX - sx)), y: Math.max(40, Math.min(vh() - SH - 60, oy + e.clientY - sy)) }; d.style.transform = 'translate(' + Math.round(S.pos.x) + 'px,' + Math.round(S.pos.y) + 'px)'; face(S.pos.x + SW / 2 > vw() / 2); } });
    function up() {
      if (!S.drag) return; S.drag = false; d.classList.remove('drag');
      var a = trail[0], b = trail[trail.length - 1], dt = a && b ? Math.max(1, b.t - a.t) : 1, vx = a && b ? (b.x - a.x) / dt : 0, vy = a && b ? (b.y - a.y) / dt : 0;     // 0.17.0: let go while moving fast and he flies
      var sw = swingEnd();                                                            // 0.21.1: swung round in circles first? a faster throw with spin on it
      if (moved && b && Date.now() - b.t < 90 && Math.sqrt(vx * vx + vy * vy) > (sw ? 0.6 : 0.9) && !reduced() && SIC.cfg.get('coachFling') !== false) { fling(vx, vy, sw); return; }
      if (sw) spinDown();
      try { SIC.cfg.set('coachPos', { fx: S.pos.x / Math.max(1, vw() - SW), fy: S.pos.y / Math.max(1, vh() - SH) }); } catch (x) {} if (!moved) tapped();
    }
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', function () { S.drag = false; if (swingEnd()) spinDown(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapped(); } });
  }
  // 0.21.1: swing him round in quick circles before you let go (the curveball trick): he spins and shimmers, and the throw gets a boost and some english
  //   the turning of the finger's path is added up over the last ~0.9 s; one full loop at speed charges him, each extra loop charges him more (3 at most)
  var SW8 = { pts: [], turns: [], lastA: null, lvl: 0, dir: 0, raf: 0, ang: 0 };
  function swingReset() { SW8.pts = []; SW8.turns = []; SW8.lastA = null; SW8.lvl = 0; SW8.dir = 0; }
  function swingMove(x, y) {
    if (reduced() || SIC.cfg.get('coachFling') === false) return;
    var now = Date.now(), p = SW8.pts[SW8.pts.length - 1], dx, dy, a, da, tot = 0, len = 0, i, lvl;
    if (p && Math.abs(x - p.x) + Math.abs(y - p.y) < 3) return;
    SW8.pts.push({ t: now, x: x, y: y });
    if (p) {
      dx = x - p.x; dy = y - p.y; a = Math.atan2(dy, dx);
      if (SW8.lastA !== null) { da = a - SW8.lastA; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; SW8.turns.push({ t: now, a: da, d: Math.sqrt(dx * dx + dy * dy) }); }
      SW8.lastA = a;
    }
    while (SW8.turns.length && now - SW8.turns[0].t > 900) SW8.turns.shift();
    while (SW8.pts.length && now - SW8.pts[0].t > 900) SW8.pts.shift();
    for (i = 0; i < SW8.turns.length; i++) { tot += SW8.turns[i].a; len += SW8.turns[i].d; }
    lvl = Math.min(3, SW8.lvl + (Math.abs(tot) >= 5.6 ? 1 : 0));                     // ~0.9 of a loop starts it; each loop after that adds a level
    if (lvl > SW8.lvl && len > 110) {
      SW8.lvl = lvl; SW8.dir = tot > 0 ? 1 : -1; SW8.turns = [];                     // (start counting the next loop)
      S.dock.classList.add('sic-swing'); S.dock.style.setProperty('--swl', SW8.lvl);
      try { if (SIC.haptic) SIC.haptic('tick'); } catch (e) {}
      if (SIC.rig) SIC.rig.face('surprised', 3000);
      if (!SW8.raf) spinLoop();
      SIC.emit('coach:swing', { level: SW8.lvl, dir: SW8.dir });
    }
  }
  function spinLoop() {
    var sp = S.sics;
    SW8.raf = requestAnimationFrame(function f() {
      if (!SW8.lvl) { SW8.raf = 0; return; }
      SW8.ang += SW8.dir * (9 + SW8.lvl * 7);
      if (sp) sp.style.transform = 'rotate(' + Math.round(SW8.ang) + 'deg)';
      SW8.raf = requestAnimationFrame(f);
    });
  }
  function swingEnd() { if (!SW8.lvl) return null; var o = { level: SW8.lvl, dir: SW8.dir, ang: SW8.ang }; SW8.lvl = 0; cancelAnimationFrame(SW8.raf); SW8.raf = 0; return o; }
  function spinDown() {                                                            // let go without throwing: he unwinds and wobbles
    var sp = S.sics; S.dock.classList.remove('sic-swing');
    if (sp) { sp.style.transition = 'transform .7s cubic-bezier(.3,1.5,.5,1)'; sp.style.transform = 'rotate(' + (Math.round(SW8.ang / 360) * 360) + 'deg)'; setTimeout(function () { sp.style.transition = ''; sp.style.transform = ''; SW8.ang = 0; }, 720); }
    S.dock.classList.add('sic-dizzy'); setTimeout(function () { S.dock.classList.remove('sic-dizzy'); }, 900);
    say(['Whoa. Why is the room spinning?', 'You wound me up and then just... held me.', 'Dizzy. Very dizzy.'][Math.floor(Math.random() * 3)], { quiet: true });
  }
  // 0.17.0: fling him. He bounces off the edges, spins, slows down, shakes it off and has a word about it.
  var RUDE = ['Rude.', 'Was that necessary?', 'I\'m fine. Totally fine.', 'Wheee. I mean: rude.', 'I\'ve logged that.', 'My gyroscope would like a word.'];
  function fling(vx, vy, sw) {
    var d = S.dock, sp = S.sics, rot = sw ? sw.ang : 0, last = performance.now(), hits = 0, x = S.pos.x, y = S.pos.y, maxX = vw() - SW, minY = 40, maxY = vh() - SH - 60;
    var boost = sw ? 1.3 + sw.level * 0.2 : 1, lim = sw ? 4 + sw.level * 1.2 : 4, eng = sw ? sw.dir * (0.0016 + sw.level * 0.0007) : 0;   // english: the path curves the way you swung him
    S.fling = true; hideSay(); d.classList.add('sic-flung'); if (sw) d.classList.add('sic-swing'); if (SIC.rig) SIC.rig.face('surprised', 20000);
    vx = Math.max(-lim, Math.min(lim, vx * boost)); vy = Math.max(-lim, Math.min(lim, vy * boost));
    if (sw) SIC.emit('coach:curveball', { level: sw.level, dir: sw.dir, vx: vx, vy: vy });
    (function step(now) {
      var dt = Math.min(40, now - last); last = now;
      if (eng) { var ca = Math.cos(eng * dt), sa = Math.sin(eng * dt), nvx = vx * ca - vy * sa; vy = vx * sa + vy * ca; vx = nvx; eng *= Math.pow(0.993, dt / 16); }
      x += vx * dt; y += vy * dt; rot += sw ? sw.dir * (Math.abs(vx) + Math.abs(vy) + 0.6) * dt * 0.9 : vx * dt * 0.55;
      if (x < 0) { x = 0; vx = -vx * 0.62; hits++; bump(); } else if (x > maxX) { x = maxX; vx = -vx * 0.62; hits++; bump(); }
      if (y < minY) { y = minY; vy = -vy * 0.62; hits++; bump(); } else if (y > maxY) { y = maxY; vy = -vy * 0.62; hits++; bump(); }
      var f = Math.pow(0.986, dt / 16); vx *= f; vy *= f;
      S.pos = { x: x, y: y }; d.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      if (sp) sp.style.transform = 'rotate(' + Math.round(rot) + 'deg)';
      if (Math.abs(vx) + Math.abs(vy) > 0.06) { requestAnimationFrame(step); return; }
      if (sp) { sp.style.transition = 'transform .5s cubic-bezier(.3,1.6,.5,1)'; sp.style.transform = 'rotate(' + (Math.round(rot / 360) * 360) + 'deg)'; }
      setTimeout(function () {
        if (sp) { sp.style.transition = ''; sp.style.transform = ''; }
        d.classList.remove('sic-flung'); d.classList.remove('sic-swing'); d.classList.add('sic-dizzy'); SW8.ang = 0; setTimeout(function () { d.classList.remove('sic-dizzy'); }, 900);
        S.fling = false; face(S.pos.x + SW / 2 > vw() / 2);
        try { SIC.cfg.set('coachPos', { fx: S.pos.x / Math.max(1, vw() - SW), fy: S.pos.y / Math.max(1, vh() - SH) }); } catch (e) {}
        say(sw ? ['Excellent throw! Curveball bonus.', 'Great throw. And a curveball. Rude, but impressive.', 'Nice! You put english on me. I put a complaint on file.'][Math.min(2, sw.level - 1)] + (hits > 3 ? ' ' + hits + ' walls.' : '') : hits > 3 ? 'That was ' + hits + ' walls. ' + RUDE[Math.floor(Math.random() * RUDE.length)] : RUDE[Math.floor(Math.random() * RUDE.length)], { quiet: true });
        SIC.emit('coach:flung', hits, !!sw);
      }, 520);
    })(last);
    function bump() { try { if (SIC.haptic) SIC.haptic('tick'); } catch (e) {} }
  }
  function lookMs() {                                                             // 0.18.3: the whole magnifying-glass clip (80 frames x 125 ms = 10 s), not its first 2.6 s
    var L = SIC.rigData && SIC.rigData.anims && SIC.rigData.anims.look; return L ? L.n * L.ms + 150 : 10150;
  }
  // 0.19.0: park him out of the way (a game is on): smaller, in a spot that covers nothing, and he stays there until unparkGame()
  function parkAt(x, y, k) {
    build(); k = Math.max(0.35, Math.min(1, k || 1));
    S.park = { x: x, y: y, k: k }; S.dock.classList.add('sic-parked'); S.dock.style.setProperty('--pk', String(k));
    S.dock.classList.remove('wander');
    S.pos = { x: x, y: y }; S.dock.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; rigFly(700);
    face(x + SW * k / 2 > vw() / 2);
    return S.park;
  }
  function unparkGame(stay) {
    if (!S.park) return false;
    var was = S.park; S.park = null; S.dock.classList.remove('sic-parked'); S.dock.style.removeProperty('--pk');
    if (!stay) { S.pos = SIC.cfg.get('coachPos') || defaultPos(); if (S.pos.fx !== undefined) S.pos = { x: S.pos.fx * (vw() - SW), y: S.pos.fy * (vh() - SH) }; placeDock(); rigFly(700); }
    else S.pos = { x: was.x, y: was.y };
    return true;
  }
  function rigFly(ms) {                                                            // 0.18.0: his thrusters flare while he flies, he leans into it and squashes a little when he lands
    try {
      if (!SIC.rig || !SIC.rig.on() || !S.dock) return;
      SIC.rig.flare(ms);
      if (S.park) return;                                                            // (parked: no lean, no squash: he keeps his small size)
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var d = S.dock, r = d.getBoundingClientRect(), dx = S.pos.x - r.left; if (Math.abs(dx) < 12) return;
      d.style.setProperty('--lean', (dx > 0 ? 9 : -9) + 'deg'); d.classList.add('sic-lean'); clearTimeout(S.leanT);
      S.leanT = setTimeout(function () { d.classList.remove('sic-lean'); d.classList.remove('sic-land'); void d.offsetWidth; d.classList.add('sic-land'); setTimeout(function () { d.classList.remove('sic-land'); }, 420); }, Math.max(250, ms * 0.8));
    } catch (e) {}
  }
  function tapped() {                                                              // 0.16.0: a tap fans out his menu (Talk, Live, Notebook, Timer, Console); his chat open: a tap closes it
    if (S.open) { close(); return; }
    if (fanOpen()) { fan(false); return; }
    if (SIC.cfg.get('coachFan') === false) { open(); return; }
    fan(true);
  }
  function visible(el) { if (!el || el.classList.contains('hidden')) return false; var r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; }
  function hideSay() { if (S.say) { S.say.classList.add('hidden'); S.say.innerHTML = ''; } clearTimeout(S.tipT); }
  function say(text, o) {                                                          // a speech bubble beside him; o.chips = [[label, question]], o.stay = keep it, o.stop = show a Stop button
    build(); o = o || {}; var html = '<p>' + h(text) + '</p>', c = o.chips || [];
    if (o.stop) html += '<div class="sic-co-sb"><button type="button" data-sayq="__stop" class="themed-input border">Stop</button></div>';
    else if (c.length || o.talk) html += '<div class="sic-co-sb">' + c.map(function (x) { return '<button type="button" data-sayq="' + h(x[1]) + '" class="themed-input border">' + h(x[0]) + '</button>'; }).join('') + (o.talk ? '<button type="button" data-sayq="__talk" class="themed-accent-bg">Talk to me</button>' : '') + '</div>';
    S.say.innerHTML = html; S.say.classList.remove('hidden'); bubbleSide(); clearTimeout(S.tipT);
    if (!o.stay && !o.stop) S.tipT = setTimeout(hideSay, Math.max(7000, text.length * 70));
    if (!o.quiet) note(text); return true;
  }
  function note(t) { S.msgs.push({ me: false, t: t }); if (S.msgs.length > 40) S.msgs.shift(); drawLog(); }

  // move Sics next to el, ring it; returns a promise that resolves when he has arrived
  function fly(el, o) {
    build(); o = o || {};
    return new Promise(function (res) {
      if (!el || !visible(el)) { res(false); return; }
      try { el.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) {}
      var r = el.getBoundingClientRect(), pad = 6, rr = { left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad }, c, i, x, y, cand, best = null, W = vw(), Hh = vh();
      cand = [[rr.right + 6, rr.top + (rr.bottom - rr.top) / 2 - SH / 2], [rr.left - 6 - SW, rr.top + (rr.bottom - rr.top) / 2 - SH / 2], [rr.left + (rr.right - rr.left) / 2 - SW / 2, rr.top - 4 - SH], [rr.left + (rr.right - rr.left) / 2 - SW / 2, rr.bottom + 4]];
      for (i = 0; i < cand.length && !best; i++) { x = Math.max(2, Math.min(W - SW - 2, cand[i][0])); y = Math.max(12, Math.min(Hh - SH - 2, cand[i][1])); if (Math.abs(x - cand[i][0]) < 30 && Math.abs(y - cand[i][1]) < 30) best = { x: x, y: y }; }
      if (!best) best = { x: Math.max(2, Math.min(W - SW - 2, r.left + r.width / 2 - SW / 2)), y: Math.max(2, Math.min(Hh - SH - 2, r.bottom + 4)) };
      S.guide = S.guide || 1; S.dock.classList.add('guide'); S.pos = best; S.dock.style.transform = 'translate(' + Math.round(best.x) + 'px,' + Math.round(best.y) + 'px)'; rigFly(800);
      faceTo(r.left + r.width / 2, best.x + SW / 2); if (!S.say.classList.contains('hidden')) bubbleSide();
      S.ring.style.left = Math.max(1, r.left - pad) + 'px'; S.ring.style.top = Math.max(1, r.top - pad) + 'px'; S.ring.style.width = Math.min(W - 2, r.width + pad * 2) + 'px'; S.ring.style.height = (r.height + pad * 2) + 'px';
      S.ring.classList.remove('hidden');
      sleep(o.fast ? 250 : 800).then(function () { res(true); });
    });
  }
  function poke(el) {                                                              // he taps it for you, with a ripple, then it really is pressed
    return new Promise(function (res) {
      if (!el || !visible(el)) { res(false); return; }
      var r = el.getBoundingClientRect(), rp = document.createElement('i'); rp.className = 'sic-co-rip'; rp.style.left = (r.left + r.width / 2) + 'px'; rp.style.top = (r.top + r.height / 2) + 'px'; document.body.appendChild(rp);
      sprite('click'); setTimeout(function () { try { rp.remove(); } catch (e) {} }, 700);
      sleep(380).then(function () { try { el.click(); } catch (e) { SIC.err(e, 'coach click'); } sprite('idle'); return sleep(380); }).then(function () { res(true); });
    });
  }
  function restoreBar() {                                                          // if he pulled the top bar down for you, he grabs the tab again and pulls it back up when he is finished
    if (!S.pulled) return Promise.resolve(false);
    S.pulled = false;
    var pt = $('sicPullTab');
    if (!SIC.bar || SIC.bar.isHidden() || SIC.cfg.get('barTab') === false || !pt || !visible(pt)) return Promise.resolve(false);
    if (coverOf(pt)) { barLater(); return Promise.resolve(false); }              // 0.16.0: a window he just opened covers the tab: no grabbing through it; he puts the bar back once it is closed
    return fly(pt, { fast: true }).then(function () { return poke(pt); }).then(function () { return sleep(420); }).then(function () { return true; });
  }
  var laterT = 0;
  function barLater() {                                                            // waits (up to 3 minutes) for the window to close, then pushes the bar back up
    clearInterval(laterT); var t0 = Date.now();
    laterT = setInterval(function () {
      var pt = $('sicPullTab');
      if (Date.now() - t0 > 180000 || !SIC.bar || SIC.bar.isHidden() || !pt) { clearInterval(laterT); return; }
      if (S.guide || S.open || S.drag || !visible(pt) || coverOf(pt)) return;
      clearInterval(laterT); S.guide = 1;
      fly(pt, { fast: true }).then(function () { return poke(pt); }).then(function () { return sleep(420); }).then(function () { if (S.guide === 1) endGuide(); });
    }, 800);
  }
  function endGuide() { S.guide = 0; if (S.dock) { S.dock.classList.remove('guide'); } if (S.ring) S.ring.classList.add('hidden'); sprite('idle'); if (S.dock) { var p = SIC.cfg.get('coachPos'); S.pos = null; placeDock(); } }
  function stop(keep) { var t = ++S.token; hideSay(); if (S.pulled && keep !== true) restoreBar().then(function () { if (t === S.token) endGuide(); }); else endGuide(); }

  // ------------------------------------------------------------------ finding things in the app
  function tabEl(name) { return $('tab-btn-' + name); }
  function byText(re, root, tags) {
    var els = (root || document).querySelectorAll(tags || 'h1,h2,h3,h4,b,button,p,span,label'), i, t;
    for (i = 0; i < els.length; i++) { t = els[i].textContent; if (t && t.length < 90 && re.test(t) && visible(els[i])) return els[i]; }
    return null;
  }
  function card(el) { var c = el && el.closest ? el.closest('.themed-card, .rounded-xl, section, [id]') : null; return c && visible(c) ? c : el; }
  function goTab(name) {
    var b = tabEl(name);
    if (name === 'settings') return Promise.resolve(false);
    if (name === 'food' && (!b || !visible(b))) return Promise.resolve(false);
    if (b && visible(b)) return fly(b, { fast: true }).then(function () { return poke(b); }).then(function () { return sleep(200); }).then(function () { return true; });   // 0.15.3: he flies to the tab and presses it himself
    try { if (window.switchTab) window.switchTab(name); } catch (e) { SIC.err(e, 'coach tab'); return Promise.resolve(false); }
    return sleep(300).then(function () { return true; });
  }
  function sessionsStep() { return { at: function () { var s = $('hv-sessions'); return s && !s.classList.contains('active') ? s : null; }, click: true, after: 400 }; }   // History opens on Sessions: if Records is showing he switches it back
  // ------------------------------------------------------------------ 0.16.0: open windows, and closing them the way a person would
  // Every popup SIC knows (the Back button's list) can be closed: Sics flies to its X (or Close / Cancel / Done) and presses it; if a window
  // has no such button, Android's Back does it. Before he presses anything he checks it is not hidden under an open window, and closes that first
  // (the pull tab under Settings, a tab under a popup...).
  var OWN = '#sicCoach, #sicCoachRing, #sicCoachPanel, #sicFan, .sic-co-rip, .sic-tmrs';
  var NAMES = { settingsModal: 'Settings', bugReportModal: 'Report a bug', restTimerModal: 'the rest timers', tempoModal: 'the tempo window', summaryModal: 'the workout summary', sicConsole: 'the console',
    importModal: 'the import window', calcModal: 'the calculator', routineBuilderModal: 'the routine editor', renameModal: 'the rename box', customDialogModal: 'the message box', themeEditorModal: 'the theme editor',
    restTimerAlertModal: 'the rest alert', sicNew: 'What\'s new', sicNotebook: 'my notebook', sicTimerPick: 'the timer picker', sicVoicePick: 'the voice picker', sicKbd: 'the keyboard' };
  function ownEl(e) { return !!(e && e.closest && e.closest(OWN)); }
  function menus() {                                                               // open windows, top-most first: [{ id, el, name }]
    var ids = []; try { ids = SIC.back && SIC.back.list ? SIC.back.list() : []; } catch (e) {}
    return ids.filter(function (id) { return id !== 'sicCoachPanel'; }).map(function (id) { var el = $(id); return { id: id, el: el, name: menuName(id, el) }; }).filter(function (m) { return m.el && visible(m.el); });
  }
  function menuName(id, el) {
    if (NAMES[id]) return NAMES[id];
    var t = el && el.querySelector('h1, h2, h3, [data-title], b'); t = t && t.textContent.replace(/\s+/g, ' ').trim();
    return t && t.length < 40 ? t : 'that window';
  }
  function closeBtn(el) {                                                          // its X: the highest one on screen (row delete buttons sit lower down)
    if (!el) return null;
    var all = el.querySelectorAll('button, [role="button"], [data-x]'), best = null, bt = 1e9, i, b, lab, tx, r, xish;
    for (i = 0; i < all.length; i++) {
      b = all[i]; if (!visible(b) || b.hasAttribute('data-k') || b.closest('.sic-kbd-keys')) continue;     // (never a key on SIC's keyboard: its "x" is a letter)
      lab = ((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')).toLowerCase(); tx = (b.textContent || '').replace(/\s+/g, ' ').trim();
      xish = b.hasAttribute('data-x') || /\bclose\b/.test(lab) || /^(✕|×|✖)$/.test(tx) || !!b.querySelector('.fa-xmark, .fa-times, .fa-circle-xmark, .fa-rectangle-xmark') || /closeBugReportModal|toggleSettingsModal|close/i.test(b.getAttribute('onclick') || '');
      if (!xish) continue;
      r = b.getBoundingClientRect();
      if (r.top < bt - 2 || (Math.abs(r.top - bt) <= 2 && best && r.left > best.getBoundingClientRect().left)) { best = b; bt = r.top; }
    }
    if (best) return best;
    for (i = 0; i < all.length; i++) { b = all[i]; if (visible(b) && /^(close|done|cancel|back|ok|got it)$/i.test((b.textContent || '').trim())) return b; }
    return null;
  }
  function coverOf(el) {                                                           // the open window that hides el, or null
    if (!el || !visible(el)) return null;
    var r = el.getBoundingClientRect(), x = Math.max(1, Math.min(vw() - 1, r.left + r.width / 2)), y = Math.max(1, Math.min(vh() - 1, r.top + Math.min(r.height / 2, 18))), list, i, t, ms, k;
    try { list = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [document.elementFromPoint(x, y)]; } catch (e) { return null; }
    ms = menus();
    for (i = 0; i < list.length; i++) {
      t = list[i]; if (!t || ownEl(t)) continue;
      if (t === el || el.contains(t) || t.contains(el)) return null;
      for (k = 0; k < ms.length; k++) if (ms[k].el.contains(t) && !ms[k].el.contains(el)) return ms[k];
      return null;                                                                 // something else is on top (not a window he can close)
    }
    return null;
  }
  function closeOne(m, say1) {                                                     // fly to its X and press it; Back if that did not do it
    if (!m) return Promise.resolve(false);
    var b = closeBtn(m.el);
    if (say1) say('Closing ' + m.name + ' first.', { stop: true, stay: true, quiet: true });
    var p = b ? fly(b, { fast: true }).then(function () { return poke(b); }).then(function () { return sleep(300); }) : sleep(150);
    return p.then(function () {
      if (m.el && visible(m.el) && !m.el.classList.contains('hidden')) { try { if (SIC.back && SIC.back.closeId) SIC.back.closeId(m.id); } catch (e) {} return sleep(300); }
    }).then(function () { return true; });
  }
  function clearFor(el, live) {                                                    // close whatever hides el (at most 4 windows deep)
    var n = 0;
    function more() { if (n++ >= 4 || (live && !live())) return Promise.resolve(); var m = coverOf(el); if (!m) return Promise.resolve(); return closeOne(m, n === 1).then(more); }
    return more();
  }
  function closeSteps(all) {                                                       // a plan: close the top window (all = every window, top-most first)
    var st = [], k, rounds = all ? 6 : 1;
    for (k = 0; k < rounds; k++) st.push({ run: function () { var m = menus()[0]; return m ? closeOne(m) : Promise.resolve(false); } });
    return st;
  }
  // a plan is a list of steps run one after another: {tab}, {at: element or function, say, click, chips}, {open: function}
  function run(plan, done) {
    var tok = ++S.token, i = 0, cleared = 0;
    function live() { return tok === S.token; }
    function next() {
      if (!live()) return;
      if (i >= plan.length) { restoreBar().then(function () { if (!live()) return; endGuide(); if (done) done(); SIC.emit('coach:done'); }); return; }
      var st = plan[i++], target;
      if (st.run) { Promise.resolve().then(st.run).then(function () { return sleep(st.wait || 120); }, function (e) { SIC.err(e, 'coach step'); }).then(function () { if (live()) next(); }); return; }
      if (st.tab) { if (S.say && S.say.classList.contains('hidden')) say('On my way.', { stop: true, stay: true, quiet: true });   // 0.15.3: the flight to a tab can be stopped too
        var tb = tabEl(st.tab);
        (tb && cleared < 6 && coverOf(tb) ? (cleared++, clearFor(tb, live)) : Promise.resolve()).then(function () { return live() ? goTab(st.tab) : false; })
          .then(function (ok) { if (live()) { if (!ok && st.miss) { say(st.miss, { stay: true }); endGuide(); return; } next(); } }); return; }
      if (st.fn) { try { st.fn(); } catch (e) { SIC.err(e, 'coach step'); } sleep(st.wait || 250).then(function () { if (live()) next(); }); return; }
      target = typeof st.at === 'function' ? st.at() : st.at;
      if (!target || !visible(target)) { if (st.alt) { try { st.alt(); } catch (e) { SIC.err(e, 'coach alt'); } } if (st.say) say(st.say, { chips: st.chips, stay: !!st.stay, quiet: true }); sleep(st.say ? 900 : st.alt ? 300 : 100).then(function () { if (live()) next(); }); return; }
      if (!st.free && cleared < 6 && coverOf(target)) { cleared++; i--; clearFor(target, live).then(function () { if (live()) next(); }); return; }   // 0.16.0: an open window is in the way: close it, then try again
      if (st.say) say(st.say, { stop: true, stay: true, quiet: true });
      fly(target, st.o).then(function () {
        if (!live()) return;
        if (st.click) return poke(target).then(function () { return sleep(st.after || 200); });
        return sleep(st.hold || 1500);
      }).then(function () { if (live()) next(); });
    }
    S.guide = S.guide || 1;
    var needBar = plan.some(function (st) { return (st.tab || st.at) && st.bar !== false; });   // 0.16.0: closing windows or typing in the console needs no top bar
    if (needBar && SIC.bar && SIC.bar.isHidden()) {                                      // the buttons he taps live in the top bar: he grabs the pull tab and brings it down first
      var pt = $('sicPullTab');
      S.pulled = true;                                                                     // he brought it down, so he puts it back when he is done
      if (pt && visible(pt)) clearFor(pt, live).then(function () { return live() ? fly(pt, { fast: true }) : 0; }).then(function () { return live() ? poke(pt) : 0; }).then(function () { return sleep(380); }).then(function () { if (live()) next(); });   // 0.16.0: never through an open window
      else { SIC.bar.show(); sleep(400).then(function () { if (live()) next(); }); }
    } else next();
    return tok;
  }

  // ------------------------------------------------------------------ 0.16.0: tap him and his little menu fans out around him
  var FAN = [['talk', 'fa-comment-dots', 'Talk'], ['say', 'fa-microphone', 'Say it'], ['live', 'fa-microphone-lines', 'Live'], ['notes', 'fa-book', 'Notebook'], ['timer', 'fa-stopwatch', 'Timer'], ['console', 'fa-terminal', 'Console']];
  var fanEl = null, fanT = 0;
  function fanOpen() { return !!(fanEl && fanEl.classList.contains('on')); }
  function fan(on) {
    if (!on) { if (fanEl) { fanEl.classList.remove('on'); clearTimeout(fanT); } return; }
    build();
    if (!fanEl) {
      fanEl = document.createElement('div'); fanEl.id = 'sicFan'; fanEl.className = 'sic-fan'; fanEl.setAttribute('role', 'menu'); fanEl.setAttribute('aria-label', 'Sics');
      fanEl.innerHTML = FAN.map(function (f) { return '<button type="button" role="menuitem" class="sic-fan-b themed-card" data-fan="' + f[0] + '" aria-label="' + f[2] + '"><i class="fa-solid ' + f[1] + '"></i><span>' + f[2] + '</span></button>'; }).join('');
      document.body.appendChild(fanEl);
      fanEl.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-fan]') : null; if (!b) return; e.stopPropagation(); fan(false); fanDo(b.getAttribute('data-fan')); });
      document.addEventListener('pointerdown', function (e) { if (fanOpen() && !(e.target.closest && (e.target.closest('#sicFan') || e.target.closest('#sicCoach')))) fan(false); }, true);
    }
    var live = SIC.voice && SIC.voice.live && SIC.voice.live(), lb = fanEl.querySelector('[data-fan="live"] span'); if (lb) lb.textContent = live ? 'Stop Live' : 'Live';
    var cx = S.pos.x + SW / 2, cy = S.pos.y + SH / 2, n = FAN.length, R = 104, SPREAD = 160, mid0 = Math.atan2(vh() * 0.45 - cy, vw() / 2 - cx) * 180 / Math.PI, best = null;
    [0, -20, 20, -40, 40, -60, 60].forEach(function (rot) {                           // a "C" of buttons opening toward the middle of the screen, turned until none is squeezed by an edge
      var mid = mid0 + rot, pts = [], squeeze = 0, i;
      for (i = 0; i < n; i++) {
        var a = (mid - SPREAD / 2 + SPREAD * i / (n - 1)) * Math.PI / 180, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, X = Math.max(32, Math.min(vw() - 32, x)), Y = Math.max(52, Math.min(vh() - 32, y));
        squeeze += Math.abs(X - x) + Math.abs(Y - y); pts.push([X, Y]);
      }
      if (!best || squeeze < best.sq - 0.5) best = { sq: squeeze, pts: pts };
    });
    if (best.pts[0][1] > best.pts[n - 1][1] + 1) best.pts.reverse();               // Talk at the top end
    fanEl.querySelectorAll('[data-fan]').forEach(function (b, i) {
      var x = best.pts[i][0], y = best.pts[i][1];
      b.style.setProperty('--fx', Math.round(x - cx) + 'px'); b.style.setProperty('--fy', Math.round(y - cy) + 'px'); b.style.transitionDelay = (i * 28) + 'ms';
      b.style.left = Math.round(cx) + 'px'; b.style.top = Math.round(cy) + 'px';
    });
    hideSay(); void fanEl.offsetWidth; fanEl.classList.add('on');
    clearTimeout(fanT); fanT = setTimeout(function () { fan(false); }, 7000);
    SIC.emit('coach:fan');
  }
  function sayOnce() {                                                             // open his chat already listening for one sentence (the mic's one-message mode)
    if (!S.open) open();
    setTimeout(function () { try { if (SIC.voice && SIC.voice.once) SIC.voice.once(); } catch (e) { SIC.err(e, 'say once'); } }, 250);
  }
  function fanDo(k) {
    if (k === 'talk') { open(); return; }
    if (k === 'say') { sayOnce(); return; }                                         // 0.21.1: one sentence by voice, straight from his menu
    if (k === 'live') { if (SIC.voice && SIC.voice.live && SIC.voice.live()) { SIC.voice.stop(); try { SIC.voice.hush(); } catch (e) {} say('Alright. I\'ll be right here.'); } else if (SIC.voice && SIC.voice.start) SIC.voice.start(); else open(); return; }
    if (k === 'notes') { if (SIC.notebook) SIC.notebook.open(); return; }
    if (k === 'timer') { if (SIC.timers) SIC.timers.pick(); return; }
    if (k === 'console') { if (SIC.console) SIC.console.open(); }
  }

  // ------------------------------------------------------------------ 0.16.0: the console, the way a person gets to it (Settings > About & help > Console), and typing in it
  function consoleSteps(cmd, o) {
    o = o || {};
    var sb = function () { return document.querySelector('button[title="Settings"]'); }, sOpen = function () { var m = $('settingsModal'); return !!(m && !m.classList.contains('hidden')); };
    var inp = function () { return $('sicConIn'); }, st = [];
    if (!(SIC.console && SIC.console.isOpen())) st = [
      { at: function () { return sOpen() ? null : sb(); }, say: o.say, click: true, after: 500, o: { fast: true } },
      { at: function () { var t = document.querySelector('#sicTiles [data-page="about"]'); return t && visible(t) ? t : null; }, click: true, after: 500 },
      { fn: function () { if (!document.querySelector('#settingsModal [data-pg="about"]:not(.hidden)')) { try { SIC.settingsHub.open('about'); } catch (e) {} } }, wait: 300 },
      { at: function () { return document.querySelector('[data-sb="conopen"]'); }, click: true, after: 600, alt: function () { if (SIC.console) SIC.console.open(); } }
    ];
    if (cmd) st = st.concat(typeSteps(cmd, o));
    return st;
  }
  function typeSteps(cmd, o) {
    o = o || {}; var inp = function () { return $('sicConIn'); }, st = [{ at: inp, hold: 350, o: { fast: true }, bar: false, free: true }];
    String(cmd).split('').forEach(function (ch) { st.push({ fn: function () { var i = inp(); if (i) i.value += ch; }, wait: o.slow ? 150 : 100 }); });
    st.push({ at: function () { var i = inp(); return i && i.form ? i.form.querySelector('button[type="submit"]') : null; }, hold: 250, o: { fast: true }, bar: false, free: true });
    if (o.noRun) return st;
    st.push({ fn: function () { var i = inp(); if (i) i.value = ''; try { SIC.console.run(cmd); } catch (e) { SIC.err(e, 'coach console'); } }, wait: o.after || 900 });
    if (o.closeAfter) st.push({ fn: function () { try { SIC.console.close(); } catch (e) {} }, wait: 400 });
    return st;
  }
  // ------------------------------------------------------------------ 0.16.0: "I'm done": he reaches down, pulls the console up from the bottom of the screen, types /exit, and dashes off before SIC closes
  function moveTo(x, y, ms) { build(); S.guide = S.guide || 1; S.dock.classList.add('guide'); S.pos = { x: x, y: y }; S.dock.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; rigFly(ms || 750); faceTo(x + SW / 2, x + SW / 2); return sleep(ms || 750); }
  function exitSteps() {
    var st = closeSteps(true);
    st.push({ fn: function () { hideSay(); close(); fan(false); moveTo(Math.round(vw() / 2 - SW / 2), vh() - SH - 6, 0); }, wait: 800 });
    st.push({ fn: function () { sprite('click'); if (SIC.console) { SIC.console.open(); var c = $('sicConsole'); if (c) { c.classList.remove('sic-con-pull'); void c.offsetWidth; c.classList.add('sic-con-pull'); } } }, wait: 750 });
    st.push({ fn: function () { sprite('idle'); }, wait: 50 });
    st = st.concat(typeSteps('/exit', { noRun: true, slow: true }));
    st.push({ run: function () {
      var i = $('sicConIn'), b = i && i.form ? i.form.querySelector('button[type="submit"]') : null;
      return (b ? poke({ click: function () {}, getBoundingClientRect: function () { return b.getBoundingClientRect(); }, classList: b.classList }) : sleep(200)).then(function () {
        S.ring.classList.add('hidden'); S.dock.classList.add('sic-dash'); face(false);
        S.dock.style.transform = 'translate(' + Math.round(vw() + 60) + 'px,' + Math.round(S.pos.y - 30) + 'px)';
        return sleep(reduced() ? 30 : 430);
      }).then(function () {
        if (i) i.value = '';
        try { SIC.console.run('/exit'); } catch (e) { SIC.err(e, 'coach exit'); }
        return sleep(1400);
      }).then(function () {                                                              // still here (a browser tab, or Android said no): come back in
        S.dock.classList.remove('sic-dash'); try { SIC.console.close(); } catch (e) {} endGuide();
      });
    } });
    return st;
  }

  // ------------------------------------------------------------------ what he understands
  function plural(n, a, b) { return n === 1 ? a : b; }
  var INTENTS = [
    { id: 'help', re: /\b(help|what can you do|commands?|options|what do you do)\b/, run: function () { return { say: 'I can read your history and tell you how you are doing, what to train next and what you have beaten. I can also fly to a tab, tap a button or open settings for you. Tap one of these, or type it.', chips: true }; } },
    { id: 'hello', re: /^(hi|hello|hey|yo|sup|good (morning|evening|afternoon))\b/, run: function () { var s = stats(); return { say: s.total ? ('Hi! Your last workout was ' + ago(s.last) + '. Want a quick review or a suggestion?') : 'Hi! I am Sics. Log a workout and I can start coaching. Want me to show you around?', chips: true }; } },
    { id: 'tour', re: /\b(show me around|tour|walk ?through|how does this (app )?work|get started)\b/, run: function () { return { say: 'Sure, hold on.', fn: function () { stop(true); close(); if (SIC.tour) SIC.tour.start({ first: false }); } }; } },
    { id: 'rest', re: /\b(rest( timer)?|timer|zzz|stopwatch)\b/, run: function () { return { plan: [{ tab: 'log' }, { at: function () { return document.querySelector('button[title="Rest Timers"]'); }, say: 'Here are the rest timers. I am pressing the button for you.', click: true, after: 500 }], say: 'On it.' }; } },
    { id: 'settings', re: /\b(settings?|preferences|options page|change (the )?(look|theme|sounds?))\b/, run: function () { return { plan: [{ at: function () { return document.querySelector('button[title="Settings"]'); }, say: 'Settings is up here. Opening it.', click: true, after: 500 }], say: 'Opening Settings.' }; } },
    { id: 'wizard', re: /\b(build|make|create|plan|design)\b.*\b(routine|program|plan|workout)\b|\broutine builder\b|\bwizard\b/, run: function () { return { plan: [{ tab: 'routines' }, { at: function () { return $('sicWizBtn') || byText(/build|wizard|create/i, $('tab-routines'), 'button'); }, say: 'This is where routines are built. Pressing Build for me.', click: true, after: 400, stay: true }, { fn: function () { if (SIC.wizard && !document.querySelector('#sicWizard:not(.hidden), .sic-wiz:not(.hidden)')) { try { SIC.wizard.open(); } catch (e) {} } }, wait: 300 }], say: 'Let me take you to the routine builder.' }; } },
    { id: 'records', re: /\b(records?|prs?|personal (best|record)|best lifts?|what did i beat|strongest|heaviest)\b/, run: function () { var r = records(), t; if (!hist().length) return { say: 'No workouts yet, so no records. Your first logged sets become your first records!', plan: [{ tab: 'log' }] };
      t = r.recent.length ? 'New records in the last 45 days: ' + r.recent.slice(0, 3).map(function (x) { return x.name + ' ' + x.weight + ' x ' + x.reps + ' (up from ' + x.prev + ')'; }).join('; ') + '.' : 'No new records in the last 45 days, but your best lifts are kept in History.';
      return { say: t, plan: [{ tab: 'history' }, { at: function () { return $('hv-records'); }, say: 'Records are on their own page in History. Switching to it.', click: true, after: 500 }, { at: function () { return $('tab-history'); }, hold: 900, say: t }], keep: true }; } },
    { id: 'suggest', re: /\b(what (should|do) i (train|do|lift|work)|suggest|recommend|next workout|train today|what'?s (next|due)|what to train|which muscle|lagging|weak(est)?|neglect)/, run: function () { var s = suggest(); return { say: s.text, plan: s.none ? [{ tab: 'log' }] : [{ tab: 'analytics' }, { at: function () { return card(byText(/Weekly sets/i, $('tab-analytics')) || $('sicAn')); }, hold: 1200, say: s.text }], keep: true }; } },
    { id: 'streak', re: /\b(streak|consisten|how often|how many (workouts|times)|last workout|when did i (last )?(train|work))/, run: function () { var s = stats(); if (!s.total) return { say: 'Nothing logged yet. Do one workout and the streak starts today.' };
      return { say: 'Your last workout was ' + ago(s.last) + '. You trained ' + s.n7 + ' ' + plural(s.n7, 'time', 'times') + ' in the last 7 days and ' + s.n30 + ' in the last 30 (about ' + s.perWeek + ' a week).' + (s.streakWeeks >= 2 ? ' That is ' + s.streakWeeks + ' weeks in a row with 2 or more sessions.' : ''), plan: [{ tab: 'history' }, sessionsStep(), { at: function () { return $('tab-history'); }, hold: 700 }] }; } },
    { id: 'go', re: /\b(open|go to|take me to|show( me)?|switch to|head to|navigate to|bring up)\b.*\b(log|workout|routines?|history|analytics|food|diary|nutrition)\b|^(log|routines?|history|analytics|food)$/, run: function (q) {
      var m = q.match(/\b(routines?|history|analytics|food|diary|nutrition|log|workout)\b/), n = m ? m[1] : 'log'; n = /^routine/.test(n) ? 'routines' : /^(diary|nutrition)$/.test(n) ? 'food' : n === 'workout' ? 'log' : n;
      return { say: 'Taking you to ' + (n === 'log' ? 'the Log' : n.charAt(0).toUpperCase() + n.slice(1)) + '.', plan: [{ at: function () { return tabEl(n); }, click: true, after: 450, miss: 'That tab is hidden. You can switch it on in Settings.' }].concat(n === 'history' ? [sessionsStep()] : []), miss: n === 'food' ? 'The Food tab is not showing. You can switch it on in Settings.' : '' }; } },
    { id: 'review', re: /\b(how am i doing|review|analy[sz]e|analytics|progress|stats?|summary|my week|how('s| is) my)\b/, run: function () { var r = review(); return r.empty ? { say: r.text, plan: [{ tab: 'log' }] } : { say: r.text, keep: true, plan: [{ tab: 'analytics' }, { at: function () { var an = $('sicAn'); return (an && an.querySelector('.themed-card')) || card(byText(/Muscle Group/i, $('tab-analytics'))); }, hold: 1600, say: r.text }, { at: function () { return card(byText(/Weekly sets/i, $('tab-analytics'))); }, hold: 1200 }] }; } },
    { id: 'install', re: /\b(install|add (it |sic |you )?to (my |the )?home ?screen|home ?screen|keep (it|you|sic) on my (phone|device)|use (it |sic )?offline|put (it|sic|you) on my phone)\b/, run: function () {
      if (!isWeb()) return { say: 'You already have SIC as an app on this phone, so there is nothing to install. Want me to show you around instead?', chips: true };
      if (SIC.web && SIC.web.standalone && SIC.web.standalone()) return { say: 'SIC is already installed on this device. You are using it right now!', chips: true };
      return { say: 'Sure, I will walk you through it.', silent: true, fn: function () { close(); instGuide(1); } }; } },
    { id: 'thanks', re: /\b(thanks|thank you|cheers|nice|great)\b/, run: function () { return { say: 'Any time. Go lift something heavy.', chips: true }; } }
  ];
  // ------------------------------------------------------------------ web edition: "you can install me", and a walk-through of how (v0.15.1)
  // The web page can be kept on the home screen / in the app list so it opens like an app with no browser bars and works with no signal. He tells people once in a while
  // (never in the Android app, never when it is already installed, never during the welcome tour, and "Don't ask again" means it) and walks them through it for their kind of device.
  function isWeb() { return SIC.edition === 'web'; }
  function webKind() {
    var w = SIC.web || {}, ua = navigator.userAgent || '';
    if (w.ios && w.ios()) return 'ios';
    if (w.canPrompt && w.canPrompt()) return 'prompt';
    return /Android/i.test(ua) || (navigator.maxTouchPoints > 1 && /Mobile/i.test(ua)) ? 'android' : 'desktop';
  }
  function instSteps() {
    var k = webKind();
    if (k === 'ios') return [
      'On an iPhone or iPad this works from Safari. If you are in another app or browser, open this page in Safari first.',
      'Tap the Share button: the square with an arrow pointing up. It is at the bottom of the screen (at the top on an iPad).',
      'Scroll down the list and tap Add to Home Screen.',
      'Tap Add at the top right. SIC is now on your home screen. Open it from there and it runs like a real app, with no browser bars.'];
    if (k === 'prompt') return [
      { t: 'Your browser can install SIC in one tap. Press Install now, then tap Install on the box your browser shows.', go: true },
      'That is it! SIC is on your home screen (or in your app list). Open it from there and it runs full screen like a real app, and works with no signal.'];
    if (k === 'android') return [
      'Open your browser menu: the three dots, usually at the top right (at the bottom in some browsers).',
      'Tap Install app. If you do not see that, tap Add to Home screen.',
      'Tap Install (or Add) to confirm. SIC appears on your home screen like any other app, and works with no signal.'];
    return [
      'Look at the right-hand end of the address bar for a small install icon: a screen with a down arrow. You can also open the browser menu (the three dots) and choose Install SIC.',
      'Click Install. SIC opens in its own window and joins your apps. (Chrome and Edge can do this. Firefox on a computer cannot install web apps.)'];
  }
  function instGuide(n) {
    if (!isWeb()) return;
    build(); stop(true); var st = instSteps(), i = Math.max(1, Math.min(st.length, n)), x = st[i - 1], txt = typeof x === 'string' ? x : x.t, c = [];
    SIC.cfg.set('installAsk', 'later'); SIC.cfg.set('installAskAt', Date.now());
    if (typeof x === 'object' && x.go) c.push(['Install now', '__instgo']);
    if (i > 1) c.push(['Back', '__inst' + (i - 1)]);
    if (i < st.length) c.push([typeof x === 'object' && x.go ? 'Next' : 'Next step', '__inst' + (i + 1)]); else c.push(['Done', '__x']);
    if (i < st.length) c.push(['Stop', '__x']);
    say('Step ' + i + ' of ' + st.length + '. ' + txt, { chips: c, stay: true });
    SIC.emit('coach:install', i);
  }
  function instAct(q) {
    if (q === '__instgo') { try { if (SIC.web && SIC.web.install) SIC.web.install(); } catch (e) { SIC.err(e, 'coach install'); } setTimeout(function () { if (!(SIC.web && SIC.web.standalone && SIC.web.standalone())) instGuide(2); }, 700); return; }
    if (q === '__instlater') { SIC.cfg.set('installAskAt', Date.now()); hideSay(); return; }
    if (q === '__instnever') { SIC.cfg.set('installAsk', 'never'); say('Okay, I will not bring it up again. You can always ask me, or use Settings > About & help > Install SIC on this device.', { stay: false }); return; }
    var n = parseInt(q.replace('__inst', ''), 10); if (n >= 1) instGuide(n);
  }
  var INSTALL_EVERY = 3 * DAY, tourSeen = false;
  function installNudge() {                                                         // true if he spoke up
    if (!isWeb() || !wanted() || S.open || S.guide || tourSeen) return false;
    if (SIC.tour && SIC.tour.active && SIC.tour.active()) return false;
    if (SIC.web && SIC.web.standalone && SIC.web.standalone()) return false;
    if (SIC.cfg.get('installAsk') === 'never') return false;
    var at = +SIC.cfg.get('installAskAt') || 0; if (at && Date.now() - at < INSTALL_EVERY) return false;
    if (!SIC.cfg.get('tourDone') && !SIC.cfg.get('expAsked')) return false;        // somebody brand new meets the welcome tour first (its own last steps say it too)
    SIC.cfg.set('installAskAt', Date.now());
    say('Psst! You can install SIC on this device, so it opens like a real app, full screen with its own icon, and works with no signal. Want me to walk you through it?', { chips: [['Walk me through it', '__inst1'], ['Not now', '__instlater'], ['Don’t ask again', '__instnever']], stay: true });
    return true;
  }
  // after an update (v0.15.2): the first time the app opens on a new version he flies to Settings, opens About and the What's New log, with the top bar pulled down for him if it was tucked away
  function updateTour() {
    var cur = SIC.version, prev = SIC.cfg.get('seenVersion');
    if (prev === cur) return false;
    var existing = !!(SIC.cfg.get('tourDone') || SIC.cfg.get('expAsked') || hist().length);
    if (!prev && !existing) { SIC.cfg.set('seenVersion', cur); return false; }       // somebody brand new has nothing to catch up on
    if (SIC.cfg.get('coachOn') === false) { SIC.cfg.set('seenVersion', cur); return false; }
    if (!wanted() || S.open || S.guide || (SIC.tour && SIC.tour.active && SIC.tour.active())) return false;     // not now: he tries again next time the app opens
    SIC.cfg.set('seenVersion', cur); try { SIC.saveNow(); } catch (e) {}                    // written at once, so closing the app mid-walk does not start the walk again
    run([
      { at: function () { return document.querySelector('button[title="Settings"]'); }, say: 'SIC just updated to v' + cur + '. Come with me, I will show you what is new.', click: true, after: 700 },
      { at: function () { return document.querySelector('#sicTiles [data-page="about"]'); }, say: 'The news lives on this page.', click: true, after: 600 },
      { at: function () { return document.querySelector('[data-sb="whatsnew"]'); }, say: 'And this is the What’s new log.', click: true, after: 800 },
      { fn: function () { var n = document.querySelector('#sicNew [data-body]'); while (n && n !== document.body) { if (n.scrollHeight > n.clientHeight + 1) n.scrollTop = 0; n = n.parentElement; } }, wait: 150 },
      { at: function () { return document.querySelector('#sicNew [data-body] > div > div') || document.querySelector('#sicNew [data-body]'); }, say: 'Here it is, newest first. Have a read.', hold: 1400 }
    ], function () { say('That is the list. Close it with the X when you are done. I am here if you want a hand with anything.', { stay: false }); SIC.emit('update:toured', cur); });
    return true;
  }
  // ------------------------------------------------------------------ 0.15.5: questions typed to Sics over other apps (buddy.html, his own window)
  // The answer goes back to his little chat there; a tour of the app (pressing buttons) waits until SIC is opened ("Show me in SIC").
  var R = { on: false, plan: null, fn: null, go: false };
  function toBuddy(o) { var j = JSON.stringify(o).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'); SIC.native.call('bdjs', 'window.SICB&&SICB.reply(' + j + ')'); }
  function flushRemote() {
    var think = false, add = [];
    S.msgs.forEach(function (m) { if (m.cls === 'think') { think = true; return; } if (m._b) return; m._b = 1; if (!m.me) add.push(m.t); });
    toBuddy({ think: think, add: add, act: !!(R.plan || R.fn) });
  }
  function remote(o) {
    o = o || {}; build();
    if (o.c === 'open') { R.on = true; S.msgs.forEach(function (m) { m._b = 1; }); toBuddy({ hist: S.msgs.filter(function (m) { return m.cls !== 'think'; }).slice(-6).map(function (m) { return { me: !!m.me, t: m.t }; }) }); return 'ok'; }
    if (o.c === 'close') { R.on = false; return 'ok'; }
    if (o.c === 'go') { R.go = true; return 'ok'; }
    if (o.c === 'ask' && o.t) { R.on = true; R.plan = null; R.fn = null; S.msgs.forEach(function (m) { m._b = 1; }); ask(String(o.t).slice(0, 500), true); flushRemote(); return 'ok'; }
    return 'unknown';
  }
  function remotePlan(plan) { R.plan = plan && plan.length ? plan : null; if (R.on) flushRemote(); }
  document.addEventListener('visibilitychange', function () {                       // back in SIC after "Show me in SIC": do what was asked, now on screen
    if (document.hidden) return;
    R.on = false;
    if (!R.go) return; R.go = false;
    var plan = R.plan, fn = R.fn; R.plan = R.fn = null;
    setTimeout(function () { if (fn) { try { fn(); } catch (e) { SIC.err(e, 'coach fn'); } } if (plan) { close(); run(plan, function () { hideSay(); }); } }, 700);
  });
  function intents() { return INTENTS.map(function (x) { return x.id; }); }
  function addIntent(it, before) { if (before === '^') { INTENTS.unshift(it); return; } var k = INTENTS.map(function (x) { return x.id; }).indexOf(before); if (k < 0) INTENTS.push(it); else INTENTS.splice(k, 0, it); }   // other files add what they understand (sic-ai-x.js)
  addIntent({ id: 'heysics', pre: true, re: /^(hey|hi|yo|ok|okay) ?(sics|six|sicks|syx)$/, run: function () { return { say: 'Yes? I\'m listening.', fn: function () { setTimeout(function () { try { if (SIC.voice && SIC.voice.once) SIC.voice.once(); } catch (e) {} }, 350); } }; } }, '^');   // 0.21.1: "hey sics" = say one thing
  var CHIPS = [['How am I doing?', 'how am i doing'], ['What should I train?', 'what should i train today'], ['My records', 'show me my records'], ['Last workout', 'when was my last workout'], ['Rest timers', 'push the rest timer'], ['Open History', 'open history'], ['Build me a routine', 'build me a routine'], ['Show me around', 'show me around']];
  function match(text, from) { var q = String(text || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(), raw = String(text || '').trim(), i; for (i = from || 0; i < INTENTS.length; i++) if (INTENTS[i].re.test(q, raw)) return { intent: INTENTS[i], q: q, raw: raw, i: i }; return null; }
  function preHit(text) {                                                           // 0.17.0: a rule marked pre answers even when Smart Sics is on (his hidden lines)
    var q = String(text || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim(), raw = String(text || '').trim(), i;
    for (i = 0; i < INTENTS.length; i++) if (INTENTS[i].pre && INTENTS[i].re.test(q, raw)) return true;
    return false;
  }
  function ask(text, fromUi) {                                                      // 0.15.3: with Smart Sics on (and online) the AI answers; otherwise, or if it fails, the rules below do
    build();
    if (/^\/[\w.]/.test(String(text || '').trim()) && SIC.console && SIC.console.run) return command(String(text).trim());   // 0.19.0: Console commands work in his chat too
    if (fromUi) SIC.emit('coach:asked', String(text || ''));                       // 0.19.0: someone asked: his answer is spoken too (sic-voice.js)
    if (!preHit(text) && SIC.ai && SIC.ai.handles && SIC.ai.handles(text, fromUi)) { S.msgs.push({ me: true, t: String(text) }); drawLog(); SIC.ai.ask(String(text), fromUi); return { intent: 'ai', say: '' }; }
    return askLocal(text, fromUi);
  }
  function command(line) {                                                          // run it in the Console (where it is logged as usual) and answer with what the Console said
    S.msgs.push({ me: true, t: line }); drawLog();
    var n0 = 0, out = [];
    try { n0 = SIC.console.lines().length; } catch (e) {}
    try { SIC.console.run(line); } catch (e) { SIC.err(e, 'chat command'); }
    try { out = SIC.console.lines().slice(n0); } catch (e) {}
    out = out.map(function (l) { return String(l).trim(); }).filter(function (l) { return l && l.indexOf('› ') !== 0; }).join('\n');
    var res = { say: out || 'Done.', cmd: true };
    reply(res, true);
    return { intent: 'console', say: res.say };
  }
  function askLocal(text, fromUi, logged) {
    build(); var m = match(text), res;
    if (!logged) { S.msgs.push({ me: true, t: String(text) }); drawLog(); }
    if (!m) { res = { say: 'I did not catch that. I read your own numbers and I can take you around the app. Try one of these.', chips: true }; reply(res, fromUi); return { intent: null, say: res.say }; }
    res = m.intent.run(m.q, m.raw);
    while (res === null && (m = match(text, m.i + 1))) res = m.intent.run(m.q, m.raw);      // 0.16.0: a rule can pass ("stop the timer" with no timer of his: the rest timer rules)
    if (!m) { res = { say: 'I did not catch that. I read your own numbers and I can take you around the app. Try one of these.', chips: true }; reply(res, fromUi); return { intent: null, say: res.say }; }
    res = res || {};
    reply(res, fromUi); return { intent: m.intent.id, say: res.say, plan: !!res.plan };
  }
  function reply(res, fromUi) {
    if (R.on) {                                                                        // asked from over another app: words go back there; anything to do on screen waits until SIC is open
      if ((res.plan && res.plan.length) || res.fn || res.silent) { R.plan = res.plan && res.plan.length ? res.plan : null; R.fn = res.fn || null; }
      note(res.say || 'I can show you that in SIC.'); SIC.emit('coach:reply', res.say || ''); return;
    }
    stop(!!(res.plan && res.plan.length));
    if (res.fn) { try { res.fn(); } catch (e) { SIC.err(e, 'coach fn'); } }
    if (res.silent) { SIC.emit('coach:reply', res.say); return; }                    // the function has shown its own bubble
    if (res.plan && res.plan.length) {
      close(); if (res.say && !res.keep) say(res.say, { stop: true, stay: true });
      run(res.plan, function () { if (res.say && res.keep) say(res.say, { stay: true, chips: followUps(), talk: true }); else hideSay(); });
    } else if (S.open || res.chips) { note(res.say); if (!S.open) open(); else drawLog(); }
    else say(res.say, { talk: true });
    SIC.emit('coach:reply', res.say);
  }
  function followUps() { return [['What should I train?', 'what should i train today'], ['My records', 'show me my records']]; }

  // ------------------------------------------------------------------ the chat panel
  function fmt(t) { return h(t).replace(/\*\*([^*\n]{1,80})\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }   // **bold** and line breaks only
  function drawLog() {
    if (!S.panel) return; var l = S.panel.querySelector('[data-log]'), c = S.panel.querySelector('[data-chips]');
    l.innerHTML = S.msgs.slice(-14).map(function (m) { return '<p class="sic-co-m ' + (m.me ? 'me' : 'bot') + (m.cls ? ' ' + m.cls : '') + '">' + fmt(m.t) + '</p>'; }).join('');
    l.scrollTop = l.scrollHeight; if (S.open) setTimeout(park, 30);
    if (R.on) flushRemote();
    c.innerHTML = (isWeb() ? CHIPS.concat([['Install the app', 'how do i install this app']]) : CHIPS).map(function (x) { return '<button type="button" data-q="' + h(x[1]) + '" class="themed-input border">' + h(x[0]) + '</button>'; }).join('');
  }
  function open() {
    build(); stop(true); S.open = true; S.dock.classList.remove('hidden');
    if (!S.msgs.length) note(hist().length ? 'Hi, I am Sics. I have looked at your workouts. Ask me how you are doing, what to train, or where something is, and I will fly you there.' : 'Hi, I am Sics. Log your first workout and I can start coaching. Until then I can show you around the app.'); else drawLog();
    S.panel.classList.remove('hidden'); document.body.classList.add('sic-co-open'); park(); SIC.emit('coach:open'); return true;
  }
  function close() { if (!S.panel) return false; var was = S.open; S.open = false; S.panel.classList.add('hidden'); document.body.classList.remove('sic-co-open'); unpark(); if (was) SIC.emit('coach:close'); return was; }
  // 0.15.4: his chat never hides him: while it is open he sits on its top edge, and goes back to his spot when it closes
  function park() {
    if (!S.open || !S.panel || !S.dock || S.guide || S.drag) return;
    var r = S.panel.getBoundingClientRect(); if (!r.height) return;
    if (!S.parked) { S.home = S.pos ? { x: S.pos.x, y: S.pos.y } : null; S.parked = true; }
    S.pos = { x: vw() - SW - 12, y: Math.max(6, Math.round(r.top - SH + 16)) };
    S.dock.style.transform = 'translate(' + Math.round(S.pos.x) + 'px,' + Math.round(S.pos.y) + 'px)'; face(true);
  }
  function unpark() { if (!S.parked) return; S.parked = false; if (S.home && !S.guide) { S.pos = S.home; if (S.dock) placeDock(); } S.home = null; }
  // 0.15.5: SIC's own keyboard sits above his chat window now (0.15.4 put it underneath: no keyboard). Sics keeps off the keys:
  // with his chat open he re-parks above it (the chat grows to make room for the keyboard); otherwise he hops up above the keyboard and comes back after
  function kbdTop() { var k = document.querySelector('.sic-kbd:not(.hidden) .sic-kbd-sheet'); return k && document.body.classList.contains('sic-kbd-on') ? k.getBoundingClientRect().top : null; }
  function dodgeKbd() {
    if (!S.dock || S.guide || S.drag) return;
    if (S.open) { park(); return; }
    var top = kbdTop();
    if (top != null && S.pos && S.pos.y + SH > top - 4) {
      if (!S.parked) { S.home = { x: S.pos.x, y: S.pos.y }; S.parked = true; }
      S.pos = { x: S.pos.x, y: Math.max(6, Math.round(top - SH - 6)) };
      S.dock.style.transform = 'translate(' + Math.round(S.pos.x) + 'px,' + Math.round(S.pos.y) + 'px)';
    } else if (top == null && S.parked) unpark();
  }
  var kbdT = null;
  function watchKbd() {
    var later = function () { clearTimeout(kbdT); kbdT = setTimeout(dodgeKbd, 240); };
    try { new MutationObserver(later).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    try { if (window.ResizeObserver && S.panel) new ResizeObserver(function () { if (S.open) later(); }).observe(S.panel); } catch (e) {}
  }

  // ------------------------------------------------------------------ 0.15.4: a mind of his own. Now and then, when nobody needs him, he drifts somewhere else on the screen,
  // sometimes stopping to look at whatever is there. Never while he is talking, guiding, being dragged or his chat is open; never with reduced motion.
  var W8 = { next: 0, back: 0, t: null };
  function wanderOk() {
    if (SIC.cfg.get('coachWander') === false || reduced() || !S.dock || S.dock.classList.contains('hidden')) return false;
    if (S.open || S.guide || S.drag || S.fling || S.park || document.hidden || fanOpen() || (S.say && !S.say.classList.contains('hidden'))) return false;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    if (SIC.tour && SIC.tour.active && SIC.tour.active()) return false;
    return true;
  }
  function drift(to, look) {
    S.dock.classList.add('wander'); faceTo(to.x + SW / 2, S.pos.x + SW / 2);
    S.pos = to; S.dock.style.transform = 'translate(' + Math.round(to.x) + 'px,' + Math.round(to.y) + 'px)'; rigFly(2400);
    setTimeout(function () { if (!S.dock) return; S.dock.classList.remove('wander'); if (look && !S.guide && !S.open) { sprite('look'); setTimeout(function () { if (!S.guide && !S.open) sprite('idle'); }, lookMs()); } face(S.pos.x + SW / 2 > vw() / 2); }, 2700);
  }
  function wanderTick() {
    var now = Date.now();
    if (!wanderOk()) { W8.next = Math.max(W8.next, now + 8000); return; }
    if (!W8.next) { W8.next = now + 20000 + Math.random() * 25000; return; }
    if (W8.back && now >= W8.back) { W8.back = 0; drift(edgeSpot(), false); W8.next = now + 25000 + Math.random() * 35000; return; }
    if (now < W8.next || W8.back) return;
    if (Math.random() < 0.3) { drift({ x: 24 + Math.random() * Math.max(10, vw() - SW - 48), y: 90 + Math.random() * Math.max(10, vh() - SH - 220) }, true); W8.back = now + 6500; W8.next = now + 999999; }   // goes to have a look at something, then back to an edge
    else { drift(edgeSpot(), Math.random() < 0.4); W8.next = now + 25000 + Math.random() * 35000; }
  }
  function edgeSpot() { var left = Math.random() < 0.5; return { x: left ? 4 + Math.random() * 18 : vw() - SW - 4 - Math.random() * 18, y: 90 + Math.random() * Math.max(10, vh() - SH - 220) }; }
  function wanderNow() { W8.next = Date.now() - 1; W8.back = 0; wanderTick(); }   // tests / the console
  setInterval(function () { try { wanderTick(); } catch (e) {} }, 2500);

  // ------------------------------------------------------------------ showing and hiding him
  function wanted() {
    if (SIC.cfg.get('coachOn') === false) return false;
    if (navigator.webdriver && !window.__SIC_COACH__) return false;                // automatic tests of other things are not troubled by him (same rule as the welcome tour)
    if (SIC.tour && SIC.tour.active && SIC.tour.active()) return false;
    if (SIC.float && SIC.float.isOn && SIC.float.isOn()) return false;
    return true;
  }
  function dock(on) {
    if (on === undefined) on = wanted();
    if (on) { build(); S.dock.classList.remove('hidden'); placeDock(); }
    else { if (S.dock) { stop(); close(); S.dock.classList.add('hidden'); } }
    return !!on;
  }
  function tipOfDay() {
    if (SIC.cfg.get('coachTips') === false || !wanted() || S.open || S.guide) return false;
    var day = new Date().toISOString().slice(0, 10); if (SIC.cfg.get('coachTipDay') === day) return false;
    if (!hist().length) return false;
    SIC.cfg.set('coachTipDay', day); var s = suggest(), st = stats(), t;
    t = st.daysSince !== null && st.daysSince >= 5 ? ('It has been ' + st.daysSince + ' days since your last workout. ' + (s.picks[0] ? 'How about some ' + s.picks[0].name + '?' : '')) : (s.picks[0] ? 'Tip: you have done the least ' + s.picks[0].name + ' work lately.' : '');
    if (!t) return false; say(t, { chips: [['Show me', 'what should i train today'], ['Not now', '__x']], talk: false, stay: false }); return true;
  }
  function status() { return { shown: !!(S.dock && !S.dock.classList.contains('hidden')), open: S.open, guiding: !!S.guide, msgs: S.msgs.length, pos: S.pos, ringShown: !!(S.ring && !S.ring.classList.contains('hidden')) }; }

  SIC.settings.group({ id: 'coach', page: 'about', title: 'Sics the coach', icon: 'fa-robot', rows: [
    { key: 'coachOn', type: 'toggle', label: 'Show Sics', def: true, help: 'Sics floats at the edge of the screen. Drag him anywhere; tap him to ask how you are doing, what to train, or to be taken somewhere in the app. He works from your own workouts on this phone and, unless you turn on Smart Sics below, sends nothing anywhere.' },
    { key: 'coachTips', type: 'toggle', label: 'Let Sics speak up', def: true, help: 'Once a day, when you open the app, he may say one short thing: a muscle that has had the fewest sets lately, or that it has been a while.' },
    { key: 'coachWander', type: 'toggle', label: 'Let Sics wander', def: true, help: 'Now and then he drifts to another spot on the screen on his own, and sometimes stops to look at something. Off: he stays where you put him.' },
    { key: 'micMode', type: 'select', label: 'The mic in his chat', def: 'type', options: [['type', 'Types what I say and sends it'], ['talk', 'Listens and answers out loud']], help: 'Types what I say: tap the mic, say one thing, and it appears in the box and goes to Sics when you stop talking (his answer comes in writing). Listens and answers out loud: the way it worked before 0.19.0. Live is the button for a back-and-forth conversation.' },
    { key: 'voiceOut', type: 'toggle', label: 'Sics answers out loud', def: true, help: 'Every answer in his chat is spoken in his own voice as well as written, whether you typed or talked (also in his little window over other apps). Not while your phone\u2019s media volume is all the way down. Off: written only.' },
    { key: 'voiceRemarks', type: 'toggle', label: 'Talk between sets (Live)', def: true, help: 'In a Live conversation during a workout he says the odd thing after a set, from your own numbers (last time\'s same set, a new record), and tells you when your rest is up.' },
    { id: 'voicepick', type: 'button', label: 'His voice', help: 'Pick the voice he talks in: the voices on this phone (offline), natural human-sounding voices (online, through SIC\'s relay, with Smart Sics on), and how much robot effect goes on top.', btn: 'Choose' },
    { key: 'voiceRobot', type: 'select', label: 'Robot effect', def: 60, options: [[0, 'Plain'], [35, 'Light robot'], [60, 'Robot'], [85, 'Heavy robot']], help: 'How much robot is in his voice, whichever voice he uses.' },
    { id: 'voicetest', type: 'button', label: 'Hear his voice', help: 'Sics says a line in the voice you picked.', btn: 'Play' },
    { key: 'voiceEars', type: 'toggle', label: 'Beep-free listening', def: true, help: 'With Smart Sics on, Live and the microphone use SIC\'s own ears: the microphone stays open quietly (no start beeps) and Smart Sics hears what you said. Off, or without Smart Sics: the phone\'s speech recognizer, which beeps when it starts.' },
    { key: 'coachFan', type: 'toggle', label: 'Tap Sics for his menu', def: true, help: 'A tap on Sics fans out Talk, Live, Notebook, Timer and Console. Off: a tap opens his chat straight away.' },
    { id: 'coachask', type: 'button', label: 'Ask Sics something', help: 'Opens his chat even if he is hidden.', btn: 'Ask' }
  ] });
  SIC.settings.action('coachask', function () {
    if (typeof toggleSettingsModal === 'function' && $('settingsModal') && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal();
    setTimeout(function () { open(); }, 250);
  });
  SIC.on('cfg:coachOn', function () { dock(); });
  SIC.on('tour:start', function () { tourSeen = true; dock(false); }); SIC.on('tour:end', function () { setTimeout(function () { dock(); }, 300); });
  SIC.coach = { parkAt: parkAt, unparkGame: unparkGame, parked: function () { return S.park; }, updateTour: updateTour, installNudge: installNudge, installGuide: instGuide, open: open, close: close, isOpen: function () { return S.open; }, ask: ask, intents: intents, addIntent: addIntent, remote: remote, remoteOn: function () { return R.on; }, remotePlan: remotePlan, stats: stats, suggest: suggest, records: records, review: review, goTab: goTab, fly: fly, poke: poke, say: say, stop: stop, status: status, dock: dock, tip: tipOfDay, run: run, wander: wanderNow, kit: { park: park, askLocal: askLocal, reply: reply, note: note, drawLog: drawLog, hideSay: hideSay, open: open, close: close, run: run, fly: fly, poke: poke, say: say, stop: stop, tabEl: tabEl, goTab: goTab, sessionsStep: sessionsStep, followUps: followUps, byText: byText, visible: visible, menus: menus, closeBtn: closeBtn, coverOf: coverOf, closeOne: closeOne, clearFor: clearFor, closeSteps: closeSteps, consoleSteps: consoleSteps, typeSteps: typeSteps, exitSteps: exitSteps, moveTo: moveTo, fan: fan, fanOpen: fanOpen, msgs: function () { return S.msgs; }, panel: function () { build(); return S.panel; }, isOpen: function () { return S.open; }, hist: hist, tsOf: tsOf }, match: function (t) { var m = match(t); return m ? m.intent.id : null; } };
  document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { dock(); setTimeout(function () { if (!updateTour() && !installNudge()) tipOfDay(); }, 2500); }, 1200); });
  if (document.readyState !== 'loading') setTimeout(function () { dock(); setTimeout(function () { if (!updateTour() && !installNudge()) tipOfDay(); }, 2500); }, 1200);
})();
