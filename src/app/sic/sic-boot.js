/* SIC 0.23.0: the cinematic first launch (idea #66).
   The very first time SIC opens on a phone (no workouts, no tour yet): a black screen, "SICS ONLINE" types itself out, a few boot lines,
   Sics powers on, says hello and asks three things (goal, days a week, where you train). Then he builds the first routine on the spot:
   the routine wizard opens on its review step with those answers filled in, and the welcome tour follows once it's closed.
   Skip goes straight to the tour. Settings › About › Replay the first launch (or /boot) shows it again; it never changes your data unless you
   save the routine it offers.
   SIC.boot = { want, run, close } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, B = null;
  var GOALS = [['muscle', 'Build muscle', 'fa-dumbbell'], ['strength', 'Get stronger', 'fa-weight-hanging'], ['lean', 'Lose fat', 'fa-fire-flame-curved'], ['health', 'Just get fit', 'fa-heart-pulse']];
  var DAYS = [2, 3, 4, 5, 6];
  var WHERE = [['gym', 'A full gym', 'fa-building', ['full_gym']], ['home', 'Home: dumbbells and a bench', 'fa-house', ['db', 'bench', 'bw']], ['bw', 'Just my bodyweight', 'fa-person', ['bw', 'pullup']]];
  var BOOT = ['> loading personality ........ ok', '> calibrating sarcasm ........ 87%', '> polishing visor ............ ok', '> waking up'];

  function reduce() { try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function noHistory() { try { return !(appState.history || []).length; } catch (e) { return true; } }
  function want() {
    if (SIC.cfg.get('bootDone') || SIC.cfg.get('tourDone') || SIC.cfg.get('expAsked')) return false;
    if (navigator.webdriver && (!window.__SIC_FIRSTRUN__ || window.__SIC_NOBOOT__)) return false;   // (tests of the tour itself skip it)
    return noHistory();
  }
  function el() {
    var d = $('sicBoot');
    if (!d) {
      d = document.createElement('div'); d.id = 'sicBoot'; d.className = 'sic-boot hidden'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Welcome to SIC');
      d.innerHTML = '<button type="button" class="sic-boot-skip" data-boot="skip">Skip</button><div class="sic-boot-stage" data-bootstage aria-live="polite"></div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-boot]') : null; if (!b || !B) return;
        var a = b.getAttribute('data-boot'), v = b.getAttribute('data-v');
        if (a === 'skip') { close(true); return; }
        if (a === 'goal') { B.goal = v; ask(1); } else if (a === 'days') { B.days = +v; ask(2); } else if (a === 'where') { B.where = v; build(); }
      });
    }
    return d;
  }
  function stage(html) { var s = el().querySelector('[data-bootstage]'); s.innerHTML = html; var f = s.firstElementChild; if (f) requestAnimationFrame(function () { f.classList.add('in'); }); return s; }
  function later(fn, ms) { if (!B) return; var t = setTimeout(function () { if (B) fn(); }, reduce() || B.fast ? Math.min(ms, 40) : ms); B.t.push(t); }
  function type(node, text, ms, done) {
    var i = 0; (function step() { if (!B) return; node.textContent = text.slice(0, ++i); if (i < text.length) later(step, ms); else if (done) done(); })();
  }
  function run(o) {
    o = o || {};
    if (B) return false;
    B = { goal: '', days: 0, where: '', t: [], fast: !!o.fast, replay: !!o.replay };
    var d = el(); d.classList.remove('hidden'); document.body.classList.add('sic-gd-open');
    var s = stage('<div class="sic-boot-term"><h1 data-bt></h1><pre data-bl></pre></div>');
    SIC.emit('boot:start', { replay: B.replay });
    type(s.querySelector('[data-bt]'), 'SICS ONLINE', 110, function () {
      var pre = s.querySelector('[data-bl]'), k = 0;
      (function nextLine() { if (!B) return; if (k >= BOOT.length) { later(hello, 700); return; } pre.textContent += (k ? '\n' : '') + BOOT[k++]; later(nextLine, 380); })();
    });
    return true;
  }
  function hello() {
    stage('<div class="sic-boot-card"><img src="sic/sics-still.png" alt="" class="sic-boot-sics"><p class="sic-boot-say">Oh. Hi. I\'m Sics, your coach. Three quick questions and I\'ll build your first routine.</p></div>');
    later(function () { ask(0); }, 2600);
  }
  function chips(kind, list) {
    return '<div class="sic-boot-chips">' + list.map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x + ' days', ic = Array.isArray(x) ? x[2] : ''; return '<button type="button" data-boot="' + kind + '" data-v="' + h(String(v)) + '">' + (ic ? '<i class="fa-solid ' + ic + '"></i> ' : '') + h(l) + '</button>'; }).join('') + '</div>';
  }
  function ask(i) {
    var q = [['What\'s the goal?', chips('goal', GOALS)], ['How many days a week can you train?', chips('days', DAYS)], ['Where do you train?', chips('where', WHERE)]][i];
    stage('<div class="sic-boot-card"><small>' + (i + 1) + ' of 3</small><img src="sic/sics-still.png" alt="" class="sic-boot-sics sm"><h2>' + h(q[0]) + '</h2>' + q[1] + '</div>');
    var f = el().querySelector('[data-boot="' + ['goal', 'days', 'where'][i] + '"]'); if (f) try { f.focus(); } catch (e) {}
  }
  function build() {
    var w = WHERE.filter(function (x) { return x[0] === B.where; })[0] || WHERE[0], g = GOALS.filter(function (x) { return x[0] === B.goal; })[0] || GOALS[0];
    stage('<div class="sic-boot-card"><img src="sic/sics-still.png" alt="" class="sic-boot-sics"><h2>Building your routine…</h2><p class="sic-boot-say">' + h(g[1]) + ', ' + B.days + ' days a week, ' + h(w[1].toLowerCase()) + '.</p><div class="sic-boot-bar"><i></i></div></div>');
    var ans = { goals: [B.goal || 'muscle'], days_per_week: B.days || 3, equipment: w[3] };
    SIC.cfg.set('bootAns', ans);
    later(function () { finish(ans); }, 1900);
  }
  function finish(ans) {
    var replay = B && B.replay;
    close(false);
    if (replay && !ans) return;
    if (!SIC.wizard || !SIC.wizard.open) { startTour(); return; }
    try { SIC.wizard.open(); SIC.wizard.fill(ans); } catch (e) { SIC.err(e, 'boot wizard'); startTour(); return; }
    SIC.emit('boot:built', ans);
    if (replay) return;
    var n = 0, iv = setInterval(function () {                                       // the welcome tour once the wizard is closed (saved or not)
      if (++n > 1200 || !SIC.wizard.isOpen()) { clearInterval(iv); setTimeout(startTour, 500); }
    }, 500);
  }
  function startTour() { try { if (!SIC.cfg.get('tourDone') && SIC.tour && SIC.tour.start) SIC.tour.start({ first: true }); } catch (e) { SIC.err(e, 'boot tour'); } }
  function close(skipped) {
    if (!B) return false;
    var replay = B.replay; B.t.forEach(clearTimeout); B = null;
    var d = $('sicBoot'); if (d) d.classList.add('hidden'); document.body.classList.remove('sic-gd-open');
    SIC.cfg.set('bootDone', 1);
    SIC.emit('boot:end', { skipped: !!skipped });
    if (skipped && !replay) startTour();
    return true;
  }
  // the first open: before the tour (sic-profile.js asks SIC.tour.auto() 0.9 s after start)
  SIC.ready(function () {
    if (SIC.tour && SIC.tour.auto) {
      var _auto = SIC.tour.auto;
      SIC.tour.auto = function () { if (want()) { run(); return true; } return _auto.apply(this, arguments); };
    }
    if (SIC.console && SIC.console.register) SIC.console.register('boot', { usage: '/boot', help: 'Replay the first launch', run: function () { setTimeout(function () { try { SIC.console.close(); } catch (e) {} run({ replay: true }); }, 200); return 'Rebooting Sics…'; } });
    if (SIC.back && SIC.back.add) SIC.back.add('sicBoot', function () { close(true); });
  });
  SIC.settings.group({ id: 'boot23', page: 'about', title: 'First launch', icon: 'fa-power-off', rows: [
    { id: 'bootReplay', type: 'button', label: 'Replay the first launch', btn: 'Play', help: 'The "SICS ONLINE" start and the three questions. Nothing changes unless you save the routine it offers.' }
  ] });
  SIC.settings.action('bootReplay', function () { if (typeof toggleSettingsModal === 'function' && $('settingsModal') && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); setTimeout(function () { run({ replay: true }); }, 250); });
  SIC.boot = { want: want, run: run, close: close, _state: function () { return B ? { goal: B.goal, days: B.days, where: B.where } : null; } };
})();
