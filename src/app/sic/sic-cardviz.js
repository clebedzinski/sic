/* ============================================================================================
   SIC exercise-card visuals (v0.8.1)
   Two small additions to every exercise card on the Log tab, each with its own switch (Settings > Workout > On each exercise card):
     - a tiny looping animation of the movement at the top right of the card (the same figure as the guide's Animation tab, one muscle lit);
       tap it and the guide opens on the Animation tab
     - a progression line graph under the sets table: one point per finished workout, estimated 1RM / weight / volume (SICPROG, web/sic-progress.js),
       with today's sets so far as a hollow last point; it only appears once there are two points to join
   How it works: the log is NOT rebuilt. The original renderExercises() draws the cards; afterwards this module adds the two pieces to each.
   One shared timer drives every thumbnail: it runs only while a thumbnail is on screen, the page is visible and no big animation is open, and each
   thumbnail redraws only when its picture changes (the pictures are drawn once and kept, see SICANIM.mini). With reduced motion there is no loop.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, A = window.SICANIM, P = window.SICPROG;
  if (!SIC) return;
  var $ = SIC.$, h = SIC.h;

  SIC.cfg.def('cardThumb', true);
  SIC.cfg.def('cardGraph', true);
  SIC.cfg.def('graphMetric', 'e1rm');

  var FPS = 12, T0 = Date.now();
  var M = { items: [], raf: 0, last: 0, io: null, w: 0, ro: null };

  // ------------------------------------------------------------------ helpers
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function dayList() { try { var r = appState.routines[appState.activeRoutineId]; return (r && r.days && r.days[appState.activeDay]) || []; } catch (e) { return []; } }
  function isCardio(ex) { return !!(ex && (ex.cardio || ex.muscle === 'CARDIO')); }
  function pkey() { try { return activePartnerKey(); } catch (e) { return 'batman'; } }
  function metric() { return P ? P.metric(SIC.cfg.get('graphMetric')) : 'e1rm'; }
  function thumbOn() { return SIC.cfg.get('cardThumb') !== false && !!A && !!A.has; }
  function graphOn() { return SIC.cfg.get('cardGraph') !== false && !!P; }
  function box() { return $('exerciseCardsContainer'); }
  function nameOfCard(card) { var t = card && card.querySelector('h3'); return t ? t.textContent.replace(/\s+/g, ' ').trim() : ''; }

  // ------------------------------------------------------------------ the thumbnail
  function frameIndex(m) { return Math.floor((((Date.now() - T0) / (m.dur * 1000)) % 1) * m.n); }
  function draw(it, force) {
    var m = it.m, i;
    if (!m) {
      m = it.m = A.mini(it.name);
      if (!m) { drop(it); return false; }                                           // (the guide cannot draw this one after all: no empty box, no retry)
    }
    i = reduced() ? Math.floor(m.n * 0.42) : frameIndex(m);
    if (!force && i === it.i) return true;
    it.i = i;
    it.svg.innerHTML = m.frame(i);
    return true;
  }
  function drop(it) {
    it.dead = true;
    if (it.card && it.card.classList) it.card.classList.remove('sic-hasmini');
    if (it.el.parentNode) it.el.parentNode.removeChild(it.el);
  }
  // A thumbnail gets its first picture when it is on screen: one new loop is fitted per animation frame (fitting is the only costly step, and only the first time an exercise is drawn),
  // so a long log never stalls. The 12 per second timer below only moves the pictures that are already there.
  var Q = [], dr = 0;
  function wantPic(it) { if (!it.m && !it.dead && Q.indexOf(it) < 0) Q.push(it); if (!dr && Q.length) dr = window.requestAnimationFrame(drain); }
  function drain() {
    var it;
    dr = 0;
    while (Q.length) {
      it = Q.shift();
      if (it.dead || it.m || !it.el.isConnected || it.vis === false) continue;
      draw(it, true);
      break;
    }
    if (Q.length) dr = window.requestAnimationFrame(drain);
  }
  function tick(ts) {
    var any = false;
    M.raf = window.requestAnimationFrame(tick);
    if (document.hidden) return;
    if (reduced()) { stopLoop(); return; }                                          // (the setting changed while the app was open: the pictures that exist stay as they are)
    if (A.state && A.state()) return;                                              // the big animation is open: leave the CPU to it
    if (ts - M.last < 1000 / FPS - 2) return;
    M.last = ts;
    M.items.forEach(function (it) {
      if (it.dead || !it.el.isConnected) return;
      any = true;
      if (it.vis === false) return;
      if (!it.m) { wantPic(it); return; }
      draw(it, false);
    });
    if (!any) stopLoop();
  }
  function startLoop() { if (!M.raf && !reduced()) M.raf = window.requestAnimationFrame(tick); }
  function stopLoop() { if (M.raf) window.cancelAnimationFrame(M.raf); M.raf = 0; }
  function watch(el) {
    if (!M.io && typeof IntersectionObserver !== 'undefined') {
      M.io = new IntersectionObserver(function (es) { es.forEach(function (e) { var it = e.target.__sicMini; if (!it) return; it.vis = e.isIntersecting; if (it.vis && !it.m) wantPic(it); }); }, { threshold: 0.01 });
    }
    if (M.io) M.io.observe(el);
  }
  function forget() {                                                               // thumbnails of cards that were redrawn away
    Q = Q.filter(function (it) { return it.el.isConnected && !it.dead; });
    M.items = M.items.filter(function (it) {
      if (it.el.isConnected && !it.dead) return true;
      if (M.io) { try { M.io.unobserve(it.el); } catch (e) { /* already gone */ } }
      it.el.__sicMini = null;
      return false;
    });
  }
  function addThumb(card, name) {
    var b = document.createElement('button'), it, head;
    b.type = 'button'; b.className = 'sic-mini'; b.setAttribute('data-mini', name);
    b.setAttribute('aria-label', 'Show the animation of ' + name); b.title = 'Show the animation';
    b.innerHTML = '<svg viewBox="0 0 340 300" aria-hidden="true" focusable="false"></svg>';
    head = card.firstElementChild && card.firstElementChild.tagName === 'DIV' ? card.firstElementChild : card;       // (inside the card's header row: the card's own list of rows, and its spacing, stay exactly as they were)
    card.classList.add('sic-xcard', 'sic-hasmini');
    head.appendChild(b);
    it = { el: b, svg: b.firstChild, name: name, card: card, m: null, i: -1, vis: true };
    b.__sicMini = it;
    M.items.push(it);
    watch(b);
    if (A.miniReady && A.miniReady(name)) draw(it, true);                           // (a loop already fitted is drawn right away, so a redraw of the log never flashes an empty box)
    else wantPic(it);                                                                 // (a new one is fitted when it is on screen)
    startLoop();
  }

  // ------------------------------------------------------------------ the progress graph
  function todaySets(idx, pk) {
    var d, out = [];
    try {
      d = appState.currentSession[sessionKeyFor(idx)];
      (d && d.sets || []).forEach(function (s) { if (isSetDone(s, pk)) out.push({ type: s.type, weight: getSetWeight(s, pk), reps: getSetReps(s, pk) }); });
    } catch (e) { return []; }
    return out;
  }
  function chips(cur, mode) {
    var list = mode === 'reps' ? [['e1rm', 'Best set'], ['vol', 'Total']] : P.metrics, on = cur === 'top' && mode === 'reps' ? 'e1rm' : cur;
    return list.map(function (m) { return '<button type="button" data-pm="' + m[0] + '" aria-pressed="' + (m[0] === on) + '" class="' + (m[0] === on ? 'on' : '') + '">' + h(m[1]) + '</button>'; }).join('');
  }
  function graphHtml(s, w) {
    var up = s.change > 0, flat = Math.round(s.change) === 0;
    return '<div class="sic-prog" data-prog><div class="sic-prog-h"><span class="sic-prog-t"><i class="fa-solid fa-chart-line"></i> Progress</span>' +
      '<div class="sic-pm" role="group" aria-label="What the graph shows">' + chips(s.metric, s.mode) + '</div></div>' +
      '<div class="sic-prog-c">' + P.svg(s, { w: w, h: 60 }) + '</div>' +
      '<div class="sic-prog-f"><span>' + P.label(s) + ' <b>' + h(P.value(s)) + '</b></span><span class="' + (flat ? '' : up ? 'up' : 'down') + '">' + (flat ? '' : up ? '&#9650; ' : '&#9660; ') + h(P.delta(s)) + ' &middot; ' + s.n + ' workouts</span></div>' + (P.forecast && s.metric === 'e1rm' && P.forecast(s) ? '<div class="sic-prog-n"><i class="fa-solid fa-flag-checkered"></i> ' + h(P.forecast(s)) + '</div>' : '') + '</div>';
  }
  function addGraph(card, ex, idx, w) {
    var s, tbl, el, pk = pkey();
    s = P.series(appState.history, ex.name, { partner: pk, metric: metric(), today: todaySets(idx, pk) });
    if (!s) return;
    tbl = card.querySelector('.overflow-x-auto');
    el = document.createElement('div');
    el.innerHTML = graphHtml(s, w);
    el = el.firstChild;
    el.__s = s;                                                                      // (kept so the drawing can be redone at the width it really got)
    var add = card.querySelector('.sic-addset');                                     // the Add Set link sits right under the last set; the graph goes under it
    if (add && add.parentNode === card) card.insertBefore(el, add.nextSibling);
    else if (tbl && tbl.parentNode === card) card.insertBefore(el, tbl.nextSibling);
    else card.appendChild(el);
    card.classList.add('sic-hasprog');
  }
  function guess(first) {                                                          // a first guess at the drawing's width, from the card (its padding and the graph's own box take about 70 px)
    var w = first && first.clientWidth ? first.clientWidth - 70 : 0;
    return Math.max(180, Math.min(900, Math.round(w || 300)));
  }
  function fit(used) {                                                             // the truth, read once for all the graphs (they share a width): redraw only if the width they were drawn at was off
    var el = box(), c = el && el.querySelector('.sic-prog-c'), w, was = used == null ? M.w : used;
    if (!c) return;
    w = Math.round(c.clientWidth);
    if (!w) return;                                                                // (the Log tab is not showing: measure again when it does)
    w = Math.max(120, Math.min(900, w));
    M.w = w;
    if (Math.abs(w - was) <= 2) return;
    Array.prototype.forEach.call(el.querySelectorAll('.sic-prog'), function (g) {
      var host = g.querySelector('.sic-prog-c');
      if (g.__s && host) host.innerHTML = P.svg(g.__s, { w: w, h: 60 });
    });
  }

  // ------------------------------------------------------------------ painting
  function paint(only) {
    var el = box(), list, kids, w, i, ex, card;
    if (!el) return;
    forget();
    list = dayList(); kids = el.children;
    w = M.w || guess(kids[0]);
    for (i = 0; i < list.length; i++) {
      ex = list[i]; card = kids[i];
      if (!ex || !card || !card.classList || card.classList.contains('sic-addcard')) continue;
      if (only === 'graph') { Array.prototype.forEach.call(card.querySelectorAll('.sic-prog'), function (x) { x.remove(); }); card.classList.remove('sic-hasprog'); if (graphOn() && !isCardio(ex)) addGraph(card, ex, i, w); continue; }
      if (card.getAttribute('data-sic-viz')) continue;
      card.setAttribute('data-sic-viz', '1');
      if (thumbOn() && A.has(ex.name) && nameOfCard(card) === String(ex.name).replace(/\s+/g, ' ').trim()) addThumb(card, ex.name);
      if (graphOn() && !isCardio(ex)) addGraph(card, ex, i, w);
    }
    fit(w);
  }
  function refresh() {                                                              // a switch or the graph's own buttons changed: redo the pieces without redrawing the whole log
    var el = box(), i, kids;
    if (!el) return;
    Array.prototype.forEach.call(el.querySelectorAll('.sic-mini'), function (b) { b.remove(); });
    Array.prototype.forEach.call(el.children, function (c) { if (c.classList) { c.classList.remove('sic-hasmini', 'sic-hasprog'); c.removeAttribute('data-sic-viz'); } });
    Array.prototype.forEach.call(el.querySelectorAll('.sic-prog'), function (x) { x.remove(); });
    forget();
    paint();
  }

  var _re = window.renderExercises;
  if (typeof _re === 'function') {
    window.renderExercises = function () {
      var r = _re.apply(this, arguments);
      try { paint(); } catch (e) { SIC.err(e, 'card visuals'); }
      return r;
    };
  }

  // ------------------------------------------------------------------ taps
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-mini],[data-pm]') : null, name, m;
    if (!t) return;
    if (t.hasAttribute('data-mini')) {
      e.preventDefault(); e.stopPropagation();
      name = t.getAttribute('data-mini');
      if (SIC.info && SIC.info.open) SIC.info.open(name, { tab: 'anim' });
    } else if (t.hasAttribute('data-pm')) {
      e.preventDefault(); e.stopPropagation();
      m = t.getAttribute('data-pm');
      SIC.cfg.set('graphMetric', m);
      paint('graph');
    }
  }, true);

  // the graphs are drawn at the width they are shown at: redraw them when it changes (a turned phone, a resized window)
  (function () {
    var timer = 0;
    function soon() { clearTimeout(timer); timer = setTimeout(function () { try { fit(); } catch (e) { SIC.err(e, 'card graph width'); } }, 180); }
    window.addEventListener('resize', soon);
    window.addEventListener('orientationchange', soon);
  })();
  var _sw = window.switchTab;                                                       // (a graph drawn while the Log tab was hidden had no width to measure)
  if (typeof _sw === 'function') window.switchTab = function (tab) {
    var r = _sw.apply(this, arguments);
    if (tab === 'log') { try { fit(); } catch (e) { SIC.err(e, 'card graph width'); } }
    return r;
  };

  // ------------------------------------------------------------------ settings
  SIC.settings.group({ id: 'cardviz', page: 'workout', title: 'On each exercise card', icon: 'fa-chart-line', rows: [
    { key: 'cardThumb', type: 'toggle', label: 'Animation thumbnail', def: true, onChange: refresh,
      help: 'A tiny looping animation of the movement at the top right of every exercise card. Tap it to open the full animation. It only moves while it is on screen, and not at all if your phone is set to reduce motion.' },
    { key: 'cardGraph', type: 'toggle', label: 'Progress graph', def: true, onChange: refresh,
      help: 'A small line graph under the sets of each exercise, one point per finished workout, so you can see the trend. It appears once you have logged the exercise twice. Switch the measure on the graph itself: estimated one-rep max, weight or volume.' }
  ] });

  SIC.cardviz = { refresh: refresh, paint: paint, items: function () { return M.items.filter(function (it) { return it.el.isConnected; }).length; }, running: function () { return !!M.raf; }, width: function () { return M.w; } };
})();
