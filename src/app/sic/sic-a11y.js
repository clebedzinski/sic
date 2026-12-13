/* SIC 0.23.0: accessibility pass (idea #71).
   - Text size: Normal, Large, Larger. In the app it's the phone's own text zoom for this window (every word scales, layout stays);
     in a browser the page is zoomed instead.
   - Colour-blind safe: the red/green pairs (records, up/down, done/delete) become orange/blue, which nobody mixes up.
   - Reduce motion: the app's own switch for what Android's "remove animations" does (and the app follows that too).
   - Screen readers: every icon-only button gets a name (from its tooltip, or from its icon), and every unlabeled box gets one
     from its placeholder. Runs again whenever the screen changes.
   SIC.a11y = { apply, label, audit } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var root = document.documentElement;
  var ZOOM = { normal: 100, large: 115, larger: 130 };

  // reduce motion: anything in the app that asks matchMedia('(prefers-reduced-motion: reduce)') gets "yes" while the switch is on
  var _mm = window.matchMedia && window.matchMedia.bind(window);
  if (_mm) window.matchMedia = function (q) {
    if (/prefers-reduced-motion:\s*reduce/.test(String(q)) && SIC.cfg && SIC.cfg.get('reduceMotion')) return { matches: true, media: q, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } };
    return _mm(q);
  };

  function apply() {
    var tz = SIC.cfg.get('textSize') || 'normal', z = ZOOM[tz] || 100, nat = SIC.native && SIC.native.available && SIC.native.available();
    if (nat) { try { SIC.native.call('textzoom', String(z)); } catch (e) { SIC.err(e, 'text zoom'); } root.style.zoom = ''; }
    else root.style.zoom = z === 100 ? '' : String(z / 100);
    root.classList.toggle('sic-big', z > 100);
    root.classList.toggle('sic-cb', !!SIC.cfg.get('cbSafe'));
    root.classList.toggle('sic-rm', !!SIC.cfg.get('reduceMotion'));
    try { if (SIC.fitHeader) SIC.fitHeader(); } catch (e) {}
  }

  // ------------------------------------------------------------------ names for screen readers
  var ICON = { 'fa-xmark': 'Close', 'fa-times': 'Close', 'fa-trash': 'Delete', 'fa-trash-can': 'Delete', 'fa-plus': 'Add', 'fa-minus': 'Less', 'fa-pen': 'Edit', 'fa-pencil': 'Edit', 'fa-gear': 'Settings', 'fa-cog': 'Settings',
    'fa-chevron-left': 'Back', 'fa-chevron-right': 'Next', 'fa-chevron-up': 'Up', 'fa-chevron-down': 'More', 'fa-arrow-left': 'Back', 'fa-arrow-right': 'Next', 'fa-play': 'Play', 'fa-pause': 'Pause', 'fa-stop': 'Stop',
    'fa-check': 'Done', 'fa-circle-check': 'Done', 'fa-share-nodes': 'Share', 'fa-download': 'Save', 'fa-upload': 'Load', 'fa-magnifying-glass': 'Search', 'fa-search': 'Search', 'fa-microphone': 'Talk', 'fa-volume-high': 'Sound',
    'fa-volume-xmark': 'Muted', 'fa-bug': 'Bug report', 'fa-circle-info': 'Info', 'fa-info': 'Info', 'fa-question': 'Help', 'fa-circle-question': 'Help', 'fa-ellipsis': 'More', 'fa-ellipsis-vertical': 'More', 'fa-bars': 'Menu',
    'fa-rotate-left': 'Undo', 'fa-arrow-rotate-left': 'Undo', 'fa-copy': 'Copy', 'fa-calculator': 'Calculator', 'fa-stopwatch': 'Timer', 'fa-clock': 'Timer', 'fa-image': 'Picture', 'fa-camera': 'Photo', 'fa-shuffle': 'Swap',
    'fa-star': 'Favourite', 'fa-heart': 'Favourite', 'fa-grip-vertical': 'Drag to reorder', 'fa-grip-lines': 'Drag to reorder', 'fa-expand': 'Full screen', 'fa-compress': 'Exit full screen', 'fa-eye': 'Show', 'fa-eye-slash': 'Hide' };
  function hasName(el) {
    if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return true;
    var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return t.length > 0 && /[A-Za-z0-9]/.test(t);
  }
  function nameFor(el) {
    var t = el.getAttribute('title'); if (t) return t;
    var i = el.querySelector('i[class*="fa-"], svg[data-icon]'), cls = i ? String(i.getAttribute('class') || '') + ' fa-' + (i.getAttribute('data-icon') || '') : '';
    var m = cls.match(/fa-[a-z0-9-]+/g) || [], k;
    for (k = 0; k < m.length; k++) if (ICON[m[k]]) return ICON[m[k]];
    return '';
  }
  function label(scope) {
    var n = 0;
    (scope || document).querySelectorAll('button, [role="button"], a[href]').forEach(function (el) {
      if (hasName(el)) return; var nm = nameFor(el); if (nm) { el.setAttribute('aria-label', nm); n++; }
    });
    (scope || document).querySelectorAll('input:not([type="hidden"]), select, textarea').forEach(function (el) {
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (el.id && document.querySelector('label[for="' + el.id + '"]')) || el.closest('label')) return;
      var nm = el.getAttribute('placeholder') || el.getAttribute('title') || el.getAttribute('name') || ''; if (nm) { el.setAttribute('aria-label', nm); n++; }
    });
    (scope || document).querySelectorAll('i[class*="fa-"]:not([aria-hidden])').forEach(function (i) { i.setAttribute('aria-hidden', 'true'); });
    return n;
  }
  function audit(scope) {                                                         // what a screen reader would still find nameless
    var out = [];
    (scope || document).querySelectorAll('button, [role="button"]').forEach(function (el) {
      if (el.offsetParent === null || hasName(el)) return;
      out.push((el.id ? '#' + el.id : el.className ? '.' + String(el.className).split(' ')[0] : el.tagName) + ' ' + (el.innerHTML || '').slice(0, 60));
    });
    return out;
  }
  var lt = 0, busy = false;
  function soon() { if (busy) return; clearTimeout(lt); lt = setTimeout(function () { busy = true; try { label(); } catch (e) { SIC.err(e, 'a11y labels'); } busy = false; }, 250); }

  SIC.ready(function () {
    apply(); label();
    if (typeof MutationObserver !== 'undefined') new MutationObserver(function () { soon(); }).observe(document.body, { childList: true, subtree: true });
  });
  ['textSize', 'cbSafe', 'reduceMotion'].forEach(function (k) { SIC.on('cfg:' + k, apply); });
  SIC.settings.group({ id: 'a11y23', page: 'look', title: 'Accessibility', icon: 'fa-universal-access', rows: [
    { key: 'textSize', type: 'select', label: 'Text size', def: 'normal', options: [['normal', 'Normal'], ['large', 'Large (115%)'], ['larger', 'Larger (130%)']], help: 'Every word in SIC gets bigger. In the app it works like your phone\'s own font size, just for SIC.' },
    { key: 'cbSafe', type: 'toggle', label: 'Colour-blind safe colours', def: false, help: 'Red and green (records, up and down, done and delete) become orange and blue, which are easy to tell apart with any kind of colour blindness.' },
    { key: 'reduceMotion', type: 'toggle', label: 'Reduce motion', def: false, help: 'No sliding, bouncing or flying: windows just appear, Sics stops wandering, and the effects hold still. SIC also follows Android\'s "Remove animations".' }
  ] });
  SIC.a11y = { apply: apply, label: label, audit: audit };
})();
