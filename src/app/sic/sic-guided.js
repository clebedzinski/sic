/* ============================================================================================
   SIC guided warm-up, cool-down and the workout recap (v0.20.0, wave 3)
     #46 guided warm-up and cool-down: short timed flows built from today's muscles (about 4 to 5 minutes), one step at a
         time with a big countdown, the movement drawn when the guide has an animation for it, and Sics saying each cue.
         "Warm up with Sics" sits at the top of the Log until the first set is logged, "Cool down" after that and on the
         workout summary. Pause, back, skip, close.
     #44 workout recap: "Watch the recap" on the workout summary plays five story cards (the day, the work, records,
         the muscles it hit, Sics's verdict) that move on by themselves; the last one shares the workout card.
   SIC.guided { plan(kind, muscles), start(kind), stop(), state(), recap(rec, prs), recapState() }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h;
  SIC.cfg.def('guideBtns', true); SIC.cfg.def('guideVoice', true); SIC.cfg.def('recapBtn', true);

  // ------------------------------------------------------------------ the steps: [name, seconds, cue, which muscles it is for ('*' always), animation names to try]
  var UP = ['CHEST', 'SHOULDERS', 'TRICEPS', 'BACK', 'BICEPS'], LOW = ['QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES'];
  var WARM = [
    ['Jumping jacks', 40, 'Easy pace. You\'re just turning the engine on.', '*', ['Jumping Jacks', 'Jumping Jack']],
    ['Arm circles', 30, 'Small circles, then bigger. Switch direction halfway.', '*', []],
    ['Hip circles', 30, 'Hands on hips, big slow circles, both ways.', '*', []],
    ['Cross-body arm swings', 30, 'Hug yourself, then open wide. Loose and quick.', UP, []],
    ['Push-ups', 30, 'Ten slow ones. Not a set, a rehearsal.', ['CHEST', 'SHOULDERS', 'TRICEPS'], ['Push-Up', 'Push-up', 'Pushups']],
    ['Cat-cow', 30, 'On all fours: round the back, then let it sag. Slow.', ['BACK', 'BICEPS', 'CORE'], ['Cat-Cow', 'Cat Cow']],
    ['Bodyweight squats', 40, 'Sit down slowly, pause at the bottom, stand tall.', LOW, ['Bodyweight Squat', 'Air Squat']],
    ['Leg swings', 40, 'Hold something. Front to back, ten each leg.', LOW, []],
    ['Glute bridges', 30, 'Squeeze at the top for a second each time.', ['GLUTES', 'HAMSTRINGS', 'QUADS'], ['Glute Bridge', 'Bridge']],
    ['Dead bug', 30, 'Back flat on the floor, opposite arm and leg, slow.', ['CORE'], ['Dead Bug']]
  ];
  var COOL = [
    ['Walk it off', 40, 'Slow walk, slow breaths. In through the nose.', '*', []],
    ['Doorway chest stretch', 40, 'Forearm on the frame, step through until the chest opens.', ['CHEST', 'SHOULDERS'], []],
    ['Cross-body shoulder stretch', 40, 'Twenty seconds each arm. Pull gently.', ['SHOULDERS', 'BACK'], []],
    ['Overhead triceps stretch', 40, 'Hand down your back, elbow up. Twenty each arm.', ['TRICEPS'], []],
    ['Child\'s pose', 45, 'Sit back on your heels, arms long, breathe into your back.', ['BACK', 'BICEPS', 'CORE'], ['Child\'s Pose']],
    ['Standing quad stretch', 40, 'Heel to glute, knees together. Twenty each leg.', ['QUADS'], []],
    ['Hamstring stretch', 40, 'Leg straight on a bench, hinge at the hip. No bouncing.', ['HAMSTRINGS', 'GLUTES', 'QUADS'], []],
    ['Figure-four stretch', 40, 'Ankle over the other knee, sit back. Twenty each side.', ['GLUTES'], []],
    ['Calf stretch', 40, 'Hands on a wall, back heel down. Twenty each side.', ['CALVES', 'QUADS'], []],
    ['Box breathing', 30, 'Four in, hold four, four out, hold four. That\'s it. You\'re done.', '*', []]
  ];
  function todayMuscles() {
    var o = {}; try { appState.routines[appState.activeRoutineId].days[appState.activeDay].forEach(function (e) { if (e.muscle) o[e.muscle] = 1; if (e.muscle === 'QUADS') { o.HAMSTRINGS = 1; o.GLUTES = 1; } }); } catch (e) {}
    return Object.keys(o);
  }
  function plan(kind, mus) {
    mus = mus || todayMuscles();
    var src = kind === 'cool' ? COOL : WARM, all = !mus.length;
    var steps = src.filter(function (s) { return s[3] === '*' || all || s[3].some(function (m) { return mus.indexOf(m) >= 0; }); });
    if (kind !== 'cool' && steps.length > 7) steps = steps.slice(0, 3).concat(steps.slice(3).slice(0, 4));
    return steps.map(function (s) { return { name: s[0], secs: s[1], cue: s[2], anim: s[4] }; });
  }

  // ------------------------------------------------------------------ the player
  var G = null;
  function animFor(st) {
    var A = window.SICANIM; if (!A || !A.has || !A.mini) return null;
    for (var i = 0; i < st.anim.length; i++) if (A.has(st.anim[i])) { var m = A.mini(st.anim[i]); if (m && m.n) return m; }
    return null;
  }
  function say(text) {
    if (SIC.cfg.get('guideVoice') === false || SIC.cfg.get('voiceOut') === false) return;
    try { if (SIC.native && SIC.native.call && SIC.native.call('vol', '') === '0') return; } catch (e) {}
    try { if (SIC.voice && SIC.voice.speak) SIC.voice.speak(text); } catch (e) {}
  }
  function el() {
    var d = $('sicGuided');
    if (!d) {
      d = document.createElement('div'); d.id = 'sicGuided'; d.className = 'sic-gd hidden'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      d.innerHTML = '<div class="sic-gd-top"><span data-gdk></span><button type="button" data-gd="x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>' +
        '<div class="sic-gd-bars" data-gdbars></div><div class="sic-gd-fig" data-gdfig></div>' +
        '<div class="sic-gd-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" data-gdring/></svg><b data-gdsec></b></div>' +
        '<h2 data-gdname></h2><p data-gdcue></p><p class="sic-gd-next" data-gdnext></p>' +
        '<div class="sic-gd-ctl"><button type="button" data-gd="back" aria-label="Back"><i class="fa-solid fa-backward-step"></i></button><button type="button" data-gd="pause" class="big" aria-label="Pause"><i class="fa-solid fa-pause"></i></button><button type="button" data-gd="skip" aria-label="Skip"><i class="fa-solid fa-forward-step"></i></button></div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-gd]') : null; if (!b || !G) return;
        var a = b.getAttribute('data-gd');
        if (a === 'x') stop(true); else if (a === 'pause') pause(); else if (a === 'skip') go(G.i + 1); else if (a === 'back') go(Math.max(0, G.i - (G.left < G.steps[G.i].secs - 3 ? 0 : 1)));
      });
    }
    return d;
  }
  function draw() {
    if (!G) return;
    var d = el(), st = G.steps[G.i], C = 2 * Math.PI * 52, ring = d.querySelector('[data-gdring]');
    d.querySelector('[data-gdsec]').textContent = Math.ceil(G.left);
    ring.style.strokeDasharray = C; ring.style.strokeDashoffset = C * (1 - G.left / st.secs);
    if (G.anim) {
      var fig = d.querySelector('[data-gdfig]'), sv = fig.querySelector('svg');
      if (!sv) { fig.innerHTML = '<svg viewBox="0 0 340 300" aria-hidden="true" focusable="false"></svg>'; sv = fig.querySelector('svg'); }
      sv.innerHTML = G.anim.frame(Math.floor((Date.now() - G.t0) / 1000 * G.anim.n / (G.anim.dur || 4)));
    }
  }
  function go(i) {
    if (!G) return;
    if (i >= G.steps.length) { finish(); return; }
    G.i = i; var st = G.steps[i], d = el();
    G.left = st.secs; G.anim = animFor(st); G.t0 = Date.now(); G.ticked = {};
    d.querySelector('[data-gdk]').textContent = (G.kind === 'cool' ? 'Cool-down' : 'Warm-up') + ' · ' + (i + 1) + ' of ' + G.steps.length;
    d.querySelector('[data-gdname]').textContent = st.name;
    d.querySelector('[data-gdcue]').textContent = st.cue;
    d.querySelector('[data-gdnext]').textContent = G.steps[i + 1] ? 'Next: ' + G.steps[i + 1].name : 'Last one';
    d.querySelector('[data-gdfig]').innerHTML = G.anim ? '' : '<img src="sic/sics-still.png" alt="" class="sic-gd-sics">';
    d.querySelector('[data-gdbars]').innerHTML = G.steps.map(function (s, k) { return '<i class="' + (k < i ? 'done' : k === i ? 'on' : '') + '"></i>'; }).join('');
    draw(); say(st.name + '. ' + st.cue);
    SIC.haptic && SIC.haptic('ready');
  }
  function tick() {
    if (!G || G.paused) return;
    var now = Date.now(), dt = (now - G.last) / 1000; G.last = now;
    G.left -= dt;
    var s = Math.ceil(G.left); if (s <= 3 && s > 0 && !G.ticked[s]) { G.ticked[s] = 1; SIC.haptic && SIC.haptic('tick'); }
    if (G.left <= 0) { go(G.i + 1); return; }
    draw();
  }
  function pause() {
    if (!G) return; G.paused = !G.paused; G.last = Date.now();
    var b = el().querySelector('[data-gd="pause"]'); b.innerHTML = '<i class="fa-solid ' + (G.paused ? 'fa-play' : 'fa-pause') + '"></i>'; b.setAttribute('aria-label', G.paused ? 'Play' : 'Pause');
  }
  function start(kind, mus) {
    stop();
    var steps = plan(kind === 'cool' ? 'cool' : 'warm', mus); if (!steps.length) return false;
    G = { kind: kind === 'cool' ? 'cool' : 'warm', steps: steps, i: 0, left: 0, paused: false, last: Date.now() };
    var d = el(); d.classList.remove('hidden'); document.body.classList.add('sic-gd-open');
    G.iv = setInterval(tick, 200); go(0);
    SIC.emit('guide:start', { kind: G.kind, n: steps.length });
    return true;
  }
  function stop(byUser) {
    if (!G) return;
    clearInterval(G.iv); var k = G.kind, i = G.i, n = G.steps.length; G = null;
    var d = $('sicGuided'); if (d) d.classList.add('hidden'); document.body.classList.remove('sic-gd-open');
    try { if (SIC.voice && SIC.voice.hush) SIC.voice.hush(); } catch (e) {}
    if (byUser && i < n - 1 && SIC.quip) SIC.quip(k === 'cool' ? 'Half a cool-down is still more than most people do.' : 'Short warm-up. Do a couple of light sets first, then.');
  }
  function finish() {
    var k = G && G.kind; stop(false);
    var done = Object.assign({}, SIC.cfg.get('guideDone') || {}); done[k] = new Date().toDateString(); SIC.cfg.set('guideDone', done);
    SIC.emit('guide:done', { kind: k });
    if (SIC.quip) SIC.quip(k === 'cool' ? 'Cooled down. Drink some water; you earned the couch.' : 'Warm. Two light sets of your first lift, then we work.');
    try { renderExercises(); } catch (e) {}
  }

  // ------------------------------------------------------------------ buttons on the Log and the workout summary
  function anyDone() { try { var p = activePartnerKey(); return Object.keys(appState.currentSession).some(function (k) { return (appState.currentSession[k].sets || []).some(function (s) { return isSetDone(s, p); }); }); } catch (e) { return false; } }
  function bar() {
    var box = $('exerciseCardsContainer'); if (!box) return;
    var today = new Date().toDateString(), done = SIC.cfg.get('guideDone') || {}, cool = anyDone();
    if (SIC.cfg.get('guideBtns') === false || !box.children.length || (!cool && done.warm === today) || (cool && done.cool === today)) { SIC.toolChip('data-gdchip', ''); return; }
    var n = plan(cool ? 'cool' : 'warm'), mins = Math.max(1, Math.round(n.reduce(function (a, s) { return a + s.secs; }, 0) / 60));
    SIC.toolChip('data-gdchip', '<button type="button" id="sicGuideBar" data-gdchip data-gdstart="' + (cool ? 'cool' : 'warm') + '" class="sic-tchip sic-gdchip" aria-label="' + (cool ? 'Cool down' : 'Warm up') + ' with Sics: ' + n.length + ' moves, about ' + mins + ' min, for today\'s muscles"><i class="fa-solid fa-play"></i> ' + (cool ? 'Cool down' : 'Warm up') + '</button>');
  }

  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-gdstart]') : null; if (!b) return; e.preventDefault(); if ($('summaryModal') && !$('summaryModal').classList.contains('hidden') && typeof closeSummaryModal === 'function') closeSummaryModal(); start(b.getAttribute('data-gdstart')); });
  var _re = window.renderExercises;
  if (typeof _re === 'function') window.renderExercises = function () { var r = _re.apply(this, arguments); try { bar(); } catch (e) { SIC.err(e, 'guide bar'); } return r; };
  SIC.on('flow:logged', function () { setTimeout(function () { try { bar(); } catch (e) {} }, 50); });

  // ------------------------------------------------------------------ #44 the recap
  var RC = null;
  function n(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function fmt(x) { return Math.round(x).toLocaleString('en-US'); }
  function stats(rec, p) {
    var vol = 0, sets = 0, ex = 0, top = null;
    (rec.exercises || []).forEach(function (e) {
      if ((e.partner || 'batman') !== p || e.muscle === 'CARDIO') return;
      var did = 0;
      (e.sets || []).forEach(function (s) {
        if (s.type === 'Warmup' || !(parseInt(s.reps, 10) > 0)) return;
        var w = n(s.weight), r = parseInt(s.reps, 10); vol += w * r; sets++; did = 1;
        var est = r >= 2 ? w * (1 + r / 30) : w; if (w > 0 && (!top || est > top.est)) top = { name: e.exercise, w: w, r: r, est: est };
      });
      ex += did;
    });
    return { vol: vol, sets: sets, ex: ex, top: top };
  }
  function verdict(S, prs) {
    if (prs.length > 1) return prs.length + ' records in one workout. I need to sit down. I don\'t have legs. Still.';
    if (prs.length) return 'A record and ' + S.sets + ' honest sets. That\'s a good day at the office.';
    if (S.sets >= 20) return S.sets + ' sets. No records, all work. That\'s how records get made.';
    if (S.sets >= 8) return 'Solid. Not flashy, just done. Done beats flashy.';
    return 'Short one. Short counts. The streak doesn\'t care how long it was.';
  }
  function slides(rec, prs, p) {
    var S = stats(rec, p), d = new Date(rec.ts || Date.now()), out = [];
    out.push('<div class="sic-rc-s"><small>' + h(d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })) + '</small><h2>' + h(rec.dayName || 'Workout') + '</h2><img src="sic/sics-still.png" alt="" class="sic-rc-sics"><p>Done. Let\'s look at it.</p></div>');
    out.push('<div class="sic-rc-s"><small>The work</small><h2 class="sic-rc-big" data-count="' + Math.round(S.vol) + '">' + fmt(S.vol) + '</h2><p>pounds moved</p><div class="sic-rc-row"><span><b>' + S.sets + '</b> sets</span><span><b>' + S.ex + '</b> exercises</span></div></div>');
    out.push('<div class="sic-rc-s"><small>Records</small>' + (prs.length ? '<div class="sic-rc-cup"><i class="fa-solid fa-trophy"></i></div>' + prs.map(function (x) { return '<p class="sic-rc-pr"><b>' + h(x.exercise) + '</b> ' + fmt(x.weight) + ' × ' + (x.reps || '') + (x.prev ? ' <small>(was ' + fmt(x.prev) + ')</small>' : '') + '</p>'; }).join('') : '<h2>None today</h2><p>The work still counts. Records come from days like this one.</p>') +
      (S.top ? '<p class="sic-rc-top">Best set: <b>' + h(S.top.name) + '</b> ' + fmt(S.top.w) + ' × ' + S.top.r + '</p>' : '') + '</div>');
    if (SIC.bodymap && SIC.bodymap.svg && SIC.bodymap.of) { var m = SIC.bodymap.of(rec, p), top = Object.keys(m).reduce(function (a, k) { return Math.max(a, m[k]); }, 0); out.push('<div class="sic-rc-s"><small>What it hit</small>' + SIC.bodymap.svg(SIC.bodymap.heat(m, top || 1), { label: 'Muscles this workout worked' }) + '<p class="sic-rc-top">' + h(Object.keys(m).filter(function (k) { return m[k] >= top * 0.5 && m[k] > 0; }).map(function (k) { return k.charAt(0) + k.slice(1).toLowerCase(); }).join(', ')) + '</p></div>'); }
    out.push('<div class="sic-rc-s"><small>Sics says</small><img src="sic/sics-still.png" alt="" class="sic-rc-sics"><p class="sic-rc-say">' + h(verdict(S, prs)) + '</p><div class="sic-rc-btns"><button type="button" data-rc="share"><i class="fa-solid fa-image"></i> Share a card</button><button type="button" data-rc="done">Done</button></div></div>');
    return out;
  }
  function recEl() {
    var d = $('sicRecap');
    if (!d) {
      d = document.createElement('div'); d.id = 'sicRecap'; d.className = 'sic-rc hidden'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Workout recap');
      d.innerHTML = '<div class="sic-rc-bars" data-rcbars></div><button type="button" class="sic-rc-x" data-rc="done" aria-label="Close"><i class="fa-solid fa-xmark"></i></button><div class="sic-rc-stage" data-rcstage></div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) {
        if (!RC) return;
        var b = e.target.closest ? e.target.closest('[data-rc]') : null;
        if (b) { var a = b.getAttribute('data-rc'); if (a === 'done') recapStop(); else if (RC.act && RC.act[a]) { var fa = RC.act[a]; recapStop(); try { fa(); } catch (x) { SIC.err(x, 'story ' + a); } } else if (a === 'share') { var r = RC.rec, pr = RC.prs; recapStop(); try { SIC.life.showCard(r, pr.length ? pr : null); } catch (x) { SIC.err(x, 'recap share'); } } return; }
        var x = e.clientX, w = window.innerWidth || 390;
        show(x < w * 0.33 ? RC.i - 1 : RC.i + 1);
      });
    }
    return d;
  }
  function countUp(elm) {
    var to = +elm.getAttribute('data-count'), t0 = Date.now(), reduce = false;
    try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduce || !to) return;
    (function f() { var k = Math.min(1, (Date.now() - t0) / 1100), v = to * (1 - Math.pow(1 - k, 3)); elm.textContent = fmt(v); if (k < 1 && RC) requestAnimationFrame(f); })();
  }
  function show(i) {
    if (!RC) return;
    if (i < 0) i = 0;
    if (i >= RC.s.length) { recapStop(); return; }
    RC.i = i; clearTimeout(RC.t);
    var d = recEl(), st = d.querySelector('[data-rcstage]');
    st.innerHTML = RC.s[i]; st.firstChild.classList.add('in');
    d.querySelector('[data-rcbars]').innerHTML = RC.s.map(function (x, k) { return '<i class="' + (k < i ? 'done' : k === i ? 'on' : '') + '"><b style="animation-duration:' + RC.ms + 'ms"></b></i>'; }).join('');
    var c = st.querySelector('[data-count]'); if (c) countUp(c);
    if (i < RC.s.length - 1) RC.t = setTimeout(function () { show(i + 1); }, RC.ms);
  }
  function recap(rec, prs, o) {
    o = o || {};
    rec = rec || (appState.history || [])[0]; if (!rec) return false;
    var p = o.partner || 'batman';
    prs = (prs || (rec.exercises || []).filter(function (e) { return e.pr; }).map(function (e) { return { exercise: e.exercise, partner: e.partner || 'batman', weight: e.pr.weight, reps: e.pr.reps, prev: e.pr.prev }; })).filter(function (x) { return (x.partner || 'batman') === p; });
    RC = { rec: rec, prs: prs, s: slides(rec, prs, p), i: 0, ms: o.ms || 3600 };
    var d = recEl(); d.setAttribute('aria-label', 'Workout recap'); d.classList.remove('hidden'); document.body.classList.add('sic-gd-open');
    show(0); SIC.emit('recap:start', { n: RC.s.length });
    return RC.s.length;
  }
  // 0.22.0: any set of slides through the same player (Year in Iron). act: { name: fn } for buttons marked data-rc="name"
  function story(sl, o) {
    o = o || {}; if (!sl || !sl.length) return false;
    RC = { rec: null, prs: [], s: sl, i: 0, ms: o.ms || 4200, act: o.act || {} };
    var d = recEl(); d.setAttribute('aria-label', o.label || 'Story'); d.classList.remove('hidden'); document.body.classList.add('sic-gd-open');
    show(0); SIC.emit('recap:start', { n: RC.s.length, story: o.id || 'story' });
    return RC.s.length;
  }
  function recapStop() { if (!RC) return; clearTimeout(RC.t); RC = null; var d = $('sicRecap'); if (d) d.classList.add('hidden'); document.body.classList.remove('sic-gd-open'); }
  if (typeof window.showWorkoutSummary === 'function') {
    var _sws = window.showWorkoutSummary;
    window.showWorkoutSummary = function (record, newPRs) {
      var r = _sws.apply(this, arguments);
      try {
        var box = $('summaryPRs'), row = $('sicSumRow');
        if (box && (SIC.cfg.get('recapBtn') !== false || SIC.cfg.get('guideBtns') !== false)) {
          if (!row) { row = document.createElement('div'); row.id = 'sicSumRow'; row.className = 'grid grid-cols-2 gap-2 mt-3'; box.parentNode.insertBefore(row, box.nextSibling); }
          row.innerHTML = (SIC.cfg.get('recapBtn') !== false ? '<button type="button" data-recap class="py-2.5 themed-input border rounded-xl text-xs font-black flex items-center justify-center gap-1.5"><i class="fa-solid fa-play themed-accent-text"></i> Watch the recap</button>' : '') +
            (SIC.cfg.get('guideBtns') !== false ? '<button type="button" data-gdstart="cool" class="py-2.5 themed-input border rounded-xl text-xs font-black flex items-center justify-center gap-1.5"><i class="fa-solid fa-wind themed-accent-text"></i> Cool down</button>' : '');
          row.onclick = function (e) { if (e.target.closest && e.target.closest('[data-recap]')) { if (typeof closeSummaryModal === 'function') closeSummaryModal(); recap(record, null); } };
        }
      } catch (e) { SIC.err(e, 'summary buttons'); }
      return r;
    };
  }

  // ------------------------------------------------------------------ Sics, settings
  function ready() {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'warmup', re: /\b(warm me up|warm.?up (with me|routine|flow|now)|guided warm.?up|let'?s warm up|start (a|the) warm.?up)\b/, run: function () { setTimeout(function () { start('warm'); }, 600); return { say: 'Warm-up for today\'s muscles. Follow the screen; I\'ll call it out.' }; } }, 'help');
    add({ id: 'cooldown', re: /\b(cool ?down|cool me down|stretch(es|ing)? (with me|now|routine)|guided stretch|let'?s stretch)\b/, run: function () { setTimeout(function () { start('cool'); }, 600); return { say: 'Cool-down. Slow breaths. I\'ll count.' }; } }, 'help');
    add({ id: 'recap', re: /\b(recap|replay (my|the|that) workout|how did (i|that) (do|go)( today)?|show me my workout)\b/, run: function () { if (!(appState.history || []).length) return { say: 'Nothing to recap yet. Finish a workout first.' }; setTimeout(function () { recap(); }, 500); return { say: 'Your last workout, the highlight reel.' }; } }, 'help');
  }
  setTimeout(ready, 0);
  SIC.settings.group({ id: 'guide20', page: 'workout', title: 'Warm-up, cool-down and recap', icon: 'fa-person-running', rows: [
    { key: 'guideBtns', type: 'toggle', label: 'Guided warm-up and cool-down', def: true, help: 'A button at the top of the Log: a 4 to 5 minute warm-up for today\'s muscles before your first set, a cool-down after. Sics talks you through it.', onChange: function () { try { renderExercises(); } catch (e) {} } },
    { key: 'guideVoice', type: 'toggle', label: 'Sics says each step', def: true, help: 'He reads out each move as it starts (not when Sics answers out loud is off or your volume is down).' },
    { key: 'recapBtn', type: 'toggle', label: 'Workout recap', def: true, help: '"Watch the recap" on the workout summary: five story cards about the workout you just finished.' }
  ] });

  SIC.guided = { story: story, plan: plan, start: start, stop: stop, state: function () { return G ? { kind: G.kind, i: G.i, n: G.steps.length, name: G.steps[G.i].name, left: G.left, paused: G.paused, anim: !!G.anim } : null; }, skip: function () { if (G) go(G.i + 1); },
    recap: recap, recapStop: recapStop, recapState: function () { return RC ? { i: RC.i, n: RC.s.length } : null; }, next: function () { if (RC) show(RC.i + 1); } };
})();
