/* ============================================================================================
   SIC phone finder (v0.11.3): two phones on the same Wi-Fi (or one phone's hotspot) find each other and link with one tap on each.
   No codes to copy, send or paste. No UI here (sic-linkui.js draws it) and no network code here either: the Android shell (Java, SigCore)
   looks around and carries two lines of text between the phones; the link itself is still the same phone-to-phone WebRTC link as before
   (sic-linkcore.js), made exactly as it always was: a first code, a reply code. This engine swaps the two codes for the people.
   SICFIND.create({ call, link, me, now, setTimer, clearTimer, pollMs, scanMs, staleMs, timeouts, onChange, onFail, err }) -> F
     call(cmd, payload)   the shell's synchronous door ('sigping', 'sigaddrs', 'siglisten', 'sigoffer', 'sigscan', 'siglink', 'sigans', 'sigcancel',
                          'sigdecide', 'sigstop', 'sigpoll'): answers text, or null when there is no shell
     link                 { host() -> Promise<code>, join(code) -> Promise<code>, accept(code) -> Promise, cancel(), linked() -> bool, explain(err) -> text }
     me()                 { id, name }
   F.available()          true when the shell can look for phones (Android app)
   F.start() / F.close()  the window opened / closed (a link that is half-way is let finish first); F.stop() stops at once
   F.ask(id)              this phone asks that phone to link          F.cancel()   gives up asking
   F.allow() / F.decline()  the person on the asked phone says yes / not now
   F.linked()             the link is open: nothing more to do        F.view()     what to draw
   Steps. This phone asks:  reach (asked, waiting for their code) > answer (making my reply) > wait (their person has to tap Link) > connect.
          This phone is asked: card (the person decides) > apply (said yes, the reply code is on its way) > connect.
   Every wait has a limit, and anything that goes wrong lands back in the list with a plain sentence (view().note).
   ============================================================================================ */
(function (root) {
  'use strict';
  var IP = /^\d{1,3}(\.\d{1,3}){3}$/;

  function create(o) {
    var link = o.link, now = o.now || function () { return Date.now(); };
    var setT = o.setTimer || function (f, ms) { return setTimeout(f, ms); }, clrT = o.clearTimer || function (t) { clearTimeout(t); };
    var pollMs = o.pollMs || 250, scanMs = o.scanMs || 6000, staleMs = o.staleMs || 22000, addrMs = o.addrMs || 3000;
    var T = { reach: 14000, answer: 12000, wait: 50000, connect: 25000, card: 40000, apply: 20000 }, k;
    for (k in (o.timeouts || {})) T[k] = o.timeouts[k];
    var S = { on: false, hidden: false, mode: 'off', note: '', noNet: false, noAddr: false, addrs: '', peers: {}, ask: null, inc: null, haveOffer: false, offering: false, offerSeq: 0,
      offerRetryAt: 0, lastScan: 0, lastAddr: 0, scanning: {}, timer: null, avail: null };
    var F = {};

    function bridge(cmd, payload) { var r; try { r = o.call(cmd, payload == null ? '' : payload); } catch (e) { r = null; } return r == null ? '' : String(r); }
    function me() { var m = o.me(); return { id: String(m.id || ''), name: String(m.name || 'Lifter') }; }
    function nm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 40) || 'Lifter'; }
    var lastSig = '';
    function change(force) {                                                   // the window is only drawn again when what it shows has changed (a re-draw under a finger would lose the tap)
      var sig = JSON.stringify(F.view());
      if (sig === lastSig && !force) return;
      lastSig = sig;
      if (o.onChange) { try { o.onChange(); } catch (e) { if (o.err) o.err(e); } }
    }
    function why(e) { try { return link.explain(e); } catch (x) { return 'Something went wrong setting up the link. Try again.'; } }

    // ---------------------------------------------------------------- what the shell can do
    F.available = function () {
      if (S.avail === null) S.avail = bridge('sigping') === 'SIC1';
      return S.avail;
    };

    // ---------------------------------------------------------------- this phone's own code (a first code, ready for whoever asks)
    function makeOffer() {
      var seq;
      if (!S.on || S.mode !== 'find' || S.offering || S.noNet || link.linked()) return;
      S.offering = true; seq = ++S.offerSeq;
      link.host().then(function (code) {
        S.offering = false;
        if (seq !== S.offerSeq || !S.on || S.mode !== 'find') return;          // (something else took over while the code was being made)
        S.haveOffer = true; S.noAddr = false; bridge('sigoffer', code); change();
      }, function (e) {
        S.offering = false;
        if (seq !== S.offerSeq) return;
        S.haveOffer = false; S.offerRetryAt = now() + 4000;
        if (e && e.message === 'no-address') { S.noAddr = true; change(); }
      });
    }
    function resume() {                                                        // back to looking around (after any ask or request ended)
      var n = S.note;
      S.mode = 'find'; S.haveOffer = false; S.offerRetryAt = 0; S.lastScan = 0; S.lastAddr = now();
      if (S.hidden) { stop(); if (n && o.onFail) { try { o.onFail(n); } catch (e) { if (o.err) o.err(e); } } return; }   // (the window was closed meanwhile: a plain toast says what happened)
      makeOffer(); change();
    }

    // ---------------------------------------------------------------- addresses and looking around
    function refreshAddrs(force) {
      var a = bridge('sigaddrs').trim();
      if (a === S.addrs && !force) return;
      S.addrs = a;
      if (!a) { S.noNet = true; bridge('sigstop'); S.haveOffer = false; S.peers = {}; S.scanning = {}; S.offerSeq++; S.offering = false; change(); return; }
      S.noNet = false; S.noAddr = false;
      bridge('siglisten', a + '\t' + me().id + '\t' + me().name);
      S.haveOffer = false; S.offerRetryAt = 0; S.offerSeq++; S.offering = false; S.scanning = {}; S.lastScan = 0;
      makeOffer(); change();
    }
    function scanAll() {                                                       // a look around each network, unless the last one there is still going; true when one started
      var n = 0;
      S.addrs.split(',').forEach(function (a) {
        var p = a.split('.'), prefix;
        if (!IP.test(a)) return;
        prefix = p[0] + '.' + p[1] + '.' + p[2];
        if (S.scanning[prefix] && now() - S.scanning[prefix] < 20000) return;
        S.scanning[prefix] = now(); n++;
        bridge('sigscan', prefix + '\t' + p[3]);
      });
      return n > 0;
    }
    function found(ip, id, name) {
      var p, was;
      if (!IP.test(ip || '') || !id || id === me().id) return;
      p = S.peers[id]; was = p ? p.name + '|' + p.ip : '';
      S.peers[id] = { id: id, ip: ip, name: nm(name), seen: now() };
      if (was !== S.peers[id].name + '|' + ip) change();
    }
    function prune() {
      var t = now(), gone = false, id;
      for (id in S.peers) if (t - S.peers[id].seen > staleMs) { delete S.peers[id]; gone = true; }
      if (gone) change();
    }

    // ---------------------------------------------------------------- this phone asks another one
    function sendAsk(a) { bridge('siglink', a.ip + '\t' + me().id + '\t' + me().name); }
    function endAsk(note) {
      if (!S.ask) return;
      bridge('sigcancel'); S.ask = null; S.note = note || ''; link.cancel(); resume();
    }
    F.ask = function (id) {
      var p = S.peers[id], a;
      if (!S.on || S.mode !== 'find' || !p || link.linked()) return false;
      a = S.ask = { id: p.id, ip: p.ip, name: p.name, step: 'reach', t0: now(), t1: 0, t2: 0, t3: 0, tries: 0, retryAt: 0 };
      S.mode = 'ask'; S.note = '';
      bridge('sigoffer', ''); S.haveOffer = false; S.offerSeq++; S.offering = false;      // (my own first code is about to be replaced by my reply: nobody may be given it)
      sendAsk(a); change();
      return true;
    };
    F.cancel = function () { if (S.mode === 'ask') endAsk(''); else if (S.mode === 'host') F.decline(); };
    function onOffer(ip, code) {
      var a = S.ask;
      if (!a || a.ip !== ip || a.step !== 'reach' || !code) return;
      a.step = 'answer'; a.t1 = now(); change();
      link.join(code).then(function (ans) {
        if (S.ask !== a) return;
        bridge('sigans', ans); a.step = 'wait'; a.t2 = now(); change();
      }, function (e) { if (S.ask === a) endAsk(why(e)); });
    }
    function onNo(ip, w) {
      var a = S.ask;
      if (!a || a.ip !== ip || a.step !== 'reach') return;
      if (w === 'notready' && a.tries < 5) { a.tries++; a.retryAt = now() + 1200; return; }        // (their code is being made again: ask once more in a moment)
      endAsk(w === 'busy' ? a.name + ' is linking with someone else just now. Try again in a moment.' : w === 'notready' ? a.name + ' isn’t ready yet. Try again.' :
        'Couldn’t reach ' + a.name + '. Is the Link window open on that phone?');
    }
    function onFin(ip, r) {
      var a = S.ask;
      if (!a || a.ip !== ip || a.step !== 'wait') return;
      if (r === 'ok') { a.step = 'connect'; a.t3 = now(); change(); }
      else endAsk(a.name + ' didn’t accept the link.');
    }

    // ---------------------------------------------------------------- another phone asks this one
    function endHost(note) {
      if (!S.inc) return;
      S.inc = null; S.note = note || ''; link.cancel(); resume();
    }
    function onReq(ip, id, name) {
      if (S.mode !== 'find' || S.inc || !IP.test(ip || '')) { bridge('sigdecide', '0'); return; }        // (asking someone myself, or already dealing with another phone)
      S.mode = 'host'; S.note = '';
      S.inc = { ip: ip, id: id, name: nm(name), answer: '', yes: false, step: 'card', t0: now(), t1: 0, t2: 0, applying: false };
      change();
    }
    function onAns(ip, code) {
      var i = S.inc;
      if (!i || i.ip !== ip || i.answer || !code) return;
      i.answer = code;
      if (i.yes) apply();
    }
    function apply() {
      var i = S.inc;
      if (!i || i.applying || !i.answer) return;
      i.applying = true;
      link.accept(i.answer).then(function () {
        if (S.inc !== i) return;
        bridge('sigdecide', '1'); i.step = 'connect'; i.t2 = now(); change();
      }, function (e) { if (S.inc === i) { bridge('sigdecide', '0'); endHost(why(e)); } });
    }
    F.allow = function () {
      var i = S.inc;
      if (S.mode !== 'host' || !i || i.yes) return;
      i.yes = true; i.step = 'apply'; i.t1 = now();
      if (i.answer) apply();
      change();
    };
    F.decline = function () {
      if (S.mode !== 'host' || !S.inc) return;
      bridge('sigdecide', '0'); endHost('');
    };
    function onGone(ip) {
      var i = S.inc;
      if (i && i.ip === ip && i.step !== 'connect') endHost(i.name + ' cancelled the request.');
    }

    // ---------------------------------------------------------------- the clock
    function limits() {
      var t = now(), a = S.ask, i = S.inc;
      if (a) {
        if (a.retryAt && t >= a.retryAt) { a.retryAt = 0; sendAsk(a); }
        else if (a.step === 'reach' && !a.retryAt && t - a.t0 > T.reach) endAsk('Couldn’t reach ' + a.name + '. Is the Link window open on that phone?');
        else if (a.step === 'answer' && t - a.t1 > T.answer) endAsk('Something went wrong setting up the link. Try again.');
        else if (a.step === 'wait' && t - a.t2 > T.wait) endAsk(a.name + ' didn’t answer.');
        else if (a.step === 'connect' && t - a.t3 > T.connect) endAsk('The two phones couldn’t connect. Check that both are on the same Wi-Fi (or one phone’s hotspot).');
      }
      if (i) {
        if (i.step === 'card' && t - i.t0 > T.card) { bridge('sigdecide', '0'); endHost(''); }
        else if (i.step === 'apply' && t - i.t1 > T.apply) { bridge('sigdecide', '0'); endHost('No reply came from ' + i.name + '. Try again.'); }
        else if (i.step === 'connect' && t - i.t2 > T.connect) endHost('The two phones couldn’t connect. Check that both are on the same Wi-Fi (or one phone’s hotspot).');
      }
    }
    function handle(line) {
      var f = line.split('\t'), e = f[0];
      if (e === 'found') found(f[1], f[2], f[3]);
      else if (e === 'done') { delete S.scanning[f[1]]; change(); }
      else if (e === 'req') onReq(f[1], f[2], f[3]);
      else if (e === 'ans') onAns(f[1], f[2]);
      else if (e === 'gone') onGone(f[1]);
      else if (e === 'offer') onOffer(f[1], f[2]);
      else if (e === 'no') onNo(f[1], f[2]);
      else if (e === 'fin') onFin(f[1], f[2]);
    }
    F.tick = function () {
      var r, t;
      if (!S.on) return;
      r = bridge('sigpoll');
      if (r) r.split('\n').forEach(function (l) { try { if (S.on) handle(l); } catch (e) { if (o.err) o.err(e); } });
      if (!S.on) return;
      limits();
      t = now();
      if (S.on && S.mode === 'find') {
        if (t - S.lastAddr >= addrMs) { S.lastAddr = t; refreshAddrs(false); }
        if (!S.noNet && t - S.lastScan >= scanMs && scanAll()) S.lastScan = t;
        if (!S.noNet && !S.haveOffer && !S.offering && t >= S.offerRetryAt) makeOffer();
        prune();
      }
    };
    function loop() { if (!S.on) return; try { F.tick(); } catch (e) { if (o.err) o.err(e); } if (S.on) S.timer = setT(loop, pollMs); }

    // ---------------------------------------------------------------- start / stop
    F.start = function () {
      if (S.on) { S.hidden = false; change(true); return true; }                // (the window was opened again while a link was finishing)
      if (!F.available() || link.linked()) return false;
      S.on = true; S.hidden = false; S.mode = 'find'; S.note = ''; S.noNet = false; S.addrs = ''; S.peers = {}; S.ask = S.inc = null; S.haveOffer = false; S.offering = false;
      S.offerSeq++; S.offerRetryAt = 0; S.scanning = {}; S.lastScan = 0; S.lastAddr = now();
      bridge('sigstop');
      refreshAddrs(true);
      S.timer = setT(loop, pollMs);
      change();
      return true;
    };
    function shutdown(keepLink) {
      var busy = !!(S.ask || S.inc || S.haveOffer || S.offering);
      if (S.timer) clrT(S.timer);
      S.timer = null; S.on = false; S.hidden = false; S.mode = 'off'; S.peers = {}; S.ask = S.inc = null; S.haveOffer = false; S.offering = false; S.scanning = {}; S.offerSeq++;
      bridge('sigstop');
      if (!keepLink && busy) link.cancel();
      change();
    }
    function stop() { if (S.on) shutdown(false); }
    F.stop = stop;
    // the window was closed: a link that is already half-way is let finish (it ends by itself), anything else stops now
    F.close = function () {
      var a = S.ask, i = S.inc;
      if (!S.on) return;
      if ((S.mode === 'ask' && a && (a.step === 'wait' || a.step === 'connect')) || (S.mode === 'host' && i && i.yes)) { S.hidden = true; return; }
      stop();
    };
    F.linked = function () { if (S.on) shutdown(true); };
    // the link (not the asking) failed or was closed while it was still opening: say so, and look again
    F.linkEnded = function (w) {
      var a = S.ask, i = S.inc, txt;
      if (!S.on || w === 'replace' || w === 'cancel') return;
      txt = (o.link.whyText && o.link.whyText(w)) || 'The link closed before it was ready. Try again.';
      if (a && (a.step === 'wait' || a.step === 'connect')) endAsk(txt);
      else if (i && i.step === 'connect') endHost(txt);
    };
    F.active = function () { return S.on; };

    // ---------------------------------------------------------------- what to draw
    F.view = function () {
      var list = [], id;
      for (id in S.peers) list.push({ id: S.peers[id].id, name: S.peers[id].name, ip: S.peers[id].ip });
      list.sort(function (x, y) { return x.name.toLowerCase() < y.name.toLowerCase() ? -1 : x.name.toLowerCase() > y.name.toLowerCase() ? 1 : 0; });
      return { on: S.on, mode: S.mode, note: S.note, noNet: S.noNet || S.noAddr, peers: list, searching: S.on && S.mode === 'find' && !S.noNet,
        ask: S.ask ? { name: S.ask.name, step: S.ask.step } : null, inc: S.inc ? { name: S.inc.name, step: S.inc.step, yes: S.inc.yes } : null };
    };
    F._state = S;
    return F;
  }

  var API = { create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.SICFIND = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
