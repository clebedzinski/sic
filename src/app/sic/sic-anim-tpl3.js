/* ============================================================================================
   SIC exercise animation: movement templates, part 3: back, core and floor work (v0.8.0)
   Rear-delt raises, planks, crunches, sit-ups, V-ups, leg raises, back extensions, twists, side bends, anti-rotation, crawls and roll-outs.
   ============================================================================================ */
(function (root) {
  'use strict';
  var A = root.SICANIM, K = A.core, H = K.H, V = K.v, T = A.TPL, X = A.tplx, RAD = Math.PI / 180;
  var r3 = X.r3, leg = X.leg, line = X.line, lying = X.lying, board = X.board, cableTo = X.cableTo;
  function pelFor(zs, ys, rp) { var a = rp * RAD; return 'py=' + r3(ys - .51 * Math.cos(a)) + ' pz=' + r3(zs - .51 * Math.sin(a)) + ' rp=' + r3(rp); }
  function shoulderAt(py, pz, rp) { var a = rp * RAD; return [pz + .51 * Math.sin(a), py + .51 * Math.cos(a)]; }
  function seat(y, z0, z1, w) { return H.box(0, y / 2, (z0 + z1) / 2, w || .22, y / 2, (z1 - z0) / 2, 0, 'seat'); }
  function post(z, y, x) { return H.line([x || 0, 0, z], [x || 0, y, z], 'prop', 2); }
  function mid(rig) { return V.mul(V.add(rig.arms[0].grip, rig.arms[1].grip), .5); }
  var SEATED = 'he=88 hp=0 hk=90 lw=1';
  var FLOOR = 'py=.12 pz=0 rp=-90';                                                  // lying on the back on the floor, head to the left
  function cables(pts, rig) { return pts.map(function (p, i) { return H.line(p, rig.arms[i].grip, 'cable', 1.2); }); }

  // ------------------------------------------------------------------ rear-delt raises, pull-aparts, prone Y raise, reverse snow angel
  T.rearfly = function (c) {
    var s, one = c.has('one');
    if (c.impl === 'mch') {                                                         // reverse pec deck, chest on the pad
      s = { arms: 'fk', legs: 'fk', dur: 5, view: 'q', base: 'py=.5 pz=-.12 rp=8 ae=90 ak=14 ' + SEATED, cap: [[0, 'Arms together in front'], [.5, 'Open the arms out and back']] };
      s.keys = [[0, 'ap=18 ef=.5'], [.42, 'ap=100 ef=1'], [.54, 'ap=100 ef=1']];
      if (one) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ap2=18']; });
      s.props = function () { return [seat(.4, -.4, .1), H.box(0, .98, .22, .22, .3, .03, 0, 'seat')]; };
      return s;
    }
    if (c.has('pullapart')) {                                                       // band held in front at shoulder height, pulled apart
      s = { arms: 'fk', legs: 'fk', dur: 4.6, view: 'back', base: 'ae=90 ak=6', cap: [[0, 'Arms straight, band held in front'], [.5, 'Pull the band apart to your chest']] };
      s.keys = [[0, 'ap=6 ef=.5'], [.42, 'ap=92 ef=1'], [.54, 'ap=92 ef=1']];
      s.props = function (rig) { return [H.line(rig.arms[0].grip, rig.arms[1].grip, 'cable', 1.6)]; };
      return s;
    }
    if (c.has('prone')) {                                                           // lying face down, arms overhead in a Y, lift them off the floor
      s = { arms: 'fk', legs: 'fk', dur: 4.6, view: 'q', base: 'rp=90 py=.12 pz=-.55 lw=1 he=-90 hp=0 hk=0 aw=1 ap=36 ak=6 nk=-12', cap: [[0, 'Arms long on the floor'], [.5, 'Lift the arms, thumbs up']] };
      s.keys = [[0, 'ae=82 ef=.5'], [.42, 'ae=104 ef=1'], [.56, 'ae=104 ef=1']];
      return s;
    }
    if (c.has('snowangel')) {                                                       // lying face down, arms sweep from the hips to overhead just off the floor
      s = { arms: 'fk', legs: 'fk', ease: 'flow', dur: 6, view: 'q', base: 'rp=90 py=.12 pz=-.55 lw=1 he=-90 hp=0 hk=0 aw=1 ae=92 ak=6 nk=-12', cap: [[0, 'Arms by your hips'], [.5, 'Sweep up and overhead']] };
      s.keys = [[0, 'ap=165 ef=1'], [.25, 'ap=110 ef=1'], [.5, 'ap=30 ef=1'], [.75, 'ap=110 ef=1']];
      return s;
    }
    var sup = c.has('supported'), rp = sup ? 48 : 62, lg = leg(0, 8, 28), cab = c.impl === 'cable', row = c.has('row');
    s = { arms: 'fk', legs: 'ik', kp: 'fo', dur: 5, view: 'q', base: 'sw=.12 fz=0 fy=.07 ' + lg + ' rp=' + rp + ' nk=-28 aw=1 ap=90 ak=14', cap: [[0, 'Arms hang under the shoulders'], [.5, 'Raise out wide, squeeze the shoulder blades']] };
    s.keys = [[0, 'ae=6 ef=.5'], [.42, 'ae=86 ef=1'], [.54, 'ae=86 ef=1']];
    if (row) { s.keys = [[0, 'ae=6 ak=12 ar=0 ef=.5'], [.42, 'ae=80 ak=90 ar=90 ef=1'], [.54, 'ae=80 ak=90 ar=90 ef=1']]; s.cap = [[0, 'Arms long, back flat'], [.5, 'Row the elbows out wide']]; }
    if (one) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' ae2=6']; });
    if (cab) s.props = function (rig) { return cables([[-.7, .15, 0], [.7, .15, 0]], rig); };
    if (sup) s.props = function () { var z = shoulderAt(parseFloat(lg.match(/py=([\d.-]+)/)[1]), parseFloat(lg.match(/pz=([\d.-]+)/)[1]), rp)[0]; return [board([.2, z - .35], [1.2, z + .45], .2, .03, 'bench'), post(z - .3, .2), post(z + .4, 1.1)]; };
    return s;
  };

  // ------------------------------------------------------------------ planks: forearm, side, with a lifted limb, sliding saw, long lever, vacuum
  T.plank = function (c) {
    var az = -1.396, ay = .15, ph = 8.15, s, feetup = c.has('feetup') || c.has('twopoint');
    if (c.has('side')) {                                                            // side plank on the right forearm, seen from the front
      s = { legs: 'fk', arms: 'fk', dur: 4.8, view: 'front', base: 'rr=-76 py=.45 pz=0 he=9 he2=-9 hp=90 aw=1 ap=0 ae=0 ak=90 ae2=178 ap2=90 ak2=4', cap: [[0, 'Stack the hips, body in one line'], [.5, 'Hold, ribs down, breathe']] };
      s.keys = [[0, 'ef=.8'], [.5, 'rr=-74 py=.48 ef=1']];
      if (c.has('abduct')) { s.keys = [[0, 'he2=-9 ef=.8'], [.42, 'he2=46 ef=1'], [.56, 'he2=46 ef=1']]; s.cap = [[0, 'Hold the side plank'], [.5, 'Lift the top leg, lower slowly']]; }
      return s;
    }
    if (c.has('vacuum')) {                                                          // standing, belly drawn in
      s = { legs: 'fk', arms: 'fk', dur: 5, view: 'side', base: 'ae=35 ap=45 ak=110 rp=8 lw=1', cap: [[0, 'Breathe out fully'], [.5, 'Draw the belly in and hold']] };
      s.keys = [[0, 'ef=.3'], [.4, 'ef=1'], [.7, 'ef=1']];
      return s;
    }
    if (feetup) { ay = .5; ph = Math.asin((.35 - ay) / 1.41) / RAD; az = -1.41 * Math.cos(ph * RAD); }
    s = { legs: 'ik', kp: 'u', arms: 'ik', ep: 'bd', dur: 4.5, view: 'side', base: 'gw=.19 hy=.05 hz=.26 sw=.1 fz=' + r3(az) + ' fy=' + ay + ' fa=64', cap: [[0, 'Ribs down, glutes tight'], [.5, 'Hold and breathe']] };
    s.keys = [[0, line(ph, az, ay) + ' ef=.8'], [.5, line(ph + .8, az, ay) + ' ef=1']];
    if (c.has('longlever')) s.base = s.base.replace('hz=.26', 'hz=.45');
    if (c.has('onearm')) { s.keys = [[0, line(ph, az, ay) + ' ef=.8'], [.42, line(ph, az, ay) + ' hz2=.5 hy2=.28 ef=1'], [.56, line(ph, az, ay) + ' hz2=.5 hy2=.28 ef=1']]; s.cap = [[0, 'Plank, hips square'], [.5, 'Reach one arm forward']]; }
    if (c.has('oneleg')) { s.keys = [[0, line(ph, az, ay) + ' ef=.8'], [.42, line(ph, az, ay) + ' fz2=' + r3(az + .15) + ' fy2=.3 ef=1'], [.56, line(ph, az, ay) + ' fz2=' + r3(az + .15) + ' fy2=.3 ef=1']]; s.cap = [[0, 'Plank, hips square'], [.5, 'Lift one leg, no hip rotation']]; }
    if (c.has('saw')) { s.keys = [[0, line(ph, az, ay) + ' fz=' + r3(az) + ' ef=.8'], [.5, line(ph - 2.2, az - .16, ay) + ' fz=' + r3(az - .16) + ' ef=1']]; s.cap = [[0, 'Plank on the sliders'], [.5, 'Rock the body back and forth']]; s.ease = 'smooth'; }
    if (feetup) s.props = function () { return [H.box(0, .24, az - .05, .2, .24, .15, 0, 'box')]; };
    return s;
  };

  // ------------------------------------------------------------------ crunches
  T.crunch = function (c) {
    var s, curl = 's1=14 s2=32 nk=14';
    if (c.impl === 'cable' && !c.has('oblique')) {                                  // kneeling cable crunch
      s = { legs: 'fk', arms: 'fk', dur: 5, view: 'side', base: 'py=.47 pz=0 lw=1 he=0 hp=0 hk=92 ae=125 ap=15 ak=135 aw=0 nk=0', cap: [[0, 'Kneel tall, rope by the ears'], [.5, 'Curl the ribs toward the hips']] };
      s.keys = [[0, 's1=0 s2=0 ef=.5'], [.42, 's1=30 s2=48 nk=12 ef=1'], [.56, 's1=30 s2=48 nk=12 ef=1']];
      s.props = function (rig) { return [H.line([0, 1.85, .3], mid(rig), 'cable', 1.2)]; };
      return s;
    }
    if (c.impl === 'mch') {                                                         // seated crunch machine
      s = { legs: 'fk', arms: 'fk', dur: 5, view: 'side', base: 'py=.5 pz=-.15 ' + SEATED + ' ae=62 ap=12 ak=125 rp=-4', cap: [[0, 'Sit tall, hold the handles'], [.5, 'Curl forward, ribs to hips']] };
      s.keys = [[0, 's1=0 s2=0 ef=.5'], [.42, 's1=24 s2=34 nk=10 ef=1'], [.56, 's1=24 s2=34 nk=10 ef=1']];
      if (c.has('oblique')) s.keys = s.keys.map(function (k, i) { return [k[0], k[1] + (i ? ' st=24' : '')]; });
      s.props = function () { return [seat(.4, -.4, .1), H.box(0, .85, -.34, .15, .4, .03, 0, 'seat')]; };
      return s;
    }
    if (c.has('oblique') && (c.has('standing') || c.has('rope'))) {                 // standing, bending sideways against a cable
      s = { legs: 'fk', arms: 'fk', dur: 5, view: 'front', base: 'ae=150 ap=40 ak=135 ae2=5 ap2=90 ak2=5', cap: [[0, 'Stand tall'], [.5, 'Crunch sideways, ribs to hip']] };
      s.keys = [[0, 'sl=0 ef=.5'], [.42, 'sl=-26 ef=1'], [.56, 'sl=-26 ef=1']];
      s.props = function (rig) { return [H.line([-.25, 2.1, 0], rig.arms[0].grip, 'cable', 1.2)]; };
      return s;
    }
    s = { legs: 'ik', kp: 'u', arms: 'fk', dur: 4.6, view: 'side', base: FLOOR + ' sw=.14 fy=.07 fz=.45 ae=70 ap=15 ak=125', cap: [[0, 'Lie back, low back down'], [.5, 'Curl the ribs toward the hips']] };
    s.keys = [[0, 's1=0 s2=0 nk=0 ef=.5'], [.4, curl + ' ef=1'], [.54, curl + ' ef=1']];
    if (c.has('bicycle')) {
      s = { legs: 'fk', arms: 'fk', ease: 'flow', dur: 4, view: 'q', base: FLOOR + ' lw=1 hp=0 ae=150 ap=40 ak=140 s1=10 s2=24 nk=10', cap: [[0, 'Elbow to the opposite knee'], [.5, 'Switch sides, no pulling on the neck']] };
      s.keys = [[0, 'he=150 hk=105 he2=100 hk2=6 st=-26 ef=1'], [.25, 'he=125 hk=60 he2=125 hk2=60 st=0 ef=.8'], [.5, 'he=100 hk=6 he2=150 hk2=105 st=26 ef=1'], [.75, 'he=125 hk=60 he2=125 hk2=60 st=0 ef=.8']];
      return s;
    }
    if (c.has('oblique')) {
      s.keys = [[0, 's1=0 s2=0 nk=0 st=0 ef=.5'], [.25, curl + ' st=30 ef=1'], [.5, 's1=0 s2=0 nk=0 st=0 ef=.5'], [.75, curl + ' st=-30 ef=1']];
      s.cap = [[0, 'Lie back, knees bent'], [.5, 'Curl up and turn one shoulder to the knee']];
    }
    if (c.has('incline')) {
      var zs = -.5, ys = .34;
      s.base = lying(-22, zs, ys) + ' sw=.14 fy=.07 fz=.8 ae=70 ap=15 ak=125'; s.legs = 'fk'; s.base = lying(-22, zs, ys) + ' ae=70 ap=15 ak=125 he=3 hk=70';
      s.props = function () { var d = 22 * RAD; return [board([ys - .135 - .0 + .2, zs - .3], [ys + .55 * Math.sin(d) - .135 + .0, zs + 1.0], .2, .03, 'bench')]; };
    }
    if (c.impl === 'ball') {
      s.base = s.base.replace('py=.12', 'py=.5').replace('fz=.45', 'fz=.5');
      s.props = function () { return [H.ball([0, .25, -.2], .25, 'impl')]; };
    }
    return s;
  };

  // ------------------------------------------------------------------ sit-ups
  T.situp = function (c) {
    var up = 's1=55 s2=45 nk=8', s = { legs: 'ik', kp: 'u', arms: 'fk', dur: 5, view: 'side', base: FLOOR + ' sw=.14 fy=.07 fz=.42 ae=62 ap=15 ak=125', cap: [[0, 'Lie back, feet anchored'], [.5, 'Curl all the way up']] };
    s.keys = [[0, 's1=0 s2=0 nk=0 ef=.5'], [.44, up + ' ef=1'], [.58, up + ' ef=1']];
    if (c.has('straight')) { s.legs = 'fk'; s.base = FLOOR + ' lw=1 he=92 hp=0 hk=2 ae=62 ap=15 ak=125'; }
    if (c.has('twist')) s.keys = [[0, 's1=0 s2=0 nk=0 st=0 ef=.5'], [.4, up + ' st=0 ef=1'], [.52, up + ' st=-32 ef=1'], [.64, up + ' st=32 ef=1'], [.76, up + ' st=0 ef=1']];
    if (c.has('toetouch')) s.keys = [[0, 's1=0 s2=0 nk=0 ae=175 ap=0 ak=6 ef=.5'], [.44, up + ' ae=100 ap=0 ak=6 ef=1'], [.58, up + ' ae=100 ap=0 ak=6 ef=1']];
    if (!c.has('straight')) s.props = function () { return [H.box(0, .09, .55, .08, .09, .1, 0, 'box')]; };
    return s;
  };

  // ------------------------------------------------------------------ V-ups, V-sit, hollow hold, ball jackknife
  T.vup = function (c) {
    var s;
    if (c.has('jackknife')) {
      s = T.pushup({ has: function (m) { return m === 'pike' || m === 'feetup'; }, impl: 'ball', mods: ['pike', 'feetup'] });
      s.props = function () { return [H.ball([0, .22, -.88], .22, 'impl')]; };
      s.cap = [[0, 'Shins on the ball, body in a line'], [.5, 'Roll the ball in, hips up']];
      return s;
    }
    s = { legs: 'fk', arms: 'fk', dur: 5, view: 'side', base: FLOOR + ' lw=1 hp=0 he=94 hk=2 aw=1 ap=0 ae=268 ak=5', cap: [[0, 'Arms overhead, legs low'], [.5, 'Fold up and reach for the toes']] };
    s.keys = [[0, 's1=0 s2=0 nk=0 he=94 ae=268 ef=.5'], [.42, 's1=28 s2=18 nk=6 he=134 ae=130 ef=1'], [.56, 's1=28 s2=18 nk=6 he=134 ae=130 ef=1']];
    if (c.has('hollow')) { s.keys = [[0, 's1=8 s2=8 nk=6 he=100 ae=268 ef=.8'], [.5, 's1=9 s2=9 nk=6 he=101 ae=268 ef=1']]; s.cap = [[0, 'Low back pressed down'], [.5, 'Hold a shallow banana shape']]; }
    else if (c.has('vsit')) { s.keys = [[0, 's1=38 s2=30 nk=6 he=135 ae=100 ef=.8'], [.5, 's1=38 s2=30 nk=6 he=135 ae=100 ef=1']]; s.cap = [[0, 'Lean back, chest tall'], [.5, 'Hold the V']]; }
    else if (c.has('onelegged')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' he2=94']; });
    return s;
  };

  // ------------------------------------------------------------------ leg raises: hanging, captain's chair, lying, reverse crunch, incline, seated knee-up
  T.legraise = function (c) {
    var s, hang = c.has('hanging') || c.has('hangingknee'), knee = c.has('hangingknee') || c.has('seatedknee') || c.has('machine') || c.has('partner');
    if (hang) {
      s = { arms: 'ik', ep: 'do', legs: 'fk', dur: 5, view: 'q', base: 'gw=.22 hy=2.23 hz=0 lw=1 hp=0 he=-3 hk=3 ' + pelFor(0, 1.67, 0), cap: [[0, 'Dead hang, shoulders set'], [.5, knee ? 'Draw the knees up to the chest' : 'Raise the legs to hip height']] };
      var top = knee ? 'he=100 hk=105 rp=-14 ef=1' : 'he=88 hk=3 rp=-14 ef=1';
      s.keys = [[0, 'he=-3 hk=3 rp=0 ef=.5'], [.46, top], [.58, top]];
      if (c.has('twist')) s.keys = [[0, 'he=-3 hk=3 rp=0 st=0 ef=.5'], [.4, 'he=88 hk=3 rp=-14 st=0 ef=1'], [.55, 'he=88 hk=3 rp=-14 st=-22 ef=1'], [.7, 'he=88 hk=3 rp=-14 st=22 ef=1']];
      if (c.has('reverse')) s.keys = [[0, 'he=-3 hk=3 rp=0 ef=.5'], [.46, 'he=118 hk=108 rp=-18 ef=1'], [.58, 'he=118 hk=108 rp=-18 ef=1']];
      s.props = function () { return [H.line([-.45, 2.28, 0], [.45, 2.28, 0], 'rail', 3), post(0, 2.28, -.45), post(0, 2.28, .45)]; };
      return s;
    }
    if (c.has('captain')) {
      s = { arms: 'fk', legs: 'fk', dur: 5, view: 'side', base: 'py=1.19 pz=0 lw=1 hp=0 he=-3 hk=3 ae=4 ap=0 ak=90', cap: [[0, 'Back on the pad, legs hanging'], [.5, 'Raise the legs, tilt the pelvis up']] };
      s.keys = [[0, 'he=-3 hk=3 rp=0 ef=.5'], [.46, 'he=88 hk=3 rp=-12 ef=1'], [.58, 'he=88 hk=3 rp=-12 ef=1']];
      s.props = function () { return [H.box(0, 1.36, .12, .3, .03, .17, 0, 'seat'), H.box(0, 1.35, -.17, .15, .45, .03, 0, 'seat'), post(-.2, .9), post(.3, 1.33)]; };
      return s;
    }
    if (c.has('seatedknee') || c.has('machine') || c.has('partner')) {
      s = { legs: 'fk', arms: 'fk', dur: 4.8, view: 'side', base: 'py=.58 pz=-.3 rp=-22 lw=1 hp=0 aw=1 ae=-35 ap=0 ak=6', cap: [[0, 'Lean back, legs out long'], [.5, 'Draw the knees up to the chest']] };
      s.keys = [[0, 'he=55 hk=12 ef=.5'], [.42, 'he=105 hk=108 ef=1'], [.56, 'he=105 hk=108 ef=1']];
      s.props = function () { return [seat(.48, -.55, .1)]; };
      return s;
    }
    if (c.has('reverse')) {                                                         // lying, knees over the hips, roll the hips off the floor
      s = { legs: 'fk', arms: 'fk', dur: 4.6, view: 'side', base: FLOOR + ' lw=1 hp=0 hk=108 aw=1 ae=90 ap=0 ak=0', cap: [[0, 'Knees over the hips'], [.5, 'Roll the hips up, no swinging']] };
      s.keys = [[0, 'he=168 rp=-90 py=.12 ef=.5'], [.42, 'he=200 rp=-104 py=.2 ef=1'], [.56, 'he=200 rp=-104 py=.2 ef=1']];
      return s;
    }
    if (c.has('incline')) {                                                         // lying on an incline bench, head up, legs hang off the hips
      var zs = -.5, ys = 1.02;
      s = { legs: 'fk', arms: 'fk', dur: 5, view: 'side', base: lying(30, zs, ys) + ' lw=1 hp=0 hk=3 aw=1 ae=250 ap=0 ak=10', cap: [[0, 'Hold the bench, legs long'], [.5, 'Raise the legs, low back down']] };
      s.keys = [[0, 'he=36 ef=.5'], [.44, 'he=105 ef=1'], [.58, 'he=105 ef=1']];
      s.props = function () { var d = 30 * RAD; return [board([ys + .13, zs - .22], [ys - .55 * Math.sin(d) + .11, zs + .55 * Math.cos(d) + .15], .2, .03, 'bench'), post(zs - .2, ys + .05), post(zs + .55 * Math.cos(d) + .1, ys - .55 * Math.sin(d) + .05)]; };
      return s;
    }
    s = { legs: 'fk', arms: 'fk', dur: 4.8, view: 'side', base: FLOOR + ' lw=1 hp=0 hk=2 aw=1 ae=90 ap=0 ak=0', cap: [[0, 'Low back flat, legs just off the floor'], [.5, 'Raise the legs, lower slowly']] };
    s.keys = [[0, 'he=95 ef=.5'], [.44, 'he=172 ef=1'], [.58, 'he=172 ef=1']];
    return s;
  };

  // ------------------------------------------------------------------ back extensions (hyper bench), supermans, reverse hypers
  T.backext = function (c) {
    var s, rev = c.has('reversehyper');
    if (c.has('superman') || c.has('hover') || c.has('alt') || c.has('partner') || c.has('pressup')) {
      s = { legs: 'fk', arms: 'fk', dur: 5, view: 'side', base: 'rp=90 py=.12 pz=-.55 lw=1 he=-90 hp=0 hk=0 aw=1 ap=0 ae=88 ak=4 nk=0', cap: [[0, 'Face down, arms and legs long'], [.5, 'Lift chest, arms and legs together']] };
      s.keys = [[0, 's1=0 s2=0 nk=0 he=-90 ae=88 ef=.5'], [.42, 's1=-10 s2=-16 nk=-14 he=-108 ae=102 ef=1'], [.56, 's1=-10 s2=-16 nk=-14 he=-108 ae=102 ef=1']];
      if (c.has('hover')) { s.base = s.base.replace('ae=88', 'ae=-88'); s.keys = [[0, 's1=0 s2=0 nk=0 he=-90 ae=-88 ef=.6'], [.42, 's1=-8 s2=-12 nk=-10 he=-102 ae=-88 ef=1'], [.7, 's1=-8 s2=-12 nk=-10 he=-102 ae=-88 ef=1']]; s.cap = [[0, 'Lie face down'], [.5, 'Hover: chest and legs just off the floor']]; }
      if (c.has('alt')) { s.cap = [[0, 'Face down, arms and legs long'], [.5, 'Lift the opposite arm and leg']]; s.keys = [[0, 'he=-90 he2=-90 ae=88 ae2=88 ef=.5'], [.25, 's1=-8 s2=-12 nk=-10 he=-90 he2=-108 ae=102 ae2=88 ef=1'], [.5, 'he=-90 he2=-90 ae=88 ae2=88 ef=.5'], [.75, 's1=-8 s2=-12 nk=-10 he=-108 he2=-90 ae=88 ae2=102 ef=1']]; }
      if (c.has('pressup')) {
        s = { legs: 'fk', arms: 'ik', ep: 'bu', dur: 5, view: 'side', base: 'rp=90 py=.12 pz=-.55 lw=1 he=-90 hp=0 hk=0 gw=.2 hy=.07 hz=.42 nk=0', cap: [[0, 'Face down, hands under the shoulders'], [.5, 'Press the chest up, hips stay down']] };
        s.keys = [[0, 's1=0 s2=0 nk=0 ef=.5'], [.46, 's1=-16 s2=-26 nk=-14 ef=1'], [.6, 's1=-16 s2=-26 nk=-14 ef=1']];
      }
      return s;
    }
    if (rev) {                                                                       // face down over a pad, legs swing up behind
      s = { legs: 'fk', arms: 'ik', ep: 'd', dur: 5, view: 'side', base: 'rp=90 py=.97 pz=-.1 hp=0 lw=1 hk=0 gw=.2 hy=.55 hz=.78', cap: [[0, 'Legs hang down, hold the handles'], [.5, 'Swing the legs up to hip height']] };
      s.keys = [[0, 'he=6 ef=.5'], [.44, 'he=-84 ef=1'], [.58, 'he=-84 ef=1']];
      if (c.has('bent')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + (/he=-84/.test(k[1]) ? ' hk=80' : ' hk=10')]; });
      if (c.has('frog')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + (/he=-84/.test(k[1]) ? ' hk=95' : ' hk=10')]; });
      if (c.has('spread')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + (/he=-84/.test(k[1]) ? ' hp=45' : '')]; });
      s.props = function () { return [H.box(0, .43, .15, .2, .43, .55, 0, 'seat')]; };
      return s;
    }
    s = { legs: 'fk', arms: 'fk', dur: 5, view: 'side', base: 'py=.95 pz=0 lw=1 he=-50 hp=0 hk=' + (c.has('bentleg') ? 40 : 0) + ' ae=60 ap=10 ak=130', cap: [[0, 'Hinge down at the hips'], [.5, 'Rise until the body is in a line']] };
    s.keys = [[0, 'rp=100 nk=15 ef=.5'], [.46, 'rp=50 nk=-8 ef=1'], [.6, 'rp=50 nk=-8 ef=1']];
    if (c.has('one')) s.keys = s.keys.map(function (k) { return [k[0], k[1] + ' he2=-62']; });
    s.props = function () { return [board([.78, .22], [.3, -.72], .12, .03, 'bench'), H.box(0, .8, .02, .22, .04, .2, 0, 'seat'), H.box(0, .3, -.7, .2, .1, .05, 0, 'seat')]; };
    return s;
  };

  // ------------------------------------------------------------------ rotation: russian twist, woodchop, broomstick and standing twist, side bends, anti-rotation press
  T.twist = function (c) {
    var s;
    if (c.has('chop')) {
      s = { arms: 'fk', legs: 'ik', kp: 'fo', ease: 'smooth', dur: 4.8, view: 'q', base: 'sw=.2 fz=0 fy=.07 ' + leg(0, 6, 14) + ' ak=10', cap: [[0, 'Start high on one side'], [.5, 'Rotate and chop down across the body']] };
      s.keys = [[0, 'st=34 s2=-4 ae=150 ap=-35 ae2=150 ap2=35 ef=.5'], [.46, 'st=-34 s2=22 ae=48 ap=40 ae2=48 ap2=-40 ef=1'], [.6, 'st=-34 s2=22 ae=48 ap=40 ae2=48 ap2=-40 ef=1']];
      s.props = function (rig) { return [H.line([-.85, 2.1, .1], mid(rig), 'cable', 1.2)]; };
      return s;
    }
    if (c.has('broom')) {
      s = { arms: 'fk', legs: 'fk', ease: 'flow', dur: 5, view: 'q', base: 'ae=82 ap=60 ak=140', cap: [[0, 'Stick across the shoulders'], [.5, 'Rotate, hips stay square']] };
      s.keys = [[0, 'st=0 ef=.6'], [.25, 'st=44 ef=1'], [.5, 'st=0 ef=.6'], [.75, 'st=-44 ef=1']];
      s.hold = 'front'; s.props = function (rig) { var a = rig.arms[0].sh, b = rig.arms[1].sh, m = V.mul(V.add(a, b), .5), d = V.sub(a, b); return [H.line(V.add(V.add(m, V.mul(d, 1.5)), [0, .02, 0]), V.add(V.add(m, V.mul(d, -1.5)), [0, .02, 0]), 'bar', 1.8)]; };
      s.noimpl = true;
      return s;
    }
    if (c.has('standing')) {
      s = { arms: 'fk', legs: 'fk', ease: 'flow', dur: 5, view: 'q', base: 'ae=72 ap=0 ak=55', cap: [[0, 'Hands together at the chest'], [.5, 'Rotate from the ribs, hips square']] };
      s.keys = [[0, 'st=0 ef=.6'], [.25, 'st=44 ef=1'], [.5, 'st=0 ef=.6'], [.75, 'st=-44 ef=1']];
      return s;
    }
    s = { legs: 'fk', arms: 'fk', ease: 'flow', dur: 5, view: 'q', base: 'py=.13 pz=0 rp=-25 lw=1 hp=0 he=128 hk=72 ae=72 ap=0 ak=70 s1=6', cap: [[0, 'Lean back, feet off the floor'], [.5, 'Turn the ribs side to side']] };
    s.keys = [[0, 'st=0 ef=.6'], [.25, 'st=-42 ef=1'], [.5, 'st=0 ef=.6'], [.75, 'st=42 ef=1']];
    return s;
  };
  T.sidebend = function (c) {
    var s = { legs: 'fk', arms: 'fk', dur: 4.8, view: 'front', base: 'ae=6 ap=90 ak=6 ae2=150 ap2=40 ak2=135', cap: [[0, 'Stand tall, weight in one hand'], [.5, 'Bend straight sideways, then up']] };
    s.keys = [[0, 'sl=0 ef=.5'], [.42, 'sl=24 ef=1'], [.56, 'sl=24 ef=1']];
    if (c.impl === 'cable') s.props = function (rig) { return [H.line([.2, .12, 0], rig.arms[0].grip, 'cable', 1.2)]; };
    return s;
  };
  T.antirot = function (c) {
    var s = { arms: 'fk', legs: 'fk', dur: 5.2, view: 'q', base: 'ap=0 py=.93', cap: [[0, 'Band at the chest, stay square'], [.5, 'Press out, hold, resist the pull']] };
    s.keys = [[0, 'ae=68 ak=100 ef=.7'], [.42, 'ae=90 ak=6 ef=1'], [.62, 'ae=90 ak=6 ef=1']];
    s.props = function (rig) { return [H.line([.95, 1.25, 0], mid(rig), 'cable', 1.4), post(0, 1.6, .95)]; };
    return s;
  };

  // ------------------------------------------------------------------ dead bug and bird dog
  T.crawl = function (c) {
    var s;
    if (c.has('birddog')) {
      s = { legs: 'fk', arms: 'ik', ep: 'd', dur: 6, view: 'side', base: 'rp=88 py=.5 pz=-.35 lw=1 he=0 hp=0 hk=90 gw=.2 hy=.07 hz=.16 nk=-10', cap: [[0, 'Hands under shoulders, knees under hips'], [.5, 'Reach the opposite arm and leg long']] };
      s.keys = [[0, 'hy=.07 hz=.16 hy2=.07 hz2=.16 he=0 he2=0 hk=90 hk2=90 ef=.6'], [.3, 'hy=.5 hz=.72 hy2=.07 hz2=.16 he=0 he2=-88 hk=90 hk2=2 ef=1'], [.5, 'hy=.5 hz=.72 hy2=.07 hz2=.16 he=0 he2=-88 hk=90 hk2=2 ef=1'], [.62, 'hy=.07 hz=.16 hy2=.07 hz2=.16 he=0 he2=0 hk=90 hk2=90 ef=.6'], [.82, 'hy=.07 hz=.16 hy2=.5 hz2=.72 he=-88 he2=0 hk=2 hk2=90 ef=1']];
      s.keys = s.keys.map(function (k, i) { return [[0, .22, .4, .5, .72][i], k[1]]; });
      s.ease = 'smooth';
      return s;
    }
    s = { legs: 'fk', arms: 'fk', dur: 6, view: 'side', base: FLOOR + ' lw=1 hp=0 aw=1 ap=0 nk=0', cap: [[0, 'Arms up, knees over hips'], [.5, 'Lower the opposite arm and leg, back flat']] };
    var home = 'ae=180 ae2=180 he=180 hk=90 he2=180 hk2=90';
    s.keys = [[0, home + ' ef=.6'], [.2, 'ae=268 ae2=180 he=180 hk=90 he2=98 hk2=6 ef=1'], [.4, home + ' ef=.6'], [.6, 'ae=180 ae2=268 he=98 hk=6 he2=180 hk2=90 ef=1'], [.8, home + ' ef=.6']];
    s.ease = 'smooth';
    s.keys = s.keys.slice(0, 4);
    return s;
  };

  // ------------------------------------------------------------------ roll-outs (barbell, wheel, ball, sliders): from the knees, the body stretches long
  T.rollout = function (c) {
    var zk = -.02, s;
    function th(phi) { var a = phi * RAD; return 'py=' + r3(.07 + .43 * Math.cos(a)) + ' pz=' + r3(zk + .43 * Math.sin(a)) + ' he=' + (-phi) + ' hk=' + (90 - phi); }   // kneeling: the knees stay put, the shins stay on the floor
    if (c.has('standing')) {                                                         // feet planted, folded forward, the body rolls out long
      s = { legs: 'ik', kp: 'f', arms: 'ik', ep: 'u', dur: 6, view: 'side', base: 'sw=.1 fz=0 fy=.07 fa=0 gw=.15 hy=.11 nk=-15', cap: [[0, 'Stand folded, hands on the wheel'], [.5, 'Roll out, keep the hips in line']] };
      s.keys = [[0, 'py=.9 pz=-.15 rp=120 hz=.4 ef=.7'], [.5, line(12, 0, .07) + ' hz=1.68 ef=1'], [.62, line(12, 0, .07) + ' hz=1.68 ef=1']];
      return s;
    }
    s = { legs: 'fk', arms: 'ik', ep: 'u', dur: 6, view: 'side', base: 'lw=1 hp=0 fa=170 gw=.15 hy=.11 nk=-15', cap: [[0, 'Kneel, hands on the wheel'], [.5, 'Roll out long, then pull back']] };
    s.keys = [[0, th(8) + ' rp=70 hz=.55 ef=.7'], [.22, th(30) + ' rp=78 hz=.82 ef=.9'], [.36, th(54) + ' rp=84 hz=1.1 ef=1'], [.5, th(78) + ' rp=88 hz=1.38 ef=1'], [.62, th(78) + ' rp=88 hz=1.38 ef=1'], [.74, th(54) + ' rp=84 hz=1.1 ef=1'], [.85, th(30) + ' rp=78 hz=.82 ef=.9'], [.94, th(12) + ' rp=72 hz=.62 ef=.7']];
    if (c.has('ball')) { s.base = s.base.replace('hy=.11', 'hy=.2'); s.props = function (rig) { var h = mid(rig); return [H.ball([0, .22, h[2] + .05], .22, 'impl')]; }; s.noimpl = true; }
    else if (c.has('slide')) { s.props = function () { return []; }; s.noimpl = true; }
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
