/* ============================================================================================
   SIC game graphics (v0.15.0): a finishing pass over every Retro Rest game, old and new. The games draw their own pixels as before; this file only
   touches the finished picture (glow, scanlines, a handheld-LCD look, screen shake and flashes when something happens) and never anything that
   a game remembers, so two phones playing together still see the same game. Styles: Crisp (soft glow), CRT, Handheld LCD, Neon, Plain pixels.
   The shell calls SIC.gfx.reset() when a game starts, SIC.gfx.onSfx(name) for every game sound and SIC.gfx.post(ctx) after every drawn frame.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var W = 160, H = 224, buf = {}, shake = 0, flash = 0, flashCol = '255,80,80', pulse = 0, tick = 0, haveGhost = false;
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function get(k, w, h) { if (!buf[k]) buf[k] = cv(w, h); return buf[k]; }
  function style() { var s = null; try { s = SIC.cfg.get('retroGfx'); } catch (e) {} return s || 'hd'; }
  function motion() { var s = true; try { s = SIC.cfg.get('retroShake') !== false; } catch (e) {} if (s && typeof matchMedia === 'function') { try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) s = false; } catch (e) {} } return s; }

  function scan() {                                           // thin dark lines on every other row
    return buf.scan || (buf.scan = (function () { var c = cv(W, H), x = c.getContext('2d'), y; x.fillStyle = 'rgba(0,0,0,.22)'; for (y = 1; y < H; y += 2) x.fillRect(0, y, W, 1); return c; })());
  }
  function grid() {                                           // the faint pixel grid of an old handheld LCD
    return buf.grid || (buf.grid = (function () { var c = cv(W, H), x = c.getContext('2d'), i; x.fillStyle = 'rgba(20,40,0,.10)'; for (i = 0; i < H; i += 1) if (i % 2 === 0) x.fillRect(0, i, W, 1); for (i = 0; i < W; i += 2) x.fillRect(i, 0, 1, H); return c; })());
  }
  function vig(strong) {
    var k = 'vig' + (strong ? 1 : 0);
    return buf[k] || (buf[k] = (function () { var c = cv(W, H), x = c.getContext('2d'), g = x.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, H * 0.68); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (strong ? 0.55 : 0.32) + ')'); x.fillStyle = g; x.fillRect(0, 0, W, H); return c; })());
  }
  function bloom(c, amount) {                                 // blur by shrinking twice and stretching back, added on top of the picture
    var a = get('b1', 80, 112), b = get('b2', 40, 56), ax = a.getContext('2d'), bx = b.getContext('2d');
    ax.imageSmoothingEnabled = true; bx.imageSmoothingEnabled = true;
    ax.clearRect(0, 0, 80, 112); ax.drawImage(c.canvas, 0, 0, 80, 112); bx.clearRect(0, 0, 40, 56); bx.drawImage(a, 0, 0, 40, 56);
    c.save(); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'lighter'; c.globalAlpha = amount; c.drawImage(b, 0, 0, W, H); c.globalAlpha = Math.min(1, amount * 0.6); c.drawImage(a, 0, 0, W, H); c.restore();
    c.imageSmoothingEnabled = false;
  }

  function post(c) {
    var st = style(), cvs = c.canvas, t, amount, k = cvs.width / W;
    tick++;
    if ((k !== 1 && k !== 4) || Math.abs(cvs.height - H * k) > 0.5) return;           // the standard screen, flat (1x) or HD (4x)
    if (shake > 0 && motion()) {
      t = get('tmp' + k, cvs.width, cvs.height); t.getContext('2d').clearRect(0, 0, cvs.width, cvs.height); t.getContext('2d').drawImage(cvs, 0, 0);
      c.clearRect(0, 0, cvs.width, cvs.height); c.drawImage(t, ((tick & 1) ? 1 : -1) * Math.min(3, shake) * k, ((tick & 2) ? 1 : -1) * Math.min(2, shake >> 1) * k);
    }
    if (shake > 0) shake--;
    c.save(); c.setTransform(k, 0, 0, k, 0, 0);
    amount = 0.22 + pulse * 0.25; if (pulse > 0) pulse = Math.max(0, pulse - 0.06);
    if (st === 'hd') { bloom(c, amount * 1.35); c.drawImage(light(), 0, 0, W, H); }   // bloom, then light from above and the vignette in one pass
    else if (st === 'crisp') { bloom(c, amount); c.drawImage(vig(false), 0, 0); }
    else if (st === 'neon') {
      bloom(c, amount * 2.2); c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.35; c.drawImage(cvs, 0, 0, W, H); c.restore(); c.drawImage(vig(true), 0, 0);
    } else if (st === 'crt') { bloom(c, amount * 1.2); c.drawImage(scan(), 0, 0); c.drawImage(vig(true), 0, 0); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.05; c.fillStyle = (tick >> 2) & 1 ? '#ff0000' : '#0000ff'; c.fillRect(0, 0, W, H); c.restore(); }
    else if (st === 'lcd') {
      if (haveGhost) { c.save(); c.globalAlpha = 0.22; c.globalCompositeOperation = 'lighten'; c.drawImage(get('ghost', W, H), 0, 0); c.restore(); }
      get('ghost', W, H).getContext('2d').drawImage(cvs, 0, 0, W, H); haveGhost = true;
      c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#c4dc8a'; c.fillRect(0, 0, W, H); c.restore();
      c.drawImage(grid(), 0, 0); c.drawImage(vig(false), 0, 0);
    }
    if (flash > 0 && motion()) { c.save(); c.globalAlpha = Math.min(0.45, flash / 14); c.fillStyle = 'rgb(' + flashCol + ')'; c.fillRect(0, 0, W, H); c.restore(); }
    if (flash > 0) flash--;
    c.restore();
  }
  function light() {                                          // HD: a soft light from above and a little haze at the bottom, drawn once
    return buf.light || (buf.light = (function () { var cv2 = cv(W * 2, H * 2), x = cv2.getContext('2d'), g = x.createLinearGradient(0, 0, 0, H * 2);
      g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(0, 0, W * 2, H * 2);
      var r = x.createRadialGradient(W, -H * 0.2, 10, W, -H * 0.2, H * 1.3); r.addColorStop(0, 'rgba(255,244,220,.10)'); r.addColorStop(1, 'rgba(255,244,220,0)'); x.fillStyle = r; x.fillRect(0, 0, W * 2, H * 2); x.drawImage(vig(false), 0, 0, W * 2, H * 2); return cv2; })());
  }
  function onSfx(n) {
    if (n === 'hit') { shake = Math.max(shake, 5); }
    else if (n === 'lose' || n === 'over') { shake = 12; flash = 12; flashCol = '255,60,60'; }
    else if (n === 'level') { flash = 9; flashCol = '255,255,255'; pulse = 1; }
    else if (n === 'coin' || n === 'catch') { pulse = Math.max(pulse, 0.5); }
  }
  function reset() { shake = 0; flash = 0; pulse = 0; haveGhost = false; tick = 0; }
  try { var raw0 = SIC.cfg.raw(); if (raw0.retroGfx === 'crisp' && !raw0.gfxHd) { SIC.cfg.set('retroGfx', 'hd'); SIC.cfg.set('gfxHd', true); } } catch (e) {}     // 0.15.3: the old default becomes HD once
  SIC.gfx = { post: post, onSfx: onSfx, reset: reset, style: style, styles: ['hd', 'crisp', 'crt', 'lcd', 'neon', 'off'] };

  if (SIC.settings && SIC.settings.group) {
    SIC.settings.group({ id: 'retrogfx', page: 'extras', title: 'Game graphics', icon: 'fa-wand-magic-sparkles', show: function () { return !!(SIC.retro && SIC.retro.unlocked && SIC.retro.unlocked()); }, rows: [
      { key: 'retroGfx', type: 'select', label: 'Picture style', def: 'hd', help: 'HD (the default) draws every game at four times the detail: smooth, outlined and shaded sprites, bevelled blocks, round balls, glowing text, soft light and bloom. The others are flat finishing passes: Crisp adds a soft glow, CRT adds scanlines like an old tube set, Handheld LCD is the green-grey screen with a little smear, Neon is glowing and bold. Plain pixels switches it off. Only the picture changes, never the game.', options: [['hd', 'HD'], ['crisp', 'Crisp (soft glow)'], ['crt', 'CRT'], ['lcd', 'Handheld LCD'], ['neon', 'Neon'], ['off', 'Plain pixels']] },
      { key: 'retroShake', type: 'toggle', label: 'Screen shake and flashes', def: true, help: 'A little shake when you get hit and a flash when you level up or lose. Turned off by itself if your phone asks for reduced motion.' }
    ] });
  }
})();
