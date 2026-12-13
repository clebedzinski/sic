/* SIC 0.26.0: Health Connect (idea #97). Android app, Android 14 and newer.
   IN   steps, sleep, resting heart rate and weight, from whatever writes them to Health Connect on the phone (a watch, a scale, Samsung Health,
        Google Fit, Fitbit...). They land in the body log (Food > Body), one entry per day: st steps, sl sleep hours, hr resting pulse, kg weight.
        A number you typed yourself is never overwritten, and neither is one Health Connect wrote that you changed afterwards.
        Steps are Health Connect's own daily total, so a phone and a watch counting the same walk aren't added twice.
        Last night's sleep answers the Sleep question of "How ready are you?" when you haven't answered it yet.
   OUT  each finished workout goes to Health Connect as a strength-training session, from your first logged set to Finish.
   Only what you allow is read or written: Android asks, and Settings > Connections > Health Connect shows what's allowed. Reads happen while SIC
   is open (at start, when you come back to it after 20 minutes, and on Read now); nothing runs in the background.
   Native side: Health.java / HealthRead.java: sic:hcstatus, hcask, hcread (local midnights, comma separated, then now), hcwrite, hcopen;
   answers come back through SIC.hc._in(kind, data).
   cfg: hcOn (off until you switch it on), hcWeight, hcSleepReady, hcWrite.   localStorage 'sic_hc': { src, last, start, out, err, ready }
   SIC.hc = { state, granted, has, enable, ask, read, write, open, info, days, today, _in } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.cfg) return;
  var KEY = 'sic_hc', DAY = 864e5, READ_DAYS = 8, AGAIN = 20 * 60000;
  var NAMES = { steps: 'Steps', sleep: 'Sleep', rhr: 'Resting heart rate', weight: 'Weight', write: 'Workouts (write)' };
  SIC.cfg.def('hcOn', false); SIC.cfg.def('hcWeight', true); SIC.cfg.def('hcSleepReady', true); SIC.cfg.def('hcWrite', true);
  var st = { avail: null, granted: [], asked: false };

  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nat() { return !!(SIC.native && SIC.native.available && SIC.native.available()); }
  function on() { return SIC.cfg.get('hcOn') === true; }
  function load() { var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } if (!o || typeof o !== 'object') o = {}; if (!o.src || typeof o.src !== 'object') o.src = {}; return o; }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dkey(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return dkey(Date.now()); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  // ------------------------------------------------------------------ what the phone can do: 'web' (no app), 'old' (Android 13 or older), 'none' (no Health Connect), 'ok'
  function state(fresh) {
    if (!nat()) return 'web';
    if (st.avail && !fresh) return st.avail;
    var r = null; try { r = SIC.native.call('hcstatus', ''); } catch (e) { r = null; }
    if (r === 'old' || r === 'none') { st.avail = r; st.granted = []; }
    else if (typeof r === 'string' && r.indexOf('ok:') === 0) { st.avail = 'ok'; st.granted = r.slice(3) ? r.slice(3).split(',') : []; }
    else { st.avail = 'none'; st.granted = []; }
    return st.avail;
  }
  function granted() { return st.granted.slice(); }
  function has(k) { return st.granted.indexOf(k) >= 0; }

  // ------------------------------------------------------------------ out: ask, read, write, open
  function ask() { if (state() !== 'ok') return false; st.asked = true; SIC.native.call('hcask', ''); return true; }
  function open() { if (state() !== 'ok') return false; SIC.native.call('hcopen', ''); return true; }
  // the local midnights of the last n days (oldest first), then now
  function midnights(n) {
    var d = new Date(), out = [], i;
    for (i = n - 1; i >= 0; i--) out.push(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i).getTime());
    out.push(Date.now());
    return out;
  }
  function read(force) {
    if (!on() || state(true) !== 'ok') return false;
    var S = load();
    if (!force && S.last && Date.now() - S.last < AGAIN) return false;
    if (!st.granted.filter(function (k) { return k !== 'write'; }).length) return false;
    S.last = Date.now(); save(S);
    var r = SIC.native.call('hcread', midnights(READ_DAYS).join(','));
    SIC.emit('hc:read', { asked: parseInt(r, 10) || 0 });
    return parseInt(r, 10) > 0;
  }
  // one finished workout, as a strength-training session
  function write(rec) {
    if (!rec || !on() || SIC.cfg.get('hcWrite') === false || state(true) !== 'ok' || !has('write')) return false;
    var S = load(), end = rec.ts || Date.now(), sets = 0, start;
    (rec.exercises || []).forEach(function (e) { sets += (e.sets || []).length; });
    if (S.start && end - S.start >= 2 * 60000 && end - S.start <= 5 * 3600000) start = S.start;
    else start = end - Math.max(15, Math.min(90, Math.round(sets * 2.5))) * 60000;   // no first set seen: about 2.5 minutes a set
    var title = [rec.routineName, rec.dayName].filter(Boolean).join(' · ').replace(/[\t\r\n]+/g, ' ').slice(0, 80) || 'SIC workout';
    var r = SIC.native.call('hcwrite', Math.round(start) + '\t' + Math.round(end) + '\t' + title + '\t' + String(rec.id || ('log_' + end)).replace(/\s+/g, ''));
    delete S.start;
    if (r === '1') S.out = { id: rec.id, at: end, title: title, min: Math.round((end - start) / 60000), ok: false };
    save(S);
    return r === '1';
  }

  // ------------------------------------------------------------------ in: answers from the app
  // put the numbers into the body log, day by day: { 'YYYY-MM-DD': { st: 8123 } }. Typed numbers are kept.
  function put(byDay) {
    if (!SIC.bodylog || !SIC.bodylog.store) return 0;
    var S = load(), BD = window.SICBODY, n = 0;
    Object.keys(byDay).forEach(function (d) {
      var cur = SIC.bodylog.get(d) || {}, mine = S.src[d] || {}, patch = {}, any = false;
      Object.keys(byDay[d]).forEach(function (k) {
        var v = BD && BD.field ? BD.field(k, byDay[d][k]) : byDay[d][k];
        if (v == null) return;
        if (cur[k] != null && mine[k] == null) return;                               // you typed it: yours
        if (cur[k] != null && mine[k] != null && cur[k] !== mine[k]) { delete mine[k]; return; }   // you changed what came in: yours now
        if (cur[k] === v) { mine[k] = v; return; }
        patch[k] = v; mine[k] = v; any = true;
      });
      if (Object.keys(mine).length) S.src[d] = mine; else delete S.src[d];
      if (any) { SIC.bodylog.store.set(d, patch); n++; }
    });
    // only the last 60 days are remembered as "came from Health Connect"
    var cut = dkey(Date.now() - 60 * DAY);
    Object.keys(S.src).forEach(function (d) { if (d < cut) delete S.src[d]; });
    save(S);
    if (n) SIC.emit('body:changed');
    return n;
  }
  function pairs(data) {
    return String(data || '').split(';').map(function (x) { var p = x.split(':'); return p.length === 2 ? [parseFloat(p[0]), parseFloat(p[1])] : null; })
      .filter(function (p) { return p && isFinite(p[0]) && isFinite(p[1]); });
  }
  // the night that ended on day d: the longest sleep that ended that day (a nap and a night don't add up; two apps writing the same night don't either)
  function nights(list) {
    var by = {};
    list.forEach(function (p) { var hrs = (p[1] - p[0]) / 3600000; if (!(hrs >= 0.5 && hrs <= 20)) return; var d = dkey(p[1]); if (!by[d] || hrs > by[d]) by[d] = hrs; });
    return by;
  }
  function sleepReady(hrs) {
    if (SIC.cfg.get('hcSleepReady') === false || !SIC.floor || !SIC.floor.setReady || !(hrs >= 3)) return false;
    var r = SIC.cfg.get('readyDay'), d = today(), S = load();
    if (r && r.d === d && (r.skip || (r.a && r.a.sleep != null))) return false;    // answered (or skipped) already
    if (S.ready === d) return false;
    SIC.floor.setReady({ sleep: hrs >= 7 ? 2 : hrs >= 5.5 ? 1 : 0 });
    S.ready = d; save(S);
    if (SIC.quip) SIC.quip('Health Connect says you slept ' + (Math.round(hrs * 10) / 10) + ' hours, so I answered Sleep for you: ' + (hrs >= 7 ? 'Great' : hrs >= 5.5 ? 'Okay' : 'Bad') + '.');
    return true;
  }
  function _in(kind, data) {
    try {
      var by = {}, n = 0;
      if (kind === 'perm') {
        var was = st.granted.length;
        st.avail = null; state();
        refresh();
        if (st.asked) {
          st.asked = false;
          if (!st.granted.length) SIC.toast('Health Connect: nothing allowed. You can change that any time in Settings > Connections.');
          else { SIC.toast('Health Connect: ' + st.granted.map(function (k) { return NAMES[k].toLowerCase(); }).join(', ') + '.'); read(true); }
        } else if (st.granted.length > was) read(true);
        SIC.emit('hc:perm', granted());
        return true;
      }
      if (kind === 'stepsday') {
        var p = String(data).split(':'), t = parseFloat(p[0]), c = parseFloat(p[1]);
        if (!isFinite(t) || !isFinite(c) || c < 0) return false;
        if (c > 0) { by[dkey(t)] = { st: Math.round(c) }; n = put(by); }            // (a day with no steps leaves the body log alone)
      } else if (kind === 'steps') {                                                   // raw step records (not asked for any more; kept in case)
        pairs(data).forEach(function (q) { var d = dkey(q[0]); by[d] = by[d] || { st: 0 }; by[d].st += q[1]; });
        n = put(by);
      } else if (kind === 'sleep') {
        var ns = nights(pairs(data));
        Object.keys(ns).forEach(function (d) { by[d] = { sl: Math.round(ns[d] * 10) / 10 }; });
        n = put(by);
        if (ns[today()]) sleepReady(ns[today()]);
      } else if (kind === 'rhr') {
        var sum = {};
        pairs(data).forEach(function (q) { var d = dkey(q[0]); sum[d] = sum[d] || [0, 0]; sum[d][0] += q[1]; sum[d][1]++; });
        Object.keys(sum).forEach(function (d) { by[d] = { hr: Math.round(sum[d][0] / sum[d][1]) }; });
        n = put(by);
      } else if (kind === 'weight') {
        if (SIC.cfg.get('hcWeight') === false) return false;
        var lastT = {};
        pairs(data).forEach(function (q) { var d = dkey(q[0]); if (lastT[d] == null || q[0] >= lastT[d]) { lastT[d] = q[0]; by[d] = { kg: Math.round(q[1] / 10) / 100 }; } });
        n = put(by);
      } else if (kind === 'wrote') {
        var S = load(); if (S.out) { S.out.ok = true; save(S); }
        SIC.emit('hc:wrote', S.out || null);
        refresh();
        return true;
      } else if (kind === 'err') {
        var S2 = load(), k = String(data).split(':')[0], what = { 0: 'steps', 1: 'sleep', 2: 'resting heart rate', 3: 'weight', 4: 'steps', 9: 'the workout' }[k] || 'Health Connect';
        S2.err = { at: Date.now(), what: what, msg: String(data).slice(String(k).length + 1).slice(0, 160) }; save(S2);
        try { SIC.err(new Error('Health Connect (' + what + '): ' + S2.err.msg), 'health connect'); } catch (e) {}
        refresh();
        return false;
      } else return false;
      SIC.emit('hc:in', { kind: kind, days: n });
      refresh();
      return true;
    } catch (e) { SIC.err(e, 'health connect ' + kind); return false; }
  }

  // ------------------------------------------------------------------ the numbers, for the card and Sics
  // the last n days from the body log: [{ d, st, sl, hr, kg, hc: {st:1...} }], oldest first
  function days(n) {
    var S = load(), out = [], i, t = Date.now();
    for (i = (n || 7) - 1; i >= 0; i--) { var d = dkey(t - i * DAY), e = SIC.bodylog && SIC.bodylog.get ? SIC.bodylog.get(d) || {} : {}; out.push({ d: d, st: e.st, sl: e.sl, hr: e.hr, kg: e.kg, hc: S.src[d] || {} }); }
    return out;
  }
  function avg(list, k) { var v = list.map(function (x) { return x[k]; }).filter(function (x) { return x != null; }); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
  function todayLine() {
    var L = days(7), t = L[L.length - 1], bits = [];
    if (t.st != null) bits.push(t.st.toLocaleString('en-US') + ' steps today');
    var a = avg(L.slice(0, 6), 'st'); if (a != null) bits.push('about ' + Math.round(a).toLocaleString('en-US') + ' a day this week');
    if (t.sl != null) bits.push(t.sl + ' h of sleep last night');
    var hr = null, i; for (i = L.length - 1; i >= 0 && hr == null; i--) hr = L[i].hr != null ? L[i].hr : null;
    if (hr != null) bits.push('resting heart rate ' + hr + ' bpm');
    return bits.join(', ');
  }
  function kgText(kg) { return SIC.cfg.get('foodUnits') === 'metric' ? (Math.round(kg * 10) / 10) + ' kg' : (Math.round(kg * 2.20462 * 10) / 10) + ' lb'; }

  // ------------------------------------------------------------------ the info page (also what Health Connect opens as "privacy policy")
  var INFO = 'sicHcInfo';
  function info() {
    var s = state(), body = '<div class="sic-hcinfo text-xs space-y-2">' +
      '<p><b>What SIC reads</b>, once you allow it: your daily <b>steps</b>, your <b>sleep</b> (how long, not the stages), your <b>resting heart rate</b> and your <b>weight</b>. Each kind is its own switch on Android\'s screen; allow some, all or none.</p>' +
      '<p><b>Where it goes</b>: into your body log in Food &gt; Body, one line per day, on this phone. SIC has no account and no server, so it goes nowhere else. A number you typed yourself is never overwritten. Last night\'s sleep can also answer the Sleep question of "How ready are you?".</p>' +
      '<p><b>What SIC writes</b>: each workout you finish, as a strength-training session with its routine and day as the title, so it shows up in Health Connect next to your other activity. Nothing else.</p>' +
      '<p><b>Smart Sics</b>: if you\'ve switched him on, he can look at your body log to answer a question (like "how did I sleep?"), the same as anything you typed there. With him off, nothing leaves the phone.</p>' +
      '<p><b>When</b>: only while SIC is open: when it starts, when you come back to it, and when you tap Read now. Nothing runs in the background.</p>' +
      '<p><b>Stopping</b>: switch it off in Settings &gt; Connections, or take the permissions away in Health Connect. What already came in stays in your body log until you delete it there.</p>' +
      (s === 'web' ? '<p class="muted">Health Connect is part of Android, so this works in the Android app (Android 14 and newer), not here.</p>' : s === 'old' ? '<p class="muted">This phone runs Android 13 or older. There Health Connect is a separate app that SIC can\'t talk to yet.</p>' : s === 'none' ? '<p class="muted">Health Connect isn\'t available on this phone.</p>' : '') +
      '</div><div class="flex gap-2 mt-3">' + (s === 'ok' ? '<button type="button" class="sic-fbtn flex-1" data-hci="settings">Open the switches</button>' : '') + '<button type="button" class="sic-fbtn flex-1" data-hci="close">OK</button></div>';
    SIC.modal(INFO, 'How SIC uses your health data', '', { z: 160, icon: 'fa-heart-pulse' });
    var b = SIC.body(INFO); b.innerHTML = body;
    if (!b.getAttribute('data-wired')) {
      b.setAttribute('data-wired', '1');
      b.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('[data-hci]') : null; if (!t) return;
        SIC.closeModal(INFO);
        if (t.getAttribute('data-hci') === 'settings') { try { SIC.settingsHub.open('connect'); } catch (x) {} }
      });
    }
    SIC.openModal(INFO);
    return true;
  }

  // ------------------------------------------------------------------ Settings > Connections > Health Connect
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; }
  function statusHtml() {
    var s = state(), S = load(), lines = [];
    if (s === 'web') lines.push('Health Connect is part of Android: it works in the SIC app on Android 14 and newer.');
    else if (s === 'old') lines.push('This phone runs Android 13 or older. There Health Connect is a separate app that SIC can\'t talk to yet.');
    else if (s === 'none') lines.push('Health Connect isn\'t available on this phone.');
    else if (!on()) lines.push('Off. Switch it on and Android asks what SIC may read and write.');
    else {
      lines.push(st.granted.length ? 'Allowed: <b>' + st.granted.map(function (k) { return h(NAMES[k]); }).join(', ') + '</b>.' : 'Nothing allowed yet. Tap <b>Choose what SIC can see</b>.');
      if (S.last) lines.push('Last read ' + ago(S.last) + '.');
      var t = todayLine(); if (t) lines.push(h(t.charAt(0).toUpperCase() + t.slice(1)) + '.');
      if (S.out) lines.push('Last workout sent: ' + h(S.out.title) + ' (' + S.out.min + ' min)' + (S.out.ok ? '' : ', waiting for Health Connect to say it arrived') + '.');
      if (S.err && Date.now() - S.err.at < 3 * DAY) lines.push('<span class="sic-hcerr">Health Connect said no to ' + h(S.err.what) + ' ' + ago(S.err.at) + ': ' + h(S.err.msg) + '</span>');
    }
    return '<div class="text-xs font-bold">Health Connect ' + (s === 'ok' && on() ? '<span class="sic-cbadge on">On</span>' : s === 'ok' ? '' : '<span class="sic-cbadge">' + (s === 'web' ? 'Android app only' : s === 'none' ? 'Not on this phone' : 'Android 14+') + '</span>') + '</div>' +
      '<div class="text-[10px] muted mt-0.5" data-hcstat>' + lines.join('<br>') + '</div>';
  }
  function refresh() {
    try { document.querySelectorAll('[data-hid="hcStatus"]').forEach(function (el) { el.innerHTML = statusHtml(); }); } catch (e) {}
    try { document.querySelectorAll('[data-hid="connHc"]').forEach(function (el) { el.innerHTML = connRow(); }); } catch (e) {}
  }
  // the old "not in this build" line in Connections, now honest about where it works
  function connRow() {
    var s = state();
    return '<div class="text-xs font-bold">Health Connect <span class="sic-cbadge' + (s === 'ok' && on() ? ' on' : '') + '">' + (s === 'ok' ? (on() ? 'On' : 'Off') : s === 'web' ? 'Android app only' : s === 'none' ? 'Not on this phone' : 'Android 14+') + '</span></div>' +
      '<div class="text-[10px] muted mt-0.5">' + (s === 'ok' ? 'Steps, sleep, resting heart rate and weight come in; finished workouts go out. The switches are in the Health Connect group below.' :
        s === 'web' ? 'In the SIC app on Android 14 and newer, steps, sleep, resting heart rate and weight come in by themselves and workouts go out. Here, import a CSV from your health app instead.' :
        (s === 'none' ? 'Health Connect isn\'t available on this phone.' : 'Needs Android 14 or newer.') + ' Import a CSV from your health app instead: weight, body fat, muscle, waist, sleep, steps and resting pulse are read.') + '</div>';
  }
  function enable(v) {
    v = v !== false;
    if (v && state(true) !== 'ok') { SIC.cfg.set('hcOn', false); refresh(); return false; }
    SIC.cfg.set('hcOn', v);
    if (v) { if (st.granted.length) read(true); else ask(); }
    refresh();
    return true;
  }
  var rows = [
    { id: 'hcStatus', type: 'html', label: 'Health Connect', help: 'Steps, sleep, resting heart rate and weight in; workouts out. Android 14 and newer.', html: statusHtml }
  ];
  if (nat()) rows = rows.concat([
    { key: 'hcOn', type: 'toggle', label: 'Use Health Connect', def: false, help: 'Steps, sleep, resting heart rate and weight come into your body log; finished workouts go out as strength training. Android asks what to allow.', onChange: function (v) { enable(!!v); } },
    { id: 'hcPick', type: 'button', label: 'Choose what SIC can see', help: 'Android\'s own screen: a switch for each kind of data.', btn: 'Choose' },
    { id: 'hcNow', type: 'button', label: 'Read now', help: 'SIC reads by itself when it opens and when you come back to it. This does it right away.', btn: 'Read' },
    { key: 'hcWeight', type: 'toggle', label: 'Weight from Health Connect', def: true, help: 'Weigh-ins from your scale or another app land in the body log. Off if you\'d rather type your weight yourself.' },
    { key: 'hcSleepReady', type: 'toggle', label: 'Sleep answers "How ready are you?"', def: true, help: '7 hours or more is Great, 5.5 to 7 is Okay, less is Bad. Only when you haven\'t answered it yourself.' },
    { key: 'hcWrite', type: 'toggle', label: 'Send finished workouts', def: true, help: 'Each workout goes to Health Connect as a strength-training session, from your first logged set to Finish.' }
  ]);
  rows.push({ id: 'hcInfo', type: 'button', label: 'How SIC uses your health data', help: 'What it reads, what it writes, where it goes.', btn: 'Read' });
  SIC.settings.group({ id: 'hc26', page: 'connect', title: 'Health Connect', icon: 'fa-heart-pulse', rows: rows });
  SIC.settings.action('hcPick', function () { if (state(true) !== 'ok') { SIC.toast('Health Connect needs Android 14 or newer.'); return; } if (!on()) SIC.cfg.set('hcOn', true); if (!st.granted.length) ask(); else open(); });
  SIC.settings.action('hcNow', function () { if (!on()) { SIC.toast('Switch Use Health Connect on first.'); return; } if (read(true)) SIC.toast('Reading Health Connect...'); else SIC.toast(st.granted.filter(function (k) { return k !== 'write'; }).length ? 'Health Connect isn\'t answering.' : 'Nothing to read yet: choose what SIC can see first.'); });
  SIC.settings.action('hcInfo', info);

  // ------------------------------------------------------------------ Insights: the last 7 days
  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(function (p, card) {
    if (!on() || p === 'robin') return '';                                           // (the phone's owner, not the Duo partner)
    var L = days(7), any = L.some(function (x) { return x.st != null || x.sl != null || x.hr != null; });
    if (!any) return '';
    var mx = Math.max.apply(null, L.map(function (x) { return x.st || 0; }).concat([1])), WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    var bars = L.some(function (x) { return x.st != null; }) ? '<div class="sic-hcbars" role="img" aria-label="Steps, last 7 days">' + L.map(function (x) {
      var pc = x.st ? Math.max(4, Math.round(x.st / mx * 100)) : 0, wd = WD[new Date(x.d + 'T12:00:00').getDay()];
      return '<span title="' + h(x.d + ': ' + (x.st != null ? x.st.toLocaleString('en-US') + ' steps' : 'no steps')) + '"><i style="height:' + pc + '%"></i><b>' + wd + '</b></span>';
    }).join('') + '</div>' : '';
    var t = L[L.length - 1], aS = avg(L.slice(0, 6), 'st'), aL = avg(L, 'sl'), aH = avg(L, 'hr'), bits = [];
    if (aS != null || t.st != null) bits.push('<b>' + (t.st != null ? t.st.toLocaleString('en-US') : '–') + '</b> steps today' + (aS != null ? ', about ' + Math.round(aS).toLocaleString('en-US') + ' a day before that' : ''));
    if (aL != null) bits.push('Sleep: <b>' + (t.sl != null ? t.sl + ' h' : '–') + '</b> last night, ' + (Math.round(aL * 10) / 10) + ' h on average');
    if (aH != null) bits.push('Resting heart rate: <b>' + Math.round(aH) + ' bpm</b> on average');
    var w = null; L.forEach(function (x) { if (x.kg != null) w = x; }); if (w) bits.push('Weight: <b>' + kgText(w.kg) + '</b> (' + (w.d === t.d ? 'today' : w.d) + ')');
    return card('Steps, sleep and heart', 'fa-heart-pulse', bars + bits.map(function (b) { return '<p class="text-xs">' + b + '.</p>'; }).join('') +
      '<p class="text-[10px] muted">The last 7 days, from Health Connect and anything you typed in Food &gt; Body.</p>', ' data-ins="hc"');
  });

  // ------------------------------------------------------------------ Sics
  if (SIC.ai && SIC.ai.more) {
    if (SIC.ai.more.context) SIC.ai.more.context(function () { if (!on()) return ''; var t = todayLine(); return t ? 'FROM HEALTH CONNECT (their phone, in the body log): ' + t + '.' : ''; });
    if (SIC.ai.more.persona) SIC.ai.more.persona(function () { return 'Health Connect (0.26.0, Android app on Android 14+): when they switch it on in Settings > Connections, their steps, sleep, resting heart rate and weight come into the body log by themselves and each finished workout goes out to Health Connect as strength training. ' + (on() ? 'It is on.' : 'It is off.'); });
  }
  function ready() {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'hcconnect', re: /\b(connect|turn on|switch on|set up|enable|sync|link)\b.{0,24}\b(health ?connect|google fit|samsung health|fitbit|my watch|my scale)\b/, run: function () {
      var s = state(true);
      if (s === 'web') return { say: 'Health Connect is part of Android, so it works in the SIC app on Android 14 and newer, not in the browser.' };
      if (s !== 'ok') return { say: s === 'old' ? 'This phone runs Android 13 or older, and there Health Connect is a separate app I can\'t talk to yet. A CSV import works: Settings > Connections.' : 'Health Connect isn\'t available on this phone. A CSV import works: Settings > Connections.' };
      if (on() && st.granted.length) return { say: 'Already connected: ' + st.granted.map(function (k) { return NAMES[k].toLowerCase(); }).join(', ') + '. Here are the switches.', fn: function () { try { SIC.settingsHub.open('connect'); } catch (e) {} } };
      return { say: 'Let\'s connect it. Android will ask what I may see; allow what you like.', fn: function () { enable(true); } };
    } });
    add({ id: 'hcsleep', re: /\bhow (did|have) i (been )?sleep(ing)?\b|\bhow much (did i )?sleep\b|\bmy sleep\b/, run: function () {
      var L = days(7), t = L[L.length - 1], a = avg(L, 'sl');
      if (a == null) return null;
      return { say: (t.sl != null ? t.sl + ' hours last night' : 'Nothing for last night yet') + ', ' + (Math.round(a * 10) / 10) + ' on average this week.' + (a < 6.5 ? ' That\'s short. Recovery happens asleep, not in the gym.' : '') };
    } });
    add({ id: 'hcsteps', re: /\b(my steps|how many steps|step count|steps today)\b/, run: function () {
      var L = days(7), t = L[L.length - 1], a = avg(L, 'st');
      if (a == null) return null;
      return { say: (t.st != null ? t.st.toLocaleString('en-US') + ' steps today' : 'No steps for today yet') + ', about ' + Math.round(a).toLocaleString('en-US') + ' a day this week.' };
    } });
  }

  // ------------------------------------------------------------------ wiring
  SIC.on('flow:logged', function () { var S = load(); if (!S.start || Date.now() - S.start > 5 * 3600000) { S.start = Date.now() - 60000; save(S); } });   // (the set took about a minute)
  SIC.on('workout:finished', function (rec) { try { write(rec); } catch (e) { SIC.err(e, 'health connect write'); } });
  SIC.ready(function () {
    ready();
    setTimeout(function () { try { if (on()) read(false); } catch (e) { SIC.err(e, 'health connect'); } }, 3000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && on()) { try { read(false); } catch (e) {} } });
  });
  SIC.hc = { state: state, granted: granted, has: has, enable: enable, ask: ask, read: read, write: write, open: open, info: info, days: days, today: todayLine, connRow: connRow, refresh: refresh, _in: _in };
})();
