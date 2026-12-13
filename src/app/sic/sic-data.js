/* ============================================================================================
   SIC data (v0.2): remove / append exercises, history sort + muscle filter + full editor,
   XML / JSON export + import (hand-editable), CSV imports (Strong, Hevy, FitNotes, Fitbod, generic).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;
  var MUSCLES = ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'QUADS', 'CORE', 'CALVES', 'CARDIO', 'OTHER'];
  var TYPES = ['Normal', 'Warmup', 'Drop', 'Failure', 'Super'];
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateStr(ts) { var d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function timeStr(ts) { var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function tsFrom(ds, tm) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ds || '').trim());
    if (!m) return null;
    var t = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(tm || '').trim()) || [0, 12, 0, 0];
    var d = new Date(+m[1], +m[2] - 1, +m[3], +t[1], +t[2], +(t[3] || 0), 0);
    return isNaN(d.getTime()) ? null : d.getTime();
  }
  function hash(str) { var x = 5381; for (var i = 0; i < str.length; i++) x = ((x << 5) + x + str.charCodeAt(i)) | 0; return (x >>> 0).toString(36); }
  function recTs(r) { var t = typeof historyTs === 'function' ? historyTs(r) : r.ts; return t == null ? 0 : t; }

  SIC.cfg.def('newExSets', 3); SIC.cfg.def('hist_sort', 'new'); SIC.cfg.def('hist_muscle', 'ALL'); SIC.cfg.def('hist_q', '');

  // =============================================================== A. exercises: remove / append
  function reindexSession(rid, day, idx, delta) {
    var pre = rid + '_' + day + '_', cs = appState.currentSession || {}, out = {};
    Object.keys(cs).forEach(function (k) {
      if (k.indexOf(pre) === 0 && /^\d+$/.test(k.slice(pre.length))) {
        var n = parseInt(k.slice(pre.length), 10);
        if (delta < 0) { if (n === idx) return; if (n > idx) n -= 1; } else if (n >= idx) n += 1;
        out[pre + n] = cs[k];
      } else out[k] = cs[k];
    });
    appState.currentSession = out;
  }
  function removeAt(rid, day, idx) {
    var list = appState.routines[rid].days[day], ex = list.splice(idx, 1)[0];
    var sess = (appState.currentSession || {})[rid + '_' + day + '_' + idx];
    reindexSession(rid, day, idx, -1);
    return { ex: ex, sess: sess };
  }
  function insertAt(rid, day, idx, pack) {
    reindexSession(rid, day, idx, +1);
    appState.routines[rid].days[day].splice(idx, 0, pack.ex);
    if (pack.sess) appState.currentSession[rid + '_' + day + '_' + idx] = pack.sess;
  }
  function refreshLog() { renderActiveDaySelector(); renderExercises(); }

  window.removeExerciseFromRoutine = function (exIndex) {
    var rid = appState.activeRoutineId, day = appState.activeDay, r = appState.routines[rid];
    var ex = r && r.days[day] && r.days[day][exIndex];
    if (!ex) return;
    var sess = appState.currentSession[rid + '_' + day + '_' + exIndex];
    var doneN = sess && sess.sets ? sess.sets.filter(function (s) { return s.done || s.p2Done; }).length : 0;
    SIC.choose({
      title: 'Remove "' + ex.name + '"?',
      message: ex.temp ? 'This exercise was added for today only.' : 'It will be removed from <b>' + h(cleanDayLabel(day)) + '</b> in the routine "' + h(r.name) + '". Your logged history is kept.' + (doneN ? ' <b>' + doneN + ' set(s) marked done for it today will not be logged.</b>' : ''),
      options: [{ label: 'Remove exercise', kind: 'danger', value: 'rm' }]
    }, function (v) {
      if (v !== 'rm') return;
      var pack = removeAt(rid, day, exIndex);
      SIC.saveNow(); refreshLog();
      SIC.toast('Removed ' + ex.name, 'Undo', function () { insertAt(rid, day, exIndex, pack); SIC.saveNow(); refreshLog(); });
    });
  };

  function addExercise(match, temp) {
    var rid = appState.activeRoutineId, day = appState.activeDay, r = appState.routines[rid];
    if (!r.days[day]) r.days[day] = [];
    var n = Math.max(1, parseInt(SIC.cfg.get('newExSets'), 10) || 3), sets = [];
    for (var i = 0; i < n; i++) sets.push({ type: 'Normal', weight: '', reps: '', p2Weight: '', p2Reps: '' });
    var ex = { name: match.name, target: '4-6 Reps', muscle: match.muscle, sets: sets };
    if (temp) ex.temp = SIC.today();
    r.days[day].push(ex);
    SIC.saveNow(); refreshLog();
  }
  window.appendExerciseToCurrentSession = function () {
    var input = $('appendExInput'), name = (input.value || '').trim();
    if (!name) return;
    var match = exerciseDatabase.filter(function (e) { return e.name.toLowerCase() === name.toLowerCase(); })[0] || { name: name, muscle: 'OTHER' };
    SIC.choose({
      title: 'Add "' + match.name + '"',
      message: 'Keep it in the routine, or use it for today only?',
      options: [
        { label: 'Keep in routine', sub: 'Stays on ' + cleanDayLabel(appState.activeDay) + ' every week', kind: 'primary', value: 'keep' },
        { label: 'Today only', sub: 'Removed automatically when you finish this workout', value: 'today' }
      ]
    }, function (v) {
      if (!v) return;
      input.value = ''; $('appendAutocomplete').classList.add('hidden');
      addExercise(match, v === 'today');
    });
  };

  function purgeTemps(onlyStale) {
    var today = SIC.today(), n = 0;
    Object.keys(appState.routines).forEach(function (rid) {
      var r = appState.routines[rid];
      Object.keys(r.days).forEach(function (day) {
        var list = r.days[day];
        for (var i = list.length - 1; i >= 0; i--) if (list[i].temp && (!onlyStale || list[i].temp !== today)) { removeAt(rid, day, i); n++; }
      });
    });
    if (n) { SIC.saveNow(); refreshLog(); }
    return n;
  }
  SIC.on('workout:finished', function () { purgeTemps(false); });
  SIC.ready(function () { purgeTemps(true); });

  // =============================================================== B. personal-record helpers
  function topSet(e) {
    var best = null;
    (e.sets || []).forEach(function (s) {
      if (s.type === 'Warmup') return;
      var w = parseFloat(s.weight) || 0, r = parseInt(s.reps, 10) || 0;
      if (w <= 0) return;
      if (!best || w > best.weight || (w === best.weight && r > best.reps)) best = { weight: w, reps: r };
    });
    return best;
  }
  function historyBest(partner, name) {
    var best = null;
    appState.history.forEach(function (rec) {
      (rec.exercises || []).forEach(function (e) {
        if (e.exercise !== name || (e.partner || 'batman') !== partner) return;
        var t = topSet(e);
        if (t && (!best || t.weight > best.weight || (t.weight === best.weight && t.reps > best.reps))) best = { weight: t.weight, reps: t.reps, ts: recTs(rec), muscle: e.muscle };
      });
    });
    return best;
  }
  function prMap(p) { appState.personalRecords = appState.personalRecords || {}; return (appState.personalRecords[p] = appState.personalRecords[p] || {}); }
  SIC.recomputePRs = function () {
    appState.personalRecords = { batman: {}, robin: {} };
    var seen = {};
    appState.history.forEach(function (rec) { (rec.exercises || []).forEach(function (e) { seen[(e.partner || 'batman') + '|' + e.exercise] = 1; }); });
    Object.keys(seen).forEach(function (k) { var p = k.split('|'), b = historyBest(p[0], p.slice(1).join('|')); if (b) prMap(p[0])[p.slice(1).join('|')] = b; });
    SIC.saveNow();
  };
  function fixPRs(oldRec, newRec) {
    var pairs = {};
    [oldRec, newRec].forEach(function (rec) { (rec && rec.exercises || []).forEach(function (e) { pairs[(e.partner || 'batman') + '|' + e.exercise] = 1; }); });
    Object.keys(pairs).forEach(function (k) {
      var p = k.split('|'), partner = p[0], name = p.slice(1).join('|');
      var cur = prMap(partner)[name], best = historyBest(partner, name);
      var oldTop = null;
      (oldRec && oldRec.exercises || []).forEach(function (e) { if (e.exercise === name && (e.partner || 'batman') === partner) { var t = topSet(e); if (t && (!oldTop || t.weight > oldTop.weight)) oldTop = t; } });
      var wasPR = !!(cur && oldTop && cur.weight === oldTop.weight);
      if (!best) { if (wasPR) delete prMap(partner)[name]; return; }
      if (!cur || best.weight > cur.weight || wasPR) prMap(partner)[name] = { weight: best.weight, reps: best.reps, ts: best.ts, muscle: best.muscle };
    });
  }
  function raisePRs(recs) {
    recs.forEach(function (rec) {
      (rec.exercises || []).forEach(function (e) {
        var t = topSet(e); if (!t) return;
        var p = e.partner || 'batman', cur = prMap(p)[e.exercise];
        if (!cur || t.weight > cur.weight || (t.weight === cur.weight && t.reps > (cur.reps || 0))) prMap(p)[e.exercise] = { weight: t.weight, reps: t.reps, ts: recTs(rec), muscle: e.muscle };
      });
    });
  }

  // =============================================================== C. history: sort / filter / search
  var SORTS = [['new', 'Newest first'], ['old', 'Oldest first'], ['vol', 'Most volume'], ['sets', 'Most sets'], ['prs', 'Most PRs'], ['day', 'Day name A-Z'], ['routine', 'Routine A-Z']];
  function histView() {
    var mus = SIC.cfg.get('hist_muscle'), q = String(SIC.cfg.get('hist_q') || '').toLowerCase().trim(), out = [];
    appState.history.forEach(function (rec) {
      var all = rec.exercises || [], exs = all;
      if (mus !== 'ALL') exs = exs.filter(function (e) { return (e.muscle || 'OTHER') === mus; });
      if (q) {
        var hay = ((rec.dayName || '') + ' ' + (rec.routineName || '')).toLowerCase();
        if (hay.indexOf(q) < 0) exs = exs.filter(function (e) { return String(e.exercise || '').toLowerCase().indexOf(q) >= 0; });
      }
      if (!exs.length) return;
      var view = exs.length === all.length ? rec : Object.assign({}, rec, { exercises: exs });
      out.push({ rec: view, st: statsForEntries(exs), ts: recTs(rec) });
    });
    var s = SIC.cfg.get('hist_sort');
    out.sort(function (a, b) {
      if (s === 'old') return a.ts - b.ts;
      if (s === 'vol') return b.st.volume - a.st.volume || b.ts - a.ts;
      if (s === 'sets') return b.st.sets - a.st.sets || b.ts - a.ts;
      if (s === 'prs') return b.st.prs - a.st.prs || b.ts - a.ts;
      if (s === 'day') return String(a.rec.dayName).localeCompare(String(b.rec.dayName)) || b.ts - a.ts;
      if (s === 'routine') return String(a.rec.routineName).localeCompare(String(b.rec.routineName)) || b.ts - a.ts;
      return b.ts - a.ts;
    });
    return out;
  }
  function muscleCounts() {
    var c = {};
    appState.history.forEach(function (rec) { var seen = {}; (rec.exercises || []).forEach(function (e) { seen[e.muscle || 'OTHER'] = 1; }); Object.keys(seen).forEach(function (m) { c[m] = (c[m] || 0) + 1; }); });
    return c;
  }
  function paintHistCards() {
    var box = $('sicHcards'); if (!box) return;
    var v = histView(), total = appState.history.length;
    $('sicHcount').textContent = (v.length === total ? total + ' workouts' : v.length + ' of ' + total + ' workouts') + (SIC.cfg.get('hist_muscle') !== 'ALL' ? ' · ' + SIC.cfg.get('hist_muscle') + ' only' : '');
    box.innerHTML = v.length ? v.map(function (x) { return historyCardHtml(x.rec); }).join('') : '<div class="themed-card border rounded-2xl p-6 text-center text-xs muted">No workouts match this filter.</div>';
  }
  function histToolbar() {
    var mc = muscleCounts(), muscles = MUSCLES.filter(function (m) { return mc[m]; }), cur = SIC.cfg.get('hist_muscle');
    return '<div class="space-y-2 mb-3" id="sicHtools">' +
      '<div class="flex gap-2"><input type="search" id="sicHq" value="' + h(SIC.cfg.get('hist_q')) + '" placeholder="Search exercise, day, routine…" autocomplete="off" class="flex-1 min-w-0 themed-input border rounded-lg px-2.5 py-2 text-xs font-bold outline-none">' +
      '<select id="sicHsort" class="themed-input border rounded-lg px-2 py-2 text-xs font-bold outline-none">' + SORTS.map(function (o) { return '<option value="' + o[0] + '"' + (SIC.cfg.get('hist_sort') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="flex gap-1.5 overflow-x-auto pb-1 sic-chips" id="sicHmus">' + ['ALL'].concat(muscles).map(function (m) { return '<button type="button" data-m="' + m + '" class="sic-chip' + (m === cur ? ' on' : '') + '">' + (m === 'ALL' ? 'All' : m.charAt(0) + m.slice(1).toLowerCase()) + (m === 'ALL' ? '' : ' <b>' + mc[m] + '</b>') + '</button>'; }).join('') + '</div>' +
      '<div class="flex items-center justify-between"><span id="sicHcount" class="text-[10px] muted"></span><button type="button" id="sicHexport" class="text-[11px] font-black themed-accent-text"><i class="fa-solid fa-file-export"></i> Export / edit XML</button></div></div><div id="sicHcards" class="space-y-3"></div>';
  }
  var origRenderHistory = window.renderHistoryTab;
  window.renderHistoryTab = function () {
    if (appState.historyView === 'records') return origRenderHistory.apply(this, arguments);
    var container = $('historyLogsContainer'), statsEl = $('historyStats');
    $('hv-sessions').classList.add('active'); $('hv-records').classList.remove('active');
    statsEl.classList.remove('hidden'); renderHistoryStats(statsEl);
    if (!appState.history.length) { return origRenderHistory.apply(this, arguments); }
    var keepQ = $('sicHq') && document.activeElement === $('sicHq');
    container.innerHTML = histToolbar();
    $('sicHq').addEventListener('input', function () { SIC.cfg.set('hist_q', this.value); paintHistCards(); });
    $('sicHsort').addEventListener('change', function () { SIC.cfg.set('hist_sort', this.value); paintHistCards(); });
    $('sicHmus').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-m]'); if (!b) return;
      SIC.cfg.set('hist_muscle', b.getAttribute('data-m'));
      this.querySelectorAll('[data-m]').forEach(function (x) { x.classList.toggle('on', x === b); });
      paintHistCards();
    });
    $('sicHexport').addEventListener('click', function () { SIC.data.open('x', { history: true }); });
    paintHistCards();
  };
  window.toggleHistoryExpand = (function (orig) { return function (id) { orig(id); }; })(window.toggleHistoryExpand);

  // =============================================================== D. full workout editor
  var draft = null, draftId = null;
  function field(label, ctl) { return '<label class="block"><span class="block text-[10px] font-bold muted mb-0.5">' + label + '</span>' + ctl + '</label>'; }
  function entryHtml(e, i) {
    var cardio = e.muscle === 'CARDIO', cols = cardio ? 'grid-cols-[1.6rem_1fr_1fr_1.8rem]' : 'grid-cols-[1.6rem_1fr_1fr_1fr_1.8rem]';        // (cardio has no warm-up / drop / super sets: miles and minutes only)
    var s = '<div class="themed-input border rounded-xl p-2.5 mt-3 space-y-2">' +
      '<div class="flex gap-1.5 items-center"><input type="text" list="sicExNames" data-k="e.' + i + '.exercise" value="' + h(e.exercise) + '" placeholder="Exercise" class="sic-in flex-1 min-w-0 font-black">' +
      (SIC.info ? SIC.info.btn(e.exercise) : '') +
      '<button type="button" data-act="delEx:' + i + '" class="icon-btn text-red-400" aria-label="Remove exercise entry"><i class="fa-solid fa-trash-can"></i></button></div>' +
      '<div class="grid grid-cols-2 gap-1.5"><select data-k="e.' + i + '.muscle" class="sic-in">' + MUSCLES.map(function (m) { return '<option' + (m === (e.muscle || 'OTHER') ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select>' +
      '<select data-k="e.' + i + '.partner" class="sic-in">' + ['batman', 'robin'].map(function (p) { return '<option value="' + p + '"' + (p === (e.partner || 'batman') ? ' selected' : '') + '>' + h(partnerName(p)) + '</option>'; }).join('') + '</select></div>' +
      '<label class="flex items-center gap-2 text-[11px] font-bold"><input type="checkbox" data-k="e.' + i + '.prflag"' + (e.pr ? ' checked' : '') + '> Show PR badge</label>';
    if (e.pr) s += '<div class="grid grid-cols-3 gap-1.5">' + field('PR weight', '<input type="number" step="any" data-k="e.' + i + '.prw" value="' + h(e.pr.weight) + '" class="sic-in">') + field('PR reps', '<input type="number" data-k="e.' + i + '.prr" value="' + h(e.pr.reps) + '" class="sic-in">') + field('Previous', '<input type="number" step="any" data-k="e.' + i + '.prp" value="' + h(e.pr.prev) + '" class="sic-in">') + '</div>';
    s += '<div class="space-y-1.5"><div class="grid ' + cols + ' gap-1 text-[9px] font-bold muted uppercase px-0.5"><span>#</span>' + (cardio ? '' : '<span>Type</span>') + '<span>' + (cardio ? 'Miles' : 'Lbs') + '</span><span>' + (cardio ? 'Min' : 'Reps') + '</span><span></span></div>';
    (e.sets || []).forEach(function (st, j) {
      s += '<div class="grid ' + cols + ' gap-1 items-center"><span class="text-[11px] font-bold opacity-60 text-center">' + (j + 1) + '</span>' +
        (cardio ? '' : '<select data-k="s.' + i + '.' + j + '.type" class="sic-in">' + TYPES.map(function (t) { return '<option' + (t === (st.type || 'Normal') ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>') +
        '<input type="number" step="any" inputmode="decimal" data-k="s.' + i + '.' + j + '.weight" value="' + h(st.weight) + '" class="sic-in text-center">' +
        '<input type="number" inputmode="numeric" data-k="s.' + i + '.' + j + '.reps" value="' + h(st.reps) + '" class="sic-in text-center">' +
        '<button type="button" data-act="delSet:' + i + ':' + j + '" class="icon-btn text-red-400" aria-label="Remove set"><i class="fa-solid fa-xmark"></i></button></div>';
    });
    return s + '<button type="button" data-act="addSet:' + i + '" class="text-[11px] font-black themed-accent-text mt-1"><i class="fa-solid fa-circle-plus"></i> Add set</button></div></div>';
  }
  function editorHtml() {
    var d = draft, ts = d._ts != null ? d._ts : (recTs(d) || Date.now());
    var dl = '<datalist id="sicExNames">' + exerciseDatabase.map(function (x) { return '<option value="' + h(x.name) + '">'; }).join('') + '</datalist>';
    var out = dl + '<div class="grid grid-cols-2 gap-2">' +
      field('Date', '<input type="date" data-k="h.date" value="' + dateStr(ts) + '" class="sic-in">') +
      field('Time', '<input type="time" step="1" data-k="h.time" value="' + timeStr(ts) + '" class="sic-in">') +
      field('Routine', '<input type="text" data-k="h.routineName" value="' + h(d.routineName) + '" class="sic-in">') +
      field('Day', '<input type="text" data-k="h.dayName" value="' + h(d.dayName) + '" class="sic-in">') + '</div>' +
      '<label class="flex items-center gap-2 text-xs font-bold mt-2"><input type="checkbox" data-k="h.duo"' + (d.duo ? ' checked' : '') + '> Duo workout (two lifters)</label>';
    d.exercises.forEach(function (e, i) { out += entryHtml(e, i); });
    out += '<button type="button" data-act="addEx" class="w-full mt-3 py-2 themed-input border rounded-lg text-xs font-black themed-accent-text"><i class="fa-solid fa-plus"></i> Add exercise entry</button>' +
      '<div id="sicEditErr" class="text-[11px] text-red-400 mt-2 hidden"></div>' +
      '<div class="flex gap-2 mt-3"><button type="button" data-act="xml" class="px-3 py-2.5 themed-input border rounded-xl text-[11px] font-black"><i class="fa-solid fa-code"></i> XML</button>' +
      '<button type="button" data-act="del" class="px-3 py-2.5 bg-red-500/10 text-red-400 border border-red-500/30 rounded-xl text-[11px] font-black"><i class="fa-solid fa-trash-can"></i></button>' +
      '<button type="button" data-act="cancel" class="flex-1 py-2.5 themed-input border rounded-xl text-xs font-bold">Cancel</button>' +
      '<button type="button" data-act="save" class="flex-1 py-2.5 themed-accent-bg rounded-xl text-xs font-black">Save</button></div>';
    return out;
  }
  function paintEditor() { var b = SIC.body('sicWorkoutEdit'); b.innerHTML = editorHtml(); }
  function setPath(k, el) {
    var p = k.split('.'), v = el.type === 'checkbox' ? el.checked : el.value;
    if (p[0] === 'h') {
      if (p[1] === 'date') draft._date = v; else if (p[1] === 'time') draft._time = v; else draft[p[1]] = v;
    } else if (p[0] === 'e') {
      var e = draft.exercises[+p[1]];
      if (p[2] === 'prflag') { if (v && !e.pr) { var t = topSet(e) || { weight: 0, reps: 0 }; e.pr = { weight: t.weight, reps: t.reps, prev: 0 }; } if (!v) delete e.pr; paintEditor(); }
      else if (p[2] === 'prw') e.pr.weight = v; else if (p[2] === 'prr') e.pr.reps = v; else if (p[2] === 'prp') e.pr.prev = v;
      else if (p[2] === 'muscle') { var was = e.muscle === 'CARDIO'; e.muscle = v; if (was !== (v === 'CARDIO')) paintEditor(); }
      else { e[p[2]] = v; if (p[2] === 'exercise' && el.parentNode) { var ib = el.parentNode.querySelector('.sic-info'); if (ib) ib.setAttribute('data-info', v); } }          // (the (i) follows the name being typed)
    } else if (p[0] === 's') draft.exercises[+p[1]].sets[+p[2]][p[3]] = v;
  }
  function editorErr(msgs) { var el = $('sicEditErr'); el.innerHTML = msgs.map(h).join('<br>'); el.classList.toggle('hidden', !msgs.length); if (msgs.length) el.scrollIntoView({ block: 'nearest' }); }
  function saveDraft() {
    var d = draft, errs = [], ts = tsFrom(d._date != null ? d._date : dateStr(d._ts), d._time != null ? d._time : timeStr(d._ts));
    if (ts == null) errs.push('The date is not valid.');
    var exs = [];
    d.exercises.forEach(function (e, i) {
      var name = String(e.exercise || '').trim();
      if (!name) { errs.push('Exercise entry ' + (i + 1) + ' needs a name.'); return; }
      var sets = [];
      (e.sets || []).forEach(function (s, j) {
        var w = String(s.weight == null ? '' : s.weight).trim(), r = String(s.reps == null ? '' : s.reps).trim();
        if (w === '' && r === '') return;
        var cd = e.muscle === 'CARDIO';
        if (w !== '' && !(isFinite(+w) && +w >= 0)) errs.push(name + ' set ' + (j + 1) + ': ' + (cd ? 'miles' : 'weight') + ' must be a number.');
        if (!/^\d+$/.test(r) || +r < 1) errs.push(name + ' set ' + (j + 1) + ': ' + (cd ? 'minutes' : 'reps') + ' must be a whole number above 0.');
        sets.push({ type: s.type || 'Normal', weight: w === '' ? '0' : w, reps: r });
      });
      if (!sets.length) { errs.push(name + ' has no sets - delete the entry or add a set.'); return; }
      var ne = { exercise: name, muscle: e.muscle || 'OTHER', partner: e.partner || 'batman', sets: sets };
      if (e.pr) ne.pr = { weight: parseFloat(e.pr.weight) || 0, reps: parseInt(e.pr.reps, 10) || 0, prev: parseFloat(e.pr.prev) || 0 };
      exs.push(ne);
    });
    if (!exs.length && !errs.length) errs.push('A workout needs at least one exercise - use Delete to remove it.');
    if (errs.length) { editorErr(errs); return; }
    var idx = appState.history.findIndex(function (r) { return r.id === draftId; });
    if (idx < 0) { SIC.closeModal('sicWorkoutEdit'); return; }
    var old = appState.history[idx], rec = Object.assign({}, old, { ts: ts, date: new Date(ts).toLocaleDateString(), routineName: String(d.routineName || '').trim() || 'Workout', dayName: String(d.dayName || '').trim() || 'Workout', duo: !!d.duo, exercises: exs });
    appState.history[idx] = rec;
    appState.history.sort(function (a, b) { return recTs(b) - recTs(a); });
    fixPRs(old, rec);
    SIC.saveNow(); SIC.closeModal('sicWorkoutEdit'); renderHistoryTab(); SIC.toast('Workout saved');
  }
  SIC.editWorkout = function (id) {
    var rec = appState.history.filter(function (r) { return r.id === id; })[0];
    if (!rec) return;
    draft = SIC.clone(rec); draftId = id; draft._ts = recTs(rec) || Date.now(); draft._date = dateStr(draft._ts); draft._time = timeStr(draft._ts);
    draft.exercises = draft.exercises || [];
    SIC.modal('sicWorkoutEdit', 'Edit workout', '', { icon: 'fa-pen-to-square', z: 100 });
    var m = $('sicWorkoutEdit');
    if (!m._wired) {
      m._wired = true;
      var body = SIC.body('sicWorkoutEdit');
      body.addEventListener('input', function (ev) { var k = ev.target.getAttribute && ev.target.getAttribute('data-k'); if (k && ev.target.type !== 'checkbox' && ev.target.tagName !== 'SELECT') setPath(k, ev.target); });
      body.addEventListener('change', function (ev) { var k = ev.target.getAttribute && ev.target.getAttribute('data-k'); if (k) setPath(k, ev.target); });
      body.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-act]'); if (!b) return;
        var a = b.getAttribute('data-act').split(':');
        if (a[0] === 'addSet') { var e = draft.exercises[+a[1]], last = e.sets[e.sets.length - 1] || {}; e.sets.push({ type: 'Normal', weight: last.weight || '', reps: last.reps || '' }); paintEditor(); }
        else if (a[0] === 'delSet') { draft.exercises[+a[1]].sets.splice(+a[2], 1); paintEditor(); }
        else if (a[0] === 'delEx') { draft.exercises.splice(+a[1], 1); paintEditor(); }
        else if (a[0] === 'addEx') { draft.exercises.push({ exercise: '', muscle: 'OTHER', partner: 'batman', sets: [{ type: 'Normal', weight: '', reps: '' }] }); paintEditor(); }
        else if (a[0] === 'cancel') SIC.closeModal('sicWorkoutEdit');
        else if (a[0] === 'save') saveDraft();
        else if (a[0] === 'del') { SIC.closeModal('sicWorkoutEdit'); deleteHistoryRecord(draftId); }
        else if (a[0] === 'xml') { SIC.closeModal('sicWorkoutEdit'); SIC.data.open('x', { workout: draftId }); }
      });
    }
    paintEditor(); SIC.openModal('sicWorkoutEdit');
  };

  // =============================================================== E. XML
  function esc(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function A(o) { return Object.keys(o).filter(function (k) { return o[k] !== undefined && o[k] !== null && (o[k] !== '' || k.indexOf('p2') === 0); }).map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; }).join(''); }
  function setXml(s, ind, p2) { return ind + '<set' + A({ type: s.type || 'Normal', weight: s.weight, reps: s.reps, p2weight: p2 ? s.p2Weight : undefined, p2reps: p2 ? s.p2Reps : undefined }) + '/>\n'; }
  function routineXml(id, r, ind) {
    var out = ind + '<routine' + A({ id: id, name: r.name }) + '>\n';
    Object.keys(r.days).forEach(function (day) {
      out += ind + '  <day' + A({ name: day }) + '>\n';
      r.days[day].forEach(function (ex) {
        if (ex.temp) return;
        out += ind + '    <exercise' + A({ name: ex.name, muscle: ex.muscle, target: ex.target }) + '>\n';
        (ex.sets || []).forEach(function (s) { out += setXml(s, ind + '      ', true); });
        var pd = ex.prevDataByPartner || {};
        Object.keys(pd).forEach(function (pk) {
          if (!pd[pk] || !pd[pk].sets) return;
          out += ind + '      <prev' + A({ partner: pk }) + '>\n';
          pd[pk].sets.forEach(function (s) { out += setXml(s, ind + '        ', false); });
          out += ind + '      </prev>\n';
        });
        out += ind + '    </exercise>\n';
      });
      out += ind + '  </day>\n';
    });
    return out + ind + '</routine>\n';
  }
  function workoutXml(rec, ind) {
    var ts = recTs(rec) || null;
    var out = ind + '<workout' + A({ id: rec.id, date: ts ? dateStr(ts) : rec.date, time: ts ? timeStr(ts) : '', routine: rec.routineName, day: rec.dayName, duo: rec.duo ? 'true' : 'false' }) + '>\n';
    (rec.exercises || []).forEach(function (e) {
      out += ind + '  <entry' + A({ exercise: e.exercise, muscle: e.muscle, partner: e.partner || 'batman' }) + '>\n';
      (e.sets || []).forEach(function (s) { out += setXml(s, ind + '    ', false); });
      if (e.pr) out += ind + '    <pr' + A({ weight: e.pr.weight, reps: e.pr.reps, prev: e.pr.prev }) + '/>\n';
      out += ind + '  </entry>\n';
    });
    return out + ind + '</workout>\n';
  }
  // opts: {routines:true|[ids], history:true|[ids], records:bool, profile:bool}
  function toXml(o) {
    var out = '<?xml version="1.0" encoding="UTF-8"?>\n<sic version="1" exported="' + new Date().toISOString() + '">\n';
    if (o.profile) out += '  <profile' + A({ duo: appState.duoMode ? 'true' : 'false', batman: partnerName('batman'), robin: partnerName('robin') }) + '/>\n';
    if (o.routines) {
      var ids = Array.isArray(o.routines) ? o.routines : Object.keys(appState.routines);
      out += '  <routines' + A({ active: appState.activeRoutineId }) + '>\n';
      ids.forEach(function (id) { if (appState.routines[id]) out += routineXml(id, appState.routines[id], '    '); });
      out += '  </routines>\n';
    }
    if (o.history) {
      var list = Array.isArray(o.history) ? appState.history.filter(function (r) { return o.history.indexOf(r.id) >= 0; }) : appState.history;
      out += '  <history>\n';
      list.forEach(function (r) { out += workoutXml(r, '    '); });
      out += '  </history>\n';
    }
    if (o.records) {
      out += '  <records>\n';
      ['batman', 'robin'].forEach(function (p) { var m = (appState.personalRecords || {})[p] || {}; Object.keys(m).forEach(function (n) { out += '    <record' + A({ partner: p, exercise: n, weight: m[n].weight, reps: m[n].reps, ts: m[n].ts, muscle: m[n].muscle }) + '/>\n'; }); });
      out += '  </records>\n';
    }
    return out + '</sic>\n';
  }
  function kids(el, name) { return Array.prototype.filter.call(el.children, function (c) { return c.nodeName === name; }); }
  function at(el, n) { var v = el.getAttribute(n); return v == null ? '' : v; }
  function newRes() { return { routines: {}, order: [], active: null, history: [], records: null, profile: null, warnings: [], errors: [], kind: 'SIC XML' }; }
  function cleanNum(v, ctx, res, int) {
    v = String(v == null ? '' : v).trim();
    if (v === '') return '';
    if (!isFinite(+v) || +v < 0 || (int && !/^\d+$/.test(v))) { res.warnings.push(ctx + ': "' + v + '" is not a valid ' + (int ? 'whole number' : 'number') + ' - left blank.'); return ''; }
    return v;
  }
  function parseSet(s, ctx, res, p2) {
    var t = at(s, 'type') || 'Normal';
    if (TYPES.indexOf(t) < 0) { res.warnings.push(ctx + ': unknown set type "' + t + '" - using Normal.'); t = 'Normal'; }
    var o = { type: t, weight: cleanNum(at(s, 'weight'), ctx, res), reps: cleanNum(at(s, 'reps'), ctx, res, true) };
    if (p2) { o.p2Weight = cleanNum(at(s, 'p2weight'), ctx, res); o.p2Reps = cleanNum(at(s, 'p2reps'), ctx, res, true); if (o.p2Weight === '' && s.getAttribute('p2weight') == null) delete o.p2Weight; if (o.p2Reps === '' && s.getAttribute('p2reps') == null) delete o.p2Reps; }
    return o;
  }
  function parseHistSet(s, ctx, res) {
    var t = at(s, 'type') || 'Normal';
    if (TYPES.indexOf(t) < 0) { res.warnings.push(ctx + ': unknown set type "' + t + '" - using Normal.'); t = 'Normal'; }
    var wr = at(s, 'weight').trim(), rp = at(s, 'reps').trim();
    if (wr === '') wr = '0';
    if (!isFinite(+wr) || +wr < 0) { res.warnings.push(ctx + ': weight "' + wr + '" is not a number - set skipped.'); return null; }
    if (!/^\d+$/.test(rp) || +rp < 1) { res.warnings.push(ctx + ': reps "' + rp + '" must be a whole number above 0 - set skipped.'); return null; }
    return { type: t, weight: wr, reps: rp };
  }
  function normMuscle(m, ctx, res) { m = String(m || '').trim().toUpperCase(); if (!m) return 'OTHER'; if (MUSCLES.indexOf(m) < 0) { res.warnings.push(ctx + ': unknown muscle "' + m + '" - using OTHER.'); return 'OTHER'; } return m; }
  function parseXml(text) {
    var res = newRes(), doc = new DOMParser().parseFromString(text, 'application/xml'), pe = doc.getElementsByTagName('parsererror')[0];
    if (pe) { res.errors.push('The XML is not well-formed: ' + pe.textContent.replace(/\s+/g, ' ').trim().slice(0, 260)); return res; }
    var root = doc.documentElement;
    if (!root || root.nodeName !== 'sic') { res.errors.push('The top element must be <sic>…</sic>.'); return res; }
    if (parseInt(at(root, 'version') || '1', 10) > 1) res.warnings.push('This file is from a newer SIC version; unknown parts are ignored.');
    kids(root, 'routines').forEach(function (rs) {
      if (at(rs, 'active')) res.active = at(rs, 'active');
      kids(rs, 'routine').forEach(function (r, n) {
        var name = at(r, 'name').trim(), id = at(r, 'id').trim().replace(/\s+/g, '_') || ('custom_' + Date.now() + '_' + n), ctx = 'Routine "' + (name || id) + '"';
        if (!name) { res.warnings.push('A routine has no name - called "Imported routine".'); name = 'Imported routine'; }
        if (res.routines[id]) { res.warnings.push(ctx + ': duplicate id "' + id + '" - skipped.'); return; }
        var days = {};
        kids(r, 'day').forEach(function (d) {
          var dn = at(d, 'name').trim();
          if (!dn) { res.warnings.push(ctx + ': a day has no name - skipped.'); return; }
          if (days[dn]) { res.warnings.push(ctx + ': duplicate day "' + dn + '" - skipped.'); return; }
          days[dn] = [];
          kids(d, 'exercise').forEach(function (x) {
            var en = at(x, 'name').trim(), c2 = ctx + ' / ' + dn + ' / ' + (en || '?');
            if (!en) { res.warnings.push(ctx + ' / ' + dn + ': an exercise has no name - skipped.'); return; }
            var sets = kids(x, 'set').map(function (s) { return parseSet(s, c2, res, true); });
            if (!sets.length) sets = [{ type: 'Normal', weight: '', reps: '' }];
            var ex = { name: en, target: at(x, 'target') || '4-6 Reps', muscle: normMuscle(at(x, 'muscle'), c2, res), sets: sets };
            kids(x, 'prev').forEach(function (pv) {
              var pk = at(pv, 'partner') === 'robin' ? 'robin' : 'batman';
              ex.prevDataByPartner = ex.prevDataByPartner || {};
              ex.prevDataByPartner[pk] = { skipped: false, sets: kids(pv, 'set').map(function (s) { return parseSet(s, c2 + ' prev', res, false); }) };
            });
            days[dn].push(ex);
          });
        });
        res.routines[id] = { id: id, name: name, days: days }; res.order.push(id);
      });
    });
    kids(root, 'history').forEach(function (hs) {
      kids(hs, 'workout').forEach(function (w, n) {
        var ctx = 'Workout ' + (at(w, 'date') || '#' + (n + 1)) + ' ' + (at(w, 'day') || ''), ts = null, dt = at(w, 'date').trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(dt)) ts = tsFrom(dt, at(w, 'time') || '12:00:00');
        else if (at(w, 'ts') && isFinite(+at(w, 'ts'))) ts = +at(w, 'ts');
        else if (dt && typeof parseUserDate === 'function') { var pd = parseUserDate(dt); if (pd) { pd.setHours(12, 0, 0, 0); ts = pd.getTime(); } }
        if (ts == null) { res.warnings.push(ctx + ': no valid date (use date="2026-10-28") - dated today.'); ts = Date.now(); }
        var exs = [];
        kids(w, 'entry').forEach(function (e) {
          var en = at(e, 'exercise').trim(), c2 = ctx + ' / ' + (en || '?');
          if (!en) { res.warnings.push(ctx + ': an entry has no exercise name - skipped.'); return; }
          var sets = kids(e, 'set').map(function (s) { return parseHistSet(s, c2, res); }).filter(function (s) { return !!s; });
          if (!sets.length) { res.warnings.push(c2 + ': no usable sets - skipped.'); return; }
          var ent = { exercise: en, muscle: normMuscle(at(e, 'muscle'), c2, res), partner: at(e, 'partner') === 'robin' ? 'robin' : 'batman', sets: sets };
          var pr = kids(e, 'pr')[0];
          if (pr) ent.pr = { weight: parseFloat(at(pr, 'weight')) || 0, reps: parseInt(at(pr, 'reps'), 10) || 0, prev: parseFloat(at(pr, 'prev')) || 0 };
          exs.push(ent);
        });
        if (!exs.length) { res.warnings.push(ctx + ': no usable exercises - skipped.'); return; }
        var sig = exs.map(function (e) { return e.exercise + e.sets.map(function (s) { return s.weight + 'x' + s.reps; }).join(','); }).join('|');
        res.history.push({ id: at(w, 'id').trim() || ('imp_' + ts.toString(36) + '_' + hash(sig)), ts: ts, date: new Date(ts).toLocaleDateString(), routineName: at(w, 'routine') || 'Imported', dayName: at(w, 'day') || 'Workout', duo: at(w, 'duo') === 'true', exercises: exs });
      });
    });
    kids(root, 'records').forEach(function (rs) {
      res.records = res.records || { batman: {}, robin: {} };
      kids(rs, 'record').forEach(function (r) {
        var n = at(r, 'exercise').trim(), p = at(r, 'partner') === 'robin' ? 'robin' : 'batman', w = parseFloat(at(r, 'weight'));
        if (!n || !isFinite(w)) { res.warnings.push('A personal record without exercise/weight was skipped.'); return; }
        res.records[p][n] = { weight: w, reps: parseInt(at(r, 'reps'), 10) || 0, ts: +at(r, 'ts') || Date.now(), muscle: normMuscle(at(r, 'muscle'), 'Record ' + n, res) };
      });
    });
    kids(root, 'profile').forEach(function (p) { res.profile = { duo: at(p, 'duo') === 'true', batman: at(p, 'batman'), robin: at(p, 'robin') }; });
    if (!res.order.length && !res.history.length && !res.records && !res.profile && !res.errors.length) res.errors.push('The file contains no <routines>, <history>, <records> or <profile> to import.');
    return res;
  }

  // =============================================================== F. backups + JSON
  function storageSnapshot() {
    var o = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^(ss_|sic_)/.test(k) && !/^sic_backup/.test(k)) o[k] = localStorage.getItem(k); } } catch (e) {}
    return o;
  }
  SIC.backup = function (label) {
    try {
      var prev = localStorage.getItem('sic_backup_1');
      if (prev) localStorage.setItem('sic_backup_2', prev);
      localStorage.setItem('sic_backup_1', JSON.stringify({ label: label, ts: Date.now(), data: storageSnapshot() }));
      return true;
    } catch (e) { SIC.err(e, 'backup'); return false; }
  };
  SIC.restoreBackup = function (n) {
    var raw = localStorage.getItem('sic_backup_' + (n || 1));
    if (!raw) return false;
    var b = JSON.parse(raw); Object.keys(b.data).forEach(function (k) { localStorage.setItem(k, b.data[k]); });
    SIC.noSave = true; location.reload(); return true;
  };
  function toJson() { return JSON.stringify({ sic: 'backup', version: 1, exported: new Date().toISOString(), storage: storageSnapshot() }, null, 1); }
  function parseJson(text) {
    var res = newRes(); res.kind = 'SIC JSON backup';
    try {
      var o = JSON.parse(text);
      if (!o || o.sic !== 'backup' || !o.storage) { res.errors.push('This JSON is not a SIC backup.'); return res; }
      res.backup = o; res.summary = Object.keys(o.storage).length + ' stored items (' + (o.exported || '').slice(0, 10) + ')';
    } catch (e) { res.errors.push('Invalid JSON: ' + e.message); }
    return res;
  }

  // =============================================================== G. CSV imports
  function parseCsv(text) {
    text = String(text).replace(/^﻿/, '');
    var first = text.split(/\r?\n/, 1)[0], best = ',', bn = 0;
    [',', ';', '\t'].forEach(function (d) { var n = first.split(d).length; if (n > bn) { bn = n; best = d; } });
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i);
      if (q) { if (c === '"') { if (text.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === best) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text.charAt(i + 1) === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
      else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function looseDate(str) {
    str = String(str || '').trim(); if (!str) return null;
    var m = /^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4}),? (\d{1,2}):(\d{2})/.exec(str);
    if (m && MONTHS[m[2].toLowerCase()] != null) return new Date(+m[3], MONTHS[m[2].toLowerCase()], +m[1], +m[4], +m[5]).getTime();
    m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?\s*(Z|[+-]\d{2}:?\d{2})?$/.exec(str);
    if (m) {
      if (m[7]) { var z = m[7] === 'Z' ? 'Z' : m[7].replace(/^([+-]\d{2})(\d{2})$/, '$1:$2'); var t = Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + pad(+(m[4] || 12)) + ':' + (m[5] || '00') + ':' + (m[6] || '00') + z); if (!isNaN(t)) return t; }
      return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0), +(m[6] || 0)).getTime();
    }
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:,? (\d{1,2}):(\d{2}))?/.exec(str);
    if (m) { var y = +m[3]; if (y < 100) y += 2000; return new Date(y, +m[1] - 1, +m[2], +(m[4] || 12), +(m[5] || 0)).getTime(); }
    var p = Date.parse(str); return isNaN(p) ? null : p;
  }
  function muscleFor(name, cat) {
    var n = String(name || '').toLowerCase(), db = exerciseDatabase.filter(function (e) { return e.name.toLowerCase() === n; })[0];
    if (db) return db.muscle;
    var c = String(cat || '').toLowerCase();
    var cm = { chest: 'CHEST', back: 'BACK', shoulders: 'SHOULDERS', biceps: 'BICEPS', triceps: 'TRICEPS', legs: 'QUADS', abs: 'CORE', core: 'CORE', calves: 'CALVES' };
    if (cm[c]) return cm[c];
    if (/calf|calves/.test(n)) return 'CALVES';
    if (/bicep|curl/.test(n) && !/leg curl|hamstring/.test(n)) return 'BICEPS';
    if (/tricep|pushdown|skull|dip|kickback/.test(n)) return 'TRICEPS';
    if (/squat|leg press|lunge|leg extension|leg curl|hamstring|rdl|romanian|hip thrust|glute|split/.test(n)) return 'QUADS';
    if (/row|pull|lat |chin|deadlift|shrug|back ext|face pull/.test(n)) return 'BACK';
    if (/shoulder|overhead|military|lateral|delt|arnold|upright|rear/.test(n)) return 'SHOULDERS';
    if (/bench|chest|fly|flye|pec|push-?up|crossover/.test(n)) return 'CHEST';
    if (/crunch|plank|ab |abs|sit-?up|leg raise|core|twist/.test(n)) return 'CORE';
    return 'OTHER';
  }
  function csvToWorkouts(text, opt) {
    var res = newRes(), rows = parseCsv(text);
    if (rows.length < 2) { res.errors.push('The CSV has no data rows.'); return res; }
    var hdr = rows[0].map(function (x) { return String(x).toLowerCase().replace(/[^a-z0-9]/g, ''); });
    function col() { for (var a = 0; a < arguments.length; a++) { var i = hdr.indexOf(arguments[a]); if (i >= 0) return i; } return -1; }
    var C = { date: col('date', 'starttime', 'datetime', 'day'), title: col('workoutname', 'title', 'workout', 'routine'), ex: col('exercisename', 'exercisetitle', 'exercise'), setNo: col('setorder', 'setindex'),
      type: col('settype'), warm: col('iswarmup'), wLb: col('weightlbs', 'weightlb', 'weightlbs'), wKg: col('weightkgs', 'weightkg'), w: col('weight'), reps: col('reps', 'repetitions'), cat: col('category', 'musclegroup', 'muscle') };
    var kind = 'Generic CSV', src = 'CSV';
    if (hdr.indexOf('exercisetitle') >= 0 && hdr.indexOf('settype') >= 0) { kind = 'Hevy CSV'; src = 'Hevy'; }
    else if (hdr.indexOf('exercisename') >= 0 && hdr.indexOf('setorder') >= 0) { kind = 'Strong CSV'; src = 'Strong'; }
    else if (hdr.indexOf('iswarmup') >= 0 && hdr.indexOf('exercise') >= 0) { kind = 'Fitbod CSV'; src = 'Fitbod'; }
    else if (hdr.indexOf('category') >= 0 && hdr.indexOf('exercise') >= 0 && C.reps >= 0) { kind = 'FitNotes CSV'; src = 'FitNotes'; }
    res.kind = kind;
    if (C.date < 0 || C.ex < 0 || C.reps < 0 || (C.w < 0 && C.wLb < 0 && C.wKg < 0)) { res.errors.push('Could not find the needed columns (date, exercise, weight, reps) in this CSV. Columns found: ' + rows[0].join(', ')); return res; }
    var kg = C.wKg >= 0 ? true : (C.wLb >= 0 ? false : (opt && opt.unit === 'kg')), wi = C.wKg >= 0 ? C.wKg : (C.wLb >= 0 ? C.wLb : C.w);
    var byDay = (kind === 'FitNotes CSV' || kind === 'Fitbod CSV' || kind === 'Generic CSV'), groups = {}, order = [], skipped = 0, used = 0;
    for (var r = 1; r < rows.length; r++) {
      var row = rows[r], ex = String(row[C.ex] || '').trim(), repsRaw = String(row[C.reps] == null ? '' : row[C.reps]).trim(), wRaw = String(row[wi] == null ? '' : row[wi]).trim();
      var so = C.setNo >= 0 ? String(row[C.setNo] || '').trim() : '';
      if (!ex || /rest/i.test(so) || (repsRaw === '' && wRaw === '') || !(parseFloat(repsRaw) > 0)) { if (ex) skipped++; continue; }
      var ts = looseDate(row[C.date]); if (ts == null) { skipped++; continue; }
      var title = C.title >= 0 ? String(row[C.title] || '').trim() : '', gk = (byDay ? dateStr(ts) : String(row[C.date]).trim()) + '|' + title;
      var g = groups[gk]; if (!g) { g = groups[gk] = { ts: ts, title: title, ents: {}, ord: [] }; order.push(gk); } if (ts < g.ts) g.ts = ts;
      var type = 'Normal', st = (C.type >= 0 ? String(row[C.type] || '') : '').toLowerCase();
      if (/warm/.test(st) || (C.warm >= 0 && /^(true|1|yes)$/i.test(String(row[C.warm]).trim())) || /^w$/i.test(so)) type = 'Warmup';
      else if (/drop/.test(st) || /^d$/i.test(so)) type = 'Drop'; else if (/fail/.test(st) || /^f$/i.test(so)) type = 'Failure'; else if (/super/.test(st) || /^ss$/i.test(so)) type = 'Super';
      var w = parseFloat(wRaw.replace(',', '.')); if (!isFinite(w) || w < 0) w = 0;
      if (kg) w = Math.round(w * 2.20462 * 10) / 10;
      var e = g.ents[ex]; if (!e) { e = g.ents[ex] = { exercise: ex, muscle: muscleFor(ex, C.cat >= 0 ? row[C.cat] : ''), partner: 'batman', sets: [] }; g.ord.push(ex); }
      e.sets.push({ type: type, weight: String(w), reps: String(Math.round(parseFloat(repsRaw))) }); used++;
    }
    order.forEach(function (gk) {
      var g = groups[gk], exs = g.ord.map(function (n) { return g.ents[n]; });
      var sig = exs.map(function (e) { return e.exercise + e.sets.map(function (s) { return s.weight + 'x' + s.reps; }).join(','); }).join('|');
      res.history.push({ id: 'imp_' + g.ts.toString(36) + '_' + hash(src + g.title + sig), ts: g.ts, date: new Date(g.ts).toLocaleDateString(), routineName: 'Imported from ' + src, dayName: g.title || 'Imported workout', duo: false, exercises: exs });
    });
    if (skipped) res.warnings.push(skipped + ' row(s) without reps/weight (cardio, rest timers, notes) were skipped.');
    if (kind === 'Strong CSV' || kind === 'Generic CSV') res.warnings.push('Weights are read as ' + (kg ? 'kilograms (converted to lbs)' : 'pounds') + ' - change "Weight unit" if that is wrong.');
    res.sets = used;
    if (!res.history.length) res.errors.push('No usable sets were found in this CSV.');
    return res;
  }

  // =============================================================== H. apply a parsed import
  function applyParsed(p, mode, updatePRs) {
    SIC.backup('before import');
    var sum = { rAdd: 0, rRep: 0, rSkip: 0, hAdd: 0, hRep: 0, hSkip: 0 };
    if (p.order.length) {
      if (mode === 'replace') appState.routines = {};
      p.order.forEach(function (id) {
        var ex = !!appState.routines[id];
        if (ex && mode === 'skip') { sum.rSkip++; return; }
        appState.routines[id] = p.routines[id]; if (ex) sum.rRep++; else sum.rAdd++;
      });
      if (!appState.routines[appState.activeRoutineId]) appState.activeRoutineId = (p.active && appState.routines[p.active]) ? p.active : Object.keys(appState.routines)[0];
    }
    if (p.history.length) {
      if (mode === 'replace') appState.history = [];
      var byId = {}; appState.history.forEach(function (r, i) { byId[r.id] = i; });
      p.history.forEach(function (rec) {
        var i = byId[rec.id];
        if (i != null) { if (mode === 'skip') { sum.hSkip++; return; } appState.history[i] = rec; sum.hRep++; }
        else { appState.history.push(rec); byId[rec.id] = appState.history.length - 1; sum.hAdd++; }
      });
      appState.history.sort(function (a, b) { return recTs(b) - recTs(a); });
      if (updatePRs) raisePRs(p.history);
    }
    if (p.records) {
      ['batman', 'robin'].forEach(function (pk) {
        if (mode === 'replace') prMap(pk) && (appState.personalRecords[pk] = {});
        Object.keys(p.records[pk]).forEach(function (n) { var cur = prMap(pk)[n], nw = p.records[pk][n]; if (!cur || nw.weight > cur.weight || mode !== 'skip') prMap(pk)[n] = nw; });
      });
    }
    if (p.profile) { if (p.profile.batman) appState.partnerNames.batman = p.profile.batman; if (p.profile.robin) appState.partnerNames.robin = p.profile.robin; if (typeof appState.duoMode === 'boolean' && p.profile.duo !== appState.duoMode && mode !== 'skip') { appState.duoMode = p.profile.duo; if (!p.profile.duo) appState.activePartner = 'batman'; } }
    SIC.saveNow();
    try { renderActiveDaySelector(); renderExercises(); renderRoutinesTab(); renderHistoryTab(); updateDuoUI(); } catch (e) { SIC.err(e, 'refresh after import'); }
    return sum;
  }
  function sumText(s) {
    var a = [];
    if (s.rAdd + s.rRep + s.rSkip) a.push('routines: ' + s.rAdd + ' added, ' + s.rRep + ' replaced, ' + s.rSkip + ' skipped');
    if (s.hAdd + s.hRep + s.hSkip) a.push('workouts: ' + s.hAdd + ' added, ' + s.hRep + ' replaced, ' + s.hSkip + ' already there');
    return a.join(' · ') || 'nothing changed';
  }
  function describe(p) {
    var a = [];
    if (p.backup) return p.summary;
    if (p.order.length) a.push(p.order.length + ' routine' + (p.order.length === 1 ? '' : 's'));
    if (p.history.length) a.push(p.history.length + ' workout' + (p.history.length === 1 ? '' : 's') + (p.sets ? ' (' + p.sets + ' sets)' : ''));
    if (p.records) a.push('personal records');
    if (p.profile) a.push('names/duo');
    return a.join(', ') || 'nothing';
  }
  function detect(text) {
    var t = String(text || '').replace(/^﻿/, '').trim();
    if (!t) return null;
    if (t.charAt(0) === '<') return parseXml(t);
    if (t.charAt(0) === '{' || t.charAt(0) === '[') return parseJson(t);
    return csvToWorkouts(t, { unit: ($('sicIunit') || {}).value });
  }

  // =============================================================== I. data dialog (export / edit  +  import)
  var scope = null, imp = null;
  function dataHtml() {
    var chk = function (id, label, on) { return '<label class="flex items-center gap-2 text-xs font-bold"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '> ' + label + '</label>'; };
    return '<div class="flex gap-1.5 mb-3" id="sicDtabs"><button type="button" data-t="x" class="sic-chip on">Export / edit</button><button type="button" data-t="i" class="sic-chip">Import</button></div>' +
      '<div id="sicDx" class="space-y-2">' +
        '<div id="sicXscope" class="text-[11px] themed-accent-text font-bold hidden"></div>' +
        '<div class="grid grid-cols-2 gap-1.5">' + chk('sicXr', 'Routines', true) + chk('sicXh', 'History', true) + chk('sicXp', 'Personal records', true) + chk('sicXu', 'Names &amp; duo', true) + '</div>' +
        '<div class="flex gap-1.5"><select id="sicXf" class="themed-input border rounded-lg px-2 py-2 text-xs font-bold outline-none flex-1"><option value="xml">XML (hand-editable)</option><option value="json">Full backup (JSON, everything)</option></select><button type="button" id="sicXbuild" class="px-3 py-2 themed-accent-bg rounded-lg text-xs font-black">Build</button></div>' +
        '<textarea id="sicXta" rows="12" spellcheck="false" autocapitalize="off" autocomplete="off" class="sic-ta" placeholder="Tap Build to generate your data here. You can edit the XML and apply it back."></textarea>' +
        '<div id="sicXmsg" class="text-[11px] hidden"></div>' +
        '<div class="flex gap-1.5"><button type="button" id="sicXcopy" class="flex-1 py-2.5 themed-input border rounded-xl text-xs font-black"><i class="fa-solid fa-copy"></i> Copy</button><button type="button" id="sicXsave" class="flex-1 py-2.5 themed-input border rounded-xl text-xs font-black"><i class="fa-solid fa-floppy-disk"></i> Save file</button><button type="button" id="sicXshare" class="flex-1 py-2.5 themed-input border rounded-xl text-xs font-black"><i class="fa-solid fa-share-nodes"></i> Share</button><button type="button" id="sicXapply" class="flex-[1.4] py-2.5 themed-accent-bg rounded-xl text-xs font-black"><i class="fa-solid fa-check"></i> Apply edits</button></div>' +
      '</div>' +
      '<div id="sicDi" class="space-y-2 hidden">' +
        '<div class="flex items-center gap-2"><label class="sic-filebtn"><input type="file" id="sicFile" accept="*/*"><i class="fa-solid fa-folder-open"></i> Choose file…</label><span id="sicFname" class="text-[11px] muted truncate"></span></div>' +
        '<textarea id="sicIta" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off" class="sic-ta" placeholder="…or paste SIC XML, a SIC JSON backup, or a CSV exported from Strong, Hevy, FitNotes, Fitbod or any sheet with date, exercise, weight, reps."></textarea>' +
        '<div class="flex items-center gap-2 text-xs font-bold"><span class="muted">CSV weight unit</span><select id="sicIunit" class="themed-input border rounded-lg px-2 py-1.5 text-xs font-bold outline-none"><option value="lbs">lbs</option><option value="kg">kg (converted to lbs)</option></select></div>' +
        '<div id="sicImsg" class="text-[11px] hidden"></div>' +
        '<div class="space-y-1 text-xs font-bold"><label class="flex items-start gap-2"><input type="radio" name="sicMode" value="skip" checked class="mt-0.5"><span>Merge - add new, keep what I already have</span></label><label class="flex items-start gap-2"><input type="radio" name="sicMode" value="overwrite" class="mt-0.5"><span>Merge - overwrite items with the same ID</span></label><label class="flex items-start gap-2"><input type="radio" name="sicMode" value="replace" class="mt-0.5"><span>Replace the imported sections completely</span></label></div>' +
        chk('sicIpr', 'Update personal records from imported workouts', true) +
        '<button type="button" id="sicIapply" disabled class="w-full py-2.5 themed-accent-bg rounded-xl text-xs font-black opacity-50">Import</button>' +
        '<p class="text-[10px] muted">A safety copy of your current data is stored before every import (Settings &gt; Data &gt; Restore last backup).</p>' +
      '</div>';
  }
  function msg(id, p) {
    var el = $(id); if (!el) return;
    if (!p) { el.classList.add('hidden'); return; }
    var html = '';
    if (p.errors.length) html += '<div class="text-red-400 font-bold">' + p.errors.map(h).join('<br>') + '</div>';
    else html += '<div class="font-bold themed-accent-text">Detected ' + h(p.kind) + ': ' + h(describe(p)) + '</div>';
    if (p.warnings.length) html += '<div class="muted mt-1 max-h-24 overflow-y-auto">' + p.warnings.slice(0, 40).map(function (w) { return '• ' + h(w); }).join('<br>') + (p.warnings.length > 40 ? '<br>…and ' + (p.warnings.length - 40) + ' more' : '') + '</div>';
    el.innerHTML = html; el.classList.remove('hidden');
  }
  function build() {
    var f = $('sicXf').value, ta = $('sicXta');
    if (f === 'json') { ta.value = toJson(); return; }
    var o = scope || { routines: $('sicXr').checked, history: $('sicXh').checked, records: $('sicXp').checked, profile: $('sicXu').checked };
    ta.value = toXml(o);
  }
  function wireData() {
    var m = $('sicData'); if (m._wired) return; m._wired = true;
    $('sicDtabs').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-t]'); if (!b) return;
      this.querySelectorAll('[data-t]').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('sicDx').classList.toggle('hidden', b.getAttribute('data-t') !== 'x'); $('sicDi').classList.toggle('hidden', b.getAttribute('data-t') !== 'i');
    });
    $('sicXbuild').addEventListener('click', build);
    $('sicXcopy').addEventListener('click', function () { if (!$('sicXta').value) build(); SIC.copy($('sicXta').value); SIC.toast('Copied to clipboard'); });
    $('sicXsave').addEventListener('click', function () {
      if (!$('sicXta').value) build();
      var t = $('sicXta').value, json = t.charAt(0) === '{';
      SIC.saveFile('sic-' + SIC.today() + (json ? '-backup.json' : '.xml'), json ? 'application/json' : 'text/xml', t);
    });
    $('sicXshare').addEventListener('click', function () { if (!$('sicXta').value) build(); SIC.share('SIC data export', $('sicXta').value); });
    $('sicXapply').addEventListener('click', function () {
      var t = $('sicXta').value.trim();
      if (!t) { SIC.toast('Build or paste something first'); return; }
      if (t.charAt(0) !== '<') { SIC.toast('Apply works on XML. Use the Import tab for JSON backups.'); return; }
      var p = parseXml(t); msg('sicXmsg', p);
      if (p.errors.length) return;
      SIC.choose({ title: 'Apply these edits?', message: 'Found ' + h(describe(p)) + '. Items with the same ID are overwritten; a safety copy is stored first.', options: [{ label: 'Apply', kind: 'primary', value: 'ok' }] }, function (v) {
        if (v !== 'ok') return;
        var s = applyParsed(p, 'overwrite', false); SIC.toast('Applied - ' + sumText(s)); build();
      });
    });
    function onImport() {
      var t = $('sicIta').value, p = detect(t); imp = p;
      msg('sicImsg', p);
      var ok = !!p && !p.errors.length;
      $('sicIapply').disabled = !ok; $('sicIapply').classList.toggle('opacity-50', !ok);
    }
    var tmr = null; $('sicIta').addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(onImport, 250); });
    $('sicIunit').addEventListener('change', onImport);
    $('sicFile').addEventListener('change', function () {
      var f = this.files && this.files[0]; if (!f) return;
      $('sicFname').textContent = f.name + ' (' + Math.round(f.size / 1024) + ' KB)';
      var rd = new FileReader(); rd.onload = function () { $('sicIta').value = String(rd.result || ''); onImport(); }; rd.onerror = function () { SIC.toast('Could not read that file'); }; rd.readAsText(f);
    });
    $('sicIapply').addEventListener('click', function () {
      if (!imp || imp.errors.length) return;
      var mode = (document.querySelector('input[name="sicMode"]:checked') || {}).value || 'skip';
      function go() {
        if (imp.backup) { SIC.backup('before restore'); Object.keys(imp.backup.storage).forEach(function (k) { if (/^(ss_|sic_)/.test(k)) localStorage.setItem(k, imp.backup.storage[k]); }); SIC.noSave = true; location.reload(); return; }
        var s = applyParsed(imp, mode, $('sicIpr').checked); SIC.toast('Imported - ' + sumText(s)); SIC.closeModal('sicData');
      }
      if (mode === 'replace' || imp.backup) SIC.choose({ title: imp.backup ? 'Restore this backup?' : 'Replace sections?', message: imp.backup ? 'All current app data is overwritten by the backup and the app reloads. A safety copy is stored first.' : 'The imported sections replace what you have now. A safety copy is stored first.', options: [{ label: imp.backup ? 'Restore backup' : 'Replace', kind: 'danger', value: 'ok' }] }, function (v) { if (v === 'ok') go(); });
      else go();
    });
  }
  function openData(tab, sc) {
    SIC.modal('sicData', 'Data: export, edit, import', null, { icon: 'fa-file-code', wide: true, z: 105 });
    var body = SIC.body('sicData'); if (!body.firstChild) { body.innerHTML = dataHtml(); }
    wireData();
    scope = null;
    var sx = $('sicXscope'), cbs = ['sicXr', 'sicXh', 'sicXp', 'sicXu'].map($);
    if (sc && sc.routine) { scope = { routines: [sc.routine] }; sx.textContent = 'Editing one routine: ' + (appState.routines[sc.routine] || {}).name; }
    else if (sc && sc.workout) { scope = { history: [sc.workout] }; sx.textContent = 'Editing one workout'; }
    else if (sc && sc.history) { cbs[0].checked = false; cbs[1].checked = true; cbs[2].checked = false; cbs[3].checked = false; }
    sx.classList.toggle('hidden', !scope);
    $('sicXf').value = 'xml';
    document.querySelector('#sicDtabs [data-t="' + (tab || 'x') + '"]').click();
    if (tab !== 'i') build();
    SIC.openModal('sicData');
  }
  SIC.data = { open: openData, toXml: toXml, parseXml: parseXml, parseCsv: parseCsv, csvToWorkouts: csvToWorkouts, detect: detect, apply: applyParsed, topSet: topSet, historyBest: historyBest, MUSCLES: MUSCLES };

  // routine-card + settings entry points
  window.sicRoutineXml = function (id) { openData('x', { routine: id }); };
  SIC.settings.group({
    id: 'workout', title: 'Workout', icon: 'fa-dumbbell', rows: [
      { key: 'newExSets', type: 'select', label: 'Sets for a newly added exercise', def: 3, options: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], onChange: function (v) { SIC.cfg.set('newExSets', parseInt(v, 10)); } }
    ]
  });
  SIC.settings.group({
    id: 'data', title: 'Data & backup', icon: 'fa-database', rows: [
      { id: 'dx', type: 'button', label: 'Export or edit as XML', help: 'Routines, history and records as a plain XML text you can edit by hand.', btn: 'Open' },
      { id: 'di', type: 'button', label: 'Import', help: 'SIC XML or JSON backup, or CSV from Strong, Hevy, FitNotes, Fitbod or any sheet.', btn: 'Open' },
      { id: 'dr', type: 'button', label: 'Restore last safety backup', help: 'A copy of your data is stored automatically before every import.', btn: 'Restore' },
      { id: 'dp', type: 'button', label: 'Recalculate personal records', help: 'Rebuilds PRs from your logged history (drops PRs of deleted workouts).', btn: 'Run' }
    ]
  });
  SIC.settings.action('dx', function () { openData('x'); });
  SIC.settings.action('di', function () { openData('i'); });
  SIC.settings.action('dr', function () {
    var raw = localStorage.getItem('sic_backup_1');
    if (!raw) { SIC.toast('No safety backup stored yet'); return; }
    var b = JSON.parse(raw);
    SIC.choose({ title: 'Restore backup?', message: 'Backup "' + h(b.label) + '" from ' + h(new Date(b.ts).toLocaleString()) + '. Current data is replaced and the app reloads.', options: [{ label: 'Restore', kind: 'danger', value: 'ok' }] }, function (v) { if (v === 'ok') SIC.restoreBackup(1); });
  });
  SIC.settings.action('dp', function () {
    SIC.choose({ title: 'Recalculate records?', message: 'Personal records are rebuilt from your history only.', options: [{ label: 'Recalculate', kind: 'primary', value: 'ok' }] }, function (v) { if (v === 'ok') { SIC.recomputePRs(); SIC.toast('Personal records rebuilt'); } });
  });
})();
