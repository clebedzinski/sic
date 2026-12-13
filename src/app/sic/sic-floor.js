/* ============================================================================================
   SIC on the gym floor (v0.21.0, wave 4 of the ideas list)
     #42 gym mode: big boxes and buttons, high contrast, the extras hidden; for gloves, sweaty thumbs, a phone on the floor.
         A Gym mode chip at the top of the Log, Settings, or "gym mode on" to Sics.
     #63 status pill: when a rest is running and the Log's own timer isn't in view (another tab, or scrolled down), a small
         capsule at the top shows the countdown and what's next; tap it for -15 / +15 / Skip and the next set.
     #77 readiness: once a day, before the first set, "How ready are you?" (sleep, energy, soreness: three taps). A low score
         makes today's suggested weights 90% and tells Sics; a high one gets a nod.
     #102 explain this: press and hold almost anything for a moment and Sics flies over and says what it is
         (from the manual; with Smart Sics on he can be asked more).
     #115 hologram tilt: tilt the phone and Sics shifts in fake 3D (motion sensor; off in Settings or with reduced motion).
     #70 What's New as cards: after an update (and from the What's New list) the new version plays as swipeable cards.
   SIC.floor { gym(on), pill(), ready(), setReady(a), explain(el), tilt(), newCards(v) }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h;
  SIC.cfg.def('gymMode', false); SIC.cfg.def('statusPill', true); SIC.cfg.def('readyAsk', true); SIC.cfg.def('readyDay', null);
  SIC.cfg.def('explainHold', true); SIC.cfg.def('sicsTilt', true); SIC.cfg.def('newCards', true);
  SIC.cfg.def('prevCol', false);
  function prevApply() { document.body.classList.toggle('sic-showprev', SIC.cfg.get('prevCol') === true); }
  prevApply(); SIC.on('cfg:prevCol', prevApply);
  SIC.settings.group({ id: 'cardviz', rows: [{ key: 'prevCol', type: 'toggle', label: 'Prev column', def: false, help: 'The PREV column with last time\'s weight × reps. Off since 0.21.1: the faint ghost numbers in the boxes show the same thing and leave room for bigger boxes.', onChange: function () { prevApply(); } }] });
  function dkey(t) { var d = new Date(t || Date.now()), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function rerender() { try { renderExercises(); } catch (e) {} }
  function reduced() { try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function anyDone() { try { var p = activePartnerKey(); return Object.keys(appState.currentSession).some(function (k) { return (appState.currentSession[k].sets || []).some(function (s) { return isSetDone(s, p); }); }); } catch (e) { return false; } }

  // ------------------------------------------------------------------ #42 gym mode
  function gym(on) {
    if (on === undefined) on = !SIC.cfg.get('gymMode');
    SIC.cfg.set('gymMode', !!on); apply(); rerender();
    return !!on;
  }
  function apply() { document.body.classList.toggle('sic-gym', !!SIC.cfg.get('gymMode')); }
  apply();
  SIC.on('cfg:gymMode', apply);
  function gymChip() {
    if (!$('exerciseCardsContainer')) return;
    var on = !!SIC.cfg.get('gymMode');
    SIC.toolChip('data-gymchip', '<button type="button" data-gymchip class="sic-tchip sic-gymchip' + (on ? ' on' : '') + '" aria-pressed="' + (on ? 'true' : 'false') + '"><i class="fa-solid fa-hand-fist"></i> Gym mode</button>');
  }


  // ------------------------------------------------------------------ #77 readiness
  var QS = [['sleep', 'Sleep', ['Bad', 'Okay', 'Great']], ['energy', 'Energy', ['Low', 'Okay', 'High']], ['sore', 'Soreness', ['A lot', 'Some', 'None']]];
  function ready() { var r = SIC.cfg.get('readyDay'); return r && r.d === dkey() ? r : null; }
  function score(a) { var s = 0, n = 0; QS.forEach(function (q) { if (a[q[0]] != null) { s += a[q[0]]; n++; } }); return n === 3 ? Math.round(40 + s / 6 * 60) : null; }
  function band(sc) { return sc == null ? '' : sc < 60 ? 'low' : sc < 80 ? 'ok' : 'high'; }
  function setReady(a) {
    var cur = Object.assign({}, (ready() || {}).a || {}, a || {}), sc = score(cur);
    SIC.cfg.set('readyDay', { d: dkey(), a: cur, s: sc, skip: false });
    if (sc != null) {
      var b = band(sc);
      if (SIC.quip) SIC.quip(b === 'low' ? 'Readiness ' + sc + '. Light day: I\'ve knocked today\'s suggestions down to 90%. Showing up is the win.' : b === 'high' ? 'Readiness ' + sc + '. Good day to push. Go get a number.' : 'Readiness ' + sc + '. Normal day. Do the plan.');
      if (cur.sore === 0 && SIC.bodymap && SIC.bodymap.openSore && !Object.keys(SIC.bodymap.sore()).length) setTimeout(function () { SIC.bodymap.openSore(); }, 600);
      SIC.emit('ready:set', { score: sc, band: b });
    }
    rerender();
    return sc;
  }
  function readyHtml() {
    var a = (ready() || {}).a || {};
    return '<div class="sic-ready" id="sicReady"><div class="sic-ready-h"><img src="sic/sics-still.png" alt=""><b>How ready are you today?</b></div>' +
      QS.map(function (q) { return '<div class="sic-ready-r"><span>' + q[1] + '</span>' + q[2].map(function (t, i) { return '<button type="button" data-ready="' + q[0] + '" data-v="' + i + '" class="' + (a[q[0]] === i ? 'on' : '') + '">' + t + '</button>'; }).join('') + '</div>'; }).join('') +
      '<button type="button" data-ready="skip" class="sic-ready-skip">Not today</button></div>';
  }
  function openReady() { SIC.modal('sicReadyM', 'How ready are you?', readyHtml()); SIC.openModal('sicReadyM'); }
  function readyCard() {
    var box = $('exerciseCardsContainer'); if (!box) return;
    var r = ready();
    if (SIC.cfg.get('readyAsk') === false || !box.children.length || (r && r.skip) || (anyDone() && !(r && r.s != null))) { SIC.toolChip('data-readychip', ''); return; }
    var sc = r && r.s != null ? r.s : null;
    SIC.toolChip('data-readychip', '<button type="button" data-readychip class="sic-tchip sic-readychip' + (sc == null ? ' ask' : ' ' + band(sc)) + '"><i class="fa-solid ' + (sc == null ? 'fa-battery-half' : sc < 60 ? 'fa-battery-quarter' : sc < 80 ? 'fa-battery-three-quarters' : 'fa-battery-full') + '"></i> ' + (sc == null ? 'Ready?' : 'Ready ' + sc) + '</button>');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-ready],[data-gymchip],[data-readychip]') : null; if (!b) return;
    if (b.hasAttribute('data-readychip')) { e.preventDefault(); openReady(); return; }
    e.preventDefault();
    if (b.hasAttribute('data-gymchip')) { var on = gym(); SIC.toast(on ? 'Gym mode: big buttons, no extras.' : 'Gym mode off.'); return; }
    var k = b.getAttribute('data-ready');
    if (k === 'skip') { SIC.cfg.set('readyDay', { d: dkey(), a: {}, s: null, skip: true }); SIC.closeModal('sicReadyM'); rerender(); return; }
    var o = {}; o[k] = +b.getAttribute('data-v'); var sc = setReady(o);
    var m = $('sicReadyM'); if (m && !m.classList.contains('hidden')) { if (sc != null) setTimeout(function () { SIC.closeModal('sicReadyM'); }, 350); else { var bx = m.querySelector('#sicReady'); if (bx) bx.outerHTML = readyHtml(); } }
  });

  // ------------------------------------------------------------------ #63 the status pill
  var PILL = { open: false, t: 0 };
  function restLeft() {
    try { var best = null; Object.keys(partnerRestTimers).forEach(function (k) { var t = partnerRestTimers[k]; if (t && t.endAt > Date.now()) { var l = (t.endAt - Date.now()) / 1000; if (!best || l < best.l) best = { k: k, l: l, total: t.total || 0 }; } }); return best; } catch (e) { return null; }
  }
  function logTimerVisible() {
    if (document.body.getAttribute('data-sic-tab') && document.body.getAttribute('data-sic-tab') !== 'log') return false;
    var bar = document.querySelector('#exerciseCardsContainer'); if (!bar) return true;
    var r = bar.getBoundingClientRect(); return r.top > -160;                            // the workout bar and the first card are still on screen
  }
  function pill() {
    var r = restLeft(), el = $('sicPill');
    var want = SIC.cfg.get('statusPill') !== false && r && (!logTimerVisible() || PILL.open) && !document.body.classList.contains('sic-gd-open');
    if (!want) { if (el) el.classList.add('hidden'); PILL.open = false; return false; }
    if (!el) {
      el = document.createElement('div'); el.id = 'sicPill'; el.className = 'sic-rpill hidden'; el.setAttribute('role', 'status');
      document.body.appendChild(el);
      el.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-pill]') : null, R = restLeft();
        if (!b) { PILL.open = !PILL.open; pill(); return; }
        var a = b.getAttribute('data-pill');
        if (a === 'minus' && R && SIC.rest) SIC.rest.adjust(R.k, -15);
        if (a === 'plus' && R && SIC.rest) SIC.rest.adjust(R.k, 15);
        if (a === 'skip' && R) { try { stopRestTimer(R.k); } catch (x) {} PILL.open = false; }
        if (a === 'log') { PILL.open = false; try { switchTab('log'); } catch (x) {} }
        pill();
      });
    }
    var s = null; try { s = SIC.float && SIC.float.snapshot ? SIC.float.snapshot() : null; } catch (e) { s = null; }
    var nx = s && s.ex ? s.ex + ' · set ' + (s.si + 1) + (s.n ? ' of ' + s.n : '') + (s.w || s.hw ? ' · ' + (s.w || s.hw) + ' × ' + (s.r || s.hr || '?') : '') : '';
    var who = ''; try { if (appState.duoMode) who = partnerName(r.k) + ' '; } catch (e) {}
    var html = '<div class="sic-rpill-m"><i class="fa-solid fa-stopwatch"></i><b>' + who + SIC.rest.clock(r.l) + '</b>' + (nx && !PILL.open ? '<span>' + h(s.ex) + '</span>' : '') + '</div>' +
      (PILL.open ? '<div class="sic-rpill-x">' + (nx ? '<p>Next: ' + h(nx) + '</p>' : '') + '<div><button type="button" data-pill="minus">−15</button><button type="button" data-pill="plus">+15</button><button type="button" data-pill="skip">Skip</button><button type="button" data-pill="log">Log</button></div></div>' : '');
    if (html !== PILL.html) { PILL.html = html; el.innerHTML = html; }                // (only when it changed: a button you're pressing stays put)
    var dk = document.querySelector('.sic-dock'), top = 8; try { var rb = dk && dk.getBoundingClientRect(); if (rb && rb.bottom > 0 && rb.height) top = Math.round(rb.bottom + 6); } catch (e) {}
    el.style.top = top + 'px';                                                       // just under the top bar, never on top of its buttons
    el.classList.toggle('open', PILL.open); el.classList.remove('hidden');
    return true;
  }
  setInterval(function () { try { pill(); } catch (e) {} }, 500);

  // ------------------------------------------------------------------ #102 press and hold: Sics explains
  var HOLD = null, SKIP = '[data-fx],[data-atmo-grid],[data-tune],[data-b],[data-touch],[data-cv],[data-screen],#sicArcade,input,textarea,select,.sic-kbd,#sicKbd,.sic-pad,#sicPad,.sic-co-dock,#sicCoach,#sicGuided,#sicRecap,#sicPill,canvas,[data-noexplain]';
  function labelOf(el) {
    var t = el.closest('button,a,[role="button"],label,h1,h2,h3,h4,th,.record-card,.sic-ins-card,[data-tip],[title],[aria-label]') || el;
    var s = t.getAttribute('aria-label') || t.getAttribute('title') || t.getAttribute('data-tip') || '';
    if (!s) s = (t.innerText || t.textContent || '').replace(/\s+/g, ' ').trim();
    return { el: t, text: s.slice(0, 80) };
  }
  function where() { var t = document.body.getAttribute('data-sic-tab') || 'log'; var m = document.querySelector('.fixed.inset-0:not(.hidden) h3, .sic-panel h3'); return { tab: t, modal: m ? (m.textContent || '').trim().slice(0, 40) : '' }; }
  function firstSentences(txt, words, n) {
    var ss = String(txt || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/), out = [], i, hit = -1;
    for (i = 0; i < ss.length; i++) if (words.some(function (w) { return w.length > 2 && ss[i].toLowerCase().indexOf(w) >= 0; })) { hit = i; break; }
    if (hit < 0) return '';
    out = ss.slice(hit, hit + (n || 2)).join(' ');
    return out.length > 260 ? out.slice(0, 257).replace(/\s+\S*$/, '') + '…' : out;
  }
  var KNOWN = [                                                                     // the main controls, in plain words (the manual fills in the rest)
    [/^settings$/, 'Settings: every switch in SIC, sorted into pages (workout, look, rest, sound, Sics, data). There\'s a search box at the top.'],
    [/^rest timers?$/, 'Rest timers: the countdown between sets. Set a length per set type, or start, stretch and skip a rest by hand.'],
    [/^rep tempo/, 'Rep tempo: a metronome for each rep (down, pause, up) with sounds or a voice, so every rep has the same speed.'],
    [/^skip rest$/, 'Skip rest: ends the countdown now, so you can go straight to the next set.'],
    [/^bug report$/, 'Bug report: tell me what went wrong. It adds the details I need, and you choose how to send it.'],
    [/^(log|workout)$/, 'The Log: today\'s workout. Type the weight and reps, tick a set and the rest starts.'],
    [/^routines$/, 'Routines: your plans. Pick one, build your own, or let the wizard make one from your days, gear and goals.'],
    [/^history$/, 'History: every finished workout, your records, and Insights (weekly report, calendar, stalled lifts, your body this week).'],
    [/^analytics$/, 'Analytics: which muscles you actually trained, how many sets a week, against the 10 to 20 that build muscle.'],
    [/^food$/, 'Food: your diary, protein and calories, recipes, meal plans and your body log.'],
    [/^add set$/, 'Add Set: one more set on this exercise, for today only. Your routine stays the same.'],
    [/^(end|finish workout)/, 'Finish Workout: saves today\'s workout to History, checks for records and shows the summary. Only ticked sets count.']
  ];
  function explain(el) {
    var L = labelOf(el); if (!L.text || L.text.replace(/[^A-Za-z]/g, '').length < 3) return false;   // (a lone letter or a number is a control, not something to explain)
    var W = where(), q = L.text + ' ' + (W.modal || ''), words = L.text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    var R = SIC.ai && SIC.ai.search ? SIC.ai.search(q, 10) : [], text = '';
    var lw = L.text.toLowerCase();
    R = R.map(function (r, i) { var tl = (r.title || '').toLowerCase(), notes = /^what's new in sic/.test(tl) ? 1 : 0; return { r: r, k: notes * 100 + (lw.length > 2 && tl.indexOf(lw) >= 0 ? 0 : 1) * 20 + i }; }).sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.r; });   // a section named after it first
    var i; KNOWN.some(function (k) { if (k[0].test(lw)) { text = k[1]; return true; } return false; });
    for (i = 0; i < R.length && !text; i++) text = firstSentences(R[i].text, [lw], 2);                    // a sentence that names it, from the manual first
    for (i = 0; i < R.length && !text && words.length > 1; i++) text = firstSentences(R[i].text, words.filter(function (w) { return w.length > 3; }), 2);
    if (!text) text = '"' + L.text + '". I don\'t have a write-up for that one. Ask me about it and I\'ll do my best.';
    SIC.emit('explain', { label: L.text, text: text });
    if (SIC.coach && SIC.coach.run && SIC.cfg.get('coachOn') !== false) SIC.coach.run([{ at: function () { return L.el; }, say: text, hold: Math.min(9000, 2500 + text.length * 35) }]);
    else SIC.toast(text);
    return text;
  }
  // 0.21.1: press and hold is OFF while a game is up, anywhere on the screen (you hold the fire button), and for a couple of seconds after
  var GAME_END = 0, GAMES = '#sicArcade,[data-game-root],.sic-hh-shell';
  function vis(el) { if (!el || el.classList.contains('hidden')) return false; var r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; }
  function gameOn(x, y) {
    try { if (SIC.retro && SIC.retro.isOpen && SIC.retro.isOpen()) return true; } catch (er) {}
    if (Date.now() - GAME_END < 2500) return true;
    var dk = document.getElementById('sicCoach'); if (dk && dk.classList.contains('sic-gaming')) return true;
    var g = document.querySelectorAll(GAMES), i, r;
    for (i = 0; i < g.length; i++) if (vis(g[i])) { r = g[i].getBoundingClientRect(); if (x == null || (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) || g[i].id === 'sicArcade') return true; }
    return false;
  }
  SIC.on('retro:open', function () { if (HOLD) { clearTimeout(HOLD.t); HOLD = null; } });
  SIC.on('retro:play', function () { if (HOLD) { clearTimeout(HOLD.t); HOLD = null; } });
  SIC.on('retro:close', function () { GAME_END = Date.now(); });
  document.addEventListener('pointerdown', function (e) {
    if (SIC.cfg.get('explainHold') === false || e.button > 0) return;
    if (gameOn(e.clientX, e.clientY)) return;
    if (document.body.classList.contains('sic-gd-open')) return;
    var t = e.target; if (!t || !t.closest || t.closest(SKIP)) return;
    var x = e.clientX, y = e.clientY;
    clearTimeout(HOLD && HOLD.t);
    HOLD = { x: x, y: y, el: t, t: setTimeout(function () { var el = HOLD && HOLD.el; HOLD = null; if (el && !gameOn(x, y) && document.contains(el)) { SUPPRESS = { at: Date.now(), el: el }; SIC.haptic && SIC.haptic('tick'); explain(el); } }, 650) };
  }, true);
  function cancel(e) { if (!HOLD) return; if (e.type === 'pointermove' && Math.abs(e.clientX - HOLD.x) < 10 && Math.abs(e.clientY - HOLD.y) < 10) return; clearTimeout(HOLD.t); HOLD = null; }
  ['pointerup', 'pointercancel', 'pointermove', 'scroll'].forEach(function (k) { document.addEventListener(k, cancel, true); });
  var SUPPRESS = null;
  document.addEventListener('click', function (e) {                                // the hold isn't also a tap (only on the thing that was held, right after)
    if (SUPPRESS && Date.now() - SUPPRESS.at < 700 && e.target && (SUPPRESS.el === e.target || (SUPPRESS.el.contains && SUPPRESS.el.contains(e.target)) || (e.target.contains && e.target.contains(SUPPRESS.el)))) { e.stopPropagation(); e.preventDefault(); }
    SUPPRESS = null;
  }, true);
  document.addEventListener('contextmenu', function (e) { if (SIC.cfg.get('explainHold') !== false && e.target && e.target.closest && !e.target.closest(SKIP)) e.preventDefault(); });

  // ------------------------------------------------------------------ #115 hologram tilt
  var TL = { bx: null, by: null, x: 0, y: 0, raf: 0, on: false };
  function tiltEv(e) {
    if (SIC.cfg.get('sicsTilt') === false || reduced() || e.beta == null) return;
    var b = e.beta, g = e.gamma;
    if (TL.bx == null) { TL.bx = b; TL.by = g; }
    TL.bx += (b - TL.bx) * 0.02; TL.by += (g - TL.by) * 0.02;                    // the resting angle follows slowly: only a change of angle moves him
    TL.x = Math.max(-14, Math.min(14, (g - TL.by) * 0.6)); TL.y = Math.max(-12, Math.min(12, (b - TL.bx) * 0.5));
    if (!TL.raf) TL.raf = requestAnimationFrame(function () { TL.raf = 0; var d = document.querySelector('.sic-co-dock'); if (d) { d.style.setProperty('--tiltY', TL.x.toFixed(1) + 'deg'); d.style.setProperty('--tiltX', (-TL.y).toFixed(1) + 'deg'); d.classList.add('sic-tilt'); } });
  }
  function tilt(on) {
    if (on === false || SIC.cfg.get('sicsTilt') === false) { window.removeEventListener('deviceorientation', tiltEv); TL.on = false; var d = document.querySelector('.sic-co-dock'); if (d) d.classList.remove('sic-tilt'); return false; }
    if (!TL.on) { window.addEventListener('deviceorientation', tiltEv); TL.on = true; }
    return true;
  }
  tilt();
  SIC.on('cfg:sicsTilt', function () { tilt(SIC.cfg.get('sicsTilt') !== false); });

  // ------------------------------------------------------------------ #70 What's New as cards
  var ICONS = [[/\bmic|voice|talk|out loud|says\b/i, 'fa-microphone'], [/keyboard|swipe|autocorrect/i, 'fa-keyboard'], [/weight|lift|set\b|sets\b|plates?/i, 'fa-dumbbell'], [/sore|injur/i, 'fa-bandage'], [/warm|cool/i, 'fa-fire'],
    [/recap|story|share/i, 'fa-film'], [/body|muscle/i, 'fa-person'], [/record|trophy/i, 'fa-trophy'], [/chart|graph|trend|insight/i, 'fa-chart-line'], [/stall|plateau/i, 'fa-triangle-exclamation'], [/sics|face|mood/i, 'fa-robot'], [/gym mode|button/i, 'fa-hand-fist'], [/console|command/i, 'fa-terminal'], [/fix|bug|crash|safe/i, 'fa-screwdriver-wrench']];
  var NC = null;
  function cardsOf(v) {
    var L = (SIC.whatsNewList ? SIC.whatsNewList() : []).filter(function (x) { return x[0] === v; })[0]; if (!L) return [];
    return L[1].map(function (t) {
      var m = /^(.{3,64}?)([:?.])\s+(.+)$/.exec(t), title = m ? m[1] + (m[2] === '?' ? '?' : '') : t.slice(0, 60), body = m ? m[3] : '';
      var ic = ''; [title, t].some(function (txt) { return ICONS.some(function (x) { if (x[0].test(txt)) { ic = x[1]; return true; } return false; }); }); ic = ic || 'fa-star';
      return { title: title, body: body, icon: ic };
    });
  }
  function newCards(v) {
    v = v || SIC.version;
    var C = cardsOf(v); if (!C.length) return 0;
    var d = $('sicNewCards');
    if (!d) {
      d = document.createElement('div'); d.id = 'sicNewCards'; d.className = 'sic-nc hidden'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      document.body.appendChild(d);
      d.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-nc]') : null; if (!b || !NC) return;
        var a = b.getAttribute('data-nc'); if (a === 'x') closeCards(); else if (a === 'next') go(NC.i + 1); else if (a === 'prev') go(NC.i - 1); else go(+a);
      });
      var sx = null;
      d.addEventListener('pointerdown', function (e) { sx = e.clientX; });
      d.addEventListener('pointerup', function (e) { if (sx == null || !NC) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) go(NC.i + (dx < 0 ? 1 : -1)); });
    }
    NC = { v: v, c: C, i: 0 };
    d.classList.remove('hidden'); document.body.classList.add('sic-gd-open');
    go(0);
    return C.length;
  }
  function go(i) {
    if (!NC) return;
    if (i >= NC.c.length) { closeCards(); return; }
    if (i < 0) i = 0;
    var dir = i >= NC.i ? 1 : -1; NC.i = i;
    var c = NC.c[i], d = $('sicNewCards');
    d.innerHTML = '<div class="sic-nc-top"><small>What\'s new in ' + h(NC.v) + '</small><button type="button" data-nc="x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<div class="sic-nc-card ' + (dir > 0 ? 'fwd' : 'back') + '"><div class="sic-nc-ic"><i class="fa-solid ' + c.icon + '"></i></div><h2>' + h(c.title) + '</h2><p>' + h(c.body) + '</p></div>' +
      '<div class="sic-nc-dots">' + NC.c.map(function (x, k) { return '<button type="button" data-nc="' + k + '" class="' + (k === i ? 'on' : '') + '" aria-label="Card ' + (k + 1) + '"></button>'; }).join('') + '</div>' +
      '<div class="sic-nc-nav"><button type="button" data-nc="prev"' + (i ? '' : ' disabled') + '>Back</button><button type="button" data-nc="next" class="go">' + (i === NC.c.length - 1 ? 'Done' : 'Next') + '</button></div>';
  }
  function closeCards() { NC = null; var d = $('sicNewCards'); if (d) d.classList.add('hidden'); document.body.classList.remove('sic-gd-open'); }
  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-newcards]') : null; if (b) { e.preventDefault(); newCards(b.getAttribute('data-newcards')); } });
  SIC.on('update:toured', function (v) { if (SIC.cfg.get('newCards') !== false) setTimeout(function () { newCards(v); }, 900); });

  // ------------------------------------------------------------------ the Log, suggestions, Sics, settings
  var _re = window.renderExercises;
  if (typeof _re === 'function') window.renderExercises = function () { var r = _re.apply(this, arguments); try { gymChip(); readyCard(); routineTag(); } catch (e) { SIC.err(e, 'floor'); } return r; };
  SIC.on('flow:logged', function () { setTimeout(function () { try { readyCard(); } catch (e) {} }, 50); });
  if (SIC.ai && SIC.ai.more && SIC.ai.more.context) SIC.ai.more.context(function () {
    var r = ready(); if (!r || r.s == null) return '';
    return 'READINESS TODAY: ' + r.s + '/100 (sleep ' + QS[0][2][r.a.sleep] + ', energy ' + QS[1][2][r.a.energy] + ', soreness ' + QS[2][2][r.a.sore] + ')' + (r.s < 60 ? '; today\'s suggested weights are at 90%.' : '.');
  });
  // 0.21.1: the routine bar is gone. Its name and the day picker sit small under the bottom of the cards (name left, day right), the float button moved
  //   to the top-right corner of the header (like a window's minimise button), and End went: the big Finish Workout button at the end of the Log does that job.
  function headerFloat() {
    var b = $('sicMiniBtn'), set = document.querySelector('button[title="Settings"]');
    if (!b || !set || !set.parentNode || b.getAttribute('data-moved')) return;
    set.parentNode.insertBefore(b, set.nextSibling); fitSoon();
    b.setAttribute('data-moved', '1'); b.className = 'p-1.5 sm:p-2 themed-card hover:brightness-125 text-xs font-semibold rounded-lg border transition sic-hdr-float';
    b.setAttribute('aria-label', 'Float over other apps');
  }
  // 0.21.1: no "…" in the header either: the app's name and motto shrink to fit one line instead of being cut
  // the title stays on one line: the core fitter (SIC.fitHeader) sizes it; it just needs a nudge after the float button moves in
  function fitSoon() { try { SIC.fitHeader && SIC.fitHeader(); } catch (e) {} }
  SIC.on('skin', fitSoon); SIC.on('cfg', fitSoon);
  SIC.ready(function () { headerFloat(); fitSoon(); setTimeout(fitSoon, 900); });
  function routineTag() {
    var box = $('exerciseCardsContainer'); if (!box || !box.parentNode) return;
    document.body.classList.add('sic-barless'); headerFloat();
    var row = $('sicUnder'), name = '', sel = $('daySelect');
    try { var r = appState.routines[appState.activeRoutineId]; name = r ? r.name : ''; } catch (e) {}
    if (!row) { row = document.createElement('div'); row.id = 'sicUnder'; row.className = 'sic-under'; row.innerHTML = '<span id="sicRoutineTag" class="sic-rtag"></span>'; }
    if (row.previousSibling !== box) box.parentNode.insertBefore(row, box.nextSibling);
    if (sel && sel.parentNode !== row) { row.appendChild(sel); sel.classList.remove('max-w-[130px]'); sel.classList.add('sic-under-day'); }
    var tag = $('sicRoutineTag'); if (tag && tag.textContent !== name) tag.textContent = name;
  }
  function intents() {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'gymmode', re: /\bgym mode\b|\bbig buttons\b/, run: function (q) { var on = /\b(off|stop|exit|disable|normal)\b/.test(q) ? false : /\b(on|start|enable)\b/.test(q) ? true : !SIC.cfg.get('gymMode'); gym(on); return { say: on ? 'Gym mode on. Big boxes, no extras, fat-thumb friendly.' : 'Gym mode off. Back to the fine print.' }; } }, 'help');
    add({ id: 'ready', re: /\b(readiness|how ready am i|i'?m (tired|wiped|exhausted|beat|fresh|rested)|slept (badly|bad|terribly|great|well)|bad sleep)\b/, run: function (q) {
      var a = {}; if (/slept (badly|bad|terribly)|bad sleep|tired|exhausted|wiped|beat/.test(q)) { a.sleep = /slept|sleep/.test(q) ? 0 : 1; a.energy = 0; } if (/fresh|rested|slept (great|well)/.test(q)) { a.sleep = 2; a.energy = 2; }
      if (!Object.keys(a).length) { var r = ready(); return { say: r && r.s != null ? 'Readiness ' + r.s + ' today.' : 'Not checked in yet. Three taps at the top of the Log.' }; }
      if (a.sore == null) a.sore = ((ready() || {}).a || {}).sore != null ? ready().a.sore : 1;
      var sc = setReady(a); return { say: 'Readiness ' + sc + '.' + (sc < 60 ? ' Today\'s suggestions are at 90%.' : '') };
    } }, 'help');
    add({ id: 'whatsnewcards', re: /\b(what'?s new|new features|what changed)\b/, run: function () { setTimeout(function () { newCards(); }, 400); return { say: 'Here\'s what\'s new in ' + SIC.version + '. Swipe through.' }; } }, 'help');
  }
  setTimeout(intents, 0);
  SIC.settings.group({ id: 'floor21', page: 'workout', title: 'On the gym floor', icon: 'fa-hand-fist', rows: [
    { key: 'gymMode', type: 'toggle', label: 'Gym mode', def: false, help: 'Big number boxes and buttons, high contrast, and the graphs, thumbnails and notes hidden. For gloves, chalk and a phone on the floor. Also a chip at the top of the Log.', onChange: function () { apply(); rerender(); } },
    { key: 'statusPill', type: 'toggle', label: 'Rest pill at the top', def: true, help: 'While a rest runs and the Log\'s timer isn\'t in view, a small pill at the top shows the countdown. Tap it for −15, +15, Skip and the next set.' },
    { key: 'readyAsk', type: 'toggle', label: 'How ready are you?', def: true, help: 'Once a day, before your first set: sleep, energy and soreness. A low score puts today\'s suggested weights at 90%.', onChange: rerender },
    { key: 'explainHold', type: 'toggle', label: 'Press and hold to ask Sics', def: true, help: 'Hold your finger on almost anything for a moment and Sics flies over and says what it is.' },
    { key: 'sicsTilt', type: 'toggle', label: 'Sics tilts with the phone', def: true, help: 'Tilt the phone and Sics shifts a little, like a hologram. Off with reduced motion.' },
    { key: 'newCards', type: 'toggle', label: 'What\'s new as cards', def: true, help: 'After an update, the new version plays as swipeable cards.' }
  ] });

  SIC.floor = { gameOn: gameOn, gym: gym, pill: pill, ready: ready, setReady: setReady, score: score, explain: explain, tilt: tilt, newCards: newCards, cards: cardsOf, closeCards: closeCards, _tiltEv: tiltEv };
})();
