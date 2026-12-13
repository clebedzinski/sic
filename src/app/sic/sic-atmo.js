/* ============================================================================================
   SIC.atmo (v0.15.2): Atmosphere, the app side. Replaces "Weather" and "Weather layers".
     - Twelve effects in one button grid: Snow, Rain, Ripples, Fire, Smoke, Lightning, Fall, Bloom, Meteors, Dizzy, Noise, CRT lines. Tap to switch one on or off, any mix, all twelve if you like.
     - Every effect has its own hue, brightness, contrast, saturation, opacity and strength. Press and hold an effect (or tap its little sliders) to open its own sheet.
     - Randomize: which effects are on, their looks, or both. All off.
     - The drawing is done by sic-atmo-engine.js (the floating panel uses the same file).
   Stored in ONE setting, `atmo` = { v:1, on: { id: true }, f: { id: { hue, bri, con, sat, opa, int } } } (only what differs from normal is written).
   Phones and look files from before 0.15.2 (one weather effect, seven layers, one set of filters) are turned into this the first time they are read (migrateAtmo in sic-first.js).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, A = window.SICATMO; if (!SIC || !A) return;
  var $ = SIC.$, h = SIC.h, SHEET = 'sicAtmoSheet', eng = null, cur = 'snow', lp = false;
  SIC.cfg.def('atmo', null); SIC.cfg.def('miniWeather', true);

  // ------------------------------------------------------------------ the setting
  function get() { return A.norm(SIC.cfg.get('atmo')); }
  function compact(st) {
    var out = { v: 1, on: {}, f: {} };
    A.list.forEach(function (a) {
      var f = st.f[a.id], ch = f.int !== 2;
      if (st.on[a.id]) out.on[a.id] = true;
      A.fields.forEach(function (x) { if (f[x[0]] !== x[4]) ch = true; });
      if (ch) out.f[a.id] = { hue: f.hue, bri: f.bri, con: f.con, sat: f.sat, opa: f.opa, int: f.int };
    });
    return out;
  }
  function save(st) { SIC.cfg.set('atmo', compact(st)); }
  function setOn(id, on) { var st = get(); if (!A.byId[id]) return; st.on[id] = !!on; save(st); }
  function setField(id, key, val) { var st = get(); if (!A.byId[id]) return; st.f[id][key] = val; save(st); }
  function reset(id) { var st = get(); if (!A.byId[id]) return; st.f[id] = A.norm({}).f[id]; save(st); }
  function resetAll() { var st = get(); A.list.forEach(function (a) { st.f[a.id] = A.norm({}).f[a.id]; }); save(st); }
  function only(id) { var st = get(); A.list.forEach(function (a) { st.on[a.id] = a.id === id; }); save(st); }
  function allOff() { var st = get(); A.list.forEach(function (a) { st.on[a.id] = false; }); save(st); }
  function rint(a, b, step) { return Math.round((a + Math.random() * (b - a)) / step) * step; }
  function shuffle(o) {                                                              // o = { effects: bool, filters: bool }; what is on, how each looks, or both
    o = o || { effects: true, filters: true };
    var st = get(), ids = A.list.map(function (a) { return a.id; }), n, i, j, t, tgt;
    if (o.effects) {
      for (i = ids.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
      n = 1 + Math.floor(Math.random() * 4);
      A.list.forEach(function (a) { st.on[a.id] = ids.indexOf(a.id) < n; });
    }
    if (o.filters) {
      tgt = A.list.filter(function (a) { return st.on[a.id]; }); if (!tgt.length) tgt = A.list;
      tgt.forEach(function (a) { var f = st.f[a.id]; f.hue = rint(0, 355, 5); f.bri = rint(85, 125, 5); f.con = rint(85, 125, 5); f.sat = rint(70, 160, 5); f.opa = rint(50, 100, 5); f.int = 1 + Math.floor(Math.random() * 3); });
    }
    save(st); return st;
  }

  // ------------------------------------------------------------------ the engine, wired to the app
  function pal() {                                                                   // light or dark theme, and the accent colour
    try {
      if (typeof getActiveTheme === 'function') {
        var th = getActiveTheme(), bg = hexToRgb(th.bg) || { r: 0, g: 0, b: 0 }, ac = hexToRgb(th.accent) || { r: 245, g: 158, b: 11 };
        return { light: relLuminance(bg) > 0.4, acc: [ac.r, ac.g, ac.b] };
      }
    } catch (e) {}
    var o = { light: false, acc: [245, 158, 11] };
    try {
      var cs = getComputedStyle(document.documentElement), m = /^#?([0-9a-f]{6})$/i.exec(cs.getPropertyValue('--brand-bg').trim());
      if (m) { var n = parseInt(m[1], 16); o.light = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.5; }
      var a = cs.getPropertyValue('--brand-accent-rgb').trim().split(',').map(function (x) { return parseInt(x, 10); }); if (a.length === 3 && !isNaN(a[0])) o.acc = a;
    } catch (e) {}
    return o;
  }
  function engine() {
    if (eng) return eng;
    eng = A.create({ parent: document.body, fixed: true, size: function () { return { w: window.innerWidth, h: window.innerHeight }; }, state: get, pal: pal });
    window.addEventListener('resize', function () { clearTimeout(engine.rt); engine.rt = setTimeout(function () { if (eng.active().length) eng.refresh(); }, 150); });
    window.addEventListener('pointerdown', function (e) { eng.ripple(e.clientX, e.clientY); }, { passive: true });
    return eng;
  }
  function refresh() { engine().refresh(); syncGrids(); }
  window.SICATMO_THEME = function () { if (eng && eng.active().length) eng.refresh(); };   // the app calls this whenever the colour theme changes

  // ------------------------------------------------------------------ the settings group: one grid of twelve
  function gridHtml() {
    var st = get();
    return '<div class="grid grid-cols-3 gap-1.5 sic-atmo-grid" data-atmo-grid>' + A.list.map(function (a) {
      return '<button type="button" data-fx="' + a.id + '" class="chip sic-atmo-chip' + (st.on[a.id] ? ' active' : '') + '" aria-pressed="' + (st.on[a.id] ? 'true' : 'false') + '" title="' + h(a.label) + ': tap to switch, press and hold for its filters">' +
        '<i class="fa-solid ' + a.icon + '"></i>' + h(a.label) + '<span class="sic-atmo-tune" data-tune="' + a.id + '" role="button" aria-label="' + h(a.label) + ' filters"><i class="fa-solid fa-sliders"></i></span></button>';
    }).join('') + '</div>' +
      '<div class="grid grid-cols-2 gap-1.5 mt-2">' +
      '<button type="button" data-act="all" class="themed-input border rounded-lg px-2 py-2 text-[11px] font-black"><i class="fa-solid fa-dice mr-1"></i> Randomize everything</button>' +
      '<button type="button" data-act="eff" class="themed-input border rounded-lg px-2 py-2 text-[11px] font-black"><i class="fa-solid fa-shuffle mr-1"></i> Shuffle which are on</button>' +
      '<button type="button" data-act="flt" class="themed-input border rounded-lg px-2 py-2 text-[11px] font-black"><i class="fa-solid fa-palette mr-1"></i> Shuffle their looks</button>' +
      '<button type="button" data-act="off" class="themed-input border rounded-lg px-2 py-2 text-[11px] font-black"><i class="fa-solid fa-ban mr-1"></i> All off</button></div>' +
      '<p class="text-[10px] muted mt-2">Tap an effect to switch it on or off. Any mix works, even all twelve. <b>Press and hold</b> an effect (or tap its little sliders) to give it its own hue, brightness, contrast, saturation, opacity and strength. With Ripples on, tap anywhere to make a ripple. Flashing stays gentle, and moving effects pause when your phone asks for reduced motion.</p>';
  }
  function syncGrids() {
    var st = get();
    document.querySelectorAll('[data-atmo-grid]').forEach(function (g) {
      g.querySelectorAll('[data-fx]').forEach(function (b) { var on = !!st.on[b.getAttribute('data-fx')]; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    });
    renderSheet();
  }
  function bindGrid(el) {
    var timer = 0, sx = 0, sy = 0;
    function clear() { clearTimeout(timer); timer = 0; }
    el.addEventListener('pointerdown', function (e) {
      var b = e.target.closest && e.target.closest('[data-fx]'); if (!b || (e.target.closest && e.target.closest('[data-tune]'))) return;
      lp = false; sx = e.clientX; sy = e.clientY; clear();
      timer = setTimeout(function () { timer = 0; lp = true; try { if (navigator.vibrate) navigator.vibrate(18); } catch (x) {} openSheet(b.getAttribute('data-fx')); }, 480);
    });
    el.addEventListener('pointermove', function (e) { if (timer && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) clear(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { el.addEventListener(ev, clear); });
    el.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('[data-fx]')) e.preventDefault(); });
    el.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-tune]') : null, b = e.target.closest ? e.target.closest('[data-fx]') : null, a = e.target.closest ? e.target.closest('[data-act]') : null;
      if (t) { e.stopPropagation(); openSheet(t.getAttribute('data-tune')); return; }
      if (b) { if (lp) { lp = false; return; } var id = b.getAttribute('data-fx'); setOn(id, !get().on[id]); return; }
      if (a) { var k = a.getAttribute('data-act'); if (k === 'all') shuffle({ effects: true, filters: true }); else if (k === 'eff') shuffle({ effects: true }); else if (k === 'flt') shuffle({ filters: true }); else allOff(); }
    });
  }

  // ------------------------------------------------------------------ the sheet: one effect's own filters
  function sheetHtml() {
    var st = get(), a = A.byId[cur], f = st.f[cur], chips, out;
    chips = '<div class="sic-atmo-tabs">' + A.list.map(function (x) {
      return '<button type="button" data-pick="' + x.id + '" class="sic-chip' + (x.id === cur ? ' on' : '') + '" aria-label="' + h(x.label) + '"><i class="fa-solid ' + x.icon + '"></i><b>' + h(x.label) + '</b>' + (st.on[x.id] ? '<span class="sic-atmo-dot"></span>' : '') + '</button>';
    }).join('') + '</div>';
    out = chips + '<div class="flex items-center justify-between mt-3"><div class="min-w-0"><div class="text-sm font-black leading-tight">' + h(a.label) + '</div><div class="text-[10px] muted">' + h(a.help) + '</div></div>' +
      '<button type="button" class="switch sic-sw' + (st.on[cur] ? ' on' : '') + '" data-on aria-label="' + h(a.label) + ' on or off"><span class="dot"></span></button></div>' +
      '<div class="flex gap-1.5 mt-3" data-int>' + ['Low', 'Medium', 'High'].map(function (l, i) { return '<button type="button" data-i="' + (i + 1) + '" class="chip flex-1' + (f.int === i + 1 ? ' active' : '') + '">' + l + '</button>'; }).join('') + '</div>';
    A.fields.forEach(function (x) {
      out += '<div class="py-1.5"><div class="flex items-center justify-between"><span class="text-[12px] font-bold">' + x[1] + '</span><b class="text-[12px]" data-o="' + x[0] + '">' + f[x[0]] + x[6] + '</b></div>' +
        '<input type="range" data-f="' + x[0] + '" min="' + x[2] + '" max="' + x[3] + '" step="' + x[5] + '" value="' + f[x[0]] + '" class="sic-range w-full"></div>';
    });
    out += '<div class="grid grid-cols-2 gap-1.5 mt-2"><button type="button" data-act="rnd" class="themed-input border rounded-xl py-2.5 text-[11px] font-black"><i class="fa-solid fa-dice mr-1"></i> Randomize this one</button>' +
      '<button type="button" data-act="rst" class="themed-input border rounded-xl py-2.5 text-[11px] font-black">Put this one back to normal</button></div>';
    return out;
  }
  function renderSheet() {
    var m = $(SHEET); if (!m || m.classList.contains('hidden')) return;
    var bd = SIC.body(SHEET), keep = bd.scrollTop, drag = bd.querySelector('input[data-f]:active');
    if (drag) return;                                                                // do not rebuild the slider that is being dragged
    bd.innerHTML = sheetHtml(); bd.scrollTop = keep;
  }
  function openSheet(id) {
    if (id && A.byId[id]) cur = id;
    var m = SIC.modal(SHEET, 'Atmosphere', '', { icon: 'fa-cloud-bolt', z: 101 });
    if (!m._wired) {
      m._wired = true;
      var bd = SIC.body(SHEET);
      bd.addEventListener('click', function (e) {
        var p = e.target.closest('[data-pick]'), a = e.target.closest('[data-act]'), i = e.target.closest('#' + SHEET + ' [data-int] button'), on = e.target.closest('[data-on]');
        if (p) { cur = p.getAttribute('data-pick'); renderSheet(); }
        else if (on) setOn(cur, !get().on[cur]);
        else if (i) setField(cur, 'int', parseInt(i.getAttribute('data-i'), 10));
        else if (a) { var k = a.getAttribute('data-act'); if (k === 'rst') reset(cur); else if (k === 'rnd') { var st = get(), f = st.f[cur]; f.hue = rint(0, 355, 5); f.bri = rint(85, 125, 5); f.con = rint(85, 125, 5); f.sat = rint(70, 160, 5); f.opa = rint(50, 100, 5); f.int = 1 + Math.floor(Math.random() * 3); st.on[cur] = true; save(st); } }
      });
      bd.addEventListener('input', function (e) {
        var r = e.target.closest && e.target.closest('input[data-f]'); if (!r) return;
        var k = r.getAttribute('data-f'), x = null; A.fields.forEach(function (q) { if (q[0] === k) x = q; });
        setField(cur, k, parseInt(r.value, 10));
        var o = bd.querySelector('[data-o="' + k + '"]'); if (o) o.textContent = get().f[cur][k] + x[6];
      });
    }
    m.querySelector('[data-body]').innerHTML = sheetHtml(); SIC.openModal(SHEET);
  }

  // ------------------------------------------------------------------ settings
  SIC.settings.group({ id: 'atmosphere', page: 'look', title: 'Atmosphere', icon: 'fa-cloud-bolt', rows: [
    { type: 'html', id: 'atmoGrid', label: 'Atmosphere effects', help: 'snow rain ripples fire smoke lightning fall leaves bloom meteors dizzy noise crt lines weather randomize filters hue brightness contrast saturation opacity',
      html: function () { return '<div class="text-xs font-bold mb-1.5">Effects</div>' + gridHtml(); }, bind: function (el) { bindGrid(el); } },
    { type: 'toggle', key: 'miniWeather', def: true, label: 'Atmosphere on the floating panel', help: 'Shows your effects on the little panel that floats over other apps. A Fire at more than 30% opacity is held at 30% while the panel is up, so it stays readable; your own setting comes back in the app.' }
  ] });

  // ------------------------------------------------------------------ old phones: the old weather becomes the new setting, once
  function migrate() {
    try {
      var raw = SIC.cfg.raw(), L = window.__SIC_LOOKIO__;
      if (raw.atmo !== undefined || !L || !L.migrateAtmo) return;
      var m = L.migrateAtmo(raw, localStorage.getItem('ss_fx'));
      if (m) SIC.cfg.set('atmo', m);
    } catch (e) { SIC.err(e, 'atmo migrate'); }
  }

  // ------------------------------------------------------------------ public (SIC.fx stays as the old name for the same thing)
  SIC.atmo = { list: function () { return A.list.map(function (a) { return a.id; }); }, get: get, set: setOn, setField: setField, reset: reset, resetAll: resetAll, only: only, off: allOff, shuffle: shuffle, openFilters: openSheet, refresh: refresh,
    active: function () { return eng ? eng.active() : []; }, running: function () { return !!(eng && eng.running()); }, canvas: function (id) { return eng ? eng.canvas(id) : null; }, strike: function () { if (eng) eng.strike(); } };
  SIC.fx = { layers: function () { return ['lightning', 'fall', 'bloom', 'meteors', 'dizzy', 'noise', 'crt']; }, active: SIC.atmo.active, refresh: refresh, running: SIC.atmo.running, strike: SIC.atmo.strike, canvas: function () { return SIC.atmo.canvas('lightning'); } };
  SIC.on('cfg:atmo', refresh);
  function boot() { migrate(); if (Object.keys(get().on).some(function (k) { return get().on[k]; })) refresh(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
