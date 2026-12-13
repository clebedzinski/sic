/* ============================================================================================
   Talking to Sics (v0.15.5)
     - the mic button in his chat: say one thing; he answers out loud (Settings > Sics > "Sics answers out loud")
     - Live (the button in his chat's header): a hands-free conversation. He listens, answers in a sentence or two, and listens again,
       with his chat open or closed. In a workout you just talk: "6, log that set", "make my rest four minutes", "next exercise".
       Between sets he makes the odd remark from your own numbers (last week's same set, a new PR), and tells you when your rest is up.
       "That's all", "stop listening" or the button ends it; so do 8 quiet minutes.
     - 0.16.0: with Smart Sics on, Live listens with SIC's own ears (sic-ear.js): one microphone that stays open, no beeps, and Smart Sics hears the
       clip itself. Without Smart Sics (or offline) it falls back to the phone's recognizer, which beeps each time it starts (it now waits longer
       between tries when nobody is talking, so it beeps far less).
     - speech in: Android's recognizer in the app (Listen.java), the browser's in the web edition;
       speech out: Android's text-to-speech in Sics's own lower, steadier voice (Speak.sics), the browser's in the web edition
     - the commands also work typed, and without Smart Sics (simple rules below); with Smart Sics on, the AI understands the rest
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.coach || !SIC.coach.kit) return;
  var kit = SIC.coach.kit;
  SIC.cfg.def('voiceOut', true);                                                   // he answers out loud when you spoke to him
  SIC.cfg.def('voiceRemarks', true);                                               // remarks between sets in a live conversation
  SIC.cfg.def('voiceRobot', 60);                                                   // how much robot is in his voice (0 = Android's plain voice)
  SIC.cfg.def('voiceEars', true);                                                  // 0.16.0: beep-free listening (SIC's own microphone) while Smart Sics is on
  SIC.cfg.def('micMode', 'type');                                                  // 0.19.0: the chat mic types what you say and sends it ('talk' = the old answered-out-loud way)
  SIC.cfg.def('voicePhone', '');                                                   // 0.16.0: the phone voice he uses ('' = the phone's default)
  var NAT = function () { return SIC.native.available(); };
  var WebRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var PITCH = 1062836634, RATE = 1065688760;                                       // 0.85 and 1.04 as float bits: a calm, slightly low robot voice
  var IDLE_MAX = 8 * 60 * 1000;
  var V = { live: false, turn: false, state: 'idle', h: null, rec: null, gen: 0, partial: '', partialAt: 0, heard: 0, waitReply: false, replyT: 0,
            silT: 0, capT: 0, permWait: null, sayGen: 0, watchT: 0, done: -1, restEnd: 0, restOn: false, remarkT: 0, remarked: -1,
            mode: 'rec', earOnce: false, nothing: 0, fails: 0, ns: 0, bye: false, sentVoice: null };

  // ------------------------------------------------------------------ hearing
  function can() { if (NAT()) return SIC.native.call('micok', '') === '1'; return !!WebRec; }
  function lang() { return navigator.language || 'en-US'; }
  function fire(kind, v) {
    var h = V.h; if (window.__SIC_VDBG__) window.__SIC_VDBG__.push(kind + ':' + v + (h ? '' : ' (nobody listening)'));
    if (!h) return;
    if (kind === 'partial') { V.partial = v || ''; V.partialAt = Date.now(); if (h.partial) h.partial(V.partial); armSilence(); return; }
    clearTimeout(V.silT); clearTimeout(V.capT); V.h = null;
    if (kind === 'final') { if (h.final) h.final(v || ''); }
    else if (h.end) h.end(v || 'error');
  }
  function armSilence() {                                                          // a pause after they spoke: wrap it up (some recognisers keep going)
    clearTimeout(V.silT);
    V.silT = setTimeout(function () { if (V.h && V.partial) { if (NAT()) SIC.native.call('listenstop', ''); else if (V.rec) try { V.rec.stop(); } catch (e) {} } }, 1600);
  }
  function listenOnce(h) {
    stopListen();
    var gen = ++V.gen; V.h = h; V.partial = '';
    clearTimeout(V.capT); V.capT = setTimeout(function () { if (gen === V.gen && V.h) { if (V.partial) fire('final', V.partial); else { stopListen(); h.end && h.end('nospeech'); } } }, 20000);
    if (NAT()) {
      var r = SIC.native.call('listen', lang());
      if (r === '1') return true;
      if (r === 'perm') { V.permWait = function (ok) { V.permWait = null; if (gen !== V.gen) return; if (ok) listenOnce(h); else fire('error', 'denied'); }; return true; }
      fire('error', r === 'none' ? 'none' : 'error'); return false;
    }
    if (!WebRec) { fire('error', 'none'); return false; }
    var rec, got = false;
    try { rec = new WebRec(); } catch (e) { fire('error', 'none'); return false; }
    V.rec = rec; rec.lang = lang(); rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onresult = function (e) {
      if (gen !== V.gen) return; var t = '', fin = false, i;
      for (i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) fin = true; }
      if (fin) { got = true; fire('final', t); } else fire('partial', t);
    };
    rec.onerror = function (e) { if (gen !== V.gen || got) return; got = true; fire('error', e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'no-speech' ? 'nospeech' : String(e.error)); };
    rec.onend = function () { if (gen !== V.gen || got) return; got = true; if (V.partial) fire('final', V.partial); else fire('error', 'nospeech'); };
    try { rec.start(); } catch (e) { fire('error', 'error'); return false; }
    return true;
  }
  function stopListen() {
    if (V.mode === 'ear') { if (SIC.ear) SIC.ear.pause(true); }
    V.gen++; V.h = null; clearTimeout(V.silT); clearTimeout(V.capT);
    if (NAT()) SIC.native.call('listencancel', ''); else if (V.rec) { try { V.rec.abort(); } catch (e) {} }
    V.rec = null;
  }
  // Android: what the recogniser heard (Listen.java); error codes: 6 nothing said, 7 nothing understood, 9 no microphone permission, 8 / 5 busy
  function ev(kind, v) {
    if (kind === 'perm') { if (SIC.ear && SIC.ear._perm(v === '1')) return; if (V.permWait) V.permWait(v === '1'); return; }
    if (kind === 'partial' || kind === 'final') { fire(kind, v); return; }
    if (kind === 'error') { var c = +v; fire('error', c === 6 || c === 7 ? 'nospeech' : c === 9 ? 'denied' : c === 8 || c === 5 ? 'busy' : 'error'); }
  }

  // ------------------------------------------------------------------ speaking
  function spoken(t) {
    return String(t || '').replace(/\*\*|__|`|^#+\s*/gm, '').replace(/^\s*[•*-]\s+/gm, '').replace(/\[SIC event[^\]]*\]/g, '')
      .replace(/(\d+(?:\.\d+)?)\s*(?:x|×)\s*(\d+)/g, '$1 for $2').replace(/\blbs?\b/gi, 'pounds').replace(/\bkgs?\b/gi, 'kilos')
      .replace(/\be1RM\b/gi, 'estimated one rep max').replace(/\b1RM\b/gi, 'one rep max').replace(/\bPRs\b/g, 'P Rs').replace(/\bSIC\b/g, 'sick').replace(/\bSics\b/g, 'Six')
      .replace(/[\uD83C-\uDBFF][\uDC00-\uDFFF]|[☀-➿]/g, '').replace(/\s+/g, ' ').trim();
  }
  // ---- his robot voice (the app): Android writes the sentence to a sound file, the page plays it through ring modulation, a short metallic
  //      comb, a presence lift and a compressor. Anything that fails on the way falls back to his plain voice.
  var AC = null, NOW = null;
  function actx() { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; } } if (AC.state === 'suspended') { try { AC.resume(); } catch (e) {} } return AC; }
  function robotAmt(opt) { var v = Number(opt && opt.robot != null ? opt.robot : SIC.cfg.get('voiceRobot')); return isFinite(v) ? Math.max(0, Math.min(100, v)) / 100 : 0.6; }
  function robot(ac, ab, gen, done, opt) {
    var a = robotAmt(opt), src = ac.createBufferSource(), hp = ac.createBiquadFilter(), dry = ac.createGain(), ring = ac.createGain(), osc = ac.createOscillator(), wet = ac.createGain(),
        dl = ac.createDelay(0.05), fb = ac.createGain(), comb = ac.createGain(), pres = ac.createBiquadFilter(), comp = ac.createDynamicsCompressor(), out = ac.createGain();
    src.buffer = ab; hp.type = 'highpass'; hp.frequency.value = 130;
    dry.gain.value = 1 - a * 0.55; ring.gain.value = 0; osc.type = 'sine'; osc.frequency.value = 48; wet.gain.value = a * 0.85;
    dl.delayTime.value = 0.0058; fb.gain.value = 0.25 + a * 0.3; comb.gain.value = a * 0.45;
    pres.type = 'peaking'; pres.frequency.value = 2700; pres.Q.value = 0.9; pres.gain.value = 3 + a * 3;
    comp.threshold.value = -22; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2; out.gain.value = 1.2;
    src.connect(hp); hp.connect(dry); hp.connect(ring); osc.connect(ring.gain); ring.connect(wet); hp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(comb);
    dry.connect(pres); wet.connect(pres); comb.connect(pres); pres.connect(comp); comp.connect(out); out.connect(ac.destination);
    var an = null; try { an = ac.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = 0.5; out.connect(an); MOUTH = an; } catch (e) { an = null; }     // 0.17.0: his mouth follows how loud he is
    var end = function () { if (MOUTH === an) MOUTH = null; if (NOW === src) NOW = null; try { osc.stop(); } catch (e) {} [src, hp, dry, ring, osc, wet, dl, fb, comb, pres, comp, out].forEach(function (n) { try { n.disconnect(); } catch (e) {} }); done(); };
    src.onended = end; NOW = src;
    if (gen !== V.sayGen) { end(); return; }
    osc.start(); src.start();
  }
  function robotSay(text, gen, fin, plain, opt) {
    var ac = actx(), r = ac && SIC.native.call('speakfile', PITCH + ' ' + RATE + '|' + text), bar = r ? r.indexOf('|') : -1;
    if (!ac || bar < 1) { plain(); return; }
    var id = r.slice(0, bar), file = r.slice(bar + 1), t0 = Date.now();
    (function wait() {
      if (gen !== V.sayGen) return;
      var st = SIC.native.call('speakfiledone', id);
      if (st === '1') { load(); return; }
      if (st === 'e' || Date.now() - t0 > 8000) { plain(); return; }
      setTimeout(wait, 70);
    })();
    function load() {
      var x = new XMLHttpRequest();
      x.open('GET', 'file://' + file); x.responseType = 'arraybuffer';
      x.onload = function () { if (gen !== V.sayGen) return; if (!x.response || !x.response.byteLength) { plain(); return; } ac.decodeAudioData(x.response, function (ab) { robot(ac, ab, gen, fin, opt); }, plain); };
      x.onerror = plain;
      try { x.send(); } catch (e) { plain(); }
    }
  }
  var MOUTH = null, TALK = 0, LVL = new Uint8Array(512);
  function level() {                                                              // 0.17.0: how loud he is right now, 0..1 (-1: talking, but the phone speaks directly so there is nothing to measure)
    if (!TALK) return 0;
    if (!MOUTH) return -1;
    try { MOUTH.getByteTimeDomainData(LVL); var i, sum = 0, v; for (i = 0; i < MOUTH.fftSize; i++) { v = (LVL[i] - 128) / 128; sum += v * v; } return Math.min(1, Math.sqrt(sum / MOUTH.fftSize) * 3.2); } catch (e) { return -1; }
  }
  function speak(text, done, opt) {
    var aside = V.mode === 'ear' && V.live && V.state === 'listening';              // said in passing (a timer, a quip) while he listens: listen again after
    var gen = ++V.sayGen, fin = function () { if (gen !== V.sayGen) return; V.sayGen++; TALK = 0; SIC.emit('voice:talk', false); if (aside && V.live && V.mode === 'ear' && V.state === 'listening' && SIC.ear) SIC.ear.pause(false); if (done) done(); };
    text = spoken(text); if (!text) { setTimeout(fin, 0); return; }
    TALK = gen; SIC.emit('voice:talk', true);
    var max = 2500 + text.length * 95;
    if (V.mode === 'ear' && SIC.ear) SIC.ear.pause(true);                          // he never hears himself
    var phone = function () { if (gen === V.sayGen) phoneSpeak(text, gen, fin, max, opt); };
    if (SIC.voices && SIC.voices.online(opt)) { SIC.voices.say(text, opt, gen, fin, phone); return; }   // 0.16.0: a natural online voice (falls back to the phone's)
    phone();
  }
  function phoneSpeak(text, gen, fin, max, opt) {
    if (NAT()) voiceSync(opt);
    if (NAT() && robotAmt(opt) > 0) { robotSay(text, gen, fin, function () { if (gen === V.sayGen) plainNative(text, gen, fin, max); }, opt); return; }
    if (NAT()) { plainNative(text, gen, fin, max); return; }
    webSpeak(text, fin, max, opt);
  }
  function voiceSync(opt) { var n = opt && opt.phone != null ? opt.phone : String(SIC.cfg.get('voicePhone') || ''); if (n !== V.sentVoice) { SIC.native.call('speakvoice', n); V.sentVoice = n; } }
  function plainNative(text, gen, fin, max) {
    if (NAT()) {
      var r = SIC.native.call('speaksics', PITCH + ' ' + RATE + '|' + text), t0 = Date.now(), started = false;
      if (r !== '1') { setTimeout(fin, Math.min(max, 1200)); return; }
      (function poll() {
        if (gen !== V.sayGen) return;
        var b = SIC.native.call('speakbusy', '') === '1', t = Date.now() - t0;
        if (b) started = true;
        if ((started && !b) || (!started && t > 3000) || t > max) { fin(); return; }
        setTimeout(poll, 180);
      })();
      return;
    }
  }
  function webSpeak(text, fin, max, opt) {
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
      try {
        var u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices() || [], pick = null, want = opt && opt.phone != null ? opt.phone : String(SIC.cfg.get('voicePhone') || '');
        if (want) pick = vs.filter(function (v) { return v.name === want; })[0] || null;
        if (!pick) ['Google UK English Male', 'Daniel', 'Alex', 'Microsoft Guy', 'Google US English'].some(function (n) { pick = vs.filter(function (v) { return v.name.indexOf(n) === 0; })[0] || null; return !!pick; });
        if (pick) u.voice = pick; u.pitch = 0.85; u.rate = 1.04; u.onend = fin; u.onerror = fin;
        speechSynthesis.cancel(); speechSynthesis.speak(u); setTimeout(fin, max + 1500);
        return;
      } catch (e) {}
    }
    setTimeout(fin, Math.min(max, 1500));
  }
  function hush() { if (TALK) { TALK = 0; SIC.emit('voice:talk', false); } V.sayGen++; if (NOW) { try { NOW.stop(); } catch (e) {} } if (NAT()) SIC.native.call('speakstop', ''); else { try { speechSynthesis.cancel(); } catch (e) {} } }
  function playBuf(ab, gen, fin, opt) { var ac = actx(); if (!ac) { fin(); return; } robot(ac, ab, gen, fin, opt); }     // sic-voices.js: an online voice through the same robot effects
  function say(text, then) { kit.say(text, { quiet: false, talk: true }); speak(text, then); }     // bubble + voice (and his chat, if it is open)

  // ------------------------------------------------------------------ what they said
  var NAME = /^(?:(?:hey|ok|okay|yo|alright|all right|so|and)\s+)?(?:6|six|sics|sicks|sick|sex|sixx|siks|seeks)\b(?![\s,.!]*(?:reps?|pounds?|lbs|kilos?|kg|plates?|sets?|minutes?|seconds?|more|left|of|times|for|x)\b)[,.!]?\s*/i;
  function tidyHeard(t) { t = String(t || '').replace(/\s+/g, ' ').trim(); var s = t.replace(NAME, ''); return s.split(' ').length >= 1 && s !== t && s.length > 1 ? s : t; }
  var END = /^(?:ok(?:ay)?\s+)?(?:that'?s all|that is all|stop listening|i'?m done talking|we'?re done|goodbye|good bye|bye|bye bye|see you|see ya|later|end (?:the )?(?:chat|conversation)|go to sleep|be quiet|quiet|shush|shut up|stop talking)(?:\s+(?:for now|now|thanks|thank you))?[.!]?$/i;
  var BYE = ['Alright. I will be right here.', 'Got it. Holler when you need me.', 'Standing by.'];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function heard(raw) {
    var t = tidyHeard(raw); showHeard('');
    if (!t) { next(); return; }
    V.heard = Date.now();
    if (END.test(t)) { var l = V.live; liveStop(); if (l) say(pick(BYE)); return; }
    if (/^(?:cancel|never ?mind|forget it|nothing)$/i.test(t)) { next(); return; }
    V.turn = true; setState('thinking');
    if (!kit.isOpen()) kit.say('…', { quiet: true, stay: true });
    if (SIC.ai && SIC.ai.handles && SIC.ai.handles(t, true) && !SIC.cfg.get('aiAsked')) { SIC.coach.open(); SIC.coach.ask(t, true); V.turn = V.live; setState(V.live ? 'paused' : 'idle'); return; }
    V.waitReply = true; clearTimeout(V.replyT);
    V.replyT = setTimeout(function () { if (V.waitReply) { V.waitReply = false; afterReply(); } }, 40000);
    SIC.coach.ask(t, true);
  }
  // 0.19.0: he answers out loud by default, typed or said (Corey: "Even if you're typing he answers spoken (and written in the window)"),
  // unless "Sics answers out loud" is off or the phone's media volume is all the way down.
  function muted() { if (!NAT()) return false; var v = SIC.native.call('vol', ''); return v === '0'; }
  V.askedAt = 0;
  SIC.on('coach:asked', function () { if (!V.waitReply && !V.live) V.askedAt = Date.now(); });
  SIC.on('coach:reply', function (text) {
    if (V.waitReply || V.live || !V.askedAt || Date.now() - V.askedAt > 60000) return;
    V.askedAt = 0;
    if (!text || SIC.cfg.get('voiceOut') === false || muted()) return;
    setState('speaking'); speak(text, function () { if (V.state === 'speaking') setState('idle'); });
  });
  SIC.on('coach:reply', function (text) {
    if (!V.waitReply) return;
    V.waitReply = false; clearTimeout(V.replyT);
    if (text && SIC.cfg.get('voiceOut') !== false && !muted()) { setState('speaking'); speak(text, afterReply); } else afterReply();
  });
  function afterReply() { if (V.bye) { V.bye = false; liveStop(); return; } V.turn = V.live; if (!V.live && V.mode === 'ear') { V.earOnce = false; if (SIC.ear) SIC.ear.stop(); V.mode = 'rec'; } if (V.live) next(); else setState('idle'); }
  function next() { if (!V.live) { setState('idle'); return; } waitGuide(V.mode === 'ear' ? earTurn : listenTurn); }
  function waitGuide(fn) { var n = 0; (function w() { if (SIC.coach.status().guiding && n++ < 80) { setTimeout(w, 400); return; } setTimeout(fn, 250); })(); }

  // ------------------------------------------------------------------ the conversation
  function listenTurn() {
    if (!V.live) return;
    if (V.h && V.state === 'listening') return;                                     // already listening: a second call must not cut off what is being said
    if (document.hidden || (document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-in') !== null && kit.isOpen())) { setState('paused'); return; }
    setState('listening');
    listenOnce({
      partial: function (t) { showHeard(t); },
      final: function (t) { V.ns = 0; heard(t); },
      end: function (why) {
        if (!V.live) return;
        showHeard('');
        if (why === 'denied') { liveStop(); say('I need the microphone for that. Allow it, then tap Live again.'); return; }
        if (why === 'none') { liveStop(); say('This phone has no speech recognizer I can use.'); return; }
        if (Date.now() - V.heard > IDLE_MAX) { liveStop(); say('I\'ll stop listening now. Tap Live when you need me.'); return; }
        V.ns = why === 'nospeech' ? V.ns + 1 : 0;
        setTimeout(listenTurn, why === 'busy' ? 900 : Math.min(4000, 300 * Math.pow(2, Math.max(0, V.ns - 1))));      // 0.16.0: quiet room = longer gaps = fewer beeps
      }
    });
  }
  function useEar() { return SIC.cfg.get('voiceEars') !== false && !!(SIC.ear && SIC.ear.can() && SIC.ai && SIC.ai.canHear && SIC.ai.canHear()); }
  function liveStart(forceRec) {
    if (V.live) return;
    V.mode = !forceRec && useEar() ? 'ear' : 'rec'; V.fails = 0; V.nothing = 0; V.ns = 0; V.bye = false;
    if (V.mode === 'rec' && !can()) { say('I can\'t hear you on this ' + (NAT() ? 'phone: it has no speech recognizer. Switch Smart Sics on and I can use my own ears.' : 'browser. Try Chrome.')); return; }
    V.live = true; V.turn = true; V.heard = Date.now(); seed(); ui();
    if (V.mode === 'ear') earOpen();
    if (NAT()) SIC.native.call('speakprep', '');
    clearInterval(V.watchT); V.watchT = setInterval(watch, 700);
    setState('speaking'); say(pick(['I\'m listening.', 'Go ahead. I\'m listening.', 'Listening.']), next);
  }
  function liveStop() {
    var was = V.live; V.live = false; V.turn = false; V.waitReply = false; V.earOnce = false;
    clearInterval(V.watchT); clearTimeout(V.remarkT); stopListen(); if (SIC.ear) SIC.ear.stop(); V.mode = 'rec'; setState('idle');
    return was;
  }
  // 0.19.0: the mic as one-time voice typing (the default): what you say shows in the box as you talk and is sent to Sics when you stop. His answer is written
  // (and spoken only if "Sics answers out loud" is on and Settings say the mic talks). Falls back to the old way where this phone has no speech recognizer.
  function dictate() {
    var p = kit.panel(), inp = p && p.querySelector('[data-in]');
    if (V.dict) { if (NAT()) SIC.native.call('listenstop', ''); else if (V.rec) try { V.rec.stop(); } catch (e) {} return; }
    if (!can()) { if (useEar()) { V.mode = 'ear'; V.earOnce = true; V.turn = true; V.fails = 0; setState('listening'); earOpen(); return; } say('I can\'t hear you on this ' + (NAT() ? 'phone: it has no speech recognizer.' : 'browser. Try Chrome.')); return; }
    if (V.state === 'speaking') hush();
    V.dict = true; V.turn = false; V.mode = 'rec'; setState('listening'); if (inp) { inp.value = ''; inp.setAttribute('placeholder', 'Listening… say it, then stop'); }
    function done() { V.dict = false; setState('idle'); if (inp) inp.setAttribute('placeholder', inp.getAttribute('data-ph') || 'Ask me or tell me where to go'); }
    listenOnce({ partial: function (t) { if (inp) { inp.value = t; try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {} } },
      final: function (t) { done(); t = String(t || '').trim(); if (!t) return; if (inp) inp.value = ''; SIC.emit('voice:dictated', t); kit.open && kit.open(); SIC.coach.ask(t, true); },
      end: function (why) { done(); if (why === 'denied') say('I need the microphone for that. Allow it and try again.'); else if (why === 'none') say('This phone has no speech recognizer I can use.'); else if (why === 'nospeech') kit.note && kit.note('Didn\'t catch anything. Tap the mic and try again.'); } });
  }
  function once() {                                                                 // the mic button: one thing, answered out loud
    if (V.live) { liveStop(); return; }
    if (SIC.cfg.get('micMode') !== 'talk') { dictate(); return; }
    if (V.state === 'speaking') hush();
    if (useEar()) { V.mode = 'ear'; V.earOnce = true; V.turn = true; V.fails = 0; setState('listening'); earOpen(); return; }   // 0.16.0: no beep here either
    if (!can()) { say('I can\'t hear you on this ' + (NAT() ? 'phone: it has no speech recognizer.' : 'browser. Try Chrome.')); return; }
    V.turn = true; setState('listening');
    listenOnce({ partial: function (t) { showHeard(t); }, final: function (t) { heard(t); },
      end: function (why) { showHeard(''); V.turn = false; setState('idle'); if (why === 'denied') say('I need the microphone for that. Allow it and try again.'); else if (why === 'none') say('This phone has no speech recognizer I can use.'); } });
  }

  // ------------------------------------------------------------------ 0.16.0: the conversation with SIC's own ears (no recognizer, no beeps)
  function earOpen() {
    SIC.ear.maxMs(SIC.ai.relayVer() >= 7 ? 15000 : 12000);
    SIC.ear.start({
      state: function (s) { if (V.mode !== 'ear') return; if (s === 'hearing' && V.state === 'listening') showHeard('…'); else if (s === 'listening' && V.state === 'listening') showHeard(''); },
      utter: function (pcm, rate, ms, cut) {
        if (!(V.mode === 'ear' && (V.live || V.earOnce) && V.state === 'listening')) return;
        if (cut) { V.cuts = (V.cuts || 0) + 1; if (V.cuts >= 2) { SIC.ear.stricter(SIC.ear.level().margin + 3); return; } } else V.cuts = 0;   // 15 s with no pause, twice: music, not someone talking to him
        earHeard(pcm, rate, false);
      },
      fail: function (why) {
        if (V.mode !== 'ear') return;
        var wasOnce = V.earOnce; V.earOnce = false;
        if (why === 'denied') { liveStop(); say('I need the microphone for that. Allow it, then try again.'); return; }
        if (V.live) { V.live = false; liveStop(); liveStart(true); } else if (wasOnce) { V.turn = false; setState('idle'); if (can()) once(); }   // no ears of my own here: the phone's recognizer
      }
    });
    SIC.ear.pause(V.state !== 'listening');
  }
  function earTurn() {
    if (!V.live || V.mode !== 'ear') return;
    if (document.hidden) { setState('paused'); return; }
    setState('listening'); showHeard(''); SIC.ear.pause(false);
  }
  function earHeard(pcm, rate, retried) {
    SIC.ear.pause(true); V.heard = Date.now(); setState('thinking');
    if (!kit.isOpen()) kit.say('…', { quiet: true, stay: true });
    var small = SIC.ai.relayVer() < 7, p = small ? SIC.ear.half(pcm) : pcm, r = small ? rate / 2 : rate, maxN = r * (small ? 7 : 15);
    if (p.length > maxN) p = p.subarray(p.length - maxN);                          // (the older relay takes about 7 s of sound: the end of what was said matters most)
    V.waitReply = true; clearTimeout(V.replyT);
    V.replyT = setTimeout(function () { if (V.waitReply) { V.waitReply = false; afterReply(); } }, 40000);
    var sent = SIC.ai.hear(SIC.ear.b64(SIC.ear.wav(p, r)), function (res) {
      if (res.heard) showHeard(res.heard);
      if (res.busy) { V.waitReply = false; clearTimeout(V.replyT); afterEar(); return; }
      if (res.nothing) { V.waitReply = false; clearTimeout(V.replyT); kit.hideSay(); V.nothing++; if (V.nothing >= 3) SIC.ear.stricter(Math.min(12, (V.nothing - 2) * 3)); afterEar(); return; }   // a noisy room: he gets a little harder to set off each time
      if (res.error) {
        V.waitReply = false; clearTimeout(V.replyT);
        if (res.error === 'big' && !retried) { SIC.cfg.set('aiRelayVer', 6); earHeard(pcm, rate, true); return; }
        V.fails++;
        if (V.fails >= 3 && V.live) { setState('speaking'); say('My online ears keep dropping out. Switching to the phone\'s listening.', function () { V.live = false; liveStop(); liveStart(true); }); return; }
        setState('speaking'); say(res.error === 'limit' ? 'I\'ve hit my limit for a bit. Say it again in a minute.' : 'I lost the connection for a second. Say that again?', afterEar);
        return;
      }
      V.fails = 0; V.nothing = 0; SIC.ear.stricter(0);
      if (res.bye) V.bye = true;
      if (!V.live) V.earOnce = false;
    });
    if (!sent) { V.waitReply = false; clearTimeout(V.replyT); afterEar(); }
  }
  function afterEar() { if (V.earOnce && !V.live) { V.earOnce = false; V.turn = false; SIC.ear.stop(); V.mode = 'rec'; setState('idle'); return; } if (V.live) next(); else setState('idle'); }

  // ------------------------------------------------------------------ between sets (live only): a remark after a set, and "rest is up"
  function recap() { try { return SIC.float && SIC.float.quick && SIC.float.quick.recap ? SIC.float.quick.recap() : null; } catch (e) { return null; } }
  function seed() { var r = recap(); V.done = r ? r.count || 0 : -1; V.restOn = !!(r && r.rest); V.restEnd = r && r.rest ? r.rest.end : 0; }
  function watch() {
    if (!V.live) return;
    var r = recap(); if (!r) return;
    var n = r.count || 0;
    if (V.done >= 0 && n > V.done && r.last && V.remarked !== n) { V.remarked = n; clearTimeout(V.remarkT); V.remarkT = setTimeout(function () { remark(); }, 1400); }
    V.done = n;
    if (r.rest) { V.restOn = true; V.restEnd = r.rest.end; }
    else if (V.restOn) { V.restOn = false; if (Date.now() >= V.restEnd - 1500) restUp(r); }        // it ran out (skipping it early says nothing)
  }
  function calm(fn, tries) {                                                       // only speak up while he is just listening (not mid-sentence from them)
    tries = tries || 0;
    if (!V.live) return;
    if (V.state === 'listening' && !(V.partial && Date.now() - V.partialAt < 2500) && !(V.mode === 'ear' && SIC.ear && SIC.ear.hearing())) { stopListen(); fn(); return; }
    if (tries < 12) setTimeout(function () { calm(fn, tries + 1); }, 1500);
  }
  function remark() {
    if (SIC.cfg.get('voiceRemarks') === false) return;
    var r = recap(); if (!r || !r.last) return;
    var L = r.last, pr = prCheck(L.ex, L.w, L.r), lw = L.lastWeek, notable = !!pr || (lw && lw.r != null && L.r != null && (L.r !== lw.r || (L.w != null && lw.w != null && L.w !== lw.w)));
    if (L.type === 'Warmup' && !pr) return;
    if (!notable && Math.random() < 0.45) return;                                  // not every set: a training partner, not a commentator
    calm(function () {
      if (SIC.ai && SIC.ai.event && SIC.ai.event(eventText(r, pr))) { setState('thinking'); V.waitReply = true; clearTimeout(V.replyT); V.replyT = setTimeout(function () { if (V.waitReply) { V.waitReply = false; afterReply(); } }, 25000); return; }
      setState('speaking'); say(template(r, pr), next);
    });
  }
  function fmt(x) { return x ? (x.w != null ? x.w : '?') + ' x ' + (x.r != null ? x.r : '?') : '-'; }
  function eventText(r, pr) {
    var L = r.last, t = 'They just logged ' + L.ex + ', set ' + L.n + ' of ' + L.of + ' (' + L.type + '): ' + fmt(L) + ' lbs.';
    t += L.lastWeek ? ' Same set last time: ' + fmt(L.lastWeek) + '.' : ' No record of this set last time.';
    if (pr) t += ' THIS IS A NEW PERSONAL RECORD (' + pr.what + '; their best before: ' + pr.before + '). Celebrate it your way: deadpan, maybe one dry joke comparing it to one of your own machine records.';
    if (r.rest) t += ' Their rest timer: ' + SIC.rest.clock((r.rest.end - Date.now()) / 1000) + '.';
    if (r.next) t += ' Next: ' + r.next.ex + ' set ' + r.next.n + (r.next.lastWeek ? ' (last time ' + fmt(r.next.lastWeek) + ')' : '') + '.';
    return t + ' Say ONE short, natural thing a training partner who knows their numbers would say right now (read aloud; one or two short sentences). You may ask how they feel. Do not call any tools.';
  }
  var JOKES = ['Last time I set a record, I synced 400 gigabytes in four point six seconds. This is better.', 'My servos are jealous.', 'I am logging that one twice. Just to be safe.',
    'I would high five you, but my firmware does not support that yet.', 'That is a bigger jump than my last firmware update.', 'My cooling fan just kicked on.'];
  function template(r, pr) {
    var L = r.last, lw = L.lastWeek, out;
    if (pr) return 'New PR. ' + (L.w != null ? L.w + ' for ' + L.r + '. ' : '') + pick(JOKES);
    if (lw && lw.r != null && L.r != null && L.w != null && lw.w != null && L.w === lw.w) {
      if (L.r > lw.r) out = pick([L.r + '. That is ' + (L.r - lw.r) + ' more than last week. Good.', 'Up from ' + lw.r + ' last week. That is progress.']);
      else if (L.r < lw.r) out = pick([L.r + '. You got ' + lw.r + ' on this set last week. Feeling alright today, boss?', 'A little short of last week\'s ' + lw.r + '. Breathe. You have the next one.']);
      else out = pick(['Same as last week. Let\'s beat it next set.', 'Matched last week. Solid.']);
    } else if (lw && L.w != null && lw.w != null && L.w > lw.w) out = L.w + ' pounds. Up from ' + lw.w + '. Strong.';
    else out = pick(['Logged. Breathe.', 'Good set.', 'Noted. Recover.']);
    if (r.rest && Math.random() < 0.5) out += ' ' + spokenClock((r.rest.end - Date.now()) / 1000) + ' on the clock.';
    return out;
  }
  function spokenClock(s) { s = Math.max(0, Math.round(s / 15) * 15); var m = Math.floor(s / 60), x = s % 60; return (m ? m + (m === 1 ? ' minute' : ' minutes') : '') + (m && x ? ' ' : '') + (x ? x + ' seconds' : ''); }
  function restUp(r) {
    if (!r) return;
    var nx = r.next, t = 'Rest is up.';
    if (nx) t += ' ' + nx.ex + ', set ' + nx.n + '.' + (nx.lastWeek && nx.lastWeek.r != null ? ' Last time, ' + (nx.lastWeek.w != null ? nx.lastWeek.w + ' for ' : '') + nx.lastWeek.r + '.' : '');
    else if (r.done) t += ' That was the last set. Say "finish" when you are ready.';
    calm(function () { setState('speaking'); say(t, next); });
  }
  // a new personal record? (the heaviest weight they have ever logged on this exercise, or the most reps at this weight or heavier)
  function prCheck(ex, w, r) {
    if (w == null || r == null || !(w > 0) || !(r > 0)) return null;
    var bw = 0, bwr = 0, brAt = 0, seen = false;
    (appState.history || []).forEach(function (h) {
      (h.exercises || []).forEach(function (e) {
        if ((e.exercise || e.name) !== ex) return;
        (e.sets || []).forEach(function (s) {
          var sw = Number(s.weight), sr = Number(s.reps); if (!(sw > 0) || !(sr > 0)) return; seen = true;
          if (sw > bw || (sw === bw && sr > bwr)) { bw = sw; bwr = sr; }
          if (sw >= w && sr > brAt) brAt = sr;
        });
      });
    });
    if (!seen) return null;                                                        // the first time ever is not a record yet
    if (w > bw) return { what: 'heaviest ' + ex + ' ever: ' + w + ' lbs', before: bw + ' x ' + bwr };
    if (r > brAt) return { what: 'most reps at ' + w + ' lbs or more: ' + r, before: brAt ? brAt + ' reps' : 'none' };
    return null;
  }

  // ------------------------------------------------------------------ hands-free rules (they work typed too, and without Smart Sics)
  var WORDN = { zero: 0, one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
  function words2num(q) { return q.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[ -](one|two|three|four|five|six|seven|eight|nine)\b/g, function (m, a, b) { return WORDN[a] + WORDN[b]; })
    .replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/g, function (m) { return WORDN[m]; })
    .replace(/\bhalf (?:a )?minute\b/g, '30 seconds').replace(/\ba minute and a half\b/g, '90 seconds').replace(/\b(\d+) and a half minutes?\b/g, function (m, a) { return (+a * 60 + 30) + ' seconds'; }); }
  function quickOk() { return !!(SIC.float && SIC.float.quick && SIC.float.quick.put); }
  function body(q) { return words2num(q.replace(NAME, '')); }
  var LOGQ = { test: function (q) { var b = body(q); return quickOk() && /\b(log|tick|check off|mark)\b/.test(b) && (/\bset\b/.test(b) || b.split(' ').length <= 7) && !/\b(weight|food|meal|water|calories|sleep|steps|body|waist|fat|eat|ate|drank)\b/.test(b); } };
  var RESTQ = { test: function (q) { var b = body(q); return quickOk() && /\b(rest|timer|clock)\b/.test(b) && /\b\d+\b/.test(b) && /\b(min|mins|minute|minutes|sec|secs|second|seconds)\b/.test(b); } };
  function parseSet(b) {
    var w = null, r = null, m;
    if ((m = /\b(\d+(?:\.\d+)?)\s*(?:pounds?|lbs?|kilos?|kg)?\s*(?:for|times|x|by)\s*(\d+)\b/.exec(b))) { w = +m[1]; r = +m[2]; }
    else {
      if ((m = /\b(\d+)\s*reps?\b/.exec(b))) r = +m[1];
      if ((m = /\b(\d+(?:\.\d+)?)\s*(?:pounds?|lbs?|kilos?|kg)\b/.exec(b))) w = +m[1];
      if (r == null && w == null && (m = /^(\d+)\b/.exec(b))) r = +m[1];                  // "8, log it"
    }
    return { w: w, r: r };
  }
  function restSecs(b) {
    var m = /\b(\d+(?:\.\d+)?)\s*(?:more|extra|additional|less|fewer)?\s*(min|mins|minute|minutes|sec|secs|second|seconds)\b/.exec(b); if (!m) return null;
    var v = +m[1] * (/^m/.test(m[2]) ? 60 : 1), add = /\b(add|bump|more|another|extra|plus|give me)\b/.test(b) && !/\b(to|make it|set it|up to)\b/.test(b), less = /\b(take|less|minus|cut|shorter|off)\b/.test(b);
    return { v: Math.round(v), add: add || less, sign: less ? -1 : 1 };
  }
  function addRules() {
    var add = SIC.coach.addIntent; if (!add) return;
    add({ id: 'vlog', re: LOGQ, run: function (q) {
      var b = body(q), p = parseSet(b), res = SIC.float.quick.put(p.w, p.r, true), r = recap();
      if (!res.ok) return { say: 'I could not log it: ' + (res.why || 'there is no set to log') + '.', chips: true };
      var L = r && r.last;
      return { say: 'Logged' + (L ? ': ' + (L.w != null ? L.w + ' x ' : '') + (L.r != null ? L.r : '') : '') + '.' };
    } }, 'rest');
    add({ id: 'vrest', re: RESTQ, run: function (q) {
      var b = body(q), x = restSecs(b), r = recap(), k = r && r.rest ? r.rest.k : 'batman', t = typeof partnerRestTimers !== 'undefined' ? partnerRestTimers[k] : null, cur;
      if (!x || !t) return { say: 'I could not change the rest timer.', chips: true };
      cur = t.endAt > 0 ? (t.total || t.duration || 0) : (t.duration || 240);
      SIC.rest.adjust(k, x.add ? x.sign * x.v : x.v - cur);
      t = partnerRestTimers[k];
      return { say: t.endAt > Date.now() + 1000 ? 'Done. ' + SIC.rest.clock((t.endAt - Date.now()) / 1000) + ' left.' : t.endAt > 0 ? 'Done. That makes this rest over.' : 'Done. Your next rest is ' + SIC.rest.clock(t.duration) + '.' };
    } }, 'rest');
    add({ id: 'vskiprest', re: { test: function (q) { return quickOk() && /\b(skip|end|stop|cancel|kill)\b( the| my)? (rest|timer)\b/.test(body(q)); } }, run: function () {
      return { say: SIC.float.quick.skipRest() ? 'Rest skipped. Let\'s go.' : 'There is no rest running.' }; } }, 'rest');
    add({ id: 'vnext', re: { test: function (q) { return quickOk() && /^(?:(?:go to|go|move to|move on to|skip to) )?(?:the )?next exercise$|^(?:skip )?(?:this|the) exercise$/.test(body(q)); } }, run: function () {
      var ok = SIC.float.quick.skip(), r = recap(); return { say: ok && r && r.next ? 'Next up: ' + r.next.ex + '.' : 'There is no next exercise.' }; } }, 'rest');
    add({ id: 'vprev', re: { test: function (q) { return quickOk() && /^(?:(?:go )?back to )?(?:the )?(?:previous|last) exercise$|^go back$/.test(body(q)); } }, run: function () {
      var ok = SIC.float.quick.prev(), r = recap(); return { say: ok && r && r.next ? 'Back to ' + r.next.ex + '.' : 'There is nothing before this one.' }; } }, 'rest');
    add({ id: 'vundo', re: { test: function (q) { return quickOk() && /^(?:undo|undo (?:that|the last set|last set|it)|scratch that)$/.test(body(q)); } }, run: function () {
      return { say: SIC.float.quick.undo() ? 'Undone.' : 'Nothing to undo.' }; } }, 'rest');
  }

  // ------------------------------------------------------------------ in his chat: the mic, Live, and what he is doing
  var MIC = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';
  var WAVE = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M3 10h2v4H3zm4-3h2v10H7zm4-4h2v18h-2zm4 4h2v10h-2zm4 3h2v4h-2z"/></svg>';
  var built = false;
  function build() {
    if (built) return; var p = kit.panel(); if (!p) return; built = true;
    var f = p.querySelector('[data-form]'), go = f && f.querySelector('button[type="submit"]'), head = p.querySelector('.sic-co-head'), x = head && head.querySelector('[data-x]');
    var m = document.createElement('button'); m.type = 'button'; m.className = 'sic-co-mic'; m.setAttribute('data-mic', ''); m.setAttribute('aria-label', 'Say it instead of typing'); m.title = 'Say it'; m.innerHTML = MIC;
    if (f && go) f.insertBefore(m, go);
    var l = document.createElement('button'); l.type = 'button'; l.className = 'sic-co-live'; l.setAttribute('data-live', ''); l.setAttribute('aria-label', 'Live conversation: talk with Sics hands-free'); l.innerHTML = WAVE + '<span>Live</span>';
    if (head && x) head.insertBefore(l, x);
    var st = document.createElement('div'); st.className = 'sic-co-vs hidden'; st.setAttribute('data-vs', ''); st.setAttribute('aria-live', 'polite'); st.innerHTML = '<i></i><span data-vt></span><em data-vh></em>';
    if (f) f.parentNode.insertBefore(st, f);
    m.addEventListener('click', function () { once(); });
    l.addEventListener('click', function () { if (V.live) { liveStop(); hush(); say('Alright. I will be right here.'); } else liveStart(); });
    var inp = f && f.querySelector('[data-in]');
    if (inp) { inp.addEventListener('focus', function () { if (V.live && V.state === 'listening') { stopListen(); setState('paused'); } }); inp.addEventListener('blur', function () { if (V.live && V.state === 'paused') setTimeout(next, 300); }); }
    ui();
  }
  var LABEL = { idle: '', listening: 'Listening…', thinking: 'Thinking…', speaking: 'Talking…', paused: 'Live: paused while you type' };
  function setState(s) { V.state = s; ui(); }
  function ui() {
    build();
    var p = kit.panel(), d = document.getElementById('sicCoach'), st = p && p.querySelector('[data-vs]'), l = p && p.querySelector('[data-live]'), m = p && p.querySelector('[data-mic]');
    if (d) { d.classList.toggle('sic-ear', V.state === 'listening'); d.classList.toggle('sic-live', V.live); }
    if (l) { l.classList.toggle('on', V.live); l.setAttribute('aria-pressed', V.live ? 'true' : 'false'); }
    if (m) { m.classList.toggle('on', !V.live && V.state === 'listening'); m.setAttribute('aria-label', SIC.cfg.get('micMode') !== 'talk' ? 'Say it: one message, typed for you and sent when you stop talking' : 'Say it instead of typing'); }
    if (st) { st.classList.toggle('hidden', V.state === 'idle'); st.className = 'sic-co-vs' + (V.state === 'idle' ? ' hidden' : '') + ' ' + V.state; st.querySelector('[data-vt]').textContent = (V.live ? 'Live · ' : '') + (LABEL[V.state] || ''); }
  }
  function showHeard(t) {
    var p = kit.panel(), e = p && p.querySelector('[data-vh]'); if (e) e.textContent = t ? '“' + t + '”' : '';
    if (t && !kit.isOpen()) kit.say('“' + t + '”', { quiet: true, stay: true });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (V.live || V.state === 'listening') { stopListen(); if (V.mode === 'ear' && SIC.ear) SIC.ear.stop(); if (!V.live) setState('idle'); } }
    else if (V.live && (V.state === 'listening' || V.state === 'paused')) { if (V.mode === 'ear' && SIC.ear && !SIC.ear.on()) earOpen(); setTimeout(next, 400); }
  });
  SIC.ready(function () { addRules(); setTimeout(build, 0); });
  if (SIC.settings && SIC.settings.action) SIC.settings.action('voicetest', function () { actx(); hush(); speak(pick(['Sics online. All systems nominal. Let\'s go lift something heavy.', 'Voice check. One, two. I am ready when you are, boss.', 'Systems green. Your next set is not going to lift itself.'])); });

  SIC.voice = {
    can: can, live: function () { return V.live; }, talking: function () { return !!TALK; }, level: level, turn: function () { return V.live || V.turn; }, state: function () { return V.state; },
    start: function () { liveStart(false); }, stop: liveStop, once: once, speak: speak, hush: hush, _ev: ev, mode: function () { return V.mode; }, _fx: { actx: actx, robot: robot, playBuf: playBuf, robotAmt: robotAmt },
    _test: { heard: heard, tidy: tidyHeard, spoken: spoken, prCheck: prCheck, template: template, eventText: eventText, watch: watch, remark: remark, restUp: restUp, parseSet: parseSet, restSecs: restSecs, words: words2num, V: V }
  };
})();
