/* SIC 0.25.0: the rest countdown on the lock screen (idea #64, Android app only).
   When SIC goes to the background (screen off, another app) while a rest is running, a quiet notification shows the rest counting down,
   with +30s and Skip. Coming back to SIC takes it away; it also goes away by itself a few seconds after the rest ends (the usual
   "rest over" alert still comes). In Duo it shows the rest that ends first, with the lifter's name. cfg restNote (default on).
   Native side: RestNote.java / RestAction.java (sic:restnote, sic:restnoteoff; buttons call SIC.restnote.action).
   SIC.restnote = { show, hide, action, which } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var shown = false;
  function nat() { return !!(SIC.native && SIC.native.available && SIC.native.available()); }
  function on() { return SIC.cfg.get('restNote') !== false; }
  // the rest that ends first: { k, left (s) }
  function which() {
    var best = null;
    try { Object.keys(partnerRestTimers).forEach(function (k) { var t = partnerRestTimers[k]; if (!t || !(t.endAt > Date.now())) return; var left = Math.ceil((t.endAt - Date.now()) / 1000); if (!best || left < best.left) best = { k: k, left: left }; }); } catch (e) {}
    return best;
  }
  function nextText(k) {
    try {
      var F = SIC.flow, h = F && F.hint && F.hint(k), L = appState.routines[appState.activeRoutineId].days[appState.activeDay] || [];
      var last = F && F.last && F.last(), st = h || (last && last.pk === k && F.startOf ? F.startOf(k, last.ei) : null);
      if (st && L[st.ei]) { var d = appState.currentSession[sessionKeyFor(st.ei)]; return 'Next: ' + L[st.ei].name + ', set ' + (st.si + 1) + (d && d.sets ? ' of ' + d.sets.length : ''); }
    } catch (e) {}
    return 'Tap to go back to SIC';
  }
  function show() {
    if (!nat() || !on()) return false;
    var w = which(); if (!w || w.left < 3) { hide(); return false; }
    var who = appState.duoMode && typeof partnerName === 'function' ? partnerName(w.k) + ' resting' : 'Resting';
    var r = SIC.native.call('restnote', String(w.left) + '\t' + who + '\t' + nextText(w.k));
    shown = r === '1' || r === 'ok' || shown;
    SIC.emit('restnote:show', w);
    return true;
  }
  function hide() { if (!nat()) return false; if (shown) { try { SIC.native.call('restnoteoff', ''); } catch (e) {} } shown = false; return true; }
  // a button on the notification (the native side calls this)
  function action(a) {
    var w = which(); if (!w) { hide(); return false; }
    if (a === 'skip') { try { stopRestTimer(w.k); } catch (e) { SIC.err(e, 'restnote skip'); } hide(); SIC.emit('restnote:action', { a: a, k: w.k }); return true; }
    if (SIC.rest && SIC.rest.adjust) SIC.rest.adjust(w.k, 30);                      // (rest:adjust shows it again with the new time)
    else if (document.visibilityState === 'hidden') show();
    SIC.emit('restnote:action', { a: 'plus30', k: w.k });
    return true;
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') show(); else hide(); });
  // a rest that starts, changes or stops while SIC is in the background (a Duo partner on the floating panel, a timer from the watch of the page)
  SIC.on('rest:adjust', function () { if (document.visibilityState === 'hidden') show(); });
  var _stop = window.stopRestTimer;
  if (typeof _stop === 'function') window.stopRestTimer = function () { var r = _stop.apply(this, arguments); if (shown) { if (which() && document.visibilityState === 'hidden') show(); else hide(); } return r; };
  SIC.settings.group({ id: 'restnote25', page: 'rest', title: 'Lock screen', icon: 'fa-lock', rows: [
    { key: 'restNote', type: 'toggle', label: 'Rest countdown on the lock screen', def: true, help: 'In the Android app: when you lock the phone or switch apps during a rest, a quiet notification counts it down, with +30s and Skip. It goes away when you come back to SIC.' }
  ] });
  SIC.restnote = { show: show, hide: hide, action: action, which: which };
})();
