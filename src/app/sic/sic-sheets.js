/* ============================================================================================
   SIC workout log sheets (v0.9.1): printable logbook pages
     Blank     a page for a day of a routine: every exercise with a box for the weight and one for the reps for every set (warm-up, drop, failure and super sets marked),
               the numbers from last time in small type beside each exercise, miles and minutes boxes for cardio - or a plain blank page to write your own exercises on.
               Routines tab > "Print log sheets" (or Settings > Routines): pick the routine and the days, one landscape page for each day.
     Filled    a workout you logged, as a page: History > open a workout > "Print this workout".
   The pages themselves are made by sic-printdoc.js (SICPRINT); the preview / print / save / share window is SIC.print (sic-print.js).
   In duo mode every day prints one page for each of you, with your own numbers from last time.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, X = window.SICPRINT, h = SIC && SIC.h, $ = SIC && SIC.$;
  if (!SIC || !X || !SIC.print) return;
  var ID = 'sicSheetPick', BLANK = '__blank__', TYPE = { Warmup: 'W', Drop: 'D', Failure: 'F', Super: 'S' }, ui = null;

  function A() { return typeof appState !== 'undefined' ? appState : null; }
  function dayLabel(d) { return typeof cleanDayLabel === 'function' ? cleanDayLabel(d) : String(d == null ? '' : d); }
  function pname(k) { return typeof partnerName === 'function' ? partnerName(k) : (k === 'robin' ? 'Robin' : 'Batman'); }
  function histTs(r) { var t = typeof historyTs === 'function' ? historyTs(r) : (r && r.ts); return t == null ? 0 : t; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function n0(v) { return String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function partners() { var a = A(); return a && a.duoMode ? ['batman', 'robin'] : ['batman']; }
  function isCardio(ex) { return !!ex && (ex.muscle === 'CARDIO' || !!ex.cardio); }

  // ------------------------------------------------------------------ what was lifted last time (real history only, never the routine's own starting numbers)
  function lastEntry(name, pk) {
    var a = A(), best = null, bt = -1;
    ((a && a.history) || []).forEach(function (rec) {
      (rec.exercises || []).forEach(function (e) {
        var t;
        if (e.exercise !== name || (e.partner || 'batman') !== pk || !(e.sets || []).length) return;
        t = histTs(rec);
        if (!best || t > bt) { best = e; bt = t; }
      });
    });
    return best;
  }
  function num(v) { return String(v == null ? '' : v).trim(); }
  function cardioText(s) {
    var m = parseFloat(s && s.reps), mi = parseFloat(s && s.weight);
    return (m > 0 ? Math.round(m * 10) / 10 + ' min' : '') + (mi > 0 ? (m > 0 ? ' · ' : '') + Math.round(mi * 100) / 100 + ' mi' : '');
  }
  function lastLine(e, cardio) {
    var t;
    if (!e || !e.sets || !e.sets.length) return '';
    if (cardio) { t = cardioText(e.sets[0]); return t ? 'Last time: ' + t : ''; }
    return 'Last time: ' + e.sets.map(function (s) { return (TYPE[s.type] ? TYPE[s.type] + ' ' : '') + num(s.weight) + '×' + num(s.reps); }).join(' · ');
  }
  function prettyTarget(t, cardio) {
    t = String(t == null ? '' : t).trim();
    if (!t) return '';
    t = t.replace(/(\d)\s*-\s*(\d)/g, '$1–$2').replace(/\breps?\b/i, 'reps').replace(/\bmin(ute)?s?\b/i, 'min');
    if (/^\d+(\.\d+)?(–\d+(\.\d+)?)?$/.test(t)) t += cardio ? ' min' : ' reps';
    return t;
  }

  // ------------------------------------------------------------------ blank sheets from a routine
  function daySheet(r, day, pk, duo) {
    var list = r.days[day] || [];
    return {
      title: dayLabel(day) || 'Workout', sub: (r.name || '') + (duo ? ' · ' + pname(pk) : ''), fields: ['Date', 'Body weight', 'Start', 'Finish'], values: {}, unit: 'lbs', filled: false,
      exercises: list.map(function (ex) {
        var cardio = isCardio(ex), sets = ex.sets && ex.sets.length ? ex.sets : [{ type: 'Normal' }], tg = prettyTarget(ex.target, cardio);
        return {
          name: ex.name, cardio: cardio, last: lastLine(lastEntry(ex.name, pk), cardio),
          target: cardio ? tg : sets.length + (sets.length === 1 ? ' set' : ' sets') + (tg ? ' · ' + tg : ''),
          sets: cardio ? [{}] : sets.map(function (s) { return { t: TYPE[s.type] || '' }; })
        };
      })
    };
  }
  function blankPage() {
    var i, ex = [];
    for (i = 0; i < 10; i++) ex.push({ name: '', sets: [] });
    return { title: 'Workout log', sub: '', fields: ['Date', 'Body weight', 'Start', 'Finish'], values: {}, unit: 'lbs', filled: false, cols: 5, exercises: ex };
  }
  // days: day names of routine rid (and/or BLANK for a plain page) -> sheets
  function daySheets(rid, days) {
    var a = A(), r = a && a.routines && a.routines[rid], ps = partners(), out = [];
    if (!r) return out;
    (days || []).forEach(function (d) {
      if (d === BLANK) { out.push(blankPage()); return; }
      if (!r.days || !r.days[d]) return;
      ps.forEach(function (pk) { out.push(daySheet(r, d, pk, ps.length > 1)); });
    });
    return out;
  }
  function strip(sheets) {
    return sheets.map(function (sh) { return Object.assign({}, sh, { exercises: sh.exercises.map(function (e) { return Object.assign({}, e, { last: '' }); }) }); });
  }

  // ------------------------------------------------------------------ filled sheets from a logged workout
  function recordSheets(rec) {
    var exs = (rec && rec.exercises) || [], ks, ts, d, when;
    ks = ['batman', 'robin'].filter(function (k) { return exs.some(function (e) { return (e.partner || 'batman') === k; }); });
    if (!ks.length) ks = ['batman'];
    ts = rec ? histTs(rec) : 0; d = ts ? new Date(ts) : null;
    when = d ? d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : (rec && rec.date) || '';
    return ks.map(function (k) {
      var list = exs.filter(function (e) { return (e.partner || 'batman') === k; }), st = typeof statsForEntries === 'function' ? statsForEntries(list) : null;
      return {
        title: dayLabel(rec && rec.dayName) || 'Workout', sub: ((rec && rec.routineName) || '') + (ks.length > 1 ? ' · ' + pname(k) : ''), filled: true, unit: 'lbs', fields: ['Date'], values: { Date: when },
        stats: st ? [plural(st.exercises, 'exercise'), plural(st.sets, 'set')].concat(st.volume ? [n0(st.volume) + ' lbs lifted'] : [], st.prs ? [plural(st.prs, 'PR')] : []).join(' · ') : '',
        exercises: list.map(function (e) {
          return { name: e.exercise, cardio: e.muscle === 'CARDIO', pr: !!e.pr, sets: (e.sets || []).map(function (s) { return { w: num(s.weight), r: num(s.reps), t: TYPE[s.type] || '' }; }) };
        })
      };
    });
  }
  function isoDate(rec) { var t = histTs(rec), d = t ? new Date(t) : null; return d ? d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) : 'workout'; }

  // ------------------------------------------------------------------ the preview / print window
  function showBlank(rid, days) {
    var a = A(), r = a.routines[rid], sheets = daySheets(rid, days), hasLast = sheets.some(function (sh) { return sh.exercises.some(function (e) { return e.last; }); }), one = days.length === 1;
    if (!sheets.length) { SIC.toast('Pick a day to print'); return; }
    SIC.print.open({
      title: sheets.length > 1 ? 'Print log sheets' : 'Print the log sheet', subject: 'Workout log sheets' + (r.name ? ' - ' + r.name : ''), kind: 'sheet', land: true,
      name: 'SIC-log-sheet-' + SIC.print.fileSafe((r.name || 'routine') + '-' + (one ? (days[0] === BLANK ? 'blank' : days[0]) : 'days')),
      opts: hasLast ? [{ id: 'last', label: 'Show last time’s numbers', on: true }] : [],
      build: function (pp, on) { return X.workout(on.last ? sheets : strip(sheets), { paper: pp }); },
      text: function (on) { return X.workoutText(on.last ? sheets : strip(sheets)); }
    });
  }
  function record(id) {
    var a = A(), rec = a && (a.history || []).filter(function (x) { return x.id === id; })[0], sheets;
    if (!rec) { SIC.toast('That workout is not in your history any more'); return; }
    sheets = recordSheets(rec);
    SIC.print.open({
      title: 'Print this workout', subject: 'Workout - ' + (dayLabel(rec.dayName) || 'log'), kind: 'workout', land: true, name: 'SIC-workout-' + isoDate(rec) + '-' + SIC.print.fileSafe(dayLabel(rec.dayName) || 'log'),
      build: function (pp) { return X.workout(sheets, { paper: pp }); }, text: X.workoutText(sheets)
    });
  }

  // ------------------------------------------------------------------ the picker: routine and days
  function chip(on, kind, icon, label, sub, attrs) {
    return '<button type="button" class="sic-fchip' + (on ? ' on' : '') + '" ' + attrs + ' aria-pressed="' + on + '"><span class="l"><i class="' + (on ? 'fa-solid ' + icon[1] : 'fa-regular ' + icon[0]) + '"></i> ' + h(label) + '</span>' + (sub ? '<span class="sub">' + h(sub) + '</span>' : '') + '</button>';
  }
  var SQ = ['fa-square', 'fa-square-check'], RD = ['fa-circle', 'fa-circle-dot'];
  function pages() {
    var n = 0;
    Object.keys(ui.days).forEach(function (d) { if (ui.days[d]) n += d === BLANK ? 1 : partners().length; });
    return n;
  }
  function draw() {
    var b = SIC.body(ID), a = A(), keys, r, days, html, n, all;
    if (!b || !ui || !a) return;
    keys = Object.keys(a.routines || {});
    r = a.routines[ui.rid];
    days = r ? Object.keys(r.days || {}) : [];
    all = days.length > 0 && days.every(function (d) { return ui.days[d]; });
    html = '<p class="sic-fhint">One landscape page for each day you pick, with a box for the weight and one for the reps for every set. Write in it at the gym, or print a blank page for your own exercises.' +
      (partners().length > 1 ? ' Duo mode is on, so each day prints one page for each of you, with your own numbers from last time.' : '') + '</p>';
    if (keys.length > 1) {
      html += '<div class="sic-fh3">Routine</div><div class="sic-wchips col">' + keys.map(function (k) { return chip(k === ui.rid, 'r', RD, a.routines[k].name || 'Routine', Object.keys(a.routines[k].days || {}).length + ' days', 'data-sp="rt" data-v="' + h(k) + '"'); }).join('') + '</div>';
    }
    html += '<div class="sic-fh3" style="margin-top:12px">Days</div><div class="sic-wchips">' +
      days.map(function (d) { return chip(!!ui.days[d], 'd', SQ, dayLabel(d), plural((r.days[d] || []).length, 'exercise'), 'data-sp="day" data-v="' + h(d) + '"'); }).join('') +
      (days.length > 1 ? chip(all, 'a', SQ, 'All days', '', 'data-sp="all"') : '') +
      chip(!!ui.days[BLANK], 'b', SQ, 'Blank page', 'your own exercises', 'data-sp="day" data-v="' + h(BLANK) + '"') + '</div>';
    n = pages();
    html += '<div class="sic-pbtns" style="margin-top:12px"><button type="button" class="sic-fbtn pri" data-sp="go"' + (n ? '' : ' disabled') + '><i class="fa-solid fa-print"></i> ' + (n ? 'Preview ' + plural(n, 'page') : 'Pick a day') + '</button></div>';
    b.innerHTML = html;
  }
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('[data-sp]') : null, a = A(), k, r, days;
    if (!t || !ui || !a) return;
    k = t.getAttribute('data-sp');
    r = a.routines[ui.rid]; days = r ? Object.keys(r.days || {}) : [];
    if (k === 'rt') {
      ui.rid = t.getAttribute('data-v'); ui.days = {};
      r = a.routines[ui.rid]; days = Object.keys((r && r.days) || {});
      if (ui.rid === a.activeRoutineId && days.indexOf(a.activeDay) >= 0) ui.days[a.activeDay] = true; else if (days.length) ui.days[days[0]] = true;
      draw();
    } else if (k === 'day') {
      k = t.getAttribute('data-v'); ui.days[k] = !ui.days[k]; draw();
    } else if (k === 'all') {
      k = !days.every(function (d) { return ui.days[d]; });
      days.forEach(function (d) { ui.days[d] = k; }); draw();
    } else if (k === 'go') {
      days = (r ? Object.keys(r.days || {}) : []).filter(function (d) { return ui.days[d]; }).concat(ui.days[BLANK] ? [BLANK] : []);
      if (days.length) showBlank(ui.rid, days);
    }
  }
  function openPicker() {
    var a = A(), keys, m;
    if (!a) return false;
    keys = Object.keys(a.routines || {});
    if (!keys.length) { SIC.toast('Make a routine first, then print its log sheets'); return false; }
    ui = { rid: a.routines[a.activeRoutineId] ? a.activeRoutineId : keys[0], days: {} };
    (function () { var r = a.routines[ui.rid], ds = Object.keys((r && r.days) || {}); if (ds.indexOf(a.activeDay) >= 0) ui.days[a.activeDay] = true; else if (ds.length) ui.days[ds[0]] = true; })();
    m = SIC.modal(ID, 'Print log sheets', '', { z: 136, icon: 'fa-print' });
    if (!m.getAttribute('data-wired')) { m.setAttribute('data-wired', '1'); m.addEventListener('click', onClick); }
    draw(); SIC.openModal(ID);
    return true;
  }

  // ------------------------------------------------------------------ entry points: Routines tab, Settings > Routines (History's button is in the history card)
  function addButton() {
    var anchor = $('sicLibBtn') || $('sicProgBtn') || $('sicWizBtn'), b;
    if (!anchor || $('sicSheetBtn')) return;
    b = document.createElement('button'); b.id = 'sicSheetBtn'; b.type = 'button';
    b.className = 'w-full themed-card border rounded-xl p-3 flex items-center gap-3 text-left';
    b.innerHTML = '<span class="w-9 h-9 rounded-lg themed-accent-bg flex items-center justify-center shrink-0"><i class="fa-solid fa-print"></i></span>' +
      '<span class="flex-1 min-w-0"><span class="block text-sm font-black themed-accent-text">Print log sheets</span>' +
      '<span class="block text-[11px] muted leading-snug">A page for any day of a routine with a box for every set, to write in at the gym. Or a blank page for your own exercises.</span></span>' +
      '<i class="fa-solid fa-chevron-right muted text-xs"></i>';
    b.addEventListener('click', function () { try { openPicker(); } catch (e) { SIC.err(e, 'log sheets'); } });
    anchor.parentNode.insertBefore(b, anchor.nextSibling);
  }
  var _rt = window.renderRoutinesTab;
  if (typeof _rt === 'function') window.renderRoutinesTab = function () { var r = _rt.apply(this, arguments); try { addButton(); } catch (e) { /* the tab still works without the shortcut */ } return r; };
  SIC.settings.group({ id: 'routines', title: 'Routines', icon: 'fa-calendar-days', rows: [
    { id: 'sheetopen', type: 'button', label: 'Print log sheets', help: 'A page for any day of a routine with a box for the weight and one for the reps for every set, to write in at the gym, or a blank page for your own exercises. A workout you logged can be printed from History.', btn: 'Print…' }
  ] });
  SIC.settings.action('sheetopen', function () { try { SIC.closeModal('settingsModal'); } catch (e) { /* not a modal here */ } var sm = $('settingsModal'); if (sm) sm.classList.add('hidden'); openPicker(); });

  SIC.sheets = { open: openPicker, blank: showBlank, record: record, daySheets: daySheets, recordSheets: recordSheets, BLANK: BLANK, state: function () { return ui ? { rid: ui.rid, days: Object.keys(ui.days).filter(function (d) { return ui.days[d]; }), pages: pages() } : null; } };
  SIC.ready(function () { addButton(); });
})();
