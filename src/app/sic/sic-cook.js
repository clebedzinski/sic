/* ============================================================================================
   SIC cook mode (v0.9.1): cook along with a recipe, one step at a time
     Get ready    how many servings you are making (the amounts follow), the ingredients to tick off as you gather them, what to add to the shopping list if you are missing something
     Steps        one step at a time in big type, a countdown timer on the steps that have one (several can run at once, and keep running while you are on another step),
                  an Ingredients panel with the amounts for your servings, and, if you like, each step read aloud
     Done         log a serving, cook it again, or close
   The recipes are SIC's own (web/sic-dishes.js) or yours; nothing here copies a cookbook.
   Timers sound, buzz and show a message while SIC is open. The screen can be kept on while you cook (Settings > Food & body).
   The session lives in memory only: closing the window keeps it going, closing SIC ends it.
   SIC.cook.open(rec, servings, { id })   SIC.cook.active(id)   SIC.cook.state()   SIC.cook.close()   SIC.cook.end()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, R = window.SICREC, FD = SIC && SIC.food;
  if (!SIC || !R || !SIC.dishes || !FD) return;
  var h = SIC.h, ID = 'sicCook', ck = null, ticker = null, awakeOn = false, MAX_ALERTS = 4, REPEAT_MS = 8000;
  SIC.cfg.def('cookSpeak', false);

  function q2(v) { return String(Math.round((+v || 0) * 100) / 100); }
  function n0(v) { return FD.n0(v); }
  function clock(sec) {
    var hh, mm, ss;
    sec = Math.max(0, Math.round(sec)); hh = Math.floor(sec / 3600); mm = Math.floor((sec % 3600) / 60); ss = sec % 60;
    return (hh ? hh + ':' + (mm < 10 ? '0' : '') + mm : String(mm)) + ':' + (ss < 10 ? '0' : '') + ss;
  }
  function steps() { return ck && ck.rec.steps ? ck.rec.steps : []; }
  function isOpen() { var m = document.getElementById(ID); return !!m && !m.classList.contains('hidden'); }
  function chk(on) { return '<i class="' + (on ? 'fa-solid fa-square-check' : 'fa-regular fa-square') + '"></i>'; }

  // ------------------------------------------------------------------ keep the screen on / speak
  function awake(on) {
    var want = !!on;                                    // (the app also keeps the screen on whenever it is open, so there is no switch for this)
    if (want === awakeOn) return;
    awakeOn = want;
    try {
      if (SIC.native.available()) SIC.native.call('keepon', want ? '1' : '0');
      else if (navigator.wakeLock) { if (want) navigator.wakeLock.request('screen').then(function (l) { ck && (ck.lock = l); }, function () {}); else if (ck && ck.lock) { ck.lock.release(); ck.lock = null; } }
    } catch (e) { /* the screen simply may turn off */ }
  }
  function say(txt) {
    try {
      if (SIC.native.available()) { SIC.native.call('speak', txt); return; }
      var s = window.speechSynthesis;
      if (!s || typeof SpeechSynthesisUtterance === 'undefined') return;
      s.cancel(); s.speak(new SpeechSynthesisUtterance(txt));
    } catch (e) { /* no voice: the step is on the screen */ }
  }
  function hush() {
    try {
      if (SIC.native.available()) SIC.native.call('speakstop', '');
      else if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) { /* nothing was speaking */ }
  }
  function speakStep() {
    var s = steps()[ck.step];
    if (s && SIC.cfg.get('cookSpeak')) say('Step ' + (ck.step + 1) + '. ' + s.t);
  }

  // ------------------------------------------------------------------ timers: every step with a time can have one; they count against the clock, so they stay right while you are elsewhere
  function running() { var k, n = 0; if (ck) for (k in ck.timers) if (ck.timers[k].state === 'run') n++; return n; }
  function tStart(i) {
    var s = steps()[i], t = ck.timers[i];
    if (!s || !s.s) return;
    if (t && t.state === 'pause') { t.state = 'run'; t.endAt = Date.now() + t.left * 1000; }
    else ck.timers[i] = { total: s.s, left: s.s, state: 'run', endAt: Date.now() + s.s * 1000, alerts: 0, last: 0 };
    ensureTicker();
  }
  function tPause(i) { var t = ck.timers[i]; if (t && t.state === 'run') { t.left = Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000)); t.state = 'pause'; } }
  function tReset(i) { delete ck.timers[i]; }
  function tPlus(i, sec) {
    var t = ck.timers[i];
    if (!t) return;
    if (t.state === 'run') t.endAt += sec * 1000;
    else if (t.state === 'done') { t.state = 'run'; t.left = sec; t.endAt = Date.now() + sec * 1000; t.alerts = 0; ensureTicker(); }
    else t.left += sec;
    t.total += sec;
  }
  function leftOf(t) { return t.state === 'run' ? Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000)) : t.state === 'done' ? 0 : t.left; }
  function ensureTicker() { if (!ticker) ticker = setInterval(tick, 250); }
  function stopTicker() { if (ticker) { clearInterval(ticker); ticker = null; } }
  function beeps() {
    if (typeof window.playBeep !== 'function') return;
    [0, 260, 520].forEach(function (d, j) { setTimeout(function () { try { window.playBeep(j === 2 ? 1180 : 880, 0.18); } catch (e) { /* sound is off */ } }, d); });
  }
  function alertDone(i, first) {
    var t = ck.timers[i], showing = isOpen() && ck.step === i;
    t.alerts = (t.alerts || 0) + 1; t.last = Date.now();
    try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 250]); } catch (e) { /* no vibration */ }
    beeps();
    if (first && SIC.cfg.get('cookSpeak')) say('Timer done. Step ' + (i + 1));
    if (first && !showing) SIC.toast('Timer done: step ' + (i + 1) + ' of ' + steps().length, 'Open', function () { if (ck) { ck.step = i; show(); } });
  }
  function tick() {
    var k, t, now = Date.now(), changed = false, any = false;
    if (!ck) { stopTicker(); return; }
    for (k in ck.timers) {
      t = ck.timers[k];
      if (t.state === 'run') {
        if (t.endAt <= now) { t.state = 'done'; t.left = 0; changed = true; alertDone(+k, true); } else any = true;
      } else if (t.state === 'done' && (t.alerts || 0) < MAX_ALERTS && now - t.last >= REPEAT_MS) { alertDone(+k, false); }
      if (t.state === 'done' && (t.alerts || 0) < MAX_ALERTS) any = true;
    }
    if (changed && isOpen()) draw(); else paintTimes();
    if (!any) stopTicker();
  }
  function paintTimes() {
    var b = SIC.body(ID), els, i, t;
    if (!b || !ck) return;
    els = b.querySelectorAll('[data-ck-time]');
    for (i = 0; i < els.length; i++) { t = ck.timers[els[i].getAttribute('data-ck-time')]; if (t) els[i].textContent = clock(leftOf(t)); }
  }

  // ------------------------------------------------------------------ the pieces of the window
  function itemsHtml(on) {
    var ls = SIC.dishes.lines(ck.rec, ck.sv), cup = ck.rec.staples || [], o = '<ul class="sic-ckl" data-ck-list>';
    ls.forEach(function (l, i) { o += '<li><button type="button" class="sic-ckrow' + (ck.have[i] ? ' on' : '') + '" data-ck="have" data-k="' + i + '" aria-pressed="' + !!ck.have[i] + '">' + chk(ck.have[i]) + '<span class="nm">' + h(l.n) + '</span><span class="am">' + h(l.amount) + '</span></button></li>'; });
    cup.forEach(function (w) { var k = 's:' + w; o += '<li><button type="button" class="sic-ckrow' + (ck.have[k] ? ' on' : '') + '" data-ck="have" data-k="' + h(k) + '" aria-pressed="' + !!ck.have[k] + '">' + chk(ck.have[k]) + '<span class="nm">' + h(w) + '</span><span class="am">from the cupboard</span></button></li>'; });
    return o + '</ul>';
  }
  function totalItems() { return ck.rec.items.length + (ck.rec.staples || []).length; }
  function haveCount() { var k, n = 0; for (k in ck.have) if (ck.have[k]) n++; return n; }
  function qtyHtml() {
    return '<span class="sic-ffld" style="margin-top:6px"><span>I am making (servings)</span></span><div class="sic-fqty"><button type="button" data-ck-step="-1" aria-label="Fewer servings">&minus;</button>' +
      '<input type="number" step="any" min="0.25" max="99" inputmode="decimal" data-ck-sv value="' + q2(ck.sv) + '" class="themed-input border rounded-lg outline-none" aria-label="Servings to make"><button type="button" data-ck-step="1" aria-label="More servings">+</button></div>';
  }
  function timeLine() {
    var m = ck.rec.mins, t = [];
    if (m && m[0]) t.push('prep ' + m[0] + ' min'); if (m && m[1]) t.push('cook ' + m[1] + ' min');
    return t.length ? t.join(', ').replace(/^./, function (c) { return c.toUpperCase(); }) : '';
  }
  function runningStrip() {
    var o = '', k, t;
    for (k in ck.timers) {
      t = ck.timers[k];
      if (+k === ck.step || (t.state !== 'run' && t.state !== 'done' && t.state !== 'pause')) continue;
      o += '<button type="button" class="sic-ckt ' + t.state + '" data-ck="goto" data-i="' + k + '"><i class="fa-solid fa-stopwatch"></i> Step ' + (+k + 1) + ' &middot; ' + (t.state === 'done' ? 'done' : '<span data-ck-time="' + k + '">' + clock(leftOf(t)) + '</span>') + (t.state === 'pause' ? ' (paused)' : '') + '</button>';
    }
    return o ? '<div class="sic-ckrun" data-ck-run>' + o + '</div>' : '';
  }
  function timerHtml(i) {
    var s = steps()[i], t = ck.timers[i], st = t ? t.state : 'idle', o;
    if (!s || !s.s) return '';
    o = '<div class="sic-cktimer ' + (st === 'idle' ? '' : st) + '"><div class="tm" data-ck-time="' + i + '">' + clock(t ? leftOf(t) : s.s) + '</div><div class="lb">' +
      (st === 'done' ? 'Time is up' : st === 'run' ? 'Counting down' : st === 'pause' ? 'Paused' : 'Timer: ' + SIC.dishes.timerText(s.s)) + '</div><div class="bt">';
    if (st === 'idle') o += '<button type="button" class="sic-fbtn pri" data-ck="tstart" data-i="' + i + '"><i class="fa-solid fa-play"></i> Start timer</button>';
    else if (st === 'run') o += '<button type="button" class="sic-fbtn" data-ck="tpause" data-i="' + i + '"><i class="fa-solid fa-pause"></i> Pause</button><button type="button" class="sic-fbtn" data-ck="tplus" data-i="' + i + '">+1 min</button><button type="button" class="sic-fbtn" data-ck="treset" data-i="' + i + '">Reset</button>';
    else if (st === 'pause') o += '<button type="button" class="sic-fbtn pri" data-ck="tstart" data-i="' + i + '"><i class="fa-solid fa-play"></i> Resume</button><button type="button" class="sic-fbtn" data-ck="treset" data-i="' + i + '">Reset</button>';
    else o += '<button type="button" class="sic-fbtn" data-ck="tplus" data-i="' + i + '">+1 min</button><button type="button" class="sic-fbtn" data-ck="treset" data-i="' + i + '">Reset</button>';
    return o + '</div></div>';
  }
  function readyHtml() {
    var o = '', tl = timeLine(), nTick = haveCount(), nAll = totalItems();
    o += '<div class="sic-dmeta">' + (tl ? '<span><i class="fa-regular fa-clock"></i> ' + h(tl) + '</span>' : '') + '<span><i class="fa-solid fa-utensils"></i> ' + steps().length + (steps().length === 1 ? ' step' : ' steps') + '</span></div>';
    o += runningStrip() + qtyHtml();
    o += '<div class="sic-fh3" style="margin:14px 0 2px">Get your ingredients <span class="sic-ckcount" data-ck-count>' + nTick + ' of ' + nAll + ' ready</span></div>' + itemsHtml();
    o += '<div class="sic-dact"><button type="button" class="sic-fbtn" data-ck="tickall">' + (nTick >= nAll ? 'Untick everything' : 'Tick everything') + '</button>' +
      '<button type="button" class="sic-fbtn" data-ck="shopmiss"><i class="fa-solid fa-basket-shopping"></i> Add what I am missing to my shopping list</button>' +
      '<button type="button" class="sic-fbtn pri" style="grid-column:1/-1" data-ck="go"><i class="fa-solid fa-play"></i> Start cooking</button></div>';
    return o;
  }
  function stepHtml() {
    var n = steps().length, i = ck.step, s = steps()[i], o = '', j, last = i === n - 1, speakOn = !!SIC.cfg.get('cookSpeak');
    o += '<div class="sic-ckprog" role="progressbar" aria-valuemin="1" aria-valuemax="' + n + '" aria-valuenow="' + (i + 1) + '" aria-label="Step ' + (i + 1) + ' of ' + n + '">';
    for (j = 0; j < n; j++) o += '<i class="' + (j <= i ? 'on' : '') + (j === i ? ' cur' : '') + '"></i>';
    o += '</div><div class="sic-ckmeta"><span>Step ' + (i + 1) + ' of ' + n + '</span><span>' + q2(ck.sv) + (ck.sv === 1 ? ' serving' : ' servings') + '</span></div>';
    o += runningStrip() + '<p class="sic-ckstep">' + h(s.t) + '</p>' + timerHtml(i);
    o += '<div class="sic-cknav"><button type="button" class="sic-fbtn" data-ck="back"><i class="fa-solid fa-chevron-left"></i> ' + (i ? 'Back' : 'Ingredients') + '</button>' +
      '<button type="button" class="sic-fbtn pri" data-ck="next">' + (last ? 'Finish' : 'Next') + ' <i class="fa-solid ' + (last ? 'fa-check' : 'fa-chevron-right') + '"></i></button></div>';
    o += '<div class="sic-cktools"><button type="button" class="sic-fchip' + (ck.ingOpen ? ' on' : '') + '" data-ck="ing" aria-pressed="' + !!ck.ingOpen + '"><i class="fa-solid fa-list-check"></i> Ingredients</button>' +
      '<button type="button" class="sic-fchip' + (speakOn ? ' on' : '') + '" data-ck="speak" aria-pressed="' + speakOn + '"><i class="fa-solid ' + (speakOn ? 'fa-volume-high' : 'fa-volume-xmark') + '"></i> Read aloud</button>' +
      (speakOn ? '<button type="button" class="sic-fchip" data-ck="repeat"><i class="fa-solid fa-rotate-left"></i> Say it again</button>' : '') + '</div>';
    if (ck.ingOpen) o += '<div class="sic-ckpanel">' + qtyHtml() + '<div class="sic-fh3" style="margin:12px 0 2px">Ingredients <span class="sic-ckcount" data-ck-count>' + haveCount() + ' of ' + totalItems() + ' ready</span></div>' + itemsHtml() + '</div>';
    return o;
  }
  function doneHtml() {
    var ps = R.perServing(ck.rec);
    return '<div class="sic-ckdone"><i class="fa-solid fa-circle-check"></i><h4>All done</h4><p>' + h(ck.rec.name) + ' makes ' + q2(ck.sv) + (ck.sv === 1 ? ' serving' : ' servings') + ', about ' + n0(ps.k) + ' kcal each with ' + FD.g1(ps.p) + ' g protein.</p></div>' +
      '<div class="sic-dact"><button type="button" class="sic-fbtn pri" data-ck="log"><i class="fa-solid fa-plus"></i> Log a serving</button><button type="button" class="sic-fbtn" data-ck="again"><i class="fa-solid fa-rotate-left"></i> Cook it again</button>' +
      '<button type="button" class="sic-fbtn" style="grid-column:1/-1" data-ck="finish">Close</button></div>';
  }
  function draw() {
    var b = SIC.body(ID), n = steps().length;
    if (!b || !ck) return;
    SIC.modal(ID, ck.rec.name);
    b.innerHTML = ck.step < 0 ? readyHtml() : ck.step >= n ? doneHtml() : stepHtml();
  }
  function paintHave() {
    var b = SIC.body(ID), rows, i, k, on, c;
    if (!b || !ck) return;
    rows = b.querySelectorAll('.sic-ckrow');
    for (i = 0; i < rows.length; i++) {
      k = rows[i].getAttribute('data-k'); on = !!ck.have[/^\d+$/.test(k) ? +k : k];
      rows[i].classList.toggle('on', on); rows[i].setAttribute('aria-pressed', on);
      c = rows[i].querySelector('i'); if (c) c.className = on ? 'fa-solid fa-square-check' : 'fa-regular fa-square';
    }
    rows = b.querySelectorAll('[data-ck-count]');
    for (i = 0; i < rows.length; i++) rows[i].textContent = haveCount() + ' of ' + totalItems() + ' ready';
    c = b.querySelector('[data-ck="tickall"]'); if (c) c.textContent = haveCount() >= totalItems() ? 'Untick everything' : 'Tick everything';
  }
  function paintAmounts() {
    var b = SIC.body(ID), box = b && b.querySelector('[data-ck-list]'), tmp;
    if (!box) return;
    tmp = document.createElement('div'); tmp.innerHTML = itemsHtml(); box.parentNode.replaceChild(tmp.firstChild, box);
  }

  // ------------------------------------------------------------------ actions
  function missing() {
    var ls = SIC.dishes.lines(ck.rec, ck.sv), out = [];
    ls.forEach(function (l, i) { if (!ck.have[i]) out.push(l.n + (l.amount ? ' \u2013 ' + l.amount : '')); });
    (ck.rec.staples || []).forEach(function (w) { if (!ck.have['s:' + w]) out.push(w); });
    return out;
  }
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-ck],[data-ck-step]') : null, a, i, v, inp, list, n;
    if (!t || !ck) return;
    if (t.hasAttribute('data-ck-step')) {
      SIC.commitPad();
      inp = SIC.body(ID).querySelector('[data-ck-sv]'); v = parseFloat(inp.value); if (!isFinite(v) || v <= 0) v = ck.sv;
      i = parseInt(t.getAttribute('data-ck-step'), 10);
      v = v + i * (v >= 1 || i > 0 ? 1 : 0.25); if (v < 1 && i < 0) v = Math.max(0.25, v);
      ck.sv = Math.min(R.MAX_SERVINGS, Math.max(R.MIN_SERVINGS, Math.round(v * 100) / 100)); inp.value = q2(ck.sv); paintAmounts();
      return;
    }
    SIC.commitPad();
    a = t.getAttribute('data-ck'); i = parseInt(t.getAttribute('data-i'), 10);
    if (a === 'have') { v = t.getAttribute('data-k'); v = /^\d+$/.test(v) ? +v : v; ck.have[v] = !ck.have[v]; if (!ck.have[v]) delete ck.have[v]; paintHave(); }
    else if (a === 'tickall') {
      if (haveCount() >= totalItems()) ck.have = {};
      else { ck.rec.items.forEach(function (x, j) { ck.have[j] = true; }); (ck.rec.staples || []).forEach(function (w) { ck.have['s:' + w] = true; }); }
      paintHave();
    }
    else if (a === 'shopmiss') {
      list = missing();
      if (!list.length) { SIC.toast('You have everything ticked'); return; }
      if (!SIC.shop || !SIC.shop.addItems) { SIC.toast('The shopping list is not available'); return; }
      n = SIC.shop.addItems(list);
      if (n) SIC.toast('Added ' + n + (n === 1 ? ' item' : ' items') + ' to your shopping list', 'Open list', function () { SIC.closeModal(ID); SIC.shop.open(); });
      else SIC.toast('Those are already on your shopping list');
    }
    else if (a === 'go') { ck.step = 0; draw(); speakStep(); }
    else if (a === 'next') { ck.step = Math.min(steps().length, ck.step + 1); draw(); speakStep(); if (ck.step >= steps().length) hush(); }
    else if (a === 'back') { ck.step = Math.max(-1, ck.step - 1); draw(); speakStep(); }
    else if (a === 'goto') { ck.step = i; draw(); speakStep(); }
    else if (a === 'tstart') { tStart(i); draw(); }
    else if (a === 'tpause') { tPause(i); draw(); }
    else if (a === 'treset') { tReset(i); draw(); }
    else if (a === 'tplus') { tPlus(i, 60); draw(); }
    else if (a === 'ing') { ck.ingOpen = !ck.ingOpen; draw(); }
    else if (a === 'speak') { SIC.cfg.set('cookSpeak', !SIC.cfg.get('cookSpeak')); if (SIC.cfg.get('cookSpeak')) speakStep(); else hush(); draw(); }
    else if (a === 'repeat') speakStep();
    else if (a === 'again') { ck.step = -1; ck.timers = {}; ck.have = {}; draw(); }
    else if (a === 'log') {
      v = FD.lookup(ck.id);
      if (!v) { SIC.toast('That recipe is gone'); return; }
      n = { food: v, slot: FD.defaultSlot(), date: FD.state().date, qty: 1, unitId: 'sv' };
      end(); FD.openServe(n);
    }
    else if (a === 'finish') end();
  }
  function onInput(e) {
    var t = e.target, v;
    if (!ck || !t || !t.hasAttribute || !t.hasAttribute('data-ck-sv')) return;
    v = parseFloat(t.value);
    if (isFinite(v) && v > 0) { ck.sv = Math.min(R.MAX_SERVINGS, v); paintAmounts(); }
  }

  // ------------------------------------------------------------------ opening, closing, resuming
  function show() {
    var m = SIC.modal(ID, ck.rec.name, '', { z: 139, icon: 'fa-fire-burner' });
    if (!m.getAttribute('data-wired')) { m.setAttribute('data-wired', '1'); m.addEventListener('click', onClick); m.addEventListener('input', onInput); }
    draw(); SIC.openModal(ID);
    awake(true);
    if (ck.step >= 0 && ck.step < steps().length) speakStep();
  }
  function begin(n, sv) {
    stopTicker();
    ck = { id: n.r, rec: n.rec, sv: sv, step: -1, have: {}, timers: {}, ingOpen: false, lock: null };
  }
  function open(x, servings, o) {
    var n = SIC.dishes.norm(o && o.id ? o.id : x) || SIC.dishes.norm(x), sv;
    o = o || {};
    if (!n || !n.rec || !(n.rec.steps || []).length) { SIC.toast('This recipe has no steps to cook along with yet'); return false; }
    sv = servings > 0 ? servings : n.rec.servings;
    if (ck && ck.id === n.r) { if (!o.resume && Math.abs(ck.sv - sv) > 0.001 && ck.step < 0) ck.sv = sv; show(); return true; }
    if (ck && running()) {
      SIC.choose({ title: 'You are already cooking ' + ck.rec.name, message: 'A timer for it is still running. Start ' + SIC.h(n.rec.name) + ' instead and that timer is stopped.',
        options: [{ label: 'Start ' + n.rec.name, kind: 'danger', value: 'switch' }, { label: 'Go back to ' + ck.rec.name, kind: 'primary', value: 'stay' }] }, function (v) {
        if (v === 'switch') { begin(n, sv); show(); } else if (v === 'stay') show();
      });
      return true;
    }
    begin(n, sv); show();
    return true;
  }
  function end() {
    hush(); awake(false); stopTicker();
    ck = null;
    SIC.closeModal(ID);
  }
  SIC.on('modal:close', function (id) {
    var c = ck;
    if (id !== ID) return;
    hush(); awake(false);
    if (c && running()) SIC.toast('Still cooking ' + c.rec.name + ': the timer keeps running', 'Resume', function () { if (ck === c) show(); });
  });
  // the phone's Back button and a swipe away both just close the window; the session waits
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && ck && isOpen()) { awake(false); awake(true); tick(); } });

  SIC.cook = {
    open: open, close: function () { SIC.closeModal(ID); }, end: end,
    active: function (id) { return !!ck && (id == null || ck.id === id); },
    state: function () {
      var k, tm = {};
      if (!ck) return null;
      for (k in ck.timers) tm[k] = { state: ck.timers[k].state, left: leftOf(ck.timers[k]), total: ck.timers[k].total, alerts: ck.timers[k].alerts };
      return { id: ck.id, name: ck.rec.name, step: ck.step, steps: steps().length, servings: ck.sv, have: JSON.parse(JSON.stringify(ck.have)), timers: tm, open: isOpen(), awake: awakeOn };
    },
    // (for tests and demos) moves every running timer forward by this many seconds
    skip: function (sec) { var k; if (ck) { for (k in ck.timers) if (ck.timers[k].state === 'run') ck.timers[k].endAt -= sec * 1000; tick(); } }
  };

  SIC.settings.group({ id: 'food', page: 'food', title: 'Food & body', icon: 'fa-utensils', rows: [
    { key: 'cookSpeak', type: 'toggle', label: 'Read each step aloud', def: false, help: 'Uses your phone’s voice (the same one as the spoken rep cues). You can also switch it on in the cooking window.' }
  ] });
})();
