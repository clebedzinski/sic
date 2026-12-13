/* ============================================================================================
   SIC number pad (v0.5.1, v0.5.2: the phone keyboard never appears while the pad is on)
   Tap a LBS or REPS box in a set row and a big, theme-coloured keypad slides up instead of the phone keyboard.
     - LBS first: once it has a number the REPS button lights up; once REPS has a number the check button lights up
       (tap it to log the set, same as the check in the row). Either box can be edited in any order.
     - the numbers go through the app's own updateSet(), so saving, Duo (each lifter's own boxes) and everything that
       listens to a set change work exactly as before
     - any other number box in the app (tempo seconds, calculator, number settings, the history editor) gets the same
       pad in a simpler form: the value and one big OK button
     - Settings > Keyboard & number pad > Number pad: switch it off to get the phone keyboard back, key size, key vibration

   Keeping the phone keyboard away (a Samsung/Gboard keyboard ignored inputmode="none" on type=number boxes):
     - the set boxes are readonly while the pad is on, and a box that is tapped never takes focus at all
       (mousedown is cancelled; the pad opens on the tap) - a box that cannot be edited and is not focused cannot raise the keyboard
     - another number box gets the same treatment the moment it is touched; a text box that still had focus is blurred
     - a real keyboard still works: digits, the decimal point, Backspace, Enter and Escape are sent to the pad
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$;
  SIC.cfg.def('padOn', true);
  SIC.cfg.def('padSize', 'large');
  SIC.cfg.def('padHaptic', true);

  var ID = /^([wr])_(\d+)_(\d+)$/;
  var root = null, T = null, repT = null, repI = null, locked = null, docked = null, plOn = false;
  // T = { ei, si, f: 'w' | 'r', pk, buf, fresh }   or, for any other number box,   { gen: true, el, f: 'g', buf, fresh, orig, dot }

  function isOn() { return SIC.cfg.get('padOn') !== false; }
  function isOpen() { return !!(root && !root.classList.contains('hidden')); }
  function who() { return activePartnerKey(); }
  function isSetBox(t) { return !!(t && t.nodeType === 1 && t.id && ID.test(t.id)); }
  function isNumBox(t) {                                   // any other number box (not the pad's own)
    return !!(t && t.nodeType === 1 && t.tagName === 'INPUT' && !t.disabled && !isSetBox(t) && !(root && root.contains(t)) && t.getAttribute('data-nopad') == null &&
      (t.type === 'number' || /^(numeric|decimal)$/.test(t.getAttribute('inputmode') || (locked && locked.el === t ? locked.im || '' : ''))) && (!t.readOnly || (locked && locked.el === t)));
  }
  function fieldEl(t) { return t.gen ? t.el : $(t.f + '_' + t.ei + '_' + t.si); }
  function setOf(t) {
    if (t.gen) return t.el && document.body.contains(t.el) ? t.el : null;
    var d = appState.currentSession[sessionKeyFor(t.ei)]; return d && d.sets[t.si] ? d.sets[t.si] : null;
  }
  function stored(t, f) {
    var s = setOf(t), v; if (!s) return '';
    v = f === 'w' ? getSetWeight(s, t.pk) : getSetReps(s, t.pk);
    return v == null ? '' : String(v);
  }
  function clean(v) { return String(v).replace(/\.$/, ''); }
  function numOk(f, v) { v = clean(v); return v !== '' && isFinite(Number(v)) && (f === 'w' ? Number(v) >= 0 : Number(v) > 0); }
  function buzz() { try { if (SIC.cfg.get('padHaptic') !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  function typing(a) {                                      // is a real text box (not one of ours) holding the focus?
    if (!a || a === document.body) return false;
    if (isSetBox(a) || (T && T.gen && a === T.el)) return false;
    return /^(input|textarea|select)$/i.test(a.tagName) || !!a.isContentEditable;
  }
  function letGo() {                                        // a text box that still has the focus (and the phone keyboard) lets go
    var a = document.activeElement;
    if (a && a !== document.body && (typing(a) || isSetBox(a) || (locked && a === locked.el)) && !(root && root.contains(a))) { try { a.blur(); } catch (e) {} }
  }

  // ------------------------------------------------------------------ set boxes: readonly (no keyboard) while the pad is on
  function applyMode() {
    var list = document.querySelectorAll('input[id^="w_"], input[id^="r_"]'), on = isOn(), i, m, el;
    for (i = 0; i < list.length; i++) {
      el = list[i]; m = ID.exec(el.id);
      if (!m) continue;
      el.readOnly = on;
      el.setAttribute('inputmode', on ? 'none' : (m[1] === 'w' ? 'decimal' : 'numeric'));
    }
    if (document.body) document.body.classList.toggle('sic-padmode', on);
  }
  // ------------------------------------------------------------------ other number boxes: locked the moment they are used
  function lockGen(el) {
    unlockGen();
    locked = { el: el, ro: el.readOnly, im: el.getAttribute('inputmode') };
    el.readOnly = true; el.setAttribute('inputmode', 'none');
  }
  function unlockGen() {
    if (!locked) return;
    var el = locked.el;
    el.readOnly = locked.ro;
    if (locked.im == null) el.removeAttribute('inputmode'); else el.setAttribute('inputmode', locked.im);
    locked = null;
  }
  function dock(el) {                                       // a number box inside a pop-up window: give the window room so the box can scroll above the pad
    undock();
    var n = el.parentElement, cs, s = root && root.firstChild, sd, kids, free, need = 0, i, kc;
    while (n && n !== document.body && n !== document.documentElement) { cs = getComputedStyle(n); if (cs.position === 'fixed') break; n = n.parentElement; }
    if (!n || n === document.body || !s) return;
    docked = { el: n, pb: n.style.paddingBottom, pr: n.style.paddingRight, ai: n.style.alignItems };
    sd = side();
    if (sd) { n.style.paddingRight = s.offsetWidth + 'px'; return; }
    n.style.paddingBottom = (s.offsetHeight + 16) + 'px';
    cs = getComputedStyle(n);
    if (/flex/.test(cs.display) && !/^column/.test(cs.flexDirection)) {                         // a window in a row is stretched to the free height, so tall content spills out of it instead of
      kids = n.children; free = n.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);      // scrolling (the Routine Builder's Minutes box ended up under the pad): let it keep its own height
      for (i = 0; i < kids.length; i++) { kc = getComputedStyle(kids[i]); need = Math.max(need, kids[i].scrollHeight + (parseFloat(kc.marginTop) || 0) + (parseFloat(kc.marginBottom) || 0)); }
      if (need > free + 1) n.style.alignItems = 'flex-start';
    }
  }
  function undock() {
    if (!docked) return;
    docked.el.style.paddingBottom = docked.pb; docked.el.style.paddingRight = docked.pr; docked.el.style.alignItems = docked.ai; docked = null;
  }
  function labelOf(el) {
    var p = el.parentElement, l = p && p.querySelector ? p.querySelector('label') : null, k = el.getAttribute('data-k') || '', row, t;
    t = (l && l.textContent) || el.getAttribute('aria-label') || el.getAttribute('title') || '';
    if (!t && /\.weight$/.test(k)) t = 'Weight (lbs)';
    else if (!t && /\.reps$/.test(k)) t = 'Reps';
    if (!t && el.closest) { row = el.closest('.sic-row'); l = row && row.querySelector('.font-bold'); t = l ? l.textContent : ''; }
    t = String(t || el.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim();
    return t || 'Number';
  }

  // ------------------------------------------------------------------ build
  function build() {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'], i, g = '';
    for (i = 0; i < keys.length; i++) {
      g += '<button type="button" class="sic-pk sic-pk-n' + (keys[i] === 'back' ? ' sic-pk-b' : '') + '" data-k="' + keys[i] + '" style="grid-area:' + (Math.floor(i / 3) + 2) + '/' + (i % 3 + 1) + '"' +
        ' aria-label="' + (keys[i] === 'back' ? 'Backspace' : keys[i] === '.' ? 'Decimal point' : keys[i]) + '">' +
        (keys[i] === 'back' ? '<i class="fa-solid fa-delete-left"></i>' : keys[i]) + '</button>';
    }
    root = document.createElement('div');
    root.id = 'sicPad'; root.className = 'sic-pad hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Number pad');
    root.innerHTML =
      '<div class="sic-pad-sheet">' +
        '<div class="sic-pad-lab"><span data-lab></span><button type="button" class="sic-pad-pl" data-k="plates" aria-label="Show the plates for this weight" aria-pressed="false"><i class="fa-solid fa-weight-hanging"></i></button><button type="button" class="sic-pad-x" data-k="close" aria-label="Hide the number pad"><i class="fa-solid fa-chevron-down"></i></button></div>' +
        '<div class="sic-pad-plates hidden" data-plates></div>' +
        '<div class="sic-pad-grid">' +
          '<div class="sic-pad-read"><small data-cap>LBS</small><b data-val>&ndash;</b></div>' + g +
          '<button type="button" class="sic-pk sic-pk-act sic-pk-lbs" data-k="w"><span>LBS</span><small data-wv>&ndash;</small></button>' +
          '<button type="button" class="sic-pk sic-pk-act sic-pk-reps" data-k="r"><span>REPS</span><small data-rv>&ndash;</small></button>' +
          '<button type="button" class="sic-pk sic-pk-go" data-k="go" aria-label="Log this set"><i class="fa-solid fa-check"></i></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);
    root.addEventListener('pointerdown', down);
    root.addEventListener('mousedown', function (e) { e.preventDefault(); });
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('pointerleave', up);
    root.addEventListener('click', function (e) { if (e.detail === 0) act(e.target.closest('[data-k]')); });   // keyboard-driven activation
    root.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    root.addEventListener('animationend', function () { root.classList.remove('in'); });
    if (SIC.back) SIC.back.add('sicPad', function () { hide(false); });
  }

  // ------------------------------------------------------------------ keys
  function down(e) {
    var b = e.target.closest ? e.target.closest('[data-k]') : null;
    if (!b || !root.contains(b)) return;
    e.preventDefault();                                   // no text selection, no ghost click
    buzz(); act(b);
    if (b.getAttribute('data-k') === 'back') {            // hold to keep deleting
      clearTimeout(repT); clearInterval(repI);
      repT = setTimeout(function () { repI = setInterval(function () { press('back'); }, 70); }, 420);
    }
  }
  function up() { clearTimeout(repT); clearInterval(repI); repT = repI = null; }
  function act(b) {
    if (!b) return;
    var k = b.getAttribute('data-k');
    if (k === 'close') hide(false);
    else if (k === 'plates') { plOn = !plOn; refresh(); }
    else if (k === 'w' || k === 'r') go(k);
    else if (k === 'go') log();
    else press(k);
  }

  function press(k) {
    if (!T || !isOpen()) return;
    if (!T.gen && T.pk !== who()) { hide(true); return; }
    var b = T.fresh ? '' : T.buf, f = T.f, dot, dotOk = T.gen ? T.dot : f === 'w', max = T.gen ? 8 : (f === 'w' ? 7 : 3);
    if (k === 'back') b = T.fresh ? '' : b.slice(0, -1);
    else if (k === '.') {
      if (!dotOk || b.indexOf('.') >= 0) return;
      b = b === '' ? '0.' : b + '.';
    } else {
      dot = b.indexOf('.');
      if (b === '0') b = '';                              // no "05"
      if (dot >= 0 && b.length - dot > 2) return;         // two decimals at most
      b += k;
      if (b.length > max) return;                         // 1234.5 / 999
    }
    T.fresh = false; T.buf = b; write(); refresh();
  }
  function fire(el, type) { try { el.dispatchEvent(new Event(type, { bubbles: true })); } catch (e) {} }
  function write() {                                      // the box and the app's own data
    var v = clean(T.buf), el = fieldEl(T);
    if (el && el.value !== v) el.value = v;
    if (T.gen) { if (el) fire(el, 'input'); return; }
    updateSet(T.ei, T.si, T.f === 'w' ? 'weight' : 'reps', v, true);
  }
  function commit() {                                     // save what is in the box we are leaving
    if (!T) return;
    var v = clean(T.buf), el, n, mn, mx;
    if (T.gen) {
      el = T.el; if (!el || !document.body.contains(el)) return;
      n = Number(v);
      if (v !== '' && isFinite(n)) {                      // keep to the box's own min / max
        mn = parseFloat(el.min); mx = parseFloat(el.max);
        if (isFinite(mx) && n > mx) v = String(mx);
        if (isFinite(mn) && n < mn) v = String(mn);
      }
      if (el.value !== v) el.value = v;
      if (v !== T.orig) { fire(el, 'input'); fire(el, 'change'); T.orig = v; }
      return;
    }
    if (T.pk !== who() || !setOf(T)) return;
    if (stored(T, T.f) !== v || !T.fresh) updateSet(T.ei, T.si, T.f === 'w' ? 'weight' : 'reps', v, false);
  }
  function go(f) {                                        // LBS / REPS buttons
    if (!T || T.gen || f === T.f) return;
    open(T.ei, T.si, f);                                  // (commits the box we leave; no focus involved)
  }
  function log() {
    if (!T) return;
    if (T.gen) { hide(false); return; }
    var t = T, s = setOf(t), p = who(), s2;
    if (t.pk !== p) { hide(true); return; }
    commit();
    if (s && isSetDone(s, p)) { hide(false); return; }    // already logged: the button just closes the pad
    toggleSetDone(t.ei, t.si);
    s2 = appState.currentSession[sessionKeyFor(t.ei)];
    s2 = s2 && s2.sets[t.si];
    if (s2 && isSetDone(s2, t.pk)) hide(true);            // logged (the app has already re-drawn and, in Duo, handed over)
    else refresh();                                       // the app flagged what is missing and moved to that box: the pad follows it
  }
  function enter() {                                      // Enter on a real keyboard
    if (!T) return;
    if (T.gen) { hide(false); return; }
    if (T.f === 'w') go('r'); else log();
  }

  // ------------------------------------------------------------------ show / hide / follow
  function shell() { if (!root) build(); return root; }
  function open(ei, si, f) {
    shell();
    if (T && isOpen() && !(!T.gen && T.ei === ei && T.si === si && T.f === f)) commit();
    if (T && T.gen) { unlockGen(); undock(); }
    T = { ei: ei, si: si, f: f, pk: who(), buf: '', fresh: true };
    if (!setOf(T)) { T = null; if (isOpen()) hide(true); return; }
    T.buf = stored(T, f);
    var was = isOpen();
    letGo();
    root.classList.remove('gen', 'hidden'); root.style.zIndex = ''; if (!was) root.classList.add('in');
    document.body.classList.add('sic-pad-on');
    document.documentElement.setAttribute('data-padsize', SIC.cfg.get('padSize') === 'xl' ? 'xl' : 'large');
    sideSync(); refresh(); size(); reveal();
  }
  function openGen(el) {                                  // any other number box
    shell();
    if (T && isOpen() && !(T.gen && T.el === el)) commit();
    if (T && T.gen && T.el === el) return;
    undock(); lockGen(el);
    var dotOk = !(/^numeric$/.test(locked.im || '') || /^\d+$/.test(el.getAttribute('step') || ''));
    T = { gen: true, el: el, f: 'g', pk: who(), buf: String(el.value == null ? '' : el.value), fresh: true, orig: String(el.value == null ? '' : el.value), dot: dotOk };
    var was = isOpen();
    letGo();
    root.classList.remove('hidden'); root.classList.add('gen'); root.style.zIndex = ''; if (!was) root.classList.add('in');
    document.body.classList.remove('sic-pad-on');
    document.documentElement.setAttribute('data-padsize', SIC.cfg.get('padSize') === 'xl' ? 'xl' : 'large');
    sideSync(); refresh(); size(); dock(el); reveal();
  }
  function mark() {                                       // the box being filled in stays outlined (it never has the focus)
    var old = document.querySelectorAll('.sic-pad-cur'), i, el = T && fieldEl(T);
    for (i = 0; i < old.length; i++) if (old[i] !== el) old[i].classList.remove('sic-pad-cur');
    if (el) el.classList.add('sic-pad-cur');
  }
  function hide(skipSave) {
    if (!root) return;
    if (!skipSave) commit();
    T = null; up(); mark();
    root.classList.add('hidden'); root.classList.remove('in', 'gen');
    document.body.classList.remove('sic-pad-on');
    undock();
    var was = locked && locked.el;
    unlockGen();
    var a = document.activeElement; if (a && (isSetBox(a) || (was && a === was))) { try { a.blur(); } catch (e) {} }
  }
  function size() { var s = root && root.firstChild; if (s) document.documentElement.style.setProperty('--sic-pad-h', s.offsetHeight + 'px'); }
  function side() {                                       // a phone really held sideways (not just a window squeezed by the keyboard): the pad docks to the right
    var o = null, land;
    try { o = window.screen && screen.orientation && screen.orientation.type; } catch (e) {}
    land = o ? /landscape/i.test(o) : ((window.screen && screen.width || 0) > (window.screen && screen.height || 0));
    return land && (window.innerHeight || 0) <= 520;
  }
  function sideSync() { document.documentElement.classList.toggle('sic-pad-side', side()); }
  function scrollers(el) {                                // every scrolling box around the element, innermost first (a window can scroll inside another window)
    var list = [], n = el.parentElement, cs;
    while (n && n !== document.body && n !== document.documentElement) {
      cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) list.push(n);
      n = n.parentElement;
    }
    return list;
  }
  function nudge(box, by) { try { box.scrollBy({ top: by, behavior: 'smooth' }); } catch (e) { box.scrollTop += by; } }
  function reveal() {                                     // keep the box you are typing in above the pad: scroll it to the middle of the free space
    var el = T && fieldEl(T); if (!el || !root.firstChild) return;
    var row = T.gen ? (el.parentElement || el) : (el.closest ? (el.closest('tr') || el) : el), r = row.getBoundingClientRect(), list = scrollers(el), i, c, d, can, step,
        top = list.length ? 0 : 70, bottom = (window.innerHeight || 700) - (side() ? 0 : root.firstChild.offsetHeight) - 6;
    for (i = 0; i < list.length; i++) { c = list[i].getBoundingClientRect(); top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); }
    if (r.top >= top && r.bottom <= bottom) return;
    if (T.gen && !list.length) return;                    // a small window that does not scroll: it was already lifted above the pad by dock()
    d = (r.top + r.bottom) / 2 - (top + bottom) / 2;     // how far the row has to move
    if (!list.length) { try { window.scrollBy({ top: d, behavior: 'smooth' }); } catch (e) { window.scrollBy(0, d); } return; }
    for (i = 0; i < list.length && Math.abs(d) > 1; i++) {   // the innermost box goes as far as it can, the next one takes the rest
      can = d > 0 ? list[i].scrollHeight - list[i].clientHeight - list[i].scrollTop : -list[i].scrollTop;
      step = d > 0 ? Math.min(d, can) : Math.max(d, can);
      if (Math.abs(step) < 1) continue;
      nudge(list[i], step); d -= step;
    }
  }

  function refresh() {
    if (!root || !T) return;
    var bg = root.querySelector('[data-k="go"]'), bw, br;
    if (T.gen) {
      if (!setOf(T)) { hide(true); return; }
      root.querySelector('[data-lab]').textContent = labelOf(T.el);
      root.querySelector('[data-cap]').textContent = 'VALUE';
      root.querySelector('[data-val]').textContent = T.buf === '' ? '–' : T.buf;
      bg.classList.remove('lit', 'done'); bg.classList.add('ok');
      bg.setAttribute('aria-label', 'Done'); bg.innerHTML = '<i class="fa-solid fa-check"></i>';
      root.style.setProperty('--pc', 'var(--brand-accent)');
      root.querySelector('[data-k="."]').disabled = !T.dot;
      plates(undefined); mark(); size(); return;
    }
    var s = setOf(T);
    if (!s) { hide(true); return; }
    var w = T.f === 'w' ? T.buf : stored(T, 'w'), r = T.f === 'r' ? T.buf : stored(T, 'r');
    var wOk = numOk('w', w), rOk = numOk('r', r), done = isSetDone(s, T.pk), name = SIC.flow && SIC.flow.exName ? SIC.flow.exName(T.ei) : '';
    var lab = (name ? name + ' · ' : '') + 'Set ' + (T.si + 1) + (appState.duoMode ? ' · ' + partnerName(T.pk) : '');
    root.querySelector('[data-lab]').textContent = lab;
    var card = !!(SIC.cardio && SIC.cardio.isAt && SIC.cardio.isAt(T.ei));                                  // a cardio exercise: MILES (optional) and MIN
    root.querySelector('[data-cap]').textContent = T.f === 'w' ? (card ? 'MILES' : 'LBS') : (card ? 'MIN' : 'REPS');
    root.querySelector('.sic-pk-lbs span').textContent = card ? 'MILES' : 'LBS'; root.querySelector('.sic-pk-reps span').textContent = card ? 'MIN' : 'REPS';
    if (card) wOk = true;
    var gh = T.buf === '' && fieldEl(T) ? fieldEl(T).getAttribute('data-ghost') : null;             // 0.17.0: last time's number, faint, until you type
    if (gh) root.querySelector('[data-val]').innerHTML = '<i class="sic-pad-ghost" title="Last time">' + SIC.h(gh) + '</i>'; else root.querySelector('[data-val]').textContent = T.buf === '' ? '–' : T.buf;
    root.querySelector('[data-wv]').textContent = w === '' ? '–' : clean(w);
    root.querySelector('[data-rv]').textContent = r === '' ? '–' : clean(r);
    bw = root.querySelector('[data-k="w"]'); br = root.querySelector('[data-k="r"]');
    bw.classList.toggle('on', T.f === 'w'); br.classList.toggle('on', T.f === 'r');
    bw.classList.toggle('glow', T.f === 'r' && rOk && !wOk);                      // entered the other box first: LBS is next
    br.classList.toggle('glow', T.f === 'w' && wOk && !rOk && !done);             // LBS in -> REPS lights up
    bg.classList.remove('ok');
    bg.classList.toggle('lit', wOk && rOk && !done);                              // both in -> the check lights up
    bg.classList.toggle('done', done);
    bg.setAttribute('aria-label', done ? 'Close the number pad' : 'Log this set');
    bg.innerHTML = done ? '<i class="fa-solid fa-chevron-down"></i>' : '<i class="fa-solid fa-check"></i>';
    root.style.setProperty('--pc', typeof partnerColor === 'function' ? partnerColor(T.pk) : 'var(--brand-accent)');
    mark();
    root.querySelector('[data-k="."]').disabled = T.f !== 'w';
    plates(card ? '' : w);
    size();
  }
  function plates(w) {                                    // 0.17.0: the loaded bar for the weight in the LBS box (Settings > Workout > Plates)
    var box = root.querySelector('[data-plates]'), btn = root.querySelector('[data-k="plates"]'), show = plOn && !!SIC.plates && !T.gen && w !== '' && w !== undefined;
    btn.classList.toggle('hidden', !SIC.plates || !!T.gen || w === undefined); btn.classList.toggle('on', plOn); btn.setAttribute('aria-pressed', plOn ? 'true' : 'false');
    box.classList.toggle('hidden', !(plOn && SIC.plates && !T.gen && w !== undefined));
    if (!plOn || !SIC.plates || T.gen || w === undefined) return;
    var v = parseFloat(clean(w));
    box.innerHTML = show && v > 0 ? SIC.plates.svg(v) + '<small>' + SIC.h(SIC.plates.words(SIC.plates.solve(v))) + '</small>' : '<small>Type a weight to see the plates.</small>';
  }

  // ------------------------------------------------------------------ wiring into the page
  document.addEventListener('mousedown', function (e) {    // a number box that is tapped never takes the focus, so the phone keyboard has nothing to attach to
    if (isOn() && (isSetBox(e.target) || isNumBox(e.target))) e.preventDefault();
  }, true);
  document.addEventListener('focusin', function (e) {      // (Tab, or the app moving to a box)
    var t = e.target, m = isSetBox(t) ? ID.exec(t.id) : null;
    if (!isOn()) return;
    if (m) open(+m[2], +m[3], m[1]);
    else if (isNumBox(t)) openGen(t);
    else if (isOpen() && t && t.matches && t.matches('input, textarea, select') && !root.contains(t) && !(locked && t === locked.el)) hide(false);   // focus went to some other field
  });
  var downOut = false;                                                                 // did the tap that is in progress start outside the pad and the boxes?
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    downOut = !!(isOpen() && t && t.nodeType === 1 && !root.contains(t) && !isSetBox(t) && !isNumBox(t));
  }, true);
  document.addEventListener('click', function (e) {                                    // (a finished tap, not the start of a scroll)
    var t = e.target, m = isSetBox(t) ? ID.exec(t.id) : null, out = downOut;
    downOut = false;
    if (!isOn()) return;
    if (m) {
      if (!isOpen() || !T || T.gen || T.ei !== +m[2] || T.si !== +m[3] || T.f !== m[1]) open(+m[2], +m[3], m[1]);
      return;
    }
    if (isNumBox(t)) { if (!isOpen() || !T || !T.gen || T.el !== t) openGen(t); return; }
    if (out && isOpen() && t && t.nodeType === 1 && !root.contains(t)) hide(false);    // a tap anywhere else puts the pad away
  }, true);
  document.addEventListener('keydown', function (e) {                                  // a real keyboard drives the pad
    if (!isOpen() || e.ctrlKey || e.altKey || e.metaKey) return;
    var k = e.key;
    if (k === 'Escape') { hide(false); return; }
    if (typing(document.activeElement)) return;
    if (/^[0-9]$/.test(k)) press(k);
    else if (k === '.' || k === ',') press('.');
    else if (k === 'Backspace') press('back');
    else if (k === 'Delete') { if (T) { T.fresh = false; T.buf = ''; write(); refresh(); } }
    else if (k === 'Enter') enter();
    else return;
    e.preventDefault();
  }, true);
  window.addEventListener('resize', function () { if (isOpen()) { sideSync(); size(); } });
  var _re = window.renderExercises;
  window.renderExercises = function () {
    var r = _re.apply(this, arguments);
    try { applyMode(); if (isOpen() && T && !T.gen) refresh(); } catch (e) { SIC.err(e, 'pad render'); }
    return r;
  };
  SIC.on('cfg:padOn', function () { applyMode(); if (!isOn()) hide(false); });
  SIC.on('cfg:padSize', function () { document.documentElement.setAttribute('data-padsize', SIC.cfg.get('padSize') === 'xl' ? 'xl' : 'large'); size(); });
  SIC.on('modal:close', function (id) {                   // a window closing takes its number pad with it (what was typed so far is kept)
    try { var m = document.getElementById(id); if (isOpen() && T && T.gen && T.el && m && m.contains(T.el)) hide(false); } catch (e) { SIC.err(e, 'pad close'); }
  });
  SIC.ready(function () { build(); applyMode(); });

  SIC.pad = {
    open: function (ei, si, f) { open(ei, si, f || 'w'); }, openFor: function (el) { if (isNumBox(el)) openGen(el); }, close: function () { hide(false); }, isOpen: isOpen, press: press, go: go, log: log,
    state: function () { return T ? (T.gen ? { gen: true, id: T.el.id, f: 'g', buf: T.buf, fresh: T.fresh } : { ei: T.ei, si: T.si, f: T.f, buf: T.buf, fresh: T.fresh }) : null; }
  };

  SIC.settings.group({ id: 'numpad', page: 'workout', title: 'Number pad', icon: 'fa-hashtag', rows: [
    { key: 'padOn', type: 'toggle', label: 'Big number pad', def: true, help: 'Tap a LBS or REPS box and a large keypad opens in your theme colours (the phone keyboard stays away). REPS lights up once you have entered LBS, then the check mark once you have entered reps. Other number boxes (tempo, calculator, number settings) get the pad too. Switch off to use the phone keyboard.' },
    { key: 'padSize', type: 'select', label: 'Key size', def: 'large', options: [['large', 'Large'], ['xl', 'Extra large']], help: 'Extra large makes every key taller (gloves, chalky hands).' },
    { key: 'padHaptic', type: 'toggle', label: 'Vibrate on each key', def: true, help: 'A very short tick under your finger.' }
  ] });
})();
