/* ============================================================================================
   SIC.notify (v0.15.0): notifications that arrive while SIC is closed or in the background (the Android app; the web edition does the same while it is open or in the background).
     - Rest over: if the phone is locked or SIC is in the background when your rest ends, a notification says so (the app's own beep and alert still do the job while it is open).
     - Sneak Peek (idea: Ryan, "ryno"): a morning notification that shows today's workout before you start: the day, the exercises, how many sets.
     - Countdown to Pump: a notification a set time before you usually train ("Pump in 30 minutes"), so you can eat, drink and get changed.
   Usual days and time come from your history (the weekdays you train most, and about when you start), or you set them. Nothing here is sent anywhere: the app tells Android what to show
   and when (an alarm per notification), and Android shows it. Alarms are set for the next 7 days every time SIC opens, closes to the background or something changes;
   if the phone restarts they are set again the next time SIC opens. Android 13 and later asks once before it allows notifications.
   Keys: notifRest, spOn, spTime, cpOn, cpLead, cpTime, nDays, notifAsked.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var N = SIC.native;
  var ID_REST = 4001, ID_SP = 4100, ID_CP = 4200, DAYS = 7;
  var TIMES = ['05:00', '06:00', '07:00', '08:00', '09:00', '10:00', '12:00', '15:00', '17:00', '18:00', '19:00', '20:00'];
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var restKey = '', sched = '', savedT = 0, restAt = 0;

  // Two ways to show things. In the Android app the phone does it (an alarm per notification, works with SIC closed). In the browser (web edition) the page itself does it with the
  // browser's notifications: a timer per notification and a notification from the page, which works while SIC is open or kept in the background, but NOT after the page is closed.
  var web = {}, webT = {};
  function nat() { return !!(N && N.available()); }
  function webCapable() { try { return !nat() && typeof Notification !== 'undefined'; } catch (e) { return false; } }
  function avail() { return nat() || webCapable(); }
  function webShow(id, title, text) {
    try {
      var o = { body: text, tag: 'sic-' + id, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' };
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.showNotification) r.showNotification(title, o); else new Notification(title, o); }, function () { try { new Notification(title, o); } catch (e) {} });
      } else new Notification(title, o);
    } catch (e) {}
  }
  function webCall(cmd, v) {
    v = String(v == null ? '' : v);
    if (cmd === 'notifstate') return Notification.permission === 'granted' ? '1' : '0';
    if (cmd === 'notifperm') { try { var r = Notification.requestPermission(); if (r && r.then) r.then(function () { try { SIC.emit('notify:perm'); } catch (e) {} }); } catch (e) {} return Notification.permission === 'granted' ? '1' : '0'; }
    if (cmd === 'notifcancel') { clearTimeout(webT[v]); delete webT[v]; return 'ok'; }
    var f = v.split('\t');
    if (cmd === 'notifset') {
      clearTimeout(webT[f[0]]); var ms = Math.min(2147000000, Math.max(1, +f[1]) * 1000), title = f[2], text = f[3];
      webT[f[0]] = setTimeout(function () { delete webT[f[0]]; if (Notification.permission === 'granted' && !(+f[0] === ID_REST && document.visibilityState === 'visible')) webShow(f[0], title, text); }, ms); return 'ok';
    }
    if (cmd === 'notifnow') { webShow(f[0], f[1], f[2]); return 'ok'; }
    return null;
  }
  function call(cmd, v) { if (nat()) return N.call(cmd, v); return webCapable() ? webCall(cmd, v) : null; }
  function allowed() { return call('notifstate') === '1'; }
  function ask() { return call('notifperm'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[\t\r]/g, ' ').slice(0, 400); }
  function tx(s) { return String(s == null ? '' : s).replace(/\t/g, ' ').replace(/\r/g, '').slice(0, 600); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(v) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); return m ? [+m[1], +m[2]] : null; }
  function fmtT(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; var h = Math.floor(min / 60), ap = h >= 12 ? 'pm' : 'am'; return ((h + 11) % 12 + 1) + ':' + pad(min % 60) + ' ' + ap; }
  function hist() { try { return (typeof appState !== 'undefined' && appState.history) || []; } catch (e) { return []; } }

  // ------------------------------------------------------------------ what the history says
  function infer(now) {
    now = now || Date.now();
    var cut = now - 84 * 86400000, rec = hist().filter(function (h) { return h && h.ts && h.ts >= cut && h.ts <= now + 86400000; });
    if (rec.length < 4) return null;
    var cnt = [0, 0, 0, 0, 0, 0, 0], mins = [];
    rec.forEach(function (h) { var d = new Date(h.ts); cnt[d.getDay()]++; mins.push(d.getHours() * 60 + d.getMinutes()); });
    var weeks = Math.max(2, Math.ceil((now - Math.min.apply(null, rec.map(function (h) { return h.ts; }))) / (7 * 86400000)));
    var need = Math.max(2, Math.round(weeks * 0.35)), days = [];
    cnt.forEach(function (c, i) { if (c >= need) days.push(i); });
    if (!days.length) { var best = Math.max.apply(null, cnt); cnt.forEach(function (c, i) { if (c === best && c > 0) days.push(i); }); }
    mins.sort(function (a, b) { return a - b; });
    var med = mins[Math.floor(mins.length / 2)], start = Math.max(300, Math.min(1320, med - 60));   // the history keeps when a workout was finished: assume it took about an hour
    return { days: days, startMin: start, n: rec.length };
  }
  function cfg() {
    var o = { nDays: SIC.cfg.get('nDays') || 'auto', cpTime: SIC.cfg.get('cpTime') || 'auto', cpLead: parseInt(SIC.cfg.get('cpLead'), 10) || 30, spTime: SIC.cfg.get('spTime') || '07:00' };
    var inf = infer();
    o.days = o.nDays === 'every' ? [0, 1, 2, 3, 4, 5, 6] : (o.nDays === 'weekdays' || !inf ? [1, 2, 3, 4, 5] : inf.days);
    var t = hm(o.cpTime); o.startMin = t ? t[0] * 60 + t[1] : (inf ? inf.startMin : 17 * 60);
    o.inferred = inf; return o;
  }
  // which routine day falls on a date (the app's own rule: Monday to Friday are the first five days, anything else the first)
  function planFor(date) {
    try {
      var r = appState.routines[appState.activeRoutineId]; if (!r || !r.days) return null;
      var keys = Object.keys(r.days), wd = date.getDay(), key = keys[(wd >= 1 && wd <= 5) ? wd - 1 : 0] || keys[0];
      var ex = (r.days[key] || []).filter(Boolean);
      var label = typeof cleanDayLabel === 'function' ? cleanDayLabel(key) : key;
      var sets = ex.reduce(function (a, e) { return a + ((e.sets && e.sets.length) || (parseInt(e.sets, 10)) || 3); }, 0);
      return { key: key, label: label, names: ex.map(function (e) { return e.name || e.exercise || ''; }).filter(Boolean), sets: sets, routine: r.name };
    } catch (e) { return null; }
  }
  function doneOn(date) { var s = date.toLocaleDateString(); return hist().some(function (h) { return h && h.date === s; }); }

  // ------------------------------------------------------------------ the texts (also used by the Test buttons)
  function sneakText(date) {
    var p = planFor(date); if (!p || !p.names.length) return null;
    var list = p.names.slice(0, 6).map(function (n) { return '• ' + n; }).join('\n') + (p.names.length > 6 ? '\n+ ' + (p.names.length - 6) + ' more' : '');
    return { title: 'Sneak Peek: ' + p.label, text: p.names.length + ' exercises, about ' + p.sets + ' sets' + (p.routine ? ' (' + p.routine + ')' : '') + '\n' + list };
  }
  function countText(date, lead) {
    var p = planFor(date); if (!p || !p.names.length) return null;
    return { title: 'Pump in ' + lead + ' minutes', text: p.label + ' is up. First: ' + p.names[0] + '. Drink some water, get changed, warm up.' };
  }

  // ------------------------------------------------------------------ alarms
  function plan() {
    var c = cfg(), out = [], now = Date.now(), i, d, t;
    var sp = !!SIC.cfg.get('spOn'), cp = !!SIC.cfg.get('cpOn'), spm = hm(c.spTime) || [7, 0];
    for (i = 0; i < DAYS; i++) {
      d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i);
      if (c.days.indexOf(d.getDay()) < 0 || (i === 0 && doneOn(d))) continue;
      if (sp) { t = new Date(d.getTime()); t.setHours(spm[0], spm[1], 0, 0); if (t.getTime() > now + 20000) { var x = sneakText(d); if (x) out.push({ id: ID_SP + i, at: t.getTime(), title: x.title, text: x.text }); } }
      if (cp) { t = new Date(d.getTime()); t.setMinutes(c.startMin - c.cpLead); if (t.getTime() > now + 20000) { var y = countText(d, c.cpLead); if (y) out.push({ id: ID_CP + i, at: t.getTime(), title: y.title, text: y.text }); } }
    }
    return out;
  }
  function syncDays() {
    if (!avail()) return;
    var p = plan(), key = JSON.stringify(p.map(function (a) { return [a.id, a.at, a.title, a.text]; }));
    if (key === sched) return;
    sched = key;
    var i; for (i = 0; i < DAYS; i++) { call('notifcancel', String(ID_SP + i)); call('notifcancel', String(ID_CP + i)); }
    if (!p.length) return;
    if (!allowed()) return;
    var now = Date.now();
    p.forEach(function (a) { call('notifset', a.id + '\t' + Math.max(1, Math.round((a.at - now) / 1000)) + '\t' + tx(a.title) + '\t' + tx(a.text)); });
  }

  // ------------------------------------------------------------------ rest over while SIC is in the background
  function restEnds() {
    var best = 0, who = '';
    try {
      Object.keys(partnerRestTimers).forEach(function (k) { var t = partnerRestTimers[k]; if (t && t.endAt > Date.now() && (!best || t.endAt < best)) { best = t.endAt; who = k; } });
      if (best && appState.duoMode) who = (typeof partnerName === 'function' ? partnerName(who) : who);
      else who = '';
    } catch (e) {}
    return { at: best, who: who };
  }
  function syncRest() {
    if (!avail()) return;
    var on = SIC.cfg.get('notifRest') !== false, r = on ? restEnds() : { at: 0, who: '' }, key = r.at ? r.at + '|' + r.who : '';
    if (key === restKey) return;
    var had = !!restKey, was = restAt; restKey = key;
    if (!r.at) {
      // the rest ended by itself while SIC is out of sight (the page is still ticking in the background): the notification is the alert, so let it fire; every other way a rest ends cancels it
      if (had && !(document.visibilityState === 'hidden' && was && Date.now() >= was - 1500)) call('notifcancel', String(ID_REST));
      restAt = 0; return;
    }
    restAt = r.at;
    if (!allowed()) {
      if (!SIC.cfg.get('notifAsked')) { SIC.cfg.set('notifAsked', true); ask(); }                       // once, the first time a rest could use it
      return;
    }
    call('notifset', ID_REST + '\t' + Math.max(1, Math.round((r.at - Date.now()) / 1000) + 2) + '\t' + (r.who ? r.who + ': rest over' : 'Rest over') + '\t' + 'Time for your next set.');
  }

  // ------------------------------------------------------------------ settings
  function status() {
    if (!avail()) return 'This browser does not offer notifications, so SIC can only alert you while it is open on screen.';
    var c = cfg(), inf = c.inferred, ok = allowed();
    var s = ok ? 'Notifications are allowed.' : 'Notifications are not allowed yet: tap Allow below (your phone asks once).';
    if (!nat()) s += ' In the browser they arrive while SIC is open or in the background, but not after you close it (the Android app can do that).';
    if (inf) s += ' From your history: you usually train ' + inf.days.map(function (d) { return WD[d].slice(0, 3); }).join(', ') + ' and start around ' + fmtT(inf.startMin) + ' (a guess: SIC keeps when a workout was finished).';
    else s += ' Not enough history yet to learn your usual days and time (it needs about four workouts), so weekdays and 5:00 pm are used until you set them.';
    return s;
  }
  var rows = [];
  if (!avail()) {
    rows.push({ type: 'info', id: 'ntf0', label: 'Not available in this browser', help: status() });
  } else {
    rows.push({ type: 'info', id: 'ntfs', label: 'Status', help: status() });
    rows.push({ id: 'ntfallow', type: 'button', label: 'Allow notifications', help: 'Your phone asks before an app may show notifications (Android 13 and later, and every browser).', btn: 'Allow' });
    rows.push({ type: 'toggle', key: 'notifRest', def: true, label: 'Rest over, when SIC is in the background', help: 'A notification when your rest ends while the phone is locked or SIC is not on screen. The beep and alert inside the app stay as they are.', onChange: syncRest });
    rows.push({ type: 'toggle', key: 'spOn', def: false, label: 'Sneak Peek', help: 'A morning notification with today\'s workout: the day, its exercises and how many sets. Idea from Ryan (ryno).', onChange: syncDays });
    rows.push({ type: 'select', key: 'spTime', def: '07:00', label: 'Sneak Peek time', help: '', options: TIMES.map(function (t) { var h = hm(t); return [t, fmtT(h[0] * 60 + h[1])]; }), onChange: syncDays });
    rows.push({ type: 'toggle', key: 'cpOn', def: false, label: 'Countdown to Pump', help: 'A notification before you usually train, with the first exercise, so you can eat, drink and get changed.', onChange: syncDays });
    rows.push({ type: 'select', key: 'cpLead', def: 30, label: 'Countdown starts', help: '', options: [[10, '10 minutes before'], [15, '15 minutes before'], [30, '30 minutes before'], [45, '45 minutes before'], [60, '1 hour before'], [90, '90 minutes before']], onChange: function (v) { SIC.cfg.set('cpLead', parseInt(v, 10)); syncDays(); } });
    rows.push({ type: 'select', key: 'cpTime', def: 'auto', label: 'Usual workout time', help: 'Automatic works it out from your history.', options: [['auto', 'Automatic (from my history)']].concat(TIMES.concat(['21:00']).map(function (t) { var h = hm(t); return [t, fmtT(h[0] * 60 + h[1])]; })), onChange: syncDays });
    rows.push({ type: 'select', key: 'nDays', def: 'auto', label: 'Which days', help: '', options: [['auto', 'The days I usually train'], ['weekdays', 'Monday to Friday'], ['every', 'Every day']], onChange: syncDays });
    rows.push({ id: 'ntftest1', type: 'button', label: 'Show me a Sneak Peek now', help: 'A test notification with today\'s workout.', btn: 'Test' });
    rows.push({ id: 'ntftest2', type: 'button', label: 'Show me a Countdown now', help: 'A test notification.', btn: 'Test' });
  }
  SIC.settings.group({ id: 'notify', page: 'sound', title: 'Notifications', icon: 'fa-bell', rows: rows });
  SIC.settings.action('ntfallow', function () {
    var r = ask();
    SIC.toast(r === '1' ? 'Notifications are already allowed.' : 'Android will ask. Choose Allow.');
  });
  SIC.settings.action('ntftest1', function () {
    var x = sneakText(new Date()) || { title: 'Sneak Peek', text: 'Today\'s workout will be listed here once you have a routine with exercises.' };
    if (!allowed()) { ask(); SIC.toast('Allow notifications first.'); return; }
    call('notifnow', '4900\t' + tx(x.title) + '\t' + tx(x.text)); SIC.toast('Sent. Look at the top of your screen.');
  });
  SIC.settings.action('ntftest2', function () {
    var lead = parseInt(SIC.cfg.get('cpLead'), 10) || 30, x = countText(new Date(), lead) || { title: 'Pump in ' + lead + ' minutes', text: 'Drink some water, get changed, warm up.' };
    if (!allowed()) { ask(); SIC.toast('Allow notifications first.'); return; }
    call('notifnow', '4901\t' + tx(x.title) + '\t' + tx(x.text)); SIC.toast('Sent. Look at the top of your screen.');
  });

  // ------------------------------------------------------------------ keeping the alarms right
  function all() { try { syncRest(); syncDays(); } catch (e) { SIC.err && SIC.err(e, 'notifications'); } }
  ['startRestTimer', 'stopRestTimer'].forEach(function (name) {
    setTimeout(function () {
      var f = window[name]; if (typeof f !== 'function' || f.__sicNotify) return;
      window[name] = function () { var r = f.apply(this, arguments); try { syncRest(); } catch (e) {} return r; }; window[name].__sicNotify = 1;
    }, 0);
  });
  ['spOn', 'spTime', 'cpOn', 'cpLead', 'cpTime', 'nDays'].forEach(function (k) { SIC.on('cfg:' + k, function () { setTimeout(function () { try { syncDays(); } catch (e) {} }, 0); }); });
  SIC.on('cfg:notifRest', function () { setTimeout(function () { try { syncRest(); } catch (e) {} }, 0); });
  SIC.on('workout:finished', function () { setTimeout(function () { try { syncDays(); } catch (e) {} }, 100); });   // today is done: no Sneak Peek or Countdown for it
  SIC.on('saved', function () { clearTimeout(savedT); savedT = setTimeout(function () { try { syncDays(); } catch (e) {} }, 3000); });   // routines or history edited
  SIC.on('rest:adjust', function () { try { syncRest(); } catch (e) {} });
  SIC.on('flow:logged', function () { setTimeout(syncRest, 50); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') all(); });
  SIC.notify = { call: call, timers: function () { return Object.keys(webT); }, avail: avail, allowed: allowed, ask: ask, infer: infer, plan: plan, sneak: sneakText, count: countText, sync: all, syncRest: syncRest, syncDays: syncDays, status: status, cfg: cfg, planFor: planFor };
  SIC.ready && SIC.ready(function () { setTimeout(all, 1500); });
  if (avail()) setInterval(function () { syncRest(); }, 5000);
})();
