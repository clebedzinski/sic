/* ============================================================================================
   SIC welcome tour (v0.13.0): Sics, the little robot, shows a first-time user around.
     - starts by itself the first time the app is opened (instead of the plain "Welcome to SIC" card), and any time from Settings > About & help > Replay the welcome tour
     - a dimmed screen with a bright ring round the part Sics is talking about, Sics floating free beside it (like a paperclip assistant) and his speech bubble docked at the top or the bottom with a tail pointing at him,
       Back / Next / Skip, and a quick "how experienced are you?" question (the same answer Settings > Profile keeps)
     - the last stop offers "Build my routine" (opens the Routine Builder Wizard) or "I'll explore"
     - nothing secret is ever mentioned; steps for things that are not there (the Food tab when it is hidden, the floating panel outside the Android app) are left out
     - the pictures are the two Sics clips turned into transparent animated images (sics-idle.webp loops, sics-look.webp and sics-click.webp play once); with reduced motion he stands still
   SIC.tour: start(o) end(how) active() step() count() auto() done()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  SIC.cfg.def('tourDone', false);

  var ID = 'sicTour';
  var EXP = [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];
  var ALL = [
    { k: 'hi', t: 'Hi, I’m Sics!', x: 'Welcome to Strength in Character. I’ll show you around in about a minute. Nothing I show you changes your workouts.', go: 'Show me around' },
    { k: 'level', t: 'Quick question', x: 'How well do you know your way around a gym? I’ll explain things at your level. You can change it any time in Settings > Profile.', pick: true },
    { k: 'log', t: 'This is the Log', x: 'Every exercise has its sets. Type the weight and reps, then tick DONE. The faint ghost numbers in the boxes show what you did last time, so you know what to beat.', sel: '#exerciseCardsContainer table', tab: 'log', look: true },
    { k: 'pull', t: 'The pull tab', x: 'This little tab under the tabs tucks the header and the tabs away, so your workout gets the whole screen. Tap it, or pull it up or down. Watch: I’ll pull it down.', sel: '#sicPullTab', tab: 'log', pull: true, need: function () { return !!(SIC.bar && SIC.cfg.get('barTab') !== false && $('sicPullTab')); } },
    { k: 'rest', t: 'Rest timer', x: 'Tick a set and the rest timer starts. Tap Zzz to choose how long you rest. When the time is up you get an alert, so you can get back to it.', sel: 'button[title="Rest Timers"]', tab: 'log' },
    { k: 'bar', t: 'Your routine', x: 'Your routine’s name and today’s day sit under the cards: tap the day to switch it. When you’re done, Finish Workout at the end of the Log saves it.', sel: '#sicUnder', tab: 'log' },
    { k: 'mini', t: 'Float over other apps', x: 'This button shrinks SIC into a small panel that floats over other apps, so you can log a set without leaving your music or a video.', sel: '#sicMiniBtn', tab: 'log', need: function () { return SIC.native && SIC.native.available(); } },
    { k: 'routines', t: 'Routines', x: 'Pick a ready-made plan or build your own. In a moment I can build one for you.', sel: '#tab-btn-routines', tab: 'routines' },
    { k: 'history', t: 'History', x: 'Every workout you finish is kept here, and you can fix a mistake afterwards.', sel: '#tab-btn-history', tab: 'history' },
    { k: 'analytics', t: 'Analytics', x: 'Records, muscle groups and trends, so you can see yourself getting stronger.', sel: '#tab-btn-analytics', tab: 'analytics' },
    { k: 'food', t: 'Food', x: 'A food diary with calories and macros next to your training. It is completely optional.', sel: '#tab-btn-food', tab: 'food', look: true, need: function () { var b = $('tab-btn-food'); return !!b && !b.classList.contains('hidden') && b.getBoundingClientRect().width > 4; } },
    { k: 'settings', t: 'Settings', x: 'Change the look, sounds and rest times, set up a game controller, link a training partner’s phone, and import or export your data.', sel: 'button[title="Settings"]', tab: 'log' },
    { k: 'install', t: 'Keep me on your phone', x: function () { return SIC.web && SIC.web.ios && SIC.web.ios() ? 'To keep SIC on your home screen, tap the Share button in your browser, then Add to Home Screen. After that it opens like a real app and works with no signal.' : 'To keep SIC on your phone, open your browser’s menu (the three dots at the top right) and tap Install app, or Add to Home screen. After that it opens like a real app and works with no signal.'; }, need: function () { return SIC.edition === 'web' && !(SIC.web && SIC.web.standalone && SIC.web.standalone()); } },
    { k: 'start', t: 'Want a head start?', x: 'Tell me what you are training for and I’ll build you a routine. Or just explore. You can replay this tour any time from Settings > About & help.', finish: true }
  ];

  var S = { on: false, ix: 0, steps: [], first: false, root: null, ring: null, card: null, sics: null, tail: null, from: 'log', lastLook: false, kind: '', flip: false, clickT: 0 };
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function build() {
    if (S.root) return;
    var r = document.createElement('div');
    r.id = ID; r.className = 'hidden'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', 'Welcome tour from Sics');
    r.innerHTML = '<div class="sic-tr-dim"></div><div class="sic-tr-ring"></div>' +
      '<div class="sic-tr-sics" aria-hidden="true"></div>' +
      '<div class="sic-tr-card" data-pos="b"><i class="sic-tr-tail"></i>' +
      '<div class="sic-tr-bub themed-card"><b class="sic-tr-t" data-t></b><p class="sic-tr-x" data-x aria-live="polite"></p><div class="sic-tr-ex" data-ex></div>' +
      '<div class="sic-tr-dots" data-dots></div><div class="sic-tr-btns" data-btns></div></div></div>';
    document.body.appendChild(r);
    S.root = r; S.ring = r.querySelector('.sic-tr-ring'); S.card = r.querySelector('.sic-tr-card'); S.sics = r.querySelector('.sic-tr-sics'); S.tail = r.querySelector('.sic-tr-tail');
    r.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-a]') : null; if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'next') go(1); else if (a === 'back') go(-1); else if (a === 'skip') end('skip');
      else if (a === 'level') { if (SIC.profile) SIC.profile.set(b.getAttribute('data-v')); go(1); }
      else if (a === 'install') { if (SIC.web && SIC.web.install) SIC.web.install(); }
      else if (a === 'wizard') end('wizard'); else if (a === 'explore') end('done');
    });
    document.addEventListener('keydown', function (e) { if (S.on && e.key === 'Escape') { e.preventDefault(); end('skip'); } });
    window.addEventListener('resize', function () { if (S.on) place(); });
    window.addEventListener('scroll', function () { if (S.on) place(); }, true);
    if (SIC.back) SIC.back.add(ID, function () { end('skip'); });
  }
  function usable() { return ALL.filter(function (s) { try { return !s.need || s.need(); } catch (e) { return false; } }); }
  function target(s) { var el = s && s.sel ? document.querySelector(s.sel) : null; if (!el || el.classList.contains('hidden')) return null; var r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? el : null; }
  var CLIPS = { idle: 'core-idle', look: 'guide-point', click: 'guide-press' };
  var SW = 84, SH = 102, FILES = { idle: ['sics-idle.webp', 'sics-still.png'], look: ['sics-look.webp', 'sics-look-still.png'], click: ['sics-click.webp', 'sics-still.png'] };
  var PRE = {};
  function preload(src) { if (!PRE[src]) { var i = new Image(); i.src = src; PRE[src] = (i.decode ? i.decode() : Promise.resolve()).catch(function () {}).then(function () { return i; }); } return PRE[src]; }
  function sics(kind) {                     // 0.15.3: one picture element that is only re-pointed once the next animation is decoded (no blank or half-drawn frame),
    var box = S.sics, src = 'sic/' + FILES[kind][reduced() ? 1 : 0], fl = box.querySelector('.fl'), bob, im;   // and the float lives on its own wrapper so it never restarts with a jump
    S.kind = kind;
    if (!fl) {
      fl = document.createElement('span'); fl.className = 'fl' + (S.flip ? ' on' : ''); bob = document.createElement('span'); bob.className = 'bob';
      im = document.createElement('img'); im.alt = ''; im.width = SW; im.height = SH; im.draggable = false; im.src = src;
      bob.appendChild(im); fl.appendChild(bob); box.innerHTML = ''; box.appendChild(fl); preload(src);
      Object.keys(FILES).forEach(function (k) { preload('sic/' + FILES[k][reduced() ? 1 : 0]); });
      if (SIC.clips && SIC.clips.ready() && SIC.clips.picture(im, CLIPS[kind] || 'core-idle')) bob.classList.add('sic-clipped');
      return;
    }
    im = fl.querySelector('img');
    if (SIC.clips && SIC.clips.ready() && SIC.clips.picture(im, CLIPS[kind] || 'core-idle')) { im.parentNode.classList.add('sic-clipped'); return; }      // 0.28.0: his clips (pointing, pressing)
    preload(src).then(function () { if (S.kind === kind && im.getAttribute('src') !== src) im.src = src; });
  }
  function face(flip) { S.flip = !!flip; var sp = S.sics && S.sics.querySelector('.fl'); if (sp) sp.classList.toggle('on', S.flip); }
  function hit(a, b, m) { return a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m; }
  function place() {
    var s = S.steps[S.ix], el = target(s), root = S.root, ring = S.ring, card = S.card, vw = window.innerWidth, vh = window.innerHeight, r, pad = 6, cr, y, rr, c, i, sx, sy, cand, best = null, pos;
    root.classList.toggle('spot', !!el);
    pos = 'b';
    if (el) {
      r = el.getBoundingClientRect();
      ring.style.left = Math.max(2, r.left - pad) + 'px'; ring.style.top = Math.max(2, r.top - pad) + 'px';
      ring.style.width = Math.min(vw - 4, r.width + pad * 2) + 'px'; ring.style.height = (r.height + pad * 2) + 'px';
      y = r.top + r.height / 2; pos = y < vh * 0.5 ? 'b' : 't';
    }
    card.setAttribute('data-pos', pos); cr = card.getBoundingClientRect();
    if (el && hit(cr, { left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad }, 0)) { pos = pos === 'b' ? 't' : 'b'; card.setAttribute('data-pos', pos); cr = card.getBoundingClientRect(); }
    if (el && hit(cr, { left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad }, 0)) {
      // a tall target (a whole table on a small phone): the ring takes just the part the bubble leaves free, on whichever side leaves more
      var rt = Math.max(2, r.top - pad), rb = Math.min(vh - 2, r.bottom + pad), cb, ct, fb, ft;
      card.setAttribute('data-pos', 'b'); cb = card.getBoundingClientRect(); fb = Math.min(rb, cb.top - 8) - rt;
      card.setAttribute('data-pos', 't'); ct = card.getBoundingClientRect(); ft = rb - Math.max(rt, ct.bottom + 8);
      if (fb >= ft) { pos = 'b'; cr = cb; rb = Math.min(rb, cb.top - 8); } else { pos = 't'; cr = ct; rt = Math.max(rt, ct.bottom + 8); }
      card.setAttribute('data-pos', pos);
      if (rb - rt < 24) rb = rt + 24;
      ring.style.top = rt + 'px'; ring.style.height = (rb - rt) + 'px';
      r = { left: r.left, right: r.right, width: r.width, top: rt + pad, bottom: rb - pad, height: rb - rt - pad * 2 };
    }
    // Sics floats free: beside what he is looking at when there is room, otherwise hovering over the bubble's corner
    if (el) {
      rr = { left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad };
      cand = [[rr.right + 8, rr.top + (rr.bottom - rr.top) / 2 - SH / 2], [rr.left - 8 - SW, rr.top + (rr.bottom - rr.top) / 2 - SH / 2],
              [rr.left + (rr.right - rr.left) / 2 - SW / 2, rr.top - 8 - SH], [rr.left + (rr.right - rr.left) / 2 - SW / 2, rr.bottom + 8]];
      for (i = 0; i < cand.length && !best; i++) {
        sx = Math.max(4, Math.min(vw - SW - 4, cand[i][0])); sy = Math.max(14, Math.min(vh - SH - 4, cand[i][1]));       // keep him on the screen (the target may be at an edge)
        c = { left: sx, top: sy, right: sx + SW, bottom: sy + SH };
        if (Math.abs(sx - cand[i][0]) < 40 && !hit(c, cr, 4) && !hit(c, rr, 2)) best = c;
      }
    }
    if (!best) {
      sx = vw - SW - 14; sy = pos === 'b' ? cr.top - SH - 4 : cr.bottom + 4;
      sy = Math.max(14, Math.min(vh - SH - 4, sy));
      best = { left: sx, top: sy, right: sx + SW, bottom: sy + SH };
    }
    S.sics.style.transform = 'translate(' + Math.round(best.left) + 'px,' + Math.round(best.top) + 'px)';
    if (el) { var dx = (r.left + r.width / 2) - (best.left + SW / 2); if (Math.abs(dx) > 14 || S.flip === undefined) face(dx < 0); }       // a dead zone, so a target right above or below him never makes him flip back and forth (that read as a squash)
    else face(best.left + SW / 2 > vw / 2);       // nothing to point at: he looks in toward the middle of the screen       // he looks toward what he is pointing at (the pictures face RIGHT; he is turned round when the target is on his left)
    // the bubble's tail points at him
    sx = best.left + SW / 2 - cr.left; sx = Math.max(22, Math.min(cr.width - 22, sx));
    S.tail.style.left = Math.round(sx) + 'px';
    S.tail.setAttribute('data-up', (best.top + SH / 2) < (cr.top + cr.height / 2) ? '1' : '0');
  }
  function show() {
    var s = S.steps[S.ix], n = S.steps.length, b, el, i, html, kind, ix0;
    if (s.tab && window.switchTab) { try { window.switchTab(s.tab); } catch (e) { SIC.err(e, 'tour tab'); } }
    if (!s.pull && s.sel && SIC.bar && SIC.bar.isHidden()) {                           // this step points at something in the top bar: it must come back down first
      var inb = document.querySelector(s.sel); if (inb && inb.closest && inb.closest('.sic-dock')) SIC.bar.show(true);
    }
    el = target(s);
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'center' }); } catch (e) {} }
    clearTimeout(S.clickT);
    kind = s.look ? 'look' : 'idle';
    if (S.kind !== kind || kind === 'look') sics(kind);
    if (el && !s.look && !reduced()) { ix0 = S.ix; S.clickT = setTimeout(function () { if (S.on && S.ix === ix0) sics('click'); }, 750); }
    if (s.pull && el) { ix0 = S.ix; setTimeout(function () { if (S.on && S.ix === ix0 && SIC.bar && SIC.bar.isHidden()) { try { el.click(); } catch (e) {} setTimeout(place, 120); setTimeout(place, 420); } }, reduced() ? 400 : 1500); }       // he really presses it       // he glides over first, then pokes at it
    S.card.querySelector('[data-t]').textContent = s.t;
    S.card.querySelector('[data-x]').textContent = typeof s.x === 'function' ? s.x() : s.x;
    S.card.querySelector('[data-ex]').innerHTML = s.pick ? '<div class="sic-tr-pick">' + EXP.map(function (x) { return '<button type="button" data-a="level" data-v="' + x[0] + '" class="themed-input border">' + h(x[1]) + '</button>'; }).join('') + '</div>' : '';
    html = '';
    for (i = 0; i < n; i++) html += '<i' + (i === S.ix ? ' class="on"' : '') + '></i>';
    S.card.querySelector('[data-dots]').innerHTML = html;
    html = '';
    if (s.finish) html = '<button type="button" data-a="wizard" class="themed-accent-bg">Build my routine</button><button type="button" data-a="explore" class="themed-input border">I’ll explore</button>';
    else if (s.k === 'hi') html = '<button type="button" data-a="next" class="themed-accent-bg">' + h(s.go) + '</button><button type="button" data-a="skip" class="themed-input border">Skip</button>';
    else html = (S.ix > 0 ? '<button type="button" data-a="back" class="themed-input border">Back</button>' : '') + (s.k === 'install' && SIC.web && SIC.web.canPrompt && SIC.web.canPrompt() ? '<button type="button" data-a="install" class="themed-input border">Install now</button>' : '') + (s.pick ? '' : '<button type="button" data-a="next" class="themed-accent-bg">Next</button>') + '<button type="button" data-a="skip" class="sic-tr-link">' + (s.pick ? 'Not sure, skip' : 'Skip tour') + '</button>';
    S.card.querySelector('[data-btns]').innerHTML = html;
    place(); setTimeout(place, 60); setTimeout(place, 260);
    b = S.card.querySelector('[data-a="next"], [data-a="wizard"]'); if (b && b.focus) { try { b.focus({ preventScroll: true }); } catch (e) {} }
    SIC.emit('tour:step', S.ix);
  }
  function go(d) { var n = S.ix + d; if (n < 0 || n >= S.steps.length) return; S.ix = n; show(); }
  function start(o) {
    if (S.on) return false;
    build(); S.steps = usable(); S.ix = 0; S.first = !!(o && o.first); S.on = true;
    S.from = (window.appState && window.appState.__tab) || 'log';
    S.sics.innerHTML = ''; S.kind = ''; S.flip = false;
    S.root.classList.remove('hidden'); SIC.emit('tour:start', S.first);
    if (SIC.bar) SIC.bar.hide();                                                  // the tutorial starts with the top bar tucked away (the pull-tab step shows how it comes back)
    show(); return true;
  }
  function end(how) {
    if (!S.on) return false;
    S.on = false; S.root.classList.add('hidden'); S.root.classList.remove('spot');
    clearTimeout(S.clickT); S.sics.innerHTML = ''; S.kind = '';
    SIC.cfg.set('tourDone', true); SIC.cfg.set('expAsked', true);
    try { if (window.switchTab) window.switchTab('log'); } catch (e) {}
    if (SIC.bar) SIC.bar.hide();                                                  // and ends the same way
    SIC.emit('tour:end', how || 'done');
    if (how === 'wizard') { try { if (SIC.wizard) SIC.wizard.open(); } catch (e) { SIC.err(e, 'tour wizard'); } }
    return true;
  }
  function wantAuto() {
    return !SIC.cfg.get('tourDone') && !SIC.cfg.get('expAsked') && !(navigator.webdriver && !window.__SIC_FIRSTRUN__);
  }
  function auto() { if (!wantAuto()) return false; return start({ first: true }); }

  SIC.settings.action('tourreplay', function () {
    if (typeof toggleSettingsModal === 'function' && SIC.$('settingsModal') && !SIC.$('settingsModal').classList.contains('hidden')) toggleSettingsModal();
    setTimeout(function () { start({ first: false }); }, 250);
  });
  SIC.tour = { start: start, end: end, active: function () { return S.on; }, step: function () { return S.on ? S.steps[S.ix].k : ''; }, steps: function () { return usable().map(function (s) { return s.k; }); }, count: function () { return usable().length; }, auto: auto, done: function () { return !!SIC.cfg.get('tourDone'); }, next: function () { go(1); }, back: function () { go(-1); }, goto: function (k) { var i; for (i = 0; i < S.steps.length; i++) if (S.steps[i].k === k) { S.ix = i; show(); return true; } return false; } };
})();
