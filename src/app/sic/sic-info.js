/* ============================================================================================
   SIC exercise info window (v0.8.0)
   A little (i) button sits beside an exercise name wherever the app shows one (SIC.info.btn(name) returns it); tapping it opens a window with three tabs:
     How to     - the written guide at three depths (Walkthrough / Quick cues / Technique; it opens at the one that suits your experience level and you can switch while it is open)
     Avoid      - the common mistakes, the signs to stop, the body areas the lift loads, and gentler or harder swaps
     Animation  - a slow anatomical animation with the muscles highlighted (web/sic-anim.js)
   The guide text comes from web/sic-guide.js (SICGUIDE), the name lookup from web/sic-catalog.js (SICCAT).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, h = SIC.h, ID = 'sicInfo';
  var st = { name: '', tab: 'how', level: '', trail: [] };

  function G() { return window.SICGUIDE; }
  function myLevel() { return SIC.profile ? SIC.profile.level() : 'intermediate'; }
  function curLevel() { return st.level || myLevel(); }

  function btn(name, cls) {
    var n = h(name);
    return '<button type="button" class="sic-info' + (cls ? ' ' + cls : '') + '" data-info="' + n + '" aria-label="How to do ' + n + '" title="How to do it"><i class="fa-solid fa-circle-info"></i></button>';
  }

  // ------------------------------------------------------------------ pieces
  function secHtml(s) {
    var o = '<section class="sic-isec" data-sec="' + h(s.id) + '"><h4>' + h(s.h) + '</h4>';
    if (s.p) o += '<p>' + h(s.p) + '</p>';
    if (s.ol) o += '<ol class="sic-iol">' + s.ol.map(function (t, i) { return '<li><b>' + (i + 1) + '</b><span>' + h(t) + '</span></li>'; }).join('') + '</ol>';
    if (s.ul) o += '<ul class="sic-iul">' + s.ul.map(function (t) { return '<li>' + h(t) + '</li>'; }).join('') + '</ul>';
    if (s.chips) o += '<div class="sic-icues">' + s.chips.map(function (t) { return '<span>' + h(t) + '</span>'; }).join('') + '</div>';
    return o + '</section>';
  }

  function levelBar(cur) {
    var mine = myLevel();
    return '<div class="sic-ilv" role="group" aria-label="How much detail">' + G().LEVELS.map(function (l) {
      return '<button type="button" data-lv="' + l + '" class="' + (l === cur ? 'on' : '') + '">' + h(G().depth(l).label) + (l === mine ? '<span>suggested</span>' : '') + '</button>';
    }).join('') + '</div><p class="sic-ilvhint">' + h(G().depth(cur).hint) + '</p>';
  }

  function howPane(name) {
    var lv = curLevel(), r = G().howto(name, lv), o = levelBar(lv);
    if (r.general || r.note) o += '<p class="sic-inote">' + h(r.general ? 'There is no step-by-step guide for this one yet, so here are the basics that apply to any lift.' : r.note) + '</p>';
    o += r.sections.filter(function (s) { return !(r.general && s.id === 'what'); }).map(secHtml).join('');
    return o;
  }

  function avoidPane(name) {
    var a = G().avoid(name), o = '';
    if (a.items.length) {
      o += '<section class="sic-isec"><h4>Common mistakes</h4>' + a.items.map(function (m) {
        return '<div class="sic-imist"><b>' + h(m.t) + '</b><p>' + h(m.why) + '</p><p class="fix"><i class="fa-solid fa-check"></i><span>' + h(m.fix) + '</span></p></div>';
      }).join('') + '</section>';
    }
    o += '<section class="sic-isec sic-istop"><h4>Stop and get it checked if you notice</h4><ul class="sic-iul">' + a.stops.map(function (t) { return '<li>' + h(t) + '</li>'; }).join('') + '</ul></section>';
    if (a.cautions.length) {
      o += '<section class="sic-isec"><h4>Body areas to watch</h4><ul class="sic-iul">' + a.cautions.map(function (c) { return '<li><b>' + h(c.area) + '.</b> ' + h(c.text) + '</li>'; }).join('') + '</ul></section>';
    }
    if (a.swaps.length) {
      o += '<section class="sic-isec"><h4>Swap it for</h4><div class="sic-iswaps">' + a.swaps.map(function (s) {
        return '<button type="button" data-open="' + h(s.name) + '"><span>' + h(s.kind) + '</span>' + h(s.name) + '</button>';
      }).join('') + '</div></section>';
    }
    if (a.general) o += '<p class="sic-inote">These are the general safety rules; this exercise has no written list of its own yet.</p>';
    o += '<p class="sic-inote">This is general training information, not medical advice. If you have an injury, a heart condition or high blood pressure, check with a doctor before heavy lifting.</p>';
    return o;
  }

  function musclePane(name) {
    var ms = G().muscles(name), o = '';
    if (!ms || ms.group === 'OTHER') return '<p class="sic-inote">No muscle information for this one yet.</p>';          // (a name the app does not know: it can only guess "other")
    var lv = curLevel();
    function chip(t, k) { return '<span class="' + k + '">' + h(G().plain(t, lv)) + '</span>'; }
    o += '<section class="sic-isec"><h4>Muscles worked</h4><div class="sic-imus">' + chip(ms.main, 'main') + ms.helps.map(function (x) { return chip(x, 'help'); }).join('') + ms.stabilises.map(function (x) { return chip(x, 'stab'); }).join('') + '</div>' +
      '<p class="sic-ikey"><span class="main"></span> main <span class="help"></span> helps <span class="stab"></span> steadies</p></section>';
    return o;
  }

  function animPane(name) {
    var o = '<div class="sic-ianim" data-anim></div>' + musclePane(name);
    return o;
  }

  function mountAnim(root) {
    var host = root.querySelector('[data-anim]');
    if (!host) return;
    if (window.SICANIM && window.SICANIM.mount) { try { window.SICANIM.mount(host, st.name); } catch (e) { SIC.err(e, 'animation'); host.innerHTML = '<p class="sic-inote">The animation could not be drawn.</p>'; } }
    else host.innerHTML = '<p class="sic-inote">The animation is not available yet.</p>';
  }

  function stopAnim() { if (window.SICANIM && window.SICANIM.unmount) { try { window.SICANIM.unmount(); } catch (e) { /* nothing running */ } } }

  // ------------------------------------------------------------------ the window
  function head(name) {
    var s = G().summary(name), chips = [], low = String(name).toLowerCase();
    if (s.kind) chips.push(s.kind);
    if (s.equipment) chips.push(s.equipment);
    if (s.main) chips.push(s.main);
    var o = '<div class="sic-ihead">' + chips.map(function (c) { return '<span>' + h(c) + '</span>'; }).join('') + '</div>';
    if (s.canonical && s.canonical.toLowerCase() !== low) o += '<p class="sic-iaka">Your name for it: ' + h(name) + '</p>';
    return o;
  }

  function tabs(cur) {
    return '<div class="sic-itabs" role="tablist">' + [['how', 'How to', 'fa-list-check'], ['avoid', 'Avoid', 'fa-triangle-exclamation'], ['anim', 'Animation', 'fa-person-running']].map(function (t) {
      return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === cur) + '" class="' + (t[0] === cur ? 'on' : '') + '"><i class="fa-solid ' + t[2] + '"></i>' + t[1] + '</button>';
    }).join('') + '</div>';
  }

  function paneHtml() {
    return st.tab === 'avoid' ? avoidPane(st.name) : st.tab === 'anim' ? animPane(st.name) : howPane(st.name);
  }

  function shell() {
    var m = SIC.modal(ID, st.name, '', { icon: 'fa-circle-info', z: 170 });
    if (!m.getAttribute('data-wired')) {
      m.setAttribute('data-wired', '1');
      m.classList.add('sic-info-modal');
      m.addEventListener('click', onClick);
    }
    return m;
  }

  function draw(keepScroll) {
    var m = shell(), b = SIC.body(ID), pane, top = 0;
    pane = b.querySelector('.sic-ipane');
    if (keepScroll && pane) top = pane.scrollTop;
    stopAnim();
    b.innerHTML = head(st.name) + tabs(st.tab) + '<div class="sic-ipane" data-pane>' + paneHtml() + '</div>';
    m.querySelector('[data-title]').textContent = G().summary(st.name).canonical || st.name;
    pane = b.querySelector('.sic-ipane');
    if (keepScroll && pane) pane.scrollTop = top;
    if (st.tab === 'anim') mountAnim(b);
  }

  function open(name, o) {
    o = o || {};
    name = String(name == null ? '' : name).trim();
    if (!name) return false;
    st.name = name; st.tab = o.tab || 'how'; st.level = o.level || '';          // (a level picked inside one window does not stick: the next window opens at your own level)
    try { draw(false); } catch (e) { SIC.err(e, 'exercise info'); return false; }
    SIC.openModal(ID);
    var pane = SIC.body(ID).querySelector('.sic-ipane'); if (pane) pane.scrollTop = 0;
    return true;
  }

  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-tab],[data-lv],[data-open]') : null;
    if (!t) return;
    if (t.hasAttribute('data-tab')) { st.tab = t.getAttribute('data-tab'); draw(false); }
    else if (t.hasAttribute('data-lv')) { st.level = t.getAttribute('data-lv'); draw(true); }
    else if (t.hasAttribute('data-open')) { open(t.getAttribute('data-open'), { tab: 'how', level: st.level }); }          // (following a swap keeps the level you were reading at)
  }

  // one delegated handler for every (i) button in the app; the capture phase keeps a tap on it from also triggering the card or row it sits in
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-info]') : null;
    if (!b || b.closest('#' + ID)) return;
    e.preventDefault(); e.stopPropagation();
    open(b.getAttribute('data-info'));
  }, true);

  SIC.on('modal:close', function (id) { if (id === ID) stopAnim(); });

  SIC.info = { btn: btn, open: open, close: function () { SIC.closeModal(ID); }, state: function () { return { name: st.name, tab: st.tab, level: curLevel() }; } };
})();
