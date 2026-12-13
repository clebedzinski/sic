/* ============================================================================================
   SIC controller (v0.12.0): use the whole app with a game controller.
   Two ways of working, and Select switches between them on the Log tab:
     QUICK LOG  (Log tab)   D-pad up / down = weight, left / right = reps, A = log the set, B = undo the last set, Y = fill from the last values,
                            X = skip the rest, L1 / R1 = previous / next exercise, L2 / R2 = rest shorter / longer, Start = end the workout
                            Everything goes through the same functions the floating panel uses (SIC.float.quick), so every rule of the app applies.
     MOVE AROUND (anywhere) D-pad / left stick = move a highlight to the next thing in that direction, A = press it, B = back / close,
                            L1 / R1 = previous / next tab, L2 / R2 = scroll, Start = Settings, Select = back to quick log
   A window, the number pad or the keyboard that is open takes the controller until it is closed. Retro Rest has its own buttons and is left alone.
   Nothing here is on screen unless a controller is connected (SIC.input.padConnected()). The little hint buttons are in sic-ctlui.js.
   SIC.ctl: connected() mode() press(action) hints() state() say(text) back() ... (see the bottom)
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, NAV = window.SICNAV;
  SIC.cfg.def('ctlOn', true);               // use a controller at all
  SIC.cfg.def('ctlQuick', true);            // the Log tab starts in quick log (otherwise in "move around")
  SIC.cfg.def('ctlSource', 'auto');         // 'auto' | 'web' | 'native': where the buttons come from (see sic-input.js)

  var S = { on: false, mode: 'log', cur: null, lastRect: null, rep: null, sig: '', sayT: null, layers: '', trail: [] };
  var ctx = { keys: false, ctl: true, onAction: onAction };
  var SEL = 'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [tabindex]:not([tabindex="-1"]), [data-nav]';
  var TABS = 'nav [id^="tab-btn-"]';

  function enabled() { return SIC.cfg.get('ctlOn') !== false; }
  function arcadeOpen() { var a = $('sicArcade'); return !!a && !a.classList.contains('hidden'); }
  function vis(el) {
    if (!el || el.classList.contains('hidden')) return false;
    var cs = getComputedStyle(el), r;
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4;
  }

  // ------------------------------------------------------------------ what is on top
  // every window / list sheet / number pad / keyboard that is open, lowest first; the last one has the controller right now (none = the page itself)
  var LAYERS = '.sic-modal, [id$="Modal"], #sicPad, #sicKbd, [role="dialog"], [role="alertdialog"]';
  var PADROOT = { sicPad: 1, sicKbd: 1 };                                     // their outer boxes let taps through to the page around the sheet (pointer-events: none), so that is no sign of "not open"
  function layers() {
    var list = document.querySelectorAll(LAYERS), out = [], i, el, z, cs;
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (el.id === 'sicArcade' || el.closest('.sic-ctl-ui') || !vis(el)) continue;
      cs = getComputedStyle(el); if (cs.pointerEvents === 'none' && !PADROOT[el.id]) continue;
      z = parseInt(cs.zIndex, 10); if (!isFinite(z)) z = 0;
      if (PADROOT[el.id]) z += 1000;                                          // (a pad opened from a window sits above it)
      out.push({ el: el, z: z, i: i });
    }
    out.sort(function (a, b) { return a.z - b.z || a.i - b.i; });
    return out.map(function (o) { return o.el; });
  }
  function topLayer() { var l = layers(); return l.length ? l[l.length - 1] : null; }
  function modeNow() {
    if (arcadeOpen()) return 'arcade';
    if (topLayer()) return 'nav';
    if (S.mode === 'log' && SIC.tab() === 'log' && quickOk()) return 'log';
    return 'nav';
  }
  function quick() { return SIC.float && SIC.float.quick; }
  function quickOk() { var q = quick(); if (!q || SIC.cfg.get('ctlQuick') === false && S.mode !== 'log') return false; var i = q.info(); return !i.empty; }
  function scroller(layer) {
    if (layer) { var inner = layer.querySelector('.sic-panel, .sic-pad-sheet'); return layer.scrollHeight > layer.clientHeight + 2 ? layer : (inner && inner.scrollHeight > inner.clientHeight + 2 ? inner : layer); }
    return document.querySelector('main') || document.scrollingElement;
  }

  // ------------------------------------------------------------------ the highlight (Move around)
  var ring = null, cap = null;
  function build() {
    if (ring) return;
    ring = document.createElement('div'); ring.id = 'sicCtlRing'; ring.className = 'sic-ctl-ui sic-ctl-ring'; ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span class="sic-ctl-cap"></span>';
    cap = ring.firstChild;
    document.body.appendChild(ring);
    var say = document.createElement('div'); say.id = 'sicCtlSay'; say.className = 'sic-ctl-ui sic-ctl-say'; say.setAttribute('role', 'status'); document.body.appendChild(say);
  }
  function rectOf(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  function reachable(el) {                                    // really there to be pressed: has a size, and nothing else (but our own things) is on top of its middle
    var r = el.getBoundingClientRect(), cx, cy, st, k, t;
    if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
    if (el.disabled || el.getAttribute('aria-hidden') === 'true') return false;
    var cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.pointerEvents === 'none' || cs.display === 'none') return false;
    cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)); cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
    st = document.elementsFromPoint ? document.elementsFromPoint(cx, cy) : [document.elementFromPoint(cx, cy)];
    for (k = 0; k < st.length; k++) { t = st[k]; if (!t || (t.closest && t.closest('.sic-ctl-ui'))) continue; return t === el || el.contains(t); }
    return false;
  }
  function targets(layer) {
    var root = layer || document.body, out = [], list = root.querySelectorAll(SEL), i, el;
    for (i = 0; i < list.length; i++) { el = list[i]; if (el.closest('.sic-ctl-ui') || (!layer && el.closest('.sic-modal, [id$="Modal"], #sicPad, #sicKbd, #sicArcade'))) continue; if (reachable(el)) out.push(el); }
    return out;
  }
  function describe(el) {
    if (!el) return '';
    var t = el.tagName, ty = (el.type || '').toLowerCase();
    if (t === 'SELECT') return 'select';
    if (t === 'INPUT') return ty === 'checkbox' || ty === 'radio' ? 'toggle' : ty === 'range' ? 'range' : ty === 'number' || el.getAttribute('inputmode') === 'numeric' || el.getAttribute('inputmode') === 'decimal' ? 'number' : 'text';
    if (t === 'TEXTAREA') return 'text';
    if (el.getAttribute('role') === 'switch' || el.getAttribute('role') === 'checkbox') return 'toggle';
    if (el.classList.contains('sic-dd')) return 'choice';                       // the app's own choice box (the phone's list is never shown): pressing it opens the list
    if (el.classList.contains('sic-px')) return 'pick';                         // colour / date / time boxes
    return 'button';
  }
  function setCur(el, quiet) {
    S.cur = el || null;
    if (el) { S.lastRect = rectOf(el); try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} S.lastRect = rectOf(el); }
    place(); S.sig = ''; check();
    if (el && !quiet) SIC.emit('ctl:cur', describe(el));
  }
  function place() {
    if (!ring) return;
    var show = S.on && modeNow() === 'nav' && S.cur && document.body.contains(S.cur), r;
    ring.classList.toggle('on', !!show);
    if (!show) return;
    r = S.cur.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) { ring.classList.remove('on'); return; }
    ring.style.left = (r.left - 3) + 'px'; ring.style.top = (r.top - 3) + 'px'; ring.style.width = (r.width + 6) + 'px'; ring.style.height = (r.height + 6) + 'px';
    S.lastRect = rectOf(S.cur);
  }
  function choose(layer) {                                    // where the highlight starts: the focused thing, the last one, or what is nearest the middle of the screen
    var list = targets(layer), i, rs, pt, on;
    if (!list.length) return null;
    if (S.cur && list.indexOf(S.cur) >= 0) return S.cur;
    if (layer && layer.id === 'sicPad') { on = layer.querySelector('[data-k="5"]'); if (on && !on.disabled) return on; }      // the number pad: start in the middle of the keys
    if (layer) { on = list.filter(function (e) { return e.getAttribute('role') === 'option' && e.getAttribute('aria-selected') === 'true'; }); if (on.length) return on[0]; }      // in a list of choices: start on the one that is chosen now
    rs = list.map(rectOf);
    pt = S.lastRect ? { x: S.lastRect.x + S.lastRect.w / 2, y: S.lastRect.y + S.lastRect.h / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
    i = NAV.nearest(pt, rs);
    return i >= 0 ? list[i] : null;
  }
  function move(dir) {
    var layer = topLayer(), list = targets(layer), rs, ci, ni, el;
    if (!list.length) { scrollBy(dir === 'up' ? -1 : dir === 'down' ? 1 : 0, layer); return; }
    el = S.cur && list.indexOf(S.cur) >= 0 ? S.cur : null;
    if (!el) { setCur(choose(layer)); return; }
    if (describe(el) === 'range' && (dir === 'left' || dir === 'right')) { stepRange(el, dir === 'right' ? 1 : -1); return; }
    rs = list.map(rectOf); ci = list.indexOf(el); ni = NAV.pick(rs[ci], rs, dir);
    if (ni >= 0) { setCur(list[ni]); return; }
    if ((dir === 'up' || dir === 'down') && scrollBy(dir === 'up' ? -1 : 1, layer, true)) {      // nothing further that way on screen: scroll, then look again
      list = targets(layer); rs = list.map(rectOf); ci = list.indexOf(el);
      if (ci >= 0) { ni = NAV.pick(rs[ci], rs, dir); if (ni >= 0) { setCur(list[ni]); return; } }
      else { setCur(choose(layer)); return; }
    }
    bump();
  }
  function bump() { if (!ring) return; ring.classList.remove('bump'); void ring.offsetWidth; ring.classList.add('bump'); }
  function scrollBy(dir, layer, quiet) {
    var sc = scroller(layer), before, amount;
    if (!sc || !dir) return false;
    before = sc.scrollTop; amount = Math.round((sc === document.scrollingElement ? innerHeight : sc.clientHeight) * 0.7) * dir;
    sc.scrollTop = before + amount;
    return Math.abs(sc.scrollTop - before) > 1;
  }
  function stepRange(el, dir) {
    var st = Number(el.step) || 1; try { dir > 0 ? el.stepUp() : el.stepDown(); } catch (e) { el.value = String(Number(el.value) + dir * st); }
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    showCap(el.value);
  }
  function showCap(t) { if (!cap) return; cap.textContent = t; cap.classList.add('on'); clearTimeout(showCap.t); showCap.t = setTimeout(function () { cap.classList.remove('on'); }, 1400); }
  function cycleSelect(el, dir) {
    var n = el.options.length, i;
    if (!n) return;
    i = (el.selectedIndex + dir + n) % n; el.selectedIndex = i;
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    showCap(el.options[i].text);
  }
  function activate(el) {
    if (!el || !document.body.contains(el)) return;
    var k = describe(el), id = el.id || '', m;
    if (k === 'select') { cycleSelect(el, 1); return; }
    if (k === 'number') {
      m = /^([wr])_(\d+)_(\d+)$/.exec(id);
      if (m && SIC.pad && SIC.pad.open) { SIC.pad.open(Number(m[2]), Number(m[3]), m[1]); return; }
      if (SIC.pad && SIC.pad.openFor) { SIC.pad.openFor(el); if (SIC.pad.isOpen()) return; }
    }
    if (k === 'text') { if (SIC.kbd && SIC.kbd.open) SIC.kbd.open(el); try { el.focus(); } catch (e) {} return; }
    if (k === 'range') { return; }
    el.click();
  }

  // ------------------------------------------------------------------ Android's Back for the top window, tabs, Settings
  function closeTop() {
    var L = topLayer(), id = L ? L.id : '';
    if (!L) return false;
    if (id === 'sicPad' && SIC.pad) { SIC.pad.close(); return true; }
    if (id === 'sicKbd' && SIC.kbd) { SIC.kbd.close(); return true; }
    if (SIC.back && SIC.back.close && SIC.back.close()) return true;
    var x = L.querySelector('[data-x], [aria-label="Close"]'); if (x) { x.click(); return true; }
    return false;
  }
  function tabs() { return Array.prototype.filter.call(document.querySelectorAll(TABS), function (b) { return vis(b); }); }
  function tabStep(d) {
    var list = tabs(), i = -1, k;
    for (k = 0; k < list.length; k++) if (list[k].classList.contains('active')) i = k;
    if (!list.length) return false;
    i = (i + d + list.length) % list.length; list[i].click(); S.cur = null;
    return true;
  }

  // ------------------------------------------------------------------ the two modes
  var QSEL = 'tr.sic-ctl-cur';
  function markRow() {                                         // the set the buttons act on, outlined in the Log
    var old = document.querySelectorAll(QSEL), i, q, el, tr;
    for (i = 0; i < old.length; i++) old[i].classList.remove('sic-ctl-cur');
    if (!S.on || modeNow() !== 'log') return;
    q = quick().info(); if (!q.ok) return;
    el = $('w_' + q.ei + '_' + q.si); tr = el && el.closest('tr');
    if (tr) { tr.classList.add('sic-ctl-cur'); }
  }
  function revealRow() { var tr = document.querySelector(QSEL); if (tr && tr.scrollIntoView) { try { tr.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) {} } }
  function logPress(a, rep) {
    var q = quick(), i = q.info(), r, mult;
    if (a === 'up' || a === 'down') { mult = rep > 14 ? 4 : rep > 6 ? 2 : 1; q.step('w', a === 'up' ? 1 : -1, mult); }
    else if (a === 'right' || a === 'left') { mult = rep > 14 ? 3 : rep > 6 ? 2 : 1; q.step('r', a === 'right' ? 1 : -1, mult); }
    else if (a === 'a') {
      if (rep) return;
      r = q.log();
      if (r === 'blank') say('Set the weight and reps first');
      else if (r === 'none' && i.done) say('All sets are done');
    }
    else if (a === 'b') { if (rep) return; if (!q.undo()) say('Nothing to undo'); }
    else if (a === 'y') { if (rep) return; if (!q.fill()) say('Nothing to fill in'); }
    else if (a === 'x') { if (rep) return; if (!q.skipRest()) say('No rest to skip'); }
    else if (a === 'r1') { if (rep) return; if (!q.skip()) say('No other exercise to log'); }
    else if (a === 'l1') { if (rep) return; if (!q.prev()) say('No other exercise to log'); }
    else if (a === 'l2' || a === 'r2') { if (!q.rest(a === 'r2' ? 1 : -1) && !rep) say('No rest running'); }
    else if (a === 'start') { if (rep) return; q.finish(); }
    else if (a === 'select') { if (rep) return; setMode('nav'); }
    else return;
    markRow(); sync();
  }
  function navPress(a, rep) {
    var L = topLayer(), id = L ? L.id : '', q;
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') { move(a); return; }
    if (a === 'a') { if (rep) return; var el = S.cur && document.body.contains(S.cur) ? S.cur : choose(L); if (!S.cur) setCur(el); else activate(el); settle(); return; }
    if (a === 'b') {
      if (rep) return;
      if (L) { closeTop(); settle(); return; }
      if (SIC.tab() !== 'log') { var t = $('tab-btn-log'); if (t) t.click(); settle(); return; }
      if (quickOk()) setMode('log');
      return;
    }
    if (a === 'x') { if (rep) return; if (S.cur && describe(S.cur) === 'select') cycleSelect(S.cur, -1); return; }
    if (a === 'l1' || a === 'r1') { if (rep || L) return; tabStep(a === 'r1' ? 1 : -1); settle(); return; }
    if (a === 'l2' || a === 'r2') { scrollBy(a === 'r2' ? 1 : -1, L); place(); return; }
    if (a === 'start') { if (rep || L) return; if (typeof toggleSettingsModal === 'function') toggleSettingsModal(); settle(); return; }
    if (a === 'select') { if (rep) return; if (!L && SIC.tab() === 'log' && quick() && !quick().info().empty) setMode('log'); return; }
  }
  function settle() { setTimeout(function () { if (relayer()) return; if (!S.cur || !document.body.contains(S.cur) || modeNow() === 'nav' && !reachable(S.cur)) { var L = topLayer(); S.cur = null; if (S.on && modeNow() === 'nav') setCur(choose(L), true); } place(); markRow(); sync(); }, 60); }
  // a window, list sheet, number pad or keyboard opened or closed: the highlight goes into it, and when it closes it comes back to the box it was on
  function relayer() {
    var l = layers(), n = l.length, L = n ? l[n - 1] : null, ids = l.map(function (e) { return e.id || ''; }).join(','), back = null, first = true;
    if (ids === S.layers && n === S.trail.length) return false;
    S.layers = ids;
    while (S.trail.length < n) { S.trail.push(first && S.cur && document.body.contains(S.cur) ? S.cur : null); first = false; }
    while (S.trail.length > n) back = S.trail.pop();
    S.cur = null;
    if (S.on && modeNow() === 'nav') {
      if (back && document.body.contains(back) && reachable(back) && (!L || L.contains(back))) setCur(back, true);
      else setCur(choose(L), true);
    }
    markRow(); sync();
    return true;
  }
  function setMode(m) {
    if (m === S.mode) { sync(); return; }
    S.mode = m; SIC.emit('ctl:mode', m);
    if (m === 'log') { S.cur = null; markRow(); revealRow(); } else { markRow(); if (!S.cur) setCur(choose(topLayer()), true); }
    place(); sync();
  }

  // ------------------------------------------------------------------ buttons
  var REP = ['up', 'down', 'left', 'right', 'l2', 'r2'];
  function press(a, rep) {
    if (!S.on || !enabled()) return false;
    var m = modeNow();
    if (m === 'arcade') return false;
    if (m === 'log') logPress(a, rep || 0); else navPress(a, rep || 0);
    return true;
  }
  function onAction(a, down, src) {
    if (src === 'keys') return;
    if (!down) { stopRep(a); return; }
    press(a, 0);
    if (REP.indexOf(a) >= 0) startRep(a);
  }
  function startRep(a) {
    stopRep(a, true);
    var n = 0, m = modeNow();
    S.rep = { a: a, t: setTimeout(function tick() {
      n++; if (!S.rep || S.rep.a !== a) return;
      if (!SIC.input.held(a)) { stopRep(a); return; }
      press(a, n); S.rep.t = setTimeout(tick, m === 'log' ? (n > 14 ? 55 : 95) : 130);
    }, 380) };
  }
  function stopRep(a, soft) { if (S.rep && (!a || S.rep.a === a)) { clearTimeout(S.rep.t); S.rep = null; } }

  // ------------------------------------------------------------------ a short message on screen
  function say(text) {
    var el = $('sicCtlSay'); if (!el) return;
    el.textContent = text; el.classList.add('on'); clearTimeout(S.sayT);
    S.sayT = setTimeout(function () { el.classList.remove('on'); }, 1700);
  }

  // ------------------------------------------------------------------ what the buttons do right now (the hint buttons show this)
  function lab(k, t, extra) { var o = { k: k, t: t }; if (extra) for (var p in extra) o[p] = extra[p]; return o; }
  function hints() {
    var out = { mode: '', left: [], right: [] }, m, L, q, i, k, aLab, bLab;
    if (!S.on || !enabled()) return out;
    m = modeNow(); out.mode = m;
    if (m === 'arcade') return out;
    L = topLayer();
    if (m === 'log') {
      q = quick(); i = q.info();
      if (i.ok) {
        out.left.push(lab('l2', 'Rest −' + i.restStep, { on: i.resting }), lab('l1', 'Previous exercise', { on: i.more }), lab('ud', 'Weight'), lab('lr', 'Reps'), lab('select', 'Move around'));
        out.right.push(lab('r2', 'Rest +' + i.restStep, { on: i.resting }), lab('r1', 'Next exercise', { on: i.more }), lab('a', 'Log set'), lab('b', 'Undo set', { on: i.undo }), lab('x', 'Skip rest', { on: i.resting }), lab('y', 'Same as last'), lab('start', 'End workout'));
      } else {
        out.left.push(lab('select', 'Move around'));
        out.right.push(lab('b', 'Undo set', { on: i.undo }), lab('start', 'End workout'));
      }
    } else {
      k = describe(S.cur);
      aLab = k === 'select' ? 'Next choice' : k === 'choice' ? 'Choose' : k === 'pick' ? 'Pick' : k === 'number' ? 'Enter number' : k === 'text' ? 'Type' : k === 'toggle' ? 'Switch' : k === 'range' ? '' : 'Press';
      bLab = L ? 'Close' : SIC.tab() !== 'log' ? 'Log tab' : quickOk() ? 'Quick log' : 'Back';
      out.left.push(lab('l2', 'Scroll up'), lab('l1', 'Previous tab', { on: !L }), lab('dpad', k === 'range' ? 'Move · adjust' : 'Move'), lab('select', 'Quick log', { on: !L && SIC.tab() === 'log' && quickOk() }));
      out.right.push(lab('r2', 'Scroll down'), lab('r1', 'Next tab', { on: !L }), lab('a', aLab, { on: !!aLab }), lab('b', bLab, { on: !(!L && SIC.tab() === 'log' && !quickOk()) }), lab('x', 'Previous choice', { on: k === 'select' }), lab('start', 'Settings', { on: !L }));
    }
    out.left = out.left.filter(function (o) { return o.on !== false; });
    out.right = out.right.filter(function (o) { return o.on !== false; });
    return out;
  }
  // the hint buttons only need to redraw when this changes
  function signature() {
    var q = quick(), i = q ? q.info() : {}, L = topLayer();
    return [S.on ? 1 : 0, modeNow(), L ? L.id : '', SIC.tab(), describe(S.cur), i.ok ? 1 : 0, i.resting ? 1 : 0, i.more ? 1 : 0, i.undo ? 1 : 0, i.done ? 1 : 0, SIC.input.padStyle ? SIC.input.padStyle() : '', SIC.cfg.get('miniStepRest')].join('|');
  }
  function check() { var s = signature(); if (s !== S.sig) { S.sig = s; SIC.emit('ctl:hints', modeNow()); } }
  function sync() { place(); check(); }

  // ------------------------------------------------------------------ plugged in / unplugged
  function connect() {
    var c = SIC.input.padConnected() && enabled();
    if (c === S.on) { sync(); return; }
    S.on = c; build();
    if (c) {
      SIC.input.pushBase(ctx);
      if (SIC.cfg.get('ctlQuick') === false) S.mode = 'nav';
      SIC.emit('ctl:connect', true);
      S.layers = ''; S.trail = [];
      if (!relayer() && modeNow() === 'nav') setCur(choose(topLayer()), true);
      markRow();
    } else {
      stopRep(); SIC.input.pop(ctx); S.cur = null; S.layers = ''; S.trail = [];
      markRow(); place();
      SIC.emit('ctl:connect', false);
    }
    sync();
  }
  SIC.on('input:pad', connect);
  SIC.on('cfg:ctlOn', connect);
  SIC.on('cfg:ctlQuick', function () { if (S.on) { S.mode = SIC.cfg.get('ctlQuick') === false ? 'nav' : 'log'; SIC.emit('ctl:mode', S.mode); markRow(); sync(); } });
  SIC.on('tab', function () { S.cur = null; setTimeout(function () { markRow(); if (S.on && modeNow() === 'nav') setCur(choose(topLayer()), true); sync(); }, 50); });
  SIC.on('modal:open', function () { setTimeout(function () { if (!S.on) return; if (!relayer()) { markRow(); sync(); } }, 80); });
  SIC.on('modal:close', function () { setTimeout(function () { if (!S.on) return; if (!relayer()) { markRow(); sync(); } }, 80); });
  // the Log is drawn again after almost every tap: keep the outlined set and the highlight where they belong
  ['renderExercises', 'updateRestUI', 'switchPartner', 'changeActiveDay'].forEach(function (name) {
    var f = window[name]; if (typeof f !== 'function') return;
    window[name] = function () { var r = f.apply(this, arguments); try { if (S.on) { markRow(); place(); check(); } } catch (e) {} return r; };
  });
  // while it is on, a light check keeps the hints and the highlight in step with windows that open and close by themselves (a finished rest, a toast)
  setInterval(function () {
    if (!S.on || document.hidden) return;
    if (relayer()) return;
    var L = topLayer(), m = modeNow();
    if (m === 'nav' && (!S.cur || !document.body.contains(S.cur) || !reachable(S.cur))) { S.cur = null; setCur(choose(L), true); }
    else if (m === 'log') markRow();
    place(); check();
  }, 350);
  window.addEventListener('scroll', function () { if (S.on) place(); }, true);
  window.addEventListener('resize', function () { if (S.on) { place(); check(); } });

  // ------------------------------------------------------------------ the Android app says which controllers are plugged in (before anything is pressed) and passes their buttons on
  function nat() { return SIC.native && SIC.native.available() ? SIC.native : null; }
  function wantsNative() { return SIC.cfg.get('ctlSource') !== 'web'; }
  function scanNative() {
    var n = nat(), r, seen = {};
    if (!n) return;
    n.call('padmode', wantsNative() ? '1' : '0');
    if (!wantsNative()) { SIC.input.native.ids().forEach(function (id) { SIC.input.native.device(id, '', false); }); return; }
    r = n.call('padscan', '') || '';
    r.split('\n').forEach(function (line) {
      var p = line.split('\t'), id = parseInt(p[0], 10);
      if (isFinite(id) && p.length >= 2) { seen[id] = 1; SIC.input.native.device(id, p[1], true); }
    });
    SIC.input.native.ids().forEach(function (id) { if (!seen[id]) SIC.input.native.device(id, '', false); });
  }
  SIC.on('cfg:ctlSource', scanNative);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) scanNative(); });
  SIC.ready(function () { build(); scanNative(); connect(); });

  SIC.ctl = {
    connected: function () { return S.on; },
    mode: function () { return S.on ? modeNow() : ''; },
    setMode: setMode,
    press: function (a, rep) { return press(a, rep); },
    hints: hints,
    say: say,
    back: closeTop,
    layer: function () { var L = topLayer(); return L ? L.id : ''; },
    cur: function () { return S.cur; },
    state: function () { var L = topLayer(); return { on: S.on, mode: S.on ? modeNow() : '', layer: L ? L.id : '', cur: describe(S.cur), curId: S.cur ? S.cur.id || '' : '', tab: SIC.tab() }; },
    targets: function () { return targets(topLayer()); },
    refresh: function () { S.cur = null; setCur(choose(topLayer()), true); sync(); },
    _S: S
  };
})();
