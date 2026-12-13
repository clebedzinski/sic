/* ============================================================================================
   SIC.finish (v0.15.2): the big "Finish Workout" button, at the end of the Log tab (under "Add Extra Exercise Today"; in the Cards scroll style it is on that last card).
   It is the End button's bigger sibling: the same confirmation, the same saving. It wears the skin and the colour theme (accent colour, rounding, glow or hard shadow from the
   skin's own rules for buttons), shows how many sets are done, and glows once every set is. The floating panel has the same button (overlay.html, "FINISH WORKOUT").
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var ID = 'sicFinish';
  function counts() {
    var done = 0, total = 0;
    try {
      var routine = appState.routines[appState.activeRoutineId], list = (routine && routine.days[appState.activeDay]) || [], partners = appState.duoMode ? ['batman', 'robin'] : ['batman'];
      list.forEach(function (ex, idx) {
        var d = appState.currentSession[sessionKeyFor(idx)], sets = d && d.sets ? d.sets : [];
        sets.forEach(function (s) { partners.forEach(function (p) { total++; if (isSetDone(s, p)) done++; }); });
      });
    } catch (e) {}
    return { done: done, total: total };
  }
  function build() {
    var host = document.getElementById('appendExInput'); host = host && host.closest ? host.closest('.pt-2') : null;
    if (!host || document.getElementById(ID)) return;
    var w = document.createElement('div'); w.id = ID; w.className = 'sic-finish-wrap';
    w.innerHTML = '<button type="button" class="sic-finish themed-accent-bg" data-fin><span class="sic-fin-ic"><i class="fa-solid fa-flag-checkered"></i></span>' +
      '<span class="sic-fin-tx"><b data-t>Finish Workout</b><small data-s></small></span><i class="fa-solid fa-chevron-right sic-fin-go"></i><span class="sic-fin-shine"></span></button>';
    host.appendChild(w);
    w.querySelector('[data-fin]').addEventListener('click', function () { try { confirmEndWorkout(); } catch (e) { SIC.err(e, 'finish'); } });
    update();
  }
  function update() {
    var w = document.getElementById(ID); if (!w) return;
    var c = counts(), duo = !!(window.appState && appState.duoMode), b = w.querySelector('[data-fin]');
    w.querySelector('[data-t]').textContent = duo ? 'Finish Workout · Both' : 'Finish Workout';
    w.querySelector('[data-s]').textContent = !c.total ? 'Nothing to log today' : (c.done >= c.total ? 'Every set is done. Nice work!' : c.done + ' of ' + c.total + ' sets done');
    b.classList.toggle('all', c.total > 0 && c.done >= c.total);
    b.classList.toggle('none', c.done === 0);
  }
  ['renderExercises', 'toggleSetDone', 'toggleDuoMode', 'changeActiveDay'].forEach(function (name) {
    var f = window[name]; if (typeof f !== 'function') return;
    window[name] = function () { var r = f.apply(this, arguments); try { build(); update(); } catch (e) {} return r; };
  });
  SIC.on('flow:logged', function () { try { update(); } catch (e) {} });
  SIC.finish = { update: update, counts: counts };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(build, 0); }); else setTimeout(build, 0);
})();
