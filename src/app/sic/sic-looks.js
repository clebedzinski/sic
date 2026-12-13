/* ============================================================================================
   SIC lifter looks (v0.11.0): in Duo mode on one phone each lifter can have their own look and sound.
   The first lifter's look is the app's own (the theme and skin you picked). The second lifter can have a theme of their own (colours and font):
   while they are up, the Log tab wears it, and their colour (cards, rest timer, records) is theirs everywhere. Their sound pack plays for their
   own sets and rest alerts (see sic-audio.js). The tempo numbers stay shared because the metronome paces whoever is lifting.
   Two linked phones carry each lifter's look across by themselves (sic-link.js / sic-partner.js): this file is only about one phone with two lifters.
   Settings > Duo mode > Each lifter's look and sound.   SIC.looks.options(), SIC.looks.apply(), SIC.looks.themeById(id)
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC;
  if (!SIC || !SIC.skins) return;
  SIC.cfg.def('lookRobin', ''); SIC.cfg.def('sndRobin', '');
  var scoped = [], lastSig = '';

  function themeById(id) {                                                   // a theme the app has, or one of a skin's own themes that has not been used yet
    var t, m, sk, i, v;
    if (!id) return null;
    t = appState.themes[id];
    if (t) return t;
    if (/^sk~/.test(id)) {
      m = id.split('~'); sk = SIC.skins.get(m[1]);
      if (sk && sk.variants) for (i = 0; i < sk.variants.length; i++) { v = sk.variants[i]; if (v.id === m[2]) return { id: id, name: v.name, accent: v.accent, bg: v.bg, card: v.card, border: v.border, text: v.text, font: v.font || sk.font }; }
    }
    return null;
  }
  function robinTheme() { return themeById(SIC.cfg.get('lookRobin')); }
  function options() {
    var out = [['', 'Same as ' + partnerName('batman')]], seen = {};
    SIC.skins.list().forEach(function (s) {
      var sk = SIC.skins.get(s.id), ids = SIC.skins.themesOf(s.id).slice();
      if (s.id !== 'classic') ((sk && sk.variants) || []).forEach(function (v) { var id = 'sk~' + s.id + '~' + v.id; if (ids.indexOf(id) < 0) ids.push(id); });   // (the classic skin's themes are the plain ones above, not listed twice)
      ids.forEach(function (id) { var t = themeById(id); if (t && !seen[id]) { seen[id] = 1; out.push([id, (s.id === 'classic' ? '' : s.name + ' · ') + (t.name || id)]); } });
    });
    return out;
  }
  function soundOptions() {
    var out = [['', 'Same as ' + partnerName('batman')]];
    try { SIC.snd.packs().forEach(function (p) { out.push([p.id, p.name]); }); } catch (e) {}
    return out;
  }

  function pairs(str) {
    return String(str).split(';').map(function (d) { var i = d.indexOf(':'); return i > 0 ? [d.slice(0, i).trim(), d.slice(i + 1).trim()] : null; }).filter(function (x) { return !!x; });
  }
  function clearScope(t) { scoped.forEach(function (n) { t.style.removeProperty(n); }); scoped = []; }

  function apply(force) {
    var t = document.getElementById('tab-log'), r = document.documentElement, rl = robinTheme(), mine, on, sig, rgb, p2;
    if (!t) return;
    mine = getActiveTheme();
    on = !!rl && !!SIC.partner && typeof appState === 'object' && !!appState.duoMode && appState.activePartner === 'robin';
    sig = [rl ? rl.id || SIC.cfg.get('lookRobin') : '', rl ? rl.accent : '', mine ? mine.accent : '', on].join('|');
    if (!force && sig === lastSig) return;
    lastSig = sig;
    if (rl && mine) {                                                         // the first lifter's colour is pinned so it stays theirs inside the second lifter's look
      r.style.setProperty('--partner1', mine.accent); r.style.setProperty('--partner1-on', onColorFor(mine.accent));
      p2 = rl.accent; rgb = hexToRgb(p2) || { r: 108, g: 140, b: 255 };
      r.style.setProperty('--partner2', p2); r.style.setProperty('--partner2-rgb', rgb.r + ', ' + rgb.g + ', ' + rgb.b); r.style.setProperty('--partner2-on', onColorFor(p2));
    } else { r.style.removeProperty('--partner1'); r.style.removeProperty('--partner1-on'); }
    clearScope(t);
    if (on) {
      pairs(SIC.partner.look({ accent: rl.accent, bg: rl.bg, card: rl.card, border: rl.border, text: rl.text, font: rl.font })).forEach(function (p) { t.style.setProperty(p[0], p[1]); scoped.push(p[0]); });
      t.classList.add('sic-lk-look');
    } else t.classList.remove('sic-lk-look');
  }

  function wrap(name, after) {
    var f = window[name];
    if (typeof f !== 'function') return;
    window[name] = function () { var r = f.apply(this, arguments); try { after(); } catch (e) { SIC.err(e, 'looks ' + name); } return r; };
  }
  wrap('applyActiveTheme', function () { apply(true); });                    // (the theme applier writes --partner2 itself: put the second lifter's colour back)
  wrap('renderExercises', function () { apply(false); });
  SIC.on('cfg:lookRobin', function () { try { applyActiveTheme(); } catch (e) { apply(true); } });
  SIC.ready(function () { apply(true); });

  SIC.settings.group({ id: 'duolook', page: 'duo', title: 'Each lifter’s look and sound', icon: 'fa-palette', rows: [
    { key: 'lookRobin', type: 'select', def: '', get label() { return partnerName('robin') + '’s look'; }, get options() { return options(); },
      help: 'In Duo mode the Log shows this look (colours and font) while the second lifter is up, and it is their colour everywhere. The first lifter keeps the look you chose in Look & feel.' },
    { key: 'sndRobin', type: 'select', def: '', get label() { return partnerName('robin') + '’s sounds'; }, get options() { return soundOptions(); },
      help: 'The sound pack for the second lifter’s sets and rest alerts. The tempo numbers stay shared, because the metronome paces whoever is lifting. (The floating timer panel uses the first lifter’s sounds.)' }
  ] });

  SIC.looks = { options: options, soundOptions: soundOptions, apply: function () { apply(true); }, themeById: themeById, active: function () { return !!document.getElementById('tab-log') && document.getElementById('tab-log').classList.contains('sic-lk-look'); } };
})();
