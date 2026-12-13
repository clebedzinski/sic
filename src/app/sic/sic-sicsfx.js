/* ============================================================================================
   Sics on screen (v0.17.0): small things his body does.
     - Lip sync: while he talks out loud he holds still and his visor mouth opens and closes with how loud he is
       (measured from his voice when it plays through SIC's robot effects; a steady chatter when the phone speaks directly).
     - Moves for his hidden lines: a barrel roll, a transporter flicker, a nervous shake.
   SIC.sicsfx: { mouth(on), spin(), flicker(), shake(), act(name) }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  SIC.cfg.def('coachLips', true); SIC.cfg.def('coachFling', true);
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function bob() { return document.querySelector('#sicCoach .sic-co-sics .bob'); }

  // ------------------------------------------------------------------ lip sync
  var M = { on: false, raf: 0, el: null, still: null, t0: 0 };
  function mouth(on) {
    var b = bob();
    if (SIC.rig && SIC.rig.on()) {                                                    // 0.18.0: his rig draws the talking face on his visor
      var d1 = document.getElementById('sicCoach'), go = !!on && SIC.cfg.get('coachLips') !== false;
      SIC.rig.talk(go); if (d1) d1.classList.toggle('sic-talking', go); M.on = false; return go;
    }
    if (!on || !b || SIC.cfg.get('coachLips') === false) {
      M.on = false; cancelAnimationFrame(M.raf);
      if (M.el) { M.el.remove(); M.el = null; } if (M.still) { M.still.remove(); M.still = null; }
      var d0 = document.getElementById('sicCoach'); if (d0) d0.classList.remove('sic-talking');
      return false;
    }
    if (M.on) return true;
    M.on = true; M.t0 = performance.now();
    M.still = document.createElement('img'); M.still.className = 'sic-talkimg'; M.still.alt = ''; M.still.src = 'sic/sics-still.png'; M.still.draggable = false;
    M.el = document.createElement('span'); M.el.className = 'sic-mouth'; M.el.setAttribute('aria-hidden', 'true');
    b.appendChild(M.still); b.appendChild(M.el);
    var d = document.getElementById('sicCoach'); if (d) d.classList.add('sic-talking');
    (function loop(now) {
      if (!M.on || !M.el) return;
      var L = SIC.voice && SIC.voice.level ? SIC.voice.level() : 0, open;
      if (L < 0) { var t = (now - M.t0) / 1000; open = Math.max(0, Math.sin(t * 11) * 0.5 + Math.sin(t * 17.3) * 0.3 + 0.25); }    // nothing to measure: a believable chatter
      else open = L > 0.04 ? Math.min(1, L * 1.6) : 0;
      M.el.style.setProperty('--o', open.toFixed(3));
      M.raf = requestAnimationFrame(loop);
    })(performance.now());
    return true;
  }
  SIC.on('voice:talk', function (on) { try { mouth(!!on && !reduced()); } catch (e) {} });

  // ------------------------------------------------------------------ moves
  function play(cls, ms) {
    var d = document.getElementById('sicCoach'); if (!d || reduced()) return false;
    d.classList.remove(cls); void d.offsetWidth; d.classList.add(cls);
    setTimeout(function () { d.classList.remove(cls); }, ms);
    return true;
  }
  var ACTS = { spin: ['sic-fx-spin', 1100], flicker: ['sic-fx-flicker', 1400], shake: ['sic-fx-shake', 900], hop: ['sic-fx-hop', 700] };
  function act(name) { var a = ACTS[name]; return a ? play(a[0], a[1]) : false; }
  SIC.sicsfx = { mouth: mouth, act: act, spin: function () { return act('spin'); }, flicker: function () { return act('flicker'); }, shake: function () { return act('shake'); } };

  SIC.settings.group({ id: 'coach', page: 'about', title: 'Sics the coach', rows: [
    { key: 'coachLips', type: 'toggle', label: 'He moves his mouth', def: true, help: 'While Sics talks out loud, his visor mouth moves with his voice.' },
    { key: 'coachFling', type: 'toggle', label: 'You can fling him', def: true, help: 'Drag Sics and let go while moving: he flies, bounces off the edges and has an opinion about it.' }
  ] });
})();
