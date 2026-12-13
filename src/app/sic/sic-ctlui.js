/* ============================================================================================
   SIC controller screens (v0.12.0): the little floating hint buttons, the way to move and resize them, Settings > Controller and the test window.
   The hint buttons show what each controller button does RIGHT NOW (SIC.ctl.hints()). They are only on screen while a controller is connected, they
   can be tapped as well (a tap does what the button would do), and the two groups (left hand, right hand) can be moved and resized.
   Layout is saved as { l: {x, y}, r: {x, y} } with x and y between 0 and 1 (0 = the left / top edge, 1 = the right / bottom edge), so it fits any screen.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  SIC.cfg.def('ctlHints', true);
  SIC.cfg.def('ctlScale', 1);
  SIC.cfg.def('ctlLayout', null);
  var DEF = { l: { x: 0, y: 1 }, r: { x: 1, y: 1 } };
  var root = null, editing = false, panel = null, drag = null, lastKey = '';
  var TAPS = { l1: 1, l2: 1, r1: 1, r2: 1, a: 1, b: 1, x: 1, y: 1, start: 1, select: 1 };       // (ud, lr and dpad are only a hint: a tap has nothing to press)

  function scale() { var s = Number(SIC.cfg.get('ctlScale')); return isFinite(s) && s > 0 ? Math.max(0.6, Math.min(2.2, s)) : 1; }
  function layout() {
    var L = SIC.cfg.get('ctlLayout'), o = { l: { x: DEF.l.x, y: DEF.l.y }, r: { x: DEF.r.x, y: DEF.r.y } };
    ['l', 'r'].forEach(function (k) { if (L && L[k] && isFinite(L[k].x) && isFinite(L[k].y)) o[k] = { x: Math.max(0, Math.min(1, L[k].x)), y: Math.max(0, Math.min(1, L[k].y)) }; });
    return o;
  }
  function wanted() { return SIC.cfg.get('ctlHints') !== false; }

  // ------------------------------------------------------------------ the hint buttons
  function chip(o) {
    var tap = TAPS[o.k], kind = 'pad';
    return '<' + (tap ? 'button type="button"' : 'div') + ' class="sic-ctl-chip' + (tap ? ' tap' : '') + '" data-k="' + o.k + '"' + (tap ? ' aria-label="' + h(o.t) + '"' : '') + '>' + SIC.input.glyph(o.k, kind) + '<em>' + h(o.t) + '</em></' + (tap ? 'button' : 'div') + '>';
  }
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'sicCtlHints'; root.className = 'sic-ctl-ui sic-ctl-hints hidden';
    root.innerHTML = '<div class="sic-ctl-cl" data-side="l"></div><div class="sic-ctl-cl" data-side="r"></div>';
    document.body.appendChild(root);
    root.addEventListener('click', function (e) {
      if (editing) return;
      var b = e.target.closest ? e.target.closest('.sic-ctl-chip.tap') : null; if (!b) return;
      var k = b.getAttribute('data-k'); SIC.ctl.press(k, 0);
    });
    ['l', 'r'].forEach(function (side) {
      var cl = root.querySelector('[data-side="' + side + '"]');
      cl.addEventListener('pointerdown', function (e) { if (!editing) return; e.preventDefault(); startDrag(side, cl, e); });
    });
    window.addEventListener('pointermove', onMove, true); window.addEventListener('pointerup', endDrag, true); window.addEventListener('pointercancel', endDrag, true);
  }
  function sample() {                                              // what to show while the layout is being edited and nothing is connected: the quick log buttons
    return { left: [{ k: 'l2', t: 'Rest −15' }, { k: 'l1', t: 'Previous exercise' }, { k: 'ud', t: 'Weight' }, { k: 'lr', t: 'Reps' }, { k: 'select', t: 'Move around' }],
             right: [{ k: 'r2', t: 'Rest +15' }, { k: 'r1', t: 'Next exercise' }, { k: 'a', t: 'Log set' }, { k: 'b', t: 'Undo set' }, { k: 'x', t: 'Skip rest' }, { k: 'y', t: 'Same as last' }, { k: 'start', t: 'End workout' }] };
  }
  function draw(force) {
    build();
    var on = (SIC.ctl.connected() || editing) && (wanted() || editing) && SIC.ctl.mode() !== 'arcade', H, key;
    if (!on) { root.classList.add('hidden'); lastKey = ''; return; }
    H = SIC.ctl.connected() ? SIC.ctl.hints() : sample();
    if (editing && !H.left.length && !H.right.length) H = sample();
    key = JSON.stringify([H, SIC.input.padStyle ? SIC.input.padStyle() : '', scale(), layout(), editing]);
    root.classList.remove('hidden');
    if (key !== lastKey || force) {
      lastKey = key;
      root.querySelector('[data-side="l"]').innerHTML = H.left.map(chip).join('');
      root.querySelector('[data-side="r"]').innerHTML = H.right.map(chip).join('');
    }
    root.classList.toggle('edit', editing);
    root.style.setProperty('--ctl-s', String(scale()));
    place();
  }
  function place() {
    if (!root) return;
    var L = layout(), vw = innerWidth, vh = innerHeight, s = scale();
    ['l', 'r'].forEach(function (side) {
      var cl = root.querySelector('[data-side="' + side + '"]'), w, hh, x, y, c;
      if (!cl.children.length) { cl.style.visibility = 'hidden'; return; }
      cl.style.visibility = '';
      cl.style.transform = 'scale(' + s + ')'; cl.style.transformOrigin = '0 0';
      w = cl.offsetWidth * s; hh = cl.offsetHeight * s;
      x = L[side].x * Math.max(0, vw - w - 12) + 6; y = L[side].y * Math.max(0, vh - hh - 12) + 6;
      if (!SIC.cfg.get('ctlLayout')) { c = clear(side, side === 'l' ? 6 : vw - w - 6, w, hh, vw, vh); x = c.x; y = c.y; }          // (not moved by hand: bottom corner, kept clear of what sits there)
      cl.style.left = Math.round(x) + 'px'; cl.style.top = Math.round(y) + 'px';
    });
  }
  // where the buttons sit when nobody has moved them: the bottom corner, above a rest bar, the number pad or the keyboard, and beside a pad that is docked to the side
  function clear(side, x, w, hh, vw, vh) {
    var list = document.querySelectorAll('[id^="floatingRest"], .sic-pad-sheet, .sic-kbd-sheet'), i, r, cs, lim = vh - 6;
    for (i = 0; i < list.length; i++) {
      cs = getComputedStyle(list[i]); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      r = list[i].getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.right <= x || r.left >= x + w) continue;
      if (r.height > vh * 0.6) { x = side === 'l' ? r.right + 6 : r.left - w - 6; continue; }
      if (r.top > vh * 0.3) lim = Math.min(lim, r.top - 6);
    }
    return { x: Math.max(6, Math.min(vw - w - 6, x)), y: Math.max(6, lim - hh) };
  }

  // ------------------------------------------------------------------ move and resize
  function startDrag(side, cl, e) {
    var r = cl.getBoundingClientRect();
    drag = { side: side, cl: cl, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
    cl.classList.add('drag');
    try { cl.setPointerCapture(e.pointerId); } catch (x) {}
  }
  function onMove(e) {
    if (!drag) return;
    var vw = innerWidth, vh = innerHeight, left = e.clientX - drag.dx, top = e.clientY - drag.dy, fx, fy, L = layout();
    fx = (left - 6) / Math.max(1, vw - drag.w - 12); fy = (top - 6) / Math.max(1, vh - drag.h - 12);
    L[drag.side] = { x: Math.max(0, Math.min(1, fx)), y: Math.max(0, Math.min(1, fy)) };
    SIC.cfg.set('ctlLayout', L); place();
  }
  function endDrag() { if (!drag) return; drag.cl.classList.remove('drag'); drag = null; }
  function edit(on) {
    on = !!on; if (on === editing) return;
    editing = on; build();
    if (on) {
      if (typeof toggleSettingsModal === 'function' && $('settingsModal') && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal();
      panel = document.createElement('div'); panel.id = 'sicCtlEdit'; panel.className = 'sic-ctl-ui sic-ctl-edit'; panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', 'Move and resize the hint buttons');
      panel.innerHTML = '<b>Move and resize the hint buttons</b><p>Drag each group where you want it. Use the slider to make them bigger or smaller.</p>' +
        '<label class="sic-ctl-sz"><span>Size</span><input type="range" min="60" max="220" step="5" aria-label="Size of the hint buttons" value="' + Math.round(scale() * 100) + '"><i data-pct></i></label>' +
        '<div class="sic-ctl-two"><button type="button" data-a="reset">Reset</button><button type="button" data-a="done" class="pri">Done</button></div>';
      document.body.appendChild(panel);
      var rg = panel.querySelector('input'), pct = panel.querySelector('[data-pct]');
      pct.textContent = rg.value + '%';
      rg.addEventListener('input', function () { pct.textContent = rg.value + '%'; SIC.cfg.set('ctlScale', Number(rg.value) / 100); draw(); });
      panel.querySelector('[data-a="reset"]').addEventListener('click', function () { SIC.cfg.set('ctlLayout', null); SIC.cfg.set('ctlScale', 1); rg.value = '100'; pct.textContent = '100%'; draw(true); });
      panel.querySelector('[data-a="done"]').addEventListener('click', function () { edit(false); });
      if (SIC.back) SIC.back.add('sicCtlEdit', function () { edit(false); });
    } else if (panel) { panel.remove(); panel = null; }
    draw(true);
    SIC.emit('ctl:edit', editing);
  }

  SIC.on('ctl:connect', function () { draw(true); });
  SIC.on('ctl:hints', function () { draw(); });
  SIC.on('ctl:mode', function () { draw(); });
  ['ctlHints', 'ctlScale', 'ctlLayout'].forEach(function (k) { SIC.on('cfg:' + k, function () { draw(); }); });
  document.addEventListener('animationend', function (e) {                                   // the number pad / keyboard / list slid into place: the buttons sit above it
    if (root && !root.classList.contains('hidden') && e.target && e.target.closest && e.target.closest('#sicPad, #sicKbd, #sicSheet')) place();
  }, true);
  window.addEventListener('resize', function () { place(); });
  SIC.ready(function () { build(); draw(); });

  // ------------------------------------------------------------------ the test window
  var T = { ctx: null, timer: null, held: {}, log: [] };
  function testHtml() {
    var pads = SIC.input.pads(), nat = SIC.input.native ? SIC.input.native.seen() : 0, held = Object.keys(T.held).filter(function (k) { return T.held[k]; });
    var html = '<p class="text-xs muted mb-2">Press buttons on your controller: each one lights up below. If one does nothing here, the app does not hear it.</p>';
    html += '<div class="sic-ct-box"><b>Controllers</b>' + (pads.length ? '<ul>' + pads.map(function (p) { return '<li>' + h(p.id || 'Controller') + ' <span>(' + h(p.style) + (p.native ? ', Android' : ', browser') + ')</span></li>'; }).join('') + '</ul>' : '<p>None found yet. Connect one and press a button.</p>') + '</div>';
    html += '<div class="sic-ct-box"><b>Buttons held</b><div class="sic-ct-held">' + (held.length ? held.map(function (k) { return '<span class="sic-ct-on">' + SIC.input.glyph(k, 'pad') + '</span>'; }).join('') : '<small>nothing</small>') + '</div></div>';
    html += '<div class="sic-ct-box"><b>Last presses</b><div class="sic-ct-log">' + (T.log.length ? T.log.slice(-8).map(function (k) { return '<span>' + h(SIC.input.name(k, 'pad')) + '</span>'; }).join(' · ') : '<small>none yet</small>') + '</div></div>';
    html += '<p class="text-[11px] muted mt-2">Heard through ' + (nat ? 'Android (' + nat + ' events)' : 'the browser') + '. Where the buttons are read: ' + h(({ auto: 'automatic', web: 'browser only', native: 'Android only' })[SIC.cfg.get('ctlSource')] || 'automatic') + '.</p>';
    return html;
  }
  function openTest() {
    var id = 'sicCtlTest';
    SIC.modal(id, 'Test my controller', '<div data-live></div>', { icon: 'fa-gamepad' });
    T.held = {}; T.log = [];
    T.ctx = { keys: false, onAction: function (a, down, src) { if (src === 'keys') return; T.held[a] = !!down; if (down) T.log.push(a); paint(); } };
    SIC.input.push(T.ctx);
    paint(); SIC.openModal(id);
    clearInterval(T.timer); T.timer = setInterval(paint, 500);
  }
  SIC.on('modal:close', function (mid) { if (mid !== 'sicCtlTest') return; clearInterval(T.timer); T.timer = null; if (T.ctx) SIC.input.pop(T.ctx); });
  function paint() { var b = SIC.body('sicCtlTest'); if (!b) return; var l = b.querySelector('[data-live]'); if (l) l.innerHTML = testHtml(); }

  // ------------------------------------------------------------------ Settings > Controller
  SIC.settings.group({ id: 'controller', page: 'controller', title: 'Controller', icon: 'fa-gamepad', rows: [
    { key: 'ctlOn', type: 'toggle', label: 'Use a game controller', def: true, help: 'Plug in or pair a controller and the whole app can be used with it: move around with the D-pad, press with A, go back with B, and log sets from the Log tab without touching the screen. Nothing changes while no controller is connected.' },
    { key: 'ctlQuick', type: 'toggle', label: 'Quick log on the Log tab', def: true, help: 'On the Log tab the D-pad changes the weight (up, down) and the reps (left, right), A logs the set, B undoes it and Y fills in the last values. L1 and R1 pick the exercise, L2 and R2 change the rest time. Select switches to moving around the screen. Off: the Log tab starts in moving around.' },
    { key: 'ctlHints', type: 'toggle', label: 'Show hint buttons', def: true, help: 'Small floating buttons that show what each controller button does right now. They only appear while a controller is connected, and you can tap them too.' },
    { key: 'ctlMini', type: 'select', label: 'Controller in the floating panel', def: 'tap', options: [['tap', 'Tap its controller button'], ['auto', 'Whenever the panel is up'], ['off', 'Never']], help: 'The floating panel can be driven by the controller too: D-pad for weight and reps, A to log, B to undo, X to end the rest. While the panel has the controller, the app underneath does not get its buttons. Hold View (Select) to give it back. A small controller button shows on the panel only while a controller is connected.' },
    { key: 'ctlScale', type: 'select', label: 'Hint button size', def: 1, options: [[0.8, 'Small'], [1, 'Medium'], [1.3, 'Large'], [1.7, 'Extra large']], onChange: function (v) { SIC.cfg.set('ctlScale', Number(v)); } },
    { id: 'ctlmove', type: 'button', label: 'Move and resize the hint buttons', help: 'Drag the left-hand and right-hand groups wherever they suit you, and make them any size.', btn: 'Edit' },
    { id: 'ctlreset', type: 'button', label: 'Reset hint buttons', help: 'Puts them back in the bottom corners at the normal size.', btn: 'Reset' },
    { id: 'ctltest', type: 'button', label: 'Test my controller', help: 'Shows the controllers the app can see and lights up each button you press.', btn: 'Test' },
    { key: 'ctlSource', type: 'select', label: 'Where the buttons are read', def: 'auto', options: [['auto', 'Automatic'], ['web', 'Browser only'], ['native', 'Android only']], help: 'Leave this on Automatic. If a controller does nothing, or every press happens twice, try the other choices.' }
  ] });
  SIC.settings.action('ctlmove', function () { edit(true); });
  SIC.settings.action('ctlreset', function () { SIC.cfg.set('ctlLayout', null); SIC.cfg.set('ctlScale', 1); SIC.toast('Hint buttons reset'); });
  SIC.settings.action('ctltest', function () { if (typeof toggleSettingsModal === 'function' && $('settingsModal') && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); openTest(); });

  SIC.ctlui = { edit: edit, editing: function () { return editing; }, test: openTest, draw: draw, layout: layout, scale: scale };
})();
