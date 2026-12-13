/* ============================================================================================
   Sics's clips (0.28.0): Grok's hand-made animations take over from the drawn-on faces.
     - Every moment Sics already had (faces/moods, talking, thinking, props, the controller and headset, flying when flung, dozing off,
       idle life, a record, a milestone, a streak) now plays a real clip: in -> loop -> out, one-shots return him to his floating pose.
     - New moments: blinks and glances while he floats, pokes when you tap him, picked up / dropped / flung, timers, reminders, notebook,
       console, bug reports, food and water, weigh-ins, games, voice, gear on and off.
     - 33 moods for Smart Sics instead of 13 (excited, laughing, cocky, mischievous, nervous, relieved, embarrassed, skeptical...).
   How: the clips are animated AVIF with see-through backgrounds (sic/anim/, made by tools/anim_build.py from Grok's files; index.js
   says what each one is). Two pictures take turns in his spot: the next clip is decoded out of sight, then swapped in, so nothing
   flickers. A clip's bytes are read once and every play gets a fresh object URL, so a one-shot always starts from its first frame.
   When he faces the other way, the clip's mirrored copy (-l) is used where there is one, so the 6 on his chest still reads right.
   With reduced motion he holds a still. Where clips can't play (no AVIF, files missing) the old drawn rig stays.
   When it's on, SIC.rig IS this engine (same calls), so everything that already moved him keeps working.
   SIC.clips = { on, play(id, opts), event(name), hasMood(m), moods, state, ids, _engine }
   cfg sicsClips (default on): Settings > About > Sics the coach > "His animations".
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  SIC.cfg.def('sicsClips', true); SIC.cfg.def('sicsSplash', true);
  var DIR = 'sic/anim/', SW = 84, SH = 102;
  var E = { on: false, idx: null, imgs: [], show: 0, cur: '', want: '', once: null, queue: [], mood: '', moodUntil: 0, talk: false, held: {}, sleep: false,
    temp: null, idleVar: 'core-idle', nextMicro: 0, nextVar: 0, timer: 0, tick: 0, bytes: {}, urls: {}, direct: false, gen: 0, wear: [], seq: 0, flipped: false, failed: 0 };
  var MOODS = ['happy', 'proud', 'smug', 'worried', 'sleepy', 'surprised', 'love', 'angry', 'sad', 'wink', 'dizzy', 'think', 'glitch', 'neutral',
    'excited', 'laughing', 'cocky', 'mischievous', 'nervous', 'relieved', 'embarrassed', 'skeptical', 'confused', 'determined', 'disgusted', 'eyeroll',
    'impressed', 'scared', 'shocked', 'touched', 'bored', 'annoyed'];
  var MOOD_CLIP = { think: 'core-think' };                                                    // everything else is mood-<name>
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function now() { return Date.now(); }
  function dock() { return document.getElementById('sicCoach'); }
  function bob() { return document.querySelector('#sicCoach .sic-co-sics .bob'); }
  function flipped() { var fl = document.querySelector('#sicCoach .sic-co-sics .fl'); return !!(fl && fl.classList.contains('on')); }
  function has(id) { return !!(E.idx && E.idx[id]); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ------------------------------------------------------------------ the clips' bytes and URLs
  function bytes(file) {
    if (E.bytes[file]) return E.bytes[file];
    E.bytes[file] = new Promise(function (ok, no) {
      var x = new XMLHttpRequest(); x.open('GET', DIR + file); x.responseType = 'arraybuffer';
      x.onload = function () { if ((x.status === 200 || x.status === 0) && x.response && x.response.byteLength) ok(x.response); else no(new Error('clip ' + file + ' ' + x.status)); };
      x.onerror = function () { no(new Error('clip ' + file)); };
      x.send();
    });
    E.bytes[file].catch(function () { delete E.bytes[file]; });
    return E.bytes[file];
  }
  // a fresh URL for every play (a shared one wouldn't restart a one-shot); reading bytes isn't allowed: the plain path, once
  function url(file) {
    if (E.direct) return Promise.resolve(DIR + file);
    return bytes(file).then(function (b) { return URL.createObjectURL(new Blob([b], { type: /\.webp$/.test(file) ? 'image/webp' : 'image/avif' })); },
      function () { E.direct = true; return DIR + file; });
  }

  // ------------------------------------------------------------------ in his spot: two pictures taking turns
  function mount() {
    var b = bob(); if (!b) return false;
    if (!E.imgs.length || !b.contains(E.imgs[0])) {
      E.imgs = [0, 1].map(function () { var i = document.createElement('img'); i.className = 'sic-clip'; i.alt = ''; i.draggable = false; i.setAttribute('aria-hidden', 'true'); i.style.visibility = 'hidden'; b.appendChild(i); return i; });
    }
    b.classList.add('sic-clipped');
    var d = dock(); if (d) d.classList.add('sic-clipped');
    return true;
  }
  function unmount() {
    E.imgs.forEach(function (i) { if (i.src && i.src.indexOf('blob:') === 0) URL.revokeObjectURL(i.src); i.remove(); }); E.imgs = [];
    var b = bob(); if (b) b.classList.remove('sic-clipped');
    var d = dock(); if (d) d.classList.remove('sic-clipped');
  }
  // which file: the mirror when he faces the other way and there is one; reduced motion: a still
  function fileFor(id) {
    var c = E.idx[id]; if (!c) return null;
    var f = flipped(), mid = f && c.l && E.idx[c.l] ? c.l : '';
    var use = mid ? E.idx[mid] : c;
    if (reduced()) return { f: use.s || (E.idx['core-idle'] && E.idx['core-idle'].s) || use.f, c: use, mirror: !!mid };
    return { f: use.f, c: use, mirror: !!mid };
  }
  function place(img, c, mirror) {
    var k = c.stage ? 2 : 1;
    img.style.width = SW * k + 'px'; img.style.height = SH * k + 'px';
    img.style.left = (-(k - 1) * SW / 2) + 'px'; img.style.top = (-(k - 1) * SH / 2) + 'px';
    img.style.transform = mirror ? 'scaleX(-1)' : '';                                      // (the wrapper is turned round; a mirrored copy turns back)
  }
  // show a clip; done() when a one-shot has played (its length), not for loops
  function show(id, done) {
    var F = fileFor(id); if (!F || !mount()) { if (done) setTimeout(done, 0); return; }
    var g = ++E.gen, nxt = E.imgs[1 - E.show], old = E.imgs[E.show];
    E.cur = id; E.flipped = flipped();
    url(F.f).then(function (u) {
      if (g !== E.gen) { if (u.indexOf('blob:') === 0) URL.revokeObjectURL(u); return; }
      var swap = function () {
        if (g !== E.gen) return;
        place(nxt, F.c, F.mirror);
        nxt.style.visibility = 'visible'; old.style.visibility = 'hidden';
        var prev = old.getAttribute('src'); if (prev && prev.indexOf('blob:') === 0) setTimeout(function () { URL.revokeObjectURL(prev); }, 400);
        E.show = 1 - E.show;
        clearTimeout(E.timer);
        if (done) E.timer = setTimeout(function () { if (g === E.gen) done(); }, Math.max(200, (F.c.ms || 1000) - 40));
      };
      nxt.onerror = function () { E.failed++; if (E.failed > 3 && !E.shown) fallBack(); else if (done) setTimeout(done, 0); };
      nxt.src = u;
      var p = nxt.decode ? nxt.decode() : Promise.resolve();
      p.then(function () { E.shown = true; swap(); }, function () { E.failed++; if (E.failed > 3 && !E.shown) fallBack(); else { swap(); } });
    });
  }

  // ------------------------------------------------------------------ what he should be doing
  function moodLoop(m) { var b = MOOD_CLIP[m] || ('mood-' + m); return has(b + '-loop') ? b : ''; }
  function talkLoop() {
    var m = E.mood && now() < E.moodUntil ? E.mood : '';
    if (/^(happy|proud|love|excited|laughing|impressed|cocky|touched|relieved)$/.test(m)) return 'core-talk-excited';
    if (/^(angry|worried|sad|annoyed|determined|skeptical|scared|nervous|disgusted)$/.test(m)) return 'core-talk-serious';
    return 'core-talk-calm';
  }
  // the loop he rests in, with how he gets in and out of it
  function base() {
    var t = now();
    if (E.temp && t < E.temp.until) return { id: E.temp.id };
    if (E.held.controller) return { id: 'game-controller-loop', inn: 'game-controller-in', out: 'game-controller-out' };
    if (E.held.headset) return { id: 'voice-live-listen', inn: 'voice-headset-on', out: 'voice-headset-off' };
    if (E.held.console) return { id: 'gadget-console' };
    if (E.sleep) return { id: 'core-sleep-loop', inn: 'core-sleep-in', out: 'core-sleep-out' };
    if (E.talk) return { id: talkLoop() };
    if (E.mood && t < E.moodUntil) { var b = moodLoop(E.mood); if (b) return { id: b + '-loop', inn: has(b + '-in') ? b + '-in' : '', out: has(b + '-out') ? b + '-out' : '' }; }
    return { id: E.idleVar };
  }
  var LAST = { id: '', out: '' };
  // run: one-shots first, then the loop he should be in (going out of the old loop and into the new one)
  function step() {
    if (!E.on) return;
    if (E.once) return;
    if (E.queue.length) {
      var o = E.queue.shift(); E.once = o;
      if (LAST.out && LAST.id !== o.id) { var out = LAST.out; LAST = { id: '', out: '' }; E.once = { id: out, chained: o }; show(out, afterOnce); return; }
      LAST = { id: '', out: '' };
      show(o.id, afterOnce); return;
    }
    var B = base();
    if (B.id === E.cur && E.cur) return;
    if (LAST.id && LAST.id !== B.id && LAST.out) { var lo = LAST.out; LAST = { id: '', out: '' }; E.once = { id: lo }; show(lo, afterOnce); return; }
    if (B.inn && LAST.id !== B.id && E.cur !== B.inn) { LAST = { id: '', out: '' }; E.once = { id: B.inn, into: B }; show(B.inn, afterOnce); return; }
    LAST = { id: B.id, out: B.out || '' };
    show(B.id, null);
  }
  function afterOnce() {
    var o = E.once; E.once = null;
    if (o && o.into) {
      LAST = { id: o.into.id, out: o.into.out || '' };
      if (base().id === o.into.id) { show(o.into.id, null); return; }
      step(); return;                                                                    // (it changed while he was on his way in: straight out again)
    }
    if (o && o.chained) { E.once = o.chained; show(o.chained.id, afterOnce); return; }
    if (o && o.then) o.then();
    step();
  }
  // a one-shot: queued behind the one playing (at most two waiting); urgent ones cut in
  function play(id, opts) {
    opts = opts || {};
    if (!E.on || !has(id)) return false;
    if (reduced() && !opts.force) return false;
    if (opts.urgent) { E.queue = []; E.once = null; clearTimeout(E.timer); E.queue.push({ id: id, then: opts.then }); step(); return true; }
    if (E.queue.length >= 2) return false;
    if ((E.once && E.once.id === id) || E.queue.some(function (q) { return q.id === id; })) return true;
    E.queue.push({ id: id, then: opts.then });
    step();
    return true;
  }
  // idle life: a blink or a glance now and then, another way of floating once in a while
  function tick() {
    if (!E.on) return;
    var t = now();
    if (E.temp && t >= E.temp.until) { E.temp = null; step(); }
    if (E.mood && t >= E.moodUntil) { E.mood = ''; step(); }
    if (E.once || E.queue.length || reduced() || document.hidden) return;
    var idling = /^core-idle/.test(E.cur);
    if (!idling) return;
    if (!E.nextMicro) E.nextMicro = t + 4000 + Math.random() * 6000;
    if (t > E.nextMicro) {
      E.nextMicro = t + 5000 + Math.random() * 9000;
      var r = Math.random();
      play(r < 0.45 ? 'core-blink' : r < 0.6 ? 'core-doubleblink' : r < 0.7 ? 'core-slowblink' : pick(['core-look-left', 'core-look-right', 'core-look-up', 'core-look-down']));
      return;
    }
    if (!E.nextVar) E.nextVar = t + 40000;
    if (t > E.nextVar) { E.nextVar = t + 40000 + Math.random() * 50000; var v = pick(['core-idle', 'core-idle-b', 'core-idle-c']); if (v !== E.idleVar && has(v)) { E.idleVar = v; step(); } }
  }

  // ------------------------------------------------------------------ the rig's calls, as clips
  var PROP = { stopwatch: 'work-rest-start', whistle: 'work-rest-ready', coffee: 'season-morning', dumbbell: 'idle-curl', cloth: 'idle-polish', clap: 'prog-streak' };
  var R = {
    start: function () { return start(); },
    stop: function () { return stop(); },
    on: function () { return E.on; },
    fallback: function () { return false; },
    play: function (kind) {
      if (kind === 'idle') { step(); return true; }
      if (kind === 'look') return play('core-look-you');
      if (kind === 'click') { E.seq = (E.seq % 3) + 1; return play('touch-poke-' + E.seq, { urgent: true }) || play('core-look-you'); }
      return play(kind);
    },
    face: function (name, ms) {
      name = String(name || '');
      if (E.sleep && /surprised|happy|neutral/.test(name)) { E.sleep = false; LAST = { id: '', out: '' }; play('core-wake-startled', { urgent: true }); return true; }
      if (name === 'sleepy' && (ms || 0) >= 600000) { E.sleep = true; step(); return true; }
      if (name === 'neutral') { E.mood = ''; step(); return true; }
      if (!moodLoop(name)) return false;
      E.mood = name; E.moodUntil = now() + Math.max(1200, ms || 4000); step(); return true;
    },
    glance: function (x, y, ms) {
      if (!/^core-idle/.test(E.cur) || E.once || E.queue.length) return false;
      var d = dock(); if (!d) return false;
      var r = d.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.36);
      if (Math.abs(dy) > Math.abs(dx) * 1.3) return play(dy < 0 ? 'core-look-up' : 'core-look-down');
      var right = dx > 0; if (flipped()) right = !right;                                   // the clips look the way they face; turned round, his right is the screen's left
      return play(right ? 'core-look-right' : 'core-look-left');
    },
    prop: function (name, ms) {
      if (name === 'clipboard') { E.temp = { id: 'prog-data-check', until: now() + Math.max(2600, ms || 3200) }; step(); return true; }
      return PROP[name] ? play(PROP[name]) : false;
    },
    hold: function (name, on) { var was = !!E.held[name]; if (on) E.held[name] = 1; else delete E.held[name]; if (was !== !!on) step(); return true; },
    flare: function (ms) {
      var d = dock();
      if (d && (d.classList.contains('sic-flung') || d.classList.contains('sic-fling'))) { E.temp = { id: 'touch-fling', until: now() + (ms || 900) }; step(); }
      return true;
    },
    talk: function (on) { on = !!on; if (on !== E.talk) { E.talk = on; step(); } },
    wear: function (l) {
      var before = E.wear.slice();
      if (l) SIC.cfg.set('sicsWear', l);
      var w = SIC.cfg.get('sicsWear'); E.wear = Array.isArray(w) ? w.slice() : [];
      E.wear.forEach(function (g) { if (before.indexOf(g) < 0) play('gear-' + g + '-on'); });
      before.forEach(function (g) { if (E.wear.indexOf(g) < 0) play('gear-' + g + '-off'); });
      return E.wear;
    },
    draw: function () {},
    FACES: MOODS.slice(),
    GEAR: ['sweatbands', 'headband', 'shades', 'gold', 'cape', 'crown'],
    state: function () { return { anim: E.cur, frame: 0, face: E.mood && now() < E.moodUntil ? E.mood : (E.sleep ? 'sleepy' : ''), held: Object.keys(E.held), props: [], clips: true, queue: E.queue.map(function (q) { return q.id; }), once: E.once ? E.once.id : '' }; }
  };

  // ------------------------------------------------------------------ moments of their own
  var EVENTS = { pr: 'prog-pr', prSmall: 'prog-pr-small', milestone: 'prog-milestone', streak: 'prog-streak', week: 'prog-week-report', calendar: 'prog-calendar', compare: 'prog-compare',
    timerSet: 'gadget-timer-set', timerRing: 'gadget-timer-ring', timerCancel: 'gadget-timer-cancel', reminderSet: 'gadget-reminder-set', reminderRing: 'gadget-reminder-ring',
    notebook: 'gadget-notebook-open', remember: 'gadget-remember', forget: 'gadget-forget', note: 'gadget-note', undo: 'gadget-undo', settings: 'gadget-settings',
    calculator: 'gadget-calculator', bug: 'gadget-bug-report', food: 'food-log', water: 'food-water', protein: 'food-protein-ring', supplements: 'food-supplements',
    weighIn: 'body-weigh-in', goalWeight: 'body-goal-weight', cartridge: 'game-cartridge', cheer: 'game-cheer', groan: 'game-groan', gameOver: 'game-over',
    sicsWins: 'game-sics-wins', youWin: 'game-you-beat-sics', trash: 'game-trash-talk', join: 'game-join', micTap: 'voice-mic-tap', didntCatch: 'voice-didnt-catch',
    arrive: 'core-arrive', turn: 'core-turn', levelUp: 'bond-levelup-regular', levelUpTeam: 'bond-levelup-teammate', levelUpIron: 'bond-levelup-iron',
    present: 'guide-present', point: 'guide-point', pointUp: 'guide-point-up', pointDown: 'guide-point-down', press: 'guide-press', followMe: 'guide-follow-me',
    error: 'guide-error', start: 'work-start', heavy: 'work-set-heavy', morning: 'season-morning', spin: 'meet-spin', pose: 'meet-pose-b' };
  var lastEv = {};
  function event(name, opts) {
    var id = EVENTS[name] || name; if (!E.on || !has(id)) return false;
    var d = dock(); if (!d || d.classList.contains('hidden')) return false;
    var t = now(); if (lastEv[id] && t - lastEv[id] < ((opts && opts.gap) || 6000)) return false;   // (the same moment twice in a row plays once)
    lastEv[id] = t;
    return play(id, { urgent: !!(opts && opts.urgent) });
  }

  // ------------------------------------------------------------------ switching over
  var OLD = null;
  function start() {
    if (E.on) return true;
    if (SIC.cfg.get('sicsClips') === false || !window.SIC_ANIM || !bob()) return false;
    E.idx = window.SIC_ANIM;
    if (!has('core-idle')) return false;
    if (OLD && OLD.on && OLD.on()) { try { OLD.stop(); } catch (e) {} }
    var b = bob(), oldImg = b && b.querySelector('img:not(.sic-talkimg):not(.sic-clip)');
    if (oldImg) oldImg.style.visibility = 'hidden';
    E.on = true; E.failed = 0; E.shown = false; E.cur = ''; E.queue = []; E.once = null; LAST = { id: '', out: '' };
    var w = SIC.cfg.get('sicsWear'); E.wear = Array.isArray(w) ? w.slice() : [];
    mount(); step();
    clearInterval(E.tick); E.tick = setInterval(tick, 700);
    if (E.flipWatch) E.flipWatch.disconnect();
    var fl = document.querySelector('#sicCoach .sic-co-sics .fl');
    if (fl && window.MutationObserver) { E.flipWatch = new MutationObserver(function () { if (flipped() !== E.flipped && E.cur && E.idx[E.cur] && E.idx[E.cur].l) { var c = E.cur; E.cur = ''; if (E.once) { /* the one-shot finishes as it is */ } else show(c, null); } }); E.flipWatch.observe(fl, { attributes: true, attributeFilter: ['class'] }); }
    SIC.emit('clips:on', true);
    return true;
  }
  function stop() {
    if (!E.on) return;
    E.on = false; E.gen++; clearInterval(E.tick); clearTimeout(E.timer);
    if (E.flipWatch) E.flipWatch.disconnect();
    unmount();
    var b = bob(), oldImg = b && b.querySelector('img:not(.sic-talkimg)'); if (oldImg) oldImg.style.visibility = '';
    SIC.emit('clips:on', false);
  }
  function fallBack() {                                                                    // the clips won't play here: back to the drawn rig, for good
    if (!E.on) return;
    SIC.err(new Error('Sics clips cannot play here; using the drawn rig'), 'clips');
    stop(); E.broken = true;
    if (OLD) { SIC.rig = OLD; try { OLD.start(); } catch (e) {} }
  }
  function takeOver() {
    if (E.broken || SIC.cfg.get('sicsClips') === false) return false;
    if (!OLD && SIC.rig && SIC.rig !== R) OLD = SIC.rig;
    if (!bob()) return false;
    if (!start()) return false;
    SIC.rig = R;
    return true;
  }
  function loadIndex(cb) {
    if (window.SIC_ANIM) { cb(); return; }
    var s = document.createElement('script'); s.src = DIR + 'index.js'; s.onload = function () { cb(); }; s.onerror = function () { E.broken = true; };
    document.head.appendChild(s);
  }
  // avif in an <img>: a 1x1 picture tells
  function avifOk(cb) {
    var i = new Image();
    i.onload = function () { cb(i.width > 0); }; i.onerror = function () { cb(false); };
    i.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAGobWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAALGlsb2MAAAAARAAAAgABAAAAAQAAAdAAAAAYAAIAAAABAAAB6AAAAA8AAABCaWluZgAAAAAAAgAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAGmluZmUCAAAAAAIAAGF2MDFBbHBoYQAAAAAaaXJlZgAAAAAAAAAOYXV4bAACAAEAAQAAANdpcHJwAAAAsWlwY28AAAAUaXNwZQAAAAAAAAACAAAAAgAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAOcGl4aQAAAAABCAAAAAxhdjFDgQAcAAAAADhhdXhDAAAAAHVybjptcGVnOm1wZWdCOmNpY3A6c3lzdGVtczphdXhpbGlhcnk6YWxwaGEAAAAAHmlwbWEAAAAAAAAAAgABBAECgwQAAgQFBocIAAAAL21kYXQKBRgANsAgMg8cgAAAWAAAAACv7KrxS4AKBBgANtEyBxyAAAFgBA8=';
  }
  function boot() {
    if (SIC.cfg.get('sicsClips') === false) return;
    avifOk(function (ok) {
      if (!ok) { E.broken = true; return; }
      loadIndex(function () {
        var tries = 0;
        (function again() { if (takeOver() || ++tries > 40) return; setTimeout(again, 500); })();
      });
    });
  }
  SIC.on('cfg', function (k, v) {
    if (k !== 'sicsClips') return;
    if (v === false) { stop(); if (OLD) { SIC.rig = OLD; try { OLD.start(); } catch (e) {} } }
    else { E.broken = false; boot(); }
  });

  // ------------------------------------------------------------------ hooks into the rest of SIC
  SIC.on('timers:add', function () { event('timerSet'); });
  SIC.on('timers:done', function () { event('timerRing', { urgent: true }); });
  SIC.on('timers:cancel', function () { event('timerCancel'); });
  SIC.on('notebook:reminder', function () { event('reminderSet'); });
  SIC.on('notebook:open', function () { event('notebook'); });
  SIC.on('console:open', function () { if (E.on) R.hold('console', true); });
  SIC.on('console:close', function () { if (E.on) R.hold('console', false); });
  SIC.on('bugask:written', function () { event('bug'); });
  SIC.on('retro:play', function () { event('cartridge'); });
  SIC.on('retro:over', function (id, score, info) { info = info || {}; if (info.sics && info.scores) event(info.winner === 2 ? 'sicsWins' : info.winner === 1 ? 'youWin' : 'cheer', { urgent: true }); else event(score ? 'cheer' : 'gameOver', { urgent: true }); });
  SIC.on('sicsplay:start', function () { event('join'); });
  SIC.on('voice:nothing', function () { event('didntCatch'); });
  SIC.on('coach:open', function () { if (E.on && /^core-idle/.test(E.cur) && !E.once && Math.random() < 0.5) play('core-look-you'); });
  SIC.on('badges:new', function () { event('prSmall'); });
  SIC.on('chal:done', function () { event('milestone'); });
  // food, water, a weigh-in: the calls that add them
  function wrap(obj, fn, ev) { if (!obj || typeof obj[fn] !== 'function' || obj[fn].__clip) return; var f = obj[fn]; obj[fn] = function () { var r = f.apply(this, arguments); try { ev.apply(null, arguments); } catch (e) {} return r; }; obj[fn].__clip = true; }
  function hookData() {
    wrap(SIC.diary, 'add', function () { event('food'); });
    wrap(SIC.diary, 'addMany', function () { event('food'); });
    wrap(SIC.diary, 'addWater', function (d, ml) { if (ml > 0) event('water'); });
    wrap(SIC.bodylog, 'add', function (o) { if (o && o.kg != null && o.kg !== '') event('weighIn'); });
  }
  // picked up, dropped: the dock says so with its classes
  function watchDock() {
    var d = dock(); if (!d || !window.MutationObserver || d.__clipWatch) return;
    d.__clipWatch = true;
    var was = { drag: false };
    new MutationObserver(function () {
      if (!E.on) return;
      var drag = d.classList.contains('drag');
      if (drag && !was.drag) { E.temp = { id: has('touch-hold') ? 'touch-hold' : 'touch-drag', until: now() + 60000 }; step(); }
      if (!drag && was.drag) { if (E.temp && /touch-(hold|drag)/.test(E.temp.id)) E.temp = null; setTimeout(function () { if (!d.classList.contains('sic-flung')) play('touch-drop', { urgent: true }); else step(); }, 30); }
      was.drag = drag;
    }).observe(d, { attributes: true, attributeFilter: ['class'] });
  }
  SIC.on('coach:flung', function () { if (E.on) { E.temp = null; play('touch-fling-land', { urgent: true }); } });

  // the splash (index.html): away once SIC is ready and he's flown in (about a second), with a short fade
  function splashOff() {
    var sp = document.getElementById('sicSplash'); if (!sp) return;
    var t = window.__sicSplash ? Date.now() - window.__sicSplash.t0 : 9999, wait = Math.max(0, 1150 - t);
    setTimeout(function () { sp.style.opacity = '0'; setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 380); }, wait);
  }
  SIC.ready(splashOff);
  SIC.ready(function () { setTimeout(function () { boot(); hookData(); var n = 0; (function w() { watchDock(); if (!(dock() && dock().__clipWatch) && ++n < 40) setTimeout(w, 500); })(); }, 600); });
  // one clip in any <img> of Sics's size (w x h): the walkthrough's Sics uses this
  function picture(img, id, w, h) {
    if (!window.SIC_ANIM || E.broken || SIC.cfg.get('sicsClips') === false) return false;
    E.idx = E.idx || window.SIC_ANIM;
    var c = E.idx[id]; if (!c) return false;
    var turned = !!(img.closest && img.closest('.fl.on')), mirror = turned && c.l && E.idx[c.l];
    if (mirror) c = E.idx[c.l];                                                            // turned round: the mirrored copy, turned back
    var f = reduced() ? (c.s || (E.idx['core-idle'] && E.idx['core-idle'].s) || c.f) : c.f, k = c.stage ? 2 : 1;
    w = w || SW; h = h || SH;
    url(f).then(function (u) {
      var old = img.getAttribute('src');
      var swap = function () {
        img.style.position = 'absolute'; img.style.maxWidth = 'none';
        img.style.width = w * k + 'px'; img.style.height = h * k + 'px'; img.style.left = (-(k - 1) * w / 2) + 'px'; img.style.top = (-(k - 1) * h / 2) + 'px';
        img.style.transform = mirror ? 'scaleX(-1)' : '';
        if (img.parentNode && getComputedStyle(img.parentNode).position === 'static') img.parentNode.style.position = 'relative';
      };
      var pre = new Image(); pre.src = u;
      (pre.decode ? pre.decode() : Promise.resolve()).then(function () { swap(); img.src = u; if (old && old.indexOf('blob:') === 0) setTimeout(function () { URL.revokeObjectURL(old); }, 400); }, function () {});
    });
    return true;
  }
  function ready() { return !!(window.SIC_ANIM && !E.broken && SIC.cfg.get('sicsClips') !== false); }
  SIC.clips = { on: function () { return E.on; }, picture: picture, ready: ready, ms: function (id) { var c = (E.idx || window.SIC_ANIM || {})[id]; return c ? c.ms : 0; }, load: function (cb) { if (E.broken) return; loadIndex(cb || function () {}); }, play: play, event: event, hasMood: function (m) { return !!(E.on && moodLoop(m)); }, moods: function () { return MOODS.filter(function (m) { return !E.idx || m === 'neutral' || moodLoop(m); }); },
    state: function () { return R.state(); }, ids: function () { return E.idx ? Object.keys(E.idx) : []; }, start: takeOver, stop: stop, _engine: R, _E: E };
})();
