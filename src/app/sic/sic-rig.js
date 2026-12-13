/* ============================================================================================
   Sics's rig (v0.18.0): his animations are played frame by frame on a canvas, so SIC can draw on him in step with every frame.
     - Faces on his visor: happy, proud, smug, worried, sleepy, surprised, love (heart eyes), angry, sad, wink, dizzy, thinking (a spinner),
       glitch, talking (the mouth follows his voice) and glances (his eyes look at your finger, a new message, the button he's about to press).
       His own painted face stays when nothing is going on; a face switches his visor screen over, like a robot would.
     - Things he holds or wears: a whistle, a clipboard, a stopwatch, a coffee mug, a tiny dumbbell, a game controller, a headset;
       sweatbands, a headband, shades, a gold visor rim, a cape, a crown (unlocked by training: Meet Sics, in Settings).
     - Thruster flames that flare when he flies.
   Frames come from his three animated pictures through the browser's ImageDecoder; where that is missing he keeps the old moving picture
   and holds still (the still picture) while he shows a face. Where his face sits in each frame comes from tools/make_rig.py (sic-rig-data.js).
   SIC.rig: { on, play(kind), face(name, ms), glance(x, y, ms), prop(name, ms), hold(name, on), wear(list), talk(on), flare(ms), draw(), FACES }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  SIC.cfg.def('coachRig', true); SIC.cfg.def('sicsWear', []);
  var W = 240, H = 291, D = SIC.rigData || { still: { cx: 126.5, cy: 106.7 }, anims: {} };
  var CX = D.still.cx, CY = D.still.cy;
  var R = { on: false, canvas: null, ctx: null, anim: 'idle', frame: 0, t0: 0, last: null, dec: {}, busy: false, raf: 0, face: '', faceUntil: 0, faceT0: 0,
    gx: 0, gy: 0, glanceUntil: 0, blinkAt: 0, blinkUntil: 0, props: {}, held: {}, wear: [], talk: false, flareUntil: 0, still: null, fallback: false, dirty: true, prevFace: '' };
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function now() { return performance.now(); }
  function bob() { return document.querySelector('#sicCoach .sic-co-sics .bob'); }
  function flipped() { var fl = document.querySelector('#sicCoach .sic-co-sics .fl'); return !!(fl && fl.classList.contains('on')); }

  // ------------------------------------------------------------------ frames
  function bytes(url) {
    return new Promise(function (ok, no) {
      var x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer';
      x.onload = function () { if (x.status === 200 || (x.status === 0 && x.response && x.response.byteLength)) ok(x.response); else no(new Error('status ' + x.status)); };
      x.onerror = function () { no(new Error('xhr')); }; x.send();
    });
  }
  function decoder(name) {
    if (R.dec[name]) return R.dec[name];
    R.dec[name] = bytes('sic/sics-' + name + '.webp').then(function (buf) {
      var d = new ImageDecoder({ data: buf, type: 'image/webp' });
      return d.tracks.ready.then(function () { return d; });
    });
    R.dec[name].catch(function (e) { SIC.err(e, 'rig ' + name); });
    return R.dec[name];
  }
  function info(name) { return (D.anims && D.anims[name]) || { n: 1, ms: 100, loop: true, f: [[0, 0, 1]] }; }
  function frameAt(t) {
    var A = info(R.anim), k = Math.floor((t - R.t0) / A.ms);
    if (reduced()) return 0;
    if (A.loop) return k % A.n;
    if (k >= A.n) { if (R.anim !== 'idle') { R.anim = 'idle'; R.t0 = t; return 0; } return A.n - 1; }
    return k;
  }
  function decodeFrame(name, k) {
    return decoder(name).then(function (d) { return d.decode({ frameIndex: k }); }).then(function (r) {
      var img = r.image;
      return (window.createImageBitmap ? createImageBitmap(img) : Promise.resolve(null)).then(function (bm) { try { img.close(); } catch (e) {} return bm; });
    });
  }
  function loadStill() {
    if (R.still) return Promise.resolve(R.still);
    return new Promise(function (ok) { var i = new Image(); i.onload = function () { R.still = i; ok(i); }; i.onerror = function () { ok(null); }; i.src = SIC.cardArt || 'sic/sics-still.png'; });   // the same still, as a data URL: never taints a canvas
  }

  // ------------------------------------------------------------------ face drawing (in his picture's own pixels, 240 x 291)
  var GLOW = 'rgba(255,70,40,.95)', CORE = '#ff5a36', HOT = '#ffb08a';
  function glow(c, blur) { c.shadowColor = GLOW; c.shadowBlur = blur || 7; c.fillStyle = CORE; c.strokeStyle = CORE; c.lineCap = 'round'; c.lineJoin = 'round'; }
  function patch(c, x, y, t) {                                                        // his visor screen, blank: a dark rounded rectangle inside the rim, with a little shine
    c.save(); c.shadowBlur = 0;
    var g = c.createLinearGradient(0, y + 77, 0, y + 134); g.addColorStop(0, '#0c0c10'); g.addColorStop(1, '#050507');
    rr(c, x + 81, y + 77, 89, 57, 17); c.fillStyle = g; c.fill();
    c.globalAlpha = 0.07; rr(c, x + 88, y + 80, 60, 9, 5); c.fillStyle = '#ffffff'; c.fill();
    if (t < 90) { c.globalAlpha = 0.35 * (1 - t / 90); c.fillStyle = '#ff6a3d'; for (var i = 0; i < 6; i++) c.fillRect(x + 82, y + 79 + i * 10, 87, 2); }   // the screen switching over
    c.restore();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function eye(c, ex, ey, o) {                                                       // one eye: o.kind = 'open' | 'arc' | 'line' | 'round' | 'heart' | 'x' | 'droop' | 'lid'
    o = o || {}; var k = o.kind || 'open', s = o.s || 1, sq = o.blink ? 0.12 : 1, side = o.side || 1;
    c.save(); c.translate(ex, ey);
    if (k === 'open') { c.scale(1, sq); c.beginPath(); c.ellipse(0, 0, 10.5 * s, 7.5 * s, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = HOT; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(-2 * side, -2, 4 * s, 2.6 * s, 0, 0, Math.PI * 2); c.fill(); }
    else if (k === 'round') { c.scale(1, sq); c.beginPath(); c.arc(0, 0, 9.5 * s, 0, Math.PI * 2); c.fill(); c.fillStyle = '#16060a'; c.beginPath(); c.arc(0, 0, 3.4 * s, 0, Math.PI * 2); c.fill(); }
    else if (k === 'arc') { c.lineWidth = 4.2; c.beginPath(); c.arc(0, 4, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    else if (k === 'droop') { c.lineWidth = 4.2; c.beginPath(); c.arc(0, -5, 9, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
    else if (k === 'line') { c.lineWidth = 4; c.beginPath(); c.moveTo(-9, 1); c.lineTo(9, 1); c.stroke(); }
    else if (k === 'lid') { c.scale(1, sq); c.beginPath(); c.ellipse(0, 2, 10.5, 6, 0, 0, Math.PI); c.closePath(); c.fill(); c.fillRect(-10.5, 0, 21, 2.5); }
    else if (k === 'heart') { var p = 1 + 0.08 * Math.sin(now() / 140); c.scale(p, p); c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-13, -1, -8, -11, 0, -4); c.bezierCurveTo(8, -11, 13, -1, 0, 8); c.fill(); }
    else if (k === 'x') { c.lineWidth = 3.6; c.rotate(now() / 260 * side); c.beginPath(); c.moveTo(-6, -6); c.lineTo(6, 6); c.moveTo(6, -6); c.lineTo(-6, 6); c.stroke(); }
    c.restore();
  }
  function brow(c, bx, by, tilt, side) { c.save(); c.lineWidth = 3.4; c.beginPath(); c.moveTo(bx - 10 * side, by - tilt); c.lineTo(bx + 9 * side, by + tilt); c.stroke(); c.restore(); }
  function mouth(c, mx, my, kind, open) {
    c.save(); c.lineWidth = 3.4;
    if (kind === 'smile') { c.beginPath(); c.arc(mx, my - 9, 12, Math.PI * 0.25, Math.PI * 0.75); c.stroke(); }
    else if (kind === 'grin') { c.beginPath(); c.moveTo(mx - 13, my - 3); c.quadraticCurveTo(mx, my + 13, mx + 13, my - 3); c.closePath(); c.fill(); }
    else if (kind === 'smirk') { c.beginPath(); c.moveTo(mx - 9, my + 1); c.quadraticCurveTo(mx + 3, my + 5, mx + 12, my - 3); c.stroke(); }
    else if (kind === 'flat') { c.beginPath(); c.moveTo(mx - 9, my + 1); c.lineTo(mx + 9, my + 1); c.stroke(); }
    else if (kind === 'frown') { c.beginPath(); c.arc(mx, my + 10, 11, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); }
    else if (kind === 'o') { c.beginPath(); c.ellipse(mx, my + 1, 4.5, 5.5, 0, 0, Math.PI * 2); c.stroke(); }
    else if (kind === 'wave') { c.beginPath(); c.moveTo(mx - 12, my + 1); for (var i = 0; i <= 6; i++) c.lineTo(mx - 12 + i * 4, my + 1 + (i % 2 ? -2.5 : 2.5)); c.stroke(); }
    else if (kind === 'talk') { var h2 = 1.5 + open * 9; c.beginPath(); c.ellipse(mx, my + 1, 8 + open * 2, h2, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  var FACES = {                                                                       // eyes (left/right), brows, mouth
    neutral: { e: 'open', m: 'smile' }, happy: { e: 'arc', m: 'grin' }, proud: { e: 'arc', b: -2, m: 'smirk', sparkle: 1 }, smug: { e: 'lid', b: -2, m: 'smirk' },
    worried: { e: 'open', s: 0.8, b: -5, m: 'wave' }, sleepy: { e: 'line', m: 'o', zzz: 1 }, surprised: { e: 'round', s: 1.15, b: -6, m: 'o' }, love: { e: 'heart', m: 'grin' },
    angry: { e: 'open', s: 0.85, b: 7, m: 'flat' }, sad: { e: 'droop', b: -4, m: 'frown' }, wink: { e: 'open', e2: 'arc', m: 'smirk' }, dizzy: { e: 'x', m: 'wave' },
    think: { spin: 1 }, glitch: { e: 'open', m: 'flat', glitch: 1 }, talk: { e: 'open', m: 'talk' }, look: { e: 'open', m: 'smile' }
  };
  function drawFace(c, name, x, y, t) {
    var F = FACES[name] || FACES.neutral, fx = CX + x, fy = CY + y, gx = R.gx * 4.5, gy = R.gy * 3, side = flipped() ? -1 : 1;
    if (name !== 'look' && name !== 'talk' && name !== 'neutral') { gx *= 0.4; gy *= 0.4; }
    patch(c, x, y, t);
    c.save(); glow(c);
    if (F.glitch) { c.translate(Math.round((Math.random() - 0.5) * 6), 0); }
    if (F.spin) {                                                                     // thinking: a loading ring of dots
      var a0 = now() / 120;
      for (var i = 0; i < 8; i++) { var a = a0 + i * Math.PI / 4; c.globalAlpha = 0.25 + 0.75 * ((i + 1) / 8); c.beginPath(); c.arc(fx + Math.cos(a) * 13, fy + 3 + Math.sin(a) * 13, 2.8, 0, Math.PI * 2); c.fill(); }
      c.restore(); return;
    }
    var blink = R.blinkUntil > now() && (F.e === 'open' || F.e === 'round' || F.e === 'lid');
    eye(c, fx - 23 + gx, fy + 2 + gy, { kind: F.e, s: F.s, blink: blink, side: 1 });
    eye(c, fx + 23 + gx, fy + 2 + gy, { kind: F.e2 || F.e, s: F.s, blink: blink && !F.e2, side: -1 });
    if (F.b) { brow(c, fx - 23 + gx, fy - 11 + gy, F.b, 1); brow(c, fx + 23 + gx, fy - 11 + gy, F.b, -1); }
    var open = 0; if (name === 'talk') { var L = SIC.voice && SIC.voice.level ? SIC.voice.level() : 0; open = L < 0 ? Math.max(0, Math.sin(now() / 90) * 0.5 + Math.sin(now() / 57) * 0.3 + 0.25) : Math.min(1, L * 1.6); }
    mouth(c, fx + gx * 0.5, fy + 17 + gy * 0.5, F.m, open);
    if (F.sparkle) { var sp = (Math.sin(now() / 200) + 1) / 2; c.globalAlpha = 0.4 + 0.6 * sp; star(c, fx + 34, fy - 16, 3 + sp * 2); }
    if (F.glitch && Math.random() < 0.5) { c.globalAlpha = 0.6; c.fillStyle = '#2ee6ff'; c.fillRect(fx - 40 + Math.random() * 60, fy - 20 + Math.random() * 40, 10 + Math.random() * 30, 2); }
    c.restore();
    if (F.zzz) zzz(c, fx + 40, fy - 30);
  }
  function star(c, x, y, r) { c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, rr2 = i % 2 ? r * 0.35 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } c.closePath(); c.fill(); }
  function zzz(c, x, y) {
    var t = now() / 1000; c.save(); c.fillStyle = '#c7d2fe'; c.shadowColor = 'rgba(160,180,255,.8)'; c.shadowBlur = 4; c.textAlign = 'center';
    for (var i = 0; i < 3; i++) { var p = (t * 0.45 + i / 3) % 1; c.globalAlpha = Math.sin(p * Math.PI); c.font = '900 ' + Math.round(11 + p * 10) + 'px sans-serif'; c.fillText('z', x + p * 22, y - p * 34); }
    c.restore();
  }

  // ------------------------------------------------------------------ things he holds and wears
  var HANDS = { r: [176, 226], l: [62, 230] };
  function drawProp(c, name, x, y, t) {
    var hx = HANDS.r[0] + x, hy = HANDS.r[1] + y; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (name === 'controller') {
      var cx2 = 120 + x, cy2 = 226 + y + Math.sin(t / 90) * 1.2;
      rr(c, cx2 - 34, cy2 - 11, 68, 24, 11); c.fillStyle = '#1f2937'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#64748b'; c.stroke();
      c.fillStyle = '#e5e7eb'; c.fillRect(cx2 - 25, cy2 - 1.5, 11, 3); c.fillRect(cx2 - 21, cy2 - 5.5, 3, 11);
      c.fillStyle = '#ef4444'; c.beginPath(); c.arc(cx2 + 20, cy2 - 3, 3, 0, 7); c.fill(); c.fillStyle = '#22c55e'; c.beginPath(); c.arc(cx2 + 26, cy2 + 2, 3, 0, 7); c.fill();
    } else if (name === 'headset') {
      var hcx = CX + x, top = 57 + y;
      c.lineWidth = 6; c.strokeStyle = '#111827'; c.beginPath(); c.ellipse(hcx, top + 46, 70, 50, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      c.lineWidth = 2; c.strokeStyle = '#475569'; c.stroke();
      c.fillStyle = '#334155'; c.strokeStyle = '#94a3b8'; c.lineWidth = 1.5; rr(c, 42 + x, 86 + y, 16, 34, 7); c.fill(); c.stroke(); rr(c, 184 + x, 86 + y, 16, 34, 7); c.fill(); c.stroke(); c.fillStyle = '#22c55e'; c.beginPath(); c.arc(192 + x, 92 + y, 2, 0, 7); c.fill();
      c.lineWidth = 3; c.strokeStyle = '#334155'; c.beginPath(); c.moveTo(192 + x, 112 + y); c.quadraticCurveTo(186 + x, 140 + y, 150 + x, 138 + y); c.stroke();
      c.fillStyle = '#ef4444'; c.beginPath(); c.arc(148 + x, 138 + y, 4, 0, 7); c.fill();
    } else if (name === 'whistle') {
      var wy = hy - 8 + Math.sin(t / 60) * 1.5; rr(c, hx - 8, wy - 6, 20, 12, 5); c.fillStyle = '#d1d5db'; c.fill(); c.fillStyle = '#9ca3af'; c.fillRect(hx + 8, wy - 9, 7, 6);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; for (var i = 0; i < 3; i++) { var p = ((t / 300) + i / 3) % 1; c.globalAlpha = 1 - p; c.beginPath(); c.arc(hx + 18, wy - 12, 5 + p * 12, -0.9, 0.3); c.stroke(); }
    } else if (name === 'clipboard') {
      c.translate(hx - 4, hy - 16); c.rotate(-0.12); c.fillStyle = '#a16207'; rr(c, -14, -18, 28, 36, 3); c.fill(); c.fillStyle = '#f8fafc'; c.fillRect(-11, -13, 22, 28); c.fillStyle = '#6b7280'; c.fillRect(-6, -21, 12, 6);
      c.fillStyle = '#94a3b8'; for (var j = 0; j < 4; j++) c.fillRect(-8, -8 + j * 6, 16 - (j % 2) * 5, 1.6);
      c.strokeStyle = '#ef4444'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-7, 10); c.lineTo(-4, 13); c.lineTo(2, 6); c.stroke();
    } else if (name === 'stopwatch') {
      var sx = hx, sy = hy - 10; c.fillStyle = '#e5e7eb'; c.beginPath(); c.arc(sx, sy, 11, 0, 7); c.fill(); c.fillStyle = '#111827'; c.beginPath(); c.arc(sx, sy, 8.5, 0, 7); c.fill();
      c.fillStyle = '#e5e7eb'; c.fillRect(sx - 2.5, sy - 16, 5, 5); c.strokeStyle = '#ef4444'; c.lineWidth = 1.8; var a = t / 1000 * Math.PI * 2 / 3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.sin(a) * 7, sy - Math.cos(a) * 7); c.stroke();
    } else if (name === 'coffee') {
      var my2 = hy - 6 - Math.max(0, Math.sin(t / 900)) * 6; rr(c, hx - 9, my2 - 10, 16, 18, 3); c.fillStyle = '#f8fafc'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = '#f8fafc'; c.beginPath(); c.arc(hx + 8, my2 - 1, 5, -1.3, 1.3); c.stroke();
      c.fillStyle = '#7c2d12'; c.fillRect(hx - 7, my2 - 8, 12, 3);
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.4; for (var k = 0; k < 2; k++) { var q = ((t / 1400) + k / 2) % 1; c.globalAlpha = 1 - q; c.beginPath(); c.moveTo(hx - 3 + k * 5, my2 - 12 - q * 14); c.quadraticCurveTo(hx + 1 + k * 5, my2 - 16 - q * 14, hx - 3 + k * 5, my2 - 20 - q * 14); c.stroke(); }
    } else if (name === 'dumbbell') {
      var up = (Math.sin(t / 330) + 1) / 2, dy2 = hy - 4 - up * 26; c.fillStyle = '#475569'; c.fillRect(hx - 12, dy2 - 1.5, 24, 3); c.fillStyle = '#1f2937'; rr(c, hx - 16, dy2 - 7, 7, 14, 2); c.fill(); rr(c, hx + 9, dy2 - 7, 7, 14, 2); c.fill();
    } else if (name === 'cloth') {
      var p2 = (t % 1400) / 1400, wx = 85 + x + Math.sin(p2 * Math.PI * 4) * 30 + 40, wy2 = 100 + y + Math.cos(p2 * Math.PI * 2) * 10;
      c.fillStyle = '#93c5fd'; c.globalAlpha = 0.95; rr(c, wx - 10, wy2 - 8, 22, 16, 5); c.fill();
      c.globalAlpha = Math.max(0, Math.sin(p2 * Math.PI * 6)); c.fillStyle = '#ffffff'; star(c, wx + 18, wy2 - 12, 4);
    } else if (name === 'clap') {
      var cl = Math.abs(Math.sin(t / 220)); c.font = '900 26px sans-serif'; c.textAlign = 'center'; c.globalAlpha = 0.6 + 0.4 * cl; c.fillText('👏', 120 + x, 222 + y - cl * 6);
    }
    c.restore();
  }
  var GEAR = {
    sweatbands: function (c, x, y) { c.fillStyle = '#ef4444'; rr(c, HANDS.l[0] - 9 + x, HANDS.l[1] - 22 + y, 18, 8, 3); c.fill(); rr(c, HANDS.r[0] - 9 + x, HANDS.r[1] - 24 + y, 18, 8, 3); c.fill(); },
    headband: function (c, x, y) { c.save(); c.lineWidth = 7; c.strokeStyle = '#f8fafc'; c.beginPath(); c.ellipse(CX + x, 104 + y, 64, 44, 0, Math.PI * 1.16, Math.PI * 1.84); c.stroke(); c.lineWidth = 2; c.strokeStyle = '#ef4444'; c.stroke(); c.restore(); },
    shades: function (c, x, y) { c.save(); c.fillStyle = 'rgba(5,5,8,.92)'; rr(c, CX - 43 + x, CY - 9 + y, 37, 20, 7); c.fill(); rr(c, CX + 6 + x, CY - 9 + y, 37, 20, 7); c.fill(); c.fillRect(CX - 7 + x, CY - 6 + y, 14, 3); c.globalAlpha = 0.25; c.fillStyle = '#fff'; c.fillRect(CX - 38 + x, CY - 6 + y, 12, 3); c.fillRect(CX + 11 + x, CY - 6 + y, 12, 3); c.restore(); },
    gold: function (c, x, y) { c.save(); c.lineWidth = 3.5; c.strokeStyle = '#facc15'; c.shadowColor = 'rgba(250,204,21,.8)'; c.shadowBlur = 6; rr(c, 77 + x, 73 + y, 97, 65, 22); c.stroke(); c.restore(); },
    cape: function (c, x, y) {                                                       // behind him: from the shoulders, a short hem that sways
      c.save(); c.globalCompositeOperation = 'destination-over'; var t = now(), sw = Math.sin(t / 420) * 5, sw2 = Math.sin(t / 380 + 1) * 5;
      var g = c.createLinearGradient(0, 150 + y, 0, 238 + y); g.addColorStop(0, '#991b1b'); g.addColorStop(1, 'rgba(127,29,29,.92)'); c.fillStyle = g;
      c.beginPath(); c.moveTo(96 + x, 150 + y); c.lineTo(156 + x, 150 + y); c.quadraticCurveTo(176 + x, 196 + y, 170 + x + sw, 236 + y);
      c.quadraticCurveTo(150 + x, 228 + y + sw2 * 0.4, 126 + x, 236 + y); c.quadraticCurveTo(104 + x, 228 + y - sw2 * 0.4, 84 + x - sw2, 236 + y);
      c.quadraticCurveTo(78 + x, 196 + y, 96 + x, 150 + y); c.fill(); c.restore();
    },
    crown: function (c, x, y) { c.save(); c.fillStyle = '#facc15'; c.shadowColor = 'rgba(250,204,21,.8)'; c.shadowBlur = 5; var bx = CX - 22 + x, by = 46 + y; c.beginPath(); c.moveTo(bx, by + 16); c.lineTo(bx, by + 2); c.lineTo(bx + 11, by + 10); c.lineTo(bx + 22, by - 2); c.lineTo(bx + 33, by + 10); c.lineTo(bx + 44, by + 2); c.lineTo(bx + 44, by + 16); c.closePath(); c.fill(); c.fillStyle = '#ef4444'; c.beginPath(); c.arc(bx + 22, by + 9, 3, 0, 7); c.fill(); c.restore(); }
  };
  function flame(c, x, y, t) {                                                        // his thrusters flare when he flies
    var k = Math.max(0, (R.flareUntil - t) / 600); if (k <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    [[103, 247], [151, 247]].forEach(function (p, i) {
      var len = 16 + k * 26 + Math.random() * 8, gx2 = p[0] + x, gy2 = p[1] + y, g = c.createLinearGradient(0, gy2, 0, gy2 + len);
      g.addColorStop(0, 'rgba(147,197,253,' + (0.9 * Math.min(1, k * 2)) + ')'); g.addColorStop(0.5, 'rgba(59,130,246,' + (0.6 * Math.min(1, k * 2)) + ')'); g.addColorStop(1, 'rgba(59,130,246,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(gx2 - 6, gy2); c.quadraticCurveTo(gx2, gy2 + len * 1.2, gx2 + 6, gy2); c.fill();
      for (var s = 0; s < 3; s++) { c.fillStyle = 'rgba(253,224,71,' + (0.8 * k) + ')'; c.fillRect(gx2 - 5 + Math.random() * 10, gy2 + Math.random() * len, 1.6, 1.6); }
      void i;
    });
    c.restore();
  }

  // ------------------------------------------------------------------ the picture
  function offs() { var A = info(R.anim), f = A.f[Math.min(R.frame, A.f.length - 1)] || [0, 0, 1]; return f; }
  function curFace(t) {
    if (R.talk) return 'talk';
    if (R.face && R.faceUntil > t) return R.face;
    if (R.glanceUntil > t) return 'look';
    return '';
  }
  function draw() {
    if (!R.ctx) return;
    var c = R.ctx, t = now(), f = R.fallback ? [0, 0, 1] : offs(), x = f[0], y = f[1], face = curFace(t);
    c.setTransform(R.scale, 0, 0, R.scale, 0, 0); c.clearRect(0, 0, W, H);
    var gear = R.wear.slice(), cape = gear.indexOf('cape') >= 0;
    if (cape) GEAR.cape(c, x, y);
    var pic = R.fallback ? R.still : R.last;
    if (pic) c.drawImage(pic, 0, 0, W, H);
    flame(c, x, y, t);
    if (face && (R.fallback || f[2] || R.anim !== 'look')) {
      if (face !== R.prevFace) R.faceT0 = t;
      drawFace(c, face, x, y, t - R.faceT0);
    }
    R.prevFace = face;
    gear.forEach(function (g) { if (g !== 'cape' && GEAR[g]) { c.save(); GEAR[g](c, x, y); c.restore(); } });
    Object.keys(R.held).concat(Object.keys(R.props).filter(function (k) { return R.props[k] > t; })).forEach(function (p, i, a) { if (a.indexOf(p) === i && R.anim !== 'look') drawProp(c, p, x, y, t); });
  }
  function busyOverlay(t) { return R.talk || (R.face && R.faceUntil > t) || R.glanceUntil > t || R.flareUntil > t || R.wear.length || Object.keys(R.held).length || Object.keys(R.props).some(function (k) { return R.props[k] > t; }); }
  function loop() {
    R.raf = requestAnimationFrame(loop);
    if (!R.on || document.hidden) return;
    var d = document.getElementById('sicCoach'); if (!d || d.classList.contains('hidden')) return;
    var t = now();
    if (!R.blinkAt) R.blinkAt = t + 2500 + Math.random() * 3500;
    if (t > R.blinkAt) { R.blinkUntil = t + 120; R.blinkAt = t + 2500 + Math.random() * 4000; }
    var over = busyOverlay(t), redraw = over;
    if (R.fallback) {
      var show = !!over;
      R.canvas.style.visibility = show ? 'visible' : 'hidden';
      if (R.img) R.img.style.visibility = show ? 'hidden' : 'visible';
      if (show) draw();
      return;
    }
    var k = frameAt(t);
    if (k !== R.frame || !R.last) {
      if (!R.busy) {
        R.busy = true; var want = R.anim;
        decodeFrame(want, k).then(function (bm) { R.busy = false; if (!bm) return; if (R.last && R.last.close) R.last.close(); R.last = bm; R.frame = k; draw(); }).catch(function (e) { R.busy = false; fail(e); });
      }
    } else if (redraw) draw();
  }
  function fail(e) {                                                                  // no frame-by-frame decoding here: keep the old moving picture, hold still for faces
    if (R.fallback) return;
    SIC.err(e, 'rig decode'); R.fallback = true; mount();
  }

  // ------------------------------------------------------------------ putting the canvas in place of his picture
  function mount() {
    var b = bob(); if (!b) return false;
    var img = b.querySelector('img:not(.sic-talkimg)'), cv = b.querySelector('canvas.sic-rig');
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'sic-rig'; cv.setAttribute('aria-hidden', 'true'); b.insertBefore(cv, b.firstChild); }
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(84 * dpr * 1.0); cv.height = Math.round(102 * dpr * 1.0);
    R.scale = cv.width / W; R.canvas = cv; R.ctx = cv.getContext('2d'); R.img = img;
    if (R.fallback) { cv.classList.add('sic-rig-over'); if (img) img.style.visibility = 'visible'; loadStill(); }
    else { cv.classList.remove('sic-rig-over'); if (img) img.style.visibility = 'hidden'; }
    b.classList.add('sic-rigged');
    return true;
  }
  function canRead() {                                                                 // his pictures can be read as bytes: the app (its own files), the web edition, or a test that says so
    var u = String(location.href);
    return /^https?:/.test(u) || u.indexOf('file:///android_asset/') === 0 || !!window.__SIC_RIG_FILES__;
  }
  function start() {
    if (R.on || SIC.cfg.get('coachRig') === false) return false;
    R.fallback = typeof window.ImageDecoder === 'undefined' || !canRead();
    if (!mount()) return false;
    R.on = true; R.t0 = now(); R.wear = gearNow();
    if (!R.fallback) decoder('idle').then(function () { decoder('click'); setTimeout(function () { decoder('look'); }, 3000); }, function (e) { fail(e); });
    cancelAnimationFrame(R.raf); loop();
    return true;
  }
  function stop() {
    R.on = false; cancelAnimationFrame(R.raf);
    var b = bob(); if (!b) return;
    var cv = b.querySelector('canvas.sic-rig'); if (cv) cv.remove();
    var img = b.querySelector('img:not(.sic-talkimg)'); if (img) img.style.visibility = '';
    b.classList.remove('sic-rigged');
  }
  function gearNow() { var w = SIC.cfg.get('sicsWear'); return Array.isArray(w) ? w.filter(function (g) { return GEAR[g]; }) : []; }

  // ------------------------------------------------------------------ what the rest of SIC calls
  function play(kind) { if (!R.on || R.fallback) return false; if (!info(kind) || !D.anims[kind]) kind = 'idle'; if (R.anim === kind && kind === 'idle') return true; R.anim = kind; R.t0 = now(); return true; }
  function face(name, ms) { if (!FACES[name]) return false; R.face = name; R.faceUntil = now() + (ms || 4000); return true; }
  function glance(x, y, ms) {
    var d = document.getElementById('sicCoach'); if (!d) return false;
    var r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.36, dx = x - cx, dy = y - cy, len = Math.sqrt(dx * dx + dy * dy) || 1;
    R.gx = (dx / len) * (flipped() ? -1 : 1); R.gy = dy / len; R.glanceUntil = now() + (ms || 1400); return true;
  }
  function prop(name, ms) { R.props[name] = now() + (ms || 3000); return true; }
  function hold(name, on) { if (on) R.held[name] = 1; else delete R.held[name]; return true; }
  function flare(ms) { R.flareUntil = now() + (ms || 700); return true; }
  SIC.rig = { start: start, stop: stop, on: function () { return R.on; }, fallback: function () { return R.fallback; }, play: play, face: face, glance: glance, prop: prop, hold: hold, flare: flare,
    talk: function (on) { R.talk = !!on; }, wear: function (l) { if (l) SIC.cfg.set('sicsWear', l); R.wear = gearNow(); return R.wear; }, draw: draw, FACES: Object.keys(FACES), GEAR: Object.keys(GEAR), state: function () { return { anim: R.anim, frame: R.frame, face: curFace(now()), held: Object.keys(R.held), props: Object.keys(R.props).filter(function (k) { return R.props[k] > now(); }), wear: R.wear.slice(), fallback: R.fallback, on: R.on }; },
    _drawFace: drawFace, _drawProp: drawProp, _gear: GEAR, _still: loadStill };

  SIC.ready(function () {
    var tries = 0;
    (function go() { if (start() || ++tries > 40) return; setTimeout(go, 250); })();
    SIC.on('cfg:coachRig', function (v) { if (v === false) stop(); else start(); });
    SIC.on('cfg:sicsWear', function () { R.wear = gearNow(); });
  });
})();
