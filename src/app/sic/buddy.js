/*
 * Sics over other apps (v0.15.4): the page inside Buddy.java's little window. See buddy.html for the outline.
 * Plain ES5 + Promise, like the rest of SIC. Everything about the joke is made up on this page: SIC has no contacts permission.
 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var B = $('b'), FL = B.querySelector('.fl'), IM = $('im'), SAY = $('say'), FACE = $('face');
  var SW = 84, SH = 102, dpr = window.devicePixelRatio || 1;
  // 0.15.5: a serious robot over your apps. He rarely speaks; when he does it is short, and now and then a dry hint that you might be slacking.
  var LINES = ['Don\'t mind me. I\'m just gonna check some things out.', 'Carry on. I will be monitoring.', 'Proceed. I am observing.'];
  var JABS = ['Your rest ended a while ago.', 'This does not look like a set.', 'Noted. Logging this as rest.', 'The weights are not going to lift themselves.', 'Interesting. Is this part of your program?'];
  var C = { lines: LINES, wander: true, reduced: false, prank: false, speed: 1, greet: 0.2, jab: 0.06, chance: 0.01, panel: null };
  var S = { x: 0, y: 0, win: null, alive: false, busy: false, gen: 0, flip: false, kind: 'idle', sayGen: 0, fullscreen: false, scrollY: 0 };
  var FILES = { idle: 'sics-idle.webp', look: 'sics-look.webp', click: 'sics-click.webp', still: 'sics-still.png' };
  Object.keys(FILES).forEach(function (k) { var i = new Image(); i.src = FILES[k]; });

  // ------------------------------------------------------------------ talking to Buddy.java
  function nat(cmd, arg) { try { return window.prompt('sic:' + cmd, arg == null ? '' : String(arg)); } catch (e) { return null; } }
  function sw() { return C.sw || screen.width || window.innerWidth; }
  function sh() { return C.sh || screen.height || window.innerHeight; }
  function px(v) { return Math.round(v * dpr); }
  // the window always wraps Sics (and his bubble while he talks), in screen CSS pixels; he is drawn at (x - win.x, y - win.y) inside it
  function frame(w) {
    var old = S.win; S.win = w;
    if (!old || old.w !== w.w || old.h !== w.h) nat('size', px(w.w) + ' ' + px(w.h));
    if (!old || old.x !== w.x || old.y !== w.y) nat('move', px(w.x) + ' ' + px(w.y));
    place();
  }
  function bubbleLeft() { return S.x + SW / 2 > sw() / 2; }
  var MENU = null;
  function place() {
    var w = S.win || { x: 0, y: 0 };
    B.style.left = Math.round(S.x - w.x) + 'px'; B.style.top = Math.round(S.y - w.y) + 'px';
    if (MENU && MENU.classList.contains('on')) {                                   // 0.21.1: his menu sits beside him, like his bubble
      MENU.style.left = Math.round((bubbleLeft() ? S.x - MENU.offsetWidth - 6 : S.x + SW + 6) - w.x) + 'px';
      MENU.style.top = Math.round(S.y + 4 - w.y) + 'px';
    }
    if (SAY.classList.contains('on')) {
      var bw = SAY.offsetWidth;
      SAY.style.left = Math.round((bubbleLeft() ? S.x - bw - 4 : S.x + SW + 4) - w.x) + 'px';
      SAY.style.top = Math.round(S.y + 10 - w.y) + 'px';
    }
  }
  function snug() {                                                   // the smallest window that holds him (and his bubble)
    if (S.fullscreen) { place(); return; }
    var x0 = S.x - 4, y0 = S.y - 30, x1 = S.x + SW + 4, y1 = S.y + SH + 8;
    if (MENU && MENU.classList.contains('on')) { var mw = MENU.offsetWidth + 10, mh = MENU.offsetHeight + 8; if (bubbleLeft()) x0 = Math.min(x0, S.x - mw); else x1 = Math.max(x1, S.x + SW + mw); y1 = Math.max(y1, S.y + 4 + mh); }
    if (SAY.classList.contains('on')) {
      var bw = SAY.offsetWidth + 8, bh = SAY.offsetHeight + 8;
      if (bubbleLeft()) x0 = Math.min(x0, S.x - bw); else x1 = Math.max(x1, S.x + SW + bw);
      y1 = Math.max(y1, S.y + 10 + bh);
    }
    frame({ x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) });
  }
  function full() { frame({ x: 0, y: 0, w: Math.round(sw()), h: Math.round(sh()) }); }

  // ------------------------------------------------------------------ looks
  function sprite(kind) { if (S.kind === kind) return; S.kind = kind; IM.src = FILES[kind]; }
  function face(flip) { S.flip = !!flip; FL.classList.toggle('on', S.flip); }
  function lookIn() { face(S.x + SW / 2 > sw() / 2); }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function say(t, small, ms) {
    SAY.innerHTML = esc(t) + (small ? '<small>' + esc(small) + '</small>' : ''); SAY.classList.add('on');
    snug();
    var g = ++S.sayGen;
    if (ms) setTimeout(function () { if (g === S.sayGen) quiet(); }, ms / C.speed);
  }
  function quiet() { S.sayGen++; if (!SAY.classList.contains('on')) return; SAY.classList.remove('on'); snug(); }
  var DEFS = '<defs><filter id="gl" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>';
  var VISOR = '<rect x="1" y="1" width="98" height="58" rx="26" fill="#0d0808"/>';
  var FACES = {
    uhoh: VISOR + '<g fill="none" stroke="#ff5233" stroke-width="5" filter="url(#gl)"><circle cx="29" cy="25" r="9"/><circle cx="74" cy="25" r="9"/><ellipse cx="52" cy="46" rx="5" ry="4.5"/></g>',
    blush: VISOR + '<ellipse cx="15" cy="41" rx="11" ry="6" fill="#ff5f9e" opacity=".8" filter="url(#bl)"/><ellipse cx="88" cy="41" rx="11" ry="6" fill="#ff5f9e" opacity=".8" filter="url(#bl)"/>' +
      '<g fill="none" stroke="#ff5233" stroke-width="5" stroke-linecap="round" filter="url(#gl)"><path d="M19 27 Q29 17 39 27"/><path d="M64 27 Q74 17 84 27"/><path d="M40 45 Q46 41 52 45 Q58 49 64 45"/></g>'
  };
  function expr(kind) {
    if (!kind) { FACE.classList.remove('on'); FACE.innerHTML = ''; sprite('idle'); return; }
    sprite('still');                                                  // a still picture, so the drawn face sits exactly on his visor
    FACE.innerHTML = DEFS + FACES[kind]; FACE.classList.add('on');
  }

  // ------------------------------------------------------------------ moving
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms / C.speed); }); }
  function glide(tx, ty, ms) {                                       // resolves true when he got there, false when he was called off
    var gen = S.gen, x0 = S.x, y0 = S.y, t0 = Date.now(), dur = Math.max(1, (C.reduced ? 1 : ms) / C.speed);
    if (Math.abs(tx - x0) > 3) face(tx < x0);
    return new Promise(function (done) {
      function step() {
        if (gen !== S.gen) { done(false); return; }
        var k = Math.min(1, (Date.now() - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        S.x = x0 + (tx - x0) * e; S.y = y0 + (ty - y0) * e;
        snug();
        if (k < 1) setTimeout(step, 33); else done(true);           // about 30 moves a second is plenty for a window
      }
      step();
    });
  }
  function clampX(x) { return Math.max(6, Math.min(sw() - SW - 6, x)); }
  function clampY(y) { var lo = C.keyHigh === false ? sh() - SH - 70 : Math.round(sh() * 0.5) - SH; return Math.max(40, Math.min(lo, y)); }   // 0.21.1: in the top half, out of the keyboard's way (Settings › Floating panel)
  function hitsPanel(x, y) {
    var p = C.panel; if (!p) return false;
    return x + SW > p.x - 10 && x < p.x + p.w + 10 && y + SH > p.y - 10 && y < p.y + p.h + 10;
  }
  function spot() {                                                   // somewhere on the screen: often the app icons along the bottom, never on the panel
    var W = sw(), H = sh(), x, y, n = 0, dock = Math.random() < .35;
    do {
      x = clampX(10 + Math.random() * (W - SW - 20));
      y = dock && C.keyHigh === false ? clampY(H - SH - 150 + Math.random() * 60) : clampY(70 + Math.random() * (H - SH - 200));
      n++;
    } while (n < 14 && hitsPanel(x, y));
    return { x: x, y: y };
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ------------------------------------------------------------------ his time off the leash
  function life() {
    var gen = S.gen;
    sleep(1100).then(function () {
      if (gen !== S.gen) return;
      if (Math.random() < C.greet || C.prank) { lookIn(); say(pick(C.lines && C.lines.length ? C.lines : LINES), '', 3600); return sleep(3900); }
    }).then(function () {
      if (gen !== S.gen) return;
      if (C.prank) { C.prank = false; return prank(); }
    }).then(function () { if (gen === S.gen) roam(gen); });
  }
  function roam(gen) {
    sleep(6000 + Math.random() * 9000).then(function () {
      if (gen !== S.gen) return null;
      if (S.busy || S.chat || !C.wander || C.reduced) { roam(gen); return null; }
      var p = spot();
      return glide(p.x, p.y, 2200 + Math.random() * 1500).then(function (ok) {
        if (!ok) return null;
        if (Math.random() < .65) {
          sprite('look'); face(Math.random() < .5);
          if (Math.random() < C.jab) say(pick(JABS), '', 2600);
          return sleep(2800).then(function () { if (gen !== S.gen) return; sprite('idle'); lookIn(); roam(gen); });
        }
        lookIn(); roam(gen); return null;
      });
    });
  }

  // ------------------------------------------------------------------ the very rare joke (made-up names, 555 numbers, nothing real)
  var NAMES = ['Aaron Mitchell', 'Abby (work)', 'Alex Rivera', 'Amanda Chen', 'Aunt Linda', 'Ben Carter', 'Brandon - Gym', 'Bri', 'Carlos Mendez', 'Chris P.',
    'Coach Dave', 'Dad', 'Dana Brooks', 'Dentist - Dr. Patel', 'Derek', 'Emily Watson', 'Eric (Plumber)', 'Grandma', 'Hannah Lee', 'Jake', 'Jen from Pilates',
    'Jordan', 'Kayla', 'Kevin Nguyen', 'Landlord', 'Marcus', 'Maria Lopez', 'Mike (Gym Bro)', 'Mom', 'Nate', 'Nicole', 'Pizza Palace', 'Priya Patel', 'Ryan',
    'Sam', 'Sarah Johnson', 'Taylor', 'Tony\'s Barber', 'Uncle Rick', 'Vanessa', 'Will', 'Zach'];
  var COLS = ['#e8833a', '#5b8def', '#3fb68b', '#c95cd6', '#e0546b', '#2fb3c4', '#8f7cf0', '#d4a72c', '#6aa84f', '#ef6c9a'];
  function row(n, col, sub) {
    var ini = n.replace(/[^A-Za-z ]/g, '').trim().charAt(0).toUpperCase() || n.charAt(0);
    return '<div class="row"><div class="av" style="background:' + col + '">' + esc(ini) + '</div><div class="nm">' + esc(n) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>';
  }
  function contacts() {
    var h = '<div class="me"><div class="av" style="background:#5b6573">&#9786;</div><div class="nm">My profile<small>Set up profile</small></div></div>', letter = '', i, n, sub;
    h += '<div class="sec">Favorites</div>';
    ['Mom', 'Dad', 'Grandma'].forEach(function (f, k) { h += row(f, COLS[k + 4], 'Mobile'); });
    for (i = 0; i < NAMES.length; i++) {
      n = NAMES[i];
      if (n.charAt(0).toUpperCase() !== letter) { letter = n.charAt(0).toUpperCase(); h += '<div class="sec">' + letter + '</div>'; }
      sub = i % 7 === 3 ? 'Mobile' : i % 9 === 5 ? 'Work' : i % 11 === 8 ? '(555) 01' + (10 + i) : '';
      h += row(n, COLS[(i * 7 + 3) % COLS.length], sub);
    }
    $('scr').innerHTML = h;
    $('cnt').textContent = (380 + Math.floor(Math.random() * 90)) + ' contacts with phone numbers';
    $('idx').innerHTML = '★ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('').map(function (c) { return '<span>' + c + '</span>'; }).join('');
  }
  function flick(to, ms) {                                            // one swipe of the list, with Sics's finger on it
    var el = $('scr'), from = S.scrollY, t0 = Date.now(), dur = ms / C.speed, fx = $('swipe');
    var hx = S.x + SW * .42, hy0 = S.y + SH * .56, lift = Math.min(170, Math.abs(to - from) * .5);
    sprite('click'); fx.classList.add('on');
    return new Promise(function (done) {
      function step() {
        var k = Math.min(1, (Date.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3), hand = Math.min(1, k * 2.4);
        S.scrollY = from + (to - from) * e; el.style.transform = 'translateY(' + (-Math.round(S.scrollY)) + 'px)';
        fx.style.left = Math.round(hx) + 'px'; fx.style.top = Math.round(hy0 - lift * hand) + 'px'; fx.style.opacity = k < .42 ? '1' : String(Math.max(0, 1 - (k - .42) * 3));
        S.y = hy0 - lift * hand - SH * .56; place();
        if (k < 1) requestAnimationFrame(step); else { fx.classList.remove('on'); sprite('look'); done(); }
      }
      requestAnimationFrame(step);
    }).then(function () { return glide(S.x, hy0 - SH * .56, 450); });
  }
  function prank() {
    if (S.busy) return Promise.resolve();
    var gen = S.gen, W = sw(), H = sh(), ct = $('ct'), caught = false, home;
    function live() { if (gen !== S.gen) throw new Error('called off'); }
    S.busy = true; S.pranked = true;
    try { localStorage.setItem('sic_buddy_prank_at', new Date().toISOString()); } catch (e) {}
    quiet();
    // 1. over to where the phone app usually sits (bottom left of the home screen dock), and press it
    return glide(clampX(W * .09), H - SH - 78, 2600).then(function () {
      live(); face(false); sprite('click'); return sleep(800);
    }).then(function () {
      live();
      // 2. "Contacts opens": his window takes the whole screen for a moment, and takes touches so nothing behind it is pressed by mistake
      contacts(); S.scrollY = 0; $('scr').style.transform = 'translateY(0)';
      ct.style.setProperty('--ox', Math.round(S.x + SW / 2) + 'px'); ct.style.setProperty('--oy', Math.round(S.y + SH / 2) + 'px');
      S.fullscreen = true; full();
      ct.className = 'on';
      document.body.onclick = function () { caught = true; };
      sprite('idle'); return sleep(500);
    }).then(function () {
      live(); return glide(W - SW - 22, Math.round(H * .5), 1300);
    }).then(function () {
      live();
      // 3. he scrolls, stops to read, scrolls on...
      var max = Math.max(0, $('scr').scrollHeight - ($('ct').clientHeight - 224)), stops = [Math.min(max, 560), Math.min(max, 1240), Math.min(max, 2000)];
      var p = Promise.resolve();
      stops.forEach(function (y, i) {
        p = p.then(function () { live(); if (caught) return null; return flick(y, 1500).then(function () { return sleep(i === 1 ? 1300 : 850); }); });
      });
      return p;
    }).then(function () {
      live();
      // 4. ...then he looks up and sees you. Uh oh.
      face(false); expr('uhoh'); $('mark').className = 'on'; $('drop').className = 'on'; B.classList.add('shake');
      say('...uh oh.', '', 0);
      return sleep(1700);
    }).then(function () {
      live();
      // 5. shut it quick, blush, act natural
      B.classList.remove('shake'); $('mark').className = '';
      ct.className = 'off'; quiet();
      return sleep(330);
    }).then(function () {
      live();
      ct.className = ''; document.body.onclick = null; S.fullscreen = false;
      expr('blush'); say('I wasn\'t... I was just stretching.', '', 0);
      return sleep(2600);
    }).then(function () {
      live();
      say('Relax: those weren\'t your real contacts.', 'I can\'t see them. I just like keeping you on your toes.', 0);
      home = spot(); return glide(home.x, home.y, 2800);
    }).then(function () {
      live(); return sleep(2200);
    }).then(function () {
      live(); quiet(); $('drop').className = ''; return sleep(900);
    }).then(function () {
      live(); expr(null); lookIn(); S.busy = false;
    }).catch(function () {                                            // called off part way (SIC came back to the front): tidy up quietly
      ct.className = ''; document.body.onclick = null; S.fullscreen = false; B.classList.remove('shake'); $('mark').className = ''; $('drop').className = '';
      if (gen === S.gen) { expr(null); S.busy = false; }
    });
  }

  // ------------------------------------------------------------------ tap him: his chat, right here over the other app (0.15.5)
  var CH = $('chat'), LOG = $('clog'), IN = $('cin');
  function chatFrame() {                                                           // the card high on the screen (the keyboard comes up under it), Sics perched on its corner
    var W = sw(), H = sh(), cw = Math.min(380, W - 20), cx = Math.round((W - cw) / 2), cy = Math.max(SH + 18, Math.round(H * 0.1)), ch = Math.min(360, Math.round(H * 0.42));
    CH.style.left = cx + 'px'; CH.style.width = cw + 'px'; CH.style.height = ch + 'px';
    S.x = cx + cw - SW - 6; S.y = cy - SH + 18;
    frame({ x: 0, y: cy - SH, w: Math.round(W), h: ch + SH + 4 });
    CH.style.top = (cy - S.win.y) + 'px'; face(true); place();
  }
  function line(t, me) { var p = document.createElement('p'); p.className = me ? 'me' : 'bot'; p.textContent = t; LOG.appendChild(p); LOG.scrollTop = LOG.scrollHeight; return p; }
  function dots(on) { var d = LOG.querySelector('.dots'); if (on && !d) { d = line('', false); d.classList.add('dots'); } else if (!on && d) d.parentNode.removeChild(d); LOG.scrollTop = LOG.scrollHeight; }
  function openChat() {
    if (S.chat || S.busy) return;
    S.chat = true; S.gen++; quiet(); expr(null); sprite('idle'); if (MENU) { clearTimeout(menuT); MENU.classList.remove('on'); }
    LOG.innerHTML = ''; $('cact').classList.remove('on'); CH.classList.add('on');
    chatFrame(); nat('focus', '1');
    nat('app', JSON.stringify({ c: 'open' }));
    if (!LOG.children.length) line(pick(['Yes?', 'What do you need?', 'Go ahead.']), false);
    setTimeout(function () { try { IN.focus(); } catch (e) {} }, 180);
  }
  function closeChat() {
    if (MIC.on) { nat('listencancel', ''); micUi(false); }
    if (!S.chat) return;
    S.chat = false; CH.classList.remove('on'); try { IN.blur(); } catch (e) {}
    nat('focus', '0'); nat('app', JSON.stringify({ c: 'close' }));
    S.gen++; var g = S.gen; snug(); lookIn(); roam(g);
  }
  function reply(o) {
    if (!o || !S.chat) return;
    if (o.hist) { LOG.innerHTML = ''; o.hist.forEach(function (m) { line(m.t, m.me); }); if (!o.hist.length) line(pick(['Yes?', 'What do you need?', 'Go ahead.']), false); }
    if (o.add && o.add.length) { dots(false); o.add.forEach(function (t) { line(t, false); }); }
    if (o.think != null) dots(!!o.think);
    if (o.act != null) $('cact').classList.toggle('on', !!o.act);
  }
  // 0.21.1: a tap opens his menu (it used to go straight to the chat, every time); in the chat a tap closes it, and the next tap brings the menu back
  MENU = $('menu');
  var menuT = 0;
  function menu(on) {
    clearTimeout(menuT);
    if (on && (S.chat || S.busy)) return;
    MENU.classList.toggle('on', !!on);
    if (on) { quiet(); SAY.classList.remove('on'); menuT = setTimeout(function () { menu(false); }, 7000); }
    snug();
  }
  function menuOn() { return MENU.classList.contains('on'); }
  MENU.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-m]') : null; if (!b) return;
    e.stopPropagation(); var k = b.getAttribute('data-m'); menu(false);
    if (k === 'talk') openChat();
    else if (k === 'say') { openChat(); setTimeout(micStart, 250); }                   // one sentence by voice: the chat opens already listening
    else if (k === 'open') nat('front', '');
  });
  B.addEventListener('click', function (e) { e.stopPropagation(); if (S.chat) closeChat(); else if (menuOn()) menu(false); else menu(true); });
  $('cx').addEventListener('click', closeChat);
  $('cform').addEventListener('submit', function (e) {
    e.preventDefault(); var t = IN.value.trim(); if (!t) return;
    if (/^(hey|hi|yo|ok(ay)?)[\s,]*(sics|six|sicks|syx)[\s.!?]*$/i.test(t)) { IN.value = ''; line(t, true); line('Yes? I\'m listening.', false); micStart(); return; }   // 0.21.1: "hey sics" = say one thing
    IN.value = ''; line(t, true); dots(true); $('cact').classList.remove('on');
    nat('app', JSON.stringify({ c: 'ask', t: t }).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));
  });
  // 0.19.0: the mic: one message by voice. What you say shows in the box as you talk and goes to Sics when you stop.
  var MIC = { on: false, got: '' };
  function micUi(on) { MIC.on = on; $('cmic').classList.toggle('on', on); IN.placeholder = on ? 'Listening…' : 'Ask me something'; }
  function micEv(kind, v) {
    if (kind === 'perm') { if (v === '1' && MIC.wantAgain) { MIC.wantAgain = false; micStart(); } else if (v !== '1') { micUi(false); line('I need the microphone for that. Allow it and try again.', false); } return; }
    if (!MIC.on) return;
    if (kind === 'partial') { MIC.got = v || ''; IN.value = MIC.got; return; }
    micUi(false);
    if (kind === 'final' && (v || MIC.got)) { IN.value = v || MIC.got; MIC.got = ''; $('cform').requestSubmit ? $('cform').requestSubmit() : $('cform').dispatchEvent(new Event('submit', { cancelable: true })); return; }
    MIC.got = '';
    if (kind === 'error' && v !== 'nospeech') line(v === 'none' ? 'This phone has no speech recognizer I can use.' : v === 'denied' ? 'I need the microphone for that.' : 'I couldn\'t hear that. Try again, or open SIC.', false);
  }
  function micStart() {
    var r = nat('listen', navigator.language || 'en-US'); MIC.got = ''; IN.value = '';
    if (r === '1') { micUi(true); return; }
    if (r === 'perm') { MIC.wantAgain = true; micUi(true); return; }
    micUi(false); line(r === 'none' ? 'This phone has no speech recognizer I can use.' : 'Open SIC once, then the mic works here too.', false);
  }
  $('cmic').addEventListener('click', function () { if (MIC.on) { nat('listenstop', ''); return; } micStart(); });
  $('cact').addEventListener('click', function () { nat('app', JSON.stringify({ c: 'go' })); nat('front', ''); });
  $('copen').addEventListener('click', function () { nat('front', ''); });

  // ------------------------------------------------------------------ waking and sleeping
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dayRoll() {                                                // the first time he comes out each day: a 1 in 100 chance
    var key = today(), last = '';
    try { last = localStorage.getItem('sic_buddy_day') || ''; } catch (e) {}
    if (last === key) return false;
    try { localStorage.setItem('sic_buddy_day', key); } catch (e) {}
    return Math.random() < C.chance;
  }
  function forced(id) {                                               // /sicsprank in the app's Console: once per request
    var seen = ''; if (!id) return false; id = String(id);
    try { seen = localStorage.getItem('sic_buddy_forced') || ''; } catch (e) {}
    if (seen === id) return false;
    try { localStorage.setItem('sic_buddy_forced', id); } catch (e) {}
    return true;
  }
  function wake(conf) {
    if (typeof conf === 'string') { try { conf = JSON.parse(conf); } catch (e) { conf = null; } }
    conf = conf || {};
    Object.keys(conf).forEach(function (k) { if (k !== 'prank') C[k] = conf[k]; });
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) C.reduced = true;
    if (conf.dpr) dpr = conf.dpr;
    C.prank = !!(conf.prank || forced(conf.force) || dayRoll());
    S.gen++; S.busy = false; S.fullscreen = false; S.win = null; S.sayGen++; SAY.classList.remove('on'); if (MENU) MENU.classList.remove('on'); expr(null); $('ct').className = ''; S.chat = false; CH.classList.remove('on');
    $('mark').className = ''; $('drop').className = ''; B.classList.remove('shake'); document.body.onclick = null;
    var p = C.start || { x: sw() - SW - 16, y: Math.round(sh() * .62) };
    S.x = clampX(p.x); S.y = clampY(p.y); sprite('idle'); lookIn(); snug();
    S.alive = true; life();
  }
  function rest() { S.gen++; S.alive = false; S.busy = false; S.fullscreen = false; SAY.classList.remove('on'); if (MENU) MENU.classList.remove('on'); $('ct').className = ''; if (MIC.on) { nat('listencancel', ''); micUi(false); } if (S.chat) { S.chat = false; CH.classList.remove('on'); } }
  function panel(x, y, w, h) { C.panel = { x: x / dpr, y: y / dpr, w: w / dpr, h: h / dpr }; }
  window.SICB = {
    wake: wake, sleep: rest, panel: panel, reply: reply, openChat: openChat, closeChat: closeChat, _ev: micEv,
    prank: function () { S.gen++; S.busy = false; var g = S.gen; return prank().then(function () { if (g === S.gen) roam(g); }); },
    state: function () { return { menu: !!(MENU && MENU.classList.contains('on')), x: S.x, y: S.y, win: S.win, busy: S.busy, fullscreen: S.fullscreen, kind: S.kind, flip: S.flip, alive: S.alive, pranked: !!S.pranked, saying: SAY.classList.contains('on') ? SAY.textContent : '', chat: !!S.chat }; },
    conf: function () { return C; }
  };
  var c0 = nat('conf', '');
  if (c0 && c0 !== 'unknown') wake(c0);
})();
