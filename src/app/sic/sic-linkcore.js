/* ============================================================================================
   SIC link core (v0.11.0 work): one data-channel link between two phones, paired by swapping two text codes. No UI here, no server.
   SICLINK.create({ RTC, SDP, iceServers, lanIp, now, setTimer, clearTimer, pingMs, deadMs, gatherMs, quietMs, on }) -> link
     RTC        the RTCPeerConnection class (the browser's, or a fake in tests)
     SDP        SICSDP (sic-sdp.js)
     lanIp()    the phone's own IPv4 address as text, or '' (replaces mDNS host names in the codes; see DESIGN.md)
     on         { state(s, why), open(), message(obj), close(why), rtt(ms) }
   link.host()        -> Promise<code>   makes the first code (an offer)
   link.join(code)    -> Promise<code>   reads the first code, makes the answer code
   link.accept(code)  -> Promise         host: reads the answer code; the channel opens a moment later
   link.send(obj)     -> true when it was handed to the channel
   link.close(why)    says goodbye and closes.
   link.wake()        the app came back to the front: restart the silence clock and ping at once.
   link.state         'idle' | 'hosting' | 'joining' | 'connecting' | 'open' | 'closed' | 'failed'
   Heartbeat: a ping every pingMs (5 s); nothing heard for deadMs (15 s) closes the link with why = 'timeout'.
   Messages are JSON text. {t:'ping',n} / {t:'pong',n} / {t:'bye'} belong to the core; everything else goes to on.message.
   ============================================================================================ */
(function (root) {
  'use strict';
  function create(o) {
    var RTC = o.RTC, SDP = o.SDP, on = o.on || {}, now = o.now || function () { return Date.now(); };
    var setT = o.setTimer || function (f, ms) { return setTimeout(f, ms); }, clrT = o.clearTimer || function (t) { clearTimeout(t); };
    var pingMs = o.pingMs || 5000, deadMs = o.deadMs || 15000, gatherMs = o.gatherMs || 3500, quietMs = o.quietMs || 500;
    var L = { state: 'idle', rtt: 0 }, pc = null, dc = null, role = '', pingT = null, deadT = null, seq = 0, sent = {}, lastHeard = 0, closed = false, gotCand = false, lastCand = 0;

    function fire(name, a, b) { try { if (on[name]) on[name](a, b); } catch (e) { if (typeof console !== 'undefined') console.error('link ' + name, e); } }
    function setState(s, why) { if (L.state === s) return; L.state = s; fire('state', s, why); }
    function fail(why, s) { stopBeat(); if (!closed) { closed = true; try { if (dc) dc.close(); } catch (e) {} try { if (pc) pc.close(); } catch (e) {} } setState(s || 'failed', why); fire('close', why); }
    function stopBeat() { if (pingT) clrT(pingT); if (deadT) clrT(deadT); pingT = deadT = null; }

    function makePc() {
      gotCand = false; lastCand = 0;
      pc = new RTC({ iceServers: o.iceServers || [] });
      pc.onicecandidate = function (e) { if (e && e.candidate) { gotCand = true; lastCand = now(); } };     // (when they came: see gathered)
      pc.oniceconnectionstatechange = function () {
        var s = pc.iceConnectionState;
        if (s === 'failed') fail('network', 'failed');                          // no route between the two phones
        else if (s === 'disconnected' && L.state === 'open') { /* the heartbeat decides: a short blip often recovers */ }
        else if (s === 'closed' && L.state !== 'closed' && L.state !== 'failed') fail('closed', 'closed');
      };
    }
    function wire(ch) {
      dc = ch;
      ch.onopen = function () { lastHeard = now(); setState('open'); beat(); fire('open'); };
      ch.onclose = function () { if (L.state === 'open' || L.state === 'connecting') fail('closed', 'closed'); };
      ch.onmessage = function (e) {
        var m; lastHeard = now();
        try { m = JSON.parse(e.data); } catch (x) { return; }
        if (!m || typeof m !== 'object') return;
        if (m.t === 'ping') { send({ t: 'pong', n: m.n }); return; }
        if (m.t === 'pong') { if (sent[m.n] != null) { L.rtt = Math.max(0, now() - sent[m.n]); delete sent[m.n]; fire('rtt', L.rtt); } return; }
        if (m.t === 'bye') { fail('bye', 'closed'); return; }
        fire('message', m);
      };
    }
    function beat() {
      stopBeat();
      pingT = setT(function tick() {
        if (L.state !== 'open') return;
        var n = ++seq; sent[n] = now(); send({ t: 'ping', n: n });
        for (var k in sent) if (now() - sent[k] > deadMs * 2) delete sent[k];
        pingT = setT(tick, pingMs);
      }, pingMs);
      (function watch() {
        deadT = setT(function () {
          if (L.state !== 'open') return;
          if (now() - lastHeard >= deadMs) { fail('timeout', 'closed'); return; }
          watch();
        }, Math.max(1000, Math.floor(deadMs / 3)));
      })();
    }
    function send(obj) {
      if (!dc || dc.readyState !== 'open') return false;
      try { dc.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
    }
    function gathered() {                                                    // wait until the phone has found its addresses: it says so, or they came in a quick burst and nothing new has come for a moment, or a few seconds have passed
      return new Promise(function (res) {                                    // (some phones never say "complete": without the quiet moment every code would take the full few seconds)
        var done = false, t, q;
        function end() { if (done) return; done = true; if (t) clrT(t); if (q) clrT(q); res(); }
        function settle() {
          var left;
          if (done) return;
          left = gotCand ? quietMs - (now() - lastCand) : 100;
          if (gotCand && left <= 0) { end(); return; }
          q = setT(settle, Math.max(30, left));
        }
        if (pc.iceGatheringState === 'complete') return end();
        pc.onicegatheringstatechange = function () { if (pc.iceGatheringState === 'complete') end(); };
        t = setT(end, gatherMs);
        settle();
      });
    }
    function myCode(type) {
      var info = SDP.parse(pc.localDescription && pc.localDescription.sdp), ip = o.lanIp ? String(o.lanIp() || '') : '', seen = {}, list = [];
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {                              // the real address instead of a name only a few networks can resolve
        info.cands.forEach(function (c) {
          var x = /\.local$/i.test(c.a) ? { t: c.t, a: ip, p: c.p } : c, k = x.a + '|' + x.p;
          if (!seen[k]) { seen[k] = 1; list.push(x); }
        });
        info.cands = list;
      }
      if (!info.cands.length) throw new Error('no-address');                 // no Wi-Fi or network found
      return SDP.toCode(info, type);
    }
    L.host = function () {
      role = 'offer'; makePc(); setState('hosting');
      wire(pc.createDataChannel('sic', { ordered: true }));
      return pc.createOffer().then(function (d) { return pc.setLocalDescription(d); }).then(gathered).then(function () { return myCode('offer'); })
        .catch(function (e) { fail(e && e.message === 'no-address' ? 'no-address' : 'setup', 'failed'); throw e; });
    };
    L.join = function (code) {
      var r = SDP.fromCode(code);
      if (!r) return Promise.reject(new Error('bad-code'));
      if (r.type !== 'offer') return Promise.reject(new Error('wrong-code'));  // this is an answer code: it belongs on the other phone
      role = 'answer'; makePc(); setState('joining');
      pc.ondatachannel = function (e) { wire(e.channel); };
      return pc.setRemoteDescription({ type: 'offer', sdp: SDP.build(r.info, 'offer') }).then(function () { return pc.createAnswer(); })
        .then(function (d) { return pc.setLocalDescription(d); }).then(gathered).then(function () { setState('connecting'); return myCode('answer'); })
        .catch(function (e) { fail(e && e.message === 'no-address' ? 'no-address' : 'setup', 'failed'); throw e; });
    };
    L.accept = function (code) {
      var r = SDP.fromCode(code);
      if (!r) return Promise.reject(new Error('bad-code'));
      if (r.type !== 'answer') return Promise.reject(new Error('wrong-code'));
      if (role !== 'offer' || !pc) return Promise.reject(new Error('not-hosting'));
      setState('connecting');
      return pc.setRemoteDescription({ type: 'answer', sdp: SDP.build(r.info, 'answer') }).catch(function (e) { fail('setup', 'failed'); throw e; });
    };
    L.send = send;
    // the phone was asleep or the app in the background: timers did not run, so the silence says nothing. Start the clock again and ask for an answer now.
    L.wake = function () { if (L.state !== 'open') return false; lastHeard = now(); var n = ++seq; sent[n] = now(); return send({ t: 'ping', n: n }); };
    L.close = function (why) { if (closed) return; try { send({ t: 'bye' }); } catch (e) {} fail(why || 'closed', 'closed'); };
    L.role = function () { return role; };
    return L;
  }
  var API = { create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.SICLINK = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
