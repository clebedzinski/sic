/* ============================================================================================
   SIC Retro Rest together (v0.11.2): two linked phones play the same Retro Rest game.
   Both phones run the very same game from the same seed and swap only BUTTONS (sic-lockstep.js); nothing else crosses the link.
   Part of the secret Retro Rest (sic-retro.js): a phone that has not unlocked it says and shows nothing here, and the switch
   Settings > Extras & More > Retro Rest > "Play together over the link" turns the whole thing off.
   How a game starts:
     - each phone tells the other when it can play together ({ op:'cap' }: Retro Rest unlocked + the switch on + linked)
     - the shelf then offers it: "<name> is resting too: play together?" (or "Linked with <name>" when they are not resting)
       and a Play with <name> button for the cartridge that is selected
     - the one who asks is player 1 and picks the seed; the other phone sees "<name> wants to play <GAME> together" (on the shelf, or as a toast
       with a Play button when the handheld is shut) for 25 seconds and answers Play / Not now. Both asking at once: the lower invitation number wins
       and the other phone says yes to it.
     - once it is on, the game never pauses; Start / Esc asks "Leave the game?". Closing the handheld (a finished rest does that) leaves it too.
     - it ends when someone leaves, the link drops, nothing comes from the other phone for 12 seconds, or the two games drift apart
       (a fingerprint of the whole game is compared every 60 ticks)
     - when the game is over either of you can ask for another round (the same invitation again)
   SIC.retronet.ready()     both phones can play together right now
   SIC.retronet.invite(id)  ask the partner to play the cartridge with this id
   SIC.retronet.accept()    say yes to the invitation that is waiting          .decline()  say no
   SIC.retronet.state()     { phase: 'none' | 'out' | 'in' | 'play' | 'over', peerCap, game, me, id, tick, ... }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, K = window.SICLOCK, R = SIC && SIC.retro, LK = SIC && SIC.link, h = SIC && SIC.h;
  if (!SIC || !K || !R || !LK || !SIC.games) return;

  var DELAY = 3, OFFER_MS = 25000, STALL_MS = 12000, RRV = 1;       // RRV: bump it whenever a game's rules change (two phones only play together when they agree)
  var S = { peerCap: false, sentCap: -1, phase: 'none', id: '', matchId: '', game: '', seed: 0, me: 0, d: DELAY, eng: null, inst: null, rng: null, offerT: 0, inv: null, left: false, pname: '' };
  var renderT = 0, shelfT = 0, shownHtml = '';

  // ------------------------------------------------------------------ small helpers
  function nm() { var n = ''; try { if (LK.linked()) { n = LK.partnerName(); S.pname = n; } } catch (e) { n = ''; } return n || S.pname || 'Partner'; }
  function myCap() { try { return !!(R.unlocked() && SIC.cfg.get('retroNet') !== false && LK.linked()); } catch (e) { return false; } }
  function ready() { return myCap() && S.peerCap; }
  function sendRr(m) { m.t = 'rr'; try { return !!LK.send(m); } catch (e) { return false; } }
  function newId() { return Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8) + 'x'; }
  function gameIndex(id) { var l = SIC.games.list, i; for (i = 0; i < l.length; i++) if (l[i].id === id) return i; return -1; }
  function title(id) { var i = gameIndex(id); return i >= 0 ? SIC.games.list[i].title : String(id).toUpperCase(); }
  function partnerResting() { try { return LK.restLeft() > 0; } catch (e) { return false; } }
  function clearOffer() { if (S.offerT) clearTimeout(S.offerT); S.offerT = 0; }
  function back() { return R.netActive() ? 'over' : 'none'; }          // where things go when an invitation is over: the game-over card if that is showing, else nothing
  function touch() { renderSoon(); try { R.refresh(); } catch (e) { SIC.err(e, 'retro net refresh'); } }
  function sendCap() {                                                // a phone without Retro Rest never says a word
    var on = myCap() ? 1 : 0;
    if (!LK.linked() || S.sentCap === on || (!on && S.sentCap !== 1)) return;
    S.sentCap = on; sendRr({ op: 'cap', on: on, v: RRV });
  }
  // tell the other phone I am out of whatever was going on (a match, the game-over card, an invitation I made or was given)
  function bye() {
    if (S.matchId) sendRr({ op: 'leave', id: S.matchId });
    if (S.phase === 'out' && S.id && S.id !== S.matchId) sendRr({ op: 'leave', id: S.id });
    if (S.phase === 'in' && S.inv) sendRr({ op: 'dec', id: S.inv.id, why: 'no' });
  }
  function reset(phase) { clearOffer(); S.eng = null; S.inst = null; S.rng = null; S.inv = null; S.left = false; S.matchId = ''; S.phase = phase || 'none'; }

  // ------------------------------------------------------------------ asking, answering
  function invite(gameId) {
    if (!ready() || gameIndex(gameId) < 0) return false;
    if (S.phase === 'play' || S.phase === 'out') return false;
    if (S.phase === 'in' && S.inv) return accept();                                  // (they already asked: saying "play" means yes)
    S.id = newId(); S.game = gameId; S.seed = Math.floor(Math.random() * 4294967296); S.me = 0; S.d = DELAY; S.inv = null;
    if (!sendRr({ op: 'inv', id: S.id, g: S.game, seed: S.seed, d: S.d })) return false;
    clearOffer();
    S.offerT = setTimeout(function () {
      if (S.phase !== 'out') return;
      sendRr({ op: 'leave', id: S.id }); S.phase = back(); SIC.toast(nm() + ' did not answer'); touch();
    }, OFFER_MS);
    S.phase = 'out'; touch();
    return true;
  }
  function cancelOut() {
    if (S.phase !== 'out') return;
    clearOffer(); sendRr({ op: 'leave', id: S.id }); S.phase = back(); touch();
  }
  function onInv(m) {
    var st;
    if (gameIndex(m.g) < 0 || !myCap()) { sendRr({ op: 'dec', id: m.id, why: 'no' }); return; }
    if (S.phase === 'play') { sendRr({ op: 'dec', id: m.id, why: 'busy' }); return; }
    if (S.phase === 'out') {                                                          // both asked at the same moment: the lower invitation number keeps its invitation, the other phone says yes to it
      if (S.id < m.id) { sendRr({ op: 'dec', id: m.id, why: 'glare' }); return; }
      clearOffer(); S.phase = back(); S.inv = { id: m.id, game: m.g, seed: m.seed, d: m.d };
      accept();
      return;
    }
    clearOffer();
    S.inv = { id: m.id, game: m.g, seed: m.seed, d: m.d }; S.left = false;           // (asking again means they are back, even if they had left the game-over card)
    S.offerT = setTimeout(function () { if (S.phase === 'in') { S.inv = null; S.phase = back(); touch(); } }, OFFER_MS);
    S.phase = 'in';
    st = R.status();
    if (R.isOpen() && st.view === 'shelf') { try { R.select(gameIndex(m.g), true, true); } catch (e) { /* the shelf is only a picture */ } }     // (the shelf shows the cartridge they ask for)
    touch();
    if (!R.isOpen() || (st.view === 'play' && st.state !== 'over')) {                // (the handheld is shut, or another game is on: a toast with a Play button; the invitation also waits on the shelf)
      SIC.toast(nm() + ' wants to play ' + title(m.g) + ' together', 'Play', function () { if (!accept()) SIC.toast('That invitation has run out'); });
    }
  }
  function accept() {
    var v = S.inv;
    if (!v || S.phase === 'play' || !myCap()) return false;
    clearOffer(); S.inv = null; S.id = v.id; S.game = v.game; S.seed = v.seed; S.me = 1; S.d = v.d;
    if (!sendRr({ op: 'acc', id: S.id })) { S.phase = back(); touch(); return false; }
    return begin();
  }
  function decline() {
    var v = S.inv;
    if (!v) return;
    clearOffer(); sendRr({ op: 'dec', id: v.id, why: 'no' }); S.inv = null; S.phase = back(); touch();
  }

  // ------------------------------------------------------------------ playing
  function begin() {
    var e;
    S.left = false; S.matchId = S.id;
    S.eng = e = K.create({ me: S.me, delay: S.d, hashEvery: 60, id: S.id, send: sendRr,
      update: function (a, b) { S.inst.update(K.unpack(a), K.unpack(b)); },
      hash: function () { return K.fnv(JSON.stringify(S.inst.state()) + '|' + S.rng.state()); },
      onEnd: function (why) { ended(why); } });
    S.phase = 'play';
    if (!R.playNet(S.game, makeApi())) {
      if (S.eng === e) { bye(); reset('none'); touch(); }
      return false;
    }
    touch();
    return true;
  }
  // the match is over for a reason other than the game itself: the other phone left, the link dropped, the phones stopped answering, the games drifted apart
  function ended(why) {
    var was = S.phase, n = nm();
    if (why === 'over') { S.eng = null; return; }                                    // (the game ended: the game-over card takes it from here)
    if (was !== 'play') return;
    if (why === 'desync' || why === 'bad' || why === 'stalled') sendRr({ op: 'leave', id: S.matchId });
    reset('none');
    SIC.toast(why === 'left' ? n + ' left the game' : why === 'dropped' ? 'The link to ' + n + ' dropped, so the game stopped' : why === 'stalled' ? 'The game with ' + n + ' stopped: no answer for a while' : 'The two games drifted apart, so the match was stopped');
    try { R.netEnded(why); } catch (e) { SIC.err(e, 'retro net ended'); }
    touch();
  }

  function makeApi() {
    var api = {
      seed: S.seed, me: S.me,
      attach: function (inst, rng) { S.inst = inst; S.rng = rng; },
      step: function (neutral) {
        var e = S.eng;
        if (!e) return 0;
        if (e.stalledMs() > STALL_MS) { ended('stalled'); return 0; }
        return e.step(neutral ? function () { SIC.input.frame(1); return 0; } : function () { return K.pack(SIC.input.frame(1)); });
      },
      stalledMs: function () { return S.eng ? S.eng.stalledMs() : 0; },
      partner: nm,
      tag: function (i) { return i === S.me ? 'YOU' : String(nm()).toUpperCase().slice(0, 6); },
      youText: function () { return 'You are player ' + (S.me + 1) + (S.me ? ' (pink)' : '') + ' · ' + nm() + ' is player ' + (2 - S.me) + (S.me ? '' : ' (pink)'); },
      resultText: function (w) { return !w ? 'DRAW' : (w - 1 === S.me ? 'YOU WIN' : api.tag(1 - S.me) + ' WINS'); },
      overItems: function () {
        if (S.left || !ready()) return ['Cartridges'];
        if (S.phase === 'in' && S.inv) return ['Play ' + title(S.inv.game), 'Cartridges'];
        if (S.phase === 'out') return ['Cancel', 'Cartridges'];
        return ['Play again', 'Cartridges'];
      },
      overNote: function () {
        if (S.left) return '<p>' + h(nm()) + ' left the game.</p>';
        if (!ready()) return '<p>' + h(nm()) + ' is not available to play.</p>';
        if (S.phase === 'in' && S.inv) return '<p class="sic-nb">' + h(nm()) + ' wants another round</p>';
        if (S.phase === 'out') return '<p>Waiting for ' + h(nm()) + '…</p>';
        return '';
      },
      overChoose: function (i) {                                                      // 'leave' = back to the cartridges; 'stay' = this card again, redrawn
        if (S.left || !ready()) return 'leave';
        if (S.phase === 'in' && S.inv) { if (i === 0) { accept(); return 'stay'; } decline(); return 'leave'; }
        if (S.phase === 'out') { if (i === 0) { cancelOut(); return 'stay'; } cancelOut(); return 'leave'; }
        if (i === 0) { invite(S.game); return 'stay'; }
        return 'leave';
      },
      over: function () {
        if (S.phase !== 'play') return;
        S.phase = 'over'; S.left = false;
        if (S.eng) { try { S.eng.end('over'); } catch (e) { /* nothing */ } }
        S.eng = null;
      },
      leave: function () { if (S.phase !== 'none') bye(); reset('none'); touch(); }
    };
    return api;
  }

  // ------------------------------------------------------------------ what the other phone says
  function onRr(m) {
    try {
      if (m.op === 'cap') {                                                           // (remembered even while this phone has not unlocked Retro Rest: when it does, it already knows)
        S.peerCap = !!m.on && m.v === RRV;
        if (!R.unlocked()) return;
        if (!S.peerCap && S.phase !== 'none') peerGone('left');
        touch(); return;
      }
      if (!R.unlocked()) return;                                                      // (a phone without Retro Rest does not know the rest of this exists)
      if (m.op === 'inv') { onInv(m); return; }
      if (m.op === 'acc') { if (m.id === S.id && S.phase === 'out') { clearOffer(); begin(); } }
      else if (m.op === 'dec') {
        if (m.id === S.id && S.phase === 'out') {
          clearOffer(); S.phase = back();
          if (m.why !== 'glare') SIC.toast(m.why === 'busy' ? nm() + ' is in a game' : nm() + ' said not now');
          touch();
        }
      } else if (m.op === 'leave') {
        if (S.matchId && m.id === S.matchId) {
          if (S.phase === 'play') ended('left');
          else if (S.phase !== 'none') { clearOffer(); S.inv = null; S.phase = 'over'; S.left = true; touch(); }
        } else if (S.inv && m.id === S.inv.id && S.phase === 'in') { clearOffer(); S.inv = null; S.phase = back(); touch(); }
      } else if (m.op === 'in' || m.op === 'hs') {
        if (m.id === S.matchId && S.phase === 'play' && S.eng) S.eng.recv(m);
      }
    } catch (e) { SIC.err(e, 'retro net'); }
  }
  function peerGone(why) {                                                            // the other phone stopped offering Retro Rest ('left'), or the link is gone ('dropped')
    if (S.phase === 'play') ended(why || 'dropped');
    else if (S.phase === 'over' || S.matchId) { clearOffer(); S.inv = null; S.phase = 'over'; S.left = true; }
    else { clearOffer(); S.inv = null; S.phase = 'none'; }
  }

  // ------------------------------------------------------------------ the shelf: the offer, the invitation, the waiting
  function render() {
    var box = document.querySelector('#sicArcade [data-net]'), html = '', name, p = S.phase, rest;
    renderT = 0;
    if (!box) return;
    if (!R.unlocked() || !myCap()) { box.classList.add('hidden'); if (shownHtml) { box.innerHTML = ''; shownHtml = ''; } return; }
    name = h(nm());
    if (p === 'in' && S.inv) {
      html = '<div class="sic-net-card in"><span><b>' + name + '</b> wants to play <b>' + h(title(S.inv.game)) + '</b> together</span><span class="sic-net-btns"><button type="button" data-nact="yes">Play</button><button type="button" data-nact="no">Not now</button></span></div>';
    } else if (p === 'out') {
      html = '<div class="sic-net-card out"><span>Waiting for <b>' + name + '</b> to say yes…</span><span class="sic-net-btns"><button type="button" data-nact="cancel">Cancel</button></span></div>';
    } else if (ready() && p !== 'play') {
      rest = partnerResting();
      html = '<div class="sic-net-card offer"><span>' + (rest ? '<b>' + name + '</b> is resting too: play together?' : 'Linked with <b>' + name + '</b>') + '</span><span class="sic-net-btns"><button type="button" data-nact="play">' + (rest ? 'Play with ' : 'Invite ') + name + '</button></span></div>';
    }
    if (shownHtml !== html) { box.innerHTML = html; shownHtml = html; }                // (compared with what was drawn last, not with innerHTML: a redraw under a finger would lose the tap)
    box.classList.toggle('hidden', !html);
    if (!box.__sicNet) {
      box.__sicNet = true;
      box.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('[data-nact]') : null, a = b && b.getAttribute('data-nact'), g;
        if (!a) return;
        if (a === 'yes') accept(); else if (a === 'no') decline(); else if (a === 'cancel') cancelOut();
        else if (a === 'play') { g = SIC.games.list[R.status().sel]; if (g) invite(g.id); }
      });
    }
  }
  function renderSoon() { if (!renderT) renderT = setTimeout(function () { try { render(); } catch (e) { SIC.err(e, 'retro net render'); } }, 100); }
  shelfT = setInterval(function () {                                                  // (the words change when the partner's rest starts or ends)
    try { if (R.isOpen() && R.status().view === 'shelf' && (S.peerCap || S.phase !== 'none')) render(); } catch (e) { /* nothing */ }
  }, 1000);

  // ------------------------------------------------------------------ keeping the two phones' idea of "can we play" up to date
  function capChanged() {
    var was = S.phase;
    if (!myCap() && was !== 'none') {                                                 // I can't (any more): leave whatever was going on (and say so before saying I can no longer play)
      bye(); reset('none');
      if (was === 'play') { try { R.netEnded('closed'); } catch (e) { /* nothing */ } }
    }
    sendCap();
    touch();
  }
  SIC.on('link:rr', onRr);
  SIC.on('link:linked', function () { S.sentCap = -1; sendCap(); touch(); });
  SIC.on('link:ended', function () { var was = S.phase; S.peerCap = false; S.sentCap = -1; peerGone(); if (was === 'none') reset('none'); touch(); });
  SIC.on('link:partner', function () { if (R.isOpen()) renderSoon(); });
  SIC.on('cfg:retroNet', capChanged);
  SIC.on('retro:unlock', capChanged);
  SIC.on('retro:lock', capChanged);

  SIC.retronet = {
    ready: ready, invite: invite, accept: accept, decline: decline, render: render, myCap: myCap,
    tune: function (o) { if (o && o.offerMs > 0) OFFER_MS = o.offerMs; if (o && o.stallMs > 0) STALL_MS = o.stallMs; },     // (for tests: shorter waits)
    state: function () { return { phase: S.phase, peerCap: S.peerCap, game: S.game, me: S.me, id: S.id, matchId: S.matchId, tick: S.eng ? S.eng.tick : 0, ended: S.eng ? S.eng.ended : '', seed: S.seed, left: S.left, inv: S.inv ? S.inv.id : '' }; },
    engine: function () { return S.eng; }
  };
})();
