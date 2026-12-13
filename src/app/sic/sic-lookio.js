/* ============================================================================================
   SIC look I/O (v0.15.1): export every visual setting to a file (or copy it as text), bring it back in on this phone or another one, and
   let a saved look be the starting look for people opening the app for the first time.
   Settings > Look & feel > Share my look. The packing and unpacking live in sic-first.js (it has to run before the app starts).
     - Export / Copy: skin, colour themes and fonts, weather and layers, Skin Studio skins, Adjust looks, window motion and flashing, pop-ups, cards, the top-bar tab. Nothing else:
       no workouts, no history, no routines, no profile.
     - Import: choose the file, or paste the text. It replaces the look (anything the file leaves out goes back to the standard) and the app reloads to show it.
     - First-time defaults: a look baked into the app (sic-defaults.js, made by tools/set_defaults.py) applies the first time the app is ever opened on a phone. On the web edition, a
       file called sic-defaults.json placed beside index.html does the same (no rebuild needed), also only for first-time visitors.
   SIC.lookio: collect() text() exportFile() copy() openImport() applyText(text) loadDefaultsFile()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, IO = window.__SIC_LOOKIO__; if (!SIC || !IO) return;
  var $ = SIC.$, h = SIC.h;

  function pack() { var o = IO.collect(); o.app = SIC.version; return o; }
  function text() { return JSON.stringify(pack(), null, 1); }
  function count(o) { return Object.keys(o.cfg || {}).length + Object.keys(o.ls || {}).length; }
  function exportFile() { var t = text(); SIC.saveFile('sic-look-' + SIC.today() + '.json', 'application/json', t); return t; }
  function copy() { var ok = SIC.copy(text()); SIC.toast(ok ? 'Visual settings copied. Paste them anywhere to keep or share them.' : 'Could not copy - use Save file'); return ok; }
  function applyText(t) {
    var o; try { o = JSON.parse(String(t || '').trim()); } catch (e) { return 'That is not a SIC look file (it could not be read).'; }
    var bad = IO.apply(o); if (bad) return bad;
    IO.markDone();
    SIC.toast('Look applied. Reloading...'); setTimeout(function () { try { location.reload(); } catch (e) {} }, 700);
    return '';
  }
  function openImport() {
    var old = $('sicLookImp'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'sicLookImp'; m.className = 'fixed inset-0 flex items-end sm:items-center justify-center p-3'; m.style.cssText = 'z-index:100003;background:rgba(0,0,0,.6)';
    m.innerHTML = '<div class="themed-card border rounded-2xl p-4 w-full max-w-md space-y-3 shadow-2xl" role="dialog" aria-label="Import visual settings">' +
      '<div class="text-sm font-black uppercase tracking-wider">Import visual settings</div>' +
      '<p class="text-[11px] muted">Choose a look file, or paste its text. It replaces your skin, themes, weather, Skin Studio skins and Adjust looks. Your workouts and data are not touched. The app reloads to show it.</p>' +
      '<label class="sic-filebtn"><input type="file" id="sicLookFile" accept=".json,application/json,text/plain,*/*"><i class="fa-solid fa-folder-open"></i> Choose file…</label>' +
      '<textarea id="sicLookTa" rows="5" data-nokbd spellcheck="false" autocapitalize="off" autocomplete="off" class="themed-input border rounded-lg w-full p-2 text-[11px] font-mono outline-none" placeholder="...or paste the text here"></textarea>' +
      '<div id="sicLookMsg" class="text-[11px] font-bold text-red-400 hidden"></div>' +
      '<div class="flex gap-2 justify-end"><button type="button" id="sicLookNo" class="themed-input border rounded-lg px-3 py-1.5 text-xs font-bold">Cancel</button><button type="button" id="sicLookGo" class="themed-accent-bg rounded-lg px-3 py-1.5 text-xs font-black">Apply</button></div></div>';
    document.body.appendChild(m);
    function msg(t) { var e = $('sicLookMsg'); e.textContent = t; e.classList.toggle('hidden', !t); }
    function close() { try { m.remove(); } catch (e) {} }
    $('sicLookNo').onclick = close; m.addEventListener('click', function (e) { if (e.target === m) close(); });
    $('sicLookFile').onchange = function () { var f = this.files && this.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { $('sicLookTa').value = String(rd.result || ''); msg(''); }; rd.onerror = function () { msg('Could not read that file.'); }; rd.readAsText(f); };
    $('sicLookGo').onclick = function () { var t = $('sicLookTa').value; if (!t.trim()) { msg('Choose a file or paste the text first.'); return; } var bad = applyText(t); if (bad) msg(bad); else close(); };
  }

  SIC.settings.group({ id: 'lookio', page: 'look', title: 'Share my look', icon: 'fa-file-export', rows: [
    { type: 'info', id: 'lookioHead', label: 'Save or share your look', help: 'Packs every visual setting into one small file: skin, colour themes and fonts, weather and layers, Skin Studio skins, Adjust looks, window motion, pop-ups and the top-bar tab. No workouts or data go in it.' },
    { type: 'button', id: 'lookioX', label: 'Export visual settings', help: 'Saves a look file you can keep, send to someone, or set up on another phone.', btn: 'Save file' },
    { type: 'button', id: 'lookioC', label: 'Copy visual settings', help: 'The same thing as text on the clipboard, handy for pasting into a message.', btn: 'Copy' },
    { type: 'button', id: 'lookioI', label: 'Import visual settings', help: 'Bring a look back in from a file or pasted text. It replaces your current look.', btn: 'Import' },
    { type: 'info', id: 'lookioD', label: 'Starting look for new people', help: 'A look file can also be built into the app, or (web edition) placed beside the app as sic-defaults.json, so that people opening it for the very first time start out with that look. It never changes anyone who already uses the app.' }
  ] });
  SIC.settings.action('lookioX', exportFile); SIC.settings.action('lookioC', copy); SIC.settings.action('lookioI', openImport);

  // web edition: a sic-defaults.json beside the page is the starting look for first-time visitors (the baked-in one, if any, was already applied before the app started)
  function loadDefaultsFile() {
    if (!window.__SIC_FIRST__ || !/^https?:$/.test(location.protocol) || !window.fetch) return Promise.resolve(false);
    window.__SIC_FIRST__ = false;
    return fetch('sic-defaults.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      if (!t) return false; var o; try { o = JSON.parse(t); } catch (e) { return false; }
      if (!o || o.sicLook !== 1 || !count(o)) return false;
      if (IO.apply(o)) return false;
      IO.markDone(); setTimeout(function () { try { location.reload(); } catch (e) {} }, 50); return true;
    }).catch(function () { return false; });
  }
  setTimeout(loadDefaultsFile, 300);
  SIC.lookio = { collect: pack, text: text, exportFile: exportFile, copy: copy, openImport: openImport, applyText: applyText, loadDefaultsFile: loadDefaultsFile, check: IO.check };
})();
