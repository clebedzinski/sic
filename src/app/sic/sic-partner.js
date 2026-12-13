/* ============================================================================================
   SIC partner view (v0.11.0): the Log tab while two phones are linked.
   A [Me | <partner>] switch sits above the cards. "Me" is the normal Log. The partner side draws the other lifter's workout from the link
   mirror (SIC.link.remote()), read-only and in THEIR colours and font (their theme variables are set on the pane, never on the page), with their
   rest countdown and where they are now. When they allow it, the numbers and the tick become editable and each change is sent to their phone,
   which applies it as if they had tapped it. Your own cards fade while your rest timer runs (so the eye goes to your partner).
   SIC.partner.show('me' | 'partner'), SIC.partner.view()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, L = SIC && SIC.link;
  if (!L) return;
  var h = SIC.h, view = 'me', auto = false, tickT = null, drawT = null, bar = null, pane = null;

  function $(id) { return document.getElementById(id); }
  function clock(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); }
  function hex(c, d) { return /^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : d; }

  // ------------------------------------------------------------------ the other lifter's look, as CSS variables for the pane only
  function lum(c) { var v = [c.r, c.g, c.b].map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  function cr(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function inkOf(p) {                                                          // the accent pulled toward the text colour until it reads (5:1) as small writing, like the page's own
    var a = hexToRgb(p.accent), c = hexToRgb(p.card), g = hexToRgb(p.bg), x = hexToRgb(p.text), k, m;
    if (!a || !c || !g || !x) return p.accent;
    for (k = 0; k <= 20; k++) {
      m = { r: a.r + (x.r - a.r) * k / 20, g: a.g + (x.g - a.g) * k / 20, b: a.b + (x.b - a.b) * k / 20 };
      if (Math.min(cr(m, c), cr(m, g)) >= 5) break;
    }
    return rgbToHex(Math.round(m.r), Math.round(m.g), Math.round(m.b));
  }
  function look(p) {
    var a = hex(p.accent, '#f59e0b'), rgb = hexToRgb(a) || { r: 245, g: 158, b: 11 }, q = { accent: a, bg: hex(p.bg, '#0b0f17'), card: hex(p.card, '#151b28'), border: hex(p.border, '#2a3550'), text: hex(p.text, '#e8eefc') },
      t = hexToRgb(q.text), g = hexToRgb(q.bg), c = hexToRgb(q.card);
    if (!t || !g || !c || cr(t, g) < 4.5 || cr(t, c) < 4.5) q = { accent: a, bg: '#0b0f17', card: '#151b28', border: '#2a3550', text: '#e8eefc' };     // (colours that would not be readable together: the plain dark look, keeping their accent)
    return '--brand-accent:' + a + ';--brand-accent-hover:' + mixHex(a, '#FFFFFF', 0.2) + ';--brand-accent-rgb:' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ';--brand-on-accent:' + onColorFor(a) +
      ';--brand-bg:' + q.bg + ';--brand-card:' + q.card + ';--brand-border:' + q.border + ';--brand-text:' + q.text + ';--brand-accent-ink:' + inkOf(q) + (p.font ? ';--brand-font:' + p.font : '');
  }

  // ------------------------------------------------------------------ the bar and the pane
  function ensure() {
    var tab = $('tab-log'), cont = $('exerciseCardsContainer');
    if (!tab || !cont) return false;
    if (!bar || !bar.parentNode) { bar = document.createElement('div'); bar.id = 'sicPvBar'; bar.className = 'sic-pv-bar hidden'; tab.insertBefore(bar, tab.firstChild); }
    if (!pane || !pane.parentNode) { pane = document.createElement('div'); pane.id = 'sicPv'; pane.className = 'sic-pv hidden'; tab.insertBefore(pane, cont.nextSibling); }
    return true;
  }
  function barHtml() {
    var r = L.remote(), p = r.profile || {}, left = L.restLeft(), acc = hex(p.accent, '#f59e0b');
    return '<div class="sic-pv-seg" role="group" aria-label="Whose workout">' +
      '<button type="button" data-pv="me" class="' + (view === 'me' ? 'on' : '') + '" aria-pressed="' + (view === 'me') + '"><i class="sic-pv-dot" style="background:var(--brand-accent)"></i><span>Me</span></button>' +
      '<button type="button" data-pv="partner" class="' + (view === 'partner' ? 'on' : '') + '" aria-pressed="' + (view === 'partner') + '"><i class="sic-pv-dot" style="background:' + h(acc) + '"></i><span>' + h(L.partnerName()) + '</span>' +
      '<em class="sic-pv-rc" data-rc' + (left > 0 ? '' : ' hidden') + '>' + (left > 0 ? clock(left) : '') + '</em></button></div>' +
      '<button type="button" class="sic-pv-lk" data-pv="link" aria-label="Link settings"><i class="fa-solid fa-link"></i></button>';
  }
  function valOf(e, s) {
    var w = s.w === '' ? '–' : s.w, r = s.r === '' ? '–' : s.r;
    return e.cardio ? w + ' mi · ' + r + ' min' : w + ' × ' + r;
  }
  function setRow(r, e, ei, s, si, now, edit) {
    var done = !!s.d, cur = r.w.cur && r.w.cur[0] === ei && r.w.cur[1] === si && !r.w.fin, no = '<span class="no">' + (si + 1) + '</span>',
      ty = s.ty && s.ty !== 'Normal' ? '<span class="ty">' + h(s.ty) + '</span>' : '<span class="ty"></span>', ok = s.w !== '' && s.r !== '' && Number(s.r) > 0;
    if (!edit) return '<div class="set' + (done ? ' done' : '') + (cur ? ' cur' : '') + '" data-ei="' + ei + '" data-si="' + si + '">' + no + ty + '<span class="val">' + h(valOf(e, s)) + '</span><span class="tick' + (done ? ' on' : '') + '" aria-label="' + (done ? 'Done' : 'Not done') + '"><i class="fa-solid fa-check"></i></span></div>';
    return '<div class="set edit' + (done ? ' done' : '') + (cur ? ' cur' : '') + '" data-ei="' + ei + '" data-si="' + si + '">' + no + ty +
      '<input type="number" class="sic-pv-in" data-pe="w" data-ei="' + ei + '" data-si="' + si + '" inputmode="decimal" step="any" min="0" value="' + h(s.w) + '" placeholder="–" aria-label="' + (e.cardio ? 'Miles' : 'Weight') + ' for set ' + (si + 1) + '">' +
      '<span class="x">' + (e.cardio ? 'mi' : '×') + '</span>' +
      '<input type="number" class="sic-pv-in" data-pe="r" data-ei="' + ei + '" data-si="' + si + '" inputmode="numeric" step="1" min="0" value="' + h(s.r) + '" placeholder="–" aria-label="' + (e.cardio ? 'Minutes' : 'Reps') + ' for set ' + (si + 1) + '">' +
      (e.cardio ? '<span class="x">min</span>' : '') +
      '<button type="button" class="tick' + (done ? ' on' : '') + '" data-pe="d" data-ei="' + ei + '" data-si="' + si + '"' + (ok || done ? '' : ' disabled') + ' aria-label="' + (done ? 'Mark not done' : 'Mark done') + '"><i class="fa-solid fa-check"></i></button></div>';
  }
  function headHtml(r, w) {
    var p = r.profile || {}, left = L.restLeft(), bits = [], n = 0, tot = 0, now = '';
    w.ex.forEach(function (e) { e.sets.forEach(function (s) { tot++; if (s.d) n++; }); });
    if (w.fin) bits.push('<span class="sic-pv-chip fin"><i class="fa-solid fa-flag-checkered"></i> Finished · ' + w.fin.sets + ' sets · ' + w.fin.vol.toLocaleString('en-US') + ' lbs' + (w.fin.prs ? ' · ' + w.fin.prs + ' record' + (w.fin.prs === 1 ? '' : 's') : '') + '</span>');
    else if (!w.startedAt) bits.push('<span class="sic-pv-chip"><i class="fa-solid fa-hourglass-start"></i> Getting ready</span>');
    else {
      if (w.rest) bits.push('<span class="sic-pv-chip rest" data-rest><i class="fa-solid fa-stopwatch"></i> <span data-rl>' + (left > 0 ? 'Resting ' + clock(left) : 'Rest over') + '</span></span>');
      if (w.ex[w.cur[0]]) now = w.ex[w.cur[0]].n + ' · set ' + (w.cur[1] + 1);
      if (now && !w.rest) bits.push('<span class="sic-pv-chip"><i class="fa-solid fa-person-running"></i> Now: ' + h(now) + '</span>');
      bits.push('<span class="sic-pv-chip"><i class="fa-solid fa-list-check"></i> ' + n + '/' + tot + ' sets</span>');
    }
    bits.push(r.allowEdit ? '<span class="sic-pv-chip ed"><i class="fa-solid fa-pen"></i> You can edit</span>' : '<span class="sic-pv-chip"><i class="fa-solid fa-eye"></i> View only</span>');
    return '<section class="sic-pv-head"><i class="sic-pv-dot big" style="background:var(--brand-accent)"></i><div class="who"><b>' + h(L.partnerName()) + '</b><span>' + h(w.routine || 'Workout') + (w.day ? ' · ' + h(w.day) : '') + '</span></div></section><div class="sic-pv-chips">' + bits.join('') + '</div>';
  }
  function paneHtml() {
    var r = L.remote(), w = r.w, p = r.profile || {}, edit = !!r.allowEdit && !!w && !w.fin, html;
    if (!w) return '<section class="sic-pv-head"><i class="sic-pv-dot big" style="background:var(--brand-accent)"></i><div class="who"><b>' + h(L.partnerName()) + '</b><span>No workout open yet</span></div></section><p class="sic-pv-empty">It shows up here as soon as ' + h(L.partnerName()) + ' opens their Log.</p>';
    html = headHtml(r, w);
    w.ex.forEach(function (e, ei) {
      var n = e.sets.filter(function (s) { return s.d; }).length;
      html += '<section class="sic-pv-card"><div class="hd"><b>' + h(e.n) + '</b><small>' + h(e.m) + '</small><span class="cnt">' + n + '/' + e.sets.length + '</span></div>' +
        '<div class="sets">' + e.sets.map(function (s, si) { return setRow(r, e, ei, s, si, 0, edit); }).join('') + '</div></section>';
    });
    if (!w.ex.length) html += '<p class="sic-pv-empty">No exercises on their day yet.</p>';
    return html;
  }

  var lastBar = '', lastPane = '', dirty = false;
  function editing() {                                                          // somebody is typing in one of the partner's boxes (phone keyboard, or SIC's own pad which never takes focus)
    var a = document.activeElement;
    return !!(pane && ((a && a.tagName === 'INPUT' && pane.contains(a)) || pane.querySelector('.sic-pad-cur')));
  }
  function closePad() { try { if (SIC.pad && SIC.pad.isOpen()) { var st = SIC.pad.state(); if (st && st.gen && pane && pane.querySelector('.sic-pad-cur')) SIC.pad.close(); } } catch (e) {} }
  function paint() {
    var on = L.linked(), r, pv;
    if (!ensure()) return;
    document.body.classList.toggle('sic-pv-linked', on);
    if (!on) { bar.classList.add('hidden'); pane.classList.add('hidden'); $('tab-log').classList.remove('sic-pv-on'); view = 'me'; lastBar = lastPane = ''; stopTick(); restFade(); return; }
    r = L.remote();
    bar.classList.remove('hidden');
    pv = barHtml(); if (pv !== lastBar) { lastBar = pv; bar.innerHTML = pv; }
    $('tab-log').classList.toggle('sic-pv-on', view === 'partner');
    pane.classList.toggle('hidden', view !== 'partner');
    if (view === 'partner') {
      pane.setAttribute('style', look(r.profile || {}));
      pane.className = 'sic-pv' + (r.allowEdit ? ' can' : ' ro');
      pv = paneHtml();
      if (pv !== lastPane) {
        if (editing()) dirty = true;                                                 // (never rebuild a box somebody is typing in: it is redrawn as soon as they are done)
        else { lastPane = pv; pane.innerHTML = pv; dirty = false; }
      }
      startTick();
    } else stopTick();
    restFade();
  }
  function draw() { if (drawT) return; drawT = setTimeout(function () { drawT = null; try { paint(); } catch (e) { SIC.err(e, 'partner view'); } }, 40); }

  // the countdowns tick without rebuilding anything
  function tick() {
    var left = L.restLeft(), rc = bar && bar.querySelector('[data-rc]'), rl = pane && pane.querySelector('[data-rl]');
    if (rc) { if (left > 0) { rc.hidden = false; rc.textContent = clock(left); } else { rc.hidden = true; rc.textContent = ''; } }
    if (rl) rl.textContent = left > 0 ? 'Resting ' + clock(left) : 'Rest over';
    if (dirty && view === 'partner' && !editing()) { dirty = false; draw(); }
    restFade();
  }
  function startTick() { if (!tickT) tickT = setInterval(tick, 500); }
  function stopTick() { if (tickT) { clearInterval(tickT); tickT = null; } }
  function restFade() {
    var rest = false;
    try { rest = L.linked() && restRemaining('batman') > 0; } catch (e) { rest = false; }
    document.body.classList.toggle('sic-pv-rest', rest);
  }

  function show(v) {
    closePad();
    view = v === 'partner' && L.linked() ? 'partner' : 'me';
    lastBar = lastPane = ''; dirty = false;
    paint();
    if (view === 'partner') { var m = document.querySelector('main'); if (m) m.scrollTop = 0; }
    SIC.emit('partner:view', view);
  }

  // ------------------------------------------------------------------ taps
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-pv],[data-pe="d"]') : null, ei, si, s, w;
    if (!b || !(bar && (bar.contains(b) || (pane && pane.contains(b))))) return;
    if (b.hasAttribute('data-pv')) {
      auto = false;
      if (b.getAttribute('data-pv') === 'link') { if (SIC.linkui) SIC.linkui.open(); return; }
      show(b.getAttribute('data-pv'));
      return;
    }
    if (b.getAttribute('data-pe') === 'd' && !b.disabled) {
      ei = +b.getAttribute('data-ei'); si = +b.getAttribute('data-si'); w = L.remote().w; s = w && w.ex[ei] && w.ex[ei].sets[si];
      if (s) L.edit(ei, si, 'd', !s.d);
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, f;
    if (!t || !t.getAttribute || !pane || !pane.contains(t) || t.getAttribute('data-pe') !== 'w' && t.getAttribute('data-pe') !== 'r') return;
    f = t.getAttribute('data-pe');
    L.edit(+t.getAttribute('data-ei'), +t.getAttribute('data-si'), f, t.value);
  });

  // ------------------------------------------------------------------ keeping in step with the link and with my own rest timer
  SIC.on('link:partner', draw);
  SIC.on('link:state', function () { draw(); });
  SIC.on('link:linked', function () { lastBar = lastPane = ''; draw(); });
  SIC.on('link:ended', function () { closePad(); auto = false; view = 'me'; lastBar = lastPane = ''; dirty = false; draw(); });
  ['updateRestUI'].forEach(function (n) { var f = window[n]; if (typeof f === 'function') window[n] = function () { var r = f.apply(this, arguments); restFade(); return r; }; });
  (function () {                                                              // "Jump to my partner while I rest": over when the rest is
    var s = window.startRestTimer, t = window.stopRestTimer, d = window.dismissRestAlert;
    if (typeof s === 'function') window.startRestTimer = function () { var r = s.apply(this, arguments); try { if (L.linked() && SIC.cfg.get('linkJump') && L.remote().w && view === 'me') { auto = true; show('partner'); } } catch (e) { SIC.err(e, 'partner jump'); } return r; };
    if (typeof t === 'function') window.stopRestTimer = function () { var r = t.apply(this, arguments); try { if (auto && view === 'partner' && !restRemaining('batman')) { auto = false; show('me'); } } catch (e) {} return r; };
    if (typeof d === 'function') window.dismissRestAlert = function () { var r = d.apply(this, arguments); try { if (auto && view === 'partner') { auto = false; show('me'); } } catch (e) {} return r; };
  })();
  var _re = window.renderExercises;
  if (typeof _re === 'function') window.renderExercises = function () { var r = _re.apply(this, arguments); try { if (L.linked()) draw(); } catch (e) {} return r; };
  ensure();

  SIC.partner = { show: show, view: function () { return view; }, paint: paint, look: look };
})();
