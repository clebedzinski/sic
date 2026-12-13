/* ============================================================================================
   SIC core (v0.2): settings registry + UI, autosave, modal / choice / toast helpers, Back-button hooks.
   Loaded after the original app script, so it can wrap the app's top-level functions.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC = window.SIC || {};
  SIC.version = '0.28.0';
  SIC.copyright = '\u00a9 2026 Corey Lebedzinski ("SicksStars"). All rights reserved.';   // v0.15.0: shown in Settings > About & help, the manual and the web edition. Change it here.
  SIC.tiktok = 'https://www.tiktok.com/@sicksstars';

  // ---------------------------------------------------------------- tiny helpers
  function $(id) { return document.getElementById(id); }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  SIC.$ = $; SIC.h = h;
  SIC.today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  SIC.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  // ---------------------------------------------------------------- event bus
  var handlers = {};
  SIC.on = function (ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); };
  SIC.emit = function (ev, a, b) { (handlers[ev] || []).forEach(function (fn) { try { fn(a, b); } catch (e) { SIC.err(e, 'event ' + ev); } }); };

  // ---------------------------------------------------------------- error log (console + bug report read it)
  SIC.errors = [];
  SIC.err = function (e, where) {
    var m = (where ? where + ': ' : '') + (e && e.message ? e.message : e);
    SIC.errors.push(new Date().toISOString() + ' ' + m);
    if (SIC.errors.length > 50) SIC.errors.shift();
    try { console.error('[SIC]', m); } catch (x) {}
  };
  window.addEventListener('error', function (ev) { SIC.errors.push(new Date().toISOString() + ' ' + (ev.message || 'error') + ' @' + (ev.lineno || '?')); });

  // ---------------------------------------------------------------- safe mode (0.20.1+ / idea #112): two bad starts in a row -> a plain screen with a data export
  // A start is good when SIC runs for 6 s (or you leave it) without an uncaught error; one that errors or dies on the way counts as bad.
  (function () {
    var KEY = 'sic_boot', st = null, bad = 0;
    if (navigator.webdriver && !window.__SIC_SAFE_TEST) return;                 // (automated tests reload pages all the time)
    try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
    var fails = st && st.st === 'starting' ? (st.fails || 0) + 1 : 0;
    try { localStorage.setItem(KEY, JSON.stringify({ st: 'starting', fails: fails, at: Date.now() })); } catch (e) {}
    window.addEventListener('error', function (ev) { if (!ev || !ev.filename || /sic|index\.html|android_asset/.test(ev.filename)) bad++; });
    function good() { if (bad) return; try { localStorage.setItem(KEY, JSON.stringify({ st: 'ok', fails: 0, at: Date.now() })); } catch (e) {} }
    setTimeout(good, 6000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) good(); });
    SIC.safeMode = { fails: function () { return fails; }, on: fails >= 2 };
    if (fails < 2) return;
    function data() { var o = {}, i, k; for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k !== KEY) o[k] = localStorage.getItem(k); } return JSON.stringify({ sic: 'safe-mode export', at: new Date().toISOString(), version: SIC.version, storage: o }); }
    function show() {
      var d = document.createElement('div'); d.id = 'sicSafe';
      d.setAttribute('style', 'position:fixed;inset:0;z-index:2147483647;background:#0b0f17;color:#e5e7eb;font:14px/1.45 system-ui,sans-serif;padding:28px 20px;overflow:auto');
      d.innerHTML = '<div style="max-width:420px;margin:0 auto"><div style="font-size:12px;letter-spacing:.14em;font-weight:800;color:#f59e0b">SAFE MODE</div>' +
        '<h1 style="font-size:22px;font-weight:900;margin:.3rem 0 .6rem">SIC had trouble starting twice in a row.</h1>' +
        '<p>Your data is still on this phone. Save a copy first, then try a normal start. If it keeps happening, send a bug report with the copy.</p>' +
        '<button data-sf="save" style="display:block;width:100%;margin-top:16px;padding:12px;border-radius:12px;background:#f59e0b;color:#111;font-weight:900;border:0">Save a copy of my data</button>' +
        '<textarea data-sf="ta" readonly style="display:none;width:100%;height:120px;margin-top:10px;font:11px monospace;background:#111827;color:#e5e7eb;border:1px solid #374151;border-radius:8px"></textarea>' +
        '<button data-sf="go" style="display:block;width:100%;margin-top:10px;padding:12px;border-radius:12px;background:transparent;color:#e5e7eb;font-weight:800;border:1px solid #4b5563">Start normally</button>' +
        '<button data-sf="bug" style="display:block;width:100%;margin-top:10px;padding:10px;border-radius:12px;background:transparent;color:#9ca3af;font-weight:700;border:0">Report the problem</button>' +
        '<p style="font-size:11px;color:#9ca3af;margin-top:14px">What went wrong last time: ' + (SIC.errors.slice(-3).join(' · ').replace(/[<>&]/g, '') || 'it stopped before it finished starting') + '</p></div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-sf]') : null; if (!b) return;
        var a = b.getAttribute('data-sf'), ta = d.querySelector('[data-sf="ta"]');
        if (a === 'save') { var txt = data(); ta.value = txt; ta.style.display = 'block'; ta.select(); try { if (!(SIC.saveFile && SIC.saveFile('SIC-safe-copy.json', 'application/json', txt)) && SIC.share) SIC.share('SIC data (safe mode)', txt); } catch (x) {} b.textContent = 'Saved. The copy is also in the box below.'; }
        if (a === 'go') { try { localStorage.setItem(KEY, JSON.stringify({ st: 'ok', fails: 0, at: Date.now() })); } catch (x) {} d.remove(); }
        if (a === 'bug') { d.remove(); try { if (typeof openBugReportModal === 'function') openBugReportModal(); } catch (x) {} }
      });
    }
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  })();

  // ---------------------------------------------------------------- config (settings values)
  var CFG_KEY = 'sic_cfg';
  var DEFAULTS = {};
  var cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {}; } catch (e) { cfg = {}; }
  function persistCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }
  SIC.cfg = {
    get: function (k) { return Object.prototype.hasOwnProperty.call(cfg, k) ? cfg[k] : DEFAULTS[k]; },
    set: function (k, v) { cfg[k] = v; persistCfg(); SIC.emit('cfg', k, v); SIC.emit('cfg:' + k, v); },
    def: function (k, v) { DEFAULTS[k] = v; },
    reset: function () { cfg = {}; persistCfg(); SIC.emit('cfg', '*', null); },
    raw: function () { return cfg; }
  };

  // ---------------------------------------------------------------- 0.21.1: one compact row of chips above the Log's cards (readiness, sore, warm-up, gym mode)
  // each feature owns its own chip (found by a data attribute) and only touches the DOM when its chip changed: the card deck re-measures on every change above it
  SIC.toolsRow = function () {
    var box = document.getElementById('exerciseCardsContainer'); if (!box || !box.parentNode) return null;
    var row = document.getElementById('sicSore');
    if (!row) { row = document.createElement('div'); row.id = 'sicSore'; row.className = 'sic-sore sic-tools'; var ref = document.getElementById('sicDeckBar'); box.parentNode.insertBefore(row, ref && ref.parentNode === box.parentNode ? ref : box); }
    return row;
  };
  SIC.toolChip = function (attr, html) {                       // html '' removes the chip (and the row when it is empty)
    var row = html ? SIC.toolsRow() : document.getElementById('sicSore'); if (!row) return null;
    var el = row.querySelector('[' + attr + ']');
    if (!html) { if (el) el.remove(); if (!row.children.length) row.remove(); return null; }
    if (el && el.getAttribute('data-h') === html) return el;
    var t = document.createElement('div'); t.innerHTML = html; var n = t.firstElementChild; n.setAttribute('data-h', html);
    if (el) row.replaceChild(n, el); else row.appendChild(n);
    return n;
  };

  // ---------------------------------------------------------------- settings registry
  var groups = [];
  SIC.settings = {
    group: function (g) {
      g.rows = g.rows || [];
      g.rows.forEach(function (r) { if (r.key && r.def !== undefined) DEFAULTS[r.key] = r.def; });
      var ex = groups.filter(function (x) { return x.id === g.id; })[0];
      if (ex) { ex.rows = ex.rows.concat(g.rows); } else groups.push(g);
    },
    list: function () { return groups; }
  };

  function rowHtml(r) {
    var id = 'sicset_' + (r.key || r.id);
    // a free-form row: { type:'html', id, label, help, html(): '<…>', bind(el) }  (rest table, master switch, …)
    if (r.type === 'html') return '<div class="sic-row sic-htmlrow py-2" data-hid="' + h(r.id) + '" data-search="' + h(((r.label || '') + ' ' + (r.help || '')).toLowerCase()) + '">' + r.html() + '</div>';
    var v = r.key ? SIC.cfg.get(r.key) : null;
    var ctl = '';
    if (r.type === 'toggle') ctl = '<button type="button" id="' + id + '" data-sk="' + r.key + '" class="switch sic-sw' + (v ? ' on' : '') + '" aria-label="' + h(r.label) + '"><span class="dot"></span></button>';
    else if (r.type === 'select') ctl = '<select id="' + id + '" data-sk="' + r.key + '" class="themed-input border rounded-lg px-2 py-1.5 text-xs font-bold outline-none sic-sel">' + r.options.map(function (o) { return '<option value="' + h(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + h(o[1]) + '</option>'; }).join('') + '</select>';
    else if (r.type === 'range') ctl = '<div class="flex items-center gap-2"><input type="range" id="' + id + '" data-sk="' + r.key + '" min="' + r.min + '" max="' + r.max + '" step="' + (r.step || 1) + '" value="' + h(v) + '" class="sic-range"><span class="text-[11px] font-black w-10 text-right" data-rv="' + r.key + '">' + h(r.fmt ? r.fmt(v) : v) + '</span></div>';
    else if (r.type === 'number') ctl = '<input type="number" id="' + id + '" data-sk="' + r.key + '" min="' + (r.min == null ? '' : r.min) + '" max="' + (r.max == null ? '' : r.max) + '" step="' + (r.step || 1) + '" value="' + h(v) + '" class="themed-input border rounded-lg px-2 py-1.5 text-xs font-bold outline-none w-20 text-center">';
    else if (r.type === 'text') ctl = '<input type="text" id="' + id + '" data-sk="' + r.key + '" value="' + h(v) + '" maxlength="' + (r.max || 40) + '" class="themed-input border rounded-lg px-2 py-1.5 text-xs font-bold outline-none w-36">';
    else if (r.type === 'button') ctl = '<button type="button" id="' + id + '" data-sb="' + h(r.id) + '" class="themed-input border rounded-lg px-3 py-1.5 text-[11px] font-black themed-accent-text sic-sbtn">' + h(r.btn || 'Open') + '</button>';
    else if (r.type === 'info') ctl = '';
    return '<div class="sic-row flex items-center justify-between gap-3 py-2" data-search="' + h((r.label + ' ' + (r.help || '')).toLowerCase()) + '">' +
      '<div class="min-w-0"><div class="text-xs font-bold">' + h(r.label) + '</div>' + (r.help ? '<div class="text-[10px] muted mt-0.5">' + r.help + '</div>' : '') + '</div>' + (ctl ? '<div class="flex-shrink-0">' + ctl + '</div>' : '') + '</div>';
  }

  var buttonActions = {};
  function findRow(key) { var f = null; groups.forEach(function (g) { g.rows.forEach(function (r) { if (r.key === key) f = r; }); }); return f; }
  // wires up the toggle / select / range / number / text / button rows inside `root` (rendered with rowHtml)
  function bind(root) {
    root.querySelectorAll('[data-sk]').forEach(function (el) {
      var key = el.getAttribute('data-sk'), row = findRow(key);
      var fn = function () {
        var v;
        if (el.classList.contains('sic-sw')) { v = !SIC.cfg.get(key); el.classList.toggle('on', v); }
        else if (el.type === 'range' || el.type === 'number') { v = parseFloat(el.value); if (isNaN(v)) return; var rv = root.querySelector('[data-rv="' + key + '"]'); if (rv) rv.textContent = row && row.fmt ? row.fmt(v) : v; }
        else v = el.value;
        SIC.cfg.set(key, v);
        if (row && row.onChange) { try { row.onChange(v); } catch (e) { SIC.err(e, 'setting ' + key); } }
      };
      el.addEventListener(el.classList.contains('sic-sw') ? 'click' : (el.type === 'range' ? 'input' : 'change'), fn);
    });
    root.querySelectorAll('[data-sb]').forEach(function (el) {
      el.addEventListener('click', function () { var a = buttonActions[el.getAttribute('data-sb')]; if (a) a(); });
    });
    root.querySelectorAll('[data-hid]').forEach(function (el) {
      var id = el.getAttribute('data-hid'), row = null;
      groups.forEach(function (g) { g.rows.forEach(function (r) { if (r.type === 'html' && r.id === id) row = r; }); });
      if (row && row.bind) { try { row.bind(el); } catch (e) { SIC.err(e, 'setting ' + id); } }
    });
  }
  SIC.settings.rowHtml = rowHtml; SIC.settings.bind = bind;
  SIC.renderSettings = function () {
    var host = $('sicSettingsHost');
    if (!host) return;
    var open = {};
    host.querySelectorAll('details[data-g]').forEach(function (d) { open[d.getAttribute('data-g')] = d.open; });
    var html = '<div class="space-y-2"><div class="flex items-center justify-between"><label class="block text-xs font-bold uppercase tracking-wider muted">SIC settings</label><span class="text-[10px] muted">v' + SIC.version + '</span></div>' +
      '<input type="search" id="sicSetSearch" placeholder="Search settings…" autocomplete="off" class="w-full themed-input border rounded-lg px-2.5 py-2 text-xs font-bold outline-none"></div><div id="sicSetGroups" class="space-y-2">';
    groups.forEach(function (g) {
      html += '<details data-g="' + g.id + '" class="themed-card border rounded-xl sic-grp"' + (open[g.id] ? ' open' : '') + '><summary class="flex items-center gap-2 px-3 py-2.5 text-xs font-black uppercase tracking-wider cursor-pointer"><i class="fa-solid ' + (g.icon || 'fa-sliders') + ' themed-accent-text w-4 text-center"></i><span class="flex-1">' + h(g.title) + '</span><i class="fa-solid fa-chevron-down text-[10px] opacity-60"></i></summary><div class="px-3 pb-2 divide-y sic-divide">' + g.rows.map(rowHtml).join('') + '</div></details>';
    });
    html += '</div>';
    host.innerHTML = html;
    bind(host);
    var srch = $('sicSetSearch');
    if (srch) srch.addEventListener('input', function () {
      var q = srch.value.trim().toLowerCase();
      host.querySelectorAll('details[data-g]').forEach(function (d) {
        var any = false;
        d.querySelectorAll('.sic-row').forEach(function (r) { var m = !q || r.getAttribute('data-search').indexOf(q) >= 0; r.style.display = m ? '' : 'none'; if (m) any = true; });
        d.style.display = any || !q ? '' : 'none';
        if (q && any) d.open = true;
      });
    });
  };
  SIC.settings.action = function (id, fn) { buttonActions[id] = fn; };

  // ---------------------------------------------------------------- modal / choice / toast
  var zTop = 120;
  SIC.modal = function (id, title, bodyHtml, opts) {
    opts = opts || {};
    var m = $(id);
    if (!m) {
      m = document.createElement('div');
      m.id = id;
      m.className = 'sic-modal fixed inset-0 hidden flex justify-center p-3 overflow-y-auto';
      m.style.zIndex = opts.z || 95;
      m.innerHTML = '<div class="themed-card border rounded-2xl w-full ' + (opts.wide ? 'max-w-2xl' : 'max-w-md') + ' p-4 shadow-2xl relative my-auto sic-panel">' +
        '<button type="button" data-x class="absolute top-3 right-3 icon-btn" aria-label="Close"><i class="fa-solid fa-xmark text-lg"></i></button>' +
        '<h3 class="text-base font-black flex items-center gap-2 pr-8 mb-3">' + (opts.icon ? '<i class="fa-solid ' + opts.icon + ' themed-accent-text"></i>' : '') + '<span data-title>' + h(title) + '</span></h3><div data-body></div></div>';
      document.body.appendChild(m);
      m.querySelector('[data-x]').addEventListener('click', function () { SIC.closeModal(id); });
      m.addEventListener('mousedown', function (e) { if (e.target === m) SIC.closeModal(id); });
      if (SIC.back) SIC.back.add(id, function () { SIC.closeModal(id); });
    }
    if (title != null) m.querySelector('[data-title]').textContent = title;
    if (bodyHtml != null) m.querySelector('[data-body]').innerHTML = bodyHtml;
    return m;
  };
  SIC.openModal = function (id) { var m = $(id); if (!m) return; m.style.zIndex = Math.max(parseInt(m.style.zIndex, 10) || 95, 95); m.classList.remove('hidden'); SIC.emit('modal:open', id); };
  SIC.closeModal = function (id) { var m = $(id); if (!m) return; m.classList.add('hidden'); SIC.emit('modal:close', id); };
  SIC.body = function (id) { var m = $(id); return m ? m.querySelector('[data-body]') : null; };

  // choose({title,message,options:[{label,value,kind:'primary'|'danger'|''}]}, cb)  -> cb(value | null)
  SIC.choose = function (o, cb) {
    var id = 'sicChoice';
    var m = SIC.modal(id, o.title || '', '', { z: 140 });
    var done = false;
    function finish(v) { if (done) return; done = true; SIC.closeModal(id); if (cb) cb(v); }
    var b = SIC.body(id);
    b.innerHTML = (o.message ? '<p class="text-xs muted mb-3">' + o.message + '</p>' : '') + '<div class="space-y-2">' + o.options.map(function (op, i) {
      return '<button type="button" data-i="' + i + '" class="w-full py-2.5 rounded-xl text-xs font-black border ' + (op.kind === 'primary' ? 'themed-accent-bg' : op.kind === 'danger' ? 'bg-red-500/15 text-red-400 border-red-500/40' : 'themed-input') + '">' + h(op.label) + (op.sub ? '<span class="block text-[10px] font-semibold opacity-70 mt-0.5">' + h(op.sub) + '</span>' : '') + '</button>';
    }).join('') + '<button type="button" data-i="-1" class="w-full py-2 rounded-xl text-[11px] font-bold muted">Cancel</button></div>';
    b.querySelectorAll('button[data-i]').forEach(function (btn) {
      btn.addEventListener('click', function () { var i = parseInt(btn.getAttribute('data-i'), 10); finish(i < 0 ? null : o.options[i].value); });
    });
    m.querySelector('[data-x]').onclick = function () { finish(null); };
    SIC.openModal(id);
  };

  var toastTimer = null;
  SIC.toast = function (msg, actionLabel, actionFn) {
    var t = $('sicToast');
    if (!t) { t = document.createElement('div'); t.id = 'sicToast'; t.className = 'sic-toast'; document.body.appendChild(t); }
    t.innerHTML = '<span>' + h(msg) + '</span>' + (actionLabel ? '<button type="button" class="sic-toast-btn">' + h(actionLabel) + '</button>' : '');
    var btn = t.querySelector('button');
    if (btn) btn.addEventListener('click', function () { t.classList.remove('show'); if (actionFn) actionFn(); });
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, actionLabel ? 7000 : 2600);
  };

  // ---------------------------------------------------------------- native bridge (WebChromeClient.onJsPrompt)
  // Returns null when not running inside the Android shell. Commands are 'sic:<name>' with a payload string.
  SIC.native = {
    available: function () { return /SICApp/.test(navigator.userAgent) || window.__SIC_NATIVE__ === true; },
    call: function (cmd, payload) {
      try {
        if (!SIC.native.available()) return null;
        return window.prompt('sic:' + cmd, payload == null ? '' : String(payload));
      } catch (e) { return null; }
    }
  };

  // ---------------------------------------------------------------- clipboard / share
  var COPY_MAX = 150000;                                      // clipboard / share intents are limited to roughly 0.5 MB
  SIC.copy = function (text) {
    if (SIC.native.available()) {
      if (text.length > COPY_MAX) { SIC.toast('Too large to copy (' + Math.round(text.length / 1000) + 'k characters) - use Save file'); return false; }
      if (SIC.native.call('copy', text) === 'ok') return true;
    }
    if (typeof copyText === 'function') { copyText(text); return true; }
    return false;
  };
  SIC.share = function (title, text) {
    if (SIC.native.available()) {
      if (text.length > COPY_MAX) { SIC.toast('Too large to share as text - use Save file'); return false; }
      if (SIC.native.call('share', title + '\n' + text) === 'ok') return true;
    }
    try { if (navigator.share) { navigator.share({ title: title, text: text }); return true; } } catch (e) {}
    SIC.copy(text); SIC.toast('Sharing not available here - copied to clipboard instead');
    return false;
  };
  // Save as a file: the Android shell opens the system "save as" picker; a desktop browser downloads it.
  SIC.saveFile = function (name, mime, text) {
    if (SIC.native.available() && SIC.savedir && SIC.savedir.active() && SIC.savedir.save(name, mime, text)) return true;      // v0.15.0: into the folder you chose
    if (SIC.native.available()) { if (SIC.native.call('save', name + '\n' + mime + '\n' + text) === 'ok') { SIC.toast('Choose where to save ' + name); return true; } return false; }
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); return true; } catch (e) { return false; }
  };

  // ---------------------------------------------------------------- Back-button integration
  // The runtime script (injected earlier) exposes SIC.back.add(id, closeFn).

  // ---------------------------------------------------------------- autosave
  // Spec: on by default, saves on every change, adjustable in Settings.
  var _save = window.saveState;
  var dirty = false, timer = null;
  SIC.cfg.def('autosave', 'every');
  function chip(on) {
    var c = $('sicSaveChip');
    if (!c) {
      c = document.createElement('button');
      c.id = 'sicSaveChip'; c.type = 'button'; c.className = 'sic-savechip';
      c.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Unsaved - tap to save';
      c.addEventListener('click', function () { SIC.saveNow(); SIC.toast('Saved'); });
      document.body.appendChild(c);
    }
    c.classList.toggle('show', !!on);
  }
  // SIC.noSave: set just before the page reloads after a restore, so the 'page is closing' save does not write the old in-memory data over what was just restored (v0.13.1)
  function writeNow() { if (SIC.noSave) return; clearTimeout(timer); timer = null; try { _save(); } catch (e) { SIC.err(e, 'save'); } dirty = false; chip(false); SIC.emit('saved'); }
  window.saveState = function () {
    var mode = SIC.cfg.get('autosave');
    if (mode === 'every' || mode == null) { writeNow(); return; }
    dirty = true; chip(true);
    if (mode !== 'off' && !timer) timer = setTimeout(writeNow, (parseInt(mode, 10) || 30) * 1000);
  };
  SIC.saveNow = writeNow;                                   // explicit saves (finish, edits, imports) always write
  SIC.flush = function () { if (SIC.cfg.get('autosave') !== 'off') writeNow(); };
  SIC.isDirty = function () { return dirty; };

  var _complete = window.completeWorkoutSession;
  if (_complete) window.completeWorkoutSession = function () {
    var before = appState.history.length;
    var r = _complete.apply(this, arguments);
    if (appState.history.length > before) { SIC.emit('workout:finished', appState.history[0]); writeNow(); }
    return r;
  };

  SIC.settings.group({
    id: 'saving', title: 'Saving', icon: 'fa-floppy-disk', rows: [
      { key: 'autosave', type: 'select', label: 'Autosave', def: 'every', help: 'When your logging is written to storage. Finishing a workout, editing history and importing always save.', options: [['every', 'Every change (default)'], ['30', 'Every 30 seconds'], ['120', 'Every 2 minutes'], ['off', 'Off - save manually']], onChange: function (v) { if (v === 'every') SIC.flush(); } },
      { id: 'savenow', type: 'button', label: 'Save now', help: 'Writes everything to storage immediately.', btn: 'Save', onChange: null }
    ]
  });
  SIC.settings.action('savenow', function () { SIC.saveNow(); SIC.toast('Saved'); });

  // ---------------------------------------------------------------- settings host in the original settings modal
  var _toggleSettings = window.toggleSettingsModal;
  window.toggleSettingsModal = function () {
    var wasHidden = $('settingsModal').classList.contains('hidden');
    _toggleSettings.apply(this, arguments);
    if (wasHidden) SIC.renderSettings();
  };

  SIC.ready = function (fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); };

  // ---------------------------------------------------------------- the title stays whole
  // "Strength In Character" and its tagline shrink to fit their box (any skin font, any phone width, with or without
  // the handheld button) instead of being cut off with "...". If that would make the title tiny (under 9 px) the round
  // "S" badge steps aside to give the words room (html.sic-hdr-tight).
  var fitQ = false, fitW = 0;
  function fitOne(el, floor) {
    var n, cw, sw, fs;
    el.style.fontSize = '';
    for (n = 0; n < 4; n++) {
      cw = el.clientWidth; sw = el.scrollWidth;
      if (!cw || sw <= cw) break;
      fs = parseFloat(getComputedStyle(el).fontSize) || 12;
      el.style.fontSize = Math.max(floor, Math.floor(fs * cw / sw * 98) / 100) + 'px';
    }
    return parseFloat(getComputedStyle(el).fontSize) || 12;
  }
  function fitHeader() {
    var t = document.querySelector('header .sic-title'), s = document.querySelector('header .sic-sub'), root = document.documentElement, a, b;
    fitQ = false;
    if (!t || !s) return;
    root.classList.remove('sic-hdr-tight');
    a = fitOne(t, 8); b = fitOne(s, 6);
    if (a < 9 || b < 6.5) { root.classList.add('sic-hdr-tight'); fitOne(t, 7); fitOne(s, 6); }
  }
  SIC.fitHeader = function () { if (fitQ) return; fitQ = true; requestAnimationFrame(fitHeader); };
  SIC.ready(function () {
    var t = document.querySelector('header .sic-title');
    window.addEventListener('resize', SIC.fitHeader); window.addEventListener('orientationchange', SIC.fitHeader);
    if (typeof MutationObserver !== 'undefined') new MutationObserver(SIC.fitHeader).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'lang'] });
    if (t && typeof ResizeObserver !== 'undefined') new ResizeObserver(function (en) { var w = Math.round(en[0].contentRect.width); if (w !== fitW) { fitW = w; SIC.fitHeader(); } }).observe(t);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(SIC.fitHeader);
    SIC.fitHeader();
  });

  // ---------------------------------------------------------------- which tab is up (v0.11.1)
  // SIC.tab() says which tab is showing, a 'tab' event fires when it changes, and <body> carries `sic-off-log` while any tab but the
  // Log is up so CSS can show a piece only on the Log (the routine bar: End, day, Duo badge and the floating-panel button).
  var curTab = 'log';
  SIC.tab = function () { return curTab; };
  function markTab(t) {
    curTab = t;
    try { document.body.classList.toggle('sic-off-log', t !== 'log'); document.body.setAttribute('data-sic-tab', t); } catch (e) {}
  }
  var _swTab = window.switchTab;
  if (typeof _swTab === 'function') window.switchTab = function (tab) {
    var r = _swTab.apply(this, arguments);
    if (tab !== curTab) { markTab(tab); SIC.emit('tab', tab); }
    return r;
  };
  SIC.ready(function () { markTab(curTab); });
})();

// ---------------------------------------------------------------- the page itself must never be left scrolled (v0.14.1)
// html and body do not scroll (every screen scrolls inside its own box). In a phone browser, though, the page can end up a few dozen pixels taller than the visible
// area (the address bar) and the browser, a focused field or the keyboard can then nudge it up. With nothing to grab, the top buttons stay hidden. Put it back at the top
// whenever you are not typing, and when the keyboard goes away.
(function () {
  'use strict';
  function typing() { var a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable === true); }
  function home() {
    var de = document.documentElement, b = document.body;
    if ((de && (de.scrollTop || de.scrollLeft)) || (b && (b.scrollTop || b.scrollLeft)) || window.pageYOffset || window.pageXOffset) {
      if (de) { de.scrollTop = 0; de.scrollLeft = 0; } if (b) { b.scrollTop = 0; b.scrollLeft = 0; }
      try { window.scrollTo(0, 0); } catch (e) {}
    }
  }
  window.addEventListener('scroll', function () { if (!typing()) home(); }, { passive: true });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!typing()) home(); }, 150); }, true);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () {
    setTimeout(function () { if (window.visualViewport.height >= window.innerHeight - 4 || !typing()) home(); }, 120);        // the keyboard closed (even if the field kept focus)
  });
  window.addEventListener('pageshow', home);
  SIC.pageHome = home;
})();
