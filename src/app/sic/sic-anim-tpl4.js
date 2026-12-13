/* ============================================================================================
   SIC exercise animation: movement templates, part 4: kettlebell and barbell power work, carries, get-ups, cardio and body-weight skills (v0.8.0)
   ============================================================================================ */
(function (root) {
  'use strict';
  var A = root.SICANIM, K = A.core, H = K.H, V = K.v, T = A.TPL, X = A.tplx, RAD = Math.PI / 180;
  var r3 = X.r3, leg = X.leg, line = X.line, lying = X.lying, board = X.board;
  function shoulderAt(py, pz, rp) { var a = rp * RAD; return [pz + .51 * Math.sin(a), py + .51 * Math.cos(a)]; }
  function seat(y, z0, z1, w) { return H.box(0, y / 2, (z0 + z1) / 2, w || .22, y / 2, (z1 - z0) / 2, 0, 'seat'); }
  function post(z, y, x) { return H.line([x || 0, 0, z], [x || 0, y, z], 'prop', 2); }
  function mid(rig) { return V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5); }
  function num(str, k) { var m = str.match(new RegExp(k + '=(-?[\\d.]+)')); return m ? parseFloat(m[1]) : 0; }
  var FLOOR = 'py=.12 pz=0 rp=-90';

  // ------------------------------------------------------------------ kettlebell swing: hinge back, snap the hips, the bell floats to chest height
  T.swing = function (c) {
    var dbl = c.has('double'), single = !dbl, s = { arms: 'fk', legs: 'ik', kp: 'fo', ease: 'flow', dur: 3.4, view: 'side', base: 'sw=.17 fz=0 fy=.07 aw=1 ap=-10 ak=4', cap: [[0, 'Hips snapped through, bell floats'], [.5, 'Hinge back, bell between the legs']] };
    if (single) s.noimpl = true;
    s.keys = [[0, leg(0, 0, 2) + ' rp=3 ae=88 ef=1'], [.26, leg(0, 6, 24) + ' rp=36 ae=40 ef=.6'], [.5, leg(0, 10, 38) + ' rp=62 ae=-52 ef=.8'], [.74, leg(0, 3, 10) + ' rp=16 ae=40 ef=1']];
    if (c.has('one') || c.has('alt')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=' + (/ae=88/.test(k[1]) ? 30 : 8) + ' ap2=80']; });
    if (single) s.props = function (rig) { var a = rig.arms[0], b = rig.arms[1], m = (c.has('one') || c.has('alt')) ? a.grip : V.mul(V.add(a.grip, b.grip), .5); return [H.ball(V.add(m, V.mul(a.f, .1)), .09, 'impl')]; };
    return s;
  };

  // ------------------------------------------------------------------ cleans and snatches: the weight travels from between the legs to the shoulder (clean) or overhead (snatch)
  function pull(c, snatch) {
    var kb = c.impl === 'kb', bb = c.impl === 'bb', single = kb && (c.has('one') || !c.has('double')) || c.impl === 'db' && c.has('one'), hinge = leg(0, 10, 38) + ' rp=62', tall = leg(0, 0, 0) + ' rp=2', dip = leg(0, 9, 24) + ' rp=6', s;
    var shH = shoulderAt(.832, -.19, 62), shT = [0, 1.44];
    s = { arms: 'ik', ep: kb ? 'd' : 'do', legs: 'ik', kp: 'fo', ease: 'flow', dur: snatch ? 4 : 4.2, view: 'side', base: 'sw=.15 fz=0 fy=.07 gw=' + (bb ? (snatch ? .5 : .24) : kb ? .08 : .22) + ' hr=0', cap: snatch ? [[0, 'Hinge, bell back between the legs'], [.2, 'Snap the hips, pull close'], [.4, 'Punch through, lock out overhead'], [.7, 'Lower it back down']] : [[0, 'Hinge, weight back between the legs'], [.2, 'Snap the hips, pull close'], [.4, 'Catch it at the shoulder'], [.7, 'Return it down the body']] };
    if (kb) s.kbSide = -1;
    if (kb && c.has('bottomup')) delete s.kbSide;
    if (single) { s.armsL = 'fk'; s.one = true; }
    function k(t, pel, hx, hz, hy, ef) { return [t, pel + ' hz=' + r3(hz) + ' hy=' + r3(hy) + ' ef=' + ef + (single ? ' ae2=8 ap2=90 ak2=6' : '')]; }
    var top = bb ? 1.87 : 1.93;                                              // an arm locked out overhead reaches about .5 above the shoulder (less with a wide grip)
    s.keys = snatch
      ? [k(0, hinge, 0, 0, bb ? .66 : .55, .8), k(.1, leg(0, 6, 24) + ' rp=36', 0, .08, bb ? .86 : .78, 1), k(.2, tall, 0, .22, 1.0, 1), k(.38, dip.replace('rp=6', 'rp=2'), 0, -.02, top, 1), k(.48, leg(0, 3, 8) + ' rp=2', 0, -.02, top, 1), k(.58, tall, 0, -.02, top, .7), k(.8, leg(0, 5, 16) + ' rp=24', 0, .22, bb ? 1.16 : 1.1, .6)]
      : [k(0, hinge, 0, 0, .55, .8), k(.2, tall, 0, .2, 1.0, 1), k(.38, dip, 0, .1, 1.38, 1), k(.56, tall, 0, .1, 1.38, .5), k(.78, leg(0, 5, 16) + ' rp=24', 0, .26, .86, .6)];
    return s;
  }
  T.clean = function (c) { var s = pull(c, false); if (c.has('power')) s.cap[2][1] = 'Catch it high, no squat'; return s; };
  T.snatch = function (c) { return pull(c, true); };

  // ------------------------------------------------------------------ push press and push jerk: dip, drive with the legs, finish overhead
  T.pushpress = function (c) {
    var jerk = c.has('jerk'), s = { arms: 'ik', ep: 'do', legs: 'ik', kp: 'fo', ease: 'flow', dur: 4.6, view: 'side', base: 'hr=1 gw=.26 sw=.15 fz=0 fy=.07', cap: [[0, 'Bar on the shoulders'], [.18, 'Dip straight down'], [.3, 'Drive up, press through'], [.5, 'Lock out overhead']] };
    s.keys = [[0, leg(0, 0, 1) + ' rp=0 hz=.07 hy=.02 ef=.6'], [.14, leg(0, 9, 24) + ' rp=3 hz=.07 hy=.02 ef=1'], [.3, leg(0, 0, 0) + ' rp=-2 hz=.04 hy=.3 ef=1'], [.46, leg(0, 0, 0) + ' rp=-3 hz=-.015 hy=.55 ef=1'], [.62, leg(0, 0, 0) + ' rp=-3 hz=-.015 hy=.55 ef=.6'], [.82, leg(0, 0, 1) + ' rp=0 hz=.07 hy=.02 ef=.5']];
    if (jerk) s.keys.splice(3, 0, [.38, leg(0, 6, 16) + ' rp=0 hz=-.015 hy=.54 ef=1']);
    return s;
  };

  // ------------------------------------------------------------------ walking and running (also used by the loaded carries and the walk / run intervals)
  var WALK = { he: [25, 15, 3, -6, -15, 5, 25, 28], hk: [3, 16, 6, 18, 36, 60, 45, 12], fa: [-12, 0, 0, 10, 34, 12, -4, -12] };
  var RUN = { he: [28, 10, -8, -18, 5, 30, 48, 36], hk: [15, 40, 25, 40, 105, 112, 80, 40], fa: [-5, 5, 10, 35, 45, 20, 0, -5] };
  function ext(h, k) { return .43 * Math.cos(h * RAD) + .43 * Math.cos((h - k) * RAD); }
  function gait(G, arms, lean, swing) {
    var keys = [], i, j, r, l, py, e0, e1, k;
    for (i = 0; i < 8; i++) {
      j = (i + 4) % 8; r = [G.he[i], G.hk[i]]; l = [G.he[j], G.hk[j]];
      py = .07 + Math.max(ext(r[0], r[1]), ext(l[0], l[1])) + (G === RUN && (i === 4 || i === 3) ? .03 : 0);
      k = 'py=' + r3(py) + ' he=' + r[0] + ' hk=' + r[1] + ' he2=' + l[0] + ' hk2=' + l[1] + ' fa=' + G.fa[i] + ' fa2=' + G.fa[j];
      if (swing) { e0 = -swing * r[0]; e1 = -swing * l[0]; k += ' ae=' + r3(e0) + ' ae2=' + r3(e1) + ' ak=' + r3(arms === 'run' ? 95 : 14 + Math.abs(e0) * .6) + ' ak2=' + r3(arms === 'run' ? 95 : 14 + Math.abs(e1) * .6); }
      keys.push([i / 8, k]);
    }
    return keys;
  }
  function floorDashes(L) {
    return function (rig, P, t) { var out = [], i, z; for (i = 0; i < 4; i++) { z = ((i * .55 - t * L) % 2.2 + 2.2) % 2.2 - 1.1; out.push(H.line([0, .004, z], [0, .004, z + .2], 'rail', 3)); } return out; };
  }
  T.walk = function (c) {
    var easy = c.has('easy'), s = { legs: 'fk', arms: 'fk', ease: 'flow', dur: easy ? 2.6 : 1.9, view: 'side', base: 'lw=1 hp=0 ap=0 rp=2 nk=0', cap: [[0, easy ? 'Relaxed, tall, easy arm swing' : 'Tall posture, brisk arm swing'], [.5, 'Roll heel to toe']] };
    s.keys = gait(WALK, 'walk', 2, .55);
    s.props = floorDashes(1.5);
    return s;
  };
  T.run = function (c) {
    var s = { legs: 'fk', arms: 'fk', ease: 'flow', dur: c.has('tempo') ? 1.15 : 1.5, view: 'side', base: 'lw=1 hp=0 ap=0 rp=9 nk=-4', cap: [[0, 'Land under the hips, quick steps'], [.5, 'Relaxed shoulders, arms at 90 degrees']] };
    s.keys = gait(RUN, 'run', 9, .8);
    s.props = floorDashes(c.has('tempo') ? 3 : 2.3);
    return s;
  };
  T.carry = function (c) {
    var dbl = c.has('double'), s = { legs: 'fk', arms: 'fk', ease: 'flow', dur: 2.2, view: 'side', base: 'lw=1 hp=0 rp=0', cap: [[0, 'Tall posture, ribs down'], [.5, 'Short, steady steps']] }, w = gait(WALK, 'walk', 0, 0);
    s.one = !dbl;
    var pose = 'ae=4 ap=90 ak=6';
    if (c.has('rack')) { pose = 'ae=22 ap=10 ak=140'; s.kbSide = -1; }
    else if (c.has('overhead')) { pose = 'ae=176 ap=0 ak=4'; }
    else if (c.has('bottomup')) { pose = 'ae=22 ap=10 ak=140'; }
    if (c.has('suitcase') || (!dbl && !c.has('rack') && !c.has('overhead') && !c.has('bottomup'))) pose = 'ae=4 ap=90 ak=6';
    s.base += ' ' + pose;
    if (!dbl) s.base += ' ae2=4 ap2=90 ak2=6';
    s.keys = w;
    s.props = floorDashes(1.2);
    return s;
  };

  // ------------------------------------------------------------------ pedalling and rowing (the cardio machines)
  T.bike = function (c) {
    var bb = [0, .3], r = .17, hard = c.hard, s = { legs: 'ik', kp: 'f', arms: 'ik', ep: 'do', ease: 'flow', dur: hard ? 1.6 : 2.4, view: 'side', base: 'py=.98 pz=-.2 rp=36 nk=-18 gw=.19 hy=1.05 hz=.46 fa=8 fa2=8 sw=.1', cap: [[0, 'Smooth circles, light grip'], [.5, 'Push and pull around the stroke']] }, i, th, a, b;
    s.keys = [];
    for (i = 0; i < 8; i++) {
      th = i * 45 * RAD; a = [bb[0] + r * Math.sin(th), bb[1] + r * Math.cos(th) + .09]; b = [bb[0] - r * Math.sin(th), bb[1] - r * Math.cos(th) + .09];
      s.keys.push([i / 8, 'fz=' + r3(a[0]) + ' fy=' + r3(a[1]) + ' fz2=' + r3(b[0]) + ' fy2=' + r3(b[1]) + ' ef=' + (i > 0 && i < 4 ? 1 : .6)]);
    }
    s.props = function () {
      return [H.disc([0, .34, -.52], [1, 0, 0], .34, 'prop'), H.disc([0, .34, .6], [1, 0, 0], .34, 'prop'),
        H.line([0, .3, 0], [0, .88, -.22], 'prop', 2), H.line([0, .3, 0], [0, .62, .46], 'prop', 2), H.line([0, .3, 0], [0, .34, -.52], 'prop', 2), H.line([0, .88, -.22], [0, .34, -.52], 'prop', 2),
        H.line([0, .9, -.2], [0, .96, .44], 'prop', 2), H.line([0, .62, .46], [0, 1.0, .5], 'prop', 2), H.line([0, .62, .46], [0, .34, .6], 'prop', 2), H.line([0, 1.0, .5], [0, 1.06, .46], 'prop', 2)];
    };
    return s;
  };
  T.rowing = function (c) {
    var s = { legs: 'ik', kp: 'u', arms: 'ik', ep: 'bo', ease: 'flow', dur: c.hard ? 2.4 : 3.6, view: 'side', base: 'hr=1 sw=.1 fz=.55 fy=.22 fa=25 gw=.18 nk=-6', cap: [[0, 'Catch: shins upright, arms long'], [.16, 'Legs drive first'], [.32, 'Then swing the body back'], [.42, 'Finish: handle to the ribs'], [.66, 'Recover: arms, body, then knees']] };
    function k(t, pz, rp, hz, hy, ef) { return [t, 'py=.34 pz=' + pz + ' rp=' + rp + ' hz=' + hz + ' hy=' + hy + ' ef=' + ef]; }
    s.keys = [k(0, .18, 28, .55, -.34, .6), k(.14, -.06, 24, .55, -.34, 1), k(.3, -.3, -6, .52, -.3, 1), k(.4, -.3, -22, .34, -.2, 1), k(.52, -.3, -22, .34, -.2, .7), k(.64, -.3, -18, .5, -.32, .5), k(.78, -.24, 10, .55, -.34, .5), k(.9, -.02, 26, .55, -.34, .6)];
    s.props = function (rig) { var h = mid(rig), pz = rig.pel[2]; return [H.line([0, .1, -.8], [0, .1, .95], 'rail', 3), H.box(0, .13, pz - .02, .12, .13, .12, 0, 'seat'), H.box(0, .15, .64, .16, .13, .02, 0, 'seat'), H.disc([0, .3, 1.02], [1, 0, 0], .24, 'prop'), H.line([0, .3, 1.02], h, 'cable', 1.2)]; };
    return s;
  };
  T.hiit = function (c) {
    var s;
    if (c.has('bike')) { c.hard = true; s = T.bike(c); }
    else if (c.has('rowing')) { c.hard = true; s = T.rowing(c); }
    else if (c.has('run')) { s = T.run({ has: function (m) { return m === 'tempo'; }, impl: 'none', mods: ['tempo'] }); }
    else if (c.has('walk')) { s = T.walk({ has: function () { return false; }, impl: 'none', mods: [] }); s.dur = 1.6; }
    else s = T.jumpingjack(c);
    s.cap = [[0, 'Hard effort: breathe, stay tall'], [.5, 'Then an easy recovery between rounds']];
    return s;
  };
  T.jumpingjack = function (c) {
    var s = { legs: 'fk', arms: 'fk', ease: 'flow', dur: 1.7, view: 'front', base: 'ap=90 ak=8 hp=90', cap: [[0, 'Feet together, arms down'], [.5, 'Jump wide, arms overhead']] };
    s.keys = [[0, 'py=.93 he=3 ae=8 ef=.7'], [.2, 'py=.97 he=13 ae=80 ef=1'], [.4, 'py=.867 he=22 ae=168 ef=1'], [.56, 'py=.867 he=22 ae=168 ef=.8'], [.76, 'py=.95 he=12 ae=84 ef=1']];
    return s;
  };

  // ------------------------------------------------------------------ plank-based movers: mountain climber, bear crawl
  T.mountain = function (c) {
    var s = { legs: 'ik', kp: 'u', arms: 'ik', ep: 'bo', ease: 'smooth', dur: 2.6, view: 'side', base: 'gw=.21 hy=.06 hz=0 sw=.1 fa=64 fa2=64 ' + line(21.6, -1.31, .15), cap: [[0, 'Shoulders over the hands'], [.5, 'Drive the knees in, hips level']] };
    s.keys = [[0, 'fz=-1.31 fy=.15 fz2=-.5 fy2=.27 ef=1'], [.5, 'fz=-.5 fy=.27 fz2=-1.31 fy2=.15 ef=1']];
    return s;
  };
  T.bear = function (c) {
    var s = { legs: 'fk', arms: 'ik', ep: 'd', ease: 'smooth', dur: 3.2, view: 'side', base: 'rp=88 py=.56 pz=-.35 lw=1 hp=0 hk=94 gw=.2 nk=-10', cap: [[0, 'Knees hover, back flat'], [.5, 'Opposite hand and foot step forward']] };
    s.keys = [[0, 'hz=.4 hy=.12 hz2=.16 hy2=.06 he=0 he2=34 hk2=104 ef=1'], [.5, 'hz=.16 hy=.06 hz2=.4 hy2=.12 he=34 hk=104 he2=0 hk2=94 ef=1']];
    return s;
  };

  // ------------------------------------------------------------------ skills and holds
  T.lsit = function (c) {
    var s = { legs: 'fk', arms: 'ik', ep: 'b', ease: 'smooth', dur: 4, view: 'side', base: 'py=.16 pz=0 rp=-4 lw=1 he=92 hp=0 hk=0 gw=.2 hy=.07 hz=-.04 nk=0', cap: [[0, 'Push the floor away, shoulders down'], [.5, 'Legs straight, toes pointed, hold']] };
    s.keys = [[0, 'py=.15 ef=.8'], [.5, 'py=.19 ef=1']];
    return s;
  };
  T.humanflag = function (c) {
    var s = { legs: 'fk', arms: 'ik', ep: 'o', ease: 'smooth', dur: 4.4, view: 'front', base: 'rr=-90 py=1.5 pz=0 px=-.55 hx=.0 hxo=.3 hz=0', cap: [[0, 'Top arm pushes, bottom arm pulls'], [.5, 'Body in one straight line, hold']] };
    s.armsL = 'ik';
    s.keys = [[0, 'hy=1.25 hy2=2.05 rr=-90 ef=.8'], [.5, 'hy=1.25 hy2=2.05 rr=-88 ef=1']];
    s.props = function () { return [H.line([.3, 0, 0], [.3, 2.2, 0], 'rail', 3)]; };
    return s;
  };
  T.dragonflag = function (c) {
    var zs = -.5, ys = .46, neg = c.has('negative'), s = { legs: 'fk', arms: 'fk', ease: 'smooth', dur: neg ? 7 : 5.5, view: 'side', base: 'aw=1 ap=0 ae=262 ak=12 nk=6 he=3 hk=0', cap: neg ? [[0, 'Start with the body high and straight'], [.5, 'Lower in one rigid line, slowly']] : [[0, 'Body straight, only the shoulders on the bench'], [.5, 'Lower the body without bending, then lift']] };
    s.keys = neg ? [[0, lying(-72, zs, ys) + ' ef=1'], [.75, lying(-12, zs, ys) + ' ef=1'], [.9, lying(-12, zs, ys) + ' ef=.7']] : [[0, lying(-72, zs, ys) + ' ef=.8'], [.45, lying(-12, zs, ys) + ' ef=1'], [.55, lying(-12, zs, ys) + ' ef=1']];
    s.props = function () { var t0 = 0, o = [board([ys - .135, zs - .3], [ys - .135, zs + .5], .2, .03, 'bench'), post(zs - .2, ys - .17), post(zs + .4, ys - .17)]; return o; };
    return s;
  };
  T.wiper = function (c) {
    var s = { legs: 'fk', arms: 'fk', ease: 'flow', dur: 4.6, view: 'front', base: FLOOR + ' lw=1 hk=0 hp=90 hp2=90 aw=1 ap=90 ae=90 ak=4', cap: [[0, 'Arms out, legs straight up'], [.5, 'Swing the legs side to side, shoulders down']] };
    s.keys = [[0, 'he=150 he2=210 ef=1'], [.25, 'he=180 he2=180 ef=.7'], [.5, 'he=210 he2=150 ef=1'], [.75, 'he=180 he2=180 ef=.7']];
    return s;
  };
  T.frogstand = function (c) {
    var s = { legs: 'fk', arms: 'ik', ep: 'b', ease: 'smooth', dur: 4.4, view: 'side', base: 'rp=72 py=.5 pz=-.1 lw=1 he=100 hp=0 hk=150 gw=.2 hy=.07 hz=.4 nk=-22', cap: [[0, 'Knees on the upper arms, lean forward'], [.5, 'Shift forward until the feet float, hold']] };
    s.keys = [[0, 'rp=70 pz=-.1 ef=.8'], [.5, 'rp=76 pz=-.05 ef=1']];
    return s;
  };
  T.planche = function (c) {
    var s = { legs: 'fk', arms: 'ik', ep: 'b', ease: 'smooth', dur: 4.4, view: 'side', base: 'rp=88 py=.6 pz=-.4 lw=1 he=104 hp=0 hk=130 gw=.2 hy=.07 hz=.12 nk=-14', cap: [[0, 'Lean the shoulders past the hands'], [.5, 'Knees tucked, body level, hold']] };
    s.keys = [[0, 'ef=.8'], [.5, 'py=.62 ef=1']];
    return s;
  };
  T.neck = function (c) {
    var s;
    if (c.has('bridge')) {
      s = { legs: 'ik', kp: 'u', arms: 'fk', ease: 'smooth', dur: 5, view: 'side', base: lying(-20, -.5, .35) + ' nk=-35 sw=.2 fz=.52 fy=.07 ae=60 ap=10 ak=130', cap: [[0, 'Weight on the feet and the head'], [.5, 'Rock gently, keep the neck neutral']] };
      s.keys = [[0, 'ef=.8'], [.5, lying(-23, -.5, .36) + ' ef=1']];
      return s;
    }
    s = { legs: 'fk', arms: 'fk', ease: 'smooth', dur: 4, view: 'side', base: 'ae=75 ap=0 ak=125 ae2=6 ak2=6', cap: [[0, 'Hand on the forehead'], [.5, 'Push the head into the hand, no movement']] };
    s.keys = [[0, 'nk=0 ef=.7'], [.5, 'nk=2 ef=1']];
    return s;
  };
  T.halo = function (c) {
    var s = { arms: 'ik', ep: 'd', legs: 'fk', ease: 'flow', dur: 5, view: 'q', noimpl: true, base: 'gw=.05 hy=1.58 hz=0', cap: [[0, 'Bell at the chin, elbows down'], [.5, 'Circle it around the head, ribs still']] };
    s.keys = [];
    for (var i = 0; i < 8; i++) { var a = i * 45 * RAD; s.keys.push([i / 8, 'hxo=' + r3(.2 * Math.sin(a)) + ' hz=' + r3(.05 + .2 * Math.cos(a)) + ' ef=.8']); }
    s.props = function (rig) { var a = rig.arms[0].grip, b = rig.arms[1].grip, m = V.mul(V.add(a, b), .5); return [H.ball(V.add(m, [0, -.07, 0]), .085, 'impl')]; };
    return s;
  };
  T.armbar = function (c) {
    var s = { legs: 'fk', arms: 'fk', ease: 'smooth', dur: 6, view: 'q', base: FLOOR + ' lw=1 hp=0 he=95 hk=0 he2=135 hk2=95 aw=1 ap=0 ae=180 ak=4 ae2=90 ap2=90 ak2=0 nk=0', cap: [[0, 'Bell locked out above the shoulder'], [.5, 'Roll onto the other shoulder, hips lead']] };
    s.keys = [[0, 'st=0 ef=.7'], [.5, 'st=-34 ef=1']];
    s.kbSide = -1;
    return s;
  };

  // ------------------------------------------------------------------ the get-up: lie, roll to the elbow, hand, hips up, sweep the leg, kneel, stand (and back down)
  T.getup = function (c) {
    var s = { legs: 'ik', legsL: 'fk', kp: 'u', arms: 'fk', armsL: 'ik', ep: 'o', ease: 'smooth', dur: 11, view: 'side', base: 'sw=.12 aw=1 lw=1 ap=0 ae=180 ak=0 hp2=0',
      cap: [[0, 'Lie back, weight straight up'], [.06, 'Roll to the elbow'], [.12, 'Up onto the hand'], [.18, 'Lift the hips'], [.22, 'Sweep the leg back, kneel'], [.34, 'Stand up, weight overhead'], [.66, 'Reverse each step to lie back down']] };
    // the weight arm (right) stays straight up in the room; the left hand posts on the floor behind, then the left leg sweeps under; torso angles keep the posting arm within reach
    s.keys = [
      [0,   'py=.12 pz=0 rp=-90 fz=.45 fy=.07 he2=90 hk2=0 hx=.3 hy2=.07 hz2=-.34 ef=.7'],
      [.12, 'py=.14 pz=0 rp=-66 s1=6 fz=.45 fy=.07 he2=90 hk2=0 hx=.2 hy2=.07 hz2=-.4 ef=.9'],
      [.24, 'py=.14 pz=0 rp=-24 fz=.45 fy=.07 he2=90 hk2=0 hx=.2 hy2=.09 hz2=-.28 ef=1'],
      [.36, 'py=.42 pz=.05 rp=-64 fz=.5 fy=.07 he2=66 hk2=0 hx=.2 hy2=.09 hz2=-.43 ef=1'],
      [.39, 'py=.5 pz=.06 rp=-72 fz=.5 fy=.07 he2=82 hk2=45 hx=.2 hy2=.1 hz2=-.44 ef=1'],
      [.43, 'py=.58 pz=.07 rp=-82 fz=.5 fy=.07 he2=75 hk2=95 hx=.2 hy2=.1 hz2=-.46 ef=1'],
      [.5,  'py=.58 pz=.09 rp=-82 fz=.52 fy=.07 he2=30 hk2=95 hx=.2 hy2=.1 hz2=-.46 ef=1'],
      [.58, 'py=.48 pz=.1 rp=-72 fz=.53 fy=.07 he2=-2 hk2=95 hx=.2 hy2=.09 hz2=-.415 ef=1'],
      [.68, 'py=.5 pz=.1 rp=-8 fz=.53 fy=.07 he2=-2 hk2=95 hx=.25 hy2=.55 hz2=.04 ef=1'],
      [.84, 'py=.93 pz=0 rp=0 fz=0 fy=.07 he2=0 hk2=0 hx=.22 hy2=.88 hz2=0 ef=1']
    ];
    s.keys = s.keys.map(function (k) { return [k[0] * .5, k[1]]; });
    var n = s.keys.length, rev = [], i;
    for (i = n - 2; i >= 1; i--) rev.push([1 - s.keys[i][0], s.keys[i][1]]);
    s.keys = s.keys.concat(rev);
    s.keys.sort(function (a, b) { return a[0] - b[0]; });
    if (c.impl === 'kb' && !c.has('bottomup')) s.kbSide = -1;
    s.one = true;
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
