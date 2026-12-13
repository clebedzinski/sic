/* ============================================================================================
   SIC card deck (v0.6.2) - Settings > Look & feel > Scrolling style
     Vertical (as always): the exercises are one long list you scroll up and down.
     Cards: every exercise is its own card. Flick left or right and the next card snaps into place; the cards beside the
     one you are on peek in from the edges and shrink / fade a little as they slide past. A card with more sets than fit on
     the screen still scrolls up and down by itself. "Add extra exercise" is the last card.

   How it works: the log is NOT rebuilt. The original renderExercises() draws the very same cards as ever; afterwards this
   module turns the container into a horizontal CSS scroll-snap strip. The finger, the fling and the snapping are the
   browser's own (so they feel like every other swipe on the phone and cannot get out of step with the finger); the module
   only adds the pager (arrows, dots), a mouse drag for desktop, the arrow keys, the fade, and it keeps your place when the
   list is redrawn (every logged set redraws it). With the vertical style nothing here touches the page at all.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;

  var CARDS0 = !(navigator.webdriver && !window.__SIC_CARDS_DEFAULT__);       // 0.15.3: cards (Deck, flick on) by default; the older browser tests keep the list they were written for
  SIC.cfg.def('scrollStyle', CARDS0 ? 'cards' : 'vertical');             // 'vertical' | 'cards'
  SIC.cfg.def('cardFx', 'deck');                   // 'deck' = the neighbours shrink and fade, 'flat' = they just slide
  SIC.cfg.def('cardAuto', CARDS0);                  // flick on to the next exercise when the last set of this one is logged

  var MAX_DOTS = 14;
  var D = { el: null, add: null, bar: null, idx: 0, key: null, tops: [], goal: null, drag: null, dragged: 0, raf: 0, bound: false, built: 0, shown: -1 };

  // ------------------------------------------------------------------ small helpers
  function isOn() { return SIC.cfg.get('scrollStyle') === 'cards'; }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function host() { return $('exerciseCardsContainer'); }
  function logShown() { var l = $('tab-log'); return !!l && !l.classList.contains('hidden'); }
  function slides() { return D.el ? Array.prototype.filter.call(D.el.children, function (c) { return c.classList.contains('sic-slide'); }) : []; }
  function hasAdd() { return !!D.add && D.add.parentNode === D.el; }
  function exCount() { var n = slides().length; return hasAdd() ? n - 1 : n; }
  function dayKey() { try { return appState.activeRoutineId + '|' + appState.activeDay; } catch (e) { return ''; } }
  function pkey() { try { return activePartnerKey(); } catch (e) { return 'batman'; } }
  function doneFor(i, pk) {                          // every set of exercise i logged by lifter pk?
    try {
      var d = appState.currentSession[sessionKeyFor(i)];
      return !!(d && d.sets && d.sets.length && d.sets.every(function (s) { return isSetDone(s, pk); }));
    } catch (e) { return false; }
  }
  function startIndex() {                            // where a fresh deck opens: the first exercise you have not finished
    var n = exCount(), pk = pkey(), i;
    for (i = 0; i < n; i++) if (!doneFor(i, pk)) return i;
    return Math.max(0, n - 1);
  }
  function nameOf(i) {
    var list = slides(), s = list[i], t;
    if (!s) return '';
    if (hasAdd() && s === D.add) return 'Add an exercise';
    t = s.querySelector('h3');
    return t ? t.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  // ------------------------------------------------------------------ positions
  function target(i) {                               // scrollLeft that puts slide i in the middle
    var s = slides()[i], el = D.el, x;
    if (!s || !el) return 0;
    x = s.offsetLeft + s.offsetWidth / 2 - el.clientWidth / 2;
    return Math.max(0, Math.min(x, el.scrollWidth - el.clientWidth));
  }
  function clampIdx(i) { var n = slides().length; return Math.max(0, Math.min(n - 1, i | 0)); }
  function place(i) {                                // jump there at once (no animation): after a redraw, a tab change, a resize
    var n = slides().length;
    if (!D.el || !n) { D.idx = 0; return; }
    D.idx = clampIdx(i); D.goal = null;
    if (D.el.clientWidth) D.el.scrollLeft = target(D.idx);
    fx(); paint();
  }
  function go(i, instant) {                          // glide there (the browser's own smooth scroll, snapping at the end)
    var x, el = D.el;
    if (!isOn() || !el || !slides().length) return false;
    i = clampIdx(i);
    if (instant || reduced() || !el.clientWidth) { place(i); SIC.emit('cards:index', i); return true; }
    x = target(i); D.idx = i; paint();
    if (Math.abs(el.scrollLeft - x) < 2) { D.goal = null; SIC.emit('cards:index', i); return true; }
    D.goal = { i: i, t: performance.now(), release: el.classList.contains('sic-dragging') };
    try { el.scrollTo({ left: x, behavior: 'smooth' }); } catch (e) { el.scrollLeft = x; }
    setTimeout(settle, 1100);                        // safety: a goal never outlives its glide
    SIC.emit('cards:index', i);
    return true;
  }
  function settle() { schedule(); }

  // ------------------------------------------------------------------ the deck effect and the "which card am I on" bookkeeping
  function fx() {                                    // returns the index of the card nearest the middle
    var el = D.el, list = slides(), on = SIC.cfg.get('cardFx') !== 'flat' && !reduced(), mid, best = 0, bd = 1e9, i, s, w, d, t, sc, op;
    if (!el) return 0;
    mid = el.scrollLeft + el.clientWidth / 2;
    for (i = 0; i < list.length; i++) {
      s = list[i]; w = s.offsetWidth; d = Math.abs(s.offsetLeft + w / 2 - mid);
      if (d < bd) { bd = d; best = i; }
      if (on && w) {
        t = Math.min(1, d / (w + 12));
        if (t < 0.004) { if (s._fx) { s.style.transform = ''; s.style.opacity = ''; s._fx = 0; } }
        else {
          sc = (1 - 0.045 * t).toFixed(3); op = (1 - 0.5 * t).toFixed(3);              // scaled about its own middle: the middle is what the browser snaps to, so the snap position never moves
          if (s._fx !== sc + op) { s.style.transform = 'scale(' + sc + ')'; s.style.opacity = op; s._fx = sc + op; }
        }
      } else if (s._fx) { s.style.transform = ''; s.style.opacity = ''; s._fx = 0; }
    }
    return best;
  }
  function schedule() { if (!D.raf) D.raf = requestAnimationFrame(frame); }
  function frame() {
    var best, g = D.goal;
    D.raf = 0;
    if (!D.el || !isOn()) return;
    best = fx();
    if (g) {                                         // a glide we started: the dots already show where it is going
      if (Math.abs(D.el.scrollLeft - target(g.i)) < 2 || performance.now() - g.t > 1000) { D.goal = null; if (g.release) D.el.classList.remove('sic-dragging'); }
      else return;
    }
    if (best !== D.idx) { D.idx = best; paint(); SIC.emit('cards:index', best); }
  }

  // ------------------------------------------------------------------ the pager
  function ensureBar() {
    var log = $('tab-log');
    if (!log || !D.el) return;
    if (D.bar) { if (D.bar.nextSibling !== D.el) D.el.parentNode.insertBefore(D.bar, D.el); return; }
    D.bar = document.createElement('div');
    D.bar.id = 'sicDeckBar'; D.bar.className = 'sic-deckbar'; D.bar.setAttribute('role', 'toolbar'); D.bar.setAttribute('aria-label', 'Exercise cards');
    D.bar.innerHTML = '<button type="button" class="sic-db-btn" data-dir="-1" aria-label="Previous exercise"><i class="fa-solid fa-chevron-left"></i></button>' +
      '<div class="sic-db-mid"><div class="sic-db-dots" data-dots></div><div class="sic-db-label" data-label aria-live="polite"></div></div>' +
      '<button type="button" class="sic-db-btn" data-dir="1" aria-label="Next exercise"><i class="fa-solid fa-chevron-right"></i></button>';
    D.el.parentNode.insertBefore(D.bar, D.el);
    D.bar.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-dir],[data-i]') : null;
      if (!b || !D.bar.contains(b)) return;
      if (b.hasAttribute('data-dir')) go(D.idx + Number(b.getAttribute('data-dir')));
      else go(Number(b.getAttribute('data-i')));
    });
  }
  function buildDots() {                             // once per card count (and per change of who is lifting)
    var dots = D.bar && D.bar.querySelector('[data-dots]'), n = slides().length, i, html = '';
    if (!dots) return;
    if (n <= MAX_DOTS) {
      for (i = 0; i < n; i++) html += '<button type="button" class="sic-db-dot' + (hasAdd() && i === n - 1 ? ' add' : '') + '" data-i="' + i + '" aria-label="' + h(nameOf(i)) + '"><i></i></button>';
    } else html = '<div class="sic-db-track" aria-hidden="true"><i data-fill></i></div>';
    dots.innerHTML = html; D.built = n;
  }
  function paint() {                                 // dots, label, arrows, the "current" card - cheap, runs on every card change
    var bar = D.bar, list = slides(), n = list.length, i = D.idx, pk = pkey(), ne = exCount(), dots, k, fill, lab;
    if (!bar || !n) return;
    if (D.built !== n) buildDots();
    dots = bar.querySelectorAll('.sic-db-dot');
    for (k = 0; k < dots.length; k++) {
      dots[k].classList.toggle('on', k === i);
      dots[k].classList.toggle('done', k < ne && doneFor(k, pk));
      if (k === i) dots[k].setAttribute('aria-current', 'true'); else dots[k].removeAttribute('aria-current');
    }
    fill = bar.querySelector('[data-fill]'); if (fill) fill.style.width = (n > 1 ? (i / (n - 1)) * 100 : 100) + '%';
    lab = bar.querySelector('[data-label]');
    lab.textContent = hasAdd() && i === n - 1 ? 'Add an exercise' : (i + 1) + ' / ' + ne + (nameOf(i) ? '  ·  ' + nameOf(i) : '');
    bar.querySelector('[data-dir="-1"]').disabled = i <= 0;
    bar.querySelector('[data-dir="1"]').disabled = i >= n - 1;
    for (k = 0; k < n; k++) list[k].classList.toggle('sic-cur', k === i);
  }

  // ------------------------------------------------------------------ turning the log into a deck (and back)
  function syncMain() {
    var m = document.querySelector('main');
    document.documentElement.classList.toggle('sic-cards', isOn());
    if (m) m.classList.toggle('sic-deck-main', isOn() && logShown());
  }
  function decorate(keep) {
    var el = host(), list, k, same;
    if (!el) return;
    D.el = el; bindOnce();
    if (!D.add) { var a = $('appendExInput'); D.add = a && a.closest ? a.closest('.pt-2') : null; }
    el.classList.add('sic-deck');
    el.setAttribute('role', 'region'); el.setAttribute('aria-roledescription', 'carousel'); el.setAttribute('aria-label', 'Exercise cards');
    if (D.add) { if (D.add.parentNode !== el || el.lastElementChild !== D.add) el.appendChild(D.add); D.add.classList.add('sic-slide-add'); }
    list = Array.prototype.slice.call(el.children);
    list.forEach(function (c, i) {
      c.classList.add('sic-slide'); c.setAttribute('role', 'group'); c.setAttribute('aria-roledescription', 'slide'); c.setAttribute('aria-label', (i + 1) + ' of ' + list.length);
      if (c !== D.add && c.querySelector('table') && c.lastElementChild) { c.classList.add('sic-ex'); c.lastElementChild.classList.add('sic-foot'); }     // an exercise card: its last row (Add set / Remove / Completed) stays in view
    });
    ensureBar(); D.built = -1;
    k = dayKey(); same = D.key === k; D.key = k;
    syncMain();
    place(keep && same ? keep.idx : startIndex());
    if (keep && same) list.forEach(function (s, i) { if (keep.tops[i]) s.scrollTop = keep.tops[i]; });
  }
  function undecorate() {
    var el = host(), m = document.querySelector('main'), log = $('tab-log');
    if (!el) return;
    slides().forEach(function (s) {
      s.classList.remove('sic-slide', 'sic-cur', 'sic-ex'); s.style.transform = ''; s.style.opacity = ''; s._fx = 0;
      if (s.lastElementChild) s.lastElementChild.classList.remove('sic-foot');
      s.removeAttribute('role'); s.removeAttribute('aria-roledescription'); s.removeAttribute('aria-label');
    });
    if (D.add) { D.add.classList.remove('sic-slide-add'); if (log && D.add.parentNode !== log) log.appendChild(D.add); }
    el.classList.remove('sic-deck', 'sic-dragging'); el.removeAttribute('role'); el.removeAttribute('aria-roledescription'); el.removeAttribute('aria-label');
    el.scrollLeft = 0;
    if (D.bar && D.bar.parentNode) D.bar.parentNode.removeChild(D.bar);
    D.bar = null; D.goal = null; D.key = null; D.built = 0;
    if (m) { m.classList.remove('sic-deck-main'); m.scrollTop = 0; }
    document.documentElement.classList.remove('sic-cards');
  }
  function apply(announce) {
    if (isOn()) {
      D.key = null; decorate(null);
      if (announce) SIC.toast('Cards: flick left or right for the next exercise');
    } else undecorate();
  }

  // ------------------------------------------------------------------ the log is redrawn after every logged set: keep the place
  var _re = window.renderExercises;
  window.renderExercises = function () {
    var keep = null, r;
    try { if (isOn() && D.el && D.el.classList.contains('sic-deck')) keep = { idx: D.idx, tops: slides().map(function (s) { return s.scrollTop; }) }; } catch (e) {}
    r = _re.apply(this, arguments);
    try { if (isOn()) decorate(keep); } catch (e) { SIC.err(e, 'cards render'); }
    return r;
  };
  var _st = window.switchTab;
  window.switchTab = function (tab) {
    var r;
    try { if (isOn() && D.el && logShown() && tab !== 'log') D.tops = slides().map(function (s) { return s.scrollTop; }); } catch (e) {}      // a hidden box forgets how far it was scrolled: remember it on the way out
    r = _st.apply(this, arguments);
    try {
      if (isOn()) {
        syncMain();
        if (tab === 'log' && D.el) { place(D.idx); slides().forEach(function (s, i) { if (D.tops[i]) s.scrollTop = D.tops[i]; }); }
      }
    } catch (e) { SIC.err(e, 'cards tab'); }
    return r;
  };
  var _tsd = window.toggleSetDone;
  window.toggleSetDone = function (ei, si) {
    var r = _tsd.apply(this, arguments);
    try {
      if (isOn() && D.el && SIC.cfg.get('cardAuto')) {
        var L = SIC.flow && SIC.flow.last && SIC.flow.last(), fin = false;
        if (L && L.logged && L.ei === ei && L.si === si && L.role !== 'open') {
          fin = doneFor(ei, L.pk) && (!appState.duoMode || doneFor(ei, SIC.duo.other(L.pk)));
          if (fin) setTimeout(function () { if (isOn() && D.idx === ei && ei + 1 < slides().length) go(ei + 1); }, 650);
        }
      }
    } catch (e) { SIC.err(e, 'cards auto'); }
    return r;
  };
  SIC.on('workout:finished', function () { D.key = null; });                // the next list starts from its first unfinished exercise
  SIC.on('flow:jump', function (p) {                                         // a superset / Duo hand-over sends you to a set: the deck follows
    try { if (isOn() && p && SIC.cfg.get('flowJump') !== false && p.pk === pkey()) go(p.ei); } catch (e) { SIC.err(e, 'cards jump'); }
  });
  SIC.on('cards:index', function (i) {                                       // flick away from the card the number pad is typing into: the value is kept and the pad goes away
    try { var st = SIC.pad && SIC.pad.isOpen() && SIC.pad.state(); if (st && !st.gen && st.ei !== i) SIC.pad.close(); } catch (e) { SIC.err(e, 'cards pad'); }
  });
  SIC.on('cfg:scrollStyle', function () { apply(true); });
  SIC.on('cfg:cardFx', function () { if (isOn()) { fx(); } });

  // ------------------------------------------------------------------ input: mouse drag (a finger already flicks natively), keys, tap-the-edge
  function inField(t) { return !!(t && t.closest && t.closest('input,select,textarea,button,a,label,[contenteditable="true"]')); }
  function bindOnce() {
    var el = D.el;
    if (D.bound || !el) return;
    D.bound = true;
    el.addEventListener('scroll', schedule, { passive: true });
    ['wheel', 'touchstart'].forEach(function (ev) { el.addEventListener(ev, function () { D.goal = null; el.classList.remove('sic-dragging'); }, { passive: true }); });
    el.addEventListener('pointerdown', function (e) {
      if (!isOn() || e.pointerType !== 'mouse' || e.button !== 0) return;
      D.goal = null;
      if (inField(e.target)) return;
      D.drag = { x: e.clientX, y: e.clientY, left: el.scrollLeft, v: 0, lx: e.clientX, lt: performance.now(), on: false, idx: D.idx };
    });
    el.addEventListener('pointermove', function (e) {
      var d = D.drag, dx, now;
      if (!d || e.pointerType !== 'mouse') return;
      dx = e.clientX - d.x;
      if (!d.on) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
        d.on = true; el.classList.add('sic-dragging'); try { el.setPointerCapture(e.pointerId); } catch (x) {}
      }
      now = performance.now(); d.v = 0.7 * d.v + 0.3 * ((d.lx - e.clientX) / Math.max(1, now - d.lt)); d.lx = e.clientX; d.lt = now;
      el.scrollLeft = d.left - dx;
    });
    function end(e) {
      var d = D.drag, i;
      D.drag = null;
      if (!d || !d.on) return;
      D.dragged = performance.now();
      i = fx();
      if (D.dragged - d.lt > 80) d.v = 0;                                          // the mouse stopped before it was let go: not a flick
      if (Math.abs(d.v) > 0.35) i = clampIdx(d.idx + (d.v > 0 ? 1 : -1));
      go(i);
      if (!D.goal) el.classList.remove('sic-dragging');
    }
    ['pointerup', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, end); });
    el.addEventListener('click', function (e) {      // the click that ends a drag is not a tap; a tap on a neighbour's peeking edge brings that card in
      var s = e.target.closest ? e.target.closest('.sic-slide') : null, i;
      if (performance.now() - D.dragged < 120) { e.stopPropagation(); e.preventDefault(); return; }
      if (!s || !isOn()) return;
      i = slides().indexOf(s);
      if (i >= 0 && i !== D.idx) { e.stopPropagation(); e.preventDefault(); go(i); }
    }, true);
  }
  function blocked() {                               // something else owns the keyboard: a window, the number pad, the handheld
    var m = document.querySelectorAll('.fixed.inset-0'), i;
    if (document.body.classList.contains('sic-pad-on')) return true;
    try { if (SIC.retro && SIC.retro.isOpen()) return true; } catch (e) {}
    for (i = 0; i < m.length; i++) if (m[i].tagName !== 'CANVAS' && !m[i].classList.contains('hidden') && getComputedStyle(m[i]).display !== 'none') return true;
    return false;
  }
  document.addEventListener('keydown', function (e) {
    var t = e.target, tag = t && t.tagName;
    if (!isOn() || !D.el || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
    if (!logShown() || blocked()) return;
    e.preventDefault(); go(D.idx + (e.key === 'ArrowRight' ? 1 : -1));
  });
  var rzT = 0;
  function onResize() { clearTimeout(rzT); rzT = setTimeout(function () { if (isOn() && D.el && logShown()) place(D.idx); }, 90); }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);

  // ------------------------------------------------------------------ settings
  SIC.settings.group({ id: 'cards', page: 'look', title: 'Scrolling style', icon: 'fa-table-columns', rows: [
    { key: 'scrollStyle', type: 'select', label: 'Scrolling style', def: CARDS0 ? 'cards' : 'vertical', options: [['vertical', 'Vertical list'], ['cards', 'Cards (flick left / right)']],
      help: 'Vertical: one long list you scroll up and down, as always. Cards: every exercise is its own card. Flick left or right and the next one snaps into place (the arrows, the dots and the arrow keys work too). A card with lots of sets still scrolls up and down by itself.' },
    { key: 'cardFx', type: 'select', label: 'Card animation', def: 'deck', options: [['deck', 'Deck'], ['flat', 'Flat']],
      help: 'Cards only. Deck: the cards beside the one you are on shrink and fade a little as they slide past. Flat: they just slide.' },
    { key: 'cardAuto', type: 'toggle', label: 'Flick on after the last set', def: CARDS0,
      help: 'Cards only. When you log the last set of an exercise (in Duo mode: when you have both finished it) the deck moves on to the next card by itself.' }
  ] });

  SIC.cards = {
    on: isOn,
    set: function (m) { SIC.cfg.set('scrollStyle', m === 'cards' ? 'cards' : 'vertical'); },
    toggle: function () { SIC.cards.set(isOn() ? 'vertical' : 'cards'); return isOn(); },
    go: go, next: function () { return go(D.idx + 1); }, prev: function () { return go(D.idx - 1); },
    index: function () { return D.idx; }, count: function () { return exCount(); }, slides: function () { return slides().length; },
    refresh: function () { if (isOn()) decorate({ idx: D.idx, tops: [] }); },
    state: function () { return { on: isOn(), idx: D.idx, slides: slides().length, goal: D.goal ? D.goal.i : null, key: D.key }; }
  };

  SIC.ready(function () { if (isOn()) apply(false); });
})();
