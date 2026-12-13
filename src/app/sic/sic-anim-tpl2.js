/* ============================================================================================
   SIC exercise animation: movement templates, part 2: presses, pushes and pulls (v0.8.0)
   Same idea as sic-anim-tpl.js: one template per kind of movement, returning the key poses of one repetition. Hands are placed with the two-bone solver (arms: 'ik')
   at a spot measured from the shoulder (hr=1) or from the room; arms that simply swing use angles (arms: 'fk').
   ============================================================================================ */
(function (root) {
  'use strict';
  var A = root.SICANIM, K = A.core, H = K.H, V = K.v, T = A.TPL, X = A.tplx, RAD = Math.PI / 180;
  var r3 = X.r3, leg = X.leg, line = X.line, lying = X.lying, board = X.board, cableTo = X.cableTo, one = X.one;

  // pelvis position and pitch for a standing / seated / leaning torso whose shoulder joint is at (zs, ys)
  function pelFor(zs, ys, rp) { var a = rp * RAD; return 'py=' + r3(ys - .51 * Math.cos(a)) + ' pz=' + r3(zs - .51 * Math.sin(a)) + ' rp=' + r3(rp); }
  function shoulderAt(py, pz, rp) { var a = rp * RAD; return [pz + .51 * Math.sin(a), py + .51 * Math.cos(a)]; }   // [z, y]
  function seat(y, z0, z1, w) { return H.box(0, y / 2, (z0 + z1) / 2, w || .22, y / 2, (z1 - z0) / 2, 0, 'seat'); }
  function post(z, y, x) { return H.line([x || 0, 0, z], [x || 0, y, z], 'prop', 2); }
  function benchFor(theta, zs, ys, longer) {                                   // a bench under a lying figure (shoulders at (zs, ys), trunk sloping theta degrees up to the head)
    var t = theta * RAD, d = [Math.cos(t), -Math.sin(t)], n = [Math.sin(t), Math.cos(t)], o = .135,
      a = [zs - .32 * d[0] - o * n[0], ys - .32 * d[1] - o * n[1]], b = [zs + (longer || .98) * d[0] - o * n[0], ys + (longer || .98) * d[1] - o * n[1]];
    return [board([a[1], a[0]], [b[1], b[0]], .2, .03, 'bench'), post(a[0] + .06, a[1] - .03), post(b[0] - .08, b[1] - .03)];
  }
  function cables(pts, rig) { return pts.map(function (p, i) { return H.line(p, rig.arms[i].grip, 'cable', 1.2); }); }
  var SEATED = 'he=88 hp=0 hk=90 lw=1';

  // ------------------------------------------------------------------ horizontal presses: bench press, incline, decline, floor press, machine and band chest press
  T.hpress = function (c) {
    var inc = c.has('incline'), dec = c.has('decline'), floor = c.has('floor'), s, theta = inc ? 40 : dec ? -18 : 0, zs = -.5, ys = floor ? .14 : .46, t = theta * RAD,
      gw = c.has('close') ? .11 : (c.impl === 'db' || c.impl === 'kb') ? .23 : .33, dd = [Math.cos(t), -Math.sin(t)], nn = [Math.sin(t), Math.cos(t)], pel, bot, top, key, sm = c.impl === 'smith';
    if (c.impl === 'band' || (c.impl === 'mch' && !sm)) {                      // seated or standing, pushing forward
      var bandy = c.impl === 'band', py = bandy ? .93 : .5, pz = bandy ? 0 : -.3, rp = bandy ? 6 : -6, sh = shoulderAt(py, pz, rp), prs = c.impl === 'mch' && inc ? 'hy=.12' : 'hy=0';
      s = { arms: 'ik', ep: 'do', legs: bandy ? 'fk' : 'fk', base: 'hr=0 gw=.2 py=' + py + ' pz=' + pz + ' rp=' + rp + (bandy ? '' : ' ' + SEATED), dur: 5, view: 'side', cap: [[0, 'Press forward'], [.5, 'Come back slowly']] };
      key = function (z, y, ef) { return 'hz=' + r3(z) + ' hy=' + r3(y) + ' ef=' + ef; };
      s.keys = [[0, key(sh[0] + .62, sh[1] - (inc ? -.1 : .02), 1)], [.5, key(sh[0] + .1, sh[1] - .12 - (inc ? -.1 : 0), .5)], [.62, key(sh[0] + .1, sh[1] - .12 - (inc ? -.1 : 0), .5)]];
      s.keys = [[0, key(sh[0] + .1, sh[1] - .14 + (inc ? .1 : dec ? -.12 : 0), .5)], [.42, key(sh[0] + .6, sh[1] - .02 + (inc ? .22 : dec ? -.22 : 0), 1)], [.54, key(sh[0] + .6, sh[1] - .02 + (inc ? .22 : dec ? -.22 : 0), 1)]];
      s.props = function (rig) { return bandy ? cableTo([0, 1.3, -.7], rig) : [seat(.4, -.45, .05), H.box(0, .85, -.5, .2, .4, .03, 0, 'seat')]; };
      return s;
    }
    pel = lying(theta, zs, ys);
    s = { legs: 'ik', kp: 'uo', arms: 'ik', ep: floor ? 'O' : 'do', dur: 5.2, view: 'side', cap: [[0, 'Lower to the chest'], [.54, 'Press up']], props: function () { return floor ? [] : benchFor(theta, zs, ys); } };
    s.base = 'hr=1 gw=' + gw + ' sw=.19 fy=.07 fz=' + r3(zs + .55 * Math.cos(t) + .46) + ' ' + pel + ' ap=0';
    bot = [.14 * dd[0] + .095 * nn[0] + .04, .14 * dd[1] + .095 * nn[1]];      // shoulder-relative [z, y] of the hands at the chest
    top = [.02, .54];
    function k(p, ef) { return 'hz=' + r3(p[0]) + ' hy=' + r3(p[1]) + ' ef=' + ef; }
    s.keys = [[0, k(top, .5)], [.42, k(bot, 1)], [.54, k(bot, 1)]];
    if (c.has('alt') || c.has('one')) s.keys = [[0, 'hz=' + r3(top[0]) + ' hy=' + r3(top[1]) + ' hz2=' + r3(top[0]) + ' hy2=' + r3(top[1]) + ' ef=.6'], [.25, 'hz=' + r3(bot[0]) + ' hy=' + r3(bot[1]) + ' ef=1'], [.5, 'hz=' + r3(top[0]) + ' hy=' + r3(top[1]) + ' ef=.6'], [.75, 'hz2=' + r3(bot[0]) + ' hy2=' + r3(bot[1]) + ' ef=1']];
    if (c.has('straightlegs')) s.legs = 'fk';
    if (sm) s.props = function (rig, P) { var z = zs + .17; return benchFor(theta, zs, ys).concat([H.line([-.7, 0, z], [-.7, 2.1, z], 'rail', 2), H.line([.7, 0, z], [.7, 2.1, z], 'rail', 2)]); };
    if (c.has('bridge')) s.base = s.base.replace(/py=[\d.-]+/, 'py=.3');
    return s;
  };

  // ------------------------------------------------------------------ flys: the arms sweep an arc (lying with dumbbells or cables, standing at the cables, seated on the pec deck, sliding on the floor)
  T.fly = function (c) {
    var i, s, ang, pts;
    if (c.impl === 'slider') {                                                     // hands slide out on the floor from a push-up position
      s = T.pushup({ has: function (m) { return c.has('knees') && m === 'knees'; }, impl: 'bw', mods: c.has('knees') ? ['knees'] : [] });
      s.keys = s.keys.map(function (k, j) { return [k[0], k[1] + (j === 0 ? ' gw=.2' : ' gw=.5')]; });
      s.cap = [[0, 'Hands under the shoulders'], [.5, 'Slide out, chest low']];
      return s;
    }
    if (c.impl === 'mch') {                                                         // pec deck
      var sh = shoulderAt(.5, -.3, -6);
      s = { arms: 'ik', ep: 'd', legs: 'fk', ease: 'flow', base: 'hr=0 py=.5 pz=-.3 rp=-6 ' + SEATED, dur: 5.2, view: 'q', cap: [[0, 'Elbows wide, chest open'], [.5, 'Squeeze the arms together']] };
      ang = [78, 55, 30, 8, -16];
      s.keys = ang.concat([50]).map(function (a, j) { var hx = .195 + .42 * Math.sin(a * RAD); return [[0, .2, .38, .5, .6, .8][j], 'hx=' + r3(hx) + ' hz=' + r3(sh[0] + .42 * Math.cos(a * RAD) - .06) + ' hy=' + r3(sh[1] - .03) + ' ef=' + (j > 2 && j < 5 ? 1 : .6)]; });
      s.props = function () { return [seat(.4, -.45, .05), H.box(0, .85, -.5, .2, .4, .03, 0, 'seat')]; };
      return s;
    }
    if (c.has('crossover') || c.has('lowhigh') || (c.impl === 'band' && !c.has('bench')) || (c.impl === 'cable' && c.has('seated'))) {
      var low = c.has('lowhigh'), bandy = c.impl === 'band', seated = c.has('seated');
      pts = low ? [[.4, .95, .1], [.42, 1.08, .2], [.3, 1.25, .34], [.1, 1.5, .42]] : [[.72, 1.52, -.02], [.58, 1.42, .12], [.36, 1.2, .3], [.06, 1.05, .4]];
      if (seated) pts = pts.map(function (p) { return [p[0], r3(p[1] - .4), r3(p[2] - .28)]; });
      s = { arms: 'ik', ep: 'd', ease: 'flow', legs: seated ? 'fk' : 'ik', kp: 'fo', base: 'hr=0 ' + (seated ? 'py=.5 pz=-.3 rp=8 ' + SEATED : 'sw=.12 fz=0 fy=.07 ' + leg(0, 6, 16) + ' rp=14'), dur: 5.2, view: 'q', cap: [[0, 'Arms wide, soft elbows'], [.5, 'Bring the hands together']] };
      // the hands start together (the top), part, and meet again
      s.keys = [[0, 0], [.2, 1], [.4, 2], [.52, 3], [.6, 3], [.76, 2], [.9, 1]].map(function (q) { var p = pts[q[1]]; return [q[0], 'hx=' + p[0] + ' hy=' + p[1] + ' hz=' + p[2] + ' ef=' + (q[1] === 0 ? 1 : .7)]; });
      s.props = function (rig) {
        var out = cables(low ? [[.95, .15, 0], [-.95, .15, 0]] : [[.95, 2.05, 0], [-.95, 2.05, 0]], rig);
        if (bandy) out = cables([[.2, 1.38, -.15], [-.2, 1.38, -.15]], rig);
        if (seated) out.push(seat(.4, -.45, .05));
        return out;
      };
      return s;
    }
    // lying: dumbbells, cables on a bench, the floor
    var inc = c.has('incline'), dec = c.has('decline'), floor = c.has('floor'), theta = inc ? 38 : dec ? -18 : 0, zs = -.5, ys = floor ? .14 : .46, t = theta * RAD, R = .5, cab = c.impl === 'cable';
    s = { legs: 'ik', kp: 'uo', arms: 'ik', ep: 'dO', ease: 'flow', dur: 5.6, view: 'q', cap: [[0, 'Arms over the chest'], [.5, 'Open wide, soft elbows']],
      base: 'hr=1 sw=.19 fy=.07 fz=' + r3(zs + .55 * Math.cos(t) + .46) + ' ' + lying(theta, zs, ys) + ' ap=0' };
    ang = [4, 34, 64, 86, 86, 56, 26];
    s.keys = ang.map(function (a, j) { return [[0, .18, .36, .5, .6, .75, .9][j], 'hx=' + r3(.195 + R * Math.sin(a * RAD)) + ' hy=' + r3(R * Math.cos(a * RAD) - (a > 70 ? .06 : 0)) + ' hz=.06 ef=' + (a < 30 ? 1 : .6)]; });
    s.props = function (rig) { var out = floor ? [] : benchFor(theta, zs, ys); if (cab) out = out.concat(cables([[.95, .15, zs + .1], [-.95, .15, zs + .1]], rig)); return out; };
    return s;
  };

  // ------------------------------------------------------------------ push-ups and their relatives
  function solvePhi(az, ay, hand, d, lo, hi) {
    var best = lo, bd = 1e9, p, Sz, Sy, e, hi2 = null;
    for (p = lo; p <= hi; p += .25) { Sz = az + 1.41 * Math.cos(p * RAD); Sy = ay + 1.41 * Math.sin(p * RAD); e = Math.abs(Math.sqrt((Sz - hand[0]) * (Sz - hand[0]) + (Sy - hand[1]) * (Sy - hand[1])) - d); if (e < bd) { bd = e; best = p; } if (e < .006) hi2 = p; }
    return hi2 != null ? hi2 : best;                                   // two angles can fit (one with the chest through the floor): take the higher
  }
  T.pushup = function (c) {
    var feetup = c.has('feetup'), pike = c.has('pike'), wall = c.has('wallpush'), inc = c.has('inclinepush'), knees = c.has('knees'), ball = c.impl === 'ball', hs = c.has('handstand'),
      hy = wall ? 1.3 : inc ? .5 : ball ? .26 : .06, ay = feetup ? .55 : .15, az = wall ? -1.15 : feetup ? -1.36 : inc ? -1.32 : -1.31, gw = c.has('diamond') || c.has('close') ? .07 : c.has('wide') || c.has('archer') ? .38 : .21,
      s, top, bot, k, ft = 'fz=' + az + ' fy=' + ay + ' fa=64';
    s = { legs: 'ik', kp: 'u', arms: 'ik', ep: 'bo', dur: 5, view: 'side', base: 'gw=' + gw + ' hy=' + hy + ' hz=0 sw=.1 ' + ft, cap: [[0, 'Body in one line'], [.5, 'Chest down, then press']] };
    if (c.has('wide')) s.cap[1][1] = 'Chest down, elbows out';
    if (pike || hs) {
      var feet = hs ? null : [-.85, feetup ? .55 : .15];
      if (hs) {                                                                    // wall handstand: upside down, head moves towards the floor
        s = { legs: 'fk', arms: 'ik', ep: 'bo', dur: 5, view: 'side', base: 'lw=1 he=178 hp=0 hk=0 gw=.2 hy=.06 hz=.0 rp=180 pz=-.02 nk=0 fa=0', cap: [[0, 'Stacked, arms locked'], [.5, 'Lower the head, then press']] };
        s.keys = [[0, 'py=1.2 ef=.5'], [.46, 'py=.92 ef=1'], [.58, 'py=.92 ef=1']];
        if (c.has('hold')) { s.keys = [[0, 'py=1.2 ef=.8'], [.5, 'py=1.2 ef=1']]; s.cap = [[0, 'Hold: ribs in, glutes tight']]; }
        s.props = function () { return [H.line([0, 0, -.28], [0, 2.4, -.28], 'rail', 2)]; };
        return s;
      }
      s.base = 'gw=.2 hy=.06 hz=0 sw=.1 fz=' + feet[0] + ' fy=' + feet[1] + ' fa=64';
      s.keys = [[0, 'py=.86 pz=-.45 rp=118 nk=-8 ef=.5'], [.46, 'py=.715 pz=-.246 rp=148 nk=-25 ef=1'], [.58, 'py=.715 pz=-.246 rp=148 nk=-25 ef=1']];
      if (feetup) { s.keys = [[0, 'py=.93 pz=-.4 rp=122 nk=-8 ef=.5'], [.46, 'py=.9 pz=-.2 rp=148 nk=-25 ef=1'], [.58, 'py=.9 pz=-.2 rp=148 nk=-25 ef=1']]; s.props = function () { return [H.box(0, .24, -.9, .2, .24, .16, 0, 'box')]; }; }
      s.cap = [[0, 'Hips high, arms straight'], [.5, 'Head to the floor, then press']];
      return s;
    }
    if (knees) {                                                                     // pivot at the knees
      var kz = -.755, kyy = .05, ph0 = Math.asin((hy + .55 - kyy) / .94) / RAD, ph1 = Math.asin((hy + .1 - kyy) / .94) / RAD;
      var a0 = ph0 * RAD, kz0 = -.94 * Math.cos(a0);
      function kpose(ph) { var a = ph * RAD; return 'py=' + r3(kyy + .43 * Math.sin(a)) + ' pz=' + r3(kz0 + .43 * Math.cos(a)) + ' rp=' + r3(90 - ph) + ' he=' + r3(ph - 90); }
      s = { legs: 'fk', arms: 'ik', ep: 'bo', dur: 5, view: 'side', base: 'gw=' + gw + ' hy=' + hy + ' hz=0 lw=1 hp=0 hk=100 fa=40', cap: [[0, 'Knees down, body in one line'], [.5, 'Chest down, then press']] };
      s.keys = [[0, kpose(ph0) + ' ef=.5'], [.46, kpose(ph1) + ' ef=1'], [.58, kpose(ph1) + ' ef=1']];
      return s;
    }
    top = solvePhi(az, ay, [0, hy], .556, wall ? 20 : -10, wall ? 85 : 60); bot = solvePhi(az, ay, [0, hy], wall ? .22 : .2, wall ? 20 : -20, wall ? 85 : 60);
    s.keys = [[0, line(top, az, ay) + ' ef=.5'], [.46, line(bot, az, ay) + ' ef=1'], [.58, line(bot, az, ay) + ' ef=1']];
    if (c.has('hindu')) { s.cap = [[0, 'Hips high, like a pike'], [.5, 'Swoop the chest forward and up']]; }
    s.props = function () {
      var out = [];
      if (feetup) out.push(H.box(0, .22, az - .06, .2, .22, .15, 0, 'box'));
      if (inc) out.push(H.box(0, .21, -.1, .25, .22, .22, 0, 'box'));
      if (wall) out.push(H.line([0, 0, .1], [0, 2.1, .1], 'rail', 2));
      if (ball) out.push(H.ball([0, .12, 0], .12, 'impl'));
      return out;
    };
    if (inc) s.base = s.base.replace(/hy=[\d.]+/, 'hy=.5');
    return s;
  };

  // ------------------------------------------------------------------ overhead presses
  T.vpress = function (c) {
    if (c.has('pike') || c.has('handstand')) return T.pushup(c);
    var seated = c.has('seated') || (c.impl === 'mch') || c.impl === 'smith', db = c.impl === 'db', kb = c.impl === 'kb', arn = c.has('arnold'), bn = c.has('behindneck'), dbl = c.has('double') || c.has('alt') || c.has('seesaw'), sots = c.has('sots'), s, sh, py = seated ? .5 : .93, pz = seated ? -.12 : 0, rp = seated ? -4 : 0, gw = db ? .24 : kb ? .2 : .26;
    s = { arms: 'ik', ep: 'do', legs: 'fk', dur: 5, view: 'side', cap: [[0, 'Press straight up'], [.52, 'Lower to the shoulders']], base: 'hr=1 gw=' + gw + ' ' + (seated ? 'py=.5 pz=' + pz + ' rp=-4 ' + SEATED : 'py=.93') };
    if (sots) { s.legs = 'ik'; s.kp = 'fo'; s.base = 'hr=1 gw=.2 sw=.17 fz=0 fy=.07 ' + leg(0, 28, 90) + ' rp=24'; s.cap = [[0, 'Deep squat, bell locked out'], [.52, 'Lower it to the shoulder']]; }
    var lock = [-.015, .55], rack = bn ? [-.12, .1] : arn ? [.2, -.04] : [.07, .02];
    if (kb) s.kbSide = -1;
    if (c.has('bottomup')) delete s.kbSide;
    s.keys = [[0, 'hz=' + lock[0] + ' hy=' + lock[1] + ' ' + (arn ? 'gw=.19 ' : '') + 'ef=.6' + (seated || sots ? '' : ' rp=-3 nk=-3')], [.42, 'hz=' + rack[0] + ' hy=' + rack[1] + ' ' + (arn ? 'gw=.13 ' : '') + 'ef=1' + (seated || sots ? '' : ' rp=0 nk=0')], [.54, 'hz=' + rack[0] + ' hy=' + rack[1] + ' ' + (arn ? 'gw=.13 ' : '') + 'ef=1']];
    if (arn) s.cap = [[0, 'Palms forward, arms up'], [.52, 'Rotate the palms in and lower']];
    if (c.has('alt') || c.has('seesaw') || c.has('sots') && c.has('alt')) {
      var topk = 'hz=' + lock[0] + ' hy=' + lock[1], bk = 'hz=' + rack[0] + ' hy=' + rack[1];
      s.keys = [[0, topk + ' hz2=' + rack[0] + ' hy2=' + rack[1] + ' ef=1'], [.5, bk + ' hz2=' + lock[0] + ' hy2=' + lock[1] + ' ef=1']];
      s.ease = 'smooth'; s.cap = [[0, 'One arm up, one down'], [.5, 'Swap smoothly']];
    }
    if (c.has('hold')) s.keys = [[0, 'ef=.8'], [.5, 'ef=1']];
    if (c.impl === 'smith') s.props = function () { return [seat(.4, -.4, .1), H.box(0, .85, -.2, .2, .4, .03, 0, 'seat'), H.line([-.7, 0, 0], [-.7, 2.3, 0], 'rail', 2), H.line([.7, 0, 0], [.7, 2.3, 0], 'rail', 2)]; };
    else if (c.impl === 'band') s.props = function (rig) { return cableTo([0, .04, 0], rig); };
    else if (seated) s.props = function () { return [seat(.4, -.4, .1), H.box(0, .85, -.2, .2, .4, .03, 0, 'seat')]; };
    return s;
  };

  // ------------------------------------------------------------------ raises (arms swing from the side or front; a bent-over raise is in rearfly)
  T.latraise = function (c) {
    var s = { arms: 'fk', dur: 4.8, view: 'front', base: 'ap=90 ak=14 ae=8', cap: [[0, 'Arms at your sides'], [.46, 'Raise out to shoulder height']], legs: 'fk' }, seated = c.impl === 'mch' || c.has('machine');
    s.keys = [[0, 'ae=8 ef=.5'], [.42, 'ae=88 ef=1'], [.54, 'ae=88 ef=1']];
    if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=8']; });
    if (c.has('inclinebench')) { s.base = 'ap=90 ak=14 ae=8 rr=0'; }
    if (seated) { s.base += ' py=.5 ' + SEATED; s.props = function () { return [seat(.4, -.4, .1)]; }; s.keys = s.keys.map(function (k) { return [k[0], k[1].replace(/ae=88/, 'ae=84')]; }); }
    if (c.impl === 'cable' || c.impl === 'band') s.props = function (rig) { return [H.line([-.4, .12, 0], rig.arms[0].grip, 'cable', 1.2)].concat(c.has('one') ? [] : [H.line([.4, .12, 0], rig.arms[1].grip, 'cable', 1.2)]); };
    return s;
  };
  T.frontraise = function (c) {
    var s = { arms: 'fk', dur: 4.8, view: 'side', base: 'ap=0 ak=8 ae=6 ap2=0', cap: [[0, 'Arms down in front'], [.46, 'Raise to eye level']], legs: 'fk' };
    s.keys = [[0, 'ae=6 ef=.5'], [.42, 'ae=92 ef=1'], [.54, 'ae=92 ef=1']];
    if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=6']; });
    if (c.impl === 'cable') s.props = function (rig) { return [H.line([0, .12, -.7], rig.arms[0].grip, 'cable', 1.2)]; };
    return s;
  };

  // ------------------------------------------------------------------ shrugs, upright rows, face pulls
  T.shrug = function (c) {
    var s = { arms: 'fk', dur: 4, view: 'q', base: 'ae=8 ap=90 ak=4', cap: [[0, 'Arms long, shoulders down'], [.46, 'Shrug straight up']], legs: 'fk' };
    s.keys = [[0, 'shy=0 ef=.5'], [.42, 'shy=.07 ef=1'], [.56, 'shy=.07 ef=1']];
    if (c.has('scap') || c.has('corner')) {                                          // hanging from a bar, the body rises a few centimetres
      s = { arms: 'ik', ep: 'do', legs: 'fk', dur: 4, view: 'q', base: 'gw=.24 hy=2.23 hz=0 shy=0 lw=1 he=-4 hp=0 hk=24 ' + pelFor(0, 1.67, -4), cap: [[0, 'Hang with long arms'], [.46, 'Pull the shoulder blades down']] };
      s.keys = [[0, 'ef=.5'], [.42, 'py=1.73 ef=1'], [.56, 'py=1.73 ef=1']];
      s.props = function () { return [H.line([-.5, 2.28, 0], [.5, 2.28, 0], 'rail', 3), post(0, 2.28, -.5), post(0, 2.28, .5)]; };
      return s;
    }
    if (c.has('rear') || c.has('retract')) { s.base = 'ae=40 ap=20 ak=4'; s.keys = [[0, 'ae=40 ap=20 shy=0 ef=.5'], [.42, 'ae=40 ap=20 shy=0 ef=1']]; }
    if (c.impl === 'mch') s.props = function () { return [seat(.4, -.4, .1)]; };
    return s;
  };
  T.upright = function (c) {
    var s = { arms: 'ik', ep: 'uo', dur: 5, view: 'q', legs: 'fk', base: 'gw=.17', cap: [[0, 'Bar at the thighs'], [.5, 'Elbows lead up to chest height']] };
    s.keys = [[0, 'hx=.14 hy=.86 hz=.17 ef=.5'], [.42, 'hx=.17 hy=1.33 hz=.17 ef=1'], [.54, 'hx=.17 hy=1.33 hz=.17 ef=1']];
    if (c.impl === 'cable') s.props = function (rig) { return [H.line([0, .12, .55], V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5), 'cable', 1.2)]; };
    if (c.impl === 'mch') s.props = function () { return [seat(.4, -.4, .1)]; };
    return s;
  };
  T.facepull = function (c) {
    var s = { arms: 'ik', ep: 'uO', dur: 5, view: 'q', legs: 'fk', base: 'py=.93 pz=-.05 rp=-4 lw=1', cap: [[0, 'Arms long at shoulder height'], [.5, 'Pull to the face, elbows high and wide']] };
    s.keys = [[0, 'hx=.1 hy=1.46 hz=.55 ef=.5'], [.42, 'hx=.2 hy=1.5 hz=.06 ef=1'], [.56, 'hx=.2 hy=1.5 hz=.06 ef=1']];
    s.props = function (rig) { var m = V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5); return [H.line([0, 1.5, 1.3], m, 'cable', 1.2), H.ball([0, 1.5, 1.3], .03, 'impl')]; };
    return s;
  };

  // ------------------------------------------------------------------ rotator cuff work (elbow at the side: the forearm turns in and out; YTWL lying face down)
  T.rotcuff = function (c) {
    var s;
    if (c.has('ytwl')) {
      s = { arms: 'fk', legs: 'fk', ease: 'flow', dur: 8, view: 'q', base: 'rp=90 py=.12 pz=-.55 lw=1 he=-90 hp=0 hk=0 aw=1 nk=-25', cap: [[0, 'Y: arms up and out'], [.25, 'T: arms straight out'], [.5, 'W: elbows bent, squeeze back'], [.75, 'L: elbows up, turn the hands up']] };
      s.keys = [[0, 'ae=90 ap=38 ak=6 ar=0 ef=1'], [.25, 'ae=90 ap=90 ak=6 ar=0 ef=1'], [.5, 'ae=70 ap=62 ak=105 ar=0 ef=1'], [.75, 'ae=90 ap=90 ak=92 ar=-70 ef=1']];
      return s;
    }
    s = { arms: 'fk', legs: 'fk', dur: 4.5, view: 'front', base: 'ae=10 ap=0 ak=90', cap: [[0, 'Elbow at your side, forearm across'], [.5, 'Rotate the forearm out']] };
    s.keys = [[0, 'ar=-55 ef=.5'], [.46, 'ar=40 ef=1'], [.58, 'ar=40 ef=1']];
    if (c.has('internal')) { s.keys = [[0, 'ar=40 ef=.5'], [.46, 'ar=-55 ef=1'], [.58, 'ar=-55 ef=1']]; s.cap = [[0, 'Forearm out to the side'], [.5, 'Rotate it in across the belly']]; }
    s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=10 ak2=6 ar2=0']; });
    if (c.has('reclined')) { s.base = 'ae=10 ap=0 ak=90 rr=0'; }
    return s;
  };
  T.wristcurl = function (c) {
    var rev = c.has('wristext'), roller = c.has('roller'), s;
    if (roller) {
      s = { arms: 'fk', legs: 'fk', dur: 4.5, view: 'side', base: 'ae=88 ap=0 ak=4', cap: [[0, 'Arms long in front'], [.5, 'Roll the wrists to wind it up']] };
      s.keys = [[0, 'wr=-50 ef=.5'], [.5, 'wr=50 ef=1']];
      s.props = function (rig) { var a = rig.arms[0].grip, b = rig.arms[1].grip, m = V.mul(V.add(a, b), .5); return [H.line(a, b, 'bar', 3), H.line(m, [0, m[1] - .5, m[2]], 'cable', 1), H.ball([0, m[1] - .5, m[2]], .05, 'impl')]; };
      return s;
    }
    s = { arms: 'ik', ep: 'd', legs: 'fk', dur: 4.2, view: 'side', base: 'hr=0 gw=.12 py=.5 ' + SEATED + ' rp=34 hy=.56 hz=.46', cap: [[0, rev ? 'Hands curled down' : 'Hands curled open'], [.5, rev ? 'Lift the back of the hands up' : 'Curl the weight up with the wrists']] };
    s.keys = [[0, 'wr=' + (rev ? 40 : -45) + ' ef=.5'], [.46, 'wr=' + (rev ? -50 : 55) + ' ef=1'], [.58, 'wr=' + (rev ? -50 : 55) + ' ef=1']];
    if (c.has('behind')) { s = { arms: 'fk', legs: 'fk', dur: 4.2, view: 'side', base: 'ae=-18 ap=0 ak=6', cap: [[0, 'Bar behind you'], [.5, 'Curl the wrists up']] }; s.keys = [[0, 'wr=-40 ef=.5'], [.46, 'wr=50 ef=1'], [.58, 'wr=50 ef=1']]; }
    s.props = (c.has('behind') || c.has('roller')) ? null : function () { return [seat(.4, -.4, .15), board([.58, .0], [.58, .55], .18, .03, 'bench')]; };
    if (!s.props) delete s.props;
    return s;
  };

  // ------------------------------------------------------------------ curls
  T.curl = function (c) {
    var s = { arms: 'fk', legs: 'fk', dur: 4.8, view: 'side', base: 'ap=0 ae=6 ak=4', cap: [[0, 'Elbows at your sides'], [.46, 'Curl up, lower slowly']] }, alt = c.has('alt'), oneArm = c.has('one') || c.has('concentration'), top = 148, e0 = 6, e1 = 22, pre = c.has('preacher') || c.has('machine'), inc = c.has('incline'), seated = c.has('seated'), conc = c.has('concentration');
    s.keys = [[0, 'ae=' + e0 + ' ak=4 ef=.5'], [.42, 'ae=' + e1 + ' ak=' + top + ' ef=1'], [.56, 'ae=' + e1 + ' ak=' + top + ' ef=1']];
    if (alt) s.keys = [[0, 'ae=6 ak=4 ae2=6 ak2=4 ef=.7'], [.25, 'ae=16 ak=148 ae2=6 ak2=4 ef=1'], [.5, 'ae=6 ak=4 ae2=6 ak2=4 ef=.7'], [.75, 'ae=6 ak=4 ae2=16 ak2=148 ef=1']];
    else if (oneArm) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=6 ak2=4']; });
    if (c.has('invert')) {                                                              // hanging under a bar, body straight, curling the chest up
      var az = -1.3, ay = .1, bar = .95;
      s = { arms: 'ik', ep: 'd', legs: 'ik', kp: 'u', dur: 5, view: 'side', base: 'gw=.2 sw=.1 fy=' + ay + ' fz=' + (-az) + ' fa=0 hz=0 ' + X.lying(0, 0, 0), cap: [[0, 'Arms long under the bar'], [.5, 'Curl the chest up to the bar']] };
      var p0 = Math.asin((bar - .56 - ay) / 1.41) / RAD, p1 = Math.asin((bar - .2 - ay) / 1.41) / RAD;
      function sup(ph) { return 'py=' + r3(ay + .86 * Math.sin(ph * RAD)) + ' pz=' + r3(-az - .86 * Math.cos(ph * RAD)) + ' rp=' + r3(-90 + ph); }
      s.keys = [[0, sup(p0) + ' hy=' + bar + ' ef=.5'], [.45, sup(p1) + ' hy=' + bar + ' ef=1'], [.58, sup(p1) + ' hy=' + bar + ' ef=1']];
      s.props = function () { return [H.line([-.32, bar, 0], [.32, bar, 0], 'rail', 3), post(0, bar, -.32), post(0, bar, .32)]; };
      if (c.has('short')) s.base = s.base.replace(/fz=[\d.-]+/, 'fz=' + (-az - .5));
      return s;
    }
    if (c.has('sheet')) { s.props = function (rig) { return cableTo([0, .06, .05], rig); }; return s; }
    if (pre) {
      s.base = 'ap=0 ae=48 ak=6 rp=12 lw=1 ' + (c.has('machine') ? 'py=.5 pz=-.1 ' + SEATED : '');
      s.keys = [[0, 'ae=48 ak=4 ef=.5'], [.42, 'ae=48 ak=138 ef=1'], [.56, 'ae=48 ak=138 ef=1']];
      if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=48 ak2=4']; });
      s.cap = [[0, 'Arms long on the pad'], [.46, 'Curl up, lower slowly']];
      s.props = function () { return [board([1.33, .1], [.98, .52], .18, .03, 'seat')].concat(c.has('machine') ? [seat(.4, -.45, .05)] : []); };
      return s;
    }
    if (inc) {
      s.base = 'aw=1 ap=0 ae=-4 ak=4 py=.5 pz=-.3 rp=-38 ' + SEATED;
      s.keys = [[0, 'ae=-4 ak=4 ef=.5'], [.42, 'ae=-2 ak=145 ef=1'], [.56, 'ae=-2 ak=145 ef=1']];
      s.cap = [[0, 'Arms hang straight down'], [.46, 'Curl without swinging']];
      s.props = function () { return [board([.4, -.2], [1.12, -.84], .2, .03, 'bench'), seat(.4, -.45, .1)]; };
      return s;
    }
    if (conc) {
      s.base = 'aw=1 ap=0 ae=0 ak=4 py=.5 pz=-.1 rp=45 ' + SEATED;
      s.keys = [[0, 'ae=0 ak=4 ef=.5'], [.42, 'ae=4 ak=140 ef=1'], [.56, 'ae=4 ak=140 ef=1']].map(function (k) { return [k[0], k[1] + ' ae2=0 ak2=4']; });
      s.cap = [[0, 'Elbow braced on the thigh'], [.46, 'Curl up, lower slowly']];
      s.props = function () { return [seat(.4, -.4, .45)]; };
      return s;
    }
    if (seated) { s.base += ' py=.5 pz=-.1 ' + SEATED; s.props = function () { return [seat(.4, -.4, .1)]; }; }
    if (c.impl === 'cable') s.props = function (rig) { return [H.line([0, .12, .8], V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5), 'cable', 1.2)]; };
    if (c.impl === 'band') s.props = function (rig) { return cableTo([0, .04, .02], rig); };
    return s;
  };

  // ------------------------------------------------------------------ triceps: lying and overhead extensions, kickbacks, pushdowns, dips on a bench or bars
  T.triext = function (c) {
    var s, lyingx = c.has('lying'), table = c.has('table'), mach = c.has('machine'), over = c.has('overhead') || c.has('seated');
    if (table) {                                                                     // hands on a table edge, body leaning, elbows bend and straighten
      var az = -1.05, ay = .15, hy = .9;
      var p0 = solvePhi(az, ay, [0, hy], .55, -10, 70), p1 = solvePhi(az, ay, [0, hy], .26, -10, 70);
      s = { legs: 'ik', kp: 'u', arms: 'ik', ep: 'd', dur: 5, view: 'side', base: 'gw=.14 hy=' + hy + ' hz=0 sw=.1 fz=' + az + ' fy=' + ay + ' fa=64', cap: [[0, 'Arms straight, body in a line'], [.5, 'Bend the elbows, then press back']] };
      s.keys = [[0, line(p0, az, ay) + ' ef=.5'], [.46, line(p1, az, ay) + ' ef=1'], [.58, line(p1, az, ay) + ' ef=1']];
      if (c.has('short')) s.keys = s.keys;
      s.props = function () { return [H.box(0, hy / 2 - .05, .1, .3, hy / 2 - .05, .22, 0, 'box')]; };
      return s;
    }
    if (lyingx) {
      s = { arms: 'fk', legs: 'ik', kp: 'uo', dur: 5, view: 'side', base: 'aw=1 ap=0 ae=190 ak=8 sw=.19 fy=.07 fz=.52 ' + lying(0, -.5, .46), cap: [[0, 'Arms straight up'], [.5, 'Bend only the elbows']] };
      s.keys = [[0, 'ak=8 ef=.5'], [.46, 'ak=108 ef=1'], [.58, 'ak=108 ef=1']];
      if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ak2=8 ae2=190']; });
      s.props = function () { return benchFor(0, -.5, .46); };
      return s;
    }
    s = { arms: 'fk', legs: 'fk', dur: 5, view: 'side', base: 'ae=176 ap=0 ak=8', cap: [[0, 'Arms straight overhead'], [.5, 'Bend the elbows, upper arms still']] };
    s.keys = [[0, 'ak=8 ef=.5'], [.46, 'ak=125 ef=1'], [.58, 'ak=125 ef=1']];
    if (c.has('seated')) { s.base += ' py=.5 pz=-.1 ' + SEATED; s.props = function () { return [seat(.4, -.4, .1), H.box(0, .8, -.33, .15, .4, .02, 0, 'seat')]; }; }
    if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=6 ak2=6']; });
    if (c.impl === 'cable') s.props = function (rig) { return [H.line([0, .15, -.55], V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5), 'cable', 1.2)]; };
    if (mach) { s.base = 'ae=60 ap=0 ak=100 py=.5 pz=-.1 ' + SEATED; s.keys = [[0, 'ak=100 ef=.5'], [.46, 'ak=8 ef=1'], [.58, 'ak=8 ef=1']]; s.cap = [[0, 'Elbows bent at the pads'], [.5, 'Press down until straight']]; s.props = function () { return [seat(.4, -.4, .1)]; }; }
    return s;
  };
  T.pushdown = function (c) {
    var rev = c.has('reversegrip'), s = { arms: 'fk', legs: 'fk', dur: 4.6, view: 'side', base: 'ap=0 ae=6 ak=95 py=.93 pz=0 rp=6 lw=1', cap: [[0, 'Elbows pinned at your sides'], [.46, 'Press down until straight']] };
    s.keys = [[0, 'ak=95 ef=.5'], [.42, 'ak=6 ef=1'], [.56, 'ak=6 ef=1']];
    if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ak2=95']; });
    s.props = function (rig) { var m = V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5); return [H.line([0, 1.95, .15], c.has('one') ? rig.arms[0].grip : m, 'cable', 1.2), H.ball([0, 1.95, .15], .035, 'impl')]; };
    if (c.impl === 'mch') s.props = function () { return [seat(.4, -.4, .1)]; };
    return s;
  };
  T.kickback = function (c) {
    var s = { arms: 'fk', legs: 'ik', kp: 'fo', dur: 4.6, view: 'side', cap: [[0, 'Upper arm along the back, elbow bent'], [.46, 'Straighten the arm behind you']] };
    s.base = 'aw=1 ap=0 ae=-78 sw=.11 fz=0 fy=.07 ' + leg(0, 8, 28) + ' rp=62 nk=-20';
    s.keys = [[0, 'ak=90 ef=.5'], [.42, 'ak=4 ef=1'], [.56, 'ak=4 ef=1']];
    if (c.has('one') || c.impl === 'cable') {
      s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=-5 ak2=4']; });
      if (c.has('one') && c.has('bent')) s.props = function (rig) { var w = rig.arms[1].hand; return [H.box(0, .22, w[2], .2, .22, .36, 0, 'bench')]; };
    }
    if (c.impl === 'cable') s.props = function (rig) { return [H.line([0, .15, .6], rig.arms[0].grip, 'cable', 1.2)]; };
    return s;
  };
  T.pullover = function (c) {
    var s;
    if (c.has('straightarm') || c.has('machine')) {                                  // standing, arms straight, pulled from overhead to the thighs
      s = { arms: 'fk', legs: 'fk', dur: 4.8, view: 'side', base: 'ap=0 ak=10 py=.93 pz=-.03 rp=10 nk=-8 lw=1', cap: [[0, 'Arms long, overhead'], [.46, 'Sweep down to the thighs']] };
      s.keys = [[0, 'ae=140 ef=.5'], [.42, 'ae=14 ef=1'], [.56, 'ae=14 ef=1']];
      s.props = function (rig) { var m = V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5); return [H.line([0, 1.95, .2], m, 'cable', 1.2)]; };
      if (c.has('machine')) { s.base = 'ap=0 ak=30 py=.5 pz=-.1 rp=-4 ' + SEATED; s.props = function () { return [seat(.4, -.4, .1)]; }; }
      return s;
    }
    s = { arms: 'fk', legs: 'ik', kp: 'uo', dur: 5.4, view: 'side', cap: [[0, 'Arms straight over the chest'], [.5, 'Reach back over the head']] };
    s.base = 'aw=1 ap=0 ak=14 sw=.19 fy=.07 fz=.52 ' + lying(0, -.5, .46);
    s.keys = [[0, 'ae=178 ef=.5'], [.46, 'ae=238 ef=1'], [.6, 'ae=238 ef=1']];
    if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=90 ak2=0']; });
    s.props = function () { return benchFor(0, -.5, .46); };
    return s;
  };

  T.dip = function (c) {
    var s, bench = c.has('bench'), mach = c.has('machine'), tri = c.has('triceps');
    if (bench) {                                                                      // hands on a bench behind you, feet out in front
      s = { arms: 'ik', ep: 'bo', legs: 'ik', kp: 'u', dur: 5, view: 'side', base: 'gw=.19 hy=.47 hz=-.22 sw=.1 fz=.55 fy=.07 rp=-8', cap: [[0, 'Arms straight, hips just off the bench'], [.5, 'Lower until the elbows are about 90 degrees']] };
      s.keys = [[0, 'py=.52 pz=-.17 ef=.5'], [.46, 'py=.2 pz=-.2 ef=1'], [.58, 'py=.2 pz=-.2 ef=1']];
      s.props = function () { return [H.box(0, .21, -.36, .25, .21, .16, 0, 'bench')]; };
      return s;
    }
    if (mach) {
      s = { arms: 'ik', ep: 'bo', legs: 'fk', dur: 4.8, view: 'side', base: 'hr=1 gw=.2 py=.5 pz=-.15 rp=6 ' + SEATED, cap: [[0, 'Handles at your sides'], [.5, 'Press down until straight']] };
      s.keys = [[0, 'hy=-.18 hz=.12 ef=.5'], [.42, 'hy=-.55 hz=0 ef=1'], [.56, 'hy=-.55 hz=0 ef=1']];
      s.props = function () { return [seat(.4, -.45, .05)]; };
      return s;
    }
    var lean = tri ? 4 : 26, y0 = 1.12, hold = lean;                                  // parallel bars: shoulders over the hands, torso leaning forward for the chest version
    s = { arms: 'ik', ep: 'bo', legs: 'fk', dur: 5, view: 'side', base: 'gw=.22 hy=' + y0 + ' hz=0 lw=1 he=-14 hp=0 hk=70', cap: [[0, 'Arms locked, body still'], [.5, tri ? 'Lower with the elbows back' : 'Lower with a forward lean']] };
    s.keys = [[0, pelFor(0, y0 + .57, lean) + ' ef=.5'], [.46, pelFor(.05, y0 + .17, lean + 4) + ' ef=1'], [.58, pelFor(.05, y0 + .17, lean + 4) + ' ef=1']];
    s.props = function () { var r = []; [-.24, .24].forEach(function (x) { r.push(H.line([x, y0 - .02, -.45], [x, y0 - .02, .45], 'rail', 3)); r.push(H.line([x, 0, .45], [x, y0 - .02, .45], 'prop', 2)); r.push(H.line([x, 0, -.45], [x, y0 - .02, -.45], 'prop', 2)); }); return r; };
    return s;
  };

  // ------------------------------------------------------------------ rows and pulldowns
  T.row = function (c) {
    var s, bent = !c.has('seated') && c.impl !== 'mch', pend = c.has('pendlay'), rp = pend ? 84 : 62, lg = pend ? leg(0, 20, 55) : leg(0, 8, 28), sh, one1 = c.has('one'), sup = c.has('supported'), ren = c.has('renegade');
    if (ren) {                                                                        // plank on the dumbbells, row one at a time
      s = T.plank({ has: function () { return false; }, impl: 'bw', mods: [] });
      s.cap = [[0, 'Plank, hips square'], [.5, 'Row one dumbbell to the ribs']];
      s.keys = [[0, line(8, -1.4, .1).replace('rp=', 'rp=') + ' ef=.6'], [.5, line(8, -1.4, .1) + ' ef=1']];
      return s;
    }
    if (!bent) {                                                                      // seated row on a cable or machine
      var sh0 = shoulderAt(.45, -.55, 8), sh1 = shoulderAt(.45, -.55, -8);
      s = { arms: 'ik', ep: 'bo', legs: 'ik', kp: 'u', dur: 5, view: 'side', base: 'hr=0 gw=' + (c.has('close') ? .08 : c.has('wide') ? .36 : .17) + ' sw=.12 fz=.3 fy=.24 py=.45 pz=-.55', cap: [[0, 'Arms long, chest tall'], [.5, 'Pull to the belly, squeeze the back']] };
      s.keys = [[0, 'rp=8 hz=' + r3(sh0[0] + .5) + ' hy=' + r3(sh0[1] - .2) + ' ef=.5'], [.42, 'rp=-8 hz=' + r3(sh1[0] + .22) + ' hy=' + r3(sh1[1] - .36) + ' ef=1'], [.56, 'rp=-8 hz=' + r3(sh1[0] + .22) + ' hy=' + r3(sh1[1] - .36) + ' ef=1']];
      if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' hz2=' + r3(sh1[0] + .3) + ' hy2=' + r3(sh1[1] - .45)]; });
      s.props = function (rig) {
        var m = V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5), out = [seat(.4, -.75, -.3), H.box(0, .17, .52, .02, .17, .2, 0, 'seat'), H.line([0, .3, 1.0], m, 'cable', 1.2)];
        if (c.impl === 'mch') out.push(H.box(0, .8, .06, .15, .35, .03, 0, 'seat'));
        return out;
      };
      if (c.impl === 'band') s.props = function (rig) { return [H.line([0, .25, .8], V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5), 'cable', 1.2)]; };
      return s;
    }
    sh = shoulderAt(parseFloat(lg.match(/py=([\d.-]+)/)[1]), parseFloat(lg.match(/pz=([\d.-]+)/)[1]), rp);
    s = { arms: 'ik', ep: 'bo', legs: 'ik', kp: 'fo', dur: 5, view: 'side', cap: [[0, 'Back flat, arms long'], [.5, 'Pull to the lower ribs']], base: 'hr=0 gw=' + (c.has('wide') ? .4 : .24) + ' sw=.12 fz=0 fy=.07 ' + lg + ' rp=' + rp + ' nk=-30' };
    var a0 = [sh[0], sh[1] - .55], a1 = [sh[0] - .2, sh[1] - (pend ? .0 : .24)];
    if (pend) { a0 = [sh[0] + .02, sh[1] - .56]; a1 = [sh[0] - .17, sh[1] - .22]; }
    s.keys = [[0, 'hz=' + r3(a0[0]) + ' hy=' + r3(a0[1]) + ' ef=.5'], [.4, 'hz=' + r3(a1[0]) + ' hy=' + r3(a1[1]) + ' ef=1'], [.54, 'hz=' + r3(a1[0]) + ' hy=' + r3(a1[1]) + ' ef=1']];
    if (c.impl === 'db' || c.impl === 'kb') s.base = s.base.replace(/gw=[\d.]+/, 'gw=.2');
    if (one1) {                                                                       // one arm rows, the other hand on a bench
      s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' hz2=' + r3(sh[0] + .1) + ' hy2=.49']; });
      s.props = function () { return [H.box(0, .22, sh[0] + .1, .2, .22, .36, 0, 'bench')]; };
      s.base = s.base.replace(/gw=[\d.]+/, 'gw=.21');
    }
    if (sup) {                                                                        // chest on an incline pad
      s.base = s.base.replace(/rp=[\d.-]+/, 'rp=48');
      var sh2 = shoulderAt(parseFloat(lg.match(/py=([\d.-]+)/)[1]), parseFloat(lg.match(/pz=([\d.-]+)/)[1]), 48);
      s.keys = [[0, 'hz=' + r3(sh2[0]) + ' hy=' + r3(sh2[1] - .55) + ' ef=.5'], [.4, 'hz=' + r3(sh2[0] - .12) + ' hy=' + r3(sh2[1] - .32) + ' ef=1'], [.54, 'hz=' + r3(sh2[0] - .12) + ' hy=' + r3(sh2[1] - .32) + ' ef=1']];
      s.props = function () { return [board([.2, sh2[0] - .35], [1.25, sh2[0] + .45], .2, .03, 'bench'), post(sh2[0] - .3, .2), post(sh2[0] + .4, 1.1)]; };
    }
    return s;
  };
  T.invrow = function (c) {
    var bar = c.has('feetup') ? 1.05 : .95, ay = c.has('feetup') ? .5 : .1, az = c.has('feetup') ? 1.4 : 1.38, s, gw = c.has('chin') ? .14 : .26;
    function sup(ph) { return 'py=' + r3(ay + .86 * Math.sin(ph * RAD)) + ' pz=' + r3(az - .86 * Math.cos(ph * RAD)) + ' rp=' + r3(-90 + ph); }
    var p0 = Math.asin((bar - .56 - ay) / 1.41) / RAD, p1 = Math.asin((bar - .13 - ay) / 1.41) / RAD;
    s = { arms: 'ik', ep: 'do', legs: 'ik', kp: 'u', dur: 5, view: 'side', base: 'gw=' + gw + ' hy=' + bar + ' hz=0 sw=.1 fy=' + ay + ' fz=' + az + ' fa=0', cap: [[0, 'Body in one line, arms long'], [.5, 'Pull the chest to the bar']] };
    s.keys = [[0, sup(p0) + ' ef=.5'], [.44, sup(p1) + ' ef=1'], [.56, sup(p1) + ' ef=1']];
    s.props = function () { var o = [H.line([-.32, bar, 0], [.32, bar, 0], 'rail', 3), post(0, bar, -.32), post(0, bar, .32)]; if (c.has('feetup')) o.push(H.box(0, .24, az + .1, .2, .24, .16, 0, 'box')); return o; };
    return s;
  };

  T.pulldown = function (c) {
    var gw = c.has('wide') ? .4 : c.has('close') || c.has('neutral') ? .13 : c.has('chin') ? .13 : .3, bn = c.has('behindneck'), sh = shoulderAt(.5, -.18, -2), s;
    s = { arms: 'ik', ep: 'do', legs: 'fk', dur: 5, view: 'side', base: 'hr=0 gw=' + gw + ' py=.5 pz=-.18 ' + SEATED, cap: [[0, 'Arms long, chest up'], [.5, 'Pull the bar to the upper chest']] };
    s.keys = [[0, 'rp=-2 hz=.1 hy=' + r3(sh[1] + (c.has('wide') ? .47 : .5)) + ' ef=.5'], [.44, 'rp=-14 hz=' + (bn ? -.12 : .12) + ' hy=' + r3(sh[1] - (bn ? .02 : .16)) + ' ef=1'], [.58, 'rp=-14 hz=' + (bn ? -.12 : .12) + ' hy=' + r3(sh[1] - (bn ? .02 : .16)) + ' ef=1']];
    s.props = function (rig) { var m = V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5), o = [H.line([0, 2.05, .12], m, 'cable', 1.2), seat(.4, -.45, -.05), H.box(0, .62, .12, .2, .04, .16, 0, 'seat')]; if (c.impl === 'band') o = [H.line([0, 2.05, .12], m, 'cable', 1.2)]; return o; };
    if (c.impl === 'cable' || c.impl === 'band') { s.legs = 'fk'; }
    return s;
  };

  // ------------------------------------------------------------------ pull-ups and chin-ups (hang from a bar, pull the chin over it)
  T.pullup = function (c) {
    var chin = c.has('chin'), gw = c.has('wide') ? .42 : (c.has('close') || chin) ? .12 : c.has('neutral') ? .14 : .28, bar = 2.28, lean = c.has('sternum') || c.has('belly') ? -26 : -6, top = c.has('half') ? 1.97 : 2.16, s;
    s = { arms: 'ik', ep: 'dof', legs: 'fk', dur: c.has('eccentric') ? 8 : 5.5, view: 'q', base: 'gw=' + gw + ' hy=' + (bar - .05) + ' hz=0 lw=1 he=-6 hp=0 hk=28 fr=30',
      cap: c.has('eccentric') ? [[0, 'Start with the chin over the bar'], [.5, 'Lower for a slow count']] : [[0, 'Dead hang, shoulders set'], [.5, 'Pull the elbows down, chin over the bar']] };
    s.keys = [[0, pelFor(0, bar - .61, -6) + ' ef=.5'], [.5, pelFor(-.08, top, lean) + ' ef=1'], [.64, pelFor(-.08, top, lean) + ' ef=1']];
    if (c.has('eccentric')) s.keys = [[0, pelFor(-.08, top, lean) + ' ef=1'], [.7, pelFor(0, bar - .61, -6) + ' ef=.8'], [.82, pelFor(0, bar - .61, -6) + ' ef=.5']];
    if (c.has('onearm')) { s.armsL = 'fk'; s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=45 ap2=80 ak2=8']; }); }
    if (c.impl === 'mch') s.base = s.base.replace('he=-6 hp=0 hk=28', 'he=70 hp=0 hk=110');
    s.props = function () { var o = [H.line([-.45, bar, 0], [.45, bar, 0], 'rail', 3), post(0, bar, -.45), post(0, bar, .45)]; if (c.impl === 'rings') { o.push(H.line([-.22, bar, 0], [-.22, bar - .4, 0], 'cable', 1.2), H.line([.22, bar, 0], [.22, bar - .4, 0], 'cable', 1.2)); } return o; };
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
