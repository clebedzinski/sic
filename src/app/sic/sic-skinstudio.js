/* ============================================================================================
   SIC Skin Studio (v0.15.0): build your own skin without writing a file.
   A skin is data (see sic-skins.js): shape parameters + up to six colour sets + the floating panel's shape. The Studio is a form over exactly that data:
     name and tagline, a starting point (copy any skin), corner roundness, border, shadow, background pattern, header style, spacing, capital letters, letter spacing, heading font,
     the floating panel's layout, and up to six colour sets (accent, background, cards, lines, text, font) each with a live preview and a readability check.
   Saving goes through SIC.skins.importSkin(), the same checked path as a skin file, so a Studio skin is also a normal skin file (Save file / Share work as for any skin).
   Open it from Settings > Look & feel > Skin Studio, or from the Skins window ("Build your own"). Editing a skin you built replaces it; any other skin is copied, never changed.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.skins) return;
  var $ = SIC.$, h = SIC.h, SK = SIC.skins, ID = 'sicStudio';
  var D = null, editing = null;
  var MAXV = 6;
  var SHAPE = [
    ['radius', 'Corner roundness', 'range', 0, 40, 1], ['border', 'Border width', 'range', 0, 4, 1],
    ['borderStyle', 'Border style', 'select', [['solid', 'Solid'], ['dashed', 'Dashed'], ['double', 'Double']]],
    ['shadow', 'Shadow', 'select', [['none', 'None'], ['soft', 'Soft'], ['hard', 'Hard offset'], ['glow', 'Glow']]],
    ['pattern', 'Background pattern', 'select', [['none', 'None'], ['ruled', 'Ruled paper'], ['grid', 'Grid'], ['dots', 'Dots'], ['stripes', 'Stripes'], ['scan', 'Scanlines'], ['sunrise', 'Sunrise']]],
    ['header', 'Header style', 'select', [['plain', 'Plain'], ['hazard', 'Hazard tape'], ['underline', 'Underline'], ['bar', 'Bar']]],
    ['space', 'Spacing', 'select', [['0', 'Normal'], ['1', 'Roomy'], ['2', 'Extra roomy']]],
    ['upper', 'Capital letters in titles', 'check'],
    ['track', 'Letter spacing', 'select', [['0', 'Normal'], ['.02em', 'Slight'], ['.05em', 'Wide'], ['.08em', 'Wider'], ['.14em', 'Widest']]],
    ['head', 'Heading font', 'select', [['', 'Same as the text'], ['sans', 'Sans'], ['serif', 'Serif'], ['mono', 'Mono'], ['cond', 'Condensed'], ['black', 'Heavy'], ['light', 'Light'], ['med', 'Medium'], ['casual', 'Casual'], ['smcaps', 'Small caps']]]
  ];
  var MINI = [['layout', 'Layout', 'select', [['stack', 'Stacked'], ['strip', 'Strip']]], ['radius', 'Corner roundness', 'range', 0, 40, 1], ['titlebar', 'Title bar', 'check'], ['perforated', 'Dashed edge', 'check'], ['hard', 'Hard shadow', 'check']];
  var COLS = [['accent', 'Accent'], ['bg', 'Background'], ['card', 'Cards'], ['border', 'Lines'], ['text', 'Text']];

  // ------------------------------------------------------------------ colour maths
  function rgb(hex) { var m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function lum(hex) { var c = rgb(hex); if (!c) return 0; var a = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b), hi = Math.max(x, y), lo = Math.min(x, y); return (hi + 0.05) / (lo + 0.05); }
  function readable(v) { return ratio(v.text, v.bg) >= 4.5 && ratio(v.text, v.card) >= 4.5 && ratio(v.accent, v.bg) >= 3; }
  function bestText(v) { var w = Math.min(ratio('#FFFFFF', v.bg), ratio('#FFFFFF', v.card)), k = Math.min(ratio('#111111', v.bg), ratio('#111111', v.card)); return w >= k ? '#FFFFFF' : '#111111'; }

  // ------------------------------------------------------------------ the draft
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fromSkin(sk, asEdit) {
    var live = SK.themesOf(sk.id).map(function (t) { return appState.themes[t]; }).filter(Boolean);
    var src = (sk.classic || !live.length) ? sk.variants : live;
    var vars = src.slice(0, MAXV).map(function (v, i) { return { name: String(v.name || 'Set ' + (i + 1)).slice(0, 30), accent: v.accent, bg: v.bg, card: v.card, border: v.border, text: v.text, font: v.font || '' }; });
    var p = clone(sk.params);
    return { name: asEdit ? sk.name : (sk.classic ? 'My skin' : 'My ' + sk.name), tag: asEdit ? (sk.tag || '') : '', params: p, variants: vars };
  }
  function blank() { return fromSkin(SK.get('classic'), false); }
  function toFile() {
    var p = clone(D.params); p.space = +p.space || 0; p.radius = Math.round(+p.radius); p.border = Math.round(+p.border);
    p.mini = p.mini || {}; p.mini.radius = Math.round(+p.mini.radius);
    var id = editing ? editing.replace(/^u_/, '') : D.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'mine';
    return { sic: 'skin', version: 1, id: id, name: D.name.trim(), tag: (D.tag || '').trim(), author: 'Made in the Studio', params: p, variants: D.variants.map(function (v) { var o = { name: v.name, accent: v.accent, bg: v.bg, card: v.card, border: v.border, text: v.text }; if (v.font) o.font = v.font; return o; }) };
  }

  // ------------------------------------------------------------------ the window
  function row(label, ctl) { return '<label class="flex items-center justify-between gap-3 py-1.5"><span class="text-[12px] font-bold">' + label + '</span>' + ctl + '</label>'; }
  function ctl(scope, def, val) {
    var k = def[0], t = def[2], key = 'data-s="' + scope + '" data-k="' + k + '"';
    if (t === 'range') return '<span class="flex items-center gap-2"><input type="range" ' + key + ' min="' + def[3] + '" max="' + def[4] + '" step="' + def[5] + '" value="' + val + '" style="width:120px"><b class="text-[11px] w-6 text-right" data-o="' + scope + '.' + k + '">' + val + '</b></span>';
    if (t === 'check') return '<input type="checkbox" ' + key + (val ? ' checked' : '') + '>';
    return '<select ' + key + ' class="sic-in" style="max-width:55%">' + def[3].map(function (o) { return '<option value="' + h(String(o[0])) + '"' + (String(val) === String(o[0]) ? ' selected' : '') + '>' + h(o[1]) + '</option>'; }).join('') + '</select>';
  }
  function fontSel(vi, val) {
    var opts = [['', 'Skin default']].concat((typeof fontOptions !== 'undefined' ? fontOptions : []).map(function (f) { return [f.value, f.label]; }));
    return '<select data-s="v" data-i="' + vi + '" data-k="font" class="sic-in" style="max-width:55%">' + opts.map(function (o) { return '<option value="' + h(o[0]) + '"' + (val === o[0] ? ' selected' : '') + '>' + h(o[1]) + '</option>'; }).join('') + '</select>';
  }
  function variantHtml(v, i) {
    var ok = readable(v);
    var out = '<div class="p-2 rounded-xl border mb-2" style="border-color:rgba(148,163,184,.3)" data-vi="' + i + '"><div class="flex items-center gap-2 mb-2"><input type="text" class="sic-in flex-1" maxlength="30" data-s="v" data-i="' + i + '" data-k="name" value="' + h(v.name) + '" aria-label="Colour set name">' +
      (D.variants.length > 1 ? '<button type="button" data-act="rmv" data-i="' + i + '" class="sic-chip" aria-label="Remove this colour set"><i class="fa-solid fa-trash"></i></button>' : '') + '</div>' +
      '<div data-pv="' + i + '" class="mb-2">' + SK.preview(Object.assign({ params: D.params, font: SK.SYS.sans }, {}), v) + '</div>';
    COLS.forEach(function (c) { out += '<div class="flex items-center justify-between py-1"><span class="text-[12px] font-bold">' + c[1] + '</span><input type="color" data-s="v" data-i="' + i + '" data-k="' + c[0] + '" value="' + v[c[0]] + '"></div>'; });
    out += row('Font', fontSel(i, v.font || ''));
    out += '<div class="flex items-center gap-2 mt-1"><span data-rd="' + i + '" class="text-[11px] font-black ' + (ok ? 'themed-accent-text' : 'text-red-400') + '">' + (ok ? 'Easy to read' : 'Hard to read') + '</span>' + (ok ? '' : '<button type="button" data-act="fix" data-i="' + i + '" class="sic-chip">Fix the text colour</button>') + '</div></div>';
    return out;
  }
  function bodyHtml() {
    var skins = SK.list().map(function (s) { return '<option value="' + h(s.id) + '">' + h(s.name) + '</option>'; }).join('');
    var out = '';
    if (!editing) out += '<div class="text-[11px] muted mb-2">Start from any skin, change what you like, and save. The skin you start from is never changed.</div>' +
      row('Start from', '<select data-s="from" class="sic-in" style="max-width:55%"><option value="">Choose a skin to copy</option>' + skins + '</select>');
    out += '<div class="py-1"><input type="text" id="sicStName" class="sic-in w-full" maxlength="40" data-s="top" data-k="name" value="' + h(D.name) + '" placeholder="Name of your skin" aria-label="Name of your skin"></div>' +
      '<div class="py-1"><input type="text" class="sic-in w-full" maxlength="90" data-s="top" data-k="tag" value="' + h(D.tag) + '" placeholder="One line about it (optional)" aria-label="Tagline"></div>';
    out += '<div class="text-[11px] font-black uppercase tracking-wider muted mt-3">Shape</div>';
    SHAPE.forEach(function (d) { out += row(d[1], ctl('p', d, D.params[d[0]])); });
    out += '<div class="text-[11px] font-black uppercase tracking-wider muted mt-3">Floating panel</div>';
    MINI.forEach(function (d) { out += row(d[1], ctl('m', d, D.params.mini[d[0]])); });
    out += '<div class="text-[11px] font-black uppercase tracking-wider muted mt-3 mb-1">Colour sets (' + D.variants.length + ' of ' + MAXV + ')</div>';
    out += '<div id="sicStVars">' + D.variants.map(variantHtml).join('') + '</div>';
    if (D.variants.length < MAXV) out += '<button type="button" data-act="addv" class="w-full py-2 themed-input border rounded-xl text-[11px] font-black"><i class="fa-solid fa-plus"></i> Add a colour set</button>';
    out += '<div id="sicStMsg" class="text-[11px] mt-2" aria-live="polite"></div>';
    out += '<div class="grid grid-cols-2 gap-2 mt-3"><button type="button" data-act="cancel" class="py-3 themed-input border rounded-xl text-xs font-black">Cancel</button><button type="button" data-act="save" class="py-3 themed-accent-bg rounded-xl text-xs font-black">' + (editing ? 'Save changes' : 'Save and use') + '</button></div>';
    return out;
  }
  function paint() { SIC.body(ID).innerHTML = bodyHtml(); var t = $(ID).querySelector('[data-title]'); if (t) t.textContent = editing ? 'Edit ' + D.name : 'Skin Studio'; try { SIC.ui && SIC.ui.scan(); } catch (e) {} }
  function repaintPreviews() {
    D.variants.forEach(function (v, i) {
      var box = $(ID).querySelector('[data-pv="' + i + '"]'); if (box) box.innerHTML = SK.preview({ params: D.params, font: SK.SYS.sans }, v);
      var rd = $(ID).querySelector('[data-rd="' + i + '"]'), ok = readable(v);
      if (rd) { rd.textContent = ok ? 'Easy to read' : 'Hard to read'; rd.className = 'text-[11px] font-black ' + (ok ? 'themed-accent-text' : 'text-red-400'); var fx = rd.parentNode.querySelector('[data-act="fix"]'); if (ok && fx) fx.remove(); else if (!ok && !fx) rd.parentNode.insertAdjacentHTML('beforeend', '<button type="button" data-act="fix" data-i="' + i + '" class="sic-chip">Fix the text colour</button>'); }
    });
  }
  function msg(t, bad) { var m = $('sicStMsg'); if (m) m.innerHTML = '<span class="' + (bad ? 'text-red-400' : 'themed-accent-text') + ' font-bold">' + t + '</span>'; }

  function onInput(ev) {
    var t = ev.target; if (!t || !t.getAttribute) return;
    var s = t.getAttribute('data-s'), k = t.getAttribute('data-k'); if (!s) return;
    var v = t.type === 'checkbox' ? t.checked : t.value;
    if (s === 'from') { if (v) { var sk = SK.get(v); if (sk) { var keepName = D.name; D = fromSkin(sk, false); paint(); } } return; }
    if (s === 'top') { D[k] = String(v); return; }
    if (s === 'p') { D.params[k] = (k === 'radius' || k === 'border') ? +v : (k === 'upper' ? !!v : (k === 'space' ? +v : v)); var o = $(ID).querySelector('[data-o="p.' + k + '"]'); if (o) o.textContent = v; repaintPreviews(); return; }
    if (s === 'm') { D.params.mini[k] = k === 'radius' ? +v : (t.type === 'checkbox' ? !!v : v); var o2 = $(ID).querySelector('[data-o="m.' + k + '"]'); if (o2) o2.textContent = v; return; }
    if (s === 'v') { var i = +t.getAttribute('data-i'); if (D.variants[i]) { D.variants[i][k] = String(v); repaintPreviews(); } }
  }
  function save() {
    var name = (D.name || '').trim();
    if (!name) { msg('Give your skin a name first.', true); try { $('sicStName').focus(); } catch (e) {} return; }
    var f = toFile(), r = SK.importSkin(JSON.stringify(f));
    if (!r.ok) { msg(h(r.errs.join(' ')), true); return; }
    SIC.closeModal(ID);
    SK.apply(r.id);
    SIC.toast('Skin "' + r.name + '" saved and in use');
    try { if (SIC.skins.open && $('sicSkins') && !$('sicSkins').classList.contains('hidden')) SIC.skins.open('detail'); } catch (e) {}
  }
  function open(opts) {
    opts = opts || {};
    editing = null;
    if (opts.edit && SK.get(opts.edit) && SK.get(opts.edit).user) { editing = opts.edit; D = fromSkin(SK.get(opts.edit), true); }
    else if (opts.from && SK.get(opts.from)) D = fromSkin(SK.get(opts.from), false);
    else D = blank();
    var m = SIC.modal(ID, 'Skin Studio', '', { icon: 'fa-wand-magic-sparkles', z: 125, wide: false });
    if (!m._wired) {
      m._wired = true;
      var bd = SIC.body(ID);
      bd.addEventListener('input', onInput); bd.addEventListener('change', onInput);
      bd.addEventListener('click', function (ev) {
        var a = ev.target.closest('button[data-act]'); if (!a) return;
        var act = a.getAttribute('data-act'), i = +a.getAttribute('data-i');
        if (act === 'save') save();
        else if (act === 'cancel') SIC.closeModal(ID);
        else if (act === 'addv') { if (D.variants.length < MAXV) { var v = clone(D.variants[D.variants.length - 1]); v.name = 'Set ' + (D.variants.length + 1); D.variants.push(v); paint(); } }
        else if (act === 'rmv') { if (D.variants.length > 1) { D.variants.splice(i, 1); paint(); } }
        else if (act === 'fix') { var vv = D.variants[i]; if (vv) { vv.text = bestText(vv); var inp = $(ID).querySelector('input[data-s="v"][data-i="' + i + '"][data-k="text"]'); if (inp) inp.value = vv.text; repaintPreviews(); try { SIC.ui && SIC.ui.scan(); } catch (e) {} } }
      });
    }
    paint(); SIC.openModal(ID);
    return m;
  }

  // ------------------------------------------------------------------ entry points
  SIC.settings.group({ id: 'studio', page: 'look', title: 'Skin Studio', icon: 'fa-wand-magic-sparkles', rows: [
    { id: 'studioopen', type: 'button', label: 'Build your own skin', help: 'Shape, colours and fonts for every screen and the floating panel, with a live preview. Start from any skin; save and share it as a file.', btn: 'Open' }
  ] });
  SIC.settings.action('studioopen', function () { open(); });
  SIC.studio = { open: open, ratio: ratio, readable: readable, draft: function () { return D; }, file: function () { return D ? toFile() : null; } };
})();
