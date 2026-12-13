/* ============================================================================================
   SIC game graphics, HD (v0.15.3): the big picture upgrade for every Retro Rest game, old and new, without touching what a game
   remembers (so two linked phones still see the same game). The screen is drawn at 4x (640 x 896 instead of 160 x 224) and the
   game's drawing calls go through a thin wrapper that upgrades them as they happen:
     - pictures the games keep (their pixel-art sprites, icons and backdrops) are rebuilt once at 4x with smoothed edges
       (two passes of the classic Scale2x rule), a soft dark outline, light from the top and shade underneath;
     - solid blocks (bricks, platforms, gear, the pieces of every icon) get a bevel: a lit top edge and a shaded bottom;
     - round things drawn with the kit's disc() become shaded spheres;
     - text gets an outline and a faint glow in its own colour.
   SIC.gfx then adds bloom, light and a vignette at full resolution. Settings > Extras & More > Game graphics > Picture style:
   "HD" (the default) or one of the older flat styles.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var K = 4, W = 160, H = 224;
  function on() { var s = null; try { s = SIC.cfg.get('retroGfx'); } catch (e) {} return (s || 'hd') === 'hd'; }

  // ------------------------------------------------------------------ colours
  var PARSE = {};
  function rgb(col) {                                                    // '#rgb' / '#rrggbb' / 'rgb(a)' -> [r, g, b, a] or null (gradients and the like)
    if (typeof col !== 'string') return null;
    if (PARSE[col] !== undefined) return PARSE[col];
    var m, out = null, s = col.trim();
    if ((m = /^#([0-9a-f]{3})$/i.exec(s))) out = [parseInt(m[1][0] + m[1][0], 16), parseInt(m[1][1] + m[1][1], 16), parseInt(m[1][2] + m[1][2], 16), 1];
    else if ((m = /^#([0-9a-f]{6})$/i.exec(s))) out = [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), 1];
    else if ((m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s))) out = [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
    if (Object.keys(PARSE).length > 4000) PARSE = {};
    PARSE[col] = out; return out;
  }
  function mix(c, t, a) { return 'rgb(' + Math.round(c[0] + (t[0] - c[0]) * a) + ',' + Math.round(c[1] + (t[1] - c[1]) * a) + ',' + Math.round(c[2] + (t[2] - c[2]) * a) + ')'; }
  function lum(c) { return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }

  // ------------------------------------------------------------------ sprites rebuilt at 4x
  var SPR = typeof WeakMap === 'function' ? new WeakMap() : null;
  function scale2x(s, w, h) {
    var o = new Uint32Array(w * h * 4), x, y, P, A, B, C, D, i, W2 = w * 2;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      P = s[y * w + x]; A = y > 0 ? s[(y - 1) * w + x] : P; B = x < w - 1 ? s[y * w + x + 1] : P; C = x > 0 ? s[y * w + x - 1] : P; D = y < h - 1 ? s[(y + 1) * w + x] : P;
      i = (y * 2) * W2 + x * 2;
      o[i] = (C === A && C !== D && A !== B) ? A : P; o[i + 1] = (A === B && A !== C && B !== D) ? B : P;
      o[i + W2] = (D === C && D !== B && C !== A) ? C : P; o[i + W2 + 1] = (B === D && B !== A && D !== C) ? D : P;
    }
    return o;
  }
  function hdSprite(img) {
    if (!SPR) return null;
    var got = SPR.get(img); if (got !== undefined) return got;
    var w = img.width, h = img.height, out = null;
    try {
      if (w < 1 || h < 1 || w * h > 160 * 240) { SPR.set(img, null); return null; }
      var src = img.getContext('2d').getImageData(0, 0, w, h), u = new Uint32Array(src.data.buffer.slice(0));
      var a = scale2x(u, w, h), b = scale2x(a, w * 2, h * 2), W4 = w * 4, H4 = h * 4, cv = document.createElement('canvas'), cx, id, d, x, y, i, al, up, dn, lf, rt, edge, big = w * h > 64 * 64;
      cv.width = W4; cv.height = H4; cx = cv.getContext('2d'); id = cx.createImageData(W4, H4); d = new Uint8ClampedArray(b.buffer);
      if (!big) {                                                        // light from the top, shade underneath, a soft outline (sprites only; big backdrops just get the smoothing)
        var out8 = new Uint8ClampedArray(d.length), A = function (xx, yy) { return xx < 0 || yy < 0 || xx >= W4 || yy >= H4 ? 0 : d[(yy * W4 + xx) * 4 + 3]; };
        for (y = 0; y < H4; y++) for (x = 0; x < W4; x++) {
          i = (y * W4 + x) * 4; al = d[i + 3];
          if (al > 40) {
            up = A(x, y - 3) < 40; dn = A(x, y + 3) < 40; lf = A(x - 3, y) < 40; rt = A(x + 3, y) < 40;
            var k = up ? 1.32 : lf ? 1.14 : dn ? 0.66 : rt ? 0.8 : 1;
            out8[i] = Math.min(255, d[i] * k + (up ? 18 : 0)); out8[i + 1] = Math.min(255, d[i + 1] * k + (up ? 18 : 0)); out8[i + 2] = Math.min(255, d[i + 2] * k + (up ? 18 : 0)); out8[i + 3] = al;
          } else {
            edge = A(x, y - 2) > 40 || A(x, y + 2) > 40 || A(x - 2, y) > 40 || A(x + 2, y) > 40 || A(x + 2, y + 2) > 40;
            if (edge) { out8[i] = 6; out8[i + 1] = 8; out8[i + 2] = 14; out8[i + 3] = 150; }
          }
        }
        d = out8;
      }
      id.data.set(d); cx.putImageData(id, 0, 0); out = cv;
    } catch (e) { out = null; }                                          // a canvas that cannot be read stays as it was
    SPR.set(img, out); return out;
  }

  // ------------------------------------------------------------------ the wrapper the games draw through
  function wrap(c) {
    if (c.__sicHd) return c.__sicHd;
    var bound = {}, OV;
    function plainRect(x, y, w, h) { c.fillRect(x, y, w, h); }
    OV = {
      __hd: true,
      fillRect: function (x, y, w, h) {
        c.fillRect(x, y, w, h);
        var aw = Math.abs(w), ah = Math.abs(h), col;
        if (aw < 3 || ah < 3 || aw * ah > 1400 || c.globalAlpha < 0.55 || c.globalCompositeOperation !== 'source-over') return;
        col = rgb(c.fillStyle); if (!col || col[3] < 0.6) return;
        var keep = c.fillStyle, t = Math.min(0.9, ah * 0.22), L = lum(col);
        c.fillStyle = mix(col, [255, 255, 255], L > 0.85 ? 0.35 : 0.42); plainRect(x, y, w, t * 0.5);                       // lit top edge
        c.fillStyle = mix(col, [255, 255, 255], 0.16); plainRect(x, y + t * 0.5, w, t * 0.5); plainRect(x, y, Math.min(0.6, aw * 0.15), h);
        c.fillStyle = mix(col, [0, 0, 0], 0.42); plainRect(x, y + h - t * 0.6, w, t * 0.6);                                   // shaded underside
        c.fillStyle = mix(col, [0, 0, 0], 0.24); plainRect(x + w - Math.min(0.6, aw * 0.15), y, Math.min(0.6, aw * 0.15), h);
        c.fillStyle = keep;
      },
      drawImage: function (img) {
        var a = arguments, sp = img && img.__sicSpr ? hdSprite(img) : null;
        if (!sp) return c.drawImage.apply(c, a);
        var sx = 4, small = img.width * img.height <= 48 * 48;
        if (small) { c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowOffsetX = K * 0.8; c.shadowOffsetY = K * 1.2; c.shadowBlur = K * 1.6; }   // a soft drop shadow lifts sprites off the backdrop
        if (a.length === 3) c.drawImage(sp, a[1], a[2], img.width, img.height);
        else if (a.length === 5) c.drawImage(sp, a[1], a[2], a[3], a[4]);
        else c.drawImage(sp, a[1] * sx, a[2] * sx, a[3] * sx, a[4] * sx, a[5], a[6], a[7], a[8]);
        if (small) c.restore();
      },
      fillText: function (s, x, y, mw) {
        var col = rgb(c.fillStyle);
        if (!col || col[3] < 0.5 || lum(col) < 0.12) return mw === undefined ? c.fillText(s, x, y) : c.fillText(s, x, y, mw);
        c.save();
        c.lineJoin = 'round'; c.lineWidth = 0.9; c.strokeStyle = 'rgba(0,0,0,.55)'; c.strokeText(s, x, y);
        c.shadowColor = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',.55)'; c.shadowBlur = 6;
        if (mw === undefined) c.fillText(s, x, y); else c.fillText(s, x, y, mw);
        c.restore();
      },
      ball: function (col, x, y, r) {                                     // a shaded sphere for the kit's disc()
        var cc = rgb(col);
        c.save(); c.beginPath(); c.arc(x + 0.5, y + 0.5, r + 0.5, 0, Math.PI * 2);
        if (cc && r >= 2) { var g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r + 0.6); g.addColorStop(0, mix(cc, [255, 255, 255], 0.45)); g.addColorStop(0.55, col); g.addColorStop(1, mix(cc, [0, 0, 0], 0.4)); c.fillStyle = g; }
        else c.fillStyle = col;
        if (r >= 2) { c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowOffsetX = K * 0.6; c.shadowOffsetY = K * 0.9; c.shadowBlur = K * 1.2; }
        c.fill(); c.restore();
      }
    };
    var px = new Proxy(c, {
      get: function (t, p) {
        if (Object.prototype.hasOwnProperty.call(OV, p)) return OV[p];
        var v = t[p];
        if (typeof v === 'function') return bound[p] || (bound[p] = v.bind(t));
        return v;
      },
      set: function (t, p, v) { t[p] = v; return true; }
    });
    c.__sicHd = px; return px;
  }
  function mark(cv) { try { cv.__sicSpr = 1; } catch (e) {} return cv; }

  SIC.hd = { on: on, K: K, wrap: wrap, mark: mark, sprite: hdSprite };
})();
