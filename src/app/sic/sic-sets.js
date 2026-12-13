/* ============================================================================================
   SIC sets (v0.17.0): small things around logging a set.
     - ghost sets: an empty box shows last time's number faintly (the PREV column, right where you type); beat it and Sics notices
     - effort after each set: a strip asks how hard it was (easy / 2-3 left / 1 left / max) and goes away on its own; a note can go on the set too
     - set notes: "note: left knee clicked" (typed or said to Sics) goes on the set you just logged; notes and effort show in History
     - warm-ups: a "+ Warm-ups" button on a card adds ramping warm-up sets worked out from your working weight (today only)
     - plates: tell SIC which plates your gym has and the bar weight; the calculator and the number pad draw the loaded bar
     - do it again: a History workout can be copied into today (switch to that day, or add its exercises), numbers filled in
     - vibration: one pattern for a logged set, another for a record, rest over and a missing number
   Everything is stored on the set objects in the current session (rir / p2Rir, note / p2Note) and copied into the history record when you finish.
   SIC.sets: { ghosts, effort, note, warmups, warmPlan, redo }   SIC.plates: { solve, svg, owned }   SIC.haptic(kind)
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h;
  SIC.cfg.def('ghostSets', true); SIC.cfg.def('effortAsk', true); SIC.cfg.def('warmBtn', true); SIC.cfg.def('haptics', true);
  SIC.cfg.def('plateBar', 45); SIC.cfg.def('platesOwned', [45, 35, 25, 10, 5, 2.5]);

  function pk() { try { return activePartnerKey(); } catch (e) { return 'batman'; } }
  function list() { try { var r = appState.routines[appState.activeRoutineId]; return (r && r.days[appState.activeDay]) || []; } catch (e) { return []; } }
  function sess(ei) { try { return appState.currentSession[sessionKeyFor(ei)] || null; } catch (e) { return null; } }
  function cardio(ei) { var ex = list()[ei]; return !!(ex && ex.muscle === 'CARDIO') || !!(SIC.cardio && SIC.cardio.isAt && SIC.cardio.isAt(ei)); }
  function num(v) { v = parseFloat(v); return isFinite(v) ? v : NaN; }
  function prevSets(ei, p) { var ex = list()[ei]; if (!ex) return []; try { var d = getPreviousWeekDataForPartner(ex, p); return (d && d.sets) || []; } catch (e) { return []; } }
  function wOf(s, p) { return p === 'robin' ? (s.p2Weight !== undefined ? s.p2Weight : s.weight) : s.weight; }
  function rOf(s, p) { return p === 'robin' ? (s.p2Reps !== undefined ? s.p2Reps : s.reps) : s.reps; }
  function F(p, f) { return p === 'robin' ? 'p2' + f.charAt(0).toUpperCase() + f.slice(1) : f; }       // rir -> p2Rir, note -> p2Note
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function coachFree() {
    var d = $('sicCoach');
    if (!SIC.coach || SIC.cfg.get('coachOn') === false || !d || d.classList.contains('hidden')) return false;
    if (SIC.voice && SIC.voice.live && SIC.voice.live()) return false;
    if (SIC.coach.isOpen && SIC.coach.isOpen()) return false;
    return true;
  }
  SIC.quip = function (text) { if (!coachFree()) return false; try { SIC.coach.say(text, { quiet: true }); return true; } catch (e) { return false; } };

  // ------------------------------------------------------------------ vibration language
  var HP = { set: [18], pr: [70, 60, 70, 60, 260], rest: [140, 90, 140, 90, 320], error: [40, 50, 40], ready: [30, 80, 30], tick: [8], milestone: [100, 50, 100, 50, 100, 50, 400] };
  SIC.haptic = function (k) {
    try { if (!navigator.vibrate) return false; if (SIC.cfg.get('haptics') === false) { navigator.vibrate(0); return false; } navigator.vibrate(HP[k] || [15]); return true; } catch (e) { return false; }
  };
  SIC.haptic.patterns = HP;
  if (typeof window.triggerRestCompletionAlert === 'function') { var _trc = window.triggerRestCompletionAlert; window.triggerRestCompletionAlert = function () { var r = _trc.apply(this, arguments); SIC.haptic('rest'); return r; }; }
  if (typeof window.flagEmptySetInputs === 'function') { var _fe = window.flagEmptySetInputs; window.flagEmptySetInputs = function () { var r = _fe.apply(this, arguments); SIC.haptic('error'); return r; }; }

  // ------------------------------------------------------------------ ghost sets
  function ghosts() {
    var on = SIC.cfg.get('ghostSets') !== false, p = pk();
    list().forEach(function (ex, ei) {
      var d = sess(ei), prev = on ? prevSets(ei, p) : [];
      if (!d || cardio(ei)) return;                                                  // cardio cards keep their own "mi" / "min" boxes
      d.sets.forEach(function (s, si) {
        var ps = prev[si], gw = ps && ps.weight != null && String(ps.weight).trim() !== '' ? String(ps.weight) : '', gr = ps && ps.reps != null && String(ps.reps).trim() !== '' ? String(ps.reps) : '';
        [['w_', gw], ['r_', gr]].forEach(function (x) {
          var el = $(x[0] + ei + '_' + si); if (!el) return;
          var g = on && x[1] && !(gw === '0' && x[0] === 'w_' && cardio(ei)) ? x[1] : '';
          el.placeholder = g || '–'; el.classList.toggle('sic-ghost', !!g);
          if (g) el.setAttribute('data-ghost', g); else el.removeAttribute('data-ghost');
        });
        var row = $('w_' + ei + '_' + si); row = row && row.closest ? row.closest('tr') : null;
        if (row) marks(row, s, p, ei, si);
      });
    });
  }
  var GHOST_T = 0, GHOST_LINES = ['Ghost beaten.', 'Last time\'s you just lost.', 'That ghost had it coming.', 'You beat your ghost. It\'s taking it badly.', 'New number. The old one can retire.'];
  function ghostCheck(L) {
    if (SIC.cfg.get('ghostSets') === false || cardio(L.ei) || L.type === 'Warmup') return false;
    var d = sess(L.ei), s = d && d.sets[L.si], ps = prevSets(L.ei, L.pk)[L.si];
    if (!s || !ps) return false;
    var w = num(wOf(s, L.pk)), r = num(rOf(s, L.pk)), gw = num(ps.weight), gr = num(ps.reps);
    if (!isFinite(w) || !isFinite(r) || !isFinite(gw) || !isFinite(gr) || (gw <= 0 && gr <= 0)) return false;
    var beat = w > gw || (w === gw && r > gr);
    if (!beat) return false;
    var row = $('w_' + L.ei + '_' + L.si); row = row && row.closest ? row.closest('tr') : null;
    if (row) { row.classList.remove('sic-ghostbeat'); void row.offsetWidth; row.classList.add('sic-ghostbeat'); }
    if (Date.now() - GHOST_T > 90000) { GHOST_T = Date.now(); var sb = SIC.style && SIC.style.bank ? SIC.style.bank('ghost') : null, line = sb ? pick(sb) : w > gw ? pick(GHOST_LINES.concat(['+' + fmt(w - gw) + ' on last time. Noted.'])) : pick(GHOST_LINES.concat(['One more rep than last time. That\'s how it starts.'])); SIC.quip(line); }
    return true;
  }
  function fmt(n) { n = Math.round(n * 100) / 100; return String(n); }

  // ------------------------------------------------------------------ effort + notes on a set
  var EFF = [{ v: 4, t: 'Easy', s: '4+ left' }, { v: 2.5, t: '2–3 left', s: '' }, { v: 1, t: '1 left', s: '' }, { v: 0, t: 'Max', s: 'nothing left' }];
  function effText(v) { v = +v; return v >= 4 ? 'easy' : v >= 2 ? '2–3 left' : v >= 1 ? '1 left' : 'max'; }
  function effCls(v) { v = +v; return v >= 4 ? 'e4' : v >= 2 ? 'e2' : v >= 1 ? 'e1' : 'e0'; }
  var EB = null, EBT = 0, ET = null;
  function effBar() {
    if (EB) return EB;
    EB = document.createElement('div'); EB.id = 'sicEffort'; EB.className = 'sic-eff themed-card hidden'; EB.setAttribute('role', 'group'); EB.setAttribute('aria-label', 'How hard was that set?');
    EB.innerHTML = '<div class="sic-eff-h"><span data-q>How hard was that?</span><button type="button" data-enote aria-label="Add a note to this set"><i class="fa-solid fa-note-sticky"></i></button><button type="button" data-ex aria-label="Skip">✕</button></div><div class="sic-eff-b">' +
      EFF.map(function (e) { return '<button type="button" data-eff="' + e.v + '" class="sic-eff-' + effCls(e.v) + '"><b>' + h(e.t) + '</b>' + (e.s ? '<small>' + h(e.s) + '</small>' : '') + '</button>'; }).join('') + '</div>';
    document.body.appendChild(EB);
    EB.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null; if (!b || !ET) return;
      if (b.hasAttribute('data-ex')) { effHide(); return; }
      if (b.hasAttribute('data-enote')) { var t = ET; effHide(); askNote(t); return; }
      if (b.hasAttribute('data-eff')) { setEffort(ET, +b.getAttribute('data-eff')); effHide(); }
    });
    return EB;
  }
  function effShow(L) {
    if (SIC.cfg.get('effortAsk') === false || cardio(L.ei) || L.type === 'Warmup') return false;
    var ex = list()[L.ei]; if (!ex) return false;
    var b = effBar(), pad = $('sicPad'), padUp = pad && !pad.classList.contains('hidden'), ph = padUp ? (pad.firstChild ? pad.firstChild.offsetHeight : 0) : 0;
    ET = { key: sessionKeyFor(L.ei), si: L.si, pk: L.pk, name: ex.name };
    b.querySelector('[data-q]').textContent = 'Set ' + (L.si + 1) + ' · ' + ex.name + ': how hard?';
    b.style.bottom = (padUp ? ph + 10 : 92) + 'px';
    b.classList.remove('hidden', 'saved'); clearTimeout(EBT); EBT = setTimeout(effHide, 8000);
    return true;
  }
  function effHide() { clearTimeout(EBT); if (EB) EB.classList.add('hidden'); ET = null; }
  document.addEventListener('pointerdown', function (e) { if (EB && ET && !EB.contains(e.target)) effHide(); }, true);     // a tap anywhere else (the next set, the pad) answers "skip" and goes through
  function setOfT(t) { var d = appState.currentSession[t.key]; return d && d.sets[t.si] ? d.sets[t.si] : null; }
  function setEffort(t, v) { var s = setOfT(t); if (!s) return false; s[F(t.pk, 'rir')] = v; saveState(); repaint(); return true; }
  function setNote(t, text) {
    var s = setOfT(t); if (!s) return false;
    text = String(text || '').trim().slice(0, 200);
    if (text) s[F(t.pk, 'note')] = text; else delete s[F(t.pk, 'note')];
    saveState(); repaint(); return true;
  }
  function askNote(t) {
    var s = setOfT(t); if (!s) return;
    var go = function (v) { setNote(t, v); if (String(v || '').trim()) SIC.toast('Note saved on set ' + (t.si + 1) + '. It shows in History.'); };
    if (typeof showCustomDialog === 'function') showCustomDialog({ title: 'Note on set ' + (t.si + 1), message: h(t.name) + ' · it shows with this set in History.', showInput: true, inputDefault: s[F(t.pk, 'note')] || '', confirmText: 'Save', onConfirm: go });
  }
  var repT = null;
  function repaint() { clearTimeout(repT); repT = setTimeout(function () { try { ghosts(); } catch (e) {} }, 0); }
  function marks(row, s, p, ei, si) {                                                    // the set number cell: a small coloured line for effort, a note icon
    var td = row.children[1]; if (!td) return;
    var rir = s[F(p, 'rir')], note = s[F(p, 'note')], old = td.querySelector('.sic-setmk'); if (old) old.remove();
    td.classList.remove('sic-eff-e4', 'sic-eff-e2', 'sic-eff-e1', 'sic-eff-e0');
    if (rir != null && rir !== '') td.classList.add('sic-eff-' + effCls(rir));
    if (note) { var b = document.createElement('button'); b.type = 'button'; b.className = 'sic-setmk'; b.title = note; b.setAttribute('aria-label', 'Note: ' + note); b.innerHTML = '<i class="fa-solid fa-note-sticky"></i>'; b.addEventListener('click', function (e) { e.stopPropagation(); askNote({ key: sessionKeyFor(ei), si: si, pk: p, name: (list()[ei] || {}).name || '' }); }); td.appendChild(b); }
  }
  // the set a spoken / typed note is for: the last set you logged in this workout (within 15 minutes), otherwise none
  var LAST = null;
  function lastLogged() { if (!LAST || Date.now() - LAST.at > 15 * 60000) return null; var s = setOfT(LAST); return s && isSetDone(s, LAST.pk) ? LAST : null; }
  function noteLast(text) { var t = lastLogged(); if (!t) return null; return setNote(t, text) ? t : null; }

  // copied into the history record when the workout is finished (the original keeps type, weight and reps only)
  if (typeof window.completeWorkoutSession === 'function') {
    var _cws = window.completeWorkoutSession;
    window.completeWorkoutSession = function () {
      var snap = capture(), before = appState.history.length, r = _cws.apply(this, arguments);
      if (appState.history.length > before) { if (attach(appState.history[0], snap)) { try { SIC.saveNow(); } catch (e) {} } LAST = null; effHide(); }
      return r;
    };
  }
  function capture() {
    var out = {}, partners = appState.duoMode ? ['batman', 'robin'] : ['batman'];
    partners.forEach(function (p) {
      list().forEach(function (ex, idx) {
        var d = sess(idx); if (!d || !d.sets) return;
        var done = d.sets.filter(function (s) { return isSetDone(s, p) && setHasValues(s, p).ok; });
        if (!done.length) return;
        (out[p + '|' + ex.name] = out[p + '|' + ex.name] || []).push(done.map(function (s) { return { rir: s[F(p, 'rir')], note: s[F(p, 'note')] }; }));
      });
    });
    return out;
  }
  function attach(rec, snap) {
    var any = false;
    (rec.exercises || []).forEach(function (e) {
      var q = snap[(e.partner || 'batman') + '|' + e.exercise], x = q && q.shift(); if (!x) return;
      (e.sets || []).forEach(function (s, i) { if (!x[i]) return; if (x[i].rir != null && x[i].rir !== '') { s.rir = +x[i].rir; any = true; } if (x[i].note) { s.note = x[i].note; any = true; } });
    });
    return any;
  }
  if (typeof window.exerciseEntryHtml === 'function') {
    var _eeh = window.exerciseEntryHtml;
    window.exerciseEntryHtml = function (e) {
      var html = _eeh.apply(this, arguments), sets = (e && e.sets) || [], notes = [], eff = sets.some(function (s) { return s.rir != null; });
      sets.forEach(function (s, i) { if (s.note) notes.push('<li><b>Set ' + (i + 1) + ':</b> ' + h(s.note) + '</li>'); });
      if (!notes.length && !eff) return html;
      var add = (eff ? '<div class="sic-hx-eff"><span class="muted">Effort</span> ' + sets.map(function (s) { return s.rir == null ? '<i class="sic-hx-e">–</i>' : '<i class="sic-hx-e sic-eff-' + effCls(s.rir) + '">' + h(effText(s.rir)) + '</i>'; }).join('') + '</div>' : '') +
        (notes.length ? '<ul class="sic-hx-notes">' + notes.join('') + '</ul>' : '');
      var k = html.lastIndexOf('</div>'); return k > 0 ? html.slice(0, k) + add + html.slice(k) : html + add;
    };
  }

  // ------------------------------------------------------------------ warm-ups
  function kind(name) { name = String(name || ''); return /dumbbell|\bdb\b|kettlebell/i.test(name) ? 'db' : /cable|machine|smith|pulldown|pushdown|leg press|leg extension|leg curl|pec deck|hack squat|selectorized/i.test(name) ? 'stack' : 'bar'; }
  function roundTo(x, step) { return Math.round(x / step) * step; }
  function warmPlan(W, name, bar) {
    W = +W; bar = bar == null ? (+SIC.cfg.get('plateBar') || 45) : +bar;
    if (!(W > 0)) return [];
    var k = kind(name), out = [], step = k === 'db' ? (W < 30 ? 2.5 : 5) : 5, steps;
    if (k === 'bar' && W >= bar + 40) steps = [[0, 10], [0.5, 5], [0.7, 3], [0.85, 1]];
    else if (W >= 40) steps = [[0.5, 8], [0.7, 4]];
    else steps = [[0.5, 8]];
    steps.forEach(function (st) {
      var w = st[0] === 0 ? bar : roundTo(W * st[0], step);
      if (k === 'bar') w = Math.max(bar, w);
      if (w <= 0 || w >= W) return;
      if (out.length && w <= out[out.length - 1].w) return;
      out.push({ w: w, r: st[1] });
    });
    return out;
  }
  function workWeight(ei, p) {
    var d = sess(ei), ex = list()[ei], w = 0;
    if (d) d.sets.forEach(function (s) { if (!w && s.type !== 'Warmup') { var v = num(wOf(s, p)); if (v > 0) w = v; } });
    if (!w) prevSets(ei, p).forEach(function (s) { var v = num(s.weight); if (s.type !== 'Warmup' && v > w) w = v; });
    if (!w && ex) { try { var pr = getPR(p, ex.name); if (pr && pr.weight > 0) w = roundTo(pr.weight * 0.85, 5); } catch (e) {} }
    return w;
  }
  function warmups(ei) {
    var p = pk(), d = sess(ei), ex = list()[ei];
    if (!d || !ex || cardio(ei)) return null;
    var W = workWeight(ei, p);
    if (!W) { SIC.toast('Type your working weight in the first set, then tap Warm-ups.'); return null; }
    var plan = warmPlan(W, ex.name);
    if (!plan.length) { SIC.toast('That weight is light enough to skip warm-ups.'); return null; }
    var made = plan.map(function (x) { var s = { type: 'Warmup', weight: '', reps: '', p2Weight: '', p2Reps: '', done: false, p2Done: false }; s[p === 'robin' ? 'p2Weight' : 'weight'] = String(x.w); s[p === 'robin' ? 'p2Reps' : 'reps'] = String(x.r); return s; });
    Array.prototype.unshift.apply(d.sets, made);
    saveState(); renderExercises();
    SIC.toast('Warm-ups: ' + plan.map(function (x) { return x.w + '×' + x.r; }).join(', '), 'Undo', function () { d.sets = d.sets.filter(function (s) { return made.indexOf(s) < 0; }); saveState(); renderExercises(); });
    return plan;
  }
  function warmButtons() {
    if (SIC.cfg.get('warmBtn') === false) return;
    var p = pk();
    document.querySelectorAll('#exerciseCardsContainer .sic-addset').forEach(function (box) {
      if (box.querySelector('[data-warm]')) return;
      var ab = box.querySelector('button[onclick^="addSet("]'), m = ab && /addSet\((\d+)\)/.exec(ab.getAttribute('onclick') || ''); if (!m) return;
      var ei = +m[1], d = sess(ei); if (!d || cardio(ei) || d.sets.some(function (s) { return s.type === 'Warmup'; }) || d.sets.some(function (s) { return isSetDone(s, p); })) return;
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-warm', ei); b.className = 'text-xs font-black flex items-center gap-1 themed-accent-text px-3 py-1.5 sic-warmbtn'; b.innerHTML = '<i class="fa-solid fa-fire-flame-curved"></i> Warm-ups';
      box.appendChild(b);
    });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-warm]') : null; if (b) { e.preventDefault(); warmups(+b.getAttribute('data-warm')); } });

  // ------------------------------------------------------------------ plates
  var ALL_PLATES = [55, 45, 35, 25, 15, 10, 5, 2.5, 1.25];
  var PCOL = { 55: '#ef4444', 45: '#3b82f6', 35: '#eab308', 25: '#22c55e', 15: '#f97316', 10: '#e5e7eb', 5: '#94a3b8', 2.5: '#64748b', 1.25: '#a78bfa' };
  var PH = { 55: 84, 45: 80, 35: 70, 25: 60, 15: 52, 10: 46, 5: 36, 2.5: 28, 1.25: 22 };
  function owned() { var o = SIC.cfg.get('platesOwned'); o = Array.isArray(o) ? o.map(Number).filter(function (x) { return ALL_PLATES.indexOf(x) >= 0; }) : []; return (o.length ? o : [45, 35, 25, 10, 5, 2.5]).sort(function (a, b) { return b - a; }); }
  function barW() { var b = +SIC.cfg.get('plateBar'); return isFinite(b) && b >= 0 ? b : 45; }
  function solve(total, opt) {
    opt = opt || {}; total = +total || 0;
    var bar = opt.bar != null ? +opt.bar : barW(), plates = opt.plates || owned(), side = (total - bar) / 2, left = side, out = [];
    if (side < 0) return { bar: bar, total: total, side: [], perSide: 0, left: 0, under: true };
    plates.forEach(function (p) { var n = Math.floor((left + 1e-9) / p); if (n > 0) { out.push({ p: p, n: n }); left -= n * p; } });
    left = Math.round(left * 2 * 100) / 100;
    return { bar: bar, total: total, side: out, perSide: Math.round((side - left / 2) * 100) / 100, left: left, under: false, made: Math.round((total - left) * 100) / 100 };
  }
  function svg(total, opt) {
    var R = solve(total, opt), plates = [];
    R.side.forEach(function (x) { for (var i = 0; i < x.n; i++) plates.push(x.p); });
    var W = 300, H = 96, cx = W / 2, sleeve = 6, gap = 2, x = 0, parts = [], i, pw;
    parts.push('<rect x="8" y="' + (H / 2 - 3) + '" width="' + (W - 16) + '" height="6" rx="3" fill="#9ca3af"/>');
    parts.push('<rect x="' + (cx - 40) + '" y="' + (H / 2 - 4) + '" width="80" height="8" rx="2" fill="#6b7280"/>');
    [-1, 1].forEach(function (dir) {
      x = cx + dir * 46;
      parts.push('<rect x="' + (dir < 0 ? x - 4 : x) + '" y="' + (H / 2 - 9) + '" width="4" height="18" rx="1" fill="#d1d5db"/>');
      x += dir * (4 + gap);
      for (i = 0; i < plates.length && i < 14; i++) {
        var p = plates[i], ph = PH[p] || 30; pw = p >= 25 ? 9 : p >= 10 ? 7 : 5;
        var px = dir < 0 ? x - pw : x;
        parts.push('<rect class="sic-pl" style="animation-delay:' + (i * 60) + 'ms" x="' + px + '" y="' + (H / 2 - ph / 2) + '" width="' + pw + '" height="' + ph + '" rx="2" fill="' + PCOL[p] + '" stroke="rgba(0,0,0,.35)" stroke-width="1"/>');
        x += dir * (pw + gap);
      }
    });
    return '<svg class="sic-plsvg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + h(words(R)) + '">' + parts.join('') + '</svg>';
  }
  function words(R) {
    if (R.under) return R.total > 0 ? 'Less than the empty bar (' + R.bar + ' lb).' : '';
    if (!R.side.length) return R.left ? 'Empty bar; your plates can\'t make the other ' + R.left + ' lb.' : 'Empty bar (' + R.bar + ' lb).';
    return 'Each side: ' + R.side.map(function (x) { return (x.n > 1 ? x.n + '×' : '') + x.p; }).join(' + ') + (R.left ? '. Your plates can\'t make the last ' + R.left + ' lb.' : '.');
  }
  if (typeof window.calculate1RMAndPlates === 'function') {
    window.calculate1RMAndPlates = function () {
      var w = parseFloat($('calcWeight').value) || 0, r = parseFloat($('calcReps').value) || 0, box = $('plateBreakdown');
      $('calcResult').innerText = Math.round(w * (1 + r / 30)) + ' lbs';
      if (!box) return;
      var R = solve(w), viz = $('sicPlateViz');
      if (!viz) { viz = document.createElement('div'); viz.id = 'sicPlateViz'; viz.className = 'sic-plviz'; box.parentNode.insertBefore(viz, box.nextSibling); }
      box.innerHTML = R.under || !R.side.length ? '<div class="col-span-3 opacity-60">' + (R.under ? (w > 0 ? 'Under the bar' : 'Empty Bar') : 'Empty Bar') + '</div>' : R.side.map(function (x) { return '<div class="themed-input border rounded p-1 text-center"><span class="font-bold">' + x.n + 'x</span> <span class="themed-accent-text">' + x.p + ' lb</span></div>'; }).join('');
      viz.innerHTML = w > 0 ? svg(w) + '<p class="text-[10px] muted text-center">' + h(words(R)) + ' Bar ' + R.bar + ' lb. Change your plates in Settings › Workout › Plates.</p>' : '';
    };
  }
  SIC.plates = { solve: solve, svg: svg, words: words, owned: owned, bar: barW, all: ALL_PLATES };

  // ------------------------------------------------------------------ do this workout again (History)
  function findDay(rec) {
    var R = appState.routines || {}, out = null;
    Object.keys(R).some(function (rid) {
      if (R[rid].name !== rec.routineName) return false;
      return Object.keys(R[rid].days || {}).some(function (d) { if (cleanDayLabel(d) === rec.dayName) { out = { rid: rid, day: d }; return true; } return false; });
    });
    return out;
  }
  function fill(rec) {
    var partners = appState.duoMode ? ['batman', 'robin'] : ['batman'], used = {}, added = 0, filled = 0;
    var r = appState.routines[appState.activeRoutineId]; if (!r) return { filled: 0, added: 0 };
    if (!r.days[appState.activeDay]) r.days[appState.activeDay] = [];
    partners.forEach(function (p) {
      var mine = (rec.exercises || []).filter(function (e) { return (e.partner || 'batman') === p; });
      if (!mine.length && p === 'batman' && !appState.duoMode) mine = (rec.exercises || []).filter(function (e) { return e.partner === 'robin'; });   // a Duo workout of the other lifter, copied for one
      mine.forEach(function (e) {
        var L = list(), idx = -1, i;
        for (i = 0; i < L.length; i++) if (L[i].name === e.exercise && !used[p + i]) { idx = i; break; }
        if (idx < 0) {
          if (p === 'robin') return;
          var match = (typeof exerciseDatabase !== 'undefined' && exerciseDatabase.filter(function (x) { return x.name === e.exercise; })[0]) || { name: e.exercise, muscle: e.muscle || 'OTHER' };
          L.push({ name: match.name, target: '4-6 Reps', muscle: e.muscle || match.muscle, sets: (e.sets || []).map(function (s) { return { type: s.type || 'Normal', weight: '', reps: '', p2Weight: '', p2Reps: '' }; }), temp: SIC.today() });
          idx = L.length - 1; added++;
        }
        used[p + idx] = 1;
        var key = sessionKeyFor(idx), d = appState.currentSession[key];
        if (!d) { d = appState.currentSession[key] = { notes: '', sets: blankSetsFor(L[idx]) }; }
        (e.sets || []).forEach(function (s, j) {
          if (!d.sets[j]) d.sets.push({ type: s.type || 'Normal', weight: '', reps: '', p2Weight: '', p2Reps: '', done: false, p2Done: false });
          var t = d.sets[j]; if (isSetDone(t, p)) return;
          var wk = p === 'robin' ? 'p2Weight' : 'weight', rk = p === 'robin' ? 'p2Reps' : 'reps';
          if (String(t[wk] || '').trim() === '' && String(t[rk] || '').trim() === '') { t[wk] = String(s.weight); t[rk] = String(s.reps); if (!isSetDone(t, p) && s.type) t.type = s.type; filled++; }
        });
      });
    });
    return { filled: filled, added: added };
  }
  function redo(id) {
    var rec = (appState.history || []).filter(function (x) { return x.id === id; })[0]; if (!rec) return false;
    var tgt = findDay(rec), here = tgt && tgt.rid === appState.activeRoutineId && tgt.day === appState.activeDay;
    function go(v) {
      if (!v) return;
      if (v === 'switch' && tgt) { if (appState.activeRoutineId !== tgt.rid) selectRoutine(tgt.rid); if (appState.activeDay !== tgt.day) changeActiveDay(tgt.day); }
      var x = fill(rec); saveState(); try { renderActiveDaySelector(); } catch (e) {} renderExercises(); switchTab('log');
      SIC.toast(x.filled ? 'Filled in ' + x.filled + ' set' + (x.filled === 1 ? '' : 's') + ' from ' + (rec.dayName || 'that day') + (x.added ? ' (+' + x.added + ' exercise' + (x.added === 1 ? '' : 's') + ' for today)' : '') + '. Tick each set as you go.' : 'Those sets already have numbers in them.');
    }
    var when = ''; try { var t = historyTs(rec); if (t) when = new Date(t).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }); } catch (e) {}
    var opts = here ? [{ label: 'Fill in today with those numbers', sub: 'Blank sets get that day\'s weights and reps. Ticked sets stay as they are.', kind: 'primary', value: 'fill' }]
      : tgt ? [{ label: 'Switch to ' + rec.dayName, sub: rec.routineName + ', with that day\'s numbers filled in', kind: 'primary', value: 'switch' }, { label: 'Add to today\'s workout', sub: 'Exercises not on today\'s list join for today only', value: 'fill' }]
        : [{ label: 'Add to today\'s workout', sub: 'Exercises not on today\'s list join for today only, with that day\'s numbers', kind: 'primary', value: 'fill' }];
    SIC.choose({ title: 'Do ' + (rec.dayName || 'this workout') + ' again', message: when ? 'From ' + h(when) + '.' : '', options: opts }, go);
    return true;
  }
  if (typeof window.historyCardHtml === 'function') {
    var _hch = window.historyCardHtml;
    window.historyCardHtml = function (rec) {
      var html = _hch.apply(this, arguments), k = html.indexOf('<button onclick="SIC.sheets');
      var btn = '<button type="button" data-redo="' + h(rec.id) + '" class="w-full py-2 themed-input border rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 mb-2"><i class="fa-solid fa-rotate-right themed-accent-text"></i> Do it again</button>';
      return k > 0 ? html.slice(0, k) + btn + html.slice(k) : html;
    };
  }
  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-redo]') : null; if (b) { e.preventDefault(); redo(b.getAttribute('data-redo')); } });

  // ------------------------------------------------------------------ wiring
  var _re = window.renderExercises;
  if (typeof _re === 'function') window.renderExercises = function () { var r = _re.apply(this, arguments); try { ghosts(); warmButtons(); } catch (e) { SIC.err(e, 'sets after render'); } return r; };
  SIC.on('flow:logged', function (L) {
    if (!L || !L.logged) return;
    LAST = { key: sessionKeyFor(L.ei), si: L.si, pk: L.pk, at: Date.now(), name: (list()[L.ei] || {}).name || '' };
    SIC.haptic('set');
    try { ghostCheck(L); } catch (e) { SIC.err(e, 'ghost'); }
    try { effShow(L); } catch (e) { SIC.err(e, 'effort'); }
  });
  SIC.on('workout:finished', function (rec) { if (rec && (rec.exercises || []).some(function (e) { return e.pr; })) setTimeout(function () { SIC.haptic('pr'); }, 600); });
  SIC.on('tab', function () { effHide(); });

  SIC.settings.group({ id: 'sets17', page: 'workout', title: 'While you lift', icon: 'fa-dumbbell', rows: [
    { key: 'ghostSets', type: 'toggle', label: 'Ghost sets', def: true, help: 'An empty box shows last time\'s number faintly, so you know what to beat. Sics notices when you do.', onChange: function () { try { renderExercises(); } catch (e) {} } },
    { key: 'effortAsk', type: 'toggle', label: 'Ask how hard each set was', def: true, help: 'After you log a set a small strip asks: easy, 2–3 left, 1 left or max. Tap one (or ignore it; it goes away). You can add a note to the set there too. Both show in History.' },
    { key: 'warmBtn', type: 'toggle', label: 'Warm-ups button', def: true, help: 'A "Warm-ups" button on each card adds ramping warm-up sets worked out from your working weight, for today only.', onChange: function () { try { renderExercises(); } catch (e) {} } }
  ] });
  SIC.settings.group({ id: 'plates', page: 'workout', title: 'Plates', icon: 'fa-weight-hanging', rows: [
    { key: 'plateBar', type: 'select', label: 'Bar weight', def: 45, help: 'The bar the calculator and the number pad load plates on.', options: [[45, '45 lb (standard)'], [35, '35 lb'], [33, '33 lb (15 kg)'], [25, '25 lb (EZ / technique)'], [15, '15 lb'], [0, 'No bar']], onChange: function (v) { SIC.cfg.set('plateBar', +v); } },
    { id: 'platesown', type: 'html', label: 'Plates your gym has', help: 'Tap the plates you have', html: function () {
      var o = owned();
      return '<div class="text-xs font-bold">Plates your gym has</div><div class="text-[10px] muted mt-0.5 mb-2">Tap to switch a plate on or off. The calculator and the bar picture use only these.</div><div class="sic-plchips">' +
        ALL_PLATES.map(function (p) { return '<button type="button" data-plate="' + p + '" class="sic-plchip' + (o.indexOf(p) >= 0 ? ' on' : '') + '" style="--pc:' + PCOL[p] + '">' + p + '</button>'; }).join('') + '</div>';
    }, bind: function (el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-plate]') : null; if (!b) return;
        var p = +b.getAttribute('data-plate'), o = owned(), i = o.indexOf(p);
        if (i >= 0) { if (o.length === 1) { SIC.toast('Keep at least one plate.'); return; } o.splice(i, 1); } else o.push(p);
        SIC.cfg.set('platesOwned', o); b.classList.toggle('on', i < 0);
      });
    } }
  ] });
  SIC.settings.group({ id: 'haptics', page: 'sound', title: 'Vibration', icon: 'fa-mobile-screen-button', rows: [
    { key: 'haptics', type: 'toggle', label: 'Vibration patterns', def: true, help: 'Feel what happened without looking: a short tick for a logged set, a long buzz for a record, a triple pulse when rest is over, a double tap when a number is missing.' },
    { id: 'hapticTest', type: 'button', label: 'Feel them', help: 'Plays each pattern once: set, record, rest over, missing number.', btn: 'Play' }
  ] });
  SIC.settings.action('hapticTest', function () {
    var ks = ['set', 'pr', 'rest', 'error'], i = 0;
    (function next() { if (i >= ks.length) return; SIC.haptic(ks[i]); SIC.toast(['Set logged', 'New record', 'Rest over', 'Missing number'][i]); i++; setTimeout(next, 1600); })();
  });

  // ------------------------------------------------------------------ Sics: set notes by voice or typing, and a tool for Smart Sics
  SIC.ready(function () {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'setnote', re: { test: function (q) { return (/^(?:add (?:a )?)?(?:set note|note (?:on|for|to) (?:this|that|the|my) (?:last )?set)\b/.test(q)) || (/^note\b/.test(q) && !!lastLogged()); } }, run: function (q, raw) {
      var t = String(raw || q).replace(/^(?:add (?:a )?)?(?:set note|note (?:on|for|to) (?:this|that|the|my) (?:last )?set)[:,]?\s*|^note[:,]?\s*/i, '').trim();
      var L = lastLogged();
      if (!L) return { say: 'Log a set first, then tell me the note and I\'ll put it on that set.' };
      if (!t) { askNote(L); return { say: 'What should the note say?' }; }
      noteLast(t.charAt(0).toUpperCase() + t.slice(1));
      return { say: pick(['Noted on set ' + (L.si + 1) + '.', 'On the set. It\'ll be in History.', 'Got it. Set ' + (L.si + 1) + ', ' + L.name + '.']) };
    } }, 'note');
    if (SIC.ai && SIC.ai.more) SIC.ai.more.tool('add_set_note', function (O, S_) { return { name: 'add_set_note', description: 'Attach a short note to the set they just logged in the workout in progress (e.g. "left knee clicked", "used straps"). It shows with that set in History. Only works within 15 minutes of logging a set.', parameters: O({ text: S_('The note') }, ['text']) }; },
      function (a) { var t = noteLast(a.text); return t ? { ok: true, set: t.si + 1, exercise: t.name } : { ok: false, error: 'No set was logged in the last 15 minutes.' }; });
  });

  SIC.sets = { ghosts: ghosts, ghostCheck: ghostCheck, effort: effShow, effHide: effHide, setEffort: setEffort, setNote: setNote, noteLast: noteLast, lastLogged: lastLogged, warmups: warmups, warmPlan: warmPlan, redo: redo, fill: fill, findDay: findDay, capture: capture, attach: attach, effText: effText };
})();
