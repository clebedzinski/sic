/* ============================================================================================
   SIC arcade games (v0.15.0): five original arcade-style games, each with its own mechanics and its own art. They play the way those old
   arcade ideas play (a worm that splits, a maze of pellets with chasers, a paddle duel, a snake that grows on a big field, a ball
   that breaks bricks) but every name, character and picture is made for SIC. Same rules as the handheld files (see sic-hh1.js).
     CHAIN CRAWLER  shoot the chain of plates before it reaches you      MAZE MUNCH   eat every dot, outrun the dust bunnies
     PLATE PONG     keep the plate in play against the machine          ORB SLINK    grow the longest glow-worm on the field
     BRICK BREAKER  smash the rack of bricks with the bouncing ball
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.games || !SIC.games.hh) return;
  var DS = SIC.games.kit.dsin, K = SIC.games.hh, R = K.R, disc = K.disc, txt = K.txt, clamp = K.clamp, ICON = K.ICON, backdrop = K.backdrop, make = K.make, W = K.W, H = K.H, cart = K.cart;
  function DC(a) { return DS(a + 1.5707963267948966); }
  function reg(id, title, color, blurb, how, legend, spec, icon, tap) {
    K.add({ id: id, title: title, color: color, blurb: blurb, how: how, legend: legend, group: 'arcade', tap: tap || null, icon: icon, make: function (env) { return make(env, spec()); } });
  }
  var TH = { night: { a: '#06081a', b: '#161c44', floor: null }, cave: { a: '#120a1c', b: '#3a2250' }, court: { a: '#0b2a24', b: '#12584a' }, field: { a: '#0b1220', b: '#1a2a4a' }, neon: { a: '#10061c', b: '#2a1050' } };

  // ------------------------------------------------------------------ CHAIN CRAWLER
  function crawler() {
    var CW = 20, BOT = 27, ZONE = 22;
    function seg(len) { var a = [], i; for (i = 0; i < len; i++) a.push({ c: len - 1 - i, r: 1, d: 1 }); return a; }
    return {
      aim: function (G, x, y) { G.S.aim = x == null ? null : { x: x, y: y }; },   // 0.19.0: a finger on the screen
      init: function (G) {
        var S = G.S, i, c, r; S.ob = []; for (i = 0; i < CW * 28; i++) S.ob.push(0);
        for (i = 0; i < 22; i++) { c = G.ri(0, CW - 1); r = G.ri(3, 20); S.ob[r * CW + c] = 3; }
        S.worm = seg(10); S.px = 76; S.py = 212; S.bl = []; S.cool = 0; S.tick = 0; S.kills = 0;
      },
      revive: function (G) { var S = G.S, i, s; S.bl = []; S.px = 76; S.py = 212; for (i = 0; i < S.worm.length; i++) { s = S.worm[i]; if (s.r >= ZONE) { s.r = 1; } } },
      step: function (G, inp) {
        var S = G.S, i, j, b, s, rate = Math.max(2, 7 - S.level), cc, rr, nx, hit, o, k;
        var mx = (inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0), my = (inp.held.down ? 1 : 0) - (inp.held.up ? 1 : 0);
        my = 0; S.py = 212;                                                           // 0.21.1: side to side only, along the bottom (you could hide above the chain and it never ended)
        if (!mx && S.aim) S.px = clamp(S.px + clamp(S.aim.x - S.px, -3.5, 3.5), 6, W - 6);   // 0.19.0: follow the finger, fire while it's down
        else S.px = clamp(S.px + mx * 2, 6, W - 6);
        if (S.cool > 0) S.cool--;
        if ((inp.pressed.a || inp.held.a || S.aim) && S.cool === 0 && S.bl.length < 3) { S.bl.push({ x: S.px, y: S.py - 8 }); S.cool = 8; G.env.sfx('shoot'); }
        for (i = S.bl.length - 1; i >= 0; i--) {
          b = S.bl[i]; b.y -= 5; hit = false;
          if (b.y < 0) { S.bl.splice(i, 1); continue; }
          cc = Math.floor(b.x / 8); rr = Math.floor(b.y / 8);
          for (j = 0; j < S.worm.length; j++) { s = S.worm[j]; if (s.c === cc && (s.r === rr || s.r === rr + 1 && false)) { S.worm.splice(j, 1); if (s.r < ZONE && s.r > 0) S.ob[s.r * CW + s.c] = 3; G.add(s.d ? 10 : 10, s.c * 8 + 4, s.r * 8 + 4, '#ffb066'); S.kills++; hit = true; break; } }
          if (!hit && S.ob[rr * CW + cc] > 0) { S.ob[rr * CW + cc]--; if (S.ob[rr * CW + cc] === 0) G.add(1, cc * 8 + 4, rr * 8 + 4, '#9db0cf'); G.env.sfx('hit'); hit = true; }
          if (hit) S.bl.splice(i, 1);
        }
        S.tick++;
        if (S.tick % rate === 0) {
          for (i = 0; i < S.worm.length; i++) {
            s = S.worm[i]; nx = s.c + s.d;
            if (nx < 0 || nx >= CW || S.ob[s.r * CW + nx] > 0) { if (s.r < BOT) s.r++; s.d = -s.d; } else s.c = nx;
          }
        }
        for (i = 0; i < S.worm.length; i++) { s = S.worm[i]; if (Math.abs(s.c * 8 + 4 - S.px) < 7 && Math.abs(s.r * 8 + 4 - S.py) < 7) { G.hurt(S.px, S.py); return; } }
        for (i = 0; i < S.worm.length; i++) if (S.worm[i].r >= BOT) { G.hurt(S.worm[i].c * 8 + 4, S.py); return; }   // 0.21.1: a plate that reaches the floor gets you (and the chain starts again from the top)
        if (!S.worm.length) { G.level(); S.worm = seg(Math.min(15, 9 + S.level)); S.bl = []; }
      },
      draw: function (c, G) {
        var S = G.S, i, j, s, v, x, y, f = (S.t >> 2) & 1;
        backdrop(c, TH.cave, S.t);
        R(c, 'rgba(255,255,255,.05)', 0, ZONE * 8, W, H - ZONE * 8);
        for (i = 0; i < S.ob.length; i++) {
          v = S.ob[i]; if (!v) continue; x = (i % CW) * 8; y = Math.floor(i / CW) * 8;
          R(c, '#2b2f3f', x, y + 1, 8, 7); R(c, v === 3 ? '#cfd8e8' : v === 2 ? '#9db0cf' : '#6a7390', x + 1, y + 2, 6, 5); R(c, '#14161f', x + 3, y + 3, 2, 3);
          if (v < 3) R(c, '#2b2f3f', x + 1, y + 2 + v, 3, 1);
        }
        for (i = S.worm.length - 1; i >= 0; i--) {
          s = S.worm[i]; x = s.c * 8; y = s.r * 8;
          R(c, '#2b2f3f', x, y, 8, 8); R(c, i === 0 ? '#ff6b4a' : (i & 1 ? '#ffb066' : '#ff8a5a'), x + 1, y + 1, 6, 6);
          R(c, '#fff3b0', x + 2, y + 2, 2, 1);
          if (i === 0 || (i > 0 && false)) { R(c, '#14161f', x + (s.d > 0 ? 4 : 1), y + 2, 2, 2); }
          R(c, '#2b2f3f', x + (f ? 1 : 5), y + 7, 2, 1);
        }
        for (i = 0; i < S.bl.length; i++) { R(c, '#fff', S.bl[i].x - 1, S.bl[i].y, 2, 6); R(c, '#7dffb0', S.bl[i].x, S.bl[i].y - 2, 1, 4); }
        ICON.hero(c, S.px, S.py + 2, (S.t >> 3) & 1); R(c, '#7dffb0', S.px - 1, S.py - 14, 2, 3);
      }
    };
  }
  reg('chaincrawler', 'CHAIN CRAWLER', '#ff8a5a', 'A chain of plates crawls down the gym floor. Shoot it apart!', 'Left / right moves along the bottom, hold A to shoot. A plate that reaches the floor costs a life. Every plate you hit leaves a block the chain has to turn around. Do not let it touch you.', [['dpad', 'Move'], ['a', 'Shoot']],
    crawler,
    function (c, w, h) { cart(c, w, h, '#120a1c', '#3a2250', function () { var i; for (i = 0; i < 6; i++) { R(c, '#2b2f3f', 6 + i * 8, 10 + (i > 3 ? 8 : 0), 8, 8); R(c, i === 0 ? '#ff6b4a' : '#ffb066', 7 + i * 8, 11 + (i > 3 ? 8 : 0), 6, 6); } ICON.hero(c, 28, 38, 0); R(c, '#fff', 28, 22, 2, 8); }); }, 'a');

  // ------------------------------------------------------------------ MAZE MUNCH
  var MAZE = [
      '###################',
      '#.................#',
      '#.#.#.###.###.#.#.#',
      '#.#.#.#.....#.#.#.#',
      '#.#.#.#.###.#.#.#.#',
      '#...#.#.....#.#...#',
      '#.###.#.#.#.#.###.#',
      '#...#.........#...#',
      '###.#.#.###.#.#.###',
      '#.................#',
      '#.#######.#######.#',
      '#.......#.#.......#',
      '#######.#.#.#######',
      '#.....#.....#.....#',
      '#.###.###.###.###.#',
      '#.................#',
      '#####.#.###.#.#####',
      '#.....#.....#.....#',
      '#.###.#.#.#.#.###.#',
      '#.................#',
      '###################'
  ];
  function munch() {
    var MW = 19, MH = 21, OX = 4, OY = 30, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1], NAMES = ['right', 'left', 'down', 'up'], HOMEC = 9, HOMER = 9;
    function open(c, r) { return c >= 0 && r >= 0 && c < MW && r < MH && MAZE[r].charAt(c) !== '#'; }
    var hd = [], i0, j0; for (i0 = 0; i0 < MW * MH; i0++) hd.push(-1);                      // walking distance from the ghost home (to send eaten ghosts back)
    (function () { var q = [HOMER * MW + HOMEC], k = 0, p, d; hd[q[0]] = 0; while (k < q.length) { p = q[k++]; for (d = 0; d < 4; d++) { var nc = p % MW + DX[d], nr = Math.floor(p / MW) + DY[d]; if (open(nc, nr) && hd[nr * MW + nc] < 0) { hd[nr * MW + nc] = hd[p] + 1; q.push(nr * MW + nc); } } } })();
    function ent(c, r) { return { c: c, r: r, dx: 0, dy: 0, p: 0 }; }
    function px(e) { return OX + e.c * 8 + e.dx * e.p + 4; }
    function py(e) { return OY + e.r * 8 + e.dy * e.p + 4; }
    function dirsFrom(e, back) { var o = [], d; for (d = 0; d < 4; d++) { if (!open(e.c + DX[d], e.r + DY[d])) continue; if (back && DX[d] === -e.dx && DY[d] === -e.dy && (e.dx || e.dy)) continue; o.push(d); } return o; }
    function fresh(G) {
      var S = G.S, i, c, r; S.pel = []; S.np = 0;
      for (r = 0; r < MH; r++) for (c = 0; c < MW; c++) { var v = open(c, r) ? 1 : 0; if (v && ((c === 1 || c === MW - 2) && (r === 1 || r === MH - 2))) v = 2; if (c === 9 && (r === 15 || r === 9)) v = 0; S.pel.push(v); if (v) S.np++; }
      S.h = ent(9, 15); S.h.want = -1; S.h.face = 1; S.gh = [];
      for (i = 0; i < 4; i++) { var g = ent(i < 2 ? 8 + i * 2 - (i === 1 ? 0 : 0) : 9, 9); g.c = [8, 10, 9, 9][i]; g.mode = 'wait'; g.wait = 30 + i * 90; g.kind = i; g.sp = 0; S.gh.push(g); }
      S.power = 0; S.eat = 0;
    }
    return {
      init: function (G) { fresh(G); G.S.wall = MAZE.join(''); },
      revive: function (G) { var S = G.S, i, g; S.h = ent(9, 15); S.h.want = -1; S.h.face = 1; for (i = 0; i < S.gh.length; i++) { g = S.gh[i]; g.c = [8, 10, 9, 9][i]; g.r = 9; g.dx = g.dy = 0; g.p = 0; g.mode = 'wait'; g.wait = 20 + i * 60; } S.power = 0; },
      step: function (G, inp) {
        var S = G.S, h = S.h, i, d, g, sp = 1.0, gs, ds, best, bd, tx, ty, o, k, v;
        for (d = 0; d < 4; d++) if (inp.pressed[NAMES[d]]) h.want = d;
        if (h.want >= 0 && (h.dx || h.dy) && DX[h.want] === -h.dx && DY[h.want] === -h.dy) { h.c += h.dx; h.r += h.dy; h.dx = DX[h.want]; h.dy = DY[h.want]; h.p = 8 - h.p; h.face = h.want; }
        if (h.dx || h.dy) { h.p += sp; }
        if (!(h.dx || h.dy) || h.p >= 8) {
          if (h.dx || h.dy) { h.c += h.dx; h.r += h.dy; h.p -= 8; }
          else h.p = 0;
          v = S.pel[h.r * MW + h.c];
          if (v) { S.pel[h.r * MW + h.c] = 0; S.np--; if (v === 2) { S.power = 360 - Math.min(180, S.level * 30); S.eat = 0; G.add(50, px(h), py(h), '#ffd24d'); for (i = 0; i < S.gh.length; i++) if (S.gh[i].mode === 'run') S.gh[i].mode = 'scared'; } else G.add(1, null); }
          if (h.want >= 0 && open(h.c + DX[h.want], h.r + DY[h.want])) { h.dx = DX[h.want]; h.dy = DY[h.want]; h.face = h.want; }
          else if (!(open(h.c + h.dx, h.r + h.dy) && (h.dx || h.dy))) { h.dx = 0; h.dy = 0; h.p = 0; }
        }
        if (S.power > 0) { S.power--; if (S.power === 0) for (i = 0; i < S.gh.length; i++) if (S.gh[i].mode === 'scared') S.gh[i].mode = 'run'; }
        for (i = 0; i < S.gh.length; i++) {
          g = S.gh[i];
          if (g.mode === 'wait') { if (--g.wait <= 0) { g.mode = S.power > 0 ? 'scared' : 'run'; g.dx = 0; g.dy = -1; g.p = 0; g.c = 9; g.r = 9; } continue; }
          gs = g.mode === 'eyes' ? 1.8 : g.mode === 'scared' ? 0.55 : Math.min(0.98, 0.72 + S.level * 0.04);
          if (!(g.dx || g.dy)) { ds = dirsFrom(g, false); g.dx = DX[ds[0]]; g.dy = DY[ds[0]]; }
          g.p += gs;
          while (g.p >= 8) {
            g.p -= 8; g.c += g.dx; g.r += g.dy;
            if (g.mode === 'eyes' && g.c === HOMEC && g.r === HOMER) { g.mode = S.power > 0 ? 'scared' : 'run'; }
            ds = dirsFrom(g, true); if (!ds.length) ds = dirsFrom(g, false);
            if (g.mode === 'eyes') { best = ds[0]; bd = 1e9; for (k = 0; k < ds.length; k++) { v = hd[(g.r + DY[ds[k]]) * MW + g.c + DX[ds[k]]]; if (v < bd) { bd = v; best = ds[k]; } } }
            else if (g.mode === 'scared') best = ds[G.ri(0, ds.length - 1)];
            else {
              tx = h.c; ty = h.r;
              if (g.kind === 1) { tx = h.c + 4 * (DX[h.face] || 0); ty = h.r + 4 * (DY[h.face] || 0); }
              else if (g.kind === 2) { if (G.rnd(0, 1) < 0.35) { tx = G.ri(0, MW - 1); ty = G.ri(0, MH - 1); } }
              else if (g.kind === 3 && Math.abs(h.c - g.c) + Math.abs(h.r - g.r) < 7) { tx = 1; ty = MH - 2; }
              best = ds[0]; bd = 1e9; for (k = 0; k < ds.length; k++) { v = Math.abs(g.c + DX[ds[k]] - tx) + Math.abs(g.r + DY[ds[k]] - ty); if (v < bd) { bd = v; best = ds[k]; } }
            }
            g.dx = DX[best]; g.dy = DY[best];
          }
          if (g.mode !== 'eyes' && Math.abs(px(g) - px(h)) < 6 && Math.abs(py(g) - py(h)) < 6) {
            if (g.mode === 'scared') { g.mode = 'eyes'; S.eat++; G.add(100 * S.eat, px(g), py(g), '#7dffb0'); }
            else { G.hurt(px(h), py(h)); return; }
          }
        }
        if (S.np <= 0) { G.level(); var keep = S.level; fresh(G); S.level = keep; S.ready = 40; }
      },
      draw: function (c, G) {
        var S = G.S, h = S.h, r, cc, x, y, i, g, f = (S.t >> 3) & 1, ang;
        backdrop(c, TH.night, S.t);
        for (r = 0; r < MH; r++) for (cc = 0; cc < MW; cc++) {
          x = OX + cc * 8; y = OY + r * 8;
          if (MAZE[r].charAt(cc) === '#') { R(c, '#1f3a8a', x, y, 8, 8); R(c, '#3a63d6', x + 1, y + 1, 6, 6); R(c, '#0b1a4a', x + 2, y + 2, 4, 4); }
          else { var v = S.pel[r * MW + cc]; if (v === 1) R(c, '#ffe9a8', x + 3, y + 3, 2, 2); else if (v === 2) { if (f) disc(c, '#ffd24d', x + 4, y + 4, 3); else disc(c, '#fff3b0', x + 4, y + 4, 2); } }
        }
        for (i = 0; i < S.gh.length; i++) {
          g = S.gh[i]; if (g.mode === 'wait') { x = OX + g.c * 8 + 4; y = OY + g.r * 8 + 4; } else { x = px(g); y = py(g); }
          var col = g.mode === 'scared' ? (S.power < 90 && ((S.t >> 3) & 1) ? '#ffffff' : '#4a74ff') : ['#ff5b4a', '#ff8ad8', '#52e0e0', '#ffb066'][g.kind];
          if (g.mode !== 'eyes') { disc(c, '#14161f', x, y - 1, 5); disc(c, col, x, y - 1, 4); R(c, col, x - 4, y - 1, 9, 5); R(c, '#14161f', x - 4 + (f ? 0 : 1), y + 4, 2, 1); R(c, '#14161f', x + 2 - (f ? 0 : 1), y + 4, 2, 1); }
          R(c, '#fff', x - 3, y - 3, 2, 3); R(c, '#fff', x + 1, y - 3, 2, 3); R(c, g.mode === 'scared' ? '#fff' : '#14161f', x - 2 + (g.dx > 0 ? 1 : 0), y - 2, 1, 2); R(c, g.mode === 'scared' ? '#fff' : '#14161f', x + 2 + (g.dx > 0 ? 1 : 0), y - 2, 1, 2);
        }
        x = px(h); y = py(h);
        disc(c, '#2b2f3f', x, y, 5); disc(c, '#ffd24d', x, y, 4); R(c, '#14161f', x + 1 + (h.face === 0 ? 1 : h.face === 1 ? -4 : 0), y - 2, 2, 2);
        if (f && (h.dx || h.dy)) { R(c, '#2b2f3f', x + (h.face === 1 ? -4 : 1), y - 1 + (h.face === 3 ? -3 : h.face === 2 ? 2 : 0), 4, 2); }
      }
    };
  }
  reg('mazemunch', 'MAZE MUNCH', '#ffd24d', 'Eat every dot in the maze. The dust bunnies are chasing you!', 'D-pad picks a direction; you keep going until you hit a wall. Grab a big energy dot to turn the tables and chase them back.', [['dpad', 'Turn']],
    munch,
    function (c, w, h) { cart(c, w, h, '#06081a', '#161c44', function () { R(c, '#3a63d6', 4, 4, 48, 3); R(c, '#3a63d6', 4, 36, 48, 3); disc(c, '#ffd24d', 20, 22, 7); R(c, '#14161f', 20, 18, 3, 3); disc(c, '#ff5b4a', 40, 22, 6); R(c, '#ff5b4a', 34, 22, 13, 5); R(c, '#ffe9a8', 28, 22, 2, 2); }); });

  // ------------------------------------------------------------------ PLATE PONG
  function pong() {
    var PW = 30, PY = 208, CY = 16;
    return {
      init: function (G) { var S = G.S; S.px = 80; S.cx = 80; S.bx = 80; S.by = 112; S.vx = 1.2; S.vy = 2.2; S.sp = 2.4; S.rally = 0; S.miss = 0; S.wait = 30; S.served = 0; },
      aim: function (G, x, y) { G.S.aim = x == null ? null : { x: x, y: y }; if (x == null) G.S.serve = true; },   // 0.19.0: a finger on the screen
      revive: function (G) { G.S.wait = 40; G.S.rally = 0; G.S.bx = 80; G.S.by = 112; G.S.vx = G.rnd(-1.4, 1.4); G.S.vy = G.S.sp; G.S.sp = Math.max(2.2, G.S.sp - 0.3); },
      step: function (G, inp) {
        var S = G.S, mx = (inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0), cs = Math.min(2.6, 0.9 + S.level * 0.2), off, d, n;
        S.px = !mx && S.aim ? clamp(S.px + clamp(S.aim.x - S.px, -5, 5), PW / 2, W - PW / 2) : clamp(S.px + mx * 3, PW / 2, W - PW / 2);   // 0.19.0: the paddle follows the finger
        d = S.bx - S.cx; if (Math.abs(d) > 3) S.cx += clamp(d, -cs, cs); S.cx = clamp(S.cx, PW / 2, W - PW / 2);
        if (S.wait > 0) { S.wait--; return; }
        S.bx += S.vx; S.by += S.vy;
        if (S.bx < 4) { S.bx = 4; S.vx = -S.vx; G.env.sfx('hit'); } if (S.bx > W - 4) { S.bx = W - 4; S.vx = -S.vx; G.env.sfx('hit'); }
        if (S.vy > 0 && S.by >= PY - 5 && S.by <= PY + 4 && Math.abs(S.bx - S.px) <= PW / 2 + 3) {
          off = (S.bx - S.px) / (PW / 2); S.sp = Math.min(5, S.sp + 0.12); S.vx = clamp(off * 2.6, -2.8, 2.8); n = S.sp * S.sp - S.vx * S.vx; S.vy = -Math.sqrt(Math.max(1, n)); S.by = PY - 5; S.rally++; G.add(10 + Math.min(40, S.rally * 2), S.bx, S.by, '#9dffc4'); G.env.sfx('catch');
        }
        if (S.vy < 0 && S.by <= CY + 6 && S.by >= CY - 3 && Math.abs(S.bx - S.cx) <= PW / 2 + 3) { off = (S.bx - S.cx) / (PW / 2); S.vx = clamp(off * 2.6 + G.rnd(-0.5, 0.5), -2.8, 2.8); n = S.sp * S.sp - S.vx * S.vx; S.vy = Math.sqrt(Math.max(1, n)); S.by = CY + 6; G.env.sfx('hit'); }
        if (S.by < -4) { S.miss++; G.add(50, S.bx, 20, '#ffd24d'); G.say('POINT!', 40); if (S.miss % 3 === 0) G.level(); S.bx = 80; S.by = 112; S.vx = G.rnd(-1.4, 1.4); S.vy = S.sp; S.wait = 40; }
        if (S.by > H + 4) { G.hurt(S.bx, H - 16); }
      },
      draw: function (c, G) {
        var S = G.S, i;
        backdrop(c, TH.court, S.t);
        R(c, 'rgba(255,255,255,.55)', 2, 2, 2, H - 4); R(c, 'rgba(255,255,255,.55)', W - 4, 2, 2, H - 4);
        for (i = 0; i < 10; i++) R(c, 'rgba(255,255,255,.25)', 6 + i * 16, 110, 8, 2);
        R(c, '#2b2f3f', S.cx - PW / 2 - 1, CY - 4, PW + 2, 9); R(c, '#ff8a5a', S.cx - PW / 2, CY - 3, PW, 7); R(c, '#ffd0b0', S.cx - PW / 2, CY - 3, PW, 2);
        R(c, '#2b2f3f', S.px - PW / 2 - 1, PY - 4, PW + 2, 9); R(c, '#52c8ff', S.px - PW / 2, PY - 3, PW, 7); R(c, '#cfeeff', S.px - PW / 2, PY - 3, PW, 2);
        for (i = 3; i > 0; i--) { c.globalAlpha = 0.12 * (4 - i); disc(c, '#fff', S.bx - S.vx * i * 1.6, S.by - S.vy * i * 1.6, 3); } c.globalAlpha = 1;
        ICON.plate(c, S.bx, S.by);
        txt(c, 'RALLY ' + S.rally, 80, 190, 'rgba(255,255,255,.6)', 8); txt(c, 'POINTS ' + S.miss, 124, 30, '#ffe08a', 8);
      }
    };
  }
  reg('platepong', 'PLATE PONG', '#52c8ff', 'A paddle duel against the training machine.', 'Left / right slides your paddle. Return the plate; the longer the rally the faster it flies. Get it past the machine to score.', [['lr', 'Slide']],
    pong,
    function (c, w, h) { cart(c, w, h, '#0b2a24', '#12584a', function () { R(c, '#ff8a5a', 16, 6, 24, 5); R(c, '#52c8ff', 16, 36, 24, 5); ICON.plate(c, 34, 22); R(c, 'rgba(255,255,255,.4)', 4, 22, 10, 2); }); });

  // ------------------------------------------------------------------ ORB SLINK
  function slink() {
    var WR = 440, GAP = 3, NB = 5, COLS = ['#7dffb0', '#ff6b8a', '#52c8ff', '#ffd24d', '#c9a0ff', '#ff9d45'];
    function snake(G, x, y, a, len, col) { var s = { x: x, y: y, a: a, len: len, h: [], col: col, alive: true, rs: 0, turn: 0, tt: 0, boost: false, tx: x, ty: y }, i; for (i = 0; i < len * GAP; i++) s.h.push({ x: x - DC(a) * 1.2 * i, y: y - DS(a) * 1.2 * i }); return s; }
    function segs(s) { var o = [], i; for (i = 3; i < s.len; i++) { var p = s.h[i * GAP]; if (p) o.push(p); } return o; }
    function orb(G, x, y, v) { return { x: x, y: y, v: v || 1, col: COLS[G.ri(0, COLS.length - 1)] }; }
    function sync(S, me, bots) { S.me = { x: Math.round(me.x), y: Math.round(me.y), a: Math.round(me.a * 100) / 100, len: Math.floor(me.len) }; S.bots = bots.map(function (b) { return { x: Math.round(b.x), y: Math.round(b.y), len: Math.floor(b.len), alive: b.alive }; }); }
    return {
      lives: null,
      init: function (G) {
        var S = G.S, i, bots = []; S.orbs = [];
        for (i = 0; i < 70; i++) S.orbs.push(orb(G, G.rnd(10, WR - 10), G.rnd(10, WR - 10), 1));
        S.meS = snake(G, WR / 2, WR / 2, 0, 10, '#7dffb0'); S.boS = [];
        for (i = 0; i < NB; i++) S.boS.push(snake(G, G.rnd(60, WR - 60), G.rnd(60, WR - 60), G.rnd(0, 6.28), 10, COLS[1 + i % 5]));
        S.cam = { x: 0, y: 0 }; S.boost = 0; sync(S, S.meS, S.boS);
      },
      step: function (G, inp) {
        var S = G.S, me = S.meS, i, j, k, b, o, sp, t, dd, d2, dead, all;
        function move(s, turn, boost) {
          s.a += turn; sp = boost && s.len > 8 ? 2.1 : 1.15; s.x += DC(s.a) * sp; s.y += DS(s.a) * sp; s.h.unshift({ x: s.x, y: s.y }); if (s.h.length > s.len * GAP + 2) s.h.length = Math.floor(s.len * GAP) + 2;
          if (boost && s.len > 8) { s.len -= 0.04; if (s.len < 8) s.len = 8; }
        }
        function die(s, isMe) {
          var sg = segs(s), n; s.alive = false; for (n = 0; n < sg.length; n += 2) S.orbs.push({ x: sg[n].x + G.rnd(-3, 3), y: sg[n].y + G.rnd(-3, 3), v: 2, col: s.col });
          if (S.orbs.length > 220) S.orbs.splice(0, S.orbs.length - 220);
        }
        function killedBy(s) { var n, m, sg, o2; if (s.x < 6 || s.y < 6 || s.x > WR - 6 || s.y > WR - 6) return true; for (n = -1; n < S.boS.length; n++) { o2 = n < 0 ? me : S.boS[n]; if (o2 === s || !o2.alive) continue; sg = o2.h; for (m = 3 * GAP; m < o2.len * GAP && m < sg.length; m += GAP) { dd = sg[m].x - s.x; d2 = sg[m].y - s.y; if (dd * dd + d2 * d2 < 30) return true; } } return false; }
        var turn = ((inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0)) * 0.075 + ((inp.held.down ? 1 : 0) - (inp.held.up ? 1 : 0)) * 0;
        var boost = !!(inp.held.a || inp.held.b);
        move(me, turn, boost);
        for (i = S.orbs.length - 1; i >= 0; i--) { o = S.orbs[i]; dd = o.x - me.x; d2 = o.y - me.y; if (dd * dd + d2 * d2 < 64) { S.orbs.splice(i, 1); me.len += 0.3 * o.v; if (((S.t) & 3) === 0) G.env.sfx('coin'); } }
        for (j = 0; j < S.boS.length; j++) {
          b = S.boS[j];
          if (!b.alive) { if (--b.rs <= 0) { S.boS[j] = snake(G, G.rnd(60, WR - 60), G.rnd(60, WR - 60), G.rnd(0, 6.28), 10, COLS[1 + j % 5]); } continue; }
          if (--b.tt <= 0) {                                          // pick the nearest orb every few frames
            b.tt = 8; var bd = 1e9, bo = null; for (i = 0; i < S.orbs.length; i += 1) { o = S.orbs[i]; dd = o.x - b.x; d2 = o.y - b.y; t = dd * dd + d2 * d2; if (t < bd) { bd = t; bo = o; } }
            if (bo) { b.tx = bo.x; b.ty = bo.y; }
            if (b.x < 40 || b.y < 40 || b.x > WR - 40 || b.y > WR - 40) { b.tx = WR / 2; b.ty = WR / 2; }
            var px = b.x + DC(b.a) * 16, py = b.y + DS(b.a) * 16, pr = false; all = [me].concat(S.boS);
            for (k = 0; k < all.length && !pr; k++) { if (all[k] === b || !all[k].alive) continue; for (i = 3 * GAP; i < all[k].len * GAP && i < all[k].h.length; i += GAP) { dd = all[k].h[i].x - px; d2 = all[k].h[i].y - py; if (dd * dd + d2 * d2 < 140) { pr = true; break; } } }
            b.avoid = pr;
          }
          var cr = DC(b.a) * (b.ty - b.y) - DS(b.a) * (b.tx - b.x);
          move(b, b.avoid ? 0.1 : (cr > 0 ? 0.07 : -0.07), false);
          for (i = S.orbs.length - 1; i >= 0; i--) { o = S.orbs[i]; dd = o.x - b.x; d2 = o.y - b.y; if (dd * dd + d2 * d2 < 64) { S.orbs.splice(i, 1); b.len += 0.3 * o.v; } }
          if (killedBy(b)) { die(b, false); b.rs = 120; }
        }
        for (i = S.orbs.length; i < 60; i++) S.orbs.push(orb(G, G.rnd(10, WR - 10), G.rnd(10, WR - 10), 1));
        if (killedBy(me)) { die(me, true); G.hurt(80, 112); }
        t = Math.floor(me.len * 10); if (t > S.score) S.score = t;
        if (Math.floor(me.len / 25) + 1 > S.level) G.level();
        S.cam.x = clamp(me.x - 80, -20, WR - 140); S.cam.y = clamp(me.y - 112, -20, WR - 204);
        sync(S, me, S.boS);
      },
      draw: function (c, G) {
        var S = G.S, me = S.meS, cx = S.cam.x, cy = S.cam.y, i, j, s, p, n, x, y, f = (S.t >> 3) & 1, gx, gy;
        R(c, '#0a0f1e', 0, 0, W, H);
        for (gx = -((cx % 24) + 24) % 24; gx < W; gx += 24) R(c, 'rgba(255,255,255,.04)', gx, 0, 1, H);
        for (gy = -((cy % 24) + 24) % 24; gy < H; gy += 24) R(c, 'rgba(255,255,255,.04)', 0, gy, W, 1);
        R(c, '#ff4a5a', -cx - 4, -cy - 4, 4, WR + 8); R(c, '#ff4a5a', WR - cx, -cy - 4, 4, WR + 8); R(c, '#ff4a5a', -cx - 4, -cy - 4, WR + 8, 4); R(c, '#ff4a5a', -cx - 4, WR - cy, WR + 8, 4);
        for (i = 0; i < S.orbs.length; i++) { p = S.orbs[i]; x = p.x - cx; y = p.y - cy; if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue; disc(c, p.col, x, y, p.v > 1 ? 3 : 2); if (((S.t + i) >> 4) & 1) R(c, '#fff', x - 1, y - 1, 1, 1); }
        var all = S.boS.concat([me]);
        for (j = 0; j < all.length; j++) {
          s = all[j]; if (!s.alive) continue;
          for (n = Math.floor(Math.min(s.len - 1, (s.h.length - 1) / GAP)); n >= 0; n--) {      // whole segments only (len is fractional once you have eaten)
            p = s.h[n * GAP]; if (!p) continue; x = p.x - cx; y = p.y - cy; if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
            disc(c, '#10131f', x, y, n === 0 ? 5 : 4); disc(c, n & 1 ? s.col : '#ffffff55', x, y, n === 0 ? 4 : 3); if (n & 1) disc(c, s.col, x, y, 3); else disc(c, s.col, x, y, 3);
          }
          x = s.x - cx; y = s.y - cy;
          R(c, '#fff', x + Math.round(DC(s.a + 0.7) * 3) - 1, y + Math.round(DS(s.a + 0.7) * 3) - 1, 2, 2); R(c, '#fff', x + Math.round(DC(s.a - 0.7) * 3) - 1, y + Math.round(DS(s.a - 0.7) * 3) - 1, 2, 2);
          R(c, '#14161f', x + Math.round(DC(s.a + 0.7) * 3.6), y + Math.round(DS(s.a + 0.7) * 3.6), 1, 1); R(c, '#14161f', x + Math.round(DC(s.a - 0.7) * 3.6), y + Math.round(DS(s.a - 0.7) * 3.6), 1, 1);
        }
        txt(c, 'LENGTH ' + Math.floor(me.len), 80, 30, '#cfd8e8', 8); txt(c, 'HOLD A TO SPRINT', 80, 214, 'rgba(255,255,255,.35)', 7);
        // little map
        R(c, 'rgba(0,0,0,.5)', 128, 36, 28, 28); R(c, '#7dffb0', 128 + me.x / WR * 28 - 1, 36 + me.y / WR * 28 - 1, 3, 3);
        for (i = 0; i < S.boS.length; i++) if (S.boS[i].alive) R(c, S.boS[i].col, 128 + S.boS[i].x / WR * 28, 36 + S.boS[i].y / WR * 28, 2, 2);
      }
    };
  }
  reg('orbslink', 'ORB SLINK', '#7dffb0', 'A glow-worm on a big field. Eat orbs, grow, outsmart the rivals.', 'Left / right steers, hold A to sprint (it shrinks you a little). Hit a rival or the red fence and your worm pops into orbs. Run across the front of a rival to make it crash.', [['lr', 'Steer'], ['a', 'Sprint']],
    slink,
    function (c, w, h) { cart(c, w, h, '#0a0f1e', '#1a2a4a', function () { var i; for (i = 0; i < 9; i++) { disc(c, '#10131f', 8 + i * 5, 26 - (i > 5 ? (i - 5) * 3 : 0), 4); disc(c, i & 1 ? '#7dffb0' : '#bfffd8', 8 + i * 5, 26 - (i > 5 ? (i - 5) * 3 : 0), 3); } disc(c, '#ffd24d', 12, 10, 2); disc(c, '#ff6b8a', 40, 10, 2); disc(c, '#52c8ff', 30, 36, 2); }); });

  // ------------------------------------------------------------------ BRICK BREAKER
  function breaker() {
    var BW = 18, BH = 8, BC = 8, BR = 6, BX = 8, BY = 44, PW0 = 30, PY = 208, COLS = ['#ff6b6b', '#ff9d45', '#ffd24d', '#7dffb0', '#52c8ff', '#c9a0ff'];
    function rack(S, lvl) { var i, r, c; S.br = []; for (r = 0; r < BR; r++) for (c = 0; c < BC; c++) { var on = lvl % 3 === 0 ? ((r + c) % 2 === 0 || r < 2) : lvl % 3 === 1 ? !(c === 3 || c === 4) || r > 2 : true; S.br.push(on ? (r < 1 && lvl > 1 ? 2 : 1) : 0); } S.left = 0; for (i = 0; i < S.br.length; i++) if (S.br[i]) S.left++; }
    return {
      init: function (G) { var S = G.S; S.px = 80; S.bx = 80; S.by = PY - 6; S.vx = 0; S.vy = 0; S.stuck = 1; S.sp = 2.6; S.hit = 0; S.wait = 0; rack(S, 1); },
      aim: function (G, x, y) { G.S.aim = x == null ? null : { x: x, y: y }; if (x == null) G.S.serve = true; },   // 0.19.0: a finger on the screen
      revive: function (G) { var S = G.S; S.stuck = 1; S.wait = 0; S.vx = 0; S.vy = 0; },
      step: function (G, inp) {
        var S = G.S, mx = (inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0), i, c, r, bx, by, hit, off, n, sp = Math.min(4.6, 2.5 + S.level * 0.3);
        S.px = !mx && S.aim ? clamp(S.px + clamp(S.aim.x - S.px, -5, 5), PW0 / 2, W - PW0 / 2) : clamp(S.px + mx * 3.2, PW0 / 2, W - PW0 / 2);   // 0.19.0: the paddle follows the finger; lifting it serves
        if (S.stuck) { S.bx = S.px; S.by = PY - 6; S.wait++; if (inp.pressed.a || inp.pressed.b || S.serve || S.wait > 70) { S.stuck = 0; S.vx = G.rnd(-1, 1); S.vy = -Math.sqrt(sp * sp - S.vx * S.vx); } return; }
        S.serve = false;
        S.bx += S.vx; S.by += S.vy;
        if (S.bx < 3) { S.bx = 3; S.vx = -S.vx; } if (S.bx > W - 3) { S.bx = W - 3; S.vx = -S.vx; } if (S.by < 26) { S.by = 26; S.vy = -S.vy; }
        if (S.vy > 0 && S.by >= PY - 5 && S.by <= PY + 3 && Math.abs(S.bx - S.px) <= PW0 / 2 + 3) { off = (S.bx - S.px) / (PW0 / 2); S.vx = clamp(off * 2.4, -2.6, 2.6); n = sp * sp - S.vx * S.vx; S.vy = -Math.sqrt(Math.max(1, n)); S.by = PY - 5; G.env.sfx('catch'); }
        c = Math.floor((S.bx - BX) / BW); r = Math.floor((S.by - BY) / BH);
        if (c >= 0 && c < BC && r >= 0 && r < BR && S.br[r * BC + c]) {
          bx = BX + c * BW; by = BY + r * BH; S.br[r * BC + c]--; if (S.br[r * BC + c] === 0) { S.left--; G.add(10 + (BR - r) * 5, bx + 9, by + 4, COLS[r]); } else G.env.sfx('hit');
          if (Math.min(Math.abs(S.bx - bx), Math.abs(S.bx - bx - BW)) < Math.min(Math.abs(S.by - by), Math.abs(S.by - by - BH))) S.vx = -S.vx; else S.vy = -S.vy;
          S.by += S.vy; S.bx += S.vx;
        }
        if (S.left <= 0) { G.level(); rack(S, S.level); S.stuck = 1; S.wait = 0; }
        if (S.by > H + 4) { G.hurt(S.bx, H - 10); }
      },
      draw: function (c, G) {
        var S = G.S, i, r, cc, x, y;
        backdrop(c, TH.neon, S.t);
        for (i = 0; i < S.br.length; i++) { if (!S.br[i]) continue; r = Math.floor(i / BC); cc = i % BC; x = BX + cc * BW; y = BY + r * BH; R(c, '#14161f', x, y, BW, BH); R(c, S.br[i] === 2 ? '#e8edf7' : COLS[r], x + 1, y + 1, BW - 2, BH - 2); R(c, 'rgba(255,255,255,.4)', x + 1, y + 1, BW - 2, 2); }
        R(c, '#2b2f3f', S.px - PW0 / 2 - 1, PY - 4, PW0 + 2, 9); R(c, '#cfd8e8', S.px - PW0 / 2, PY - 3, PW0, 7); R(c, '#ff6b4a', S.px - PW0 / 2, PY - 3, 4, 7); R(c, '#ff6b4a', S.px + PW0 / 2 - 4, PY - 3, 4, 7);
        disc(c, '#14161f', S.bx, S.by, 4); disc(c, '#fff', S.bx, S.by, 3);
        if (S.stuck) txt(c, 'PRESS A', 80, 160, '#ffe08a', 9);
      }
    };
  }
  reg('brickbreaker', 'BRICK BREAKER', '#c9a0ff', 'Smash the rack of colour bricks with a bouncing ball.', 'Left / right slides the paddle, A serves the ball. Aim with the edge of the paddle. Lose the ball and you lose a life.', [['lr', 'Slide'], ['a', 'Serve']],
    breaker,
    function (c, w, h) { cart(c, w, h, '#10061c', '#2a1050', function () { var i; for (i = 0; i < 4; i++) { R(c, ['#ff6b6b', '#ffd24d', '#7dffb0', '#52c8ff'][i], 6 + i * 11, 8, 10, 5); R(c, ['#ff9d45', '#7dffb0', '#52c8ff', '#c9a0ff'][i], 6 + i * 11, 14, 10, 5); } disc(c, '#fff', 30, 28, 2); R(c, '#cfd8e8', 20, 38, 18, 3); }); }, 'a');

  // ------------------------------------------------------------------ SWEATWAY SURFERS (0.21.1, id gymrush): run the night gym in three lanes, the endless-runner way
  //   swipe (or the D-pad) left / right to change lanes, up to jump the barbells, down to roll under the pull-up bars; benches and racks you go round
  function rusher() {
    var HOR = 56, BOT = 198, LW = 46;
    function pz(z) { var p = 1 - Math.max(0, Math.min(1, z)); return p * p; }                  // 0 on the horizon .. 1 at your feet
    function lx(l, z) { return W / 2 + (l - 1) * (5 + (LW - 5) * pz(z)); }
    function ly(z) { return HOR + (BOT - HOR) * pz(z); }
    function laneAt(x) { return Math.max(0, Math.min(2, Math.round((x - W / 2) / LW) + 1)); }
    function put(S, l, k, z, len) { S.obs.push({ l: l, k: k, z: z, len: len || 0.02, hit: false }); }
    function spawn(G, S) {
      var r = G.rnd(0, 1), l = G.ri(0, 2), free, k, i, KS = ['low', 'high', 'block'];
      if (r < 0.38) { k = KS[G.ri(0, 2)]; put(S, l, k, 1, k === 'block' ? 0.16 : 0.02); free = (l + G.ri(1, 2)) % 3; for (i = 0; i < 4; i++) put(S, free, 'coin', 1 + i * 0.07); }
      else if (r < 0.66) { free = l; for (i = 0; i < 3; i++) if (i !== free) { k = KS[G.ri(0, 2)]; put(S, i, k, 1, k === 'block' ? 0.16 : 0.02); } if (G.rnd(0, 1) < 0.6) put(S, free, 'coin', 1); }
      else if (r < 0.86) { k = G.rnd(0, 1) < 0.5 ? 'low' : 'high'; for (i = 0; i < 3; i++) put(S, i, k, 1); }                 // a full row: jump it or roll under it
      else { for (i = 0; i < 6; i++) put(S, l, 'coin', 1 + i * 0.06); }
      S.next = Math.max(20, 50 - S.level * 3) + G.ri(0, 8);
    }
    return {
      init: function (G) { var S = G.S; S.lane = 1; S.x = lx(1, 0); S.jump = 0; S.roll = 0; S.obs = []; S.next = 40; S.dist = 0; S.passed = 0; },
      revive: function (G) { var S = G.S; S.obs = []; S.jump = 0; S.roll = 0; S.next = 50; },
      step: function (G, inp) {
        var S = G.S, i, o, sp = 0.0105 + S.level * 0.0013, me, air, low, front;
        if (inp.pressed.left) S.lane = Math.max(0, S.lane - 1);
        if (inp.pressed.right) S.lane = Math.min(2, S.lane + 1);
        if ((inp.pressed.up || inp.pressed.a) && !S.jump) { S.jump = 32; S.roll = 0; G.env.sfx('jump'); }
        if ((inp.pressed.down || inp.pressed.b) && !S.roll) { S.roll = 28; if (S.jump > 8) S.jump = 8; G.env.sfx('step'); }
        if (S.jump) S.jump--;
        if (S.roll) S.roll--;
        S.x += (lx(S.lane, 0) - S.x) * 0.38;
        S.dist += sp; S.next--;
        if (S.next <= 0) spawn(G, S);
        me = laneAt(S.x); air = S.jump > 5; low = S.roll > 3;
        for (i = S.obs.length - 1; i >= 0; i--) {
          o = S.obs[i]; o.z -= sp;
          front = o.z <= 0.05 && o.z + o.len >= -0.03;
          if (front && !o.hit && o.l === me) {
            if (o.k === 'coin') { if (!low || true) { G.add(5, S.x, ly(0) - 16, '#ffd24d'); S.obs.splice(i, 1); continue; } }
            else if (o.k === 'block' || (o.k === 'low' && !air) || (o.k === 'high' && !low)) { o.hit = true; G.hurt(S.x, ly(0) - 14); return; }
          }
          if (o.z + o.len < -0.14) { S.obs.splice(i, 1); if (o.k !== 'coin' && !o.hit && o.l === 1) { S.passed++; G.add(1, null); if (S.passed % 14 === 0) G.level(); } }
        }
      },
      draw: function (c, G) {
        var S = G.S, i, o, y, z, p, x, s, w, h, k, f = (S.t >> 2) & 1, jy, list;
        R(c, '#070914', 0, 0, W, H); R(c, '#0d1430', 0, 0, W, HOR + 2);
        for (i = 0; i < 9; i++) R(c, i & 1 ? '#1d2a6a' : '#16204e', 6 + i * 17, HOR - 18 - (i % 3) * 6, 12, 18 + (i % 3) * 6);   // the gym's racks against the far wall
        R(c, '#ff4fd8', 0, HOR - 1, W, 1);
        for (y = HOR; y < H; y += 2) { z = 1 - Math.sqrt((y - HOR) / (BOT - HOR)); w = 2 * (5 + (LW - 5) * pz(z)) * 1.5 + 12; R(c, '#111a36', W / 2 - w / 2, y, w, 2); }
        for (k = 0; k < 10; k++) { z = ((k / 10) - (S.dist * 3) % 0.1 * 10 / 10 + 1) % 1; z = (k / 10 + 1 - (S.dist * 2.5) % 1) % 1; y = ly(z); w = 2 * (5 + (LW - 5) * pz(z)) * 1.5 + 12; R(c, '#1a2650', W / 2 - w / 2, y, w, 1); }   // the floor rushing by
        for (k = 0; k < 4; k++) for (z = 0; z < 1; z += 0.05) { x = W / 2 + (k - 1.5) * (5 + (LW - 5) * pz(z)); R(c, k === 0 || k === 3 ? '#52c8ff' : '#2a3b7a', x, ly(z), 1, 2); }
        list = S.obs.slice().sort(function (a, b) { return b.z - a.z; });
        for (i = 0; i < list.length; i++) {
          o = list[i]; if (o.z > 1.02) continue; p = pz(o.z); x = lx(o.l, o.z); y = ly(o.z); s = 0.2 + 0.8 * p;
          if (o.k === 'coin') { disc(c, '#7a5b10', x, y - 10 * s, Math.max(1, 4 * s)); disc(c, '#ffd24d', x, y - 10 * s, Math.max(1, 3 * s)); continue; }
          w = Math.max(4, 34 * s); h = Math.max(2, 8 * s);
          if (o.k === 'low') { R(c, '#cfd8e8', x - w / 2, y - h, w, Math.max(1, 2 * s)); R(c, '#ff5a5a', x - w / 2 - 2 * s, y - h * 1.6, Math.max(2, 4 * s), h * 1.6); R(c, '#ff5a5a', x + w / 2 - 2 * s, y - h * 1.6, Math.max(2, 4 * s), h * 1.6); }
          else if (o.k === 'high') { R(c, '#8892b0', x - w / 2, y - 30 * s, Math.max(1, 2 * s), 30 * s); R(c, '#8892b0', x + w / 2 - 2 * s, y - 30 * s, Math.max(1, 2 * s), 30 * s); for (k = 0; k < 6; k++) R(c, k & 1 ? '#111' : '#ffd24d', x - w / 2 + k * w / 6, y - 30 * s, w / 6, Math.max(1, 3 * s)); }
          else { var z2 = o.z + o.len, y2 = ly(z2), x2 = lx(o.l, z2), s2 = 0.2 + 0.8 * pz(z2), w2 = Math.max(4, 34 * s2); h = Math.max(4, 16 * s);
            R(c, '#3b2a55', x2 - w2 / 2, y2 - 16 * s2, w2, Math.max(1, y - y2)); R(c, '#6a4a9a', x - w / 2, y - h, w, h); R(c, '#c9a0ff', x - w / 2, y - h, w, Math.max(1, 2 * s)); }
        }
        jy = S.jump ? DS(3.141592653589793 * (32 - S.jump) / 32) * 26 : 0;
        R(c, 'rgba(0,0,0,.4)', S.x - 7 + Math.round(jy / 8), BOT + 1, 14 - Math.round(jy / 4), 3);      // the shadow shrinks as you jump
        if (S.roll > 3) { R(c, '#52c8ff', S.x - 9, BOT - 8, 18, 8); R(c, '#cfe9ff', S.x - 6, BOT - 7, 4, 2); ICON.hero(c, S.x, BOT - 2, f); }
        else ICON.hero(c, S.x, BOT - 6 - jy, f);
        txt(c, Math.floor(S.dist * 40) + ' m', W - 4, 12, '#9ff3ff', 7, 'right');
      }
    };
  }
  reg('gymrush', 'SWEATWAY SURFERS', '#ff4fd8', 'Sprint the night gym\'s three lanes, no brakes: the endless runner.', 'Swipe left or right to change lanes, up to jump the barbells, down to roll under the bars. Go round the benches and grab the coins. The D-pad works too (up or A jumps, down or B rolls).', [['lr', 'Lane'], ['a', 'Jump'], ['b', 'Roll']],
    rusher,
    function (c, w, h) { cart(c, w, h, '#070914', '#1d2a6a', function () { R(c, '#2a3b7a', 26, 6, 2, 40); R(c, '#2a3b7a', 32, 6, 2, 40); R(c, '#cfd8e8', 14, 30, 26, 2); R(c, '#ff5a5a', 12, 26, 4, 8); R(c, '#ff5a5a', 38, 26, 4, 8); disc(c, '#ffd24d', 44, 14, 3); ICON.hero(c, 28, 42, 0); }); }, 'up');

  // ------------------------------------------------------------------ REP REP REVOLUTION (0.21.1, id stepclass): the arrows rise, step on them as they reach the top, on the beat
  function stepper() {
    var TY = 30, COL = [34, 64, 96, 126], DIRS = ['left', 'down', 'up', 'right'], CLR = ['#ff5ad1', '#52c8ff', '#7dffb0', '#ffd24d'];
    var UP = ['.....X.....', '....XXX....', '...XXXXX...', '..XXXXXXX..', '.XXXXXXXXX.', 'XXXXXXXXXXX', '...XXXXX...', '...XXXXX...', '...XXXXX...', '...XXXXX...', '...XXXXX...'];
    var PTS = [], OUT = [];
    UP.forEach(function (row, y) { row.split('').forEach(function (ch, x) { if (ch === 'X') { PTS.push([x, y]); if (y === 0 || x === 0 || x === 10 || UP[y - 1][x] !== 'X' || row[x - 1] !== 'X' || row[x + 1] !== 'X' || (UP[y + 1] && UP[y + 1][x] !== 'X') || !UP[y + 1]) OUT.push([x, y]); } }); });
    function arrow(c, cx, cy, d, col, outline) {
      var P = outline ? OUT : PTS, i, x, y, q;
      for (i = 0; i < P.length; i++) {
        x = P[i][0]; y = P[i][1];
        q = d === 0 ? [y, x] : d === 1 ? [x, 10 - y] : d === 2 ? [x, y] : [10 - y, x];
        R(c, col, cx - 5 + q[0], cy - 5 + q[1], 1, 1);
      }
    }
    return {
      init: function (G) { var S = G.S; S.notes = []; S.bt = 0; S.beat = 0; S.bpm = 96; S.hp = 100; S.combo = 0; S.best = 0; S.judge = ''; S.jt = 0; S.lit = [0, 0, 0, 0]; S.hits = 0; S.last = -1; S.rep = 0; },
      revive: function (G) { var S = G.S; S.notes = []; S.hp = 70; S.combo = 0; },
      spots: function () { return DIRS.map(function (d, i) { return { x: COL[i], y: 206, btn: d }; }); },   // touch a column's pad at the bottom
      layout: function () { return 'own'; },
      step: function (G, inp) {
        var S = G.S, fpb = 3600 / S.bpm / 2, sp = 1.5 + S.level * 0.12, i, n, d, best, bi, dy, ch, k;
        S.bt++;
        if (S.bt >= fpb) {
          S.bt -= fpb; S.beat++;
          if (S.beat % 2 === 0) G.env.sfx('step');                                         // the class's beat
          ch = S.beat % 2 === 0 ? 0.72 : Math.min(0.5, 0.12 + S.level * 0.07);
          if (S.beat > 4 && G.rnd(0, 1) < ch) {
            do { d = G.ri(0, 3); } while (d === S.last && S.rep >= 2);
            S.rep = d === S.last ? S.rep + 1 : 0; S.last = d;
            S.notes.push({ d: d, y: H + 8, hit: false });
            if (S.level >= 3 && S.beat % 8 === 0 && G.rnd(0, 1) < 0.3) { k = (d + G.ri(1, 3)) % 4; S.notes.push({ d: k, y: H + 8, hit: false }); }   // a jump: two at once
          }
        }
        for (i = 0; i < 4; i++) if (S.lit[i] > 0) S.lit[i]--;
        if (S.jt > 0) S.jt--;
        for (d = 0; d < 4; d++) {
          if (!inp.pressed[DIRS[d]]) continue;
          S.lit[d] = 6; best = 99; bi = -1;
          for (i = 0; i < S.notes.length; i++) { n = S.notes[i]; if (n.d !== d || n.hit) continue; dy = Math.abs(n.y - TY); if (dy < best) { best = dy; bi = i; } }
          if (bi < 0 || best > 15) continue;
          S.notes[bi].hit = true; S.combo++; S.best = Math.max(S.best, S.combo); S.hits++;
          if (best <= 4) { S.judge = 'PERFECT'; G.add(10 + Math.min(10, S.combo >> 3), COL[d], TY, CLR[d]); S.hp = Math.min(100, S.hp + 2); }
          else if (best <= 9) { S.judge = 'GREAT'; G.add(6, COL[d], TY, CLR[d]); S.hp = Math.min(100, S.hp + 1); }
          else { S.judge = 'GOOD'; G.add(3, null); }
          S.jt = 26;
          if (S.hits % 30 === 0) { S.bpm += 8; G.level(); }
        }
        for (i = S.notes.length - 1; i >= 0; i--) {
          n = S.notes[i]; n.y -= sp;
          if (n.hit) { S.notes.splice(i, 1); continue; }
          if (n.y < TY - 16) {
            S.notes.splice(i, 1); S.combo = 0; S.judge = 'MISS'; S.jt = 26; S.hp -= 14;
            if (S.hp <= 0) { S.hp = 0; G.hurt(COL[n.d], TY); return; }
          }
        }
      },
      draw: function (c, G) {
        var S = G.S, i, n, pulse = S.bt < 6 && S.beat % 2 === 0;
        R(c, '#0c0718', 0, 0, W, H);
        for (i = 0; i < 4; i++) R(c, pulse ? 'rgba(255,79,216,.10)' : 'rgba(255,255,255,.035)', COL[i] - 13, 0, 26, H);
        for (i = 0; i < 4; i++) { arrow(c, COL[i], TY, i, S.lit[i] ? CLR[i] : '#5b6488', !S.lit[i]); }
        for (i = 0; i < S.notes.length; i++) { n = S.notes[i]; if (n.y < H + 6) arrow(c, COL[n.d], n.y, n.d, CLR[n.d], false); }
        R(c, '#222844', 8, 4, W - 16, 4); R(c, S.hp > 30 ? '#7dffb0' : '#ff5a5a', 8, 4, Math.round((W - 16) * S.hp / 100), 4);
        if (S.jt > 0) { txt(c, S.judge, W / 2, 62, S.judge === 'MISS' ? '#ff6b6b' : S.judge === 'PERFECT' ? '#ffd24d' : '#9ff3ff', 9); }
        if (S.combo >= 4) txt(c, S.combo + ' COMBO', W / 2, 76, '#ff4fd8', 7);
        for (i = 0; i < 4; i++) { R(c, S.lit[i] ? CLR[i] : '#1b2140', COL[i] - 12, 200, 24, 14); arrow(c, COL[i], 207, i, S.lit[i] ? '#0c0718' : '#5b6488', false); }   // the pads you step on
      }
    };
  }
  reg('stepclass', 'REP REP REVOLUTION', '#ff5ad1', 'The dance-arrow game: arrows rise on the beat, step on them as they reach the top.', 'Press the matching direction (or tap its pad at the bottom) when an arrow reaches the outline at the top. Spot on is PERFECT; too many misses empty your bar. Two arrows at once: press both.', [['dpad', 'Step']],
    stepper,
    function (c, w, h) { cart(c, w, h, '#0c0718', '#3a1050', function () { R(c, '#ff5ad1', 8, 10, 10, 10); R(c, '#52c8ff', 22, 22, 10, 10); R(c, '#7dffb0', 36, 6, 10, 10); R(c, '#ffd24d', 50, 18, 10, 10); }); });

  // ------------------------------------------------------------------ SICS VS SICS (0.24.0, id sicsvs; idea #95): watch two Sics play paddle ball; bet bolts on the winner
  // Bolts are Sics's own play money: you start with 100 and every finished workout adds 10 (cfg bolts). The stake is settled when the match ends.
  var VS = { cur: null };
  function purse() { try { var b = SIC.cfg.get('bolts'); return typeof b === 'number' ? b : 100; } catch (e) { return 100; } }
  var STAKES = [10, 25, 50], HEAD = ['..XXXXX..', '.XXXXXXX.', 'XXOOOOOXX', 'XOEOOOEOX', 'XOOOOOOOX', 'XXOOOOOXX', '.XXXXXXX.', '..X...X..', '.XX...XX.'];
  function vsSpec(bolts) {
    var L = 10, RR = 150, TOP = 40, BOTY = 188, PW = 30, WIN = 4, COLS = ['#4fb4ff', '#ff5a5a'], NAMES = ['BLUE SICS', 'RED SICS'];
    function head(c, x, y, col, blink) { var r, k, ch; for (r = 0; r < HEAD.length; r++) for (k = 0; k < 9; k++) { ch = HEAD[r][k]; if (ch === '.') continue; R(c, ch === 'X' ? col : ch === 'E' ? (blink ? '#0b0f1a' : '#9ff3ff') : '#0b0f1a', x - 9 + k * 2, y - 9 + r * 2, 2, 2); } }
    function odds(S) { var p = S.form[0] / (S.form[0] + S.form[1]); return [clamp(Math.round(10 / p) / 10, 1.2, 4), clamp(Math.round(10 / (1 - p)) / 10, 1.2, 4)]; }
    function serve(G, toward) { var S = G.S; S.bx = 80; S.by = 114; S.vy = toward ? 1.7 : -1.7; S.vx = (G.rnd(0, 1) < 0.5 ? -1 : 1) * (0.7 + G.rnd(0, 0.8)); S.err = [G.rnd(-9, 9), G.rnd(-9, 9)]; S.wait = 40; }
    return {
      lives: null,
      init: function (G) { var S = G.S; S.vs = true; S.ph = 'bet'; S.pick = 0; S.st = 0; S.bolts = Math.max(0, bolts); S.idle = 0; S.form = [0.8 + G.rnd(0, 0.45), 0.8 + G.rnd(0, 0.45)]; S.pts = [0, 0]; S.px = [80, 80]; S.end = 0; S.delta = 0; S.won = -1; S.hits = 0; serve(G, G.rnd(0, 1) < 0.5); while (S.st > 0 && STAKES[S.st] > S.bolts) S.st--; },
      spots: function (G) { return G.S.ph === 'bet' ? [{ x: 42, y: 112, btn: 'left' }, { x: 118, y: 112, btn: 'right' }, { x: 80, y: 190, btn: 'a' }] : []; },
      layout: function () { return 'own'; },
      go: function (G, i, inp) { if (G.S.ph !== 'bet') return; if (i === 0) inp.pressed.left = true; else if (i === 1) inp.pressed.right = true; else inp.pressed.a = true; },
      step: function (G, inp) {
        var S = G.S, k, sp, tgt, o;
        if (S.ph === 'bet') {
          S.idle++;
          if (inp.pressed.left) { S.pick = 0; S.idle = 0; } if (inp.pressed.right) { S.pick = 1; S.idle = 0; }
          if (inp.pressed.up && S.st < 2 && STAKES[S.st + 1] <= S.bolts) { S.st++; S.idle = 0; } if (inp.pressed.down && S.st > 0) { S.st--; S.idle = 0; }
          if (inp.pressed.a || inp.pressed.b || S.idle > 360) { S.ph = 'play'; S.stake = S.bolts >= STAKES[S.st] ? STAKES[S.st] : 0; G.env.sfx('level'); G.say(NAMES[S.pick] + ' · ' + (S.stake ? S.stake + ' BOLTS' : 'FOR FUN'), 70); }
          return;
        }
        if (S.ph === 'end') { S.end++; if (S.end > 150) S.over = true; return; }
        for (o = 0; o < ((inp.held.a || inp.held.b) ? 2 : 1); o++) {                // hold A to fast-forward
          for (k = 0; k < 2; k++) {                                                   // each Sics follows the ball when it comes his way
            var coming = k === 0 ? S.vy < 0 : S.vy > 0; tgt = coming ? S.bx + S.err[k] : 80;
            sp = (coming ? 1.25 : 0.6) * S.form[k] * (1 + S.hits * 0.02);
            if (S.px[k] < tgt - 1) S.px[k] = Math.min(tgt, S.px[k] + sp); else if (S.px[k] > tgt + 1) S.px[k] = Math.max(tgt, S.px[k] - sp);
            S.px[k] = clamp(S.px[k], L + PW / 2, RR - PW / 2);
          }
          if (S.wait > 0) { S.wait--; continue; }
          S.bx += S.vx; S.by += S.vy;
          if (S.bx < L + 3) { S.bx = L + 3; S.vx = -S.vx; } if (S.bx > RR - 3) { S.bx = RR - 3; S.vx = -S.vx; }
          for (k = 0; k < 2; k++) {
            var py = k === 0 ? TOP : BOTY;
            if ((k === 0 && S.vy < 0 && S.by <= py + 3 && S.by >= py - 3) || (k === 1 && S.vy > 0 && S.by >= py - 3 && S.by <= py + 3)) {
              if (Math.abs(S.bx - S.px[k]) <= PW / 2 + 2) { S.vy = -S.vy * 1.04; S.vx = clamp(S.vx + (S.bx - S.px[k]) * 0.06, -2.6, 2.6); S.hits++; S.err[k] = G.rnd(-12, 12) * (1.3 - S.form[k] * 0.6); G.env.sfx('tick'); }
            }
          }
          if (S.by < TOP - 12 || S.by > BOTY + 12) {
            var who = S.by < TOP ? 1 : 0; S.pts[who]++; G.env.sfx('coin'); G.fx.burst(S.bx, S.by < TOP ? TOP : BOTY, COLS[who], 8);
            if (S.pts[who] >= WIN) { S.ph = 'end'; S.won = who; var m = odds(S)[S.pick]; if (who === S.pick) { S.delta = Math.round(S.stake * (m - 1)); G.add(S.stake ? S.stake + S.delta : 0, 80, 114, COLS[who]); } else S.delta = -S.stake; G.say(NAMES[who] + ' WINS', 150); return; }
            serve(G, who === 0); S.hits = 0;
          }
        }
      },
      draw: function (c, G) {
        var S = G.S, od = odds(S), k;
        R(c, '#070a16', 0, 0, W, H); R(c, '#0e1430', L, 22, RR - L, 186);
        for (k = 0; k < 16; k++) R(c, 'rgba(255,255,255,.12)', L + 4 + k * 9, 113, 5, 1);
        if (S.ph === 'bet') {
          txt(c, 'SICS VS SICS', W / 2, 30, '#ffe08a', 10);
          for (k = 0; k < 2; k++) { var x = k ? 118 : 42; R(c, S.pick === k ? COLS[k] : '#1b2140', x - 30, 78, 60, 70); head(c, x, 100, S.pick === k ? '#0b0f1a' : COLS[k], false); txt(c, k ? 'RED' : 'BLUE', x, 128, S.pick === k ? '#0b0f1a' : COLS[k], 7); txt(c, 'PAYS ' + od[k] + 'X', x, 140, S.pick === k ? '#0b0f1a' : '#c8d0f0', 6); }
          txt(c, 'BOLTS ' + S.bolts, W / 2, 162, '#9dffc4', 7);
          txt(c, S.bolts >= STAKES[0] ? 'BET ' + STAKES[S.st] + '  (UP / DOWN)' : 'NO BOLTS: FOR FUN', W / 2, 174, '#c8d0f0', 6);
          R(c, '#ffd24d', 52, 182, 56, 16); txt(c, 'START', 80, 193, '#0b0f1a', 7);
          return;
        }
        for (k = 0; k < 2; k++) { var y = k ? BOTY : TOP; R(c, COLS[k], S.px[k] - PW / 2, y - 2, PW, 4); head(c, S.px[k], k ? BOTY + 16 : TOP - 16, COLS[k], (S.t >> 4) % 9 === k); }
        disc(c, '#ffffff', S.bx, S.by, 3);
        txt(c, String(S.pts[0]), 12, 118, COLS[0], 8); txt(c, String(S.pts[1]), 12, 110 + 18, COLS[1], 8);
        txt(c, (S.pick ? 'RED' : 'BLUE') + (S.stake ? ' · ' + S.stake : ''), W - 26, 118, '#c8d0f0', 5);
        if (S.ph === 'end') { R(c, 'rgba(0,0,0,.6)', 20, 90, 120, 48); txt(c, S.won === S.pick ? 'YOU WIN!' : 'YOU LOSE', W / 2, 108, S.won === S.pick ? '#9dffc4' : '#ff6b6b', 9); txt(c, S.stake ? (S.delta >= 0 ? '+' : '') + S.delta + ' BOLTS' : 'JUST FOR FUN', W / 2, 124, '#ffe08a', 7); }
      }
    };
  }
  K.add({ id: 'sicsvs', title: 'SICS VS SICS', color: '#4fb4ff', blurb: 'Blue Sics against Red Sics at paddle ball. Pick a side, bet your bolts.', how: 'Left or right picks a Sics (the underdog pays more), up and down change the bet, A starts. Then just watch: hold A to fast-forward. Every finished workout earns 10 bolts.', legend: ['Left / right: pick Blue or Red', 'Up / down: the bet', 'A: start (hold to fast-forward)'], group: 'arcade', tap: null,
    icon: function (c, w, h) { cart(c, w, h, '#070a16', '#1b2250', function () { R(c, '#4fb4ff', 8, 8, 16, 4); R(c, '#ff5a5a', w - 24, h - 12, 16, 4); disc(c, '#ffffff', w / 2, h / 2, 3); }); },
    make: function (env) { var inst = make(env, vsSpec(purse())); VS.cur = inst; return inst; } });
  SIC.on('retro:over', function (id) {                                            // settle the bet
    if (id !== 'sicsvs' || !VS.cur) return; var S = VS.cur.state(); VS.cur = null;
    if (!S || S.ph !== 'end' || !S.delta) return;
    try { SIC.cfg.set('bolts', Math.max(0, purse() + S.delta)); } catch (e) {}
  });
  SIC.on('workout:finished', function () { try { SIC.cfg.set('bolts', purse() + 10); } catch (e) {} });
})();
