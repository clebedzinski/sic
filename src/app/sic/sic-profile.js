/* ============================================================================================
   SIC profile (v0.6.2): who is using the app.
     - Experience level (beginner / intermediate / advanced). Asked once, the first time the app is opened (a quick card
       with a Skip), and changeable any time in Settings > Profile. It is the Routine Builder Wizard's starting choice AND it
       says how much anatomy and exercise know-how can be assumed - the exercise info window of a later build picks its
       beginner / intermediate / advanced instructions from it.
   The first-launch card is skipped when the page is driven by an automated browser (navigator.webdriver) unless the page
   sets window.__SIC_FIRSTRUN__ = true, so the test suites that start from a blank page are not interrupted by it.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  var LV = [
    ['beginner', 'Beginner', 'New to lifting, or still learning what the muscles and exercises are called. Explain everything in plain words.'],
    ['intermediate', 'Intermediate', 'I know the main lifts and the big muscles. Explain the finer points.'],
    ['advanced', 'Advanced', 'Years of training. Give me the precise detail and skip the hand-holding.']
  ];
  SIC.cfg.def('experience', 'intermediate'); SIC.cfg.def('expAsked', false);

  function level() { var v = SIC.cfg.get('experience'); return v === 'beginner' || v === 'advanced' ? v : 'intermediate'; }
  function label(v) { var r = LV.filter(function (x) { return x[0] === v; })[0]; return r ? r[1] : ''; }
  function set(v) { if (!LV.some(function (x) { return x[0] === v; })) return false; SIC.cfg.set('experience', v); SIC.cfg.set('expAsked', true); return true; }

  // ------------------------------------------------------------------ Settings > Profile
  SIC.settings.group({ id: 'profile', page: 'profile', title: 'Experience level', icon: 'fa-user', rows: [
    { key: 'experience', type: 'select', label: 'How experienced are you?', def: 'intermediate', options: LV.map(function (x) { return [x[0], x[1]]; }),
      help: 'The Routine Builder Wizard starts from this, and it tells SIC how much anatomy and exercise know-how it can assume: beginners get plain-language explanations, advanced lifters the fine detail.',
      onChange: function () { SIC.cfg.set('expAsked', true); } },
    { type: 'info', label: 'What the levels mean', help: LV.map(function (x) { return '<b>' + h(x[1]) + '</b>: ' + h(x[2]); }).join('<br>') },
    { id: 'expask', type: 'button', label: 'Open the welcome question again', help: 'The card you get the first time the app opens.', btn: 'Open' }
  ] });
  SIC.settings.action('expask', function () {
    if (typeof toggleSettingsModal === 'function' && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal();
    ask(true);
  });

  // ------------------------------------------------------------------ the first-launch card
  function ask(force) {
    if (!force && (SIC.cfg.get('expAsked') || (navigator.webdriver && !window.__SIC_FIRSTRUN__))) return false;
    var id = 'sicExp', cur = level();
    SIC.modal(id, 'Welcome to SIC', '', { icon: 'fa-dumbbell', z: 150 });
    var b = SIC.body(id);
    b.innerHTML = '<p class="text-xs muted mb-3">One quick question so SIC can pitch things at your level. You can change it any time in Settings &gt; Profile.</p><div class="space-y-2">' +
      LV.map(function (x) {
        return '<button type="button" data-lv="' + x[0] + '" class="w-full text-left px-3 py-2.5 rounded-xl border ' + (force && cur === x[0] ? 'themed-accent-bg' : 'themed-input') + '"><span class="block text-xs font-black">' + h(x[1]) + '</span><span class="block text-[10px] opacity-80 mt-0.5">' + h(x[2]) + '</span></button>';
      }).join('') + '<button type="button" data-skip class="w-full py-2 rounded-xl text-[11px] font-bold muted">Skip for now</button></div>';
    b.querySelectorAll('[data-lv]').forEach(function (btn) {
      btn.addEventListener('click', function () { var v = btn.getAttribute('data-lv'); set(v); SIC.closeModal(id); SIC.toast('Experience level: ' + label(v)); SIC.emit('profile:experience', v); });
    });
    b.querySelector('[data-skip]').addEventListener('click', function () { SIC.cfg.set('expAsked', true); SIC.closeModal(id); });
    SIC.openModal(id);
    return true;
  }
  SIC.on('modal:close', function (id) { if (id === 'sicExp') SIC.cfg.set('expAsked', true); });     // the X, Back or a tap outside counts as "skip"
  SIC.ready(function () { setTimeout(function () { try { if (SIC.tour && SIC.tour.auto()) return; ask(false); } catch (e) { SIC.err(e, 'first launch'); } }, 900); });     // first launch: Sics' welcome tour (it asks the same question); the plain card only if the tour is missing

  SIC.profile = { level: level, set: set, label: label, ask: ask, levels: LV.map(function (x) { return x[0]; }) };
})();
