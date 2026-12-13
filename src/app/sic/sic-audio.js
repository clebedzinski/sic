/* ============================================================================================
   SIC audio (v0.4): sound packs, volume / pitch, per-event switches, a reworked rep metronome
   (count-in, self-correcting clock, accents, spoken cues through Android's text-to-speech) and the rest-over message.
   Everything is synthesised with WebAudio - no audio files, works offline.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  SIC.cfg.def('sndPack', 'classic'); SIC.cfg.def('sndVol', 0.8); SIC.cfg.def('sndPitch', 0);
  SIC.cfg.def('sndTick', true); SIC.cfg.def('sndLog', true); SIC.cfg.def('sndRest', true);
  SIC.cfg.def('tempoStep', 1); SIC.cfg.def('tempoLead', 3); SIC.cfg.def('tempoAccent', true);
  SIC.cfg.def('msgMode', 'mix'); SIC.cfg.def('msgMine', []);

  function vol() { var v = Number(SIC.cfg.get('sndVol')); return isFinite(v) ? Math.max(0.05, Math.min(1, v)) : 0.8; }
  function P(f) { return f * Math.pow(2, (Number(SIC.cfg.get('sndPitch')) || 0) / 12); }

  // everything the app plays goes through one master volume
  var _gac = window.getAudioContext;
  window.getAudioContext = function () {
    var c = _gac.apply(this, arguments);
    if (c && !c._sicMaster) {
      try {
        var real = c.destination, g = c.createGain();
        g.gain.value = vol(); g.connect(real);
        Object.defineProperty(c, 'destination', { get: function () { return g; }, configurable: true });
        c._sicMaster = g;
      } catch (e) { SIC.err(e, 'master volume'); }
    }
    return c;
  };
  SIC.on('cfg:sndVol', function () { try { if (audioCtx && audioCtx._sicMaster) audioCtx._sicMaster.gain.value = vol(); } catch (e) {} });

  // ------------------------------------------------------------------ voices
  function noiseBuf(c) {
    if (!c._noise) { var n = Math.floor(c.sampleRate * 0.5), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), i; for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; c._noise = b; }
    return c._noise;
  }
  function tone(c, type, f, t, dur, peak, sweepTo) {
    if (c.rec) { c.rec.push(['t', type, f, t, dur, peak, sweepTo || 0]); return; }          // recording a score for the floating panel
    var o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (sweepTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function burst(c, t, dur, peak, type, freq, q) {
    if (c.rec) { c.rec.push(['b', t, dur, peak, type || 'highpass', freq || 2000, q || 0]); return; }
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf(c); f.type = type || 'highpass'; f.frequency.value = freq || 2000; if (q) f.Q.value = q;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + dur + 0.02);
  }
  var NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  function pitchMult() { return Math.pow(2, (Number(SIC.cfg.get('sndPitch')) || 0) / 12); }          // semitones -> multiplier (0.71 ... 1.41)
  function sendPitch() {                                                                           // the phone's speech engine takes the pitch as a float: send its IEEE-754 bits as text (Speak.pitch)
    try { if (SIC.native.available()) { var f = new Float32Array(1); f[0] = pitchMult(); SIC.native.call('speakpitch', String(new Uint32Array(f.buffer)[0])); } } catch (e) {}
  }
  function speak(txt) {
    try {
      if (SIC.native.available()) return SIC.native.call('speak', txt) === '1';          // Android text-to-speech (see Speak.java)
      var s = window.speechSynthesis; if (!s || typeof SpeechSynthesisUtterance === 'undefined') return false;
      s.cancel(); var u = new SpeechSynthesisUtterance(txt); u.rate = 1.25; u.pitch = pitchMult(); u.volume = vol(); s.speak(u); return true;
    } catch (e) { return false; }
  }
  function prepVoice() { try { if (SIC.native.available() && (SIC.cfg.get('sndPack') === 'voice' || SIC.cfg.get('sndRobin') === 'voice')) SIC.native.call('speakprep', ''); } catch (e) {} }   // warm the engine so the first word is not lost
  SIC.on('cfg:sndPack', prepVoice); SIC.on('cfg:sndRobin', prepVoice); SIC.ready(function () { sendPitch(); prepVoice(); });
  SIC.on('cfg:sndPitch', sendPitch);
  var FREQ = {
    classic: { lower: 400, bottom: 500, lift: 900, top: 500, lead: 700 }, wood: { lower: 620, bottom: 780, lift: 1100, top: 780, lead: 900 },
    bell: { lower: 523, bottom: 659, lift: 784, top: 659, lead: 587 }, digital: { lower: 330, bottom: 440, lift: 880, top: 440, lead: 660 }
  };
  var PACKS = {
    classic: { name: 'Classic beep',
      tick: function (c, t, o) { tone(c, 'sine', P(FREQ.classic[o.phase] || 600) * (o.accent ? 1.12 : 1), t, 0.09, o.accent ? 0.7 : 0.5); },
      log: function (c, t) { tone(c, 'sine', P(800), t, 0.11, 0.5); },
      rest: function (c, t, o) { var f = P(o.k === 'robin' ? 700 : 900); tone(c, 'sine', f, t, 0.13, 0.55); tone(c, 'sine', f, t + 0.2, 0.13, 0.55); tone(c, 'sine', f * 1.25, t + 0.4, 0.21, 0.55); } },
    wood: { name: 'Woodblock',
      tick: function (c, t, o) { var f = P(FREQ.wood[o.phase] || 800); tone(c, 'triangle', f, t, 0.06, o.accent ? 0.8 : 0.55, f * 0.8); burst(c, t, 0.02, 0.25, 'bandpass', f * 2, 3); },
      log: function (c, t) { tone(c, 'triangle', P(1250), t, 0.07, 0.6, P(1000)); tone(c, 'triangle', P(1600), t + 0.08, 0.08, 0.6, P(1300)); },
      rest: function (c, t, o) { var f = P(o.k === 'robin' ? 900 : 1100); [0, 0.16, 0.32].forEach(function (d, i) { tone(c, 'triangle', f * (i === 2 ? 1.25 : 1), t + d, 0.07, 0.7, f * (i === 2 ? 1 : 0.8)); }); } },
    click: { name: 'Soft click',
      tick: function (c, t, o) { burst(c, t, 0.018, o.accent ? 0.7 : 0.45, 'highpass', P(o.phase === 'lift' ? 3500 : 2200)); tone(c, 'sine', P(o.phase === 'lift' ? 220 : 150), t, 0.05, o.accent ? 0.5 : 0.3, P(60)); },
      log: function (c, t) { burst(c, t, 0.02, 0.5, 'highpass', P(2600)); burst(c, t + 0.07, 0.02, 0.5, 'highpass', P(3200)); },
      rest: function (c, t) { [0, 0.18, 0.36].forEach(function (d) { burst(c, t + d, 0.025, 0.6, 'highpass', P(2800)); tone(c, 'sine', P(180), t + d, 0.06, 0.4, P(70)); }); } },
    bell: { name: 'Bell',
      tick: function (c, t, o) { var f = P(FREQ.bell[o.phase] || 600); tone(c, 'sine', f, t, 0.5, o.accent ? 0.55 : 0.4); tone(c, 'sine', f * 2.76, t, 0.3, 0.12); tone(c, 'sine', f * 5.4, t, 0.15, 0.05); },
      log: function (c, t) { var f = P(880); tone(c, 'sine', f, t, 0.4, 0.45); tone(c, 'sine', f * 2.76, t, 0.25, 0.1); },
      rest: function (c, t, o) { var f = P(o.k === 'robin' ? 523 : 659); [0, 0.22, 0.44].forEach(function (d, i) { var ff = f * [1, 1.25, 1.5][i]; tone(c, 'sine', ff, t + d, 0.55, 0.5); tone(c, 'sine', ff * 2.76, t + d, 0.3, 0.1); }); } },
    digital: { name: 'Digital',
      tick: function (c, t, o) { tone(c, 'square', P(FREQ.digital[o.phase] || 440), t, 0.07, o.accent ? 0.28 : 0.2); },
      log: function (c, t) { tone(c, 'square', P(660), t, 0.06, 0.22); tone(c, 'square', P(990), t + 0.07, 0.08, 0.22); },
      rest: function (c, t, o) { var f = P(o.k === 'robin' ? 440 : 523); [1, 1.25, 1.5, 2].forEach(function (m, i) { tone(c, 'square', f * m, t + i * 0.1, 0.09, 0.22); }); } },
    drum: { name: 'Drums',
      tick: function (c, t, o) {
        if (o.phase === 'lower') tone(c, 'sine', P(150), t, 0.16, 0.9, P(45));
        else if (o.phase === 'lift') { burst(c, t, 0.12, 0.7, 'bandpass', P(1800), 0.8); tone(c, 'triangle', P(190), t, 0.09, 0.4, P(120)); }
        else if (o.phase === 'lead') tone(c, 'square', P(900), t, 0.03, 0.25);
        else burst(c, t, 0.035, 0.35, 'highpass', P(7000));
      },
      log: function (c, t) { tone(c, 'sine', P(150), t, 0.14, 0.8, P(45)); burst(c, t + 0.1, 0.1, 0.6, 'bandpass', P(1800), 0.8); },
      rest: function (c, t) { [0, 0.15, 0.3].forEach(function (d, i) { if (i < 2) tone(c, 'sine', P(150), t + d, 0.14, 0.8, P(45)); else burst(c, t + d, 0.18, 0.8, 'bandpass', P(1800), 0.8); }); } },
    // 0.22.0 (#62): packs made for a skin. Typewriter for Iron Ledger, chiptune for Pixel Pump, synth for Neon Forge.
    typewriter: { name: 'Typewriter',
      tick: function (c, t, o) { burst(c, t, 0.025, o.accent ? 0.75 : 0.5, 'bandpass', P(o.phase === 'lift' ? 3200 : 2400), 2); tone(c, 'square', P(o.phase === 'lift' ? 140 : 110), t, 0.03, 0.12, P(70)); },
      log: function (c, t) { burst(c, t, 0.03, 0.7, 'bandpass', P(2600), 2); burst(c, t + 0.09, 0.03, 0.6, 'bandpass', P(2200), 2); tone(c, 'sine', P(2093), t + 0.2, 0.45, 0.35); },
      rest: function (c, t, o) { [0, 0.07, 0.14, 0.21].forEach(function (d) { burst(c, t + d, 0.025, 0.6, 'bandpass', P(2500), 2); }); var f = P(o.k === 'robin' ? 1760 : 2093); tone(c, 'sine', f, t + 0.38, 0.7, 0.45); tone(c, 'sine', f * 2.4, t + 0.38, 0.4, 0.08); } },
    chip: { name: 'Chiptune',
      tick: function (c, t, o) { tone(c, 'square', P({ lower: 262, bottom: 330, lift: 523, top: 330, lead: 392 }[o.phase] || 392) * (o.accent ? 2 : 1), t, 0.06, 0.18); },
      log: function (c, t) { tone(c, 'square', P(988), t, 0.06, 0.18); tone(c, 'square', P(1319), t + 0.07, 0.2, 0.18); },
      rest: function (c, t, o) { var f = P(o.k === 'robin' ? 392 : 523); [1, 1.26, 1.5, 2, 1.5, 2].forEach(function (m, i) { tone(c, 'square', f * m, t + i * 0.085, 0.08, 0.17); }); } },
    synth: { name: 'Synth',
      tick: function (c, t, o) { var f = P({ lower: 220, bottom: 277, lift: 440, top: 277, lead: 330 }[o.phase] || 330); tone(c, 'sawtooth', f, t, 0.12, o.accent ? 0.22 : 0.15, f * 0.5); tone(c, 'sine', f * 2, t, 0.1, 0.12); },
      log: function (c, t) { tone(c, 'sawtooth', P(440), t, 0.16, 0.2, P(880)); tone(c, 'sine', P(1760), t + 0.05, 0.2, 0.1); },
      rest: function (c, t, o) { var f = P(o.k === 'robin' ? 330 : 440); [1, 1.5, 2].forEach(function (m, i) { tone(c, 'sawtooth', f * m, t + i * 0.16, 0.3, 0.18, f * m * 1.01); tone(c, 'sine', f * m * 2, t + i * 0.16, 0.25, 0.08); }); } },
    voice: { name: 'Spoken cues',
      tick: function (c, t, o) {
        if (o.beat === false) return;                                         // (a word on every count, not on the extra sounds between counts)
        var w = o.phase === 'lead' ? NUM[o.i] : (o.n === 1 ? { lower: 'lower', bottom: 'hold', lift: 'lift', top: 'hold' }[o.phase] : NUM[o.n]);
        if (!speak(w || '')) PACKS.classic.tick(c, t, o);
      },
      log: function (c, t) { PACKS.classic.log(c, t); }, rest: function (c, t, o) { PACKS.classic.rest(c, t, o); } }
  };
  // each lifter can have their own pack in Duo mode on one phone (Settings > Duo mode): the second lifter's sets, rest alerts and metronome use theirs
  function packId(o) {
    try { var k = (o && o.k) || (typeof activePartnerKey === 'function' ? activePartnerKey() : 'batman'), r = SIC.cfg.get('sndRobin'); if (k === 'robin' && appState.duoMode && r && (PACKS[r] || r === 'skin')) return r === 'skin' ? skinPack() : r; } catch (e) {}
    var pk = SIC.cfg.get('sndPack');
    return pk === 'skin' ? skinPack() : pk;
  }
  var SKINPACK = { ledger: 'typewriter', neon: 'synth', arcade: 'chip', terminal: 'digital', garage: 'drum', mono: 'click', sunrise: 'bell' };
  function skinPack() { try { return SKINPACK[SIC.skins.current().skin] || 'classic'; } catch (e) { return 'classic'; } }
  // 0.22.0: quiet interface sounds in the pack's style (off unless you turn them on): switching tabs, opening a window
  var UI = { typewriter: function (c, t) { burst(c, t, 0.02, 0.35, 'bandpass', P(2600), 2); }, chip: function (c, t, k) { tone(c, 'square', P(k === 'tab' ? 784 : 1047), t, 0.04, 0.1); }, synth: function (c, t) { tone(c, 'sine', P(660), t, 0.08, 0.12, P(990)); },
    bell: function (c, t) { tone(c, 'sine', P(1319), t, 0.25, 0.12); }, digital: function (c, t) { tone(c, 'square', P(1200), t, 0.025, 0.08); }, drum: function (c, t) { burst(c, t, 0.03, 0.25, 'highpass', P(6000)); },
    wood: function (c, t) { tone(c, 'triangle', P(1400), t, 0.04, 0.25, P(1100)); } };
  var uiLast = 0;
  function ui(kind) {
    if (!SIC.cfg.get('uiSounds') || !soundEnabled || !userInteracted || Date.now() - uiLast < 120) return false;
    uiLast = Date.now();
    try { var c = getAudioContext(), id = packId(), f = UI[id] || function (cc, t) { burst(cc, t, 0.015, 0.22, 'highpass', P(3000)); }; f(c, c.currentTime + 0.004, kind); return true; } catch (e) { SIC.err(e, 'ui sound'); return false; }
  }
  SIC.on('modal:open', function () { ui('open'); });
  SIC.ready(function () { var st = window.switchTab; if (typeof st === 'function') window.switchTab = function () { ui('tab'); return st.apply(this, arguments); }; });
  function play(kind, o) {
    var sw = { tick: 'sndTick', log: 'sndLog', rest: 'sndRest' }[kind];
    if (sw && SIC.cfg.get(sw) === false) return;
    if (!soundEnabled || !userInteracted) return;
    try {
      var c = getAudioContext(), p = PACKS[packId(o)] || PACKS.classic;
      (p[kind] || PACKS.classic[kind])(c, c.currentTime + 0.004, o || {});
    } catch (e) { SIC.err(e, 'sound ' + kind); }
  }
  var _pb = window.playBeep;
  window.playBeep = function (freq, duration, kind) {
    if (kind === 'log') return play('log');
    return _pb.apply(this, arguments);                 // anything else keeps the original beep (still through the master volume)
  };
  // the rest-over sound of the current pack as a list of notes the floating panel can play with its own audio
  function score(kind, o) {
    var rec = [], p = PACKS[packId(o)] || PACKS.classic;
    if (!p[kind] || p === PACKS.voice) p = PACKS.classic;
    try { p[kind]({ rec: rec }, 0, o || {}); } catch (e) { SIC.err(e, 'score'); }
    return rec;
  }
  function rest(k) { if (SIC.float && SIC.float.isOn()) return; play('rest', { k: k }); }   // the floating panel plays it itself while it is up
  function test() {
    var seq = [['tick', { phase: 'lower', n: 1, accent: true }, 0], ['tick', { phase: 'bottom', n: 1 }, 600], ['tick', { phase: 'lift', n: 1, accent: true }, 1200], ['tick', { phase: 'top', n: 1 }, 1800], ['log', {}, 2600], ['rest', { k: 'batman' }, 3400]];
    seq.forEach(function (s) { setTimeout(function () { play(s[0], s[1]); }, s[2]); });
  }

  // ------------------------------------------------------------------ the rep metronome
  // One rep = four parts (lower, bottom, lift, hold). Each part lasts some counts (one count = the count length, 1 s by default) and has its own
  // "sounds per second": a lift of 3 s at 5 per second plays 15 sounds, evenly spread across those 3 seconds. 0 keeps that part silent.
  var PH = [['lower', 'LOWER'], ['bottom', 'BOTTOM'], ['lift', 'LIFT'], ['top', 'HOLD']];
  function plan() {                                                           // one rep as a list of timed events (seconds from the start of the rep)
    var step = Math.max(0.25, Number(SIC.cfg.get('tempoStep')) || 1), ev = [], t = 0, sounds = 0;
    PH.forEach(function (p, pi) {
      var n = readNum(TP[pi]), r = readNum(RP[pi]), dur = n * step, i, k, cnt, at, ci;
      for (i = 1; i <= n; i++) ev.push({ t: t + (i - 1) * step, kind: 'show', phase: p[0], name: p[1] + ' (' + i + '/' + n + ')', text: p[1] });
      cnt = n > 0 && r > 0 ? Math.max(1, Math.round(dur * r)) : 0;
      for (k = 0; k < cnt; k++) {
        at = k * dur / cnt; ci = Math.min(n, Math.floor(at / step + 1e-6) + 1);
        ev.push({ t: t + at, kind: 'tick', phase: p[0], n: ci, of: n, k: k, cnt: cnt, beat: Math.abs(at / step - Math.round(at / step)) < 1e-6 });
      }
      t += dur; sounds += cnt;
    });
    ev.sort(function (a, b) { return a.t - b.t || (a.kind === 'show' ? 0 : 1) - (b.kind === 'show' ? 0 : 1); });
    return { ev: ev, len: t, sounds: sounds, step: step };
  }
  window.runMetronomeLoop = function () {
    clearInterval(metronomeInterval);
    var pl = plan(), step = pl.step * 1000, lead = Math.max(0, Math.min(10, parseInt(SIC.cfg.get('tempoLead'), 10) || 0)), n = 0, ei = 0, rep = 0, t0 = performance.now(), base = t0 + lead * step, sub0 = null;
    function show(name, text, getReady) {
      var a = $('tempoPhaseDisplay'), b = $('headerTempoPhaseDisplay');
      if (a) a.innerText = name;
      if (b) { b.innerText = text; var sub = b.nextElementSibling; if (sub) { if (sub0 === null) sub0 = sub.getAttribute('data-sic0') || (sub.setAttribute('data-sic0', sub.innerText), sub.innerText); sub.innerText = getReady ? 'GET READY' : sub0; } }
    }
    function at(e) { return base + (rep * pl.len + e.t) * 1000; }
    function fire() {
      if (!metronomeRunning) return;
      var e, now = performance.now(), guard = 0;
      if (n < lead) {                                                         // the count-in: one tick per count
        var left = lead - n; show('GET READY  ' + left, String(left), true); play('tick', { phase: 'lead', i: left });
        n++; metronomeInterval = setTimeout(fire, Math.max(0, t0 + n * step - performance.now()));   // clearInterval() also cancels this
        return;
      }
      while (guard++ < 200) {                                                 // everything that is due now (normally one event)
        e = pl.ev[ei];
        if (at(e) > now + 3) break;
        if (e.kind === 'show') show(e.name, e.text, false);
        else if (now - at(e) < 400) play('tick', { phase: e.phase, n: e.n, of: e.of, beat: e.beat, accent: SIC.cfg.get('tempoAccent') !== false && e.k === 0 && (e.phase === 'lower' || e.phase === 'lift') });   // (a sound that is late, e.g. after the phone slept, is skipped)
        ei++; if (ei >= pl.ev.length) { ei = 0; rep++; }
      }
      e = pl.ev[ei];
      metronomeInterval = setTimeout(fire, Math.max(0, at(e) - performance.now()));
    }
    fire();
  };

  // ------------------------------------------------------------------ tempo settings: the metronome pop-up's numbers, saved
  var TP = [['tpLower', 'tempoEccentric', 'Lower', 1, 1], ['tpBottom', 'tempoPause1', 'Bottom', 0, 0], ['tpLift', 'tempoConcentric', 'Lift', 1, 1], ['tpTop', 'tempoPause2', 'Hold', 1, 1]];   // key, input id, label, default, minimum
  var RP = [['tpRateLower', 'tempoRateLower', 'Lower', 1, 0], ['tpRateBottom', 'tempoRateBottom', 'Bottom', 1, 0], ['tpRateLift', 'tempoRateLift', 'Lift', 1, 0], ['tpRateTop', 'tempoRateTop', 'Hold', 1, 0]];   // sounds per second for each part
  TP.concat(RP).forEach(function (t) { SIC.cfg.def(t[0], t[3]); });
  function cfgNum(t) { var v = parseInt(SIC.cfg.get(t[0]), 10); return isFinite(v) ? Math.max(t[4], Math.min(10, v)) : t[3]; }
  function readNum(t) { var el = $(t[1]), v = el ? parseInt(el.value, 10) : NaN; return isFinite(v) ? Math.max(t[4], Math.min(10, v)) : cfgNum(t); }    // the pop-up's box, else the saved number
  function tempo() { return TP.map(cfgNum); }
  function rates() { return RP.map(cfgNum); }
  function fmtS(x) { return (Math.round(x * 100) / 100) + ' s'; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function tpApply() {                                                       // saved numbers -> the pop-up's boxes
    var changed = false;
    TP.concat(RP).forEach(function (t) { var el = $(t[1]), v = cfgNum(t); if (el && String(el.value) !== String(v)) { el.value = v; changed = true; } });
    return changed;
  }
  function tpRead() {                                                        // the pop-up's boxes -> saved numbers
    TP.concat(RP).forEach(function (t) {
      var el = $(t[1]), v = el ? parseInt(el.value, 10) : NaN; if (!isFinite(v)) return;
      v = Math.max(t[4], Math.min(10, v)); if (v !== cfgNum(t)) SIC.cfg.set(t[0], v);
    });
  }
  function repSummary() { var pl = plan(); return 'One rep: ' + fmtS(pl.len) + ', ' + plural(pl.sounds, 'sound'); }
  function partsSummary() {                                                  // "Lift 3 s x 5 per second = 15 sounds"
    var pl = plan(), out = [];
    PH.forEach(function (p, i) {
      var n = readNum(TP[i]), r = readNum(RP[i]), c = pl.ev.filter(function (e) { return e.kind === 'tick' && e.phase === p[0]; }).length;
      if (n > 0) out.push(p[1].charAt(0) + p[1].slice(1).toLowerCase() + ' ' + fmtS(n * pl.step) + (r > 0 ? ' × ' + r + ' per second = ' + plural(c, 'sound') : ': silent'));
    });
    return out.join(' · ') + '. ' + repSummary() + '.';
  }
  function refreshSums() {
    var tl = tempo(), step = Number(SIC.cfg.get('tempoStep')) || 1, el = $('tempoRateSum');
    document.querySelectorAll('[data-sum="t"]').forEach(function (x) { x.textContent = tpSummary(tl, step); });
    document.querySelectorAll('[data-sum="r"]').forEach(function (x) { x.textContent = partsSummary(); });
    if (el) el.textContent = repSummary();
  }
  var _rmi = window.restartMetronomeIfRunning;
  window.restartMetronomeIfRunning = function () { tpRead(); refreshSums(); return _rmi.apply(this, arguments); };
  TP.concat(RP).forEach(function (t) { SIC.on('cfg:' + t[0], function () { tpApply(); refreshSums(); }); });
  SIC.on('cfg:tempoStep', refreshSums);
  function popup() {                                                         // the metronome pop-up gets a second row: sounds per second for each part
    var m = $('tempoModal'), g = m && m.querySelector('.grid'), w;
    if (!g || $('tempoRateLift')) return;
    w = document.createElement('div'); w.id = 'tempoRateWrap';
    w.innerHTML = '<div class="text-[10px] muted font-bold uppercase tracking-widest mb-1.5">Sounds per second</div><div class="grid grid-cols-4 gap-2 text-xs mb-2">' +
      RP.map(function (t) { return '<div><label class="block muted mb-1">' + t[2] + '</label><input type="number" id="' + t[1] + '" value="' + cfgNum(t) + '" min="0" max="10" onchange="restartMetronomeIfRunning()" class="w-full themed-input border rounded p-1 text-center font-bold"></div>'; }).join('') +
      '</div><div class="text-[10px] muted mb-4" id="tempoRateSum"></div>';
    g.parentNode.insertBefore(w, g.nextSibling);
    refreshSums();
  }
  SIC.cfg.def('tempoAuto', false);
  // v0.14.0: the rep tempo starts OFF. The original calls startMetronome() while the app opens; until the page has finished loading that call is skipped, unless
  // "Start the rep tempo when SIC opens" is on. After that every start (the tempo button, resuming after a rest) works as before.
  (function () {
    var booting = true, orig = window.startMetronome;
    if (typeof orig === 'function') window.startMetronome = function () { if (booting && !SIC.cfg.get('tempoAuto')) { var bt = document.getElementById('metronomeToggleBtn'); if (bt) bt.innerText = 'Start Metronome'; return; } return orig.apply(this, arguments); };
    // The guard ends right after the page's own start-up has run (a timer of 0 runs after every DOMContentLoaded handler), however slow the load was.
    // (A fixed 4 s timer ran out on slow phones, first visits and big downloads, and the tempo started by itself.)
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { booting = false; }, 0); });
    else booting = false;
  })();
  SIC.ready(function () { popup(); if (tpApply() && metronomeRunning) _rmi(); });    // the original starts the metronome with its defaults before we get here

  function stepper(cls, t, i, v) {
    return '<div class="' + cls + '" data-i="' + i + '"><span>' + t[2] + '</span><div><button type="button" class="rest-adj" data-d="-1" aria-label="' + t[2] + ' lower">−</button><b data-v>' + v + '</b><button type="button" class="rest-adj" data-d="1" aria-label="' + t[2] + ' higher">+</button></div></div>';
  }
  function tempoHtml() {
    var tl = tempo(), step = Number(SIC.cfg.get('tempoStep')) || 1;
    return '<div class="text-xs font-bold">Time spent on each action</div><div class="text-[10px] muted mt-0.5 mb-2">Counts for each part of a rep. One count = ' + step + ' s (change the count length below).</div>' +
      '<div class="sic-tp">' + TP.map(function (t, i) { return stepper('sic-tp-c', t, i, tl[i]); }).join('') + '</div><div class="sic-tp-sum text-[10px] muted mt-2" data-sum="t">' + tpSummary(tl, step) + '</div>';
  }
  function rateHtml() {
    var rs = rates();
    return '<div class="text-xs font-bold">Sounds per second</div><div class="text-[10px] muted mt-0.5 mb-2">How many sounds you hear every second during each part of a rep. Example: a lift of 3 seconds at 5 per second plays 15 sounds across the lift. 0 keeps that part silent.</div>' +
      '<div class="sic-tp sic-rp">' + RP.map(function (t, i) { return stepper('sic-rp-c', t, i, rs[i]); }).join('') + '</div><div class="sic-tp-sum text-[10px] muted mt-2 leading-relaxed" data-sum="r">' + partsSummary() + '</div>';
  }
  function tpSummary(tl, step) { var per = tl[0] + tl[1] + tl[2] + tl[3]; return per + ' counts per rep · ' + (Math.round(per * step * 100) / 100) + ' s'; }
  function bindSteppers(el, sel, rows) {
    el.querySelectorAll(sel).forEach(function (c) {
      var i = parseInt(c.getAttribute('data-i'), 10);
      c.querySelectorAll('button[data-d]').forEach(function (b) {
        b.addEventListener('click', function () {
          var v = Math.max(rows[i][4], Math.min(10, cfgNum(rows[i]) + parseInt(b.getAttribute('data-d'), 10)));
          SIC.cfg.set(rows[i][0], v); c.querySelector('[data-v]').textContent = v;
          refreshSums(); restartMetronomeIfRunning();
        });
      });
    });
  }
  function tpBind(el) { bindSteppers(el, '.sic-tp-c', TP); }
  function rpBind(el) { bindSteppers(el, '.sic-rp-c', RP); }
  function ctlHtml() {
    return '<div class="flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-xs font-bold">Rep metronome</div><div class="text-[10px] muted mt-0.5" data-state>' + (metronomeRunning ? 'Running - it counts you through every rep.' : 'Stopped.') + '</div></div>' +
      '<button type="button" class="themed-input border rounded-lg px-3 py-1.5 text-[11px] font-black themed-accent-text sic-sbtn" data-go>' + (metronomeRunning ? 'Stop' : 'Start') + '</button></div>';
  }
  function ctlBind(el) {
    el.querySelector('[data-go]').addEventListener('click', function () {
      toggleMetronome();
      el.querySelector('[data-go]').textContent = metronomeRunning ? 'Stop' : 'Start';
      el.querySelector('[data-state]').textContent = metronomeRunning ? 'Running - it counts you through every rep.' : 'Stopped.';
    });
  }
  SIC.settings.group({ id: 'tempo', page: 'tempo', title: 'Rep metronome', icon: 'fa-drum', rows: [
    { type: 'html', id: 'tempoctl', label: 'Rep metronome', help: 'start stop metronome tempo on off', html: ctlHtml, bind: ctlBind },
    { type: 'html', id: 'tempofour', label: 'Time spent on each action', help: 'lower bottom lift hold top eccentric concentric pause counts tempo', html: tempoHtml, bind: tpBind },
    { type: 'html', id: 'temporate', label: 'Sounds per second', help: 'sounds per second rate ticks beeps clicks lower bottom lift hold faster slower fifteen silent', html: rateHtml, bind: rpBind },
    { key: 'tempoStep', type: 'select', label: 'Count length', def: 1, help: 'Seconds per count.', options: [[0.5, '0.5 s'], [0.75, '0.75 s'], [1, '1 s'], [1.5, '1.5 s'], [2, '2 s']], onChange: function () { restartMetronomeIfRunning(); } },
    { key: 'tempoLead', type: 'select', label: 'Count-in', def: 3, help: 'Counts before the first rep when the metronome starts or resumes after a rest.', options: [[0, 'Off'], [3, '3 counts'], [5, '5 counts']] },
    { key: 'tempoAccent', type: 'toggle', label: 'Accent the start of each rep', def: true },
    { key: 'tempoAuto', type: 'toggle', label: 'Start the rep tempo when SIC opens', def: false, help: 'Off by default. Start it any time from the tempo button at the top.' },
    { type: 'info', label: 'Sound', help: 'The sounds use your sound pack (Settings &gt; Sound &amp; alerts). "Spoken cues" says one word per count and ignores the sounds-per-second numbers (0 still keeps a part silent).' }
  ] });

  // ------------------------------------------------------------------ rest-over message
  var BUILTIN = [
    'Rest is over. Make this set your best one.', 'Brace, breathe, go.', 'Same standard as set one.', 'Control the weight. Do not let it control you.',
    'Slow is smooth. Smooth is strong.', 'One honest set at a time.', 'Eyes forward. Chalk up.', 'You already did the hard part: you showed up.',
    'Full range. Full effort.', 'Quality reps. Count them honestly.', 'Strength is built over months. Be patient.', 'Tight back, tight core, drive.',
    'Small progress is still progress.', 'Stay in the set. Nothing else matters for the next minute.', 'Leave one more good rep in the bank, then go get it.',
    'Reset your grip. Reset your focus.', 'The bar does not care how you feel. Lift anyway.', 'Make the next set look easy.', 'Smooth reps, steady breathing.',
    'You are one set closer than you were.'
  ];
  var QUOTES = [];                                     // verified, attributed quotes: { q, who, src }  (filled from sic-quotes.js)
  SIC.msgs = { BUILTIN: BUILTIN, QUOTES: QUOTES };
  // the message sources: SIC's motivation lines, the user's own, and (v0.10.0) the advice lines from sic-advice.js (switch: Settings > Sound & alerts > Advice tips)
  function parts() {
    return {
      bi: BUILTIN.map(function (t) { return { q: t }; }),
      mine: (SIC.cfg.get('msgMine') || []).map(function (t) { return { q: t, mine: true }; }),
      ad: SIC.cfg.get('adviceOn') === false ? [] : (SIC.msgs.ADVICE || [])
    };
  }
  function pool() {
    var mode = SIC.cfg.get('msgMode') || 'mix', x = parts();
    if (mode === 'off') return [];
    if (mode === 'motivation') return x.bi;
    if (mode === 'quotes') return QUOTES.length ? QUOTES : x.bi;
    if (mode === 'advice') return x.ad.length ? x.ad : x.bi;           // advice switched off in Settings > Sound & alerts: fall back to the motivation lines
    if (mode === 'mine') return x.mine;
    return x.bi.concat(QUOTES, x.ad, x.mine);
  }
  var lastMsg = '';
  function pick() {
    var nx = SIC.msgs.next; if (nx) { SIC.msgs.next = null; return nx; }  // "Show me one" (advice preview) forces the next message once
    var p = pool(), x, i; if (!p.length) return null;
    if ((SIC.cfg.get('msgMode') || 'mix') === 'mix') {                    // a hundred advice lines would otherwise be most of the mix: they get about one message in three
      x = parts(); p = (x.ad.length && Math.random() < 0.34) ? x.ad : x.bi.concat(QUOTES, x.mine);
    }
    i = Math.floor(Math.random() * p.length); if (p.length > 1 && p[i].q === lastMsg) i = (i + 1) % p.length; lastMsg = p[i].q; return p[i];
  }
  var _tr = window.triggerRestCompletionAlert, curMsg = null;
  function msgHtml(m) { return '<p class="sic-quote">' + (m.who ? '“' + h(m.q) + '”<span>— ' + h(m.who) + '</span>' : h(m.q) + (m.cred ? '<span>Inspired by ' + h(m.cred) + '</span>' : '')) + '</p>'; }
  // the alert shows who is up ("Ready, Corey?"), in their colour, and ONE message underneath (no orange sentence any more)
  function paintAlert() {
    var body = $('restAlertBody'), title = $('restAlertTitle'); if (!body) return;
    var ks = [], i; for (i = 0; i < restAlertLines.length; i++) if (ks.indexOf(restAlertLines[i].k) < 0) ks.push(restAlertLines[i].k);
    var who = ks.filter(function (k) { return appState.duoMode || partnerName(k) !== (k === 'robin' ? 'Robin' : 'Batman'); });     // solo + default name: just "Ready?"
    if (title) title.innerHTML = 'Ready' + (who.length ? ', ' + who.map(function (k) { return '<span style="color:' + (appState.duoMode ? partnerColor(k) : 'var(--brand-accent)') + '">' + h(partnerName(k)) + '</span>'; }).join(' &amp; ') : '') + '?';
    if (restAlertLines.length <= 1) curMsg = null;                      // a new alert -> a new message (kept while a 2nd lifter's rest also ends)
    if (curMsg === null) curMsg = pick() || false;
    body.innerHTML = curMsg ? msgHtml(curMsg) : '';
  }
  window.triggerRestCompletionAlert = function (k) {
    var r = _tr.apply(this, arguments);                // the original: records who, opens the dialog, sound + vibration
    try { paintAlert(); } catch (e) { SIC.err(e, 'rest alert'); }
    return r;
  };
  function addMine(text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (!text) return false;
    var a = (SIC.cfg.get('msgMine') || []).slice(); if (a.length >= 60) return false;
    a.push(text); SIC.cfg.set('msgMine', a); return true;
  }
  function clearMine() { SIC.cfg.set('msgMine', []); }
  SIC.msgs.add = addMine; SIC.msgs.clear = clearMine; SIC.msgs.pick = pick; SIC.msgs.pool = pool; SIC.msgs.mine = function () { return (SIC.cfg.get('msgMine') || []).slice(); };
  SIC.snd = { play: play, rest: rest, score: score, test: test, tempo: tempo, rates: rates, plan: plan, packs: function () { return [{ id: 'skin', name: 'Match my skin' }].concat(Object.keys(PACKS).map(function (k) { return { id: k, name: PACKS[k].name }; })); }, PACKS: PACKS, skinPack: skinPack, ui: ui };

  // ------------------------------------------------------------------ settings
  var packOpts = [['skin', 'Match my skin']].concat(Object.keys(PACKS).map(function (k) { return [k, PACKS[k].name]; }));
  function masterHtml() {
    return '<div class="flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-xs font-bold">Sound</div><div class="text-[10px] muted mt-0.5">Master switch for every sound in SIC (ticks, set logged, rest over).</div></div>' +
      '<button type="button" id="sicSndMaster" class="switch sic-sw' + (soundEnabled ? ' on' : '') + '" aria-label="Sound"><span class="dot"></span></button></div>';
  }
  SIC.settings.group({ id: 'sound', page: 'sound', title: 'Sounds', icon: 'fa-volume-high', rows: [
    { type: 'html', id: 'sndmaster', label: 'Sound', help: 'master switch mute on off', html: masterHtml, bind: function (el) {
      var b = el.querySelector('#sicSndMaster');
      b.addEventListener('click', function () { toggleSound(); b.classList.toggle('on', !!soundEnabled); });
    } },
    { key: 'sndPack', type: 'select', label: 'Sound pack', def: 'classic', help: 'The sounds for metronome ticks, a logged set and the rest-over alert. "Match my skin" picks the pack made for your skin (a typewriter for Iron Ledger, chiptune for Pixel Pump, synth for Neon Forge). "Spoken cues" uses your phone\'s voice.', options: packOpts },
    { key: 'uiSounds', type: 'toggle', label: 'Interface sounds', def: false, help: 'A quiet tick in your pack\'s style when you switch tabs or open a window.' },
    { key: 'sndVol', type: 'range', label: 'Volume', def: 0.8, min: 0.1, max: 1, step: 0.05, fmt: function (v) { return Math.round(v * 100) + '%'; } },
    { key: 'sndPitch', type: 'range', label: 'Pitch', def: 0, min: -6, max: 6, step: 1, fmt: function (v) { return (v > 0 ? '+' : '') + v; }, help: 'Semitones, applied to every pack, spoken cues included.' },
    { key: 'sndTick', type: 'toggle', label: 'Metronome ticks', def: true },
    { key: 'sndLog', type: 'toggle', label: 'Sound when a set is logged', def: true },
    { key: 'sndRest', type: 'toggle', label: 'Sound when rest is over', def: true },
    { id: 'sndtest', type: 'button', label: 'Play a test', help: 'Lower, bottom, lift, hold, set logged, rest over.', btn: 'Play' }
  ] });
  SIC.settings.action('sndtest', test);
  SIC.settings.group({ id: 'messages', page: 'sound', title: 'Rest-over message', icon: 'fa-comment-dots', rows: [
    { key: 'msgMode', type: 'select', label: 'Message after a rest', def: 'mix', help: 'Shown under "Time for your next set". Advice tips can be switched off under Advice tips, below.', options: [['mix', 'Mix of all'], ['motivation', 'Motivation lines'], ['advice', 'Advice tips'], ['quotes', 'Quotes'], ['mine', 'Only mine'], ['off', 'None']] },
    { id: 'msgadd', type: 'button', label: 'Add my own message', help: 'Up to 60 messages, 140 characters each.', btn: 'Add…' },
    { id: 'msgclear', type: 'button', label: 'Clear my messages', help: 'Removes the messages you added.', btn: 'Clear' },
    { id: 'msgtest', type: 'button', label: 'Preview', help: 'Shows the rest-over alert with a message.', btn: 'Show' }
  ] });
  SIC.settings.action('msgadd', function () {
    showCustomDialog({ title: 'Your message', message: 'Shown after a rest. Keep it short.', showInput: true, inputDefault: '', confirmText: 'Add', onConfirm: function (v) { SIC.toast(addMine(v) ? 'Message added' : 'Nothing added'); } });
  });
  SIC.settings.action('msgclear', function () {
    SIC.choose({ title: 'Clear your messages?', message: SIC.msgs.mine().length + ' message(s) will be removed.', options: [{ label: 'Clear', kind: 'danger', value: 'ok' }] }, function (v) { if (v === 'ok') { clearMine(); SIC.toast('Messages cleared'); } });
  });
  SIC.settings.action('msgtest', function () { if (typeof toggleSettingsModal === 'function' && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); triggerRestCompletionAlert('batman'); });
})();
