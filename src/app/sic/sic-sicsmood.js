/* ============================================================================================
   Sics's moods and body language (v0.18.0), drawn by his rig (sic-rig.js).
     - Moods: Smart Sics ends each answer with a hidden [[MOOD: x]] tag (0.18.2: at the end, not the start; at the start it pulled him into typing his actions as tags); the tag comes off the text and the speech,
       his visor shows the face and his voice takes the tone (Gemini voices). Offline, the moment picks his face.
     - Glances: his eyes follow your finger now and then, look at a toast when it pops up and at the button he is about to press.
     - Reactions: a happy face for some logged sets, worried at a missing number, proud and confetti from his chest for a record,
       fireworks for a lifetime milestone, a slow clap for a weekly streak, dizzy after a fling, a thinking spinner while Smart Sics thinks.
     - Props: a game controller while you play his games, a headset while Live listens, a stopwatch while you rest, a whistle when rest is over,
       a clipboard while he looks over a finished workout, a coffee mug on mornings.
     - Idle life: left alone he stretches, does push-ups, polishes his visor, curls a tiny dumbbell; leave him long enough (or late at night) and he dozes off.
   SIC.sicsMood: { set(m, ms), voiceStyle(), confetti(), fireworks(ms), clap(), idle(name), sleep(on), asleep(), MOODS }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  SIC.cfg.def('coachMoods', true); SIC.cfg.def('coachIdle', true); SIC.cfg.def('coachParty', true); SIC.cfg.def('coachProps', true);
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function rig() { return SIC.rig && SIC.rig.on() ? SIC.rig : null; }
  function dock() { return document.getElementById('sicCoach'); }
  function shown() { var d = dock(); return !!(d && !d.classList.contains('hidden')); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function hour() { return new Date().getHours(); }

  // ------------------------------------------------------------------ moods
  var MOODS = ['happy', 'proud', 'smug', 'worried', 'sleepy', 'surprised', 'love', 'angry', 'sad', 'wink', 'dizzy', 'think', 'glitch', 'neutral'];
  var SAME = { excited: 'happy', glad: 'happy', pleased: 'happy', cheerful: 'happy', amused: 'smug', confident: 'smug', impressed: 'proud', concerned: 'worried', nervous: 'worried', anxious: 'worried',
    tired: 'sleepy', shocked: 'surprised', amazed: 'surprised', delighted: 'love', touched: 'love', annoyed: 'angry', stern: 'angry', disappointed: 'sad', playful: 'wink', teasing: 'wink',
    confused: 'dizzy', curious: 'think', thoughtful: 'think', calm: 'neutral', serious: 'neutral' };
  var TONE = { happy: 'sounding pleased', proud: 'warm and proud', smug: 'a little smug', worried: 'concerned and gentle', sleepy: 'sleepy and slow', surprised: 'genuinely surprised',
    love: 'delighted', angry: 'stern and clipped', sad: 'quiet and a bit down', wink: 'playful', dizzy: 'dazed', think: 'thoughtful' };
  var M = { mood: '', until: 0 };
  function norm(m) { m = String(m || '').toLowerCase().trim(); if (SIC.clips && SIC.clips.hasMood(m)) return m; m = SAME[m] || m; return MOODS.indexOf(m) >= 0 ? m : ''; }   // 0.28.0: his clips have more moods than the drawn faces
  function set(m, ms) {
    m = norm(m); if (!m) return false;
    M.mood = m === 'neutral' ? '' : m; M.until = Date.now() + 25000;
    var r = rig(); if (r && M.mood) r.face(M.mood, ms || 6000);
    return true;
  }
  function voiceStyle() { return SIC.cfg.get('coachMoods') !== false && M.mood && Date.now() < M.until ? (TONE[M.mood] || '') : ''; }
  SIC.on('coach:mood', function (m) { if (SIC.cfg.get('coachMoods') !== false) set(m, 7000); });
  SIC.on('coach:thinking', function (on) { var r = rig(); if (!r) return; if (on) r.face('think', 30000); else if (r.state().face === 'think') r.face('neutral', 1); });
  SIC.ai && SIC.ai.more && SIC.ai.more.persona(function () {
    if (SIC.cfg.get('coachMoods') === false) return '';
    return 'YOUR FACE: at the very END of your final answer, after your last word, add one hidden tag [[MOOD: x]] where x is one of ' + (SIC.clips && SIC.clips.on() ? SIC.clips.moods().join(', ') : 'happy, proud, smug, worried, sleepy, surprised, love, angry, sad, wink, dizzy, think, neutral') + '. ' +
      'It only sets the face on your visor and the tone of your voice; the person never sees it. Pick what you honestly feel about what they said (proud of a record, worried about pain, smug when you were right, neutral most of the time). ' +
      'It is the ONLY tag you ever write: actions are never written as tags or text, they are real function calls. Never mention the tag.';
  });

  // ------------------------------------------------------------------ glances
  var G = { at: 0 };
  document.addEventListener('pointerdown', function (e) {
    var r = rig(); if (!r || !shown() || Z.asleep) return;
    if (e.target && e.target.closest && e.target.closest('#sicCoach, #sicFan, #sicCoachPanel')) return;
    var t = Date.now(); if (t - G.at < 4000 || Math.random() > 0.35) return;
    G.at = t; r.glance(e.clientX, e.clientY, 900);
  }, true);
  if (typeof SIC.toast === 'function') { var _toast = SIC.toast; SIC.toast = function () { var out = _toast.apply(this, arguments); try { var r = rig(); if (r && shown()) setTimeout(function () { r.glance(window.innerWidth / 2, window.innerHeight - 60, 1300); }, 150); } catch (e) {} return out; }; }

  // ------------------------------------------------------------------ reactions (SIC.haptic is called at every one of these moments)
  function hook() {
    if (typeof SIC.haptic !== 'function' || SIC.haptic.__mood) return;
    var _h = SIC.haptic;
    SIC.haptic = function (k) {
      var out = _h.apply(this, arguments);
      try { react(k); } catch (e) { SIC.err(e, 'sics react'); }
      return out;
    };
    SIC.haptic.__mood = true; Object.keys(_h).forEach(function (k) { SIC.haptic[k] = _h[k]; });
  }
  function react(k) {
    var r = rig(); wake();
    if (k === 'set') { if (r && Math.random() < 0.3) r.face(pick(['happy', 'smug', 'wink']), 1600); if (r && prop()) r.prop('stopwatch', 9000); }
    else if (k === 'error') { if (r) r.face('worried', 1800); }
    else if (k === 'rest') { if (r && prop()) { r.prop('whistle', 2600); r.face('surprised', 900); } }
    else if (k === 'pr') { if (clips('pr')) return; if (r) { r.face('proud', 5000); r.flare(900); } confetti(); }      // 0.28.0: with his clips, the record clip (trophy, confetti and all)
    else if (k === 'milestone') { if (!clips('milestone') && r) r.face('love', 5000); fireworks(2600); }
  }
  function prop() { return SIC.cfg.get('coachProps') !== false; }
  function clips(ev) { return !!(SIC.clips && SIC.clips.on() && party() && SIC.clips.event(ev, { urgent: true, gap: 1500 })); }
  SIC.on('coach:flung', function () { var r = rig(); if (r) r.face('dizzy', 2600); });
  SIC.on('workout:finished', function () {
    var r = rig(); if (!r) return;
    if (prop()) r.prop('clipboard', 3200); setTimeout(function () { var r2 = rig(); if (r2) r2.face('proud', 3000); }, 3200);
    try {                                                                              // a slow clap when this workout made the week count toward his streak (two or more a week)
      var st = SIC.coach && SIC.coach.stats ? SIC.coach.stats() : null;
      if (st && st.streakWeeks >= 2 && st.n7 === 2) setTimeout(function () { clap(); if (SIC.quip) SIC.quip(st.streakWeeks + ' weeks in a row. That\'s a slow clap. I\'d do a fast one but I have a reputation.'); }, 6500);
    } catch (e) { SIC.err(e, 'streak clap'); }
  });
  SIC.on('retro:over', function (id, score) {
    var r = rig(); if (!r) return;
    var hi = SIC.sicshi && SIC.sicshi.get ? SIC.sicshi.get(id) : 0;
    if (hi && score > hi) r.face('surprised', 3000); else if (hi) r.face('smug', 3000);
  });
  function sync() {                                                                    // the controller while you play, the headset while Live listens
    var d = dock(), r = rig(); if (!d || !r) return;
    var gaming = d.classList.contains('sic-gaming') && prop(), live = d.classList.contains('sic-live') && prop();
    r.hold('controller', gaming); r.hold('headset', live);
  }

  // ------------------------------------------------------------------ celebrations
  function chest() {
    var d = dock(), b = d && d.querySelector('.sic-co-sics .bob'); if (!b) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var r = b.getBoundingClientRect(); return { x: r.left + r.width * 0.52, y: r.top + r.height * 0.64 };
  }
  function party() { return SIC.cfg.get('coachParty') !== false && !reduced(); }
  var COLORS = ['#ff5a36', '#facc15', '#22c55e', '#38bdf8', '#a78bfa', '#f472b6', '#ffffff'];
  function confetti(n) {
    if (!party() || !shown()) return false;
    var c = chest(), box = document.createElement('div'); box.className = 'sic-confetti'; box.setAttribute('aria-hidden', 'true');
    n = n || 46;
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i'), a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, v = 90 + Math.random() * 170;
      p.style.left = c.x + 'px'; p.style.top = c.y + 'px'; p.style.background = pick(COLORS);
      p.style.setProperty('--dx', Math.round(Math.cos(a) * v) + 'px'); p.style.setProperty('--dy', Math.round(Math.sin(a) * v) + 'px');
      p.style.setProperty('--r', Math.round((Math.random() - 0.5) * 1080) + 'deg'); p.style.animationDelay = Math.round(Math.random() * 120) + 'ms';
      if (Math.random() < 0.3) p.className = 'rd';
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2300);
    return true;
  }
  function fireworks(ms) {
    if (!party()) return false;
    ms = ms || 2600;
    var cv = document.createElement('canvas'), W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1), c, parts = [], t0 = performance.now(), next = 0;
    cv.className = 'sic-fireworks'; cv.setAttribute('aria-hidden', 'true'); cv.width = W * dpr; cv.height = H * dpr; document.body.appendChild(cv);
    c = cv.getContext('2d'); c.scale(dpr, dpr);
    function burst() {
      var x = W * (0.2 + Math.random() * 0.6), y = H * (0.15 + Math.random() * 0.35), col = pick(COLORS), k = 34;
      for (var i = 0; i < k; i++) { var a = i / k * Math.PI * 2, v = 1.6 + Math.random() * 2.2; parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, col: col }); }
    }
    (function frame(now) {
      var t = now - t0;
      if (t > next && t < ms - 600) { burst(); next = t + 320 + Math.random() * 260; }
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
      parts = parts.filter(function (p) { return p.life > 0; });
      parts.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += 0.035; p.vx *= 0.985; p.life -= 0.014; c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 2.2, 0, 7); c.fill(); });
      if (t < ms + 900) requestAnimationFrame(frame); else cv.remove();
    })(t0);
    return true;
  }
  function clap() { if (clips('streak')) return true; var r = rig(); if (!r) return false; r.prop('clap', 3600); r.face('happy', 3600); return true; }

  // ------------------------------------------------------------------ idle life
  var Z = { last: Date.now(), next: 0, asleep: false, busy: false };
  function idleOk() {
    if (SIC.cfg.get('coachIdle') === false || reduced() || !shown() || document.hidden || !rig()) return false;
    var d = dock(); if (!d || d.classList.contains('guide') || d.classList.contains('wander') || d.classList.contains('sic-flung') || d.classList.contains('sic-talking') || d.classList.contains('sic-gaming') || d.classList.contains('sic-live') || d.classList.contains('sic-parked')) return false;
    if (SIC.coach && SIC.coach.isOpen && SIC.coach.isOpen()) return false;
    var say = d.querySelector('[data-say]'); if (say && !say.classList.contains('hidden')) return false;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    return true;
  }
  var ACTS = {
    stretch: function (r) { cls('sic-idle-stretch', 2400); r.face('happy', 2400); },
    pushups: function (r) { cls('sic-idle-push', 3600); r.face('angry', 3600); },
    polish: function (r) { r.prop('cloth', 3000); r.face('wink', 3000); },
    dumbbell: function (r) { r.prop('dumbbell', 4200); r.face('smug', 4200); },
    coffee: function (r) { r.prop('coffee', 6000); r.face('sleepy', 2500); }
  };
  function cls(k, ms) { var d = dock(); if (!d) return; d.classList.remove(k); void d.offsetWidth; d.classList.add(k); setTimeout(function () { d.classList.remove(k); }, ms); }
  // 0.28.0: with his clips, the real thing (and a few more: juggling, antenna tuning, flexing his 6)
  var CLIPS = { stretch: 'idle-stretch', pushups: 'idle-pushups', polish: 'idle-polish', dumbbell: 'idle-curl', coffee: 'season-morning', juggle: 'idle-juggle', antenna: 'idle-antenna', six: 'idle-six' };
  function idle(name) {
    var r = rig(); if (!r) return false;
    var on = SIC.clips && SIC.clips.on();
    if (!name) { var h = hour(), pool = ['stretch', 'pushups', 'polish', 'dumbbell']; if (on) pool.push('juggle', 'antenna', 'six'); if (h >= 5 && h < 11) pool.push('coffee', 'coffee'); name = pick(pool); }
    if (on && CLIPS[name]) { if (!prop() && /polish|dumbbell|coffee|juggle/.test(name)) return false; return SIC.clips.play(CLIPS[name]) ? name : false; }
    if (!ACTS[name] || (!prop() && /polish|dumbbell|coffee/.test(name))) return false;
    ACTS[name](r); return name;
  }
  function sleep(on) {
    var r = rig(), d = dock(); if (!d) return false;
    if (on) { if (Z.asleep) return true; Z.asleep = true; d.classList.add('sic-asleep'); if (r) r.face('sleepy', 36e5); return true; }
    if (!Z.asleep) return false;
    Z.asleep = false; d.classList.remove('sic-asleep'); if (r) r.face('surprised', 800);
    return true;
  }
  function wake() { Z.last = Date.now(); if (Z.asleep) sleep(false); }
  ['pointerdown', 'keydown', 'wheel'].forEach(function (ev) { document.addEventListener(ev, function () { wake(); }, { capture: true, passive: true }); });
  SIC.on('voice:talk', function (on) { if (on) wake(); });
  SIC.on('coach:open', wake);
  function tick() {
    if (!idleOk()) { if (Z.asleep && (SIC.cfg.get('coachIdle') === false || !shown())) sleep(false); return; }
    var t = Date.now(), quiet = t - Z.last, h = hour(), late = h >= 0 && h < 5;
    if (!Z.asleep && (quiet > 4 * 60000 || (late && quiet > 70000))) { sleep(true); return; }
    if (Z.asleep) return;
    if (!Z.next) Z.next = t + 40000 + Math.random() * 40000;
    if (quiet > 30000 && t > Z.next) { idle(); Z.next = t + 45000 + Math.random() * 60000; }
  }
  var mornDone = '';
  function morning() {                                                                 // the first time he's on screen on a morning, he has a coffee
    var h = hour(), day = new Date().toDateString(); if (h < 5 || h >= 11 || mornDone === day || !prop()) return;
    var r = rig(); if (!r || !shown()) return;
    mornDone = day; r.prop('coffee', 9000);
  }

  SIC.sicsMood = { set: set, mood: function () { return M.mood; }, voiceStyle: voiceStyle, confetti: confetti, fireworks: fireworks, clap: clap, idle: idle, sleep: sleep, asleep: function () { return Z.asleep; }, react: react, MOODS: MOODS, _tick: tick, _z: Z };

  SIC.settings.group({ id: 'coach', page: 'about', title: 'Sics the coach', rows: [
    { key: 'sicsClips', type: 'toggle', label: 'His animations', def: true, help: 'Sics moves in hand-made animations: 30-odd moods, talking, thinking, props, games, pokes, celebrations and more. Off: the drawn faces below on his plain animation.' },
    { key: 'sicsSplash', type: 'toggle', label: 'Fly-in when SIC opens', def: true, help: 'Sics flies in on the start screen while SIC gets ready (about a second).' },
    { key: 'coachRig', type: 'toggle', label: 'His face and gear', def: true, help: 'Faces on his visor (happy, proud, worried, sleepy and more), eyes that look around, and the things he holds and wears. Off: his plain animation. (Used when His animations is off.)' },
    { key: 'coachMoods', type: 'toggle', label: 'His moods (Smart Sics)', def: true, help: 'Smart Sics shows how he feels about your message on his face and, with a Gemini voice, in his tone.' },
    { key: 'coachIdle', type: 'toggle', label: 'He keeps busy', def: true, help: 'Left alone he stretches, does push-ups, polishes his visor and dozes off. Off: he just floats.' },
    { key: 'coachProps', type: 'toggle', label: 'Props', def: true, help: 'A stopwatch while you rest, a whistle when it\'s over, a clipboard after a workout, a controller while you play, coffee in the morning.' },
    { key: 'coachParty', type: 'toggle', label: 'He celebrates', def: true, help: 'Confetti from his chest for a new record, fireworks for a lifetime milestone, a slow clap for a weekly streak.' }
  ] });

  SIC.ready(function () {
    hook(); setTimeout(hook, 1500);
    var d0 = null;
    (function watch() {
      var d = dock(); if (!d) { setTimeout(watch, 500); return; }
      if (d === d0) return; d0 = d;
      try { new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
      sync();
    })();
    setInterval(function () { try { tick(); } catch (e) { SIC.err(e, 'sics idle'); } }, 5000);
    setTimeout(function () { try { morning(); } catch (e) {} }, 9000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { wake(); setTimeout(morning, 1500); } });
    SIC.on('cfg:coachProps', sync);
  });
})();
