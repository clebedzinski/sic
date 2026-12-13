/* ============================================================================================
   SICATMO (v0.15.2): the Atmosphere engine. Twelve effects, any mix, each on a canvas of its own with its own filters:
     Snow, Rain, Ripples, Fire, Smoke (the original weather) and Lightning, Fall, Bloom, Meteors, Dizzy, Noise, CRT lines (the old "layers").
   Shared by the app (sic-atmo.js) and the floating panel window (overlay-wx.js), so both draw the very same pictures. It knows nothing about SIC's settings:
   whoever creates an engine hands it an `env`:
     { parent: element the canvases go into, fixed: true for the whole screen / false to fill the parent (the floating panel),
       size(): { w, h } in CSS pixels, state(): { on: { id: true }, f: { id: { hue, bri, con, sat, opa, int } } }, pal(): { light, acc: [r, g, b] } }
   Each effect has: hue 0..360, brightness / contrast 40..160, saturation 0..200, opacity 5..100 (all in %, normal is 100; hue 0) and strength int 1..3.
   One animation loop for all of them, no loop at all while nothing is on or the page is hidden. Flashing stays gentle (Lightning: at most one strike every 1.2 s)
   and the five moving layers (Lightning, Fall, Bloom, Meteors, Dizzy) are skipped when the phone asks for reduced motion (the five original weathers, Noise and CRT lines stay, as before).
   ============================================================================================ */
(function () {
  'use strict';
  var ALL = [
    { id: 'snow', label: 'Snow', icon: 'fa-snowflake', base: 1, help: 'Soft flakes drifting down.' },
    { id: 'rain', label: 'Rain', icon: 'fa-cloud-showers-heavy', base: 1, help: 'Rain with small splashes at the bottom.' },
    { id: 'ripples', label: 'Ripples', icon: 'fa-droplet', base: 1, help: 'Rings on the water. Tap anywhere to make a ripple.' },
    { id: 'fire', label: 'Fire', icon: 'fa-fire', base: 1, help: 'Flames along the bottom edge with drifting sparks.' },
    { id: 'smoke', label: 'Smoke', icon: 'fa-smog', base: 1, help: 'Slow, soft smoke.' },
    { id: 'lightning', label: 'Lightning', icon: 'fa-bolt', help: 'Now and then a soft flash and a bolt.' },
    { id: 'fall', label: 'Fall', icon: 'fa-leaf', help: 'Leaves drifting down.' },
    { id: 'bloom', label: 'Bloom', icon: 'fa-sun', help: 'Slow, soft glows in your accent colour.' },
    { id: 'meteors', label: 'Meteors', icon: 'fa-meteor', help: 'Streaks across the screen.' },
    { id: 'dizzy', label: 'Dizzy', icon: 'fa-spinner', help: 'A slow, faint swirl.' },
    { id: 'noise', label: 'Noise', icon: 'fa-border-none', still: 1, help: 'Film grain.' },
    { id: 'crt', label: 'CRT lines', icon: 'fa-bars-staggered', still: 1, help: 'Scanlines like an old tube screen (also found by searching CVT).' }
  ];
  var FIELDS = [['hue', 'Hue', 0, 360, 0, 5, '°'], ['bri', 'Brightness', 40, 160, 100, 5, '%'], ['con', 'Contrast', 40, 160, 100, 5, '%'], ['sat', 'Saturation', 0, 200, 100, 5, '%'], ['opa', 'Opacity', 5, 100, 100, 5, '%']];
  var BYID = {}; ALL.forEach(function (a) { BYID[a.id] = a; });
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  // a state object of any shape in, a complete one out (every effect has all six numbers, in range)
  function norm(st) {
    var out = { on: {}, f: {} }, on = (st && st.on) || {}, f = (st && st.f) || {};
    ALL.forEach(function (a) {
      var src = f[a.id] || {}, o = {};
      out.on[a.id] = !!on[a.id];
      FIELDS.forEach(function (x) { o[x[0]] = Math.round(Math.max(x[2], Math.min(x[3], num(src[x[0]], x[4])))); });
      o.int = Math.max(1, Math.min(3, Math.round(num(src.int, 2))));
      out.f[a.id] = o;
    });
    return out;
  }
  function filterOf(o) {
    var p = [];
    if (o.hue) p.push('hue-rotate(' + o.hue + 'deg)');
    if (o.bri !== 100) p.push('brightness(' + o.bri + '%)');
    if (o.con !== 100) p.push('contrast(' + o.con + '%)');
    if (o.sat !== 100) p.push('saturate(' + o.sat + '%)');
    return p.join(' ');
  }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var PAL = { light: false, acc: [245, 158, 11], snow: '255,255,255', rain: '174,200,235', ripple: { r: 245, g: 158, b: 11 }, smoke: '215,220,230' };
  var SPR = {};                                                               // soft sprites (fire, smoke), made once and shared
  var C = null;                                                               // the effect being drawn right now: its canvas, size, particles and little bits of state
  function dark() { return !PAL.light; }
  function accent() { return PAL.acc; }
  function setPal(p) {
    var light = !!(p && p.light), a = (p && p.acc && p.acc.length === 3) ? p.acc : [245, 158, 11];
    PAL = { light: light, acc: a, snow: light ? '110,140,185' : '255,255,255', rain: light ? '70,100,150' : '174,200,235', ripple: { r: a[0], g: a[1], b: a[2] }, smoke: light ? '70,70,80' : '215,220,230' };
  }

  // ---- the five original weather types (ported from the app's own engine)
  function makeSprite(size, stops) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach((s) => grad.addColorStop(s[0], s[1]));
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }


    var FX_EFFECTS = {
      // ---------- SNOW ----------
      snow: {
        count() { return [45, 100, 190][C.int - 1]; },
        make(randomY) {
          const r = 1 + Math.random() * 2.8;
          return { x: Math.random() * C.w, y: randomY ? Math.random() * C.h : -8 - Math.random() * 30, r, vy: 22 + r * 13 + Math.random() * 18, ph: Math.random() * 6.283, sw: 0.5 + Math.random() * 1.1, amp: 6 + Math.random() * 20, a: 0.4 + Math.random() * 0.55 };
        },
        init() { C.parts = []; const n = this.count(); for (let i = 0; i < n; i++) C.parts.push(this.make(true)); },
        frame(dt) {
          const ctx = C.ctx;
          ctx.fillStyle = 'rgb(' + PAL.snow + ')';
          for (let i = 0; i < C.parts.length; i++) {
            const p = C.parts[i];
            p.y += p.vy * dt; p.ph += p.sw * dt; p.x += 8 * dt;
            if (p.y > C.h + 8) { C.parts[i] = this.make(false); continue; }
            if (p.x > C.w + 20) p.x = -20;
            ctx.globalAlpha = p.a;
            ctx.beginPath();
            ctx.arc(p.x + Math.sin(p.ph) * p.amp, p.y, p.r, 0, 6.2832);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      },

      // ---------- RAIN ----------
      rain: {
        count() { return [55, 120, 230][C.int - 1]; },
        make(randomY) {
          const layer = Math.floor(Math.random() * 3);
          const speed = [520, 760, 1000][layer] * (0.88 + Math.random() * 0.24);
          const len = [8, 13, 19][layer] * (0.8 + Math.random() * 0.5);
          const vx = speed * -0.16, vy = speed;
          const norm = Math.sqrt(vx * vx + vy * vy);
          return { x: Math.random() * (C.w + 80), y: randomY ? Math.random() * C.h : -30 - Math.random() * 120, layer, vx, vy, dx: vx / norm * len, dy: vy / norm * len };
        },
        init() { C.parts = []; C.extra = []; const n = this.count(); for (let i = 0; i < n; i++) C.parts.push(this.make(true)); },
        frame(dt) {
          const ctx = C.ctx, rgb = PAL.rain;
          const layers = [[], [], []];
          for (let i = 0; i < C.parts.length; i++) {
            const p = C.parts[i];
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.y > C.h) {
              if (Math.random() < 0.3 && C.extra.length < 60) C.extra.push({ x: p.x, y: C.h - 2, age: 0, life: 0.35 + Math.random() * 0.15 });
              C.parts[i] = this.make(false);
              continue;
            }
            layers[p.layer].push(p);
          }
          ctx.lineCap = 'round';
          const alphas = [0.22, 0.36, 0.5], widths = [0.8, 1.1, 1.5];
          for (let l = 0; l < 3; l++) {
            ctx.strokeStyle = 'rgba(' + rgb + ',' + alphas[l] + ')';
            ctx.lineWidth = widths[l];
            ctx.beginPath();
            for (let j = 0; j < layers[l].length; j++) {
              const p = layers[l][j];
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x - p.dx, p.y - p.dy);
            }
            ctx.stroke();
          }
          ctx.lineWidth = 1;
          for (let i = C.extra.length - 1; i >= 0; i--) {
            const s = C.extra[i];
            s.age += dt;
            if (s.age >= s.life) { C.extra.splice(i, 1); continue; }
            const t = s.age / s.life;
            ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.5 * (1 - t)) + ')';
            ctx.beginPath();
            ctx.arc(s.x, s.y, 1 + t * 7, Math.PI, 0);
            ctx.stroke();
          }
        }
      },

      // ---------- RIPPLES ----------
      ripples: {
        init() { C.parts = []; C.acc = 0; for (let i = 0; i < 3; i++) this.spawn(); },
        spawn(x, y, big) {
          if (C.parts.length > 45) C.parts.shift();
          C.parts.push({
            x: x != null ? x : Math.random() * C.w,
            y: y != null ? y : Math.random() * C.h,
            r: 0,
            max: big ? 120 + Math.random() * 60 : 45 + Math.random() * 85,
            sp: big ? 110 : 38 + Math.random() * 34
          });
        },
        frame(dt) {
          const ctx = C.ctx, c = PAL.ripple;
          C.acc += dt * [0.9, 1.7, 3][C.int - 1];
          while (C.acc >= 1) { C.acc -= 1; this.spawn(); }
          ctx.strokeStyle = 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')';
          ctx.lineWidth = 1.6;
          for (let i = C.parts.length - 1; i >= 0; i--) {
            const p = C.parts[i];
            p.r += p.sp * dt;
            const t = p.r / p.max;
            if (t >= 1) { C.parts.splice(i, 1); continue; }
            for (let k = 0; k < 3; k++) {
              const rr = p.r - k * p.max * 0.13;
              if (rr <= 0) continue;
              ctx.globalAlpha = Math.max(0, (1 - t) * (1 - k * 0.3)) * 0.7;
              ctx.beginPath();
              ctx.arc(p.x, p.y, rr, 0, 6.2832);
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        }
      },

      // ---------- FIRE ----------
      fire: {
        sprite(i) {
          const key = 'fire' + i;
          if (!SPR[key]) {
            const stops = [[255, 245, 170], [255, 175, 45], [235, 85, 20], [110, 30, 10]];
            const seg = (i / 7) * 3;
            const idx = Math.min(2, Math.floor(seg)), f = seg - idx;
            const a = stops[idx], b = stops[idx + 1];
            const col = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f].map(Math.round).join(',');
            SPR[key] = makeSprite(64, [[0, 'rgba(' + col + ',0.95)'], [0.35, 'rgba(' + col + ',0.55)'], [1, 'rgba(' + col + ',0)']]);
          }
          return SPR[key];
        },
        init() { C.parts = []; C.extra = []; C.acc = 0; },
        frame(dt) {
          const ctx = C.ctx, I = C.int;
          // warm glow along the bottom edge
          const gh = C.h * (0.14 + 0.05 * I);
          const g = ctx.createLinearGradient(0, C.h, 0, C.h - gh);
          g.addColorStop(0, 'rgba(255,90,20,' + (0.14 + 0.05 * I) + ')');
          g.addColorStop(1, 'rgba(255,90,20,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, C.h - gh, C.w, gh);

          C.acc += dt * [60, 115, 200][I - 1] * Math.min(3, C.w / 400);
          while (C.acc >= 1) {
            C.acc -= 1;
            C.parts.push({ x: Math.random() * C.w, y: C.h + 6, vx: (Math.random() - 0.5) * 26, vy: -(70 + Math.random() * 90) * (0.85 + 0.15 * I), life: 0.7 + Math.random() * 0.9, age: 0, size: 24 + Math.random() * 34, ph: Math.random() * 6.283 });
            if (Math.random() < 0.1) C.extra.push({ x: Math.random() * C.w, y: C.h, vx: (Math.random() - 0.5) * 40, vy: -(80 + Math.random() * 120), life: 1.8 + Math.random() * 1.8, age: 0, r: 0.8 + Math.random() * 1.6, ph: Math.random() * 6.283 });
          }

          ctx.globalCompositeOperation = 'lighter';
          for (let i = C.parts.length - 1; i >= 0; i--) {
            const p = C.parts[i];
            p.age += dt;
            const t = p.age / p.life;
            if (t >= 1) { C.parts.splice(i, 1); continue; }
            p.y += p.vy * dt;
            p.x += p.vx * dt + Math.sin(p.age * 7 + p.ph) * 22 * dt;
            const s = p.size * (1 - 0.72 * t);
            const a = (t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88) * 0.5;
            ctx.globalAlpha = Math.max(0, a);
            ctx.drawImage(this.sprite(Math.min(7, Math.floor(t * 8))), p.x - s, p.y - s, s * 2, s * 2);
          }

          ctx.globalAlpha = 1;
          for (let i = C.extra.length - 1; i >= 0; i--) {
            const e = C.extra[i];
            e.age += dt;
            const t = e.age / e.life;
            if (t >= 1) { C.extra.splice(i, 1); continue; }
            e.y += e.vy * dt;
            e.x += e.vx * dt + Math.sin(e.age * 5 + e.ph) * 14 * dt;
            ctx.globalAlpha = (1 - t) * (0.6 + 0.4 * Math.sin(e.age * 18 + e.ph));
            ctx.fillStyle = 'rgb(255,' + Math.round(190 - 100 * t) + ',60)';
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.r, 0, 6.2832);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
      },

      // ---------- SMOKE ----------
      smoke: {
        sprite() {
          const key = 'smoke' + (PAL.light ? 'L' : 'D');
          if (!SPR[key]) {
            const c = PAL.smoke;
            SPR[key] = makeSprite(128, [[0, 'rgba(' + c + ',0.9)'], [0.45, 'rgba(' + c + ',0.45)'], [1, 'rgba(' + c + ',0)']]);
          }
          return SPR[key];
        },
        make() {
          return { x: Math.random() * C.w, y: C.h + 40, vx: (Math.random() - 0.3) * 16, vy: -(30 + Math.random() * 40), size0: 28 + Math.random() * 30, grow: 8 + Math.random() * 12, life: 5 + Math.random() * 4, age: 0, maxA: 0.1 + Math.random() * 0.06 };
        },
        init() {
          C.parts = []; C.acc = 0;
          for (let i = 0; i < 6; i++) {
            const p = this.make();
            p.age = Math.random() * p.life * 0.8;
            p.y -= p.age * Math.abs(p.vy);
            C.parts.push(p);
          }
        },
        frame(dt) {
          const ctx = C.ctx, I = C.int;
          C.acc += dt * [3.5, 7, 12][I - 1] * Math.min(3, C.w / 400);
          while (C.acc >= 1) { C.acc -= 1; C.parts.push(this.make()); }
          const spr = this.sprite();
          const gain = [0.7, 1, 1.4][I - 1];
          for (let i = C.parts.length - 1; i >= 0; i--) {
            const p = C.parts[i];
            p.age += dt;
            const t = p.age / p.life;
            if (t >= 1) { C.parts.splice(i, 1); continue; }
            p.x += p.vx * dt + Math.sin(p.age * 0.9 + p.x * 0.01) * 6 * dt;
            p.y += p.vy * dt;
            const s = p.size0 + p.grow * p.age;
            ctx.globalAlpha = Math.sin(Math.PI * t) * p.maxA * gain;
            ctx.drawImage(spr, p.x - s, p.y - s, s * 2, s * 2);
          }
          ctx.globalAlpha = 1;
        }
      }
    };

  // ---- the seven layers
  var EFFECTS = {
    // ---- lightning: a soft flash (two pulses at most), a branching bolt that fades; never more than one strike every 2.5 s
    lightning: {
      init: function () { C.st.lg = { next: rnd(1.5, 4), flash: 0, pulse2: 0, bolt: null, boltAge: 0 }; },
      frame: function (ctx, dt) {
        var L = C.st.lg || (C.st.lg = { next: 3, flash: 0, pulse2: 0, bolt: null, boltAge: 0 }), I = C.int;
        L.next -= dt;
        if (L.next <= 0) { L.next = rnd(2.5, 9) / (0.7 + I * 0.35); EFFECTS.lightning.strike(); }
        var d = dark();
        if (L.flash > 0) { ctx.fillStyle = d ? 'rgba(200,215,255,' + (L.flash * 0.22) + ')' : 'rgba(255,255,255,' + (L.flash * 0.35) + ')'; ctx.fillRect(0, 0, C.w, C.h); L.flash = Math.max(0, L.flash - dt * 3.2); }
        if (L.pulse2 > 0) { L.pulse2 -= dt; if (L.pulse2 <= 0) L.flash = Math.max(L.flash, 0.6); }
        if (L.bolt) {
          L.boltAge += dt; var al = Math.max(0, 1 - L.boltAge / 0.55);
          if (al <= 0) L.bolt = null;
          else {
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            L.bolt.forEach(function (seg) {
              ctx.strokeStyle = 'rgba(190,210,255,' + (al * 0.35 * seg.w) + ')'; ctx.lineWidth = 5 * seg.w; ctx.beginPath(); seg.p.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
              ctx.strokeStyle = 'rgba(255,255,255,' + (al * 0.9 * seg.w) + ')'; ctx.lineWidth = 1.6 * seg.w; ctx.stroke();
            });
          }
        }
      },
      strike: function () {
        var L = C.st.lg; if (!L) return;
        if (L.flash > 0.2 || C.t - (L.last == null ? -9 : L.last) < 1.2) return;   // never stack flashes: a strike (one flash, maybe a second pulse) at most every 1.2 s
        L.last = C.t;
        var x = rnd(C.w * 0.15, C.w * 0.85), y = 0, segs = [], main = [[x, y]], len = rnd(C.h * 0.45, C.h * 0.8);
        while (y < len) { y += rnd(14, 34); x += rnd(-22, 22); main.push([x, y]); }
        segs.push({ p: main, w: 1 });
        for (var i = 2; i < main.length - 2; i++) if (Math.random() < 0.22) { var b = [main[i]], bx = main[i][0], by = main[i][1], dir = Math.random() < 0.5 ? -1 : 1; for (var j = 0; j < 4; j++) { bx += dir * rnd(8, 22); by += rnd(8, 20); b.push([bx, by]); } segs.push({ p: b, w: 0.55 }); }
        L.bolt = segs; L.boltAge = 0; L.flash = 0.8; L.pulse2 = Math.random() < 0.5 ? rnd(0.09, 0.16) : 0;
      }
    },

    // ---- fall: leaves
    fall: {
      init: function () { var n = [10, 18, 30][C.int - 1], a = []; for (var i = 0; i < n; i++) a.push(EFFECTS.fall.make(true)); C.st.fall = a; },
      make: function (rand) {
        var cols = dark() ? ['224,142,52', '201,96,40', '170,70,35', '214,176,70', '150,60,45'] : ['176,96,24', '160,64,28', '128,52,30', '168,132,30', '120,50,40'];
        return { x: rnd(-20, C.w + 20), y: rand ? rnd(0, C.h) : rnd(-60, -10), s: rnd(5, 10), vy: rnd(28, 58), sw: rnd(14, 36), ph: rnd(0, 6.28), sp: rnd(0.8, 1.8), rot: rnd(0, 6.28), rv: rnd(-1.6, 1.6), c: cols[Math.floor(Math.random() * cols.length)], a: rnd(0.55, 0.9) };
      },
      frame: function (ctx, dt) {
        var a = C.st.fall || []; var i, p;
        for (i = 0; i < a.length; i++) {
          p = a[i]; p.y += p.vy * dt; p.ph += p.sp * dt; p.rot += p.rv * dt;
          if (p.y > C.h + 20) { a[i] = EFFECTS.fall.make(false); continue; }
          var x = p.x + Math.sin(p.ph) * p.sw;
          ctx.save(); ctx.translate(x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = p.a;
          ctx.fillStyle = 'rgb(' + p.c + ')'; ctx.beginPath(); ctx.moveTo(0, -p.s); ctx.quadraticCurveTo(p.s * 0.9, -p.s * 0.2, 0, p.s); ctx.quadraticCurveTo(-p.s * 0.9, -p.s * 0.2, 0, -p.s); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0, -p.s); ctx.lineTo(0, p.s); ctx.stroke();
          ctx.restore();
        }
      }
    },

    // ---- bloom: big soft glows that drift and breathe
    bloom: {
      init: function () { var n = [3, 5, 7][C.int - 1], a = []; for (var i = 0; i < n; i++) a.push({ x: rnd(0, C.w), y: rnd(0, C.h), r: rnd(C.w * 0.35, C.w * 0.7), vx: rnd(-9, 9), vy: rnd(-7, 7), ph: rnd(0, 6.28), sp: rnd(0.25, 0.6), hue: rnd(-18, 18) }); C.st.bloom = a; },
      frame: function (ctx, dt) {
        var a = C.st.bloom || [], c = accent(), d = dark(), i, p, al, g;
        ctx.globalCompositeOperation = d ? 'lighter' : 'source-over';
        for (i = 0; i < a.length; i++) {
          p = a[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.ph += p.sp * dt;
          if (p.x < -p.r * 0.3 || p.x > C.w + p.r * 0.3) p.vx = -p.vx; if (p.y < -p.r * 0.3 || p.y > C.h + p.r * 0.3) p.vy = -p.vy;
          al = (0.5 + 0.5 * Math.sin(p.ph)) * (d ? 0.16 : 0.12) + 0.03;
          g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + al + ')'); g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
          ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        }
      }
    },

    // ---- meteors: streaks with a fading tail
    meteors: {
      init: function () { C.st.met = { list: [], next: 0.4 }; },
      frame: function (ctx, dt) {
        var M = C.st.met || (C.st.met = { list: [], next: 0.4 }), I = C.int, d = dark(), i, m, hd;
        M.next -= dt;
        if (M.next <= 0 && M.list.length < 2 + I * 2) { M.next = rnd(0.5, 2.2) / (0.6 + I * 0.4); var sp = rnd(520, 900), an = rnd(0.5, 0.9); M.list.push({ x: rnd(C.w * 0.1, C.w * 1.1), y: rnd(-40, C.h * 0.3), vx: -Math.cos(an) * sp, vy: Math.sin(an) * sp, len: rnd(70, 150), life: 0, max: rnd(0.7, 1.3) }); }
        ctx.lineCap = 'round';
        for (i = M.list.length - 1; i >= 0; i--) {
          m = M.list[i]; m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt;
          if (m.life > m.max || m.y > C.h + 50 || m.x < -50) { M.list.splice(i, 1); continue; }
          var fade = Math.min(1, m.life / 0.12) * Math.min(1, (m.max - m.life) / 0.25), nx = m.vx / Math.hypot(m.vx, m.vy), ny = m.vy / Math.hypot(m.vx, m.vy);
          var tx = m.x - nx * m.len, ty = m.y - ny * m.len, g = ctx.createLinearGradient(m.x, m.y, tx, ty), rgb = d ? '255,255,255' : '60,70,110';
          g.addColorStop(0, 'rgba(' + rgb + ',' + (0.85 * fade) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
          ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
          ctx.fillStyle = 'rgba(' + rgb + ',' + (0.9 * fade) + ')'; ctx.beginPath(); ctx.arc(m.x, m.y, 2, 0, 6.2832); ctx.fill();
        }
      }
    },

    // ---- dizzy: a slow rotating swirl of faint arcs, the colour wandering around the accent
    dizzy: {
      init: function () { C.st.dz = { a: 0 }; },
      frame: function (ctx, dt) {
        var Z = C.st.dz || (C.st.dz = { a: 0 }), I = C.int, c = accent(), d = dark(), cx = C.w / 2, cy = C.h / 2, R = Math.hypot(C.w, C.h) / 2, n = 7 + I * 3, i, k;
        Z.a += dt * (0.18 + I * 0.07);
        ctx.translate(cx, cy);
        ctx.lineCap = 'round';
        for (i = 0; i < n; i++) {
          var r0 = R * (i + 1) / n, sh = Math.sin(Z.a * 1.3 + i) * 40;
          ctx.strokeStyle = 'rgba(' + Math.max(0, Math.min(255, c[0] + sh)) + ',' + Math.max(0, Math.min(255, c[1] - sh * 0.5)) + ',' + Math.max(0, Math.min(255, c[2] + sh)) + ',' + (d ? 0.10 : 0.09) + ')';
          ctx.lineWidth = 6 + i * 1.6;
          ctx.beginPath(); ctx.arc(0, 0, r0, Z.a * (i % 2 ? -1 : 1) + i, Z.a * (i % 2 ? -1 : 1) + i + 2.2); ctx.stroke();
        }
      }
    },

    // ---- noise: film grain (a small tile re-made about 12 times a second, or once when motion is reduced)
    noise: {
      init: function () { C.grain = null; C.grainAt = 0; },
      frame: function (ctx, dt) {
        var I = C.int, tile = 96, now = C.t;
        if (!C.grain) { C.grain = document.createElement('canvas'); C.grain.width = C.grain.height = tile; C.grainAt = -1; }
        if ((reduced() ? C.grainAt < 0 : now - C.grainAt > 0.083)) {
          var g = C.grain.getContext('2d'), im = g.createImageData(tile, tile), d = im.data, i, v, strength = [26, 42, 64][I - 1];
          for (i = 0; i < d.length; i += 4) { v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.random() * strength; }
          g.putImageData(im, 0, 0); C.grainAt = now;
        }
        var pat = ctx.createPattern(C.grain, 'repeat'); ctx.save(); ctx.translate(Math.floor(Math.random() * tile), Math.floor(Math.random() * tile)); ctx.fillStyle = pat; ctx.fillRect(-tile, -tile, C.w + tile * 2, C.h + tile * 2); ctx.restore();
      }
    },

    // ---- CRT lines: scanlines and a slow rolling brighter band
    crt: {
      init: function () { C.crtPat = null; },
      frame: function (ctx, dt) {
        var I = C.int, d = dark();
        if (!C.crtPat) { var t = document.createElement('canvas'); t.width = 4; t.height = 3; var g = t.getContext('2d'); g.fillStyle = 'rgba(0,0,0,1)'; g.fillRect(0, 2, 4, 1); C.crtPat = t; }
        ctx.globalAlpha = [0.12, 0.2, 0.3][I - 1] * (d ? 1 : 0.7);
        ctx.fillStyle = ctx.createPattern(C.crtPat, 'repeat'); ctx.fillRect(0, 0, C.w, C.h);
        ctx.globalAlpha = 1;
        if (!reduced()) {
          var y = ((C.t * 55) % (C.h + 160)) - 80, gr = ctx.createLinearGradient(0, y - 70, 0, y + 70);
          gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + (d ? 0.05 : 0.03) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = gr; ctx.fillRect(0, y - 70, C.w, 140);
        }
        // a faint dark vignette at the edges, like a curved tube
        var vg = ctx.createRadialGradient(C.w / 2, C.h / 2, Math.min(C.w, C.h) * 0.5, C.w / 2, C.h / 2, Math.hypot(C.w, C.h) * 0.62);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + [0.18, 0.28, 0.4][I - 1] + ')'); ctx.fillStyle = vg; ctx.fillRect(0, 0, C.w, C.h);
      }
    }
  };

  var STILL = {}; ALL.forEach(function (a) { if (a.still) STILL[a.id] = 1; });

  function create(env) {
    var E = { inst: {}, running: false, raf: 0, last: 0, n: 0 };
    function ids() {
      var st = norm(env.state()), out = [], rm = reduced();
      ALL.forEach(function (a) { if (st.on[a.id] && !(rm && !a.still && !a.base)) out.push(a.id); });          // with reduced motion the five original weathers still run (they always did); the five moving layers pause
      return { st: st, ids: out };
    }
    function make(id) {
      var c = document.createElement('canvas');
      c.className = 'sic-atmo-cv'; c.setAttribute('aria-hidden', 'true'); c.setAttribute('data-fx', id);
      c.style.cssText = 'position:' + (env.fixed ? 'fixed' : 'absolute') + ';left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:' + (BYID[id].base ? 20 : 21) + ';display:block';
      env.parent.appendChild(c);
      return { id: id, canvas: c, ctx: c.getContext('2d'), w: 0, h: 0, k: 1, parts: [], extra: [], acc: 0, st: {}, t: 0, grain: null, grainAt: 0, crtPat: null, int: 2, sig: '' };
    }
    function size(i, n) {
      var sz = env.size(), w = Math.max(1, Math.round(sz.w)), h = Math.max(1, Math.round(sz.h));
      var q = n > 6 ? 0.6 : n > 3 ? 0.8 : 1, k = (i.id === 'fire' || i.id === 'smoke') ? 0.5 : BYID[i.id].base ? Math.min(window.devicePixelRatio || 1, 2) : 0.75;
      k *= q; i.w = w; i.h = h; i.k = k;
      i.canvas.width = Math.max(1, Math.round(w * k)); i.canvas.height = Math.max(1, Math.round(h * k));
      i.ctx.setTransform(k, 0, 0, k, 0, 0);
    }
    function refresh() {
      var r = ids(), st = r.st, keep = {}, hasNew = false;
      setPal(env.pal ? env.pal() : null);
      r.ids.forEach(function (id) {
        var i = E.inst[id], f = st.f[id], sz = env.size(), sig;
        keep[id] = 1;
        if (!i) { i = E.inst[id] = make(id); }
        i.int = f.int;
        sig = [Math.round(sz.w), Math.round(sz.h), f.int, PAL.light ? 1 : 0, r.ids.length > 6 ? 2 : r.ids.length > 3 ? 1 : 0].join(',');
        if (i.sig !== sig) {
          i.sig = sig; size(i, r.ids.length); i.parts = []; i.extra = []; i.acc = 0; i.st = {}; i.t = 0; i.grain = null; i.crtPat = null; hasNew = true;
          C = i; try { (BYID[id].base ? FX_EFFECTS[id] : EFFECTS[id]).init(); } catch (e) { try { console.error('[atmo] init ' + id, e); } catch (x) {} }
        }
        i.canvas.style.filter = filterOf(f);
        i.canvas.style.opacity = f.opa < 100 ? String(f.opa / 100) : '';
      });
      Object.keys(E.inst).forEach(function (id) { if (!keep[id]) { try { E.inst[id].canvas.parentNode.removeChild(E.inst[id].canvas); } catch (e) {} delete E.inst[id]; } });
      E.n = r.ids.length;
      if (!E.n) { stop(); return; }
      if (!document.hidden && !E.running) start();
    }
    function start() { if (E.running) return; E.running = true; E.last = performance.now(); E.raf = requestAnimationFrame(frame); }
    function stop() { E.running = false; if (E.raf) cancelAnimationFrame(E.raf); E.raf = 0; }
    function frame(ts) {
      if (!E.running) return;
      E.raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, Math.max(0.001, (ts - E.last) / 1000)), id, i, ctx;
      E.last = ts;
      for (id in E.inst) {
        i = E.inst[id]; C = i; ctx = i.ctx; i.t += dt;
        try {
          ctx.setTransform(i.k, 0, 0, i.k, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, i.w, i.h);
          if (BYID[id].base) FX_EFFECTS[id].frame(dt); else { ctx.save(); EFFECTS[id].frame(ctx, dt); ctx.restore(); }
        } catch (e) { try { console.error('[atmo] ' + id, e); } catch (x) {} }
      }
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (E.n) start(); });
    return {
      refresh: refresh, stop: stop,
      running: function () { return E.running; },
      active: function () { return Object.keys(E.inst); },
      canvas: function (id) { return E.inst[id] ? E.inst[id].canvas : null; },
      ripple: function (x, y) { var i = E.inst.ripples; if (!i || !E.running) return; var r = env.parent.getBoundingClientRect(); C = i; FX_EFFECTS.ripples.spawn(env.fixed ? x : x - r.left, env.fixed ? y : y - r.top, true); },
      strike: function () { var i = E.inst.lightning; if (i) { C = i; EFFECTS.lightning.strike(); } }
    };
  }

  window.SICATMO = { list: ALL, fields: FIELDS, byId: BYID, norm: norm, filterOf: filterOf, create: create };
})();
