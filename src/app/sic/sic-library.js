/* ============================================================================================
   SIC exercise library (v0.8.0)
   - every exercise the app knows is added to the exercise name search (the Log's "Append exercise" box, the history editor, the manual routine builder)
   - a searchable, filterable list of all of them (Routines tab > "Exercise library", Settings > Routines): tap one to open its info window
     (how to do it at your level, what to avoid, an animation of the muscles at work)
   The names come from SICLIB (the app's library rows) and SICCAT (the guide entries, including the cardio sessions); the text and animation from the info window (sic-info.js).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, h = SIC.h, L = window.SICLIB, C = window.SICCAT, G = window.SICGUIDE, ID = 'sicLib', PAGE = 60;
  var st = { q: '', grp: 'all', gear: 'all', shown: PAGE };
  var ROWS = null;
  function $(id) { return document.getElementById(id); }

  var GROUPS = [['all', 'All muscles'], ['CHEST', 'Chest'], ['BACK', 'Back'], ['SHOULDERS', 'Shoulders'], ['BICEPS', 'Biceps'], ['TRICEPS', 'Triceps'], ['FOREARMS', 'Forearms'],
    ['QUADS', 'Quads'], ['HAMSTRINGS', 'Hamstrings'], ['GLUTES', 'Glutes'], ['CALVES', 'Calves'], ['CORE', 'Abs / core'], ['CARDIO', 'Cardio']];
  var GEARS = [['all', 'Any gear'], ['bw', 'Body weight'], ['db', 'Dumbbell'], ['bb', 'Barbell'], ['kb', 'Kettlebell'], ['mch', 'Machine'], ['cable', 'Cable'], ['band', 'Band'], ['oth', 'Other']];
  function gearOf(impl) {
    return impl === 'bw' || impl === 'none' || !impl ? 'bw' : impl === 'db' ? 'db' : impl === 'bb' ? 'bb' : impl === 'kb' ? 'kb' : impl === 'cable' ? 'cable' : impl === 'band' ? 'band' : (impl === 'mch' || impl === 'smith') ? 'mch' : 'oth';
  }

  // ------------------------------------------------------------------ the names: into the exercise search
  function feedSearch() {
    var have = {}, n = 0;
    try {
      exerciseDatabase.forEach(function (x) { have[String(x.name).toLowerCase()] = 1; });
      L.LIB.forEach(function (d) {
        var k = d.name.toLowerCase();
        if (have[k]) return;
        have[k] = 1; exerciseDatabase.push({ name: d.name, muscle: L.APPMU[d.m] || 'OTHER' }); n++;
      });
    } catch (e) { SIC.err(e, 'exercise names'); }
    return n;
  }

  // ------------------------------------------------------------------ the list
  function build() {
    var aka = {}, rows = [], seen = {};
    Object.keys(C.entries).forEach(function (k) { var e = C.entries[k]; if (e && e.aka && e.aka.length) aka[String(e.name).toLowerCase()] = e.aka.join(' ').toLowerCase(); });
    function add(name, d) {
      var k = name.toLowerCase(), s, mo, sub;
      if (seen[k]) return;
      seen[k] = 1;
      s = G.summary(name); mo = G.motion(name);
      sub = [d ? L.MNAME[d.m] : 'Cardio', s.equipment, s.kind].filter(Boolean).join(' · ');
      rows.push({ name: name, grp: d ? d.m : 'CARDIO', gear: d ? gearOf(mo && mo.impl) : 'oth', sub: sub, hay: (k + ' ' + (aka[k] || '') + ' ' + sub.toLowerCase()), lc: k });
    }
    L.LIB.forEach(function (d) { add(d.name, d); });
    C.names().forEach(function (n) { if (!L.byName(n)) add(n, null); });
    rows.sort(function (a, b) { return a.lc < b.lc ? -1 : a.lc > b.lc ? 1 : 0; });
    return rows;
  }
  function rows() { if (!ROWS) ROWS = build(); return ROWS; }

  function filtered(q, grp, gear) {
    var toks = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), out;
    out = rows().filter(function (r) {
      var i;
      if (grp && grp !== 'all' && r.grp !== grp) return false;
      if (gear && gear !== 'all' && r.gear !== gear) return false;
      for (i = 0; i < toks.length; i++) if (r.hay.indexOf(toks[i]) < 0) return false;
      return true;
    });
    if (toks.length) {                                                     // names that start with what you typed first, then names with a word that does, then the rest
      out = out.map(function (r, i) { var w = (' ' + r.lc).indexOf(' ' + toks[0]) >= 0; return { r: r, s: r.lc.indexOf(toks[0]) === 0 ? 0 : w ? 1 : 2, i: i }; })
        .sort(function (a, b) { return a.s - b.s || a.i - b.i; }).map(function (x) { return x.r; });
    }
    return out;
  }

  function rowHtml(r) {
    return '<button type="button" class="sic-lrow" data-info="' + h(r.name) + '" aria-label="How to do ' + h(r.name) + '"><span class="tx"><span class="nm">' + h(r.name) + '</span><span class="sb">' + h(r.sub) + '</span></span><i class="fa-solid fa-circle-info"></i></button>';
  }
  function chips(list, cur, attr, label) {
    return '<div class="sic-lchips" role="group" aria-label="' + h(label) + '">' + list.map(function (g) { return '<button type="button" data-' + attr + '="' + g[0] + '" aria-pressed="' + (g[0] === cur) + '" class="' + (g[0] === cur ? 'on' : '') + '">' + h(g[1]) + '</button>'; }).join('') + '</div>';
  }
  function shell() {
    return '<div class="sic-lctl"><input type="search" id="sicLibQ" data-q placeholder="Search ' + rows().length + ' exercises" autocomplete="off" maxlength="40" value="' + h(st.q) + '" class="themed-input border rounded-lg px-2.5 py-2 text-xs font-bold outline-none w-full" aria-label="Search the exercise library">' +
      chips(GROUPS, st.grp, 'g', 'Muscle') + chips(GEARS, st.gear, 'e', 'Equipment') + '<div class="sic-lbar"><div class="sic-lcount" data-count aria-live="polite"></div><button type="button" class="sic-lclr hidden" data-clear>Clear</button></div></div><div class="sic-llist" data-list></div>';
  }
  function paint(keep) {
    var host = SIC.body(ID), list = host && host.querySelector('[data-list]'), cnt, all, show, top;
    if (!list) return;
    top = keep ? list.scrollTop : 0;
    all = filtered(st.q, st.grp, st.gear); show = all.slice(0, st.shown);
    cnt = host.querySelector('[data-count]');
    host.querySelector('.sic-lclr').classList.toggle('hidden', !(st.q || st.grp !== 'all' || st.gear !== 'all'));          // a quick way back to the whole list
    cnt.textContent = all.length === rows().length ? all.length + ' exercises · tap one for how to do it, what to avoid and an animation' : all.length + ' of ' + rows().length + (all.length === 1 ? ' exercise' : ' exercises');
    list.innerHTML = show.map(rowHtml).join('') +
      (all.length > show.length ? '<button type="button" class="sic-lmore" data-more>Show ' + Math.min(PAGE, all.length - show.length) + ' more (' + (all.length - show.length) + ' left)</button>' : '') +
      (!all.length ? '<div class="sic-lnone"><b>Nothing matches.</b><span>Try fewer letters, or clear the filters.</span><button type="button" data-clear>Clear filters</button></div>' : '');
    list.scrollTop = top;
    ['g', 'e'].forEach(function (a) {
      host.querySelectorAll('[data-' + a + ']').forEach(function (b) { var on = b.getAttribute('data-' + a) === (a === 'g' ? st.grp : st.gear); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    });
  }

  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-g],[data-e],[data-more],[data-clear]') : null, b = SIC.body(ID), q;
    if (!t || !b || !b.contains(t)) return;
    if (t.hasAttribute('data-g')) { st.grp = t.getAttribute('data-g'); st.shown = PAGE; paint(false); }
    else if (t.hasAttribute('data-e')) { st.gear = t.getAttribute('data-e'); st.shown = PAGE; paint(false); }
    else if (t.hasAttribute('data-more')) { st.shown += PAGE; paint(true); }
    else if (t.hasAttribute('data-clear')) { st.q = ''; st.grp = 'all'; st.gear = 'all'; st.shown = PAGE; q = b.querySelector('[data-q]'); if (q) q.value = ''; paint(false); }
  }
  function onInput(e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute('data-q')) return;
    st.q = t.value; st.shown = PAGE; paint(false);
  }

  function open(o) {
    var m;
    o = o || {};
    st = { q: String(o.q || ''), grp: o.grp || 'all', gear: o.gear || 'all', shown: PAGE };
    m = SIC.modal(ID, 'Exercise library', '', { icon: 'fa-book-open', z: 100, wide: true });
    if (!m.getAttribute('data-wired')) { m.setAttribute('data-wired', '1'); m.classList.add('sic-lib-modal'); m.addEventListener('click', onClick); m.addEventListener('input', onInput); }
    SIC.body(ID).innerHTML = shell();
    paint(false);
    SIC.openModal(ID);
    return true;
  }

  // ------------------------------------------------------------------ entry points: the Routines tab and Settings > Routines
  function addButton() {
    var anchor = $('sicProgBtn') || $('sicWizBtn'), b;
    if (!anchor || $('sicLibBtn')) return;
    b = document.createElement('button'); b.id = 'sicLibBtn'; b.type = 'button';
    b.className = 'w-full themed-card border rounded-xl p-3 flex items-center gap-3 text-left';
    b.innerHTML = '<span class="w-9 h-9 rounded-lg themed-accent-bg flex items-center justify-center shrink-0"><i class="fa-solid fa-book-open"></i></span>' +
      '<span class="flex-1 min-w-0"><span class="block text-sm font-black themed-accent-text">Exercise library</span>' +
      '<span class="block text-[11px] muted leading-snug">Look up any exercise: how to do it at your level, what to avoid, and a slow animation of the muscles at work.</span></span>' +
      '<i class="fa-solid fa-chevron-right muted text-xs"></i>';
    b.addEventListener('click', function () { try { open(); } catch (e) { SIC.err(e, 'exercise library'); } });
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
  }
  var _rt = window.renderRoutinesTab;
  if (typeof _rt === 'function') window.renderRoutinesTab = function () { var r = _rt.apply(this, arguments); try { addButton(); } catch (e) { /* the tab still works without the shortcut */ } return r; };

  SIC.settings.group({ id: 'routines', title: 'Routines', icon: 'fa-calendar-days', rows: [
    { id: 'libopen', type: 'button', label: 'Exercise library', help: 'Every exercise the app knows, searchable. Each one has how to do it at your level, what to avoid and an animation of the muscles at work. The same (i) button sits next to every exercise name in the app.', btn: 'Browse…' }
  ] });
  SIC.settings.action('libopen', function () { try { SIC.closeModal('settingsModal'); } catch (e) { /* not a modal here */ } var sm = $('settingsModal'); if (sm) sm.classList.add('hidden'); open(); });

  feedSearch();
  SIC.library = { open: open, close: function () { SIC.closeModal(ID); }, rows: function () { return rows().map(function (r) { return { name: r.name, group: r.grp, gear: r.gear, sub: r.sub }; }); }, find: function (q, grp, gear) { return filtered(q, grp, gear).map(function (r) { return r.name; }); }, feed: feedSearch, state: function () { return { q: st.q, grp: st.grp, gear: st.gear, shown: st.shown }; } };
  SIC.ready(function () { addButton(); });
})();
