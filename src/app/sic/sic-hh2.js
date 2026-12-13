/* ============================================================================================
   SIC handheld games, part 2 (v0.15.0): WHACK, JUGGLE, STACK and TIMING engines (4 + 3 + 3 + 3 games).
   Same rules as part 1 (see sic-hh1.js): original names and art, a 160 x 224 screen, every random number from env.rnd, nothing reads a clock.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.games || !SIC.games.hh) return;
  var DS = SIC.games.kit.dsin, K = SIC.games.hh, R = K.R, disc = K.disc, txt = K.txt, clamp = K.clamp, ICON = K.ICON, backdrop = K.backdrop, make = K.make, W = K.W, H = K.H, cart = K.cart;
  var TH = {
    gym: { a: '#151a3a', b: '#2d3a7a', floor: '#2a2f55', y: 204 }, dusk: { a: '#2a1840', b: '#d9654a', floor: '#3a2340', y: 204 }, mint: { a: '#0f3a3a', b: '#2bb5a0', floor: '#13544f', y: 204 },
    sky: { a: '#2a6fc9', b: '#9fd7ff', floor: '#2f7d4f', y: 206, far: 'rgba(255,255,255,.35)' }, night: { a: '#080a1c', b: '#1b2250', floor: '#202645', y: 204 },
    lawn: { a: '#2d7a3a', b: '#8ad66a', floor: '#3a5a2a', y: 206, far: 'rgba(255,255,255,.2)' }, warm: { a: '#4a2316', b: '#e09a4a', floor: '#6b3a1f', y: 204 }, cave: { a: '#1a1020', b: '#4a2a55', floor: '#2d1b35', y: 204 }
  };
  function reg(id, title, color, blurb, how, legend, spec, icon, tap) { K.def(id, title, color, blurb, how, legend, spec, icon, tap); }   // 0.19.0: packed at the end

  // ------------------------------------------------------------------ WHACK: things pop out of holes, hit them (A) before they duck away
  // cfg: { cols, rows, theme, hole(c,x,y), up(c,x,y,k,hit), bad(c,x,y,k), mallet(c,x,y,swing), badRate, stay }
  function whackSpec(cfg) {
    var CX = cfg.cols, RY = cfg.rows, n = CX * RY, GX = 160 / CX, TOP = cfg.top || 72, GY = (cfg.gapY || 44);
    function pos(i) { return { x: GX * ((i % CX) + 0.5), y: TOP + GY * (Math.floor(i / CX) + 1) }; }
    return {
      init: function (G) { var S = G.S; S.cols = CX; S.cur = Math.floor(n / 2); S.cr = []; S.next = 50; S.swing = 0; S.hits = 0; },
      revive: function (G) { G.S.cr = []; G.S.next = 40; },
      spots: function () { var o = [], i, p; for (i = 0; i < n; i++) { p = pos(i); o.push({ x: p.x, y: p.y - 8 }); } return o; },   // 0.19.0: bonk a hole by touching it, or with its own button
      layout: function () { return 'grid'; },
      go: function (G, i, inp) { G.S.cur = i; inp.pressed.a = true; },
      step: function (G, inp) {
        var S = G.S, i, c, col = S.cur % CX, row = Math.floor(S.cur / CX), rise = 8, stay = Math.max(20, (cfg.stay || 54) - S.level * 5), p;
        if (inp.pressed.left) col = Math.max(0, col - 1); if (inp.pressed.right) col = Math.min(CX - 1, col + 1);
        if (inp.pressed.up) row = Math.max(0, row - 1); if (inp.pressed.down) row = Math.min(RY - 1, row + 1);
        S.cur = row * CX + col; if (S.swing > 0) S.swing--;
        if (inp.pressed.a || inp.pressed.b) {
          S.swing = 7; G.env.sfx('hit');
          for (i = 0; i < S.cr.length; i++) {
            c = S.cr[i];
            if (c.i === S.cur && !c.hit && c.t > 2 && c.t < rise + stay + 3) {
              p = pos(c.i); c.hit = true; c.t = Math.max(c.t, rise + stay);
              if (c.bad) { G.hurt(p.x, p.y - 12); return; }
              G.add(10, p.x, p.y - 14, '#ffe08a'); S.hits++; if (S.hits % 12 === 0) G.level(); break;
            }
          }
        }
        S.next--;
        if (S.next <= 0) {
          var free = [], k; for (k = 0; k < n; k++) { var used = false, j; for (j = 0; j < S.cr.length; j++) if (S.cr[j].i === k) used = true; if (!used) free.push(k); }
          if (free.length && S.cr.length < Math.min(4, 1 + S.level)) S.cr.push({ i: free[G.ri(0, free.length - 1)], t: 0, bad: G.rnd(0, 1) < (cfg.badRate == null ? 0.16 : cfg.badRate), hit: false });
          S.next = Math.max(14, 50 - S.level * 5) + G.ri(0, 12);
        }
        for (i = S.cr.length - 1; i >= 0; i--) {
          c = S.cr[i]; c.t++;
          if (c.t === rise + stay && !c.hit) { if (!c.bad) { p = pos(c.i); S.cr.splice(i, 1); G.hurt(p.x, p.y - 8); return; } }
          if (c.t > rise * 2 + stay) S.cr.splice(i, 1);
        }
      },
      draw: function (c, G) {
        var S = G.S, i, cr, p, k, rise = 8, stay = Math.max(20, (cfg.stay || 54) - S.level * 5), cu;
        backdrop(c, cfg.theme, S.t);
        if (cfg.scenery) cfg.scenery(c, S.t);
        for (i = 0; i < n; i++) { p = pos(i); cfg.hole(c, p.x, p.y); }
        for (i = 0; i < S.cr.length; i++) {
          cr = S.cr[i]; p = pos(cr.i);
          k = cr.t < rise ? cr.t / rise : cr.t < rise + stay ? 1 : Math.max(0, 1 - (cr.t - rise - stay) / rise);
          c.save(); c.beginPath(); c.rect(p.x - 20, p.y - 40, 40, 40); c.clip();
          if (cr.bad) cfg.bad(c, p.x, p.y + 18 - k * 22, k, cr.hit); else cfg.up(c, p.x, p.y + 18 - k * 22, k, cr.hit);
          c.restore();
          if (cfg.front) cfg.front(c, p.x, p.y);
        }
        cu = pos(S.cur);
        if (((S.t >> 3) & 1) || S.swing) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(Math.round(cu.x) - 15.5, Math.round(cu.y) - 33.5, 31, 40); }
        cfg.mallet(c, cu.x + 12, cu.y - 28, S.swing);
      }
    };
  }
  var hole = function (col, rim) { return function (c, x, y) { disc(c, rim, x, y + 2, 14); R(c, rim, x - 14, y - 10, 29, 12); disc(c, col, x, y, 12); R(c, col, x - 12, y - 8, 25, 8); }; };
  var mallet = function (c, x, y, sw) { var a = sw ? 10 : 0; R(c, '#2b2f3f', x - 3, y - 2 + a, 3, 16); R(c, '#c99a5b', x - 2, y - 1 + a, 1, 14); R(c, '#2b2f3f', x - 9 + (sw ? -2 : 0), y - 8 + a, 14, 8); R(c, '#ff6b4a', x - 8 + (sw ? -2 : 0), y - 7 + a, 12, 6); R(c, '#ffb89a', x - 8 + (sw ? -2 : 0), y - 7 + a, 12, 1); };
  function critter(kind) {
    return function (c, x, y, k, hit) { if (hit) { c.globalAlpha = 0.85; } ICON[kind](c, x, y); if (hit) { c.globalAlpha = 1; R(c, '#ffe08a', x - 6, y - 12, 2, 2); R(c, '#ffe08a', x + 4, y - 11, 2, 2); } };
  }
  reg('gophergarage', 'GOPHER GARAGE', '#ffd24d', 'Hard-hat gophers pop out of the floor. Bonk them.', 'D-pad picks a hole, A swings the mallet. A gopher that gets away costs a life, and so does the cat.', [['dpad', 'Aim'], ['a', 'Bonk']],
    function () { return whackSpec({ cols: 3, rows: 3, theme: TH.warm, hole: hole('#1a0f08', '#8a5a2b'), up: critter('gopher'), bad: critter('cat'), mallet: mallet, top: 42, gapY: 54 }); },
    function (c, w, h) { cart(c, w, h, '#4a2316', '#e09a4a', function () { disc(c, '#1a0f08', 14, 34, 9); disc(c, '#1a0f08', 40, 34, 9); ICON.gopher(c, 14, 26); ICON.cat(c, 40, 24); }); });
  reg('roachpatrol', 'ROACH PATROL', '#c99a5b', 'Roaches in the pantry! Smack them; spare the cat.', 'D-pad picks a hole, A swats. Missing a roach costs a life, and so does hitting the cat.', [['dpad', 'Aim'], ['a', 'Swat']],
    function () { return whackSpec({ cols: 3, rows: 3, theme: TH.dusk, hole: hole('#10080c', '#5a3340'), up: critter('roach'), bad: critter('cat'), mallet: mallet, top: 42, gapY: 54, badRate: 0.2 }); },
    function (c, w, h) { cart(c, w, h, '#2a1840', '#d9654a', function () { disc(c, '#10080c', 14, 34, 9); disc(c, '#10080c', 40, 34, 9); ICON.roach(c, 14, 26); ICON.cat(c, 40, 26); }); });
  reg('birdstrike', 'BIRD STRIKE', '#7aa7d6', 'Cheeky birds peck at the lawn. Shoo them.', 'D-pad picks a nest, A shoos. Birds that peck the grass cost a life; the shaker is not a bird, so leave it.', [['dpad', 'Aim'], ['a', 'Shoo']],
    function () { return whackSpec({ cols: 3, rows: 3, theme: TH.lawn, hole: hole('#1d3a14', '#5a8a3a'), up: critter('bird'), bad: critter('shaker'), mallet: mallet, top: 60, gapY: 64, stay: 60 }); },
    function (c, w, h) { cart(c, w, h, '#2d7a3a', '#8ad66a', function () { ICON.bird(c, 16, 24); ICON.bird(c, 38, 30); ICON.shaker(c, 28, 12); }); });
  reg('pumpmole', 'PUMP POPPERS', '#ff6b8a', 'Hearts and bombs pop up the pipes. Only pop the hearts.', 'D-pad picks a pipe, A pops. Let the bombs sink back; hit a bomb and it blows. A heart that escapes costs a life.', [['dpad', 'Aim'], ['a', 'Pop']],
    function () { return whackSpec({ cols: 3, rows: 3, theme: TH.night, hole: hole('#05060f', '#3a4478'), up: critter('heart'), bad: critter('bomb'), mallet: mallet, top: 56, gapY: 70, badRate: 0.28 }); },
    function (c, w, h) { cart(c, w, h, '#080a1c', '#1b2250', function () { ICON.heart(c, 14, 26); ICON.bomb(c, 40, 26); }); });

  // ------------------------------------------------------------------ JUGGLE: balls arc between spots; keep the juggler under the next one to land
  // cfg: { slots, balls, theme, ball(c,x,y,t), hero(c,x,y,f), floorY }
  function juggleSpec(cfg) {
    var N = cfg.slots, FY = cfg.floorY || 190;
    function sx(i) { return 20 + i * ((W - 40) / (N - 1)); }
    function beat(S) { return Math.max(16, 34 - S.level * 3); }
    return {
      init: function (G) { var S = G.S, k; S.pc = Math.floor(N / 2); S.balls = []; S.thrown = 0; S.land = 0;
        for (k = 0; k < cfg.balls; k++) S.balls.push({ a: G.ri(0, N - 1), b: G.ri(0, N - 1), t: -k * beat(S) - 20 }); S.F = beat(S) * cfg.balls; },
      revive: function (G) { var S = G.S, k; for (k = 0; k < S.balls.length; k++) { S.balls[k].t = -k * beat(S) - 20; S.balls[k].a = S.balls[k].b; S.balls[k].b = G.ri(0, N - 1); } },
      spots: function () { var o = [], i; for (i = 0; i < N; i++) o.push({ x: sx(i), y: FY }); return o; },
      layout: function () { return 'row'; },
      go: function (G, i) { G.S.pc = i; },
      step: function (G, inp) {
        var S = G.S, i, b, F, k;
        if (inp.pressed.left) S.pc = Math.max(0, S.pc - 1); if (inp.pressed.right) S.pc = Math.min(N - 1, S.pc + 1);
        F = beat(S) * cfg.balls; S.F = F;
        for (i = 0; i < S.balls.length; i++) {
          b = S.balls[i]; b.t++;
          if (b.t >= F) {
            if (b.b === S.pc) { G.add(10, sx(b.b), FY - 10, '#ffe08a'); S.land++; if (S.land % 12 === 0) G.level(); b.a = b.b; k = G.ri(0, N - 2); b.b = k >= b.a ? k + 1 : k; b.t = 0; G.env.sfx('catch'); }
            else { G.hurt(sx(b.b), FY); b.a = b.b; b.b = S.pc; b.t = -30; return; }
          }
        }
      },
      draw: function (c, G) {
        var S = G.S, i, b, u, x, y, F = S.F || 60, hp = 150;
        backdrop(c, cfg.theme, S.t);
        for (i = 0; i < N; i++) R(c, i === S.pc ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.1)', sx(i) - 12, FY + 8, 24, 3);
        for (i = 0; i < S.balls.length; i++) {
          b = S.balls[i]; if (b.t < 0) { x = sx(b.a); y = FY - 20 - ((S.t >> 3) & 1); cfg.ball(c, x, y, S.t); continue; }
          u = Math.min(1, b.t / F); x = sx(b.a) + (sx(b.b) - sx(b.a)) * u; y = FY - 16 - 4 * hp * u * (1 - u); cfg.ball(c, x, y, S.t);
        }
        cfg.hero(c, sx(S.pc), FY, (S.t >> 3) & 1, 1);
      }
    };
  }
  var jugHero = function (c, x, y, f) { ICON.hero(c, x, y, f); R(c, '#2b2f3f', x - 8, y - 4, 3, 2); R(c, '#2b2f3f', x + 6, y - 4, 3, 2); };
  reg('kettlecircus', 'KETTLE CIRCUS', '#ff9d45', 'Keep three kettlebells in the air.', 'Left / right moves the juggler under the next kettlebell to land. Drop one and you lose a life.', [['lr', 'Move']],
    function () { return juggleSpec({ slots: 3, balls: 3, theme: TH.dusk, ball: function (c, x, y) { ICON.kettle(c, x, y); }, hero: jugHero }); },
    function (c, w, h) { cart(c, w, h, '#2a1840', '#d9654a', function () { ICON.kettle(c, 12, 12); ICON.kettle(c, 28, 8); ICON.kettle(c, 44, 14); ICON.hero(c, 28, 34, 0); }); });
  reg('ballhop', 'BALL HOP', '#52e0e0', 'Four spots and a pack of bouncing balls.', 'Left / right moves along the four spots. Be under each ball when it lands.', [['lr', 'Move']],
    function () { return juggleSpec({ slots: 4, balls: 4, theme: TH.mint, ball: function (c, x, y) { ICON.ball(c, x, y); }, hero: jugHero }); },
    function (c, w, h) { cart(c, w, h, '#0f3a3a', '#2bb5a0', function () { ICON.ball(c, 10, 12); ICON.ball(c, 24, 6); ICON.ball(c, 38, 12); ICON.ball(c, 46, 20); ICON.hero(c, 28, 34, 1); }); });
  reg('plateflip', 'PLATE FLIP', '#ffd24d', 'A spinning-plate act: keep every plate up.', 'Left / right moves the performer under each plate as it comes down.', [['lr', 'Move']],
    function () { return juggleSpec({ slots: 5, balls: 3, theme: TH.night, ball: function (c, x, y) { ICON.plate(c, x, y); }, hero: jugHero }); },
    function (c, w, h) { cart(c, w, h, '#080a1c', '#1b2250', function () { ICON.plate(c, 10, 14); ICON.plate(c, 28, 8); ICON.plate(c, 46, 14); ICON.hero(c, 28, 34, 0); }); });

  // ------------------------------------------------------------------ STACK: a block slides side to side; drop it (A) onto the tower
  // cfg: { theme, block(c,x,y,w,h,i,perfect), top }
  function stackSpec(cfg) {
    var BH = 10, BASE = 196;
    return {
      init: function (G) { var S = G.S; S.tw = [{ x: 50, w: 60 }]; S.x = 0; S.dir = 1; S.w = 60; S.n = 0; S.perfect = 0; S.flash = 0; },
      revive: function (G) { var S = G.S; S.x = 0; S.dir = 1; },
      step: function (G, inp) {
        var S = G.S, sp = Math.min(4.2, 1.1 + S.level * 0.35 + S.tw.length * 0.02), t = S.tw[S.tw.length - 1], l, r, ov, nx;
        S.x += S.dir * sp; if (S.x < 0) { S.x = 0; S.dir = 1; } if (S.x + S.w > W) { S.x = W - S.w; S.dir = -1; }
        if (S.flash > 0) S.flash--;
        S.idle = (S.idle || 0) + 1; if (S.idle > 420) { S.idle = 0; inp = { pressed: { a: true }, held: {} }; }
        if (inp.pressed.a || inp.pressed.b) { S.idle = 0;
          l = Math.max(S.x, t.x); r = Math.min(S.x + S.w, t.x + t.w); ov = r - l;
          if (ov <= 0) { G.hurt(S.x + S.w / 2, BASE - S.tw.length * BH + 20); S.w = Math.max(S.w, 24); return; }
          if (Math.abs(S.x - t.x) <= 2) { nx = t.x; ov = Math.min(t.w, S.w); S.perfect++; S.flash = 12; G.add(20 + 5 * Math.min(S.perfect, 6), nx + ov / 2, BASE - S.tw.length * BH, '#fff3b0'); if (S.perfect % 4 === 0) { S.w = Math.min(70, S.w + 4); ov = S.w; } }
          else { nx = l; S.perfect = 0; G.add(10, nx + ov / 2, BASE - S.tw.length * BH, '#9dffc4'); }
          S.tw.push({ x: nx, w: ov }); S.w = ov; S.n++; S.x = S.dir > 0 ? 0 : W - S.w;
          if (S.n % 8 === 0) G.level();
          if (S.w < 6) { S.w = 6; }
        }
      },
      draw: function (c, G) {
        var S = G.S, i, y, off = Math.max(0, (S.tw.length - 11) * BH), t;
        backdrop(c, cfg.theme, S.t);
        R(c, 'rgba(0,0,0,.35)', 0, BASE, W, H - BASE);
        for (i = 0; i < S.tw.length; i++) { y = BASE - (i + 1) * BH + off; if (y < 30 || y > H) continue; cfg.block(c, S.tw[i].x, y, S.tw[i].w, BH, i, false); }
        y = BASE - (S.tw.length + 1) * BH + off; if (y < 30) y = 30;
        cfg.block(c, S.x, y - 20, S.w, BH, S.tw.length, false);
        R(c, 'rgba(255,255,255,.12)', S.x + S.w / 2, y - 10, 1, 10);
        if (S.flash > 0) txt(c, 'PERFECT', W / 2, 40, '#fff3b0', 10);
        txt(c, 'x' + Math.max(1, S.perfect), 138, 40, '#cfd8e8', 8);
      }
    };
  }
  var slab = function (c1, c2) { return function (c, x, y, w, h, i) { R(c, '#2b2f3f', x - 1, y - 1, w + 2, h + 2); R(c, i & 1 ? c1 : c2, x, y, w, h); R(c, 'rgba(255,255,255,.35)', x, y, w, 2); R(c, 'rgba(0,0,0,.25)', x, y + h - 2, w, 2); }; };
  reg('plateplanner', 'PLATE TOWER', '#ff6b4a', 'Stack the plates as high as you can.', 'Press A to drop the sliding plate. Any overhang is trimmed off, so land it square. A clean drop keeps your streak.', [['a', 'Drop']],
    function () { return stackSpec({ theme: TH.gym, block: slab('#ff6b4a', '#ffb066') }); },
    function (c, w, h) { cart(c, w, h, '#151a3a', '#2d3a7a', function () { R(c, '#ff6b4a', 12, 32, 32, 6); R(c, '#ffb066', 16, 26, 26, 6); R(c, '#ff6b4a', 18, 20, 22, 6); R(c, '#ffb066', 8, 8, 20, 6); }); }, 'a');
  reg('cratecrane', 'CRATE CRANE', '#c99a5b', 'The crane swings a crate. Drop it on the pile.', 'Press A to let go of the crate. Land it square; whatever hangs over falls off.', [['a', 'Drop']],
    function () { return stackSpec({ theme: TH.cave, block: function (c, x, y, w, h, i) { R(c, '#2b2f3f', x - 1, y - 1, w + 2, h + 2); R(c, '#c99a5b', x, y, w, h); R(c, '#8a5a2b', x, y + 4, w, 1); R(c, '#e0b97a', x, y, w, 1); } }); },
    function (c, w, h) { cart(c, w, h, '#1a1020', '#4a2a55', function () { ICON.crate(c, 20, 34); ICON.crate(c, 34, 34); ICON.crate(c, 27, 22); ICON.crate(c, 30, 8); }); }, 'a');
  reg('burgerbuilder', 'BUN BUILDER', '#ffb066', 'Build the tallest sandwich. Protein style.', 'Press A to drop the slice. Line it up with the pile; the extra gets trimmed off.', [['a', 'Drop']],
    function () { return stackSpec({ theme: TH.sky, block: function (c, x, y, w, h, i) { var cols = ['#e9a44f', '#ff6b6b', '#7dd65a', '#ffd24d', '#8a5a2b']; R(c, '#2b2f3f', x - 1, y - 1, w + 2, h + 2); R(c, cols[i % 5], x, y, w, h); R(c, 'rgba(255,255,255,.35)', x, y, w, 2); } }); },
    function (c, w, h) { cart(c, w, h, '#2a6fc9', '#9fd7ff', function () { R(c, '#e9a44f', 12, 32, 32, 6); R(c, '#7dd65a', 14, 26, 28, 6); R(c, '#ff6b6b', 12, 20, 32, 6); R(c, '#e9a44f', 14, 12, 28, 8); }); }, 'a');

  // ------------------------------------------------------------------ TIMING: one button, one moment
  function barGame(cfg) {                                    // perfectrep, strongbell: a marker runs; press A to stop it where it counts. cfg.hit(S) -> 0 miss, 1 good, 2 perfect
    return {
      init: function (G) { var S = G.S; S.m = 0; S.dir = 1; S.cool = 0; S.res = 0; S.rep = 0; S.show = 0; S.wait = 0; },
      revive: function (G) { G.S.cool = 20; G.S.wait = 0; },
      step: function (G, inp) {
        var S = G.S, sp = cfg.speed + S.level * cfg.accel, r, press;
        if (S.show > 0) S.show--;
        if (S.cool > 0) { S.cool--; return; }
        S.m += S.dir * sp; if (S.m >= 1) { S.m = 1; S.dir = -1; } if (S.m <= 0) { S.m = 0; S.dir = 1; }
        press = inp.pressed.a || inp.pressed.b; S.wait++;
        if (S.wait > 300) { press = true; S.m = 0.02; }                      // dozing off: the rep fails by itself
        if (press) {
          S.wait = 0; r = cfg.hit(S); S.res = r; S.show = 28; S.cool = 22;
          if (r > 0) { G.add(r === 2 ? 30 : 10, 80, 100, r === 2 ? '#fff3b0' : '#9dffc4'); S.rep++; if (S.rep % 5 === 0) G.level(); } else G.hurt(80, 100);
        }
      },
      draw: function (c, G) { cfg.draw(c, G, G.S); }
    };
  }
  reg('perfectrep', 'PERFECT REP', '#4aa3ff', 'The bar goes up and down. Lock it out at the top.', 'Press A when the bar is inside the glowing band. The band gets thinner and the bar quicker.', [['a', 'Lock']],
    function () { return barGame({ speed: 0.012, accel: 0.0016, zone: function (S) { return { c: 0.86, h: Math.max(0.045, 0.11 - S.level * 0.008) }; }, hit: function (S) { var z = this.zone(S), d = Math.abs(S.m - z.c); return d <= z.h * 0.3 ? 2 : d <= z.h ? 1 : 0; },
      draw: function (c, G, S) { var z = this.zone(S);
        backdrop(c, TH.gym, S.t); R(c, 'rgba(0,0,0,.4)', 62, 40, 36, 150);
        R(c, 'rgba(125,255,176,' + (0.25 + 0.15 * ((S.t >> 3) & 1)) + ')', 62, 190 - (z.c + z.h) * 150, 36, z.h * 300);
        R(c, '#2b2f3f', 78, 40, 4, 150); var y = 190 - S.m * 150;
        R(c, '#2b2f3f', 40, y - 5, 80, 10); R(c, '#cfd8e8', 41, y - 4, 78, 3); R(c, '#2b2f3f', 44, y - 12, 8, 24); R(c, '#2b2f3f', 108, y - 12, 8, 24); R(c, '#ff6b4a', 45, y - 11, 6, 22); R(c, '#ff6b4a', 109, y - 11, 6, 22);
        ICON.hero(c, 80, 206, 0); if (S.show > 0) txt(c, S.res === 2 ? 'PERFECT!' : S.res === 1 ? 'GOOD' : 'FAIL', 80, 30, S.res < 0 ? '#ff8a8a' : '#ffe08a', 11); txt(c, 'REP ' + S.rep, 130, 30, '#cfd8e8', 8);
      } }); },
    function (c, w, h) { cart(c, w, h, '#151a3a', '#2d3a7a', function () { R(c, '#7dffb0', 8, 10, 40, 6); R(c, '#cfd8e8', 10, 26, 36, 3); R(c, '#ff6b4a', 8, 22, 5, 12); R(c, '#ff6b4a', 43, 22, 5, 12); }); }, 'a');
  reg('strongbell', 'STRONG BELL', '#ffd24d', 'Swing the mallet and ring the bell.', 'Press A to stop the power meter as high as you can. Reach the target mark or the swing is a dud.', [['a', 'Swing']],
    function () { return barGame({ speed: 0.016, accel: 0.002, need: function (S) { return Math.min(0.9, 0.55 + S.level * 0.04); }, hit: function (S) { return S.m >= 0.95 ? 2 : S.m >= this.need(S) ? 1 : 0; },
      draw: function (c, G, S) {
        var need = this.need(S);
        backdrop(c, TH.dusk, S.t); R(c, '#2b2f3f', 70, 40, 20, 150); R(c, '#14161f', 73, 43, 14, 144);
        R(c, S.m > need ? '#7dffb0' : '#ff9d45', 73, 187 - S.m * 144, 14, S.m * 144); R(c, '#fff', 66, 187 - need * 144, 28, 2);
        if (S.res >= 1 && S.show > 0) { ICON.star(c, 80, 34 + (28 - S.show)); disc(c, '#ffd24d', 80, 30, 8); }
        else disc(c, '#6a6f80', 80, 30, 8); R(c, '#2b2f3f', 78, 36, 4, 6);
        ICON.hero(c, 40, 206, S.show > 20 ? 1 : 0); R(c, '#c99a5b', 46, 190, 3, 14); R(c, '#ff6b4a', 44, 186, 8, 5);
        if (S.show > 0) txt(c, S.res >= 1 ? 'DING!' : 'DUD', 80, 20, S.res >= 1 ? '#ffe08a' : '#ff8a8a', 11); txt(c, 'x' + S.rep, 136, 20, '#cfd8e8', 8);
      } }); },
    function (c, w, h) { cart(c, w, h, '#2a1840', '#d9654a', function () { R(c, '#2b2f3f', 24, 6, 8, 34); R(c, '#ff9d45', 26, 22, 4, 16); disc(c, '#ffd24d', 28, 6, 5); }); }, 'a');
  // rope: the rope swings round; jump (A) so it passes under your feet
  reg('jumpropejam', 'ROPE JAM', '#52e0e0', 'Skip rope until the beat gets silly.', 'Press A to jump as the rope comes round. Land on the beat; the rope speeds up now and then.', [['a', 'Jump']],
    function () { return {
      init: function (G) { var S = G.S; S.th = 0; S.y = 0; S.vy = 0; S.air = 0; S.sp = 0.07; S.skips = 0; S.pass = false; },
      revive: function (G) { G.S.th = 0; G.S.y = 0; G.S.vy = 0; },
      step: function (G, inp) {
        var S = G.S, prev = S.th;
        if ((inp.pressed.a || inp.pressed.b) && S.y === 0) { S.vy = 3.3; G.env.sfx('jump'); }
        if (S.y > 0 || S.vy > 0) { S.y += S.vy; S.vy -= 0.28; if (S.y <= 0) { S.y = 0; S.vy = 0; } }
        S.th += S.sp * (0.9 + G.rnd(0, 0.0)); if (S.th >= 6.2832) S.th -= 6.2832;
        if (prev < 3.1416 && S.th >= 3.1416) {                 // the rope sweeps the floor
          if (S.y < 6) { G.hurt(80, 180); return; }
          S.skips++; G.add(10, 80, 150, '#9dffc4'); S.sp = Math.min(0.15, 0.07 + S.level * 0.009 + G.rnd(-0.004, 0.012)); if (S.skips % 8 === 0) G.level();
        }
      },
      draw: function (c, G) {
        var S = G.S, i, a, px, py, sag, hx = 80, hy = 184 - S.y;
        backdrop(c, TH.sky, S.t); R(c, '#2b2f3f', 28, 150, 4, 54); R(c, '#2b2f3f', 128, 150, 4, 54);
        for (i = 0; i <= 20; i++) { a = i / 20; px = 30 + a * 100; py = 168 - DS(S.th + 1.5708) * 30 * DS(a * 3.1416) * 1.0 + 0; R(c, '#ffd24d', px, py, 2, 2); }
        ICON.hero(c, hx, hy, (S.t >> 3) & 1); txt(c, 'SKIPS ' + S.skips, 130, 30, '#fff', 8);
      } }; },
    function (c, w, h) { cart(c, w, h, '#2a6fc9', '#9fd7ff', function () { c.strokeStyle = '#ffd24d'; c.lineWidth = 2; c.beginPath(); c.arc(28, 18, 14, 0.2, 2.9); c.stroke(); ICON.hero(c, 28, 30, 0); }); }, 'a');

  // ---- 0.19.0: on the shelf
  K.pack('gophergarage', 'WHACK SHACK', 'Bonk what pops up: gophers, roaches, birds, then hearts. Spare the cat, never pop a bomb.',
    'Touch a hole to bonk it. On a controller every hole has its own button: the shoulder buttons are the corners, the D-pad the edges, A the middle.',
    [['dpad', 'Edges'], ['a', 'Middle']], [['gophergarage', 'Gophers'], ['roachpatrol', 'Roaches'], ['birdstrike', 'Birds'], ['pumpmole', 'Hearts']]);
  K.pack('kettlecircus', 'KETTLE CIRCUS', 'Keep everything in the air: kettlebells, then balls, then spinning plates.',
    'Touch the spot under the next one to come down, or press its button (X A B, the shoulder buttons for the ends). Left / right still step.',
    [['lr', 'Move'], ['a', 'Spots']], [['kettlecircus', 'Kettlebells'], ['ballhop', 'Balls'], ['plateflip', 'Plates']]);
  K.pack('plateplanner', 'STACK ATTACK', 'Stack it high: plates, then crates off a crane, then the tallest sandwich.',
    'Tap the screen or press A to drop. Any overhang is cut off.', [['a', 'Drop']], [['plateplanner', 'Plates'], ['cratecrane', 'Crates'], ['burgerbuilder', 'Buns']], 3);
  K.pack('perfectrep', 'PERFECT REP', 'Lock out the bar at the top, then ring the strong bell.', 'Tap the screen or press A at the right moment.', [['a', 'Press']], [['perfectrep', 'Bench'], ['strongbell', 'Strong bell']], 3);
  K.pack('jumpropejam', 'ROPE JAM', 'Skip rope until the beat gets silly.', 'Tap the screen or press A to jump as the rope comes round. Land on the beat; the rope speeds up now and then.', [['a', 'Jump']], [['jumpropejam', 'Rope']]);
})();
