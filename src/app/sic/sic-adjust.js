/* ============================================================================================
   SIC.adjust (v0.15.0): hue, brightness, contrast, saturation and opacity for each part of the app on its own.
   Settings > Look & feel > Adjust looks. A list of the parts (the whole app, header, tab bar, workout cards, pop-up windows, the floating rest timer, the floating tempo
   button, the mini button, the Atmosphere effects, and the floating panel that sits over other apps); tap one for five sliders and Reset.
   Opacity below 100% really makes the part see-through (the floating panel too: the window behind it shows). Nothing here changes what anything does.
   Stored in one setting `adj` = { <part>: { hue, bri, con, sat, opa } }; only values that differ from normal are written as CSS (<style id="sicAdjustCss">).
   The floating panel is a separate window: the app sends its five numbers with the rest of its state (sic-float.js snapshot.adj) and overlay.html applies them to itself.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, ID = 'sicAdjust';
  var F = [['hue', 'Hue', 0, 360, 0, 5, '°'], ['bri', 'Brightness', 40, 160, 100, 5, '%'], ['con', 'Contrast', 40, 160, 100, 5, '%'], ['sat', 'Saturation', 0, 200, 100, 5, '%'], ['opa', 'Opacity', 5, 100, 100, 5, '%']];
  var DEF = {}; F.forEach(function (f) { DEF[f[0]] = f[4]; });
  var T = [
    { id: 'page', label: 'The whole app', help: 'Everything you see in the app, all at once.', sel: 'body' },
    { id: 'header', label: 'Top bar and tabs', help: 'The title bar with its buttons, and the tab bar under it.', sel: 'header.themed-header, nav.themed-header' },
    { id: 'cards', label: 'Cards and lists', help: 'Exercise cards, routines, history and the other cards on the tabs.', sel: 'main .themed-card' },
    { id: 'windows', label: 'Pop-up windows', help: 'Settings and every other window that opens over the app.', sel: 'body > .sic-modal > div, body > [id$="Modal"] > div' },
    { id: 'rest', label: 'Floating rest timer', help: 'The little timer that floats over the app.', sel: '.rest-float' },
    { id: 'tempo', label: 'Floating tempo button', help: 'The rep tempo widget that floats over the app.', sel: '#floatingTempoWidget' },
    { id: 'minibtn', label: 'Mini-player button', help: 'The button that opens the floating panel.', sel: '#sicMiniBtn' },
    { id: 'weather', label: 'Atmosphere effects', help: 'Snow, rain, fire and the rest. Each effect has its own five sliders (and strength); you can also press and hold an effect under Atmosphere.', atmo: true },
    { id: 'panel', label: 'Floating panel over other apps', help: 'The mini-player window that stays on top of other apps. Lower the opacity to see through it.', panel: true }
  ];
  function dflt(id, key) { return DEF[key]; }                                                     // 0.15.5: the floating panel starts fully solid too (it used to start at 90%)
  (function () {                                                                                // ...and a phone still on the old 90% starting value moves to 100% once
    if (SIC.cfg.get('opaMig155')) return;
    var o = SIC.cfg.get('adj');
    if (o && typeof o === 'object' && o.panel && o.panel.opa === 90) { o = JSON.parse(JSON.stringify(o)); o.panel.opa = 100; SIC.cfg.set('adj', o); }
    SIC.cfg.set('opaMig155', true);
  })();
  var BYID = {}; T.forEach(function (t) { BYID[t.id] = t; });
  function shown() { return T.filter(function (t) { return !(t.panel && SIC.edition === 'web'); }); }          // the web edition has no floating panel
  var style = null, view = 'list', cur = null;

  function all() { var o = SIC.cfg.get('adj'); return o && typeof o === 'object' ? o : {}; }
  function clampV(f, v) { v = Math.round(+v); if (!isFinite(v)) return DEF[f[0]]; return Math.max(f[2], Math.min(f[3], v)); }
  function get(id, key) {
    var t = BYID[id], f = null; F.forEach(function (x) { if (x[0] === key) f = x; });
    var a = all()[id]; return a && a[key] != null ? clampV(f, a[key]) : dflt(id, key);
  }
  function vals(id) { var o = {}; F.forEach(function (f) { o[f[0]] = get(id, f[0]); }); return o; }
  function isDef(id) {
    if (BYID[id] && BYID[id].atmo) { try { var st = SIC.atmo.get(); return Object.keys(st.f).every(function (k) { var f = st.f[k]; return f.hue === 0 && f.bri === 100 && f.con === 100 && f.sat === 100 && f.opa === 100; }); } catch (e) { return true; } }
    var v = vals(id); return F.every(function (f) { return v[f[0]] === dflt(id, f[0]); }); }
  function filterOf(v) {
    var p = [];
    if (v.hue) p.push('hue-rotate(' + v.hue + 'deg)');
    if (v.bri !== 100) p.push('brightness(' + v.bri + '%)');
    if (v.con !== 100) p.push('contrast(' + v.con + '%)');
    if (v.sat !== 100) p.push('saturate(' + v.sat + '%)');
    return p.join(' ');
  }
  function set(id, key, val) {
    var t = BYID[id], f = null; F.forEach(function (x) { if (x[0] === key) f = x; });
    if (!t || !f) return;
    val = clampV(f, val);
    if (t.atmo) return;
    else { var a = Object.assign({}, all()); a[id] = Object.assign({}, a[id] || {}); a[id][key] = val; SIC.cfg.set('adj', a); }
    paint();
  }
  function reset(id) {
    var t = BYID[id]; if (!t) return;
    if (t.atmo) { try { SIC.atmo.resetAll(); } catch (e) {} }
    else { var a = Object.assign({}, all()); delete a[id]; SIC.cfg.set('adj', a); }
    paint();
  }
  function css() {
    var out = [];
    T.forEach(function (t) {
      if (!t.sel || isDef(t.id)) return;
      var v = vals(t.id), f = filterOf(v), r = [];
      if (f) r.push('filter:' + f + ' !important');
      if (v.opa !== 100) r.push('opacity:' + (v.opa / 100) + ' !important');
      if (r.length) out.push(t.sel.split(',').map(function (s) { return s.trim(); }).join(',') + '{' + r.join(';') + '}');
    });
    return out.join('\n');
  }
  function paint() {
    if (!style) { style = document.createElement('style'); style.id = 'sicAdjustCss'; document.head.appendChild(style); }
    style.textContent = css();
  }
  // what the floating panel gets
  function panelSpec() { var v = vals('panel'); return { f: filterOf(v), o: v.opa / 100 }; }

  // ------------------------------------------------------------------ the window
  function listHtml() {
    return '<div class="text-[11px] muted mb-2">Pick a part of SIC and change its hue, brightness, contrast, saturation and opacity on its own.</div>' +
      '<div class="space-y-1.5">' + shown().map(function (t) {
        var d = isDef(t.id);
        return '<button type="button" data-t="' + t.id + '" class="w-full text-left p-2.5 rounded-xl border sic-keep flex items-center gap-2" style="border-color:rgba(148,163,184,.3)"><span class="min-w-0 flex-1"><span class="block text-[12px] font-black leading-tight">' + h(t.label) + '</span><span class="block text-[10px] muted leading-snug">' + h(t.help) + '</span></span>' +
          (d ? '<span class="text-[10px] muted">Normal</span>' : '<span class="text-[10px] font-black themed-accent-text">Changed</span>') + '<i class="fa-solid fa-chevron-right text-[10px] muted"></i></button>';
      }).join('') + '</div><button type="button" data-act="resetall" class="w-full mt-3 py-2 text-[11px] font-bold muted">Put everything back to normal</button>';
  }
  function detailHtml() {
    var t = BYID[cur], v = vals(cur);
    var out = '<button type="button" data-act="all" class="sic-chip" style="margin-bottom:.6rem"><i class="fa-solid fa-chevron-left" style="margin-right:5px"></i>All parts</button><div class="text-sm font-black leading-tight">' + h(t.label) + '</div><div class="text-[11px] muted mb-2">' + h(t.help) + '</div>';
    F.forEach(function (f) {
      out += '<div class="py-1.5"><div class="flex items-center justify-between"><span class="text-[12px] font-bold">' + f[1] + '</span><b class="text-[12px]" data-o="' + f[0] + '">' + v[f[0]] + f[6] + '</b></div><input type="range" data-f="' + f[0] + '" min="' + f[2] + '" max="' + f[3] + '" step="' + f[5] + '" value="' + v[f[0]] + '" class="w-full" aria-label="' + f[1] + '"></div>';
    });
    out += '<button type="button" data-act="reset" class="w-full mt-2 py-2.5 themed-input border rounded-xl text-[11px] font-black">Put this back to normal</button>';
    if (cur === 'panel') out += '<div class="text-[10px] muted mt-2">Shown on the floating panel the next time it updates (right away while it is up).</div>';
    return out;
  }
  function render() {
    var m = $(ID); if (!m) return;
    SIC.body(ID).innerHTML = view === 'detail' ? detailHtml() : listHtml();
    var tt = m.querySelector('[data-title]'); if (tt) tt.textContent = view === 'detail' ? BYID[cur].label : 'Adjust looks';
  }
  function open(id) {
    if (id && BYID[id] && BYID[id].atmo) { try { SIC.atmo.openFilters(); } catch (e) { SIC.err(e, 'adjust atmo'); } return; }
    var m = SIC.modal(ID, 'Adjust looks', '', { icon: 'fa-sliders', z: 100 });
    view = id && BYID[id] ? 'detail' : 'list'; cur = id && BYID[id] ? id : null;
    if (!m._wired) {
      m._wired = true;
      var bd = SIC.body(ID);
      bd.addEventListener('click', function (ev) {
        var tb = ev.target.closest('button[data-t]'), a = ev.target.closest('button[data-act]');
        if (tb) { var tid = tb.getAttribute('data-t'); if (BYID[tid] && BYID[tid].atmo) { try { SIC.atmo.openFilters(); } catch (e) {} return; } cur = tid; view = 'detail'; render(); }
        else if (a) {
          var act = a.getAttribute('data-act');
          if (act === 'all') { view = 'list'; render(); }
          else if (act === 'reset') { reset(cur); render(); }
          else if (act === 'resetall') { T.forEach(function (t) { reset(t.id); }); render(); }
        }
      });
      bd.addEventListener('input', function (ev) {
        var r = ev.target.closest && ev.target.closest('input[data-f]'); if (!r || !cur) return;
        var k = r.getAttribute('data-f'), f = null; F.forEach(function (x) { if (x[0] === k) f = x; });
        set(cur, k, r.value);
        var o = bd.querySelector('[data-o="' + k + '"]'); if (o) o.textContent = get(cur, k) + f[6];
      });
    }
    render(); SIC.openModal(ID);
  }

  // ------------------------------------------------------------------ settings entries + API
  SIC.settings.group({ id: 'adjust', page: 'look', title: 'Adjust looks', icon: 'fa-sliders', rows: [
    { id: 'adjustopen', type: 'button', label: 'Hue, brightness, contrast, saturation, opacity', help: 'Each part of the app has its own five sliders: the whole app, the bars, cards, windows, the floating widgets, the weather and the floating panel (it can go see-through).', btn: 'Open' }
  ] });
  SIC.settings.action('adjustopen', function () { open(); });
  SIC.settings.group({ id: 'adjustpanel', page: 'float', title: 'Panel looks', icon: 'fa-sliders', rows: [
    { id: 'adjustpanelopen', type: 'button', label: 'Hue, brightness, contrast, saturation, opacity of the floating panel', help: 'Tint it, dim it or make it see-through.', btn: 'Adjust' }
  ] });
  SIC.settings.action('adjustpanelopen', function () { open('panel'); });
  SIC.adjust = { parts: function () { return shown().map(function (t) { return t.id; }); }, get: get, set: set, reset: reset, vals: vals, open: open, css: css, panel: panelSpec, isDefault: isDef };
  SIC.on('cfg:adj', paint);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
})();
