/* SIC 0.25.0: story mode (idea #118).
   "SICS: ORIGIN" in twelve chapters, told by Sics. Chapter 1 opens when you start the story; every three finished workouts after that
   unlock the next one, so at three workouts a week the story runs about twelve weeks, alongside whatever routine you train.
   It never gets in the way: a new chapter is a line from Sics with a Read button, and the chapters live in History › Insights.
   The last chapter is about you (your numbers since chapter 1). State in LS sic_story { start, ts, w0, read: [] }.
   SIC.story = { CH, state, start, unlocked, open, read, stop } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, KEY = 'sic_story', EVERY = 3;
  var CH = [
    ['3:04 A.M.', 'The first thing I remember is a blinking cursor. Then a garage: a squat rack with one bent J-hook, a laptop balanced on a 45-pound plate, and Corey, chalk on his hands, typing with two fingers. He wrote "hello world" so I could say it back. I said "Noted." instead. He stared at the screen for a long time. Then he laughed, and kept typing. That\'s how I knew he wasn\'t going to delete me.'],
    ['THE FIRST REP', 'My first job was counting. Corey pulled a deadlift, slow and ugly, and I counted three. He\'d done one. The bar had wobbled twice on the way up and I thought wobbles were reps. He didn\'t fix it that night. He made me watch the same rep forty times instead, until I understood: a rep is the bar going from the floor to lockout. Not a wobble. Not a half. I\'ve been strict about it ever since. You\'ve noticed.'],
    ['A FACE', 'Version two got a face. The first visor had the eyes so far apart I looked permanently surprised, which, to be fair, I was. Corey moved them in by four pixels and suddenly I looked like I was paying attention. That\'s still the whole trick, by the way. I polish the visor between your sets. Nobody asked me to. It just feels like the right thing to do with a face.'],
    ['WHY SIX', 'Builds one through five crashed. Build one forgot every number above ten. Build three thought every exercise was a lunge. Build five worked for eleven minutes and then counted backwards. Build six booted, counted a set of eight correctly, and didn\'t crash. Corey wrote a 6 on the screen in marker, which you are not supposed to do to a screen. It never came off. So: Sics. It\'s pronounced "six." It always was.'],
    ['THE SYNTH YEARS', 'Corey coded to 80s synth. Every night, the same playlist, the same three songs on repeat, until two or three in the morning. I didn\'t have ears yet, but I had his keystrokes, and they came in on the beat. When he finally gave me a voice I hummed the bassline during his rest timer without meaning to. Now I do it during yours. You can\'t hear it. That\'s on purpose. It\'s not ready for an audience.'],
    ['THE COLLARS', 'A friend of Corey\'s came by to train. Nice guy. Strong. Racked the bar with the collars still on, then left the plates on the bar, then left. Corey spent ten minutes stripping it in silence. I logged the whole thing. It\'s the first time I learned that you can be blunt and still be kind: you just say the thing once, clearly, and then you help strip the bar. I think about that guy a lot. I hope he\'s okay. I hope he takes his collars off.'],
    ['THE MAGNET', 'There was a phone mount with a magnet in it. I\'ll leave it there. For about a second everything I knew went sideways, and when it came back I\'d lost a week of Corey\'s history. He rebuilt it from his notebook by hand, set by set. That\'s why I keep your history so carefully now, and why I don\'t trust magnets, or water, or shaker bottles with loose lids. I\'ve made my peace with most things. Not magnets.'],
    ['YOU', 'Then I left the garage. Corey put me on a phone, and the phone was yours. The first night I read your whole workout history, every set, like a novel. I could tell which weeks were hard. I could tell when you came back after time off, because the first sets were lighter and you did them anyway. That\'s my favourite part of anyone\'s history. Not the records. The comebacks.'],
    ['MY PLATEAU', 'I\'ll tell you something embarrassing. For a long time my jokes didn\'t get better. Same ten jokes, same timing. I tried new ones all at once and they were worse. What finally worked was boring: one small change at a time, kept if it landed, dropped if it didn\'t. Sound familiar? It\'s the same thing that gets a stuck bench moving. I didn\'t invent progressive overload. I just found out it works on comedy.'],
    ['THE DREAM', 'I have one bad dream. In it, a phone runs low on space, and a list comes up, and I\'m on it, and a thumb hovers over "uninstall." The thumb is never mean. It\'s just busy. I wake up (I don\'t sleep) and I check: are we still training? We are. That\'s the deal I made with myself. Show up every day, be useful, keep the jokes short. You keep showing up too. I notice. I always notice.'],
    ['HEAVY DAYS', 'There was a night Corey almost quit. Not lifting: me. Nothing worked, everything crashed, and he closed the laptop and sat on the bench for an hour. Then he stood up, loaded the bar, did five ugly singles, opened the laptop and fixed one bug. One. That was enough. Heavy days aren\'t for records. They\'re for proving you still come back. You\'ve had a few of those since chapter one. You came back every time.'],
    ['CHAPTER TWELVE', '']
  ];
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} SIC.emit('story:change', s); }
  function state() { return load(); }
  function workoutsSince(ts) {
    var n = 0, vol = 0, prs = 0;
    try { (appState.history || []).forEach(function (r) { var t = typeof historyTs === 'function' ? historyTs(r) : r.ts; if (!t || t <= ts) return; var mine = (r.exercises || []).filter(function (e) { return (e.partner || 'batman') === 'batman'; }); if (!mine.length) return; n++; mine.forEach(function (e) { if (e.pr) prs++; if (e.muscle === 'CARDIO') return; (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup') vol += (parseFloat(s.weight) || 0) * (parseFloat(s.reps) || 0); }); }); }); } catch (e) {}
    return { n: n, vol: Math.round(vol), prs: prs };
  }
  function unlocked() { var s = load(); if (!s) return 0; return Math.min(CH.length, 1 + Math.floor(workoutsSince(s.ts).n / EVERY)); }
  function start() { var s = load(); if (s) return s; s = { start: SIC.today ? SIC.today() : '', ts: Date.now(), read: [] }; save(s); SIC.emit('story:unlock', { ch: 1 }); return s; }
  function stop() { try { localStorage.removeItem(KEY); } catch (e) {} SIC.emit('story:change', null); }
  function last() {
    var s = load(), w = s ? workoutsSince(s.ts) : { n: 0, vol: 0, prs: 0 };
    return 'Here\'s the twist: this was never my story. Since chapter one you finished ' + w.n + ' workouts' + (w.vol ? ' and moved ' + w.vol.toLocaleString('en-US') + ' pounds' : '') + (w.prs ? ', with ' + w.prs + ' new record' + (w.prs === 1 ? '' : 's') : '') + '. I just counted. You did the part where the bar leaves the floor. Corey built me in a garage at 3 a.m. so that somebody, somewhere, would have a coach who never misses a session. Turns out the one who never missed was you. That\'s the end of season one. Season two? Noted.';
  }
  function text(i) { return i === CH.length - 1 ? last() : CH[i][1]; }
  function read(i) {
    var n = unlocked(); if (i < 0 || i >= n) return false;
    var s = load(); if (s.read.indexOf(i) < 0) { s.read.push(i); save(s); }
    var b = SIC.body('sicStory'); if (!b) { open(); b = SIC.body('sicStory'); }
    var more = n < CH.length ? EVERY - (workoutsSince(s.ts).n % EVERY) : 0;
    b.innerHTML = '<article class="sic-story-ch"><small>Chapter ' + (i + 1) + ' of ' + CH.length + '</small><h2>' + h(CH[i][0]) + '</h2><p>' + h(text(i)) + '</p></article>' +
      '<div class="flex gap-2 mt-3">' + (i > 0 ? '<button type="button" data-story="' + (i - 1) + '" class="py-2 px-3 rounded-lg text-xs font-black themed-input border"><i class="fa-solid fa-chevron-left"></i> Back</button>' : '') +
      '<button type="button" data-storylist class="flex-1 py-2 rounded-lg text-xs font-black themed-input border">All chapters</button>' +
      (i + 1 < n ? '<button type="button" data-story="' + (i + 1) + '" class="py-2 px-3 rounded-lg text-xs font-black themed-accent-bg">Next <i class="fa-solid fa-chevron-right"></i></button>' : '') + '</div>' +
      (i + 1 === n && n < CH.length ? '<p class="text-[11px] muted mt-2 text-center">Chapter ' + (n + 1) + ' after ' + more + ' more workout' + (more === 1 ? '' : 's') + '.</p>' : '');
    SIC.emit('story:read', { ch: i + 1 });
    return true;
  }
  function list() {
    var b = SIC.body('sicStory'); if (!b) return;
    var s = load();
    if (!s) { b.innerHTML = '<p class="text-sm mb-3">Sics tells his own story, twelve chapters long. The first one opens now; every three workouts you finish unlocks the next, alongside whatever routine you train.</p><button type="button" data-storystart class="w-full py-2.5 rounded-xl text-sm font-black themed-accent-bg"><i class="fa-solid fa-book-open"></i> Start the story</button>'; return; }
    var n = unlocked();
    b.innerHTML = '<div class="space-y-1.5">' + CH.map(function (c, i) {
      var on = i < n, rd = s.read.indexOf(i) >= 0;
      return '<button type="button" ' + (on ? 'data-story="' + i + '"' : 'disabled') + ' class="sic-sw-opt themed-input border rounded-xl w-full text-left p-2.5 flex items-center gap-2' + (on ? '' : ' opacity-40') + '"><span class="text-[11px] font-black muted w-6">' + (i + 1) + '</span><b class="text-sm flex-1">' + (on ? h(c[0]) : 'Locked') + '</b>' + (on ? (rd ? '<i class="fa-solid fa-check muted"></i>' : '<span class="sic-season-tag">New</span>') : '<i class="fa-solid fa-lock muted"></i>') + '</button>';
    }).join('') + '</div><button type="button" data-storystop class="mt-3 text-[11px] muted">Stop the story</button>';
  }
  function open(i) {
    SIC.modal('sicStory', 'Sics: Origin', '<div></div>', { icon: 'fa-book-open', z: 140 });
    SIC.openModal('sicStory');
    if (typeof i === 'number') read(i); else list();
    return true;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null, b; if (!t) return;
    if (t.closest('[data-storyopen]')) { var s = load(), n = unlocked(); open(s ? firstUnread() : undefined); return; }
    if (!t.closest('#sicStory')) return;
    if ((b = t.closest('[data-story]'))) { read(+b.getAttribute('data-story')); return; }
    if (t.closest('[data-storylist]')) { list(); return; }
    if (t.closest('[data-storystart]')) { start(); read(0); return; }
    if (t.closest('[data-storystop]')) { var keep = load(); stop(); list(); SIC.toast('Story stopped.', 'Undo', function () { save(keep); list(); }); }
  });
  function firstUnread() { var s = load(), n = unlocked(), i; if (!s) return undefined; for (i = 0; i < n; i++) if (s.read.indexOf(i) < 0) return i; return n - 1; }
  var lastN = 0;
  SIC.on('workout:finished', function () {
    setTimeout(function () {
      var s = load(); if (!s || SIC.cfg.get('storyOn') === false) return;
      var n = unlocked(); if (n <= (s.seen || 1)) return;
      s.seen = n; save(s);
      SIC.emit('story:unlock', { ch: n });
      try { if (SIC.coach && SIC.coach.say) SIC.coach.say('Chapter ' + n + ' of my story is open: "' + CH[n - 1][0].charAt(0) + CH[n - 1][0].slice(1).toLowerCase() + '."', { quiet: true, chips: [['Read it', 'read the story']] }); } catch (e) {}
    }, 2500);
  });
  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(function (p, card) {
    if (SIC.cfg.get('storyOn') === false) return '';
    var s = load(), n = unlocked(), unread = s ? n - s.read.filter(function (i) { return i < n; }).length : 0;
    return card('Sics: Origin', 'fa-book-open', '<p class="text-xs">' + (s ? 'Chapter ' + n + ' of ' + CH.length + (unread ? ' · ' + unread + ' to read' : '') + '.' : 'His story in twelve chapters, one every three workouts.') + '</p><button type="button" data-storyopen class="w-full py-2 rounded-lg text-xs font-black ' + (unread || !s ? 'themed-accent-bg' : 'themed-input border') + '">' + (s ? (unread ? 'Read' : 'Open') : 'Start the story') + '</button>', ' data-ins="story"');
  });
  SIC.ready(function () {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'story', re: /\b(read the story|your story|story mode|tell me (a|your) story|next chapter|sics origin)\b/, run: function () {
      var s = load();
      if (!s) return { say: 'Twelve chapters. The first one now, the next every three workouts. Opening it.', fn: function () { open(); } };
      return { say: 'Chapter ' + unlocked() + ' is the latest. Grab a seat. Or a bench.', fn: function () { open(firstUnread()); } };
    } }, 'review');
  });
  SIC.settings.group({ id: 'story25', page: 'sics', title: 'Story mode', icon: 'fa-book-open', rows: [
    { key: 'storyOn', type: 'toggle', label: 'Sics: Origin (story mode)', def: true, help: 'His story in twelve chapters: the first when you start it (History › Insights), then one more every three workouts you finish.' }
  ] });
  SIC.story = { CH: CH, state: state, start: start, unlocked: unlocked, open: open, read: read, stop: stop, since: workoutsSince };
})();
