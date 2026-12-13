/* SIC 0.23.0: pocket pet mode (idea #96).
   Sics runs on workouts. His battery is full after one and holds for two days (rest days are fine), then drains 12% a day:
   a week off and he's at 40%, ten days and he's running on fumes. A small battery sits on his dock; when it's low he droops,
   moves slower and gets dramatic about it (once a day at most). Finish a workout and he recharges on the spot.
   Level comes from your log, so it's never wrong after a restore. cfg petMode (default on).
   SIC.pet = { level, lastTs, refresh, line } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, DAY = 864e5, GRACE = 2, DRAIN = 12;
  function lastTs() {
    var t = 0;
    try { (appState.history || []).forEach(function (r) { var x = typeof historyTs === 'function' ? historyTs(r) : r.ts; if (x > t && (r.exercises || []).some(function (e) { return (e.partner || 'batman') === 'batman'; })) t = x; }); } catch (e) {}
    return t;
  }
  // 0..100 (null when there's no workout yet: a new Sics starts full and isn't dramatic about anything)
  function level(now) {
    var t = lastTs(); if (!t) return null;
    var days = ((now || Date.now()) - t) / DAY;
    return Math.max(2, Math.min(100, Math.round(100 - Math.max(0, days - GRACE) * DRAIN)));
  }
  function on() { return SIC.cfg.get('petMode') !== false; }
  function line(lv) {
    if (lv == null) return 'Battery full. I\'m new here. Feed me a workout and we\'ll get along fine.';
    var P = lv >= 90 ? ['Battery ' + lv + '%. Fully charged and slightly smug about it.', lv + '%. I could lift a car. A small one. A toy one.']
      : lv >= 60 ? ['Battery ' + lv + '%. Doing fine. A workout would top me up.', lv + '%. Comfortable. Not complacent. Mostly comfortable.']
      : lv >= 30 ? ['Battery ' + lv + '%. I\'m starting to feel it. Legs day would fix me right up.', lv + '%. Dimming my visor to save power. Not dramatic. Just efficient.']
      : lv >= 10 ? ['Battery ' + lv + '%. I can see a light. Is that... a dumbbell? Go towards it.', lv + '%. Tell my sweatband I loved it.', 'Battery ' + lv + '%. I\'ve started writing my memoirs. Chapter one: the last workout.']
      : ['Battery ' + lv + '%. Running on fumes and spite. One workout. That\'s all I ask.', lv + '%. If I fade out mid-sentence, it was'];
    return P[Math.floor(Math.random() * P.length)];
  }
  function badge() {
    var d = $('sicCoach'); if (!d) return;
    var b = d.querySelector('[data-batt]'), lv = level();
    if (!on() || lv == null) { if (b) b.remove(); d.classList.remove('sic-lowbatt', 'sic-deadbatt'); return; }
    if (!b) { b = document.createElement('span'); b.setAttribute('data-batt', ''); b.className = 'sic-batt'; b.innerHTML = '<i></i>'; d.appendChild(b); }
    var w = lv + '%'; if (b.firstChild.style.width !== w) b.firstChild.style.width = w;
    b.setAttribute('aria-label', 'Sics battery ' + lv + '%'); b.setAttribute('role', 'img');
    b.classList.toggle('low', lv < 30); b.classList.toggle('mid', lv >= 30 && lv < 60);
    d.classList.toggle('sic-lowbatt', lv < 30); d.classList.toggle('sic-deadbatt', lv < 10);
  }
  function refresh() { try { badge(); } catch (e) { SIC.err(e, 'pet badge'); } }
  function moan() {                                                               // once a day, when he's low
    if (!on()) return false;
    var lv = level(), today = SIC.today ? SIC.today() : '';
    if (lv == null || lv >= 30 || SIC.cfg.get('petSaid') === today) return false;
    var d = $('sicCoach'); if (!d || d.classList.contains('hidden') || !SIC.coach || !SIC.coach.say) return false;
    SIC.cfg.set('petSaid', today);
    try { if (SIC.rig && SIC.rig.face) SIC.rig.face(lv < 10 ? 'dizzy' : 'sleepy', 9000); } catch (e) {}
    SIC.coach.say(line(lv), { quiet: true, chips: [['Start a workout', 'what should i train today']] });
    return true;
  }
  function recharge() {
    if (!on()) return;
    var d = $('sicCoach'); refresh();
    if (d) { d.classList.add('sic-charging'); setTimeout(function () { d.classList.remove('sic-charging'); }, 2600); }
    try { if (SIC.rig && SIC.rig.face) SIC.rig.face('happy', 5000); } catch (e) {}
  }
  SIC.on('workout:finished', function () { setTimeout(recharge, 600); });
  SIC.on('cfg:petMode', refresh);
  SIC.ready(function () {
    refresh(); setInterval(refresh, 10 * 60000);
    setTimeout(moan, 16000);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'battery', re: /\b(your battery|battery level|how('?s| is) (your|the) battery|are you (hungry|tired|charged)|feed (you|sics)|how are you feeling|how do you feel)\b/, run: function () {
      if (!on()) return null;
      var lv = level(); return { say: line(lv) };
    } }, 'review');
  });
  SIC.settings.group({ id: 'pet23', page: 'sics', title: 'Pocket pet', icon: 'fa-battery-half', rows: [   // (the row is shown under Sics › How he looks and acts: ROW_GROUP)
    { key: 'petMode', type: 'toggle', label: 'Pocket pet battery', def: true, help: 'Sics runs on your workouts: full after one, steady for two days, then a little lower each day. When it\'s low he droops and gets dramatic (once a day at most). A workout recharges him.' }
  ] });
  SIC.pet = { level: level, lastTs: lastTs, refresh: refresh, line: line, moan: moan };
})();
