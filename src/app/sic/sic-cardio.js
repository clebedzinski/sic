/* ============================================================================================
   SIC cardio in the app (v0.7.0)
   Cardio sessions live inside routines as ordinary exercises with muscle CARDIO and a target in minutes ("30 Min").
   This module makes the rest of the app treat them properly:
     - the log card says MILES and MIN instead of LBS and REPS (miles are optional: leave them blank and it logs 0)
     - no rest timer after a cardio set
     - History shows "30 min" instead of weight x reps; totals and personal records never count cardio as weight lifted
       (workouts show a "N min cardio" chip instead)
     - a heart-and-pulse icon, and the big number pad relabels itself (see SIC.cardio.isAt in sic-pad.js)
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC;
  if (!SIC) return;
  var $ = SIC.$;

  try { if (typeof musclePaths === 'object' && musclePaths && !musclePaths.CARDIO) musclePaths.CARDIO = '<path d="M50,80 C22,60 15,42 24,31 C32,22 44,26 50,36 C56,26 68,22 76,31 C85,42 78,60 50,80 Z" stroke-width="3"/><path d="M27,52 L40,52 L45,42 L52,64 L58,50 L73,50" stroke-width="3"/>'; } catch (e) { SIC.err(e, 'cardio icon'); }

  function isEx(ex) { return !!(ex && (ex.cardio || ex.muscle === 'CARDIO')); }
  function dayList() { var r = appState.routines[appState.activeRoutineId]; return (r && r.days && r.days[appState.activeDay]) || []; }
  function isAt(ei) { return isEx(dayList()[ei]); }
  function num(x) { x = parseFloat(x); return isFinite(x) ? x : 0; }
  function minText(m) { m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; }
  function miText(mi) { return (Math.round(mi * 100) / 100) + ' mi'; }
  function totals(sets) { var m = 0, d = 0; (sets || []).forEach(function (s) { if (s.type !== 'Warmup') { m += num(s.reps); d += num(s.weight); } }); return { min: m, mi: d }; }

  // ------------------------------------------------------------------ the log card
  function paintCards() {
    var box = $('exerciseCardsContainer'), list = dayList(), kids;
    if (!box || !list.some(isEx)) return;
    kids = box.children;
    list.forEach(function (ex, i) {
      var card = kids[i], ths, tds, note, head, trophy;
      if (!isEx(ex) || !card || card.getAttribute('data-cardio')) return;
      card.setAttribute('data-cardio', '1');
      ths = card.querySelectorAll('thead th');
      Array.prototype.forEach.call(ths, function (t) { var x = t.textContent.trim(); if (x === 'LBS') t.textContent = 'MILES'; else if (x === 'REPS') t.textContent = 'MIN'; });
      trophy = card.querySelector('.fa-trophy'); if (trophy && trophy.parentNode && trophy.parentNode.tagName === 'SPAN') trophy.parentNode.remove();
      tds = card.querySelectorAll('td.font-mono');
      Array.prototype.forEach.call(tds, function (td) {
        var m = /^(\S+)×(\S+)$/.exec(td.textContent.trim());
        if (m) td.textContent = (num(m[1]) ? m[1] + ' mi · ' : '') + m[2] + ' min';
      });
      Array.prototype.forEach.call(card.querySelectorAll('input[id^="w_"]'), function (inp) { inp.setAttribute('placeholder', 'mi'); inp.setAttribute('aria-label', 'Miles (optional)'); });
      Array.prototype.forEach.call(card.querySelectorAll('input[id^="r_"]'), function (inp) { inp.setAttribute('aria-label', 'Minutes'); });
      if (ex.note) {
        head = card.querySelector('.divider-b');
        if (head) { note = document.createElement('div'); note.className = 'text-[10px] muted leading-snug'; note.textContent = ex.note; head.parentNode.insertBefore(note, head.nextSibling); }
      }
    });
  }
  var _re = window.renderExercises;
  window.renderExercises = function () {
    var r = _re.apply(this, arguments);
    try { paintCards(); } catch (e) { SIC.err(e, 'cardio cards'); }
    return r;
  };

  // ------------------------------------------------------------------ logging: miles are optional, and nothing rests after a walk
  var busy = false;
  var _tsd = window.toggleSetDone;
  window.toggleSetDone = function (ei, si) {
    var on = false;
    try {
      on = isAt(ei);
      if (on) {
        var d = appState.currentSession[sessionKeyFor(ei)], s = d && d.sets[si], pk = activePartnerKey(), w, r;
        if (s && !isSetDone(s, pk)) {
          w = getSetWeight(s, pk); r = getSetReps(s, pk);
          if ((w == null || String(w).trim() === '') && r != null && String(r).trim() !== '') updateSet(ei, si, 'weight', '0', true);
        }
      }
    } catch (e) { SIC.err(e, 'cardio set'); }
    busy = on;
    try { return _tsd.apply(this, arguments); } finally { busy = false; }
  };
  var _srt = window.startRestTimer;
  if (typeof _srt === 'function') window.startRestTimer = function () { if (busy) return; return _srt.apply(this, arguments); };

  // ------------------------------------------------------------------ history
  var _eh = window.exerciseEntryHtml;
  if (typeof _eh === 'function') window.exerciseEntryHtml = function (e) {
    if (!isEx(e)) return _eh.apply(this, arguments);
    var t = totals(e.sets), n = (e.sets || []).length;
    return '<div class="themed-input border rounded-xl p-2.5"><div class="flex items-center gap-2"><div class="flex-shrink-0">' + muscleIcon('CARDIO', 26) + '</div><div class="min-w-0 flex-1">' +
      '<div class="font-black text-xs truncate">' + esc(e.exercise) + '</div><div class="text-[10px] muted">' + minText(t.min) + (t.mi ? ' · ' + miText(t.mi) : '') + (n > 1 ? ' · ' + n + ' parts' : '') + '</div></div></div></div>';
  };
  var _se = window.statsForEntries;
  if (typeof _se === 'function') window.statsForEntries = function (entries) {
    var all = entries || [], lift = all.filter(function (e) { return !isEx(e); }), r = _se.call(this, lift), m = 0, d = 0;
    all.forEach(function (e) { if (isEx(e)) { var t = totals(e.sets); m += t.min; d += t.mi; } });
    r.cardioMin = Math.round(m); r.cardioMi = Math.round(d * 10) / 10; r.cardio = all.length - lift.length;
    return r;
  };
  var _hc = window.historyCardHtml;
  if (typeof _hc === 'function') window.historyCardHtml = function (hh) {
    var html = _hc.apply(this, arguments);
    try {
      var st = window.statsForEntries((hh && hh.exercises) || []);
      if (st.cardioMin) html = html.replace(/(<span class="stat-chip">[^<]*lbs<\/span>)/, '$1<span class="stat-chip">' + st.cardioMin + ' min cardio</span>');
    } catch (e) { SIC.err(e, 'cardio chip'); }
    return html;
  };

  SIC.cardio = { is: isEx, isAt: isAt, totals: totals, minText: minText };
})();
