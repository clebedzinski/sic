/* ============================================================================================
   SIC handheld games, part 1 (v0.15.0): the shared kit and the first two engines.
   Original little games in the spirit of a pocket LCD handheld: a few stations, one or two buttons, three lives, a speed that creeps up. Every name, character and picture here is
   made up for SIC (gym gear, a spotter robot, gophers in hard hats...). Nothing comes from another company's games.
   Each game is  make(env) -> { update(inp), draw(ctx), over, score, lives, level }  on the same 160 x 224 screen as the older cartridges (see sic-games.js), and takes every random
   number from env.rnd (so two phones playing the same seed stay in step) and every picture from plain drawing calls.
   SIC.games.hh = the kit (R, txt, disc, ICON, backdrop, Fx, make, dice) that parts 2 and 3 use too.
     CATCH engine: items run down chutes or fall to stations; you slide the carrier under them.        WALK engine: cross a row of stations while things fall or pop up.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.games) return;
  var W = 160, H = 224;

  // ------------------------------------------------------------------ the kit
  function R(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
  function disc(c, col, x, y, r) { var dy, w; if (c.__hd === true) { c.ball(col, x, y, r); return; } c.fillStyle = col; for (dy = -r; dy <= r; dy++) { w = Math.round(Math.sqrt(r * r - dy * dy)); c.fillRect(Math.round(x) - w, Math.round(y) + dy, 2 * w + 1, 1); } }
  function txt(c, s, x, y, col, size, align) {
    c.font = 'bold ' + (size || 10) + 'px ui-monospace, Menlo, Consolas, monospace'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(0,0,0,.65)'; c.fillText(s, x + 1, y + 1); c.fillStyle = col || '#fff'; c.fillText(s, x, y);
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dice(env) {
    var f = env && typeof env.rnd === 'function' ? env.rnd : Math.random;
    function rnd(a, b) { return a + f() * (b - a); }
    return { rnd: rnd, ri: function (a, b) { return Math.floor(rnd(a, b + 1)); } };
  }
  var CACHE = {};
  function cached(key, w, h, draw) {                                   // a small picture drawn once
    if (!CACHE[key]) { var cv = document.createElement('canvas'), c; cv.width = w; cv.height = h; c = cv.getContext('2d'); draw(c, w, h); CACHE[key] = cv; cv.__sicSpr = 1; }
    return CACHE[key];
  }
  // a throwaway random generator for looks only (particles, twinkles); it never touches the game's own numbers
  function vrand(seed) { var a = seed >>> 0; return function () { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

  // pictures, centred on x, y (about 10 px across)
  var ICON = {
    dumbbell: function (c, x, y) { R(c, '#2b2f3f', x - 7, y - 4, 4, 8); R(c, '#2b2f3f', x + 3, y - 4, 4, 8); R(c, '#cfd8e8', x - 6, y - 3, 2, 6); R(c, '#cfd8e8', x + 4, y - 3, 2, 6); R(c, '#9db0cf', x - 3, y - 1, 6, 2); },
    plate: function (c, x, y) { disc(c, '#2b2f3f', x, y, 6); disc(c, '#ff6b4a', x, y, 5); disc(c, '#ffb066', x, y, 3); disc(c, '#2b2f3f', x, y, 1); },
    shaker: function (c, x, y) { R(c, '#2b2f3f', x - 4, y - 7, 8, 14); R(c, '#e8edf7', x - 3, y - 4, 6, 10); R(c, '#4aa3ff', x - 3, y - 1, 6, 5); R(c, '#2b2f3f', x - 4, y - 8, 8, 3); R(c, '#ffd24d', x - 2, y - 7, 4, 1); },
    scoop: function (c, x, y) { disc(c, '#2b2f3f', x, y, 5); disc(c, '#e8d9a8', x, y, 4); R(c, '#c9a45b', x - 2, y - 1, 4, 2); },
    donut: function (c, x, y) { disc(c, '#2b2f3f', x, y, 6); disc(c, '#e9a44f', x, y, 5); disc(c, '#ff7ab6', x, y - 1, 4); disc(c, '#2b2f3f', x, y, 1); R(c, '#ffd24d', x - 3, y - 3, 1, 1); R(c, '#52e0e0', x + 2, y - 2, 1, 1); },
    egg: function (c, x, y) { disc(c, '#2b2f3f', x, y, 5); disc(c, '#fff6da', x, y, 4); R(c, '#2b2f3f', x - 1, y - 6, 2, 1); R(c, '#ffe9a8', x - 2, y - 2, 1, 2); },
    bomb: function (c, x, y) { disc(c, '#14161f', x, y + 1, 5); R(c, '#9db0cf', x - 3, y - 2, 1, 2); R(c, '#cfd8e8', x + 1, y - 7, 1, 3); R(c, '#ff9d45', x + 1, y - 8, 2, 1); },
    heart: function (c, x, y) { disc(c, '#ff6b8a', x - 2, y - 1, 2); disc(c, '#ff6b8a', x + 2, y - 1, 2); R(c, '#ff6b8a', x - 4, y, 9, 2); R(c, '#ff6b8a', x - 3, y + 2, 7, 1); R(c, '#ff6b8a', x - 1, y + 3, 3, 1); },
    star: function (c, x, y) { R(c, '#ffd24d', x - 1, y - 5, 3, 11); R(c, '#ffd24d', x - 5, y - 1, 11, 3); R(c, '#fff3b0', x - 2, y - 2, 5, 5); },
    kettle: function (c, x, y) { disc(c, '#2b2f3f', x, y + 2, 6); disc(c, '#7a8499', x, y + 2, 5); R(c, '#2b2f3f', x - 4, y - 6, 8, 3); R(c, '#7a8499', x - 3, y - 6, 1, 3); R(c, '#7a8499', x + 2, y - 6, 1, 3); R(c, '#cfd8e8', x - 2, y, 2, 2); },
    ball: function (c, x, y) { disc(c, '#2b2f3f', x, y, 5); disc(c, '#ff9d45', x, y, 4); R(c, '#2b2f3f', x - 4, y, 9, 1); R(c, '#2b2f3f', x, y - 4, 1, 9); },
    drop: function (c, x, y) { disc(c, '#2b2f3f', x, y + 2, 4); R(c, '#2b2f3f', x - 1, y - 5, 3, 4); disc(c, '#52c8ff', x, y + 2, 3); R(c, '#52c8ff', x, y - 4, 1, 3); R(c, '#e8f7ff', x - 1, y, 1, 2); },
    crate: function (c, x, y) { R(c, '#2b2f3f', x - 6, y - 6, 12, 12); R(c, '#c99a5b', x - 5, y - 5, 10, 10); R(c, '#8a5a2b', x - 5, y - 1, 10, 2); R(c, '#8a5a2b', x - 1, y - 5, 2, 10); },
    coin: function (c, x, y) { disc(c, '#2b2f3f', x, y, 5); disc(c, '#ffd24d', x, y, 4); R(c, '#fff3b0', x - 1, y - 2, 2, 4); },
    chute: function (c, x, y) { R(c, '#2b2f3f', x - 1, y - 8, 3, 6); R(c, '#e8edf7', x - 7, y - 6, 15, 2); R(c, '#cfd8e8', x - 6, y - 4, 13, 2); R(c, '#cfd8e8', x - 5, y - 2, 11, 1); ICON.dumbbell(c, x, y + 4); },
    gopher: function (c, x, y) { disc(c, '#2b2f3f', x, y, 7); disc(c, '#a87b4f', x, y, 6); R(c, '#ffd24d', x - 5, y - 7, 10, 3); R(c, '#2b2f3f', x - 3, y - 2, 2, 2); R(c, '#2b2f3f', x + 1, y - 2, 2, 2); R(c, '#f4e3c8', x - 2, y + 1, 4, 3); R(c, '#2b2f3f', x - 1, y + 1, 2, 1); },
    cat: function (c, x, y) { disc(c, '#2b2f3f', x, y + 1, 7); disc(c, '#cfd8e8', x, y + 1, 6); R(c, '#2b2f3f', x - 6, y - 6, 3, 3); R(c, '#2b2f3f', x + 4, y - 6, 3, 3); R(c, '#cfd8e8', x - 5, y - 5, 2, 2); R(c, '#cfd8e8', x + 4, y - 5, 2, 2); R(c, '#2b2f3f', x - 3, y - 1, 2, 2); R(c, '#2b2f3f', x + 2, y - 1, 2, 2); R(c, '#ff7ab6', x - 1, y + 2, 2, 1); },
    roach: function (c, x, y) { disc(c, '#2b2f3f', x, y + 1, 6); disc(c, '#7a4a22', x, y + 1, 5); R(c, '#2b2f3f', x - 7, y - 3, 3, 1); R(c, '#2b2f3f', x + 5, y - 3, 3, 1); R(c, '#2b2f3f', x - 7, y + 4, 3, 1); R(c, '#2b2f3f', x + 5, y + 4, 3, 1); R(c, '#e8edf7', x - 3, y - 2, 2, 2); R(c, '#e8edf7', x + 2, y - 2, 2, 2); R(c, '#9a6a3a', x, y, 1, 5); },
    bird: function (c, x, y) { disc(c, '#2b2f3f', x, y + 1, 6); disc(c, '#7aa7d6', x, y + 1, 5); R(c, '#2b2f3f', x - 3, y - 1, 2, 2); R(c, '#ffd24d', x - 8, y, 3, 2); R(c, '#4a74a0', x + 1, y + 1, 5, 3); R(c, '#cfd8e8', x - 1, y + 3, 4, 2); },
    mitt: function (c, x, y) { R(c, '#2b2f3f', x - 7, y - 5, 14, 11); R(c, '#e5483f', x - 6, y - 4, 12, 9); R(c, '#ff8a7a', x - 5, y - 3, 10, 2); R(c, '#2b2f3f', x - 6, y + 2, 12, 1); },
    robot: function (c, x, y) { R(c, '#2b2f3f', x - 6, y - 6, 12, 11); R(c, '#8d9bb5', x - 5, y - 5, 10, 9); R(c, '#14161f', x - 4, y - 3, 8, 4); R(c, '#ff5b4a', x - 3, y - 2, 2, 2); R(c, '#ff5b4a', x + 1, y - 2, 2, 2); R(c, '#2b2f3f', x - 1, y - 9, 2, 3); R(c, '#ffd24d', x - 1, y - 10, 2, 1); R(c, '#2b2f3f', x - 4, y + 5, 3, 2); R(c, '#2b2f3f', x + 1, y + 5, 3, 2); },
    boat: function (c, x, y) { R(c, '#2b2f3f', x - 11, y - 3, 22, 7); R(c, '#e5483f', x - 10, y - 2, 20, 4); R(c, '#e8edf7', x - 10, y, 20, 2); R(c, '#2b2f3f', x - 8, y + 4, 16, 2); R(c, '#9db0cf', x - 7, y + 4, 14, 1); },
    tray: function (c, x, y) { R(c, '#2b2f3f', x - 11, y - 2, 22, 5); R(c, '#cfd8e8', x - 10, y - 1, 20, 3); R(c, '#7a8499', x - 10, y + 1, 20, 1); R(c, '#2b2f3f', x - 3, y + 3, 6, 3); },
    basket: function (c, x, y) { R(c, '#2b2f3f', x - 9, y - 5, 18, 11); R(c, '#c99a5b', x - 8, y - 4, 16, 9); R(c, '#8a5a2b', x - 8, y - 1, 16, 1); R(c, '#8a5a2b', x - 8, y + 2, 16, 1); R(c, '#8a5a2b', x - 3, y - 4, 1, 9); R(c, '#8a5a2b', x + 3, y - 4, 1, 9); },
    barrel: function (c, x, y) { R(c, '#2b2f3f', x - 7, y - 8, 14, 17); R(c, '#4a74a0', x - 6, y - 7, 12, 15); R(c, '#6f9cc9', x - 5, y - 6, 3, 13); R(c, '#2b2f3f', x - 6, y - 3, 12, 1); R(c, '#2b2f3f', x - 6, y + 3, 12, 1); },
    bucket: function (c, x, y, fill) { R(c, '#2b2f3f', x - 7, y - 6, 14, 12); R(c, '#8d9bb5', x - 6, y - 5, 12, 10); if (fill > 0) R(c, '#52c8ff', x - 5, y + 4 - fill * 2, 10, fill * 2); R(c, '#2b2f3f', x - 8, y - 7, 16, 2); },
    hero: function (c, x, y, f) {                                                          // 0.21.1 makeover: a little robot athlete (visor, headband, tank top, swinging arms; f = frame)
      var a = f ? 1 : 0, b = f ? 0 : 1, O = '#141826', M = '#e9eef7', S = '#b7c0d4';
      R(c, '#9aa3b8', x, y - 15, 1, 3); R(c, '#ff5a5a', x, y - 16, 1, 1);                       // antenna
      R(c, O, x - 5, y - 13, 11, 10); R(c, M, x - 4, y - 12, 9, 8); R(c, S, x - 4, y - 5, 9, 1);  // helmet, shaded underneath
      R(c, '#ffd24d', x - 4, y - 12, 9, 1); R(c, '#ff9d2e', x - 4, y - 11, 1, 1);               // headband
      R(c, '#0b1020', x - 3, y - 10, 7, 4); R(c, '#2a3a5c', x - 3, y - 10, 2, 1);                // visor with a glint
      R(c, '#52e0e0', x - 2, y - 9 + a, 2, 1); R(c, '#52e0e0', x + 1, y - 9 + a, 2, 1);          // eyes (they bob with the step)
      R(c, O, x - 1, y - 3, 3, 1);                                                             // neck
      R(c, O, x - 5, y - 2, 11, 7); R(c, '#e5483f', x - 4, y - 2, 9, 5); R(c, '#b8302a', x - 4, y + 2, 9, 1);   // tank top
      R(c, '#ffd24d', x - 1, y - 1, 3, 2);                                                     // chest light
      R(c, O, x - 7, y - 2 + a, 3, 6); R(c, M, x - 6, y - 2 + a, 1, 4); R(c, S, x - 6, y + 2 + a, 1, 1);   // left arm, swinging
      R(c, O, x + 5, y - 2 + b, 3, 6); R(c, M, x + 6, y - 2 + b, 1, 4); R(c, S, x + 6, y + 2 + b, 1, 1);   // right arm
      R(c, '#2b4fd8', x - 4, y + 3, 9, 2); R(c, '#1c36a0', x, y + 3, 1, 2);                      // shorts
      R(c, O, x - 4, y + 5, 3, 2 + a); R(c, M, x - 3, y + 5, 1, 1 + a);                            // legs
      R(c, O, x + 2, y + 5, 3, 2 + b); R(c, M, x + 3, y + 5, 1, 1 + b);
      R(c, '#ffd24d', x - 5, y + 7 + a, 4, 1); R(c, '#ffd24d', x + 2, y + 7 + b, 4, 1);         // shoes
    }
  };

  // a backdrop: gradient, far shapes that drift slowly, a floor. th = { a, b, floor, floorTop, far, y } (colours; y = where the floor starts)
  function backdrop(c, th, t) {
    var g = cached('bg:' + th.a + th.b + (th.y || 0), W, H, function (cc) { var gr = cc.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, th.a); gr.addColorStop(1, th.b); cc.fillStyle = gr; cc.fillRect(0, 0, W, H); });
    c.drawImage(g, 0, 0);
    var i, x, v = vrand(7);
    for (i = 0; i < 9; i++) { x = (v() * 220 + t * (0.1 + v() * 0.25)) % 200 - 20; R(c, th.far || 'rgba(255,255,255,.08)', x, 18 + v() * 90, 14 + v() * 24, 3 + v() * 4); }
    if (th.floor) { R(c, th.floor, 0, th.y || 200, W, H - (th.y || 200)); R(c, th.floorTop || 'rgba(255,255,255,.15)', 0, th.y || 200, W, 2); }
  }
  function Fx() {                                                      // little bursts of squares: looks only
    var ps = [], v = vrand(3);
    return {
      burst: function (x, y, col, n) { var i; for (i = 0; i < (n || 6); i++) ps.push({ x: x, y: y, vx: (v() - 0.5) * 3.2, vy: -v() * 2.6 - 0.4, t: 20 + v() * 12, col: col || '#ffd24d' }); if (ps.length > 90) ps.splice(0, ps.length - 90); },
      tick: function () { var i, p; for (i = ps.length - 1; i >= 0; i--) { p = ps[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; if (--p.t <= 0) ps.splice(i, 1); } },
      draw: function (c) { var i, p; for (i = 0; i < ps.length; i++) { p = ps[i]; c.globalAlpha = Math.min(1, p.t / 12); R(c, p.col, p.x, p.y, 2, 2); } c.globalAlpha = 1; }
    };
  }

  // 0.19.0: which button goes straight to which spot. A row left to right uses the buttons where they sit on a controller (X left, A middle, B right, the shoulders
  // for the far ends); four corners use the four shoulders; a 3 x 3 grid uses the shoulders for the corners, the D-pad for the edges and A for the middle.
  // A spot can also just be touched on the screen (sic-retro.js asks .spots() where they are).
  var ROWB = { 1: ['a'], 2: ['x', 'b'], 3: ['x', 'a', 'b'], 4: ['l1', 'x', 'b', 'r1'], 5: ['l1', 'x', 'a', 'b', 'r1'] };
  var GRIDB = { '3x3': ['l1', 'up', 'r1', 'left', 'a', 'right', 'l2', 'down', 'r2'], '3x2': ['l1', 'up', 'r1', 'l2', 'down', 'r2'], '2x2': ['l1', 'r1', 'l2', 'r2'] };
  function buttonsFor(lay, n) {
    if (lay === 'row') return ROWB[n] || [];
    if (lay === 'quad') return ['l1', 'r1', 'l2', 'r2'];
    if (lay === 'grid') return GRIDB[n === 9 ? '3x3' : n === 6 ? '3x2' : n === 4 ? '2x2' : ''] || [];
    return [];                                                         // 'walk', 'own' (each spot names its button), touch only
  }
  // 0.19.0: one cartridge, several stages: the same kind of game in new clothes every couple of levels (score, lives and speed carry on).
  // stages = [{ name, spec: function () { return <spec> } }]; per = levels per stage
  function medley(stages, per) {
    var st = null, cur = 0; per = per || 2;
    function now() { return st[cur]; }
    return {
      lives: undefined,
      init: function (G) { st = stages.map(function (x) { return x.spec(); }); cur = 0; st[0].init(G); G.S.stage = 0; G.S.stages = stages.length; },
      revive: function (G) { if (now().revive) now().revive(G); },
      step: function (G, inp) {
        var want = Math.floor((G.S.level - 1) / per) % st.length;
        if (want !== cur) { cur = want; G.S.stage = cur; now().init(G); G.say('STAGE ' + (cur + 1) + ' · ' + stages[cur].name.toUpperCase(), 110); G.env.sfx('level'); return; }
        now().step(G, inp);
      },
      draw: function (c, G) { now().draw(c, G); },
      spots: function (G) { return now().spots ? now().spots(G) : []; },
      layout: function (G) { return now().layout ? now().layout(G) : 'row'; },
      go: function (G, i, inp) { if (now().go) now().go(G, i, inp); },
      stageName: function () { return stages[cur].name; }
    };
  }

  // The standard cartridge: lives, levels, READY, a short freeze after a mistake, shake, a banner. spec = { init(G), step(G, inp), draw(c, G), revive(G), lives }
  function make(env, spec) {
    var dc = dice(env);
    var S = { score: 0, lives: spec.lives === undefined ? 3 : spec.lives, level: 1, over: false, t: 0, ready: 60, dying: 0, shake: 0, msg: '', msgT: 0, done: false };
    var G = { S: S, env: env, rnd: dc.rnd, ri: dc.ri, fx: Fx(),
      hurt: function (x, y) { env.sfx('hit'); G.fx.burst(x == null ? W / 2 : x, y == null ? H / 2 : y, '#ff6b6b', 10); S.shake = 10; if (S.lives === null) { S.dying = 46; S.done = true; return; } S.lives--; S.dying = 46; if (S.lives <= 0) { S.done = true; env.sfx('lose'); } },
      add: function (n, x, y, col) { S.score += n; env.sfx('coin'); if (x != null) G.fx.burst(x, y, col || '#ffd24d', 6); },
      level: function () { S.level++; env.sfx('level'); S.msg = 'LEVEL ' + S.level; S.msgT = 70; },
      say: function (m, n) { S.msg = m; S.msgT = n || 50; }
    };
    spec.init(G);
    function spots() {                                                    // 0.19.0: every spot a game has, with the button that goes straight to it
      if (!spec.spots) return null;
      var sp = spec.spots(G), lay = spec.layout ? spec.layout(G) : 'row', bt = buttonsFor(lay, sp.length);
      return sp.map(function (p, i) { return { x: p.x, y: p.y, btn: p.btn || bt[i] || null, i: i, lay: lay }; });
    }
    function direct(inp) {                                                // a spot's own button (or a touch on it) goes there at once, instead of stepping over one by one
      var sp = spots(); if (!sp || !sp.length) { S.goTo = null; return inp; }
      var own = sp[0].lay === 'own', out = { held: {}, pressed: {} }, k, i, b, hit = -1;
      for (k in inp.held) out.held[k] = inp.held[k]; for (k in inp.pressed) out.pressed[k] = inp.pressed[k];
      if (!own && spec.go) for (i = 0; i < sp.length; i++) { b = sp[i].btn; if (!b) continue; if (inp.pressed[b] && hit < 0) hit = i; out.pressed[b] = false; out.held[b] = false; }
      if (S.goTo != null && hit < 0) hit = S.goTo;
      S.goTo = null;
      if (hit >= 0 && spec.go) spec.go(G, hit, out);
      return out;
    }
    return {
      get over() { return S.over; }, get score() { return S.score; }, get lives() { return S.lives; }, get level() { return S.level; }, state: function () { return S; },
      spots: spots, goTo: function (i) { S.goTo = i; }, aim: spec.aim ? function (x, y) { spec.aim(G, x, y); } : undefined,
      update: function (inp) {
        S.t++; G.fx.tick(); if (S.shake > 0) S.shake--; if (S.msgT > 0) S.msgT--;
        if (S.dying > 0) { S.dying--; if (S.dying === 0) { if (S.done) S.over = true; else if (spec.revive) spec.revive(G); } return; }
        if (S.over) return;
        if (S.ready > 0) { S.ready--; S.goTo = null; return; }
        spec.step(G, direct(inp));
      },
      draw: function (c) {
        c.save(); if (S.shake > 0) c.translate((S.t & 1 ? 1 : -1) * Math.min(3, S.shake / 3), 0);
        spec.draw(c, G); G.fx.draw(c); c.restore();
        if (S.dying > 0 && (S.dying >> 2) & 1) R(c, 'rgba(255,90,90,.28)', 0, 0, W, H);
        if (S.ready > 0) txt(c, 'READY', W / 2, 60, '#ffffff', 12);
        else if (S.msgT > 0) txt(c, S.msg, W / 2, 60, '#ffe08a', 11);
      }
    };
  }
  function add(g) { g.make = g.make; SIC.games.add(g); }
  // 0.19.0: the handheld games are defined here first and then packed: the same kind of game in different clothes is ONE cartridge with stages
  // (Corey: "a TON of basically duplicates"). def() keeps a definition; pack() puts a cartridge on the shelf made of one or more of them.
  var DEFS = {};
  function def(id, title, color, blurb, how, legend, spec, icon, tap) { DEFS[id] = { id: id, title: title, color: color, blurb: blurb, how: how, legend: legend, spec: spec, icon: icon, tap: tap || null }; }
  function pack(id, title, blurb, how, legend, list, per) {
    var first = DEFS[list[0][0]], stages = list.map(function (x) { return { name: x[1], spec: DEFS[x[0]].spec }; });
    add({ id: id, title: title, color: first.color, blurb: blurb, how: how, legend: legend, group: 'handheld', tap: first.tap, icon: first.icon, stages: list.map(function (x) { return x[1]; }),
      make: function (env) { if (stages.length === 1) return make(env, first.spec()); var m = medley(stages, per); m.lives = first.spec().lives; return make(env, m); } });
  }
  function cart(c, w, h, bgA, bgB, fn) { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bgA); g.addColorStop(1, bgB); c.fillStyle = g; c.fillRect(0, 0, w, h); fn(c, w, h); }
  SIC.games.hh = { R: R, disc: disc, txt: txt, clamp: clamp, dice: dice, ICON: ICON, backdrop: backdrop, Fx: Fx, make: make, add: add, cart: cart, cached: cached, vrand: vrand, W: W, H: H, kinds: {}, medley: medley, buttonsFor: buttonsFor, def: def, pack: pack, defs: DEFS };

  // ------------------------------------------------------------------ CATCH: items run to a station, you slide the carrier under them
  // cfg: { layout:'row'|'quad', n (row stations), theme, floorY, item(c,x,y,t), bad(c,x,y,t), carrier(c,x,y,t), slant (a chute: items start this many px to the side), badRate, frames, gap }
  function catchSpec(cfg) {
    var n = cfg.layout === 'quad' ? 4 : cfg.n;
    function pos(i) {
      var col, row, x;
      if (cfg.layout === 'quad') { col = i & 1; row = i >> 1; return { x: col ? 128 : 32, y: row ? 196 : 138, x0: col ? 158 : 2, y0: row ? 150 : 92 }; }
      x = 20 + i * ((W - 40) / (n - 1)); return { x: x, y: cfg.floorY || 190, x0: x + (cfg.slant || 0), y0: 34 };
    }
    return {
      init: function (G) { var S = G.S; S.n4 = cfg.layout === 'quad'; S.pc = cfg.layout === 'quad' ? 0 : Math.floor(n / 2); S.items = []; S.next = 50; S.caught = 0; S.spawned = 0; },
      revive: function (G) { G.S.items = []; G.S.next = 40; },
      spots: function () { var o = [], i, p; for (i = 0; i < n; i++) { p = pos(i); o.push({ x: p.x, y: p.y }); } return o; },     // 0.19.0: touch a spot, or press its own button
      layout: function () { return cfg.layout === 'quad' ? 'quad' : 'row'; },
      go: function (G, i) { G.S.pc = i; },
      step: function (G, inp) {
        var S = G.S, i, it, p, frames, gap, slot;
        if (cfg.layout === 'quad') { var col = S.pc & 1, row = S.pc >> 1; if (inp.pressed.left) col = 0; if (inp.pressed.right) col = 1; if (inp.pressed.up) row = 0; if (inp.pressed.down) row = 1; S.pc = row * 2 + col; }
        else { if (inp.pressed.left) S.pc = Math.max(0, S.pc - 1); if (inp.pressed.right) S.pc = Math.min(n - 1, S.pc + 1); }
        frames = Math.max(cfg.min || 34, (cfg.frames || 100) - S.level * 8); gap = Math.max(16, (cfg.gap || 58) - S.level * 5);
        S.next--;
        if (S.next <= 0) {
          slot = G.ri(0, n - 1);
          var busy = false; for (i = 0; i < S.items.length; i++) if (S.items[i].s === slot && S.items[i].p < 0.4) busy = true;
          if (!busy) { S.items.push({ s: slot, p: 0, bad: G.rnd(0, 1) < (cfg.badRate == null ? 0.18 : cfg.badRate), gold: G.rnd(0, 1) < 0.08 }); S.spawned++; }
          S.next = gap + G.ri(0, 12);
        }
        for (i = S.items.length - 1; i >= 0; i--) {
          it = S.items[i]; it.p += 1 / frames;
          if (it.p >= 1) {
            p = pos(it.s); S.items.splice(i, 1);
            if (it.s === S.pc) {
              if (it.bad) { G.hurt(p.x, p.y); return; }
              G.add(it.gold ? 30 : 10, p.x, p.y - 6, it.gold ? '#ffd24d' : '#9dffc4'); S.caught++;
              if (S.caught % 10 === 0) G.level();
            } else if (!it.bad) { G.hurt(p.x, p.y); return; }
          }
        }
      },
      draw: function (c, G) {
        var S = G.S, i, it, p, q, x, y, f = S.t >> 3 & 1;
        backdrop(c, cfg.theme, S.t);
        if (cfg.scenery) cfg.scenery(c, S.t);
        for (i = 0; i < n; i++) {
          p = pos(i);
          if (cfg.layout === 'quad' || cfg.slant) { c.strokeStyle = cfg.rail || 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x0, p.y0); c.lineTo(p.x, p.y - 8); c.stroke(); }
          else R(c, cfg.rail || 'rgba(255,255,255,.10)', p.x - 1, 40, 2, (p.y - 40));
          R(c, i === S.pc ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.07)', p.x - 14, p.y + 7, 28, 3);
        }
        for (i = 0; i < S.items.length; i++) {
          it = S.items[i]; p = pos(it.s);
          q = (cfg.layout === 'quad' || cfg.slant) ? it.p : it.p * it.p * 0.35 + it.p * 0.65;
          x = p.x0 + (p.x - p.x0) * q; y = p.y0 + (p.y - 8 - p.y0) * q;
          if (it.bad) cfg.bad(c, x, y, S.t); else cfg.item(c, x, y, S.t, it.gold);
        }
        p = pos(S.pc); cfg.carrier(c, p.x, p.y, S.t, f);
      }
    };
  }

  // ------------------------------------------------------------------ WALK: cross a row of stations while things fall (mode 'fall') or pop up (mode 'pulse')
  // cfg: { mode, theme, n, hero(c,x,y,f), hazard(c,x,y,t,arm,k) , goal(c,x,y,t), floor }
  function walkSpec(cfg) {
    var N = cfg.n || 7, X0 = 14, DX = (W - 28) / (N - 1), FY = cfg.floorY || 168;
    function arms(S) { var i, h, period = Math.max(46, 84 - S.level * 6), open = Math.floor(period * 0.45); for (i = 0; i < S.hz.length; i++) { h = S.hz[i]; h.arm = ((S.pt + h.ph * 2) % period) < open; } }
    return {
      init: function (G) { var S = G.S, i; S.pc = 0; S.dir = 1; S.rep = 0; S.crossings = 0; S.idle = 0; S.pt = 0; S.pt = 0; S.hz = []; S.next = 60;
        if (cfg.mode === 'pulse') for (i = 1; i < N - 1; i += 2) S.hz.push({ c: i, ph: i * 17 % 60 }); arms(S); },
      revive: function (G) { var S = G.S; S.pc = S.dir > 0 ? 0 : N - 1; if (cfg.mode === 'fall') S.hz = []; S.next = 50; },
      spots: function () { var o = [], i; for (i = 0; i < N; i++) o.push({ x: X0 + i * DX, y: FY }); return o; },
      layout: function () { return 'walk'; },
      go: function (G, i) { G.S.walkTo = i; G.S.wt = 0; },
      step: function (G, inp) {
        var S = G.S, i, h, mv = 0;
        if (cfg.mode === 'pulse') { S.pt++; arms(S); }
        if (inp.pressed.left) mv = -1; else if (inp.pressed.right) mv = 1;
        else if (inp.held.left || inp.held.right) { if (--S.rep <= 0) { mv = inp.held.right ? 1 : -1; S.rep = 8; } } else S.rep = 0;
        if (inp.pressed.left || inp.pressed.right || inp.held.left || inp.held.right) S.walkTo = null;            // 0.19.0: a touched spot: walk there by himself (a step every few frames, so the danger still counts)
        else if (!mv && S.walkTo != null) { if (S.walkTo === S.pc) S.walkTo = null; else if (--S.wt <= 0) { mv = S.walkTo > S.pc ? 1 : -1; S.wt = 6; } }
        if (mv) { S.pc = clamp(S.pc + mv, 0, N - 1); S.rep = S.rep || 10; G.env.sfx('step'); S.idle = 0; }
        else if (++S.idle > Math.max(150, 330 - S.level * 20)) { S.idle = 0; G.say(cfg.idleMsg || 'KEEP MOVING!', 40); G.hurt(X0 + S.pc * DX, FY); return; }
        if (cfg.mode === 'fall') {
          S.next--;
          if (S.next <= 0 && S.hz.length < 3) { S.hz.push({ c: G.ri(0, N - 1), t: 0 }); S.next = Math.max(22, 62 - S.level * 6) + G.ri(0, 10); }
          var warn = Math.max(18, 32 - S.level * 2), fall = 30;
          for (i = S.hz.length - 1; i >= 0; i--) {
            h = S.hz[i]; h.t++;
            if (h.t === warn + fall) { if (h.c === S.pc) { S.hz.splice(i, 1); G.hurt(X0 + h.c * DX, FY); return; } }
            if (h.t > warn + fall + 14) S.hz.splice(i, 1);
          }
        } else {
          for (i = 0; i < S.hz.length; i++) { h = S.hz[i]; if (h.arm && h.c === S.pc) { G.hurt(X0 + h.c * DX, FY); return; } }
        }
        if ((S.dir > 0 && S.pc === N - 1) || (S.dir < 0 && S.pc === 0)) {
          G.add(20, X0 + S.pc * DX, FY - 20, '#ffd24d'); S.dir = -S.dir; S.crossings++;
          if (S.crossings % 3 === 0) G.level();
        }
      },
      draw: function (c, G) {
        var S = G.S, i, h, x, warn = Math.max(18, 32 - S.level * 2), fall = 30, k, ty;
        backdrop(c, cfg.theme, S.t);
        if (cfg.scenery) cfg.scenery(c, S.t);
        R(c, 'rgba(255,255,255,.12)', 6, FY + 9, W - 12, 2);
        for (i = 0; i < N; i++) { x = X0 + i * DX; R(c, 'rgba(255,255,255,.08)', x - 8, FY + 9, 16, 2); if (cfg.mode === 'pulse' && (i & 1) === 0) { R(c, 'rgba(255,255,255,.28)', x - 7, FY + 9, 14, 4); R(c, 'rgba(255,255,255,.14)', x - 7, FY + 13, 14, 2); } }
        if (cfg.goal) { cfg.goal(c, X0 + (S.dir > 0 ? N - 1 : 0) * DX, FY, S.t); }
        if (cfg.mode === 'fall') {
          for (i = 0; i < S.hz.length; i++) {
            h = S.hz[i]; x = X0 + h.c * DX;
            if (h.t < warn) { if ((h.t >> 2) & 1) { R(c, 'rgba(255,90,90,.45)', x - 7, FY + 8, 14, 3); R(c, '#ff6b6b', x - 1, 40, 2, 6); } }
            else if (h.t < warn + fall) { k = (h.t - warn) / fall; ty = 30 + (FY - 30) * k * k; cfg.hazard(c, x, ty, S.t, 1, k); }
            else { cfg.hazard(c, x, FY + 3, S.t, 0, 1); }
          }
        } else {
          for (i = 0; i < S.hz.length; i++) { h = S.hz[i]; cfg.hazard(c, X0 + h.c * DX, FY + 6, S.t, h.arm ? 1 : 0, h.arm ? 1 : 0); }
        }
        cfg.hero(c, X0 + S.pc * DX, FY, (S.t >> 3) & 1, S.dir);
      }
    };
  }
  SIC.games.hh.catchSpec = catchSpec; SIC.games.hh.walkSpec = walkSpec;

  // ------------------------------------------------------------------ the games
  var THEME = {
    gym: { a: '#151a3a', b: '#2d3a7a', floor: '#2a2f55', y: 204 }, dusk: { a: '#2a1840', b: '#d9654a', floor: '#3a2340', y: 204 }, mint: { a: '#0f3a3a', b: '#2bb5a0', floor: '#13544f', y: 204 },
    sky: { a: '#2a6fc9', b: '#9fd7ff', floor: '#2f7d4f', y: 206, far: 'rgba(255,255,255,.35)' }, night: { a: '#080a1c', b: '#1b2250', floor: '#202645', y: 204 },
    reef: { a: '#08334a', b: '#1d8ab0', floor: '#c9a86a', y: 206, far: 'rgba(160,230,255,.14)' }, cave: { a: '#1a1020', b: '#4a2a55', floor: '#2d1b35', y: 204 }, warm: { a: '#4a2316', b: '#e09a4a', floor: '#6b3a1f', y: 204 }
  };
  var K = SIC.games.hh.kinds;
  function reg(id, title, color, blurb, how, legend, spec, icon, tap) { def(id, title, color, blurb, how, legend, spec, icon, tap); }   // 0.19.0: packed below

  // ---- catch games
  var carrierRow = function (kind) { return function (c, x, y, t, f) { ICON[kind](c, x, y); }; };
  reg('shakeup', 'SHAKE-UP', '#52c8ff', 'Catch the protein scoops. Dodge the doughnuts.', 'Left / right slides the tray under what falls. A miss or a doughnut costs a life.', [['lr', 'Slide']],
    function () { return catchSpec({ layout: 'row', n: 4, theme: THEME.gym, item: function (c, x, y) { ICON.scoop(c, x, y); }, bad: function (c, x, y) { ICON.donut(c, x, y); }, carrier: carrierRow('tray'), frames: 100, badRate: 0.2 }); },
    function (c, w, h) { cart(c, w, h, '#151a3a', '#2d3a7a', function () { ICON.scoop(c, 16, 14); ICON.donut(c, 38, 22); ICON.scoop(c, 28, 6); ICON.tray(c, 28, 36); }); });
  reg('chutecrew', 'CHUTE CREW', '#ffd24d', 'Dumbbells on parachutes. Row the boat under them.', 'Left / right moves the boat to the landing spot. Gold chutes pay triple.', [['lr', 'Row']],
    function () { return catchSpec({ layout: 'row', n: 3, theme: THEME.sky, floorY: 196, slant: -22, rail: 'rgba(255,255,255,.18)', item: function (c, x, y, t, g) { ICON.chute(c, x, y); if (g) R(c, '#ffd24d', x - 8, y - 9, 16, 2); }, bad: function (c, x, y) { ICON.bomb(c, x, y); }, carrier: carrierRow('boat'), frames: 118, gap: 64, badRate: 0.12, scenery: function (c, t) { R(c, '#2a7cc0', 0, 206, W, 18); R(c, 'rgba(255,255,255,.3)', (t >> 2) % 40, 208, 18, 1); R(c, 'rgba(255,255,255,.3)', 90 + ((t >> 2) % 40), 214, 18, 1); } }); },
    function (c, w, h) { cart(c, w, h, '#2a6fc9', '#9fd7ff', function () { ICON.chute(c, 14, 14); ICON.chute(c, 40, 22); ICON.boat(c, 26, 38); }); });
  reg('eggroll', 'EGG ROLL', '#fff1c2', 'Four chutes, four baskets. Catch the eggs as they roll.', 'D-pad hops the basket to a corner. Bombs roll too: leave those.', [['dpad', 'Hop']],
    function () { return catchSpec({ layout: 'quad', theme: THEME.warm, item: function (c, x, y) { ICON.egg(c, x, y); }, bad: function (c, x, y) { ICON.bomb(c, x, y); }, carrier: function (c, x, y) { ICON.basket(c, x, y - 4); }, frames: 90, gap: 50, badRate: 0.15, rail: 'rgba(255,240,200,.45)' }); },
    function (c, w, h) { cart(c, w, h, '#4a2316', '#e09a4a', function () { c.strokeStyle = 'rgba(255,240,200,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, 8); c.lineTo(20, 28); c.moveTo(54, 8); c.lineTo(36, 28); c.stroke(); ICON.egg(c, 12, 16); ICON.basket(c, 28, 36); }); });
  reg('plateshower', 'PLATE SHOWER', '#ff8a5a', 'Five stations, plates raining down fast.', 'Left / right to slide the mitt. Catch plates, never a kettlebell.', [['lr', 'Slide']],
    function () { return catchSpec({ layout: 'row', n: 5, theme: THEME.dusk, item: function (c, x, y) { ICON.plate(c, x, y); }, bad: function (c, x, y) { ICON.kettle(c, x, y); }, carrier: carrierRow('mitt'), frames: 86, gap: 46, badRate: 0.2, min: 28 }); },
    function (c, w, h) { cart(c, w, h, '#2a1840', '#d9654a', function () { ICON.plate(c, 10, 10); ICON.plate(c, 28, 22); ICON.kettle(c, 44, 12); ICON.mitt(c, 28, 38); }); });
  reg('trampteam', 'TRAMP TEAM', '#7dffb0', 'Little robots leap from a ledge. Catch them on the trampoline.', 'Left / right moves the trampoline. A robot you miss is a life.', [['lr', 'Move']],
    function () { return catchSpec({ layout: 'row', n: 3, theme: THEME.night, floorY: 190, slant: 30, item: function (c, x, y) { ICON.robot(c, x, y); }, bad: function (c, x, y) { ICON.bomb(c, x, y); }, carrier: function (c, x, y, t, f) { R(c, '#2b2f3f', x - 13, y - 1, 26, 3); R(c, '#7dffb0', x - 12, y - 1, 24, 2); R(c, '#2b2f3f', x - 11, y + 2, 2, 6); R(c, '#2b2f3f', x + 9, y + 2, 2, 6); }, frames: 112, gap: 60, badRate: 0.1, rail: 'rgba(255,255,255,.12)' }); },
    function (c, w, h) { cart(c, w, h, '#080a1c', '#1b2250', function () { ICON.robot(c, 14, 10); ICON.robot(c, 36, 22); R(c, '#7dffb0', 14, 38, 28, 2); }); });
  reg('beltloader', 'BELT LOADER', '#c99a5b', 'Crates ride the belts. Load them onto the truck.', 'Up / down changes belt, left / right nudges the loader. Crates that fall off cost a life.', [['dpad', 'Move']],
    function () { return catchSpec({ layout: 'row', n: 4, theme: THEME.cave, floorY: 188, item: function (c, x, y) { ICON.crate(c, x, y); }, bad: function (c, x, y) { ICON.bomb(c, x, y); }, carrier: function (c, x, y, t, f) { R(c, '#2b2f3f', x - 11, y - 4, 22, 10); R(c, '#ffd24d', x - 10, y - 3, 20, 8); R(c, '#2b2f3f', x - 8, y + 6, 5, 3); R(c, '#2b2f3f', x + 3, y + 6, 5, 3); }, frames: 96, badRate: 0.14 }); },
    function (c, w, h) { cart(c, w, h, '#1a1020', '#4a2a55', function () { ICON.crate(c, 14, 12); ICON.crate(c, 38, 24); R(c, '#ffd24d', 16, 38, 24, 4); }); });

  // ---- walk games
  var heroFn = function (c, x, y, f, dir) { ICON.hero(c, x, y, f); };
  reg('hardhat', 'HARDHAT HALLWAY', '#ffd24d', 'Walk the hallway while tools drop from the ceiling.', 'Left / right (hold to keep walking). Red marks warn where something lands. Touch each end to score.', [['lr', 'Walk']],
    function () { return walkSpec({ mode: 'fall', theme: THEME.warm, hero: heroFn, hazard: function (c, x, y) { ICON.dumbbell(c, x, y); }, goal: function (c, x, y, t) { R(c, '#2b2f3f', x - 8, y - 22, 16, 30); R(c, ((t >> 4) & 1) ? '#7dffb0' : '#3dd68a', x - 6, y - 20, 12, 26); } }); },
    function (c, w, h) { cart(c, w, h, '#4a2316', '#e09a4a', function () { ICON.hero(c, 16, 32, 0); ICON.dumbbell(c, 34, 14); R(c, '#ff6b6b', 33, 40, 3, 2); }); });
  reg('spotterstroll', "SPOTTER'S STROLL", '#4aa3ff', 'Stroll across the gym while plates are dropped.', 'Left / right to walk. Dodge where the red lights blink.', [['lr', 'Walk']],
    function () { return walkSpec({ mode: 'fall', n: 8, theme: THEME.gym, hero: heroFn, hazard: function (c, x, y) { ICON.plate(c, x, y); }, goal: function (c, x, y, t) { R(c, '#52e0e0', x - 6, y - 14, 12, 22); R(c, '#14161f', x - 4, y - 12, 8, 18); } }); },
    function (c, w, h) { cart(c, w, h, '#151a3a', '#2d3a7a', function () { ICON.hero(c, 14, 32, 1); ICON.plate(c, 36, 16); }); });
  reg('reefraid', 'REEF RAID', '#52e0e0', 'Dive down the reef for the pearl. Tentacles guard the way.', 'Left / right to swim. Rest on the pale stones; step through a tentacle square only while it is down. Grab the pearl, then swim back.', [['lr', 'Swim']],
    function () { return walkSpec({ mode: 'pulse', n: 7, idleMsg: 'OUT OF AIR!', theme: THEME.reef, hero: function (c, x, y, f) { ICON.hero(c, x, y - 2 + (f ? 1 : 0), f); R(c, '#52e0e0', x + 5, y - 12, 2, 2); }, hazard: function (c, x, y, t, arm) { var k = arm ? 22 : 5, i; for (i = 0; i < k; i += 5) { R(c, '#c0508a', x - 2 + (((t >> 3) + i) & 1), y - i - 4, 5, 5); } R(c, '#8a3a64', x - 4, y - 2, 9, 4); }, goal: function (c, x, y, t) { disc(c, '#fff6da', x, y - 6 + ((t >> 4) & 1), 5); disc(c, '#e7d6ff', x - 1, y - 7 + ((t >> 4) & 1), 2); } }); },
    function (c, w, h) { cart(c, w, h, '#08334a', '#1d8ab0', function () { ICON.hero(c, 14, 30, 0); R(c, '#c0508a', 30, 16, 5, 22); R(c, '#c0508a', 42, 24, 5, 14); disc(c, '#fff6da', 50, 36, 4); }); });
  reg('chalkcave', 'CHALK CAVE', '#e7d6ff', 'Slip through the cave while the spikes breathe in and out.', 'Left / right to walk. Rest on the pale stones; cross a spike square only while it is down. Both ends pay.', [['lr', 'Walk']],
    function () { return walkSpec({ mode: 'pulse', n: 8, idleMsg: 'LAMP OUT!', theme: THEME.cave, hero: heroFn, hazard: function (c, x, y, t, arm) { var h = arm ? 16 : 4; R(c, '#e7d6ff', x - 3, y - h, 6, h + 2); R(c, '#fff', x - 1, y - h, 2, 3); }, goal: function (c, x, y, t) { ICON.star(c, x, y - 8 + ((t >> 4) & 1)); } }); },
    function (c, w, h) { cart(c, w, h, '#1a1020', '#4a2a55', function () { ICON.hero(c, 14, 32, 1); R(c, '#e7d6ff', 30, 22, 5, 16); R(c, '#e7d6ff', 42, 30, 5, 8); }); });

  // ---- 0.19.0: on the shelf
  pack('shakeup', 'CATCH CREW', 'Six stages of things falling from the sky: scoops, parachutes, eggs, plates, robots, crates.',
    'Touch where you want the catcher, or press that spot\'s button (X A B, the shoulder buttons for the far ends and the four corners). Left / right still step. Catch the good stuff, let the bad stuff drop.',
    [['lr', 'Move'], ['a', 'Spots']], [['shakeup', 'Scoops'], ['chutecrew', 'Parachutes'], ['eggroll', 'Eggs'], ['plateshower', 'Plates'], ['trampteam', 'Robots'], ['beltloader', 'Crates']]);
  pack('hardhat', 'HARDHAT HALLWAY', 'Cross the room while things drop and spikes breathe: a hallway, the gym floor, a reef and a cave.',
    'Touch a spot and he walks there by himself, or hold left / right. Red marks warn where something lands. Touch each end to score.',
    [['lr', 'Walk']], [['hardhat', 'Hallway'], ['spotterstroll', 'Gym floor'], ['reefraid', 'Reef'], ['chalkcave', 'Cave']]);
})();
