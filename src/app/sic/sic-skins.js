/* ============================================================================================
   SIC skins (v0.3): a skin = data (style parameters + colour/font themes + mini-mode shape), no code.
   "Star Strength Classic" is the original look: it adds no styling and owns the four original themes.
   Every other skin owns its own themes (ids "sk~<skin>~<variant>"); themes you make while a skin is active
   stay with that skin. Skins can be saved / imported as small JSON files (data only, no remote URLs).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  var CLASSIC = 'classic';
  var SK = {}, ORDER = [];
  SIC.cfg.def('skin', CLASSIC); SIC.cfg.def('skinTheme', {}); SIC.cfg.def('themeSkin', {}); SIC.cfg.def('skinSeeded', {});

  var SYS = { sans: "'Inter', sans-serif", serif: "Georgia, 'Times New Roman', serif", mono: "ui-monospace, 'SF Mono', Menlo, monospace", cond: "sans-serif-condensed, 'Arial Narrow', sans-serif", black: "sans-serif-black, 'Arial Black', sans-serif", light: "sans-serif-light, sans-serif", med: "sans-serif-medium, sans-serif", casual: "casual, cursive", smcaps: "sans-serif-smallcaps, sans-serif" };
  var BASE = { radius: 12, border: 1, borderStyle: 'solid', shadow: 'none', pattern: 'none', header: 'plain', upper: false, track: '0', head: '', space: 0, mini: { layout: 'stack', radius: 16, titlebar: true, perforated: false, hard: false } };
  var P_ALLOWED = {
    radius: [0, 40], border: [0, 4], space: [0, 2],
    borderStyle: ['solid', 'dashed', 'double'], shadow: ['none', 'soft', 'hard', 'glow'], pattern: ['none', 'ruled', 'grid', 'dots', 'stripes', 'scan', 'sunrise'],
    header: ['plain', 'hazard', 'underline', 'bar'], upper: [true, false], track: ['0', '.02em', '.05em', '.08em', '.14em'], head: ['', 'sans', 'serif', 'mono', 'cond', 'black', 'light', 'med', 'casual', 'smcaps'],
    mini: { layout: ['stack', 'strip'], radius: [0, 40], titlebar: [true, false], perforated: [true, false], hard: [true, false] }
  };

  function define(d) { SK[d.id] = d; if (ORDER.indexOf(d.id) < 0) ORDER.push(d.id); }
  function V(id, name, accent, bg, card, border, text) { return { id: id, name: name, accent: accent, bg: bg, card: card, border: border, text: text }; }
  function P(o, m) { var p = Object.assign({}, BASE, o); p.mini = Object.assign({}, BASE.mini, m || {}); return p; }

  // ----------------------------------------------------------------- the eight launch skins
  define({ id: CLASSIC, name: 'Star Strength Classic', tag: 'The original look. Four themes plus your own colours and fonts.', classic: true, font: "'Inter', sans-serif",
    params: P({}, {}), variants: Object.keys(originalThemes).map(function (k) { var t = originalThemes[k]; return Object.assign({}, t, { id: k }); }) });

  define({ id: 'ledger', name: 'Iron Ledger', tag: 'A paper training log: ruled pages, ink and stamps.', font: SYS.serif,
    params: P({ radius: 4, border: 2, pattern: 'ruled', header: 'underline', upper: true, track: '.08em', head: 'serif' }, { layout: 'stack', radius: 4, titlebar: false, perforated: true }),
    variants: [V('paper', 'Paper', '#B3261E', '#F3EBD7', '#FBF6E6', '#C9B98F', '#2B2A26'), V('blueprint', 'Blueprint', '#FFD166', '#0E2A47', '#123658', '#3E6A99', '#EAF3FF'), V('chalk', 'Chalkboard', '#F2C14E', '#1D2B24', '#243830', '#4B6B5E', '#F1F5EE')] });

  define({ id: 'neon', name: 'Neon Forge', tag: 'Dark glass, glowing edges, wide-tracked caps.', font: SYS.cond,
    params: P({ radius: 3, shadow: 'glow', pattern: 'grid', header: 'underline', upper: true, track: '.14em', head: 'cond' }, { layout: 'strip', radius: 3, titlebar: false }),
    variants: [V('magenta', 'Magenta Haze', '#FF2BD6', '#0A0612', '#140B24', '#5B2A86', '#F5E9FF'), V('cyan', 'Cyan Grid', '#00E5FF', '#03080F', '#081827', '#0E5A78', '#E6FBFF'), V('acid', 'Acid', '#B6FF00', '#060A05', '#0F1A0B', '#2F6B1E', '#F0FFE8')] });

  define({ id: 'garage', name: 'Garage Gym', tag: 'Concrete, steel and hazard tape. Square and loud.', font: SYS.cond,
    params: P({ radius: 0, border: 2, shadow: 'hard', pattern: 'stripes', header: 'hazard', upper: true, track: '.05em', head: 'black' }, { layout: 'stack', radius: 0, titlebar: true, hard: true }),
    variants: [V('hazard', 'Hazard', '#FFC400', '#151515', '#232323', '#3A3A3A', '#F2F2F2'), V('concrete', 'Concrete', '#C2410C', '#D9D9D4', '#ECECE7', '#8E8E86', '#1B1B1B'), V('rust', 'Rust', '#E2711D', '#1A1210', '#2A1C17', '#5B3A2D', '#F4E9E2')] });

  define({ id: 'terminal', name: 'Terminal', tag: 'Green-screen monospace with scanlines.', font: SYS.mono,
    params: P({ radius: 0, pattern: 'scan', header: 'bar', track: '.02em', head: 'mono' }, { layout: 'stack', radius: 0, titlebar: true }),
    variants: [V('phosphor', 'Phosphor', '#39FF6A', '#020A04', '#04140A', '#0E5A25', '#7CFF9B'), V('amber', 'Amber', '#FFB000', '#0B0700', '#1A1000', '#6B4500', '#FFC261'), V('ice', 'Ice', '#38C8FF', '#02080C', '#04141C', '#0E4E66', '#9BE7FF')] });

  define({ id: 'mono', name: 'Mono Minimal', tag: 'Hairlines, white space and one accent.', font: SYS.light,
    params: P({ radius: 2, header: 'underline', track: '.05em', head: 'light', space: 1 }, { layout: 'strip', radius: 2, titlebar: false }),
    variants: [V('ink', 'Ink', '#FFFFFF', '#0A0A0A', '#111111', '#2A2A2A', '#EDEDED'), V('paper', 'Paper', '#151515', '#F7F7F5', '#FFFFFF', '#DADAD5', '#151515'), V('signal', 'Signal', '#FF4D2E', '#0B0B0C', '#131315', '#2A2A2E', '#F2F2F3')] });

  define({ id: 'sunrise', name: 'Sunrise Lift', tag: 'Soft gradients and big friendly corners.', font: SYS.med,
    params: P({ radius: 22, shadow: 'soft', pattern: 'sunrise', head: 'med', space: 1 }, { layout: 'stack', radius: 28, titlebar: false }),
    variants: [V('dawn', 'Dawn', '#FF8A4C', '#2A1230', '#3B1B45', '#6A2F63', '#FFF1E8'), V('golden', 'Golden Hour', '#F26B1D', '#FFF4E6', '#FFFFFF', '#F3D2A8', '#3A2410'), V('lagoon', 'Lagoon', '#FFB347', '#06232B', '#0C3844', '#1F6F82', '#E8FCFF')] });

  define({ id: 'arcade', name: 'Pixel Pump', tag: 'Chunky borders, hard shadows, arcade colours.', font: SYS.mono,
    params: P({ radius: 0, border: 3, shadow: 'hard', pattern: 'dots', header: 'bar', upper: true, track: '.08em', head: 'black' }, { layout: 'stack', radius: 0, titlebar: true, hard: true }),
    variants: [V('cabinet', 'Cabinet', '#00E0FF', '#12062B', '#1E0B45', '#FFD400', '#FFFFFF'), V('candy', 'Candy', '#FF3D8B', '#FFF0F6', '#FFFFFF', '#1B1B3A', '#1B1B3A'), V('handheld', 'Handheld', '#9BBC0F', '#0F380F', '#306230', '#8BAC0F', '#E0F8D0')] });
  SK.arcade.variants.forEach(function (v) { v.font = SYS.mono; });

  // ----------------------------------------------------------------- CSS generated from the parameters
  function fullCss(id, p) {
    var S = 'html[data-skin="' + id + '"] ';
    var r = p.radius, r2 = Math.round(r * 0.6), bw = p.border, sp = p.space || 0, A = 'var(--brand-accent-rgb)';
    var sh = { none: 'none', soft: '0 10px 26px rgba(0,0,0,.30)', hard: '4px 4px 0 rgba(0,0,0,.55)', glow: '0 0 0 1px rgba(' + A + ',.30), 0 0 20px rgba(' + A + ',.20)' }[p.shadow] || 'none';
    var pat = { none: 'none', ruled: 'repeating-linear-gradient(to bottom, transparent 0 27px, rgba(' + A + ',.14) 27px 28px)', grid: 'linear-gradient(rgba(' + A + ',.07) 1px, transparent 1px), linear-gradient(90deg, rgba(' + A + ',.07) 1px, transparent 1px)', dots: 'radial-gradient(rgba(' + A + ',.22) 1.3px, transparent 1.6px)', stripes: 'repeating-linear-gradient(135deg, rgba(' + A + ',.07) 0 12px, transparent 12px 24px)', scan: 'repeating-linear-gradient(to bottom, rgba(0,0,0,.22) 0 1px, transparent 1px 3px)', sunrise: 'radial-gradient(120% 55% at 50% -8%, rgba(' + A + ',.30), transparent 62%)' }[p.pattern] || 'none';
    var psz = { grid: '28px 28px', dots: '18px 18px' }[p.pattern] || 'auto';
    var hf = p.head ? SYS[p.head] : '';
    var o = [];
    o.push(S + 'body{background-image:' + pat + ';background-size:' + psz + ';background-attachment:fixed;' + (p.pattern === 'scan' ? 'text-shadow:0 0 6px rgba(' + A + ',.35);' : '') + '}');
    o.push(S + '[class*="rounded-"]:not(.rounded-full):not(.sic-keep){border-radius:' + r2 + 'px !important}');
    o.push(S + '.themed-card[class*="rounded-"],' + S + '.hist-card,' + S + '.record-card,' + S + '.sic-panel,' + S + '.sic-tile,' + S + '.sic-sec{border-radius:' + r + 'px !important;border-width:' + bw + 'px;border-style:' + (p.borderStyle || 'solid') + ';box-shadow:' + sh + '}');
    o.push(S + '.sic-in,' + S + '.sic-ta,' + S + '.themed-input,' + S + '.chip,' + S + '.seg,' + S + '.sic-chip,' + S + '.partner-tab,' + S + '.partner-tabs,' + S + '.date-tile,' + S + '.set-pill,' + S + '.theme-act,' + S + '.sic-hit,' + S + '.sic-hub-search input,' + S + '.sic-tile-ic{border-radius:' + r2 + 'px !important}');
    if (r <= 6) o.push(S + '.switch,' + S + '.switch .dot,' + S + '.stat-chip,' + S + '.pr-badge,' + S + '.sic-chip{border-radius:' + r2 + 'px !important}');
    if (hf || p.upper || p.track !== '0') {
      o.push(S + 'h2,' + S + 'h3,' + S + 'h4,' + S + '.tab-btn,' + S + 'summary{' + (hf ? 'font-family:' + hf + ';' : '') + 'letter-spacing:' + (p.track || '0') + ';' + (p.upper ? 'text-transform:uppercase;' : '') + '}');
      o.push(S + '.sic-title{' + (hf ? 'font-family:' + hf + ';' : '') + (p.upper ? 'text-transform:uppercase;font-size:clamp(9px,2.5vw,12.5px);' : '') + 'letter-spacing:' + (p.upper ? '.02em' : (p.track || '0')) + '}' + S + '.sic-sub{letter-spacing:' + (p.upper ? '.03em' : (p.track || '0')) + '}');
    }
    o.push(S + '.sic-toast{border-radius:' + Math.min(r, 20) + 'px;border-width:' + bw + 'px;border-style:' + (p.borderStyle || 'solid') + ';box-shadow:' + (p.shadow === 'none' ? '0 8px 24px rgba(0,0,0,.30)' : sh) + '}');          // the toast wears the skin: its corners, border and shadow (its colours come from the theme variables)
    if (sp) o.push(S + 'main{padding-left:1.1rem;padding-right:1.1rem}' + S + '.space-y-4>*+*{margin-top:1.35rem}' + S + '.themed-card:not(button):not(.sic-dock):not(.fixed):not(.absolute){padding-top:1.05rem;padding-bottom:1.05rem}');       // (v0.11.1: cards only - the docked header, buttons and floating panels are .themed-card too and were stretched by it)
    if (p.header === 'hazard') o.push(S + '.themed-header{border-bottom:6px solid transparent;border-image:repeating-linear-gradient(135deg,var(--brand-accent) 0 12px,#111 12px 24px) 1}');
    else if (p.header === 'underline') o.push(S + '.themed-header{border-bottom:2px solid var(--brand-accent)}');
    else if (p.header === 'bar') o.push(S + '.themed-header{border-bottom:' + Math.max(2, bw) + 'px solid var(--brand-accent);box-shadow:0 4px 0 rgba(' + A + ',.25)}');
    if (p.shadow === 'hard') o.push(S + 'button.themed-accent-bg,' + S + '.themed-accent-bg[onclick]{box-shadow:3px 3px 0 rgba(0,0,0,.55)}' + S + 'button.themed-accent-bg:active{box-shadow:0 0 0 rgba(0,0,0,0);transform:translate(3px,3px)}');
    if (p.shadow === 'glow') o.push(S + '.themed-accent-bg{box-shadow:0 0 14px rgba(' + A + ',.45)}' + S + '.themed-accent-text{text-shadow:0 0 10px rgba(' + A + ',.45)}');
    return o.join('\n');
  }
  function skinCss(sk) { return sk.classic ? '' : fullCss(sk.id, sk.params); }

  // ----------------------------------------------------------------- which theme belongs to which skin
  function skinOfTheme(id) {
    var m = SIC.cfg.get('themeSkin') || {};
    if (m[id]) return m[id];
    if (id.indexOf('sk~') === 0) return id.split('~')[1];
    return CLASSIC;
  }
  function claimAll() {                                  // themes made while a skin is active stay with that skin
    var m = SIC.cfg.get('themeSkin') || {}, act = SIC.cfg.get('skin') || CLASSIC, nm = null;
    Object.keys(appState.themes).forEach(function (id) {
      if (!m[id] && id.indexOf('custom_') === 0) { nm = nm || Object.assign({}, m); nm[id] = act; }
    });
    if (nm) SIC.cfg.set('themeSkin', nm);
  }
  function themesOf(skinId) { return Object.keys(appState.themes).filter(function (id) { return skinOfTheme(id) === skinId; }); }
  function seed(sk, force) {                             // a skin's own themes are created the first time it is used
    if (sk.classic) {
      if (force) Object.keys(originalThemes).forEach(function (k) { appState.themes[k] = JSON.parse(JSON.stringify(originalThemes[k])); });
      return;
    }
    var seeded = SIC.cfg.get('skinSeeded') || {};
    if (seeded[sk.id] && !force) return;
    sk.variants.forEach(function (v) {
      var id = 'sk~' + sk.id + '~' + v.id;
      if (force || !appState.themes[id]) appState.themes[id] = normalizeTheme({ id: id, name: v.name, accent: v.accent, bg: v.bg, card: v.card, border: v.border, text: v.text, font: v.font || sk.font, builtin: true }, id);
    });
    var n = Object.assign({}, seeded); n[sk.id] = true; SIC.cfg.set('skinSeeded', n);
  }
  function defaultTheme(skinId) {
    var sk = SK[skinId] || SK[CLASSIC], rem = (SIC.cfg.get('skinTheme') || {})[skinId];
    if (rem && appState.themes[rem] && skinOfTheme(rem) === skinId) return rem;
    var list = themesOf(skinId);
    if (!list.length) { seed(sk, true); list = themesOf(skinId); }
    if (sk.classic && list.indexOf('midnight') >= 0) return 'midnight';
    return list[0] || null;
  }

  // --brand-accent-ink: the accent colour used as small TEXT. A pale accent (golden, candy, concrete ...) is fine as a fill but too faint as writing on the card,
  // so it is pulled toward the theme's text colour until it reads (5:1) on both the card and the page background. A dark theme's bright accent stays as it is.
  function inkVar() {
    var t = getActiveTheme(), a = hexToRgb(t.accent), c = hexToRgb(t.card), g = hexToRgb(t.bg), x = hexToRgb(t.text), k, m;
    function cr(p, q) { var l1 = relLuminance(p), l2 = relLuminance(q); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
    if (!a || !c || !g || !x) { document.documentElement.style.removeProperty('--brand-accent-ink'); return; }
    for (k = 0; k <= 20; k++) {
      m = { r: a.r + (x.r - a.r) * k / 20, g: a.g + (x.g - a.g) * k / 20, b: a.b + (x.b - a.b) * k / 20 };
      if (Math.min(cr(m, c), cr(m, g)) >= 5) break;
    }
    document.documentElement.style.setProperty('--brand-accent-ink', rgbToHex(m.r, m.g, m.b));
  }

  // keep the app's theme functions skin-aware
  var _aat = window.applyActiveTheme;
  window.applyActiveTheme = function () {
    claimAll();
    var act = SIC.cfg.get('skin') || CLASSIC, cur = appState.activeThemeId;
    if (!appState.themes[cur] || skinOfTheme(cur) !== act) { var d = defaultTheme(act); if (d) appState.activeThemeId = d; }
    var r = _aat.apply(this, arguments);
    try { inkVar(); } catch (e) { /* the plain accent colour is used for text then */ }
    var m = SIC.cfg.get('skinTheme') || {};
    if (m[act] !== appState.activeThemeId) { m = Object.assign({}, m); m[act] = appState.activeThemeId; SIC.cfg.set('skinTheme', m); }
    return r;
  };
  var _grid = window.renderThemeSelectionGrid;
  window.renderThemeSelectionGrid = function () {
    var all = appState.themes, act = SIC.cfg.get('skin') || CLASSIC, sub = {};
    Object.keys(all).forEach(function (k) { if (skinOfTheme(k) === act) sub[k] = all[k]; });
    appState.themes = sub;
    try { _grid(); } finally { appState.themes = all; }
    var g = $('themeSelectionGrid');
    if (g && act !== CLASSIC && SK[act]) g.insertAdjacentHTML('afterbegin', '<div class="text-[10px] muted mb-1">Themes of the &ldquo;' + h(SK[act].name) + '&rdquo; skin</div>');
  };
  var _del = window.deleteTheme;
  window.deleteTheme = function (id) {
    var s = skinOfTheme(id);
    if (themesOf(s).length <= 1) { showCustomDialog({ title: 'Cannot Delete', message: 'Every skin needs at least one theme.' }); return; }
    return _del.apply(this, arguments);
  };

  // ----------------------------------------------------------------- applying a skin
  var styleEl = null;
  function ensureStyle() { if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'sicSkinCss'; document.head.appendChild(styleEl); } return styleEl; }
  function paint(sk) { document.documentElement.setAttribute('data-skin', sk.id); ensureStyle().textContent = skinCss(sk); }
  function apply(id, themeId, quiet) {
    var sk = SK[id] || SK[CLASSIC]; id = sk.id;
    seed(sk); paint(sk);
    SIC.cfg.set('skin', id);
    var t = (themeId && appState.themes[themeId] && skinOfTheme(themeId) === id) ? themeId : defaultTheme(id);
    if (t) selectTheme(t); else applyActiveTheme();
    if (!quiet) SIC.saveNow();
    SIC.emit('skin', id, appState.activeThemeId);
    return { skin: id, theme: appState.activeThemeId };
  }
  function current() { var id = SIC.cfg.get('skin') || CLASSIC; return { skin: SK[id] ? id : CLASSIC, theme: appState.activeThemeId }; }
  function resetColours() {
    var id = SIC.cfg.get('skin') || CLASSIC, sk = SK[id];
    if (sk.classic) { seed(sk, true); }
    else {
      themesOf(id).forEach(function (t) { if (t.indexOf('sk~') === 0) delete appState.themes[t]; });
      seed(sk, true);
    }
    var m = Object.assign({}, SIC.cfg.get('skinTheme') || {}); delete m[id]; SIC.cfg.set('skinTheme', m);
    var d = defaultTheme(id); if (d) selectTheme(d);
    SIC.saveNow();
  }

  // ----------------------------------------------------------------- user skins: validate / import / export
  var FONT_OK = null;
  function fontAllowed(f) {
    if (!FONT_OK) { FONT_OK = {}; fontOptions.forEach(function (o) { FONT_OK[o.value] = 1; }); Object.keys(SYS).forEach(function (k) { FONT_OK[SYS[k]] = 1; }); }
    return !!FONT_OK[f];
  }
  function validateSkin(o) {
    var errs = [], warn = [];
    if (!o || o.sic !== 'skin' || o.version !== 1) return { errs: ['This is not a SIC skin file (expected {"sic":"skin","version":1,...}).'], warn: warn };
    var name = String(o.name || '').trim();
    if (!name || name.length > 40) errs.push('The skin needs a name (1-40 characters).');
    var p = o.params || {}, out = {}, n;
    Object.keys(P_ALLOWED).forEach(function (k) {
      if (k === 'mini' || p[k] === undefined) return;
      var a = P_ALLOWED[k];
      if (a.length === 2 && typeof a[0] === 'number') { n = +p[k]; if (!isFinite(n) || n < a[0] || n > a[1]) { warn.push('params.' + k + ' must be ' + a[0] + '-' + a[1] + ' - ignored.'); return; } out[k] = Math.round(n); }
      else if (a.indexOf(p[k]) >= 0) out[k] = p[k]; else warn.push('params.' + k + ' = "' + p[k] + '" is not allowed - ignored.');
    });
    var m = p.mini || {}, mo = {};
    Object.keys(P_ALLOWED.mini).forEach(function (k) {
      if (m[k] === undefined) return; var a = P_ALLOWED.mini[k];
      if (a.length === 2 && typeof a[0] === 'number') { n = +m[k]; if (isFinite(n) && n >= a[0] && n <= a[1]) mo[k] = Math.round(n); else warn.push('params.mini.' + k + ' out of range - ignored.'); }
      else if (a.indexOf(m[k]) >= 0) mo[k] = m[k]; else warn.push('params.mini.' + k + ' not allowed - ignored.');
    });
    var vs = [];
    (o.variants || []).slice(0, 6).forEach(function (v, i) {
      var ok = ['accent', 'bg', 'card', 'border', 'text'].every(function (c) { return /^#[0-9a-fA-F]{6}$/.test(String(v[c] || '')); });
      if (!ok) { warn.push('variant ' + (i + 1) + ' needs 6-digit hex colours for accent, bg, card, border and text - skipped.'); return; }
      vs.push({ id: 'v' + i, name: String(v.name || 'Variant ' + (i + 1)).slice(0, 30), accent: v.accent, bg: v.bg, card: v.card, border: v.border, text: v.text, font: fontAllowed(v.font) ? v.font : undefined });
    });
    if (!vs.length) errs.push('The skin needs at least one valid colour variant.');
    return { errs: errs, warn: warn, skin: errs.length ? null : { name: name, tag: String(o.tag || '').slice(0, 90), author: String(o.author || '').slice(0, 40), params: P(out, mo), variants: vs } };
  }
  function userSkins() { try { return JSON.parse(localStorage.getItem('sic_userskins') || '[]'); } catch (e) { return []; } }
  function saveUserSkins(a) { try { localStorage.setItem('sic_userskins', JSON.stringify(a)); } catch (e) {} }
  function registerUser(u) { define({ id: u.id, name: u.name, tag: u.tag, author: u.author, user: true, font: SYS.sans, params: u.params, variants: u.variants }); }
  function importSkin(text) {
    var o; try { o = JSON.parse(text); } catch (e) { return { ok: false, errs: ['Not valid JSON: ' + e.message], warn: [] }; }
    var v = validateSkin(o);
    if (v.errs.length) return { ok: false, errs: v.errs, warn: v.warn };
    var id = 'u_' + String(o.id || o.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
    var all = userSkins().filter(function (x) { return x.id !== id; }), rec = Object.assign({ id: id }, v.skin);
    all.push(rec); saveUserSkins(all);
    if (SK[id]) { themesOf(id).forEach(function (t) { delete appState.themes[t]; }); var sd = Object.assign({}, SIC.cfg.get('skinSeeded')); delete sd[id]; SIC.cfg.set('skinSeeded', sd); }
    delete SK[id]; ORDER = ORDER.filter(function (x) { return x !== id; }); registerUser(rec);
    return { ok: true, id: id, name: rec.name, warn: v.warn, errs: [] };
  }
  function exportSkin(id) {
    var sk = SK[id]; if (!sk) return null;
    var live = themesOf(id).map(function (t) { return appState.themes[t]; });
    var src = live.length ? live : sk.variants;
    var vars = src.slice(0, 6).map(function (v) { return { name: v.name, accent: v.accent, bg: v.bg, card: v.card, border: v.border, text: v.text, font: v.font }; });
    return JSON.stringify({ sic: 'skin', version: 1, id: sk.id.replace(/^u_/, ''), name: sk.classic ? 'My Skin' : sk.name, tag: sk.classic ? 'Made from Classic' : sk.tag, author: sk.author || 'SIC', params: sk.params, variants: vars }, null, 1);
  }
  function deleteUserSkin(id) {
    saveUserSkins(userSkins().filter(function (x) { return x.id !== id; }));
    themesOf(id).forEach(function (t) { delete appState.themes[t]; });
    delete SK[id]; ORDER = ORDER.filter(function (x) { return x !== id; });
    if (SIC.cfg.get('skin') === id) apply(CLASSIC, undefined, true);
    SIC.saveNow();
  }

  // ----------------------------------------------------------------- gallery UI
  function previewHtml(sk, v) {
    var p = sk.params, r = Math.min(p.radius, 14), r2 = Math.round(r * 0.6), bw = Math.max(1, Math.min(p.border, 3));
    var shadow = p.shadow === 'hard' ? '3px 3px 0 rgba(0,0,0,.5)' : p.shadow === 'glow' ? '0 0 10px ' + v.accent + '66' : 'none';
    var f = p.head ? SYS[p.head] : (v.font || sk.font);
    return '<div style="background:' + v.bg + ';border-radius:' + r + 'px;padding:7px;border:' + bw + 'px solid ' + v.border + ';box-shadow:' + shadow + '">' +
      '<div style="color:' + v.text + ';font:800 10px ' + f + ';' + (p.upper ? 'text-transform:uppercase;' : '') + 'letter-spacing:' + (p.track || 0) + ';white-space:nowrap;overflow:hidden">Bench Press</div>' +
      '<div style="display:flex;gap:3px;margin-top:5px;align-items:center"><span style="flex:1;height:12px;background:' + v.card + ';border:1px solid ' + v.border + ';border-radius:' + r2 + 'px"></span><span style="flex:1;height:12px;background:' + v.card + ';border:1px solid ' + v.border + ';border-radius:' + r2 + 'px"></span><span style="width:26px;height:12px;background:' + v.accent + ';border-radius:' + r2 + 'px"></span></div></div>';
  }
  function liveVariant(sk) {
    var t = (SIC.cfg.get('skinTheme') || {})[sk.id];
    if (t && appState.themes[t] && skinOfTheme(t) === sk.id) return appState.themes[t];
    return sk.variants[0];
  }
  // The gallery has two levels (v0.14.1): the list of skins, and - after you tap one - that skin's own page with its colour and font themes
  // (pick, edit, add), the Save / Share / Restore buttons. The original theme block (the one Settings used to show further down Look & feel) is moved in here while the page is open.
  var view = 'list';
  function themesBlock() { var g = $('themeSelectionGrid'); return g ? (g.closest('.sic-adopt') || g.closest('.space-y-2')) : null; }
  function parkThemes() { var blk = themesBlock(), st = $('sicHubStash'); if (blk && st && blk.parentNode !== st) st.appendChild(blk); }
  function listHtml() {
    var act = SIC.cfg.get('skin') || CLASSIC;
    var out = '<div class="text-[11px] muted mb-2">Tap a skin to use it. Its colour and font themes open next.</div><div class="grid grid-cols-2 gap-2">' + ORDER.map(function (id) {
      var s = SK[id];
      return '<button type="button" data-skin="' + id + '" class="text-left p-1.5 rounded-xl border sic-keep ' + (id === act ? 'themed-accent-border' : '') + '" style="' + (id === act ? 'border-width:2px' : 'border-color:rgba(148,163,184,.3)') + '">' + previewHtml(s, liveVariant(s)) + '<div class="px-1 pt-1.5 pb-0.5"><div class="text-[11px] font-black leading-tight">' + h(s.name) + (id === act ? ' <span class="themed-accent-text">&#10003;</span>' : '') + '</div><div class="text-[10px] muted leading-tight">' + h(s.tag || '') + '</div></div></button>';
    }).join('') + '</div>';
    out += '<button type="button" data-act="studio" class="w-full mt-3 py-2.5 themed-accent-bg rounded-xl text-[11px] font-black"><i class="fa-solid fa-wand-magic-sparkles"></i> Build your own skin</button>';
    out += '<button type="button" data-act="import" class="w-full mt-2 py-2.5 themed-input border rounded-xl text-[11px] font-black"><i class="fa-solid fa-file-import"></i> Add a skin from a file</button>';
    out += IMPORT_PANEL;
    return out;
  }
  var IMPORT_PANEL = '<div id="sicSkImp" class="hidden mt-3 space-y-2"><textarea id="sicSkTa" rows="6" spellcheck="false" class="sic-ta" placeholder="Paste a SIC skin file here, or choose one:"></textarea><div class="flex items-center gap-2"><label class="sic-filebtn"><input type="file" id="sicSkFile" accept="*/*"><i class="fa-solid fa-folder-open"></i> Choose file</label><button type="button" data-act="doimport" class="flex-1 py-2.5 themed-accent-bg rounded-xl text-[11px] font-black">Add skin</button></div><div id="sicSkMsg" class="text-[11px]"></div></div>';
  function detailHtml() {
    var act = SIC.cfg.get('skin') || CLASSIC, sk = SK[act] || SK[CLASSIC];
    var out = '<button type="button" data-act="all" class="sic-chip" style="margin-bottom:.6rem"><i class="fa-solid fa-chevron-left" style="margin-right:5px"></i>All skins</button>';
    out += '<div class="flex items-center gap-3"><div style="width:42%;flex:0 0 42%">' + previewHtml(sk, liveVariant(sk)) + '</div><div class="min-w-0"><div class="text-sm font-black leading-tight">' + h(sk.name) + '</div><div class="text-[11px] muted leading-tight mt-0.5">' + h(sk.tag || '') + '</div></div></div>';
    out += '<div id="sicSkThemeHost" class="mt-4"></div>';
    out += '<div class="grid grid-cols-2 gap-2 mt-3"><button type="button" data-act="export" class="py-2.5 themed-input border rounded-xl text-[11px] font-black"><i class="fa-solid fa-file-export"></i> Save file</button><button type="button" data-act="share" class="py-2.5 themed-input border rounded-xl text-[11px] font-black"><i class="fa-solid fa-share-nodes"></i> Share</button></div>';
    out += sk.user ? '<button type="button" data-act="studioedit" class="w-full mt-2 py-2.5 themed-input border rounded-xl text-[11px] font-black"><i class="fa-solid fa-wand-magic-sparkles"></i> Edit in the Skin Studio</button>' : '<button type="button" data-act="studiocopy" class="w-full mt-2 py-2.5 themed-input border rounded-xl text-[11px] font-black"><i class="fa-solid fa-wand-magic-sparkles"></i> Make my own from this skin</button>';
    if (sk.user) out += '<button type="button" data-act="delete" class="w-full mt-2 py-2 text-[11px] font-bold text-red-400">Remove this imported skin</button>';
    out += '<button type="button" data-act="reset" class="w-full mt-1 py-2 text-[11px] font-bold muted">Restore this skin\'s original colours</button>';
    return out;
  }
  function galleryHtml() { return view === 'detail' ? detailHtml() : listHtml(); }
  function paintGallery() {
    parkThemes();                                                                     // never leave the themes block inside a box that is about to be rewritten
    SIC.body('sicSkins').innerHTML = galleryHtml();
    if (view === 'detail') { var host = $('sicSkThemeHost'), blk = themesBlock(); if (host && blk) { host.appendChild(blk); try { window.renderThemeSelectionGrid(); } catch (e) { SIC.err(e, 'skin themes'); } } }
    var tt = $('sicSkins') && $('sicSkins').querySelector('[data-title]'); if (tt) tt.textContent = view === 'detail' ? (SK[SIC.cfg.get('skin') || CLASSIC] || SK[CLASSIC]).name : 'Skins';
    var f = $('sicSkFile');
    if (f) f.addEventListener('change', function () { var file = this.files && this.files[0]; if (!file) return; var rd = new FileReader(); rd.onload = function () { $('sicSkTa').value = String(rd.result || ''); }; rd.readAsText(file); });
  }
  function openGallery(detail) {
    var m = SIC.modal('sicSkins', 'Skins', '', { icon: 'fa-palette', z: 90 });
    view = detail === 'detail' ? 'detail' : 'list';
    if (!m._wired) {
      m._wired = true;
      SIC.on('modal:close', function (id) { if (id === 'sicSkins') { parkThemes(); view = 'list'; } });
      SIC.body('sicSkins').addEventListener('click', function (ev) {
        var s = ev.target.closest('button[data-skin]'), t = ev.target.closest('button[data-theme]'), a = ev.target.closest('button[data-act]');   // (button[...]: <html> itself carries data-skin)
        if (s) { apply(s.getAttribute('data-skin')); view = 'detail'; paintGallery(); try { SIC.body('sicSkins').scrollTop = 0; $('sicSkins').scrollTop = 0; } catch (e) {} }
        else if (t) { selectTheme(t.getAttribute('data-theme')); SIC.saveNow(); paintGallery(); }
        else if (a) {
          var act = a.getAttribute('data-act'), cur = SIC.cfg.get('skin') || CLASSIC;
          if (act === 'all') { view = 'list'; paintGallery(); }
          else if (act === 'export') SIC.saveFile('skin-' + cur.replace(/^u_/, '') + '.sic-skin.json', 'application/json', exportSkin(cur));
          else if (act === 'share') SIC.share('SIC skin: ' + SK[cur].name, exportSkin(cur));
          else if (act === 'import') $('sicSkImp').classList.toggle('hidden');
          else if (act === 'studio') { if (SIC.studio) SIC.studio.open(); }
          else if (act === 'studiocopy') { if (SIC.studio) SIC.studio.open({ from: cur }); }
          else if (act === 'studioedit') { if (SIC.studio) SIC.studio.open({ edit: cur }); }
          else if (act === 'reset') SIC.choose({ title: 'Restore original colours?', message: 'This skin\'s themes go back to their original colours and fonts. Themes you added to it are kept.', options: [{ label: 'Restore', kind: 'primary', value: 'ok' }] }, function (x) { if (x === 'ok') { resetColours(); paintGallery(); } });
          else if (act === 'delete') SIC.choose({ title: 'Remove skin?', message: 'The imported skin is deleted from this device.', options: [{ label: 'Remove', kind: 'danger', value: 'ok' }] }, function (x) { if (x === 'ok') { deleteUserSkin(cur); paintGallery(); } });
          else if (act === 'doimport') {
            var r = importSkin($('sicSkTa').value), box = $('sicSkMsg');
            box.innerHTML = r.ok ? '<span class="themed-accent-text font-bold">Imported "' + h(r.name) + '".</span>' + (r.warn.length ? '<br><span class="muted">' + r.warn.map(h).join('<br>') + '</span>' : '') : '<span class="text-red-400 font-bold">' + r.errs.map(h).join('<br>') + '</span>';
            if (r.ok) { apply(r.id); paintGallery(); SIC.toast('Skin "' + r.name + '" applied'); }
          }
        }
      });
    }
    paintGallery(); SIC.openModal('sicSkins');
  }

  // ----------------------------------------------------------------- settings, API, start-up
  SIC.settings.group({ id: 'look', title: 'Look & feel', icon: 'fa-palette', rows: [
    { id: 'skin', type: 'button', label: 'Skin', help: 'Restyles every screen and the floating panel. Tap a skin and its colour and font themes open next. Classic keeps the original look.', btn: 'Choose' },
    { id: 'skinthemes', type: 'button', label: 'Colours & fonts', help: 'The colour and font themes of the skin you are using: pick one, edit it or add your own.', btn: 'Open' }
  ] });
  SIC.settings.action('skin', function () { openGallery(); });
  SIC.settings.action('skinthemes', function () { openGallery('detail'); });

  userSkins().forEach(function (u) { try { registerUser(u); } catch (e) { SIC.err(e, 'user skin'); } });
  SIC.skins = {
    list: function () { return ORDER.map(function (id) { return { id: id, name: SK[id].name, user: !!SK[id].user, themes: themesOf(id).length }; }); },
    get: function (id) { return SK[id]; }, apply: apply, current: current, open: openGallery, resetColours: resetColours,
    preview: function (sk, v) { return previewHtml(sk, v); }, allowed: P_ALLOWED,
    exportSkin: exportSkin, importSkin: importSkin, validate: validateSkin, css: function (id) { return skinCss(SK[id]); }, themesOf: themesOf, SYS: SYS, BASE: BASE,
    miniLayout: function () { var s = SK[SIC.cfg.get('skin') || CLASSIC] || SK[CLASSIC]; return (s.params.mini && s.params.mini.layout) || 'stack'; }
  };

  // start-up (before the app's own DOMContentLoaded handler runs): its first applyActiveTheme() picks the skin's theme
  (function init() {
    var id = SIC.cfg.get('skin') || CLASSIC;
    if (!SK[id]) { id = CLASSIC; SIC.cfg.set('skin', id); }
    paint(SK[id]); seed(SK[id]); claimAll();
  })();
})();
