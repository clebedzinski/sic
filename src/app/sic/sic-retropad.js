/* ============================================================================================
   SIC Retro Rest, the on-screen buttons (v0.12.0)
     - each game shows only the buttons it plays with: Flyweight gets one giant A, Snake just the pad, Cheat Day a left / right pad and A, and so on.
       A game this file does not know about shows all of them.
     - Settings > Retro Rest > Size of the on-screen buttons: Small / Normal / Large / Huge for every game (a big size never grows past the width of the screen)
     - pause a game > Arrange buttons: drag a group of buttons wherever you like and make it bigger or smaller.
       Every game keeps its own places (one set for one player, another for two on the screen); Reset puts them back, "Copy to every game" shares them.
   SIC.retropad: apply() begin(done) end() active() nudge(dx, dy) pick(dir) grow(dir) layout() reset()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  SIC.cfg.def('retroBtnSize', 'normal');
  SIC.cfg.def('retroLayout', {});                              // { 'flyweight': { ab: { x, y, s } }, 'snake:2': { p1: ... } }  x, y = how far from its usual place (a part of the screen's width / height), s = its size

  var SIZES = { small: 0.8, normal: 1, large: 1.25, huge: 1.5 };
  var USE = {                                                  // p = the direction pad ('lr': left and right only), a / b = those buttons
    flyweight: { a: 1 }, crosstrainer: { p: 1 }, cheatday: { p: 'lr', a: 1 }, snake: { p: 1 }, trophyclimb: { p: 1, a: 1 }
  };
  var ALL = { p: 1, a: 1, b: 1 };
  var GROUPS = [
    { k: 'p1', sel: ':scope > .sic-dpad', need: function (u) { return !!u.p; } },
    { k: 'ab', sel: ':scope > .sic-ab', need: function (u) { return !!(u.a || u.b); } },
    { k: 'mid', sel: ':scope > .sic-mid', need: function () { return true; } },
    { k: 'p2', sel: ':scope > .sic-p2', need: function (u, two) { return !!two && !!(u.p || u.a); } }
  ];
  var arr = null;                                              // while arranging: { c, sel, done, panel, drag }

  function useOf(id) { return USE[id] || ALL; }
  function root() { return $('sicArcade'); }
  function touchEl() { var r = root(); return r ? r.querySelector('[data-touch]') : null; }
  function clamp(v, lo, hi) { return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)); }
  function ctx() {                                             // the game on the screen: { id, two }, or null (the shelf, or the handheld is shut)
    var st = SIC.retro && SIC.retro.status ? SIC.retro.status() : null;
    if (!st || st.view !== 'play' || !st.game) return null;
    return { id: st.game, two: st.players === 2 && !st.net };
  }
  function keyOf(c) { return c.id + (c.two ? ':2' : ''); }
  function all() { var o = SIC.cfg.get('retroLayout'); return o && typeof o === 'object' ? o : {}; }
  function layoutOf(c) { return all()[keyOf(c)] || {}; }
  function save(c, lay) {
    var o = SIC.clone(all()), k = keyOf(c), any = false, g;
    for (g in lay) { if (lay[g] && (Math.abs(lay[g].x || 0) > 0.001 || Math.abs(lay[g].y || 0) > 0.001 || Math.abs((lay[g].s || 1) - 1) > 0.001)) any = true; else delete lay[g]; }
    if (any) o[k] = lay; else delete o[k];
    SIC.cfg.set('retroLayout', o);
  }
  function names(c, u) {
    return { p1: c.two ? 'Player 1 pad' : 'Direction pad', ab: c.two ? 'Player 1 button' : (u.a && u.b ? 'A and B' : 'A button'), mid: 'Pause', p2: 'Player 2' };
  }

  // ------------------------------------------------------------------ how much room the buttons need next to each other (so a big size never runs off the screen)
  function baseWidth(c, u) {
    var w, n;
    if (c.two) return 4 + 88 + 48 + 36 + 48 + 88 + 16;
    if (!u.p) return 0;                                       // only A: that button fills what is left
    w = 12 + (u.p === 'lr' ? 150 : 116); n = 1;
    if (u.a || u.b) { w += u.a && u.b ? 132 : 72; n++; }
    w += 40; n++;
    return w + (n - 1) * 8;
  }
  function sizeNow(c, u, r) {
    var want = SIZES[SIC.cfg.get('retroBtnSize')] || 1, bw = baseWidth(c, u), room;
    if (want <= 1 || !bw) return want;
    room = Math.min(r.clientWidth - 20, c.two ? 440 : 420);
    return Math.max(1, Math.min(want, room / bw));
  }

  // ------------------------------------------------------------------ putting one group where it belongs: its usual place, moved by (x, y) and made s times as big, always inside the screen
  function place(el, it, r) {
    var s = it && it.s ? it.s : 1, x = it && it.x ? it.x : 0, y = it && it.y ? it.y : 0, b, R, cs, L, T, Rt, Bt, cx, cy, hw, hh, dx, dy;
    el.style.transform = '';
    if (!it || (Math.abs(s - 1) < 0.001 && !x && !y)) return { x: 0, y: 0, s: 1 };
    b = el.getBoundingClientRect(); R = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) return { x: x, y: y, s: s };                          // (not on the screen just now)
    cs = getComputedStyle(r);
    L = R.left + (parseFloat(cs.paddingLeft) || 0); Rt = R.right - (parseFloat(cs.paddingRight) || 0);
    T = R.top + (parseFloat(cs.paddingTop) || 0); Bt = R.bottom - (parseFloat(cs.paddingBottom) || 0);
    s = Math.min(s, (Rt - L) / b.width, (Bt - T) / b.height);
    hw = b.width * s / 2; hh = b.height * s / 2;
    cx = clamp(b.left + b.width / 2 + x * R.width, L + hw, Rt - hw); cy = clamp(b.top + b.height / 2 + y * R.height, T + hh, Bt - hh);
    dx = cx - (b.left + b.width / 2); dy = cy - (b.top + b.height / 2);
    el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
    return { x: dx / R.width, y: dy / R.height, s: s };
  }

  // ------------------------------------------------------------------ what each game shows, how big, where
  function apply() {
    var r = root(), t = touchEl(), c, u, lay, size;
    if (!r || !t) return;
    c = ctx();
    if (!c) { t.className = t.className.replace(/\s*\brp-\w+/g, ''); t.removeAttribute('data-rbs'); t.style.removeProperty('--rbs'); GROUPS.forEach(function (g) { var el = t.querySelector(g.sel); if (el) { el.style.transform = ''; el.removeAttribute('data-g'); } }); return; }
    u = useOf(c.id); lay = layoutOf(c);
    t.classList.toggle('rp-nop', !u.p); t.classList.toggle('rp-noa', !u.a); t.classList.toggle('rp-nob', !u.b);
    t.classList.toggle('rp-lr', u.p === 'lr'); t.classList.toggle('rp-giant', !u.p && !!u.a);
    size = sizeNow(c, u, r);
    if (Math.abs(size - 1) < 0.001) { t.removeAttribute('data-rbs'); t.style.removeProperty('--rbs'); } else { t.setAttribute('data-rbs', ''); t.style.setProperty('--rbs', size.toFixed(3)); }
    GROUPS.forEach(function (g) {
      var el = t.querySelector(g.sel);
      if (!el) return;
      el.setAttribute('data-g', g.k);
      place(el, lay[g.k], r);
    });
    if (arr) panelSync();
  }

  // ------------------------------------------------------------------ arranging
  function groupsFor(c) { var u = useOf(c.id); return GROUPS.filter(function (g) { return g.need(u, c.two); }); }
  function item(k) { var l = layoutOf(arr.c)[k]; return { x: l && l.x || 0, y: l && l.y || 0, s: l && l.s || 1 }; }
  function put(k, it, quiet) {
    var lay = SIC.clone(layoutOf(arr.c)); lay[k] = { x: it.x, y: it.y, s: it.s };
    save(arr.c, lay);
    if (!quiet) apply();
  }
  function panel(r) {
    var p = document.createElement('div');
    p.id = 'sicRetroArr'; p.className = 'sic-rarr'; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Arrange the buttons');
    p.innerHTML = '<div class="sic-rarr-card"><b class="sic-rarr-t">Arrange the buttons</b><span class="sic-rarr-h">Drag a group of buttons where you want it. Pick a group below to make it bigger or smaller.</span>' +
      '<div class="sic-rarr-tabs" data-tabs></div>' +
      '<div class="sic-rarr-size"><button type="button" data-a="less" aria-label="Smaller">&minus;</button><input type="range" min="50" max="250" step="5" value="100" aria-label="Size of the group"><button type="button" data-a="more" aria-label="Bigger">+</button><output>100%</output></div>' +
      '<div class="sic-rarr-act"><button type="button" data-a="reset">Reset</button><button type="button" data-a="all">Copy to every game</button><button type="button" data-a="done" class="go">Done</button></div></div>';
    r.appendChild(p);
    p.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null, a = b && b.getAttribute('data-a'), k = b && b.getAttribute('data-k');
      if (!b || !arr) return;
      if (k) { arr.sel = k; panelSync(); return; }
      if (a === 'less') grow(-1); else if (a === 'more') grow(1); else if (a === 'reset') reset(); else if (a === 'all') copyAll(); else if (a === 'done') finish();
    });
    p.querySelector('input').addEventListener('input', function (e) { setSize(Number(e.target.value) / 100); });
    return p;
  }
  function panelSync() {
    if (!arr || !arr.panel) return;
    var c = arr.c, u = useOf(c.id), nm = names(c, u), box = arr.panel.querySelector('[data-tabs]'), gs = groupsFor(c), pc;
    if (!gs.some(function (g) { return g.k === arr.sel; })) arr.sel = gs.length ? gs[0].k : 'mid';
    box.innerHTML = gs.map(function (g) { return '<button type="button" data-k="' + g.k + '"' + (g.k === arr.sel ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + h(nm[g.k]) + '</button>'; }).join('');
    pc = Math.round(item(arr.sel).s * 100);
    arr.panel.querySelector('input').value = String(pc); arr.panel.querySelector('output').textContent = pc + '%';
    markSel(); dock();
  }
  function dock() {                                            // the panel stays out of the way of the group being worked on: at the bottom when that group is in the top half
    var t = touchEl(), r = root(), el = t && arr && t.querySelector(selOf(arr.sel)), b = el && el.getBoundingClientRect();
    if (b && b.height > 2 && r) arr.panel.classList.toggle('low', b.top + b.height / 2 < r.clientHeight * 0.5);
  }
  function markSel() {
    var t = touchEl(); if (!t) return;
    GROUPS.forEach(function (g) { var el = t.querySelector(g.sel); if (el) el.classList.toggle('rp-sel', !!arr && g.k === arr.sel); });
  }
  function selOf(k) { return GROUPS.filter(function (g) { return g.k === k; })[0].sel; }
  function commit(k, it) {                                      // put a group there, and keep what really happened (the screen's edges and width can hold it back)
    var t = touchEl(), el = t && t.querySelector(selOf(k)), got;
    if (el) { got = place(el, it, root()); it = { x: got.x, y: got.y, s: Math.round(got.s * 1000) / 1000 }; }
    put(k, it, true);
  }
  function setSize(v) {
    if (!arr) return;
    var it = item(arr.sel); it.s = clamp(Math.round(v * 100) / 100, 0.5, 2.5);
    commit(arr.sel, it);
    panelSync();
  }
  function grow(dir) { if (!arr) return false; setSize(item(arr.sel).s + dir * 0.1); return true; }
  function nudge(dx, dy) {
    if (!arr) return false;
    var r = root(), it = item(arr.sel);
    it.x += dx * 8 / r.clientWidth; it.y += dy * 8 / r.clientHeight;
    commit(arr.sel, it); panelSync();
    return true;
  }
  function pick(dir) {
    if (!arr) return false;
    var gs = groupsFor(arr.c), i = 0, k;
    for (k = 0; k < gs.length; k++) if (gs[k].k === arr.sel) i = k;
    arr.sel = gs[(i + dir + gs.length) % gs.length].k; panelSync();
    return true;
  }
  function reset() { if (!arr) return false; var o = SIC.clone(all()); delete o[keyOf(arr.c)]; SIC.cfg.set('retroLayout', o); apply(); panelSync(); return true; }
  function copyAll() {
    if (!arr) return false;
    var o = SIC.clone(all()), mine = o[keyOf(arr.c)], sfx = arr.c.two ? ':2' : '';
    (SIC.games && SIC.games.list || []).forEach(function (g) { if (mine) o[g.id + sfx] = SIC.clone(mine); else delete o[g.id + sfx]; });
    SIC.cfg.set('retroLayout', o); SIC.toast('Same places for every game');
    apply(); panelSync();
    return true;
  }
  function finish() { var d = arr && arr.done; end(); if (d) d(); }

  function onDown(e) {                                         // (capture: while arranging the buttons themselves never see the touch)
    if (!arr) return;
    var el = e.target.closest ? e.target.closest('[data-g]') : null, k = el && el.getAttribute('data-g'), t = touchEl(), r = root();
    if (!el || !t || !t.contains(el)) return;
    e.preventDefault(); e.stopPropagation();
    arr.sel = k; panelSync();
    arr.drag = { id: e.pointerId, k: k, x0: e.clientX, y0: e.clientY, it: item(k), moved: false, W: r.clientWidth, H: r.clientHeight };
    arr.panel.classList.add('drag');
    window.addEventListener('pointermove', onMove, true); window.addEventListener('pointerup', onUp, true); window.addEventListener('pointercancel', onUp, true);
  }
  function onMove(e) {
    var d = arr && arr.drag, r = root(), t = touchEl(), el, got;
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved && Math.abs(e.clientX - d.x0) + Math.abs(e.clientY - d.y0) < 4) return;
    d.moved = true; e.preventDefault();
    el = t.querySelector(selOf(d.k));
    got = place(el, { x: d.it.x + (e.clientX - d.x0) / d.W, y: d.it.y + (e.clientY - d.y0) / d.H, s: d.it.s }, r);
    d.now = got;
  }
  function onUp(e) {
    var d = arr && arr.drag;
    if (!d || e.pointerId !== d.id) return;
    window.removeEventListener('pointermove', onMove, true); window.removeEventListener('pointerup', onUp, true); window.removeEventListener('pointercancel', onUp, true);
    arr.drag = null; arr.panel.classList.remove('drag');
    if (d.moved && d.now) put(d.k, d.now);
    panelSync();
  }

  function begin(done) {
    var c = ctx(), r = root(), t = touchEl();
    if (arr || !c || !r || !t) return false;
    arr = { c: c, sel: groupsFor(c)[0].k, done: done || null, panel: null, drag: null };
    arr.panel = panel(r);
    r.classList.add('sic-arr');
    t.addEventListener('pointerdown', onDown, true);
    apply(); panelSync();
    return true;
  }
  function end() {
    var r = root(), t = touchEl(), a = arr;
    if (!a) return false;
    arr = null;
    window.removeEventListener('pointermove', onMove, true); window.removeEventListener('pointerup', onUp, true); window.removeEventListener('pointercancel', onUp, true);
    if (t) { t.removeEventListener('pointerdown', onDown, true); GROUPS.forEach(function (g) { var el = t.querySelector(g.sel); if (el) el.classList.remove('rp-sel'); }); }
    if (r) r.classList.remove('sic-arr');
    if (a.panel && a.panel.parentNode) a.panel.parentNode.removeChild(a.panel);
    apply();
    return true;
  }

  // ------------------------------------------------------------------ keeping it right when things change
  SIC.on('cfg:retroBtnSize', function () { apply(); });
  SIC.on('cfg:retroLayout', function () { if (!arr) apply(); });
  SIC.on('retro:play', function () { setTimeout(apply, 0); });
  SIC.on('retro:close', function () { if (arr) end(); });
  window.addEventListener('resize', function () { if (root() && !root().classList.contains('hidden')) apply(); });

  SIC.retropad = { apply: apply, begin: begin, end: end, active: function () { return !!arr; }, nudge: nudge, pick: pick, grow: grow, reset: reset, copyAll: copyAll,
    layout: function () { var c = ctx(); return c ? SIC.clone(layoutOf(c)) : null; }, key: function () { var c = ctx(); return c ? keyOf(c) : ''; },
    use: useOf, selected: function () { return arr ? arr.sel : ''; } };
})();
