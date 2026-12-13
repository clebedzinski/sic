/* ============================================================================================
   SIC games (v0.5.0): the five cartridges of Retro Rest. All of them are original: their own names, characters and
   artwork (a winged dumbbell, a jogger, junk-food invaders, a snake, a lifter climbing for a trophy).
     FLYWEIGHT      tap to fly the winged dumbbell through the gaps in the plate stacks
     CROSS TRAINER  hop across the road and the pool to a free locker
     CHEAT DAY      shoot the junk food before it dives onto you
     SNAKE          eat, grow, don't hit anything
     TROPHY CLIMB   climb the rack to the trophy, hop the rolling plates
   Every game is  make(env) -> { update(inp), draw(ctx), over, score, lives, level }  on a 160 x 224 pixel screen.
   inp = { held:{up,down,left,right,a,b,x,y}, pressed:{...} } from SIC.input.frame().
   The two-player variants (sic-games2.js, v0.6.2) are  make2(env) -> { update(inp1, inp2), draw(ctx), over, scores(), livesOf(), winner() }.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC;
  var W = 160, H = 224;
  var LIST = [];
  SIC.games = { W: W, H: H, list: LIST, add: function (g) { LIST.push(g); }, rng: function (seed) { return mulberry(seed); } };

  // A game's random numbers come from env.rnd() (a seeded generator, see SIC.games.rng): the same seed plays out the same game on every phone, which is
  // what playing together over the link (sic-retronet.js) needs. Without an env.rnd (tests, tools) a plain Math.random generator is used.
  // dice(env) -> { rnd(a, b) a real in [a, b), ri(a, b) a whole number a..b }. Nothing in a game may call Math.random itself.
  function dice(env) {
    var f = env && typeof env.rnd === 'function' ? env.rnd : Math.random;
    function rnd(a, b) { return a + f() * (b - a); }
    return { rnd: rnd, ri: function (a, b) { return Math.floor(rnd(a, b + 1)); } };
  }
  function mulberry(seed) {                                  // a small seeded generator (mulberry32): rng() in [0, 1); rng.state() is where it stands (for the drift check)
    var a = seed >>> 0;
    function rng() { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    rng.state = function () { return a >>> 0; };
    return rng;
  }
  // A sine made of + - * / only. Those are exactly the same on every phone, but Math.sin is not (browser engines differ in its last bit, and a game played
  // together would slowly drift apart), so everything that moves in a game uses this one. Good to about 1e-9, far finer than a pixel.
  function dsin(x) {
    var k = Math.floor(x / 6.283185307179586 + 0.5), x2;
    x = x - k * 6.283185307179586;                                   // -pi .. pi
    if (x > 1.5707963267948966) x = 3.141592653589793 - x; else if (x < -1.5707963267948966) x = -3.141592653589793 - x;     // -pi/2 .. pi/2
    x2 = x * x;
    return x * (1 + x2 * (-1 / 6 + x2 * (1 / 120 + x2 * (-1 / 5040 + x2 * (1 / 362880 + x2 * (-1 / 39916800 + x2 * (1 / 6227020800)))))));
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function R(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
  function txt(c, s, x, y, col, size, align) {
    c.font = 'bold ' + (size || 10) + 'px ui-monospace, Menlo, Consolas, monospace'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(0,0,0,.65)'; c.fillText(s, x + 1, y + 1); c.fillStyle = col || '#fff'; c.fillText(s, x, y);
  }
  function sprite(rows, pal) {
    var cv = document.createElement('canvas'), c, x, y, ch;
    cv.width = rows[0].length; cv.height = rows.length; c = cv.getContext('2d');
    for (y = 0; y < rows.length; y++) for (x = 0; x < rows[y].length; x++) { ch = rows[y].charAt(x); if (ch !== '.' && pal[ch]) { c.fillStyle = pal[ch]; c.fillRect(x, y, 1, 1); } }
    cv.__sicSpr = 1;                                                              // HD (0.15.3) rebuilds it smooth and shaded at 4x
    return cv;
  }
  function stars(n, rnd) { var s = [], i; for (i = 0; i < n; i++) s.push({ x: rnd(0, W), y: rnd(0, H), v: rnd(0.15, 0.7) }); return s; }

  // ====================================================================================== 1. FLYWEIGHT
  var BELL1 = { a: '#ffb066', b: '#ff7a3d', c: '#7a3d1d' };
  function bell(c, x, y, f, pal) {                    // the winged dumbbell, 15 x 10, wings above the plates (pal = plate colours, player 2 gets its own)
    x = Math.round(x); y = Math.round(y); pal = pal || BELL1;
    c.fillStyle = '#ffffff';
    if (f) { c.fillRect(x + 1, y - 4, 3, 2); c.fillRect(x + 2, y - 2, 4, 2); c.fillRect(x + 11, y - 4, 3, 2); c.fillRect(x + 9, y - 2, 4, 2); }
    else { c.fillRect(x + 1, y - 1, 5, 2); c.fillRect(x + 3, y + 1, 3, 1); c.fillRect(x + 9, y - 1, 5, 2); c.fillRect(x + 9, y + 1, 3, 1); }
    R(c, pal.a, x, y + 2, 3, 8); R(c, pal.a, x + 12, y + 2, 3, 8);
    R(c, pal.b, x + 3, y + 3, 2, 6); R(c, pal.b, x + 10, y + 3, 2, 6);
    R(c, '#e3eaf6', x + 5, y + 5, 5, 3); R(c, '#9db0cf', x + 5, y + 7, 5, 1);
    R(c, pal.c, x, y + 9, 3, 1); R(c, pal.c, x + 12, y + 9, 3, 1);
  }
  function plates(c, x, y0, y1, fromTop) {            // a stack of weight plates on a bar; the gap is at y1 (top stack) or y0 (bottom stack)
    var y, i = 0, w;
    if (y1 <= y0) return;
    R(c, '#9db0cf', x + 10, y0, 4, y1 - y0);
    if (fromTop) { for (y = y1 - 7; y > y0 - 7; y -= 7, i++) { w = (i & 1) ? 20 : 24; R(c, (i & 1) ? '#ffb066' : '#ff6b4a', x + 12 - w / 2, y, w, 6); R(c, 'rgba(0,0,0,.28)', x + 12 - w / 2, y + 5, w, 1); } R(c, '#dfe6f2', x - 1, y1 - 3, 26, 3); }
    else { for (y = y0 + 1; y < y1; y += 7, i++) { w = (i & 1) ? 20 : 24; R(c, (i & 1) ? '#ffb066' : '#ff6b4a', x + 12 - w / 2, y, w, 6); R(c, 'rgba(0,0,0,.28)', x + 12 - w / 2, y + 5, w, 1); } R(c, '#dfe6f2', x - 1, y0, 26, 3); }
  }
  SIC.games.add({
    id: 'flyweight', title: 'FLYWEIGHT', color: '#ff9d45', tap: 'a',
    blurb: 'Fly the winged dumbbell through the plate stacks.', how: 'Tap (or press A / Space) to flap. Squeeze through every gap.',
    icon: function (c, w, h) { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b1f4b'); g.addColorStop(1, '#ff7a59'); c.fillStyle = g; c.fillRect(0, 0, w, h); plates(c, w - 26, 0, 14, true); plates(c, w - 26, 30, h, false); bell(c, 8, 18, 1); },
    make: function (env) {
      var dc = dice(env), rnd = dc.rnd, ri = dc.ri;
      var PX = 44, BW = 15, BH = 10, PW = 24, GH = 20, SPACING = 80, S;
      function reset() { S = { y: 96, vy: 0, t: 0, started: false, dead: false, deadT: 0, score: 0, pipes: [], gap: 64, speed: 1.3, gx: 0, over: false, ready: 0 }; }
      function addPipe(x) { S.pipes.push({ x: x, top: ri(30, H - GH - 28 - S.gap), gap: S.gap, passed: false }); }
      function flap() { S.vy = -3.0; env.sfx('flap'); }
      function die() { S.dead = true; S.vy = -1.6; env.sfx('hit'); }
      reset();
      return {
        get over() { return S.over; }, get score() { return S.score; }, lives: null, state: function () { return S; },
        update: function (inp) {
          var i, p, last, pr;
          S.t++;
          if (!S.dead) S.gx = (S.gx + (S.started ? S.speed : 0.4)) % 16;
          if (!S.started) { S.y = 96 + dsin(S.t / 9) * 5; if (inp.pressed.a) { S.started = true; addPipe(W + 30); flap(); } return; }
          if (!S.dead && inp.pressed.a) flap();
          S.vy = Math.min(4, S.vy + 0.2); S.y += S.vy;
          if (S.y < 0) { S.y = 0; if (S.vy < 0) S.vy = 0; }
          if (S.dead) {
            if (S.y + BH >= H - GH) { S.y = H - GH - BH; S.vy = 0; S.deadT++; if (S.deadT > 36) S.over = true; }
            return;
          }
          for (i = 0; i < S.pipes.length; i++) { p = S.pipes[i]; p.x -= S.speed; }
          last = S.pipes[S.pipes.length - 1];
          if (last && last.x <= W - SPACING) addPipe(last.x + SPACING);
          while (S.pipes.length && S.pipes[0].x < -PW - 4) S.pipes.shift();
          pr = { x: PX + 2, y: S.y + 2, w: BW - 4, h: BH - 3 };
          for (i = 0; i < S.pipes.length; i++) {
            p = S.pipes[i];
            if (!p.passed && p.x + PW < PX) { p.passed = true; S.score++; env.sfx('score'); S.gap = Math.max(46, 64 - 2 * Math.floor(S.score / 4)); S.speed = Math.min(2.1, 1.3 + S.score * 0.014); }
            if (hit(pr, { x: p.x, y: 0, w: PW, h: p.top }) || hit(pr, { x: p.x, y: p.top + p.gap, w: PW, h: H })) { die(); return; }
          }
          if (S.y + BH >= H - GH) { S.y = H - GH - BH; die(); }
        },
        draw: function (c) {
          var g = c.createLinearGradient(0, 0, 0, H), i, p;
          g.addColorStop(0, '#1b1f4b'); g.addColorStop(0.55, '#6b2f7a'); g.addColorStop(1, '#ff7a59'); c.fillStyle = g; c.fillRect(0, 0, W, H);
          for (i = 0; i < 18; i++) R(c, 'rgba(255,255,255,.55)', (i * 53) % W, (i * 31) % 110, 1, 1);
          for (i = 0; i < S.pipes.length; i++) { p = S.pipes[i]; plates(c, p.x, 0, p.top, true); plates(c, p.x, p.top + p.gap, H - GH, false); }
          R(c, '#262b3a', 0, H - GH, W, GH); R(c, '#3dd6a0', 0, H - GH, W, 2);
          for (i = -1; i < 11; i++) R(c, '#323a4e', i * 16 - S.gx, H - GH + 8, 8, 3);
          bell(c, PX, S.y, S.started && !S.dead && ((S.t >> 2) & 1) ? 1 : (S.started && S.vy < 0 ? 1 : 0));
          if (!S.started) { txt(c, 'FLYWEIGHT', W / 2, 52, '#ffd9a8', 14); txt(c, 'TAP TO FLY', W / 2, 150, '#ffffff', 10); }
        }
      };
    }
  });

  // ====================================================================================== 2. CROSS TRAINER
  var CARC = ['#e5483f', '#3f8fe6', '#f3c431', '#5cc24a', '#ff8fd0', '#e8eefc'];
  var JOG1 = { s: '#3dd6a0', d: '#2aa57c', sh: '#3f8fe6', hb: '#ff4d6d' };
  function jogger(c, x, y, f, pal) {                  // 10 x 14 (pal = shirt, shirt shadow, shorts, headband; player 2 gets its own)
    x = Math.round(x); y = Math.round(y); pal = pal || JOG1;
    R(c, '#3a2a22', x + 2, y, 6, 2); R(c, '#f1c9a0', x + 2, y + 2, 6, 3); R(c, pal.hb, x + 2, y + 2, 6, 1);
    R(c, '#f1c9a0', x, y + 6, 1, 3); R(c, '#f1c9a0', x + 9, y + 6, 1, 3);
    R(c, pal.s, x + 1, y + 5, 8, 5); R(c, pal.d, x + 1, y + 9, 8, 1);
    R(c, pal.sh, x + 2, y + 10, 6, 2);
    R(c, '#f1c9a0', x + (f ? 2 : 3), y + 12, 2, 1); R(c, '#f1c9a0', x + (f ? 6 : 5), y + 12, 2, 1);
    R(c, '#f8fafc', x + (f ? 1 : 3), y + 13, 3, 1); R(c, '#f8fafc', x + (f ? 6 : 4), y + 13, 3, 1);
  }
  function vehicle(c, it, y, dir) {
    var col = CARC[it.c % CARC.length], w = it.w, x = Math.round(it.x), fx = dir > 0 ? x + w - 2 : x;
    if (w <= 16) { R(c, '#1b1f2a', x + 1, y + 10, 3, 3); R(c, '#1b1f2a', x + w - 4, y + 10, 3, 3); R(c, col, x + 2, y + 6, w - 4, 5); R(c, '#e8eefc', x + (dir > 0 ? 6 : 3), y + 3, 4, 3); R(c, '#fff3b0', fx, y + 7, 2, 2); return; }
    if (w <= 28) { R(c, col, x, y + 4, w, 8); R(c, 'rgba(0,0,0,.22)', x, y + 11, w, 1); R(c, '#bfe3ff', x + 4, y + 5, w - 8, 3); R(c, '#1b1f2a', x + 3, y + 11, 4, 3); R(c, '#1b1f2a', x + w - 7, y + 11, 4, 3); R(c, '#fff3b0', fx, y + 6, 2, 2); return; }
    R(c, col, x, y + 2, w, 11); R(c, 'rgba(0,0,0,.22)', x, y + 12, w, 1);
    for (var k = 4; k < w - 6; k += 8) R(c, '#bfe3ff', x + k, y + 4, 5, 3);
    R(c, '#1b1f2a', x + 4, y + 12, 4, 3); R(c, '#1b1f2a', x + w - 8, y + 12, 4, 3); R(c, '#fff3b0', fx, y + 8, 2, 3);
  }
  function board(c, it, y) {
    var x = Math.round(it.x), w = it.w;
    R(c, '#f1f5ff', x + 2, y + 3, w - 4, 10); R(c, '#f1f5ff', x, y + 5, w, 6);
    R(c, it.c % 2 ? '#ff6b6b' : '#3dd6a0', x + 3, y + 7, w - 6, 2); R(c, 'rgba(0,0,0,.18)', x + 2, y + 12, w - 4, 1);
  }
  SIC.games.add({
    id: 'crosstrainer', title: 'CROSS TRAINER', color: '#3dd6a0',
    blurb: 'Dodge the traffic, hop the pool, reach a free locker.', how: 'D-pad hops one square. Road = cars hurt. Pool = stay on the boards. Fill all five lockers.',
    icon: function (c, w, h) { R(c, '#262a35', 0, 0, w, h / 2); R(c, '#caa83a', 0, h / 4, w, 1); R(c, '#16508f', 0, h / 2, w, h / 2); board(c, { x: 4, w: 30, c: 1 }, h / 2 + 2); vehicle(c, { x: w - 30, w: 24, c: 0 }, 6, -1); jogger(c, 22, h / 2 - 8, 0); },
    make: function (env) {
      var dc = dice(env), rnd = dc.rnd, ri = dc.ri;
      var T = 16, ROWS = 14, S, P, lanes = [], rep = { up: 0, down: 0, left: 0, right: 0 };
      var SLOTS = [1, 3, 5, 7, 9];
      function fill(l, widths, gmin, gmax) {
        var x = ri(0, 40), items = [], w;
        while (x < W + 140) { w = widths[ri(0, widths.length - 1)]; items.push({ x: x, w: w, c: ri(0, 5) }); x += w + ri(gmin, gmax); }
        l.items = items; l.len = x;
      }
      function build(level) {
        var r, sp = 1 + (level - 1) * 0.12, rv = [0.55, -0.8, 0.65, -1.0, 0.75, -0.9], pv = [0.45, -0.6, 0.7, -0.5, 0.6], L = [], l;
        for (r = 0; r < ROWS; r++) { l = { kind: r === 0 ? 'goal' : r <= 5 ? 'pool' : r === 6 ? 'median' : r <= 12 ? 'road' : 'start', items: [], v: 0, len: W }; L.push(l); }
        for (r = 7; r <= 12; r++) { L[r].v = rv[r - 7] * sp; fill(L[r], [16, 24, 24, 40, 48], 44, 96); }
        for (r = 1; r <= 5; r++) { L[r].v = pv[r - 1] * sp; fill(L[r], [32, 48, 64], 26, 44); }
        return L;
      }
      function respawn() { P = { x: 72, row: 13, hop: 0, dead: 0, kind: '' }; S.maxRow = 13; S.time = 1800; }
      function die(kind) { if (P.dead) return; P.dead = 55; P.kind = kind; env.sfx('lose'); }
      function move(dx, dy) {
        var nr = P.row + dy;
        if (P.dead || nr < 0 || nr > ROWS - 1) return;
        P.x = clamp(P.x + dx * T, 0, W - T); P.row = nr; P.hop = 4; env.sfx('hop');
        if (nr < S.maxRow) { S.maxRow = nr; S.score += 10; }
      }
      function goal() {
        var col = Math.round(P.x / T), idx = SLOTS.indexOf(col), i, all = true;
        if (idx >= 0 && !S.slots[idx] && Math.abs(P.x - col * T) <= 7) {
          S.slots[idx] = true; S.score += 50 + Math.floor(S.time / 60) * 5; env.sfx('win');
          for (i = 0; i < SLOTS.length; i++) if (!S.slots[i]) all = false;
          if (all) { S.level++; S.score += 200; S.slots = [false, false, false, false, false]; lanes = build(S.level); env.sfx('level'); }
          respawn();
        } else die('wall');
      }
      S = { score: 0, lives: 3, level: 1, slots: [false, false, false, false, false], over: false, t: 0, ready: 50, maxRow: 13, time: 1800 };
      lanes = build(1); respawn();
      return {
        get over() { return S.over; }, get score() { return S.score; }, get lives() { return S.lives; }, get level() { return S.level; }, state: function () { return { S: S, P: P, lanes: lanes }; },
        update: function (inp) {
          var i, j, l, it, pr, d, D = ['up', 'down', 'left', 'right'], cx, found;
          S.t++;
          for (i = 0; i < lanes.length; i++) { l = lanes[i]; for (j = 0; j < l.items.length; j++) { it = l.items[j]; it.x += l.v; if (l.v > 0 && it.x > W + 40) it.x -= l.len; else if (l.v < 0 && it.x + it.w < -40) it.x += l.len; } }
          if (S.over) return;
          if (P.dead) { P.dead--; if (P.dead === 0) { S.lives--; if (S.lives <= 0) S.over = true; else respawn(); } return; }
          if (S.ready > 0) { S.ready--; return; }
          if (P.hop > 0) P.hop--;
          for (i = 0; i < 4; i++) {
            d = D[i];
            if (inp.pressed[d]) { move(d === 'left' ? -1 : d === 'right' ? 1 : 0, d === 'up' ? -1 : d === 'down' ? 1 : 0); rep[d] = 16; }
            else if (inp.held[d]) { if (--rep[d] <= 0) { move(d === 'left' ? -1 : d === 'right' ? 1 : 0, d === 'up' ? -1 : d === 'down' ? 1 : 0); rep[d] = 8; } }
            else rep[d] = 0;
          }
          if (P.dead) return;
          l = lanes[P.row]; pr = { x: P.x + 3, y: P.row * T + 3, w: 10, h: 10 };
          if (l.kind === 'road') { for (j = 0; j < l.items.length; j++) { it = l.items[j]; if (hit(pr, { x: it.x + 1, y: P.row * T + 3, w: it.w - 2, h: 10 })) { die('hit'); break; } } }
          else if (l.kind === 'pool') {
            cx = P.x + T / 2; found = false;
            for (j = 0; j < l.items.length; j++) { it = l.items[j]; if (cx >= it.x + 1 && cx <= it.x + it.w - 1) { found = true; break; } }
            if (found) { P.x += l.v; if (P.x < -6 || P.x > W - T + 6) die('splash'); } else die('splash');
          } else if (l.kind === 'goal') goal();
          if (!P.dead) { S.time--; if (S.time <= 0) die('time'); }
        },
        draw: function (c) {
          var r, l, y, i, k, it, dirv;
          for (r = 0; r < ROWS; r++) {
            l = lanes[r]; y = r * T;
            if (l.kind === 'goal') {
              R(c, '#2b3350', 0, y, W, T);
              for (i = 0; i < 10; i++) {
                if (i % 2 === 0) { R(c, '#3a4670', i * T + 1, y + 1, T - 2, T - 2); R(c, '#232b45', i * T + 4, y + 4, 8, 1); R(c, '#232b45', i * T + 4, y + 6, 8, 1); R(c, '#232b45', i * T + 4, y + 8, 8, 1); }
                else { R(c, '#0d1020', i * T + 1, y + 1, T - 2, T - 2); if (S.slots[(i - 1) / 2]) { R(c, '#3dd6a0', i * T + 3, y + 6, 10, 7); R(c, '#2aa57c', i * T + 3, y + 11, 10, 2); R(c, '#e8eefc', i * T + 6, y + 3, 4, 3); } }
              }
            } else if (l.kind === 'pool') {
              R(c, '#16508f', 0, y, W, T);
              for (k = 0; k < 7; k++) R(c, '#2a78c4', ((k * 41 + S.t * (l.v > 0 ? 0.35 : -0.35)) % W + W) % W, y + 3 + (k % 3) * 4, 9, 1);
              for (k = 0; k < W; k += 8) { R(c, (k >> 3) & 1 ? '#ff6b6b' : '#f1f5ff', k, y, 8, 1); R(c, (k >> 3) & 1 ? '#f1f5ff' : '#ff6b6b', k, y + T - 1, 8, 1); }
              for (i = 0; i < l.items.length; i++) board(c, l.items[i], y);
            } else if (l.kind === 'road') {
              R(c, '#262a35', 0, y, W, T); for (k = 0; k < W; k += 16) R(c, '#caa83a', k, y + T - 1, 8, 1);
              dirv = l.v > 0 ? 1 : -1; for (i = 0; i < l.items.length; i++) vehicle(c, l.items[i], y, dirv);
            } else {
              R(c, '#3a3f52', 0, y, W, T); for (k = 0; k < 10; k++) { if ((k + r) & 1) R(c, '#434960', k * T, y, T, T); }
            }
          }
          if (P.dead) {
            y = P.row * T;
            if (P.kind === 'splash') { c.strokeStyle = '#bfe3ff'; c.lineWidth = 1; c.beginPath(); c.arc(P.x + 8, y + 8, 3 + (55 - P.dead) / 5, 0, 6.3); c.stroke(); R(c, '#bfe3ff', P.x + 3 + ((P.dead * 3) % 9), y + 4 - ((55 - P.dead) >> 3), 2, 2); }
            else { R(c, '#ff6b6b', P.x + 2, y + 6, 12, 3); R(c, '#ff6b6b', P.x + 6, y + 2, 4, 11); R(c, '#ffd0d0', P.x + 7, y + 7, 2, 1); }
          } else jogger(c, P.x + 3, P.row * T + 1 - (P.hop > 0 ? 2 : 0), (S.t >> 3) & 1);
          R(c, '#10141f', 0, H - 3, W, 3); R(c, S.time < 420 ? '#ff6b6b' : '#3dd6a0', 0, H - 3, Math.max(0, W * S.time / 1800), 3);
          if (S.ready > 0) txt(c, 'READY', W / 2, H / 2, '#ffffff', 12);
        }
      };
    }
  });

  // ====================================================================================== 3. CHEAT DAY
  var PAL_SHIP = { r: '#ff5a5a', w: '#eaf2ff', c: '#3dd6a0', b: '#3f8fe6', d: '#9db0cf' };
  var SHIP = ['....rrr....', '...rrrrr...', '....ddd....', '...wwwww...', '..wwwwwww..', '..wcccccw..', '..wcccccw..', '..wwwwwwd..', '.bwwwwwwdb.', 'bbwwwwwddbb', 'bb.wwwwd.bb', 'b..wwwdd..b'];
  var FOOD = [
    { pts: 30, rows: ['..sssssss..', '.rrrrrrrrr.', '.rrwwwwwrr.', '.rrwrrrwrr.', '.rrwwwwwrr.', '.rrrrrrrrr.', '.rrrrrrrrr.', '..ddddddd..', '...sssss...'], pal: { s: '#c7d0de', r: '#e5483f', w: '#ffffff', d: '#8d97a8' } },
    { pts: 20, rows: ['ccccccccccc', 'cyyyyyyyyyc', '.yyryyyyry.', '.yyyyyyyyy.', '..yyyryyy..', '..yyyyyyy..', '...yyyyy...', '....yry....', '.....y.....'], pal: { c: '#d9923b', y: '#ffd24d', r: '#d8402f' } },
    { pts: 15, rows: ['..bbbbbbb..', '.bbwbbbwbb.', 'bbbbbbbbbbb', 'lllllllllll', 'yyyyyyyyyyy', 'ppppppppppp', 'ppppppppppp', 'bbbbbbbbbbb', '.bbbbbbbbb.'], pal: { b: '#e0a35a', w: '#fff2cc', l: '#5cc24a', y: '#ffd24d', p: '#7a3f22' } },
    { pts: 10, rows: ['...ooooo...', '..oppppppo.', '.opppwpppo.', 'oppppwooppo', 'oppo...oppo', 'oppoo.ooppo', '.oppyppppo.', '..opppppo..', '...ooooo...'], pal: { o: '#e0a35a', p: '#ff7eb6', w: '#ffffff', y: '#ffe14d' } }
  ];
  var SPR = null;
  function spr() { if (!SPR) { SPR = { ship: sprite(SHIP, PAL_SHIP), food: FOOD.map(function (f) { return sprite(f.rows, f.pal); }) }; } return SPR; }
  SIC.games.sprites = { ship: SHIP, shipPal: PAL_SHIP, food: FOOD };
  SIC.games.add({
    id: 'cheatday', title: 'CHEAT DAY', color: '#ff7eb6',
    blurb: 'The junk food is invading. Protein shots only.', how: 'Left / right moves, A (or hold it) fires. Don\'t let anything land on you.',
    icon: function (c, w, h) { var i; R(c, '#0b0f1f', 0, 0, w, h); for (i = 0; i < 14; i++) R(c, '#9db0cf', (i * 17) % w, (i * 11) % h, 1, 1); c.drawImage(spr().food[3], 8, 6); c.drawImage(spr().food[2], 26, 10); c.drawImage(spr().food[0], 40, 4); c.drawImage(spr().ship, w / 2 - 6, h - 16); R(c, '#ffffff', w / 2 - 1, h - 26, 2, 6); },
    make: function (env) {
      var dc = dice(env), rnd = dc.rnd, ri = dc.ri;
      var S, P, bullets = [], eb = [], boom = [], bg = stars(36, rnd), COLS = 8, ROWS = 4, CW = 16, CH = 13, OX = 14, OY = 26;
      function spawnWave(n) {
        var r, c2; S.enemies = [];
        for (r = 0; r < ROWS; r++) for (c2 = 0; c2 < COLS; c2++) S.enemies.push({ r: r, hx: OX + c2 * CW, hy: OY + r * CH, x: OX + c2 * CW, y: -14 - r * 10, state: 'in', t: 0, amp: 0, x0: 0, sp: 0 });
        S.divT = 90; S.wave = n; S.banner = 80;
      }
      function sway() { return dsin(S.t / 55) * 12; }
      function hurt() {
        if (P.inv > 0) return;
        S.lives--; env.sfx('boom'); boom.push({ x: P.x, y: P.y, t: 0 }); P.inv = 120;
        if (S.lives <= 0) { S.dying = 45; }
      }
      S = { score: 0, lives: 3, wave: 1, over: false, t: 0, cool: 0, dying: 0, banner: 0, divT: 90, enemies: [] };
      P = { x: 74, y: H - 28, w: 11, h: 12, inv: 0 };
      spawnWave(1);
      return {
        get over() { return S.over; }, get score() { return S.score; }, get lives() { return S.lives; }, get level() { return S.wave; }, state: function () { return { S: S, P: P, bullets: bullets, eb: eb }; },
        aim: function (x, y) { S.aim = x == null ? null : { x: x, y: y }; },
        update: function (inp) {
          var i, j, e, b, k, mv, sw, alive;
          S.t++;
          for (i = 0; i < bg.length; i++) { bg[i].y += bg[i].v; if (bg[i].y > H) { bg[i].y = 0; bg[i].x = rnd(0, W); } }
          for (i = boom.length - 1; i >= 0; i--) { boom[i].t++; if (boom[i].t > 18) boom.splice(i, 1); }
          if (S.dying > 0) { S.dying--; if (S.dying === 0) S.over = true; return; }
          if (S.over) return;
          if (S.banner > 0) S.banner--;
          sw = sway();
          // the player
          mv = (inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0);
          if (!mv && S.aim) P.x = clamp(P.x + clamp(S.aim.x - P.w / 2 - P.x, -3.4, 3.4), 6, W - P.w - 6);     // 0.19.0: a finger on the screen: the ship follows it and fires
          else P.x = clamp(P.x + mv * 1.7, 6, W - P.w - 6);
          if (P.inv > 0) P.inv--;
          if (S.cool > 0) S.cool--;
          if ((inp.pressed.a || inp.held.a || S.aim) && S.cool <= 0 && bullets.length < 3) { bullets.push({ x: P.x + 5, y: P.y - 4, w: 2, h: 6 }); S.cool = 12; env.sfx('shoot'); }
          for (i = bullets.length - 1; i >= 0; i--) { bullets[i].y -= 4.2; if (bullets[i].y < -8) bullets.splice(i, 1); }
          for (i = eb.length - 1; i >= 0; i--) { b = eb[i]; b.y += b.vy; if (b.y > H + 4) { eb.splice(i, 1); continue; } if (hit(b, { x: P.x + 2, y: P.y + 1, w: P.w - 4, h: P.h - 2 })) { eb.splice(i, 1); hurt(); } }
          // the invaders
          S.divT--;
          if (S.divT <= 0) {
            alive = S.enemies.filter(function (q) { return q.state === 'form'; });
            for (k = 0; k < (S.wave >= 3 ? 2 : 1) && alive.length; k++) { e = alive.splice(ri(0, alive.length - 1), 1)[0]; e.state = 'dive'; e.t = 0; e.x0 = e.x; e.amp = ri(18, 44) * (rnd(0, 1) < 0.5 ? -1 : 1); e.sp = 1.1 + 0.08 * S.wave + rnd(0, 0.4); }
            S.divT = Math.max(26, 100 - S.wave * 9);
          }
          for (i = 0; i < S.enemies.length; i++) {
            e = S.enemies[i];
            if (e.state === 'in') { e.x = e.hx + sw; e.y += 2.2; if (e.y >= e.hy) { e.y = e.hy; e.state = 'form'; } }
            else if (e.state === 'form') { e.x = e.hx + sw; e.y = e.hy + dsin((S.t + i * 7) / 18) * 1.5; }
            else if (e.state === 'dive') {
              e.t++; e.y += e.sp; e.x = clamp(e.x0 + dsin(e.t / 22) * e.amp, 3, W - 14);
              if (e.y < P.y - 30 && rnd(0, 1) < 0.011 + 0.002 * S.wave) eb.push({ x: e.x + 4, y: e.y + 9, w: 3, h: 5, vy: 2.0 + 0.1 * S.wave });
              if (e.y > H + 12) { e.state = 'ret'; e.y = -14; }
              if (P.inv <= 0 && hit({ x: e.x + 1, y: e.y + 1, w: 9, h: 8 }, { x: P.x + 1, y: P.y + 1, w: P.w - 2, h: P.h - 2 })) { boom.push({ x: e.x, y: e.y, t: 0 }); S.enemies.splice(i, 1); i--; hurt(); continue; }
            } else if (e.state === 'ret') { e.x = e.hx + sw; e.y += 1.8; if (e.y >= e.hy) { e.y = e.hy; e.state = 'form'; } }
          }
          for (j = bullets.length - 1; j >= 0; j--) {
            for (i = 0; i < S.enemies.length; i++) {
              e = S.enemies[i];
              if (hit(bullets[j], { x: e.x + 1, y: e.y + 1, w: 9, h: 8 })) {
                S.score += FOOD[e.r].pts * (e.state === 'dive' ? 2 : 1); boom.push({ x: e.x, y: e.y, t: 0 }); env.sfx('boom'); S.enemies.splice(i, 1); bullets.splice(j, 1); break;
              }
            }
          }
          if (!S.enemies.length && S.dying === 0) { env.sfx('level'); eb.length = 0; spawnWave(S.wave + 1); }
        },
        draw: function (c) {
          var i, e, sp = spr(), f;
          R(c, '#0b0f1f', 0, 0, W, H);
          for (i = 0; i < bg.length; i++) R(c, bg[i].v > 0.45 ? '#e8eefc' : '#6b7a99', bg[i].x, bg[i].y, 1, 1);
          for (i = 0; i < S.enemies.length; i++) { e = S.enemies[i]; c.drawImage(sp.food[e.r], Math.round(e.x), Math.round(e.y)); }
          for (i = 0; i < bullets.length; i++) { R(c, '#eaffff', bullets[i].x, bullets[i].y, 2, 6); R(c, '#3dd6a0', bullets[i].x, bullets[i].y + 4, 2, 2); }
          for (i = 0; i < eb.length; i++) { R(c, '#d6e34a', eb[i].x, eb[i].y, 3, 5); R(c, '#8a9a1f', eb[i].x, eb[i].y + 3, 3, 2); }
          if (S.dying === 0 && !(P.inv > 0 && (S.t >> 2) & 1)) c.drawImage(sp.ship, Math.round(P.x), Math.round(P.y));
          for (i = 0; i < boom.length; i++) { f = boom[i].t; c.strokeStyle = f < 9 ? '#ffd24d' : '#ff7a3d'; c.lineWidth = 2; c.beginPath(); c.arc(boom[i].x + 6, boom[i].y + 5, 2 + f * 0.7, 0, 6.3); c.stroke(); }
          if (S.banner > 0) txt(c, 'WAVE ' + S.wave, W / 2, H / 2 - 20, '#ffd9a8', 12);
        }
      };
    }
  });

  // ====================================================================================== 4. SNAKE
  SIC.games.add({
    id: 'snake', title: 'SNAKE', color: '#7dffb0',
    blurb: 'The classic. Eat, grow, stay off the walls and yourself.', how: 'D-pad (or swipe the arrows) turns the snake. Gold stars are worth extra.',
    icon: function (c, w, h) { var i; R(c, '#0f1a14', 0, 0, w, h); for (i = 0; i < 7; i++) R(c, i % 2 ? '#3dd68a' : '#2fb873', 8 + i * 5, 24 - (i > 4 ? (i - 4) * 5 : 0), 5, 5); R(c, '#e5483f', w - 14, 8, 6, 6); R(c, '#5cc24a', w - 11, 6, 3, 2); },
    make: function (env) {
      var dc = dice(env), rnd = dc.rnd, ri = dc.ri;
      var CS = 8, COLS = 20, ROWS = 28, S, DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
      function free(x, y) { var i; for (i = 0; i < S.body.length; i++) if (S.body[i].x === x && S.body[i].y === y) return false; return !(S.food && S.food.x === x && S.food.y === y) && !(S.bonus && S.bonus.x === x && S.bonus.y === y); }
      function place() { var p, n = 0; do { p = { x: ri(0, COLS - 1), y: ri(0, ROWS - 1) }; n++; } while (!free(p.x, p.y) && n < 400); return p; }
      function queue(d) {
        var v = DIRS[d], last = S.q.length ? S.q[S.q.length - 1] : S.dir;
        if ((v.x === -last.x && v.y === -last.y) || (v.x === last.x && v.y === last.y)) return;
        if (S.q.length < 3) S.q.push(v);
      }
      S = { body: [{ x: 10, y: 14 }, { x: 9, y: 14 }, { x: 8, y: 14 }], dir: DIRS.right, q: [], tick: 0, speed: 10, food: null, bonus: null, score: 0, foods: 0, over: false, dying: 0, t: 0, ready: 40 };
      S.food = place();
      return {
        get over() { return S.over; }, get score() { return S.score; }, lives: null, state: function () { return S; },
        update: function (inp) {
          var hd, i, ate = false, d, D = ['up', 'down', 'left', 'right'];
          S.t++;
          if (S.dying > 0) { S.dying--; if (S.dying === 0) S.over = true; return; }
          if (S.over) return;
          for (i = 0; i < 4; i++) if (inp.pressed[D[i]]) queue(D[i]);
          if (S.ready > 0) { S.ready--; return; }
          S.tick++; if (S.tick < S.speed) return; S.tick = 0;
          if (S.q.length) S.dir = S.q.shift();
          hd = { x: S.body[0].x + S.dir.x, y: S.body[0].y + S.dir.y };
          if (hd.x < 0 || hd.y < 0 || hd.x >= COLS || hd.y >= ROWS) { S.dying = 40; env.sfx('lose'); return; }
          for (i = 0; i < S.body.length - 1; i++) if (S.body[i].x === hd.x && S.body[i].y === hd.y) { S.dying = 40; env.sfx('lose'); return; }
          S.body.unshift(hd);
          if (S.food && hd.x === S.food.x && hd.y === S.food.y) {
            S.score += 10; S.foods++; ate = true; env.sfx('coin'); S.food = place();
            if (S.foods % 5 === 0) { d = place(); S.bonus = { x: d.x, y: d.y, t: 90 }; }
            S.speed = Math.max(4, 10 - Math.floor(S.foods / 4));
          }
          else if (S.bonus && hd.x === S.bonus.x && hd.y === S.bonus.y) { S.score += 30; ate = true; S.bonus = null; env.sfx('win'); }
          if (!ate) S.body.pop();
          if (S.bonus) { S.bonus.t--; if (S.bonus.t <= 0) S.bonus = null; }
        },
        draw: function (c) {
          var i, b, x, y, hd = S.body[0], ex, ey, ee, ef;
          R(c, '#0f1a14', 0, 0, W, H);
          for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) if ((x + y) & 1) R(c, '#12201a', x * CS, y * CS, CS, CS);
          if (S.food) { x = S.food.x * CS; y = S.food.y * CS; R(c, '#e5483f', x + 1, y + 2, 6, 5); R(c, '#e5483f', x + 2, y + 1, 4, 7); R(c, '#ff9d9d', x + 2, y + 3, 1, 2); R(c, '#5cc24a', x + 4, y, 3, 2); }
          if (S.bonus) { x = S.bonus.x * CS; y = S.bonus.y * CS; if (S.bonus.t > 24 || (S.t >> 2) & 1) { R(c, '#ffd24d', x + 3, y, 2, 8); R(c, '#ffd24d', x, y + 3, 8, 2); R(c, '#fff3b0', x + 2, y + 2, 4, 4); } }
          for (i = S.body.length - 1; i >= 0; i--) { b = S.body[i]; R(c, i === 0 ? '#9dffc4' : (i & 1) ? '#3dd68a' : '#2fb873', b.x * CS, b.y * CS, CS, CS); R(c, 'rgba(0,0,0,.22)', b.x * CS, b.y * CS + CS - 1, CS, 1); R(c, 'rgba(0,0,0,.25)', b.x * CS + CS - 1, b.y * CS, 1, CS); }
          x = hd.x * CS; y = hd.y * CS;
          if (S.dir.x > 0) { ex = 5; ey = 1; ee = 5; ef = 5; } else if (S.dir.x < 0) { ex = 1; ey = 1; ee = 1; ef = 5; } else if (S.dir.y < 0) { ex = 1; ey = 1; ee = 5; ef = 1; } else { ex = 1; ey = 5; ee = 5; ef = 5; }
          R(c, '#0b1a12', x + ex, y + ey, 2, 2); R(c, '#0b1a12', x + ee, y + ef, 2, 2);
          if (S.dying > 0 && (S.dying >> 2) & 1) R(c, 'rgba(255,107,107,.35)', 0, 0, W, H);
          if (S.ready > 0) txt(c, 'READY', W / 2, H / 2 - 30, '#ffffff', 12);
        }
      };
    }
  });

  // ====================================================================================== 5. TROPHY CLIMB
  var FY = [208, 174, 140, 106, 72, 38];
  var LADDER_X = [[124, 52], [28, 100], [124, 52], [28, 100], [124, 52]];
  var CUP = ['.yyyyyyyy.', 'yyywwwyyyy', 'y.yywwyy.y', 'y.yyyyyy.y', '.yyyyyyyy.', '..yyyyyy..', '...yyyy...', '....yy....', '....yy....', '..yyyyyy..', '.dddddddd.'];
  SIC.games.sprites.cup = CUP;
  SIC.games.add({
    id: 'trophyclimb', title: 'TROPHY CLIMB', color: '#ffd24d',
    blurb: 'Climb the rack to the trophy. Hop the rolling plates.', how: 'Left / right walks, up / down on a ladder climbs, A jumps. Hop a plate for bonus points.',
    icon: function (c, w, h) { R(c, '#1a1f2e', 0, 0, w, h); R(c, '#8d97a8', 0, 14, w, 3); R(c, '#8d97a8', 0, 34, w, 3); R(c, '#cbd5e6', 36, 14, 2, 20); R(c, '#cbd5e6', 42, 14, 2, 20); for (var k = 17; k < 34; k += 4) R(c, '#cbd5e6', 36, k, 8, 1); c.drawImage(sprite(CUP, { y: '#ffd24d', w: '#fff3b0', d: '#8a6a1f' }), w - 14, 2); R(c, '#ff6b4a', 8, 26, 8, 8); R(c, '#ffb066', 10, 28, 4, 4); },
    make: function (env) {
      var dc = dice(env), rnd = dc.rnd, ri = dc.ri;
      var S, P, plates2 = [], ladders = [], cupSpr = null;
      (function () { var g, i; for (g = 0; g < 5; g++) for (i = 0; i < 2; i++) ladders.push({ g: g, x: LADDER_X[g][i] }); })();
      function ladderAt(g, x) { var i; if (g < 0 || g > 4) return null; for (i = 0; i < ladders.length; i++) if (ladders[i].g === g && Math.abs(ladders[i].x - x) <= 6) return ladders[i]; return null; }
      function respawn() { P = { x: 16, y: FY[0], f: 0, g: 0, vy: 0, air: false, climb: false, face: 1, step: 0 }; S.top = 0; plates2.length = 0; S.spawnT = 60; S.ready = 45; }
      function die() { if (S.dying) return; S.dying = 55; env.sfx('lose'); }
      S = { score: 0, lives: 3, level: 1, over: false, t: 0, dying: 0, spawnT: 60, top: 0, ready: 45 };
      respawn();
      return {
        get over() { return S.over; }, get score() { return S.score; }, get lives() { return S.lives; }, get level() { return S.level; }, state: function () { return { S: S, P: P, plates: plates2, ladders: ladders }; },
        update: function (inp) {
          var i, p, mv, l, v, pr, ph;
          S.t++;
          if (S.dying > 0) { S.dying--; if (S.dying === 0) { S.lives--; if (S.lives <= 0) S.over = true; else respawn(); } return; }
          if (S.over) return;
          if (S.ready > 0) { S.ready--; return; }
          // plates
          if (--S.spawnT <= 0) {
            v = (0.9 + 0.12 * (S.level - 1) + rnd(0, 0.3)) * (rnd(0, 1) < 0.5 ? 1 : -1);
            plates2.push({ f: ri(1, 5), x: v > 0 ? -6 : W + 6, v: v, rot: 0, scored: false });
            S.spawnT = Math.max(32, ri(70, 120) - S.level * 9);
          }
          for (i = plates2.length - 1; i >= 0; i--) { p = plates2[i]; p.x += p.v; p.rot += p.v * 0.35; if (p.x < -12 || p.x > W + 12) plates2.splice(i, 1); }
          // the lifter
          if (!P.climb) {
            mv = (inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0);
            if (mv) { P.x = clamp(P.x + mv * 1.25, 5, W - 5); P.face = mv; P.step += 0.2; }
            if (!P.air && inp.pressed.a) { P.air = true; P.vy = -3.0; env.sfx('jump'); }
            if (P.air) { P.y += P.vy; P.vy += 0.22; if (P.vy > 0 && P.y >= FY[P.f]) { P.y = FY[P.f]; P.air = false; P.vy = 0; } }
            else if (inp.held.up) { l = P.f < 5 ? ladderAt(P.f, P.x) : null; if (l) { P.climb = true; P.g = P.f; P.x = l.x; } }
            else if (inp.held.down) { l = P.f > 0 ? ladderAt(P.f - 1, P.x) : null; if (l) { P.climb = true; P.g = P.f - 1; P.x = l.x; } }
          } else {
            mv = (inp.held.down ? 1 : 0) - (inp.held.up ? 1 : 0);
            P.y += mv * 1.0; if (mv) P.step += 0.25;
            if (P.y <= FY[P.g + 1]) { P.y = FY[P.g + 1]; P.f = P.g + 1; P.climb = false; if (P.f > S.top) { S.top = P.f; S.score += 10; env.sfx('step'); } }
            else if (P.y >= FY[P.g]) { P.y = FY[P.g]; P.f = P.g; P.climb = false; }
          }
          // plates vs the lifter
          pr = { x: P.x - 3, y: P.y - 13, w: 6, h: 12 };
          for (i = 0; i < plates2.length; i++) {
            p = plates2[i]; ph = { x: p.x - 4, y: FY[p.f] - 8, w: 8, h: 8 };
            if (hit(pr, ph)) { die(); return; }
            if (!p.scored && P.air && p.f === P.f && Math.abs(p.x - P.x) < 7 && P.y < FY[p.f] - 9) { p.scored = true; S.score += 100; env.sfx('coin'); }
          }
          if (P.f === 5 && !P.climb && Math.abs(P.x - 76) < 9) { S.score += 500; S.level++; env.sfx('level'); respawn(); S.ready = 70; }
        },
        draw: function (c) {
          var i, g, f, p, a, x, y, hop;
          if (!cupSpr) cupSpr = sprite(CUP, { y: '#ffd24d', w: '#fff3b0', d: '#8a6a1f' });
          R(c, '#141826', 0, 0, W, H);
          for (i = 0; i < 12; i++) R(c, '#191e30', 0, i * 20 + 6, W, 1);
          for (g = 0; g < 5; g++) for (i = 0; i < 2; i++) {
            x = LADDER_X[g][i]; R(c, '#9db0cf', x - 5, FY[g + 1], 2, FY[g] - FY[g + 1]); R(c, '#9db0cf', x + 3, FY[g + 1], 2, FY[g] - FY[g + 1]);
            for (y = FY[g + 1] + 4; y < FY[g]; y += 5) R(c, '#cbd5e6', x - 5, y, 10, 1);
          }
          for (f = 0; f < 6; f++) { R(c, '#8d97a8', 0, FY[f], W, 4); R(c, '#cbd5e6', 0, FY[f], W, 1); R(c, '#4a5266', 0, FY[f] + 3, W, 1); for (i = 6; i < W; i += 20) R(c, '#6b7488', i, FY[f] + 1, 2, 2); }
          c.drawImage(cupSpr, 71, FY[5] - 12);
          for (i = 0; i < plates2.length; i++) {
            p = plates2[i]; x = p.x; y = FY[p.f] - 4;
            c.fillStyle = '#ff6b4a'; c.beginPath(); c.arc(Math.round(x), y, 4, 0, 6.3); c.fill();
            c.fillStyle = '#ffb066'; c.beginPath(); c.arc(Math.round(x), y, 2, 0, 6.3); c.fill();
            c.strokeStyle = '#7a2a18'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(p.rot) * 4, y + Math.sin(p.rot) * 4); c.stroke();
          }
          x = Math.round(P.x); y = Math.round(P.y); hop = P.climb ? (Math.floor(P.step) & 1) : (Math.floor(P.step) & 1);
          if (S.dying > 0) { if ((S.dying >> 2) & 1) { R(c, '#ff6b6b', x - 5, y - 8, 10, 3); R(c, '#ff6b6b', x - 1, y - 12, 3, 11); } }
          else {
            R(c, '#3a2a22', x - 3, y - 14, 6, 2); R(c, '#f1c9a0', x - 3, y - 12, 6, 3); R(c, '#ff4d6d', x - 3, y - 12, 6, 1);
            R(c, '#3dd6a0', x - 3, y - 9, 6, 5); R(c, '#f1c9a0', x - 4, y - 9, 1, P.climb ? (hop ? 2 : 4) : 3); R(c, '#f1c9a0', x + 3, y - 9, 1, P.climb ? (hop ? 4 : 2) : 3);
            R(c, '#3f8fe6', x - 3, y - 4, 6, 2); R(c, '#f1c9a0', x - 3, y - 2, 2, 2 - (hop && !P.air ? 1 : 0)); R(c, '#f1c9a0', x + 1, y - 2, 2, 2 - (!hop && !P.air ? 1 : 0));
          }
          if (S.ready > 0) txt(c, 'READY', W / 2, H / 2, '#ffffff', 12);
        }
      };
    }
  });

  // the pieces the two-player variants (sic-games2.js) draw with
  SIC.games.kit = { W: W, H: H, R: R, txt: txt, hit: hit, dice: dice, dsin: dsin, clamp: clamp, sprite: sprite, stars: stars, bell: bell, plates: plates, jogger: jogger, vehicle: vehicle, board: board,
    FOOD: FOOD, SHIP: SHIP, PAL_SHIP: PAL_SHIP, CUP: CUP, FY: FY, LADDER_X: LADDER_X };
})();
