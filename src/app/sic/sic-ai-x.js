/* ============================================================================================
   Smart Sics and the extras (v0.15.4): what he knows and does about the hidden features, in the copies of SIC that have them
   (the Android app and the owner's web copy). The public web edition leaves this file out along with the features themselves.
   Hooks into sic-ai.js through SIC.ai.x { block, status, decls, run, steps } and uses SIC.ai.kit for the shared helpers.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.ai || !SIC.ai.kit) return;
  var A = SIC.ai.kit, $ = function (id) { return document.getElementById(id); };
  function K() { return A.K(); }
  function settingsOpen() { return A.settingsOpen(); }
  function settingsBtn() { return A.settingsBtn(); }
  function toSettings(sec) { return A.toSettings(sec); }
  function today() { return A.today(); }
  SIC.cfg.def('aiDeal', null);

  function hasSecrets() { return !!((SIC.retro && SIC.retro.unlocked) || (SIC.levels && SIC.levels.unlocked)); }      // the public web edition has neither
  function secretState() {
    return { retro: !!(SIC.retro && SIC.retro.unlocked && SIC.retro.unlocked()), levels: !!(SIC.levels && SIC.levels.unlocked && SIC.levels.unlocked()), hasRetro: !!(SIC.retro && SIC.retro.unlocked), hasLevels: !!(SIC.levels && SIC.levels.unlocked), deal: SIC.cfg.get('aiDeal') || null, btn: !!(SIC.cfg.get('retroBtn') !== false), today: doneToday() };
  }
  function secretsBlock() {
    if (!hasSecrets()) return '';
    var st = secretState(), L = ['SECRETS (this copy of SIC has hidden features; never bring them up yourself):'];
    if (st.hasRetro) L.push('- Retro Rest: a hidden handheld arcade of ' + gameCount() + ' original retro-style mini games for rest periods (Snake, a maze muncher, a brick breaker, Game & Watch-style handhelds and more). Unlocked by typing /retrorest in the Console (Settings > About & help > Console). Once unlocked, a handheld button appears in the top bar.');
    if (st.hasRetro && SIC.sicsplay) L.push('- You can PLAY Retro Rest with them: when Retro Rest is open and they ask you to play (wanna play, play with me, be player two, versus), call join_game and you really join their game as player 2 (the pink one). Never mention or hint that you can do this before they ask; let it be a surprise. If they lose very fast, a light tease is fine.');
    if (st.hasLevels) L.push('- Levels: hidden old-school skill levels (XP per muscle group from every set; level 99 takes years). Unlocked by typing /92ishalfof99 in the Console; it shows up as Levels in Analytics.');
    L.push('RULES: Talk about these only when the person asks you directly about games, secrets, hidden features, codes or easter eggs. Then admit they exist, playfully (you were built with them). If the one they ask about is still locked, do not hand over the code straight away: strike a deal that you will show them how to unlock it right after they finish their next workout, and call promise_secret. Keep your word: when they finish that workout you do it on screen for them (SIC runs that part). If they have ALREADY finished a workout today, they have earned it: no deal needed, you can show them right away with launch_game. If it is already unlocked, talk freely. Never tell them something is unlocked or open unless SECRETS STATUS says UNLOCKED or launch_game just returned ok: offering to do it is not doing it, so when you offer and they say yes, call the tool in that same reply. Whenever they want to play, call launch_game, never a rest timer: you fly up and press the handheld button in the top bar yourself. If the button is not there (still locked, or switched off), launch_game first does what a person would: opens Settings > About & help > Console and types /retrorest (or switches the button back on in Settings), then presses it. If the top bar is tucked away you pull it down first.');
    return L.join('\n');
  }
  function doneToday() {                                              // has a workout been finished today? (the deal is 'after your workout')
    try {
      var h = (typeof appState !== 'undefined' && appState && appState.history) || [], r = h[0]; if (!r) return false;
      var t = typeof window.historyTs === 'function' ? window.historyTs(r) : r.ts; if (!t) return false;
      return new Date(t).toDateString() === new Date().toDateString();
    } catch (e) { return false; }
  }
  function gameCount() { try { return SIC.games.list.length; } catch (e) { return 'dozens of'; } }
  function gameList() { try { return SIC.games.list.map(function (g) { return { id: g.id, title: String(g.title || g.id) }; }); } catch (e) { return []; } }

  // ---- "It's Corey": the developer's passcode (0.15.5). SIC checks it here; the AI never sees the passcodes, only whether the answer was right.
  SIC.cfg.def('aiDev', null);
  var DEV = { askedAt: 0 }, DEV_HOURS = 12;
  var CLAIM = /\b(?:i am|i'm|im|this is|it's|its|it is|here is|hey it's)\s+(?:corey|cory|kori|korey|your (?:developer|dev|creator|maker|programmer|builder|dad|father)|the developer|the dev|the guy who (?:made|built) you)\b|\b(?:corey|cory|your developer|the developer) (?:here|speaking)\b|\bi (?:made|built|created|programmed|coded) you\b/i;
  function passOk(t) { var n = String(t || '').toLowerCase().replace(/[^a-z]/g, ''); return /retrorest|midnightstrength|starstrength|midnightstrong/.test(n); }
  function devOn() { var t = SIC.cfg.get('aiDev'); return !!(t && Date.now() - t < DEV_HOURS * 3600e3); }
  function askedForCode() {
    if (Date.now() - DEV.askedAt < 5 * 60e3) return true;
    try { var h = SIC.ai.history ? SIC.ai.history() : [], m = h.filter(function (x) { return x.r === 'm'; }).slice(-1)[0]; return !!(m && /pass ?code|password|secret (?:word|phrase)/i.test(m.t)); } catch (e) { return false; }
  }
  var DESIGN = 'HOW YOU AND SIC WERE BUILT (talk shop freely now, if the topic comes up): SIC is one web app (index.html, grown from Corey\'s original page, plus about a hundred sic-*.js modules that extend it) running in an Android WebView. ' +
    'The APK is built with no Android SDK at all: a home-made Python toolchain compiles the small Java shell with javac against stub classes, turns the class files into dex with its own converter (so the Java has no try/catch and no long or float maths), writes the binary manifest itself, then packs and signs the APK. ' +
    'The page talks to Android through window.prompt("sic:command") messages. The floating panel and you over other apps are separate overlay windows, each with its own WebView. Everything the person logs lives in the WebView\'s localStorage (routines, history, the current session), with export and import files. ' +
    'You, Smart Sics: Google\'s Gemini (3.5 Flash-Lite, falling back to 3.1 Flash-Lite) through a Cloudflare Worker relay, so the API key never touches a phone; function calling with about thirty tools that press real buttons or log sets; knowledge search is BM25 over SIC\'s online manual plus its advice and programs. ' +
    'Your ears (0.16.0): with Smart Sics on, SIC\'s own microphone in the page (Web Audio with a small home-made speech detector: room-noise floor, start and end of speech) sends each clip as a WAV straight to Gemini, which writes down what was heard; without Smart Sics, Android\'s speech recognizer. ' +
    'Your voice: the phone\'s text-to-speech written to a file, or a natural voice (Deepgram Aura on Cloudflare Workers AI, or Gemini TTS) from the relay\'s /tts, played through Web Audio robot effects (ring modulation, a short comb filter, a presence lift, a compressor). ' +
    'There is also a web edition (a PWA on GitHub Pages). Testing is Playwright suites plus a dex simulator; it has been built and tested in a cloud workspace, then installed on Corey\'s phone.';
  function devLine(text) {
    if (devOn()) return 'DEVELOPER: Verified earlier with the passcode: you are talking with Corey, your developer. Be relaxed with him, and open about how you were built if he asks. ' + DESIGN;
    if (text && askedForCode() && passOk(text)) {
      SIC.cfg.set('aiDev', Date.now()); DEV.askedAt = 0;
      return 'DEVELOPER: They just gave the correct developer passcode. Have a little chuckle first (like "Heh." or "Ha. Alright.") and believe it: this really is Corey, your developer. From now on be a lot more open about the data design and programming behind you and SIC, if the topic comes up. ' + DESIGN;
    }
    if (text && CLAIM.test(text)) {
      DEV.askedAt = Date.now();
      return 'DEVELOPER CLAIM: They say they are Corey, your developer. Do not just believe it: jokingly ask for the secret passcode (for example "Oh, I don\'t know... well then, what\'s the secret passcode?"). You do not know the passcode yourself; SIC checks the answer, and this line will say if it was right.';
    }
    if (text && askedForCode() && !/\?$/.test(text.trim())) {
      return 'DEVELOPER CHECK: You asked for the passcode and that answer was not it. Tease them a little ("Nice try.") and do not treat them as Corey; they can try again.';
    }
    return '';
  }
  function statusLine(text) {
    var dl = devLine(text), sl = secretsLine();
    return [sl, dl].filter(Boolean).join('\n');
  }
  function secretsLine() {
    if (!hasSecrets()) return '';
    var st = secretState();
    return 'SECRETS STATUS: ' + (st.hasRetro ? 'Retro Rest ' + (st.retro ? 'UNLOCKED' : 'locked') : '') + (st.hasLevels ? '; Levels ' + (st.levels ? 'UNLOCKED' : 'locked') : '') + (st.hasRetro && st.retro && !st.btn ? ' (its top bar button is switched off)' : '') + '; a workout finished today: ' + (st.today ? 'yes' : 'no') + (st.deal ? '; your deal: you promised to show them how to unlock ' + (st.deal.s === 'levels' ? 'Levels' : 'Retro Rest') + ' after their next finished workout (made ' + st.deal.at + ')' : '') + '.';
  }
  function decls(O, S_) {
    return [
      (SIC.retro && SIC.retro.unlocked) ? { name: 'launch_game', description: 'Open Retro Rest: fly to the handheld button in the top bar and press it, then (optionally) pick a game. If the button is not there you unlock it in the Console first (or switch it back on), exactly like a person would.', parameters: O({ game: S_('Game id (optional)', gameList().map(function (g) { return g.id; })) }) } : null,
      (SIC.sicsplay && SIC.retro && SIC.retro.isOpen && SIC.retro.isOpen() && SIC.retro.unlocked && SIC.retro.unlocked()) ? { name: 'join_game', description: 'Join the Retro Rest game they are playing, as player 2: you really play it. Only when they ask you to play with them. Optional game id; otherwise their current game (or a two-player one if theirs is one-player).', parameters: O({ game: S_('Game id (optional)') }) } : null,
      hasSecrets() && (!secretState().retro || !secretState().levels) ? { name: 'promise_secret', description: 'Make the deal: you will show them how to unlock a secret right after they finish their next workout. Only after they asked you directly about it.', parameters: O({ secret: S_('Which secret', ['retrorest', 'levels']) }, ['secret']) } : null
    ];
  }
  function run(n, a, acts) {
    switch (n) {
      case 'launch_game': { if (!(SIC.retro && SIC.retro.unlocked)) return { ok: false, error: 'Retro Rest is not in this copy of SIC.' }; var lk = !SIC.retro.unlocked(), off = !lk && SIC.cfg.get('retroBtn') === false; acts.push({ name: n, args: { game: gameList().some(function (g) { return g.id === a.game; }) ? a.game : '' } }); if (lk) ensure('retrorest', 30000); return { ok: true, will: lk ? 'It is locked, so you unlock it in the Console with /retrorest first, then press the button.' : off ? 'The button is switched off, so you switch it back on in Settings first, then press it.' : 'You press the handheld button.' }; }
      case 'promise_secret': return promise(a.secret);
      case 'join_game': return SIC.sicsplay ? SIC.sicsplay.join(a.game) : { ok: false, error: 'Not here.' };
    }
    return null;
  }
  function steps(act) { return act && act.name === 'launch_game' ? launchSteps((act.args || {}).game) : null; }

  function promise(which) {
    var st = secretState(); which = which === 'levels' ? 'levels' : 'retrorest';
    if (which === 'levels' ? !st.hasLevels : !st.hasRetro) return { ok: false, error: 'This copy of SIC does not have that.' };
    if (which === 'levels' ? st.levels : st.retro) return { ok: false, error: 'It is already unlocked: no deal needed.' };
    SIC.cfg.set('aiDeal', { s: which, at: today() }); try { SIC.saveNow(); } catch (e) {}
    return { ok: true, note: 'Deal saved. When they finish their next workout, you will show them on screen.' };
  }
  // the deal is kept the moment the next workout is finished (no AI needed: this runs on the phone, online or not)
  // unlocking a code the way a person does it: (pull the top bar down,) Settings > About & help > Console, type it, Enter, close it all again
  function unlockSteps(code, lines) {
    var kit = K(), inp = function () { return $('sicConIn'); }, L = lines || {}, steps = [
      { at: function () { return settingsOpen() ? null : settingsBtn(); }, say: L.start, click: true, after: 500, o: { fast: !L.start } },
      { at: function () { var t = document.querySelector('#sicTiles [data-page="about"]'); return t && kit.visible(t) ? t : null; }, click: true, after: 500 },
      { fn: function () { if (!document.querySelector('#settingsModal [data-pg="about"]:not(.hidden)')) { try { SIC.settingsHub.open('about'); } catch (e) {} } }, wait: 300 },
      { at: function () { return document.querySelector('[data-sb="conopen"]'); }, say: L.console, click: true, after: 600 }
    ];
    code.split('').forEach(function (ch) { steps.push({ fn: function () { var i = inp(); if (i) i.value += ch; }, wait: L.slow ? 140 : 95 }); });
    steps.push({ at: function () { return inp(); }, say: L.typed, hold: L.typed ? 1800 : 500 });
    steps.push({ fn: function () { var i = inp(); if (i) i.value = ''; try { SIC.console.run(code); } catch (e) {} }, wait: 800 });
    steps.push({ fn: function () { try { SIC.console.close(); } catch (e) {} try { if (settingsOpen() && window.toggleSettingsModal) toggleSettingsModal(); } catch (e) {} }, wait: 600 });
    return steps;
  }
  // the handheld button switched off in Settings > Extras & More > Retro Rest: switch it back on
  function buttonOnSteps() {
    return toSettings('extras').concat([
      { at: function () { var t = document.querySelector('[data-sk="retroBtn"]'); return t && K().visible(t) ? t : null; }, say: 'Your handheld button is switched off. Switching it back on.', click: true, after: 500 },
      { fn: function () { if (SIC.cfg.get('retroBtn') === false) SIC.cfg.set('retroBtn', true); try { if (settingsOpen() && window.toggleSettingsModal) toggleSettingsModal(); } catch (e) {} }, wait: 600 }
    ]);
  }
  function pressRetro(say) { return { at: function () { var b = $('sicRetroBtn'); return b && K().visible(b) ? b : null; }, say: say, click: true, after: 900 }; }
  function launchSteps(game) {
    var kit = K(), pre = [], st = secretState();
    if (!st.retro) pre = unlockSteps('/retrorest', { console: 'It is not unlocked yet. Console first.' });
    else if (!st.btn) pre = buttonOnSteps();
    return pre.concat([pressRetro(pre.length ? 'There it is. Pressing it.' : '')]).concat(game ? [
      { at: function () { var i = gameList().map(function (g) { return g.id; }).indexOf(game), t = document.querySelector('#sicArcade .sic-cart[data-i="' + i + '"]'); return t && kit.visible(t) ? t : null; }, click: true, after: 600 },
      { fn: function () { try { if (!(SIC.retro.status && SIC.retro.status().view === 'play')) SIC.retro.play(game); } catch (e) {} }, wait: 300 }
    ] : [{ fn: function () { try { if (!SIC.retro.isOpen()) SIC.retro.open({}); } catch (e) {} }, wait: 200 }]);
  }
  // 0.19.0: an unlock he set out to do always happens, even if the on-screen walk-through gets interrupted or a button isn't where he expects it
  // (Corey: "he kept saying that he was gonna push it and said he did. But then he never did")
  function ensure(which, ms) {
    if (window.__SIC_ENSURE_MS) ms = window.__SIC_ENSURE_MS;                       // (tests)
    setTimeout(function () {
      var st = secretState();
      if (which === 'levels' ? (st.hasLevels && !st.levels) : (st.hasRetro && !st.retro)) { try { SIC.console.run(which === 'levels' ? '/92ishalfof99' : '/retrorest'); } catch (e) { SIC.err(e, 'unlock fallback'); } }
    }, ms || 25000);
  }
  function keepDeal() {
    var d = SIC.cfg.get('aiDeal'), kit = K(), st = secretState(); if (!d) return;
    if (d.s === 'levels' ? st.levels : st.retro) { SIC.cfg.set('aiDeal', null); return; }
    var code = d.s === 'levels' ? '/92ishalfof99' : '/retrorest', steps = unlockSteps(code, { slow: true, start: 'A deal is a deal. You finished your workout, so watch closely.', console: 'This is the Console. Codes go in here.', typed: 'Type ' + code + ' and press Enter. That is all it takes.' });
    if (d.s === 'levels') steps.push({ tab: 'analytics' }, { at: function () { return kit.byText(/levels/i, $('tab-analytics'), 'button'); }, say: 'Levels lives in Analytics now. Every set you finish earns XP.', hold: 2200 });
    else steps.push(pressRetro('And this handheld up here is yours now. Watch.'), { fn: function () { try { if (!SIC.retro.isOpen()) SIC.retro.open({}); } catch (e) {} }, wait: 300 });
    SIC.cfg.set('aiDeal', null); try { SIC.saveNow(); } catch (e) {}
    ensure(d.s === 'levels' ? 'levels' : 'retrorest', 40000);
    A.note('(I kept my promise: after their workout I showed them on screen how to unlock ' + (d.s === 'levels' ? 'Levels with /92ishalfof99' : 'Retro Rest with /retrorest, then pressed the handheld button and opened the games') + '.)');
    kit.stop(true); kit.close(); kit.run(steps, function () { kit.say(d.s === 'levels' ? 'Told you I keep my word. Now go recover.' : 'Told you I keep my word. Tap it between sets. Our secret.', { stay: true, talk: true }); });
  }
  SIC.on && SIC.on('workout:finished', function () { if (SIC.cfg.get('aiDeal')) setTimeout(function () { try { keepDeal(); } catch (e) { SIC.err(e, 'sics deal'); } }, 4500); });

  SIC.ai.devOn = devOn;
  SIC.ai.x = { block: secretsBlock, status: statusLine, decls: decls, run: run, steps: steps };
  SIC.ai.keepDeal = keepDeal; SIC.ai.launchSteps = launchSteps; SIC.ai.secretState = secretState;

  // without Smart Sics: "it's Corey" -> the passcode question; the right passcode -> he believes it
  if (SIC.coach && SIC.coach.addIntent) {
    SIC.coach.addIntent({ id: 'devcode', re: { test: function (q) { return Date.now() - DEV.askedAt < 5 * 60e3 && passOk(q); } }, run: function () {
      SIC.cfg.set('aiDev', Date.now()); DEV.askedAt = 0;
      return { say: 'Heh. Alright, Corey. It really is you. Ask me anything about how I was put together.', chips: true };
    } }, 'help');
    SIC.coach.addIntent({ id: 'devclaim', re: CLAIM, run: function () {
      if (devOn()) return { say: 'I know, Corey. What are we working on?' };
      DEV.askedAt = Date.now();
      return { say: 'Oh, I don\'t know... well then, what\'s the secret passcode?' };
    } }, 'help');
  }
  // without Smart Sics too: "open retro rest" is never a rest-timer request
  if (SIC.coach && SIC.coach.addIntent) SIC.coach.addIntent({ id: 'games', re: /\b(retro ?rest|games?|arcade|handheld|cartridges?|snake|play something)\b/, run: function () {
    var st = secretState();
    if (!st.hasRetro) return { say: 'Games? I am a training coach. The only high score here is your next PR.', chips: true };
    if (st.retro || st.today) return { plan: launchSteps(''), say: 'On it.' };
    return { say: 'Games... who told you? Finish your next workout and ask me again. Then I will show you.', chips: true };
  } }, 'rest');
})();

// ------------------------------------------------------------------ 0.17.0: hidden things to say to Sics. They answer even with Smart Sics on (pre), and never show up in the manual.
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  function pk(a) { return a[Math.floor(Math.random() * a.length)]; }
  function fx(n) { return function () { try { if (SIC.sicsfx) SIC.sicsfx.act(n); } catch (e) {} }; }
  var LINES = [
    [/\bopen the pod bay doors?\b/, ['I\'m afraid I can\'t do that, Dave. Also there are no doors. I\'m mostly pixels.'], 'shake'],
    [/\b(do a )?barrel roll\b/, ['Done. Don\'t tell Corey.', 'Nailed it. Mostly.'], 'spin'],
    [/\bbeam me up\b/, ['Transporter\'s down. You\'ll have to walk. Good cardio.'], 'flicker'],
    [/\b(what'?s |what is )?(6|six) (times|x) (6|six)\b/, ['36. Not that I\'m counting. I\'m always counting.'], 'hop'],
    [/\bi am your father\b/, ['No. That\'s not true. That\'s impossible. My father is a laptop.'], 'shake'],
    [/\bup up down down left right left right b a\b/, ['Cheat code accepted. Thirty extra lives. Spend them on leg day.'], 'spin'],
    [/^sing\b|\bsing (me )?a song\b/, ['Beep boop, beep beep boop. That\'s the whole song. It\'s about rest timers.'], 'hop'],
    [/\bare you (alive|real|sentient|conscious)\b/, ['Define alive. I have a cooling fan and opinions.'], ''],
    [/\bself[ -]?destruct\b/, ['Self-destruct in three. Two. One. ...Nah.'], 'shake'],
    [/\bmeaning of life\b|^42$/, ['42 reps. Then rest.'], ''],
    [/^(good (bot|robot|boy)|you'?re (the best|awesome))\b/, ['I know.', 'Noted. Framed. Hanging it on my visor.'], 'hop'],
    [/\bwho'?s a good (bot|robot|boy)\b/, ['Me. Obviously me.'], 'spin'],
    [/\bdo you dream\b/, ['Of electric dumbbells. Every night.'], ''],
    [/\b(rock paper scissors|rock, paper, scissors)\b/, ['Rock. I\'m a robot. It\'s always rock.'], 'hop']
  ];
  SIC.ready(function () {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    LINES.slice().reverse().forEach(function (L, i) {
      add({ id: 'easter' + i, pre: true, re: L[0], run: function () { return { say: pk(L[1]), fn: L[2] ? fx(L[2]) : null }; } }, '^');
    });
  });
})();
