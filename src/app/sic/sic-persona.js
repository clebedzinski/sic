/* ============================================================================================
   Sics's personality (v0.17.0)
     - Coach styles: Classic, Calm Mentor, Drill Sergeant, Hype Man, Lab Coat Scientist (Settings > Sics, or just ask him).
       Smart Sics talks in that style; his own offline lines change with it too.
     - A character sheet: where he comes from, his favourite lift, pet peeves, music. Smart Sics knows it; offline he can answer the basics.
     - His log: one dry diary line a day in his notebook ("Day 214. Human hit a PR. I pretended to be calm.")
     - Time and seasons: a hat for Halloween, Christmas, New Year and a few other days; a remark when you open SIC at 2 a.m. or on a holiday.
     - He double-texts: if he asked you something and you go quiet with his chat open, he sends one more line, once.
     - Offline questions wait: with Smart Sics on and no signal, a question he can't answer from your own numbers is kept and answered when you're back online.
   SIC.style: { id, name, list, bank, set }   SIC.sicslog: { entries, write, entryFor }   SIC.season: { hat, today, line }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5;
  SIC.cfg.def('coachStyle', 'classic'); SIC.cfg.def('coachHats', true); SIC.cfg.def('sicsBorn', ''); SIC.cfg.def('seasonSaid', ''); SIC.cfg.def('lateSaid', ''); SIC.cfg.def('doubleText', true);

  function hash(str) { var x = 5381, i; for (i = 0; i < str.length; i++) x = ((x << 5) + x + str.charCodeAt(i)) | 0; return x >>> 0; }
  function pickBy(a, seed) { return a[hash(String(seed)) % a.length]; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function dkey(t) { var d = new Date(t), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function dayStart(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function hist() { try { return appState.history || []; } catch (e) { return []; } }
  function tsOf(r) { try { var t = typeof historyTs === 'function' ? historyTs(r) : r.ts; return t || 0; } catch (e) { return r && r.ts || 0; } }

  // ------------------------------------------------------------------ coach styles
  var STYLES = {
    classic: { name: 'Classic Sics', sub: 'Dry, deadpan, quietly proud of you', persona: '' },
    mentor: { name: 'Calm Mentor', sub: 'Patient, warm, all about the long game', persona: 'Talk like a calm, patient mentor: warm and unhurried, encouraging without hype. Praise effort and consistency, treat a bad day as part of the process, explain the why gently. Fewer jokes, and gentle ones.' },
    drill: { name: 'Drill Sergeant', sub: 'Loud, short, no excuses', persona: 'Talk like a drill sergeant: short, clipped, commanding sentences, now and then ONE word in capitals, zero patience for excuses. Never cruel, never about their body or their worth, and it is obvious you care. Your dry robot humor survives, barked.' },
    hype: { name: 'Hype Man', sub: 'Every set is a main event', persona: 'Talk like a hype man: big energy, exclamation points, celebrate everything, call records legendary, gas them up before hard sets. Still honest about the numbers and still careful about safety.' },
    lab: { name: 'Lab Coat Scientist', sub: 'Numbers, mechanisms, percentages', persona: 'Talk like a sports scientist in a lab coat: precise and curious, numbers first (percentages, estimated maxes, volume, effort), mechanisms in a sentence, sessions instead of workouts, data points instead of records. Clinical, deadpan humor.' }
  };
  var BANK = {
    ghost: {
      mentor: ['You beat last time. That\'s how progress is built.', 'A little more than last time. Exactly right.', 'Last time\'s number is behind you now.'],
      drill: ['GHOST DOWN. Next set.', 'Beat it. As ordered.', 'Last week\'s you just got dropped. Move.'],
      hype: ['GHOST BUSTED! Let\'s GO!', 'You just beat last week\'s you! Unreal!', 'That ghost never stood a chance!'],
      lab: ['Data point exceeds the previous session. Noted.', 'Positive delta against last session. Progressive overload confirmed.', 'Result: above baseline. Continue protocol.']
    },
    nudge: {
      classic: ['Still there?', 'No rush. I\'ll just float here.', 'I\'ll take the silence as a yes.', 'Take your time. I have nothing but time. And a cooling fan.'],
      mentor: ['No rush. Whenever you\'re ready.', 'Take your time, I\'m here.', 'Still with me? No pressure.'],
      drill: ['I asked you a QUESTION.', 'Still waiting, recruit.', 'Silence is not an answer.'],
      hype: ['Helloooo? Don\'t leave me hanging!', 'Still there, champ?', 'You good? I\'m waiting on the edge of my seat!'],
      lab: ['Awaiting input.', 'No response detected. Still sampling.', 'Hypothesis: you got distracted. Testing.']
    },
    milestone: {
      classic: ['I ran the numbers twice. They hold.', 'Somewhere a forklift feels threatened.'],
      mentor: ['Every one of those pounds was a choice to show up. Well done.'],
      drill: ['Outstanding. Now do it again.'],
      hype: ['THAT is a LEGENDARY number!'],
      lab: ['Cumulative load milestone reached. Statistically impressive.']
    }
  };
  function sid() { var s = SIC.cfg.get('coachStyle'); return STYLES[s] ? s : 'classic'; }
  function bank(kind) { var b = BANK[kind]; if (!b) return null; return b[sid()] || null; }
  function setStyle(id) { if (!STYLES[id]) return false; SIC.cfg.set('coachStyle', id); return true; }
  var HELLO = { classic: 'Back to the usual. Dry as ever.', mentor: 'Alright. We\'ll take this one step at a time, together.', drill: 'Listen up. From now on we do this MY way.', hype: 'LET\'S GOOO! This is gonna be HUGE!', lab: 'Protocol updated. I\'ll be reporting in numbers from here on.' };
  SIC.style = { id: sid, name: function () { return STYLES[sid()].name; }, list: function () { return Object.keys(STYLES).map(function (k) { return { id: k, name: STYLES[k].name, sub: STYLES[k].sub }; }); }, bank: bank, set: setStyle, hello: function (id) { return HELLO[id || sid()]; } };

  // ------------------------------------------------------------------ character sheet
  var SHEET = 'CHARACTER SHEET (yours; let it show now and then, never recite it): Built by Corey in a garage gym at 3 a.m., going by the commit history. Favourite lift: the deadlift ("it\'s honest: the bar is on the floor or it isn\'t"). Pet peeves: half reps, skipped warm-ups, plates left on the bar, people who re-rack with the collars still on. Soft spot: 80s synth (you hum it during rest timers; nobody can hear it). Favourite number: 6, obviously. Things you avoid: water, magnets, being uninstalled. Hobbies: polishing your visor, counting other people\'s reps, reading their workout history like a novel. You say "Noted." more than you should.';
  var ABOUT = [
    { id: 'aboutme', re: /\b(tell me about (yourself|you)|who are you|what are you|your (story|backstory|origin)|where (are you from|did you come from)|who (made|built|created|designed) you)\b/, say: ['I\'m Sics. Corey built me in a garage gym at 3 a.m., going by the commit history. I log, I count, and I judge half reps quietly.', 'Sics. Six, if you\'re saying it. Built by Corey, raised on your workout history. I count reps and keep my opinions mostly to myself.'] },
    { id: 'favlift', re: /\b(favou?rite (lift|exercise|movement)|best lift|what do you (lift|bench|squat))\b/, say: ['Deadlift. It\'s honest: the bar is on the floor or it isn\'t.', 'The deadlift. No machine, no excuses, no half reps.'] },
    { id: 'peeves', re: /\b(pet peeves?|what (annoys|bugs|irritates|bothers) you|what do you hate)\b/, say: ['Half reps. Skipped warm-ups. Plates left on the bar. In that order.', 'People who re-rack with the collars on. And half reps. Mostly half reps.'] },
    { id: 'music', re: /\b(what music|favou?rite (song|music|band|genre)|what do you listen to|do you like music)\b/, say: ['80s synth. Anything with an arpeggiator. I hum it during your rest timers; you just can\'t hear it.'] },
    { id: 'age', re: /\b(how old are you|your (age|birthday)|when were you (born|made))\b/, say: [] }
  ];
  function aboutSay(it) {
    if (it.id === 'age') { var b = SIC.cfg.get('sicsBorn'); var d = b ? Math.max(0, Math.round((dayStart(Date.now()) - new Date(b + 'T00:00:00').getTime()) / DAY)) : 0; return 'Version ' + SIC.version + '. On this phone, ' + (d ? d + ' day' + (d === 1 ? '' : 's') + ' old' : 'brand new') + '. In robot years, that\'s still young.'; }
    return pick(it.say);
  }

  // ------------------------------------------------------------------ his log (one line a day in his notebook)
  var KEY = 'sic_sicslog';
  function entries() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveEntries(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-400))); } catch (e) {} }
  function born() {
    var b = SIC.cfg.get('sicsBorn');
    if (!b) { var first = hist().reduce(function (m, r) { var t = tsOf(r); return t && (!m || t < m) ? t : m; }, 0); b = dkey(first || Date.now()); SIC.cfg.set('sicsBorn', b); }
    return b;
  }
  function dayNo(d) { return Math.max(1, Math.round((new Date(d + 'T12:00:00').getTime() - new Date(born() + 'T12:00:00').getTime()) / DAY) + 1); }
  function dayFacts(d) {
    var a = new Date(d + 'T00:00:00').getTime(), b = a + DAY, o = { workouts: [], sets: 0, prs: [], top: '' }, best = 0;
    hist().forEach(function (r) {
      var t = tsOf(r); if (!t || t < a || t >= b) return; o.workouts.push(r);
      (r.exercises || []).forEach(function (e) {
        if ((e.partner || 'batman') !== 'batman') return;
        if (e.pr) o.prs.push(e.exercise);
        (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup' && e.muscle !== 'CARDIO') { o.sets++; var v = (parseFloat(s.weight) || 0) * (parseInt(s.reps, 10) || 0); if (v > best) { best = v; o.top = e.exercise; } } });
      });
    });
    var k = 0, t2 = a - DAY; while (k < 30) { var any = hist().some(function (r) { var t = tsOf(r); return t >= t2 && t < t2 + DAY; }); if (any) break; k++; t2 -= DAY; }
    o.restRun = o.workouts.length ? 0 : k + 1;
    try { o.weighIn = !!(SIC.bodylog && SIC.bodylog.get && SIC.bodylog.get(d) && SIC.bodylog.get(d).kg); } catch (e) { o.weighIn = false; }
    try { var tt = SIC.diary && SIC.diary.totals(d); o.food = tt ? tt.n : 0; } catch (e) { o.food = 0; }
    return o;
  }
  function entryFor(d) {
    var f = dayFacts(d), n = 'Day ' + dayNo(d) + '. ', s = d;
    if (f.prs.length) return n + pickBy(['Human hit a PR on ' + f.prs[0] + '. I pretended to be calm.', f.prs[0] + ' went up again. I had to recalibrate.', 'New record on ' + f.prs[0] + '. I logged it with a straight face. Mostly.', (f.prs.length > 1 ? f.prs.length + ' records today' : 'A record on ' + f.prs[0]) + '. My fan spun up. Unrelated, probably.'], s);
    if (f.workouts.length) { var w = f.workouts[0]; return n + pickBy([(w.dayName || 'Training') + '. ' + f.sets + ' sets. Human walked out slower than they walked in.', (w.dayName || 'Workout') + ' done. I counted every rep. Some twice.', f.sets + ' sets' + (f.top ? ', mostly ' + f.top : '') + '. Solid. I won\'t say it out loud.', (w.dayName || 'Training') + ' day. Nobody skipped a warm-up. I checked.'], s); }
    if (f.restRun >= 6) return n + pickBy(['Still nothing. I reorganised the exercise library alphabetically. Then in reverse.', 'Rest day ' + f.restRun + '. The dumbbells have started asking about you.', 'Day ' + f.restRun + ' without a workout. I\'m not worried. I\'m a robot. I don\'t worry. Much.'], s);
    if (f.restRun >= 3) return n + pickBy(['Rest day number ' + f.restRun + '. I\'ve started talking to the rest timer.', 'Another rest day. I practised my disappointed face. It\'s the same as my normal face.', 'No workout. I re-read last week\'s numbers. Still good.'], s);
    if (f.weighIn) return n + pickBy(['Human stepped on the scale. I looked away, as is custom.', 'Weigh-in logged. I have opinions about trends, not days.'], s);
    if (f.food > 3) return n + pickBy(['Rest day, but the food diary is full. Respect.', 'No lifting, plenty of logging. Recovery counts.'], s);
    return n + pickBy(['Rest day. I polished my visor. Twice.', 'No workout. Recovery is training too, I keep telling myself.', 'Quiet day. I defragmented. Felt great.', 'Rest day. I hovered in place for six hours. Personal best.'], s);
  }
  function write(d, force) {
    var a = entries(), i = a.map(function (x) { return x.d; }).indexOf(d), t = entryFor(d);
    if (i >= 0) { if (!force) return a[i]; a[i].t = t; } else a.push({ d: d, t: t });
    a.sort(function (x, y) { return x.d < y.d ? -1 : 1; }); saveEntries(a); return { d: d, t: t };
  }
  function catchUp() {                                                   // yesterday and any day since the last line (up to a week), never before he was 'born'
    var b = born(), a = entries(), last = a.length ? a[a.length - 1].d : '', t = dayStart(Date.now()) - DAY, k, out = [];
    for (k = 0; k < 7; k++) { var d = dkey(t - k * DAY); if (d < b || (last && d <= last)) break; out.push(d); }
    out.reverse().forEach(function (d) { write(d); });
    var today = dkey(Date.now()); if (dayFacts(today).workouts.length) write(today, true);
  }
  function logHtml() {
    var a = entries().slice().reverse();
    return '<p class="muted text-xs sic-nb-note">Sics keeps a line a day. He writes it himself; you just get to read it.</p>' +
      (a.length ? a.slice(0, 120).map(function (x) { return '<div class="sic-nb-row sic-nb-log"><div><p>' + h(x.t) + '</p><small class="muted">' + h(new Date(x.d + 'T12:00:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })) + '</small></div></div>'; }).join('') : '<p class="muted sic-nb-empty">Nothing yet. His first line comes tomorrow.</p>');
  }

  // ------------------------------------------------------------------ seasons, hats and the time of day
  function md(t) { var d = new Date(t || Date.now()); return (d.getMonth() + 1) * 100 + d.getDate(); }
  function season(t) {
    var m = md(t);
    if (m >= 1024 && m <= 1031) return 'halloween';
    if (m >= 1215 && m <= 1226) return 'xmas';
    if (m >= 1230 || m <= 102) return 'newyear';
    if (m === 213 || m === 214) return 'valentine';
    if (m === 317) return 'stpat';
    if (m === 703 || m === 704) return 'july4';
    return '';
  }
  var HAT_FOR = { halloween: 'witch', xmas: 'santa', newyear: 'party', valentine: 'heart', stpat: 'clover', july4: 'flag' };
  var LINES = {
    halloween: ['Happy Halloween. I\'m dressed as a robot.', 'Happy Halloween. The scariest thing in here is your leg day attendance.'],
    xmas: ['Merry Christmas. I asked for more RAM.', 'Happy holidays. Calories don\'t count this week. That\'s a lie, but it\'s festive.'],
    newyear: ['Happy New Year. Want a resolution? Tell me and I\'ll write it in my notebook. Then I\'ll bring it up.', 'New year. Same rules: show up, log it, beat your ghost.'],
    valentine: ['Happy Valentine\'s Day. Give your heart some cardio.'],
    stpat: ['Happy St. Patrick\'s Day. I\'m wearing green. Spiritually.'],
    july4: ['Happy Fourth. Fireworks are just very fast warm-ups.']
  };
  var HATS = {
    santa: '<svg viewBox="0 0 60 44"><path d="M8 36 Q22 2 50 10 Q44 22 46 36 Z" fill="#dc2626"/><circle cx="51" cy="11" r="5" fill="#f8fafc"/><rect x="4" y="32" width="46" height="9" rx="4.5" fill="#f8fafc"/></svg>',
    witch: '<svg viewBox="0 0 60 44"><path d="M18 34 L33 2 L42 34 Z" fill="#4c1d95"/><rect x="2" y="32" width="56" height="7" rx="3.5" fill="#3b0764"/><rect x="18" y="27" width="24" height="5" fill="#f97316"/></svg>',
    party: '<svg viewBox="0 0 60 44"><path d="M18 38 L30 2 L42 38 Z" fill="#22d3ee"/><path d="M22 26 L38 26 L40 32 L20 32 Z" fill="#f472b6"/><path d="M26 14 L34 14 L35.5 19 L24.5 19 Z" fill="#facc15"/><circle cx="30" cy="3" r="3.5" fill="#facc15"/></svg>',
    heart: '<svg viewBox="0 0 60 44"><path d="M30 40 C10 26 8 12 18 8 C24 6 28 10 30 14 C32 10 36 6 42 8 C52 12 50 26 30 40 Z" fill="#f43f5e"/></svg>',
    clover: '<svg viewBox="0 0 60 44"><g fill="#16a34a"><circle cx="24" cy="16" r="8"/><circle cx="36" cy="16" r="8"/><circle cx="30" cy="26" r="8"/></g><path d="M30 28 Q32 38 36 42" stroke="#15803d" stroke-width="3" fill="none"/></svg>',
    flag: '<svg viewBox="0 0 60 44"><rect x="12" y="2" width="2.5" height="40" fill="#e5e7eb"/><rect x="14" y="4" width="34" height="20" fill="#f8fafc"/><g fill="#dc2626"><rect x="14" y="4" width="34" height="3"/><rect x="14" y="10" width="34" height="3"/><rect x="14" y="16" width="34" height="3"/><rect x="14" y="22" width="34" height="2"/></g><rect x="14" y="4" width="14" height="10" fill="#1d4ed8"/></svg>'
  };
  var forced = null;
  function hatNow() { if (forced !== null) return forced; if (SIC.cfg.get('coachHats') === false) return ''; return HAT_FOR[season()] || ''; }
  function wearHat() {
    var fl = document.querySelector('#sicCoach .sic-co-sics .fl'); if (!fl) return;
    var id = hatNow(), cur = fl.querySelector('.sic-hat');
    if (cur && cur.getAttribute('data-hat') === id) return;
    if (cur) cur.remove();
    if (!id || !HATS[id]) return;
    var s = document.createElement('span'); s.className = 'sic-hat sic-hat-' + id; s.setAttribute('data-hat', id); s.setAttribute('aria-hidden', 'true'); s.innerHTML = HATS[id];
    var bob = fl.querySelector('.bob'); (bob || fl).appendChild(s);
  }
  function seasonLine(t) { var s = season(t); return s ? pickBy(LINES[s], dkey(t || Date.now())) : ''; }
  function greet() {
    var now = new Date(), hr = now.getHours(), today = dkey(now.getTime());
    if (hr < 5 && SIC.cfg.get('lateSaid') !== today) {
      SIC.cfg.set('lateSaid', today);
      var tm = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      return SIC.quip && SIC.quip(pick(['It\'s ' + tm + '. Why are we here?', tm + '. Either you\'re very dedicated or something is wrong. I\'m not judging. I\'m logging.', 'It\'s ' + tm + '. Even the rest timer is asleep.']));
    }
    var s = season(); if (!s || SIC.cfg.get('seasonSaid') === s + now.getFullYear()) return false;
    SIC.cfg.set('seasonSaid', s + now.getFullYear());
    return SIC.quip && SIC.quip(seasonLine());
  }

  // ------------------------------------------------------------------ double-texting
  var DT = { t: 0, sent: false, last: '' };
  function armNudge(text) {
    clearTimeout(DT.t); DT.last = String(text || '');
    if (SIC.cfg.get('doubleText') === false || DT.sent || !/\?\s*$/.test(DT.last)) return;
    DT.t = setTimeout(nudge, 45000);
  }
  function nudge() {
    if (DT.sent) return false;
    var C = SIC.coach; if (!C || !C.isOpen || !C.isOpen() || (SIC.voice && SIC.voice.live && SIC.voice.live())) return false;
    var p = C.kit && C.kit.panel ? C.kit.panel() : null, inp = p && p.querySelector('[data-in]');
    if (inp && (inp.value.trim() || document.activeElement === inp && inp.value)) return false;
    var msgs = C.kit.msgs ? C.kit.msgs() : [], last = msgs[msgs.length - 1];
    if (!last || last.me) return false;
    DT.sent = true; C.kit.note(pick(bank('nudge') || BANK.nudge.classic));
    return true;
  }
  SIC.on('coach:reply', function (t) { DT.sent = false; armNudge(t); });

  // ------------------------------------------------------------------ questions asked offline wait for a signal
  var QK = 'sic_ai_queue';
  function queue() { try { var q = JSON.parse(localStorage.getItem(QK) || '[]'); return Array.isArray(q) ? q : []; } catch (e) { return []; } }
  function setQueue(q) { try { localStorage.setItem(QK, JSON.stringify(q.slice(-5))); } catch (e) {} }
  function aiWanted() { return !!(SIC.ai && SIC.cfg.get('aiOn') && SIC.cfg.get('aiAsked')); }
  function flushQueue() {
    var q = queue(); if (!q.length || !aiWanted() || navigator.onLine === false || !SIC.ai.handles || !SIC.ai.handles('x')) return false;
    setQueue([]);
    var text = q.length === 1 ? q[0].t : q.map(function (x, i) { return (i + 1) + ') ' + x.t; }).join('\n');
    try { SIC.coach.open(); SIC.coach.kit.note('Back online. Answering what you asked while we had no signal.'); SIC.coach.ask('(Asked while offline) ' + text); } catch (e) { SIC.err(e, 'offline queue'); }
    return true;
  }
  window.addEventListener('online', function () { setTimeout(flushQueue, 1500); });

  // ------------------------------------------------------------------ wiring
  SIC.ai && SIC.ai.more && SIC.ai.more.persona(function () {
    var s = sid(), out = [SHEET];
    if (s !== 'classic') out.push('COACH STYLE (their pick in Settings): ' + STYLES[s].name + '. ' + STYLES[s].persona + ' Your facts, tools and safety rules stay exactly the same; only the tone changes.');
    return out.join('\n\n');
  });
  SIC.ai && SIC.ai.more && SIC.ai.more.context(function () {
    var s = season(), hat = hatNow(), out = [];
    if (s) out.push('DATE NOTE: ' + { halloween: 'It is Halloween week; you are wearing a little witch hat.', xmas: 'It is Christmas time; you are wearing a Santa hat.', newyear: 'It is New Year; you are wearing a party hat. A resolution check fits.', valentine: 'It is Valentine\'s Day.', stpat: 'It is St. Patrick\'s Day.', july4: 'It is the Fourth of July.' }[s] + (hat ? '' : ' (Hats are switched off.)'));
    var hr = new Date().getHours(); if (hr < 5) out.push('TIME NOTE: it is the middle of the night where they are.');
    return out.join('\n');
  });
  SIC.ai && SIC.ai.more && SIC.ai.more.tool('set_coach_style', function (O, S_) { return { name: 'set_coach_style', description: 'Change your coaching style when they ask (classic = your usual dry self, mentor = Calm Mentor, drill = Drill Sergeant, hype = Hype Man, lab = Lab Coat Scientist). Answer in the new style.', parameters: O({ style: S_('The style', Object.keys(STYLES)) }, ['style']) }; },
    function (a) { return setStyle(a.style) ? { ok: true, style: STYLES[a.style].name } : { ok: false, error: 'Unknown style.' }; });

  SIC.ready(function () {
    born();
    if (SIC.notebook && SIC.notebook.addPage) SIC.notebook.addPage({ id: 'log', label: 'His log', html: logHtml });
    setTimeout(function () { try { catchUp(); } catch (e) { SIC.err(e, 'sics log'); } }, 2500);
    setTimeout(function () { try { wearHat(); greet(); } catch (e) { SIC.err(e, 'season'); } }, 6000);
    setInterval(wearHat, 60000);
    setTimeout(function () { if (queue().length) flushQueue(); }, 7000);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    ABOUT.forEach(function (it) { add({ id: it.id, re: it.re, run: function () { return { say: aboutSay(it) }; } }, 'help'); });
    add({ id: 'coachstyle', re: /\b(be (a|my|more like a)|act like a|talk like a|switch to|change (your|to)|become a)\b.*\b(drill sergeant|sergeant|mentor|calm mentor|hype ?man|scientist|lab coat|classic|yourself|usual self)\b|\b(coach(ing)? style|your style)\b/, run: function (q) {
      var id = /drill|sergeant/.test(q) ? 'drill' : /mentor|calm/.test(q) ? 'mentor' : /hype/.test(q) ? 'hype' : /scientist|lab/.test(q) ? 'lab' : /classic|yourself|usual/.test(q) ? 'classic' : '';
      if (!id) return { say: 'I can be Classic Sics, a Calm Mentor, a Drill Sergeant, a Hype Man or a Lab Coat Scientist. Say which.' };
      setStyle(id); return { say: HELLO[id] };
    } }, 'help');
    add({ id: 'sicslog', re: /\b(your (log|diary|journal)|what did you write|read (me )?your (log|diary))\b/, run: function () { var a = entries(); return { say: a.length ? a[a.length - 1].t : 'Nothing in my log yet. First line tomorrow.', fn: function () { if (SIC.notebook) SIC.notebook.open('log'); } }; } }, 'help');
    add({ id: 'offlineq', re: { test: function () { return aiWanted() && navigator.onLine === false; } }, run: function (q, raw) {
      var qq = queue(); qq.push({ t: String(raw || q).slice(0, 400), at: Date.now() }); setQueue(qq);
      return { say: 'No signal, so my online brain is out of reach. I kept your question and I\'ll answer it the moment you\'re back online.' };
    } });
  });
  SIC.on('workout:finished', function () { setTimeout(function () { try { write(dkey(Date.now()), true); } catch (e) {} }, 500); });

  // a way to try the hats any day (hidden console command)
  SIC.ready(function () {
    if (!SIC.console || !SIC.console.register) return;
    SIC.console.register('hat', { usage: '/hat=<santa|witch|party|heart|clover|flag|off|auto>', help: 'Try on one of Sics\'s seasonal hats', arg: true, hidden: true, run: function (a) {
      a = String(a || '').toLowerCase().trim();
      if (!a || a === 'auto') { forced = null; wearHat(); return 'Hats follow the calendar again' + (hatNow() ? ' (today: ' + hatNow() + ').' : ' (no hat today).'); }
      if (a === 'off') { forced = ''; wearHat(); return 'No hat.'; }
      if (!HATS[a]) return 'Hats: santa, witch, party, heart, clover, flag, off, auto.';
      forced = a; wearHat(); return 'Sics is wearing the ' + a + ' hat.';
    } });
  });

  SIC.settings.group({ id: 'coach', page: 'about', title: 'Sics the coach', rows: [
    { key: 'coachStyle', type: 'select', label: 'Coach style', def: 'classic', help: 'How Sics talks to you. Smart Sics changes his whole tone; his offline lines change too.', options: Object.keys(STYLES).map(function (k) { return [k, STYLES[k].name]; }) },
    { key: 'coachHats', type: 'toggle', label: 'Seasonal hats', def: true, help: 'A little hat on holidays: Halloween, Christmas, New Year and a few others.', onChange: function () { wearHat(); } },
    { key: 'doubleText', type: 'toggle', label: 'He follows up', def: true, help: 'If he asked you something and you go quiet with his chat open, he sends one more line. Once.' }
  ] });

  SIC.sicslog = { entries: entries, write: write, entryFor: entryFor, catchUp: catchUp, dayNo: dayNo, facts: dayFacts };
  SIC.season = { now: season, hat: hatNow, wear: wearHat, line: seasonLine, greet: greet, force: function (x) { forced = x; wearHat(); } };
  SIC.persona17 = { sheet: SHEET, nudge: nudge, armNudge: armNudge, queue: queue, flushQueue: flushQueue, styles: STYLES };
})();
