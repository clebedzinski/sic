/* ============================================================================================
   SIC Retro Rest (v0.5.0, was Retro Reps until v0.6.2): a handheld in the top bar and five little games for the rest between sets.
     - unlocked from the console (/retrorest); Settings > Extras & More > Retro Rest then holds the switches
     - two players on the screen at the same time (v0.6.2): Settings > Extras & More > Players = Auto (two in Duo mode, one otherwise) / 1 / 2;
       in Duo mode the cartridges come up when BOTH lifters are resting
     - log a set (not in Duo mode): the screen blurs, the rest timer starts and the cartridges come up
     - the game pauses (and the cartridges close) the moment the rest is over; the handheld button opens it again
       whenever you like, rest or no rest, and carries on where you stopped
     - played together over the link (v0.11.2, sic-retronet.js): two linked phones run the SAME game and swap only buttons (sic-lockstep.js);
       this phone is one of the two players, the screen shows one set of controls (mine), the game never pauses (Start / Esc asks about leaving)
   Controls: on-screen d-pad / A / B, keyboard (arrows or WASD, Space, P, Esc) or a game controller; the button
   pictures follow the controller that is connected (Xbox, PlayStation, Switch) or the keys.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  SIC.cfg.def('retroUnlocked', false); SIC.cfg.def('retroBtn', true); SIC.cfg.def('retroAuto', true);
  SIC.cfg.def('retroSound', true); SIC.cfg.def('retroScores', {}); SIC.cfg.def('retroControls', 'auto'); SIC.cfg.def('retroPlayers', 'auto'); SIC.cfg.def('retroNet', true);

  var W = 160, H = 224, STEP = 1000 / 60;
  var root = null, canvas = null, cx = null, view = 'shelf', state = 'idle', sel = 0, game = null, inst = null, pmenu = 0, crashed = false, np = 1, netx = null, sicsBot = null;   // sicsBot (v0.16.0): Sics is player 2
  var raf = 0, lastTs = 0, acc = 0, restTimer = 0, inCtx = null, hudN = 0, newBest = false, scrollT = 0;
  var LEG = { flyweight: [['a', 'Flap']], crosstrainer: [['dpad', 'Hop']], cheatday: [['lr', 'Move'], ['a', 'Fire']], snake: [['dpad', 'Turn']], trophyclimb: [['dpad', 'Walk / climb'], ['a', 'Jump']] };
  var HANDHELD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="7.5" y="4.6" width="9" height="7" rx="1" fill="currentColor" opacity=".38"/><path d="M8.2 14.6v4.2M6.1 16.7h4.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="15" cy="16" r="1.25" fill="currentColor"/><circle cx="17.1" cy="18.2" r="1.25" fill="currentColor"/></svg>';

  function unlocked() { return !!SIC.cfg.get('retroUnlocked'); }
  function games() { return SIC.games.list; }
  // best scores live in two places (the settings store and a store of their own) and the higher number wins, so neither a settings reset nor a failed write can lose one (v0.15.2)
  var SKEY = 'sic_retro_scores';
  function scores() {
    var a = SIC.cfg.get('retroScores') || {}, b = {}, o = {}, k;
    try { b = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { b = {}; }
    for (k in a) if (typeof a[k] === 'number') o[k] = a[k];
    for (k in b) if (typeof b[k] === 'number' && !(b[k] <= (o[k] || 0))) o[k] = b[k];
    return o;
  }
  function putScore(id, v) {
    var s = scores(); if (!(v > (s[id] || 0))) return false;
    s[id] = v; SIC.cfg.set('retroScores', SIC.clone(s)); try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {}
    if (SIC.flush) { try { SIC.flush(); } catch (e2) {} }
    return true;
  }
  function clearScores() { SIC.cfg.set('retroScores', {}); try { localStorage.removeItem(SKEY); } catch (e) {} }
  function saveRun() { if (game && inst && np === 1 && !crashed && inst.score > 0) putScore(game.id, inst.score); }   // a run that is left early still counts

  // ------------------------------------------------------------------ sounds
  var SFX = {
    flap: [[520, 0.07, 'square', 0.05, 780]], score: [[880, 0.07, 'square', 0.05], [1320, 0.1, 'square', 0.05, 0, 0.07]], hit: [[240, 0.28, 'sawtooth', 0.07, 50]],
    hop: [[330, 0.05, 'square', 0.04, 440]], win: [[660, 0.08, 'square', 0.05], [880, 0.08, 'square', 0.05, 0, 0.08], [1320, 0.14, 'square', 0.05, 0, 0.16]],
    lose: [[420, 0.2, 'sawtooth', 0.06, 90]], coin: [[1040, 0.05, 'square', 0.05], [1560, 0.09, 'square', 0.05, 0, 0.05]], shoot: [[900, 0.08, 'square', 0.035, 260]],
    boom: [[300, 0.2, 'sawtooth', 0.06, 40]], jump: [[300, 0.12, 'square', 0.045, 640]], step: [[500, 0.04, 'triangle', 0.04]],
    level: [[523, 0.09, 'square', 0.05], [659, 0.09, 'square', 0.05, 0, 0.09], [784, 0.09, 'square', 0.05, 0, 0.18], [1047, 0.18, 'square', 0.05, 0, 0.27]],
    over: [[392, 0.16, 'square', 0.05], [330, 0.16, 'square', 0.05, 0, 0.16], [262, 0.3, 'square', 0.05, 0, 0.32]], pick: [[700, 0.04, 'square', 0.03]]
  };
  function sfx(n) {
    try {
      if (SIC.cfg.get('retroSound') === false || (typeof soundEnabled !== 'undefined' && !soundEnabled)) return;
      var c = getAudioContext(); if (!c) return;
      if (c.state === 'suspended' && c.resume) c.resume();
      (SFX[n] || []).forEach(function (s) {
        var t = c.currentTime + (s[5] || 0), o = c.createOscillator(), g = c.createGain();
        o.type = s[2] || 'square'; o.frequency.setValueAtTime(s[0], t);
        if (s[4]) o.frequency.exponentialRampToValueAtTime(Math.max(30, s[4]), t + s[1]);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(s[3] || 0.05, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + s[1]);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + s[1] + 0.03);
      });
    } catch (e) {}
  }
  function lay() { return netx || sicsBot ? 1 : np; }                 // how many sets of controls are on the screen: a game played together shows only mine
  // how many players the next game has: the Players setting, where Auto means two in Duo mode; a game without a two-player version stays single
  function playersFor(g) {
    var m = SIC.cfg.get('retroPlayers'), duo = false;
    try { duo = !!appState.duoMode; } catch (e) {}
    return (m === '2' || (m !== '1' && duo)) && g && typeof g.make2 === 'function' ? 2 : 1;
  }

  // ------------------------------------------------------------------ the handheld button
  function syncButton() {
    var b = $('sicRetroBtn'), show = unlocked() && SIC.cfg.get('retroBtn') !== false;
    if (!b) {
      var bar = document.querySelector('header .flex.items-center.gap-1.flex-shrink-0'); if (!bar) return;
      b = document.createElement('button'); b.id = 'sicRetroBtn'; b.type = 'button'; b.title = 'Retro Rest'; b.setAttribute('aria-label', 'Retro Rest');
      b.className = 'p-1.5 sm:p-2 themed-card hover:brightness-125 text-xs font-semibold rounded-lg border transition sic-retro-btn'; b.innerHTML = HANDHELD;
      b.addEventListener('click', function () { open({}); });
      bar.insertBefore(b, bar.firstChild);
    }
    b.classList.toggle('hidden', !show);
    document.documentElement.classList.toggle('sic-retro-on', !!show);
    if (SIC.fitHeader) SIC.fitHeader();
  }

  // ------------------------------------------------------------------ the overlay
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'sicArcade'; root.className = 'sic-arc hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Retro Rest'); root.setAttribute('aria-modal', 'true');
    root.innerHTML =
      '<div class="sic-arc-top"><div class="sic-arc-rest hidden" data-rest><span>REST</span><button type="button" data-adj="-1" aria-label="Less rest">−</button><b data-time>0:00</b><button type="button" data-adj="1" aria-label="More rest">+</button></div>' +
      '<span class="sic-arc-title">RETRO REST</span><button type="button" data-mute aria-label="Game sound"><i class="fa-solid fa-volume-high"></i></button><button type="button" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<div class="sic-arc-shelf" data-shelf><div class="sic-groups" data-groups></div><div class="sic-carts" data-carts></div><div class="sic-cart-info"><h3 data-ct></h3><p data-cb></p><small data-cbest></small></div><div class="sic-arc-net hidden" data-net></div><button type="button" class="sic-arc-play" data-play>PLAY</button></div>' +
      '<div class="sic-arc-game hidden" data-game><div class="sic-hud"><span data-hs></span><span data-hb></span><span data-hl></span></div>' +
      '<div class="sic-screen" data-screen><div class="sic-cv" data-cv><canvas width="' + W + '" height="' + H + '" aria-label="Game screen"></canvas><div class="sic-msg hidden" data-msg></div><div class="sic-wait hidden" data-wait></div></div></div>' +
      '<div class="sic-touch" data-touch><div class="sic-dpad" data-dpad aria-label="Direction pad"><i data-d="up"></i><i data-d="left"></i><i data-d="right"></i><i data-d="down"></i></div>' +
      '<div class="sic-mid"><button type="button" class="sic-pause" data-start aria-label="Pause"><i class="fa-solid fa-pause"></i></button></div>' +
      '<div class="sic-ab"><button type="button" class="sic-btn" data-b="b" aria-label="B button">B</button><button type="button" class="sic-btn" data-b="a" aria-label="A button">A</button></div>' +
      '<div class="sic-p2" data-p2><button type="button" class="sic-btn" data-b2="a" aria-label="Player 2 A button">A</button><div class="sic-dpad" data-dpad="2" aria-label="Player 2 direction pad"><i data-d="up"></i><i data-d="left"></i><i data-d="right"></i><i data-d="down"></i></div></div></div></div>' +
      '<div class="sic-arc-legend" data-legend></div>';
    document.body.appendChild(root);
    canvas = root.querySelector('canvas'); cx = canvas.getContext('2d'); cx.imageSmoothingEnabled = false;
    root.querySelector('[data-close]').addEventListener('click', close);
    root.querySelector('[data-mute]').addEventListener('click', function () { SIC.cfg.set('retroSound', SIC.cfg.get('retroSound') === false); muteIcon(); sfx('pick'); });
    root.querySelector('[data-play]').addEventListener('click', function () { play(sel); });
    root.querySelectorAll('[data-adj]').forEach(function (b) { b.addEventListener('click', function () { try { SIC.rest.adjust('batman', Number(b.getAttribute('data-adj')) * SIC.rest.step()); } catch (e) {} restTick(); }); });
    bindTouch();
    buildCarts();
    if (SIC.back) SIC.back.add('sicArcade', close);
  }
  function muteIcon() { var i = root.querySelector('[data-mute] i'), on = SIC.cfg.get('retroSound') !== false && (typeof soundEnabled === 'undefined' || soundEnabled); i.className = 'fa-solid ' + (on ? 'fa-volume-high' : 'fa-volume-xmark'); }

  // ------------------------------------------------------------------ the shelf
  function buildCarts() {
    var box = root.querySelector('[data-carts]');
    box.innerHTML = games().map(function (g, i) {
      return '<button type="button" class="sic-cart" data-i="' + i + '" style="--cc:' + g.color + '" aria-label="' + h(g.title) + '"><span class="sic-cart-grip"></span><span class="sic-cart-label"><canvas width="56" height="44"></canvas><b>' + h(g.title) + '</b></span><span class="sic-cart-foot"></span></button>';
    }).join('');
    box.querySelectorAll('.sic-cart').forEach(function (b) {
      var i = Number(b.getAttribute('data-i')), cv = b.querySelector('canvas'), c = cv.getContext('2d');
      try { c.imageSmoothingEnabled = false; games()[i].icon(c, 56, 44); } catch (e) { SIC.err(e, 'cart icon'); }
      b.addEventListener('click', function () { if (sel === i) play(i); else select(i, true); });
    });
    var gb = root.querySelector('[data-groups]'), GN = [['', 'Classics'], ['arcade', 'Arcade'], ['handheld', 'Handheld']], gl = games(), first = {};
    gl.forEach(function (g, i) { var k = g.group || ''; if (first[k] === undefined) first[k] = i; });
    gb.innerHTML = GN.filter(function (x) { return first[x[0]] !== undefined; }).length > 1 ? GN.filter(function (x) { return first[x[0]] !== undefined; }).map(function (x) { return '<button type="button" class="sic-grp" data-grp="' + x[0] + '">' + x[1] + '</button>'; }).join('') : '';
    gb.querySelectorAll('[data-grp]').forEach(function (b) { b.addEventListener('click', function () { select(first[b.getAttribute('data-grp')], true); }); });
    box.addEventListener('scroll', function () {
      clearTimeout(scrollT);
      scrollT = setTimeout(function () {
        var mid = box.scrollLeft + box.clientWidth / 2, best = 0, bd = 1e9;
        box.querySelectorAll('.sic-cart').forEach(function (b, i) { var d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
        if (best !== sel) select(best, false);
      }, 90);
    });
  }
  function select(i, scroll, quiet) {
    var n = games().length; sel = (i + n) % n;
    var box = root.querySelector('[data-carts]'), g = games()[sel];
    box.querySelectorAll('.sic-cart').forEach(function (b, k) { b.classList.toggle('on', k === sel); });
    root.querySelectorAll('[data-grp]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-grp') === (g.group || '')); });
    root.querySelector('[data-ct]').textContent = g.title; root.querySelector('[data-cb]').textContent = g.blurb;
    var best = scores()[g.id], sh = SIC.sicshi ? SIC.sicshi.get(g.id) : 0; root.querySelector('[data-cbest]').textContent = (best ? 'Best ' + best : 'No score yet') + (sh ? ' · Sics ' + sh : '');
    if (scroll) { var b = box.querySelectorAll('.sic-cart')[sel]; if (b && box.scrollTo) box.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - box.clientWidth / 2, behavior: 'smooth' }); }
    if (!quiet) sfx('pick');
    legend();
    if (SIC.retronet) SIC.retronet.render();
  }

  // ------------------------------------------------------------------ controls on the screen
  function bindTouch() {
    var DIRS = ['up', 'down', 'left', 'right'];
    function pad(dp, pl) {                                           // one on-screen direction pad; pl = the player it belongs to
      var cur = {};
      function dirs(ev) {
        var r = dp.getBoundingClientRect(), dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2), n = {};
        if (Math.max(Math.abs(dx), Math.abs(dy)) > r.width * 0.12) { if (Math.abs(dx) >= Math.abs(dy)) n[dx < 0 ? 'left' : 'right'] = true; else n[dy < 0 ? 'up' : 'down'] = true; }
        DIRS.forEach(function (a) { if (!!n[a] !== !!cur[a]) SIC.input.press(a, !!n[a], 'touch', pl); dp.classList.toggle('d-' + a, !!n[a]); });
        cur = n;
      }
      function free() { DIRS.forEach(function (a) { if (cur[a]) SIC.input.press(a, false, 'touch', pl); dp.classList.remove('d-' + a); }); cur = {}; }
      dp.addEventListener('pointerdown', function (ev) { ev.preventDefault(); try { dp.setPointerCapture(ev.pointerId); } catch (e) {} dirs(ev); });
      dp.addEventListener('pointermove', function (ev) { if (Object.keys(cur).length || ev.buttons) dirs(ev); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { dp.addEventListener(t, free); });
    }
    function hold(el, action, pl) {
      el.addEventListener('pointerdown', function (ev) { ev.preventDefault(); try { el.setPointerCapture(ev.pointerId); } catch (e) {} SIC.input.press(action, true, 'touch', pl); el.classList.add('down'); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { el.addEventListener(t, function () { SIC.input.press(action, false, 'touch', pl); el.classList.remove('down'); }); });
    }
    root.querySelectorAll('[data-dpad]').forEach(function (dp) { pad(dp, Number(dp.getAttribute('data-dpad')) === 2 ? 2 : 1); });
    root.querySelectorAll('[data-b]').forEach(function (b) { hold(b, b.getAttribute('data-b'), 1); });
    root.querySelectorAll('[data-b2]').forEach(function (b) { hold(b, b.getAttribute('data-b2'), 2); });
    hold(root.querySelector('[data-start]'), 'start', 1);
    var scr = root.querySelector('[data-screen]'), tapPl = 1;          // tapping the screen = A, for the games that want it (two players: the left half is player 1, the right half player 2)
    scr.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest && ev.target.closest('.sic-msg')) return; ev.preventDefault();
      var r = scr.getBoundingClientRect(); tapPl = lay() === 2 && ev.clientX > r.left + r.width / 2 ? 2 : 1;
      if (touchGame(ev, 'down')) { try { scr.setPointerCapture(ev.pointerId); } catch (e) {} return; }
      SIC.input.press('tap', true, 'touch', tapPl);
    });
    scr.addEventListener('pointermove', function (ev) { if (TG.on) touchGame(ev, 'move'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { scr.addEventListener(t, function (ev) { if (TG.on) { touchGame(ev, 'up'); return; } SIC.input.press('tap', false, 'touch', tapPl); }); });
  }
  // 0.19.0: touch the game where it happens. Games with spots (catch, whack, juggle, pads...) take a touch on a spot as that spot's own button (or walk there);
  // paddles and ships follow the finger (and fire while it's down); Snake, Maze Munch and Cross Trainer take a swipe as a direction (a short tap = up / forward).
  // Two-player games and games over the network keep the old way (a tap = A), so both phones stay in step.
  var TG = { on: false, btn: null, kind: '', sx: 0, sy: 0, t0: 0 }, SWIPE = { snake: 1, mazemunch: 1, crosstrainer: 1, gymrush: 1 };
  function gamePt(ev) { var r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H }; }
  function nearest(sp, p) {
    var sameY = sp.every(function (q) { return Math.abs(q.y - sp[0].y) < 2; }), sameX = sp.every(function (q) { return Math.abs(q.x - sp[0].x) < 2; }), best = -1, bd = 1e9;
    sp.forEach(function (q, i) { var d = sameY ? Math.abs(q.x - p.x) : sameX ? Math.abs(q.y - p.y) : Math.pow(q.x - p.x, 2) + Math.pow(q.y - p.y, 2); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function release() { if (TG.btn) SIC.input.press(TG.btn, false, 'touch', 1); TG.btn = null; }
  function touchGame(ev, ph) {
    if (ph === 'down') { TG.on = false; release(); }
    if (view !== 'play' || state !== 'run' || !inst || !game || np === 2 || netx) { if (ph !== 'down') { release(); TG.on = false; } return false; }
    var p = gamePt(ev), sp = inst.spots ? inst.spots() : null, i;
    if (sp && sp.length) {
      i = nearest(sp, p);
      if (ph === 'up') { release(); TG.on = false; return true; }
      if (ph === 'move' && !(sp[i].lay === 'own' && sp[i].btn !== TG.btn)) return true;   // a held guard can slide to another side
      release();
      if (sp[i].btn) { TG.btn = sp[i].btn; SIC.input.press(TG.btn, true, 'touch', 1); }
      else if (inst.goTo) inst.goTo(i);
      TG.on = true; TG.kind = 'spot'; return true;
    }
    if (inst.aim) { if (ph === 'up') { inst.aim(null); TG.on = false; } else { inst.aim(p.x, p.y); TG.on = true; TG.kind = 'aim'; } return true; }
    if (SWIPE[game.id]) {
      if (ph === 'down') { TG.on = true; TG.kind = 'swipe'; TG.sx = p.x; TG.sy = p.y; TG.t0 = Date.now(); return true; }
      if (ph === 'move') return true;
      TG.on = false;
      var dx = p.x - TG.sx, dy = p.y - TG.sy, d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) d = game.id === 'crosstrainer' || game.id === 'gymrush' ? 'up' : null;   // (a tap jumps)
      if (d) { SIC.input.press(d, true, 'touch', 1); SIC.input.press(d, false, 'touch', 1); }
      return true;
    }
    return false;
  }
  function fit() {                                           // scale the 160 x 224 screen to the room there is (whole steps once it is big enough)
    if (!root || view !== 'play') return;
    var s = root.querySelector('[data-screen]'), cv = root.querySelector('[data-cv]'), bw = s.clientWidth - 12, bh = s.clientHeight - 12, k;
    if (bw <= 0 || bh <= 0) return;
    k = Math.min(bw / W, bh / H); k = k >= 2 ? Math.floor(k) : Math.max(0.5, k);
    cv.style.width = Math.round(W * k) + 'px'; cv.style.height = Math.round(H * k) + 'px';
  }
  function controls() {
    var t = root.querySelector('[data-touch]'), m = SIC.cfg.get('retroControls'), pad = SIC.input.padConnected(), show;
    show = state === 'arrange' ? true : m === 'never' ? false : m === 'always' ? true : lay() === 2 && view === 'play' ? SIC.input.pads().length < 2 : !(pad && SIC.input.kind() === 'pad');
    t.classList.toggle('hidden', !show);
    t.classList.toggle('two', lay() === 2 && view === 'play'); root.classList.toggle('sic-2p', lay() === 2 && view === 'play');
    root.querySelectorAll('[data-b]').forEach(function (b) { var a = b.getAttribute('data-b'); if (pad) { b.innerHTML = SIC.input.glyph(a, 'pad'); b.classList.add('sic-btn-pad'); } else { b.textContent = a.toUpperCase(); b.classList.remove('sic-btn-pad'); } });
    if (SIC.retropad) SIC.retropad.apply();                  // which buttons this game uses, how big, where (sic-retropad.js)
    fit();
  }
  function legend2() {                                       // the keys / controllers of the two players (nothing on touch: the two pads on the screen say it)
    var pads = SIC.input.pads().length;
    if (SIC.input.kind() === 'touch' && !pads) return '';
    function cap(t) { return '<kbd class="sic-key">' + h(t) + '</kbd>'; }
    return '<span class="sic-lg"><b>P1</b> ' + (pads ? 'controller 1' : cap('W') + cap('A') + cap('S') + cap('D') + cap('Space')) + '</span><span class="sic-lg"><b>P2</b> ' + (pads > 1 ? 'controller 2' : cap('←') + cap('↑') + cap('↓') + cap('→') + cap('Enter')) + '</span>';
  }
  function legend() {
    if (!root) return;
    var items, el = root.querySelector('[data-legend]'), g = game || games()[sel], html;
    if (view === 'shelf') items = [['lr', 'Choose'], ['a', 'Play'], ['back', 'Close']];
    else if (state === 'pause' || state === 'ask') items = [['ud', 'Choose'], ['a', 'Select'], ['start', state === 'ask' ? 'Back' : 'Resume']];
    else if (state === 'arrange') items = [['dpad', 'Move'], ['l1', 'Previous'], ['r1', 'Next'], ['l2', 'Smaller'], ['r2', 'Bigger'], ['a', 'Done']];
    else if (state === 'over') items = [['a', 'Again'], ['b', 'Cartridges']];
    else items = (LEG[g && g.id] || (g && g.legend) || []).concat([['start', netx ? 'Leave' : 'Pause']]);
    html = lay() === 2 && view === 'play' && state === 'run' ? legend2() : SIC.input.legend(items);
    el.innerHTML = (netx && view === 'play' ? '<span class="sic-you">' + h(netx.youText()) + '</span>' : '') + (html || '<span class="sic-how">' + h(state === 'arrange' ? 'Drag the buttons where you want them, then tap Done.' : view === 'play' && g ? g.how : 'Swipe the cartridges, tap one to play.') + (lay() === 2 && view === 'play' && state === 'run' ? h(' Two players: the left pad is player 1, the right pad player 2.' + (g && g.tap ? ' Tap the left or right half of the screen.' : '')) : '') + '</span>');
  }

  // ------------------------------------------------------------------ the game screen
  function showMsg(kind) {
    var m = root.querySelector('[data-msg]'), best = game ? scores()[game.id] || 0 : 0, html, items;
    if (!kind) { m.classList.add('hidden'); m.innerHTML = ''; return; }
    if (kind === 'pause') { items = pauseItems().map(function (it) { return it[0]; }); html = '<h4>PAUSED</h4>'; }
    else if (kind === 'ask') { items = ['Keep playing', 'Leave game']; html = '<h4>LEAVE THE GAME?</h4><p>' + h(netx ? netx.partner() : 'Your partner') + ' will be told you left. The game goes on while you decide.</p>'; }
    else if (np === 2 && !crashed && netx) {
      var sn = inst.scores();
      items = netx.overItems(); if (pmenu >= items.length) pmenu = items.length - 1; html = '<h4>' + h(netx.resultText(inst.winner())) + '</h4><p>' + h(netx.tag(0)) + ' <b>' + sn[0] + '</b> · ' + h(netx.tag(1)) + ' <b>' + sn[1] + '</b></p>' + netx.overNote();
    }
    else if (np === 2 && !crashed) {
      var sc = inst.scores(), wn = inst.winner();
      items = ['Play again', 'Cartridges']; html = '<h4>' + (wn ? 'PLAYER ' + wn + ' WINS' : 'DRAW') + '</h4><p>P1 <b>' + sc[0] + '</b> · P2 <b>' + sc[1] + '</b></p>';
    }
    else { items = ['Play again', 'Cartridges']; html = '<h4>' + (crashed ? 'OOPS' : 'GAME OVER') + '</h4><p>' + (crashed ? 'That game hit a snag.' : 'Score <b>' + inst.score + '</b> · Best <b>' + best + '</b>' + (SIC.sicshi && SIC.sicshi.get(game.id) ? ' · Sics <b>' + SIC.sicshi.get(game.id) + '</b>' : '')) + '</p>' + (newBest && !crashed ? '<p class="sic-nb">NEW BEST!</p>' : '') + (!crashed && SIC.sicshi && SIC.sicshi.get(game.id) && inst.score > SIC.sicshi.get(game.id) ? '<p class="sic-nb">YOU BEAT SICS!</p>' : ''); }
    html += items.map(function (t, i) { return '<button type="button" data-m="' + i + '" class="' + (i === pmenu ? 'on' : '') + '">' + h(t) + '</button>'; }).join('');
    m.innerHTML = '<div class="sic-msg-card">' + html + '</div>'; m.classList.remove('hidden');
    m.querySelectorAll('[data-m]').forEach(function (b) { b.addEventListener('click', function () { pmenu = Number(b.getAttribute('data-m')); choose(); }); });
  }
  function pauseItems() {                                    // [label, what it does]; Arrange buttons is only there when there are touch buttons to arrange
    var a = [['Resume', resume], ['Restart', function () { play(sel); }]];
    if (!netx && SIC.retropad && SIC.cfg.get('retroControls') !== 'never') a.push(['Arrange buttons', function () { arrange(true); }]);
    a.push(['Quit to cartridges', toShelf]);
    return a;
  }
  // the buttons on the screen can be moved and resized while the game stands still (sic-retropad.js has the editor)
  function arrange(on) {
    if (on) {
      if (view !== 'play' || state !== 'pause' || netx || !game || !SIC.retropad) return false;
      state = 'arrange'; showMsg(null); controls(); legend();
      if (!SIC.retropad.begin(function () { arrange(false); })) { state = 'pause'; showMsg('pause'); controls(); legend(); return false; }
      return true;
    }
    if (state !== 'arrange') return false;
    if (SIC.retropad) SIC.retropad.end();
    state = 'pause'; pmenu = 0; showMsg('pause'); controls(); legend();
    return true;
  }
  function setView(v) {
    view = v; SIC.input.players(v === 'play' ? lay() : 1);
    root.querySelector('[data-shelf]').classList.toggle('hidden', v !== 'shelf'); root.querySelector('[data-game]').classList.toggle('hidden', v !== 'play');
    root.querySelector('.sic-arc-title').textContent = v === 'play' && game ? game.title : 'RETRO REST';
    controls(); legend(); fit(); if (v === 'play') requestAnimationFrame(fit);
  }
  function hud() {
    if (!inst || !game) return;
    if (np === 2) {                                                          // P1 on the left, P2 on the right, each with their own lives
      var sc = inst.scores(), li = inst.livesOf ? inst.livesOf() : [null, null], w;
      function hearts(n) { var t = '', k; for (k = 0; k < (n || 0); k++) t += '<i class="fa-solid fa-heart"></i>'; return t; }
      root.querySelector('[data-hs]').innerHTML = '<em class="sic-p1">' + (netx ? h(netx.tag(0)) : 'P1') + '</em>' + sc[0] + hearts(li[0]);
      root.querySelector('[data-hb]').textContent = '';
      root.querySelector('[data-hl]').innerHTML = hearts(li[1]) + sc[1] + '<em class="sic-p2c">' + (netx ? h(netx.tag(1)) : sicsBot ? 'SICS' : 'P2') + '</em>';
      w = root.querySelector('[data-wait]');                                  // two phones: the game waits for the other one's buttons, and says so
      if (w) { var ms = netx ? netx.stalledMs() : 0; w.classList.toggle('hidden', !(netx && state !== 'over' && ms > 700)); if (netx && ms > 700) w.textContent = 'Waiting for ' + netx.partner() + (ms > 4000 ? ' · Start / Esc to leave' : '…'); }
      return;
    }
    var best = Math.max(scores()[game.id] || 0, inst.score), lv = '', i;
    root.querySelector('[data-hs]').textContent = 'SCORE ' + inst.score; root.querySelector('[data-hb]').textContent = 'BEST ' + best;
    if (inst.lives != null) { for (i = 0; i < inst.lives; i++) lv += '<i class="fa-solid fa-heart"></i>'; }
    if (inst.level > 1) lv = '<em>LV ' + inst.level + '</em> ' + lv;
    root.querySelector('[data-hl]').innerHTML = lv;
  }
  // o.net = a game played together (sic-retronet.js hands over the seed and the engine); without it a seed is made up here
  function play(i, o) {
    var g = games()[i], net = o && o.net ? o.net : null, rng, e;
    if (!g) return false;
    sicsBot = !net && o && o.sics && typeof g.make2 === 'function' ? o.sics : null;
    game = g; sel = i; crashed = false; newBest = false; netx = net; np = net || sicsBot ? 2 : playersFor(g);
    rng = SIC.games.rng(net ? net.seed : Math.floor(Math.random() * 4294967296));
    e = { W: W, H: H, sfx: function (n) { if (SIC.gfx) SIC.gfx.onSfx(n); sfx(n); }, players: np === 2 ? 2 : 1, rnd: rng };
    if (net) { e.you = net.me; e.net = true; }                                        // (which player this phone is, and that it is a game between two phones: only the intro screens use them)
    try { inst = np === 2 ? g.make2(e) : g.make(e); } catch (x) { SIC.err(x, 'make ' + g.id); inst = null; np = 1; netx = null; return false; }
    if (net) net.attach(inst, rng);
    root.querySelector('[data-screen]').classList.toggle('tap', !!g.tap);
    state = 'run'; pmenu = 0; showMsg(null); setView('play'); hud(); SIC.input.clearEdges(); sfx('pick'); if (SIC.gfx) SIC.gfx.reset();
    SIC.emit('retro:play', g.id, np, { sics: !!sicsBot });
    return true;
  }
  function pauseGame() {
    saveRun();
    if (view !== 'play' || state !== 'run') return;
    if (netx) { state = 'ask'; pmenu = 0; showMsg('ask'); legend(); return; }       // a game played together does not stop: Start / Esc asks about leaving instead
    state = 'pause'; pmenu = 0; showMsg('pause'); legend(); SIC.emit('retro:pause');
  }
  function resume() { if (view !== 'play' || (state !== 'pause' && state !== 'ask')) return; state = 'run'; showMsg(null); SIC.input.clearEdges(); legend(); }
  function toShelf() { saveRun(); netx = null; sicsBot = null; game = null; inst = null; state = 'idle'; showMsg(null); setView('shelf'); select(sel, true, true); }
  function leaveMatch(why) { var n = netx; netx = null; if (n) { try { n.leave(why || 'me'); } catch (e) { SIC.err(e, 'retro leave'); } } if (isOpen()) toShelf(); else { game = null; inst = null; state = 'idle'; } }
  function gameOver() {
    state = 'over'; pmenu = 0; var best = scores()[game.id] || 0, s = {};
    newBest = false;
    if (np === 1 && !crashed && inst.score > best) { newBest = true; putScore(game.id, inst.score); }
    sfx('over'); hud(); showMsg('over'); legend(); SIC.emit('retro:over', game.id, inst.score, { two: np === 2, sics: !!sicsBot, scores: np === 2 && inst.scores ? inst.scores() : null, winner: np === 2 && inst.winner ? inst.winner() : 0 });
    if (netx) { try { netx.over(); } catch (e) { SIC.err(e, 'retro net over'); } }
  }
  function crash(e) { SIC.err(e, 'game ' + (game && game.id)); crashed = true; gameOver(); }
  function choose() {
    if (state === 'pause') { var pi = pauseItems()[pmenu]; if (pi) pi[1](); }
    else if (state === 'ask') { if (pmenu === 0) resume(); else leaveMatch('me'); }
    else if (state === 'over' && netx) { try { if (netx.overChoose(pmenu) === 'leave') leaveMatch('me'); else showMsg('over'); } catch (e) { SIC.err(e, 'retro net choose'); } }
    else if (state === 'over') { if (pmenu === 0) play(sel, sicsBot ? { sics: sicsBot } : null); else toShelf(); }
  }

  // ------------------------------------------------------------------ input (keyboard, controller and touch all arrive here)
  function onAction(a, down) {
    if (!down || !root) return;
    var n;
    if (view === 'shelf') {
      if (a === 'left') select(sel - 1, true); else if (a === 'right') select(sel + 1, true);
      else if (a === 'a' || a === 'start') { SIC.input.clearEdges(); play(sel); }
      else if (a === 'b' || a === 'back') close();
    } else if (view === 'play') {
      if (state === 'run') { if (a === 'start' || a === 'back') pauseGame(); }
      else if (state === 'arrange') {                                           // a keyboard or controller can arrange too: the D-pad moves the picked group, L1 / R1 pick, L2 / R2 size
        if (a === 'a' || a === 'b' || a === 'back' || a === 'start') arrange(false);
        else if (a === 'up' || a === 'down' || a === 'left' || a === 'right') SIC.retropad.nudge(a === 'left' ? -1 : a === 'right' ? 1 : 0, a === 'up' ? -1 : a === 'down' ? 1 : 0);
        else if (a === 'l1' || a === 'r1') SIC.retropad.pick(a === 'r1' ? 1 : -1);
        else if (a === 'l2' || a === 'r2') SIC.retropad.grow(a === 'r2' ? 1 : -1);
      }
      else if (state === 'pause' || state === 'over' || state === 'ask') {
        n = state === 'pause' ? pauseItems().length : state === 'over' && netx ? Math.max(1, netx.overItems().length) : 2;
        if (a === 'up' || a === 'left') { pmenu = (pmenu + n - 1) % n; showMsg(state); sfx('pick'); }
        else if (a === 'down' || a === 'right') { pmenu = (pmenu + 1) % n; showMsg(state); sfx('pick'); }
        else if (a === 'a') { SIC.input.clearEdges(); choose(); }
        else if ((state === 'pause' || state === 'ask') && (a === 'b' || a === 'back' || a === 'start')) resume();
        else if (state === 'over' && (a === 'b' || a === 'back')) { if (netx) leaveMatch('me'); else toShelf(); }
      }
    }
  }
  inCtx = { onAction: function (a, down, src, pl) { if (a === 'tap') { if (down && game && game.tap && view === 'play' && state === 'run') { SIC.input.press('a', true, 'touch', pl); SIC.input.press('a', false, 'touch', pl); } return; } onAction(a, down); } };

  // ------------------------------------------------------------------ the loop
  function tick() {
    if (view === 'play' && (state === 'run' || (state === 'ask' && netx)) && inst) {
      if (netx) {                                                              // two phones: my buttons go to the other phone, the game moves when both phones' buttons for the tick are in
        try { netx.step(state === 'ask'); } catch (e) { crash(e); return; }
        if (!netx || !inst) return;                                            // (the match ended inside that step: the screen was already put right)
      } else {
        var inp = SIC.input.frame(1), inp2 = np === 2 ? (sicsBot ? sicsBot(inst) : SIC.input.frame(2)) : null;
        try { inst.update(inp, inp2); } catch (e) { crash(e); return; }
      }
      if (inst.over) { gameOver(); return; }
      if ((hudN++ & 7) === 0) hud();
    } else SIC.input.clearEdges();
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    acc += Math.min(100, ts - lastTs); lastTs = ts;
    var n = 0; while (acc >= STEP && n < 5) { acc -= STEP; n++; tick(); }
    if (view === 'play' && inst && cx) { try { var hdOn = !!(SIC.hd && SIC.hd.on()), kk = hdOn ? SIC.hd.K : 1;                       // 0.15.3: HD draws the same game at 4x through SIC.hd
      if (canvas.width !== W * kk) { canvas.width = W * kk; canvas.height = H * kk; }
      cx.setTransform(kk, 0, 0, kk, 0, 0); cx.imageSmoothingEnabled = false;
      inst.draw(hdOn ? SIC.hd.wrap(cx) : cx);
      cx.setTransform(1, 0, 0, 1, 0, 0); if (SIC.gfx) SIC.gfx.post(cx); } catch (e) { crash(e); } }
  }
  function restTick() {
    if (!root) return;
    var el = root.querySelector('[data-rest]'), left = 0, duo = false;
    try { duo = !!appState.duoMode; left = duo ? Math.min(restRemaining('batman'), restRemaining('robin')) : restRemaining('batman'); } catch (e) {}
    el.classList.toggle('hidden', !(left > 0)); el.classList.toggle('duo', duo);
    if (left > 0) el.querySelector('[data-time]').textContent = SIC.rest.clock(left);
  }

  // ------------------------------------------------------------------ open / close
  function isOpen() { return !!root && !root.classList.contains('hidden'); }
  function open(o) {
    if (!unlocked()) return false;
    build();
    if (isOpen()) return true;
    try { var ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur(); } catch (e) {}
    root.classList.remove('hidden'); void root.offsetWidth; root.classList.add('sic-arc-in');
    SIC.input.push(inCtx); SIC.input.clearEdges();
    muteIcon();
    if (game && inst && state !== 'over') { state = 'pause'; pmenu = 0; setView('play'); showMsg('pause'); }
    else { if (state === 'over') { game = null; inst = null; showMsg(null); } state = 'idle'; setView('shelf'); select(sel, false, true); setTimeout(function () { if (isOpen() && view === 'shelf') select(sel, true, true); }, 30); }
    lastTs = 0; acc = 0; if (!raf) raf = requestAnimationFrame(frame);
    restTick(); clearInterval(restTimer); restTimer = setInterval(restTick, 250);
    SIC.emit('retro:open', !!(o && o.auto));
    if (SIC.retronet) SIC.retronet.render();
    return true;
  }
  function close() {
    saveRun();
    if (!isOpen()) return;
    if (state === 'arrange') arrange(false);
    if (netx) leaveMatch('closed');                                            // closing the handheld leaves a game played together (the other phone is told)
    else if (view === 'play' && state === 'run') { state = 'pause'; pmenu = 0; showMsg('pause'); }
    if (sicsBot && view === 'play') { sicsBot = null; toShelf(); }              // (v0.16.0) Sics leaves the game when the handheld closes
    root.classList.remove('sic-arc-in'); root.classList.add('hidden');
    SIC.input.pop(inCtx); SIC.input.players(1); if (raf) { cancelAnimationFrame(raf); raf = 0; } clearInterval(restTimer); restTimer = 0;
    SIC.emit('retro:close');
  }

  // ------------------------------------------------------------------ the rest hooks
  function restOk() {                                      // solo: you are resting; Duo: BOTH lifters are resting
    try { return appState.duoMode ? SIC.duo.bothResting() : restRemaining('batman') > 0; } catch (e) { return false; }
  }
  var _tsd = window.toggleSetDone;
  window.toggleSetDone = function (ei, si) {
    var r = _tsd.apply(this, arguments);
    try {
      var L = SIC.flow && SIC.flow.last && SIC.flow.last();
      if (unlocked() && SIC.cfg.get('retroAuto') !== false && L && L.logged && L.ei === ei && L.si === si && L.role !== 'open' && !document.hidden && !(SIC.float && SIC.float.isOn())) {
        setTimeout(function () { if (!isOpen() && restOk()) open({ auto: true }); }, 280);
      }
    } catch (e) { SIC.err(e, 'retro after set'); }
    return r;
  };
  var _trca = window.triggerRestCompletionAlert;
  window.triggerRestCompletionAlert = function () {
    var r = _trca.apply(this, arguments);
    try { if (isOpen()) close(); } catch (e) { SIC.err(e, 'retro rest over'); }       // the game keeps its place, paused
    return r;
  };
  window.addEventListener('resize', function () { if (isOpen()) fit(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && isOpen() && !netx) pauseGame(); else if (document.hidden) saveRun(); });
  window.addEventListener('pagehide', saveRun);
  SIC.on('input:kind', function () { if (isOpen()) { controls(); legend(); } });
  SIC.on('input:pad', function () { if (isOpen()) { controls(); legend(); } });
  SIC.on('cfg:retroControls', function () { if (isOpen()) controls(); });
  SIC.on('cfg:retroBtn', syncButton);

  // ------------------------------------------------------------------ unlocking, settings
  function unlock() { SIC.cfg.set('retroUnlocked', true); SIC.cfg.set('retroBtn', true); syncButton(); SIC.emit('retro:unlock'); }
  function lock() { close(); SIC.cfg.set('retroUnlocked', false); syncButton(); SIC.emit('retro:lock'); }
  function scoreRows() {
    return games().map(function (g) { var s = scores()[g.id], sh = SIC.sicshi ? SIC.sicshi.get(g.id) : 0; return '<div class="sic-sc"><span>' + h(g.title) + '</span><b>' + (s ? s : '–') + (sh ? ' <small class="muted">Sics ' + sh + '</small>' : '') + '</b></div>'; }).join('');
  }
  SIC.settings.group({ id: 'retro', page: 'extras', title: 'Retro Rest', icon: 'fa-gamepad', show: unlocked, rows: [
    { key: 'retroBtn', type: 'toggle', label: 'Handheld button in the top bar', def: true, help: 'Opens the cartridges any time, rest or no rest. A game you left carries on where it was.' },
    { key: 'retroAuto', type: 'toggle', label: 'Cartridges after every set', def: true, help: 'Log a set: the screen blurs, the rest timer starts and the cartridges come up. In Duo mode they come up once both of you are resting. The game pauses when the rest is over.' },
    { key: 'retroPlayers', type: 'select', label: 'Players', def: 'auto', help: 'Two players share the screen at the same time (the left pad and WASD + Space are player 1, the right pad and the arrow keys + Enter player 2; two controllers work too). Auto = two while Duo mode is on, one otherwise; pick 1 or 2 to override it either way.', options: [['auto', 'Auto'], ['1', '1 player'], ['2', '2 players']] },
    { key: 'retroNet', type: 'toggle', label: 'Play together over the link', def: true, help: 'While you are linked to another phone that has Retro Rest too, the shelf offers a game with them and they can invite you. Both phones run the same game and swap only buttons, so it needs a steady link; the game never pauses, and it ends if either of you leaves, closes the handheld (a finished rest does that), or the link drops.' },
    { key: 'retroSound', type: 'toggle', label: 'Game sounds', def: true, help: 'Follows the master sound switch too.' },
    { key: 'retroBtnSize', type: 'select', label: 'Size of the on-screen buttons', def: 'normal', help: 'Bigger or smaller touch buttons in every game. To move a group of buttons or size it by itself, pause a game and pick Arrange buttons: each game keeps its own places.', options: [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['huge', 'Huge']] },
    { key: 'retroControls', type: 'select', label: 'On-screen controls', def: 'auto', help: 'Auto hides the touch buttons while a controller is in use. A keyboard or controller works either way, and its button pictures replace the A / B letters when it is connected.', options: [['auto', 'Auto'], ['always', 'Always'], ['never', 'Never']] },
    { type: 'html', id: 'retroscores', label: 'Best scores', help: 'high scores reset', html: function () { return '<div class="text-xs font-bold mb-1">Best scores</div><div class="sic-scores" data-sc>' + scoreRows() + '</div><button type="button" class="themed-input border rounded-lg px-3 py-1.5 text-[11px] font-black mt-2" data-rs>Reset scores</button>'; },
      bind: function (el) { var b = el.querySelector('[data-rs]'); if (b) b.addEventListener('click', function () { clearScores(); el.querySelector('[data-sc]').innerHTML = scoreRows(); }); } },
    { id: 'retrolock', type: 'button', label: 'Lock Retro Rest again', help: 'Hides the handheld button and this section. /retrorest in the console brings it back.', btn: 'Lock' }
  ] });
  SIC.settings.action('retrolock', function () { lock(); if (typeof toggleSettingsModal === 'function' && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); SIC.toast('Retro Rest locked'); });

  SIC.console.register('retrorest', { usage: '/retrorest', help: 'Retro Rest: the handheld and its games (/retrorest off locks it again)', hidden: function () { return !unlocked(); }, run: function (a) {
    if (/^(off|lock)$/i.test(a)) { if (!unlocked()) return 'Retro Rest is not unlocked.'; lock(); return 'Retro Rest locked again.'; }
    if (unlocked()) return 'Retro Rest is already unlocked. The handheld is in the top bar (Settings > Retro Rest has the switches). /retrorest off locks it again.';
    unlock();
    return 'Retro Rest unlocked! The handheld button is in the top bar. Log a set and the cartridges come up while you rest. Settings > Retro Rest has the switches.';
  } });
  SIC.ready(function () { syncButton(); });

  // a game played together: sic-retronet.js has the seed and the engine (net = { seed, attach(inst, rng), step(neutral), tag(i), partner(), youText(), stalledMs(), resultText(w), overItems(), overNote(), overChoose(i), over(), leave(why) })
  function playNet(id, net) {
    var i = games().map(function (g) { return g.id; }).indexOf(id);
    if (i < 0 || !unlocked()) return false;
    build();
    if (!isOpen()) open({ net: true });
    return play(i, { net: net });
  }
  function netEnded() {                                                        // the other phone left, the link dropped or the games drifted apart: back to the cartridges
    if (!netx) return;
    netx = null;
    if (isOpen()) toShelf(); else { game = null; inst = null; state = 'idle'; }
  }
  function refresh() {                                                         // something about the other phone changed: redraw what shows it
    if (!isOpen()) return;
    if (view === 'shelf') { if (SIC.retronet) SIC.retronet.render(); }
    else if (view === 'play' && state === 'over' && netx) showMsg('over');
    legend();
  }
  SIC.retro = { unlocked: unlocked, unlock: unlock, lock: lock, open: open, close: close, isOpen: isOpen, play: function (id) { var i = games().map(function (g) { return g.id; }).indexOf(id); if (i >= 0) play(i); return i >= 0; }, pause: pauseGame, resume: resume,
    playNet: playNet, netEnded: netEnded, refresh: refresh, netActive: function () { return !!netx; }, arrange: arrange,
    best: function (id) { return scores()[id] || 0; },
    _inst: function () { return inst; },
    status: function () { return { view: view, state: state, game: game && game.id, sel: sel, crashed: crashed, players: np, net: !!netx, sics: !!sicsBot }; },
    playWithSics: function (id, bot) { var i = games().map(function (g) { return g.id; }).indexOf(id); if (i < 0 || !bot) return false; if (!isOpen()) open(); return play(i, { sics: bot }); }, playersFor: playersFor, inst: function () { return inst; }, sfx: sfx, step: function (n) { var k; for (k = 0; k < (n || 1); k++) tick(); if (view === 'play' && inst) inst.draw(cx); }, select: select };
})();
