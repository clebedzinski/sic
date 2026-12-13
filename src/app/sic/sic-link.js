/* ============================================================================================
   SIC link (v0.11.0): two phones as workout partners.
   The glue between the link engine (sic-linkcore.js: one data channel, paired by swapping two text codes), the message checker
   (sic-linkproto.js) and the app. Each phone runs its OWN workout exactly as before. What the other phone says is kept in a read-only
   mirror (SIC.link.remote()) and drawn by sic-partner.js; nothing it sends is ever written into this phone's workout, history or settings,
   except a set the owner has chosen to let the partner change (switch "Let my partner edit my sets"), which goes through the normal
   updateSet / toggleSetDone path so beeps, rest timers and records behave as if the owner had tapped.
   SIC.link.state()        'idle' | 'hosting' | 'joining' | 'connecting' | 'open' | 'closed' | 'failed'
   SIC.link.linked()       open AND the other phone has said hello
   SIC.link.host()         Promise<code>   first code (this phone starts the link)
   SIC.link.join(code)     Promise<code>   reply code (this phone answers a first code)
   SIC.link.accept(code)   Promise         the starter reads the reply; the channel opens a moment later
   SIC.link.close()        says goodbye and closes
   SIC.link.find()         (v0.11.3) the phone finder (sic-linkfind.js): in the Android app two phones on the same Wi-Fi find each other and swap the two codes
                           by themselves, so nobody copies a code. It uses host / join / accept below exactly as the manual way does.
   SIC.link.remote()       the partner mirror { name, profile, allowEdit, w, restAt, seen, hello }
   SIC.link.edit(ei, si, field, value)   ask the partner's phone to change one of their sets (only works while they allow it)
   Events (SIC.on): 'link:state' (state, why), 'link:partner' (message), 'link:linked' (name), 'link:ended' (why), 'link:rr' (a Retro Rest message, v0.11.2)
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, P = window.SICPROTO, K = window.SICLINK, D = window.SICSDP;
  if (!SIC || !P || !K || !D) return;

  SIC.cfg.def('linkName', ''); SIC.cfg.def('linkAllowEdit', false); SIC.cfg.def('linkJump', false); SIC.cfg.def('linkAwake', true);
  SIC.cfg.def('linkAddr', ''); SIC.cfg.def('linkStun', ''); SIC.cfg.def('linkId', '');

  var S = { state: 'idle', why: '', role: '', remote: P.newRemote(), rtt: 0, startedAt: 0, finHold: false, awake: false };
  var link = null, pubT = null, lastSig = '', lastAt = 0, profSig = '', toastAt = 0;

  // ------------------------------------------------------------------ small helpers
  function now() { return Date.now(); }
  function supported() { return typeof window.RTCPeerConnection === 'function'; }
  function linked() { return S.state === 'open' && !!S.remote.hello; }
  function myId() {
    var id = SIC.cfg.get('linkId');
    if (!id) { id = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); SIC.cfg.set('linkId', id); }
    return String(id);
  }
  function myName() {
    var n = String(SIC.cfg.get('linkName') || '').replace(/\s+/g, ' ').trim();
    if (!n) n = String((typeof appState === 'object' && appState.partnerNames && appState.partnerNames.batman) || '').trim();
    return (n || 'Lifter').slice(0, 24);
  }
  function myProfile() {
    var t = {}, c = { skin: '' };
    try { t = getActiveTheme() || {}; } catch (e) { t = {}; }
    try { c = SIC.skins && SIC.skins.current ? SIC.skins.current() : c; } catch (e) { c = { skin: '' }; }
    return { name: myName(), accent: t.accent, bg: t.bg, card: t.card, border: t.border, text: t.text, font: t.font || '', skin: c.skin || '', theme: (typeof appState === 'object' && appState.activeThemeId) || '', themeName: t.name || '' };
  }
  function partnerName() {                                                   // what this phone calls the other lifter (never the same as the owner's own name)
    var n = S.remote.name || (S.remote.profile && S.remote.profile.name) || 'Partner';
    if (n.toLowerCase() === myName().toLowerCase()) n = n + ' (partner)';
    return n;
  }
  function lanIp() {
    var a = String(SIC.cfg.get('linkAddr') || '').trim(), r;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(a)) return a;
    try { r = SIC.native && SIC.native.available() ? SIC.native.call('lanip', '') : ''; } catch (e) { r = ''; }
    return typeof r === 'string' && /^\d{1,3}(\.\d{1,3}){3}$/.test(r) ? r : '';
  }
  function ice() {
    var s = String(SIC.cfg.get('linkStun') || '').trim();
    if (!s) return [];
    if (!/^stuns?:/i.test(s)) s = 'stun:' + s;
    return /^stuns?:[A-Za-z0-9.\-]+(:\d{1,5})?$/i.test(s) ? [{ urls: s }] : [];
  }
  function send(m) { return !!(link && link.send(m)); }

  // ------------------------------------------------------------------ my workout as a snapshot
  function blankFor(e) { try { return blankSetsFor(e); } catch (x) { return [{ type: 'Normal', weight: '', reps: '' }]; } }
  function mySource() {
    var rt = typeof appState === 'object' && appState.routines && appState.routines[appState.activeRoutineId], exs, act = false, cur = null, rest = null, t, left, ex;
    if (!rt) return null;
    exs = (rt.days && rt.days[appState.activeDay]) || [];
    ex = exs.map(function (e, ei) {
      var d = appState.currentSession && appState.currentSession[sessionKeyFor(ei)], sets = d && d.sets && d.sets.length ? d.sets : blankFor(e);
      return { name: e.name, muscle: e.muscle, cardio: e.muscle === 'CARDIO', sets: sets.map(function (s, si) {
        var w = getSetWeight(s, 'batman'), r = getSetReps(s, 'batman'), dn = isSetDone(s, 'batman');
        if (dn || String(w == null ? '' : w).trim() !== '' || String(r == null ? '' : r).trim() !== '') act = true;
        if (!dn && !cur) cur = [ei, si];
        return { type: s.type || 'Normal', weight: w, reps: r, done: dn };
      }) };
    });
    if (!cur && ex.length) cur = [ex.length - 1, Math.max(0, ex[ex.length - 1].sets.length - 1)];
    t = partnerRestTimers && partnerRestTimers.batman; left = t && t.endAt ? t.endAt - now() : 0;
    if (left > 0) { rest = { left: left, len: Math.round((t.total || t.duration || 0) * 1000) }; act = true; }
    if (act) { if (!S.startedAt) S.startedAt = now(); S.finHold = false; } else S.startedAt = 0;
    if (!act && S.finHold) return { hold: true };                           // just finished: say nothing new until a set is touched (the partner keeps seeing "finished")
    return { w: { routine: rt.name, day: cleanDayLabel(appState.activeDay), startedAt: S.startedAt, ex: ex, cur: cur || [0, 0], rest: rest }, restEnd: left > 0 ? t.endAt : 0 };
  }
  function signature(msg, src) {
    var w = msg.w;
    if (!w) return 'null';
    return JSON.stringify({ r: w.routine, d: w.day, s: w.startedAt, e: w.ex, c: w.cur, rl: w.rest ? w.rest.len : 0, re: Math.round((src.restEnd || 0) / 500) });
  }
  function publish() {
    var src, msg, sig, p;
    if (!linked()) return;
    p = JSON.stringify(myProfile());
    if (p !== profSig) { profSig = p; send({ t: 'prof', profile: myProfile() }); }
    src = mySource();
    if (!src || src.hold) return;
    msg = P.snapshot(src.w);
    if (!msg) return;
    sig = signature(msg, src);
    if (sig === lastSig) return;
    lastSig = sig; lastAt = now();
    send(msg);
  }
  function schedule(force) {
    if (!linked()) return;
    if (force) { lastSig = ''; profSig = ''; }
    if (pubT) return;
    pubT = setTimeout(function () { pubT = null; try { publish(); } catch (e) { SIC.err(e, 'link publish'); } }, Math.max(0, 250 - (now() - lastAt)));
  }

  // ------------------------------------------------------------------ what the other phone says
  function say(txt) { if (now() - toastAt > 2500) { toastAt = now(); SIC.toast(txt); } }
  function totalDone(w) { var n = 0; if (w) w.ex.forEach(function (e) { e.sets.forEach(function (s) { if (s.d) n++; }); }); return n; }
  function applyEdit(m) {                                                    // the partner asked to change one of MY sets: only while I allow it, only the set they mean
    var rt, exs, ex, key, d, s, el, made = false;
    if (!SIC.cfg.get('linkAllowEdit')) { schedule(true); return; }              // (not allowed, or not the set they think: the sender is shown how things really are)
    rt = appState.routines[appState.activeRoutineId]; exs = (rt && rt.days[appState.activeDay]) || []; ex = exs[m.ei];
    if (!ex || (m.n && m.n !== ex.name)) { schedule(true); return; }
    key = sessionKeyFor(m.ei); d = appState.currentSession[key];
    if (!d) { d = appState.currentSession[key] = { notes: '', sets: blankFor(ex) }; made = true; }   // (an exercise I have not looked at yet)
    s = d.sets && d.sets[m.si];
    if (!s) { schedule(true); return; }
    if (made) renderExercises();
    if (m.f === 'w' || m.f === 'r') {
      updateSet(m.ei, m.si, m.f === 'w' ? 'weight' : 'reps', m.v);
      el = document.getElementById((m.f === 'w' ? 'w_' : 'r_') + m.ei + '_' + m.si); if (el && document.activeElement !== el) el.value = m.v;
    } else if (m.f === 'd') {
      if (m.v && !isSetDone(s, 'batman') && !setHasValues(s, 'batman').ok) { schedule(true); return; }   // (a tick on a set with no numbers would pop my keypad open)
      if (!!m.v !== isSetDone(s, 'batman')) { toggleSetDone(m.ei, m.si); }
    } else if (m.f === 'ty') { updateSet(m.ei, m.si, 'type', m.v); renderExercises(); }
    schedule(true);
    say(partnerName() + ' changed one of your sets');
  }
  function onMsg(raw) {
    var m = P.clean(raw), before, after, hadHello, hadSnap;
    if (!m) return;
    if (m.t === 'rr') { SIC.emit('link:rr', m); return; }                       // Retro Rest played together (sic-retronet.js): not part of the workout mirror
    if (m.t === 'edit') { if (linked()) { try { applyEdit(m); } catch (e) { SIC.err(e, 'link edit'); } } return; }
    hadHello = S.remote.hello; hadSnap = !!S.remote.w;
    before = totalDone(S.remote.w);
    P.merge(S.remote, m, now());
    if (m.t === 'hello') {
      if (!hadHello) {
        if (typeof appState === 'object' && appState.duoMode) { try { toggleDuoMode(); } catch (e) {} }
        SIC.toast('Linked with ' + partnerName());
        SIC.emit('link:linked', partnerName());
        awake(true);
      }
      schedule(true);
    }
    after = totalDone(S.remote.w);
    if (hadSnap && after > before && m.t !== 'hello') say(partnerName() + ' logged a set');
    SIC.emit('link:partner', m);
  }

  // ------------------------------------------------------------------ keeping the screen on while linked (a phone that sleeps drops the link)
  function awake(on) {
    var want = !!on && !!SIC.cfg.get('linkAwake') && linked();
    if (want === S.awake) return;
    S.awake = want;
    try { if (SIC.native && SIC.native.available()) SIC.native.call('keepon', want ? '1' : '0'); } catch (e) {}
  }

  // ------------------------------------------------------------------ the link itself
  function onState(s, why) {
    S.state = s; S.why = why || S.why;
    if (s !== 'open') awake(false);
    SIC.emit('link:state', s, why || '');
  }
  function onOpen() {
    S.remote = P.newRemote(); S.startedAt = S.startedAt || 0; lastSig = ''; profSig = '';
    send({ t: 'hello', v: P.V, id: myId(), name: myName(), profile: myProfile(), allowEdit: !!SIC.cfg.get('linkAllowEdit') });
    profSig = JSON.stringify(myProfile());
  }
  function onClose(why) {
    var was = S.remote.hello, who = partnerName();
    S.why = why || S.why; awake(false);
    if (pubT) { clearTimeout(pubT); pubT = null; }
    SIC.emit('link:ended', S.why, was ? who : '');
    S.remote = P.newRemote();
  }
  function begin(role) {
    var me = null;
    if (link) { try { link.close('replace'); } catch (e) {} link = null; }
    S.role = role; S.why = ''; S.remote = P.newRemote(); S.rtt = 0; lastSig = ''; profSig = '';
    me = link = K.create({ RTC: window.RTCPeerConnection, SDP: D, iceServers: ice(), lanIp: lanIp,          // (an old link's late events are ignored: they only count while it is the current one)
      on: { state: function (s, w) { if (link === me) onState(s, w); }, open: function () { if (link === me) onOpen(); }, message: function (m) { if (link === me) onMsg(m); },
        close: function (w) { if (link === me) onClose(w); }, rtt: function (ms) { if (link === me) S.rtt = ms; } } });
    return link;
  }
  function host() { if (!supported()) return Promise.reject(new Error('no-webrtc')); return begin('host').host(); }
  function join(code) { if (!supported()) return Promise.reject(new Error('no-webrtc')); return begin('join').join(code); }
  function accept(code) { return link ? link.accept(code) : Promise.reject(new Error('not-hosting')); }
  function close(why) { if (link) { try { link.close(why || 'closed'); } catch (e) {} } }
  function reset() { close('closed'); link = null; S.state = 'idle'; S.why = ''; S.role = ''; S.remote = P.newRemote(); SIC.emit('link:state', 'idle', ''); }

  // ------------------------------------------------------------------ finding a phone nearby (v0.11.3)
  var finder = null;
  function find() {
    if (finder || !window.SICFIND) return finder;
    finder = window.SICFIND.create({
      call: function (c, p) { return SIC.native && SIC.native.available() ? SIC.native.call(c, p) : null; },
      me: function () { return { id: myId(), name: myName() }; },
      link: { host: host, join: join, accept: accept, linked: linked, whyText: whyText,
        cancel: function () { if (!linked()) close('cancel'); },                                  // (the finder's own half-made links; never a link that is open)
        explain: function (e) { var m = e && e.message; return m === 'no-address' || m === 'no-webrtc' ? explain(e) : 'Something went wrong setting up the link. Try again.'; } },
      onChange: function () { SIC.emit('link:find'); },
      onFail: function (n) { SIC.toast(n); },
      err: function (e) { SIC.err(e, 'link find'); }
    });
    return finder;
  }
  SIC.on('link:linked', function () { if (finder) finder.linked(); });
  SIC.on('link:ended', function (why) { if (finder) finder.linkEnded(why); });

  // the partner's own words for what went wrong, in plain language
  function explain(err) {
    var m = err && err.message ? err.message : String(err || '');
    if (m === 'bad-code') return 'That doesn’t look like a SIC code. Copy the whole code, starting with SICL.';
    if (m === 'wrong-code') return S.role === 'host' ? 'That is the first code. Paste the reply from your partner’s phone here.' : 'That is a reply code. Paste the first code from the phone that started the link.';
    if (m === 'not-hosting') return 'Start the link on this phone first.';
    if (m === 'no-address') return 'SIC couldn’t find this phone’s network address. Turn on Wi-Fi (or your hotspot) and try again.';
    if (m === 'no-webrtc') return 'This phone’s browser engine can’t link phones.';
    return 'Something went wrong setting up the link. Try again.';
  }
  function whyText(why) {
    if (why === 'timeout') return 'The link went quiet: the other phone may have locked its screen or lost Wi-Fi.';
    if (why === 'bye') return 'Your partner ended the link.';
    if (why === 'network') return 'The two phones couldn’t reach each other. Check you are on the same Wi-Fi (or one phone’s hotspot).';
    if (why === 'no-address') return 'SIC couldn’t find this phone’s network address.';
    if (why === 'setup') return 'Something went wrong setting up the link.';
    if (why === 'replace' || why === 'cancel') return '';
    return 'The link closed.';
  }

  // ------------------------------------------------------------------ hooks into the app (wrapped, never replaced)
  function wrap(name, after) {
    var f = window[name];
    if (typeof f !== 'function') return;
    window[name] = function () { var r = f.apply(this, arguments); try { after.apply(this, arguments); } catch (e) { SIC.err(e, 'link hook ' + name); } return r; };
  }
  ['saveState', 'startRestTimer', 'stopRestTimer', 'renderExercises', 'applyActiveTheme'].forEach(function (n) { wrap(n, function () { schedule(false); }); });
  wrap('toggleDuoMode', function () { if (linked() && appState.duoMode) { try { toggleDuoMode(); } catch (e) {} SIC.toast('Duo mode on this phone stays off while you are linked to ' + partnerName()); } });
  function summaryBox() {                                                    // "Trained with …" under the finished-workout numbers
    var box = document.getElementById('sicLinkBox'), after = document.getElementById('summaryPartners');
    if (box || !after || !after.parentNode) return box;
    box = document.createElement('div'); box.id = 'sicLinkBox'; box.className = 'sic-lkbox hidden';
    after.parentNode.insertBefore(box, after.nextSibling);
    return box;
  }
  SIC.on('workout:finished', function (rec) {
    var mine, st, who, box = summaryBox();
    if (box) { box.className = 'sic-lkbox hidden'; box.innerHTML = ''; }
    if (!linked() || !rec) return;
    mine = (rec.exercises || []).filter(function (e) { return (e.partner || 'batman') === 'batman'; });
    try { st = statsForEntries(mine); } catch (e) { st = { sets: 0, volume: 0 }; }
    send({ t: 'fin', sets: st.sets || 0, vol: Math.round(st.volume || 0), prs: mine.filter(function (e) { return e.pr; }).length });
    S.finHold = true; S.startedAt = 0; lastSig = '';
    who = partnerName(); rec.with = who;
    if (S.remote.w) { var done = 0, vol = 0; S.remote.w.ex.forEach(function (e) { e.sets.forEach(function (s) { if (s.d && s.ty !== 'Warmup') { done++; vol += (parseFloat(s.w) || 0) * (parseFloat(s.r) || 0); } else if (s.d) done++; }); }); rec.partnerSummary = { sets: done, volume: Math.round(vol) }; }
    if (box) {
      box.innerHTML = '<i class="sic-pv-dot big" style="background:' + SIC.h((S.remote.profile && S.remote.profile.accent) || '#f59e0b') + '"></i><div class="t"><b>Trained with ' + SIC.h(who) + '</b><span>' +
        (rec.partnerSummary ? SIC.h(who) + ' had ' + rec.partnerSummary.sets + ' set' + (rec.partnerSummary.sets === 1 ? '' : 's') + ' ticked · ' + rec.partnerSummary.volume.toLocaleString('en-US') + ' lbs when you finished' : 'Linked for this workout') + '</span></div>';
      box.className = 'sic-lkbox';
    }
  });
  SIC.on('cfg:linkAllowEdit', function (v) { send({ t: 'allow', edit: !!v }); });
  SIC.on('cfg:linkName', function () { schedule(false); });
  SIC.on('skin', function () { schedule(false); });
  SIC.on('cfg:linkAwake', function () { awake(true); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && link) { link.wake(); schedule(true); } });
  window.addEventListener('pagehide', function () { if (link && linked()) close('closed'); });

  SIC.link = {
    supported: supported, state: function () { return S.state; }, linked: linked, why: function () { return S.why; }, role: function () { return S.role; },
    remote: function () { return S.remote; }, rtt: function () { return S.rtt; }, partnerName: partnerName, myName: myName, myProfile: myProfile,
    host: host, join: join, accept: accept, close: close, reset: reset, explain: explain, whyText: whyText, find: find, myId: myId,
    send: send, publish: function () { schedule(true); }, restLeft: function () { return P.restLeft(S.remote, now()); },
    edit: function (ei, si, f, v) {
      var w = S.remote.w, ex = w && w.ex[ei];
      if (!linked() || !S.remote.allowEdit || !ex) return false;
      return send({ t: 'edit', n: ex.n, ei: ei, si: si, f: f, v: v });
    },
    _state: S
  };
})();
