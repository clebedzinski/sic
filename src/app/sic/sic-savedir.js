/* ============================================================================================
   SIC.savedir (v0.15.0): where "Save file" puts things (Android app).
   Settings > Saving & data > Where files are saved. Pick a folder once (the phone's own folder picker) and every backup, export and printable file goes straight in there with no
   "choose where to save" window each time. If the folder is gone, or Android says no, SIC falls back to asking, so a save is never lost. "Ask me each time" turns it off.
   Needs the Android app (the folder picker is the phone's). A browser decides by itself where downloads go, so the web edition does not show this.
   Keys: saveDir (the folder's address), saveDirName (what to call it).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var N = SIC.native, polling = 0;
  function avail() { return !!(N && N.available()); }
  function uri() { return SIC.cfg.get('saveDir') || ''; }
  function nameOf(u) {                                   // content://.../tree/primary%3ADocuments%2FSIC -> Documents/SIC
    try { var t = decodeURIComponent(String(u).split('/tree/')[1] || ''); t = t.replace(/^[^:]*:/, ''); return t || 'Internal storage'; } catch (e) { return 'Chosen folder'; }
  }
  function active() { return avail() && !!uri(); }
  function wait(cmd, done, tries, every) {               // ask the phone every so often until it has an answer
    var n = 0;
    (function tick() {
      var r = N.call(cmd);
      if (r) { done(r); return; }
      if (++n >= tries) { done('timeout'); return; }
      setTimeout(tick, every);
    })();
  }
  function save(name, mime, text) {
    if (N.call('savedir', uri() + '\n' + name + '\n' + mime + '\n' + text) !== 'ok') return false;
    wait('saveres', function (r) {
      if (r === 'ok') SIC.toast('Saved ' + name + ' to ' + (SIC.cfg.get('saveDirName') || 'your folder'));
      else {                                              // the folder is gone or Android refused: ask the usual way so nothing is lost
        SIC.toast('That folder did not work, so choose where to save ' + name);
        N.call('save', name + '\n' + mime + '\n' + text);
      }
    }, 80, 250);
    return true;
  }
  function pick(done) {
    if (!avail()) { SIC.toast('Choosing a folder needs the Android app'); return; }
    N.call('dirpick');
    wait('dirget', function (r) {
      if (r === 'cancel' || r === 'timeout') { if (done) done(false); return; }
      SIC.cfg.set('saveDir', r); SIC.cfg.set('saveDirName', nameOf(r));
      SIC.toast('Files will be saved to ' + nameOf(r)); if (done) done(true);
    }, 600, 500);
  }
  function clear() { SIC.cfg.set('saveDir', ''); SIC.cfg.set('saveDirName', ''); SIC.toast('SIC will ask where to save each time'); }

  function html() {
    var d = SIC.cfg.get('saveDirName');
    return '<div class="text-xs font-bold">Where files are saved</div><div class="text-[10px] muted mt-0.5" data-sd-now>' +
      (!avail() ? 'Your browser decides where downloads go. This choice is in the Android app.' : (uri() ? 'Into <b>' + SIC.h(d || nameOf(uri())) + '</b>. No window asks each time.' : 'SIC asks you every time (the phone’s "save as" window).')) +
      '</div>' + (avail() ? '<div class="flex gap-2 mt-2"><button type="button" data-sd="pick" class="themed-input border rounded-lg px-3 py-1.5 text-[11px] font-black themed-accent-text">Choose folder</button>' +
      '<button type="button" data-sd="clear" class="themed-input border rounded-lg px-3 py-1.5 text-[11px] font-black">Ask me each time</button></div>' : '');
  }
  function bind(el) {
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('button[data-sd]'); if (!b) return;
      var refresh = function () { var n = el.querySelector('[data-sd-now]'); if (n) { var t = document.createElement('div'); t.innerHTML = html(); var m = t.querySelector('[data-sd-now]'); if (m) n.innerHTML = m.innerHTML; } };
      if (b.getAttribute('data-sd') === 'pick') pick(refresh); else { clear(); refresh(); }
    });
  }
  SIC.settings.group({ id: 'savedir', page: 'data', title: 'Where files are saved', icon: 'fa-folder-open', rows: [
    { type: 'html', id: 'sdhtml', label: 'Where files are saved', help: 'folder save location backup export', html: html, bind: bind }
  ] });
  SIC.savedir = { avail: avail, active: active, uri: uri, name: function () { return SIC.cfg.get('saveDirName') || nameOf(uri()); }, nameOf: nameOf, save: save, pick: pick, clear: clear };
})();
