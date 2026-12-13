/* SIC 0.25.0: Sics the radio host (idea #117).
   With "SIC FM" on (Settings › Sics › Talking and listening), ten seconds before a rest ends he plays a short station jingle and
   drops a DJ-style intro for your next set: "You're tuned to SIC FM. Coming up: Barbell Bench Press, set 3 of 4, 205 for 5. Hit it."
   It names the set you'll actually do next (a superset or circuit hand-off included) and uses what's typed in, or last time's numbers.
   Once per rest, only while SIC is on screen or floating, never during a call to Sics.
   SIC.radio = { intro, jingle, check } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var said = {}, AC = null;
  var OPEN = ['You\'re tuned to SIC FM, the only station that counts reps.', 'SIC FM. All lifts, no ads.', 'This is SIC FM, broadcasting live from between your sets.', 'SIC FM. Requests line is closed. The bar is open.', 'Still with us on SIC FM.', 'SIC FM, number one with people holding dumbbells.'];
  var CLOSE = ['Hit it.', 'Let\'s go.', 'Take it away.', 'This one\'s for you.', 'Make it count.', 'Back to you.'];
  function on() { return SIC.cfg.get('radioHost') === true; }
  function pick(a, k) { return a[k % a.length]; }
  function day() { try { var r = appState.routines[appState.activeRoutineId]; return (r && r.days[appState.activeDay]) || []; } catch (e) { return []; } }
  // the set this lifter does next: where the flow sent them, else the first set not done in the exercise they were on, else the next exercise
  function nextSet(pk) {
    var F = SIC.flow; if (!F) return null;
    var hnt = F.hint && F.hint(pk); if (hnt) return hnt;
    var last = F.last && F.last(), ei = last && last.pk === pk ? last.ei : 0, st = F.startOf && F.startOf(pk, ei);
    return st || (F.next && F.next(pk, ei)) || null;
  }
  function intro(pk) {
    var n = nextSet(pk), L = day(); if (!n || !L[n.ei]) return '';
    var ex = L[n.ei], d = appState.currentSession[sessionKeyFor(n.ei)], sets = d ? d.sets : [], s = sets[n.si] || {};
    var w = s.weight, r = s.reps;
    if ((!w || !r) && SIC.train && SIC.train.suggest) { try { var nx = SIC.train.suggest(n.ei, pk); if (nx && nx.w) { w = w || nx.w; r = r || nx.r; } } catch (e) {} }   // the Next chip's numbers
    var k = Math.floor(Date.now() / 60000);
    var who = appState.duoMode && typeof partnerName === 'function' ? partnerName(pk) + ', ' : '';
    return pick(OPEN, k) + ' Coming up' + (who ? ' for ' + who.replace(/, $/, '') : '') + ': ' + ex.name + ', set ' + (n.si + 1) + ' of ' + sets.length + (w && r ? ', ' + w + ' for ' + r : '') + '. ' + pick(CLOSE, k + 3);
  }
  function jingle() {
    try {
      if (typeof soundEnabled !== 'undefined' && !soundEnabled) return false;
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); var t = AC.currentTime + 0.02;
      [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.38]].forEach(function (nt) {
        var o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = nt[0];
        g.gain.setValueAtTime(0.0001, t + nt[1]); g.gain.exponentialRampToValueAtTime(0.22, t + nt[1] + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + nt[1] + (nt[1] > 0.3 ? 0.5 : 0.16));
        o.connect(g); g.connect(AC.destination); o.start(t + nt[1]); o.stop(t + nt[1] + 0.6);
      });
      return true;
    } catch (e) { return false; }
  }
  function check() {
    if (!on() || typeof partnerRestTimers === 'undefined') return null;
    if (SIC.voice && SIC.voice.live && SIC.voice.live()) return null;               // a live call with Sics: he's already talking to you
    var out = null;
    Object.keys(partnerRestTimers).forEach(function (pk) {
      var t = partnerRestTimers[pk]; if (!t || !(t.endAt > Date.now())) return;
      var left = (t.endAt - Date.now()) / 1000;
      if (left > 11 || left < 7 || said[pk] === t.endAt || (t.total && t.total < 25)) return;
      said[pk] = t.endAt;
      var line = intro(pk); if (!line) return;
      out = line; jingle();
      setTimeout(function () { try { if (SIC.voice && SIC.voice.speak) SIC.voice.speak(line); else if (SIC.coach && SIC.coach.say) SIC.coach.say(line, { quiet: true }); } catch (e) { SIC.err(e, 'radio'); } }, 650);
      SIC.emit('radio:intro', { pk: pk, line: line });
    });
    return out;
  }
  SIC.ready(function () { setInterval(check, 1000); });
  SIC.settings.group({ id: 'radio25', page: 'sics', title: 'SIC FM', icon: 'fa-radio', rows: [   // (shown under Sics › Talking and listening: ROW_GROUP)
    { key: 'radioHost', type: 'toggle', label: 'SIC FM: radio-host intros', def: false, help: 'Ten seconds before a rest ends Sics plays a short jingle and introduces your next set like a radio DJ: the exercise, which set, and the weight and reps. Once per rest.' }
  ] });
  SIC.radio = { intro: intro, jingle: jingle, check: check, _said: said };
})();
