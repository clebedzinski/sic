/* ============================================================================================
   SIC exercise animation: movement templates, part 1: helpers and lower body (v0.8.0)
   One template per kind of movement (the guide's "motion" ids). A template is a function of the exercise (its gear and variations) that returns the key poses of one repetition:
     keys  = [[time 0..1, 'pose'], ...]  (a value stays until a later key changes it; the last key blends back into the first, so a loop needs no closing key)
     base  = poses that hold for the whole movement;  legs / arms = 'ik' to plant the feet / hands on a spot (legsL / armsL = the left side only);  kp / ep = which way the knees / elbows point
     props = furniture (bench, bar ...);  hold = where the bar sits ('hands', 'back', 'front', 'goblet');  dur = seconds per repetition;  view = the side it opens from;  cap = captions
   Pose letters are explained in sic-anim-core.js. Numbers are degrees, metres for py / pz / fy / fz / hy / hz / sw / gw.
   ============================================================================================ */
(function (root) {
  'use strict';
  var A = root.SICANIM, K = A.core, H = K.H, V = K.v, T = A.TPL, RAD = Math.PI / 180;

  // ------------------------------------------------------------------ helpers shared by all the template files
  function r3(x) { return Math.round(x * 1000) / 1000; }
  // pelvis position for a standing leg chain: ankle at z = az (0.07 high), shin leaning forward a degrees from upright, thigh leaning back b degrees (so the knee bends a + b)
  function leg(az, a, b) { return 'py=' + r3(.07 + .43 * Math.cos(a * RAD) + .43 * Math.cos(b * RAD)) + ' pz=' + r3(az + .43 * Math.sin(a * RAD) - .43 * Math.sin(b * RAD)); }
  // a straight body (legs and trunk in one line) phi degrees above the floor, the ankle at (az, ay): pelvis position and tilt for push-ups, planks, inverted rows
  function line(phi, az, ay) { return 'py=' + r3(ay + .86 * Math.sin(phi * RAD)) + ' pz=' + r3(az + .86 * Math.cos(phi * RAD)) + ' rp=' + r3(90 - phi); }
  // where the shoulder is for that straight body
  function shoulderOf(phi, az, ay) { return [az + 1.41 * Math.cos(phi * RAD), ay + 1.41 * Math.sin(phi * RAD)]; }
  // lying on the back, shoulders at (zs, ys), the trunk sloping theta degrees up towards the head: pelvis position and tilt
  function lying(theta, zs, ys) { var t = theta * RAD; return 'py=' + r3(ys - .55 * Math.sin(t)) + ' pz=' + r3(zs + .55 * Math.cos(t)) + ' rp=' + r3(-90 + theta); }
  function board(a, b, w, t, cls) {                                              // a flat board from a to b (in the side plane), w wide (half), t thick (half)
    var cz = (a[1] + b[1]) / 2, cy = (a[0] + b[0]) / 2, L = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) / 2, th = Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD;
    return H.box(0, cy, cz, w, t, L, -th, cls);                                   // a = [y, z], b = [y, z]
  }
  function cableTo(pt, rig) {                                                    // a cable from a pulley point to the hands
    var a = rig.arms[0].grip, b = rig.arms[1].grip, mid = V.mul(V.add(a, b), .5);
    return [H.line(pt, mid, 'cable', 1.2), H.ball(pt, .03, 'impl')];
  }
  function bandTo(pt, rig) { return cableTo(pt, rig); }
  function one(c) { return c.has('one') || c.has('onearm') || c.has('single') || c.has('alt'); }
  var X = { r3: r3, leg: leg, line: line, shoulderOf: shoulderOf, lying: lying, board: board, cableTo: cableTo, one: one };
  A.tplx = X;

  // ------------------------------------------------------------------ the generic one (a small arm movement) for anything without its own
  T.generic = function (c) {
    return { keys: [[0, 'ae=8 ak=8 ef=.5'], [.5, 'ae=35 ak=40 ef=1'], [.62, 'ae=35 ak=40 ef=1']], dur: 5 };
  };

  // ------------------------------------------------------------------ squats (sit back and down, drive up)
  T.squat = function (c) {
    var front = c.has('front'), goblet = c.has('goblet'), bb = c.impl === 'bb' || c.impl === 'smith', s;
    s = { legs: 'ik', kp: 'fo', base: 'sw=.16 fy=.07 fz=0 ' + (c.has('wide') || c.has('sumo') ? 'sw=.28 ' : ''), dur: 5.5, cap: [[0, 'Sit down and back'], [.54, 'Drive up']] };
    if (bb && !front) { s.hold = 'back'; s.base += ' ap=-8 ae=-35 ak=130'; }
    else if (bb && front) { s.hold = 'front'; s.base += ' ap=10 ae=85 ak=150'; }
    else if (goblet || c.impl === 'kb' || c.impl === 'db') { s.hold = 'goblet'; s.base += ' ap=5 ae=45 ak=140'; }
    else s.base += ' ap=0 ae=88 ak=4';
    s.keys = [[0, leg(0, 0, 0) + ' rp=3 nk=-2 ef=.5'], [.42, leg(0, 28, 90) + ' rp=38 nk=-20 ef=1'], [.54, leg(0, 28, 90) + ' rp=38 nk=-20 ef=1']];
    if (c.has('box')) s.props = function () { return [H.box(0, .2, -.3, .22, .02, .2, 0, 'box')]; };
    if (c.impl === 'smith') s.props = function (rig) { var b = rig.neck; return [H.line([-.65, 0, b[2] - .05], [-.65, 2.2, b[2] - .05], 'rail', 2), H.line([.65, 0, b[2] - .05], [.65, 2.2, b[2] - .05], 'rail', 2)]; };
    return s;
  };

  // ------------------------------------------------------------------ leg press and hack squat (reclined on a seat, the platform slides away)
  T.legpress = function (c) {
    var hack = c.has('hack') || c.has('reversehack'), th = 38, d = [Math.cos(th * RAD), Math.sin(th * RAD)], hip = [.42, -.62];
    function at(L) { return 'fz=' + r3(hip[1] + L * d[0]) + ' fy=' + r3(hip[0] + L * d[1]); }
    var s = { legs: 'ik', kp: 'fo', base: 'rp=-42 py=.42 pz=-.62 sw=.17 ap=0 ae=40 ak=90 fa=' + (90 - th), dur: 5.5, cap: [[0, 'Lower the platform'], [.5, 'Press away']] };
    s.keys = [[0, at(.86) + ' ef=.5'], [.42, at(.52) + ' ef=1'], [.54, at(.52)]];
    s.props = function (rig, P) {
      var f = [P.fy, P.fz];
      return [board([.05, -.9], [.72, -.35], .2, .03, 'seat'), board([.05, -.35], [.05, -.05], .2, .03, 'seat'),
        board([f[0] - .26 * d[0], f[1] + .26 * d[1]], [f[0] + .26 * d[0], f[1] - .26 * d[1]], .22, .025, 'seat'),
        H.line([.0, -.5, .0 + 0], [.0, -.5, 0], 'prop', 1)];
    };
    return s;
  };

  // ------------------------------------------------------------------ lunges and split squats (one leg forward, one back)
  T.lunge = function (c) {
    var bulg = c.has('bulgarian'), s, rear = bulg ? [.5, -.62] : [.15, -.6];
    s = { legs: 'ik', kp: 'fo', base: 'sw=.1 fz=.3 fy=.07 fz2=' + rear[1] + ' fy2=' + rear[0] + ' fa2=' + (bulg ? 0 : 60) + ' ap=0 ae=6 ak=6 aw=1', dur: 5.5, cap: [[0, 'Lower straight down'], [.54, 'Push back up']] };
    if (c.impl === 'bb') { s.hold = 'back'; s.base = s.base.replace(' aw=1', '') + ' ap=-8 ae=-35 ak=130'; }
    s.keys = [[0, 'py=.8 pz=-.15 rp=5 ef=.5'], [.42, 'py=.5 pz=-.115 rp=7 ef=1'], [.54, 'py=.5 pz=-.115 rp=7']];
    if (bulg) s.props = function () { return [H.box(0, .24, -.68, .25, .02, .2, 0, 'bench')]; };
    return s;
  };

  // ------------------------------------------------------------------ step-ups
  T.stepup = function (c) {
    var h = c.has('high') ? .55 : .4, s;
    s = { legs: 'ik', kp: 'fo', base: 'sw=.1 fz=.28 fy=' + r3(.07 + h) + ' ap=0 ae=6 ak=6 aw=1', dur: 5.5, cap: [[0, 'Drive through the top foot'], [.5, 'Lower under control']] };
    s.keys = [[0, 'py=.9 pz=.1 rp=14 fz2=-.02 fy2=.07 fa2=0 ef=.5'], [.45, 'py=' + r3(.93 + h) + ' pz=.28 rp=2 fz2=.28 fy2=' + r3(.07 + h) + ' ef=1'], [.58, 'py=' + r3(.93 + h) + ' pz=.28 rp=2 fz2=.28 fy2=' + r3(.07 + h)]];
    s.props = function () { return [H.box(0, h / 2, .3, .25, h / 2, .2, 0, 'box')]; };
    return s;
  };

  // ------------------------------------------------------------------ single-leg squats (pistol, skater): one leg does the work, the other reaches out front
  T.sleg = function (c) {
    var s = { legs: 'ik', kp: 'fo', base: 'sw=.0 fy=.07 fz=0 ap=0 ae=88 ak=4 aw=1', dur: 6, cap: [[0, 'Sit back on one leg'], [.54, 'Stand up']] };
    s.keys = [[0, leg(0, 0, 0) + ' rp=3 fz2=.38 fy2=.5 fa2=0 ef=.5'], [.45, leg(0, 36, 108) + ' rp=42 fz2=.78 fy2=.3 ef=1'], [.56, leg(0, 36, 108) + ' rp=42 fz2=.78 fy2=.3']];
    return s;
  };

  // ------------------------------------------------------------------ the hip hinge: romanian deadlift, good morning (hips back, back flat, hips forward)
  T.hinge = function (c) {
    var s = { legs: 'ik', kp: 'fo', base: 'sw=.12 fy=.07 fz=0 aw=1 ap=0 ae=-8 ak=5', dur: 5.5, cap: [[0, 'Hips back, back flat'], [.5, 'Squeeze the hips forward']] };
    if (c.has('sleg')) { s.base = 'sw=0 fy=.07 fz=0 aw=1 ap=0 ae=-8 ak=5'; }
    s.keys = [[0, leg(0, 1, 2) + ' rp=3 nk=0 ef=.5'], [.46, leg(0, 2, 30) + ' rp=64 nk=-45 ef=1'], [.58, leg(0, 2, 30) + ' rp=64 nk=-45']];
    if (c.has('sleg')) s.keys = [[0, leg(0, 1, 2) + ' rp=3 fz2=0 fy2=.07 ef=.5'], [.46, leg(0, 1, 18) + ' rp=70 nk=-50 fz2=-.55 fy2=.6 fa2=0 ef=1'], [.58, leg(0, 1, 18) + ' rp=70 nk=-50 fz2=-.55 fy2=.6']];
    if (c.impl === 'bb' && c.has('goodmorning')) { s.hold = 'back'; s.base = 'sw=.12 fy=.07 fz=0 ap=-8 ae=-35 ak=130'; }
    return s;
  };

  // ------------------------------------------------------------------ deadlift from the floor
  T.deadlift = function (c) {
    var rack = c.has('rack'), sumo = c.has('sumo'), st, top;
    var s = { legs: 'ik', kp: 'fo', arms: 'ik', ep: 'bo', base: (sumo ? 'sw=.3 fy=.07 fz=0 gw=.12' : 'sw=.13 fy=.07 fz=0 gw=.21') + ' hr=1', dur: 5.5, cap: [[0, rack ? 'Pull from the pins' : 'Push the floor away'], [.5, 'Lower along the legs']] };
    st = rack ? leg(0, 12, 50) + ' rp=60 nk=-30 hy=-.5 hz=-.1' : leg(0, 28, 84) + ' rp=55 nk=-35 hy=-.549 hz=-.11';   // the hands hang from the shoulders (hr=1), so they always reach the bar
    top = (sumo ? 'py=.905 pz=0' : leg(0, 2, 2)) + ' rp=2 nk=0 hy=-.545 hz=.1';
    s.keys = [[0, st + ' ef=1'], [.46, top + ' ef=1'], [.58, top + ' ef=.5']];
    return s;
  };

  // ------------------------------------------------------------------ hip thrust and bridge (shoulders on a bench or the floor, hips rise)
  function thrust(c, floor) {
    var bench = !floor, ys = bench ? .43 : .12, zs = -.45, bot = bench ? 22 : 0, top = bench ? -4 : -32, fu = floor && c.has('feetup'), fy = fu ? .47 : .07, one1 = floor && (c.has('one') || c.has('sleg')), s;
    function pose(theta) { return lying(theta, zs, ys) + ' fz=.5 fy=' + fy; }
    s = { legs: 'ik', kp: 'u', base: 'sw=.15 ap=0 ae=' + (bench ? 60 : 90) + ' ak=' + (bench ? 10 : 0) + ' aw=1 s1=0 s2=0 nk=0', dur: 5.2, cap: [[0, 'Lower the hips'], [.46, 'Drive the hips up']] };
    if (bench && (c.impl === 'bb' || c.impl === 'db' || c.impl === 'kb' || c.impl === 'plate')) s.hold = 'hips';
    if (one1) { s.legsL = 'fk'; s.base += ' lw=1 he2=135 hk2=0 hp2=0'; }                       // the free leg points up and forward
    s.keys = [[0, pose(bot) + ' ef=.5'], [.42, pose(top) + ' ef=1'], [.56, pose(top)]];
    s.props = function () { var out = []; if (bench) out.push(H.box(0, .21, -.62, .22, .21, .17, 0, 'bench')); if (fu) out.push(H.box(0, .2, .5, .2, .2, .17, 0, 'box')); return out; };
    return s;
  }
  T.hipthrust = function (c) { return thrust(c, false); };
  T.bridge = function (c) {
    if (c.has('squeeze')) {                                                       // standing glute squeeze
      return { legs: 'fk', arms: 'fk', dur: 4, view: 'side', base: 'py=.93 pz=0 aw=1 lw=1 ap=0 ae=8 ak=4 hk=0 hk2=0', keys: [[0, 'he=0 he2=0 rp=1 ef=.4'], [.35, 'he=-7 he2=-7 rp=-2 ef=1'], [.6, 'he=-7 he2=-7 rp=-2 ef=1']], cap: [[0, 'Stand tall'], [.4, 'Squeeze the glutes, hips tucked slightly']] };
    }
    var s = thrust(c, true);
    s.hold = null;
    return s;
  };

  // ------------------------------------------------------------------ hip extension on all fours or standing (donkey kick, kickback): one leg swings back and up
  T.glutekick = function (c) {
    var cableLike = c.impl === 'cable' || c.impl === 'mch' || c.impl === 'band' || c.impl === 'ankle' && !c.has('donkey'), s;
    if (c.has('donkey')) {
      s = { legs: 'ik', legsL: 'fk', arms: 'ik', ep: 'b', kp: 'd', base: 'rp=88 py=.5 pz=-.42 sw=.1 fz=-.86 fy=.07 fa=0 gw=.2 hy=.04 hz=0 ap=90', dur: 4.5, cap: [[0, 'Knee under the hip'], [.45, 'Kick up and back']] };
      s.base += ' aw=1';
      s.keys = [[0, 'lw=1 he2=95 hk2=100 hp2=0 ef=.5'], [.42, 'lw=1 he2=-5 hk2=100 hp2=0 ef=1'], [.54, 'lw=1 he2=-5 hk2=100 hp2=0']];
      // knee on the floor: the supporting leg's foot at the back, the knee at the hip
      s.base = 'rp=86 py=.5 pz=-.38 sw=.1 fz=-.9 fy=.09 fa=170 gw=.2 hy=.04 hz=.0 aw=1 lw=1 hp2=0 hk2=100';
      s.keys = [[0, 'he2=2 ef=.5'], [.42, 'he2=-80 ef=1'], [.54, 'he2=-80']];
      s.props = function () { return []; };
      return s;
    }
    s = { legs: 'ik', legsL: 'fk', kp: 'f', base: 'rp=25 sw=.1 fy=.07 fz=0 ap=0 ae=60 ak=40 aw=1 lw=1 hp2=0 ' + leg(0, 0, 0), dur: 4.5, cap: [[0, 'Leg down'], [.45, 'Kick straight back']] };
    s.keys = [[0, 'he2=5 ef=.5'], [.42, 'he2=-38 ef=1'], [.54, 'he2=-38']];
    if (c.impl === 'cable') s.props = function (rig) { return [H.line([0, .2, .55], rig.legs[1].ankle, 'cable', 1.2)]; };
    return s;
  };

  // ------------------------------------------------------------------ hip abduction and adduction (leg out to the side and back)
  T.hipabd = function (c) {
    var side = c.has('sidelying') || c.has('clam') || c.has('hike'), s;
    if (c.has('clam')) {
      s = { legs: 'fk', arms: 'fk', base: 'rr=90 py=.17 pz=0 rp=0 he=45 hk=90 hp=0 he2=45 hk2=90 hp2=0 ae=15 ap=-10 ak=40 ae2=170 ap2=0 ak2=10 nk=0', dur: 4, view: 'front', cap: [[0, 'Knees bent, heels together'], [.45, 'Open the top knee, hips stay stacked']], keys: [[0, 'hp=0 ef=.5'], [.4, 'hp=50 ef=1'], [.55, 'hp=50']] };
      return s;
    }
    s = { legs: 'ik', legsL: 'fk', kp: 'f', base: 'sw=.1 fy=.07 fz=0 ap=90 ae=10 ak=6 hp2=90 lw=1 ' + leg(0, 0, 0), dur: 4.5, view: 'front', cap: [[0, 'Leg down'], [.45, 'Lift out to the side']] };
    s.keys = [[0, 'he2=3 ef=.5'], [.42, 'he2=42 ef=1'], [.54, 'he2=42']];
    if (c.has('machine') || c.impl === 'mch') s.keys = [[0, 'he2=14 ef=.5'], [.42, 'he2=42 ef=1'], [.54, 'he2=42']];
    return s;
  };
  T.adduct = function (c) {
    var s = { legs: 'ik', legsL: 'fk', kp: 'f', base: 'sw=.1 fy=.07 fz=0 ap=90 ae=10 ak=6 hp2=90 lw=1 ' + leg(0, 0, 0), dur: 4.5, view: 'front', cap: [[0, 'Leg out to the side'], [.45, 'Squeeze across the midline']] };
    s.keys = [[0, 'he2=40 ef=.5'], [.42, 'he2=-6 ef=1'], [.54, 'he2=-6']];
    return s;
  };

  // ------------------------------------------------------------------ hamstring curls: lying face down, heels come to the buttocks
  T.legcurl = function (c) {
    var stand = c.has('standing'), s;
    if (stand) {
      s = { legs: 'ik', legsL: 'fk', kp: 'f', base: 'rp=10 sw=.1 fy=.07 fz=0 ap=0 ae=40 ak=40 aw=1 lw=1 hp2=0 ' + leg(0, 0, 0), dur: 4.5, cap: [[0, 'Leg straight'], [.45, 'Heel to the buttocks']] };
      s.keys = [[0, 'he2=2 hk2=4 ef=.5'], [.42, 'he2=2 hk2=105 ef=1'], [.54, 'he2=2 hk2=105']];
      return s;
    }
    s = { legs: 'fk', base: 'rp=90 py=.3 pz=0 he=2 hp=90 aw=1 ap=0 ae=170 ak=4 nk=-30', dur: 4.5, cap: [[0, 'Legs straight'], [.45, 'Curl the heels up']] };
    s.keys = [[0, 'hk=4 ef=.5'], [.42, 'hk=105 ef=1'], [.54, 'hk=105']];
    s.props = function () { return [H.box(0, .17, .0, .2, .04, .6, 0, 'bench')]; };
    return s;
  };
  T.slidecurl = function (c) {
    var s = { legs: 'ik', kp: 'u', base: 'sw=.1 fy=.07 ap=0 ae=90 ak=0 aw=1 s1=0 s2=0 nk=0', dur: 5, cap: [[0, 'Hips up, legs long'], [.5, 'Slide the heels in']] };
    var ys = .12;
    s.keys = [[0, lying(-30, -.7, ys) + ' fz=.56 fy=.07 ef=.5'], [.5, lying(-30, -.7, ys) + ' fz=.1 fy=.07 ef=1']];
    return s;
  };
  T.nordic = function (c) {
    var zk = -.45, s;
    function pose(phi, ef) { var a = phi * RAD; return 'py=' + r3(.07 + .43 * Math.cos(a)) + ' pz=' + r3(zk + .43 * Math.sin(a)) + ' rp=' + phi + ' he=' + (-phi) + ' hk=' + (90 - phi) + ' ef=' + ef; }   // the body is one straight line pivoting about the knees, the shins stay on the pad
    s = { legs: 'fk', arms: 'fk', dur: 6.5, view: 'side', base: 'lw=1 hp=0 aw=1 ap=0 ae=100 ak=6', cap: [[0, 'Upright on your knees'], [.5, 'Fall forward slowly']] };
    s.keys = [[0, pose(3, 1)], [.14, pose(20, 1)], [.28, pose(40, 1)], [.42, pose(60, 1)], [.52, pose(75, 1)], [.58, pose(82, 1)], [.7, pose(82, .6)], [.8, pose(62, .6)], [.9, pose(30, .6)]];
    s.props = function () { return [H.box(0, .02, zk - .2, .22, .02, .42, 0, 'seat'), H.line([0, .04, zk - .62], [0, .26, zk - .62], 'prop', 5)]; };
    return s;
  };

  // ------------------------------------------------------------------ leg extension (seated), wall sit, calf raise, ankle work
  T.legext = function (c) {
    var s = { legs: 'ik', legsL: 'fk', kp: 'f', base: 'rp=-6 py=.47 pz=-.24 sw=.12 fy=.07 fz=.2 ap=0 ae=20 ak=60 aw=1 lw=1 he=88 hp=90 hk=95 hk2=95 he2=88 hp2=90', dur: 4.8, cap: [[0, 'Knees bent'], [.45, 'Straighten the legs']] };
    s.legs = 'fk'; s.legsL = null;
    s.base = 'rp=-6 py=.47 pz=-.24 ap=0 ae=20 ak=60 aw=1 lw=1 he=88 hp=90 he2=88 hp2=90';
    s.keys = [[0, 'hk=92 hk2=92 ef=.5'], [.42, 'hk=4 hk2=4 ef=1'], [.54, 'hk=4 hk2=4']];
    s.props = function () { return [board([.43, -.5], [.43, .02], .2, .03, 'seat'), board([.43, -.5], [.95, -.55], .2, .03, 'seat')]; };
    return s;
  };
  T.wallsit = function (c) {
    var s = { legs: 'ik', kp: 'f', base: 'sw=.13 fy=.07 fz=.3 aw=1 ap=0 ae=20 ak=90 rp=0 s1=0 ' + 'py=.5 pz=-.13', dur: 4.2 };
    s.keys = [[0, 'ef=.8'], [.5, 'ef=1']];
    s.props = function () { return [board([0, -.3], [1.6, -.3], .4, .02, 'seat')]; };
    return s;
  };
  T.calf = function (c) {
    var seated = c.has('seated'), s;
    if (seated) {
      s = { legs: 'ik', kp: 'f', base: 'rp=-4 py=.52 pz=-.25 sw=.12 fz=.2 ap=0 ae=30 ak=70 aw=1', dur: 4, cap: [[0, 'Heels down'], [.5, 'Rise onto the toes']] };
      s.keys = [[0, 'fy=.07 fa=0 ef=.5'], [.4, 'fy=.15 fa=55 ef=1'], [.55, 'fy=.15 fa=55']];
      return s;
    }
    s = { legs: 'ik', kp: 'f', base: 'sw=.1 fz=0 ap=90 ae=8 ak=8 ' + leg(0, 0, 0), dur: 4, cap: [[0, 'Heels down'], [.5, 'Rise onto the toes']] };
    s.keys = [[0, 'fy=.07 fa=0 py=.93 ef=.5'], [.4, 'fy=.19 fa=60 py=1.05 ef=1'], [.55, 'fy=.19 fa=60 py=1.05']];
    return s;
  };
  T.ankle = function (c) {
    var s = { legs: 'fk', base: 'rp=-6 py=.47 pz=-.24 lw=1 he=88 hp=90 hk=20 ap=0 ae=20 ak=60 aw=1 fr=0 fr2=0', dur: 4, cap: [[0, 'Toes pointed'], [.5, 'Pull the toes up']] };
    s.keys = [[0, 'fr=40 fr2=40 ef=.5'], [.5, 'fr=-20 fr2=-20 ef=1']];
    return s;
  };

  // ------------------------------------------------------------------ jumps (crouch, leap, land)
  T.jump = function (c) {
    var s = { legs: 'ik', kp: 'fo', base: 'sw=.14 ap=0 ae=0 ak=10 aw=1', dur: 3.6, ease: 'flow' };
    s.keys = [[0, leg(0, 0, 0) + ' fz=0 fy=.07 fa=0 ae=0 ef=.5'], [.2, leg(0, 24, 80) + ' fz=0 fy=.07 rp=30 ae=-40 ef=1'], [.38, 'py=1.12 pz=0.04 rp=0 fy=.22 fz=0 fa=50 ae=150 ef=1'], [.55, 'py=1.0 pz=0 rp=0 fy=.35 fz=0 fa=30 ae=60 ef=.7'], [.72, leg(0, 22, 74) + ' fy=.07 fa=0 rp=28 ae=20 ef=1'], [.88, leg(0, 3, 6) + ' rp=4 fy=.07 fa=0 ae=4 ef=.5']];
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
