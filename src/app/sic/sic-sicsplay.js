/* ============================================================================================
   Sics plays Retro Rest (v0.16.0)
     - Ask him to play ("wanna play?", "play with me", "be player two") while Retro Rest is open and he joins your game as player 2, the pink
       one, on the two-player cartridges (Flyweight, Cross Trainer, Cheat Day, Snake, Trophy Climb). Mid-run he waits and takes the next one.
       On a one-player cartridge he picks a two-player one. He is good, not perfect.
     - Lose very early and he may tease you a little. Lose to him and he will mention it.
   SIC.sicsplay: join(gameId) stop() playing() bot(id) _bots
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.games || !SIC.games.kit) return;
  var K = SIC.games.kit, W = K.W, H = K.H, mem = {}, pending = null, playing = null, startedAt = 0, lastQuip = 0;
  function F() { return { held: { up: false, down: false, left: false, right: false, a: false, b: false }, pressed: { up: false, down: false, left: false, right: false, a: false, b: false } }; }
  function rnd() { return Math.random(); }

  // ------------------------------------------------------------------ the five players
  var BOTS = {};
  BOTS.flyweight = function (inst) {                                               // tries both (flap now / not now) a second ahead, flying on by feel, and keeps the better
    var st = inst.state(), S = st.S, b = st.B[1], f = F(), GH = 20, BH = 10, BW = 15, PW = 24, HZ = 44;
    if (!S.started || b.dead) return f;
    if (mem.daze > 0) { mem.daze--; return f; }
    if (rnd() < 0.0008) mem.daze = 10 + Math.floor(rnd() * 8);                   // even robots blink
    function next(k) { var j, p; for (j = 0; j < S.pipes.length; j++) { p = S.pipes[j]; if (p.x - S.speed * k + PW >= b.x) return p; } return null; }
    function roll(first) {                                                         // score: how long he lasts, then how close he stays to the middle of the next gap
      var y = b.y, vy = b.vy, k, j, p, px, top, nx, off = 0, mid;
      for (k = 1; k <= HZ; k++) {
        nx = next(k); mid = nx ? nx.top + nx.gap / 2 : H * 0.42;
        if (k === 1 ? first : y + BH > (nx ? nx.top + nx.gap - 9 : H * 0.55) && vy >= 0) vy = -3.0;
        vy = Math.min(4, vy + 0.2); y += vy; if (y < 0) { y = 0; if (vy < 0) vy = 0; }
        off += Math.abs(y + BH / 2 - mid);
        if (y + BH >= H - GH) return k * 1000 - off / k;
        top = y + 2;
        for (j = 0; j < S.pipes.length; j++) {
          p = S.pipes[j]; px = p.x - S.speed * k;
          if (b.x + 2 < px + PW && b.x + 2 + BW - 4 > px && (top < p.top || top + BH - 3 > p.top + p.gap)) return k * 1000 - off / k;
        }
      }
      return (HZ + 1) * 1000 - off / HZ;
    }
    if (roll(true) > roll(false)) f.pressed.a = true;
    return f;
  };
  BOTS.snake = function (inst) {                                                    // the shortest safe way to the food, and never into a dead end
    var st = inst.state(), S = st.S, sn = st.SN[1], o = st.SN[0], f = F(), COLS = 20, ROWS = 28;
    if (sn.dead || sn.dying || sn.q.length) return f;
    var hd = sn.body[0], key = hd.x + ',' + hd.y + ',' + sn.dir.x + ',' + sn.dir.y + ',' + S.foods; if (mem.key === key) return f; mem.key = key;
    var block = {}, i, D = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];
    for (i = 0; i < sn.body.length - 1; i++) block[sn.body[i].x + ',' + sn.body[i].y] = 1;
    if (!o.dead) { for (i = 0; i < o.body.length - (o.dying ? 0 : 1); i++) block[o.body[i].x + ',' + o.body[i].y] = 1; if (!o.dying) D.forEach(function (d) { block[(o.body[0].x + d[1]) + ',' + (o.body[0].y + d[2])] = 2; }); }
    function free(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && !block[x + ',' + y]; }
    function room(x, y, cap) { var seen = {}, qq = [[x, y]], n = 0; seen[x + ',' + y] = 1; while (qq.length && n < cap) { var c = qq.shift(); n++; D.forEach(function (d) { var nx = c[0] + d[1], ny = c[1] + d[2], k = nx + ',' + ny; if (!seen[k] && free(nx, ny)) { seen[k] = 1; qq.push([nx, ny]); } }); } return n; }
    var tgt = S.bonus && !S.bonus.pending && S.bonus.x >= 0 ? S.bonus : S.food, opts = [];
    D.forEach(function (d) {
      if (d[1] === -sn.dir.x && d[2] === -sn.dir.y) return;
      var nx = hd.x + d[1], ny = hd.y + d[2]; if (!free(nx, ny)) return;
      var r = room(nx, ny, sn.body.length + 6), dist = tgt ? Math.abs(tgt.x - nx) + Math.abs(tgt.y - ny) : 0;
      opts.push({ d: d[0], ok: r >= sn.body.length + 2, r: r, dist: dist, same: d[1] === sn.dir.x && d[2] === sn.dir.y });
    });
    if (!opts.length) return f;
    opts.sort(function (a, b) { return (b.ok - a.ok) || (a.dist - b.dist) || (b.r - a.r) || (b.same - a.same); });
    var pick = opts[0]; if (opts.length > 1 && opts[1].ok && rnd() < 0.04) pick = opts[1];       // a sloppy turn now and then
    if (!pick.same) f.pressed[pick.d] = true;
    return f;
  };
  BOTS.cheatday = function (inst) {                                                 // keep firing, slide under a target, sidestep anything falling on him
    var st = inst.state(), S = st.S, p = st.PL[1], f = F();
    if (p.out || p.dying) return f;
    f.held.a = true;
    var cx = p.x + 5.5, push = 0, goal = cx, i, e, b, best = null, bd = 1e9;
    for (i = 0; i < st.eb.length; i++) { b = st.eb[i]; if (p.y - b.y < 52 && p.y - b.y > -4 && Math.abs(b.x + 1.5 - cx) < 11) push += b.x + 1.5 < cx ? 1 : -1; }
    for (i = 0; i < S.enemies.length; i++) { e = S.enemies[i]; if (e.state === 'dive' && e.y > p.y - 46 && e.y < p.y + 12 && Math.abs(e.x + 5 - cx) < 17) push += e.x + 5 < cx ? 1 : -1; }
    if (push && rnd() > 0.06) goal = cx + (push > 0 ? 30 : -30);
    else {
      for (i = 0; i < S.enemies.length; i++) { e = S.enemies[i]; var d = Math.abs(e.x + 5 - cx) + (e.state === 'dive' ? -20 : 0) + Math.abs(e.x + 5 - (st.PL[0].x + 5.5)) * 0.15; if (d < bd) { bd = d; best = e; } }
      if (best) goal = best.x + 5;
    }
    if (goal > cx + 2) f.held.right = true; else if (goal < cx - 2) f.held.left = true;
    return f;
  };
  BOTS.crosstrainer = function (inst) {                                             // hop up when the next row is safe for a moment, wait when it is not
    var st = inst.state(), S = st.S, p = st.PL[1], L = st.lanes, f = F(), T = 16, SLOTS = [1, 3, 5, 7, 9];
    if (p.out || p.dead || S.ready > 0) return f;
    if (mem.cool > 0) { mem.cool--; return f; }
    function slotOk(x) { var col = Math.round(x / T), k = SLOTS.indexOf(col); return k >= 0 && !S.slots[k] && Math.abs(x - col * T) <= 6; }
    function safe(row, x) {
      if (row < 0 || row > 13 || x < 0 || x > W - T) return false;
      var l = L[row], k, j, it, ix;
      if (l.kind === 'goal') return slotOk(x);
      if (l.kind === 'road') { for (k = 0; k <= 16; k++) for (j = 0; j < l.items.length; j++) { it = l.items[j]; ix = it.x + l.v * k; if (x + 13 > ix + 1 && x + 3 < ix + it.w - 1) return false; } return true; }
      if (l.kind === 'pool') { var cx = x + T / 2; for (j = 0; j < l.items.length; j++) { it = l.items[j]; if (cx >= it.x + 4 && cx <= it.x + it.w - 4) { var end = x + l.v * 30; return end > -2 && end < W - T + 2; } } return false; }
      return true;
    }
    var here = safe(p.row, p.x), mv = null;
    if (safe(p.row - 1, p.x) && (rnd() > 0.03)) mv = 'up';
    else if (!here || (p.row === 1 && !slotOk(p.x))) {
      var l1 = safe(p.row, p.x - T), r1 = safe(p.row, p.x + T), up1 = safe(p.row - 1, p.x - T), up2 = safe(p.row - 1, p.x + T);
      if (!here) mv = l1 ? 'left' : r1 ? 'right' : safe(p.row + 1, p.x) ? 'down' : null;
      else if (p.row === 1) mv = up1 ? 'left' : up2 ? 'right' : null;
    }
    if (mv) { f.pressed[mv] = true; mem.cool = 5; }
    return f;
  };
  BOTS.trophyclimb = function (inst) {                                              // to the nearest ladder up, jumping the plates rolling at him
    var st = inst.state(), S = st.S, p = st.PL[1], f = F(), FY = K.FY, LX = K.LADDER_X, i, q;
    if (p.out || p.dying > 0 || S.ready > 0) return f;
    if (p.climb) { f.held.up = true; return f; }
    if (p.air) return f;
    for (i = 0; i < st.plates.length; i++) {
      q = st.plates[i]; if (q.f !== p.f) continue;
      var rel = q.x - p.x, coming = (rel > 0 && q.v < 0) || (rel < 0 && q.v > 0);
      if (coming && Math.abs(rel) < 15 + Math.abs(q.v) * 2 && Math.abs(rel) > 3 && rnd() > 0.04) { f.pressed.a = true; return f; }
    }
    var tx;
    if (p.f >= 5) tx = 76;
    else { var a = LX[p.f][0], b = LX[p.f][1]; tx = Math.abs(a - p.x) <= Math.abs(b - p.x) ? a : b; }
    if (p.f < 5 && Math.abs(tx - p.x) <= 3) { f.held.up = true; return f; }
    if (tx > p.x + 1) f.held.right = true; else if (tx < p.x - 1) f.held.left = true;
    return f;
  };
  var IDLE = F();
  function bot(id) { var fn = BOTS[id]; if (!fn) return null; return function (inst) { try { return fn(inst) || IDLE; } catch (e) { return IDLE; } }; }

  // ------------------------------------------------------------------ joining
  function gameById(id) { return (SIC.games.list || []).filter(function (g) { return g.id === id; })[0] || null; }
  function canPlay(id) { var g = gameById(id); return !!(g && typeof g.make2 === 'function' && BOTS[id]); }
  function title(id) { var g = gameById(id); return g ? g.title : id; }
  function start(id) {
    var R = SIC.retro; if (!R) return false;
    mem = {}; playing = id;
    var ok = R.playWithSics ? R.playWithSics(id, bot(id)) : false;
    if (!ok) { playing = null; return false; }
    SIC.emit('sicsplay:start', id); gaming(true);
    return true;
  }
  function join(want) {
    var R = SIC.retro; if (!R || !R.unlocked || !R.unlocked()) return { ok: false, error: 'Retro Rest is not unlocked on this phone.' };
    var st = R.status ? R.status() : {}, id = want && canPlay(want) ? want : st.game && canPlay(st.game) ? st.game : null, swapped = false;
    if (!id) { id = canPlay('snake') ? 'snake' : Object.keys(BOTS).filter(canPlay)[0]; swapped = !!st.game; }
    if (!id) return { ok: false, error: 'No two-player cartridge here.' };
    if (!R.isOpen()) R.open();
    if (st.view === 'play' && st.state === 'run' && st.game && !st.sics && !st.net && !swapped) { pending = id; return { ok: true, waiting: true, game: title(id), note: 'They are mid-run: you take the next one. You join automatically, as player 2, the moment this run ends.' }; }
    setTimeout(function () { start(id); }, 900);
    return { ok: true, game: title(id), swapped: swapped, note: 'You join as player 2 (the pink one) a second after your reply' + (swapped ? ', on ' + title(id) + ' because their cartridge is one-player' : '') + '.' };
  }
  function stop() { pending = null; if (playing) { playing = null; gaming(false); } }
  function gaming(on) { var d = document.getElementById('sicCoach'); if (d) d.classList.toggle('sic-gaming', !!on); }

  // ------------------------------------------------------------------ what he says
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  var EARLY = ['That was quick. My boot sequence takes longer than that.', 'Bold strategy. Losing fast saves time.', 'I\'ve seen loading screens last longer.', 'Was that a warm-up set?',
    'Even my cooling fan lasted longer than that.', 'Respectfully: yikes.', 'You rested harder than you played.', 'Speedrun of losing. Impressive, in a way.', 'I blinked. Was that the whole game?'];
  var I_WON = ['GG. I\'d let you win, but I\'m not programmed to lie.', 'Player two takes it. Write that down.', 'Good game. My servos barely warmed up.', 'Another one for the robot.'];
  var YOU_WON = ['Fine. You win this one. My frame rate dipped.', 'Okay, that was good. Rematch.', 'Lag. Definitely lag. Rematch.', 'Respect. Run it back.'];
  var TIE = ['A tie. Neither of us is happy about that.', 'Dead even. Again.'];
  function quip(t) {
    if (Date.now() - lastQuip < 8000) return; lastQuip = Date.now();
    try { if (SIC.coach && SIC.coach.status().shown && !SIC.coach.status().guiding) SIC.coach.say(t, {}); } catch (e) {}
    try { if (SIC.voice && SIC.voice.live && SIC.voice.live() && SIC.cfg.get('voiceOut') !== false) SIC.voice.speak(t); } catch (e) {}
  }
  SIC.on('retro:play', function (id, np, info) { startedAt = Date.now(); if (!(info && info.sics)) { if (playing) { playing = null; gaming(false); } } });
  SIC.on('retro:over', function (id, score, info) {
    info = info || {};
    if (pending) { var g = pending; pending = null; quip(pick(['My turn. Scoot over.', 'Alright. I\'m in. Player two.', 'Move over. Watch and learn.'])); setTimeout(function () { start(g); }, 1700); return; }
    if (info.sics && info.scores) { var w = info.winner; setTimeout(function () { quip(w === 2 ? pick(I_WON) : w === 1 ? pick(YOU_WON) : pick(TIE)); }, 700); return; }
    var secs = (Date.now() - startedAt) / 1000;
    if (!info.two && (secs < 18 || !score) && (rnd() < 0.75 || window.__SIC_QUIPS__)) setTimeout(function () { quip(pick(EARLY)); }, 600);
  });
  SIC.on('retro:close', stop);

  // asked in his chat (no Smart Sics needed): only while Retro Rest is open
  var ASK = /\b(play with me|wanna play|want to play|you (?:wanna|want to) play|play (?:me|a game with me|together|against me)|join (?:me|in|my game)|be (?:player )?(?:2|two)|player (?:2|two)|1v1|one v one|versus me|vs me|race me|can you play|let'?s play|your turn)\b/;
  SIC.ready(function () {
    if (!SIC.coach || !SIC.coach.addIntent) return;
    SIC.coach.addIntent({ id: 'sicsplay', re: { test: function (q) { return !!(SIC.retro && SIC.retro.isOpen && SIC.retro.isOpen()) && ASK.test(q); } }, run: function () {
      var r = join();
      if (!r.ok) return { say: r.error || 'Not right now.' };
      return { say: r.waiting ? pick(['Finish your run. I\'ve got next.', 'After this one. I\'m warming up my thumbs. I don\'t have thumbs.']) : r.swapped ? 'That one\'s solo. ' + r.game + '. Me, player two. Go.' : pick(['Me? ...Fine. Scoot over.', 'Oh, it\'s on.', 'Player two, reporting for duty.']) };
    } }, 'help');
  });

  SIC.sicsplay = { join: join, stop: stop, playing: function () { return playing; }, waiting: function () { return pending; }, canPlay: canPlay, bot: bot, _bots: BOTS, _mem: function () { return mem; } };
})();

// ------------------------------------------------------------------ 0.17.0: Sics's own high scores. Suspiciously good, always ending in 6. Beat one and he "practises" overnight.
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  SIC.cfg.def('sicsHi', {});
  var BASE = { flyweight: 36, snake: 266, crosstrainer: 596, cheatday: 1506, trophyclimb: 1306 };
  // 0.19.0: his first score on a game is set from YOUR best there (a little ahead of it, so it can be beaten), or from what a decent first try scores.
  // Before, every game he had no number for showed 606, even ones where 28 is a good score.
  var FIRST = { sicsvs: 46, flyweight: 16, snake: 126, crosstrainer: 236, cheatday: 506, trophyclimb: 406, shakeup: 236, hardhat: 156, gophergarage: 206, kettlecircus: 136,
    plateplanner: 236, perfectrep: 176, jumpropejam: 156, waterworks: 356, shieldwall: 226, treadmilldash: 46, gymrush: 76, stepclass: 166, beatpads: 196, chaincrawler: 456, mazemunch: 806, platepong: 56, orbslink: 186, brickbreaker: 306 };
  function yours(id) { try { return SIC.retro && SIC.retro.best ? SIC.retro.best(id) || 0 : 0; } catch (e) { return 0; } }
  function first(id) { var y = yours(id); return y > 0 ? end6(Math.max(y * 1.1, y + 4)) : (FIRST[id] || 96); }
  function end6(x) { x = Math.ceil(x); var r = x - (x % 10) + 6; return r < x ? r + 10 : r; }
  function today() { return SIC.today(); }
  function all() { var o = SIC.cfg.get('sicsHi'); return o && typeof o === 'object' ? o : {}; }
  function get(id) {
    var o = all(), e = o[id];
    if (!e) { e = { s: first(id) }; o[id] = e; SIC.cfg.set('sicsHi', o); return e.s; }
    if (e.beat && e.beat < today()) {                                   // the day after you beat him, he has practised
      e = { s: end6(Math.max(e.s, e.you || 0) * 1.12 + 4) }; o[id] = e; SIC.cfg.set('sicsHi', o);
    }
    return e.s;
  }
  function beat(id, score) {
    var o = all(), cur = get(id);
    if (!(score > cur)) return false;
    o[id] = { s: cur, beat: (o[id] && o[id].beat) || today(), you: Math.max(score, (o[id] && o[id].you) || 0) }; SIC.cfg.set('sicsHi', o);
    return true;
  }
  var LINES = ['You beat my {s}. I was... letting you win. Obviously.', 'My {s}, gone. I\'ll be practising tonight. Don\'t wait up.', 'That was my score. Was. I\'m filing a complaint with myself.', '{s}? Beaten? Fine. Fine! Rematch tomorrow.'];
  SIC.on('retro:over', function (id, score, info) {
    if (!id || (info && info.two)) return;
    var s = get(id);
    if (beat(id, score) && SIC.quip) SIC.quip(LINES[Math.floor(Math.random() * LINES.length)].replace('{s}', s));
  });
  SIC.sicshi = { get: get, beat: beat, all: all, base: BASE, end6: end6 };
})();

// ------------------------------------------------------------------ 0.19.0: Sics keeps out of the way while you play (Corey: "he should take care to not block the screen")
// The moment a game starts he flies to the biggest free spot around the game screen (between it and the buttons, above it, or beside it), shrinks to fit,
// and stays there until the game screen closes. His lines go beside him there. Dragging him yourself still works (he stays where you put him).
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var SW = 84, SH = 102, P = { on: false, t: 0 };
  function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }
  function spot() {
    var root = document.getElementById('sicArcade'), cv = root && root.querySelector('[data-cv]'); if (!cv || !vis(cv)) return null;
    var vw = window.innerWidth, vh = window.innerHeight, c = cv.getBoundingClientRect(), hud = root.querySelector('.sic-hud'), pad = root.querySelector('[data-touch]'), leg = root.querySelector('[data-legend]');
    var hb = hud && vis(hud) ? hud.getBoundingClientRect().bottom : 56, low = vh;
    if (pad && vis(pad)) low = pad.getBoundingClientRect().top; else if (leg && vis(leg)) low = leg.getBoundingClientRect().top;
    var C = [{ x0: 0, y0: c.bottom + 4, x1: vw, y1: low - 4, at: 'end' }, { x0: 0, y0: hb + 2, x1: vw, y1: c.top - 4, at: 'end' },
             { x0: 0, y0: c.top, x1: c.left - 4, y1: c.bottom, at: 'mid' }, { x0: c.right + 4, y0: c.top, x1: vw, y1: c.bottom, at: 'mid' }], best = null;
    C.forEach(function (r) { var w = r.x1 - r.x0, h = r.y1 - r.y0; if (w <= 0 || h <= 0) return; r.k = Math.min(1, w / SW, h / SH); if (!best || r.k > best.k) best = r; });
    if (!best || best.k < 0.4) return { x: 4, y: 2, k: 0.42, corner: true };                 // nowhere roomy: a small Sics in the top corner, over the title
    var k = Math.min(0.85, best.k), x = best.at === 'end' ? best.x1 - SW * k - 8 : best.x0 + (best.x1 - best.x0 - SW * k) / 2, y = best.y0 + (best.y1 - best.y0 - SH * k) / 2;
    return { x: Math.round(x), y: Math.round(y), k: k };
  }
  function apply() { if (!P.on || !SIC.coach || !SIC.coach.parkAt) return; var s = spot(); if (s) SIC.coach.parkAt(s.x, s.y, s.k); }
  function playing() { try { return !!(SIC.retro && SIC.retro.isOpen() && SIC.retro.status && SIC.retro.status().view === 'play'); } catch (e) { return false; } }
  function stop() { if (!P.on) return; P.on = false; clearInterval(P.t); if (SIC.coach && SIC.coach.parked && SIC.coach.parked()) SIC.coach.unparkGame(); }
  function start() { P.on = true; clearInterval(P.t); setTimeout(apply, 250); P.t = setInterval(function () { if (!playing()) stop(); }, 600); }
  SIC.on('retro:play', start);
  SIC.on('retro:close', stop);
  window.addEventListener('resize', function () { if (P.on) setTimeout(apply, 200); });
  SIC.gamePark = { spot: spot, apply: apply, on: function () { return P.on; }, stop: stop };
})();
