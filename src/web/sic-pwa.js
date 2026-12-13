/* ============================================================================================
   SIC web edition: the bits that only exist when SIC runs as a web page (an installable app that works offline).
     - registers the offline service worker (sw.js) so the browser menu offers Install app / Add to Home screen and SIC opens with no connection
     - Settings > About & help gets "Install SIC on this device" and "Manual as a PDF" rows, and a note about where the data lives
     - takes out the parts that only make sense in the Android app (the floating panel, Health Connect)
     - asks the browser not to throw the saved data away when it is short of space (navigator.storage.persist)
   SIC.edition is 'web' here. window.SIC_WEB is set by index.html before anything else loads.
   ============================================================================================ */
(function () {
  'use strict';
  if (!window.SIC || !SIC.settings) return;
  SIC.edition = 'web';
  var deferred = null, installed = false;
  function standalone() { try { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { return false; } }
  function ios() { var u = navigator.userAgent || ''; return /iPad|iPhone|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1); }

  // ---- the Android-only parts are not offered here
  (function trim() {
    var gs = SIC.settings.list(), i;
    for (i = gs.length - 1; i >= 0; i--) { if (gs[i].id === 'float' || gs[i].id === 'adjustpanel' || gs[i].id === 'savedir') gs.splice(i, 1); }
    gs.forEach(function (g) { g.rows = g.rows.filter(function (r) { return r.key !== 'miniWeather'; }); });      // panel-only rows
    gs.forEach(function (g) { if (g.id === 'connect') g.rows = g.rows.filter(function (r) { return r.id !== 'connHc'; }); });
  })();

  // ---- the browser says SIC can be installed
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function () { installed = true; deferred = null; try { SIC.toast('SIC is installed'); } catch (e) {} });

  function install() {
    if (standalone() || installed) { SIC.toast('SIC is already installed on this device'); return; }
    if (deferred) {
      var d = deferred; deferred = null;
      try { d.prompt(); if (d.userChoice && d.userChoice.then) d.userChoice.then(function (c) { if (c && c.outcome === 'accepted') installed = true; }); } catch (e) {}
      return;
    }
    if (ios()) { SIC.toast('Tap the Share button, then Add to Home Screen'); return; }
    SIC.toast('Open your browser menu and choose Install app (or Add to Home screen)');
  }
  function pdf() {
    var a = document.createElement('a'); a.href = 'SIC-User-Manual.pdf'; a.download = 'SIC-User-Manual.pdf'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 500);
  }
  SIC.settings.group({ id: 'webapp', page: 'about', title: 'Web edition', icon: 'fa-globe', rows: [
    { type: 'info', label: 'Where your data lives', help: 'Saved in this browser on this device, and nowhere else. Clearing the browser’s site data erases it, so export a backup now and then (Settings > Saving & data).' },
    { id: 'webinstall', type: 'button', label: 'Install SIC on this device', help: 'Adds SIC to your home screen or app list so it opens like an app and works with no connection.', btn: 'Install' },
    { id: 'webupd', type: 'button', label: 'Check for updates', help: 'Looks for a newer version of SIC. If there is one it downloads, then you tap Reload now. Your workouts are not touched.', btn: 'Check' },
    { id: 'webpdf', type: 'button', label: 'User manual as a PDF', help: 'The same manual, as one file to keep or print.', btn: 'Download' }
  ] });
  SIC.settings.action('webinstall', install);
  SIC.settings.action('webpdf', pdf);
  function checkUpdate() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) { SIC.toast('Updates are checked when SIC is opened from its web address.'); return; }
    if (navigator.onLine === false) { SIC.toast('No internet connection right now. Try again with a signal.'); return; }
    SIC.toast('Checking for a new version…');
    navigator.serviceWorker.getRegistration().then(function (r) {
      if (!r) { SIC.toast('Nothing to check yet. Close SIC and open it again, then try once more.'); return; }
      var found = false, to;
      function onChange() { found = true; clearTimeout(to); }
      navigator.serviceWorker.addEventListener('controllerchange', onChange);
      return r.update().then(function () {
        var w = r.installing || r.waiting;
        if (!w && !found) { navigator.serviceWorker.removeEventListener('controllerchange', onChange); SIC.toast('You have the latest version (' + SIC.version + ').'); return; }
        SIC.toast('A new version is downloading…');                       // the existing "SIC has been updated" message (with Reload now) follows when it is ready
        to = setTimeout(function () { navigator.serviceWorker.removeEventListener('controllerchange', onChange); if (!found) SIC.toast('Still downloading. Check again in a minute.'); }, 60000);
      });
    }).catch(function () { SIC.toast('Could not check right now. Try again later.'); });
  }
  SIC.settings.action('webupd', checkUpdate);
  SIC.web = { install: install, ios: ios, checkUpdate: checkUpdate, canPrompt: function () { return !!deferred; }, standalone: standalone, pdf: pdf };

  // ---- offline
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('sw.js').then(function (r) { SIC.web.sw = r; }, function () {}); } catch (e) {}
    });
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    var hadWorker = !!navigator.serviceWorker.controller;          // a new version took over while SIC was open: say so once
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadWorker) { try { SIC.saveNow && SIC.saveNow(); SIC.toast('SIC has been updated.', 'Reload now', function () { location.reload(); }); } catch (e) {} } hadWorker = true; });
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
})();
