/* ============================================================================================
   SIC handheld games, part 3 (v0.15.0): LEAK, STRIKE, LANES and SIMON engines (2 + 3 + 2 + 3 games). Same rules as parts 1 and 2:
   original names and art, 160 x 224 screen, all randomness from env.rnd, nothing reads a clock.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.games || !SIC.games.hh) return;
  var K = SIC.games.hh, R = K.R, disc = K.disc, txt = K.txt, clamp = K.clamp, ICON = K.ICON, backdrop = K.backdrop, make = K.make, W = K.W, H = K.H, cart = K.cart;
  var TH = {
    gym: { a: '#151a3a', b: '#2d3a7a', floor: '#2a2f55', y: 204 }, dusk: { a: '#2a1840', b: '#d9654a', floor: '#3a2340', y: 204 }, mint: { a: '#0f3a3a', b: '#2bb5a0', floor: '#13544f', y: 204 },
    sky: { a: '#2a6fc9', b: '#9fd7ff', floor: '#2f7d4f', y: 206, far: 'rgba(255,255,255,.35)' }, night: { a: '#080a1c', b: '#1b2250', floor: '#202645', y: 204 },
    warm: { a: '#4a2316', b: '#e09a4a', floor: '#6b3a1f', y: 204 }, cave: { a: '#1a1020', b: '#4a2a55', floor: '#2d1b35', y: 204 }, steel: { a: '#1b2230', b: '#566178', floor: '#2b3446', y: 204 }
  };
  function reg(id, title, color, blurb, how, legend, spec, icon, tap) { K.def(id, title, color, blurb, how, legend, spec, icon, tap); }   // 0.19.0: packed at the end

  // ------------------------------------------------------------------ LEAK: drips fall from the pipes; carry the bucket under them and empty it into the tank on the right
  // cfg: { theme, drop(c,x,y), bucket(c,x,y,fill), tank(c,x,y,fill), pipe(c,x,y,t) }
  function leakSpec(cfg) {
    var FY = 190, CAP = 4;
    function sx(i) { return 26 + i * 36; }
    return {
      init: function (G) { var S = G.S; S.pc = 1; S.fill = 0; S.drops = []; S.next = 50; S.tank = 0; S.caught = 0; },
      revive: function (G) { G.S.drops = []; G.S.fill = 0; G.S.next = 40; },
      spots: function () { return [0, 1, 2, 3].map(function (i) { return { x: sx(i), y: FY }; }); },        // 0.19.0: touch a drip (or the tank to empty the bucket), or press its button
      layout: function () { return 'row'; },
      go: function (G, i, inp) { G.S.pc = i; if (i === 3) inp.pressed.a = true; },
      step: function (G, inp) {
        var S = G.S, i, d, F = Math.max(22, 62 - S.level * 5), k;
        if (inp.pressed.left) S.pc = Math.max(0, S.pc - 1); if (inp.pressed.right) S.pc = Math.min(3, S.pc + 1);
        if ((inp.pressed.a || inp.pressed.b) && S.pc === 3 && S.fill > 0) { G.add(10 * S.fill * S.fill, sx(3), FY - 30, '#9dffc4'); S.tank += S.fill; S.fill = 0; if (S.tank >= 12) { S.tank = 0; G.level(); } }
        S.next--;
        if (S.next <= 0) { S.drops.push({ s: G.ri(0, 2), t: 0 }); S.next = Math.max(20, 56 - S.level * 5) + G.ri(0, 14); }
        for (i = S.drops.length - 1; i >= 0; i--) {
          d = S.drops[i]; d.t++;
          if (d.t >= F) {
            S.drops.splice(i, 1);
            if (S.pc === d.s) { if (S.fill >= CAP) { G.hurt(sx(d.s), FY); return; } S.fill++; G.add(10, sx(d.s), FY - 12, '#9fe8ff'); S.caught++; }
            else { G.hurt(sx(d.s), FY + 6); return; }
          }
        }
      },
      draw: function (c, G) {
        var S = G.S, i, d, F = Math.max(22, 62 - S.level * 5), y;
        backdrop(c, cfg.theme, S.t);
        for (i = 0; i < 3; i++) cfg.pipe(c, sx(i), 40, S.t);
        for (i = 0; i < S.drops.length; i++) { d = S.drops[i]; y = 50 + (FY - 62) * (d.t / F) * (d.t / F) * 0.5 + (FY - 62) * (d.t / F) * 0.5; cfg.drop(c, sx(d.s), y); }
        cfg.tank(c, sx(3), FY - 12, S.tank / 12);
        for (i = 0; i < 4; i++) R(c, i === S.pc ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.08)', sx(i) - 14, FY + 8, 28, 3);
        ICON.hero(c, sx(S.pc) - 4, FY, (S.t >> 3) & 1); cfg.bucket(c, sx(S.pc) + 8, FY - 6, S.fill);
        if (S.fill >= 3 && ((S.t >> 3) & 1)) txt(c, 'FULL!', sx(S.pc), FY - 34, '#ffb066', 8);
      }
    };
  }
  var pipe = function (col) { return function (c, x, y, t) { R(c, '#2b2f3f', x - 7, y - 18, 14, 6); R(c, col, x - 6, y - 17, 12, 4); R(c, '#2b2f3f', x - 3, y - 12, 6, 6); R(c, col, x - 2, y - 12, 4, 5); R(c, '#2b2f3f', x - 30, y - 18, 24 + 8, 4); }; };
  var tank = function (col, lbl) { return function (c, x, y, f) { R(c, '#2b2f3f', x - 13, y - 22, 26, 40); R(c, '#14161f', x - 11, y - 20, 22, 36); R(c, col, x - 11, y + 16 - 36 * f, 22, 36 * f); R(c, 'rgba(255,255,255,.2)', x - 10, y - 19, 3, 34); }; };
  reg('waterworks', 'WATERWORKS', '#52c8ff', 'The pipes are leaking! Mop it up, one bucket at a time.', 'Left / right walks the bucket under a leak. Walk to the tank on the right and press A to empty it. A full bucket overflows; a drip on the floor costs a life.', [['lr', 'Walk'], ['a', 'Empty']],
    function () { return leakSpec({ theme: TH.steel, pipe: pipe('#6f9cc9'), drop: function (c, x, y) { ICON.drop(c, x, y); }, tank: tank('#52c8ff'), bucket: function (c, x, y, f) { ICON.bucket(c, x, y, f); } }); },
    function (c, w, h) { cart(c, w, h, '#1b2230', '#566178', function () { ICON.drop(c, 14, 20); ICON.bucket(c, 14, 34, 2); R(c, '#2b2f3f', 36, 8, 14, 32); R(c, '#52c8ff', 38, 24, 10, 14); }); });
  reg('oilchange', 'OIL CHANGE', '#ff9d45', 'The gym engine room is leaking oil. Catch every drop.', 'Left / right walks the bucket. Empty it into the barrel on the right with A. Full buckets spill.', [['lr', 'Walk'], ['a', 'Empty']],
    function () { return leakSpec({ theme: TH.cave, pipe: pipe('#b5603a'), drop: function (c, x, y) { disc(c, '#2b2f3f', x, y + 2, 4); R(c, '#2b2f3f', x - 1, y - 5, 3, 4); disc(c, '#14161f', x, y + 2, 3); R(c, '#9a6a3a', x - 1, y, 1, 2); }, tank: tank('#ffb066'), bucket: function (c, x, y, f) { ICON.bucket(c, x, y, f); } }); },
    function (c, w, h) { cart(c, w, h, '#1a1020', '#4a2a55', function () { disc(c, '#14161f', 14, 20, 4); ICON.bucket(c, 14, 34, 2); R(c, '#2b2f3f', 36, 8, 14, 32); R(c, '#ffb066', 38, 24, 10, 14); }); });

  // ------------------------------------------------------------------ STRIKE: something is about to hit you from one side; guard that side (hold the direction) in time
  // cfg: { dirs:[...], theme, proj(c,x,y,dir,t), foe(c,x,y,dir,t,wind), guard(c,x,y,dir,t) }
  var VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function strikeSpec(cfg) {
    var CX = 80, CY = 130, D = 78;
    return {
      init: function (G) { var S = G.S; S.att = null; S.gap = 50; S.guard = null; S.blocks = 0; },
      revive: function (G) { G.S.att = null; G.S.gap = 40; },
      spots: function () { return cfg.dirs.map(function (d) { return { x: CX + VEC[d][0] * D, y: CY + VEC[d][1] * D, btn: d }; }); },   // 0.19.0: hold a finger on the side it comes from
      layout: function () { return 'own'; },
      step: function (G, inp) {
        var S = G.S, T = Math.max(26, 72 - S.level * 6), i, g = null, a = S.att;
        for (i = 0; i < cfg.dirs.length; i++) if (inp.held[cfg.dirs[i]]) { g = cfg.dirs[i]; if (inp.pressed[g]) break; }
        S.guard = g;
        if (!a) { if (--S.gap <= 0) S.att = { dir: cfg.dirs[G.ri(0, cfg.dirs.length - 1)], t: 0, T: T }; return; }
        a.t++;
        if (a.t >= a.T) {
          S.att = null; S.gap = Math.max(18, 50 - S.level * 4) + G.ri(0, 12);
          if (S.guard === a.dir) { G.add(10, CX + VEC[a.dir][0] * 30, CY + VEC[a.dir][1] * 30, '#fff3b0'); S.blocks++; if (S.blocks % 10 === 0) G.level(); }
          else { G.hurt(CX, CY); }
        }
      },
      draw: function (c, G) {
        var S = G.S, a = S.att, i, v, u, dd;
        backdrop(c, cfg.theme, S.t);
        for (i = 0; i < cfg.dirs.length; i++) { v = VEC[cfg.dirs[i]]; if (cfg.foe) cfg.foe(c, CX + v[0] * 66, CY + v[1] * 66, cfg.dirs[i], S.t, a && a.dir === cfg.dirs[i] ? a.t / a.T : 0); }
        if (a) { v = VEC[a.dir]; u = a.t / a.T; dd = D * (1 - u) + 12; cfg.proj(c, CX + v[0] * (dd), CY + v[1] * (dd), a.dir, S.t); if (u < 0.35 && ((S.t >> 2) & 1)) txt(c, '!', CX + v[0] * 56, CY + v[1] * 56 - 6, '#ff6b6b', 14); }
        ICON.hero(c, CX, CY + 6, (S.t >> 3) & 1);
        if (S.guard) { v = VEC[S.guard]; cfg.guard(c, CX + v[0] * 16, CY + v[1] * 16, S.guard, S.t); }
        txt(c, 'BLOCKS ' + S.blocks, 130, 30, '#cfd8e8', 8);
      }
    };
  }
  var shield = function (c, x, y, dir) { var vert = dir === 'up' || dir === 'down'; R(c, '#2b2f3f', x - (vert ? 11 : 4), y - (vert ? 4 : 11), vert ? 22 : 8, vert ? 8 : 22); R(c, '#52c8ff', x - (vert ? 10 : 3), y - (vert ? 3 : 10), vert ? 20 : 6, vert ? 6 : 20); R(c, '#e8f7ff', x - (vert ? 8 : 1), y - (vert ? 2 : 8), vert ? 14 : 2, vert ? 2 : 14); };
  reg('sparringday', 'SPARRING DAY', '#ff6b4a', 'The sparring robots swing high and low. Cover up!', 'Hold UP to guard high, DOWN to guard low just as the glove lands. A hit you did not guard costs a life.', [['ud', 'Guard']],
    function () { return strikeSpec({ dirs: ['up', 'down'], theme: TH.gym, foe: function (c, x, y, d, t, wind) { if (d === 'up') ICON.robot(c, x, y - 38 + (wind > 0.2 ? 6 : 0)); else ICON.robot(c, x, y + 40 - (wind > 0.2 ? 6 : 0)); }, proj: function (c, x, y) { ICON.mitt(c, x, y); }, guard: shield }); },
    function (c, w, h) { cart(c, w, h, '#151a3a', '#2d3a7a', function () { ICON.robot(c, 14, 12); ICON.mitt(c, 30, 14); ICON.hero(c, 28, 38, 0); R(c, '#52c8ff', 18, 22, 20, 4); }); });
  reg('shieldwall', 'SHIELD WALL', '#52c8ff', 'Plates fly in from both sides. Raise the shield.', 'Hold LEFT or RIGHT to put the shield on the side the plate comes from.', [['lr', 'Guard']],
    function () { return strikeSpec({ dirs: ['left', 'right'], theme: TH.dusk, foe: function (c, x, y, d) { ICON.robot(c, x, y + 6); }, proj: function (c, x, y) { ICON.plate(c, x, y + 4); }, guard: shield }); },
    function (c, w, h) { cart(c, w, h, '#2a1840', '#d9654a', function () { ICON.robot(c, 8, 28); ICON.plate(c, 18, 28); ICON.hero(c, 32, 38, 1); R(c, '#52c8ff', 24, 24, 4, 20); ICON.robot(c, 48, 28); }); });
  reg('starstorm', 'STAR STORM', '#e7d6ff', 'Throwing stars come from every side.', 'Hold the D-pad toward the side the star flies in from, so you guard it just before it lands.', [['dpad', 'Guard']],
    function () { return strikeSpec({ dirs: ['up', 'right', 'down', 'left'], theme: TH.night, foe: null, proj: function (c, x, y) { ICON.star(c, x, y); }, guard: shield }); },
    function (c, w, h) { cart(c, w, h, '#080a1c', '#1b2250', function () { ICON.star(c, 28, 8); ICON.star(c, 46, 22); ICON.star(c, 10, 22); ICON.hero(c, 28, 36, 0); R(c, '#52c8ff', 18, 24, 20, 3); }); });

  // ------------------------------------------------------------------ LANES: rows of hazards come at you; slide to the free lane (and pick up the coins)
  // cfg: { lanes, theme, orient:'v'|'h', hero(c,x,y,f), hazard(c,x,y,t), coin(c,x,y,t) }
  function lanesSpec(cfg) {
    var HX = 22;                                                                     // 0.21.1: where you stand on the sideways treadmill (the left, facing what comes)
    var NL = cfg.lanes, v = cfg.orient !== 'h';
    function lx(i) { return v ? 28 + i * ((W - 56) / (NL - 1)) : 0; }
    function ly(i) { return v ? 0 : 60 + i * ((150 - 40) / (NL - 1)); }
    return {
      init: function (G) { var S = G.S; S.pc = Math.floor(NL / 2); S.rows = []; S.next = 40; S.done = 0; S.nl = NL; S.horiz = !v; },
      revive: function (G) { G.S.rows = []; G.S.next = 40; },
      spots: function () { var o = [], i; for (i = 0; i < NL; i++) o.push(v ? { x: lx(i), y: 196 } : { x: 24, y: ly(i) }); return o; },   // 0.19.0: touch a lane to jump to it
      layout: function () { return v ? 'row' : 'walk'; },
      go: function (G, i) { G.S.pc = i; },
      step: function (G, inp) {
        var S = G.S, i, r, F = Math.max(42, 96 - S.level * 7), safe, k;
        if (v) { if (inp.pressed.left) S.pc = Math.max(0, S.pc - 1); if (inp.pressed.right) S.pc = Math.min(NL - 1, S.pc + 1); }
        else { if (inp.pressed.up) S.pc = Math.max(0, S.pc - 1); if (inp.pressed.down) S.pc = Math.min(NL - 1, S.pc + 1); }
        S.next--;
        if (S.next <= 0) {
          r = { p: 0, c: [] }; safe = G.ri(0, NL - 1);
          for (k = 0; k < NL; k++) r.c.push(k === safe ? (G.rnd(0, 1) < 0.35 ? 2 : 0) : (G.rnd(0, 1) < 0.62 ? 1 : 0));
          S.rows.push(r); S.next = Math.max(26, 54 - S.level * 4) + G.ri(0, 6);
        }
        for (i = S.rows.length - 1; i >= 0; i--) {
          r = S.rows[i]; r.p += 1 / F;
          if (r.p >= 1) {
            S.rows.splice(i, 1); k = r.c[S.pc];
            if (k === 1) { G.hurt(v ? lx(S.pc) : HX, v ? 190 : ly(S.pc)); return; }
            if (k === 2) G.add(20, v ? lx(S.pc) : HX, v ? 190 : ly(S.pc), '#ffd24d'); else G.add(2, null);
            S.done++; if (S.done % 10 === 0) G.level();
          }
        }
      },
      draw: function (c, G) {
        var S = G.S, i, r, k, p, x, y;
        backdrop(c, cfg.theme, S.t);
        for (k = 0; k < NL; k++) { if (v) R(c, 'rgba(255,255,255,.07)', lx(k) - 12, 30, 24, 170); else R(c, 'rgba(255,255,255,.07)', 10, ly(k) - 12, 140, 24); }
        for (i = 0; i < S.rows.length; i++) {
          r = S.rows[i]; p = r.p * r.p * 0.4 + r.p * 0.6;
          for (k = 0; k < NL; k++) {
            if (!r.c[k]) continue;
            x = v ? lx(k) : 154 - (154 - HX) * p; y = v ? 36 + (190 - 36) * p : ly(k);   // 0.21.1: from the far right, toward you on the left
            if (r.c[k] === 1) cfg.hazard(c, x, y, S.t); else cfg.coin(c, x, y, S.t);
          }
        }
        cfg.hero(c, v ? lx(S.pc) : HX, v ? 190 : ly(S.pc) + 4, (S.t >> 3) & 1);
        txt(c, 'x' + S.done, 140, 30, '#cfd8e8', 8);
      }
    };
  }
  reg('rockwall', 'ROCK WALL', '#c99a5b', 'Boulders tumble down the climbing wall.', 'Left / right to change lane. Slip through the gaps and grab the coins.', [['lr', 'Lane']],
    function () { return lanesSpec({ lanes: 4, theme: TH.cave, hero: function (c, x, y, f) { ICON.hero(c, x, y, f); }, hazard: function (c, x, y) { disc(c, '#2b2f3f', x, y, 9); disc(c, '#8d7a62', x, y, 8); disc(c, '#a8987e', x - 2, y - 2, 4); R(c, '#5a4a3a', x + 2, y + 2, 3, 2); }, coin: function (c, x, y) { ICON.coin(c, x, y); } }); },
    function (c, w, h) { cart(c, w, h, '#1a1020', '#4a2a55', function () { disc(c, '#8d7a62', 14, 14, 8); disc(c, '#8d7a62', 40, 24, 8); ICON.coin(c, 28, 14); ICON.hero(c, 28, 38, 0); }); });
  reg('treadmilldash', 'TREADMILL DASH', '#7dffb0', 'Obstacles roll down the treadmill. Hop lanes.', 'Up / down to change lane. Dodge the weights and collect the coins.', [['ud', 'Lane']],
    function () { return lanesSpec({ lanes: 3, orient: 'h', theme: TH.mint, hero: function (c, x, y, f) { ICON.hero(c, x, y, f); }, hazard: function (c, x, y) { ICON.dumbbell(c, x, y); }, coin: function (c, x, y) { ICON.coin(c, x, y); } }); },
    function (c, w, h) { cart(c, w, h, '#0f3a3a', '#2bb5a0', function () { ICON.dumbbell(c, 20, 12); ICON.coin(c, 34, 26); ICON.hero(c, 46, 20, 0); }); });

  // ------------------------------------------------------------------ SIMON: watch the pads light up, then play the same tune back
  // cfg: { keys:[four button names], cols, theme, mirror, pads:[labels] }
  function simonSpec(cfg) {
    var NP = cfg.keys.length;
    function want(S) { var o = [], i; for (i = 0; i < S.seq.length; i++) o.push(cfg.mirror ? (S.seq[i] ^ 1) : S.seq[i]); return o; }
    return {
      init: function (G) { var S = G.S; S.keys = cfg.keys; S.seq = [G.ri(0, NP - 1)]; S.want = want(S); S.ph = 'show'; S.i = 0; S.lit = -1; S.tim = 40; S.wait = 0; S.done = 0; },
      revive: function (G) { var S = G.S; S.ph = 'show'; S.i = 0; S.lit = -1; S.tim = 40; },
      spots: function () { return cfg.keys.map(function (k, i) { var p = cfg.pos[i]; return { x: p[0], y: p[1], btn: k }; }); },   // 0.19.0: touch a pad
      layout: function () { return 'own'; },
      step: function (G, inp) {
        var S = G.S, k, sp = Math.max(10, 24 - S.level * 2), got = -1;
        if (S.lit >= 0 && S.ph === 'input') { if (--S.tim <= 0) S.lit = -1; }
        if (S.ph === 'show') {
          S.tim--;
          if (S.tim <= 0) {
            if (S.lit >= 0) { S.lit = -1; S.tim = Math.floor(sp / 2); if (S.i >= S.seq.length) { S.ph = 'input'; S.i = 0; S.wait = 0; S.tim = 0; } }
            else if (S.i < S.seq.length) { S.lit = S.seq[S.i]; S.i++; S.tim = sp; G.env.sfx('pick'); }
          }
          return;
        }
        S.wait++;
        for (k = 0; k < NP; k++) if (inp.pressed[cfg.keys[k]]) { got = k; break; }
        if (S.wait > 260) { G.hurt(80, 120); S.wait = 0; return; }
        if (got < 0) return;
        S.lit = got; S.tim = 10; S.wait = 0; G.env.sfx('pick');
        if (got === S.want[S.i]) { S.i++; if (S.i >= S.seq.length) { G.add(10 * S.seq.length, 80, 100, '#ffe08a'); S.done++; if (S.done % 5 === 0) G.level(); S.seq.push(G.ri(0, NP - 1)); S.want = want(S); S.ph = 'show'; S.i = 0; S.tim = 40; S.lit = -1; } }
        else { G.hurt(80, 120); }
      },
      draw: function (c, G) {
        var S = G.S, k, x, y, on, cols = cfg.cols;
        backdrop(c, cfg.theme, S.t);
        txt(c, S.ph === 'show' ? (cfg.mirror ? 'WATCH - THEN MIRROR' : 'WATCH') : 'YOUR TURN', 80, 36, S.ph === 'show' ? '#cfd8e8' : '#9dffc4', 9);
        txt(c, 'ROUND ' + S.seq.length, 80, 50, '#ffe08a', 8);
        for (k = 0; k < NP; k++) {
          x = cfg.pos[k][0]; y = cfg.pos[k][1]; on = S.lit === k;
          R(c, '#2b2f3f', x - 22, y - 22, 44, 44); R(c, on ? cfg.lit[k] : cfg.dim[k], x - 20, y - 20, 40, 40);
          if (on) { R(c, 'rgba(255,255,255,.35)', x - 20, y - 20, 40, 8); R(c, 'rgba(255,255,255,.25)', x - 24, y - 24, 48, 2); }
          txt(c, cfg.names[k], x, y, on ? '#0b0f17' : 'rgba(255,255,255,.45)', 12);
        }
      }
    };
  }
  var padPos = [[80, 96], [80, 176], [40, 136], [120, 136]];
  reg('beatpads', 'BEAT PADS', '#ff6bd6', 'Watch the pads flash, then tap the same tune.', 'Press the D-pad direction of each pad in the same order. The tune grows by one each round.', [['dpad', 'Pads']],
    function () { return simonSpec({ keys: ['up', 'down', 'left', 'right'], theme: TH.night, pos: padPos, names: ['▲', '▼', '◀', '▶'], lit: ['#ff6b6b', '#52c8ff', '#7dffb0', '#ffd24d'], dim: ['#6a2a2a', '#1f4a66', '#245a40', '#66561f'] }); },
    function (c, w, h) { cart(c, w, h, '#080a1c', '#1b2250', function () { R(c, '#ff6b6b', 22, 6, 12, 12); R(c, '#1f4a66', 22, 26, 12, 12); R(c, '#245a40', 8, 16, 12, 12); R(c, '#ffd24d', 36, 16, 12, 12); }); });
  reg('buttonbeat', 'BUTTON BEAT', '#ffd24d', 'Same game, played on the A B X Y buttons.', 'Press A, B, X or Y to match each pad in the tune.', [['abxy', 'Pads']],
    function () { return simonSpec({ keys: ['y', 'a', 'x', 'b'], theme: TH.dusk, pos: padPos, names: ['Y', 'A', 'X', 'B'], lit: ['#ffd24d', '#7dffb0', '#52c8ff', '#ff6b6b'], dim: ['#66561f', '#245a40', '#1f4a66', '#6a2a2a'] }); },
    function (c, w, h) { cart(c, w, h, '#2a1840', '#d9654a', function () { disc(c, '#ffd24d', 28, 8, 6); disc(c, '#7dffb0', 28, 32, 6); disc(c, '#52c8ff', 14, 20, 6); disc(c, '#ff6b6b', 42, 20, 6); }); });
  reg('mirrormoves', 'MIRROR MOVES', '#52e0e0', 'Watch the tune, then play it back flipped.', 'Pads show a tune; press the OPPOSITE pad each time (up for down, left for right).', [['dpad', 'Opposite']],
    function () { return simonSpec({ keys: ['up', 'down', 'left', 'right'], theme: TH.mint, pos: padPos, names: ['▲', '▼', '◀', '▶'], lit: ['#ff6b6b', '#52c8ff', '#7dffb0', '#ffd24d'], dim: ['#6a2a2a', '#1f4a66', '#245a40', '#66561f'], mirror: true }); },
    function (c, w, h) { cart(c, w, h, '#0f3a3a', '#2bb5a0', function () { R(c, '#ff6b6b', 22, 6, 12, 12); R(c, '#1f4a66', 22, 26, 12, 12); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(28, 20); c.lineTo(28, 24); c.stroke(); }); });

  // ---- 0.19.0: on the shelf
  K.pack('waterworks', 'WATERWORKS', 'The pipes are leaking: water first, then the engine room\'s oil. One bucket at a time.',
    'Touch a drip to stand under it, touch the tank to empty the bucket. On a controller: LB, X, B for the drips, RB for the tank.', [['lr', 'Walk'], ['a', 'Empty']], [['waterworks', 'Water'], ['oilchange', 'Oil']]);
  K.pack('shieldwall', 'SHIELD WALL', 'Cover up: sparring robots high and low, plates from both sides, then stars from every side.',
    'Hold the D-pad toward the attack, or hold a finger on that side of the screen.', [['dpad', 'Guard']], [['sparringday', 'Sparring'], ['shieldwall', 'Shield'], ['starstorm', 'Star storm']]);
  K.pack('treadmilldash', 'TREADMILL DASH', 'Dodge what rolls at you: the treadmill, then the climbing wall.',
    'Touch a lane to jump to it, or use the D-pad (X A B go straight to the lanes on the climbing wall).', [['dpad', 'Lanes']], [['treadmilldash', 'Treadmill'], ['rockwall', 'Rock wall']]);
  K.pack('beatpads', 'BEAT PADS', 'Watch the pads flash, then play the same tune: on the D-pad, then on A B X Y, then mirrored.',
    'Touch the pads, or press their buttons, in the same order. The tune grows by one each round.', [['dpad', 'Pads']], [['beatpads', 'Arrows'], ['buttonbeat', 'Buttons'], ['mirrormoves', 'Mirror']], 4);
})();
