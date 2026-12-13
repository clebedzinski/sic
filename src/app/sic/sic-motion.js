/* ============================================================================================
   SIC.motion (v0.15.0): window transitions and flashing effects.
     - Window transitions: every pop-up window (the app's own and SIC's) can animate in and out:
         Fade, Slide, Zoom, Bounce, Stretch, Grow, Shrink, Glitch, Blinds, Dissolve, Expand. One choice for opening, one for closing ("Same as opening" / Off / any).
         Speed: Fast / Normal / Slow.
       How: a watcher notices when a window's `hidden` class goes off (open) or on (close). For a close the window is kept on screen for the length of the animation,
       then hidden for real, so every part of the app that closes windows works exactly as before.
     - Flashing effects (all OFF by default; each has its own switch): Taps (a quick glow on the control you press), Active set (the set you are on pulses softly),
       Active partner (the lifter whose log is open pulses), Other controls (the open tab and the floating-panel button pulse).
       Kept gentle: nothing ever flashes more than about once every 1.4 s, never a hard black / white strobe, and all of it stops when the phone asks for reduced motion.
   Settings: Look & feel > Windows & flashing. Keys: winIn, winOut, winSpeed, flTap, flSet, flPartner, flCtl.
   Tests (headless Chromium reports itself as automated) skip the animations unless window.__SIC_MOTION__ is set, so older checks never wait on one.
   ============================================================================================ */
(function () {
  'use strict';
  if (!window.SIC) return;
  var NAMES = [['none', 'Off'], ['fade', 'Fade'], ['slide', 'Slide'], ['zoom', 'Zoom'], ['bounce', 'Bounce'], ['stretch', 'Stretch'], ['grow', 'Grow'], ['shrink', 'Shrink'], ['glitch', 'Glitch'], ['blinds', 'Blinds'], ['dissolve', 'Dissolve'], ['expand', 'Expand']];
  var OKN = {}; NAMES.forEach(function (n) { OKN[n[0]] = 1; });
  var SPEED = { fast: 140, normal: 240, slow: 420 };
  var SKIP = { sicTour: 1, sicKbd: 1, sicPad: 1, sicCtlHints: 1, customDialogModal: 0 };    // things that are not "windows" (customDialogModal is one, kept for clarity)
  var leaving = [];

  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function automated() { return !!(navigator.webdriver && !window.__SIC_MOTION__); }
  function inName() { var v = SIC.cfg.get('winIn'); return OKN[v] ? v : 'fade'; }
  function outName() { var v = SIC.cfg.get('winOut'); return v === 'same' || OKN[v] ? v : 'same'; }
  function ms() { return SPEED[SIC.cfg.get('winSpeed')] || SPEED.normal; }
  function canAnimate() { return !reduced() && !automated(); }

  function isWindow(el) {
    if (!el || el.nodeType !== 1 || el.parentNode !== document.body || SKIP[el.id]) return false;
    var c = el.classList;
    return c.contains('sic-modal') || (c.contains('fixed') && c.contains('inset-0') && /Modal$/.test(el.id));
  }
  function panelOf(el) {
    var k = el.firstElementChild;
    while (k && k.tagName === 'DIV' && !k.classList.contains('themed-card') && !k.classList.contains('sic-panel') && k.firstElementChild && k.children.length === 1) k = k.firstElementChild;
    return k || el;
  }
  function clean(el, panel) {
    el.classList.remove('sic-wm-on', 'sic-wm-off');
    el.style.removeProperty('--sic-wm-ms');
    if (panel) { panel.className = panel.className.replace(/\bsic-w-(in|out)-[a-z]+\b/g, '').replace(/\s{2,}/g, ' ').trim(); }
  }
  function play(el, kind, name) {
    var panel = panelOf(el);
    clean(el, panel);
    if (name === 'none') return null;
    void el.offsetWidth;
    el.style.setProperty('--sic-wm-ms', ms() + 'ms');
    el.classList.add(kind === 'in' ? 'sic-wm-on' : 'sic-wm-off');
    panel.classList.add('sic-w-' + kind + '-' + name);
    return panel;
  }
  function open(el) {
    if (el.__sicLeave) { finish(el, true); }
    if (!canAnimate()) return;
    var name = inName(); if (name === 'none') return;
    var panel = play(el, 'in', name); if (!panel) return;
    setTimeout(function () { if (!el.__sicLeave) clean(el, panel); }, ms() + 60);
  }
  function close(el) {                                                      // `hidden` was just put back: show the window again for the length of the exit
    if (el.__sicLeave || !canAnimate()) return;
    var name = outName(); if (name === 'same') name = inName(); if (name === 'none') return;
    el.classList.remove('hidden');
    var panel = play(el, 'out', name);
    el.__sicLeave = { panel: panel, t: setTimeout(function () { finish(el, false); }, ms() + 40) };
    leaving.push(el);
    try { mo.takeRecords(); } catch (e) {}
  }
  function finish(el, reopen) {
    var l = el.__sicLeave; if (!l) return;
    clearTimeout(l.t); el.__sicLeave = null; leaving = leaving.filter(function (x) { return x !== el; });
    clean(el, l.panel);
    if (!reopen) el.classList.add('hidden');
    try { mo.takeRecords(); } catch (e) {}                                  // my own class changes are not the app opening or closing the window
  }

  var seen = typeof WeakMap === 'function' ? new WeakMap() : null;
  var mo = new MutationObserver(function (list) {
    list.forEach(function (m) {
      var el = m.target;
      if (m.type !== 'attributes' || m.attributeName !== 'class' || !isWindow(el)) return;
      var hid = el.classList.contains('hidden'), was = m.oldValue ? /(^|\s)hidden(\s|$)/.test(m.oldValue) : null;
      if (was === hid) return;                                              // some other class changed
      if (hid) { if (el.__sicLeave) finish(el, false); else close(el); }
      else { if (el.__sicLeave) { finish(el, true); } open(el); }
    });
    try { mo.takeRecords(); } catch (e) {}
  });
  SIC.on('modal:open', function (id) {                                       // opened again while it was still leaving: no class changes happen, so the event is the only sign
    var el = document.getElementById(id); if (el && el.__sicLeave) { finish(el, true); open(el); }
  });
  function start() { mo.observe(document.body, { attributes: true, attributeOldValue: true, attributeFilter: ['class'], subtree: true }); }

  // ------------------------------------------------------------------ flashing effects
  function setFlash() {
    var b = document.body, on = !reduced();
    b.classList.toggle('sic-fl-set', on && !!SIC.cfg.get('flSet'));
    b.classList.toggle('sic-fl-partner', on && !!SIC.cfg.get('flPartner'));
    b.classList.toggle('sic-fl-ctl', on && !!SIC.cfg.get('flCtl'));
    b.classList.toggle('sic-fl-tap', on && !!SIC.cfg.get('flTap'));
    markSet();
  }
  function markSet() {                                                      // the row of the set you are on gets a class (the CSS does the pulsing)
    var old = document.querySelectorAll('tr.sic-fl-row'), i;
    for (i = 0; i < old.length; i++) old[i].classList.remove('sic-fl-row');
    if (!document.body.classList.contains('sic-fl-set')) return;
    try {
      var sn = SIC.float && SIC.float.snapshot && SIC.float.snapshot();
      if (!sn || sn.ei < 0 || sn.done || sn.empty) return;
      var inp = document.getElementById('w_' + sn.ei + '_' + sn.si), tr = inp && inp.closest('tr');
      if (tr) tr.classList.add('sic-fl-row');
    } catch (e) {}
  }
  var markT = 0;
  function markSoon() { clearTimeout(markT); markT = setTimeout(markSet, 60); }
  document.addEventListener('pointerdown', function (e) {
    if (!document.body.classList.contains('sic-fl-tap')) return;
    var t = e.target && e.target.closest && e.target.closest('button, .tab-btn, .chip, [role="button"], .sic-btn');
    if (!t) return;
    t.classList.remove('sic-fl-tapped'); void t.offsetWidth; t.classList.add('sic-fl-tapped');
    setTimeout(function () { t.classList.remove('sic-fl-tapped'); }, 380);
  }, { passive: true, capture: true });

  // ------------------------------------------------------------------ settings
  var speedOpts = [['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']];
  var inOpts = NAMES.map(function (n) { return [n[0], n[1]]; }), outOpts = [['same', 'Same as opening']].concat(NAMES);
  SIC.settings.group({
    id: 'motion', page: 'look', title: 'Windows & flashing', icon: 'fa-wand-magic-sparkles',
    rows: [
      { type: 'select', key: 'winIn', def: 'fade', label: 'When a window opens', help: 'How pop-up windows appear.', options: inOpts },
      { type: 'select', key: 'winOut', def: 'same', label: 'When a window closes', help: 'How they leave. "Same as opening" plays the opening style the other way round.', options: outOpts },
      { type: 'select', key: 'winSpeed', def: 'normal', label: 'Transition speed', help: '', options: speedOpts },
      { type: 'info', id: 'flhead', label: 'Flashing effects', help: 'Soft pulses that point at what is active. All off to begin with. Nothing flashes more than about once every 1.4 seconds, and they stop when your phone asks for reduced motion.' },
      { type: 'toggle', key: 'flTap', def: false, label: 'Flash when I tap', help: 'A quick glow on the button you press.', onChange: setFlash },
      { type: 'toggle', key: 'flSet', def: false, label: 'Flash the set I am on', help: 'The row of the active set pulses softly.', onChange: setFlash },
      { type: 'toggle', key: 'flPartner', def: false, label: 'Flash the active lifter', help: 'In Duo mode, the lifter whose log is open pulses.', onChange: setFlash },
      { type: 'toggle', key: 'flCtl', def: false, label: 'Flash other controls', help: 'The open tab and the floating-panel button pulse.', onChange: setFlash }
    ]
  });

  SIC.motion = {
    names: function () { return NAMES.map(function (n) { return n[0]; }); },
    canAnimate: canAnimate, ms: ms, inName: inName, outName: outName, refresh: setFlash,
    leaving: function () { return leaving.length; }
  };
  function boot() { start(); setFlash(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  ['renderExercises', 'updateRestUI', 'switchPartner', 'changeActiveDay'].forEach(function (name) {
    setTimeout(function () {
      var f = window[name]; if (typeof f !== 'function' || f.__sicMotion) return;
      window[name] = function () { var r = f.apply(this, arguments); try { markSoon(); } catch (e) {} return r; }; window[name].__sicMotion = 1;
    }, 0);
  });
  SIC.on('flow:logged', markSoon); SIC.on('flow:jump', markSoon); SIC.on('skin', markSoon);
})();
