/* ============================================================================================
   Sics's notebook and timers (v0.16.0)
     - Timers: like a rest timer, but nothing to do with the workout ("set a timer for 22 minutes for the chicken"). Each one is a little chip
       at the top right with its own countdown; when it runs out it rings (sound + buzz) until you tap it, and Sics tells you. With SIC in the
       background or closed, the phone shows a notification instead (Android app).
     - Notebook (tap Sics > Notebook, or ask him): Notes he takes for you, Reminders that ring at a time, and About you: what he remembers about
       you (Smart Sics adds to it when you tell him something worth keeping; you can delete any line, or all of it).
     All of it stays on this phone (localStorage). While Smart Sics is on, what he remembers and your notes' headlines go with your questions.
   SIC.timers: add(secs, label) cancel(idOrLabel) list() pick() stopRing()        SIC.notebook: open(page) note(t) remind(t, at) remember(t) forget(t) notes() reminders() memory() summary()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h;
  var KT = 'sic_timers', KN = 'sic_nb_notes', KR = 'sic_nb_rem', KM = 'sic_nb_mem', NID = 7600;
  function load(k) { try { var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function keep(k, a) { try { localStorage.setItem(k, JSON.stringify(a)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clock(s) { s = Math.max(0, Math.round(s)); var hh = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (hh ? hh + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + x).slice(-2); }
  function hm(t) { var d = new Date(t); return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function nat() { return !!(SIC.native && SIC.native.available()); }
  function notifCall(cmd, v) { try { if (SIC.notify && SIC.notify.call) return SIC.notify.call(cmd, v); if (nat()) return SIC.native.call(cmd, v); } catch (e) {} return null; }
  function nid(id) { var n = 0, i; for (i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 380; return NID + n; }
  function arm(id, at, title, text) { var s = Math.round((at - Date.now()) / 1000); if (s >= 1) notifCall('notifset', nid(id) + '\t' + s + '\t' + String(title).replace(/\t/g, ' ') + '\t' + String(text).replace(/\t/g, ' ')); }
  function disarm(id) { notifCall('notifcancel', String(nid(id))); }

  // ------------------------------------------------------------------ the ring: a bright two-tone alarm and a buzz, every 1.6 s until it is dismissed (or a minute passes)
  var ringT = 0, ringEnd = 0;
  function beepOnce() {
    var c = null; try { c = window.getAudioContext ? window.getAudioContext() : null; } catch (e) {}
    if (c) {
      try {
        if (c.state === 'suspended') c.resume();
        [0, 0.18, 0.36, 0.72, 0.9, 1.08].forEach(function (dt, i) {
          var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + dt;
          o.type = 'square'; o.frequency.value = i % 3 === 2 ? 1568 : 1319;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
          o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.17);
        });
      } catch (e) {}
    }
    try { if (navigator.vibrate) navigator.vibrate([180, 90, 180, 90, 380]); } catch (e) {}
  }
  function ring() { if (ringT) return; ringEnd = Date.now() + 60000; beepOnce(); ringT = setInterval(function () { if (Date.now() > ringEnd || !anyRinging()) { stopRing(); return; } if (!document.hidden) beepOnce(); }, 1600); }
  function stopRing() { clearInterval(ringT); ringT = 0; try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) {} }

  // ------------------------------------------------------------------ timers
  var T = load(KT).filter(function (t) { return t && t.end && t.end > Date.now() - 6 * 3600e3; }), box = null, tick = 0;
  function save() { keep(KT, T); }
  function anyRinging() { return T.some(function (t) { return t.ringing; }); }
  function add(secs, label) {
    secs = Math.round(Number(secs)); if (!(secs >= 1)) return null; secs = Math.min(secs, 24 * 3600);
    var t = { id: uid(), label: String(label || '').trim().slice(0, 40) || 'Timer', total: secs, end: Date.now() + secs * 1000, ringing: false };
    T.push(t); if (T.length > 8) T.shift(); save();
    arm(t.id, t.end, t.label + ' timer is done', 'Your ' + clock(secs) + ' ' + t.label.toLowerCase() + ' timer just ran out.');
    draw(); start(); SIC.emit('timers:add', t);
    return t;
  }
  function find(q) { var l = String(q || '').toLowerCase().trim(); return T.filter(function (t) { return t.id === q || (l && t.label.toLowerCase() === l); })[0] || T.filter(function (t) { return l && t.label.toLowerCase().indexOf(l) >= 0; })[0] || (l ? null : T[T.length - 1]) || null; }
  function cancel(q) { var t = find(q); if (!t) return false; disarm(t.id); T = T.filter(function (x) { return x !== t; }); save(); draw(); if (!anyRinging()) stopRing(); SIC.emit('timers:cancel', t); return true; }
  function list() { return T.map(function (t) { return { id: t.id, label: t.label, left: Math.max(0, Math.round((t.end - Date.now()) / 1000)), total: t.total, ringing: !!t.ringing }; }); }
  function start() { if (!tick) tick = setInterval(step, 500); step(); }
  function step() {
    var now = Date.now(), fired = [];
    T.forEach(function (t) { if (!t.ringing && !t.gone && now >= t.end) { t.ringing = true; fired.push(t); } });
    if (fired.length) { save(); ring(); fired.forEach(function (t) { disarm(t.id); announce('Your ' + t.label.toLowerCase() + ' timer is done.'); SIC.emit('timers:done', t); }); }
    R.forEach(function (r) { if (!r.done && now >= r.at && now - r.at < 6 * 3600e3) { r.done = true; r.ringing = true; saveR(); ring(); disarm(r.id); announce('Reminder: ' + r.text); remChip(r); SIC.emit('notebook:reminder', r); } });
    draw();
    if (!T.length && !R.some(function (r) { return !r.done; }) && !anyRinging()) { clearInterval(tick); tick = 0; }
  }
  function announce(t) {
    try { if (SIC.coach && SIC.coach.say && SIC.coach.status().shown) SIC.coach.say(t, { stay: true }); else SIC.toast(t); } catch (e) {}
    try { if (SIC.voice && SIC.voice.speak && SIC.cfg.get('voiceOut') !== false && (SIC.voice.live() || SIC.cfg.get('timerTalk') !== false)) SIC.voice.speak(t); } catch (e) {}
  }
  var remChips = [];
  function remChip(r) { remChips.push(r); draw(); }
  function draw() {
    var items = T.slice(), now = Date.now();
    if (!items.length && !remChips.length) { if (box) { box.classList.add('hidden'); box.innerHTML = ''; } return; }
    if (!box) {
      box = document.createElement('div'); box.className = 'sic-tmrs'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var x = e.target.closest ? e.target.closest('[data-tx]') : null, c = e.target.closest ? e.target.closest('[data-tid]') : null, id;
        if (!c) return; id = c.getAttribute('data-tid');
        if (c.getAttribute('data-rem')) { remChips = remChips.filter(function (r) { return r.id !== id; }); R.forEach(function (r) { if (r.id === id) r.ringing = false; }); saveR(); if (!anyRinging() && !remChips.some(function (r) { return r.ringing; })) stopRing(); draw(); return; }
        var t = T.filter(function (q) { return q.id === id; })[0]; if (!t) return;
        if (t.ringing || x) cancel(id);
      });
    }
    box.classList.remove('hidden'); box.classList.toggle('ringing', items.some(function (t) { return t.ringing; }) || remChips.length > 0);   // under open windows, unless one is ringing
    var pt = document.getElementById('sicPullTab'), pr = pt ? pt.getBoundingClientRect() : null;     // just under the top bar (or its pull tab when it is tucked away)
    box.style.top = Math.round(pr && pr.height ? pr.bottom + 6 : 64) + 'px';
    box.innerHTML = items.map(function (t) {
      var left = (t.end - now) / 1000;
      return '<div class="sic-tmr themed-card' + (t.ringing ? ' ring' : '') + '" data-tid="' + h(t.id) + '" role="' + (t.ringing ? 'alert' : 'timer') + '"><i class="fa-solid fa-stopwatch"></i><span class="l">' + h(t.label) + '</span><b>' + (t.ringing ? 'Done!' : clock(left)) + '</b>' +
        '<button type="button" data-tx aria-label="' + (t.ringing ? 'Stop' : 'Cancel') + ' the ' + h(t.label) + ' timer">' + (t.ringing ? '<i class="fa-solid fa-bell-slash"></i>' : '✕') + '</button></div>';
    }).join('') + remChips.map(function (r) { return '<div class="sic-tmr themed-card ring rem" data-tid="' + h(r.id) + '" data-rem="1" role="alert"><i class="fa-solid fa-bell"></i><span class="l">' + h(r.text) + '</span><button type="button" data-tx aria-label="Dismiss reminder">✕</button></div>'; }).join('');
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && (T.length || R.length)) start(); });

  // ------------------------------------------------------------------ the timer picker (tap Sics > Timer)
  var pk = null;
  function pick() {
    if (!pk) {
      pk = document.createElement('div'); pk.id = 'sicTimerPick'; pk.className = 'sic-nb-wrap hidden'; pk.setAttribute('role', 'dialog'); pk.setAttribute('aria-label', 'Set a timer');
      pk.innerHTML = '<div class="sic-nb themed-card"><div class="sic-nb-head"><b><i class="fa-solid fa-stopwatch"></i> Set a timer</b><button type="button" data-x aria-label="Close" class="sic-nb-x">✕</button></div>' +
        '<input type="text" class="themed-input border sic-nb-in" data-lab maxlength="40" placeholder="What for? (chicken, plank, laundry…)">' +
        '<div class="sic-nb-grid">' + [1, 2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 45, 60, 90].map(function (m) { return '<button type="button" class="themed-input border" data-min="' + m + '">' + (m < 60 ? m + ' min' : m === 60 ? '1 hour' : '1½ hours') + '</button>'; }).join('') + '</div>' +
        '<div class="sic-nb-step"><button type="button" class="themed-input border" data-st="-1">−</button><span data-v>10:00</span><button type="button" class="themed-input border" data-st="1">+</button><button type="button" class="themed-accent-bg" data-go>Start</button></div>' +
        '<p class="muted text-xs">Rings even when SIC is in the background. Tap the chip at the top to stop it.</p></div>';
      document.body.appendChild(pk);
      var v = 600, lab = pk.querySelector('[data-lab]'), show = function () { pk.querySelector('[data-v]').textContent = clock(v); };
      pk.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button') : null;
        if (e.target === pk || (b && b.hasAttribute('data-x'))) { closePick(); return; }
        if (!b) return;
        if (b.hasAttribute('data-min')) { v = +b.getAttribute('data-min') * 60; show(); goPick(v, lab.value); return; }
        if (b.hasAttribute('data-st')) { v = Math.max(30, Math.min(24 * 3600, v + (+b.getAttribute('data-st')) * (v >= 600 ? 60 : 30))); show(); return; }
        if (b.hasAttribute('data-go')) goPick(v, lab.value);
      });
      if (SIC.back) SIC.back.add('sicTimerPick', closePick);
    }
    pk.querySelector('[data-lab]').value = ''; pk.classList.remove('hidden');
  }
  function closePick() { if (pk) pk.classList.add('hidden'); }
  function goPick(v, label) { closePick(); var t = add(v, label); if (t) announce('Timer set: ' + clock(v) + (t.label !== 'Timer' ? ' for the ' + t.label.toLowerCase() : '') + '.'); }

  // ------------------------------------------------------------------ the notebook
  var N = load(KN), R = load(KR), M = load(KM);
  function saveN() { keep(KN, N); } function saveR() { keep(KR, R); } function saveM() { keep(KM, M); }
  function note(t) { t = String(t || '').trim().slice(0, 600); if (!t) return null; var n = { id: uid(), t: t, at: Date.now() }; N.unshift(n); N = N.slice(0, 200); saveN(); redraw(); return n; }
  function remind(text, at) {
    text = String(text || '').trim().slice(0, 200); at = Number(at); if (!text || !(at > Date.now() - 60000)) return null;
    var r = { id: uid(), text: text, at: Math.max(at, Date.now() + 5000), done: false }; R.push(r); R.sort(function (a, b) { return a.at - b.at; }); R = R.slice(-60); saveR();
    arm(r.id, r.at, 'Reminder from Sics', text); start(); redraw(); return r;
  }
  function remember(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 200); if (!t) return null;
    var low = t.toLowerCase(), same = M.filter(function (m) { return m.t.toLowerCase() === low; })[0]; if (same) return same;
    var m = { id: uid(), t: t, at: Date.now() }; M.push(m); if (M.length > 60) M.shift(); saveM(); redraw(); return m;
  }
  function forget(q) {
    var l = String(q || '').toLowerCase().trim(), before = M.length, words = l.split(/\W+/).filter(function (w) { return w.length > 3; });
    if (!l) return 0;
    M = M.filter(function (m) { var x = m.t.toLowerCase(); if (m.id === q || x === l || x.indexOf(l) >= 0) return false; var hit = words.filter(function (w) { return x.indexOf(w) >= 0; }).length; return !(words.length && hit >= Math.max(1, Math.ceil(words.length * 0.6))); });
    saveM(); redraw(); return before - M.length;
  }
  function summary() {                                                              // what Smart Sics is told
    var out = [];
    if (M.length) out.push('WHAT YOU REMEMBER ABOUT THEM (your own notes from earlier conversations): ' + M.map(function (m) { return m.t; }).join(' | ').slice(0, 1600));
    var tl = list(); if (tl.length) out.push('YOUR TIMERS RUNNING: ' + tl.map(function (t) { return t.label + (t.ringing ? ' (ringing now)' : ' ' + clock(t.left) + ' left'); }).join('; ') + '.');
    var up = R.filter(function (r) { return !r.done; }).slice(0, 4); if (up.length) out.push('REMINDERS SET: ' + up.map(function (r) { return '"' + r.text + '" at ' + hm(r.at) + (new Date(r.at).toDateString() !== new Date().toDateString() ? ' on ' + new Date(r.at).toDateString() : ''); }).join('; ') + '.');
    if (N.length) out.push('THEIR NOTEBOOK: ' + N.length + ' note' + (N.length === 1 ? '' : 's') + ' (newest: "' + N[0].t.slice(0, 80) + '").');
    return out.join('\n');
  }

  var nb = null, page = 'notes', XP = [];                                         // 0.17.0: other files add pages (SIC.notebook.addPage({ id, label, html(), bind(body) }))
  function xpage(id) { return XP.filter(function (p) { return p.id === id; })[0] || null; }
  function open(pg) {
    if (!nb) {
      nb = document.createElement('div'); nb.id = 'sicNotebook'; nb.className = 'sic-nb-wrap hidden'; nb.setAttribute('role', 'dialog'); nb.setAttribute('aria-label', 'Sics\'s notebook');
      nb.innerHTML = '<div class="sic-nb themed-card"><div class="sic-nb-head"><b><i class="fa-solid fa-book"></i> Sics\'s notebook</b><button type="button" data-x aria-label="Close" class="sic-nb-x">✕</button></div>' +
        '<div class="sic-nb-tabs" role="tablist"><button type="button" data-pg="notes">Notes</button><button type="button" data-pg="rem">Reminders</button><button type="button" data-pg="mem">About you</button>' + XP.map(function (p) { return '<button type="button" data-pg="' + h(p.id) + '">' + h(p.label) + '</button>'; }).join('') + '</div><div class="sic-nb-body" data-body></div></div>';
      document.body.appendChild(nb);
      nb.addEventListener('click', clickNb);
      if (SIC.back) SIC.back.add('sicNotebook', close);
    }
    if (pg) page = xpage(pg) ? pg : pg === 'reminders' ? 'rem' : pg === 'memory' || pg === 'about' ? 'mem' : pg === 'rem' || pg === 'mem' ? pg : 'notes';
    nb.classList.remove('hidden'); redraw(); SIC.emit('notebook:open', page);
  }
  function close() { if (nb) nb.classList.add('hidden'); }
  function isOpen() { return !!(nb && !nb.classList.contains('hidden')); }
  var WHEN = [['In 10 min', 10], ['In 30 min', 30], ['In 1 hour', 60], ['In 2 hours', 120], ['Tonight 8 PM', 'pm8'], ['Tomorrow 8 AM', 'am8']];
  function whenAt(w) {
    var d = new Date();
    if (w === 'pm8') { d.setHours(20, 0, 0, 0); if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1); return d.getTime(); }
    if (w === 'am8') { d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); return d.getTime(); }
    return Date.now() + Number(w) * 60000;
  }
  function redraw() {
    if (!isOpen()) return;
    nb.querySelectorAll('[data-pg]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-pg') === page); b.setAttribute('aria-selected', b.getAttribute('data-pg') === page ? 'true' : 'false'); });
    var body = nb.querySelector('[data-body]'), html = '', xp = xpage(page);
    if (xp) { body.innerHTML = xp.html(); if (xp.bind) { try { xp.bind(body, redraw); } catch (e) { SIC.err(e, 'notebook page ' + page); } } return; }
    if (page === 'notes') {
      html = '<form class="sic-nb-add" data-addn><textarea class="themed-input border sic-nb-in" rows="2" maxlength="600" placeholder="Write a note… (or tell Sics: “take a note…”)"></textarea><button type="submit" class="themed-accent-bg">Add</button></form>' +
        (N.length ? N.map(function (n) { return '<div class="sic-nb-row"><div><p>' + h(n.t) + '</p><small class="muted">' + h(new Date(n.at).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + hm(n.at)) + '</small></div><button type="button" data-del="n:' + h(n.id) + '" aria-label="Delete note">✕</button></div>'; }).join('') : '<p class="muted sic-nb-empty">No notes yet.</p>');
    } else if (page === 'rem') {
      html = '<form class="sic-nb-add" data-addr><input type="text" class="themed-input border sic-nb-in" maxlength="200" placeholder="Remind me to…"><div class="sic-nb-grid">' + WHEN.map(function (w) { return '<button type="button" class="themed-input border" data-when="' + w[1] + '">' + w[0] + '</button>'; }).join('') + '</div></form>' +
        (R.filter(function (r) { return !r.done; }).length ? R.filter(function (r) { return !r.done; }).map(function (r) { return '<div class="sic-nb-row"><div><p>' + h(r.text) + '</p><small class="muted">' + h(new Date(r.at).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + hm(r.at)) + '</small></div><button type="button" data-del="r:' + h(r.id) + '" aria-label="Delete reminder">✕</button></div>'; }).join('') : '<p class="muted sic-nb-empty">No reminders set.</p>');
    } else {
      html = '<p class="muted text-xs sic-nb-note">What Sics remembers about you. Smart Sics adds to it when you tell him something worth keeping, and uses it when he talks to you. It stays on this phone and goes with your questions while Smart Sics is on.</p>' +
        '<form class="sic-nb-add" data-addm><input type="text" class="themed-input border sic-nb-in" maxlength="200" placeholder="Tell him something to remember"><button type="submit" class="themed-accent-bg">Add</button></form>' +
        (M.length ? M.slice().reverse().map(function (m) { return '<div class="sic-nb-row"><div><p>' + h(m.t) + '</p></div><button type="button" data-del="m:' + h(m.id) + '" aria-label="Forget this">✕</button></div>'; }).join('') + '<button type="button" class="themed-input border sic-nb-wipe" data-wipe>Forget everything</button>' : '<p class="muted sic-nb-empty">Nothing yet.</p>');
    }
    body.innerHTML = html;
    var fN = body.querySelector('[data-addn]'), fM = body.querySelector('[data-addm]'), fR = body.querySelector('[data-addr]');
    if (fN) fN.addEventListener('submit', function (e) { e.preventDefault(); var t = fN.querySelector('textarea'); if (t.value.trim()) { note(t.value); } });
    if (fM) fM.addEventListener('submit', function (e) { e.preventDefault(); var t = fM.querySelector('input'); if (t.value.trim()) { remember(t.value); } });
    if (fR) fR.addEventListener('submit', function (e) { e.preventDefault(); });
  }
  function clickNb(e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (e.target === nb || (b && b.hasAttribute('data-x'))) { close(); return; }
    if (!b) return;
    if (b.hasAttribute('data-pg')) { page = b.getAttribute('data-pg'); redraw(); return; }
    if (b.hasAttribute('data-del')) {                                                // 0.17.0: every delete can be undone for a few seconds
      var k = b.getAttribute('data-del').split(':'), id = k[1], gone = null, at = -1;
      if (k[0] === 'n') { N.forEach(function (x, i) { if (x.id === id) { gone = x; at = i; } }); N = N.filter(function (x) { return x.id !== id; }); saveN(); }
      else if (k[0] === 'm') { M.forEach(function (x, i) { if (x.id === id) { gone = x; at = i; } }); M = M.filter(function (x) { return x.id !== id; }); saveM(); }
      else { R.forEach(function (x, i) { if (x.id === id) { gone = x; at = i; } }); R = R.filter(function (x) { if (x.id === id) disarm(x.id); return x.id !== id; }); saveR(); }
      redraw();
      if (gone) SIC.toast(k[0] === 'n' ? 'Note deleted' : k[0] === 'm' ? 'Forgotten' : 'Reminder deleted', 'Undo', function () {
        if (k[0] === 'n') { N.splice(Math.min(at, N.length), 0, gone); saveN(); } else if (k[0] === 'm') { M.splice(Math.min(at, M.length), 0, gone); saveM(); } else { R.splice(Math.min(at, R.length), 0, gone); saveR(); if (!gone.done && gone.at > Date.now()) { arm(gone.id, gone.at, 'Reminder from Sics', gone.text); start(); } }
        redraw();
      });
      return;
    }
    if (b.hasAttribute('data-when')) { var inp = nb.querySelector('[data-addr] input'), t = inp && inp.value.trim(); if (!t) { if (inp) inp.focus(); SIC.toast('Write what to remind you about first.'); return; } var w = b.getAttribute('data-when'); remind(t, whenAt(/^\d+$/.test(w) ? +w : w)); SIC.toast('Reminder set for ' + hm(whenAt(/^\d+$/.test(w) ? +w : w)) + '.'); return; }
    if (b.hasAttribute('data-wipe')) { var wipe = function () { M = []; saveM(); redraw(); }; if (typeof showCustomDialog === 'function') showCustomDialog({ title: 'Forget everything?', message: 'Sics forgets everything he remembers about you. Your notes and reminders stay.', confirmText: 'Forget it all', danger: true, onConfirm: wipe }); else wipe(); }
  }

  // missed reminders while SIC was closed (the notification already told them): mark them done quietly
  R.forEach(function (r) { if (!r.done && r.at < Date.now() - 6 * 3600e3) r.done = true; }); saveR();
  if (T.length || R.some(function (r) { return !r.done; })) setTimeout(start, 1500);

  // ------------------------------------------------------------------ what he understands without Smart Sics (typed or said): timers, notes, reminders, his notebook,
  // closing windows, the console, closing the app, his voice, a bug report
  var WN = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, 'twenty five': 25, thirty: 30, forty: 40, 'forty five': 45, fifty: 50, sixty: 60, ninety: 90 };
  function dur(q) {                                                                // "12 minutes", "an hour and a half", "90 seconds", "half an hour" -> seconds
    q = ' ' + String(q || '').toLowerCase().replace(/\bhalf an? hour\b/g, '30 minutes').replace(/\bhalf a minute\b/g, '30 seconds') + ' ';
    q = q.replace(/\b(twenty five|forty five|an|a|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety)\b(?=\s*(?:-|\s)?\s*(?:and a half\s*)?(?:hours?|hrs?|minutes?|mins?|seconds?|secs?)\b)/g, function (m) { return WN[m]; });
    var t = 0, hit = false, m, re = /(\d+(?:\.\d+)?)\s*(?:-|\s)?\s*(and a half\s*)?(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b(\s+and a half\b)?/g;
    while ((m = re.exec(q))) { t += (+m[1] + (m[2] || m[4] ? 0.5 : 0)) * (/^h/.test(m[3]) ? 3600 : /^m/.test(m[3]) ? 60 : 1); hit = true; }
    return hit ? Math.round(t) : 0;
  }
  function label(q) { var m = /\bfor (?:the |my |a |some )?([a-z][a-z ]{1,24}?)(?: in the [a-z]+)?$/.exec(q.replace(/\bfor \d[\w\s.-]*?(?:minutes?|mins?|hours?|seconds?|secs?)\b/g, '').trim()); return m ? m[1].trim() : ''; }
  SIC.ready(function () {
    var C = SIC.coach, add2 = C && C.addIntent; if (!add2) return;
    var kit = C.kit;
    add2({ id: 'kitchen', re: { test: function (q, raw) { return /\btimer\b/.test(q) && !/\brest\b/.test(q) && dur(String(raw || q).toLowerCase()) > 0 && /\b(set|start|put|make|timer for|give me|need)\b/.test(q); } }, run: function (q, raw) {
      var r0 = String(raw || q).toLowerCase().replace(/[^a-z0-9.' ]+/g, ' ').replace(/\s+/g, ' ').trim(), s = dur(r0), lb = label(r0), t = add(s, lb);
      return { say: t ? pick2(['Done. ', 'Set. ', 'There you go. ']) + clock(s) + (t.label !== 'Timer' ? ' for the ' + t.label.toLowerCase() : '') + '. I\'ll ring when it\'s up.' : 'I could not set that one.' };
    } }, 'help');
    add2({ id: 'stoptimer', re: /\b(stop|cancel|kill|turn off|silence)\b.*\b(timer|alarm|ringing|reminder)\b/, run: function (q) {
      if (anyRinging() || remChips.length) { T.filter(function (t) { return t.ringing; }).forEach(function (t) { cancel(t.id); }); remChips = []; R.forEach(function (r) { r.ringing = false; }); saveR(); stopRing(); draw(); return { say: 'Quiet.' }; }
      if (/\brest\b/.test(q) || !T.length) return null;                            // (the workout's rest timer: its own rules)
      return { say: cancel(label(q) || '') ? 'Timer stopped.' : 'There is no timer running.' };
    } }, 'help');
    add2({ id: 'note', re: /^(?:please )?(?:take|make|write|jot)(?: down)? (?:a )?note\b|^note\b/, run: function (q, raw) {
      var t = String(raw || q).replace(/^(?:please )?(?:take|make|write|jot)(?: down)? (?:a )?note(?: that| saying| to say)?[:,]?\s*|^note[:,]?\s*/i, '');
      if (!t || t.length < 2) { open('notes'); return { say: 'Here\'s the notebook. What should I write?' }; }
      note(t.charAt(0).toUpperCase() + t.slice(1)); return { say: pick2(['Noted.', 'Written down.', 'Got it. It\'s in the notebook.']) };
    } }, 'help');
    add2({ id: 'remind', re: /^(?:please )?remind me\b/, run: function (q, raw) {
      var t = String(raw || q), s = dur(t), m = /\bat (\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i.exec(t), at = 0;
      if (s) at = Date.now() + s * 1000;
      else if (m) { var d = new Date(), hh = +m[1] % 12 + (/p/i.test(m[3] || '') || (!m[3] && +m[1] < 7) ? 12 : 0); if (/a/i.test(m[3] || '') && +m[1] === 12) hh = 0; d.setHours(hh, +(m[2] || 0), 0, 0); if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1); at = d.getTime(); }
      var what = t.replace(/^(?:please )?remind me\s*(?:to\s*)?/i, '').replace(/\b(?:in|after)\s+[\w\s.-]*?(?:minutes?|mins?|hours?|seconds?|secs?)\b/i, '').replace(/\bat \d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?/i, '').replace(/\s+/g, ' ').trim().replace(/^to\s+/i, '');
      if (!at) { open('reminders'); return { say: 'When? Pick a time here, or say "remind me in 20 minutes to…".' }; }
      var r = remind(what ? what.charAt(0).toUpperCase() + what.slice(1) : 'Reminder', at);
      return { say: r ? 'I\'ll remind you at ' + hm(r.at) + '.' : 'I could not set that.' };
    } }, 'help');
    add2({ id: 'notebook', re: /\b(open|show|see|check)\b.*\b(your |my |the )?(notebook|notes|reminders|memory)\b|\bwhat do you (remember|know) about me\b/, run: function (q) {
      var pg = /remind/.test(q) ? 'reminders' : /memory|remember|know about me/.test(q) ? 'memory' : 'notes'; return { say: 'Here it is.', fn: function () { open(pg); } };
    } }, 'help');
    add2({ id: 'closemenus', re: { test: function (q) { return /\b(close|exit|shut|dismiss|get rid of|hide)\b/.test(q) && /\b(menu|menus|window|windows|popup|pop ?up|settings|console|this|that|it|everything|all|those|them)\b/.test(q) && !/\b(app|sic)\b/.test(q) && !!(kit.menus && kit.menus().length); } }, run: function (q) {
      var all = /\b(all|everything|them|those|menus|windows)\b/.test(q), ms = kit.menus();
      return { say: 'Closing ' + (all && ms.length > 1 ? 'them' : ms[0].name) + '.', plan: kit.closeSteps(all) };
    } }, 'help');
    add2({ id: 'console', re: { test: function (q, raw) { return /\b(open|bring up|launch|pull up|show|start)\b.*\bconsole\b/.test(q) || /\b(run|type|enter)\b.*\s\/[a-z0-9.]+/i.test(raw || ''); } }, run: function (q, raw) {
      var m = /(\/[a-z0-9.]+(?:[=\s]+[^\s].*)?)$/i.exec(String(raw || q).trim()), cmd = m ? m[1].trim() : '';
      if (cmd && /^\/(?:restart|endworkout|deleteuser|exit)\b/i.test(cmd)) return { say: 'That one I leave to you. The console is open.', plan: kit.consoleSteps('') };
      return { say: cmd ? 'Typing it in.' : 'Pulling up the console.', plan: kit.consoleSteps(cmd) };
    } }, 'help');
    add2({ id: 'exitapp', re: /\b(close|exit|quit|shut down|turn off)\b.*\b(the app|sic|this app|app)\b|^(i'?m|im|we'?re) (all )?(done|finished|out)( for (the day|today|now))?$/, run: function () {
      if (!(SIC.native && SIC.native.available())) return { say: 'This is a browser tab, so I can\'t close it. You can, though.' };
      var q = SIC.float && SIC.float.quick && SIC.float.quick.recap && SIC.float.quick.recap();
      if (q && q.count > 0 && !q.done) return { say: 'You\'ve still got a workout going. Finish it first, or close the app yourself.' };
      return { say: pick2(['Alright. See you next time.', 'Later. Go recover.', 'Signing off.']), plan: kit.exitSteps() };
    } }, 'help');
    add2({ id: 'voicepick', re: /\b(change|pick|choose|switch|different|new)\b.*\bvoice\b|\bvoice (options|settings)\b/, run: function () { return { say: 'Pick one. Tap the play button to hear it.', fn: function () { if (SIC.voices) SIC.voices.pick(); } }; } }, 'help');
    add2({ id: 'bugrep', re: /\b(report (a |this |the )?(bug|problem|issue|glitch)|bug report|file a bug|something (is )?broken)\b/, run: function () {
      return { say: 'Opening Report a bug.', plan: [{ at: function () { return document.querySelector('button[title="Settings"]'); }, click: true, after: 500 }, { at: function () { var t = document.querySelector('#sicTiles [data-page="about"]'); return t && kit.visible(t) ? t : null; }, click: true, after: 500 }, { at: function () { return document.querySelector('[data-sb="bugrep"]'); }, click: true, after: 600, alt: function () { try { if (typeof openBugReportModal === 'function') openBugReportModal(); } catch (e) {} } }] };
    } }, 'help');
  });
  function pick2(a) { return a[Math.floor(Math.random() * a.length)]; }

  SIC.timers = { add: add, cancel: cancel, list: list, pick: pick, stopRing: stopRing, clock: clock, dur: dur, label: label, _step: step };
  SIC.notebook = { addPage: function (p) { XP = XP.filter(function (x) { return x.id !== p.id; }); XP.push(p); if (nb) { nb.remove(); nb = null; } }, redraw: function () { redraw(); }, page: function () { return page; }, open: open, close: close, isOpen: isOpen, note: note, remind: remind, remember: remember, forget: forget, summary: summary, whenAt: whenAt,
    notes: function () { return N.slice(); }, reminders: function () { return R.slice(); }, memory: function () { return M.slice(); } };
})();
