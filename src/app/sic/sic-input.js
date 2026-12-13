/* ============================================================================================
   SIC input (v0.5.0): keyboard + game controller + touch buttons, all turned into ONE set of actions, plus the button
   pictures (glyphs) for whichever device is being used.
     actions : up down left right  a b x y  start select back
     keyboard: arrows / WASD = move, Space / Enter / Z = A, X / Backspace = B, C = X, V = Y, P = start, Esc = back
     controller: standard mapping (works with Xbox, PlayStation and most Bluetooth pads); left stick works as the d-pad
   (v0.12.0: l1 r1 l2 r2 l3 r3 too - the shoulder buttons and the stick clicks; keyboard Q E 1 3)
   Screens that want the input push a context: SIC.input.push({ onAction(action, down, source) }); only the top one
   hears anything, and the keyboard is only grabbed while a context is on the stack. pushBase puts one UNDER the others.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, h = SIC.h;
  var ACTIONS = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'start', 'select', 'back', 'l1', 'r1', 'l2', 'r2', 'l3', 'r3'], SRCS = ['keys', 'pad', 'touch'];
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    Space: 'a', Enter: 'a', NumpadEnter: 'a', KeyZ: 'a', KeyX: 'b', Backspace: 'b', KeyC: 'x', KeyV: 'y', KeyP: 'start', Escape: 'back', KeyQ: 'l1', KeyE: 'r1', Digit1: 'l2', Digit3: 'r2' };
  var PADBTN = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'l1', 5: 'r1', 6: 'l2', 7: 'r2', 8: 'select', 9: 'start', 10: 'l3', 11: 'r3', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };   // (v0.12.0: the shoulder buttons and the stick clicks)

  // Two-player mode (v0.6.2): while a 2-player game is on, every source keeps a separate set of held buttons per player.
  // With one player (the default) everything - keys, pad, touch - belongs to player 1, exactly as before.
  var KEYS2 = { KeyW: [1, 'up'], KeyS: [1, 'down'], KeyA: [1, 'left'], KeyD: [1, 'right'], Space: [1, 'a'], KeyZ: [1, 'a'], KeyF: [1, 'a'],
    ArrowUp: [2, 'up'], ArrowDown: [2, 'down'], ArrowLeft: [2, 'left'], ArrowRight: [2, 'right'], Enter: [2, 'a'], NumpadEnter: [2, 'a'], Slash: [2, 'a'], Period: [2, 'a'] };
  var srcHeld = { keys: [null, {}, {}], pad: [null, {}, {}], touch: [null, {}, {}] }, held = [null, {}, {}], edge = [null, {}, {}], nPl = 1, stack = [], lastKind = 'touch', pads = {}, raf = 0;
  // the Android side (v0.12.0): its Java part can tell the page about controllers (the moment one is plugged in, before anything is pressed) and hand over
  // their buttons as plain on / off events. nat.seen counts what it has sent: once it speaks, the browser's Gamepad API is not read for buttons any more
  // (both at once would act twice). 'ctlSource' = 'auto' | 'web' | 'native' (Settings > Controller) can force either one.
  var nat = { seen: 0, order: [] };
  function source() { var m = SIC.cfg && SIC.cfg.get ? SIC.cfg.get('ctlSource') : 'auto'; return m === 'web' || m === 'native' ? m : 'auto'; }
  function useWeb() { var m = source(); return m === 'web' || (m === 'auto' && !nat.seen); }

  function setKind(k) { if (k !== lastKind) { lastKind = k; SIC.emit('input:kind', k); } }
  function dispatch(action, down, source, pl) {
    var top = stack[stack.length - 1];
    if (top && top.onAction) { try { top.onAction(action, down, source, pl || 1); } catch (e) { SIC.err(e, 'input ' + action); } }
  }
  function anyHeld(a) { return !!(held[1][a] || held[2][a]); }
  function put(source, action, down, pl) {                       // pl is already 1 or 2
    var m = srcHeld[source][pl], was = !!m[action];
    if (down === was) return;
    var prev = anyHeld(action);
    m[action] = down;
    held[pl][action] = !!(srcHeld.keys[pl][action] || srcHeld.pad[pl][action] || srcHeld.touch[pl][action]);
    if (down) { setKind(source); edge[pl][action] = true; dispatch(action, true, source, pl); }
    else if (prev && !anyHeld(action)) dispatch(action, false, source, pl);
  }
  function setHeld(source, action, down, pl) { put(source, action, down, nPl === 2 && pl === 2 ? 2 : 1); }
  function freeAll() { SRCS.forEach(function (s) { [1, 2].forEach(function (p) { ACTIONS.forEach(function (a) { put(s, a, false, p); }); }); }); }
  function releaseAll() { freeAll(); edge = [null, {}, {}]; }
  function releasePad() { [1, 2].forEach(function (p) { ACTIONS.forEach(function (a) { put('pad', a, false, p); }); }); }

  // ------------------------------------------------------------------ keyboard
  function typing(t) { return !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable); }
  function onKey(e, down) {
    if (!stack.length || e.ctrlKey || e.metaKey || e.altKey) return;
    var top = stack[stack.length - 1];
    if (top.keys === false || typing(e.target)) return;
    var a = KEYS[e.code], pl = 1, k2 = nPl === 2 ? KEYS2[e.code] : null;
    if (k2) { pl = k2[0]; a = k2[1]; }
    if (!a) return;
    e.preventDefault();
    if (e.repeat) return;
    setHeld('keys', a, down, pl);
  }
  window.addEventListener('keydown', function (e) { onKey(e, true); }, true);
  window.addEventListener('keyup', function (e) { onKey(e, false); }, true);
  window.addEventListener('blur', function () { freeAll(); });

  // ------------------------------------------------------------------ controllers
  function styleOf(id) {
    id = String(id || '').toLowerCase();
    if (/xbox|045e|microsoft|xinput/.test(id)) return 'xbox';
    if (/054c|dualsense|dualshock|playstation|ps[345]|sony|wireless controller/.test(id)) return 'ps';
    if (/057e|nintendo|pro controller|joy-?con/.test(id)) return 'nin';
    return 'xbox';
  }
  function addPad(g) {
    if (!g || pads[g.index]) return;
    pads[g.index] = { index: g.index, id: g.id, style: styleOf(g.id) };
    SIC.emit('input:pad', true, pads[g.index]);
  }
  function dropPad(i) { var p = pads[i]; delete pads[i]; SIC.emit('input:pad', false, p); }
  function getPads() { try { return navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return []; } }
  function pollPads() {
    var gps = getPads(), seen = {}, all = [null, {}, {}], now, i, j, g, b, k, n = 0;
    for (i = 0; i < gps.length; i++) {
      g = gps[i];
      if (!g || g.connected === false) continue;
      seen[g.index] = 1; addPad(g);
      now = all[nPl === 2 ? Math.min(2, ++n) : 1];                // two players: the first controller is player 1, the next one player 2
      for (j = 0; j < g.buttons.length; j++) { b = g.buttons[j]; k = PADBTN[j]; if (k && b && (b.pressed || b.value > 0.5)) now[k] = true; }
      if (g.axes && g.axes.length > 1) { if (g.axes[0] < -0.5) now.left = true; else if (g.axes[0] > 0.5) now.right = true; if (g.axes[1] < -0.5) now.up = true; else if (g.axes[1] > 0.5) now.down = true; }
    }
    for (k in pads) if (!seen[k] && !pads[k].native) dropPad(k);
    if (useWeb()) ACTIONS.forEach(function (a) { put('pad', a, !!all[1][a], 1); put('pad', a, !!all[2][a], 2); });
  }
  function loop() { raf = requestAnimationFrame(loop); pollPads(); }
  window.addEventListener('gamepadconnected', function (e) { addPad(e.gamepad); });
  window.addEventListener('gamepaddisconnected', function (e) { if (pads[e.gamepad.index]) dropPad(e.gamepad.index); });

  // ------------------------------------------------------------------ glyphs
  var XB = { a: '#5cc24a', b: '#e5483f', x: '#3f8fe6', y: '#f3c431' }, PSC = { a: '#7da7ff', b: '#ff6f6f', x: '#ff8fd0', y: '#5fe0a0' };
  var NIN = { a: 'B', b: 'A', x: 'Y', y: 'X' };                  // the bottom button of a Switch pad is called B
  function svg(w, hgt, inner, cls) { return '<svg class="sic-gl ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + hgt + '" width="' + w + '" height="' + hgt + '" aria-hidden="true">' + inner + '</svg>'; }
  function face(style, a) {
    var s;
    if (style === 'ps') {
      var c = PSC[a], st = ' stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"';
      s = a === 'a' ? '<path d="M6.5 6.5l7 7M13.5 6.5l-7 7"' + st + '/>' : a === 'b' ? '<circle cx="10" cy="10" r="4.2"' + st + '/>' : a === 'x' ? '<rect x="6" y="6" width="8" height="8" rx="1"' + st + '/>' : '<path d="M10 5.2L14.6 13.6H5.4Z"' + st + '/>';
      return svg(20, 20, '<circle cx="10" cy="10" r="9" fill="#1b2230" stroke="#3b4658"/>' + s, 'sic-gl-ps');
    }
    var fill = style === 'nin' ? '#d9dee8' : XB[a], txt = style === 'nin' ? NIN[a] : a.toUpperCase();
    return svg(20, 20, '<circle cx="10" cy="10" r="9" fill="' + fill + '"/><text x="10" y="14.2" text-anchor="middle" font-size="11" font-weight="900" font-family="Arial,Helvetica,sans-serif" fill="#0b0f17">' + txt + '</text>', 'sic-gl-' + style);
  }
  function dpad(dir) {
    var arms = { up: '<rect x="7.5" y="2" width="5" height="5.5" fill="#f1f5ff"/>', down: '<rect x="7.5" y="12.5" width="5" height="5.5" fill="#f1f5ff"/>', left: '<rect x="2" y="7.5" width="5.5" height="5" fill="#f1f5ff"/>', right: '<rect x="12.5" y="7.5" width="5.5" height="5" fill="#f1f5ff"/>' };
    var on = dir === 'lr' ? arms.left + arms.right : dir === 'ud' ? arms.up + arms.down : arms[dir] || '';
    return svg(20, 20, '<path d="M7.5 2h5v5.5H18v5h-5.5V18h-5v-5.5H2v-5h5.5z" fill="#2a3446" stroke="#4a566b" stroke-width=".8"/>' + on, 'sic-gl-dpad');
  }
  function menu(style, which) {
    var ln = ' stroke="#e8eefc" stroke-linecap="round" fill="none"', lines, sq;
    if (style === 'ps') {          // Options = three lines, Create = a small box, both on a pill
      lines = '<path d="M8 7.5h8M8 10h8M8 12.5h8" stroke-width="1.5"' + ln + '/>';
      sq = '<rect x="8.5" y="7.5" width="7" height="5" rx="1" stroke-width="1.5"' + ln + '/>';
      return svg(24, 20, '<rect x="1" y="4" width="22" height="12" rx="6" fill="#1b2230" stroke="#3b4658"/>' + (which === 'start' ? lines : sq), 'sic-gl-ps');
    }
    lines = '<path d="M6.5 7.5h7M6.5 10h7M6.5 12.5h7" stroke-width="1.5"' + ln + '/>';       // Menu = three lines, View = two boxes
    sq = '<rect x="5.5" y="6.5" width="6.5" height="5" rx=".8" stroke-width="1.3"' + ln + '/><rect x="8.5" y="9" width="6.5" height="5" rx=".8" stroke-width="1.3" stroke="#e8eefc" fill="#1b2230"/>';
    return svg(20, 20, '<circle cx="10" cy="10" r="9" fill="#1b2230" stroke="#3b4658"/>' + (which === 'start' ? lines : sq), 'sic-gl-' + style);
  }
  // shoulder buttons and stick clicks (v0.12.0): a small rounded pill with the name this kind of controller gives it
  var SHL = { xbox: { l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', l3: 'LS', r3: 'RS' }, ps: { l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', l3: 'L3', r3: 'R3' }, nin: { l1: 'L', r1: 'R', l2: 'ZL', r2: 'ZR', l3: 'LS', r3: 'RS' } };
  function shoulder(style, a) {
    var t = (SHL[style] || SHL.xbox)[a] || a.toUpperCase(), w = t.length > 2 ? 30 : 26;
    return svg(w, 18, '<rect x="1" y="2" width="' + (w - 2) + '" height="14" rx="6" fill="#1b2230" stroke="#3b4658"/><text x="' + (w / 2) + '" y="12.4" text-anchor="middle" font-size="9.5" font-weight="900" font-family="Arial,Helvetica,sans-serif" fill="#e8eefc">' + t + '</text>', 'sic-gl-' + style);
  }
  var KEYNAME = { up: '↑', down: '↓', left: '←', right: '→', lr: '← →', ud: '↑ ↓', dpad: '← ↑ ↓ →', a: 'Space', b: 'X', x: 'C', y: 'V', start: 'P', select: 'Tab', back: 'Esc', l1: 'Q', r1: 'E', l2: '1', r2: '3', l3: '', r3: '' };
  var PADNAME = { xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', start: 'Menu', select: 'View', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', l3: 'Left stick', r3: 'Right stick' }, ps: { a: 'Cross', b: 'Circle', x: 'Square', y: 'Triangle', start: 'Options', select: 'Create', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', l3: 'L3', r3: 'R3' }, nin: { a: 'B', b: 'A', x: 'Y', y: 'X', start: '+', select: '−', l1: 'L', r1: 'R', l2: 'ZL', r2: 'ZR', l3: 'Left stick', r3: 'Right stick' } };

  // a short plain-text name of a button, for places that cannot draw the pictures (the floating panel): the face buttons as printed on this kind of controller
  var FACE = { xbox: { a: 'A', b: 'B', x: 'X', y: 'Y' }, ps: { a: '\u2715', b: '\u25CB', x: '\u25A1', y: '\u25B3' }, nin: { a: 'B', b: 'A', x: 'Y', y: 'X' } };
  function short(action, style) {
    style = style || padStyle() || 'xbox';
    var t = (FACE[style] || FACE.xbox)[action] || (PADNAME[style] || PADNAME.xbox)[action] || (SHL[style] || SHL.xbox)[action];
    return t || ({ up: '\u25B2', down: '\u25BC', left: '\u25C0', right: '\u25B6', lr: '\u25C0\u25B6', ud: '\u25B2\u25BC', dpad: 'D-pad' }[action]) || String(action).toUpperCase();
  }
  function padStyle() { var k; for (k in pads) return pads[k].style; return ''; }
  function kindFor(kind) { return kind || lastKind; }
  // the picture of an action for the device in use: a controller button, a key cap, or (touch) a plain round label
  function glyph(action, kind) {
    kind = kindFor(kind);
    var st = padStyle() || 'xbox';
    if (kind === 'pad') {
      if (action === 'a' || action === 'b' || action === 'x' || action === 'y') return face(st, action);
      if (action === 'up' || action === 'down' || action === 'left' || action === 'right' || action === 'lr' || action === 'ud' || action === 'dpad') return dpad(action);
      if (action === 'start' || action === 'select') return menu(st, action);
      if (action === 'back') return face(st, 'b');
      if (/^[lr][123]$/.test(action)) return shoulder(st, action);
    }
    var t = KEYNAME[action] || String(action).toUpperCase();
    return '<kbd class="sic-key' + (kind === 'touch' ? ' sic-key-touch' : '') + '">' + h(kind === 'touch' && /^[abxy]$/.test(action) ? action.toUpperCase() : t) + '</kbd>';
  }
  function name(action, kind) {
    kind = kindFor(kind);
    if (kind === 'pad') { var n = (PADNAME[padStyle() || 'xbox'] || {})[action]; if (n) return n + ' button'; if (action === 'back') return 'B button'; return action; }
    return KEYNAME[action] || action;
  }
  // [['a','Flap'],['start','Pause']] -> a row of "picture + word"; empty on touch (the on-screen buttons are the legend)
  function legend(items, kind) {
    kind = kindFor(kind);
    if (kind === 'touch') return '';
    return items.map(function (it) { return '<span class="sic-lg">' + glyph(it[0], kind) + '<em>' + h(it[1]) + '</em></span>'; }).join('');
  }

  // ------------------------------------------------------------------ the stack
  SIC.input = {
    ACTIONS: ACTIONS,
    push: function (ctx) { if (stack.indexOf(ctx) < 0) stack.push(ctx); if (!raf) raf = requestAnimationFrame(loop); },
    pushBase: function (ctx) { if (stack.indexOf(ctx) < 0) stack.unshift(ctx); if (!raf) raf = requestAnimationFrame(loop); },    // (v0.12.0) under everything else: the app-wide controller handling must never take a game's buttons
    pop: function (ctx) {
      var i = stack.indexOf(ctx); if (i >= 0) stack.splice(i, 1);
      if (!stack.length) { if (raf) { cancelAnimationFrame(raf); raf = 0; } releaseAll(); }
    },
    top: function () { return stack[stack.length - 1] || null; },
    depth: function () { return stack.length; },
    held: function (a) { return anyHeld(a); },
    // what happened since the last call: which actions are down now and which went down in between (cleared by this call).
    // frame(2) is player 2's buttons while a two-player game is on; with one player everything is player 1's.
    frame: function (pl) { pl = pl === 2 && nPl === 2 ? 2 : 1; var f = { held: {}, pressed: {} }; ACTIONS.forEach(function (a) { f.held[a] = !!held[pl][a]; f.pressed[a] = !!edge[pl][a]; }); edge[pl] = {}; return f; },
    clearEdges: function () { edge = [null, {}, {}]; },
    press: function (a, down, source, pl) { setHeld(source || 'touch', a, !!down, pl); },
    // 1 or 2 players (2: WASD + Space / F is player 1, the arrow keys + Enter / Slash player 2, the first controller player 1 and the second player 2,
    // and the touch buttons of each player). Called with no argument it just says how many.
    players: function (n) { if (n === undefined) return nPl; n = n === 2 ? 2 : 1; if (n !== nPl) { releaseAll(); nPl = n; } return nPl; },
    kind: function () { return lastKind; },
    setKind: setKind,
    padConnected: function () { return !!padStyle(); },
    // the Android side (v0.12.0). device(dev, name, on): a controller came or went. press(dev, action, down): one of its buttons (digital: sticks and triggers arrive as left / l2 ...).
    native: {
      device: function (dev, name, on) {
        var k = 'n' + dev;
        if (on && !pads[k]) { pads[k] = { index: k, id: String(name || ''), style: styleOf(name), native: true }; SIC.emit('input:pad', true, pads[k]); }
        else if (on && name && !pads[k].id) { pads[k].id = String(name); pads[k].style = styleOf(name); SIC.emit('input:pad', true, pads[k]); }       // (heard from through a button before its name was known)
        else if (!on && pads[k]) { dropPad(k); var i = nat.order.indexOf(dev); if (i >= 0) nat.order.splice(i, 1); if (!Object.keys(pads).some(function (q) { return pads[q].native; })) { nat.seen = 0; } }
      },
      press: function (dev, action, down) {
        if (ACTIONS.indexOf(action) < 0 || source() === 'web') return;
        var first = !nat.seen, i = nat.order.indexOf(dev);
        if (i < 0) { nat.order.push(dev); i = nat.order.length - 1; }
        nat.seen++;
        if (first) { releasePad(); }                                  // (what the browser was holding is let go: the Android side is in charge now)
        if (!pads['n' + dev]) { pads['n' + dev] = { index: 'n' + dev, id: '', style: 'xbox', native: true }; SIC.emit('input:pad', true, pads['n' + dev]); }
        if (!raf && stack.length) raf = requestAnimationFrame(loop);
        setHeld('pad', action, !!down, nPl === 2 && i > 0 ? 2 : 1);
      },
      seen: function () { return nat.seen; },
      ids: function () { return Object.keys(pads).filter(function (k) { return pads[k].native; }).map(function (k) { return parseInt(k.slice(1), 10); }); }
    },
    padStyle: padStyle,
    pads: function () { return Object.keys(pads).map(function (k) { return pads[k]; }); },
    styleOf: styleOf,
    glyph: glyph, name: name, legend: legend, face: face, dpad: dpad, short: short,
    poll: pollPads
  };
})();
