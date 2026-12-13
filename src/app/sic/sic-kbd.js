/* ============================================================================================
   SIC keyboard (v0.7.1): a text keyboard in your theme colours. The phone's own keyboard never opens.
     - every text box and notes box (not the number boxes: those have the number pad) gets it
     - a preview line above the keys shows what you are typing, with the cursor (the box itself may sit behind the keyboard); the arrow keys move the cursor
     - Shift (tap once for one capital, twice for caps lock), a 123 page and a symbols page, Paste (from the phone's clipboard), Clear, Done
     - a box with a list of suggestions (exercise names) shows them as buttons above the keys while you type
     - the theme editor's colour code boxes get a hex-only keyboard (0-9, A-F)
     - a real keyboard still works: letters, Backspace, Enter, the arrow keys and Escape go to the box
   How the phone's keyboard is kept away (the same way the number pad does it): every text box is readonly with inputmode="none", so there is nothing for the phone's
   keyboard to type into; typing goes through this keyboard, which sets the box's value and fires its input event (and change when you are done),
   so every page that listens to the box keeps working.
   Settings > Look & feel > "Use SIC's own pop-ups and keyboard" turns it off (the phone's keyboard comes back).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, h = SIC.h;
  SIC.cfg.def('uiOwn', true); SIC.cfg.def('kbdSwipe', true); SIC.cfg.def('kbdAutocorrect', true); SIC.cfg.def('kbdSuggest', true);
  var SETID = /^([wr])_(\d+)_(\d+)$/;
  var root = null, T = null, layer = 'abc', shift = 0, shiftAt = 0, repT = null, repI = null, docked = null, downOut = false, busy = false;
  // T = { el, orig, dirty, pos, hex }

  function on() { return SIC.cfg.get('uiOwn') !== false; }
  function isOpen() { return !!(root && !root.classList.contains('hidden')); }
  function fire(el, type) { try { el.dispatchEvent(new Event(type, { bubbles: true })); } catch (e) {} }
  function buzz() { try { if (SIC.cfg.get('padHaptic') !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  function typeOf(el) { return el.tagName === 'TEXTAREA' ? 'textarea' : String(el.getAttribute('type') || 'text').toLowerCase(); }
  // 0.19.0: the smart parts (suggestions that fit the sentence, autocorrect, swipe) - only in boxes where you write words, never in codes, commands, addresses or passwords
  function smart(what) {
    if (!T || T.hex || !SIC.kbdlm || !SIC.kbdlm.ready()) return false;
    if (what && SIC.cfg.get(what) === false) return false;
    var el = T.el, ty = typeOf(el);
    if (!/^(text|search|textarea)$/.test(ty)) return false;
    if (el.id === 'sicConIn' || el.hasAttribute('data-kbdplain') || el.getAttribute('autocorrect') === 'off' || el.getAttribute('spellcheck') === 'false') return false;
    return true;
  }
  function before() { return T.el.value.slice(0, sel().s); }

  // ------------------------------------------------------------------ which boxes are ours
  function eligible(el) {
    var ty;
    if (!el || el.nodeType !== 1 || el.disabled) return false;
    if (root && root.contains(el)) return false;
    if (el.hasAttribute('data-nokbd')) return false;
    if (el.tagName === 'TEXTAREA') return !el.hasAttribute('readonly') || !!el.__kb;
    if (el.tagName !== 'INPUT') return false;
    ty = typeOf(el);
    if (!/^(text|search|email|url|tel|password)$/.test(ty)) return false;
    if (/^(numeric|decimal)$/.test(el.getAttribute('inputmode') || '')) return false;          // (the number pad's)
    if (SETID.test(el.id || '')) return false;
    return !el.hasAttribute('readonly') || !!el.__kb;                                              // (a box the page made readonly on purpose is left alone)
  }
  function lock(el) {                                                                           // readonly + no input mode: the phone's keyboard has nothing to attach to
    if (el.__kb) return;
    el.__kb = { im: el.getAttribute('inputmode') };
    el.setAttribute('readonly', ''); el.setAttribute('inputmode', 'none'); el.classList.add('sic-kb-field');
  }
  function unlock(el) {
    if (!el.__kb) return;
    el.removeAttribute('readonly');
    if (el.__kb.im == null) el.removeAttribute('inputmode'); else el.setAttribute('inputmode', el.__kb.im);
    el.classList.remove('sic-kb-field', 'sic-kb-cur'); el.__kb = null;
  }
  function scan(rootEl) {
    var list, i;
    if (!rootEl || rootEl.nodeType !== 1) return;
    if (eligible(rootEl)) lock(rootEl);
    if (!rootEl.querySelectorAll) return;
    list = rootEl.querySelectorAll('input, textarea');
    for (i = 0; i < list.length; i++) if (eligible(list[i])) lock(list[i]);
  }
  function unlockAll() { var list = document.querySelectorAll('.sic-kb-field'), i; for (i = 0; i < list.length; i++) unlock(list[i]); }

  // ------------------------------------------------------------------ layouts
  var ROWS = {
    abc: [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['shift', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'back'], ['num', ',', 'space', '.', 'enter']],
    num: [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'], ['sym', '.', ',', '?', '!', "'", 'back'], ['abc', ',', 'space', '.', 'enter']],
    sym: [['[', ']', '{', '}', '#', '%', '^', '*', '+', '='], ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'], ['num', '.', ',', '?', '!', "'", 'back'], ['abc', ',', 'space', '.', 'enter']],
    hex: [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['A', 'B', 'C', 'D', 'E', 'F', '#', 'back'], ['clear', 'enter']]
  };
  var WIDE = { shift: 1.5, back: 1.5, num: 1.5, sym: 1.5, abc: 1.5, enter: 1.7, space: 4.2, clear: 2.5 };
  function keyLabel(k) {
    var multi = T && T.el && T.el.tagName === 'TEXTAREA';
    if (k === 'shift') return '<i class="fa-solid ' + (shift === 2 ? 'fa-lock' : 'fa-arrow-up') + '"></i>';
    if (k === 'back') return '<i class="fa-solid fa-delete-left"></i>';
    if (k === 'num') return '123';
    if (k === 'sym') return '#+=';
    if (k === 'abc') return 'ABC';
    if (k === 'space') return '';
    if (k === 'clear') return 'Clear';
    if (k === 'enter') return multi ? '<i class="fa-solid fa-turn-down fa-rotate-90"></i>' : '<i class="fa-solid fa-check"></i>';
    return layer === 'abc' && shift ? k.toUpperCase() : k;
  }
  function keys() {
    var rows = ROWS[layer], g = '';
    rows.forEach(function (row, ri) {
      var pad = layer === 'abc' && ri === 1;
      g += '<div class="sic-kbd-row">' + (pad ? '<span style="flex:.5"></span>' : '') + row.map(function (k) {
        var cls = 'sic-kb' + (WIDE[k] ? ' sic-kb-s' : '') + (k === 'shift' && shift ? ' on' : '') + (k === 'enter' ? ' sic-kb-go' : '') + (k === 'space' ? ' sic-kb-sp' : '');
        return '<button type="button" class="' + cls + '" data-k="' + h(k) + '" style="flex:' + (WIDE[k] || 1) + '" aria-label="' + h(k === 'back' ? 'Backspace' : k === 'space' ? 'Space' : k === 'enter' ? (T && T.el && T.el.tagName === 'TEXTAREA' ? 'New line' : 'Done') : k) + '">' + keyLabel(k) + '</button>';
      }).join('') + (pad ? '<span style="flex:.5"></span>' : '') + '</div>';
    });
    root.querySelector('[data-keys]').innerHTML = g;
  }

  // ------------------------------------------------------------------ build
  function build() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'sicKbd'; root.className = 'sic-kbd hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Keyboard');
    root.innerHTML =
      '<div class="sic-kbd-sheet">' +
        '<div class="sic-kbd-top"><div class="sic-kbd-prev"><small data-lab></small><div class="sic-kbd-txt" data-txt></div></div><button type="button" class="sic-kbd-done" data-k="done" aria-label="Done"><i class="fa-solid fa-chevron-down"></i></button></div>' +
        '<div class="sic-kbd-sug hidden" data-sug></div>' +
        '<div class="sic-kbd-tools"><button type="button" data-k="left" aria-label="Cursor left"><i class="fa-solid fa-chevron-left"></i></button><button type="button" data-k="right" aria-label="Cursor right"><i class="fa-solid fa-chevron-right"></i></button>' +
        '<button type="button" data-k="paste"><i class="fa-solid fa-paste"></i> Paste</button><button type="button" data-k="clearall"><i class="fa-solid fa-eraser"></i> Clear</button></div>' +
        '<div class="sic-kbd-keys" data-keys></div>' +
      '</div>';
    document.body.appendChild(root);
    root.addEventListener('pointerdown', down);
    root.addEventListener('mousedown', function (e) { e.preventDefault(); });                   // (the box keeps its place; nothing steals the focus)
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', function (e) { if (SW && SW.moved) { SW = null; clearTrail(); } up(); }); root.addEventListener('pointerleave', up);
    root.addEventListener('pointermove', swMove);
    root.addEventListener('click', function (e) { if (e.detail === 0) act(e.target.closest('[data-k],[data-s],[data-w]')); });
    root.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    root.addEventListener('animationend', function () { root.classList.remove('in'); });
    if (SIC.back) SIC.back.add('sicKbd', function () { hide(true); });
    return root;
  }

  // ------------------------------------------------------------------ the text and the cursor
  function sel() {
    var el = T.el, s = null, e = null, n = el.value.length;
    try { s = el.selectionStart; e = el.selectionEnd; } catch (x) {}
    if (s == null || e == null) { s = e = T.pos == null ? n : Math.min(T.pos, n); }
    return { s: Math.min(s, n), e: Math.min(e, n) };
  }
  function setPos(p) { T.pos = p; try { T.el.setSelectionRange(p, p); } catch (e) {} }
  function esc(s) { return h(s).replace(/\n/g, '<br>'); }
  function mask(v) { return T.el.type === 'password' ? v.replace(/[^\n]/g, '•') : v; }
  function preview() {
    var v = mask(T.el.value), s = sel(), lo = Math.max(0, s.s - 70), hi = Math.min(v.length, s.e + 40), ph = T.el.getAttribute('placeholder') || '', html;
    if (!v) html = '<i class="sic-kbd-car"></i><span class="ph">' + esc(ph) + '</span>';
    else html = (lo > 0 ? '&hellip;' : '') + esc(v.slice(lo, s.s)) + (s.s !== s.e ? '<mark>' + esc(v.slice(s.s, s.e)) + '</mark>' : '<i class="sic-kbd-car"></i>') + esc(v.slice(s.e, hi)) + (hi < v.length ? '&hellip;' : '');
    root.querySelector('[data-txt]').innerHTML = html;
    var txt = root.querySelector('[data-txt]'); try { txt.scrollTop = txt.scrollHeight; } catch (e) {}
  }
  function labelOf(el) {
    var p = el.parentElement, l = p && p.querySelector ? p.querySelector('label') : null, t = el.getAttribute('aria-label') || (l && l.textContent) || '', row;
    if (!t && el.closest) { row = el.closest('.sic-row'); l = row && row.querySelector('.font-bold'); t = l ? l.textContent : ''; }
    if (!t) t = el.getAttribute('placeholder') || el.getAttribute('title') || '';
    t = String(t).replace(/\s+/g, ' ').trim();
    return t.length > 46 ? t.slice(0, 44) + '…' : (t || 'Type here');
  }
  function afterEdit() {
    if (!T) return;
    if (!document.body.contains(T.el)) { hide(false); return; }
    T.dirty = true; autoShift(); preview(); suggest();
  }
  function put(str, keepMem) {
    if (!keepMem) { T.ac = null; T.sw = null; } else if (T.ac && T.ac.end != null) T.ac = null; if (!keepMem || str !== ' ') { if (T.sw && keepMem && str !== ' ' && sel().s !== T.sw.end) T.sw = null; }
    var el = T.el, v = el.value, s = sel(), max = el.maxLength > 0 ? el.maxLength : 1e9, room = max - (v.length - (s.e - s.s));
    if (el.tagName !== 'TEXTAREA') str = str.replace(/[\r\n]+/g, ' ');
    if (T.hex) str = str.toUpperCase().replace(/[^0-9A-F#]/g, '');
    if (!str) return;
    if (room <= 0) { buzz(); return; }
    if (str.length > room) str = str.slice(0, room);
    el.value = v.slice(0, s.s) + str + v.slice(s.e); setPos(s.s + str.length);
    fire(el, 'input'); afterEdit();
  }
  function back(raw) {
    var el = T.el, v = el.value, s = sel(), a = s.s, b = s.e;
    if (!raw && T.ac && T.ac.end === a && a === b) {                                              // 0.19.0: backspace right after a correction puts your word back (and it is never corrected again)
      var ac = T.ac, st = ac.at; T.ac = null;
      el.value = v.slice(0, st) + ac.from + v.slice(a); setPos(st + ac.from.length); T.noac = true;
      if (SIC.kbdlm) SIC.kbdlm.learn(ac.from);
      fire(el, 'input'); afterEdit(); return;
    }
    if (!raw && T.sw && a === b && a === T.sw.end && v.slice(a - T.sw.word.length, a) === T.sw.word) {   // backspace right after a swiped word takes the whole word
      var st2 = a - T.sw.word.length; T.sw = null; el.value = v.slice(0, st2) + v.slice(a); setPos(st2); fire(el, 'input'); afterEdit(); return;
    }
    if (!raw) T.sw = null;
    if (a === b) { if (a === 0) return; a--; }
    el.value = v.slice(0, a) + v.slice(b); setPos(a);
    fire(el, 'input'); afterEdit();
  }
  function move(by) { var s = sel(), p = Math.max(0, Math.min(T.el.value.length, (by < 0 ? s.s : s.e) + by)); setPos(p); preview(); autoShift(); }
  function clearAll() { if (!T.el.value) return; T.el.value = ''; setPos(0); fire(T.el, 'input'); afterEdit(); }
  function paste() {
    function got(txt) { if (!T) return; if (txt) put(String(txt)); else SIC.toast('Nothing to paste'); }
    var r;
    if (SIC.native && SIC.native.available()) { r = SIC.native.call('paste'); if (typeof r === 'string') { got(r); return; } }
    if (navigator.clipboard && navigator.clipboard.readText) { navigator.clipboard.readText().then(got, function () { SIC.toast('Paste is not available here'); }); return; }
    SIC.toast('Paste is not available here');
  }
  function enter() {
    var el = T.el;
    if (smart('') && el.value && SIC.kbdlm) { try { SIC.kbdlm.commit(el.value); } catch (e) {} }
    if (el.tagName === 'TEXTAREA') { put('\n'); return; }
    busy = true;
    try {
      var ev = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });
      if (!el.dispatchEvent(ev)) { busy = false; return; }                                       // the page handled Enter itself
      el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
      if (el.form) {                                                                              // (a made-up Enter key does not submit a form the way a real one does)
        try { if (el.form.requestSubmit) el.form.requestSubmit(); else el.form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); } catch (e2) {}
      }
    } catch (e) {}
    busy = false;
    if (el.hasAttribute('data-kbkeep') && T && T.el === el && document.body.contains(el)) {      // (a command line stays open for the next line)
      T.orig = el.value; T.dirty = false; setPos(el.value.length); preview(); suggest(); autoShift();
      return;
    }
    hide(true);
  }

  // ------------------------------------------------------------------ shift: capitals at the start of a sentence / word, like a phone keyboard
  function capMode(el) {
    var ac = String(el.getAttribute('autocapitalize') || '').toLowerCase(), ty = typeOf(el), ph = (el.getAttribute('placeholder') || '') + ' ' + (el.getAttribute('aria-label') || '');
    if (ac === 'off' || ac === 'none') return 'off';
    if (ac === 'characters') return 'all';
    if (ty === 'search' || ty === 'email' || ty === 'url' || ty === 'password' || T.hex) return 'off';
    if (ac === 'words' || el.getAttribute('list') || /name/i.test(ph)) return 'words';
    return 'sentences';
  }
  function autoShift() {
    if (!T || layer !== 'abc' || shift === 2) return;
    var m = capMode(T.el), before = T.el.value.slice(0, sel().s), want = 0;
    if (m === 'all') { shift = 2; keys(); return; }
    if (m === 'words') want = before === '' || /\s$/.test(before) ? 1 : 0;
    else if (m === 'sentences') want = before === '' || /(^|[.!?]\s+|\n)$/.test(before) ? 1 : 0;
    if (want !== shift) { shift = want; keys(); }
  }

  // ------------------------------------------------------------------ suggestions (a box with a <datalist>: exercise names)
  function suggest() {
    var box = root.querySelector('[data-sug]'), el = T.el, v, list, out = [], i, o, q;
    if (!el.list && smart('kbdSuggest')) { words(box); return; }
    box.classList.remove('sic-kbd-words');
    if (!el.list || !el.value) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    v = el.value.toLowerCase(); list = el.list.options;
    for (i = 0; i < list.length && out.length < 8; i++) { o = list[i].value; q = o.toLowerCase(); if (q !== v && q.indexOf(v) >= 0) out.push(o); }
    out.sort(function (a, b) { return (a.toLowerCase().indexOf(v) === 0 ? 0 : 1) - (b.toLowerCase().indexOf(v) === 0 ? 0 : 1); });
    if (!out.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    box.innerHTML = out.map(function (n) { return '<button type="button" data-s="' + h(n) + '">' + h(n) + '</button>'; }).join('');
    box.classList.remove('hidden'); size();
  }

  function words(box) {                                                                          // 0.19.0: the next word / the word you are on, fitted to the sentence
    var r = null, items = [], html = '';
    if (T.sw && T.sw.alts && T.sw.alts.length && sel().s === T.sw.end) { items = T.sw.alts.slice(0, 3); r = { swipe: true }; }
    else { try { r = SIC.kbdlm.suggest(before()); } catch (e) { SIC.err(e, 'kbd suggest'); } items = r ? r.items : []; }
    if (r && r.typed) html += '<button type="button" class="sic-kbd-keep" data-w="' + h(r.typed) + '" data-keep="1">“' + h(r.typed) + '”</button>';
    html += items.map(function (w, i) { return '<button type="button" data-w="' + h(w) + '"' + (r && r.auto === w ? ' class="sic-kbd-auto"' : '') + (r && r.swipe ? ' data-swap="1"' : '') + '>' + h(w) + '</button>'; }).join('');
    box.innerHTML = html; box.classList.toggle('hidden', !html); box.classList.add('sic-kbd-words'); size();
  }
  function pick(b) {                                                                             // a suggested word: it replaces the word you are on (or the word you just swiped)
    var w = b.getAttribute('data-w'), keep = b.hasAttribute('data-keep'), v = T.el.value, s = sel().s, start, tail;
    if (b.hasAttribute('data-swap') && T.sw) { start = T.sw.end - T.sw.word.length; T.el.value = v.slice(0, start) + w + v.slice(T.sw.end); setPos(start + w.length); T.sw = { word: w, end: start + w.length, alts: T.sw.alts }; fire(T.el, 'input'); afterEdit(); return; }
    var m = /[A-Za-z']*$/.exec(v.slice(0, s)); start = s - (m ? m[0].length : 0);
    tail = v.slice(s); var sp = /^\s/.test(tail) ? '' : ' ';
    T.el.value = v.slice(0, start) + w + sp + tail; setPos(start + w.length + sp.length); T.ac = null; T.sw = null;
    if (keep && SIC.kbdlm) SIC.kbdlm.learn(w);
    fire(T.el, 'input'); afterEdit();
  }
  function autocorrect(sepLen) {                                                                // as a word ends: fix it if it's a slip; remember how to undo it
    T.ac = null;
    if (!smart('kbdAutocorrect') || T.noac) { T.noac = false; return; }
    var b4 = before(), r = null; try { r = SIC.kbdlm.correct(b4); } catch (e) { SIC.err(e, 'kbd correct'); }
    if (!r) return;
    var s = sel().s, v = T.el.value, at = s - r.from.length;
    T.el.value = v.slice(0, at) + r.to + v.slice(s); setPos(at + r.to.length);
    T.ac = { from: r.from, to: r.to, at: at };
  }

  // ------------------------------------------------------------------ swipe (glide) typing
  var SW = null, trail = null;
  function swipeable(k) { return layer === 'abc' && /^[a-z]$/.test(k || '') && smart('kbdSwipe'); }
  function keyMap() {
    var box = root.querySelector('[data-keys]'), r0 = box.getBoundingClientRect(), K = {}, w = 0, n = 0;
    box.querySelectorAll('[data-k]').forEach(function (b) { var k = b.getAttribute('data-k'); if (!/^[a-z]$/.test(k)) return; var r = b.getBoundingClientRect(); K[k] = { x: r.left - r0.left + r.width / 2, y: r.top - r0.top + r.height / 2 }; w += r.width; n++; });
    return { K: K, kw: n ? w / n : 30, r0: r0 };
  }
  function drawTrail(fade) {
    var box = root.querySelector('[data-keys]');
    if (!trail) { trail = document.createElement('canvas'); trail.className = 'sic-kbd-trail'; box.appendChild(trail); }
    if (trail.parentNode !== box) box.appendChild(trail);
    var r = box.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (trail.width !== Math.round(r.width * dpr)) { trail.width = Math.round(r.width * dpr); trail.height = Math.round(r.height * dpr); }
    var c = trail.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height);
    if (!SW || !SW.pts.length) return;
    var col = getComputedStyle(document.documentElement).getPropertyValue('--brand-accent').trim() || '#00e5ff', p = SW.pts, i;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.globalAlpha = fade ? 0.35 : 0.85; c.lineWidth = 6; c.shadowColor = col; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(p[0].x, p[0].y); for (i = 1; i < p.length; i++) c.lineTo(p[i].x, p[i].y); c.stroke();
  }
  function clearTrail() { if (trail) { var c = trail.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, trail.width, trail.height); } }
  function swStart(e, k) {
    var m = keyMap(); SW = { id: e.pointerId, pts: [{ x: e.clientX - m.r0.left, y: e.clientY - m.r0.top }], moved: false, shift: shift, kw: m.kw, K: m.K, r0: m.r0, b4: null };
    try { root.setPointerCapture(e.pointerId); } catch (x) {}
  }
  function swMove(e) {
    if (!SW || e.pointerId !== SW.id) return;
    var p = { x: e.clientX - SW.r0.left, y: e.clientY - SW.r0.top }, s0 = SW.pts[0];
    SW.pts.push(p);
    if (!SW.moved && Math.hypot(p.x - s0.x, p.y - s0.y) > SW.kw * 0.6) {                     // it's a swipe: take back the letter the touch typed
      SW.moved = true; clearTimeout(repT); clearInterval(repI); T.ac = null; back(true); SW.b4 = before();
    }
    if (SW.moved) drawTrail(false);
  }
  function swEnd(e) {
    if (!SW || (e && e.pointerId !== SW.id)) return false;
    var sw = SW; SW = null;
    if (!sw.moved) return false;
    var list = []; try { list = SIC.kbdlm.swipe(sw.pts, sw.K, sw.kw, sw.b4 || before()); } catch (x) { SIC.err(x, 'kbd swipe'); }
    drawTrail(true); setTimeout(clearTrail, 180);
    if (!list.length) { buzz(); return true; }
    var w = list[0], b4 = before();
    if (sw.shift === 2) w = w.toUpperCase(); else if (sw.shift === 1) w = w.charAt(0).toUpperCase() + w.slice(1);
    if (b4 && !/[\s(\[{"'\/-]$/.test(b4)) put(' ', true);
    put(w, true);
    T.sw = { word: w, end: sel().s, alts: list.slice(1).map(function (x) { return sw.shift === 2 ? x.toUpperCase() : sw.shift === 1 ? x.charAt(0).toUpperCase() + x.slice(1) : x; }) };
    if (shift === 1) { shift = 0; keys(); }
    suggest();
    return true;
  }

  // ------------------------------------------------------------------ keys
  function down(e) {
    var b = e.target.closest ? e.target.closest('[data-k],[data-s],[data-w]') : null;
    if (!b || !root.contains(b)) return;
    e.preventDefault();
    if (swipeable(b.getAttribute('data-k')) && !b.hasAttribute('data-s') && !b.hasAttribute('data-w')) swStart(e, b.getAttribute('data-k'));
    buzz(); act(b);
    if (/^(back|left|right)$/.test(b.getAttribute('data-k') || '')) {                          // hold to keep going
      clearTimeout(repT); clearInterval(repI);
      var k = b.getAttribute('data-k');
      repT = setTimeout(function () { repI = setInterval(function () { press(k); }, 65); }, 420);
    }
  }
  function up(e) { clearTimeout(repT); clearInterval(repI); repT = repI = null; if (e && e.type && e.type !== 'pointerleave') swEnd(e); }
  function act(b) {
    var s;
    if (!b || !T) return;
    if (b.hasAttribute('data-w')) { pick(b); return; }
    s = b.getAttribute('data-s');
    if (s != null) { T.el.value = s; setPos(s.length); fire(T.el, 'input'); T.dirty = true; hide(true); return; }
    press(b.getAttribute('data-k'));
  }
  function press(k) {
    if (!T) return;
    if (k === 'done') { hide(true); return; }
    if (k === 'back') back();
    else if (k === 'left') move(-1);
    else if (k === 'right') move(1);
    else if (k === 'paste') paste();
    else if (k === 'clearall' || k === 'clear') clearAll();
    else if (k === 'enter') { autocorrect(0); enter(); }
    else if (k === 'space') { if (T.sw && sel().s === T.sw.end) { T.sw = null; put(' '); return; } autocorrect(1); put(' ', true); if (T.ac) T.ac.end = sel().s; }
    else if (k === 'shift') {
      var now = Date.now();
      shift = shift === 2 ? 0 : (shift === 1 && now - shiftAt < 380 ? 2 : (shift === 1 ? 0 : 1)); shiftAt = now; keys();
    }
    else if (k === 'num' || k === 'sym' || k === 'abc') { layer = k; keys(); }
    else {
      var isSep = /^[.,!?;:]$/.test(k);
      if (isSep) { autocorrect(1); }
      else if (T.sw && /^[a-z0-9]$/i.test(k) && sel().s === T.sw.end) put(' ', true);                   // tapping after a swiped word starts a new word
      put(layer === 'abc' && shift ? k.toUpperCase() : k, true);
      if (isSep && T.ac) T.ac.end = sel().s;
      if (shift === 1) { shift = 0; keys(); }
    }
  }

  // ------------------------------------------------------------------ show / hide / follow
  function open(el) {
    build();
    if (T && T.el === el && isOpen()) { preview(); return; }
    if (T && T.el !== el) finish();
    try { if (SIC.pad && SIC.pad.isOpen()) SIC.pad.close(); } catch (e) {}
    lock(el);
    var hex = /^tch_/.test(el.id || '') || el.getAttribute('data-kbd') === 'hex', was = isOpen();
    T = { el: el, orig: el.value, dirty: false, pos: null, hex: hex };
    layer = hex ? 'hex' : 'abc'; shift = 0;
    root.querySelector('[data-lab]').textContent = labelOf(el);
    root.classList.toggle('hex', hex);
    keys(); autoShift();
    root.classList.remove('hidden'); if (!was) root.classList.add('in');
    document.body.classList.add('sic-kbd-on');
    el.classList.add('sic-kb-cur');
    setTimeout(function () { if (T && T.el === el) { var s = null; try { s = el.selectionStart; } catch (e) {} T.pos = s == null ? el.value.length : s; preview(); autoShift(); suggest(); } }, 0);
    preview(); suggest(); size(); dock(el); reveal();
  }
  function finish() {                                                                            // the box we are leaving: tell the page it changed
    if (!T) return;
    var el = T.el;
    el.classList.remove('sic-kb-cur');
    if (T.dirty && document.body.contains(el) && el.value !== T.orig) fire(el, 'change');
  }
  function hide(blur) {
    if (!root || !T) { if (root) { root.classList.add('hidden'); document.body.classList.remove('sic-kbd-on'); } return; }
    up(); finish();
    var el = T.el;
    T = null;
    root.classList.add('hidden'); root.classList.remove('in');
    document.body.classList.remove('sic-kbd-on');
    undock();
    if (blur && el && document.activeElement === el) { try { el.blur(); } catch (e) {} }
  }
  function size() { var s = root && root.firstChild; if (s) document.documentElement.style.setProperty('--sic-kbd-h', s.offsetHeight + 'px'); }
  function dock(el) {                                                                            // a box inside a pop-up window: give the window room so the box can scroll above the keyboard
    undock();
    var n = el.parentElement, cs, s = root && root.firstChild, kids, free, need = 0, i, kc;
    while (n && n !== document.body && n !== document.documentElement) { cs = getComputedStyle(n); if (cs.position === 'fixed') break; n = n.parentElement; }
    if (!n || n === document.body || !s) return;
    docked = { el: n, pb: n.style.paddingBottom, ai: n.style.alignItems };
    n.style.paddingBottom = (s.offsetHeight + 16) + 'px';
    cs = getComputedStyle(n);
    if (/flex/.test(cs.display) && !/^column/.test(cs.flexDirection)) {                         // a window in a row: it is stretched to the free height, so tall content would spill out of it -
      kids = n.children; free = n.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);      // let it keep its own height and scroll instead
      for (i = 0; i < kids.length; i++) { kc = getComputedStyle(kids[i]); need = Math.max(need, kids[i].scrollHeight + (parseFloat(kc.marginTop) || 0) + (parseFloat(kc.marginBottom) || 0)); }
      if (need > free + 1) n.style.alignItems = 'flex-start';
    }
  }
  function undock() { if (!docked) return; docked.el.style.paddingBottom = docked.pb; docked.el.style.alignItems = docked.ai; docked = null; }
  function scrollers(el) {
    var list = [], n = el.parentElement, cs;
    while (n && n !== document.body && n !== document.documentElement) {
      cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) list.push(n);
      n = n.parentElement;
    }
    return list;
  }
  function nudge(box, by) { try { box.scrollBy({ top: by, behavior: 'smooth' }); } catch (e) { box.scrollTop += by; } }
  function reveal() {                                                                            // keep the box above the keyboard: scroll it to the middle of the free space
    if (!T || !root.firstChild) return;
    var el = T.el, r = el.getBoundingClientRect(), list = scrollers(el), i, c, d, can, step, top = list.length ? 0 : 60, bottom = (window.innerHeight || 700) - root.firstChild.offsetHeight - 8;
    for (i = 0; i < list.length; i++) { c = list[i].getBoundingClientRect(); top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); }
    if (r.top >= top && r.bottom <= bottom) return;
    d = (r.top + r.bottom) / 2 - (top + bottom) / 2;
    if (!list.length) { try { window.scrollBy({ top: d, behavior: 'smooth' }); } catch (e) { window.scrollBy(0, d); } return; }
    for (i = 0; i < list.length && Math.abs(d) > 1; i++) {
      can = d > 0 ? list[i].scrollHeight - list[i].clientHeight - list[i].scrollTop : -list[i].scrollTop;
      step = d > 0 ? Math.min(d, can) : Math.max(d, can);
      if (Math.abs(step) < 1) continue;
      nudge(list[i], step); d -= step;
    }
  }

  // ------------------------------------------------------------------ wiring into the page
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!on()) return;
    if (eligible(t)) { lock(t); open(t); }
    else if (isOpen() && t && t.nodeType === 1 && t.matches && t.matches('input, textarea, select') && !root.contains(t)) hide(false);
  }, true);
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    downOut = !!(on() && isOpen() && t && t.nodeType === 1 && !root.contains(t) && !eligible(t) && !(T && T.el === t));
  }, true);
  document.addEventListener('click', function (e) {                                              // a finished tap (not the start of a scroll)
    var t = e.target, out = downOut;
    downOut = false;
    if (!on() || !t || t.nodeType !== 1) return;
    if (eligible(t)) { if (!isOpen() || !T || T.el !== t) { lock(t); open(t); } return; }       // (a box that already had the focus, tapped again)
    if (out && isOpen() && !root.contains(t)) hide(true);
  }, true);
  document.addEventListener('keydown', function (e) {                                            // a real keyboard drives the box
    if (busy || e.isTrusted === false || !on() || !isOpen() || !T || e.ctrlKey || e.altKey || e.metaKey) return;      // (our own Enter, sent to the page, must not come back in here)
    var k = e.key;
    if (k === 'Escape') { hide(true); e.preventDefault(); return; }
    if (e.target !== T.el && !(e.target === document.body || e.target === document.documentElement)) return;
    if (k === 'Backspace') back();
    else if (k === 'Delete') { var s = sel(); if (s.s === s.e && s.s < T.el.value.length) { setPos(s.s + 1); } back(); }
    else if (k === 'ArrowLeft') move(-1);
    else if (k === 'ArrowRight') move(1);
    else if (k === 'Enter') enter();
    else if (k === 'Tab') return;
    else if (k.length === 1) put(k);
    else return;
    e.preventDefault();
  }, true);
  window.addEventListener('resize', function () { if (isOpen()) { size(); } });
  // boxes that appear later (windows opening, lists drawn) are locked as they arrive; a page that calls el.focus() on one is locked first
  (function () {
    var _f = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function () { try { if (on() && eligible(this)) lock(this); } catch (e) {} return _f.apply(this, arguments); };
  })();
  var queue = [], pend = false, obs = null;
  function flush() { pend = false; if (!on()) { queue = []; return; } var q = queue; queue = []; try { q.forEach(scan); } catch (e) { SIC.err(e, 'keyboard'); } }
  function start() {
    if (obs || !document.body) return;
    obs = new MutationObserver(function (muts) {
      var i, j;
      for (i = 0; i < muts.length; i++) if (muts[i].type === 'childList') for (j = 0; j < muts[i].addedNodes.length; j++) if (muts[i].addedNodes[j].nodeType === 1) queue.push(muts[i].addedNodes[j]);
      if (queue.length && !pend) { pend = true; (window.requestAnimationFrame || setTimeout)(flush); }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    queue.push(document.body); if (!pend) { pend = true; (window.requestAnimationFrame || setTimeout)(flush); }
  }
  function apply() { if (on()) { start(); queue.push(document.body); if (!pend) { pend = true; (window.requestAnimationFrame || setTimeout)(flush); } } else { hide(true); unlockAll(); } }
  SIC.on('cfg:uiOwn', apply);
  SIC.on('cfg', function (k) { if (k === '*') apply(); });
  SIC.on('modal:close', function (id) {                                                          // a window closing takes its keyboard with it
    try { var m = document.getElementById(id); if (T && T.el && m && m.contains(T.el)) hide(true); } catch (e) { SIC.err(e, 'keyboard close'); }
  });
  SIC.ready(function () { build(); if (on()) start(); });

  SIC.kbd = { open: function (el) { if (eligible(el)) { lock(el); open(el); } }, close: function () { hide(true); }, isOpen: isOpen, press: press, put: put,
    state: function () { return T ? { id: T.el.id, value: T.el.value, layer: layer, shift: shift, hex: T.hex, ac: T.ac, sw: T.sw, smart: smart('') } : null; }, eligible: eligible,
    _swipe: function (pts) { if (!T) return null; var m = keyMap(); SW = { id: 1, pts: pts.map(function (p) { return { x: p.x, y: p.y }; }), moved: true, shift: shift, kw: m.kw, K: m.K, r0: m.r0, b4: before() }; return swEnd({ pointerId: 1 }); }, _keys: function () { return keyMap(); } };
})();
