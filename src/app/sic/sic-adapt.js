/* SIC 0.25.0: programs that adapt (idea #106).
   "Which day comes up" in Settings › Workout:
     By the calendar (as before): Monday opens Monday's workout.
     Next in line: the Log opens on the day after the one you last finished in this routine, whatever the date. Skip Wednesday and
     Wednesday's workout is still waiting on Thursday; nothing gets dropped, the week just stretches. Train on a Sunday and the
     program moves on.
   On the calendar setting, when Sics sees a planned workout you skipped (the last workout was 2+ days before today's planned one and
   the day in between never got done), he offers the switch once.
   A workout in progress is never moved: if sets are typed in, the Log stays on that day.
   SIC.adapt = { mode, nextDay, lastDone, skipped } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var DAY = 864e5;
  function mode() { return SIC.cfg.get('dayMode') === 'rotation' ? 'rotation' : 'calendar'; }
  function routine() { try { return appState.routines[appState.activeRoutineId]; } catch (e) { return null; } }
  function label(k) { try { return typeof cleanDayLabel === 'function' ? cleanDayLabel(k) : k; } catch (e) { return k; } }
  // the last finished workout of this routine: { ts, key } (key = the routine's day it was)
  function lastDone(r) {
    r = r || routine(); if (!r) return null;
    var keys = Object.keys(r.days || {}), best = null;
    try {
      (appState.history || []).forEach(function (h) {
        if (h.routineName && h.routineName !== r.name) return;
        var t = typeof historyTs === 'function' ? historyTs(h) : h.ts; if (!t || (best && t <= best.ts)) return;
        var k = keys.filter(function (x) { return label(x) === h.dayName || x === h.dayName; })[0];
        if (k) best = { ts: t, key: k };
      });
    } catch (e) { SIC.err(e, 'adapt last'); }
    return best;
  }
  function nextDay(r) {
    r = r || routine(); if (!r) return null;
    var keys = Object.keys(r.days || {}); if (!keys.length) return null;
    var L = lastDone(r); if (!L) return keys[0];
    return keys[(keys.indexOf(L.key) + 1) % keys.length];
  }
  function inProgress() {
    try { var s = appState.currentSession || {}; return Object.keys(s).some(function (k) { var d = s[k]; return d && d.sets && d.sets.some(function (x) { return x.done || (x.weight !== '' && x.weight != null) || (x.reps !== '' && x.reps != null); }); }); } catch (e) { return false; }
  }
  var _auto = window.autoSelectCurrentDay;
  if (typeof _auto === 'function') window.autoSelectCurrentDay = function () {
    if (mode() === 'rotation') {
      if (inProgress() && routine() && routine().days[appState.activeDay]) return;   // never move a workout you've started
      var k = nextDay(); if (k) { appState.activeDay = k; return; }
    }
    return _auto.apply(this, arguments);
  };
  // on the calendar: a planned workout that got skipped (what the calendar shows today isn't the next one in line)
  function skipped() {
    var r = routine(); if (!r || mode() !== 'calendar') return null;
    var L = lastDone(r); if (!L) return null;
    var keys = Object.keys(r.days), nx = nextDay(r), cur = appState.activeDay;
    if (!nx || !cur || nx === cur || keys.length < 2) return null;
    if (Date.now() - L.ts < 1.5 * DAY) return null;                                       // trained yesterday or today: nothing's been missed
    if (new Date(L.ts).toDateString() === new Date().toDateString()) return null;
    return { missed: nx, today: cur };
  }
  function offer() {
    if (SIC.cfg.get('adaptAsked') || mode() === 'rotation') return false;
    var s = skipped(); if (!s) return false;
    var d = SIC.$('sicCoach'); if (!d || d.classList.contains('hidden') || !SIC.coach || !SIC.coach.say) return false;
    SIC.cfg.set('adaptAsked', 1);
    SIC.coach.say('The calendar says ' + label(s.today) + ' today, but ' + label(s.missed) + ' never got done. Want me to keep your program in order instead, so a skipped day waits for you?', { quiet: true, chips: [['Keep it in order', 'next in line'], ['Calendar is fine', '__x']] });
    return true;
  }
  SIC.ready(function () {
    if (mode() === 'rotation') { try { window.autoSelectCurrentDay(); if (typeof renderActiveDaySelector === 'function') renderActiveDaySelector(); renderExercises(); } catch (e) { SIC.err(e, 'adapt boot'); } }
    setTimeout(offer, 9000);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'nextinline', re: /\b(next in line|keep (it|my program|the program|them) in order|in order instead|don'?t skip (days|workouts)|follow the calendar|by the calendar|use the calendar)\b/, run: function (q) {
      var cal = /calendar/.test(q) && !/instead/.test(q);
      SIC.cfg.set('dayMode', cal ? 'calendar' : 'rotation');
      if (!cal) { try { if (!inProgress()) { window.autoSelectCurrentDay(); renderActiveDaySelector(); renderExercises(); } } catch (e) {} }
      return { say: cal ? 'Back to the calendar: each weekday opens its own workout.' : 'Done. From now on the Log opens on the next workout in line: ' + label(appState.activeDay) + ' is up. Skip a day and it waits for you.' };
    } }, 'review');
  });
  SIC.on('cfg:dayMode', function () { SIC.cfg.set('adaptAsked', 1); try { if (!inProgress()) { window.autoSelectCurrentDay(); renderActiveDaySelector(); renderExercises(); } } catch (e) {} });
  SIC.settings.group({ id: 'adapt25', page: 'workout', title: 'Which day comes up', icon: 'fa-forward', rows: [
    { key: 'dayMode', type: 'select', label: 'The Log opens on', def: 'calendar', options: [['calendar', 'Today\'s weekday (the calendar)'], ['rotation', 'The next workout in line']], help: 'Next in line follows the days you actually train: the day after the one you last finished comes up, so a skipped workout waits for you instead of being dropped. A workout you\'ve started never moves.' }
  ] });
  SIC.adapt = { mode: mode, nextDay: nextDay, lastDone: lastDone, skipped: skipped, offer: offer };
})();
