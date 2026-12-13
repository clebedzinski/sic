/* SIC mini-confetti: tiny offline stand-in for canvas-confetti.
   confetti({particleCount, spread, angle, startVelocity, origin:{x,y}, colors, scalar, gravity, ticks}) */
(function () {
  'use strict';
  var cv = null, g = null, parts = [], raf = 0, W = 0, H = 0;
  var DEFAULT_COLORS = ['#26ccff', '#a25afd', '#ff5e7e', '#88ff5a', '#fcff42', '#ffa62d', '#ff36ff'];

  function resize() {
    var d = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    g.setTransform(d, 0, 0, d, 0, 0);
  }

  function ensure() {
    if (cv) return;
    cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.appendChild(cv);
    g = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function step() {
    g.clearRect(0, 0, W, H);
    var alive = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.vx *= p.decay; p.vy *= p.decay;
      p.vy += p.gravity;
      p.x += p.vx; p.y += p.vy;
      p.rot += p.vr; p.tick++;
      var life = 1 - p.tick / p.ticks;
      if (life <= 0 || p.y > H + 30) continue;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.globalAlpha = Math.min(1, life * 2.5);
      g.fillStyle = p.color;
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.restore();
      alive.push(p);
    }
    parts = alive;
    if (parts.length) { raf = requestAnimationFrame(step); }
    else { raf = 0; g.clearRect(0, 0, W, H); }
  }

  window.confetti = function (o) {
    o = o || {};
    ensure();
    var n = o.particleCount == null ? 50 : o.particleCount;
    var spread = (o.spread == null ? 45 : o.spread) * Math.PI / 180;
    var angle = (o.angle == null ? 90 : o.angle) * Math.PI / 180;
    var sv = o.startVelocity == null ? 45 : o.startVelocity;
    var org = o.origin || {};
    var ox = (org.x == null ? 0.5 : org.x) * W, oy = (org.y == null ? 0.5 : org.y) * H;
    var colors = o.colors && o.colors.length ? o.colors : DEFAULT_COLORS;
    var sc = o.scalar || 1, grav = o.gravity == null ? 1 : o.gravity, ticks = o.ticks || 200;
    for (var i = 0; i < n; i++) {
      var a = angle + (Math.random() - 0.5) * spread;
      var v = sv * (0.55 + Math.random() * 0.45);
      parts.push({
        x: ox, y: oy, vx: Math.cos(a) * v, vy: -Math.sin(a) * v,
        w: (6 + Math.random() * 6) * sc, h: (4 + Math.random() * 5) * sc,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
        color: colors[i % colors.length], decay: 0.9, gravity: grav,
        tick: Math.floor(Math.random() * 20), ticks: ticks
      });
    }
    if (!raf) raf = requestAnimationFrame(step);
    return null;
  };
})();
