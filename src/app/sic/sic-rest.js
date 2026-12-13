/* ============================================================================================
   SIC rest timers (v0.4.1)
     - a - / + pair next to every lifter's rest: on the floating timer and in the Rest Timers pop-up
       (moves the running rest by the chosen step; when nothing is running it changes the length the next rest starts from)
     - Settings > Rest timers: the rest length for each set type (Warm-up, Normal, To failure, Drop, Super), per lifter,
       plus the step of the - / + buttons and a shortcut to the Rest Timers pop-up
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  SIC.cfg.def('miniStepRest', 15);

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function step() { var s = Number(SIC.cfg.get('miniStepRest')); return isFinite(s) && s > 0 ? s : 15; }
  function clock(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function other(k) { return k === 'robin' ? 'batman' : 'robin'; }

  // ------------------------------------------------------------------ - / + on a rest
  function adjust(k, d) {
    d = Number(d); var t = partnerRestTimers[k];
    if (!t || !isFinite(d) || d === 0) return false;
    if (t.endAt > 0) {
      if (t.endAt - Date.now() + d * 1000 <= 1000) { stopRestTimer(k); return true; }       // 1 s or less would be left: the rest simply ends (no alert)
      t.endAt += d * 1000; t.total = Math.max(1, (t.total || 0) + d);
      saveRestState(); updateRestUI(); ensureRestTicker();
    } else {                                                                                // idle: the length the next (manual) rest starts from
      t.duration = clamp(Math.round((t.duration || 240) + d), 5, 3600);
      saveRestState(); updateRestUI();
      var m = $('restTimerModal'); if (m && !m.classList.contains('hidden')) renderRestModal();
    }
    SIC.emit('rest:adjust', k, d);
    return true;
  }
  function adjBtn(k, sign) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'rest-adj rest-' + (sign < 0 ? 'minus' : 'plus');
    b.setAttribute('aria-label', (sign < 0 ? 'Take ' : 'Add ') + step() + ' seconds ' + (sign < 0 ? 'off' : 'to') + ' the rest');
    b.title = (sign < 0 ? '-' : '+') + step() + ' s'; b.textContent = sign < 0 ? '−' : '+';
    b.addEventListener('click', function (ev) { ev.stopPropagation(); adjust(k, sign * step()); });
    return b;
  }
  function augmentWidget(k) {
    var w = $('floatingRest_' + k), skip = w && w.querySelector('.rest-skip');
    if (!skip || w.querySelector('.rest-adj')) return;
    skip.parentNode.insertBefore(adjBtn(k, -1), skip); skip.parentNode.insertBefore(adjBtn(k, 1), skip);
  }
  function augmentModal() {
    ['batman', 'robin'].forEach(function (k) {
      var t = $('restModalTime_' + k);
      if (!t || (t.parentNode && t.parentNode.classList.contains('rest-adjwrap'))) return;
      var wrap = document.createElement('span'); wrap.className = 'rest-adjwrap'; wrap.style.setProperty('--pc', t.style.color || 'var(--brand-accent)');
      t.parentNode.insertBefore(wrap, t); wrap.appendChild(adjBtn(k, -1)); wrap.appendChild(t); wrap.appendChild(adjBtn(k, 1));
    });
  }
  var _brw = window.buildRestWidgets;
  window.buildRestWidgets = function () { var r = _brw.apply(this, arguments); try { augmentWidget('batman'); augmentWidget('robin'); } catch (e) { SIC.err(e, 'rest widgets'); } return r; };
  var _rrm = window.renderRestModal;
  window.renderRestModal = function () { var r = _rrm.apply(this, arguments); try { augmentModal(); } catch (e) { SIC.err(e, 'rest modal'); } return r; };
  SIC.on('cfg:miniStepRest', function () {                // new step -> fresh tooltips
    ['batman', 'robin'].forEach(function (k) { var w = $('floatingRest_' + k); if (w) { w.querySelectorAll('.rest-adj').forEach(function (b) { b.remove(); }); augmentWidget(k); } });
    var m = $('restTimerModal'); if (m && !m.classList.contains('hidden')) renderRestModal();
  });
  SIC.ready(function () { augmentWidget('batman'); augmentWidget('robin'); });

  SIC.rest = { adjust: adjust, step: step, clock: clock };

  // ------------------------------------------------------------------ settings: rest length by set type
  var ROWS = ['Warmup', 'Normal', 'Failure', 'Drop', 'Super'];
  function lifters() { return appState.duoMode ? ['batman', 'robin'] : ['batman']; }
  function tableHtml() {
    var F = SIC.flow;
    return lifters().map(function (k) {
      var name = appState.duoMode ? partnerName(k) : 'Rest after a set', col = appState.duoMode ? partnerColor(k) : 'var(--brand-accent)';
      return '<div class="sic-rt" data-k="' + k + '"><div class="sic-rt-h" style="color:' + h(col) + '">' + h(name) + '</div>' +
        ROWS.map(function (t) {
          return '<div class="sic-rt-row" data-t="' + t + '"><span>' + h(F.LABEL[t]) + '</span><span class="sic-rt-ctl"><button type="button" class="rest-adj" data-d="-15" aria-label="15 seconds less">−</button>' +
            '<b data-v>' + clock(F.durationFor(k, t)) + '</b><button type="button" class="rest-adj" data-d="15" aria-label="15 seconds more">+</button></span></div>';
        }).join('') + '</div>';
    }).join('');
  }
  function bindTable(el) {
    el.querySelectorAll('.sic-rt-row').forEach(function (row) {
      var k = row.parentNode.getAttribute('data-k'), t = row.getAttribute('data-t'), val = row.querySelector('[data-v]');
      row.querySelectorAll('button[data-d]').forEach(function (b) {
        var d = parseInt(b.getAttribute('data-d'), 10), timer = null, n = 0;
        function go() { val.textContent = clock(SIC.flow.setDuration(k, t, SIC.flow.durationFor(k, t) + d * (n > 8 ? 2 : 1))); n++; }
        function stop() { clearTimeout(timer); timer = null; n = 0; }
        b.addEventListener('pointerdown', function (ev) { ev.preventDefault(); if (timer) return; go(); timer = setTimeout(function rep() { go(); timer = setTimeout(rep, 140); }, 420); });   // hold to repeat, faster after a while
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (e) { b.addEventListener(e, stop); });
        b.addEventListener('click', function (ev) { ev.preventDefault(); if (ev.detail === 0) go(); });          // keyboard / switch access (a pointer press already stepped on pointerdown)
      });
    });
  }
  SIC.settings.group({ id: 'resttimers', page: 'rest', title: 'Rest by set type', icon: 'fa-stopwatch', rows: [
    { type: 'html', id: 'resttable', label: 'Rest length for each set type', help: 'warm-up normal failure drop super seconds minutes',
      html: function () { return '<div class="text-xs font-bold">Rest after each type of set</div><div class="text-[10px] muted mt-0.5 mb-2">What the timer starts at when you log a set of that type. Tap + / − (hold to repeat). A superset\'s first set has no rest.</div><div class="sic-rt-box">' + tableHtml() + '</div>'; },
      bind: bindTable },
    { key: 'miniStepRest', type: 'select', label: 'Rest + / − step', def: 15, help: 'Seconds the + and − buttons on the rest timers (and on the floating panel) move the clock.', options: [[5, '5 s'], [10, '10 s'], [15, '15 s'], [30, '30 s']], onChange: function (v) { SIC.cfg.set('miniStepRest', Number(v)); } },
    { id: 'restopen', type: 'button', label: 'Rest timers', help: 'Opens the rest timers you get from tapping a running rest: presets, start, reset and the sound switch.', btn: 'Open' }
  ] });
  SIC.settings.action('restopen', function () {
    if (typeof toggleSettingsModal === 'function' && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal();
    var m = $('restTimerModal'); if (m && m.classList.contains('hidden')) toggleRestTimerModal();
  });
})();
