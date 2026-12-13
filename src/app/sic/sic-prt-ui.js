/* ============================================================================================
   SIC Navy PRT window (v0.10.0): a PRACTICE scorer for the Navy Physical Readiness Test (Settings > Extras & More > Navy PRT, and a card on the Levels screen once Levels are unlocked).
   The numbers come from SICPRT (sic-prt.js, standards from Guide 5, JAN 2016); this file is the screens:
   - Home: your details (sex, age, altitude, cardio event), your last result and the five tools
   - Enter results: type in what you did; the points for each event show as you type; Score it gives the overall result
   - Guided test: a 2:00 timer for curl-ups and push-ups with a big +1 counter and a call every 15 seconds (beeps, and a voice if it is switched on), a stopwatch for the
     cardio event and the 2 to 15 minute rest between events (the guide's window). Closing the window cancels the event in progress; finished events are kept.
   - Result: the overall category and level, every event with its points, what it takes to move up, Save, and a code to Copy or Share
   - History, Aim for a level (what each level needs at your age), Challenge a friend (your code, paste theirs to compare, saved friends)
   A share code holds a name (only if you add one), your age, sex, altitude, cardio event and the three results. SIC never sends anything anywhere: you choose where to paste it.
   Everything stays on this phone (localStorage 'sic_prt', which SIC's backup file includes). It is a practice scorer, not an official score.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, P = window.SICPRT;
  if (!SIC || !P) return;
  var h = SIC.h, $ = SIC.$, ID = 'sicPrt', KEY = 'sic_prt', MAXH = 100, MAXF = 20, LEAD = 5, EV_SEC = 120;

  SIC.cfg.def('prtOn', true); SIC.cfg.def('prtSpeak', true);
  function on() { return SIC.cfg.get('prtOn') !== false; }
  function voiceOn() { return SIC.cfg.get('prtSpeak') !== false; }

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var CNAME = { run: '1.5-mile run or walk', swim500: '500-yard swim', swim450: '450-meter swim' };
  var CSHORT = { run: '1.5-mile run', swim500: '500-yard swim', swim450: '450-meter swim' };
  var ALT = { low: 'Under 5,000 ft', high: '5,000 ft or higher' };
  var CALL = { 15: 'Fifteen seconds', 30: 'Thirty seconds', 45: 'Forty-five seconds', 60: 'One minute', 75: 'One minute fifteen', 90: 'One minute thirty', 105: 'One minute forty-five' };
  // how each event is done, in SIC's own words (the real test is judged by people; SIC cannot judge your form)
  var CUES = {
    curl: ['Lie flat on your back, knees bent, heels about 10 inches from your seat and feet flat. A partner holds your feet.',
      'Fold your arms across your chest with your hands on your shoulders and keep them there.',
      'Curl up until your elbows touch your thighs, then lower until your lower back and shoulder blades touch the floor.',
      'You may rest up or down. It ends if your arms leave your chest or your feet or seat lift.'],
    push: ['Start in one straight line from shoulders to heels, weight on your toes and palms only, hands under your shoulders or a little wider.',
      'Lower until your elbows bend to at least 90 degrees, then push all the way up until your arms are straight (without locking them).',
      'You may rest only in the up position, keeping the line. It ends if another part of you touches the floor, a hand or foot lifts, or your body line breaks.'],
    run: ['1.5 miles as fast as you can on a flat track or course. Running, walking or a mix of both is fine, but stay on the course.',
      'On a treadmill, set a 1% incline and time it with a stopwatch.'],
    swim500: ['500 yards as fast as you can in a 25 or 50 yard pool. Any stroke and turn. Start in the water, no diving.',
      'Resting is allowed by holding the side, standing or treading water. No fins, snorkels, flotation or wet suit.'],
    swim450: ['450 meters as fast as you can in a 25 or 50 meter pool. Any stroke and turn. Start in the water, no diving.',
      'Resting is allowed by holding the side, standing or treading water. No fins, snorkels, flotation or wet suit.']
  };

  // ------------------------------------------------------------------ what is kept on this phone
  var S = null;
  function blank() { return { v: 1, profile: { sex: 'M', age: '', alt: 'low', cardio: 'run', name: '' }, history: [], friends: [] }; }
  function validRec(r) {
    return !!(r && typeof r === 'object' && (r.sex === 'M' || r.sex === 'F') && isFinite(+r.age) && (r.alt === 'low' || r.alt === 'high') && P.CARDIO.indexOf(r.cardio) >= 0 &&
      isFinite(+r.curl) && +r.curl >= 0 && isFinite(+r.push) && +r.push >= 0 && isFinite(+r.time) && +r.time >= 0 && typeof r.id === 'string');
  }
  function load() {
    var o = null, b = blank(), k;
    try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') o = b;
    if (!o.profile || typeof o.profile !== 'object') o.profile = {};
    for (k in b.profile) if (o.profile[k] === undefined || o.profile[k] === null) o.profile[k] = b.profile[k];
    if (o.profile.sex !== 'F') o.profile.sex = 'M';
    if (o.profile.alt !== 'high') o.profile.alt = 'low';
    if (P.CARDIO.indexOf(o.profile.cardio) < 0) o.profile.cardio = 'run';
    o.profile.name = String(o.profile.name || '').slice(0, 16);
    o.history = (Array.isArray(o.history) ? o.history : []).filter(validRec).slice(0, MAXH);
    o.friends = (Array.isArray(o.friends) ? o.friends : []).filter(function (f) { return f && typeof f.code === 'string' && typeof f.id === 'string' && P.decode(f.code); }).slice(0, MAXF);
    o.v = 1;
    return o;
  }
  function store() { if (!S) S = load(); return S; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store())); } catch (e) { SIC.err(e, 'prt save'); } }
  function prof() { return store().profile; }
  function newId() { return Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }

  // ------------------------------------------------------------------ small helpers
  function num(v) { var s = String(v == null ? '' : v).trim(), x; if (s === '') return null; x = +s; return isFinite(x) && x >= 0 ? Math.floor(x) : null; }
  function ageOk(a) { var x = num(a); return x !== null && x >= 10 && x <= 99; }
  function timeOf(m, s) {
    var mm = num(m), ss = num(s), t;
    if (mm === null && ss === null) return null;
    mm = mm || 0; ss = ss || 0;
    if (ss > 59) return null;
    t = mm * 60 + ss;
    return t > 0 && t < 6000 ? t : null;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clock(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + pad2(sec % 60); }
  function dtext(d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? MON[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : ''; }
  function setText(id, t) { var e = $(id); if (e && e.textContent !== t) e.textContent = t; }
  function evName(k) { return P.EVENTS[k] ? P.EVENTS[k].name : k; }
  function evShort(k) { return P.EVENTS[k] ? P.EVENTS[k].short : k; }
  function valText(k, v) { return P.EVENTS[k] && P.EVENTS[k].unit === 'time' ? P.fmtTime(v) : String(v); }
  function opts() { var p = prof(); return { sex: p.sex, age: +p.age, alt: p.alt }; }
  function recOf(r) { return { sex: r.sex, age: r.age, alt: r.alt, cardio: r.cardio, curl: r.curl, push: r.push, time: r.time }; }
  function scoreOf(r) { var s = null; try { s = r && isFinite(+r.age) ? P.score(recOf(r)) : null; } catch (e) { SIC.err(e, 'prt score'); } return s; }
  function latest() { var H = store().history; return H.length ? H[0] : null; }
  function codeOf(r) { var o = recOf(r); o.date = r.date; o.name = prof().name; return P.encode(o); }
  function who(f) { return f && f.name ? f.name : 'Your friend'; }
  function bracketText(rs) { var b = rs && rs.bracket; return b ? (b.clamped ? 'Scored on the ' + b.from + '-' + b.to + ' standards (the youngest group)' : b.to >= 99 ? 'Age ' + b.from + ' and over' : 'Age ' + b.from + '-' + b.to) : ''; }
  function beep(kind) { try { if (SIC.snd) SIC.snd.play(kind); } catch (e) { /* silent */ } }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no vibration */ } }
  function say(txt) {
    if (!voiceOn()) return;
    try {
      if (SIC.native.available()) { SIC.native.call('speak', txt); return; }
      var s = window.speechSynthesis;
      if (!s || typeof SpeechSynthesisUtterance === 'undefined') return;
      s.cancel(); s.speak(new SpeechSynthesisUtterance(txt));
    } catch (e) { /* no voice: the clock is on the screen */ }
  }
  function hush() {
    try {
      if (SIC.native.available()) SIC.native.call('speakstop', '');
      else if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) { /* nothing was speaking */ }
  }

  // ------------------------------------------------------------------ screen state (kept while the app is open)
  var ui = { view: 'home', stack: [], draft: null, res: null, cmp: null, tgt: null, test: null };
  function blankDraft() { return { curl: '', push: '', min: '', sec: '', date: SIC.today() }; }
  ui.draft = blankDraft();
  function draftRec() {
    var p = prof(), d = ui.draft;
    return { sex: p.sex, age: ageOk(p.age) ? +p.age : NaN, alt: p.alt, cardio: p.cardio, curl: num(d.curl), push: num(d.push), time: timeOf(d.min, d.sec), date: d.date || SIC.today() };
  }
  function complete(r) { return isFinite(+r.age) && r.curl !== null && r.push !== null && r.time !== null; }

  // ------------------------------------------------------------------ pieces of screens
  function topNoBack(title) { return '<div class="sic-prt-top"><span class="t">' + h(title) + '</span></div>'; }
  function top(title) { return '<div class="sic-prt-top"><button type="button" class="sic-fbtn" data-prt="back"><i class="fa-solid fa-arrow-left"></i> Back</button><span class="t">' + h(title) + '</span></div>'; }
  function chips(k, cur, items, cls) {
    return '<div class="sic-wchips' + (cls ? ' ' + cls : '') + '" role="group">' + items.map(function (it) {
      var o = String(cur) === String(it[0]);
      return '<button type="button" class="sic-fchip' + (o ? ' on' : '') + '" data-prt="set" data-k="' + k + '" data-v="' + h(it[0]) + '" aria-pressed="' + (o ? 'true' : 'false') + '">' + h(it[1]) + '</button>';
    }).join('') + '</div>';
  }
  function cardioChips() { return chips('cardio', prof().cardio, P.CARDIO.map(function (k) { return [k, CNAME[k]]; }), 'col'); }
  function numBox(attrs) { return '<input type="number" inputmode="numeric" min="0" step="1" class="sic-in sic-prt-in" ' + attrs + '>'; }
  function bar(points) { return '<span class="sic-lvbar"><i style="width:' + Math.max(points > 0 ? 3 : 0, Math.min(100, points)).toFixed(0) + '%;background:var(--brand-accent)"></i></span>'; }
  function evRow(e) {
    var nx = e.next ? (e.unit === 'time' ? e.next.gapText + ' faster' : e.next.gap + ' more') + ' for ' + e.next.label + ' (' + e.next.points + ' pts)' : 'The top level';
    return '<div class="sic-prt-row"><div class="tp"><span class="nm">' + h(e.short) + '</span><b>' + h(e.text) + '</b></div>' + bar(e.points) +
      '<div class="sb"><span>' + (e.pass ? h(e.label) + ' · ' + e.points + ' pts' : 'Below Probationary: not passed') + '</span><span class="nx">' + h(nx) + '</span></div></div>';
  }

  // ------------------------------------------------------------------ Home
  function homeHtml() {
    var p = prof(), H = store().history, last = H[0] || null, rs = last ? scoreOf(last) : null, T = ui.test, html = '', ov;
    if (T && T.phase !== 'done') {
      html += '<section class="sic-fcard sic-prt-resume"><p class="sic-lvp"><b>A guided test is in progress</b> (' + doneCount(T) + ' of 3 events done).</p><div class="sic-prt-two"><button type="button" class="sic-fbtn pri" data-prt="t-resume">Continue</button><button type="button" class="sic-fbtn" data-prt="t-discard">Discard</button></div></section>';
    }
    if (last && rs) {
      ov = rs.overall;
      html += '<section class="sic-fcard sic-prt-last"><small>Last saved result · ' + h(dtext(last.date)) + '</small><b class="lab">' + (ov.pass ? h(ov.label) : 'Not passed') + '</b>' +
        '<span class="sub">' + (ov.pass ? 'Average ' + ov.avg + ' points · ' : '') + h(bracketText(rs)) + '</span>' +
        '<div class="evs">' + rs.events.map(function (e) { return '<span>' + h(e.short) + ' <b>' + h(e.text) + '</b></span>'; }).join('') + '</div></section>';
    } else {
      html += '<section class="sic-fcard"><p class="sic-lvp">Practice for the Navy Physical Readiness Test: curl-ups and push-ups for 2 minutes each, then a 1.5-mile run or walk, or a swim. Put in what you did, or run a timed test here, and see where you stand on the Navy standards for your age.</p></section>';
    }
    html += '<section class="sic-fcard sic-prt-prof"><h3 class="sic-fh3">Your details</h3>' +
      '<div class="grp"><span class="lab">Sex (the standards differ)</span>' + chips('sex', p.sex, [['M', 'Male'], ['F', 'Female']]) + '</div>' +
      '<label class="sic-ffld"><span>Age</span>' + numBox('data-f="age" max="99" value="' + h(p.age) + '" placeholder="e.g. 27" aria-label="Your age"') + '</label><p class="sic-prt-note" id="prtBr">' + h(brText()) + '</p>' +
      '<div class="grp"><span class="lab">Where you test</span>' + chips('alt', p.alt, [['low', ALT.low], ['high', ALT.high]]) + '</div>' +
      '<div class="grp"><span class="lab">Cardio event</span>' + cardioChips() + '</div>' +
      '<p class="sic-prt-note">A treadmill run at a 1% incline gives a run time you can use here. The elliptical and bike tests are scored by calories, which SIC does not include.</p></section>' +
      '<div class="sic-prt-acts"><button type="button" class="sic-fbtn pri wide" data-prt="enter"><i class="fa-solid fa-pen"></i><span><b>Enter my results</b><small>Type in what you did</small></span></button>' +
      '<button type="button" class="sic-fbtn" data-prt="test"><i class="fa-solid fa-stopwatch"></i><span><b>Guided test</b><small>Timer, counter, calls</small></span></button>' +
      '<button type="button" class="sic-fbtn" data-prt="targets"><i class="fa-solid fa-bullseye"></i><span><b>Aim for a level</b><small>What each level needs</small></span></button>' +
      '<button type="button" class="sic-fbtn" data-prt="history"><i class="fa-solid fa-clock-rotate-left"></i><span><b>History</b><small>' + (H.length ? H.length + ' saved' : 'Nothing saved yet') + '</small></span></button>' +
      '<button type="button" class="sic-fbtn" data-prt="challenge"><i class="fa-solid fa-user-group"></i><span><b>Challenge a friend</b><small>Share a code, compare</small></span></button></div>' +
      '<p class="sic-prt-about"><b>About this scorer.</b> The standards and the scoring come from Guide 5, Physical Readiness Test (PRT), January 2016 (three obvious misprints in its run tables were corrected). This is practice, not an official score: the real test is judged and scored by your command, and the standards can change. SIC is not affiliated with or endorsed by the U.S. Navy.</p>';
    return html;
  }
  function brText() {
    var p = prof(), b;
    if (!ageOk(p.age)) return 'Add your age to see the standards for it.';
    b = P.bracketOf(p.sex, +p.age, p.alt);
    if (!b) return '';
    return b.clamped ? 'Under 17: scored on the 17-19 standards.' : b.entry[1] >= 99 ? 'Standards for ages ' + b.entry[0] + ' and over.' : 'Standards for ages ' + b.entry[0] + '-' + b.entry[1] + '.';
  }
  function doneCount(T) { var n = 0; if (T.vals.curl !== null) n++; if (T.vals.push !== null) n++; if (T.vals.time !== null) n++; return n; }

  // ------------------------------------------------------------------ Enter results
  function liveFor(k) {
    var d = ui.draft, v, e;
    if (!ageOk(prof().age)) return 'Add your age on the first screen to see points.';
    if (k === 'time') {
      if (num(d.sec) !== null && num(d.sec) > 59) return 'Seconds go up to 59.';
      v = timeOf(d.min, d.sec);
    } else v = num(d[k]);
    if (v === null) return '';
    e = P.scoreEvent(k === 'time' ? prof().cardio : k, v, opts());
    return e ? (e.pass ? e.points + ' points · ' + e.label : 'Below Probationary: this event is not passed.') : '';
  }
  function previewText() {
    var r = draftRec(), rs, ov;
    if (!isFinite(+r.age)) return 'Add your age on the first screen.';
    rs = scoreOf(r);
    if (!rs) return '';
    ov = rs.overall;
    if (!ov.complete) return 'Fill in all three events to see the overall score.';
    return ov.pass ? 'Overall: ' + ov.label + ' (average ' + ov.avg + ' points).' : 'Not passed: ' + ov.failed.map(evShort).join(' and ') + ' below Probationary.';
  }
  function enterHtml() {
    var p = prof(), d = ui.draft, c = p.cardio;
    return top('Enter results') +
      '<p class="sic-prt-ctx">' + (p.sex === 'F' ? 'Female' : 'Male') + ' · age ' + h(ageOk(p.age) ? p.age : '?') + ' · ' + h(ALT[p.alt].toLowerCase()) + ' · <button type="button" class="sic-prt-lnk" data-prt="back">Change</button></p>' +
      '<section class="sic-fcard sic-prt-evs">' +
      '<div class="sic-prt-ev"><div class="hd"><b>Curl-ups</b><small>as many as you can in 2 minutes</small></div>' + numBox('data-f="curl" max="500" value="' + h(d.curl) + '" placeholder="0" aria-label="Curl-ups in 2 minutes"') + '<span class="live" data-live="curl">' + h(liveFor('curl')) + '</span></div>' +
      '<div class="sic-prt-ev"><div class="hd"><b>Push-ups</b><small>as many as you can in 2 minutes</small></div>' + numBox('data-f="push" max="500" value="' + h(d.push) + '" placeholder="0" aria-label="Push-ups in 2 minutes"') + '<span class="live" data-live="push">' + h(liveFor('push')) + '</span></div>' +
      '<div class="sic-prt-ev"><div class="hd"><b>' + h(CNAME[c]) + '</b><small>your time</small></div>' + cardioChips() +
      '<div class="tm">' + numBox('data-f="min" max="99" value="' + h(d.min) + '" placeholder="min" aria-label="Minutes"') + '<span>:</span>' + numBox('data-f="sec" max="59" value="' + h(d.sec) + '" placeholder="sec" aria-label="Seconds"') + '</div><span class="live" data-live="time">' + h(liveFor('time')) + '</span></div></section>' +
      '<label class="sic-ffld"><span>Date of the test</span><input type="date" data-f="date" class="sic-in" value="' + h(d.date) + '" max="' + h(SIC.today()) + '"></label>' +
      '<section class="sic-fcard"><p class="sic-lvp" id="prtPrev">' + h(previewText()) + '</p></section>' +
      '<button type="button" class="sic-fbtn pri wide" id="prtScore" data-prt="score"' + (complete(draftRec()) ? '' : ' disabled') + '>Score it</button>';
  }
  function liveRefresh() {
    ['curl', 'push', 'time'].forEach(function (k) { var e = document.querySelector('#' + ID + ' [data-live="' + k + '"]'); if (e && e.textContent !== liveFor(k)) e.textContent = liveFor(k); });
    setText('prtPrev', previewText());
    var b = $('prtScore'); if (b) b.disabled = !complete(draftRec());
  }

  // ------------------------------------------------------------------ Result
  function shareText(r, rs) {
    var ov = rs.overall;
    return 'My SIC Navy PRT practice result: ' + (ov.pass ? ov.label + ', average ' + ov.avg : 'not passed') + '. ' + rs.events.map(function (e) { return e.short + ' ' + e.text; }).join(', ') + '.\n' +
      'To compare with me, open SIC > Settings > Extras & More > Navy PRT > Challenge a friend and paste this code:\n' + codeOf(r);
  }
  function resultHtml() {
    var R = ui.res, r, rs, ov, html, steps;
    if (!R) return top('Result') + '<p class="sic-lvp">Nothing to show yet.</p>';
    r = R.rec; rs = scoreOf(r);
    if (!rs) return top('Result') + '<p class="sic-lvp">Add your age first.</p>';
    ov = rs.overall;
    html = top('Result') + '<section class="sic-fcard sic-prt-big' + (ov.complete && !ov.pass ? ' bad' : '') + '"><small>' + (ov.complete ? 'Overall' : 'So far') + ' · ' + h(dtext(r.date)) + '</small>' +
      '<b class="lab">' + (ov.pass ? h(ov.label) : ov.complete ? 'Not passed' : 'Not complete') + '</b>' +
      '<span class="sub">' + (ov.pass ? 'Average ' + ov.avg + ' points' : ov.complete ? 'Below Probationary on ' + h(ov.failed.map(evShort).join(' and ')) : 'Fill in all three events for an overall score') + '</span>' +
      '<span class="who">' + h((r.sex === 'F' ? 'Female' : 'Male') + ' · ' + bracketText(rs) + ' · ' + ALT[r.alt].toLowerCase() + ' · ' + CSHORT[r.cardio]) + '</span></section>' +
      '<section class="sic-fcard sic-prt-evs">' + rs.events.map(evRow).join('') + '</section>';
    if (ov.complete && ov.pass && ov.next) html += '<p class="sic-lvp sic-prt-nextov"><b>To reach ' + h(ov.next.label) + ' overall</b>, raise your average by ' + ov.next.more + ' points.</p>';
    if (ov.complete && !ov.pass) html += '<p class="sic-lvp sic-prt-nextov"><b>Passing means Probationary or better on every event.</b> Each event above shows what it still needs.</p>';
    steps = P.nextSteps(rs).slice(0, 3);
    if (steps.length && ov.complete && ov.pass) html += '<h4 class="sic-lvh4">Where to improve next</h4><ul class="sic-prt-steps">' + steps.map(function (s) { return '<li><b>' + h(s.name) + '</b>: ' + h(s.text) + '</li>'; }).join('') + '</ul>';
    if (ov.complete) {
      html += '<div class="sic-prt-two">' + (R.saved ? '<button type="button" class="sic-fbtn" disabled><i class="fa-solid fa-check"></i> Saved</button>' : '<button type="button" class="sic-fbtn pri" data-prt="save"><i class="fa-solid fa-floppy-disk"></i> Save to history</button>') +
        '<button type="button" class="sic-fbtn" data-prt="share"><i class="fa-solid fa-share-nodes"></i> Share code</button></div>' +
        '<button type="button" class="sic-fbtn wide sic-prt-gap" data-prt="copy"><i class="fa-solid fa-copy"></i> Copy code</button>';
    }
    return html + '<p class="sic-prt-about">A practice score on the standards for your age and sex, not an official result. The real test is judged by people, so your command\'s count is the one that counts.</p>';
  }
  function showResult(rec, savedId, replace) {
    ui.res = { rec: rec, saved: savedId || null };
    if (replace) { ui.view = 'result'; draw(); } else go('result');
  }

  // ------------------------------------------------------------------ History
  function trend(list) {
    var pts = list.slice(0, 12).reverse().map(function (r) { var s = scoreOf(r); return s && s.overall.pass ? s.overall.avg : null; }), n = pts.length, W = 320, H = 92, bw, i, svg = '', mx = 100, v, y, vals = pts.filter(function (x) { return x !== null; });
    if (vals.length < 2) return '';
    bw = Math.min(26, (W - 8) / n - 6);
    for (i = 0; i < n; i++) {
      v = pts[i]; if (v === null) continue;
      y = 14 + (H - 14 - 16) * (1 - v / mx);
      svg += '<rect x="' + (4 + i * ((W - 8) / n) + 3).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (H - 16 - y).toFixed(1) + '" rx="3" fill="var(--brand-accent)"/>' +
        '<text x="' + (4 + i * ((W - 8) / n) + 3 + bw / 2).toFixed(1) + '" y="' + (y - 3).toFixed(1) + '" text-anchor="middle" class="sic-an-t" fill="currentColor">' + Math.round(v) + '</text>';
    }
    svg += '<text x="4" y="' + (H - 3) + '" class="sic-an-t" fill="currentColor">oldest</text><text x="' + (W - 4) + '" y="' + (H - 3) + '" text-anchor="end" class="sic-an-t" fill="currentColor">latest</text>';
    return '<h4 class="sic-lvh4">Average points</h4><svg viewBox="0 0 ' + W + ' ' + H + '" class="w-full" role="img" aria-label="Average points in your saved tests">' + svg + '</svg><p class="sic-lvp muted">Tests that were not passed are left out.</p>';
  }
  function historyHtml() {
    var H = store().history, html = top('History');
    if (!H.length) return html + '<section class="sic-fcard"><p class="sic-lvp">Nothing saved yet. Score a test and tap Save to history.</p></section>';
    html += '<section class="sic-fcard">' + H.map(function (r) {
      var rs = scoreOf(r), ov = rs ? rs.overall : null;
      return '<div class="sic-frow"><button type="button" class="main" data-prt="open-h" data-id="' + h(r.id) + '"><span class="nm">' + (ov && ov.pass ? h(ov.label) + ' · ' + ov.avg + ' avg' : 'Not passed') + '</span>' +
        '<span class="sb">' + h(dtext(r.date)) + ' · Curl-ups ' + r.curl + ' · Push-ups ' + r.push + ' · ' + h(CSHORT[r.cardio]) + ' ' + h(P.fmtTime(r.time)) + '</span></button>' +
        '<button type="button" class="ed" data-prt="del-h" data-id="' + h(r.id) + '" aria-label="Remove this result"><i class="fa-solid fa-trash"></i></button></div>';
    }).join('') + '</section>' + trend(H) + '<button type="button" class="sic-fbtn wide sic-prt-gap" data-prt="clear-h"><i class="fa-solid fa-trash"></i> Clear all results</button>';
    return html;
  }

  // ------------------------------------------------------------------ Aim for a level
  function defaultTarget() {
    var rs = scoreOf(latest()), ov = rs && rs.overall;
    if (ov && ov.complete) return ov.pass ? Math.max(0, ov.index - 1) : 11;
    return 8;
  }
  function targetsHtml() {
    var p = prof(), idx = ui.tgt === null ? defaultTarget() : ui.tgt, html = top('Aim for a level'), t, rs, last, lastRs, mine = {}, ks = ['curl', 'push'].concat(P.CARDIO), sel;
    if (!ageOk(p.age)) return html + '<section class="sic-fcard"><p class="sic-lvp">Add your age on the first screen and the standards for it show here.</p></section>';
    ui.tgt = idx; t = P.targets(idx, opts()); rs = { bracket: (function () { var b = P.bracketOf(p.sex, +p.age, p.alt); return { from: b.entry[0], to: b.entry[1], clamped: b.clamped }; })() };
    last = latest(); lastRs = last && last.sex === p.sex && last.alt === p.alt && last.age === +p.age ? scoreOf(last) : null;
    if (lastRs) lastRs.events.forEach(function (e) { mine[e.event] = e; });
    sel = '<select class="sic-in" data-f="tgt" aria-label="Level to aim for">' + P.LEVELS.map(function (l, i) { return '<option value="' + i + '"' + (i === idx ? ' selected' : '') + '>' + h(P.labelOf(i) + ' (' + P.POINTS[i] + ' points)') + '</option>'; }).join('') + '</select>';
    html += '<label class="sic-ffld"><span>Level to aim for</span>' + sel + '</label>' +
      '<section class="sic-fcard sic-prt-evs"><p class="sic-lvp"><b>' + h(P.labelOf(idx)) + '</b> on every event (' + P.POINTS[idx] + ' points each) for ' + h((p.sex === 'F' ? 'women' : 'men') + ', ' + bracketText(rs).toLowerCase() + ', ' + ALT[p.alt].toLowerCase()) + ':</p>' +
      ks.map(function (k) {
        var e = mine[k], more = P.EVENTS[k].more, txt = valText(k, t[k]) + (more ? ' or more' : ' or faster'), you = '';
        if (e) you = e.pass && e.index <= idx ? 'You: ' + e.text + ' (there)' : 'You: ' + e.text + ' (' + (more ? (t[k] - e.value) + ' more' : P.fmtTime(e.value - t[k]) + ' faster') + ' to go)';
        return '<div class="sic-prt-trow' + (k !== 'curl' && k !== 'push' && k !== p.cardio ? ' alt' : '') + '"><span class="nm">' + h(evName(k)) + '</span><b>' + h(txt) + '</b>' + (you ? '<small>' + h(you) + '</small>' : '') + '</div>';
      }).join('') + '</section>' +
      '<p class="sic-lvp">Pick one cardio event: the run, the 500-yard swim or the 450-meter swim. Your overall level is the one that matches the <b>average</b> of your three event scores, so a strong event can make up for a weaker one, and any event below Probationary fails the test.</p>';
    return html;
  }

  // ------------------------------------------------------------------ Challenge a friend
  function codeIn(text) { var m = /PRT(?:-[0-9A-Za-z]{1,5})+/.exec(String(text || '')); return m ? m[0] : String(text || '').trim(); }
  function challengeHtml() {
    var p = prof(), mine = latest(), F = store().friends, html = top('Challenge a friend');
    html += '<section class="sic-fcard"><label class="sic-ffld"><span>Your name (optional, up to 16 characters)</span><input type="text" class="sic-in" data-f="name" maxlength="16" value="' + h(p.name) + '" placeholder="Shown to your friend" aria-label="Your name" autocomplete="off"></label>';
    if (mine && scoreOf(mine)) {
      html += '<span class="sic-prt-lab">Your code (from your latest saved result)</span><code class="sic-prt-code" id="prtCode">' + h(codeOf(mine)) + '</code>' +
        '<div class="sic-prt-two"><button type="button" class="sic-fbtn pri" data-prt="share-mine"><i class="fa-solid fa-share-nodes"></i> Share</button><button type="button" class="sic-fbtn" data-prt="copy-mine"><i class="fa-solid fa-copy"></i> Copy</button></div>';
    } else html += '<p class="sic-lvp">Save one of your results first, then your code appears here.</p>';
    html += '<p class="sic-prt-note">A code holds your name (only if you add one), age, sex, altitude, cardio event and the three results. SIC sends nothing anywhere: you choose where to paste it.</p></section>' +
      '<section class="sic-fcard"><span class="sic-prt-lab">Paste your friend\'s code</span><textarea class="sic-ta" rows="3" data-f="paste" spellcheck="false" autocapitalize="characters" autocomplete="off" placeholder="PRT-XXXXX-XXXXX-..." aria-label="Your friend\'s code"></textarea>' +
      '<button type="button" class="sic-fbtn pri wide sic-prt-gap" data-prt="compare"><i class="fa-solid fa-scale-balanced"></i> Compare</button></section>';
    if (F.length) {
      html += '<h3 class="sic-fh3">Saved friends</h3><section class="sic-fcard">' + F.map(function (f) {
        var d = P.decode(f.code), rs = d ? scoreOf(d) : null, ov = rs && rs.overall;
        return '<div class="sic-frow"><button type="button" class="main" data-prt="friend-open" data-id="' + h(f.id) + '"><span class="nm">' + h(who(d)) + '</span><span class="sb">' + (ov ? (ov.pass ? h(ov.label) + ' · ' + ov.avg + ' avg' : 'Not passed') : '') + ' · ' + h(dtext(d ? d.date : '')) + '</span></button>' +
          '<button type="button" class="ed" data-prt="friend-del" data-id="' + h(f.id) + '" aria-label="Remove this friend"><i class="fa-solid fa-trash"></i></button></div>';
      }).join('') + '</section>';
    }
    return html;
  }
  function compareHtml() {
    var C = ui.cmp, me = latest(), f = C && C.f, ra = me && scoreOf(me), rb = f && scoreOf(f), html = top('Compare'), rows, name, oa, ob, t, ks, better, split = false;
    if (!ra || !rb) return html + '<p class="sic-lvp">These results could not be compared.</p>';
    name = who(f); oa = ra.overall; ob = rb.overall;
    html += '<section class="sic-fcard sic-prt-cmp"><div class="hd"><span></span><b>You</b><b>' + h(name) + '</b></div>' +
      '<div class="r"><span class="k">Overall</span><span>' + (oa.pass ? h(oa.label) + '<small>avg ' + oa.avg + '</small>' : 'Not passed') + '</span><span>' + (ob.pass ? h(ob.label) + '<small>avg ' + ob.avg + '</small>' : 'Not passed') + '</span></div>';
    rows = P.compare(ra, rb);
    rows.forEach(function (r) {
      var a = r.a, b = r.b, k = r.event, v;
      if (a && b) v = r.same ? 'Level' : (r.diff > 0 ? 'You' : name) + (P.EVENTS[k].unit === 'time' ? (r.diff > 0 ? ' were ' : ' was ') + r.diffText + ' faster' : ' did ' + r.diffText + ' more');
      else { v = a ? 'Only you did this event' : 'Only ' + name + ' did this event'; split = true; }
      html += '<div class="r"><span class="k">' + h(evShort(k)) + '</span><span>' + (a ? h(a.text) + '<small>' + a.points + ' pts</small>' : '-') + '</span><span>' + (b ? h(b.text) + '<small>' + b.points + ' pts</small>' : '-') + '</span></div><p class="v">' + h(v) + '</p>';
    });
    html += '</section><p class="sic-lvp muted">' + (split ? 'You chose different cardio events, so compare their points. ' : '') + 'Points are scored on each person\'s own age and sex table, so they are the fair way to compare. The counts and times are shown too.</p>';
    if (ob.pass && ageOk(prof().age)) {
      t = P.targets(ob.index, { sex: me.sex, age: me.age, alt: me.alt });
      if (oa.pass && oa.index <= ob.index) html += '<p class="sic-lvp"><b>You are at or above ' + h(name) + '\'s level.</b></p>';
      else if (t) {
        ks = ['curl', 'push', me.cardio];
        html += '<h4 class="sic-lvh4">To match ' + h(name) + '\'s level (' + h(ob.label) + ')</h4><section class="sic-fcard sic-prt-evs">' + ks.map(function (k) {
          return '<div class="sic-prt-trow"><span class="nm">' + h(evName(k)) + '</span><b>' + h(valText(k, t[k]) + (P.EVENTS[k].more ? ' or more' : ' or faster')) + '</b></div>';
        }).join('') + '</section><p class="sic-lvp muted">That is what each event needs for you, at your age, to land on their level overall.</p>';
      }
    }
    better = store().friends.some(function (x) { return x.code === C.code; });
    html += better ? '<p class="sic-lvp muted"><i class="fa-solid fa-check"></i> Saved in your friends list.</p>' : '<button type="button" class="sic-fbtn wide sic-prt-gap" data-prt="friend-add"><i class="fa-solid fa-user-plus"></i> Save ' + h(name) + ' to my friends</button>';
    return html;
  }

  // ------------------------------------------------------------------ Guided test
  function newTest() { return { phase: 'intro', i: 0, order: ['curl', 'push', prof().cardio], vals: { curl: null, push: null, time: null }, count: 0, entry: null, t0: 0, restAt: 0, leadAt: 0, nextCall: 15, nextMin: 1, last: -1 }; }
  function curEv(T) { return T.order[T.i]; }
  function isTimed(ev) { return ev === 'curl' || ev === 'push'; }
  function testHtml() {
    var T = ui.test, ev, html, n;
    if (!T) return top('Guided test') + '<p class="sic-lvp">No test is running.</p>';
    ev = curEv(T); n = T.i + 1;
    if (T.phase === 'intro') {
      return top('Guided test') + '<section class="sic-fcard"><p class="sic-lvp">Three events in this order: <b>curl-ups</b> (2:00), <b>push-ups</b> (2:00), then your <b>' + h(CNAME[T.order[2]]) + '</b>. SIC runs the clock, calls the time every 15 seconds and counts your taps. The guide allows 2 to 15 minutes of rest between events, and SIC times that rest too.</p>' +
        '<p class="sic-prt-note">Warm up first and stop if anything hurts. In the real test a partner counts and people watch your form; here you count honestly. For curl-ups, hand your phone to whoever holds your feet and let them tap each good rep.</p>' +
        '<div class="sic-wchips"><button type="button" class="sic-fchip' + (voiceOn() ? ' on' : '') + '" data-prt="t-voice" aria-pressed="' + (voiceOn() ? 'true' : 'false') + '"><i class="fa-solid fa-volume-high"></i> Spoken calls: ' + (voiceOn() ? 'on' : 'off') + '</button></div>' +
        '<button type="button" class="sic-fbtn pri wide sic-prt-gap" data-prt="t-begin"><i class="fa-solid fa-play"></i> Begin</button></section>';
    }
    if (T.phase === 'ready') {
      html = top('Event ' + n + ' of 3') + '<section class="sic-fcard sic-prt-ready"><b class="lab">' + h(evName(ev)) + '</b><span class="sub">' + (isTimed(ev) ? '2:00 on the clock' : 'As fast as you can') + '</span>';
      if (T.i > 0) html += '<div class="sic-prt-rest"><small>Rest so far</small><b class="clock sm" id="prtRest">' + clock((Date.now() - T.restAt) / 1000) + '</b><span class="sic-lvbar big"><i id="prtRestBar" style="width:0%"></i><em class="mk" style="left:' + (120 / 900 * 100).toFixed(2) + '%"></em></span><p class="sic-lvp" id="prtRestMsg">' + h(restMsg((Date.now() - T.restAt) / 1000)) + '</p></div>';
      html += '<ul class="sic-prt-steps">' + CUES[ev].map(function (c) { return '<li>' + h(c) + '</li>'; }).join('') + '</ul>' +
        (isTimed(ev) ? '<p class="sic-prt-note">Tap +1 for each good rep while the clock runs, or enter the number afterwards.</p>' : '') +
        '<button type="button" class="sic-fbtn pri wide" data-prt="t-start"><i class="fa-solid fa-play"></i> Start (' + LEAD + ' second countdown)</button>' +
        '<button type="button" class="sic-fbtn wide sic-prt-gap" data-prt="t-manual">I already did this one: enter it by hand</button>' +
        '<button type="button" class="sic-fbtn wide sic-prt-gap" data-prt="t-stop">Stop the test</button></section>';
      return html;
    }
    if (T.phase === 'lead') {
      return topNoBack(evName(ev)) + '<section class="sic-fcard sic-prt-run center"><small>Get ready</small><b class="clock" id="prtClock">' + LEAD + '</b><button type="button" class="sic-fbtn wide" data-prt="t-abort">Cancel</button></section>';
    }
    if (T.phase === 'run') {
      if (isTimed(ev)) {
        return topNoBack(evName(ev)) + '<section class="sic-fcard sic-prt-run center"><small>Time left</small><b class="clock" id="prtClock">' + clock(EV_SEC) + '</b><span class="sic-lvbar big"><i id="prtBar" style="width:0%"></i></span>' +
          '<div class="cnt"><b id="prtCount">' + T.count + '</b><small>counted</small></div><button type="button" class="sic-fbtn pri sic-prt-plus" data-prt="t-plus" aria-label="Count one more"><i class="fa-solid fa-plus"></i> 1</button>' +
          '<div class="sic-prt-two"><button type="button" class="sic-fbtn" data-prt="t-minus">Take one off</button><button type="button" class="sic-fbtn" data-prt="t-end">End early</button></div></section>';
      }
      return topNoBack(evName(ev)) + '<section class="sic-fcard sic-prt-run center"><small>Elapsed</small><b class="clock" id="prtClock">0:00</b><button type="button" class="sic-fbtn pri sic-prt-plus" data-prt="t-end"><i class="fa-solid fa-flag-checkered"></i> Finish</button><button type="button" class="sic-fbtn wide sic-prt-gap" data-prt="t-abort">Cancel</button></section>';
    }
    if (T.phase === 'entry') {
      html = top(evName(ev)) + '<section class="sic-fcard sic-prt-ent"><p class="sic-lvp">' + (isTimed(ev) ? 'Check the count and fix it if you need to.' : 'Check the time and fix it if you need to.') + '</p>';
      if (isTimed(ev)) html += '<div class="stp"><button type="button" class="sic-fbtn" data-prt="t-dec" aria-label="One less">&minus;</button>' + numBox('data-f="tv" max="500" value="' + h(T.entry.v) + '" aria-label="Count"') + '<button type="button" class="sic-fbtn" data-prt="t-inc" aria-label="One more">+</button></div>';
      else html += '<div class="tm">' + numBox('data-f="tmin" max="99" value="' + h(T.entry.min) + '" placeholder="min" aria-label="Minutes"') + '<span>:</span>' + numBox('data-f="tsec" max="59" value="' + h(T.entry.sec) + '" placeholder="sec" aria-label="Seconds"') + '</div>';
      html += '<p class="sic-prt-live" id="prtEntryLive">' + h(entryLive(T)) + '</p><div class="sic-prt-two"><button type="button" class="sic-fbtn" data-prt="t-redo">Do it again</button><button type="button" class="sic-fbtn pri" data-prt="t-save">' + (T.i >= 2 ? 'Finish' : 'Save and continue') + '</button></div></section>';
      return html;
    }
    return top('Guided test') + '<p class="sic-lvp">Done.</p>';
  }
  function restMsg(sec) { return sec < 120 ? 'Rest at least 2:00 before the next event. You can start sooner, but the guide asks for 2 to 15 minutes between events.' : sec <= 900 ? 'Ready when you are. The guide allows up to 15 minutes between events.' : 'Over 15 minutes: the guide allows 2 to 15 minutes between events.'; }
  function entryValue(T) { var ev = curEv(T); return isTimed(ev) ? num(T.entry.v) : timeOf(T.entry.min, T.entry.sec); }
  function entryLive(T) {
    var ev = curEv(T), v = entryValue(T), e;
    if (v === null) return !isTimed(ev) && num(T.entry.sec) !== null && num(T.entry.sec) > 59 ? 'Seconds go up to 59.' : '';
    if (!ageOk(prof().age)) return '';
    e = P.scoreEvent(ev, v, opts());
    return e ? (e.pass ? e.points + ' points · ' + e.label : 'Below Probationary: this event is not passed.') : '';
  }

  var tick = null;
  function stopTick() { if (tick) { clearInterval(tick); tick = null; } }
  function startTick() { stopTick(); tick = setInterval(onTick, 100); }
  function onTick() {
    var T = ui.test, m = $(ID), now = Date.now(), ev, el, n, w;
    if (!T || !m || m.classList.contains('hidden') || ui.view !== 'test') { stopTick(); return; }
    ev = curEv(T);
    if (T.phase === 'lead') {
      n = Math.ceil((T.leadAt - now) / 1000);
      if (n <= 0) { beginRun(); return; }
      if (n !== T.last) { T.last = n; setText('prtClock', String(n)); if (n <= 3) beep('tick'); }
    } else if (T.phase === 'run') {
      el = (now - T.t0) / 1000;
      if (isTimed(ev)) {
        if (el >= EV_SEC) { endRun(false); return; }
        if (el >= T.nextCall) { n = Math.floor(el / 15) * 15; if (CALL[n]) { say(CALL[n]); beep('log'); } T.nextCall = n + 15; }
        setText('prtClock', clock(Math.ceil(EV_SEC - el)));
        w = $('prtBar'); if (w) w.style.width = Math.min(100, el / EV_SEC * 100).toFixed(1) + '%';
      } else {
        if (el >= T.nextMin * 60) { n = Math.floor(el / 60); say(n === 1 ? 'One minute' : n + ' minutes'); beep('log'); T.nextMin = n + 1; }
        setText('prtClock', clock(Math.floor(el)));
      }
    } else if (T.phase === 'ready' && T.i > 0) {
      el = (now - T.restAt) / 1000;
      setText('prtRest', clock(el)); setText('prtRestMsg', restMsg(el));
      w = $('prtRestBar'); if (w) w.style.width = Math.min(100, el / 900 * 100).toFixed(1) + '%';
    } else stopTick();
  }
  function beginLead() { var T = ui.test; hush(); T.phase = 'lead'; T.leadAt = Date.now() + LEAD * 1000; T.last = -1; say('Get ready'); draw(); startTick(); }
  function beginRun() {
    var T = ui.test; T.phase = 'run'; T.t0 = Date.now(); T.count = 0; T.nextCall = 15; T.nextMin = 1;
    beep('log'); buzz(150); say('Go'); draw(); startTick();
  }
  function endRun(early) {
    var T = ui.test, ev = curEv(T), sec = Math.round((Date.now() - T.t0) / 1000);
    stopTick();
    if (isTimed(ev)) { if (!early) { beep('rest'); buzz([200, 100, 200]); say('Time'); } T.entry = { v: String(T.count) }; }
    else { beep('rest'); buzz([200, 100, 200]); say(clock(sec).split(':')[0] + ' minutes ' + (sec % 60) + ' seconds'); T.entry = { min: String(Math.floor(sec / 60)), sec: pad2(sec % 60) }; }
    T.phase = 'entry'; draw();
  }
  function abortEvent() { var T = ui.test; stopTick(); hush(); if (!T) return; T.phase = 'ready'; if (T.i === 0) T.restAt = 0; draw(); if (T.i > 0) startTick(); }
  function saveEntry() {
    var T = ui.test, ev = curEv(T), v = entryValue(T);
    if (v === null || (!isTimed(ev) && v <= 0)) { SIC.toast(isTimed(ev) ? 'Enter how many you did' : 'Enter your time (seconds go up to 59)'); return; }
    if (isTimed(ev)) T.vals[ev] = v; else T.vals.time = v;
    if (T.i >= 2) { finishTest(); return; }
    T.i++; T.phase = 'ready'; T.restAt = Date.now(); draw(); startTick();
  }
  function finishTest() {
    var T = ui.test, d = ui.draft, t = T.vals.time;
    stopTick(); hush();
    d.curl = T.vals.curl === null ? '' : String(T.vals.curl); d.push = T.vals.push === null ? '' : String(T.vals.push);
    d.min = t === null ? '' : String(Math.floor(t / 60)); d.sec = t === null ? '' : pad2(t % 60); d.date = SIC.today();
    prof().cardio = T.order[2]; save();
    ui.test = null; ui.stack = ['home'];
    showResult(draftRec(), null, true);
  }
  function closedWindow() {
    var T = ui.test;
    stopTick(); hush();
    if (T && (T.phase === 'lead' || T.phase === 'run')) T.phase = 'ready';
  }
  SIC.on('modal:close', function (id) { if (id === ID) closedWindow(); });

  // ------------------------------------------------------------------ views, drawing, navigation
  var VIEWS = { home: homeHtml, enter: enterHtml, result: resultHtml, history: historyHtml, targets: targetsHtml, challenge: challengeHtml, compare: compareHtml, test: testHtml };
  function draw(keep) {
    var m = $(ID), keepTop = m ? m.scrollTop : 0, html;
    try { html = (VIEWS[ui.view] || homeHtml)(); } catch (e) { SIC.err(e, 'prt ' + ui.view); html = '<p class="sic-lvp">This screen could not be drawn.</p>'; }
    m = SIC.modal(ID, 'Navy PRT', html, { icon: 'fa-anchor' });
    if (!m.getAttribute('data-prtbound')) {
      m.setAttribute('data-prtbound', '1');
      m.addEventListener('click', guard, true);
      m.addEventListener('mousedown', guard, true);
      m.addEventListener('click', onClick);
      m.addEventListener('input', onInput);
      m.addEventListener('change', onInput);
      if (SIC.back) SIC.back.add(ID, androidBack);
    }
    m.scrollTop = keep ? keepTop : 0;
  }
  function go(v) { if (ui.view !== v) ui.stack.push(ui.view); ui.view = v; draw(); }
  function goBack() {
    var T = ui.test;
    if (ui.view === 'test' && T && (T.phase === 'lead' || T.phase === 'run')) { abortEvent(); return; }
    if (ui.view === 'test' && T && T.phase === 'intro') ui.test = null;
    ui.view = ui.stack.pop() || 'home';
    draw();
  }
  function running() { var T = ui.test; return !!(T && ui.view === 'test' && (T.phase === 'lead' || T.phase === 'run')); }
  function androidBack() {
    if (running()) { SIC.toast('Use Cancel or End early to stop the clock'); return; }
    if (ui.view === 'home') SIC.closeModal(ID); else goBack();
  }
  function guard(e) {                                                       // while the clock runs the window cannot be closed by a stray tap on the X or the backdrop
    var t = e.target, x = t && t.closest ? t.closest('[data-x]') : null;
    if (!running()) return;
    if ((e.type === 'click' && x) || (e.type === 'mousedown' && t === $(ID))) { e.stopPropagation(); e.preventDefault(); SIC.toast('Use Cancel or End early to stop the clock'); }
  }
  function open(v) {
    if (!on()) { SIC.toast('Navy PRT is switched off in Settings > Extras & More'); return; }
    store();
    ui.stack = []; ui.view = v && VIEWS[v] ? v : 'home';
    draw();
    SIC.openModal(ID);
  }
  function needAge() {
    if (ageOk(prof().age)) return false;
    SIC.toast('Add your age first');
    var i = document.querySelector('#' + ID + ' [data-f="age"]');
    if (i && i.scrollIntoView) { try { i.scrollIntoView({ block: 'center' }); } catch (e) { /* fine */ } }
    return true;
  }
  function findById(list, id) { var i; for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function openCompare(code, id) {
    var f = P.decode(codeIn(code)), me = latest();
    if (!f) { SIC.toast('That code does not look right. Paste the whole code, starting with PRT-'); return; }
    if (!me) { SIC.toast('Save one of your own results first'); return; }
    ui.cmp = { code: P.encode({ name: f.name, sex: f.sex, alt: f.alt, cardio: f.cardio, age: f.age, curl: f.curl, push: f.push, time: f.time, date: f.date }), f: f, id: id || null };   // (the same friend always has the same code, however it was pasted)
    go('compare');
  }

  // ------------------------------------------------------------------ taps and typing
  var ACT = {
    back: function () { goBack(); },
    set: function (b) {
      var k = b.getAttribute('data-k'), v = b.getAttribute('data-v'), p = prof();
      if (k === 'sex') p.sex = v === 'F' ? 'F' : 'M';
      else if (k === 'alt') p.alt = v === 'high' ? 'high' : 'low';
      else if (k === 'cardio' && P.CARDIO.indexOf(v) >= 0) p.cardio = v;
      else return;
      save(); draw(true);
    },
    enter: function () { if (!needAge()) go('enter'); },
    test: function () { if (needAge()) return; if (!ui.test || ui.test.phase === 'done') ui.test = newTest(); go('test'); },
    targets: function () { go('targets'); },
    history: function () { go('history'); },
    challenge: function () { go('challenge'); },
    score: function () { var r = draftRec(); if (!complete(r)) { SIC.toast('Fill in all three events first'); return; } showResult(r, null, false); },
    save: function () {
      var R = ui.res, H = store().history, rec;
      if (!R || R.saved) return;
      rec = recOf(R.rec); rec.date = R.rec.date; rec.id = newId(); rec.ts = Date.now();
      H.unshift(rec); if (H.length > MAXH) H.length = MAXH;
      save(); R.saved = rec.id; ui.draft = blankDraft(); draw(true); SIC.toast('Saved to history');
    },
    copy: function () { if (ui.res && SIC.copy(codeOf(ui.res.rec))) SIC.toast('Code copied'); },
    share: function () { var R = ui.res, rs = R && scoreOf(R.rec); if (rs) SIC.share('SIC Navy PRT result', shareText(R.rec, rs)); },
    'copy-mine': function () { var m = latest(); if (m && SIC.copy(codeOf(m))) SIC.toast('Code copied'); },
    'share-mine': function () { var m = latest(), rs = m && scoreOf(m); if (rs) SIC.share('SIC Navy PRT result', shareText(m, rs)); },
    'open-h': function (b) { var r = findById(store().history, b.getAttribute('data-id')); if (r) showResult(r, r.id, false); },
    'del-h': function (b) {
      var id = b.getAttribute('data-id');
      SIC.choose({ title: 'Remove this result?', message: 'It is removed from your history only.', options: [{ label: 'Remove', value: 'y', kind: 'danger' }] }, function (v) {
        if (v !== 'y') return;
        var H = store().history, i; for (i = 0; i < H.length; i++) if (H[i].id === id) { H.splice(i, 1); break; }
        save(); draw(true);
      });
    },
    'clear-h': function () {
      SIC.choose({ title: 'Clear all results?', message: 'All ' + store().history.length + ' saved results are removed. Your friends list stays.', options: [{ label: 'Clear all', value: 'y', kind: 'danger' }] }, function (v) {
        if (v !== 'y') return;
        store().history = []; save(); draw(true);
      });
    },
    compare: function () { var t = document.querySelector('#' + ID + ' [data-f="paste"]'); openCompare(t ? t.value : '', null); },
    'friend-open': function (b) { var f = findById(store().friends, b.getAttribute('data-id')); if (f) openCompare(f.code, f.id); },
    'friend-add': function () {
      var C = ui.cmp, F = store().friends;
      if (!C || F.some(function (x) { return x.code === C.code; })) return;
      if (F.length >= MAXF) { SIC.toast('You can keep ' + MAXF + ' friends. Remove one first.'); return; }
      F.unshift({ id: newId(), code: C.code, name: C.f.name || '', saved: Date.now() });
      save(); draw(true); SIC.toast('Saved');
    },
    'friend-del': function (b) {
      var id = b.getAttribute('data-id'), f = findById(store().friends, id), d = f && P.decode(f.code);
      SIC.choose({ title: 'Remove ' + who(d) + '?', message: 'They are removed from your list only.', options: [{ label: 'Remove', value: 'y', kind: 'danger' }] }, function (v) {
        if (v !== 'y') return;
        var F = store().friends, i; for (i = 0; i < F.length; i++) if (F[i].id === id) { F.splice(i, 1); break; }
        save(); draw(true);
      });
    },
    // the guided test
    't-begin': function () { var T = ui.test; if (!T) return; T.phase = 'ready'; draw(); },
    't-voice': function () { SIC.cfg.set('prtSpeak', !voiceOn()); draw(true); },
    't-start': function () { beginLead(); },
    't-abort': function () { abortEvent(); },
    't-plus': function () {
      var T = ui.test; if (!T || T.phase !== 'run') return;
      T.count++; setText('prtCount', String(T.count));
      try { if (SIC.cfg.get('padHaptic') !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) { /* no vibration */ }
    },
    't-minus': function () { var T = ui.test; if (!T || T.phase !== 'run' || T.count < 1) return; T.count--; setText('prtCount', String(T.count)); },
    't-end': function () { var T = ui.test; if (T && T.phase === 'run') endRun(true); },
    't-manual': function () {
      var T = ui.test, ev; if (!T) return;
      ev = curEv(T); T.entry = isTimed(ev) ? { v: '' } : { min: '', sec: '' }; T.phase = 'entry'; stopTick(); draw();
    },
    't-redo': function () { var T = ui.test; if (!T) return; T.phase = 'ready'; draw(); if (T.i > 0) startTick(); },
    't-dec': function () { var T = ui.test, v; if (!T) return; v = num(T.entry.v) || 0; T.entry.v = String(Math.max(0, v - 1)); syncEntry(); },
    't-inc': function () { var T = ui.test, v; if (!T) return; v = num(T.entry.v) || 0; T.entry.v = String(Math.min(500, v + 1)); syncEntry(); },
    't-save': function () { if (ui.test) saveEntry(); },
    't-resume': function () { if (ui.test) { ui.view = 'test'; ui.stack = ['home']; draw(); if (ui.test.phase === 'ready' && ui.test.i > 0) startTick(); } },
    't-discard': function () {
      SIC.choose({ title: 'Discard this test?', message: 'The events you finished are thrown away.', options: [{ label: 'Discard', value: 'y', kind: 'danger' }] }, function (v) { if (v === 'y') { stopTick(); hush(); ui.test = null; draw(true); } });
    },
    't-stop': function () {
      var T = ui.test;
      SIC.choose({ title: 'Stop the test?', message: 'You can keep the events you finished and enter the rest by hand.', options: [{ label: 'Keep them and enter the rest', value: 'keep' }, { label: 'Discard the test', value: 'drop', kind: 'danger' }] }, function (v) {
        var d = ui.draft;
        if (!v || !T) return;
        stopTick(); hush();
        if (v === 'keep') {
          if (T.vals.curl !== null) d.curl = String(T.vals.curl);
          if (T.vals.push !== null) d.push = String(T.vals.push);
          if (T.vals.time !== null) { d.min = String(Math.floor(T.vals.time / 60)); d.sec = pad2(T.vals.time % 60); }
          prof().cardio = T.order[2]; save(); ui.test = null; ui.stack = ['home']; ui.view = 'enter'; draw();
        } else { ui.test = null; ui.stack = []; ui.view = 'home'; draw(); }
      });
    }
  };
  function syncEntry() { var T = ui.test, i = document.querySelector('#' + ID + ' [data-f="tv"]'); if (!T) return; if (i) i.value = T.entry.v; setText('prtEntryLive', entryLive(T)); }
  function onClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-prt]') : null, a;
    if (!b || b.disabled) return;
    a = b.getAttribute('data-prt');
    if (!ACT[a]) return;
    try { ACT[a](b); } catch (x) { SIC.err(x, 'prt ' + a); }
  }
  function onInput(e) {
    var t = e.target, f = t && t.getAttribute ? t.getAttribute('data-f') : null, T = ui.test, p = prof();
    if (!f) return;
    try {
      if (f === 'age') { p.age = t.value; save(); setText('prtBr', brText()); }
      else if (f === 'curl' || f === 'push' || f === 'min' || f === 'sec' || f === 'date') { ui.draft[f] = t.value; liveRefresh(); }
      else if (f === 'name') { p.name = String(t.value || '').slice(0, 16); save(); var c = $('prtCode'), m = latest(); if (c && m) c.textContent = codeOf(m); }
      else if (f === 'tgt' && e.type === 'change') { ui.tgt = Math.max(0, Math.min(11, +t.value || 0)); draw(true); }
      else if (T && f === 'tv') { T.entry.v = t.value; setText('prtEntryLive', entryLive(T)); }
      else if (T && f === 'tmin') { T.entry.min = t.value; setText('prtEntryLive', entryLive(T)); }
      else if (T && f === 'tsec') { T.entry.sec = t.value; setText('prtEntryLive', entryLive(T)); }
    } catch (x) { SIC.err(x, 'prt input'); }
  }

  // ------------------------------------------------------------------ settings
  SIC.settings.group({ id: 'prt', page: 'extras', title: 'Navy PRT', icon: 'fa-anchor', rows: [
    { key: 'prtOn', type: 'toggle', label: 'Navy PRT practice scorer', def: true, help: 'Curl-ups, push-ups and a 1.5-mile run or swim scored on the Navy standards for your age and sex, with a guided timed test and a way to compare with a friend. Practice only, not an official score.', onChange: function () { try { if (SIC.levels) SIC.levels.render(); } catch (e) { /* the Levels card follows next time */ } } },
    { id: 'prtOpen', type: 'button', label: 'Open Navy PRT', help: 'Enter a result, run a guided test, aim for a level or challenge a friend.', btn: 'Open' },
    { key: 'prtSpeak', type: 'toggle', label: 'Spoken calls in the guided test', def: true, help: 'The voice calls the time every 15 seconds. The beeps and the clock work without it. It uses your phone\'s own voice, so turn the volume up.' }
  ] });
  SIC.settings.action('prtOpen', function () {
    if (typeof toggleSettingsModal === 'function' && $('settingsModal') && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal();
    open();
  });

  SIC.prt = { open: open, close: function () { SIC.closeModal(ID); }, on: on, state: function () { return { ui: ui, S: store() }; }, score: scoreOf, store: store, reset: function () { S = null; ui.view = 'home'; ui.stack = []; ui.test = null; ui.res = null; ui.cmp = null; ui.tgt = null; ui.draft = blankDraft(); }, codeIn: codeIn };
})();
