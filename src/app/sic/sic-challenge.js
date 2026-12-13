/* SIC 0.22.0: challenges (idea #83).
   Start a 30-day push-up, squat or plank challenge, "12 workouts in 4 weeks" or "100 km this month". Each day has a target; Sics checks in
   once a day, you tick it (or he ticks workouts and cardio for you from your log), and crossing the finish line breaks the tape.
   A missed day doesn't fail you: you have 45 days to tick 30. Stored in LS sic_chal.
   SIC.chal = { CATALOG, state, start, quit, tick, target, progress, open, finish } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5, KEY = 'sic_chal';
  var CATALOG = [
    { id: 'pushup30', name: '30-day push-ups', icon: 'fa-person-praying', unit: 'push-ups', days: 30, window: 45, kind: 'daily', from: 10, to: 50, blurb: 'From 10 to 50 a day. Split them into as many sets as you like.' },
    { id: 'squat30', name: '30-day squats', icon: 'fa-person-walking', unit: 'squats', days: 30, window: 45, kind: 'daily', from: 20, to: 100, blurb: 'Bodyweight squats, 20 a day up to 100. Spread them through the day if you want.' },
    { id: 'plank30', name: '30-day plank', icon: 'fa-stopwatch', unit: 'seconds', days: 30, window: 45, kind: 'daily', from: 20, to: 120, blurb: 'One plank a day, 20 seconds up to two minutes.' },
    { id: 'work12', name: '12 workouts in 4 weeks', icon: 'fa-dumbbell', unit: 'workouts', days: 28, kind: 'total', goal: 12, auto: 'workouts', blurb: 'Three a week for four weeks. Finished workouts count by themselves.' },
    { id: 'km100', name: '100 km this month', icon: 'fa-person-running', unit: 'km', days: 31, kind: 'total', goal: 100, auto: 'km', blurb: 'Run, ride, row or walk 100 km in 31 days. Cardio you log with a distance counts by itself; add the rest here.' }
  ];
  function fmtN(x) { return Math.round(x).toLocaleString('en-US'); }
  function def(id) { return CATALOG.filter(function (c) { return c.id === id; })[0] || null; }
  function today() { return SIC.today ? SIC.today() : new Date().toISOString().slice(0, 10); }
  function dnum(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }
  function dstr(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.active ? s : { active: [], done: [] }; } catch (e) { return { active: [], done: [] }; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} SIC.emit('chal:change', s); }
  function state() { return load(); }
  function find(s, id) { return s.active.filter(function (a) { return a.id === id; })[0] || null; }

  // the target for the next day you tick (daily challenges ramp by how many days you've done, not the calendar)
  function target(a) {
    var c = def(a.id); if (!c) return 0;
    if (c.kind !== 'daily') return c.goal;
    var k = Object.keys(a.log || {}).length, done = a.log && a.log[today()] != null;
    var i = Math.min(c.days - 1, done ? k - 1 : k);
    return Math.round(c.from + (c.to - c.from) * i / (c.days - 1));
  }
  function n(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function autoAmount(a, c) {                                                       // what your own log adds (workouts, cardio km) since the start
    var t0 = dnum(a.start), t1 = t0 + c.days * DAY, tot = 0;
    try {
      (appState.history || []).forEach(function (r) {
        var t = typeof historyTs === 'function' ? historyTs(r) : r.ts; if (!t || t < t0 || t >= t1) return;
        var mine = (r.exercises || []).filter(function (e) { return (e.partner || 'batman') === 'batman'; });
        if (!mine.length) return;
        if (c.auto === 'workouts') tot++;
        if (c.auto === 'volume') mine.forEach(function (e) { if (e.muscle === 'CARDIO') return; (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup') tot += n(s.weight) * n(s.reps); }); });
        if (c.auto === 'prs') mine.forEach(function (e) { if (e.pr) tot++; });
        if (c.auto === 'km') mine.forEach(function (e) { if (e.muscle !== 'CARDIO') return; (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup') tot += n(s.weight) * 1.609; }); });   // (a cardio set keeps miles in weight, minutes in reps)
      });
    } catch (e) { SIC.err(e, 'chal auto'); }
    return tot;
  }
  function progress(a) {
    var c = def(a.id); if (!c) return null;
    var now = dnum(today()), left = Math.max(0, Math.ceil((dnum(a.start) + (c.window || c.days) * DAY - now) / DAY)), dayNo = Math.floor((now - dnum(a.start)) / DAY) + 1;
    if (c.kind === 'daily') {
      var k = Object.keys(a.log || {}).length;
      return { got: k, of: c.days, pct: k / c.days, dayNo: dayNo, left: left, todayDone: a.log && a.log[today()] != null, next: target(a), done: k >= c.days };
    }
    var man = 0; Object.keys(a.log || {}).forEach(function (d) { man += n(a.log[d]); });
    var got = Math.round((man + autoAmount(a, c)) * 10) / 10;
    return { got: got, of: c.goal, pct: Math.min(1, got / c.goal), dayNo: dayNo, left: left, todayDone: false, next: c.goal, done: got >= c.goal };
  }
  function start(id) {
    var c = def(id), s = load(); if (!c) return false;
    if (find(s, id)) return find(s, id);
    if (c.season && !c.live) return false;                                          // a seasonal event only while it's on
    var a = { id: id, start: c.startDate || today(), log: {} }; s.active.push(a); save(s);
    SIC.emit('chal:start', { id: id });
    return a;
  }
  function quit(id) { var s = load(); s.active = s.active.filter(function (a) { return a.id !== id; }); save(s); return true; }
  // log today's amount (daily: the target, or what you did; total: an amount to add)
  function tick(id, amount) {
    var s = load(), a = find(s, id), c = def(id); if (!a || !c) return null;
    if (c.kind === 'daily') a.log[today()] = amount != null ? n(amount) : target(a);
    else a.log[today()] = n(a.log[today()]) + n(amount);
    save(s);
    var p = progress(a);
    if (p.done) finish(id);
    else SIC.emit('chal:tick', { id: id, p: p });
    return p;
  }
  function finish(id) {
    var s = load(), a = find(s, id), c = def(id); if (!a || !c) return false;
    s.active = s.active.filter(function (x) { return x !== a; });
    s.done.push({ id: id, start: a.start, end: today() }); save(s);
    SIC.emit('chal:done', { id: id, name: c.name, total: s.done.length });
    tape(c);
    return true;
  }
  function sweep() {                                                                // finished by the log (auto), or out of time
    var s = load(), out = [];
    s.active.slice().forEach(function (a) {
      var c = def(a.id), p = c && progress(a); if (!p) return;
      if (p.done) { finish(a.id); return; }
      if (p.left <= 0) { var s2 = load(); s2.active = s2.active.filter(function (x) { return x.id !== a.id; }); (s2.missed = s2.missed || []).push({ id: a.id, start: a.start, end: today(), got: p.got }); save(s2); out.push(c.name); }
    });
    return out;
  }

  // ------------------------------------------------------------------ the finish line
  function tape(c) {
    var d = document.createElement('div'); d.className = 'sic-tape'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Challenge finished');
    d.innerHTML = '<div class="sic-tape-l"></div><div class="sic-tape-r"></div><div class="sic-tape-msg"><i class="fa-solid fa-flag-checkered"></i><h2>Finished!</h2><p>' + h(c.name) + '</p><button type="button" data-tapex>Nice</button></div>';
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.classList.add('go'); });
    try { if (SIC.haptic) SIC.haptic('pr'); } catch (e) {}
    var close = function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 400); };
    d.addEventListener('click', close); setTimeout(close, 6500);
    try { if (SIC.coach && SIC.coach.say) SIC.coach.say(pickLine(c), { quiet: true }); } catch (e) {}
  }
  function pickLine(c) { var L = ['Tape broken. ' + c.name + ', done. I\'d high-five you but I\'m mostly visor.', c.name + ': finished. Most people quit around day 9. You are not most people.', 'Done! ' + c.name + '. I\'m putting that on your shelf.']; return L[Math.floor(Math.random() * L.length)]; }

  // ------------------------------------------------------------------ the window
  function ring(p, c) { if (c && c.visual === 'snowball') return '<div class="sic-snowball" aria-hidden="true"><i style="transform:scale(' + (0.25 + 0.75 * Math.min(1, p.pct)).toFixed(2) + ')"></i></div>'; var r = 22, C = 2 * Math.PI * r; return '<svg viewBox="0 0 52 52" class="sic-ch-ring" aria-hidden="true"><circle cx="26" cy="26" r="' + r + '" class="bg"/><circle cx="26" cy="26" r="' + r + '" class="fg" stroke-dasharray="' + (C * p.pct).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>'; }
  function dots(a, c) { var t0 = dnum(a.start), o = ''; for (var i = 0; i < (c.window || c.days); i++) { var d = dstr(t0 + i * DAY); o += '<i class="' + (a.log[d] != null ? 'on' : d === today() ? 'now' : '') + '"></i>'; } return '<div class="sic-ch-dots" aria-hidden="true">' + o + '</div>'; }
  function draw() {
    var b = SIC.body('sicChal'); if (!b) return;
    var s = load(), act = s.active.map(function (a) { return { a: a, c: def(a.id), p: progress(a) }; }).filter(function (x) { return x.c; });
    var free = CATALOG.filter(function (c) { return !find(s, c.id) && (!c.season || (c.live && !s.done.some(function (d) { return d.id === c.id; }))); });
    b.innerHTML = (act.length ? act.map(function (x) {
      var c = x.c, p = x.p;
      return '<div class="themed-input border rounded-xl p-3 mb-2" data-chal="' + c.id + '"><div class="flex items-center gap-3">' + ring(p, c) + '<div class="flex-1"><b class="text-sm">' + h(c.name) + '</b>' + (c.season ? ' <span class="sic-season-tag">Limited time</span>' : '') + '<span class="block text-[11px] muted">' +
        (c.kind === 'daily' ? p.got + ' of ' + p.of + ' days · ' + p.left + ' days left' : fmtN(p.got) + ' of ' + fmtN(p.of) + ' ' + c.unit + ' · ' + p.left + ' days left') + '</span></div></div>' +
        (c.kind === 'daily' ? dots(x.a, c) : '') +
        '<div class="flex gap-2 mt-2">' + (c.kind === 'daily'
          ? (p.todayDone ? '<span class="flex-1 text-xs font-black themed-accent-text py-2"><i class="fa-solid fa-check"></i> Today done (' + x.a.log[today()] + ' ' + c.unit + ')</span>' : '<button type="button" data-chtick="' + c.id + '" class="flex-1 py-2 rounded-lg text-xs font-black themed-accent-bg">Done: ' + p.next + ' ' + c.unit + '</button><button type="button" data-chother="' + c.id + '" class="py-2 px-3 rounded-lg text-xs font-black themed-input border">Other amount</button>')
          : c.auto === 'volume' || c.auto === 'prs' ? '<span class="flex-1 text-[11px] muted py-2">' + h(c.how || 'Your workouts count by themselves.') + '</span>' : (c.auto === 'km' ? '<button type="button" data-chother="' + c.id + '" class="flex-1 py-2 rounded-lg text-xs font-black themed-accent-bg">Add km</button>' : '<span class="flex-1 text-[11px] muted py-2">Finished workouts count by themselves.</span>')) +
        '<button type="button" data-chquit="' + c.id + '" class="py-2 px-3 rounded-lg text-xs muted" aria-label="Stop ' + h(c.name) + '"><i class="fa-solid fa-xmark"></i></button></div></div>';
    }).join('') : '<p class="text-xs muted mb-2">No challenge running. Pick one: Sics checks in once a day.</p>') +
      (free.length ? '<div class="text-[11px] font-black uppercase tracking-wide muted mt-3 mb-1">Start one</div>' + free.map(function (c) {
        return '<button type="button" data-chstart="' + c.id + '" class="sic-sw-opt themed-input border rounded-xl w-full text-left p-2.5 mb-1.5"><b class="text-sm"><i class="fa-solid ' + c.icon + ' themed-accent-text"></i> ' + h(c.name) + '</b><span class="block text-[11px] muted">' + h(c.blurb) + '</span></button>';
      }).join('') : '') +
      (s.done.length ? '<p class="text-[11px] muted mt-3"><i class="fa-solid fa-flag-checkered"></i> Finished so far: ' + s.done.length + '</p>' : '');
  }
  function open() { sweep(); SIC.modal('sicChal', 'Challenges', '<div></div>', { icon: 'fa-flag-checkered', z: 140 }); SIC.openModal('sicChal'); draw(); return true; }
  function askAmount(id) {
    var c = def(id); if (!c || typeof showCustomDialog !== 'function') return;
    showCustomDialog({ title: c.name, message: c.kind === 'daily' ? 'How many ' + c.unit + ' today?' : 'How many ' + c.unit + ' to add?', showInput: true, inputDefault: '', confirmText: 'Log it', onConfirm: function (v) {
      v = parseFloat(v); if (!isFinite(v) || v <= 0) return; tick(id, v); draw();
    } });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-chopen]')) { open(); return; }
    var b;
    if ((b = t.closest('[data-chstart]'))) { var c = def(b.getAttribute('data-chstart')); start(c.id); draw(); SIC.toast(c.season ? c.name + ': you\'re in. ' + c.how : c.name + ' started. Day 1: ' + (c.kind === 'daily' ? c.from + ' ' + c.unit : c.goal + ' ' + c.unit + ' to go') + '.'); return; }
    if ((b = t.closest('[data-chtick]'))) { tick(b.getAttribute('data-chtick')); draw(); return; }
    if ((b = t.closest('[data-chother]'))) { askAmount(b.getAttribute('data-chother')); return; }
    if ((b = t.closest('[data-chquit]'))) { var id = b.getAttribute('data-chquit'), keep = find(load(), id); quit(id); draw(); SIC.toast('Challenge stopped.', 'Undo', function () { var s = load(); if (keep && !find(s, id)) { s.active.push(keep); save(s); draw(); } }); }
  });

  // ------------------------------------------------------------------ Sics checks in once a day, Insights card, settings
  function checkIn() {
    if (SIC.cfg.get('chalCheckin') === false || SIC.cfg.get('chalSaid') === today() || new Date().getHours() < 7) return false;
    var s = load(), due = s.active.map(function (a) { return { a: a, c: def(a.id), p: progress(a) }; }).filter(function (x) { return x.c && x.c.kind === 'daily' && !x.p.todayDone; })[0];
    if (!due) return false;
    var d = $('sicCoach'); if (!d || d.classList.contains('hidden') || !SIC.coach || !SIC.coach.say) return false;
    SIC.cfg.set('chalSaid', today());
    SIC.coach.say(due.c.name + ', day ' + (due.p.got + 1) + ' of ' + due.p.of + ': ' + due.p.next + ' ' + due.c.unit + ' today. Done yet?', { quiet: true, chips: [['Done', 'challenge done'], ['Show me', 'my challenges']] });
    return true;
  }
  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(function (p, card) {
    if (SIC.cfg.get('chalOn') === false) return '';
    var s = load(), act = s.active.map(function (a) { return { c: def(a.id), p: progress(a) }; }).filter(function (x) { return x.c; });
    return card('Challenges', 'fa-flag-checkered', (act.length ? act.map(function (x) { return '<p class="text-xs"><b>' + h(x.c.name) + '</b>: ' + (x.c.kind === 'daily' ? x.p.got + ' of ' + x.p.of + ' days' : x.p.got + ' of ' + x.p.of + ' ' + x.c.unit) + '</p>'; }).join('') : '<p class="text-xs muted">Push-ups, squats, a plank, 12 workouts or 100 km. Sics checks in once a day.</p>') +
      '<button type="button" data-chopen class="w-full py-2 rounded-lg text-xs font-black themed-input border">' + (act.length ? 'Open' : 'Start one') + '</button>', ' data-ins="chal"');
  });
  SIC.on('workout:finished', function () { setTimeout(sweep, 300); });
  if (SIC.ai && SIC.ai.more && SIC.ai.more.context) SIC.ai.more.context(function () {
    var s = load(); if (!s.active.length) return '';
    return 'CHALLENGES RUNNING (the person started them in SIC; "challenge done" ticks today): ' + s.active.map(function (a) { var c = def(a.id), p = c && progress(a); return c ? c.name + ' ' + (c.kind === 'daily' ? p.got + '/' + p.of + ' days, today ' + (p.todayDone ? 'done' : p.next + ' ' + c.unit + ' to do') : p.got + '/' + p.of + ' ' + c.unit) + ', ' + p.left + ' days left' : ''; }).join('; ') + '.';
  });
  SIC.ready(function () {
    sweep();
    setTimeout(checkIn, 11000);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'chaldone', re: /\b(challenge done|did (my|the|today'?s) (push ?ups|squats|plank)|(push ?ups|squats|plank) (are |is )?done)\b/, run: function (q) {
      var s = load(), a = s.active.filter(function (x) { var c = def(x.id); return c && c.kind === 'daily' && (!/push|squat|plank/.test(q) || new RegExp(c.id.replace(/\d+$/, '').replace('pushup', 'push ?up')).test(q)) && !progress(x).todayDone; })[0];
      if (!a) return { say: s.active.length ? 'Nothing left to tick today. Nice.' : 'There\'s no challenge running. Want to start one?', fn: s.active.length ? null : function () { open(); } };
      var c = def(a.id), amt = target(a), p = tick(a.id);
      return { say: p && p.done ? 'That\'s the last one!' : 'Logged: ' + amt + ' ' + c.unit + '. Day ' + p.got + ' of ' + p.of + '. Tomorrow: ' + p.next + '.' };
    } }, 'review');
    add({ id: 'chal', re: /\b(challenges?|30 ?day|push ?up challenge|squat challenge|plank challenge)\b/, run: function () { var s = load(); return { say: s.active.length ? s.active.length + ' challenge' + (s.active.length === 1 ? '' : 's') + ' running. Here they are.' : 'Pick one and I\'ll check in once a day.', fn: function () { open(); } }; } }, 'review');
  });
  SIC.settings.group({ id: 'chal22', page: 'coaching', title: 'Challenges', icon: 'fa-flag-checkered', rows: [
    { key: 'chalOn', type: 'toggle', label: 'Challenges card in Insights', def: true, help: '30-day push-ups, squats or plank, 12 workouts in 4 weeks, 100 km in a month. A missed day doesn\'t fail you: you have 45 days to tick 30.' },
    { key: 'chalCheckin', type: 'toggle', label: 'Sics checks in once a day', def: true, help: 'After 7 AM, if today isn\'t ticked yet, he asks once.' },
    { id: 'chalOpen', type: 'button', label: 'Your challenges', btn: 'Open' }
  ] });
  SIC.settings.action('chalOpen', function () { open(); });
  SIC.chal = { CATALOG: CATALOG, state: state, start: start, quit: quit, tick: tick, target: target, progress: progress, open: open, finish: finish, sweep: sweep, checkIn: checkIn };
})();
