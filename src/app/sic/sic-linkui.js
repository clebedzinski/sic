/* ============================================================================================
   SIC link screens (v0.11.0): Settings > Duo mode > "Link another phone", and the window that walks two people through it.
   In the Android app (v0.11.3) the window opens on "phones nearby": both phones open it, each shows the other, one person taps a name and the
   other taps Link. No codes (sic-linkfind.js does the swapping). "Use codes instead" is the old way, and the only way in a browser:
   one phone starts (makes a first code), the other joins (pastes it, makes a reply code), the starter pastes the reply. Codes can be copied,
   shared or shown as a QR code (a phone's camera app reads it back as text). Everything here is SIC's own controls: no native boxes.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, L = SIC && SIC.link, D = window.SICSDP, Q = window.SICQR;
  if (!L) return;
  var h = SIC.h, ID = 'sicLink';
  var ui = { view: 'home', code: '', ans: '', busy: false, err: '', note: '', qr: false, paste: '', adv: false, manual: false };

  // ------------------------------------------------------------------ the phone finder (Android app only)
  function finder() { return L.find ? L.find() : null; }
  function canFind() { var F = finder(); return !!(F && F.available()); }
  function homeView() { return !ui.manual && canFind() ? 'find' : 'home'; }
  function isOpen() { var m = document.getElementById(ID); return !!(m && !m.classList.contains('hidden')); }
  function ensureFind() { var F = finder(); if (F && isOpen() && !L.linked() && ui.view === 'find') F.start(); }

  // the rows that belong to a live link (shown in Settings and again in the window while linked)
  var ROWS = [
    { key: 'linkAllowEdit', type: 'toggle', label: 'Let my partner edit my sets', def: false, help: 'Off: they can only watch. On: their changes to my weights, reps and ticks go through my phone exactly as if I had tapped them (my rest timer, beeps and records all run).' },
    { key: 'linkJump', type: 'toggle', label: 'Jump to my partner while I rest', def: false, help: 'When my rest timer starts the Log shows my partner’s workout, and comes back to mine when the rest is over.' },
    { key: 'linkAwake', type: 'toggle', label: 'Keep the screen on while linked', def: true, help: 'A phone that goes to sleep stops answering and the link drops. This keeps the screen awake while you are linked (it uses more battery).' }
  ];

  function pasteText(done) {
    var r;
    try { if (SIC.native && SIC.native.available()) { r = SIC.native.call('paste'); if (typeof r === 'string') { done(r); return; } } } catch (e) {}
    if (navigator.clipboard && navigator.clipboard.readText) { navigator.clipboard.readText().then(done, function () { SIC.toast('Paste is not available here'); }); return; }
    SIC.toast('Paste is not available here');
  }
  // a code pasted inside a message ("Join me: SICL-... thanks!") still works: find the longest piece that checks out
  function codeIn(text) {
    var t = String(text || ''), i = t.search(/SICL/i), parts, ok = [], k, c;
    if (i < 0) return t.trim();
    parts = t.slice(i).split(/[\s\-]+/);
    for (k = 0; k < parts.length; k++) { if (!/^[0-9A-Za-z]{1,5}$/.test(parts[k])) break; ok.push(parts[k]); }
    for (k = ok.length; k >= 2; k--) { c = ok.slice(0, k).join('-'); if (D && D.fromCode(c)) return c; }
    return ok.join('-') || t.trim();
  }

  // ------------------------------------------------------------------ the pieces
  function qrHtml(code) {
    var svg = '';
    try { svg = Q.svg(Q.encode(code, { ecc: 'M' }), { scale: 4, margin: 4 }); } catch (e) { svg = ''; }
    return svg ? '<div class="sic-lk-qr" data-qr>' + svg + '</div><p class="sic-fhint">Point the other phone’s camera at this. It shows the code as text: copy it, then paste it into SIC.</p>' : '<p class="sic-fhint">This code is too long for a QR code. Use Share or Copy.</p>';
  }
  function codeBox(code, what) {
    return '<code class="sic-prt-code" id="lkCode" data-code="' + h(what) + '">' + h(code) + '</code>' +
      '<div class="sic-prt-two"><button type="button" class="sic-fbtn pri" data-lk="share"><i class="fa-solid fa-share-nodes"></i> Share</button><button type="button" class="sic-fbtn" data-lk="copy"><i class="fa-solid fa-copy"></i> Copy</button></div>' +
      '<button type="button" class="sic-fbtn wide sic-prt-gap" data-lk="qr"><i class="fa-solid fa-qrcode"></i> ' + (ui.qr ? 'Hide the QR code' : 'Show a QR code') + '</button>' + (ui.qr ? qrHtml(code) : '');
  }
  function pasteBox(label, btn, act, icon) {
    return '<textarea class="sic-ta" rows="3" data-lkf="paste" spellcheck="false" autocapitalize="characters" autocomplete="off" placeholder="SICL-XXXXX-XXXXX-..." aria-label="' + h(label) + '">' + h(ui.paste) + '</textarea>' +
      '<div class="sic-prt-two"><button type="button" class="sic-fbtn" data-lk="paste"><i class="fa-solid fa-paste"></i> Paste</button><button type="button" class="sic-fbtn pri" data-lk="' + act + '"' + (ui.busy ? ' disabled' : '') + '><i class="fa-solid ' + icon + '"></i> ' + h(btn) + '</button></div>' +
      (ui.err ? '<p class="sic-lk-err" role="alert">' + h(ui.err) + '</p>' : '');
  }
  function step(n, text) { return '<h3 class="sic-fh3"><span class="sic-lk-n">' + n + '</span>' + h(text) + '</h3>'; }
  function status() {
    var s = L.state(), t = '';
    if (s === 'hosting') t = 'Waiting for your partner’s reply code…';
    else if (s === 'joining') t = 'Reading the code…';
    else if (s === 'connecting') t = 'Connecting… keep both phones on this screen.';
    return t ? '<p class="sic-lk-status" role="status"><i class="fa-solid fa-circle-notch fa-spin"></i> ' + t + '</p>' : '';
  }

  function homeHtml() {
    var html = '';
    if (!L.supported()) return '<p class="sic-fnote">This phone’s browser engine can’t link phones.</p>';
    if (ui.note) html += '<p class="sic-fnote sic-lk-note" role="status">' + h(ui.note) + '</p>';
    if (canFind()) html += '<button type="button" class="sic-fbtn pri wide" data-lk="finder"><i class="fa-solid fa-wifi"></i> Find a phone nearby (no codes)</button>';
    html += '<p class="sic-lvp">Train as partners on two phones. Each phone logs its own workout, and you see each other’s sets and rest timers live.</p>' +
      '<section class="sic-fcard"><ol class="sic-lk-steps"><li><b>One phone starts</b> and makes a short code.</li><li><b>Send that code</b> to the other phone.</li><li><b>The other phone joins</b> with it and sends a reply code back.</li><li><b>Paste the reply</b> on the first phone. You’re linked.</li></ol></section>' +
      '<div class="sic-prt-two"><button type="button" class="sic-fbtn pri" data-lk="start"><i class="fa-solid fa-link"></i> Start a link</button><button type="button" class="sic-fbtn" data-lk="join"><i class="fa-solid fa-right-to-bracket"></i> Join a link</button></div>' +
      '<p class="sic-fnote">Both phones need SIC 0.11 or newer and the same Wi-Fi (or one phone’s hotspot). SIC has no server: the codes are passed between your phones by you, and the link goes straight from phone to phone.</p>' +
      '<button type="button" class="sic-lk-adv" data-lk="adv" aria-expanded="' + (ui.adv ? 'true' : 'false') + '"><i class="fa-solid fa-chevron-' + (ui.adv ? 'down' : 'right') + '"></i> Advanced</button>';
    if (ui.adv) html += '<section class="sic-fcard sic-lk-advbox">' +
      '<label class="sic-ffld"><span>My network address (only if linking fails, e.g. on a hotspot)</span><input type="text" class="sic-in" data-lkc="linkAddr" value="' + h(SIC.cfg.get('linkAddr')) + '" placeholder="192.168.1.20" autocomplete="off" aria-label="My network address"></label>' +
      '<label class="sic-ffld"><span>STUN server (optional)</span><input type="text" class="sic-in" data-lkc="linkStun" value="' + h(SIC.cfg.get('linkStun')) + '" placeholder="stun.example.org:3478" autocomplete="off" aria-label="STUN server"></label>' +
      '<p class="sic-fhint">A STUN server can help two phones on different networks find each other. Using one contacts that server, which sees this phone’s address. Leave it empty to stay on the same Wi-Fi only.</p></section>';
    return html;
  }
  function hostHtml() {
    return step(1, 'Send this code to your partner') + '<section class="sic-fcard">' +
      (ui.code ? codeBox(ui.code, 'offer') : '<p class="sic-lvp"><i class="fa-solid fa-circle-notch fa-spin"></i> Getting your code ready…</p>') +
      '</section>' + step(2, 'Paste the code they send back') + '<section class="sic-fcard">' + pasteBox('The reply code from your partner', 'Connect', 'connect', 'fa-plug') + '</section>' +
      status() + '<button type="button" class="sic-fbtn wide sic-prt-gap" data-lk="cancel">Cancel</button>';
  }
  function joinHtml() {
    return step(1, 'Paste the code from your partner’s phone') + '<section class="sic-fcard">' + (ui.ans ? '<p class="sic-lvp">Code read.</p>' : pasteBox('The first code from your partner', 'Make my reply', 'reply', 'fa-wand-magic-sparkles')) + '</section>' +
      (ui.ans ? step(2, 'Send this reply code back') + '<section class="sic-fcard">' + codeBox(ui.ans, 'answer') + '</section>' : '') +
      status() + '<button type="button" class="sic-fbtn wide sic-prt-gap" data-lk="cancel">Cancel</button>';
  }
  function linkedHtml() {
    var r = L.remote(), p = r.profile || {}, rows = ROWS.map(function (x) { return SIC.settings.rowHtml(x); }).join(''), hasW = !!r.w;
    return '<section class="sic-fcard sic-lk-who"><i class="sic-lk-dot" style="background:' + h(p.accent || '#f59e0b') + '"></i><div><b>Linked with ' + h(L.partnerName()) + '</b><span>' + (L.rtt() ? 'Connected · ' + L.rtt() + ' ms' : 'Connected') + '</span></div></section>' +
      '<button type="button" class="sic-fbtn pri wide sic-prt-gap" data-lk="show"><i class="fa-solid fa-eye"></i> ' + (hasW ? 'See ' + h(L.partnerName()) + '’s workout' : 'Back to the Log') + '</button>' +
      '<section class="sic-fcard sic-lk-rows">' + rows + '</section>' +
      '<p class="sic-fhint">Your workout, history and settings stay on your phone. While linked, ' + h(L.partnerName()) + ' sees what you are doing right now: your exercises, sets and rest timer.</p>' +
      '<button type="button" class="sic-fbtn dng wide" data-lk="end"><i class="fa-solid fa-link-slash"></i> Disconnect</button>';
  }

  function nearRow(p) {
    return '<li class="sic-fd-row"><i class="sic-lk-dot" style="background:var(--brand-accent)"></i><div class="sic-fd-nm"><b>' + h(p.name) + '</b><span>On this Wi-Fi</span></div>' +
      '<button type="button" class="sic-fbtn pri" data-lk="ask" data-id="' + h(p.id) + '" aria-label="Link with ' + h(p.name) + '">Link</button></li>';
  }
  function busyLine(txt) { return '<p class="sic-lk-status" role="status"><i class="fa-solid fa-circle-notch fa-spin"></i> ' + h(txt) + '</p>'; }
  function findHtml() {
    var F = finder(), v = F ? F.view() : { mode: 'off', peers: [], note: '' }, html = '', note = v.note || ui.note, a = v.ask, i = v.inc;
    if (note) html += '<p class="sic-fnote sic-lk-note" role="status">' + h(note) + '</p>';
    if (v.mode === 'host' && i) {
      if (i.step === 'card') {
        return html + '<section class="sic-fcard sic-fd-req" role="alertdialog" aria-label="Link request"><div class="sic-lk-who"><i class="sic-lk-dot" style="background:var(--brand-accent)"></i><div><b>' + h(i.name) + ' wants to link</b>' +
          '<span>You will see each other’s sets and rest timers. You can disconnect any time.</span></div></div>' +
          '<div class="sic-prt-two"><button type="button" class="sic-fbtn" data-lk="decline">Not now</button><button type="button" class="sic-fbtn pri" data-lk="allow"><i class="fa-solid fa-link"></i> Link</button></div></section>';
      }
      return html + '<section class="sic-fcard">' + busyLine('Linking with ' + i.name + '…') + '</section><button type="button" class="sic-fbtn wide sic-prt-gap" data-lk="cancelask">Cancel</button>';
    }
    if (v.mode === 'ask' && a) {
      return html + '<section class="sic-fcard">' + busyLine(a.step === 'wait' ? 'Waiting for ' + a.name + ' to tap Link on their phone…' : a.step === 'connect' ? 'Linking with ' + a.name + '…' : 'Asking ' + a.name + '…') + '</section>' +
        '<button type="button" class="sic-fbtn wide sic-prt-gap" data-lk="cancelask">Cancel</button>';
    }
    html += '<p class="sic-lvp">Open this window on both phones. When you see the other phone, tap its name. Then tap Link on that phone.</p>';
    if (v.noNet) html += '<section class="sic-fcard sic-fd-none"><p class="sic-lvp"><i class="fa-solid fa-wifi"></i> No Wi-Fi found. Put both phones on the same Wi-Fi, or turn on a hotspot on one phone and join it from the other.</p></section>';
    else {
      if (v.peers.length) html += '<section class="sic-fcard sic-fd-list" aria-label="Phones nearby"><ul>' + v.peers.map(nearRow).join('') + '</ul></section>';
      html += busyLine(v.peers.length ? 'Looking for more phones…' : 'Looking for phones nearby…');
      if (!v.peers.length) html += '<p class="sic-fhint">On the other phone open SIC > Settings > Duo mode > Link another phone. Both phones need the same Wi-Fi (or one phone’s hotspot).</p>';
    }
    return html + '<button type="button" class="sic-lk-adv" data-lk="codes"><i class="fa-solid fa-keyboard"></i> Use codes instead</button>';
  }

  function render() {
    var b = SIC.body(ID), s, html;
    if (!b) return;
    s = L.state();
    if (L.linked()) html = linkedHtml();
    else if (ui.view === 'find') html = findHtml();
    else if (ui.view === 'host') html = hostHtml();
    else if (ui.view === 'join') html = joinHtml();
    else html = homeHtml();
    b.innerHTML = html;
    SIC.settings.bind(b);
    b.querySelectorAll('[data-lkf="paste"]').forEach(function (t) { t.addEventListener('input', function () { ui.paste = t.value; }); });
    b.querySelectorAll('[data-lkc]').forEach(function (t) { t.addEventListener('change', function () { SIC.cfg.set(t.getAttribute('data-lkc'), t.value.trim()); }); });
    paintSettings();
  }

  // ------------------------------------------------------------------ actions
  function reset(keepNote) { ui.view = homeView(); ui.code = ui.ans = ''; ui.busy = false; ui.err = ''; ui.qr = false; ui.paste = ''; if (!keepNote) ui.note = ''; }
  function fail(err) { ui.busy = false; ui.err = L.explain(err); render(); }
  function act(k, btn) {
    var text, F = finder();
    if (k === 'ask') { if (F) F.ask(btn ? btn.getAttribute('data-id') : ''); }
    else if (k === 'cancelask') { if (F) F.cancel(); }
    else if (k === 'allow') { if (F) F.allow(); }
    else if (k === 'decline') { if (F) F.decline(); }
    else if (k === 'codes') { ui.manual = true; if (F) F.stop(); reset(true); render(); }
    else if (k === 'finder') { ui.manual = false; L.close('cancel'); reset(true); render(); ensureFind(); }
    else if (k === 'start') {
      reset(); ui.view = 'host'; ui.busy = true; render();
      L.host().then(function (code) { ui.code = code; ui.busy = false; render(); }, function (e) { reset(); ui.note = L.explain(e); render(); });
    } else if (k === 'join') { reset(); ui.view = 'join'; render(); }
    else if (k === 'connect') {
      text = codeIn(ui.paste); ui.err = '';
      if (!text) { ui.err = 'Paste the reply code first.'; render(); return; }
      ui.busy = true; render();
      L.accept(text).then(function () { ui.busy = false; render(); }, fail);
    } else if (k === 'reply') {
      text = codeIn(ui.paste); ui.err = '';
      if (!text) { ui.err = 'Paste the first code first.'; render(); return; }
      ui.busy = true; render();
      L.join(text).then(function (code) { ui.ans = code; ui.busy = false; ui.paste = ''; render(); }, fail);
    } else if (k === 'paste') { pasteText(function (t) { if (!t) { SIC.toast('Nothing to paste'); return; } ui.paste = String(t); ui.err = ''; render(); }); }
    else if (k === 'copy') { if (SIC.copy(codeNow())) SIC.toast('Code copied'); }
    else if (k === 'share') { SIC.share('SIC link code', 'Join my SIC workout. On your phone open SIC > Settings > Duo mode > Link another phone > Join a link, and paste this code:\n' + codeNow()); }
    else if (k === 'qr') { ui.qr = !ui.qr; render(); }
    else if (k === 'adv') { ui.adv = !ui.adv; render(); }
    else if (k === 'cancel') { L.reset(); reset(); render(); ensureFind(); }
    else if (k === 'end') { L.close('closed'); reset(); render(); ensureFind(); }
    else if (k === 'show') { SIC.closeModal(ID); if (window.SIC.partner) SIC.partner.show(L.remote().w ? 'partner' : 'me'); }
  }
  function codeNow() { var c = document.getElementById('lkCode'); return c ? c.textContent : (ui.ans || ui.code || ''); }

  function open() {
    SIC.modal(ID, 'Link another phone', '', { icon: 'fa-link' });
    if (!SIC.body(ID).getAttribute('data-wired')) {
      SIC.body(ID).setAttribute('data-wired', '1');
      SIC.body(ID).addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-lk]') : null; if (b && !b.disabled) act(b.getAttribute('data-lk'), b); });
    }
    var F = finder(), mid = L.state() === 'hosting' || L.state() === 'joining' || L.state() === 'connecting';
    if (F && F.active()) ui.view = 'find';                                   // (opened again while a link is still finishing)
    else if (!L.linked() && !(mid && (ui.view === 'host' || ui.view === 'join'))) reset(true);
    render(); SIC.openModal(ID);
    ensureFind();
  }

  SIC.on('link:state', function (s) {
    if (s === 'open' && ui.view !== 'home') { ui.busy = false; }
    if (ui.view === 'find' && !L.linked()) { paintSettings(); return; }       // (the finder draws the window itself when what it shows changes)
    var m = document.getElementById(ID); if (m && !m.classList.contains('hidden')) render(); else paintSettings();
  });
  SIC.on('link:find', function () { if (isOpen() && !L.linked() && ui.view === 'find') render(); else if (!isOpen()) paintSettings(); });
  SIC.on('modal:close', function (id) { var F = id === ID ? finder() : null; if (F) F.close(); });
  SIC.on('link:linked', function () { var m = document.getElementById(ID); if (m && !m.classList.contains('hidden')) render(); paintSettings(); });
  SIC.on('link:partner', function (msg) {
    if (msg && (msg.t === 'prof' || msg.t === 'hello')) { var m = document.getElementById(ID); if (m && !m.classList.contains('hidden')) render(); paintSettings(); }
  });
  SIC.on('link:ended', function (why, who) {
    var t = L.whyText(why), F = finder();
    if (why === 'replace' || why === 'cancel' || (F && F.active())) { paintSettings(); return; }   // (the finder makes and drops half-made links of its own, and tells about its own failures)
    reset(); ui.note = t ? (who ? who + ': ' : '') + t : '';
    if (t) SIC.toast(who ? 'Link with ' + who + ' ended' : 'Link ended');
    var m = document.getElementById(ID); if (m && !m.classList.contains('hidden')) render(); else paintSettings();
    ensureFind();
  });

  // ------------------------------------------------------------------ Settings > Duo mode
  function statusRow() {
    var s = L.state(), F = finder(), fv = F && F.active() ? F.view() : null, line, btn;
    if (L.linked()) { line = 'Linked with ' + L.partnerName(); btn = 'Open'; }
    else if (fv) { if (fv.mode === 'find') { line = 'Not linked'; btn = 'Link a phone'; } else { line = 'Linking…'; btn = 'Continue'; } }   // (the finder keeps a first code ready: that is not "linking")
    else if (s === 'hosting' || s === 'joining' || s === 'connecting') { line = 'Linking… (' + (s === 'hosting' ? 'waiting for a reply code' : s === 'joining' ? 'reading the code' : 'connecting') + ')'; btn = 'Continue'; }
    else { line = 'Not linked'; btn = 'Link a phone'; }
    return '<div class="flex items-center justify-between gap-3"><div class="min-w-0"><div class="text-xs font-bold">Link another phone</div><div class="text-[10px] muted mt-0.5" data-lkline>' + h(line) + '. Two phones, two lifters: you see each other’s sets and rest timers live.</div></div>' +
      '<button type="button" class="themed-input border rounded-lg px-3 py-1.5 text-[11px] font-black themed-accent-text sic-sbtn flex-shrink-0" data-lkopen>' + h(btn) + '</button></div>';
  }
  function paintSettings() {
    document.querySelectorAll('[data-hid="linkstatus"]').forEach(function (el) { el.innerHTML = statusRow(); bindStatus(el); });
  }
  function bindStatus(el) { var b = el.querySelector('[data-lkopen]'); if (b) b.addEventListener('click', open); }
  SIC.settings.group({ id: 'link', page: 'duo', title: 'Link another phone', icon: 'fa-link', show: function () { return L.supported(); }, rows: [
    { type: 'html', id: 'linkstatus', label: 'Link another phone', help: 'pair two phones partner workout', html: statusRow, bind: bindStatus },
    { key: 'linkName', type: 'text', label: 'My name for my partner', def: '', max: 24, help: 'Shown on the other phone. Empty: your first lifter’s name.' }
  ].concat(ROWS) });

  SIC.linkui = { open: open, render: render, codeIn: codeIn };
})();
