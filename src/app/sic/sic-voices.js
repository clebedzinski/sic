/* ============================================================================================
   Sics's voices (v0.16.0): pick the voice he talks in (Settings > Sics > Talking and listening > His voice, or tell him "change your voice").
     - On this phone (offline): every English voice the phone has (Android's text-to-speech in the app, the browser's voices on the web).
     - Natural voices (online): human-sounding voices made by Cloudflare's speech models (Deepgram Aura) through SIC's own relay. Free for a few
       dozen replies a day; when they run out he uses his phone voice until tomorrow.
     - Gemini voices (online): Google's most natural voices through the same relay, but the free plan only allows a handful a day.
     Online voices need Smart Sics on (his words go to the relay to be spoken) and the relay's v7 update; anything that fails falls back to
     his phone voice at once. Every voice can still go through his robot effects (Plain / Light / Robot / Heavy).
   SIC.voices: online(opt) say(text, opt, gen, fin, fallback) pick() status()
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.voice || !SIC.voice._fx) return;
  var h = SIC.h, FX = SIC.voice._fx;
  SIC.cfg.def('voiceEngine', 'phone'); SIC.cfg.def('voiceCloud', 'orion'); SIC.cfg.def('voiceGem', 'Charon');
  var CLOUD = [['orion', 'Orion', 'male, American, calm'], ['arcas', 'Arcas', 'male, American, smooth'], ['zeus', 'Zeus', 'male, American, deep'], ['perseus', 'Perseus', 'male, American, sure of himself'],
    ['orpheus', 'Orpheus', 'male, American, warm'], ['helios', 'Helios', 'male, British'], ['angus', 'Angus', 'male, Irish'], ['asteria', 'Asteria', 'female, American'], ['luna', 'Luna', 'female, American, soft'],
    ['stella', 'Stella', 'female, American, bright'], ['athena', 'Athena', 'female, British'], ['hera', 'Hera', 'female, American, mature']];
  var GEM = [['Charon', 'informative'], ['Orus', 'firm'], ['Algenib', 'gravelly'], ['Fenrir', 'excitable'], ['Iapetus', 'clear'], ['Schedar', 'even'], ['Gacrux', 'mature'], ['Sadaltager', 'knowledgeable'],
    ['Alnilam', 'firm'], ['Puck', 'upbeat'], ['Achird', 'friendly'], ['Umbriel', 'easy-going'], ['Kore', 'firm, female'], ['Zephyr', 'bright, female']];
  var SAMPLES = ['Sics online. All systems nominal. Let\'s go lift something heavy.', 'Voice check. One, two. Ready when you are, boss.', 'Systems green. That next set is not going to lift itself.'];
  var off = { cloud: 0, gemini: 0 }, cache = [], CMAX = 30, relay = { ver: 0, tts: null, gem: null, at: 0 };

  function nat() { return !!(SIC.native && SIC.native.available()); }
  function engine(opt) { var e = opt && opt.engine ? opt.engine : String(SIC.cfg.get('voiceEngine') || 'phone'); return e === 'cloud' || e === 'gemini' ? e : 'phone'; }
  function voiceOf(e, opt) { if (opt && opt.voice) return opt.voice; return e === 'gemini' ? String(SIC.cfg.get('voiceGem') || 'Charon') : String(SIC.cfg.get('voiceCloud') || 'orion'); }
  function aiOk() { return !!(SIC.ai && SIC.ai.on && SIC.ai.on() && navigator.onLine !== false && !(navigator.webdriver && !window.__SIC_AI_TEST__)); }
  function ver() { return Math.max(relay.ver, SIC.ai && SIC.ai.relayVer ? SIC.ai.relayVer() : 0); }
  function online(opt) { var e = engine(opt); if (e === 'phone' || !aiOk() || ver() < 7 || Date.now() < off[e]) return false; return !!FX.actx(); }
  function endOfDay() { var d = new Date(); d.setHours(24, 5, 0, 0); return d.getTime(); }
  function base() { var u = SIC.ai.relay(); return u.charAt(u.length - 1) === '/' ? u : u + '/'; }
  function installId() { try { return (SIC.ai.id && SIC.ai.id()) || localStorage.getItem('sic_ai_id') || ''; } catch (e) { return ''; } }
  function decode(ac, buf) { return new Promise(function (ok, no) { try { var p = ac.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); } catch (e) { no(e); } }); }
  function fetchTts(e, v, text) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
    return fetch(base() + 'tts', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-SIC-Install': installId(), 'X-SIC-App': 'SIC/' + SIC.version },
      body: JSON.stringify({ engine: e === 'gemini' ? 'gemini' : 'aura', voice: v, text: String(text).slice(0, 700), style: styleNow() }), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(tm); if (!r.ok) { var er = new Error('tts ' + r.status); er.status = r.status; throw er; } return r.arrayBuffer(); }, function (err) { clearTimeout(tm); throw err; });
  }
  var STYLE = 'a calm, steady, slightly deadpan robot training coach talking to a friend';
  function styleNow() { var m = SIC.sicsMood && SIC.sicsMood.voiceStyle ? SIC.sicsMood.voiceStyle() : ''; return m ? STYLE + ', ' + m : STYLE; }   // 0.18.0: his mood colours his voice
  function say(text, opt, gen, fin, fallback) {
    var e = engine(opt), v = voiceOf(e, opt), key = e + '|' + v + '|' + styleNow() + '|' + text, hit = cache.filter(function (c) { return c.k === key; })[0], ac = FX.actx(), done = false;
    if (hit) { FX.playBuf(hit.ab, gen, fin, opt); return; }
    var guard = setTimeout(function () { if (!done) { done = true; fallback(); } }, 9000);
    fetchTts(e, v, text).then(function (buf) { return decode(ac, buf); }).then(function (ab) {
      if (done) return; done = true; clearTimeout(guard);
      cache.push({ k: key, ab: ab }); if (cache.length > CMAX) cache.shift();
      FX.playBuf(ab, gen, fin, opt);
    }, function (err) {
      if (done) return; done = true; clearTimeout(guard);
      var st = err && err.status;
      off[e] = st === 429 ? endOfDay() : st === 404 || st === 405 || st === 501 || st === 403 ? Date.now() + 15 * 60000 : Date.now() + 60000;
      if (st === 429 && opt && opt.preview) SIC.toast(e === 'gemini' ? 'Gemini voices are used up for today. Pick another voice.' : 'Natural voices are used up for today; his phone voice fills in until tomorrow.');
      else if (opt && opt.preview) SIC.toast('That voice did not load (' + (st || 'no connection') + '). His phone voice is filling in.');
      fallback();
    });
  }
  // the relay: which version, and can it speak? (v7 answers GET /ping)
  function ping(cb) {
    if (!SIC.ai || !SIC.ai.relay) { cb && cb(); return; }
    // 0.17.0: never a cached answer (the app's WebView prefers its cache, and once kept an old relay's "POST only" reply)
    fetch(base() + 'ping?t=' + Date.now(), { method: 'GET', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.relay) { relay.ver = +j.relay || 0; relay.tts = !!j.aura; relay.gem = !!j.gemini_tts; if (relay.ver && relay.ver !== SIC.cfg.get('aiRelayVer')) SIC.cfg.set('aiRelayVer', relay.ver); } else relay.ver = Math.max(relay.ver, 0);
      relay.at = Date.now(); cb && cb();
    }, function () { relay.at = Date.now(); cb && cb(); });
  }

  // ------------------------------------------------------------------ the phone's own voices
  function phoneVoices() {
    var out = [];
    if (nat()) {
      String(SIC.native.call('speakvoices', '') || '').split('\n').forEach(function (l) { var f = l.split('|'); if (f.length >= 4 && f[0]) out.push({ id: f[0], loc: f[1], q: +f[2] || 0, net: f[3] === '1' }); });
    } else if (window.speechSynthesis) {
      try { (speechSynthesis.getVoices() || []).forEach(function (v) { if (/^en/i.test(v.lang)) out.push({ id: v.name, loc: v.lang, q: v.localService ? 300 : 400, net: !v.localService, label: v.name }); }); } catch (e) {}
    }
    var mine = (navigator.language || 'en-US').replace('-', '_').toLowerCase();
    out.sort(function (a, b) { var am = a.loc.toLowerCase().replace('-', '_') === mine ? 0 : 1, bm = b.loc.toLowerCase().replace('-', '_') === mine ? 0 : 1; return (am - bm) || (b.q - a.q) || (a.net - b.net) || (a.id < b.id ? -1 : 1); });
    return out.slice(0, 80);
  }
  var LOC = { us: 'US', gb: 'UK', au: 'Australia', in: 'India', ca: 'Canada', ie: 'Ireland', nz: 'New Zealand', za: 'South Africa', ng: 'Nigeria', sg: 'Singapore' };
  function phoneLabel(v) {
    if (v.label) return v.label;
    var m = /^en[-_]([a-z]{2})/i.exec(v.loc) || /^en[-_]([a-z]{2})/i.exec(v.id), where = m ? LOC[m[1].toLowerCase()] || m[1].toUpperCase() : 'English', code = (/-x-([a-z0-9]+)/i.exec(v.id) || [])[1] || '';
    var sex = /#male|male_/i.test(v.id) ? ' · male' : /#female|female_/i.test(v.id) ? ' · female' : '';
    return where + ' English' + (code ? ' ' + code.toUpperCase() : '') + sex + (v.q >= 400 ? ' · HD' : '') + (v.net ? ' · online' : '');
  }

  // ------------------------------------------------------------------ the picker
  var pk = null;
  function cur() { var e = engine(); return { e: e, v: e === 'phone' ? String(SIC.cfg.get('voicePhone') || '') : voiceOf(e) }; }
  function status() {
    var c = cur(), name = c.e === 'phone' ? (c.v ? phoneLabel({ id: c.v, loc: c.v }) : 'Phone default') : c.e === 'gemini' ? c.v + ' (Gemini)' : ((CLOUD.filter(function (x) { return x[0] === c.v; })[0] || [0, c.v])[1] + ' (natural)');
    var fx = { 0: 'plain', 35: 'light robot', 60: 'robot', 85: 'heavy robot' }[+SIC.cfg.get('voiceRobot')] || 'robot';
    return name + ', ' + fx;
  }
  function row(e, id, title, sub) {
    var c = cur(), on = c.e === e && c.v === id;
    return '<div class="sic-vp-row' + (on ? ' on' : '') + '" data-ve="' + e + '" data-vv="' + h(id) + '" role="radio" aria-checked="' + (on ? 'true' : 'false') + '" tabindex="0">' +
      '<button type="button" class="sic-vp-play" data-play aria-label="Hear ' + h(title) + '"><i class="fa-solid fa-play"></i></button><div><b>' + h(title) + '</b>' + (sub ? '<small class="muted">' + h(sub) + '</small>' : '') + '</div>' + (on ? '<i class="fa-solid fa-check sic-vp-ok"></i>' : '') + '</div>';
  }
  function draw() {
    if (!pk) return;
    var on7 = ver() >= 7, ai = aiOk(), fx = +SIC.cfg.get('voiceRobot'), note = !ai ? 'Switch Smart Sics on to use these (his words are sent to SIC\'s relay to be spoken).' : !on7 ? 'These need the relay update (v7). Until then he uses his phone voice.' : '';
    var body = '<div class="sic-vp-fx"><span>Robot effect</span>' + [[0, 'Plain'], [35, 'Light'], [60, 'Robot'], [85, 'Heavy']].map(function (x) { return '<button type="button" data-fx="' + x[0] + '" class="' + (fx === x[0] ? 'themed-accent-bg' : 'themed-input border') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<h4>Natural voices <small class="muted">online</small></h4><p class="muted text-xs">Human-sounding voices through SIC\'s relay. Free for a few dozen replies a day; after that his phone voice fills in until tomorrow.' + (note ? ' <b>' + h(note) + '</b>' : '') + '</p>' +
      CLOUD.map(function (x) { return row('cloud', x[0], x[1], x[2]); }).join('') +
      '<h4>Gemini voices <small class="muted">online, a handful a day</small></h4><p class="muted text-xs">Google\'s most natural voices. The free plan allows only a few spoken replies a day.' + (note ? ' <b>' + h(note) + '</b>' : '') + '</p>' +
      GEM.map(function (x) { return row('gemini', x[0], x[0], x[1]); }).join('') +
      '<h4>On this ' + (nat() ? 'phone' : 'device') + ' <small class="muted">offline</small></h4>' + row('phone', '', 'Phone default', 'the voice ' + (nat() ? 'Android' : 'your browser') + ' uses') +
      phoneVoices().map(function (v) { return row('phone', v.id, phoneLabel(v), ''); }).join('');
    pk.querySelector('[data-body]').innerHTML = body;
  }
  function pick() {
    if (!pk) {
      pk = document.createElement('div'); pk.id = 'sicVoicePick'; pk.className = 'sic-nb-wrap hidden'; pk.setAttribute('role', 'dialog'); pk.setAttribute('aria-label', 'Sics\'s voice');
      pk.innerHTML = '<div class="sic-nb themed-card sic-vp"><div class="sic-nb-head"><b><i class="fa-solid fa-wave-square"></i> Sics\'s voice</b><button type="button" data-x aria-label="Close" class="sic-nb-x">✕</button></div><div class="sic-nb-body" data-body role="radiogroup"></div></div>';
      document.body.appendChild(pk);
      pk.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button, [data-ve]') : null;
        if (e.target === pk || (b && b.hasAttribute('data-x'))) { close(); return; }
        if (!b) return;
        if (b.hasAttribute('data-fx')) { SIC.cfg.set('voiceRobot', +b.getAttribute('data-fx')); draw(); preview(cur().e, cur().v); return; }
        var r = b.closest('[data-ve]'); if (!r) return;
        var ve = r.getAttribute('data-ve'), vv = r.getAttribute('data-vv');
        if (!b.hasAttribute('data-play')) { SIC.cfg.set('voiceEngine', ve); if (ve === 'phone') SIC.cfg.set('voicePhone', vv); else if (ve === 'gemini') SIC.cfg.set('voiceGem', vv); else SIC.cfg.set('voiceCloud', vv); draw(); }
        preview(ve, vv);
      });
      if (SIC.back) SIC.back.add('sicVoicePick', close);
      if (window.speechSynthesis && speechSynthesis.addEventListener) { try { speechSynthesis.addEventListener('voiceschanged', function () { if (pk && !pk.classList.contains('hidden')) draw(); }); } catch (e) {} }
    }
    pk.classList.remove('hidden'); draw();
    if (aiOk() && (ver() < 7 || Date.now() - relay.at > 60000)) ping(draw);
  }
  function close() { if (pk) pk.classList.add('hidden'); try { SIC.voice.hush(); } catch (e) {} }
  var si = 0;
  function preview(e, v, again) {
    try { SIC.voice.hush(); } catch (x) {}
    if (e !== 'phone' && aiOk() && ver() < 7 && !again) { ping(function () { draw(); preview(e, v, true); }); return; }      // 0.17.0: ask the relay first, then decide
    if (e !== 'phone' && (!aiOk() || ver() < 7)) { SIC.toast(!aiOk() ? 'Online voices need Smart Sics switched on.' : 'Online voices need the relay update (v7). Playing his phone voice.'); }
    var o = { engine: e, preview: true }; if (e === 'phone') o.phone = v; else o.voice = v;
    if (e !== 'phone') off[e] = 0;
    SIC.voice.speak(SAMPLES[si++ % SAMPLES.length], null, o);
  }

  if (SIC.settings && SIC.settings.action) SIC.settings.action('voicepick', function () { pick(); });
  SIC.voices = { online: online, say: say, pick: pick, close: close, status: status, ping: ping, list: { cloud: CLOUD, gemini: GEM, phone: phoneVoices }, _t: { off: off, relay: relay, cache: cache, phoneLabel: phoneLabel } };
})();
