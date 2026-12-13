/* ============================================================================================
   SIC themed pop-ups (v0.7.1): nothing in SIC opens the phone's own drop-down, colour, date or time windows any more
     - drop-down lists:  every <select> is hidden and a button in its place opens a sheet in your theme colours
     - colour boxes:     a swatch palette plus hue / strength / lightness sliders
     - date and time:    a month calendar and a time stepper
   The original controls stay in the page, hidden, so every id, value and onchange handler keeps working: choosing something sets the control
   and fires its input and change events (the proxy button follows when the page changes the control's value itself).
   The text keyboard is in sic-kbd.js. A file chooser (importing a file) is the one thing that stays Android's own screen.
   Settings > Look & feel > "Use SIC's own pop-ups and keyboard" turns it all off (the phone's own controls come back).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, h = SIC.h;
  SIC.cfg.def('uiOwn', true);
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function on() { return SIC.cfg.get('uiOwn') !== false; }
  function fire(el, type) { try { el.dispatchEvent(new Event(type, { bubbles: true })); } catch (e) {} }
  function buzz() { try { if (SIC.cfg.get('padHaptic') !== false && navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  // ------------------------------------------------------------------ the sheet every pop-up uses
  var sheet = null, cur = null;
  function build() {
    if (sheet) return sheet;
    sheet = document.createElement('div');
    sheet.id = 'sicSheet'; sheet.className = 'sic-sheet hidden'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
    sheet.innerHTML = '<div class="sic-sheet-back"></div><div class="sic-sheet-card"><div class="sic-sheet-h"><b data-t></b><button type="button" class="sic-sheet-x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><div class="sic-sheet-b" data-b></div></div>';
    document.body.appendChild(sheet);
    sheet.querySelector('.sic-sheet-back').addEventListener('click', function () { closeSheet(true); });
    sheet.querySelector('.sic-sheet-x').addEventListener('click', function () { closeSheet(true); });
    if (SIC.back) SIC.back.add('sicSheet', function () { closeSheet(true); });
    return sheet;
  }
  function openSheet(title, html, o) {                                    // o = { cls, onCancel } -> the body element
    build();
    if (cur) closeSheet(false);
    cur = { cancel: o && o.onCancel };
    sheet.querySelector('[data-t]').textContent = title || '';
    var b = sheet.querySelector('[data-b]'); b.innerHTML = html; b.scrollTop = 0;
    sheet.querySelector('.sic-sheet-card').className = 'sic-sheet-card ' + ((o && o.cls) || '');
    sheet.classList.remove('hidden'); document.body.classList.add('sic-sheet-on');
    return b;
  }
  function closeSheet(cancelled) {
    if (!sheet || !cur) return;
    var c = cur; cur = null;
    sheet.classList.add('hidden'); document.body.classList.remove('sic-sheet-on');
    if (cancelled && c.cancel) { try { c.cancel(); } catch (e) { SIC.err(e, 'sheet'); } }
  }
  function isOpen() { return !!(sheet && !sheet.classList.contains('hidden')); }

  // ------------------------------------------------------------------ drop-down lists
  var IDNAME = { daySelect: 'Workout day', themeFontSelect: 'Font', sicHsort: 'Sort history by', sicXf: 'Export format', sicIunit: 'Weight unit in the CSV' };
  function labelOf(el) {
    var t = el.getAttribute('data-label') || el.getAttribute('aria-label') || IDNAME[el.id] || '', f = el.getAttribute('data-f') || '', k = el.getAttribute('data-k') || '', oc = el.getAttribute('onchange') || '', row, l;
    if (!t) { if (f === 'muscle' || /\.muscle$/.test(k)) t = 'Muscle'; else if (f === 'stype' || /\.type$/.test(k) || /'type'/.test(oc)) t = 'Set type'; else if (/\.partner$/.test(k)) t = 'Lifter'; }
    if (!t && el.closest) { row = el.closest('.sic-row'); l = row && row.querySelector('.font-bold'); if (l) t = l.textContent; }
    if (!t && el.parentElement) { l = el.parentElement.querySelector('label'); if (l) t = l.textContent; }
    return String(t || 'Choose').replace(/\s+/g, ' ').trim();
  }
  function selText(sel) { var o = sel.options[sel.selectedIndex]; return o ? o.text : ''; }
  function syncSelect(sel) {
    var b = sel.__sicPx, s;
    if (!b || !b.firstChild) return;
    s = b.firstChild;
    var t = selText(sel);
    if (s.textContent !== t) s.textContent = t;
    if (b.disabled !== sel.disabled) b.disabled = sel.disabled;
    var hid = sel.classList.contains('hidden') || sel.hidden;
    if (b.classList.contains('hidden') !== hid) b.classList.toggle('hidden', hid);
  }
  function upgradeSelect(sel) {
    if (sel.__sicPx || sel.multiple || sel.size > 1 || sel.hasAttribute('data-native') || !sel.parentNode) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = String(sel.className || '').replace(/\boutline-none\b/g, '').replace(/\bhidden\b/g, '') + ' sic-dd';
    b.innerHTML = '<span class="sic-dd-t"></span><i class="fa-solid fa-chevron-down sic-dd-i" aria-hidden="true"></i>';
    b.setAttribute('aria-haspopup', 'listbox');
    b.setAttribute('aria-label', labelOf(sel));
    b.addEventListener('click', function (e) { e.preventDefault(); if (!sel.disabled) openDropdown(sel); });
    sel.parentNode.insertBefore(b, sel);
    sel.__sicPx = b; sel.classList.add('sic-dd-native');
    syncSelect(sel);
  }
  function openDropdown(sel) {
    var list = [], i, o, html = '';
    for (i = 0; i < sel.options.length; i++) { o = sel.options[i]; if (!o.hidden) list.push(i); }
    html = '<div class="sic-dd-list" role="listbox">' + list.map(function (ix) {
      var op = sel.options[ix], on = ix === sel.selectedIndex;
      return '<button type="button" role="option" class="sic-dd-opt' + (on ? ' on' : '') + '" data-i="' + ix + '" aria-selected="' + (on ? 'true' : 'false') + '"' + (op.disabled ? ' disabled' : '') + '><span>' + h(op.text) + '</span>' + (on ? '<i class="fa-solid fa-check"></i>' : '') + '</button>';
    }).join('') + '</div>';
    var body = openSheet(labelOf(sel), html, {}), sel0 = body.querySelector('.on');
    body.onclick = function (e) {
      var t = e.target.closest ? e.target.closest('[data-i]') : null, ix;
      if (!t || t.disabled) return;
      ix = +t.getAttribute('data-i'); buzz();
      if (sel.selectedIndex !== ix) { sel.selectedIndex = ix; fire(sel, 'input'); fire(sel, 'change'); }
      syncSelect(sel); closeSheet(false);
    };
    if (sel0 && sel0.scrollIntoView) { try { sel0.scrollIntoView({ block: 'center' }); } catch (e) {} }
  }

  // ------------------------------------------------------------------ colour, date and time boxes
  function fmtDate(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? MON[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : 'Pick a date'; }
  function fmtTime(v) { var m = /^(\d{1,2}):(\d{2})/.exec(v || ''), hh; if (!m) return 'Pick a time'; hh = +m[1]; return (hh % 12 || 12) + ':' + m[2] + ' ' + (hh >= 12 ? 'PM' : 'AM'); }
  function syncInput(inp) {
    var b = inp.__sicPx, s;
    if (!b) return;
    if (inp.type === 'color') { if (b.style.background !== inp.value) b.style.background = inp.value || '#000000'; }
    else if (b.firstChild) { s = b.firstChild; var t = inp.type === 'date' ? fmtDate(inp.value) : fmtTime(inp.value); if (s.textContent !== t) s.textContent = t; }
    if (b.disabled !== inp.disabled) b.disabled = inp.disabled;
  }
  function upgradeInput(inp) {
    if (inp.__sicPx || inp.hasAttribute('data-native') || !inp.parentNode) return;
    var b = document.createElement('button'), ty = inp.type;
    b.type = 'button';
    b.className = String(inp.className || '') + ' sic-px sic-px-' + ty;
    b.innerHTML = ty === 'color' ? '' : '<span class="sic-dd-t"></span><i class="fa-solid ' + (ty === 'date' ? 'fa-calendar-days' : 'fa-clock') + ' sic-dd-i" aria-hidden="true"></i>';
    b.setAttribute('aria-label', ty === 'color' ? 'Pick a colour' : ty === 'date' ? 'Pick a date' : 'Pick a time');
    b.addEventListener('click', function (e) { e.preventDefault(); if (!inp.disabled) (ty === 'color' ? pickColor : ty === 'date' ? pickDate : pickTime)(inp); });
    inp.parentNode.insertBefore(b, inp);
    inp.__sicPx = b; inp.classList.add('sic-dd-native');
    syncInput(inp);
  }

  // ---- colour
  function hex2rgb(x) { var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(x || '').trim()), s; if (!m) return null; s = m[1]; if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; }
  function rgb2hex(r, g, b) { return '#' + [r, g, b].map(function (v) { return pad2(Math.max(0, Math.min(255, Math.round(v))).toString(16)); }).join(''); }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = 0, hh = 0;
    if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; }
    return [hh, s * 100, l * 100];
  }
  function hsl2rgb(hh, s, l) {
    s /= 100; l /= 100;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hh / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (hh < 60) { r = c; g = x; } else if (hh < 120) { r = x; g = c; } else if (hh < 180) { g = c; b = x; } else if (hh < 240) { g = x; b = c; } else if (hh < 300) { r = x; b = c; } else { r = c; b = x; }
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }
  function hsl2hex(hh, s, l) { var c = hsl2rgb(hh, s, l); return rgb2hex(c[0], c[1], c[2]); }
  var PALETTE = (function () {
    var out = ['#000000', '#1f2937', '#475569', '#94a3b8', '#cbd5e1', '#f1f5f9', '#ffffff', '#7f1d1d', '#78350f', '#14532d'], hues = [0, 18, 38, 52, 84, 142, 172, 196, 216, 244, 268, 292, 322], ls = [34, 50, 68], i, j;
    for (j = 0; j < ls.length; j++) for (i = 0; i < hues.length; i++) out.push(hsl2hex(hues[i], 82, ls[j]));
    return out.slice(0, 50);
  })();
  function pickColor(inp) {
    var orig = inp.value || '#000000', rgb = hex2rgb(orig) || [0, 0, 0], hsl = rgb2hsl(rgb[0], rgb[1], rgb[2]), H = hsl[0], S = hsl[1], L = hsl[2], body, label = inp.getAttribute('data-label') || '';
    if (!label) { var row = inp.parentElement, sp = row && row.querySelector('span'); label = sp ? sp.textContent.trim() : ''; }
    function now() { return hsl2hex(H, S, L); }
    function paint(fromSlider) {
      var hex = now(), sw = body.querySelector('.sic-cp-sw'), cd = body.querySelector('code');
      sw.style.background = hex; cd.textContent = hex.toUpperCase();
      body.querySelector('[data-r="h"]').style.setProperty('--g', 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)');
      body.querySelector('[data-r="s"]').style.setProperty('--g', 'linear-gradient(90deg,' + hsl2hex(H, 0, L) + ',' + hsl2hex(H, 100, L) + ')');
      body.querySelector('[data-r="l"]').style.setProperty('--g', 'linear-gradient(90deg,#000,' + hsl2hex(H, S, 50) + ',#fff)');
      if (!fromSlider) { body.querySelector('[data-r="h"]').value = Math.round(H); body.querySelector('[data-r="s"]').value = Math.round(S); body.querySelector('[data-r="l"]').value = Math.round(L); }
      body.querySelectorAll('.sic-cp-pal button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-c') === hex); });
    }
    function live() { inp.value = now(); fire(inp, 'input'); }
    body = openSheet(label ? label + ' colour' : 'Pick a colour',
      '<div class="sic-cp-top"><span class="sic-cp-sw"></span><code></code></div><div class="sic-cp-pal">' + PALETTE.map(function (c) { return '<button type="button" data-c="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>'; }).join('') + '</div>' +
      '<label class="sic-cp-r"><span>Colour</span><input type="range" data-r="h" min="0" max="360" step="1"></label><label class="sic-cp-r"><span>Strength</span><input type="range" data-r="s" min="0" max="100" step="1"></label><label class="sic-cp-r"><span>Lightness</span><input type="range" data-r="l" min="0" max="100" step="1"></label>' +
      '<div class="sic-sheet-f"><button type="button" data-a="cancel">Cancel</button><button type="button" data-a="use" class="go">Use this colour</button></div>',
      { cls: 'sic-cp', onCancel: function () { inp.value = orig; fire(inp, 'input'); fire(inp, 'change'); } });
    body.onclick = function (e) {
      var t = e.target.closest ? e.target.closest('[data-c],[data-a]') : null, c, v;
      if (!t) return;
      if (t.hasAttribute('data-c')) { buzz(); c = hex2rgb(t.getAttribute('data-c')); v = rgb2hsl(c[0], c[1], c[2]); H = v[0]; S = v[1]; L = v[2]; paint(false); live(); }
      else if (t.getAttribute('data-a') === 'cancel') closeSheet(true);
      else { fire(inp, 'input'); fire(inp, 'change'); closeSheet(false); }
    };
    body.oninput = function (e) {
      var r = e.target.getAttribute && e.target.getAttribute('data-r'), v;
      if (!r) return;
      v = parseFloat(e.target.value);
      if (r === 'h') H = v; else if (r === 's') S = v; else L = v;
      paint(true); live();
    };
    paint(false);
  }

  // ---- date
  function pickDate(inp) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inp.value || ''), now = new Date(), Y = m ? +m[1] : now.getFullYear(), M = m ? +m[2] - 1 : now.getMonth(), D = m ? +m[3] : now.getDate(), vy = Y, vm = M, body;
    function draw() {
      var first = new Date(vy, vm, 1).getDay(), days = new Date(vy, vm + 1, 0).getDate(), prev = new Date(vy, vm, 0).getDate(), cells = '', i, d, o, key, t = new Date();
      for (i = 0; i < 42; i++) {
        d = i - first + 1; o = d < 1 || d > days;
        var dd = o ? (d < 1 ? prev + d : d - days) : d, yy = vy, mm = vm + (d < 1 ? -1 : d > days ? 1 : 0);
        if (mm < 0) { mm = 11; yy--; } else if (mm > 11) { mm = 0; yy++; }
        key = yy + '-' + pad2(mm + 1) + '-' + pad2(dd);
        cells += '<button type="button" data-d="' + key + '" class="' + (o ? 'o ' : '') + (yy === Y && mm === M && dd === D ? 'on ' : '') + (yy === t.getFullYear() && mm === t.getMonth() && dd === t.getDate() ? 't' : '') + '">' + dd + '</button>';
      }
      body.querySelector('b').textContent = MONTH[vm] + ' ' + vy;
      body.querySelector('.sic-cal-g').innerHTML = cells;
    }
    body = openSheet('Pick a date',
      '<div class="sic-cal-h"><button type="button" data-n="-12" aria-label="Previous year">&laquo;</button><button type="button" data-n="-1" aria-label="Previous month">&lsaquo;</button><b></b><button type="button" data-n="1" aria-label="Next month">&rsaquo;</button><button type="button" data-n="12" aria-label="Next year">&raquo;</button></div>' +
      '<div class="sic-cal-w"><i>Sun</i><i>Mon</i><i>Tue</i><i>Wed</i><i>Thu</i><i>Fri</i><i>Sat</i></div><div class="sic-cal-g"></div>' +
      '<div class="sic-sheet-f"><button type="button" data-a="today">Today</button><button type="button" data-a="cancel">Cancel</button></div>', { cls: 'sic-cal' });
    function set(key) { if (inp.value !== key) { inp.value = key; fire(inp, 'input'); fire(inp, 'change'); } closeSheet(false); }
    body.onclick = function (e) {
      var t = e.target.closest ? e.target.closest('[data-d],[data-n],[data-a]') : null, n, d;
      if (!t) return;
      if (t.hasAttribute('data-d')) { buzz(); set(t.getAttribute('data-d')); return; }
      if (t.hasAttribute('data-n')) { n = vm + parseInt(t.getAttribute('data-n'), 10); vy += Math.floor(n / 12); vm = ((n % 12) + 12) % 12; draw(); return; }
      if (t.getAttribute('data-a') === 'today') { d = new Date(); set(d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate())); }
      else closeSheet(true);
    };
    draw();
  }

  // ---- time
  function pickTime(inp) {
    var m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(inp.value || ''), n = new Date(), hh = m ? +m[1] : n.getHours(), mi = m ? +m[2] : n.getMinutes(), sec = m && m[3] != null ? m[3] : null, rep = null, body;
    function draw() {
      body.querySelector('[data-h]').textContent = hh % 12 || 12; body.querySelector('[data-m]').textContent = pad2(mi);
      body.querySelector('[data-p="am"]').classList.toggle('on', hh < 12); body.querySelector('[data-p="pm"]').classList.toggle('on', hh >= 12);
    }
    function hourStep(by) { var pm = hh >= 12, h12 = hh % 12; h12 = (h12 + by + 12) % 12; hh = h12 + (pm ? 12 : 0); draw(); }
    function stop() { clearTimeout(rep); clearInterval(rep); rep = null; }
    body = openSheet('Pick a time',
      '<div class="sic-tm"><div class="sic-tm-c"><button type="button" data-s="h+1" aria-label="Hour up"><i class="fa-solid fa-chevron-up"></i></button><b data-h></b><button type="button" data-s="h-1" aria-label="Hour down"><i class="fa-solid fa-chevron-down"></i></button></div><span>:</span>' +
      '<div class="sic-tm-c"><button type="button" data-s="m+1" aria-label="Minute up"><i class="fa-solid fa-chevron-up"></i></button><b data-m></b><button type="button" data-s="m-1" aria-label="Minute down"><i class="fa-solid fa-chevron-down"></i></button></div>' +
      '<div class="sic-tm-ap"><button type="button" data-p="am">AM</button><button type="button" data-p="pm">PM</button></div></div>' +
      '<div class="sic-tm-q"><button type="button" data-q="0">:00</button><button type="button" data-q="15">:15</button><button type="button" data-q="30">:30</button><button type="button" data-q="45">:45</button><button type="button" data-q="now">Now</button></div>' +
      '<div class="sic-sheet-f"><button type="button" data-a="cancel">Cancel</button><button type="button" data-a="use" class="go">Set time</button></div>', { cls: 'sic-tm-sheet', onCancel: stop });
    function apply(s) { var k = s.charAt(0), by = parseInt(s.slice(1), 10); if (k === 'h') hourStep(by); else { mi = (mi + by + 60) % 60; draw(); } }
    body.onpointerdown = function (e) {                                  // the arrows repeat while held
      var t = e.target.closest ? e.target.closest('[data-s]') : null;
      if (!t) return;
      e.preventDefault(); stop(); buzz(); apply(t.getAttribute('data-s'));
      rep = setTimeout(function () { rep = setInterval(function () { apply(t.getAttribute('data-s')); }, 90); }, 420);
    };
    body.onpointerup = body.onpointercancel = body.onpointerleave = stop;
    body.onclick = function (e) {
      var t = e.target.closest ? e.target.closest('[data-p],[data-q],[data-a]') : null, v, d;
      if (!t) return;
      if (t.hasAttribute('data-p')) { buzz(); if (t.getAttribute('data-p') === 'am' && hh >= 12) hh -= 12; else if (t.getAttribute('data-p') === 'pm' && hh < 12) hh += 12; draw(); }
      else if (t.hasAttribute('data-q')) { v = t.getAttribute('data-q'); if (v === 'now') { d = new Date(); hh = d.getHours(); mi = d.getMinutes(); } else mi = parseInt(v, 10); draw(); }
      else if (t.getAttribute('data-a') === 'use') { stop(); v = pad2(hh) + ':' + pad2(mi) + (sec != null ? ':' + sec : ''); if (inp.value !== v) { inp.value = v; fire(inp, 'input'); fire(inp, 'change'); } closeSheet(false); }
      else { stop(); closeSheet(true); }
    };
    draw();
  }

  // ------------------------------------------------------------------ upgrading every control, now and as the page changes
  var queue = [], pending = false, obs = null;
  function scan(root) {
    var list, i;
    if (!root || root.nodeType !== 1) return;
    if (root.tagName === 'SELECT') upgradeSelect(root);
    else if (root.tagName === 'INPUT' && /^(color|date|time)$/.test(root.type)) upgradeInput(root);
    if (!root.querySelectorAll) return;
    list = root.querySelectorAll('select, input[type="color"], input[type="date"], input[type="time"]');
    for (i = 0; i < list.length; i++) { if (list[i].tagName === 'SELECT') upgradeSelect(list[i]); else upgradeInput(list[i]); }
  }
  function syncAll() {
    var i, list = document.querySelectorAll('select.sic-dd-native, input.sic-dd-native');
    for (i = 0; i < list.length; i++) { if (list[i].tagName === 'SELECT') syncSelect(list[i]); else syncInput(list[i]); }
  }
  function flush() {
    pending = false;
    if (!on()) { queue = []; return; }
    var q = queue; queue = [];
    try { q.forEach(scan); syncAll(); } catch (e) { SIC.err(e, 'themed pop-ups'); }
  }
  function schedule(n) { if (n) queue.push(n); if (!pending) { pending = true; (window.requestAnimationFrame || setTimeout)(flush); } }
  function start() {
    if (obs || !document.body) return;
    obs = new MutationObserver(function (muts) {
      var i, j, m;
      for (i = 0; i < muts.length; i++) {
        m = muts[i];
        if (m.type === 'childList') { for (j = 0; j < m.addedNodes.length; j++) if (m.addedNodes[j].nodeType === 1) queue.push(m.addedNodes[j]); }
      }
      schedule(null);
    });
    obs.observe(document.body, { childList: true, subtree: true });
    schedule(document.body);
  }
  function stopAll() {                                                    // the switch in Settings: the phone's own controls come back
    var i, list = document.querySelectorAll('select.sic-dd-native, input.sic-dd-native'), el;
    for (i = 0; i < list.length; i++) {
      el = list[i];
      if (el.__sicPx && el.__sicPx.parentNode) el.__sicPx.parentNode.removeChild(el.__sicPx);
      el.__sicPx = null; el.classList.remove('sic-dd-native');
    }
    closeSheet(false);
  }
  // the page changes a control's value itself (the font list, the colour boxes, the muscle of a known exercise): the button follows
  (function patch() {
    try {
      var ds = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value'), di = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex'), dv = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      if (ds && ds.set) Object.defineProperty(HTMLSelectElement.prototype, 'value', { configurable: true, enumerable: ds.enumerable, get: ds.get, set: function (v) { ds.set.call(this, v); if (this.__sicPx) syncSelect(this); } });
      if (di && di.set) Object.defineProperty(HTMLSelectElement.prototype, 'selectedIndex', { configurable: true, enumerable: di.enumerable, get: di.get, set: function (v) { di.set.call(this, v); if (this.__sicPx) syncSelect(this); } });
      if (dv && dv.set) Object.defineProperty(HTMLInputElement.prototype, 'value', { configurable: true, enumerable: dv.enumerable, get: dv.get, set: function (v) { dv.set.call(this, v); if (this.__sicPx) syncInput(this); } });
    } catch (e) {}
  })();
  document.addEventListener('keydown', function (e) {                    // a real keyboard: Escape closes the sheet
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); closeSheet(true); }
  }, true);
  function apply() { if (on()) { start(); schedule(document.body); } else stopAll(); }
  SIC.on('cfg:uiOwn', apply);
  SIC.on('cfg', function (k) { if (k === '*') apply(); });
  SIC.ready(function () { if (on()) start(); });

  SIC.settings.group({ id: 'popups', page: 'look', title: 'Pop-ups & keyboard', icon: 'fa-keyboard', rows: [
    { key: 'uiOwn', type: 'toggle', label: "Use SIC's own pop-ups and keyboard", def: true, help: 'Drop-down lists, colour / date / time pickers and the text keyboard open in your theme colours instead of the phone\u2019s own ones. Turn this off to get the phone\u2019s own back. (Choosing a file to import is always the phone\u2019s own screen.)' },
    { key: 'kbdSuggest', type: 'toggle', label: 'Keyboard: word suggestions', def: true, help: 'Three words above the keys as you type: the word you are on, finished, or the next word, picked to fit the sentence (after "how many" you get sets and reps, not cats). It learns the words you use. On SIC\u2019s own keyboard.' },
    { key: 'kbdAutocorrect', type: 'toggle', label: 'Keyboard: autocorrect', def: true, help: 'Fixes slips as you finish a word (teh \u2192 the, dont \u2192 don\u2019t, a lone i \u2192 I). Only words the dictionary doesn\u2019t know. Backspace right after a fix puts your word back, and that word is never fixed again.' },
    { key: 'kbdSwipe', type: 'toggle', label: 'Keyboard: swipe typing', def: true, help: 'Slide your finger from letter to letter without lifting and the word appears when you let go. Other words it could be show above the keys: tap one to swap. Backspace takes the whole swiped word.' }
  ] });

  SIC.ui = { enabled: on, sheet: { open: openSheet, close: closeSheet, isOpen: isOpen }, dropdown: openDropdown, pickColor: pickColor, pickDate: pickDate, pickTime: pickTime, scan: function () { scan(document.body); syncAll(); },
    proxyOf: function (el) { return el && el.__sicPx || null; } };
})();
