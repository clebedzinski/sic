/* ============================================================================================
   SIC user manual (v0.14.0): Settings > About & help > User manual opens the web edition of the manual (manual/index.html, bundled with the app, so it works with no connection)
   in a full-screen window of its own. Android's Back button and the X close it; the manual's own "Back to SIC" link asks this window to close (postMessage from the frame).
   In the web edition the same row is there and the manual sits next to the app. SIC.manual: open() close() isOpen() url()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$;
  var ID = 'sicManual', URL = 'manual/index.html', root = null, frame = null;
  function build() {
    if (root) return;
    var r = document.createElement('div');
    r.id = ID; r.className = 'hidden'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', 'SIC user manual');
    r.innerHTML = '<div class="sic-mn-bar"><i class="fa-solid fa-book-open"></i><b>User manual</b><span class="sic-mn-sp"></span><button type="button" class="sic-mn-x" data-mn="close" aria-label="Close the manual"><i class="fa-solid fa-xmark"></i></button></div><iframe class="sic-mn-fr" title="SIC user manual"></iframe>';
    document.body.appendChild(r);
    root = r; frame = r.querySelector('iframe');
    r.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-mn]') : null; if (b && b.getAttribute('data-mn') === 'close') close(); });
    document.addEventListener('keydown', function (e) { if (isOpen() && e.key === 'Escape') { e.preventDefault(); close(); } });
    window.addEventListener('message', function (e) { if (e && e.data === 'sic-manual-close' && isOpen()) close(); });
    if (SIC.back) SIC.back.add(ID, function () { close(); });
  }
  function isOpen() { return !!root && !root.classList.contains('hidden'); }
  function open() {
    build();
    if (!frame.getAttribute('src')) frame.setAttribute('src', URL);                 // loaded the first time it is opened
    root.classList.remove('hidden'); SIC.emit('manual:open');
    return true;
  }
  function close() { if (!isOpen()) return false; root.classList.add('hidden'); SIC.emit('manual:close'); return true; }
  SIC.settings.action('manual', function () {
    var m = $('settingsModal');
    if (m && !m.classList.contains('hidden') && typeof toggleSettingsModal === 'function') toggleSettingsModal();
    setTimeout(open, 250);
  });
  SIC.manual = { open: open, close: close, isOpen: isOpen, url: function () { return URL; } };
})();
