/* ============================================================================================
   SIC lockstep (v0.11.2 work): two phones, ONE game. Pure JS (loads in Node for tests), no DOM, no network of its own.
   Both phones run the very same game from the same seed and swap only BUTTONS. A game tick is run only when both players' buttons for that
   tick are known, so the two copies can never disagree about what happened (nothing but the buttons ever crosses the link).
     - input delay: the buttons I press now are used for tick (now + delay), so the other phone has the time it takes a message to travel
       (delay 3 = 50 ms at 60 ticks a second). The first `delay` ticks are empty on both phones, so the game starts at once.
     - a tick waits for the other phone's buttons (a slow moment on either phone slows BOTH games a little; nothing is skipped or guessed)
     - drift check: every `hashEvery` ticks each phone sends a fingerprint of its whole game; two different fingerprints for the same tick
       end the match ('desync') instead of letting two different games carry on
   SICLOCK.pack(frame)    SIC.input frame ({ held, pressed }) -> a 16 bit number (bits 0-7 held, 8-15 pressed: up down left right a b x y)
   SICLOCK.unpack(mask)   -> a frame ({ held, pressed } with every action the games can ask for)
   SICLOCK.fnv(text)      -> 32 bit fingerprint of a text
   SICLOCK.create({ me, delay, hashEvery, id, send(msg), update(mask0, mask1), hash(), now(), onEnd(why) }) -> engine
     me      0 or 1: which player this phone is (player 0 is the one that asked; the other phone is the other player)
     update  runs ONE tick of the game with the buttons of player 0 and player 1
     hash    a fingerprint (number) of the whole game right now
   engine.step(mask)      one 60 Hz beat: runs the game forward when it can (up to 2 ticks when it is behind), then schedules my buttons; returns ticks run
                          (mask = the 16 bit buttons, or a function that returns them: it is only called when the buttons are really taken)
   engine.recv(msg)       the other phone's { op:'in' | 'hs' } messages (already checked by SICPROTO)
   engine.tick            ticks run so far            engine.ended   '' or why it ended ('desync' | 'bad' | 'dropped' | 'left' | 'over')
   engine.stalledMs()     how long since the game last moved (the screen says "Waiting for ..." when this is long)
   ============================================================================================ */
(function (root) {
  'use strict';
  var BTN = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y'], ALL = BTN.concat(['start', 'select', 'back']);

  function pack(f) {
    var m = 0, i;
    if (!f) return 0;
    for (i = 0; i < 8; i++) { if (f.held && f.held[BTN[i]]) m |= 1 << i; if (f.pressed && f.pressed[BTN[i]]) m |= 1 << (8 + i); }
    return m;
  }
  function unpack(m) {
    var f = { held: {}, pressed: {} }, i;
    m = (m | 0) & 0xffff;
    for (i = 0; i < ALL.length; i++) { f.held[ALL[i]] = i < 8 && (m & (1 << i)) !== 0; f.pressed[ALL[i]] = i < 8 && (m & (1 << (8 + i))) !== 0; }
    return f;
  }
  function fnv(s) {
    var h = 0x811c9dc5, i;
    s = String(s);
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function int(v, lo, hi, d) { var x = typeof v === 'number' ? v : parseFloat(v); if (!isFinite(x)) return d; x = Math.floor(x); return x < lo ? lo : x > hi ? hi : x; }

  function create(o) {
    var D = int(o.delay, 1, 8, 3), me = o.me === 1 ? 1 : 0, other = 1 - me, every = int(o.hashEvery, 1, 100000, 60);
    var now = o.now || function () { return Date.now(); };
    var IN = [{}, {}], tick = 0, sched = D, recvNext = D, mineH = {}, theirH = {}, ended = '', lastAdv = now(), msgsOut = 0, msgsIn = 0, k;
    for (k = 0; k < D; k++) { IN[0][k] = 0; IN[1][k] = 0; }                      // the first ticks are empty on both phones: nobody has to wait for anybody to begin

    function end(why) { if (ended) return; ended = why || 'over'; try { if (o.onEnd) o.onEnd(ended); } catch (e) { /* the screen's problem, not the game's */ } }
    function out(msg) { msg.t = 'rr'; msg.id = o.id || ''; msgsOut++; if (o.send && o.send(msg) === false) end('dropped'); }
    function compare(at) {
      var a = mineH[at], b = theirH[at];
      if (a === undefined || b === undefined) return;
      delete mineH[at]; delete theirH[at];
      if (a !== b) end('desync');
    }
    function ready(t) { return IN[0][t] !== undefined && IN[1][t] !== undefined; }

    var E = {
      delay: D, me: me,
      get tick() { return tick; }, get ended() { return ended; },
      ahead: function () { return recvNext - tick; },                              // the other phone's buttons I have not used yet
      stalledMs: function () { return now() - lastAdv; },
      stats: function () { return { tick: tick, sched: sched, recvNext: recvNext, out: msgsOut, inn: msgsIn }; },
      end: end,
      // my buttons for tick `sched` (never more than `delay` ticks ahead of the game); false = not taken (the window is full or the match is over)
      sample: function (mask) {
        if (ended || sched - tick >= D) return false;
        mask = (mask | 0) & 0xffff;
        IN[me][sched] = mask;
        out({ op: 'in', k: sched, m: [mask] });
        sched++;
        return true;
      },
      recv: function (m) {
        var i;
        if (ended || !m) return;
        msgsIn++;
        if (m.op === 'in') {
          if (!Array.isArray(m.m) || m.k !== recvNext || recvNext - tick > 16 * D) { end('bad'); return; }   // (ticks arrive in order on this channel: anything else is a broken or hostile phone)
          for (i = 0; i < m.m.length; i++) IN[other][recvNext++] = (m.m[i] | 0) & 0xffff;
        } else if (m.op === 'hs') {
          if (typeof m.k !== 'number' || typeof m.h !== 'number') return;
          theirH[m.k] = m.h >>> 0; compare(m.k);
          if (m.k < tick - every * 4) delete theirH[m.k];
        }
      },
      // run the game while both phones' buttons for the next tick are in (at most `max` ticks)
      advance: function (max) {
        var n = 0, t;
        while (n < max && !ended && ready(tick)) {
          t = tick;
          o.update(IN[0][t], IN[1][t]);
          delete IN[0][t]; delete IN[1][t];
          tick++; n++; lastAdv = now();
          if (tick % every === 0) { mineH[tick] = o.hash() >>> 0; out({ op: 'hs', k: tick, h: mineH[tick] }); compare(tick); }
        }
        return n;
      },
      // mask may be a function: it is asked for the buttons only when a sample is really taken (so a button press is never read and then thrown away)
      step: function (mask) {
        var n = E.advance(recvNext - tick > D + 1 ? 2 : 1);                          // (a phone that fell behind catches up two ticks at a time)
        if (typeof mask === 'function') { if (!ended && sched - tick < D) E.sample(mask()); } else E.sample(mask);
        return n;
      }
    };
    return E;
  }

  var API = { create: create, pack: pack, unpack: unpack, fnv: fnv, BUTTONS: BTN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.SICLOCK = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
