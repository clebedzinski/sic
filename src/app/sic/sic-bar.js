/* ============================================================================================
   SIC top bar pull tab (v0.15.1): the header, the tab row and the workout title bar ("Bigger Leaner Stronger ... Push ... End") are one block.
   A little pull tab hangs under it. Tap it, or pull it up / down, to tuck the whole block away and give the screen back to your workout; again to bring it back.
   You can also swipe up on the bar itself. The choice is remembered. Settings > Look & feel > Top bar can switch the tab off.
   SIC.bar: show() hide() toggle() isHidden()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  SIC.cfg.def('barTab', true); SIC.cfg.def('barHidden', false);
  var dock = null, wrap = null, tab = null, hidden = false, timer = 0;

  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function paint() {
    if (!tab) return;
    var on = SIC.cfg.get('barTab') !== false;
    wrap.style.display = on ? '' : 'none';
    tab.setAttribute('aria-expanded', hidden ? 'false' : 'true');
    tab.setAttribute('aria-label', hidden ? 'Show the top bar' : 'Hide the top bar');
    tab.title = hidden ? 'Show the top bar' : 'Hide the top bar';
    tab.classList.toggle('is-hidden', hidden);
  }
  function apply(h, instant) {
    if (!dock) return;
    var on = SIC.cfg.get('barTab') !== false;
    if (!on) h = false;                                               // no tab, no way to bring it back: never leave it hidden
    hidden = !!h; clearTimeout(timer);
    if (instant || reduced()) { dock.style.transition = 'none'; dock.style.maxHeight = hidden ? '0px' : ''; dock.classList.toggle('sic-dock-off', hidden); dock.removeAttribute('aria-hidden'); if (hidden) dock.setAttribute('aria-hidden', 'true'); void dock.offsetHeight; dock.style.transition = ''; }
    else if (hidden) {
      dock.style.maxHeight = dock.offsetHeight + 'px'; void dock.offsetHeight; dock.classList.add('sic-dock-off'); dock.style.maxHeight = '0px'; dock.setAttribute('aria-hidden', 'true');
    } else {
      dock.removeAttribute('aria-hidden'); dock.classList.remove('sic-dock-off'); dock.style.maxHeight = dock.scrollHeight + 'px';
      timer = setTimeout(function () { if (!hidden) dock.style.maxHeight = ''; }, 340);                // afterwards it can size itself again (a long title wrapping, for instance)
    }
    paint();
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    SIC.emit('bar', hidden);
  }
  function set(h, instant) { SIC.cfg.set('barHidden', !!h); apply(h, instant); }
  function build() {
    dock = document.querySelector('.sic-dock'); if (!dock || wrap) return;
    wrap = document.createElement('div'); wrap.className = 'sic-pull-wrap';
    tab = document.createElement('button'); tab.type = 'button'; tab.className = 'sic-pull themed-card'; tab.id = 'sicPullTab';
    tab.innerHTML = '<i class="fa-solid fa-chevron-up"></i>';
    wrap.appendChild(tab); dock.parentNode.insertBefore(wrap, dock.nextSibling);
    // tap = toggle; a pull up hides, a pull down shows
    var d = null;
    tab.addEventListener('pointerdown', function (e) { d = { y: e.clientY, moved: false, id: e.pointerId }; try { tab.setPointerCapture(e.pointerId); } catch (x) {} });
    tab.addEventListener('pointermove', function (e) { if (d && Math.abs(e.clientY - d.y) > 10) d.moved = true; });
    var pulled = false;
    tab.addEventListener('pointerup', function (e) {
      if (!d) return; var dy = e.clientY - d.y, was = d; d = null;
      if (was.moved && Math.abs(dy) > 18) { pulled = true; set(dy < 0); setTimeout(function () { pulled = false; }, 400); }       // a real pull; the click that follows is ignored
    });
    tab.addEventListener('pointercancel', function () { d = null; });
    tab.addEventListener('click', function () { if (pulled) { pulled = false; return; } set(!hidden); });      // a tap, a keypress, or Sics pressing it for you
    // a swipe up on the bar itself tucks it away too
    var sy = null, sx = null;
    dock.addEventListener('touchstart', function (e) { var t = e.touches[0]; sy = t.clientY; sx = t.clientX; }, { passive: true });
    dock.addEventListener('touchend', function (e) {
      if (sy == null) return; var t = e.changedTouches[0], dy = t.clientY - sy, dx = t.clientX - sx; sy = null;
      if (dy < -48 && Math.abs(dx) < Math.abs(dy) * 0.6 && SIC.cfg.get('barTab') !== false) set(true);
    }, { passive: true });
    apply(!!SIC.cfg.get('barHidden'), true);
  }
  SIC.bar = { show: function (instant) { if (hidden) set(false, instant === true); }, hide: function () { if (!hidden && SIC.cfg.get('barTab') !== false) set(true); }, toggle: function () { set(!hidden); }, isHidden: function () { return hidden; } };
  SIC.settings.group({ id: 'topbar', page: 'look', title: 'Top bar', icon: 'fa-window-maximize', rows: [
    { type: 'toggle', key: 'barTab', def: true, label: 'Pull-up tab for the top bar', help: 'A small tab under the tabs. Tap it or pull it up to tuck the header and the tabs away, then again to bring them back.', onChange: function () { apply(SIC.cfg.get('barHidden')); } },
    { type: 'toggle', key: 'barHidden', def: false, label: 'Start with the top bar tucked away', help: 'It stays tucked away until you pull the tab down.', onChange: function (v) { apply(!!v); } }
  ] });
  SIC.on('cfg:barHidden', function (v) { if (!!v !== hidden) apply(!!v); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
