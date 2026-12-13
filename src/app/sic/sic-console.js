/* ============================================================================================
   SIC console (v0.5.0): a small command line for the app.
     open it: Settings > About & help > Console, the ` key on a keyboard, or tap the round "S" five times
     type /help for the list.  Commands take their argument after "=" or a space:  /skin=ironamp   /fx rain
   Other modules add commands with SIC.console.register(name, { usage, help, arg, hidden, run(arg, say) }).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  var CMDS = {}, ORDER = [], hist = [], hi = 0, root = null, logEl = null, inEl = null, chipsEl = null, greeted = false;

  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function visible(c) { return typeof c.hidden === 'function' ? !c.hidden() : !c.hidden; }
  function register(name, o) { name = String(name).toLowerCase(); if (!CMDS[name]) ORDER.push(name); o.name = name; CMDS[name] = o; }
  function pick(list, q, idOf, nameOf) {                       // exact id/name first, then "contains"
    var k = norm(q), i;
    for (i = 0; i < list.length; i++) if (norm(idOf(list[i])) === k || norm(nameOf(list[i])) === k) return list[i];
    for (i = 0; i < list.length; i++) if (k && (norm(nameOf(list[i])).indexOf(k) >= 0 || norm(idOf(list[i])).indexOf(k) >= 0)) return list[i];
    return null;
  }

  // ------------------------------------------------------------------ the window
  function say(text, cls) {
    if (!logEl) return;
    var d = document.createElement('div'); d.className = 'sic-con-line ' + (cls || ''); d.textContent = text;
    logEl.appendChild(d); logEl.scrollTop = logEl.scrollHeight;
  }
  function chips() {
    if (!chipsEl) return;
    chipsEl.innerHTML = ORDER.filter(function (n) { return visible(CMDS[n]); }).map(function (n) { return '<button type="button" data-c="' + h(n) + '">/' + h(n) + '</button>'; }).join('');
    chipsEl.querySelectorAll('[data-c]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = CMDS[b.getAttribute('data-c')];
        if (c.arg) { inEl.value = '/' + c.name + ' '; inEl.focus(); } else run('/' + c.name);
      });
    });
  }
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'sicConsole'; root.className = 'sic-con hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'SIC console');
    root.innerHTML = '<div class="sic-con-sheet"><div class="sic-con-bar"><span><i class="fa-solid fa-terminal"></i> SIC console</span><button type="button" data-x aria-label="Close console"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<div class="sic-con-log" role="log" aria-live="polite"></div><div class="sic-con-chips"></div>' +
      '<form class="sic-con-form" autocomplete="off"><span class="sic-con-pr">›</span><input type="text" id="sicConIn" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="/help" aria-label="Command"><button type="submit">Run</button></form></div>';
    document.body.appendChild(root);
    logEl = root.querySelector('.sic-con-log'); inEl = root.querySelector('input'); inEl.setAttribute('data-kbkeep', ''); chipsEl = root.querySelector('.sic-con-chips');
    root.querySelector('[data-x]').addEventListener('click', close);
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
    root.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = inEl.value; inEl.value = ''; run(v); inEl.focus(); });
    inEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); inEl.value = hist[hi] || ''; }
      else if (e.key === 'ArrowDown' && hist.length) { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inEl.value = hist[hi] || ''; }
      else if (e.key === 'Tab') { e.preventDefault(); complete(); }
    });
    if (SIC.back) SIC.back.add('sicConsole', close);
  }
  function complete() {
    var m = inEl.value.match(/^\/?([\w.]*)$/); if (!m) return;
    var hits = ORDER.filter(function (n) { return visible(CMDS[n]) && n.indexOf(m[1].toLowerCase()) === 0; });
    if (hits.length === 1) inEl.value = '/' + hits[0] + (CMDS[hits[0]].arg ? ' ' : '');
    else if (hits.length > 1) say(hits.map(function (n) { return '/' + n; }).join('  '), 'dim');
  }
  function open() {
    build(); chips();
    if (!greeted) { greeted = true; say('SIC console. Type /help for the commands.', 'dim'); }
    root.classList.remove('hidden');
    setTimeout(function () { try { inEl.focus(); } catch (e) {} }, 60);
    SIC.emit('console:open');
  }
  function close() { if (!root) return; root.classList.add('hidden'); try { inEl.blur(); } catch (e) {} SIC.emit('console:close'); }
  function isOpen() { return !!root && !root.classList.contains('hidden'); }

  // ------------------------------------------------------------------ running a line
  function run(line) {
    line = String(line == null ? '' : line).trim();
    if (!line) return;
    build();
    say('› ' + line, 'me');
    hist.push(line); if (hist.length > 40) hist.shift(); hi = hist.length;
    var m = line.match(/^\/?([\w.]+)(?:[=\s]+([\s\S]*))?$/);
    if (!m) { say('That is not a command. Type /help.', 'err'); return; }
    var c = CMDS[m[1].toLowerCase()], arg = (m[2] || '').trim();
    if (!c) { say('Unknown command "' + m[1] + '". Type /help.', 'err'); return; }
    try {
      var r = c.run(arg, say);
      if (r) say(r, 'ok');
      if (c.closes) setTimeout(close, 150);
    } catch (e) { SIC.err(e, 'console /' + c.name); say('That command failed: ' + (e && e.message ? e.message : e), 'err'); }
    chips();
  }

  // ------------------------------------------------------------------ commands
  function lifter2() { return appState.partnerNames && appState.partnerNames.robin; }
  function anySetDone() {
    var routine = appState.routines[appState.activeRoutineId], ex = (routine && routine.days[appState.activeDay]) || [], ps = appState.duoMode ? ['batman', 'robin'] : ['batman'];
    return ex.some(function (e, i) { var d = appState.currentSession[sessionKeyFor(i)]; return d && d.sets && d.sets.some(function (s) { return ps.some(function (p) { return isSetDone(s, p); }); }); });
  }

  register('help', { usage: '/help', help: 'This list', run: function (a, say2) {
    ORDER.filter(function (n) { return visible(CMDS[n]); }).forEach(function (n) { say2(CMDS[n].usage + '  -  ' + CMDS[n].help, 'dim'); });
  } });
  register('skin', { usage: '/skin=<name>', help: 'Switch the skin (no name: list them)', arg: true, run: function (a, say2) {
    var list = SIC.skins.list(), cur = SIC.skins.current().skin;
    if (!a) return 'Skins: ' + list.map(function (s) { return s.id + (s.id === cur ? ' (now)' : ''); }).join(', ');
    var f = pick(list, a, function (s) { return s.id; }, function (s) { return s.name; });
    if (!f) { say2('No skin called "' + a + '". Skins: ' + list.map(function (s) { return s.id; }).join(', '), 'err'); return; }
    SIC.skins.apply(f.id); return 'Skin: ' + f.name;
  } });
  register('variant', { usage: '/variant=<name>', help: 'Switch the colour theme inside the current skin', arg: true, run: function (a, say2) {
    var ids = SIC.skins.themesOf(SIC.skins.current().skin), list = ids.map(function (id) { return { id: id, name: appState.themes[id].name }; });
    if (!a) return 'Themes: ' + list.map(function (t) { return t.id + (t.id === appState.activeThemeId ? ' (now)' : ''); }).join(', ');
    var f = pick(list, a, function (t) { return t.id; }, function (t) { return t.name; });
    if (!f) { say2('No theme called "' + a + '" in this skin. Themes: ' + list.map(function (t) { return t.id; }).join(', '), 'err'); return; }
    selectTheme(f.id); return 'Theme: ' + f.name;
  } });
  register('fx', { usage: '/fx=<snow|rain|ripples|fire|smoke|lightning|fall|bloom|meteors|dizzy|noise|crt|off>', help: 'Atmosphere: just this one effect (off clears them all)', arg: true, run: function (a, say2) {
    var L = SIC.atmo ? SIC.atmo.list() : [], f = a && String(a).toLowerCase().replace(/[^a-z]/g, '') === 'off' ? 'off' : pick(L, a, function (o) { return o; }, function (o) { return o; });
    if (!a || !f) { say2((a ? 'No effect called "' + a + '". ' : '') + 'Effects: ' + L.join(', ') + ', off', a ? 'err' : ''); return; }
    if (f === 'off') { SIC.atmo.off(); return 'Atmosphere: all off'; }
    SIC.atmo.only(f); return 'Atmosphere: ' + f;
  } });
  register('soundson', { usage: '/soundson', help: 'Turn sounds on', run: function () { if (!soundEnabled) toggleSound(); return 'Sounds on.'; } });
  register('soundsoff', { usage: '/soundsoff', help: 'Mute everything', run: function () { if (soundEnabled) toggleSound(); return 'Sounds off.'; } });
  register('duo', { usage: '/duo', help: 'Switch Duo mode on or off', run: function () { toggleDuoMode(); return 'Duo mode ' + (appState.duoMode ? 'on' : 'off') + '.'; } });
  register('mini', { usage: '/mini', help: 'Floating panel over other apps', closes: true, run: function () {
    if (SIC.float.isOn()) return 'The floating panel is already on.';
    if (!SIC.native.available()) return 'The floating panel needs the Android app.';
    return SIC.float.start() ? 'Floating panel on.' : 'Android has to allow it first; follow the prompt.';
  } });
  register('full', { usage: '/full', help: 'Floating panel off, back to the full app', run: function () {
    if (!SIC.float.isOn()) return 'The floating panel is not on.';
    SIC.float.stop(); return 'Floating panel off.';
  } });
  register('endworkout', { usage: '/endworkout', help: 'Finish the workout now (logs the sets you ticked)', closes: true, run: function (a, say2) {
    if (!anySetDone()) { say2('Nothing to log yet: tick at least one set first.', 'err'); return; }
    completeWorkoutSession(); return 'Workout logged and ended. Rest timers and the metronome are stopped.';
  } });
  register('restart', { usage: '/restart', help: 'Throw today\'s unfinished sets away and start the workout again', run: function () {
    SIC.choose({ title: 'Restart this workout?', message: 'Every set you ticked or typed in today is cleared. Nothing is logged. Notes are kept.', options: [{ label: 'Restart workout', value: 'go', kind: 'danger' }] }, function (v) {
      if (v !== 'go') { say('Restart cancelled.', 'dim'); return; }
      var routine = appState.routines[appState.activeRoutineId], ex = (routine && routine.days[appState.activeDay]) || [];
      stopAllRestTimers(); if (metronomeRunning) stopMetronome();
      ex.forEach(function (e, i) { var key = sessionKeyFor(i), d = appState.currentSession[key], notes = (d && d.notes) || ''; delete appState.currentSession[key]; if (notes) appState.currentSession[key] = { notes: notes, sets: blankSetsFor(e) }; });
      if (SIC.flow) SIC.flow.clear();
      saveState(); renderExercises(); say('Workout restarted. Every set is blank again.', 'ok');
    });
    return 'Waiting for your confirmation…';
  } });
  register('clearmessages', { usage: '/clearmessages', help: 'Clear this console and any rest-over message', run: function () {
    logEl.innerHTML = '';
    try { if (restAlertLines.length || !$('restTimerAlertModal').classList.contains('hidden')) dismissRestAlert(); } catch (e) {}
    return 'Messages cleared.';
  } });
  register('newuser', { usage: '/newuser=<name>', help: 'Name Lifter 2 (the Duo partner)', arg: true, run: function (a, say2) {
    if (!a) { say2('Give a name: /newuser=Alex', 'err'); return; }
    appState.partnerNames.robin = a.slice(0, 20); saveState(); renderExercises(); updateRestUI();
    return 'Lifter 2 is now ' + appState.partnerNames.robin + '. (Only the name changes; nothing is created or deleted.)';
  } });
  register('deleteuser', { usage: '/deleteuser=<name>', help: 'Take that name off Lifter 2 (back to Robin)', arg: true, run: function (a, say2) {
    var cur = lifter2();
    if (!a || norm(a) !== norm(cur || 'Robin')) { say2('Lifter 2 is called ' + (cur || 'Robin') + '. Type /deleteuser=' + (cur || 'Robin') + ' to reset that name.', 'err'); return; }
    delete appState.partnerNames.robin; saveState(); renderExercises(); updateRestUI();
    return 'Lifter 2 is back to Robin. (Their logged workouts are untouched.)';
  } });
  // The one bug report. The /bugreport command and the Report a bug window both build it here. (Before 0.8.1 the window said "Bug sent. Thank you!" and sent nothing, because SIC has no server.)
  function bugText(what) {
    return 'SIC bug report\nVersion: ' + SIC.version + '\nTime: ' + new Date().toString() + '\nScreen: ' + innerWidth + 'x' + innerHeight + '\nDevice: ' + navigator.userAgent +
      '\nEdition: ' + (SIC.edition || (SIC.native && SIC.native.available() ? 'app' : 'browser')) + '\nSkin: ' + SIC.skins.current().skin + '\nWhat happened: ' + (what || '(nothing written)') + (SIC.bugTrail ? SIC.bugTrail() : '') + '\nRecent errors:\n' + (SIC.errors.slice(-8).join('\n') || 'none');
  }
  register('bugreport', { usage: '/bugreport=<what went wrong>', help: 'Copy a bug report (version, device, recent errors) to paste to whoever is helping', arg: true, run: function (a) {
    var t = bugText(a);
    SIC.copy(t);
    return 'Bug report copied (' + t.length + ' characters). Paste it into a message to whoever is helping you.';
  } });
  // ---- Send report (v0.14.1). Nothing is sent by itself: the button opens a review window that shows the whole report, and only "Send" sends it.
  // It goes to the developer's bug sheet (a Google Apps Script web address). Only what the review window shows is sent (app name, version, edition, your words, the report text).
  var BUG_URL = 'https://script.google.com/macros/s/AKfycbz2stTPUzcDvVgvj7kOo-roHTz9790mSWkhp-lao1nCye3WD8Q05bcuIO6KKy6fvlLT/exec';
  var BUG_WIN = 'sicBugSend', bugBusy = false, bugLast = 0, bugPending = null;
  var BUG_ERR = { busy: 'The bug box is busy right now. Try again in a minute, or copy the report instead.', size: 'The report is too big to send. Copy it instead.', full: 'The bug box is full. Copy the report instead.', format: 'The bug box could not read the report. Copy it instead.', server: 'The bug box had a problem. Try again later, or copy the report instead.' };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bugStatus(msg, bad) { var e = $(BUG_WIN) && $(BUG_WIN).querySelector('[data-st]'); if (e) { e.textContent = msg; e.className = 'text-xs font-bold mt-2 ' + (bad ? 'text-red-400' : 'themed-accent-text'); } }
  function bugCopy() {
    var ok = false; try { ok = !!SIC.copy(bugPending.report); } catch (e) { ok = false; }
    bugStatus(ok ? 'Copied. Paste it into a message to whoever is helping you.' : 'The clipboard could not be reached. Select the text above and copy it by hand.', !ok);
  }
  function bugSend() {
    var b, ctl, to, body;
    if (bugBusy || !bugPending) return;
    if (Date.now() - bugLast < 60000) { bugStatus('You sent one a moment ago. Please wait a minute before sending another.', true); return; }
    if (navigator.onLine === false) { bugStatus('No internet connection right now. Copy the report instead, or try again later.', true); return; }
    bugBusy = true; b = $(BUG_WIN).querySelector('[data-send]'); if (b) { b.disabled = true; b.textContent = 'Sending…'; }
    bugStatus('Sending…');
    body = JSON.stringify({ app: 'SIC', version: bugPending.version, edition: bugPending.edition, what: bugPending.what, report: bugPending.report });
    ctl = typeof AbortController === 'function' ? new AbortController() : null;
    to = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(BUG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, redirect: 'follow', credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        clearTimeout(to); bugBusy = false;
        if (j && j.ok === true) { bugLast = Date.now(); bugPending = null; bugStatus('Sent. Thank you!'); var bb = $(BUG_WIN).querySelector('[data-send]'); if (bb) { bb.textContent = 'Sent'; bb.disabled = true; } try { SIC.toast('Bug report sent. Thank you!'); } catch (e) {} return; }
        bugFail(BUG_ERR[j && j.error] || BUG_ERR.server);
      })
      .catch(function () { clearTimeout(to); bugBusy = false; bugFail('Could not confirm the send (no signal, a timeout, or no answer from the bug box), so it may not have arrived. Try again, or copy the report instead.'); });
  }
  function bugFail(msg) { var b = $(BUG_WIN) && $(BUG_WIN).querySelector('[data-send]'); if (b) { b.disabled = false; b.textContent = 'Try again'; } bugStatus(msg, true); }
  function bugReview(what) {
    var edition = SIC.edition || (SIC.native && SIC.native.available() ? 'app' : 'browser');
    bugPending = { version: SIC.version, edition: edition, what: what, report: bugText(what) };
    var html = '<p class="text-xs muted mb-2">This is everything that will be sent, word for word. It goes over the internet to the SIC developer’s private bug sheet. Your workouts, food, body data and backups are not part of it. Nothing is sent until you tap Send.</p>' +
      '<pre data-rep class="themed-input border rounded-lg p-2.5 text-[11px]" style="white-space:pre-wrap;word-break:break-word;max-height:38vh;overflow:auto;user-select:text"></pre>' +
      '<div class="text-[10px] muted mt-1" data-cnt></div>' +
      '<div class="text-xs font-bold mt-2" data-st aria-live="polite"></div>' +
      '<div class="flex gap-2 mt-3"><button type="button" data-send class="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white font-black text-xs rounded-lg">Send</button><button type="button" data-copy class="flex-1 py-2.5 themed-input border font-black text-xs rounded-lg">Copy instead</button><button type="button" data-cancel class="py-2.5 px-3 themed-input border font-black text-xs rounded-lg">Cancel</button></div>';
    var m = SIC.modal(BUG_WIN, 'Review your report', $(BUG_WIN) ? null : html, { z: 140, icon: 'fa-bug' });
    m.querySelector('[data-rep]').textContent = bugPending.report;
    m.querySelector('[data-cnt]').textContent = bugPending.report.length + ' characters. Version ' + bugPending.version + ', ' + bugPending.edition + '.';
    m.querySelector('[data-st]').textContent = ''; var sb = m.querySelector('[data-send]'); sb.disabled = false; sb.textContent = 'Send';
    if (!m._wired) { m._wired = true;
      m.querySelector('[data-send]').addEventListener('click', bugSend); m.querySelector('[data-copy]').addEventListener('click', bugCopy);
      m.querySelector('[data-cancel]').addEventListener('click', function () { SIC.closeModal(BUG_WIN); }); }
    SIC.openModal(BUG_WIN);
  }
  var _sbr = window.submitBugReport;
  if (typeof _sbr === 'function') window.submitBugReport = function () {
    var el = $('bugReportInput'), what = el ? String(el.value || '').trim().slice(0, 2000) : '';
    if (what.length < 4) { try { SIC.toast('Write a few words about what went wrong first.'); } catch (e) {} if (el && el.focus) { try { el.focus(); } catch (e2) {} } return ''; }
    try { closeBugReportModal(); } catch (e) {}
    bugReview(what);
    return what;
  };
  SIC.bugText = bugText; SIC.bugReview = bugReview;
  register('msg.user', { usage: '/msg.user=<name> <text>', help: 'Message another lifter', arg: true, run: function () { return 'Messaging needs an online service, which SIC does not have yet.'; } });
  register('exit', { usage: '/exit', help: 'Close SIC', run: function () {
    if (!SIC.native.available()) return 'There is no app to close here (this is a browser tab).';
    SIC.flush(); setTimeout(function () { SIC.native.call('exit', ''); }, 120); return 'Closing SIC…';
  } });

  // ------------------------------------------------------------------ ways in
  SIC.settings.group({ id: 'console', page: 'about', title: 'Console', icon: 'fa-terminal', rows: [
    { id: 'conopen', type: 'button', label: 'Console', help: 'Type commands such as /skin, /fx, /duo. /help lists them.', btn: 'Open' }
  ] });
  SIC.settings.action('conopen', function () { if (!$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); open(); });
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Backquote' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if (SIC.input && SIC.input.depth()) return;
    e.preventDefault(); if (isOpen()) close(); else open();
  });
  SIC.ready(function () {
    build();
    var logo = document.querySelector('header .rounded-full.themed-accent-bg'), n = 0, t0 = 0;       // five quick taps on the round S
    if (logo) logo.addEventListener('click', function () { var now = Date.now(); n = now - t0 < 2500 ? n + 1 : 1; t0 = now; if (n >= 5) { n = 0; open(); } });
  });

  SIC.console = { register: register, run: run, open: open, close: close, isOpen: isOpen, say: say, norm: norm, commands: function () { return ORDER.filter(function (n) { return visible(CMDS[n]); }); }, log: function () { return logEl ? logEl.innerText || logEl.textContent : ''; }, lines: function () { return logEl ? [].map.call(logEl.children, function (d) { return d.textContent; }) : []; } };
})();
