/* ============================================================================================
   overlay-wx.js (v0.15.2): Atmosphere on the floating panel (the mini-player window over other apps).
   The app sends which effects are on and how each one looks (SICO.set -> SICWX.set); sic-atmo-engine.js, the same file the app uses, draws them.
   The canvases live INSIDE the panel card (#p), so they are exactly as big as the card, rounded with it, and never spill past its edge; they follow the card when it grows or shrinks.
   Nothing here is ever sent anywhere; it only draws. Off when the app's "Atmosphere on the floating panel" switch is off.
   ============================================================================================ */
(function () {
  'use strict';
  var eng = null, st = { on: {}, f: {} }, PAL = { light: false, acc: [245, 158, 11] }, lastKey = '', rt = 0;
  function card() { return document.getElementById('p') || document.body; }
  function ensure() {
    if (eng || !window.SICATMO) return eng;
    var p = card();
    eng = window.SICATMO.create({ parent: p, fixed: false, size: function () { return { w: p.clientWidth || 1, h: p.clientHeight || 1 }; }, state: function () { return st; }, pal: function () { return PAL; } });
    if (window.ResizeObserver) { try { new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(function () { if (eng.active().length) eng.refresh(); }, 120); }).observe(p); } catch (e) {} }
    return eng;
  }
  window.SICWX = {
    // fx = { on, atmo: { on: { id: true }, f: { id: { hue, bri, con, sat, opa, int } } }, pal: { light, acc: [r, g, b] } }
    set: function (fx) {
      var on = !!(fx && fx.on && fx.atmo), key = JSON.stringify(on ? fx : 0);
      if (key === lastKey) return;
      lastKey = key;
      st = on ? fx.atmo : { on: {}, f: {} };
      if (on && fx.pal) PAL = fx.pal;
      if (!on && !eng) return;
      var e = ensure(); if (e) e.refresh();
    },
    state: function () { return { running: !!(eng && eng.running()), active: eng ? eng.active() : [], key: lastKey }; },
    engine: function () { return eng; }
  };
})();
