/* ============================================================================================
   Sics's own ears (v0.16.0): beep-free listening for Live.
     Android's speech recognizer plays a start beep every time it starts, and in a hands-free conversation it has to be restarted every few
     seconds, so Live beeped all the time. Now, while Smart Sics is on, SIC keeps ONE microphone open in the page itself (no beeps, nothing
     restarts) and listens for speech with its own little detector: it learns how loud the room is, notices when someone starts talking,
     waits for a pause, and hands that one clip over (16 kHz mono, a WAV in memory; nothing is saved). Smart Sics hears the clip itself.
     While Sics is talking the ears are paused, so he never answers his own voice.
   SIC.ear: can() start({ utter(pcm16, rate, ms), state(s), fail(why) }) stop() pause(on) on() level() wav(pcm, rate) b64(bytes)
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var NAT = function () { return !!(SIC.native && SIC.native.available()); };
  var RATE = 16000, FR = 512, PRE = 10, START = 3, END_Q = 25, MIN_V = 7, MIN_MS = 450;
  var E = { on: false, stream: null, ac: null, src: null, proc: null, sink: null, o: null, paused: 0, resumeAt: 0, nf: -60, cal: 0, st: 'idle', run: 0, pre: [], buf: [], n: 0, voiced: 0, quiet: 0,
            lvl: -90, margin: 0, permWait: null, rate: RATE, step: 1, carry: null, maxMs: 15000 };

  function can() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && !!(window.AudioContext || window.webkitAudioContext); }
  // the app asks Android for the microphone first (the page's own request is then granted by SicChrome.onPermissionRequest)
  function perm(cb) {
    if (!NAT()) { cb(true); return; }
    var r = SIC.native.call('micperm', '');
    if (r === '1') cb(true); else if (r === 'perm') E.permWait = cb; else cb(false);
  }
  function permAnswer(ok) { var f = E.permWait; E.permWait = null; if (f) { f(!!ok); return true; } return false; }

  function start(o) {
    stop(); E.o = o || {};
    if (!can()) { fail('none'); return; }
    perm(function (ok) {
      if (!ok) { fail('denied'); return; }
      var C = window.AudioContext || window.webkitAudioContext;
      // no echo cancelling (he never listens while he talks): on Android that would switch the phone into call mode (quieter, call-style sound for him and their music)
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }).then(function (stream) {
        if (!E.o) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        var ac = null;
        try { ac = new C({ sampleRate: RATE }); } catch (e) { try { ac = new C(); } catch (e2) { ac = null; } }
        if (!ac) { stream.getTracks().forEach(function (t) { t.stop(); }); fail('none'); return; }
        E.stream = stream; E.ac = ac; E.rate = ac.sampleRate || RATE; E.step = Math.max(1, Math.round(E.rate / RATE)); E.carry = null;
        try { if (ac.state === 'suspended') ac.resume(); } catch (e) {}
        E.src = ac.createMediaStreamSource(stream);
        E.proc = ac.createScriptProcessor(FR * E.step >= 4096 ? 4096 : FR * E.step <= 512 ? 512 : FR * E.step <= 1024 ? 1024 : 2048, 1, 1);
        E.sink = ac.createGain(); E.sink.gain.value = 0;                     // (Chrome only runs the processor when it is connected to the speakers: silently)
        E.proc.onaudioprocess = function (ev) { if (E.on) feed(ev.inputBuffer.getChannelData(0)); };
        E.src.connect(E.proc); E.proc.connect(E.sink); E.sink.connect(ac.destination);
        E.on = true; reset(); E.cal = 0; E.nf = -60;
        state('listening');
        stream.getTracks().forEach(function (t) { t.onended = function () { if (E.on) { stop(); fail('ended'); } }; });
      }, function (err) { fail(err && (err.name === 'NotAllowedError' || err.name === 'SecurityError') ? 'denied' : 'none'); });
    });
  }
  function stop() {
    E.on = false;
    try { if (E.proc) { E.proc.onaudioprocess = null; E.proc.disconnect(); } } catch (e) {}
    try { if (E.src) E.src.disconnect(); } catch (e) {}
    try { if (E.sink) E.sink.disconnect(); } catch (e) {}
    try { if (E.stream) E.stream.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); } catch (e) {}
    try { if (E.ac && E.ac.close) E.ac.close(); } catch (e) {}
    E.proc = E.src = E.sink = E.stream = E.ac = null; E.o = null; reset();
  }
  function fail(why) { var o = E.o; E.o = null; if (o && o.fail) o.fail(why); }
  function state(s) { if (E.o && E.o.state) E.o.state(s); }
  function reset() { E.st = 'idle'; E.run = 0; E.pre = []; E.buf = []; E.n = 0; E.voiced = 0; E.quiet = 0; }
  // while Sics talks (or thinks) nothing is heard; the room is quiet again a moment after he stops
  function pause(on) { if (on) { E.paused = 1; reset(); } else { E.paused = 0; E.resumeAt = Date.now() + 320; reset(); } }

  // ------------------------------------------------------------------ the detector, 32 ms at a time
  var acc = null, accN = 0;
  function feed(x) {
    var i, j, s, k = E.step, out;
    if (k > 1) { out = new Float32Array(Math.floor(x.length / k)); for (i = 0, j = 0; j < out.length; j++, i += k) { s = 0; for (var m = 0; m < k; m++) s += x[i + m]; out[j] = s / k; } x = out; }
    if (!acc) { acc = new Float32Array(FR); accN = 0; }
    for (i = 0; i < x.length; i++) { acc[accN++] = x[i]; if (accN === FR) { frame(acc); acc = new Float32Array(FR); accN = 0; } }
  }
  function frame(f) {
    var i, e = 0; for (i = 0; i < f.length; i++) e += f[i] * f[i];
    var db = 10 * Math.log(e / f.length + 1e-12) / Math.LN10;                   // loudness of these 32 ms, in dB of full scale
    E.lvl = db;
    if (E.cal < 12) { E.cal++; E.nf = E.cal === 1 ? db : Math.min(E.nf, db); return; }       // the first 0.4 s: how loud is the room?
    if (db < E.nf) E.nf += (db - E.nf) * 0.25; else if (E.st === 'idle') E.nf += (db - E.nf) * 0.005;   // the room gets louder slowly (music), quieter quickly
    if (E.nf < -85) E.nf = -85;
    if (E.paused || Date.now() < E.resumeAt) return;
    var thr = Math.max(E.nf + 11 + E.margin, -56), loud = db > thr;
    if (E.st === 'idle') {
      E.pre.push(f); if (E.pre.length > PRE) E.pre.shift();
      E.run = loud ? E.run + 1 : 0;
      if (E.run >= START) { E.st = 'speech'; E.buf = E.pre.slice(); E.pre = []; E.n = E.buf.length; E.voiced = E.run; E.quiet = 0; state('hearing'); }
      return;
    }
    E.buf.push(f); E.n++;
    if (db > thr - 3) { E.voiced++; E.quiet = 0; } else E.quiet++;
    var ms = E.n * FR / RATE * 1000;
    if (E.quiet >= END_Q || ms >= E.maxMs) finish(ms >= E.maxMs);
  }
  function finish(cut) {
    var buf = E.buf, voiced = E.voiced, keep = buf.length - Math.max(0, E.quiet - 7), ms = keep * FR / RATE * 1000;   // drop most of the trailing quiet (keep ~0.2 s)
    reset(); state('listening');
    if (voiced < MIN_V || ms < MIN_MS) return;                                   // a click, a cough, a plate going down
    var pcm = new Int16Array(keep * FR), i, j, v;
    for (i = 0; i < keep; i++) for (j = 0; j < FR; j++) { v = buf[i][j]; pcm[i * FR + j] = v < -1 ? -32768 : v > 1 ? 32767 : Math.round(v * 32767); }
    if (E.o && E.o.utter) E.o.utter(pcm, RATE, Math.round(ms), !!cut);
  }

  // ------------------------------------------------------------------ the clip as a WAV file (in memory)
  function half(pcm) { var o = new Int16Array(pcm.length >> 1), i; for (i = 0; i < o.length; i++) o[i] = (pcm[2 * i] + pcm[2 * i + 1]) >> 1; return o; }   // 16 kHz -> 8 kHz for the older relay's size limit
  function wav(pcm, rate) {
    var n = pcm.length * 2, b = new ArrayBuffer(44 + n), d = new DataView(b), i;
    function str(o, s) { for (var k = 0; k < s.length; k++) d.setUint8(o + k, s.charCodeAt(k)); }
    str(0, 'RIFF'); d.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
    d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); str(36, 'data'); d.setUint32(40, n, true);
    for (i = 0; i < pcm.length; i++) d.setInt16(44 + i * 2, pcm[i], true);
    return new Uint8Array(b);
  }
  function b64(bytes) { var s = '', i, C = 0x8000; for (i = 0; i < bytes.length; i += C) s += String.fromCharCode.apply(null, bytes.subarray(i, i + C)); return btoa(s); }

  SIC.ear = {
    can: can, start: start, stop: stop, pause: pause, on: function () { return E.on; }, hearing: function () { return E.on && E.st === 'speech'; },
    level: function () { return { db: E.lvl, floor: E.nf, margin: E.margin }; }, stricter: function (dB) { E.margin = Math.max(0, Math.min(12, dB)); },
    maxMs: function (ms) { E.maxMs = Math.max(2000, Math.min(20000, ms)); },
    wav: wav, b64: b64, half: half, _perm: permAnswer,
    _test: { E: E, frame: frame, feed: feed, finish: finish, reset: reset }
  };
})();
