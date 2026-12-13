/* ============================================================================================
   SIC look I/O, early half (v0.15.1). Runs in the page head, BEFORE the app reads anything from storage.
   It knows which stored values make up "the look" (skin, colour themes and fonts, the Atmosphere effects and their filters, Skin Studio skins, Adjust looks, motion, pop-ups, cards, the top-bar tab),
   can pack them into a plain file and unpack them again, and on the very first open of the app on a phone (nothing stored yet) it applies the look baked into
   sic-defaults.js, so a new person starts out looking the way the builder set it up. It never touches workouts, routines, history or any other data.
   File format: { "sicLook": 1, "app": "0.15.1", "saved": "2026-11-30", "cfg": { key: value }, "ls": { storageKey: "raw string" } }
   ============================================================================================ */
(function () {
  'use strict';
  var CFG = ['skin', 'skinTheme', 'themeSkin', 'skinSeeded', 'uiOwn', 'scrollStyle', 'cardFx', 'cardAuto', 'cardThumb', 'cardGraph',
    'atmo', 'miniWeather',
    'winIn', 'winOut', 'winSpeed', 'flTap', 'flSet', 'flPartner', 'flCtl', 'adj', 'barTab', 'lookRobin'];
  var LS = ['ss_active_theme_id', 'ss_custom_themes', 'sic_userskins'];
  // before 0.15.2 the weather was one effect (ss_fx) plus seven layers (fxL_*) and one set of filters (fxF_*) for all of them. Files and phones that still have that
  // are turned into the new per-effect "atmo" setting; these old keys are accepted from a file and cleared when a look is applied.
  var OLD_CFG = ['fxL_lightning', 'fxL_fall', 'fxL_bloom', 'fxL_meteors', 'fxL_dizzy', 'fxL_noise', 'fxL_crt', 'fxL_int', 'fxF_hue', 'fxF_bri', 'fxF_con', 'fxF_sat', 'fxF_opa', 'fxF_floats'];
  var OLD_LS = ['ss_fx'];
  var BASEFX = ['snow', 'rain', 'ripples', 'fire', 'smoke'], LAYFX = ['lightning', 'fall', 'bloom', 'meteors', 'dizzy', 'noise', 'crt'];
  var CFG_KEY = 'sic_cfg', MAX = 600000;

  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function readCfg() { var o = {}; try { o = JSON.parse(ls(CFG_KEY) || '{}') || {}; } catch (e) { o = {}; } return o && typeof o === 'object' ? o : {}; }
  function plain(v, depth) {                                                        // only plain data: numbers, strings, booleans, lists and objects of them
    if (v === null || typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') return true;
    if (depth > 6) return false;
    if (Array.isArray(v)) return v.every(function (x) { return plain(x, depth + 1); });
    if (typeof v === 'object') return Object.keys(v).every(function (k) { return k !== '__proto__' && plain(v[k], depth + 1); });
    return false;
  }
  function nv(v, d, a, b) { v = Number(v); return isFinite(v) && v !== null ? Math.max(a, Math.min(b, Math.round(v))) : d; }
  function migrateAtmo(c, ssfx) {                                                   // the old weather settings in, the new per-effect setting out (null when there was nothing set)
    c = c || {}; var fx = null, on = {}, f = {}, any = false, F, fdef, bt, bint, lint;
    try { fx = ssfx ? JSON.parse(ssfx) : null; } catch (e) { fx = null; }
    bt = fx && BASEFX.indexOf(fx.type) >= 0 ? fx.type : null; bint = fx ? nv(fx.intensity, 2, 1, 3) : 2; lint = nv(c.fxL_int, 2, 1, 3);
    F = { hue: nv(c.fxF_hue, 0, 0, 360), bri: nv(c.fxF_bri, 100, 40, 160), con: nv(c.fxF_con, 100, 40, 160), sat: nv(c.fxF_sat, 100, 0, 200), opa: nv(c.fxF_opa, 100, 5, 100) };
    fdef = F.hue === 0 && F.bri === 100 && F.con === 100 && F.sat === 100 && F.opa === 100;
    if (bt) { on[bt] = true; any = true; }
    LAYFX.forEach(function (id) { if (c['fxL_' + id] === true) { on[id] = true; any = true; } });
    if (!any && fdef) return null;
    BASEFX.concat(LAYFX).forEach(function (id) {
      var i = BASEFX.indexOf(id) >= 0 ? bint : lint;
      if (!fdef || i !== 2) f[id] = { hue: F.hue, bri: F.bri, con: F.con, sat: F.sat, opa: F.opa, int: i };
    });
    return { v: 1, on: on, f: f };
  }
  function collect() {
    var c = readCfg(), out = { sicLook: 1, app: (window.__SIC_VERSION__ || ''), saved: new Date().toISOString().slice(0, 10), cfg: {}, ls: {} };
    CFG.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(c, k)) out.cfg[k] = c[k]; });
    LS.forEach(function (k) { var v = ls(k); if (v !== null) out.ls[k] = v; });
    return out;
  }
  function check(o) {                                                               // returns '' when the file is a good look file, otherwise what is wrong with it
    if (!o || typeof o !== 'object' || o.sicLook !== 1) return 'That is not a SIC look file.';
    if (JSON.stringify(o).length > MAX) return 'That file is too big to be a look file.';
    if (o.cfg && (typeof o.cfg !== 'object' || !plain(o.cfg, 0))) return 'The look file has a setting that is not plain data.';
    if (o.cfg && Object.keys(o.cfg).some(function (k) { return CFG.indexOf(k) < 0 && OLD_CFG.indexOf(k) < 0; })) return 'The look file holds a setting that is not part of a look.';
    if (o.ls) {
      if (typeof o.ls !== 'object') return 'The look file is damaged.';
      var bad = Object.keys(o.ls).filter(function (k) { return (LS.indexOf(k) < 0 && OLD_LS.indexOf(k) < 0) || typeof o.ls[k] !== 'string'; })[0];
      if (bad) return 'The look file holds something that is not part of a look (' + bad + ').';
      if (o.ls.ss_custom_themes) { try { var t = JSON.parse(o.ls.ss_custom_themes); if (!t || typeof t !== 'object') return 'The themes in the file are damaged.'; } catch (e) { return 'The themes in the file are damaged.'; } }
      if (o.ls.ss_fx) { try { JSON.parse(o.ls.ss_fx); } catch (e) { return 'The weather settings in the file are damaged.'; } }
      if (o.ls.sic_userskins) { try { JSON.parse(o.ls.sic_userskins); } catch (e) { return 'The skins in the file are damaged.'; } }
    }
    return '';
  }
  function apply(o) {                                                               // exact: every look value comes from the file; anything the file leaves out goes back to its default
    var bad = check(o); if (bad) return bad;
    var c = readCfg(); CFG.concat(OLD_CFG).forEach(function (k) { delete c[k]; });
    Object.keys(o.cfg || {}).forEach(function (k) { if (CFG.indexOf(k) >= 0) c[k] = o.cfg[k]; });
    if (c.atmo === undefined) { var m = migrateAtmo(o.cfg, o.ls && o.ls.ss_fx); if (m) c.atmo = m; }       // a file from before 0.15.2: its weather becomes the per-effect setting
    lsSet(CFG_KEY, JSON.stringify(c));
    LS.concat(OLD_LS).forEach(function (k) { lsSet(k, LS.indexOf(k) >= 0 && o.ls && Object.prototype.hasOwnProperty.call(o.ls, k) ? o.ls[k] : null); });
    return '';
  }
  // is this the very first time the app has been opened on this phone? (nothing of SIC's is stored yet)
  var first = false;
  try { first = !ls('sic_firstdone'); for (var i = 0; first && i < localStorage.length; i++) { if (/^(ss_|sic_)/.test(localStorage.key(i))) first = false; } } catch (e) { first = false; }
  var D = window.__SIC_DEFAULTS__;
  if (first && D && typeof D === 'object') { if (!apply(D)) lsSet('sic_firstdone', '1'); }
  window.__SIC_FIRST__ = first && !(D && typeof D === 'object');                    // true when the page may still look for a sic-defaults.json beside it
  // 0.15.5: the black SIC splash. The page starts hidden (style#sicCloak) behind a splash the <html> element draws itself (style#sicSplash, written by the
  // little script at the top of the page head), so the wrong theme never flashes up while SIC puts the look together. Once everything has loaded, the fonts
  // are in and the last colour fades are done (and the splash has been up at least 0.7 s), the page is shown under the splash and the splash fades away.
  // The accent colour is remembered for the next start's glow.
  (function () {
    var t0 = Date.now();
    function accent() {
      try {
        var v = getComputedStyle(document.documentElement).getPropertyValue('--brand-accent').trim(), m;
        if (/^#[0-9a-f]{6}$/i.test(v)) return v;
        m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v); if (m) return '#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
        m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(v); if (m) return '#' + [m[1], m[2], m[3]].map(function (x) { return ('0' + (+x).toString(16)).slice(-2); }).join('');
      } catch (e) {}
      return null;
    }
    function gone(id) { var c = document.getElementById(id); if (c && c.parentNode) c.parentNode.removeChild(c); }
    function lift() {
      if (!document.getElementById('sicSplash') && !document.getElementById('sicCloak')) return;
      var a = accent(); if (a) lsSet('sic_bootac', a);
      gone('sicCloak');                                                               // the page appears under the splash...
      requestAnimationFrame(function () {
        document.documentElement.classList.add('sic-up');                            // ...and the splash fades off it
        setTimeout(function () { gone('sicSplash'); document.documentElement.classList.remove('sic-up'); }, 420);
      });
    }
    function done() {
      var go = function () { setTimeout(function () { requestAnimationFrame(function () { requestAnimationFrame(lift); }); }, Math.max(300, 700 - (Date.now() - t0))); };
      try { if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go, go); return; } } catch (e) {}
      go();
    }
    if (document.readyState === 'complete') done(); else window.addEventListener('load', done);
    setTimeout(function () { gone('sicCloak'); gone('sicSplash'); }, 4000);          // never stay hidden, whatever happens
  })();
  window.__SIC_LOOKIO__ = { cfgKeys: CFG, lsKeys: LS, migrateAtmo: migrateAtmo, collect: collect, check: check, apply: apply, markDone: function () { lsSet('sic_firstdone', '1'); } };
})();
