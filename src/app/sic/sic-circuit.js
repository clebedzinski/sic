/* SIC 0.24.0: superset and circuit builder (idea #48).
   Link two to six of the day's exercises into a loop (the flow in sic-flow.js does the hand-offs: every set jumps to the next exercise
   with no rest, one rest after each round). The builder lists the day's exercises in order with arrows to move them, ticks to pick
   the loop's members, a rest-per-round choice, and Unlink for loops already there. Linked cards wear a coloured "Circuit A · 2 of 3" tag.
   The loop lives on the routine (entry.circ, and circRest on its first exercise), so it's there every time you do that day.
   SIC.circuit = { open, link, unlink, letters, move } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.flow) return;
  var $ = SIC.$, h = SIC.h;
  var LETTERS = 'ABCDEF', COL = { A: '#f59e0b', B: '#22d3ee', C: '#a78bfa', D: '#34d399', E: '#f472b6', F: '#facc15' };
  var REST = [[0, 'My Super rest'], [45, '0:45'], [60, '1:00'], [90, '1:30'], [120, '2:00'], [180, '3:00']];
  var PICK = [];

  function day() { try { var r = appState.routines[appState.activeRoutineId]; return (r && r.days[appState.activeDay]) || []; } catch (e) { return []; } }
  function letters() { var o = {}; day().forEach(function (e, i) { if (e.circ) (o[e.circ] = o[e.circ] || []).push(i); }); Object.keys(o).forEach(function (k) { if (o[k].length < 2) delete o[k]; }); return o; }
  function save() { try { saveState(); } catch (e) {} try { renderExercises(); } catch (e) {} }
  function free() { var used = letters(); for (var i = 0; i < LETTERS.length; i++) if (!used[LETTERS[i]]) return LETTERS[i]; return null; }
  // link exercises (indexes on the day) into one loop; they keep their order on the day
  function link(idx, rest) {
    idx = (idx || []).filter(function (i, k, a) { return day()[i] && a.indexOf(i) === k; }).sort(function (a, b) { return a - b; });
    if (idx.length < 2 || idx.length > 6) return null;
    var L = day(), c = free(); if (!c) return null;
    idx.forEach(function (i) { delete L[i].circRest; L[i].circ = c; });
    if (rest > 0) L[idx[0]].circRest = rest;
    tidy(); save();
    SIC.emit('circuit:link', { letter: c, members: idx.slice() });
    return c;
  }
  function unlink(c) { var n = 0; day().forEach(function (e) { if (e.circ === c) { delete e.circ; delete e.circRest; n++; } }); if (n) save(); return n; }
  function tidy() { var L = letters(); day().forEach(function (e) { if (e.circ && !L[e.circ]) { delete e.circ; delete e.circRest; } }); }   // a loop with one exercise left isn't a loop
  // move an exercise up or down the day (its sets this session move with it)
  function move(i, d) {
    var L = day(), j = i + d; if (j < 0 || j >= L.length) return false;
    try {
      var s = appState.currentSession, ki = sessionKeyFor(i), kj = sessionKeyFor(j), a = s[ki], b = s[kj];
      var t = L[i]; L[i] = L[j]; L[j] = t;
      if (a !== undefined || b !== undefined) { if (b !== undefined) s[ki] = b; else delete s[ki]; if (a !== undefined) s[kj] = a; else delete s[kj]; }
    } catch (e) { SIC.err(e, 'circuit move'); return false; }
    PICK = PICK.map(function (p) { return p === i ? j : p === j ? i : p; });
    save(); return true;
  }

  // ------------------------------------------------------------------ the window
  function draw() {
    var b = SIC.body('sicCirc'); if (!b) return;
    var L = day(), used = letters();
    b.innerHTML = '<p class="text-xs muted mb-2">Tick two to six exercises to loop. Each set jumps to the next one with no rest; one rest comes after each round. Use the arrows to put them in the order you\'ll do them.</p>' +
      '<div class="space-y-1.5" data-clist>' + L.map(function (e, i) {
        var c = e.circ && used[e.circ] ? e.circ : '', on = PICK.indexOf(i) >= 0;
        return '<div class="sic-cb-row themed-input border rounded-xl flex items-center gap-2 p-2' + (on ? ' on' : '') + '"' + (c ? ' style="border-left:4px solid ' + COL[c] + '"' : '') + '>' +
          '<button type="button" data-cpick="' + i + '" class="flex-1 text-left flex items-center gap-2" aria-pressed="' + on + '"' + (c ? ' disabled' : '') + '><i class="fa-' + (on ? 'solid fa-square-check themed-accent-text' : c ? 'solid fa-link' : 'regular fa-square') + '"></i><span class="text-sm font-bold">' + h(e.name) + '</span>' + (c ? '<span class="sic-ctag" style="background:' + COL[c] + '">' + c + '</span>' : '') + '</button>' +
          '<button type="button" data-cmove="' + i + ':-1" aria-label="Move ' + h(e.name) + ' up" class="px-2 py-1"' + (i ? '' : ' disabled') + '><i class="fa-solid fa-chevron-up"></i></button>' +
          '<button type="button" data-cmove="' + i + ':1" aria-label="Move ' + h(e.name) + ' down" class="px-2 py-1"' + (i < L.length - 1 ? '' : ' disabled') + '><i class="fa-solid fa-chevron-down"></i></button></div>';
      }).join('') + '</div>' +
      '<div class="flex items-center gap-2 mt-3"><span class="text-xs font-bold flex-1">Rest after each round</span><select data-crest class="themed-input border rounded-lg text-xs px-2 py-1.5">' + REST.map(function (r) { return '<option value="' + r[0] + '">' + r[1] + '</option>'; }).join('') + '</select></div>' +
      '<button type="button" data-clink class="w-full mt-3 py-2.5 rounded-xl text-sm font-black ' + (PICK.length >= 2 && PICK.length <= 6 && free() ? 'themed-accent-bg' : 'themed-input border opacity-50') + '"' + (PICK.length >= 2 && PICK.length <= 6 && free() ? '' : ' disabled') + '><i class="fa-solid fa-link"></i> ' + (PICK.length > 2 ? 'Link as a circuit (' + PICK.length + ')' : 'Link as a superset') + '</button>' +
      (Object.keys(used).length ? '<div class="text-[11px] font-black uppercase tracking-wide muted mt-4 mb-1">Linked</div>' + Object.keys(used).map(function (c) {
        var m = used[c], first = L[m[0]], r = parseInt(first.circRest, 10) || 0;
        return '<div class="flex items-center gap-2 text-xs mb-1.5"><span class="sic-ctag" style="background:' + COL[c] + '">' + c + '</span><span class="flex-1">' + m.map(function (i) { return h(L[i].name); }).join(' → ') + ' <span class="muted">· rest ' + (r ? fmt(r) : 'Super') + '</span></span><button type="button" data-cun="' + c + '" class="font-black px-2 py-1 rounded-lg themed-input border">Unlink</button></div>';
      }).join('') : '');
  }
  function fmt(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function open(ei) {
    PICK = typeof ei === 'number' && day()[ei] && !(day()[ei].circ && letters()[day()[ei].circ]) ? [ei] : [];
    SIC.modal('sicCirc', 'Supersets and circuits', '<div></div>', { icon: 'fa-link', z: 140 });
    SIC.openModal('sicCirc'); draw();
    return true;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var b;
    if ((b = t.closest('[data-circ]'))) { e.preventDefault(); open(+b.getAttribute('data-circ')); return; }
    if (!t.closest('#sicCirc')) return;
    if ((b = t.closest('[data-cpick]'))) { var i = +b.getAttribute('data-cpick'), k = PICK.indexOf(i); if (k >= 0) PICK.splice(k, 1); else if (PICK.length < 6) PICK.push(i); draw(); return; }
    if ((b = t.closest('[data-cmove]'))) { var p = b.getAttribute('data-cmove').split(':'); move(+p[0], +p[1]); draw(); return; }
    if ((b = t.closest('[data-clink]'))) {
      var r = +(($('sicCirc').querySelector('[data-crest]') || {}).value || 0), n = PICK.length, c = link(PICK, r);
      if (c) { PICK = []; draw(); SIC.toast((n > 2 ? 'Circuit ' : 'Superset ') + c + ' linked. Log a set and you\'re sent straight to the next one.'); }
      return;
    }
    if ((b = t.closest('[data-cun]'))) { var cc = b.getAttribute('data-cun'), keep = day().map(function (x) { return { circ: x.circ, circRest: x.circRest }; }); unlink(cc); draw(); SIC.toast('Unlinked.', 'Undo', function () { day().forEach(function (x, i) { if (keep[i] && keep[i].circ === cc) { x.circ = cc; if (keep[i].circRest) x.circRest = keep[i].circRest; } }); save(); draw(); }); }
  });

  // ------------------------------------------------------------------ on the cards: the tag and the Link button
  function decorate() {
    document.querySelectorAll('#exerciseCardsContainer [data-circtag], #exerciseCardsContainer [data-circ]').forEach(function (x) { x.remove(); });
    if (SIC.cfg.get('circChip') === false) return;
    var used = letters(), L = day();
    document.querySelectorAll('#exerciseCardsContainer button[onclick^="removeExerciseFromRoutine("]').forEach(function (rm) {
      var m = /removeExerciseFromRoutine\((\d+)\)/.exec(rm.getAttribute('onclick') || ''); if (!m) return;
      var ei = +m[1], ex = L[ei]; if (!ex || ex.muscle === 'CARDIO') return;
      var c = ex.circ && used[ex.circ] ? ex.circ : '', mem = c ? used[c] : null;
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-circ', ei);
      b.className = 'text-[11px] font-black flex items-center gap-1 px-2 py-1 rounded-lg sic-circbtn';
      b.setAttribute('aria-label', c ? 'In ' + (mem.length > 2 ? 'circuit ' : 'superset ') + c + '. Change' : 'Link ' + ex.name + ' into a superset or circuit');
      b.innerHTML = '<i class="fa-solid fa-link"></i> ' + (c ? c : 'Link');
      if (c) b.style.color = COL[c];
      var sw = rm.parentNode.querySelector('[data-swap]'); rm.parentNode.insertBefore(b, sw ? sw.nextSibling : rm.nextSibling);
      if (c) {
        var card = rm.closest('#exerciseCardsContainer > div') || rm.closest('.sic-ex'), hd = card && card.querySelector('h3');
        if (hd && !card.querySelector('[data-circtag]')) {
          var tg = document.createElement('span'); tg.setAttribute('data-circtag', c); tg.className = 'sic-circtag';
          tg.style.background = COL[c]; tg.textContent = (mem.length > 2 ? 'Circuit ' : 'Superset ') + c + ' · ' + (mem.indexOf(ei) + 1) + ' of ' + mem.length;
          var row = hd.parentNode, col = row && row.parentNode;                         // above the name's row, so the name keeps its width
          if (col && getComputedStyle(row).display.indexOf('flex') >= 0 && getComputedStyle(row).flexDirection.indexOf('row') === 0) col.insertBefore(tg, row); else row.insertBefore(tg, hd);
          card.style.boxShadow = 'inset 4px 0 0 ' + COL[c];
        }
      }
    });
  }
  var _re = window.renderExercises;
  if (typeof _re === 'function') window.renderExercises = function () { var r = _re.apply(this, arguments); try { decorate(); } catch (e) { SIC.err(e, 'circuit tags'); } return r; };

  // ------------------------------------------------------------------ Sics, settings
  function find(q) { var L = day(), i, best = -1, bl = 0, nm; for (i = 0; i < L.length; i++) { nm = String(L[i].name).toLowerCase(); if (q.indexOf(nm) >= 0 && nm.length > bl) { best = i; bl = nm.length; } } return best; }   // the longest name wins ("incline bench press" over "bench press")
  SIC.ready(function () {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'circuit', re: /\b(superset|super set|circuit|link (these|them|exercises)|pair (up )?(these|them|exercises))\b/, run: function (q) {
      var L = day(), m = /(?:superset|super set|pair|link)\s+(.+?)\s+(?:with|and)\s+(.+)$/.exec(q);
      if (m) { var a = find(m[1]), b = find(m[2]); if (a >= 0 && b >= 0 && a !== b && !(L[a].circ && letters()[L[a].circ]) && !(L[b].circ && letters()[L[b].circ])) { var c = link([a, b], 0); if (c) return { say: 'Done: ' + L[Math.min(a, b)].name + ' and ' + L[Math.max(a, b)].name + ' are superset ' + c + '. Log one and I send you straight to the other.' }; } }
      return { say: L.length >= 2 ? 'Pick the ones to loop. Two is a superset, three or more is a circuit.' : 'Today has fewer than two exercises. Pick a day first.', fn: L.length >= 2 ? function () { if (typeof switchTab === 'function') switchTab('log'); open(); } : null };
    } }, 'review');
  });
  SIC.settings.action('circBuild', function () { if (typeof toggleSettingsModal === 'function' && $('settingsModal') && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); setTimeout(function () { open(); }, 200); });
  SIC.settings.group({ id: 'flow', rows: [
    { key: 'circChip', type: 'toggle', label: 'Link button on each card', def: true, help: 'Opens the superset and circuit builder. Linked cards show which loop they\'re in.' }
  ] });
  SIC.circuit = { open: open, link: link, unlink: unlink, letters: letters, move: move, _pick: function () { return PICK.slice(); } };
})();
