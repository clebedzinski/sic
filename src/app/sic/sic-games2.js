/* ============================================================================================
   SIC games, two-player variants (v0.6.2): the five Retro Rest cartridges with TWO players on the screen at once.
   Each game gets make2(env) -> { update(inp1, inp2), draw(ctx), over, score, scores(), livesOf(), winner(), players: 2 }.
   The rules, speeds and artwork are the one-player game's; what changes is that both players share the same world:
     FLYWEIGHT      two winged dumbbells fly the same plate stacks (tap the left half of the screen / the right half)
     CROSS TRAINER  two joggers cross the same road and pool; whoever gets a locker first fills it
     CHEAT DAY      two protein-shot ships hold off the same junk-food wave (their own lives and scores)
     SNAKE          two snakes on one board; walls, yourself and the other snake all hurt
     TROPHY CLIMB   a race to the trophy: the first lifter to reach it scores the round
   Everyone keeps their own score (and lives where the game has them); a game ends when both players are out, and
   the higher score wins. Player 2 is the pink one.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, K = SIC.games.kit, W = K.W, H = K.H;
  var R = K.R, txt = K.txt, hit = K.hit, clamp = K.clamp, sprite = K.sprite;     // (rnd / ri come from K.dice(env) inside each game: see sic-games.js)
  var TAG = ['#ffd24d', '#ff8fd0'];                            // the little "1" and "2" over each player
  var BELL2 = { a: '#ff9bd0', b: '#e0529c', c: '#7a1d4d' }, JOG2 = { s: '#ff8fd0', d: '#d4609f', sh: '#8a5df0', hb: '#ffd24d' };
  function tag(c, i, x, y) { txt(c, String(i + 1), x, Math.max(5, y), TAG[i], 8); }
  function pick(a, b) { return a === b ? 0 : a > b ? 1 : 2; }

  // ====================================================================================== 1. FLYWEIGHT
  function flyweight2(env) {
    var dc = K.dice(env), rnd = dc.rnd, ri = dc.ri;
    var BW = 15, BH = 10, PW = 24, GH = 20, SPACING = 80, XS = [32, 62], GO = 150, S, B;          // (GO: ticks of "get ready" when two phones play: nobody has to tap through the title)
    function addPipe(x) { S.pipes.push({ x: x, top: ri(30, H - GH - 28 - S.gap), gap: S.gap, passed: [false, false] }); }
    function die(b) { if (b.dead) return; b.dead = true; b.vy = -1.6; env.sfx('hit'); }
    S = { t: 0, started: false, pipes: [], gap: 64, speed: 1.3, gx: 0, over: false };
    B = [0, 1].map(function (i) { return { x: XS[i], y: 96, vy: 0, dead: false, deadT: 0, score: 0 }; });
    return {
      players: 2,
      get over() { return S.over; }, get score() { return Math.max(B[0].score, B[1].score); }, lives: null,
      scores: function () { return [B[0].score, B[1].score]; }, livesOf: function () { return [null, null]; }, winner: function () { return pick(B[0].score, B[1].score); },
      state: function () { return { S: S, B: B }; },
      update: function (i1, i2) {
        var I = [i1, i2], i, k, b, p, last, pr, m;
        S.t++;
        if (!S.started) {
          for (i = 0; i < 2; i++) B[i].y = 96 + K.dsin(S.t / 9 + i * 2) * 5;
          if (env.net ? S.t >= GO : (i1.pressed.a || i2.pressed.a)) { S.started = true; addPipe(W + 30); B[0].vy = B[1].vy = -3.0; env.sfx('flap'); }   // (two phones: the count runs on the shared tick, so both start together)
          return;
        }
        if (!B[0].dead || !B[1].dead) {                                         // the stacks keep coming while anyone is still flying
          S.gx = (S.gx + S.speed) % 16;
          for (k = 0; k < S.pipes.length; k++) S.pipes[k].x -= S.speed;
          last = S.pipes[S.pipes.length - 1];
          if (last && last.x <= W - SPACING) addPipe(last.x + SPACING);
          while (S.pipes.length && S.pipes[0].x < -PW - 4) S.pipes.shift();
        }
        for (i = 0; i < 2; i++) {
          b = B[i];
          if (!b.dead && I[i].pressed.a) { b.vy = -3.0; env.sfx('flap'); }
          b.vy = Math.min(4, b.vy + 0.2); b.y += b.vy;
          if (b.y < 0) { b.y = 0; if (b.vy < 0) b.vy = 0; }
          if (b.dead) { if (b.y + BH >= H - GH) { b.y = H - GH - BH; b.vy = 0; b.deadT++; } continue; }
          pr = { x: b.x + 2, y: b.y + 2, w: BW - 4, h: BH - 3 };
          for (k = 0; k < S.pipes.length && !b.dead; k++) {
            p = S.pipes[k];
            if (!p.passed[i] && p.x + PW < b.x) { p.passed[i] = true; b.score++; env.sfx('score'); }
            if (hit(pr, { x: p.x, y: 0, w: PW, h: p.top }) || hit(pr, { x: p.x, y: p.top + p.gap, w: PW, h: H })) die(b);
          }
          if (!b.dead && b.y + BH >= H - GH) { b.y = H - GH - BH; die(b); }
        }
        m = Math.max(B[0].score, B[1].score);
        S.gap = Math.max(46, 64 - 2 * Math.floor(m / 4)); S.speed = Math.min(2.1, 1.3 + m * 0.014);
        if (B[0].dead && B[1].dead && B[0].deadT > 36 && B[1].deadT > 36) S.over = true;
      },
      draw: function (c) {
        var g = c.createLinearGradient(0, 0, 0, H), i, p, b;
        g.addColorStop(0, '#1b1f4b'); g.addColorStop(0.55, '#6b2f7a'); g.addColorStop(1, '#ff7a59'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        for (i = 0; i < 18; i++) R(c, 'rgba(255,255,255,.55)', (i * 53) % W, (i * 31) % 110, 1, 1);
        for (i = 0; i < S.pipes.length; i++) { p = S.pipes[i]; K.plates(c, p.x, 0, p.top, true); K.plates(c, p.x, p.top + p.gap, H - GH, false); }
        R(c, '#262b3a', 0, H - GH, W, GH); R(c, '#3dd6a0', 0, H - GH, W, 2);
        for (i = -1; i < 11; i++) R(c, '#323a4e', i * 16 - S.gx, H - GH + 8, 8, 3);
        for (i = 1; i >= 0; i--) {
          b = B[i]; K.bell(c, b.x, b.y, S.started && !b.dead && ((S.t >> 2) & 1) ? 1 : (S.started && b.vy < 0 ? 1 : 0), i ? BELL2 : null);
          if (!b.dead) tag(c, i, b.x + 7, b.y - 8);
        }
        if (!S.started && env.net) { txt(c, 'GET READY', W / 2, 72, '#ffffff', 9); txt(c, String(Math.max(1, Math.ceil((GO - S.t) / 50))), W / 2, 124, '#ffd24d', 16); }
        if (!S.started) { txt(c, 'FLYWEIGHT', W / 2, 52, '#ffd9a8', 14); txt(c, env.net ? 'TWO PHONES' : 'TWO PLAYERS', W / 2, 142, '#ffffff', 9); txt(c, typeof env.you === 'number' ? 'YOU ARE ' + (env.you + 1) + (env.you ? ' (PINK)' : '') + ': TAP TO FLAP' : '1: TAP LEFT   2: TAP RIGHT', W / 2, 152, '#ffffff', 7); }
      }
    };
  }

  // ====================================================================================== 2. CROSS TRAINER
  function crosstrainer2(env) {
    var dc = K.dice(env), rnd = dc.rnd, ri = dc.ri;
    var T = 16, ROWS = 14, SLOTS = [1, 3, 5, 7, 9], STARTX = [48, 96], D = ['up', 'down', 'left', 'right'], S, PL, lanes;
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
    function respawn(p, i) { p.x = STARTX[i]; p.row = 13; p.hop = 0; p.dead = 0; p.kind = ''; p.maxRow = 13; p.time = 1800; }
    function die(p, kind) { if (p.dead || p.out) return; p.dead = 55; p.kind = kind; env.sfx('lose'); }
    function move(p, dx, dy) {
      var nr = p.row + dy;
      if (p.dead || p.out || nr < 0 || nr > ROWS - 1) return;
      p.x = clamp(p.x + dx * T, 0, W - T); p.row = nr; p.hop = 4; env.sfx('hop');
      if (nr < p.maxRow) { p.maxRow = nr; p.score += 10; }
    }
    function goal(p, i) {
      var col = Math.round(p.x / T), idx = SLOTS.indexOf(col), n, all = true;
      if (idx >= 0 && !S.slots[idx] && Math.abs(p.x - col * T) <= 7) {
        S.slots[idx] = i + 1; p.score += 50 + Math.floor(p.time / 60) * 5; env.sfx('win');
        for (n = 0; n < SLOTS.length; n++) if (!S.slots[n]) all = false;
        if (all) {
          S.level++; p.score += 200; S.slots = [0, 0, 0, 0, 0]; lanes = build(S.level); env.sfx('level');
          PL.forEach(function (q, j) { if (q !== p && !q.out && !q.dead) respawn(q, j); });
        }
        respawn(p, i);
      } else die(p, 'wall');
    }
    S = { level: 1, slots: [0, 0, 0, 0, 0], over: false, t: 0, ready: 50 };
    PL = [0, 1].map(function (i) { var p = { score: 0, lives: 3, out: false, rep: { up: 0, down: 0, left: 0, right: 0 } }; respawn(p, i); return p; });
    lanes = build(1);
    return {
      players: 2,
      get over() { return S.over; }, get score() { return Math.max(PL[0].score, PL[1].score); }, get lives() { return Math.max(PL[0].lives, PL[1].lives); }, get level() { return S.level; },
      scores: function () { return [PL[0].score, PL[1].score]; }, livesOf: function () { return [Math.max(0, PL[0].lives), Math.max(0, PL[1].lives)]; }, winner: function () { return pick(PL[0].score, PL[1].score); },
      state: function () { return { S: S, PL: PL, lanes: lanes }; },
      update: function (i1, i2) {
        var I = [i1, i2], i, j, n, l, it, p, pr, d, cx, found;
        S.t++;
        for (i = 0; i < lanes.length; i++) { l = lanes[i]; for (j = 0; j < l.items.length; j++) { it = l.items[j]; it.x += l.v; if (l.v > 0 && it.x > W + 40) it.x -= l.len; else if (l.v < 0 && it.x + it.w < -40) it.x += l.len; } }
        if (S.over) return;
        if (S.ready > 0) { S.ready--; return; }
        for (n = 0; n < 2; n++) {
          p = PL[n]; if (p.out) continue;
          if (p.dead) { p.dead--; if (p.dead === 0) { p.lives--; if (p.lives <= 0) p.out = true; else respawn(p, n); } continue; }
          if (p.hop > 0) p.hop--;
          for (i = 0; i < 4; i++) {
            d = D[i];
            if (I[n].pressed[d]) { move(p, d === 'left' ? -1 : d === 'right' ? 1 : 0, d === 'up' ? -1 : d === 'down' ? 1 : 0); p.rep[d] = 16; }
            else if (I[n].held[d]) { if (--p.rep[d] <= 0) { move(p, d === 'left' ? -1 : d === 'right' ? 1 : 0, d === 'up' ? -1 : d === 'down' ? 1 : 0); p.rep[d] = 8; } }
            else p.rep[d] = 0;
          }
          if (p.dead) continue;
          l = lanes[p.row]; pr = { x: p.x + 3, y: p.row * T + 3, w: 10, h: 10 };
          if (l.kind === 'road') { for (j = 0; j < l.items.length; j++) { it = l.items[j]; if (hit(pr, { x: it.x + 1, y: p.row * T + 3, w: it.w - 2, h: 10 })) { die(p, 'hit'); break; } } }
          else if (l.kind === 'pool') {
            cx = p.x + T / 2; found = false;
            for (j = 0; j < l.items.length; j++) { it = l.items[j]; if (cx >= it.x + 1 && cx <= it.x + it.w - 1) { found = true; break; } }
            if (found) { p.x += l.v; if (p.x < -6 || p.x > W - T + 6) die(p, 'splash'); } else die(p, 'splash');
          } else if (l.kind === 'goal') goal(p, n);
          if (!p.dead && !p.out) { p.time--; if (p.time <= 0) die(p, 'time'); }
        }
        if (PL[0].out && PL[1].out) S.over = true;
      },
      draw: function (c) {
        var r, l, y, i, k, it, dirv, n, p, own;
        for (r = 0; r < ROWS; r++) {
          l = lanes[r]; y = r * T;
          if (l.kind === 'goal') {
            R(c, '#2b3350', 0, y, W, T);
            for (i = 0; i < 10; i++) {
              if (i % 2 === 0) { R(c, '#3a4670', i * T + 1, y + 1, T - 2, T - 2); R(c, '#232b45', i * T + 4, y + 4, 8, 1); R(c, '#232b45', i * T + 4, y + 6, 8, 1); R(c, '#232b45', i * T + 4, y + 8, 8, 1); }
              else {
                R(c, '#0d1020', i * T + 1, y + 1, T - 2, T - 2); own = S.slots[(i - 1) / 2];
                if (own) { R(c, own === 2 ? '#ff8fd0' : '#3dd6a0', i * T + 3, y + 6, 10, 7); R(c, own === 2 ? '#d4609f' : '#2aa57c', i * T + 3, y + 11, 10, 2); R(c, '#e8eefc', i * T + 6, y + 3, 4, 3); }
              }
            }
          } else if (l.kind === 'pool') {
            R(c, '#16508f', 0, y, W, T);
            for (k = 0; k < 7; k++) R(c, '#2a78c4', ((k * 41 + S.t * (l.v > 0 ? 0.35 : -0.35)) % W + W) % W, y + 3 + (k % 3) * 4, 9, 1);
            for (k = 0; k < W; k += 8) { R(c, (k >> 3) & 1 ? '#ff6b6b' : '#f1f5ff', k, y, 8, 1); R(c, (k >> 3) & 1 ? '#f1f5ff' : '#ff6b6b', k, y + T - 1, 8, 1); }
            for (i = 0; i < l.items.length; i++) K.board(c, l.items[i], y);
          } else if (l.kind === 'road') {
            R(c, '#262a35', 0, y, W, T); for (k = 0; k < W; k += 16) R(c, '#caa83a', k, y + T - 1, 8, 1);
            dirv = l.v > 0 ? 1 : -1; for (i = 0; i < l.items.length; i++) K.vehicle(c, l.items[i], y, dirv);
          } else {
            R(c, '#3a3f52', 0, y, W, T); for (k = 0; k < 10; k++) { if ((k + r) & 1) R(c, '#434960', k * T, y, T, T); }
          }
        }
        for (n = 1; n >= 0; n--) {
          p = PL[n]; if (p.out) continue;
          y = p.row * T;
          if (p.dead) {
            if (p.kind === 'splash') { c.strokeStyle = '#bfe3ff'; c.lineWidth = 1; c.beginPath(); c.arc(p.x + 8, y + 8, 3 + (55 - p.dead) / 5, 0, 6.3); c.stroke(); R(c, '#bfe3ff', p.x + 3 + ((p.dead * 3) % 9), y + 4 - ((55 - p.dead) >> 3), 2, 2); }
            else { R(c, '#ff6b6b', p.x + 2, y + 6, 12, 3); R(c, '#ff6b6b', p.x + 6, y + 2, 4, 11); R(c, '#ffd0d0', p.x + 7, y + 7, 2, 1); }
          } else { K.jogger(c, p.x + 3, y + 1 - (p.hop > 0 ? 2 : 0), (S.t >> 3) & 1, n ? JOG2 : null); tag(c, n, p.x + 8, y - 5); }
        }
        R(c, '#10141f', 0, H - 4, W, 4);
        for (n = 0; n < 2; n++) if (!PL[n].out) R(c, PL[n].time < 420 ? '#ff6b6b' : n ? '#ff8fd0' : '#3dd6a0', 0, H - 4 + n * 2, Math.max(0, W * PL[n].time / 1800), 2);
        if (S.ready > 0) txt(c, 'READY', W / 2, H / 2, '#ffffff', 12);
      }
    };
  }

  // ====================================================================================== 3. CHEAT DAY
  function cheatday2(env) {
    var dc = K.dice(env), rnd = dc.rnd, ri = dc.ri;
    var S, PL, bullets = [], eb = [], boom = [], bg = K.stars(36, rnd), COLS = 8, ROWS = 4, CW = 16, CH = 13, OX = 14, OY = 26, FOOD = K.FOOD, FS = null;
    var PAL2 = { r: '#ffd24d', w: '#eaf2ff', c: '#ff8fd0', b: '#c04df0', d: '#9db0cf' };
    function spr() { if (!FS) FS = { s: [sprite(K.SHIP, K.PAL_SHIP), sprite(K.SHIP, PAL2)], food: FOOD.map(function (f) { return sprite(f.rows, f.pal); }) }; return FS; }
    function spawnWave(n) {
      var r, c2; S.enemies = [];
      for (r = 0; r < ROWS; r++) for (c2 = 0; c2 < COLS; c2++) S.enemies.push({ r: r, hx: OX + c2 * CW, hy: OY + r * CH, x: OX + c2 * CW, y: -14 - r * 10, state: 'in', t: 0, amp: 0, x0: 0, sp: 0 });
      S.divT = 90; S.wave = n; S.banner = 80;
    }
    function sway() { return K.dsin(S.t / 55) * 12; }
    function hurt(p) {
      if (p.inv > 0 || p.out || p.dying) return;
      p.lives--; env.sfx('boom'); boom.push({ x: p.x, y: p.y, t: 0 }); p.inv = 120;
      if (p.lives <= 0) p.dying = 45;
    }
    function ship(x) { return { x: x, y: H - 28, w: 11, h: 12, inv: 0, lives: 3, score: 0, cool: 0, dying: 0, out: false }; }
    S = { wave: 1, over: false, t: 0, banner: 0, divT: 90, enemies: [] };
    PL = [ship(40), ship(109)];
    spawnWave(1);
    return {
      players: 2,
      get over() { return S.over; }, get score() { return Math.max(PL[0].score, PL[1].score); }, get lives() { return Math.max(PL[0].lives, PL[1].lives); }, get level() { return S.wave; },
      scores: function () { return [PL[0].score, PL[1].score]; }, livesOf: function () { return [Math.max(0, PL[0].lives), Math.max(0, PL[1].lives)]; }, winner: function () { return pick(PL[0].score, PL[1].score); },
      state: function () { return { S: S, PL: PL, bullets: bullets, eb: eb }; },
      update: function (i1, i2) {
        var I = [i1, i2], i, j, k, n, e, b, p, mv, sw, alive, mine, got, pr;
        S.t++;
        for (i = 0; i < bg.length; i++) { bg[i].y += bg[i].v; if (bg[i].y > H) { bg[i].y = 0; bg[i].x = rnd(0, W); } }
        for (i = boom.length - 1; i >= 0; i--) { boom[i].t++; if (boom[i].t > 18) boom.splice(i, 1); }
        if (S.over) return;
        if (S.banner > 0) S.banner--;
        sw = sway();
        for (n = 0; n < 2; n++) {
          p = PL[n]; if (p.out) continue;
          if (p.dying > 0) { p.dying--; if (p.dying === 0) p.out = true; continue; }
          mv = (I[n].held.right ? 1 : 0) - (I[n].held.left ? 1 : 0); p.x = clamp(p.x + mv * 1.7, 6, W - p.w - 6);
          if (p.inv > 0) p.inv--;
          if (p.cool > 0) p.cool--;
          mine = 0; for (i = 0; i < bullets.length; i++) if (bullets[i].o === n) mine++;
          if ((I[n].pressed.a || I[n].held.a) && p.cool <= 0 && mine < 3) { bullets.push({ x: p.x + 5, y: p.y - 4, w: 2, h: 6, o: n }); p.cool = 12; env.sfx('shoot'); }
        }
        if (PL[0].out && PL[1].out) { S.over = true; return; }
        for (i = bullets.length - 1; i >= 0; i--) { bullets[i].y -= 4.2; if (bullets[i].y < -8) bullets.splice(i, 1); }
        for (i = eb.length - 1; i >= 0; i--) {
          b = eb[i]; b.y += b.vy; if (b.y > H + 4) { eb.splice(i, 1); continue; }
          for (n = 0; n < 2; n++) { p = PL[n]; if (!p.out && !p.dying && hit(b, { x: p.x + 2, y: p.y + 1, w: p.w - 4, h: p.h - 2 })) { eb.splice(i, 1); hurt(p); break; } }
        }
        S.divT--;
        if (S.divT <= 0) {
          alive = S.enemies.filter(function (q) { return q.state === 'form'; });
          for (k = 0; k < (S.wave >= 3 ? 2 : 1) && alive.length; k++) { e = alive.splice(ri(0, alive.length - 1), 1)[0]; e.state = 'dive'; e.t = 0; e.x0 = e.x; e.amp = ri(18, 44) * (rnd(0, 1) < 0.5 ? -1 : 1); e.sp = 1.1 + 0.08 * S.wave + rnd(0, 0.4); }
          S.divT = Math.max(26, 100 - S.wave * 9);
        }
        for (i = 0; i < S.enemies.length; i++) {
          e = S.enemies[i];
          if (e.state === 'in') { e.x = e.hx + sw; e.y += 2.2; if (e.y >= e.hy) { e.y = e.hy; e.state = 'form'; } }
          else if (e.state === 'form') { e.x = e.hx + sw; e.y = e.hy + K.dsin((S.t + i * 7) / 18) * 1.5; }
          else if (e.state === 'dive') {
            e.t++; e.y += e.sp; e.x = clamp(e.x0 + K.dsin(e.t / 22) * e.amp, 3, W - 14);
            if (e.y < PL[0].y - 30 && rnd(0, 1) < 0.011 + 0.002 * S.wave) eb.push({ x: e.x + 4, y: e.y + 9, w: 3, h: 5, vy: 2.0 + 0.1 * S.wave });
            if (e.y > H + 12) { e.state = 'ret'; e.y = -14; }
            got = false; pr = { x: e.x + 1, y: e.y + 1, w: 9, h: 8 };
            for (n = 0; n < 2 && !got; n++) {
              p = PL[n];
              if (!p.out && !p.dying && p.inv <= 0 && hit(pr, { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 })) { boom.push({ x: e.x, y: e.y, t: 0 }); S.enemies.splice(i, 1); i--; hurt(p); got = true; }
            }
            if (got) continue;
          } else if (e.state === 'ret') { e.x = e.hx + sw; e.y += 1.8; if (e.y >= e.hy) { e.y = e.hy; e.state = 'form'; } }
        }
        for (j = bullets.length - 1; j >= 0; j--) {
          for (i = 0; i < S.enemies.length; i++) {
            e = S.enemies[i];
            if (hit(bullets[j], { x: e.x + 1, y: e.y + 1, w: 9, h: 8 })) {
              PL[bullets[j].o].score += FOOD[e.r].pts * (e.state === 'dive' ? 2 : 1); boom.push({ x: e.x, y: e.y, t: 0 }); env.sfx('boom'); S.enemies.splice(i, 1); bullets.splice(j, 1); break;
            }
          }
        }
        if (!S.enemies.length) { env.sfx('level'); eb.length = 0; spawnWave(S.wave + 1); }
      },
      draw: function (c) {
        var i, n, e, p, sp = spr(), f;
        R(c, '#0b0f1f', 0, 0, W, H);
        for (i = 0; i < bg.length; i++) R(c, bg[i].v > 0.45 ? '#e8eefc' : '#6b7a99', bg[i].x, bg[i].y, 1, 1);
        for (i = 0; i < S.enemies.length; i++) { e = S.enemies[i]; c.drawImage(sp.food[e.r], Math.round(e.x), Math.round(e.y)); }
        for (i = 0; i < bullets.length; i++) { n = bullets[i].o; R(c, n ? '#ffe0f3' : '#eaffff', bullets[i].x, bullets[i].y, 2, 6); R(c, n ? '#ff8fd0' : '#3dd6a0', bullets[i].x, bullets[i].y + 4, 2, 2); }
        for (i = 0; i < eb.length; i++) { R(c, '#d6e34a', eb[i].x, eb[i].y, 3, 5); R(c, '#8a9a1f', eb[i].x, eb[i].y + 3, 3, 2); }
        for (n = 1; n >= 0; n--) {
          p = PL[n];
          if (!p.out && !p.dying && !(p.inv > 0 && (S.t >> 2) & 1)) { c.drawImage(sp.s[n], Math.round(p.x), Math.round(p.y)); tag(c, n, p.x + 6, p.y + 20); }
        }
        for (i = 0; i < boom.length; i++) { f = boom[i].t; c.strokeStyle = f < 9 ? '#ffd24d' : '#ff7a3d'; c.lineWidth = 2; c.beginPath(); c.arc(boom[i].x + 6, boom[i].y + 5, 2 + f * 0.7, 0, 6.3); c.stroke(); }
        if (S.banner > 0) txt(c, 'WAVE ' + S.wave, W / 2, H / 2 - 20, '#ffd9a8', 12);
      }
    };
  }

  // ====================================================================================== 4. SNAKE
  function snake2(env) {
    var dc = K.dice(env), rnd = dc.rnd, ri = dc.ri;
    var CS = 8, COLS = 20, ROWS = 28, S, SN, DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }, D = ['up', 'down', 'left', 'right'];
    var COL = [{ head: '#9dffc4', a: '#3dd68a', b: '#2fb873' }, { head: '#ffc2e6', a: '#ff8fd0', b: '#d4609f' }];
    function onSnake(x, y) { var n, i, b; for (n = 0; n < 2; n++) { b = SN[n].body; if (SN[n].dead) continue; for (i = 0; i < b.length; i++) if (b[i].x === x && b[i].y === y) return true; } return false; }
    function free(x, y) { return !onSnake(x, y) && !(S.food && S.food.x === x && S.food.y === y) && !(S.bonus && S.bonus.x === x && S.bonus.y === y); }
    function place() { var p, n = 0; do { p = { x: ri(0, COLS - 1), y: ri(0, ROWS - 1) }; n++; } while (!free(p.x, p.y) && n < 400); return p; }
    function queue(sn, d) {
      var v = DIRS[d], last = sn.q.length ? sn.q[sn.q.length - 1] : sn.dir;
      if ((v.x === -last.x && v.y === -last.y) || (v.x === last.x && v.y === last.y)) return;
      if (sn.q.length < 3) sn.q.push(v);
    }
    function mk(body, dir) { return { body: body, dir: dir, q: [], score: 0, dead: false, dying: 0 }; }
    SN = [mk([{ x: 6, y: 8 }, { x: 5, y: 8 }, { x: 4, y: 8 }], DIRS.right), mk([{ x: 13, y: 20 }, { x: 14, y: 20 }, { x: 15, y: 20 }], DIRS.left)];
    S = { tick: 0, speed: 10, food: null, bonus: null, foods: 0, over: false, t: 0, ready: 40 };
    S.food = place();
    return {
      players: 2,
      get over() { return S.over; }, get score() { return Math.max(SN[0].score, SN[1].score); }, lives: null,
      scores: function () { return [SN[0].score, SN[1].score]; }, livesOf: function () { return [null, null]; }, winner: function () { return pick(SN[0].score, SN[1].score); },
      state: function () { return { S: S, SN: SN }; },
      update: function (i1, i2) {
        var I = [i1, i2], n, i, j, sn, o, heads = [null, null], kill = [false, false], ate, hd;
        S.t++;
        for (n = 0; n < 2; n++) { sn = SN[n]; if (sn.dying > 0) { sn.dying--; if (sn.dying === 0) sn.dead = true; } }
        if (SN[0].dead && SN[1].dead) S.over = true;
        if (S.over) return;
        for (n = 0; n < 2; n++) { sn = SN[n]; if (sn.dead || sn.dying) continue; for (i = 0; i < 4; i++) if (I[n].pressed[D[i]]) queue(sn, D[i]); }
        if (S.ready > 0) { S.ready--; return; }
        S.tick++; if (S.tick < S.speed) return; S.tick = 0;
        for (n = 0; n < 2; n++) { sn = SN[n]; if (sn.dead || sn.dying) continue; if (sn.q.length) sn.dir = sn.q.shift(); heads[n] = { x: sn.body[0].x + sn.dir.x, y: sn.body[0].y + sn.dir.y }; }
        for (n = 0; n < 2; n++) {
          hd = heads[n]; if (!hd) continue; sn = SN[n]; o = SN[1 - n];
          if (hd.x < 0 || hd.y < 0 || hd.x >= COLS || hd.y >= ROWS) kill[n] = true;
          for (i = 0; i < sn.body.length - 1 && !kill[n]; i++) if (sn.body[i].x === hd.x && sn.body[i].y === hd.y) kill[n] = true;
          if (!o.dead) for (j = 0; j < o.body.length - (o.dying ? 0 : 1) && !kill[n]; j++) if (o.body[j].x === hd.x && o.body[j].y === hd.y) kill[n] = true;
          if (heads[1 - n] && heads[1 - n].x === hd.x && heads[1 - n].y === hd.y) kill[n] = true;                 // head on head: both lose
        }
        for (n = 0; n < 2; n++) if (kill[n]) { SN[n].dying = 40; heads[n] = null; env.sfx('lose'); }
        for (n = 0; n < 2; n++) if (heads[n]) SN[n].body.unshift(heads[n]);
        for (n = 0; n < 2; n++) {
          hd = heads[n]; if (!hd) continue; sn = SN[n]; ate = false;
          if (S.food && hd.x === S.food.x && hd.y === S.food.y) {
            sn.score += 10; S.foods++; ate = true; env.sfx('coin'); S.food = null;
            if (S.foods % 5 === 0) S.bonus = { x: -1, y: -1, t: 90, pending: true };
            S.speed = Math.max(4, 10 - Math.floor(S.foods / 4));
          } else if (S.bonus && !S.bonus.pending && hd.x === S.bonus.x && hd.y === S.bonus.y) { sn.score += 30; ate = true; S.bonus = null; env.sfx('win'); }
          if (!ate) sn.body.pop();
        }
        if (!S.food) S.food = place();
        if (S.bonus && S.bonus.pending) { S.bonus.pending = false; var q = place(); S.bonus.x = q.x; S.bonus.y = q.y; }
        if (S.bonus) { S.bonus.t--; if (S.bonus.t <= 0) S.bonus = null; }
      },
      draw: function (c) {
        var i, n, b, x, y, hd, sn, ex, ey, ee, ef, cl;
        R(c, '#0f1a14', 0, 0, W, H);
        for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) if ((x + y) & 1) R(c, '#12201a', x * CS, y * CS, CS, CS);
        if (S.food) { x = S.food.x * CS; y = S.food.y * CS; R(c, '#e5483f', x + 1, y + 2, 6, 5); R(c, '#e5483f', x + 2, y + 1, 4, 7); R(c, '#ff9d9d', x + 2, y + 3, 1, 2); R(c, '#5cc24a', x + 4, y, 3, 2); }
        if (S.bonus && !S.bonus.pending) { x = S.bonus.x * CS; y = S.bonus.y * CS; if (S.bonus.t > 24 || (S.t >> 2) & 1) { R(c, '#ffd24d', x + 3, y, 2, 8); R(c, '#ffd24d', x, y + 3, 8, 2); R(c, '#fff3b0', x + 2, y + 2, 4, 4); } }
        for (n = 0; n < 2; n++) {
          sn = SN[n]; cl = COL[n];
          if (sn.dead || (sn.dying && (sn.dying >> 2) & 1)) continue;
          for (i = sn.body.length - 1; i >= 0; i--) { b = sn.body[i]; R(c, i === 0 ? cl.head : (i & 1) ? cl.a : cl.b, b.x * CS, b.y * CS, CS, CS); R(c, 'rgba(0,0,0,.22)', b.x * CS, b.y * CS + CS - 1, CS, 1); R(c, 'rgba(0,0,0,.25)', b.x * CS + CS - 1, b.y * CS, 1, CS); }
          hd = sn.body[0]; x = hd.x * CS; y = hd.y * CS;
          if (sn.dir.x > 0) { ex = 5; ey = 1; ee = 5; ef = 5; } else if (sn.dir.x < 0) { ex = 1; ey = 1; ee = 1; ef = 5; } else if (sn.dir.y < 0) { ex = 1; ey = 1; ee = 5; ef = 1; } else { ex = 1; ey = 5; ee = 5; ef = 5; }
          R(c, '#0b1a12', x + ex, y + ey, 2, 2); R(c, '#0b1a12', x + ee, y + ef, 2, 2);
          if (!sn.dying && S.ready > 0) tag(c, n, x + 4, y - 6);
        }
        if (S.ready > 0) txt(c, 'READY', W / 2, H / 2 - 30, '#ffffff', 12);
      }
    };
  }

  // ====================================================================================== 5. TROPHY CLIMB
  function trophyclimb2(env) {
    var dc = K.dice(env), rnd = dc.rnd, ri = dc.ri;
    var FY = K.FY, LADDER_X = K.LADDER_X, S, PL, plates2 = [], ladders = [], cupSpr = null;
    (function () { var g, i; for (g = 0; g < 5; g++) for (i = 0; i < 2; i++) ladders.push({ g: g, x: LADDER_X[g][i] }); })();
    function ladderAt(g, x) { var i; if (g < 0 || g > 4) return null; for (i = 0; i < ladders.length; i++) if (ladders[i].g === g && Math.abs(ladders[i].x - x) <= 6) return ladders[i]; return null; }
    function reset(p, i) { p.x = 14 + i * 22; p.y = FY[0]; p.f = 0; p.g = 0; p.vy = 0; p.air = false; p.climb = false; p.face = 1; p.step = 0; p.top = 0; }
    function round() { plates2.length = 0; S.spawnT = 60; S.ready = 70; PL.forEach(function (p, i) { if (!p.out) { reset(p, i); p.dying = 0; p.inv = 40; } }); }
    function lifter(c, p, n) {
      var x = Math.round(p.x), y = Math.round(p.y), hop = Math.floor(p.step) & 1, shirt = n ? '#ff8fd0' : '#3dd6a0', shorts = n ? '#8a5df0' : '#3f8fe6', band = n ? '#ffd24d' : '#ff4d6d';
      if (p.out) return;
      if (p.dying > 0) { if ((p.dying >> 2) & 1) { R(c, '#ff6b6b', x - 5, y - 8, 10, 3); R(c, '#ff6b6b', x - 1, y - 12, 3, 11); } return; }
      if (p.inv > 0 && (p.inv >> 2) & 1) return;
      R(c, '#3a2a22', x - 3, y - 14, 6, 2); R(c, '#f1c9a0', x - 3, y - 12, 6, 3); R(c, band, x - 3, y - 12, 6, 1);
      R(c, shirt, x - 3, y - 9, 6, 5); R(c, '#f1c9a0', x - 4, y - 9, 1, p.climb ? (hop ? 2 : 4) : 3); R(c, '#f1c9a0', x + 3, y - 9, 1, p.climb ? (hop ? 4 : 2) : 3);
      R(c, shorts, x - 3, y - 4, 6, 2); R(c, '#f1c9a0', x - 3, y - 2, 2, 2 - (hop && !p.air ? 1 : 0)); R(c, '#f1c9a0', x + 1, y - 2, 2, 2 - (!hop && !p.air ? 1 : 0));
      tag(c, n, x, y - 19);
    }
    S = { level: 1, over: false, t: 0, spawnT: 60, ready: 45, banner: '', bannerT: 0 };
    PL = [0, 1].map(function (i) { var p = { lives: 3, score: 0, dying: 0, inv: 0, out: false }; reset(p, i); return p; });
    return {
      players: 2,
      get over() { return S.over; }, get score() { return Math.max(PL[0].score, PL[1].score); }, get lives() { return Math.max(PL[0].lives, PL[1].lives); }, get level() { return S.level; },
      scores: function () { return [PL[0].score, PL[1].score]; }, livesOf: function () { return [Math.max(0, PL[0].lives), Math.max(0, PL[1].lives)]; }, winner: function () { return pick(PL[0].score, PL[1].score); },
      state: function () { return { S: S, PL: PL, plates: plates2, ladders: ladders }; },
      update: function (i1, i2) {
        var I = [i1, i2], i, n, p, mv, l, v, pr, ph, q;
        S.t++;
        if (S.bannerT > 0) S.bannerT--;
        if (S.over) return;
        if (S.ready > 0) { S.ready--; return; }
        if (--S.spawnT <= 0) {
          v = (0.9 + 0.12 * (S.level - 1) + rnd(0, 0.3)) * (rnd(0, 1) < 0.5 ? 1 : -1);
          plates2.push({ f: ri(1, 5), x: v > 0 ? -6 : W + 6, v: v, rot: 0, sc: [false, false] });
          S.spawnT = Math.max(32, ri(70, 120) - S.level * 9);
        }
        for (i = plates2.length - 1; i >= 0; i--) { q = plates2[i]; q.x += q.v; q.rot += q.v * 0.35; if (q.x < -12 || q.x > W + 12) plates2.splice(i, 1); }
        for (n = 0; n < 2; n++) {
          p = PL[n]; if (p.out) continue;
          if (p.dying > 0) { p.dying--; if (p.dying === 0) { p.lives--; if (p.lives <= 0) p.out = true; else { reset(p, n); p.inv = 60; } } continue; }
          if (p.inv > 0) p.inv--;
          if (!p.climb) {
            mv = (I[n].held.right ? 1 : 0) - (I[n].held.left ? 1 : 0);
            if (mv) { p.x = clamp(p.x + mv * 1.25, 5, W - 5); p.face = mv; p.step += 0.2; }
            if (!p.air && I[n].pressed.a) { p.air = true; p.vy = -3.0; env.sfx('jump'); }
            if (p.air) { p.y += p.vy; p.vy += 0.22; if (p.vy > 0 && p.y >= FY[p.f]) { p.y = FY[p.f]; p.air = false; p.vy = 0; } }
            else if (I[n].held.up) { l = p.f < 5 ? ladderAt(p.f, p.x) : null; if (l) { p.climb = true; p.g = p.f; p.x = l.x; } }
            else if (I[n].held.down) { l = p.f > 0 ? ladderAt(p.f - 1, p.x) : null; if (l) { p.climb = true; p.g = p.f - 1; p.x = l.x; } }
          } else {
            mv = (I[n].held.down ? 1 : 0) - (I[n].held.up ? 1 : 0);
            p.y += mv * 1.0; if (mv) p.step += 0.25;
            if (p.y <= FY[p.g + 1]) { p.y = FY[p.g + 1]; p.f = p.g + 1; p.climb = false; if (p.f > p.top) { p.top = p.f; p.score += 10; env.sfx('step'); } }
            else if (p.y >= FY[p.g]) { p.y = FY[p.g]; p.f = p.g; p.climb = false; }
          }
          pr = { x: p.x - 3, y: p.y - 13, w: 6, h: 12 };
          for (i = 0; i < plates2.length; i++) {
            q = plates2[i]; ph = { x: q.x - 4, y: FY[q.f] - 8, w: 8, h: 8 };
            if (p.inv <= 0 && hit(pr, ph)) { p.dying = 55; env.sfx('lose'); break; }
            if (!q.sc[n] && p.air && q.f === p.f && Math.abs(q.x - p.x) < 7 && p.y < FY[q.f] - 9) { q.sc[n] = true; p.score += 100; env.sfx('coin'); }
          }
          if (p.dying) continue;
          if (p.f === 5 && !p.climb && Math.abs(p.x - 76) < 9) {                         // first to the trophy takes the round
            p.score += 500; S.level++; env.sfx('level'); S.banner = 'P' + (n + 1) + ' TAKES THE TROPHY'; S.bannerT = 90; round(); break;
          }
        }
        if (PL[0].out && PL[1].out) S.over = true;
      },
      draw: function (c) {
        var i, g, f, p, x, y, n;
        if (!cupSpr) cupSpr = sprite(K.CUP, { y: '#ffd24d', w: '#fff3b0', d: '#8a6a1f' });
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
        for (n = 1; n >= 0; n--) lifter(c, PL[n], n);
        if (S.bannerT > 0) txt(c, S.banner, W / 2, 64, '#ffd9a8', 9);
        if (S.ready > 0) txt(c, 'READY', W / 2, H / 2, '#ffffff', 12);
      }
    };
  }

  var MAKERS = { flyweight: flyweight2, crosstrainer: crosstrainer2, cheatday: cheatday2, snake: snake2, trophyclimb: trophyclimb2 };
  SIC.games.list.forEach(function (g) { if (MAKERS[g.id]) g.make2 = MAKERS[g.id]; });
})();
