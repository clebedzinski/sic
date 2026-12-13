/* ============================================================================================
   SIC exercise animation: the maths (v0.8.0). No DOM in here, so it can be tested on its own (window.SICANIM.core).
   What it does: a simple jointed figure (pelvis, two-part spine, neck, head, two arms, two legs) is posed from a handful of joint angles
   (forward kinematics) or with its hands / feet planted on a spot (a two-bone solver), moved through the key poses of a movement template,
   and turned into 3D shapes: body parts, muscle blobs (ellipsoids) and gear (bar, dumbbells, bench ...). sic-anim.js draws them as SVG from any side.
   It is a stylised drawing made for SIC, not a medical model: the proportions are average, the muscle blobs show where a muscle sits and roughly how big it is.
   Units are metres (a figure is about 1.75 tall); angles are degrees.
   Conventions: x = the figure's right, y = up, z = forward. Arm and leg direction = elevation e from hanging down (0 = down, 90 = level, 180 = up) in a plane p
   (0 = straight ahead, 90 = out to the side), so a lateral raise is p=90 with e going 0 to 90 and a fly is e=90 with p going 90 to 0.
   ============================================================================================ */
(function (root) {
  'use strict';
  var A = root.SICANIM = root.SICANIM || {};
  var RAD = Math.PI / 180;

  // ------------------------------------------------------------------ vectors and 3x3 matrices
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function nrm(a) { var l = len(a); return l < 1e-9 ? [0, 1, 0] : [a[0] / l, a[1] / l, a[2] / l]; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function RX(d) { var a = d * RAD, c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
  function RY(d) { var a = d * RAD, c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function RZ(d) { var a = d * RAD, c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
  function MM(a, b) { var r = [], i, j; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; }
  function MV(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
  function rod(v, ax, deg) { var a = deg * RAD, c = Math.cos(a), s = Math.sin(a); return add(add(mul(v, c), mul(crs(ax, v), s)), mul(ax, dot(ax, v) * (1 - c))); }
  function perp(v) { var a = Math.abs(v[0]) < .9 ? [1, 0, 0] : [0, 1, 0]; return nrm(crs(v, a)); }

  // ------------------------------------------------------------------ the body (average adult, metres)
  var D = { thigh: .43, shin: .43, ankleH: .07, foot: .16, lo: .27, up: .27, neck: .07, headR: .105, shw: .195, hipw: .095, upper: .30, fore: .26, hand: .05 };

  // ------------------------------------------------------------------ poses
  // py/pz/px = where the pelvis is; rp/ry/rr = pelvis pitch (lean forward), yaw (turn), roll (tilt to the side); s1/s2 = lower / upper spine bend, sl = side bend, st = twist, nk = head forward
  // ae/ap/ak/ar = arm elevation / plane / elbow bend / turn; he/hp/hk = hip elevation / plane / knee bend; fa = foot angle (toes down) on the ground; fr = foot angle relative to the shin (hanging legs)
  // a "2" on the end (ae2 ...) is the left side; without it the left side mirrors the right. fy/fz/fa = where a planted foot is; hy/hz = where a planted hand is (hr=1: measured from the shoulder; hxo = sideways shift of both hands).
  // aw / lw = 1: arm / leg angles are measured from the room (down is down) instead of from the body, which is easier for lying and bent-over poses. shy = shoulders shrugged up (m), wr = wrist bend. ef = how hard the muscles work (0 to 1).
  var DEF = { px: 0, py: .93, pz: 0, rp: 0, ry: 0, rr: 0, s1: 0, s2: 0, sl: 0, st: 0, nk: 0, ae: 6, ap: 90, ak: 6, ar: 0, he: 3, hp: 90, hk: 0, fa: 0, sw: .11, gw: .21, ef: .7 };
  var FILL = { fy: D.ankleH, fz: 0, fa: 0, hy: 1, hz: .2, hx: NaN };

  function parse(s) { var o = {}, m, re = /([a-z][a-z0-9]*)\s*=\s*(-?\d*\.?\d+)/gi; while ((m = re.exec(s || ''))) o[m[1]] = parseFloat(m[2]); return o; }
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

  function prep(spec) {
    if (spec._k) return spec;
    var base = merge(DEF, parse(spec.base)), cur = base, ks = [], names = {}, k, i;
    (spec.keys || [[0, '']]).forEach(function (kk) { cur = merge(cur, parse(kk[1])); ks.push({ t: kk[0], P: cur }); });
    ks.forEach(function (K) { for (k in K.P) names[k] = 1; });
    ks.forEach(function (K) {
      for (k in names) {
        if (K.P[k] != null) continue;
        if (k === 'ar2' && K.P.ar != null) K.P[k] = -K.P.ar;                                      // turning an arm in or out mirrors
        else if (/2$/.test(k) && K.P[k.slice(0, -1)] != null) K.P[k] = K.P[k.slice(0, -1)];          // the left side mirrors the right until the template says otherwise
        else if (FILL[k] != null) K.P[k] = FILL[k];
        else for (i = 0; i < ks.length; i++) if (ks[i].P[k] != null) { K.P[k] = ks[i].P[k]; break; }
      }
    });
    spec._k = ks; spec._names = Object.keys(names);
    return spec;
  }
  function smooth(u) { return u * u * (3 - 2 * u); }
  function cr(p0, p1, p2, p3, u) { return .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u); }

  function poseAt(spec, t) {                                                // t in 0..1 (one full repetition); the last key blends back into the first
    prep(spec);
    var ks = spec._k, n = ks.length, i = 0, a, b, u, P = {}, k, e, j, flow = spec.ease === 'flow', p0, p3, tt;
    t = t - Math.floor(t);
    while (i < n - 1 && t >= ks[i + 1].t) i++;
    a = ks[i]; b = ks[(i + 1) % n];
    tt = (i + 1 < n ? ks[i + 1].t : 1) - a.t;
    u = tt > 1e-6 ? (t - a.t) / tt : 0;
    e = spec.ease === 'lin' ? u : flow ? u : smooth(u);
    p0 = ks[(i - 1 + n) % n]; p3 = ks[(i + 2) % n];
    for (j = 0; j < spec._names.length; j++) {
      k = spec._names[j];
      P[k] = flow ? cr(p0.P[k], a.P[k], b.P[k], p3.P[k], u) : lerp(a.P[k], b.P[k], e);
    }
    return P;
  }

  // ------------------------------------------------------------------ the two-bone solver
  function pole(code, side, yaw) {                                           // letters: f forward, b back, u up, d down, o out (a little), O out (fully), i in
    var v = [0, 0, 0], w = { f: [0, 0, 1], b: [0, 0, -1], u: [0, 1, 0], d: [0, -1, 0], o: [side * .45, 0, 0], O: [side, 0, 0], i: [-side * .45, 0, 0] }, i;
    code = code || 'f';
    for (i = 0; i < code.length; i++) if (w[code[i]]) v = add(v, w[code[i]]);
    return MV(RY(yaw || 0), nrm(v));
  }
  function ik2(root, tgt, l1, l2, pl) {
    var d = sub(tgt, root), D0 = len(d), dir = nrm(d), a, b, pp, mid;
    D0 = clamp(D0, Math.abs(l1 - l2) + .004, l1 + l2 - .0005);
    a = (l1 * l1 - l2 * l2 + D0 * D0) / (2 * D0); b = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    pp = sub(pl, mul(dir, dot(pl, dir)));
    if (len(pp) < 1e-4) pp = perp(dir);
    pp = nrm(pp);
    mid = add(root, add(mul(dir, a), mul(pp, b)));
    return { mid: mid, end: add(root, mul(dir, D0)), pp: pp };
  }

  // ------------------------------------------------------------------ build the figure
  function pick(P, k, side) { if (side < 0) { if (P[k + '2'] != null) return P[k + '2']; if (k === 'ar') return -P.ar; } return P[k]; }

  function armOf(P, spec, side, sh, R2) {
    var e = pick(P, 'ae', side), p = pick(P, 'ap', side), k = pick(P, 'ak', side), r = pick(P, 'ar', side), u, Af, f, elbow, wrist, cs, sn, An, tg, s, mode = side < 0 && spec.armsL ? spec.armsL : spec.arms, wr = pick(P, 'wr', side) || 0, hd, q;
    if (P.aw) R2 = RY(P.ry);
    if (mode === 'ik') {
      tg = [side * (P.hx != null && !isNaN(P.hx) ? P.hx : P.gw) + (P.hxo || 0), pick(P, 'hy', side) + (P.hr ? sh[1] : 0), pick(P, 'hz', side) + (P.hr ? sh[2] : 0)];
      s = ik2(sh, tg, D.upper, D.fore, pole(spec.ep || 'bo', side, P.ry));
      elbow = s.mid; wrist = s.end; u = nrm(sub(elbow, sh)); f = nrm(sub(wrist, elbow));
      cs = clamp(dot(u, f), -1, 1); sn = Math.sqrt(1 - cs * cs);
      Af = sn > .06 ? nrm(sub(f, mul(u, cs))) : mul(s.pp, -1);
      Af = nrm(sub(Af, mul(u, dot(Af, u))));
    } else {
      var h = [side * Math.sin(p * RAD), 0, Math.cos(p * RAD)], ax = [-h[2], 0, h[0]], u0 = rod([0, -1, 0], ax, e), A0 = rod([0, 0, 1], ax, e), f0, kr = k * RAD;
      if (r) A0 = rod(A0, u0, r);
      f0 = add(mul(u0, Math.cos(kr)), mul(A0, Math.sin(kr)));
      u = MV(R2, u0); Af = MV(R2, A0); f = MV(R2, f0);
      elbow = add(sh, mul(u, D.upper)); wrist = add(elbow, mul(f, D.fore));
    }
    cs = clamp(dot(u, f), -1, 1); sn = Math.sqrt(1 - cs * cs);
    An = nrm(sub(mul(Af, cs), mul(u, sn)));                                  // the forearm's own front (the side the elbow folds towards)
    q = wr * RAD; hd = nrm(add(mul(f, Math.cos(q)), mul(An, Math.sin(q))));    // the hand: the forearm's line, bent at the wrist
    return { sh: sh, elbow: elbow, wrist: wrist, u: u, A: Af, f: f, Af: An, hd: hd, side: side, k: Math.acos(cs) / RAD, miss: mode === 'ik' ? len(sub(tg, wrist)) : 0 };
  }

  function legOf(P, spec, side, hip, R0) {
    var e = pick(P, 'he', side), p = pick(P, 'hp', side), k = pick(P, 'hk', side), u, A0, f, knee, ankle, tg, s, cs, sn, As, Af, kr = k * RAD, mode = side < 0 && spec.legsL ? spec.legsL : spec.legs;
    if (P.lw) R0 = RY(P.ry);
    if (mode === 'ik') {
      tg = [side * P.sw, pick(P, 'fy', side), pick(P, 'fz', side)];
      s = ik2(hip, tg, D.thigh, D.shin, pole(spec.kp || 'fo', side, P.ry));
      knee = s.mid; ankle = s.end; u = nrm(sub(knee, hip)); f = nrm(sub(ankle, knee));
      cs = clamp(dot(u, f), -1, 1); sn = Math.sqrt(1 - cs * cs);
      A0 = sn > .06 ? nrm(sub(mul(u, cs), f)) : s.pp;
      A0 = nrm(sub(A0, mul(u, dot(A0, u))));
    } else {
      var h = [side * Math.sin(p * RAD), 0, Math.cos(p * RAD)], ax = [-h[2], 0, h[0]], u0 = rod([0, -1, 0], ax, e), a0 = rod([0, 0, 1], ax, e), f0;
      f0 = sub(mul(u0, Math.cos(kr)), mul(a0, Math.sin(kr)));
      u = MV(R0, u0); A0 = MV(R0, a0); f = MV(R0, f0);
      knee = add(hip, mul(u, D.thigh)); ankle = add(knee, mul(f, D.shin));
    }
    cs = clamp(dot(u, f), -1, 1); sn = Math.sqrt(1 - cs * cs);
    As = nrm(add(mul(A0, cs), mul(u, sn)));                                  // the shin's own front
    return { hip: hip, knee: knee, ankle: ankle, u: u, A: A0, f: f, As: As, side: side, k: Math.acos(cs) / RAD, miss: mode === 'ik' ? len(sub(tg, ankle)) : 0 };
  }

  function footOf(P, side, lg) {
    var fr = pick(P, 'fr', side), fa = pick(P, 'fa', side), dir, sole, heel, toe, q;
    if (fr != null && !isNaN(fr)) { q = fr * RAD; dir = nrm(add(mul(lg.As, Math.cos(q)), mul(lg.f, Math.sin(q)))); }
    else dir = MV(RY(P.ry), [0, -Math.sin(fa * RAD), Math.cos(fa * RAD)]);
    sole = nrm(sub([0, -1, 0], mul(dir, dot([0, -1, 0], dir))));
    if (len(sub([0, -1, 0], mul(dir, dot([0, -1, 0], dir)))) < 1e-3) sole = [0, 0, -1];
    heel = add(add(lg.ankle, mul(dir, -.045)), mul(sole, .03));
    toe = add(add(lg.ankle, mul(dir, D.foot - .02)), mul(sole, .035));
    return { ankle: lg.ankle, heel: heel, toe: toe, dir: dir, sole: sole };
  }

  function build(P, spec) {
    spec = spec || {};
    var R0 = MM(RY(P.ry), MM(RX(P.rp), RZ(P.rr))), pel = [P.px, P.py, P.pz];
    var R1 = MM(R0, MM(RX(P.s1), MM(RZ(P.sl * .5), RY(P.st * .5))));
    var R2 = MM(R1, MM(RX(P.s2), MM(RZ(P.sl * .5), RY(P.st * .5))));
    var R3 = MM(R2, RX(P.nk));
    var chest = add(pel, MV(R1, [0, D.lo, 0])), neck = add(chest, MV(R2, [0, D.up, 0])), headTop = add(neck, MV(R3, [0, D.neck, 0])), head = add(neck, MV(R3, [0, D.neck + D.headR, 0]));
    var shy = P.shy || 0, shR = add(neck, MV(R2, [D.shw, -.03 + shy, 0])), shL = add(neck, MV(R2, [-D.shw, -.03 + shy, 0]));
    var hipR = add(pel, MV(R0, [D.hipw, 0, 0])), hipL = add(pel, MV(R0, [-D.hipw, 0, 0]));
    var aR = armOf(P, spec, 1, shR, R2), aL = armOf(P, spec, -1, shL, R2), lR = legOf(P, spec, 1, hipR, R0), lL = legOf(P, spec, -1, hipL, R0);
    var fR = footOf(P, 1, lR), fL = footOf(P, -1, lL);
    var ex = function (M, v) { return MV(M, v); };
    var rig = { P: P, spec: spec, R0: R0, R1: R1, R2: R2, R3: R3, pel: pel, chest: chest, neck: neck, head: head, headTop: headTop, headR: D.headR, arms: [aR, aL], legs: [lR, lL], feet: [fR, fL], parts: [], seg: {} };
    var lo0 = add(pel, MV(R0, [0, -.045, 0])), uR = ex(R1, [1, 0, 0]), aF = ex(R1, [0, 0, 1]), u2R = ex(R2, [1, 0, 0]), a2F = ex(R2, [0, 0, 1]);
    rig.right = ex(R0, [1, 0, 0]); rig.fwd = ex(R0, [0, 0, 1]); rig.up = ex(R0, [0, 1, 0]);

    // torso, neck, head
    rig.parts.push({ id: 'torsoLo', g: 'core', p0: lo0, p1: chest, a0: .165, b0: .105, a1: .145, b1: .1, l: uR, A: aF });
    rig.parts.push({ id: 'torsoUp', g: 'core', p0: chest, p1: add(neck, MV(R2, [0, -.02, 0])), a0: .15, b0: .1, a1: .185, b1: .11, l: u2R, A: a2F });
    rig.parts.push({ id: 'neck', g: 'core', p0: add(neck, MV(R2, [0, -.02, 0])), p1: headTop, a0: .048, b0: .048, a1: .042, b1: .042, l: u2R, A: a2F });
    // arms and legs
    [aR, aL].forEach(function (a, i) {
      var s = i ? 'L' : 'R';
      rig.parts.push({ id: 'upper' + s, g: 'arm' + s, p0: a.sh, p1: a.elbow, a0: .052, b0: .052, a1: .04, b1: .04, l: perp(a.u), A: a.A });
      rig.parts.push({ id: 'fore' + s, g: 'arm' + s, p0: a.elbow, p1: a.wrist, a0: .04, b0: .04, a1: .03, b1: .03, l: perp(a.f), A: a.Af });
      a.hand = add(a.wrist, mul(a.hd, D.hand));
      a.grip = add(a.wrist, mul(a.hd, .03));
      rig.parts.push({ id: 'hand' + s, g: 'arm' + s, p0: a.wrist, p1: a.hand, a0: .034, b0: .034, a1: .036, b1: .036, l: perp(a.hd), A: a.Af });
      rig.seg['upper' + s] = { p0: a.sh, p1: a.elbow, u: a.u, A: a.A, l: i ? crs(a.u, a.A) : crs(a.A, a.u) };
      rig.seg['fore' + s] = { p0: a.elbow, p1: a.wrist, u: a.f, A: a.Af, l: i ? crs(a.f, a.Af) : crs(a.Af, a.f) };
    });
    [lR, lL].forEach(function (l, i) {
      var s = i ? 'L' : 'R', ft = i ? fL : fR;
      rig.parts.push({ id: 'thigh' + s, g: 'leg' + s, p0: l.hip, p1: l.knee, a0: .082, b0: .082, a1: .058, b1: .058, l: perp(l.u), A: l.A });
      rig.parts.push({ id: 'shin' + s, g: 'leg' + s, p0: l.knee, p1: l.ankle, a0: .058, b0: .058, a1: .04, b1: .04, l: perp(l.f), A: l.As });
      rig.parts.push({ id: 'foot' + s, g: 'leg' + s, p0: ft.heel, p1: ft.toe, a0: .036, b0: .036, a1: .03, b1: .03, l: perp(ft.dir), A: ft.sole });
      rig.seg['thigh' + s] = { p0: l.hip, p1: l.knee, u: l.u, A: l.A, l: i ? crs(l.u, l.A) : crs(l.A, l.u) };
      rig.seg['shin' + s] = { p0: l.knee, p1: l.ankle, u: l.f, A: l.As, l: i ? crs(l.f, l.As) : crs(l.As, l.f) };
    });
    rig.seg.lo = { p0: lo0, p1: chest, u: ex(R1, [0, 1, 0]), A: aF, l: uR };
    rig.seg.up = { p0: chest, p1: neck, u: ex(R2, [0, 1, 0]), A: a2F, l: u2R };
    rig.seg.neck = { p0: neck, p1: headTop, u: ex(R3, [0, 1, 0]), A: ex(R3, [0, 0, 1]), l: u2R };
    rig.seg.pel = { p0: pel, p1: add(pel, MV(R0, [0, .1, 0])), u: rig.up, A: rig.fwd, l: rig.right };
    return rig;
  }

  // ------------------------------------------------------------------ the muscles: soft blobs (ellipsoids) on the body parts
  // seg = the body part; t = how far along it (0 to 1); o = [offset to the front, offset to the outside]; s = half sizes [along, front-back, side-side]; pair = on both sides of the body
  // n = which way the muscle faces ('A' front, '-A' back, 'l' outside, '-l' inside); pel = placed in the pelvis frame as [side, up, front]
  var MUS = {
    quads: { seg: 'thigh', t: .46, o: [.04, 0], s: [.17, .042, .052], n: 'A' },
    hams: { seg: 'thigh', t: .46, o: [-.04, 0], s: [.17, .042, .052], n: '-A' },
    adductors: { seg: 'thigh', t: .4, o: [0, -.046], s: [.15, .03, .032], n: '-l' },
    hipflex: { seg: 'thigh', t: .1, o: [.045, 0], s: [.065, .04, .045], n: 'A' },
    calves: { seg: 'shin', t: .3, o: [-.042, 0], s: [.12, .034, .04], n: '-A' },
    soleus: { seg: 'shin', t: .55, o: [-.03, 0], s: [.09, .03, .034], n: '-A' },
    shins: { seg: 'shin', t: .45, o: [.03, 0], s: [.12, .025, .03], n: 'A' },
    biceps: { seg: 'upper', t: .5, o: [.036, 0], s: [.115, .03, .032], n: 'A' },
    triceps: { seg: 'upper', t: .5, o: [-.036, 0], s: [.125, .032, .035], n: '-A' },
    fdelt: { seg: 'upper', t: .08, o: [.034, 0], s: [.07, .034, .04], n: 'A' },
    sdelt: { seg: 'upper', t: .09, o: [0, .042], s: [.07, .036, .034], n: 'l' },
    rdelt: { seg: 'upper', t: .08, o: [-.034, 0], s: [.07, .034, .04], n: '-A' },
    rotator: { seg: 'upper', t: .02, o: [0, 0], s: [.05, .042, .042], n: null },
    forearms: { seg: 'fore', t: .38, o: [0, 0], s: [.11, .03, .031], n: null },
    glutes: { pel: [.075, -.005, -.075], s: [.075, .085, .06], n: '-A', pair: true },
    glutemed: { pel: [.125, .045, -.015], s: [.045, .06, .05], n: 'l', pair: true },
    chest: { seg: 'up', t: .62, o: [.088, .08], s: [.075, .036, .085], n: 'A', pair: true },
    chestUp: { seg: 'up', t: .8, o: [.082, .075], s: [.055, .034, .085], n: 'A', pair: true },
    chestLo: { seg: 'up', t: .46, o: [.09, .075], s: [.05, .034, .08], n: 'A', pair: true },
    abs: { seg: 'lo', t: .55, o: [.092, 0], s: [.125, .03, .056], n: 'A' },
    absLo: { seg: 'lo', t: .22, o: [.09, 0], s: [.075, .03, .058], n: 'A' },
    obliques: { seg: 'lo', t: .6, o: [.03, .125], s: [.1, .05, .035], n: 'l', pair: true },
    lats: { seg: 'up', t: .3, o: [-.078, .105], s: [.15, .035, .06], n: '-A', pair: true },
    midback: { seg: 'up', t: .64, o: [-.088, .05], s: [.085, .03, .075], n: '-A', pair: true },
    traps: { seg: 'up', t: .96, o: [-.065, .075], s: [.075, .04, .1], n: '-A', pair: true },
    erectors: { seg: 'lo', t: .5, o: [-.088, .038], s: [.15, .03, .03], n: '-A', pair: true },
    neck: { seg: 'neck', t: .5, o: [0, 0], s: [.05, .048, .048], n: null },
    deepcore: { seg: 'lo', t: .5, o: [0, 0], s: [.14, .085, .12], n: null }
  };
  var LIMB = { thigh: 1, shin: 1, upper: 1, fore: 1 };

  function ellipsoids(id, rig) {
    var d = MUS[id], out = [], sides, q, S, c, a1, a2, a3, n, i, lat, pe;
    if (!d) return out;
    if (d.pel) {
      for (i = 0; i < (d.pair ? 2 : 1); i++) {
        q = i ? -1 : 1; pe = d.pel;
        c = add(rig.pel, MV(rig.R0, [q * pe[0], pe[1], pe[2]]));
        a1 = MV(rig.R0, [0, d.s[1], 0]); a2 = MV(rig.R0, [0, 0, d.s[2]]); a3 = MV(rig.R0, [d.s[0], 0, 0]);
        n = d.n === '-A' ? mul(rig.fwd, -1) : d.n === 'l' ? mul(rig.right, q) : null;
        out.push({ c: c, a: [a1, a2, a3], n: n, g: 'core' });
      }
      return out;
    }
    sides = LIMB[d.seg] ? ['R', 'L'] : [''];
    sides.forEach(function (sd, si) {
      S = rig.seg[d.seg + sd];
      for (i = 0; i < (d.pair ? 2 : 1); i++) {
        q = i ? -1 : 1; lat = d.o[1] * q;
        c = add(add(add(S.p0, mul(sub(S.p1, S.p0), d.t)), mul(S.A, d.o[0])), mul(S.l, lat));
        a1 = mul(S.u, d.s[0]); a2 = mul(S.A, d.s[1]); a3 = mul(S.l, d.s[2]);
        n = d.n === 'A' ? S.A : d.n === '-A' ? mul(S.A, -1) : d.n === 'l' ? mul(S.l, q) : d.n === '-l' ? mul(S.l, -q) : null;
        out.push({ c: c, a: [a1, a2, a3], n: n, g: LIMB[d.seg] ? (/upper|fore/.test(d.seg) ? 'arm' : 'leg') + sd : 'core' });
      }
    });
    return out;
  }

  // the free-text muscle names of the guide -> the blobs above
  function idsOf(txt) {
    var s = String(txt || '').toLowerCase(), r = [];
    function has(re) { return re.test(s); }
    if (has(/quad/)) r.push('quads');
    if (has(/hamstring/)) r.push('hams');
    if (has(/glute med|tensor/)) r.push('glutemed'); else if (has(/glute/)) r.push('glutes');
    if (has(/adductor/)) r.push('adductors');
    if (has(/hip flexor/)) r.push('hipflex');
    if (has(/soleus/)) r.push('soleus');
    if (has(/calves|gastroc/)) r.push('calves');
    if (has(/shins/)) r.push('shins');
    if (has(/abs \(lower\)/)) r.push('absLo', 'abs'); else if (has(/abs and obliques/)) r.push('abs', 'obliques'); else if (has(/\babs\b/)) r.push('abs');
    if (has(/oblique/) && r.indexOf('obliques') < 0) r.push('obliques');
    if (has(/deep core/)) r.push('abs', 'obliques', 'erectors');
    if (has(/erectors? and traps/)) r.push('erectors', 'traps'); else if (has(/erector/)) r.push('erectors');
    if (has(/traps/) && r.indexOf('traps') < 0) r.push('traps');
    if (has(/lats and mid-back/)) r.push('lats', 'midback'); else if (has(/\blats\b/)) r.push('lats');
    if (has(/mid-back|upper back/) && r.indexOf('midback') < 0) r.push('midback');
    if (has(/rear delt/)) r.push('rdelt');
    if (has(/front delt/)) r.push('fdelt');
    if (has(/side delt/)) r.push('sdelt');
    if (has(/^shoulders?$/)) r.push('fdelt', 'sdelt');
    if (has(/upper chest/)) r.push('chestUp'); else if (has(/lower chest/)) r.push('chestLo'); else if (has(/chest/)) r.push('chest');
    if (has(/triceps/)) r.push('triceps');
    if (has(/biceps|brachialis/)) r.push('biceps');
    if (has(/forearm|grip/)) r.push('forearms');
    if (has(/rotator/)) r.push('rotator');
    if (has(/neck/)) r.push('neck');
    return r;
  }
  function rolesOf(m) {                                                    // m = SICGUIDE.muscles(name) -> { id: 'main' | 'help' | 'stab' }
    var out = {}, rank = { stab: 1, help: 2, main: 3 };
    function put(list, role) { (list || []).forEach(function (t) { idsOf(t).forEach(function (id) { if (!out[id] || rank[role] > rank[out[id]]) out[id] = role; }); }); }
    if (!m) return out;
    put(m.stabilises, 'stab'); put(m.helps, 'help'); put([m.main], 'main');
    return out;
  }

  // ------------------------------------------------------------------ shapes for gear and furniture (3D; sic-anim.js projects and draws them)
  var H = {
    box: function (cx, cy, cz, hx, hy, hz, pitch, cls) {                    // a block; pitch tilts it about the side-to-side axis (an incline bench)
      var pts = [], R = RX(pitch || 0), i, v;
      for (i = 0; i < 8; i++) { v = [(i & 1 ? 1 : -1) * hx, (i & 2 ? 1 : -1) * hy, (i & 4 ? 1 : -1) * hz]; pts.push(add([cx, cy, cz], MV(R, v))); }
      return { t: 'hull', pts: pts, cls: cls || 'prop' };
    },
    line: function (a, b, cls, w) { return { t: 'line', a: a, b: b, cls: cls || 'prop', w: w || 1 }; },
    disc: function (c, axis, r, cls) { return { t: 'disc', c: c, axis: nrm(axis), r: r, cls: cls || 'impl' }; },
    ball: function (c, r, cls) { return { t: 'ball', c: c, r: r, cls: cls || 'impl' }; },
    poly: function (pts, cls) { return { t: 'hull', pts: pts, cls: cls || 'prop' }; }
  };

  function handsInfo(rig) {
    var a = rig.arms[0], b = rig.arms[1], mid = mul(add(a.grip, b.grip), .5), sp = sub(a.grip, b.grip), ax = len(sp) > .09 ? nrm(sp) : rig.right;
    return { r: a.grip, l: b.grip, mid: mid, ax: ax, span: len(sp) };
  }

  function implementShapes(rig, spec, c) {                                  // the thing in the hands (or on the back), from the guide's implement id
    var out = [], hd = handsInfo(rig), hold = spec.hold || 'hands', impl = c.impl, mods = c.mods || [], one = mods.indexOf('one') >= 0 || mods.indexOf('onearm') >= 0 || mods.indexOf('single') >= 0 || spec.one;
    var at = hd.mid, ax = hd.ax, i, hs, ctr;
    if (hold === 'back') { at = add(add(rig.neck, mul(rig.seg.up.A, -.075)), mul(rig.seg.up.u, -.055)); ax = rig.seg.up.l; }
    else if (hold === 'front') { at = add(add(rig.neck, mul(rig.seg.up.A, .09)), mul(rig.seg.up.u, -.045)); ax = rig.seg.up.l; }
    else if (hold === 'goblet') { at = add(add(rig.chest, mul(rig.seg.up.A, .13)), mul(rig.seg.up.u, .06)); }
    else if (hold === 'hips') { at = add(rig.pel, mul(rig.fwd, .12)); ax = rig.right; }
    function bar(ctr, a, half, plateR, plateAt, cls) {
      out.push(H.line(add(ctr, mul(a, -half)), add(ctr, mul(a, half)), 'bar', 2.4));
      if (plateR) { out.push(H.disc(add(ctr, mul(a, -plateAt)), a, plateR, 'plate')); out.push(H.disc(add(ctr, mul(a, plateAt)), a, plateR, 'plate')); }
    }
    switch (impl) {
      case 'bb': case 'smith': bar(at, ax, .62, .11, .42); break;
      case 'trap': bar(at, ax, .5, .1, .4); break;
      case 'dowel': out.push(H.line(add(at, mul(ax, -.6)), add(at, mul(ax, .6)), 'bar', 1.6)); break;
      case 'db':
        if (hold === 'goblet' || hold === 'hips') { bar(at, ax, .09, .06, .08); break; }
        [rig.arms[0], rig.arms[1]].forEach(function (a, k) { if (one && k) return; var cc = a.grip, ga = rig.seg.up.l; if (spec.dbAxis === 'fwd') ga = rig.fwd; bar(cc, ga, .1, .062, .085); });
        break;
      case 'kb': case 'sandbag':
        if (hold === 'goblet' || hold === 'hips') { out.push(H.ball(hold === 'hips' ? at : add(at, [0, -.04, 0]), .085, 'impl')); break; }
        [rig.arms[0], rig.arms[1]].forEach(function (a, k) {
          if ((one || spec.one) && k) return;
          var dir = spec.kbSide === -1 ? mul(a.f, -1) : a.f, cc = add(a.grip, mul(dir, .095));
          out.push(H.ball(cc, impl === 'kb' ? .08 : .1, 'impl'));
        });
        break;
      case 'plate': out.push(H.disc(at, rig.fwd, .11, 'plate')); break;
      case 'med': out.push(H.ball(at, .11, 'impl')); break;
      case 'wheel': out.push(H.disc(at, ax, .1, 'plate')); break;
      case 'vest': out.push({ t: 'cap', a: add(rig.chest, mul(rig.seg.lo.u, -.04)), b: add(rig.chest, mul(rig.seg.up.u, .1)), r: .13, cls: 'vest' }); break;
      case 'ankle': rig.legs.forEach(function (l) { out.push({ t: 'cap', a: add(l.ankle, mul(l.f, -.06)), b: add(l.ankle, mul(l.f, .0)), r: .05, cls: 'vest' }); }); break;
      case 'wrist': rig.arms.forEach(function (a) { out.push({ t: 'cap', a: add(a.wrist, mul(a.f, -.05)), b: a.wrist, r: .042, cls: 'vest' }); }); break;
      default: break;
    }
    return out;
  }

  // ------------------------------------------------------------------ one frame
  function frame(spec, t, c) {
    var P = poseAt(spec, t), rig = build(P, spec), shapes = [];
    c = c || {};
    if (typeof spec.props === 'function') shapes = spec.props(rig, P, t) || [];
    else if (spec.props) shapes = spec.props;
    rig.props = shapes.concat(spec.noimpl ? [] : implementShapes(rig, spec, c));
    return rig;
  }

  A.core = { D: D, DEF: DEF, parse: parse, prep: prep, poseAt: poseAt, build: build, frame: frame, ik2: ik2, MUS: MUS, ellipsoids: ellipsoids, idsOf: idsOf, rolesOf: rolesOf, H: H,
    v: { add: add, sub: sub, mul: mul, dot: dot, crs: crs, len: len, nrm: nrm, MM: MM, MV: MV, RX: RX, RY: RY, RZ: RZ, rod: rod, clamp: clamp, lerp: lerp } };
})(typeof window !== 'undefined' ? window : globalThis);
