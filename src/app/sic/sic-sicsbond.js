/* ============================================================================================
   You and Sics (v0.18.0)
     - Bond: Rookie → Regular → Teammate → Iron. Points from workouts (2 each), records (1 each) and the days you talk to him (1 a day).
       It changes how Smart Sics talks to you (more teasing, more history) and he throws a little party when it goes up.
     - Gear he earns from your training: sweatbands, a headband, shades, a gold visor rim, a cape, a crown. New gear goes on by itself; take it off in Meet Sics.
     - Meet Sics (Settings, or ask "meet Sics"): him on a turntable, poke him, his stats, your bond, his gear.
     - He starts conversations: "Let Sics speak up" gets how often (rarely, once a day, a few times a day) and a morning check-in with coffee.
     - Running jokes: Smart Sics keeps a short list of jokes you share (his notebook, Jokes page) and brings one back now and then.
     - Rival: this week so far against the same days of last week (workouts, sets, weight lifted, records), with trash talk.
       A card in History → Insights, a line after a workout, the final score on Monday. Ask "rival" any time.
   SIC.bond: { points(), level(), LEVELS, gear(), unlocks(), meet(), rival(now), rivalText(), jokes(), addJoke(t), dropJoke(t), starter() }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var DAY = 864e5, h = SIC.h || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  SIC.cfg.def('bondTalks', 0); SIC.cfg.def('bondTalkDay', ''); SIC.cfg.def('bondSeen', -1); SIC.cfg.def('wearUnlocked', []);
  SIC.cfg.def('coachTalkFreq', 'daily'); SIC.cfg.def('coachMorning', true); SIC.cfg.def('morningDay', ''); SIC.cfg.def('coachTipLast', 0); SIC.cfg.def('starterLast', 0); SIC.cfg.def('starterDay', ''); SIC.cfg.def('starterN', 0);
  SIC.cfg.def('rivalMode', true); SIC.cfg.def('rivalFinal', ''); SIC.cfg.def('rivalLead', '');
  function hist() { try { return appState.history || []; } catch (e) { return []; } }
  function tsOf(r) { try { var t = typeof window.historyTs === 'function' ? window.historyTs(r) : r.ts; return t || 0; } catch (e) { return r && r.ts || 0; } }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function dkey(t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function fmt(x) { return Math.round(x).toLocaleString(); }
  function coachFree() { var d = document.getElementById('sicCoach'); if (!d || d.classList.contains('hidden') || d.classList.contains('guide')) return false; if (SIC.coach && SIC.coach.isOpen && SIC.coach.isOpen()) return false; var s = d.querySelector('[data-say]'); return !(s && !s.classList.contains('hidden')); }
  function aiOn() { return !!(SIC.ai && SIC.cfg.get('aiOn') && SIC.cfg.get('aiAsked')); }

  // ------------------------------------------------------------------ bond
  var LEVELS = [
    { id: 'rookie', name: 'Rookie', at: 0, tone: 'You are still getting to know them: friendly, a little formal, no teasing yet.' },
    { id: 'regular', name: 'Regular', at: 20, tone: 'You know them now: relaxed, light teasing is fine, use their name if you know it.' },
    { id: 'teammate', name: 'Teammate', at: 60, tone: 'Teammates: blunt honesty, inside jokes, call back to things you did together.' },
    { id: 'iron', name: 'Iron', at: 140, tone: 'Old friends, iron trust: roast them affectionately, bring up your shared history, never get sentimental for long.' }
  ];
  function prCount() { var a = 0, b = 0; try { a = SIC.coach.records().all.length; } catch (e) {} try { b = SIC.insight.stats(0, Date.now() + DAY, 'all').prs; } catch (e) {} return Math.max(a, b); }
  function parts() { var w = hist().length, r = prCount(), t = +SIC.cfg.get('bondTalks') || 0; return { workouts: w, records: r, talks: t, total: w * 2 + r + t }; }
  function points() { return parts().total; }
  function levelOf(p) { var i = 0; LEVELS.forEach(function (L, k) { if (p >= L.at) i = k; }); return i; }
  function level() { var p = points(), i = levelOf(p), L = LEVELS[i], N = LEVELS[i + 1]; return { i: i, id: L.id, name: L.name, points: p, next: N ? N.name : '', need: N ? N.at - p : 0, pct: N ? Math.round((p - L.at) / (N.at - L.at) * 100) : 100 }; }
  function talked() {
    var d = dkey(); if (SIC.cfg.get('bondTalkDay') === d) return false;
    SIC.cfg.set('bondTalkDay', d); SIC.cfg.set('bondTalks', (+SIC.cfg.get('bondTalks') || 0) + 1); setTimeout(checkUp, 1200); return true;
  }
  var LEVEL_LINES = {
    regular: 'We\'re Regulars now. I\'ve stopped calling you "the user" in my head.',
    teammate: 'Teammates. That means I\'m allowed to tell you your squat depth is a rumor.',
    iron: 'Iron. That\'s the top. I don\'t have a bigger word, so I\'m just going to hover here proudly.'
  };
  function checkUp() {
    var L = level(), seen = +SIC.cfg.get('bondSeen');
    if (seen < 0) { SIC.cfg.set('bondSeen', L.i); return false; }                     // the first run only learns where you already are
    if (L.i <= seen) return false;
    SIC.cfg.set('bondSeen', L.i);
    if (SIC.clips && SIC.clips.on() && SIC.clips.event(L.id === 'iron' ? 'levelUpIron' : L.id === 'teammate' ? 'levelUpTeam' : 'levelUp', { urgent: true, gap: 1 })) {   // 0.28.0: his level-up clip
      if (SIC.sicsMood) SIC.sicsMood.fireworks(2400);
      if (navigator.vibrate) try { navigator.vibrate([30, 60, 30]); } catch (e) {}
    } else {
      if (SIC.sicsMood) { SIC.sicsMood.fireworks(2400); }
      if (SIC.rig && SIC.rig.on()) SIC.rig.face('love', 4500);
      if (SIC.haptic) SIC.haptic('milestone');
    }
    setTimeout(function () { if (SIC.quip) SIC.quip(LEVEL_LINES[L.id] || ('Bond: ' + L.name + '.')); }, 600);
    unlockCheck();
    return true;
  }

  // ------------------------------------------------------------------ gear
  var GEAR = [
    { id: 'sweatbands', name: 'Sweatbands', icon: 'fa-hand-fist', need: '5 workouts', has: function (S) { return S.workouts >= 5; }, prog: function (S) { return Math.min(5, S.workouts) + ' / 5 workouts'; } },
    { id: 'headband', name: 'Headband', icon: 'fa-person-running', need: '3 weeks in a row (2+ workouts a week)', has: function (S) { return S.bestStreak >= 3; }, prog: function (S) { return 'Best run: ' + S.bestStreak + ' / 3 weeks'; } },
    { id: 'shades', name: 'Shades', icon: 'fa-glasses', need: '10 records', has: function (S) { return S.records >= 10; }, prog: function (S) { return Math.min(10, S.records) + ' / 10 records'; } },
    { id: 'gold', name: 'Gold visor', icon: 'fa-star', need: '1,000,000 lb lifted', has: function (S) { return S.volume >= 1e6; }, prog: function (S) { return fmt(Math.min(1e6, S.volume)) + ' / 1,000,000 lb'; } },
    { id: 'cape', name: 'Cape', icon: 'fa-mask', need: '50 workouts', has: function (S) { return S.workouts >= 50; }, prog: function (S) { return Math.min(50, S.workouts) + ' / 50 workouts'; } },
    { id: 'crown', name: 'Crown', icon: 'fa-crown', need: 'Bond: Iron', has: function (S) { return S.level >= 3; }, prog: function (S) { return 'Bond: ' + LEVELS[S.level].name; } }
  ];
  function bestStreak() {
    var wk = {}, keys, best = 0, run = 0, prev = null;
    hist().forEach(function (r) { var t = tsOf(r); if (!t) return; var m = SIC.insight && SIC.insight.monday ? SIC.insight.monday(t) : Math.floor(t / (7 * DAY)); wk[m] = (wk[m] || 0) + 1; });
    keys = Object.keys(wk).map(Number).sort(function (a, b) { return a - b; });
    keys.forEach(function (k) {
      if (wk[k] < 2) { run = 0; prev = k; return; }
      run = prev !== null && wk[prev] >= 2 && Math.abs(k - prev - 7 * DAY) < DAY * 1.5 ? run + 1 : 1; prev = k; if (run > best) best = run;
    });
    return best;
  }
  function gearStats() {
    var P = parts(), vol = 0; try { vol = SIC.insight.lifetime('all').volume; } catch (e) {}
    return { workouts: P.workouts, records: P.records, volume: vol, bestStreak: bestStreak(), level: levelOf(P.total) };
  }
  function unlocks() { var S = gearStats(); return GEAR.map(function (g) { return { id: g.id, name: g.name, icon: g.icon, need: g.need, has: !!g.has(S), prog: g.prog(S) }; }); }
  function wearing() { var w = SIC.cfg.get('sicsWear'); return Array.isArray(w) ? w.slice() : []; }
  function setWear(list) { if (SIC.rig && SIC.rig.wear) SIC.rig.wear(list); else SIC.cfg.set('sicsWear', list); }
  function unlockCheck() {
    var got = SIC.cfg.get('wearUnlocked'); got = Array.isArray(got) ? got.slice() : [];
    var first = !SIC.cfg.get('wearChecked'), fresh = unlocks().filter(function (u) { return u.has && got.indexOf(u.id) < 0; });
    if (!fresh.length) { if (first) SIC.cfg.set('wearChecked', true); return []; }
    fresh.forEach(function (u) { got.push(u.id); }); SIC.cfg.set('wearUnlocked', got); SIC.cfg.set('wearChecked', true);
    var w = wearing(); fresh.forEach(function (u) { if (w.indexOf(u.id) < 0) w.push(u.id); }); setWear(w);
    if (first) return fresh.map(function (u) { return u.id; });                        // gear already earned before 0.18.0 goes on quietly (What's New tells about it)
    var names = fresh.map(function (u) { return u.name.toLowerCase(); });
    var msg = 'New gear: ' + names.join(' and ') + '. Earned, not bought. I\'m wearing ' + (fresh.length > 1 ? 'them' : 'it') + ' now.';
    if (SIC.rig && SIC.rig.on()) SIC.rig.face('love', 3500);
    setTimeout(function () { if (SIC.quip && !SIC.quip(msg) && SIC.toast) SIC.toast(msg); }, 2500);
    return fresh.map(function (u) { return u.id; });
  }

  // ------------------------------------------------------------------ Meet Sics
  var MEET = { raf: 0, face: '', faceUntil: 0, pokes: 0 };
  var POKE = ['Hey.', 'That\'s my visor.', 'I\'m ticklish in the thrusters.', 'Careful. I\'m calibrated.', 'Do that to a barbell instead.', 'Poke number {n}. I\'m counting.', 'Rude. Accurate, but rude.', 'I felt that in my firmware.'];
  function days() { var b = SIC.cfg.get('sicsBorn'); if (!b) return 0; return Math.max(0, Math.round((Date.now() - new Date(b + 'T00:00:00').getTime()) / DAY)); }
  function meetHtml() {
    var L = level(), P = parts(), U = unlocks(), w = wearing();
    return '<div class="sic-meet space-y-3">' +
      '<div class="sic-meet-stage"><canvas data-meet width="480" height="582" aria-label="Sics. Tap to poke him."></canvas></div>' +
      '<p class="text-center text-xs font-bold min-h-[1.2em]" data-meetsay>Tap him. He doesn\'t mind. Much.</p>' +
      '<div class="flex gap-2 justify-center"><button type="button" class="sic-chip" data-meetspin><i class="fa-solid fa-rotate"></i> Spin</button><button type="button" class="sic-chip" data-meetpoke><i class="fa-solid fa-hand-pointer"></i> Poke</button></div>' +
      '<div class="grid grid-cols-3 gap-1.5 text-center sic-meet-stats">' +
        stat(days(), 'days together') + stat(P.workouts, 'workouts') + stat(P.records, 'records') + stat(P.talks, 'days we talked') + stat('#6', 'on his chest') + stat('102 px', 'tall, antennae in') +
      '</div>' +
      '<div class="themed-input border rounded-xl p-2.5 space-y-1.5"><div class="flex items-center justify-between"><b class="text-sm font-black"><i class="fa-solid fa-handshake themed-accent-text"></i> Bond: ' + h(L.name) + '</b><small class="muted text-[10px]">' + L.points + ' pts</small></div>' +
        '<div class="sic-mile-bar"><i style="width:' + L.pct + '%"></i></div>' +
        '<p class="text-[10px] muted">' + (L.next ? L.need + ' more to ' + h(L.next) + '. ' : 'As far as it goes. ') + '2 points a workout, 1 a record, 1 for each day you talk to him.</p></div>' +
      '<div><p class="text-xs font-black mb-1.5">His gear <small class="muted font-bold">(tap to put on or take off)</small></p><div class="grid grid-cols-3 gap-1.5">' +
        U.map(function (u) { var on = w.indexOf(u.id) >= 0; return '<button type="button" class="sic-meet-gear' + (u.has ? '' : ' locked') + (on ? ' on' : '') + '" data-gear="' + u.id + '"' + (u.has ? '' : ' aria-disabled="true"') + '><i class="fa-solid ' + (u.has ? u.icon : 'fa-lock') + '"></i><b>' + h(u.name) + '</b><small>' + h(u.has ? (on ? 'Wearing' : 'In the drawer') : u.prog) + '</small></button>'; }).join('') +
      '</div></div></div>';
  }
  function stat(v, l) { return '<div class="themed-input border rounded-lg py-1.5"><b class="block text-sm font-black">' + h(v) + '</b><small class="block text-[9px] muted uppercase leading-tight">' + h(l) + '</small></div>'; }
  function meet() {
    var m = SIC.modal('sicMeet', 'Meet Sics', meetHtml(), { icon: 'fa-robot' });
    SIC.openModal('sicMeet');
    try { if (SIC.coach && SIC.coach.dock) { MEET.away = true; SIC.coach.dock(false); } } catch (e) {}   // he is in the window: the floating one steps out meanwhile
    var body = m.querySelector('[data-body]'), cv = body.querySelector('[data-meet]');
    function say(t) { var p = body.querySelector('[data-meetsay]'); if (p) p.textContent = t; }
    var CL = SIC.clips && SIC.clips.ready() ? clipMeet(body, cv) : null;              // 0.28.0: his clips: on a turntable, real reactions
    function poke() {
      MEET.pokes++; MEET.face = pick(['surprised', 'angry', 'wink', 'happy', 'dizzy', 'love', 'smug', 'glitch']); MEET.faceUntil = performance.now() + 1600;
      if (CL) CL.once('meet-poke-react-' + (((MEET.pokes - 1) % 5) + 1));
      say(pick(POKE).replace('{n}', MEET.pokes)); if (SIC.haptic) SIC.haptic('tick');
      var st = body.querySelector('.sic-meet-stage'); if (st) { st.classList.remove('hop'); void st.offsetWidth; st.classList.add('hop'); }
    }
    (CL ? CL.box : cv).addEventListener('click', poke);
    body.querySelector('[data-meetpoke]').addEventListener('click', poke);
    if (CL) { var pb = document.createElement('button'); pb.type = 'button'; pb.className = 'sic-chip'; pb.setAttribute('data-meetpose', ''); pb.innerHTML = '<i class="fa-solid fa-star"></i> Pose';
      body.querySelector('[data-meetpoke]').parentNode.appendChild(pb);
      pb.addEventListener('click', function () { CL.once(pick(['meet-pose-a', 'meet-pose-b', 'meet-pose-c'])); say(pick(['Hold on. Lighting.', 'Get my good side. They\'re all my good side.', 'Front double bicep. You\'re welcome.'])); }); }
    body.querySelector('[data-meetspin]').addEventListener('click', function () { if (CL && CL.once('meet-spin')) { MEET.face = 'dizzy'; say(pick(['Whoa.', 'Again! No. Not again.', 'The room is spinning. Is the room spinning?'])); return; } var st = body.querySelector('.sic-meet-stage'); st.classList.remove('spin'); void st.offsetWidth; st.classList.add('spin'); MEET.face = 'dizzy'; MEET.faceUntil = performance.now() + 1900; say('Wheee. I mean: rotation complete.'); });
    body.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-gear]') : null; if (!b) return;
      var id = b.getAttribute('data-gear'), u = unlocks().filter(function (x) { return x.id === id; })[0];
      if (!u || !u.has) { say(u ? 'Not yet. ' + u.need + '.' : ''); return; }
      var w = wearing(), i = w.indexOf(id); if (i >= 0) w.splice(i, 1); else w.push(id); setWear(w);
      if (CL) CL.once('gear-' + id + (i < 0 ? '-on' : '-off'));
      b.classList.toggle('on', i < 0); var sm = b.querySelector('small'); if (sm) sm.textContent = i < 0 ? 'Wearing' : 'In the drawer';
      say(i < 0 ? pick(['Looking sharp.', 'Better.', 'I feel faster already.']) : pick(['Back in the drawer.', 'Fine. Minimalist.', 'Noted.']));
    });
    if (!CL) drawMeet(cv);
    return m;
  }
  // Meet Sics with his clips: the turntable, and a one-shot now and then (poke, spin, pose, gear on / off)
  function clipMeet(body, cv) {
    var st = body.querySelector('.sic-meet-stage'), box = document.createElement('div'), img = document.createElement('img'), W = 190, H = 230, T = 0;
    box.className = 'sic-meet-clip'; box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Sics. Tap to poke him.'); img.alt = ''; img.draggable = false;
    box.appendChild(img); st.replaceChild(box, cv);
    function base() { SIC.clips.picture(img, 'meet-turntable', W, H); }
    function once(id) {
      var m = document.getElementById('sicMeet'); if (!m || m.classList.contains('hidden')) return false;
      clearTimeout(T); if (!SIC.clips.picture(img, id, W, H)) return false;
      T = setTimeout(function () { var m2 = document.getElementById('sicMeet'); if (m2 && !m2.classList.contains('hidden')) base(); }, (SIC.clips.ms(id) || 1500) + 120);
      return true;
    }
    base();
    return { once: once, box: box, img: img };
  }
  function drawMeet(cv) {
    cancelAnimationFrame(MEET.raf);
    var c = cv.getContext('2d'), R = SIC.rig, still = null;
    if (R && R._still) R._still().then(function (img) { still = img; });
    (function frame() {
      var m = document.getElementById('sicMeet'); if (!m || m.classList.contains('hidden')) return;
      MEET.raf = requestAnimationFrame(frame);
      var t = performance.now(), sc = cv.width / 240, w = wearing();
      c.setTransform(sc, 0, 0, sc, 0, 0); c.clearRect(0, 0, 240, 291);
      if (R && R._gear && w.indexOf('cape') >= 0) R._gear.cape(c, 0, 0);
      if (still) c.drawImage(still, 0, 0, 240, 291);
      if (R && R._drawFace && MEET.faceUntil > t) R._drawFace(c, MEET.face, 0, 0, 200);
      if (R && R._gear) w.forEach(function (g) { if (g !== 'cape' && R._gear[g]) { c.save(); R._gear[g](c, 0, 0); c.restore(); } });
    })();
  }

  // ------------------------------------------------------------------ running jokes
  var JK = 'sic_jokes';
  function jokes() { try { var j = JSON.parse(localStorage.getItem(JK) || '[]'); return Array.isArray(j) ? j : []; } catch (e) { return []; } }
  function saveJokes(j) { try { localStorage.setItem(JK, JSON.stringify(j.slice(-12))); } catch (e) {} if (SIC.notebook && SIC.notebook.redraw) try { SIC.notebook.redraw(); } catch (e) {} }
  function addJoke(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 140); if (t.length < 3) return false;
    var j = jokes(); if (j.some(function (x) { return x.t.toLowerCase() === t.toLowerCase(); })) return false;
    j.push({ t: t, at: Date.now() }); saveJokes(j); return true;
  }
  function dropJoke(q) {
    q = String(q || '').toLowerCase().trim(); if (!q) return 0;
    var j = jokes(), k = j.filter(function (x) { return x.t.toLowerCase().indexOf(q) < 0 && q.indexOf(x.t.toLowerCase()) < 0; });
    saveJokes(k); return j.length - k.length;
  }
  function jokesHtml() {
    var j = jokes();
    return '<p class="text-[11px] muted mb-2">Jokes you and Sics share. Smart Sics adds them when something funny sticks, and brings one back now and then.</p>' +
      (j.length ? '<ul class="space-y-1.5">' + j.map(function (x, i) { return '<li class="flex items-center gap-2 themed-input border rounded-lg p-2"><i class="fa-solid fa-face-grin-squint themed-accent-text"></i><span class="flex-1 text-xs">' + h(x.t) + '</span><button type="button" class="icon-btn" data-jdel="' + i + '" aria-label="Forget this joke"><i class="fa-solid fa-trash-can text-xs"></i></button></li>'; }).join('') + '</ul>'
        : '<p class="text-xs font-bold text-center py-3 sic-fhint">No running jokes yet. Give it time. Or tell him "remember this joke: …"</p>');
  }

  // ------------------------------------------------------------------ rival: last-week you
  function rival(now) {
    now = now || Date.now();
    var mon = SIC.insight && SIC.insight.monday ? SIC.insight.monday(now) : now - ((new Date(now).getDay() + 6) % 7) * DAY, span = now - mon;
    var A = SIC.insight.stats(mon, now + 1, 'batman'), B = SIC.insight.stats(mon - 7 * DAY, mon - 7 * DAY + span + 1, 'batman');
    var rows = [['Workouts', A.workouts, B.workouts], ['Sets', A.sets, B.sets], ['Weight lifted', A.volume, B.volume], ['Records', A.prs, B.prs]], you = 0, them = 0;
    rows.forEach(function (r) { if (r[1] > r[2]) you++; else if (r[2] > r[1]) them++; });
    var full = SIC.insight.stats(mon - 7 * DAY, mon, 'batman');
    return { you: you, them: them, rows: rows, lead: you > them ? 'you' : them > you ? 'them' : 'tie', empty: !A.workouts && !B.workouts, lastWeek: full };
  }
  function rivalText(R) {
    R = R || rival();
    if (R.empty) return 'Fresh week. Last-week you did ' + R.lastWeek.workouts + ' workout' + (R.lastWeek.workouts === 1 ? '' : 's') + ' all week. That\'s the number to beat.';
    if (R.lead === 'you') return pick(['You\'re up ' + R.you + '–' + R.them + ' on last-week you. He wants a rematch. Too bad, he\'s in the past.', 'Leading ' + R.you + '–' + R.them + '. Last-week you is shaking. I can see it in the logs.']);
    if (R.lead === 'them') return pick(['Last-week you is up ' + R.them + '–' + R.you + '. He\'s smug about it. I\'ve seen his face. It\'s your face.', 'Down ' + R.you + '–' + R.them + ' to a guy who doesn\'t even exist anymore. Embarrassing. Fixable.']);
    return 'Dead even with last-week you, ' + R.you + '–' + R.them + '. Somebody blink.';
  }
  function rivalCard(p, card) {
    if (SIC.cfg.get('rivalMode') === false || p === 'robin') return '';
    var R = rival();
    return card('Rival · last-week you', 'fa-user-ninja', '<div class="flex items-center justify-center gap-3 text-center"><div><b class="block text-2xl font-black">' + R.you + '</b><small class="text-[9px] muted uppercase">You</small></div><b class="text-sm muted">vs</b><div><b class="block text-2xl font-black">' + R.them + '</b><small class="text-[9px] muted uppercase">Last-week you</small></div></div>' +
      '<table class="w-full text-[11px] sic-rival"><thead><tr><th></th><th class="text-right text-[9px] muted uppercase">You</th><th class="text-right text-[9px] muted uppercase">Last week</th></tr></thead><tbody>' + R.rows.map(function (r) { var w = r[1] > r[2] ? 'you' : r[2] > r[1] ? 'them' : ''; return '<tr><td class="muted">' + h(r[0]) + '</td><td class="text-right font-black' + (w === 'you' ? ' themed-accent-text' : '') + '">' + fmt(r[1]) + '</td><td class="text-right' + (w === 'them' ? ' font-black' : ' muted') + '">' + fmt(r[2]) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="text-xs font-bold">' + h(rivalText(R)) + '</p><p class="text-[10px] muted">This week so far against the same days of last week.</p>', ' data-ins="rival"');
  }
  function rivalAfter() {                                                             // after a workout: a line when the lead changes hands
    if (SIC.cfg.get('rivalMode') === false) return;
    var R = rival(); if (R.empty) return;
    if (SIC.cfg.get('rivalLead') === R.lead + dkey(SIC.insight.monday(Date.now()))) return;
    SIC.cfg.set('rivalLead', R.lead + dkey(SIC.insight.monday(Date.now())));
    setTimeout(function () { if (SIC.quip) SIC.quip(rivalText(R)); }, 9000);
  }
  function rivalFinal() {                                                             // Monday: last week's final score, once
    if (SIC.cfg.get('rivalMode') === false || new Date().getDay() !== 1) return false;
    var wk = dkey(SIC.insight.monday(Date.now())); if (SIC.cfg.get('rivalFinal') === wk) return false;
    var R = rival(SIC.insight.monday(Date.now()) - 1); if (R.empty) { SIC.cfg.set('rivalFinal', wk); return false; }
    if (!coachFree()) return false;
    SIC.cfg.set('rivalFinal', wk);
    var t = 'Final from last week: you ' + R.you + ', the week before you ' + R.them + '. ' + (R.lead === 'you' ? 'Clean win.' : R.lead === 'them' ? 'He got you. New week, new you to beat.' : 'A draw. Nobody buys anyone a protein shake.');
    return SIC.quip ? SIC.quip(t) : false;
  }

  // ------------------------------------------------------------------ he starts conversations
  function starter() {
    var pool = [], j = jokes(), P = parts(), L = level();
    if (j.length) pool.push({ t: 'Still thinking about ' + j[Math.floor(Math.random() * j.length)].t.replace(/[.!]+$/, '') + '. Running joke. You know the one.' });
    if (SIC.cfg.get('rivalMode') !== false && SIC.insight) { var R = rival(); if (!R.empty) pool.push({ t: rivalText(R), chips: [['Show the scoreboard', 'rival'], ['Not now', '__x']] }); }
    if (P.workouts >= 10) pool.push({ t: 'We\'ve done ' + P.workouts + ' workouts together. I count everything. It\'s a whole thing with me.' });
    pool.push({ t: pick(['How\'d you sleep?', 'What\'s for dinner tonight?', 'Anything hurting I should know about?', 'Got a plan for the week?']), chips: [['Tell him', aiOn() ? '__open' : 'what should i train today'], ['Not now', '__x']] });
    pool.push({ t: 'Bond check: ' + L.name + (L.next ? ', ' + L.need + ' points from ' + L.next + '.' : '. Top of the chart.'), chips: [['Meet Sics', 'meet sics'], ['Not now', '__x']] });
    return pick(pool);
  }
  function speak(s) {
    if (!s || !coachFree() || !SIC.coach || !SIC.coach.say) return false;
    var chips = (s.chips || []).filter(function (c) { return c[1] !== '__open'; });
    SIC.coach.say(s.t, { chips: chips.length ? chips : null, talk: false, stay: false });
    return true;
  }
  function morning() {
    if (SIC.cfg.get('coachMorning') === false || SIC.cfg.get('coachTips') === false || SIC.cfg.get('coachTalkFreq') === 'rarely') return false;
    var hr = new Date().getHours(), d = dkey(); if (hr < 5 || hr >= 11 || SIC.cfg.get('morningDay') === d || !hist().length) return false;
    if (!coachFree()) return false;
    SIC.cfg.set('morningDay', d);
    var st = SIC.coach.stats(), s = SIC.coach.suggest(), t;
    if (st.daysSince === 1) t = pick(['Morning. Sore from yesterday? Good. That\'s the receipt.', 'Morning. Yesterday counted. Today\'s a new number.']);
    else if (st.daysSince === 0) t = 'Morning. You already trained today? Before coffee? Respect.';
    else t = 'Morning. Coffee first. Then ' + (s.picks && s.picks[0] ? s.picks[0].name + ', it\'s been the quietest lately.' : 'we lift.');
    if (SIC.rig && SIC.rig.on()) SIC.rig.prop('coffee', 9000);
    SIC.coach.say(t, { chips: [['What should I train?', 'what should i train today'], ['Not now', '__x']], talk: false, stay: false });
    return true;
  }
  function rarelyGate() {                                                              // "rarely": his once-a-day line only every third day
    if (SIC.cfg.get('coachTalkFreq') !== 'rarely') return;
    var last = +SIC.cfg.get('coachTipLast') || 0; if (Date.now() - last < 3 * DAY) SIC.cfg.set('coachTipDay', new Date().toISOString().slice(0, 10));
  }
  function often() {                                                                    // "a few times a day": up to two more, at least 2½ hours apart, when he's free and you're not busy
    if (SIC.cfg.get('coachTalkFreq') !== 'often' || SIC.cfg.get('coachTips') === false || document.hidden) return false;
    var d = dkey(), n = SIC.cfg.get('starterDay') === d ? +SIC.cfg.get('starterN') || 0 : 0, t = Date.now();
    if (n >= 2 || t - (+SIC.cfg.get('starterLast') || 0) < 2.5 * 36e5 || t - (+SIC.cfg.get('coachTipLast') || 0) < 2.5 * 36e5) return false;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    if (SIC.sicsMood && SIC.sicsMood.asleep && SIC.sicsMood.asleep()) return false;
    if (!speak(starter())) return false;
    SIC.cfg.set('starterDay', d); SIC.cfg.set('starterN', n + 1); SIC.cfg.set('starterLast', t);
    return true;
  }

  // ------------------------------------------------------------------ Smart Sics
  if (SIC.ai && SIC.ai.more) {
    SIC.ai.more.persona(function () {
      return 'RUNNING JOKES: when something funny between you and them sticks (a nickname, a lift they always "forget", something they said), save it with remember_running_joke (a few words). ' +
        'Bring one back now and then at the right moment, never every message. If they say a joke is old or not funny, retire it with drop_running_joke.';
    });
    SIC.ai.more.context(function () {
      var L = level(), j = jokes(), out = ['YOUR BOND WITH THEM: ' + L.name + ' (' + L.points + ' points; ' + parts().workouts + ' workouts together). ' + LEVELS[L.i].tone];
      if (j.length) out.push('RUNNING JOKES YOU SHARE: ' + j.map(function (x) { return '"' + x.t + '"'; }).join('; '));
      var w = wearing(); if (w.length) out.push('YOU ARE WEARING: ' + w.map(function (g) { var u = GEAR.filter(function (x) { return x.id === g; })[0]; return u ? u.name.toLowerCase() : g; }).join(', ') + ' (earned from their training).');
      if (SIC.cfg.get('rivalMode') !== false && SIC.insight) { var R = rival(); if (!R.empty) out.push('RIVAL SCOREBOARD (this week so far vs the same days of last week): them ' + R.you + ', last-week them ' + R.them + '. ' + R.rows.map(function (r) { return r[0] + ' ' + fmt(r[1]) + ' vs ' + fmt(r[2]); }).join(', ') + '.'); }
      return out.join('\n');
    });
    SIC.ai.more.tool('remember_running_joke', function (O, S_) { return { name: 'remember_running_joke', description: 'Save a running joke you share with them (a few words, e.g. "the leg day that never comes"). Max 12 are kept.', parameters: O({ joke: S_('The joke in a few words.') }, ['joke']) }; },
      function (a) { return addJoke(a.joke) ? { ok: true } : { ok: false, error: 'Already saved or too short.' }; });
    SIC.ai.more.tool('drop_running_joke', function (O, S_) { return { name: 'drop_running_joke', description: 'Retire a running joke they are tired of. Give a word or two from it.', parameters: O({ match: S_('A word or two from the joke.') }, ['match']) }; },
      function (a) { var n = dropJoke(a.match); return n ? { ok: true, removed: n } : { ok: false, error: 'No joke matched.' }; });
  }

  SIC.bond = { points: points, parts: parts, level: level, LEVELS: LEVELS, checkUp: checkUp, talked: talked, gear: GEAR, unlocks: unlocks, unlockCheck: unlockCheck, meet: meet, rival: rival, rivalText: rivalText, rivalFinal: rivalFinal,
    jokes: jokes, addJoke: addJoke, dropJoke: dropJoke, starter: starter, morning: morning, often: often, bestStreak: bestStreak };

  SIC.settings.group({ id: 'coach', page: 'about', title: 'Sics the coach', rows: [
    { id: 'meetsics', type: 'button', label: 'Meet Sics', help: 'Him up close: poke him, spin him, his stats, your bond level and the gear he has earned from your training.', btn: 'Open' },
    { key: 'coachTalkFreq', type: 'select', label: 'How often he speaks up', def: 'daily', options: [['rarely', 'Rarely (every few days)'], ['daily', 'Once a day'], ['often', 'A few times a day']], help: 'With "Let Sics speak up" on. A few times a day: up to two more lines, hours apart (your rival score, a running joke, a question).' },
    { key: 'coachMorning', type: 'toggle', label: 'Morning check-in', def: true, help: 'The first time you open SIC in the morning he has a coffee and says one thing about today.' },
    { key: 'rivalMode', type: 'toggle', label: 'Rival: last-week you', def: true, help: 'This week so far against the same days of last week. A card in History → Insights, a line when the lead changes, the final score on Monday.' }
  ] });
  SIC.settings.action('meetsics', function () {
    if (typeof toggleSettingsModal === 'function' && SIC.$('settingsModal') && !SIC.$('settingsModal').classList.contains('hidden')) toggleSettingsModal();
    setTimeout(meet, 250);
  });
  SIC.on('modal:close', function (id) { if (id === 'sicMeet' && MEET.away) { MEET.away = false; try { SIC.coach.dock(); } catch (e) {} } });
  SIC.on('cfg:coachTipDay', function () { SIC.cfg.set('coachTipLast', Date.now()); });
  SIC.on('coach:open', talked);
  SIC.on('coach:reply', talked);
  SIC.on('workout:finished', function () { setTimeout(function () { try { checkUp(); unlockCheck(); rivalAfter(); } catch (e) { SIC.err(e, 'bond'); } }, 1500); });
  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(rivalCard);
  rarelyGate();

  SIC.ready(function () {
    rarelyGate();
    if (SIC.notebook && SIC.notebook.addPage) SIC.notebook.addPage({ id: 'jokes', label: 'Jokes', html: jokesHtml, bind: function (body, redraw) {
      body.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-jdel]') : null; if (!b) return; var j = jokes(); j.splice(+b.getAttribute('data-jdel'), 1); saveJokes(j); if (redraw) redraw(); });
    } });
    setTimeout(function () { try { checkUp(); unlockCheck(); } catch (e) { SIC.err(e, 'bond'); } }, 4000);
    setTimeout(function () { try { if (!morning()) rivalFinal(); } catch (e) { SIC.err(e, 'morning'); } }, 12000);
    setInterval(function () { try { often(); } catch (e) { SIC.err(e, 'starter'); } }, 60000);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'meetsics', re: /\b(meet sics|show (me )?(yourself|your gear|your stuff)|your (gear|outfit|accessories|stats)|what are you wearing|accessor(y|ies))\b/, run: function () { setTimeout(meet, 300); return { say: 'Here I am. Up close. Try not to stare at the antennae.' }; } }, SIC.coach.intents && SIC.coach.intents().indexOf('aboutme') >= 0 ? 'aboutme' : 'help');
    add({ id: 'bond', re: /\b(our (bond|relationship|friendship)|are we (friends|close|buddies)|bond level|relationship level|what are we)\b/, run: function () {
      var L = level(); return { say: 'We\'re ' + (L.i === 3 ? 'Iron' : L.name + 's').replace('Rookies', 'Rookies, still') + '. ' + L.points + ' points' + (L.next ? ', ' + L.need + ' more to ' + L.next : '') + '. Workouts are 2, records 1, and every day you talk to me is 1.', chips: [['Meet Sics', 'meet sics']] };
    } }, 'help');
    add({ id: 'rival', re: /\b(rival|scoreboard|vs\.? last week|versus last week|beat(ing)? (my )?last week|last.week me)\b/, run: function () {
      var R = rival(); setTimeout(function () { try { if (typeof setHistoryView === 'function' && SIC.insight.open) SIC.insight.open('rival'); } catch (e) {} }, 400);
      return { say: rivalText(R) + ' ' + R.rows.map(function (r) { return r[0] + ' ' + fmt(r[1]) + '–' + fmt(r[2]); }).join(', ') + '.' };
    } }, 'help');
    add({ id: 'jokeadd', re: /^(remember|save|add|keep) (this|that|a|our)? ?(running |inside )?joke:? (.{3,})$/, run: function (q) {
      var m = /joke:? (.{3,})$/.exec(q); return { say: m && addJoke(m[1]) ? 'Saved. I\'ll bring it back when you least expect it.' : 'Got that one already.' };
    } }, 'note');
    add({ id: 'jokedrop', re: /\b(forget|drop|retire|delete|stop) (the |that |our )?(running |inside )?joke( about)? (.{2,})$/, run: function (q) {
      var m = /joke(?: about)? (.{2,})$/.exec(q), n = m ? dropJoke(m[1]) : 0; return { say: n ? 'Retired. It had a good run.' : 'I don\'t have a joke like that.' };
    } }, 'note');
    add({ id: 'jokes', re: /\b(running jokes?|inside jokes?|our jokes)\b/, run: function () {
      var j = jokes(); setTimeout(function () { try { SIC.notebook.open('jokes'); } catch (e) {} }, 500);
      return { say: j.length ? 'Our running jokes: ' + j.map(function (x) { return x.t; }).join('; ') + '.' : 'We don\'t have any running jokes yet. Give it time.' };
    } }, 'help');
  });
})();
