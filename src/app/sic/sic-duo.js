/* ============================================================================================
   SIC duo rules (v0.4.1, hand-over corrected in v0.5.1)
     - EVERY logged set hands over to the other lifter. A superset opener does not hand over (the same lifter carries on
       with the partner exercise); its closer does, after its rest has started. If the other lifter has nothing left in
       that exercise / superset pair (e.g. both have just finished the last pairing) the turn STILL passes to them and
       takes them to their next exercise, so the alternating never stops until they have nothing left to do at all.
     - the rep metronome keeps pacing whoever is lifting: it only pauses when BOTH lifters are resting
     - finishing the workout stops every rest timer and the metronome (and closes a pending rest-over alert)
   Solo mode keeps the original rule: the metronome pauses during the rest and resumes afterwards.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC;
  SIC.cfg.def('duoFlip', true);
  function other(k) { return k === 'robin' ? 'batman' : 'robin'; }
  function bothResting() { return restRemaining('batman') > 0 && restRemaining('robin') > 0; }

  // 1) a logged set hands over to the other lifter
  var _tsd = window.toggleSetDone;
  window.toggleSetDone = function (ei, si) {
    var r = _tsd.apply(this, arguments);
    try {
      var L = SIC.flow.last();
      if (L && L.logged && L.ei === ei && L.si === si && appState.duoMode && SIC.cfg.get('duoFlip') !== false && L.role !== 'open') {
        var o = other(L.pk), go = SIC.flow.startOf(o, L.ei), moved = false;
        if (!go) { go = SIC.flow.next(o, L.ei); moved = !!go; }              // nothing left here for them: on to their next exercise
        if (go) {
          switchPartner(o);
          SIC.flow.jump(o, go.ei, go.si, partnerName(o) + "'s turn" + (moved ? ' - ' + SIC.flow.exName(go.ei) : ''));
          SIC.emit('duo:flip', o);
        }
      }
    } catch (e) { SIC.err(e, 'duo flip'); }
    return r;
  };

  // 2) the metronome only stops when both lifters are resting
  var _pmr = window.pauseMetronomeForRest;
  window.pauseMetronomeForRest = function () {
    // called for the lifter who just logged a set (their rest timer starts right after): pause only if the other one is resting too
    if (appState.duoMode && restRemaining(other(activePartnerKey())) <= 0) return;
    return _pmr.apply(this, arguments);
  };
  function duoResume() {
    if (appState.duoMode && wasMetronomeRunningBeforeRest && !bothResting() && restAlertLines.length === 0) {
      wasMetronomeRunningBeforeRest = false;
      startMetronome();
    }
  }
  ['dismissRestAlert', 'stopRestTimer'].forEach(function (name) {
    var f = window[name];
    window[name] = function () { var r = f.apply(this, arguments); duoResume(); return r; };
  });

  // 3) finishing stops everything
  var _cws = window.completeWorkoutSession;
  window.completeWorkoutSession = function () {
    var n0 = appState.history.length, wasPaused = wasMetronomeRunningBeforeRest;
    wasMetronomeRunningBeforeRest = false;             // stopping the timers must not bring the metronome back
    var r = _cws.apply(this, arguments);
    if (appState.history.length > n0) {
      stopAllRestTimers();
      if (metronomeRunning) stopMetronome();
      restAlertLines = [];
      var m = document.getElementById('restTimerAlertModal'); if (m) m.classList.add('hidden');
      wasMetronomeRunningBeforeRest = false;
    } else wasMetronomeRunningBeforeRest = wasPaused;  // nothing was finished: leave everything as it was
    return r;
  };

  SIC.duo = { other: other, bothResting: bothResting };

  SIC.settings.group({ id: 'duorules', page: 'duo', title: 'Duo rules', icon: 'fa-user-group', rows: [
    { key: 'duoFlip', type: 'toggle', label: 'Hand over after every logged set', def: true, help: 'When one lifter logs a set, the screen switches to the other lifter. Superset: the hand-over comes after the second exercise\'s set. When you have both finished an exercise or superset pairing it keeps alternating and takes the next lifter to their next exercise.' },
    { type: 'info', label: 'How the rep metronome behaves', help: 'In Duo mode it keeps pacing whoever is lifting and only pauses while BOTH of you are resting. Finishing the workout stops every rest timer and the metronome.' }
  ] });
})();
