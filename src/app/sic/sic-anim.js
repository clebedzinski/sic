/* ============================================================================================
   SIC exercise animation: drawing and controls (v0.8.0)
   SICANIM.mount(host, name) draws the animation of an exercise into an element (the third tab of the exercise info window); SICANIM.unmount() stops it.
   The figure and its movement come from sic-anim-core.js (the maths) and the movement templates (sic-anim-tpl*.js); the muscles lit up come from the guide (SICGUIDE.muscles).
   It is a simplified figure drawn by SIC to show the movement and which muscles work, from the side, three-quarter, front or back.
   frameSVG() builds one picture as SVG text with no DOM, so it can be tested and previewed without a browser.
   ============================================================================================ */
(function (root) {
  'use strict';
  var A = root.SICANIM = root.SICANIM || {}, K = A.core, V = K.v, RAD = Math.PI / 180;
  A.TPL = A.TPL || {};
  var VIEWS = [['side', 'Side', 90], ['q', '3/4', 45], ['front', 'Front', 0], ['back', 'Back', 180]];
  var VIEW = {}; VIEWS.forEach(function (v) { VIEW[v[0]] = v[2]; });
  var W = 340, HT = 300;

  function f1(x) { return x.toFixed(1); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ------------------------------------------------------------------ camera: screen x = right, depth = towards the viewer; psi 0 = from the front, 90 = from the figure's right side (it faces right), 180 = from behind
  function pj(p, cam) { var c = cam.c, s = cam.sn; return [cam.cx + (-p[0] * c + p[2] * s) * cam.s, cam.cy - p[1] * cam.s, p[2] * c + p[0] * s]; }
  function pv(v, cam) { var c = cam.c, s = cam.sn; return [-v[0] * c + v[2] * s, -v[1], v[2] * c + v[0] * s]; }          // a direction: x and y on the screen (y down) and depth
  function camOf(psi, s, cx, cy) { return { psi: psi, c: Math.cos(psi * RAD), sn: Math.sin(psi * RAD), s: s, cx: cx, cy: cy }; }

  // ------------------------------------------------------------------ 2D shapes
  function capsule(a, b, ra, rb) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), nx, ny, r;
    if (L < .6) { r = Math.max(ra, rb); return 'M' + f1(a[0] - r) + ' ' + f1(a[1]) + 'a' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(2 * r) + ' 0a' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(-2 * r) + ' 0Z'; }
    nx = -dy / L; ny = dx / L;
    return 'M' + f1(a[0] + nx * ra) + ' ' + f1(a[1] + ny * ra) + 'L' + f1(b[0] + nx * rb) + ' ' + f1(b[1] + ny * rb) + 'A' + f1(rb) + ' ' + f1(rb) + ' 0 0 0 ' + f1(b[0] - nx * rb) + ' ' + f1(b[1] - ny * rb) +
      'L' + f1(a[0] - nx * ra) + ' ' + f1(a[1] - ny * ra) + 'A' + f1(ra) + ' ' + f1(ra) + ' 0 0 0 ' + f1(a[0] + nx * ra) + ' ' + f1(a[1] + ny * ra) + 'Z';
  }
  function halfW(a, b, l3, A3, n, cam) {
    var l2 = pv(l3, cam), A2 = pv(A3, cam), x = a * (l2[0] * n[0] + l2[1] * n[1]), y = b * (A2[0] * n[0] + A2[1] * n[1]);
    return Math.sqrt(x * x + y * y) * cam.s;
  }
  function partPath(pt, cam) {
    var a = pj(pt.p0, cam), b = pj(pt.p1, cam), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy), n = L > .5 ? [-dy / L, dx / L] : [1, 0], ra, rb;
    if (pt.a0 === pt.b0 && pt.a1 === pt.b1) { ra = pt.a0 * cam.s; rb = pt.a1 * cam.s; }
    else { ra = halfW(pt.a0, pt.b0, pt.l, pt.A, n, cam); rb = halfW(pt.a1, pt.b1, pt.l, pt.A, n, cam); }
    return capsule(a, b, ra, rb);
  }
  function ellipse(e, cam, cls, op, extra) {                                  // a projected ellipsoid
    var c = pj(e.c, cam), m = e.a.map(function (v) { var q = pv(v, cam); return [q[0] * cam.s, q[1] * cam.s]; }), sxx = 0, syy = 0, sxy = 0, i, tr, de, l1, l2, th;
    for (i = 0; i < 3; i++) { sxx += m[i][0] * m[i][0]; syy += m[i][1] * m[i][1]; sxy += m[i][0] * m[i][1]; }
    tr = (sxx + syy) / 2; de = Math.sqrt(Math.max(0, (sxx - syy) * (sxx - syy) / 4 + sxy * sxy));
    l1 = tr + de; l2 = Math.max(0, tr - de); th = .5 * Math.atan2(2 * sxy, sxx - syy) / RAD;
    return '<ellipse class="' + cls + '" cx="' + f1(c[0]) + '" cy="' + f1(c[1]) + '" rx="' + f1(Math.sqrt(l1)) + '" ry="' + f1(Math.sqrt(l2)) + '" transform="rotate(' + f1(th) + ' ' + f1(c[0]) + ' ' + f1(c[1]) + ')" opacity="' + op.toFixed(2) + '"' + (extra || '') + '/>';
  }
  function hull(pts) {                                                        // convex hull (monotone chain) of 2D points
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), lo = [], up = [], i;
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    for (i = 0; i < p.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    lo.pop(); up.pop();
    return lo.concat(up);
  }
  function poly(pts) { return 'M' + pts.map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join('L') + 'Z'; }
  function discPts(c, axis, r, cam) {
    var u1 = V.nrm(V.crs(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), u2 = V.crs(axis, u1), out = [], i, a;
    for (i = 0; i < 28; i++) { a = i / 28 * 2 * Math.PI; out.push(pj(V.add(c, V.add(V.mul(u1, r * Math.cos(a)), V.mul(u2, r * Math.sin(a)))), cam)); }
    return out;
  }
  function shapeSVG(sh, cam) {
    var a, b, pts, c;
    switch (sh.t) {
      case 'hull': pts = hull(sh.pts.map(function (p) { return pj(p, cam); })); return '<path class="sic-a-' + sh.cls + '" d="' + poly(pts) + '"/>';
      case 'line': a = pj(sh.a, cam); b = pj(sh.b, cam); return '<line class="sic-a-' + sh.cls + '" x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" stroke-width="' + (sh.w || 1) + '"/>';
      case 'disc': return '<path class="sic-a-' + sh.cls + '" d="' + poly(discPts(sh.c, sh.axis, sh.r, cam)) + '"/>';
      case 'ball': c = pj(sh.c, cam); return '<circle class="sic-a-' + sh.cls + '" cx="' + f1(c[0]) + '" cy="' + f1(c[1]) + '" r="' + f1(sh.r * cam.s) + '"/>';
      case 'cap': a = pj(sh.a, cam); b = pj(sh.b, cam); return '<path class="sic-a-' + sh.cls + '" d="' + capsule(a, b, sh.r * cam.s, sh.r * cam.s) + '"/>';
      default: return '';
    }
  }

  // ------------------------------------------------------------------ one picture
  var GROUPS = ['legL', 'legR', 'core', 'armL', 'armR'], BIAS = { legL: -.05, legR: -.05, core: 0, armL: .05, armR: .05 };
  function frameSVG(rig, cam, roles, opt) {
    opt = opt || {};
    var out = [], g, depth = {}, cnt = {}, k, order, mid, view = [cam.sn, 0, cam.c], ef = rig.P.ef != null ? rig.P.ef : .7, mult = .6 + .4 * ef, id, roleOrder = ['stab', 'help', 'main'], head, nose, hr;
    var parts = {}, mus = {}, behind = [], front = [];
    GROUPS.forEach(function (x) { parts[x] = []; mus[x] = []; depth[x] = 0; cnt[x] = 0; });
    rig.parts.forEach(function (pt) { parts[pt.g].push(pt); mid = pj(V.mul(V.add(pt.p0, pt.p1), .5), cam); depth[pt.g] += mid[2]; cnt[pt.g]++; });
    GROUPS.forEach(function (x) { depth[x] = (cnt[x] ? depth[x] / cnt[x] : 0) + BIAS[x]; });
    roleOrder.forEach(function (role) {
      for (id in roles) if (roles[id] === role) K.ellipsoids(id, rig).forEach(function (e) {
        var face = e.n ? V.dot(e.n, view) : 1, op = (role === 'main' ? .9 : role === 'help' ? .55 : 1) * (role === 'stab' ? 1 : mult) * (face >= -.15 ? 1 : .35);
        mus[e.g].push(ellipse(e, cam, 'sic-a-m ' + role, op));
      });
    });
    rig.props.forEach(function (sh) { (sh.cls === 'prop' || sh.cls === 'bench' || sh.cls === 'seat' || sh.cls === 'box' || sh.cls === 'rail' ? behind : front).push(shapeSVG(sh, cam)); });
    // the floor
    out.push('<line class="sic-a-floor" x1="0" y1="' + f1(cam.cy) + '" x2="' + W + '" y2="' + f1(cam.cy) + '"/>');
    out.push(behind.join(''));
    order = GROUPS.slice().sort(function (a, b) { return depth[a] - depth[b]; });
    head = pj(rig.head, cam); hr = rig.headR * cam.s;
    order.forEach(function (x) {
      var far = x !== 'core' && depth[x] < depth.core - .02;
      out.push('<g class="sic-a-g' + (far ? ' far' : '') + '">');
      parts[x].forEach(function (pt) { out.push('<path class="sic-a-b" d="' + partPath(pt, cam) + '"/>'); });
      if (x === 'core') {
        out.push('<circle class="sic-a-b" cx="' + f1(head[0]) + '" cy="' + f1(head[1]) + '" r="' + f1(hr) + '"/>');
        nose = pv(rig.R3 ? V.MV(rig.R3, [0, 0, 1]) : [0, 0, 1], cam);
        if (Math.abs(nose[0]) > .35) out.push('<circle class="sic-a-nose" cx="' + f1(head[0] + (nose[0] > 0 ? 1 : -1) * hr * 1.02) + '" cy="' + f1(head[1] + hr * .12) + '" r="' + f1(Math.max(1.6, hr * .16)) + '"/>');
      }
      out.push(mus[x].join(''));
      out.push('</g>');
    });
    out.push(front.join(''));
    return out.join('');
  }

  // ------------------------------------------------------------------ choosing the movement for an exercise
  function ctxOf(name) {
    var G = root.SICGUIDE, m = G && G.motion ? G.motion(name) : null, mods = m ? m.mods : [], roles = K.rolesOf(G && G.muscles ? G.muscles(name) : null);
    return { name: name, tpl: m && m.tpl, impl: m ? m.impl : 'none', mods: mods, mp: m ? m.mp : {}, fam: m ? m.fam : '', roles: roles, has: function (x) { return mods.indexOf(x) >= 0; } };
  }
  function specOf(c) {
    var fn = A.TPL[c.tpl] || A.TPL.generic, s;
    s = fn ? fn(c) : null;
    if (!s) s = { keys: [[0, 'ae=8 ak=8'], [.5, 'ae=30 ak=30']], dur: 5 };
    s.dur = s.dur || 5; s.view = s.view || 'side';
    return s;
  }

  // the camera that fits the whole movement from this side (so the picture does not jump about while it plays)
  function fit(spec, c, psi) {
    var cam = camOf(psi, 100, 0, 0), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, i, rig, pts, p, sc, w, h;
    function eat(q, r) { r = r || 0; x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); y0 = Math.min(y0, q[1] - r); y1 = Math.max(y1, q[1] + r); }
    for (i = 0; i < 24; i++) {
      rig = K.frame(spec, i / 24, c);
      rig.parts.forEach(function (pt) { eat(pj(pt.p0, cam), pt.a0 * 100); eat(pj(pt.p1, cam), pt.a1 * 100); });
      eat(pj(rig.head, cam), rig.headR * 100);
      rig.props.forEach(function (sh) {
        if (sh.t === 'hull') sh.pts.forEach(function (q) { eat(pj(q, cam)); });
        else if (sh.t === 'line') { eat(pj(sh.a, cam)); eat(pj(sh.b, cam)); }
        else if (sh.t === 'disc' || sh.t === 'ball') eat(pj(sh.c, cam), sh.r * 100);
        else if (sh.t === 'cap') { eat(pj(sh.a, cam), sh.r * 100); eat(pj(sh.b, cam), sh.r * 100); }
      });
    }
    y1 = Math.max(y1, 0);                                                   // the floor is always in the picture
    w = x1 - x0; h = y1 - y0;
    sc = Math.min((W - 40) / w, (HT - 34) / h) * 100;
    return camOf(psi, sc, W / 2 - (x0 + x1) / 2 * sc / 100, HT - 14 - y1 * sc / 100);
  }

  // ------------------------------------------------------------------ the player: SICANIM.mount(host, name) / SICANIM.unmount()
  var cur = null, FPS = 30;
  function captionAt(spec, t) { var c = spec.cap, i, out = ''; if (!c) return ''; for (i = 0; i < c.length; i++) if (t >= c[i][0]) out = c[i][1]; return out || c[0][1]; }
  function reduced() { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function viewName(v) { var i; for (i = 0; i < VIEWS.length; i++) if (VIEWS[i][0] === v) return VIEWS[i][1]; return 'Side'; }

  A.unmount = function () {
    if (!cur) return;
    cur.dead = true;
    if (cur.raf) root.cancelAnimationFrame(cur.raf);
    document.removeEventListener('visibilitychange', cur.vis);
    cur = null;
  };
  A.mount = function (host, name) {
    A.unmount();
    var c, spec, st, svg, cap, play, scrub, segV, segS, box;
    try { c = ctxOf(name); } catch (e) { c = null; }
    if (!c || !c.tpl || !A.TPL[c.tpl]) { host.innerHTML = '<p class="sic-anote">There is no animation for this exercise yet.</p>'; return false; }     // a custom exercise the guide does not know
    try { spec = specOf(c); } catch (e2) { host.innerHTML = '<p class="sic-anote">The animation could not be drawn for this exercise.</p>'; return false; }
    st = { name: name, c: c, spec: spec, view: spec.view || 'side', t: 0, speed: 1, playing: !reduced(), last: 0, cams: {}, acc: 0, dead: false };
    if (reduced()) st.t = .42;
    host.innerHTML = '<div class="sic-anim"><div class="sic-astage"><svg viewBox="0 0 ' + W + ' ' + HT + '" role="img" aria-label="Animation: ' + esc(name) + '"></svg></div>' +
      '<div class="sic-acap" data-cap></div>' +
      '<input type="range" class="sic-ascrub" min="0" max="1000" step="1" value="0" aria-label="Position in the repetition" data-scrub>' +
      '<div class="sic-actl"><div class="sic-arow"><button type="button" class="sic-aplay" data-play aria-label="Pause"><i class="fa-solid fa-pause"></i></button>' +
      '<div class="sic-aseg" role="group" aria-label="Speed" data-speed><button type="button" data-v=".5" aria-pressed="false">&frac12;&times;</button><button type="button" data-v="1" aria-pressed="true">1&times;</button><button type="button" data-v="2" aria-pressed="false">2&times;</button></div></div>' +
      '<div class="sic-arow"><div class="sic-aseg" role="group" aria-label="View from" data-views>' + VIEWS.map(function (v) { return '<button type="button" data-v="' + v[0] + '" aria-pressed="' + (v[0] === st.view) + '">' + v[1] + '</button>'; }).join('') + '</div></div></div>' +
      '<p class="sic-anote">Drawn by SIC as a simplified figure to show the movement and the muscles at work. Proportions and joint angles are approximate, not a medical model.</p></div>';
    svg = host.querySelector('svg'); cap = host.querySelector('[data-cap]'); play = host.querySelector('[data-play]'); scrub = host.querySelector('[data-scrub]'); segV = host.querySelector('[data-views]'); segS = host.querySelector('[data-speed]');
    function camFor() { var psi = VIEW[st.view] != null ? VIEW[st.view] : 90; if (!st.cams[st.view]) st.cams[st.view] = fit(spec, c, psi); return st.cams[st.view]; }
    function draw() {
      var rig = K.frame(spec, st.t, c), txt = captionAt(spec, st.t);
      svg.innerHTML = frameSVG(rig, camFor(), c.roles);
      if (cap.textContent !== txt) cap.textContent = txt;
      if (document.activeElement !== scrub) scrub.value = String(Math.round(st.t * 1000));
    }
    function setPlay(on) { st.playing = on; play.setAttribute('aria-label', on ? 'Pause' : 'Play'); play.innerHTML = '<i class="fa-solid ' + (on ? 'fa-pause' : 'fa-play') + '"></i>'; if (on) { st.last = 0; } }
    function tick(ts) {
      if (st.dead) return;
      st.raf = root.requestAnimationFrame(tick);
      if (!host.isConnected || !host.getClientRects().length) return;            // not on screen (another tab, window closed)
      if (!st.playing) return;
      if (!st.last) st.last = ts;
      var dt = ts - st.last;
      if (dt < 1000 / FPS - 2) return;
      st.last = ts;
      st.t = (st.t + Math.min(dt, 120) / (spec.dur * 1000) * st.speed) % 1;
      draw();
    }
    box = host.querySelector('.sic-anim');
    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (st.dead || !b || !box.contains(b)) return;
      if (b.hasAttribute('data-play')) setPlay(!st.playing);
      else if (b.parentNode === segV) { st.view = b.getAttribute('data-v'); [].forEach.call(segV.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw(); }
      else if (b.parentNode === segS) { st.speed = parseFloat(b.getAttribute('data-v')); [].forEach.call(segS.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }
    });
    scrub.addEventListener('input', function () { st.t = Math.min(.999, Math.max(0, parseInt(scrub.value, 10) / 1000)); if (st.playing) setPlay(false); draw(); });
    st.vis = function () { if (document.hidden) st.last = 0; };
    document.addEventListener('visibilitychange', st.vis);
    if (reduced()) setPlay(false);
    draw();
    st.raf = root.requestAnimationFrame(tick);
    cur = st;
    return true;
  };
  A.state = function () { return cur ? { name: cur.name, view: cur.view, t: cur.t, speed: cur.speed, playing: cur.playing, dur: cur.spec.dur } : null; };

  // ------------------------------------------------------------------ small loops (the thumbnail on every exercise card, v0.8.1)
  // SICANIM.mini(name) -> { n, dur, frame(i) } or null when the guide has no animation for the name. The pictures are drawn the first time they are asked for and kept,
  // so a loop costs nothing after its first lap; only the muscle the exercise is mainly for is lit (the full window shows the helpers too).
  var MINI = {}, MINI_N = 48;
  A.mini = function (name) {
    var k = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().toLowerCase(), m = MINI[k], c, spec, cam, roles = {}, id;
    if (!k) return null;
    if (m) return m.n ? m : null;
    MINI[k] = { n: 0 };
    try {
      c = ctxOf(name);
      if (!c || !c.tpl || !A.TPL[c.tpl]) return null;
      spec = specOf(c);
      cam = fit(spec, c, VIEW[spec.view] != null ? VIEW[spec.view] : 90);
      for (id in c.roles) if (c.roles[id] === 'main') roles[id] = 'main';
      m = MINI[k] = { n: MINI_N, dur: spec.dur || 5, cache: [] };
      m.frame = function (i) {
        i = ((Math.floor(i) % MINI_N) + MINI_N) % MINI_N;
        if (!m.cache[i]) m.cache[i] = frameSVG(K.frame(spec, i / MINI_N, c), cam, roles);
        return m.cache[i];
      };
      return m;
    } catch (e) { MINI[k] = { n: 0 }; return null; }
  };
  A.miniReset = function () { MINI = {}; HAS = {}; };
  A.miniReady = function (name) {                                                // is the loop already fitted and cached? (then drawing it costs nothing)
    var m = MINI[String(name == null ? '' : name).replace(/\s+/g, ' ').trim().toLowerCase()];
    return !!(m && m.n);
  };
  var HAS = {};
  A.has = function (name) {                                                      // does the guide have an animation for this name? (cheap: nothing is drawn or fitted)
    var k = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().toLowerCase(), c;
    if (!k) return false;
    if (HAS[k] != null) return HAS[k];
    try { c = ctxOf(name); HAS[k] = !!(c && c.tpl && A.TPL[c.tpl]); } catch (e) { HAS[k] = false; }
    return HAS[k];
  };

  A.ctxOf = ctxOf; A.specOf = specOf; A.frameSVG = frameSVG; A.fit = fit; A.VIEWS = VIEWS; A.size = { w: W, h: HT };
  A.svgAt = function (name, t, view) {                                         // one picture of an exercise, as SVG text (for tests and previews)
    var c = ctxOf(name), spec = specOf(c), psi = VIEW[view || spec.view] != null ? VIEW[view || spec.view] : 90, cam = fit(spec, c, psi), rig = K.frame(spec, t, c);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + HT + '">' + frameSVG(rig, cam, c.roles) + '</svg>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
