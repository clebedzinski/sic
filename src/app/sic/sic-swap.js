/* SIC 0.22.0: equipment-aware swaps (idea #41).
   Bench taken? A Swap chip on each card (next to Add Set) lists lifts that work the same muscle the same way, using only the equipment
   you have (the wizard's list) and leaving out what's taken right now. A swap is for today: the card's name changes, your sets stay,
   and the routine goes back after the workout (or on the next day). "Keep it in my routine" makes it stick.
   SIC.swap = { options, open, apply, restore } */
(function () {
  'use strict';
  var SIC = window.SIC, L = window.SICLIB; if (!SIC || !L || !L.LIB) return;
  var $ = SIC.$, h = SIC.h;
  var BUSY = [['bench', 'Bench'], ['rack', 'Rack'], ['bb', 'Barbell'], ['cable', 'Cables'], ['mch', 'Machines'], ['db', 'Dumbbells']];
  var NEED = { bb: 'a barbell', db: 'dumbbells', kb: 'a kettlebell', bw: 'just you', band: 'a band', bench: 'a bench', rack: 'a rack', cable: 'a cable', pullup: 'a pull-up bar', dip: 'dip bars', vest: 'a vest', ankle: 'ankle straps', wrist: 'wrist weights' };
  var FAMILY = { hpress: ['hpress', 'fly', 'dip'], vpress: ['vpress', 'raise'], hpull: ['hpull', 'vpull'], vpull: ['vpull', 'hpull'], squat: ['squat', 'lunge', 'legpress'], hinge: ['hinge', 'glute'], lunge: ['lunge', 'squat'] };
  var busy = {};

  function day() { try { var r = appState.routines[appState.activeRoutineId]; return (r && r.days[appState.activeDay]) || []; } catch (e) { return []; } }
  function tokens() { try { var w = SIC.cfg.get('wizLast'); return w && w.tok && w.tok.length ? w.tok : null; } catch (e) { return null; } }
  function needs(x) { return x.need || []; }
  function usesBusy(x) { return needs(x).some(function (n) { return busy[n] || (busy.mch && /^mch:/.test(n)); }); }
  function needText(x) {
    var n = needs(x).filter(function (t) { return t !== 'bw'; }), m = n.filter(function (t) { return /^mch:/.test(t); });
    if (m.length) return 'a machine';
    if (!n.length) return 'no equipment';
    return n.map(function (t) { return NEED[t] || t; }).join(' and ');
  }
  function guessDef(ex) {
    var d = L.byName ? L.byName(ex.name) : null; if (d) return d;
    var mu = String(ex.muscle || '').toUpperCase(), m = L.APPMU && L.APPMU[mu] ? mu : null;
    return m ? { name: ex.name, m: mu === 'HAMSTRINGS' || mu === 'GLUTES' ? mu : m, t: 2, role: null, need: [], q: 1 } : null;
  }
  // the lifts that can stand in for exercise ei today, best first: [{ name, why, need, same }]
  function options(ei, o) {
    o = o || {};
    var ex = day()[ei]; if (!ex) return [];
    var d = guessDef(ex); if (!d) return [];
    var tok = o.tok !== undefined ? o.tok : tokens(), cls = d.t === 1 ? 1 : 2, fam = (d.role && FAMILY[d.role]) || (d.role ? [d.role] : []), taken = {};
    day().forEach(function (e, i) { if (i !== ei) taken[String(e.name).toLowerCase()] = 1; });
    var mine = needs(d).join(), FILL = /^(barbell|dumbbell|dumbbells|cable|machine|the|with|and|or|one|arm)$/;
    var core = function (nm) { return String(nm).toLowerCase().split(/[^a-z]+/).filter(function (t) { return t && !FILL.test(t); }); }, me = core(d.name);
    var sim = function (x) { var c = core(x.name); return c.filter(function (t) { return me.indexOf(t) >= 0; }).length / Math.max(c.length, me.length, 1); };
    var odd = function (x) { return needs(x).some(function (t) { return /^(kb|band|slider|ball|vest|ankle|wrist)$/.test(t); }) ? 2 : 0; };   // gym-floor kit before the specialist stuff
    var list = L.LIB.filter(function (x) {
      if (x.name === d.name || taken[x.name.toLowerCase()]) return false;
      if (x.alias && (x.alias === d.name || x.alias === d.alias || taken[String(x.alias).toLowerCase()])) return false;   // the same lift under another name
      if (d.alias && x.name === d.alias) return false;
      if (x.m !== d.m || (x.t === 1 ? 1 : 2) !== cls) return false;
      if (tok && !needs(x).every(function (n) { return tok.indexOf(n) >= 0; })) return false;
      if (usesBusy(x)) return false;
      return true;
    }).map(function (x) {
      var fr = fam.indexOf(x.role), sameKit = needs(x).join() === mine;
      return { x: x, k: (fr < 0 ? 50 : fr * 10) + (x.q || 1) * 2 + (x.cat ? 3 : 0) + odd(x) + (sameKit ? 0 : 0.5) - sim(x) * 3 };
    }).sort(function (a, b) { return a.k - b.k || (a.x.name < b.x.name ? -1 : 1); }).slice(0, o.max || 5);
    return list.map(function (r) {
      var x = r.x, same = d.role && x.role === d.role;
      var why = (same ? 'Same movement for your ' : 'Works your ') + String(x.md || x.m).toLowerCase() + ' with ' + needText(x) + (needs(x).join() === mine ? ', the same kit.' : '.');
      return { name: x.name, why: why, need: needs(x), same: !!same, muscle: appMuscle(x, ex) };
    });
  }
  function appMuscle(x, ex) { var m = String(x.m || ''); return /^(CHEST|BACK|SHOULDERS|BICEPS|TRICEPS|QUADS|HAMSTRINGS|GLUTES|CALVES|CORE|FOREARMS)$/.test(m) ? m : ex.muscle; }

  function apply(ei, to, keep) {
    var ex = day()[ei]; if (!ex || !to) return false;
    var from = ex.name, fromMu = ex.muscle, opt = options(ei, { max: 60 }).filter(function (o) { return o.name === to; })[0], mu = opt ? opt.muscle : ex.muscle;
    if (keep) { ex.name = to; ex.muscle = mu; if (!ex.swappedFrom) ex.swappedFrom = from; delete ex.swapToday; }
    else { if (!ex.swapToday) ex.swapToday = { day: SIC.today(), from: from, mu: fromMu }; ex.name = to; ex.muscle = mu; }
    try { saveState(); } catch (e) {}
    try { renderExercises(); } catch (e) {}
    SIC.toast(from + ' → ' + to + (keep ? ' in your routine.' : ' for today.'), 'Undo', function () {
      var e2 = day()[ei]; if (!e2) return;
      e2.name = from; e2.muscle = fromMu; delete e2.swapToday; if (keep && e2.swappedFrom === from) delete e2.swappedFrom;
      try { saveState(); renderExercises(); } catch (x) {}
    });
    SIC.emit('swap:done', { from: from, to: to, keep: !!keep });
    return true;
  }
  // put today-only swaps back (after the workout, or a swap left over from another day)
  function restore(onlyStale) {
    var n = 0, today = SIC.today();
    try {
      Object.keys(appState.routines || {}).forEach(function (rid) {
        var r = appState.routines[rid];
        Object.keys(r.days || {}).forEach(function (k) {
          (r.days[k] || []).forEach(function (e) {
            if (!e.swapToday || (onlyStale && e.swapToday.day === today)) return;
            e.name = e.swapToday.from; if (e.swapToday.mu) e.muscle = e.swapToday.mu; delete e.swapToday; n++;
          });
        });
      });
    } catch (e) { SIC.err(e, 'swap restore'); }
    if (n) { try { saveState(); renderExercises(); } catch (e) {} }
    return n;
  }

  // ------------------------------------------------------------------ the window
  var CUR = -1;
  function draw() {
    var b = SIC.body('sicSwap'), ex = day()[CUR]; if (!b || !ex) return;
    var d = guessDef(ex) || { need: [] }, kit = needs(d), opts = options(CUR);
    var tog = BUSY.filter(function (t) { return t[0] === 'mch' ? kit.some(function (n) { return /^mch:/.test(n); }) || busy.mch : kit.indexOf(t[0]) >= 0 || busy[t[0]] || t[0] === 'bench' || t[0] === 'rack'; });
    b.innerHTML = '<p class="text-xs muted mb-2">Swap <b>' + h(ex.name) + '</b> for today. Your sets stay; the routine goes back after the workout.</p>' +
      '<div class="text-[11px] font-black uppercase tracking-wide muted mb-1">Taken right now?</div><div class="flex flex-wrap gap-1.5 mb-3" data-swbusy>' +
      tog.map(function (t) { return '<button type="button" data-busy="' + t[0] + '" aria-pressed="' + (busy[t[0]] ? 'true' : 'false') + '" class="sic-sw-busy' + (busy[t[0]] ? ' on' : '') + '">' + h(t[1]) + '</button>'; }).join('') + '</div>' +
      (opts.length ? '<div class="space-y-1.5" data-swlist>' + opts.map(function (o) {
        return '<button type="button" data-swto="' + h(o.name) + '" class="sic-sw-opt themed-input border rounded-xl w-full text-left p-2.5"><b class="text-sm">' + h(o.name) + '</b><span class="block text-[11px] muted">' + h(o.why) + '</span></button>';
      }).join('') + '</div>' : '<p class="text-xs muted" data-swnone>Nothing else in your equipment list does this job' + (Object.keys(busy).some(function (k) { return busy[k]; }) ? ' with that taken. Untick something above.' : '. Add equipment in the routine wizard and more options show up here.') + '</p>') +
      '<label class="flex items-center gap-2 mt-3 text-xs"><input type="checkbox" data-swkeep> Keep it in my routine</label>';
  }
  function open(ei) {
    var ex = day()[ei]; if (!ex) return false;
    CUR = ei;
    SIC.modal('sicSwap', 'Swap ' + ex.name, '<div></div>', { icon: 'fa-shuffle', z: 140 });
    var m = $('sicSwap'), t = m && m.querySelector('[data-title]'); if (t) t.textContent = 'Swap ' + ex.name;
    draw(); SIC.openModal('sicSwap');
    return true;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var c = t.closest('[data-swap]');
    if (c) { e.preventDefault(); open(+c.getAttribute('data-swap')); return; }
    var bz = t.closest('#sicSwap [data-busy]');
    if (bz) { var k = bz.getAttribute('data-busy'); busy[k] = !busy[k]; draw(); return; }
    var o = t.closest('#sicSwap [data-swto]');
    if (o) { var keep = !!($('sicSwap').querySelector('[data-swkeep]') || {}).checked; SIC.closeModal('sicSwap'); apply(CUR, o.getAttribute('data-swto'), keep); }
  });

  // ------------------------------------------------------------------ the chip on each card
  // (in the card's bottom row, next to Remove, so Add Set stays centred under the sets)
  function chips() {
    document.querySelectorAll('#exerciseCardsContainer [data-swap]').forEach(function (b) { b.remove(); });
    if (SIC.cfg.get('swapChip') === false) return;
    document.querySelectorAll('#exerciseCardsContainer button[onclick^="removeExerciseFromRoutine("]').forEach(function (rm) {
      var m = /removeExerciseFromRoutine\((\d+)\)/.exec(rm.getAttribute('onclick') || ''); if (!m) return;
      var ei = +m[1], ex = day()[ei]; if (!ex || ex.muscle === 'CARDIO' || (SIC.cardio && SIC.cardio.isAt && SIC.cardio.isAt(ei))) return;
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-swap', ei);
      b.className = 'text-[11px] font-black flex items-center gap-1 px-2 py-1 rounded-lg sic-swapbtn' + (ex.swapToday ? ' themed-accent-text' : '');
      b.setAttribute('aria-label', ex.swapToday ? 'Swapped for today from ' + ex.swapToday.from + '. Swap again' : 'Swap ' + ex.name + ' for something else today');
      b.innerHTML = '<i class="fa-solid fa-shuffle"></i> ' + (ex.swapToday ? 'Swapped' : 'Swap');
      rm.parentNode.insertBefore(b, rm.nextSibling);
    });
  }
  var _re = window.renderExercises;
  if (typeof _re === 'function') window.renderExercises = function () { var r = _re.apply(this, arguments); try { chips(); } catch (e) { SIC.err(e, 'swap chips'); } return r; };
  SIC.on('workout:finished', function () { setTimeout(function () { restore(false); }, 0); });

  // ------------------------------------------------------------------ Sics, settings
  function cardFor(q) {
    var list = day(), i, best = -1;
    for (i = 0; i < list.length; i++) if (q && q.indexOf(String(list[i].name).toLowerCase()) >= 0) return i;
    try { var s = appState.currentSession || {}; for (i = 0; i < list.length; i++) { var d = s[sessionKeyFor(i)]; if (d && d.sets && d.sets.some(function (x) { return !x.done; })) { best = i; break; } } } catch (e) {}
    return best >= 0 ? best : (list.length ? 0 : -1);
  }
  SIC.ready(function () {
    restore(true);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'swapex', re: /\b(bench|rack|squat rack|barbell|cables?|machine|dumbbells?|station)\b.{0,12}\b(is |are |s )?(taken|busy|occupied|in use)\b|\bswap (this|that|the|my)? ?(exercise|lift|one)?\b|\bsomething else instead\b|\binstead of (the )?[a-z ]{3,30}\b/, run: function (q) {
      var ei = cardFor(q); if (ei < 0) return { say: 'There\'s no workout on the Log to swap from. Pick a day first.' };
      busy = {}; BUSY.forEach(function (t) { if (new RegExp('\\b' + (t[0] === 'mch' ? 'machines?' : t[0] === 'bb' ? 'barbell' : t[0] === 'db' ? 'dumbbells?' : t[0] === 'cable' ? 'cables?' : t[0]) + '\\b').test(q) && /taken|busy|occupied|in use/.test(q)) busy[t[0]] = true; });
      var n = options(ei).length, nm = day()[ei].name;
      return { say: n ? 'Here are ' + n + ' that do the same job as ' + nm + ' with what\'s free.' : 'I couldn\'t find a stand-in for ' + nm + ' with that taken. Have a look anyway.', fn: function () { if (typeof switchTab === 'function') switchTab('log'); open(ei); } };
    } }, 'review');
  });
  SIC.settings.group({ id: 'swap22', page: 'workout', title: 'Swaps', icon: 'fa-shuffle', rows: [
    { key: 'swapChip', type: 'toggle', label: 'Swap button on each card', def: true, help: 'Bench taken? Swap shows lifts for the same muscle with the equipment you have, minus what is taken. It is for today only unless you tick "Keep it in my routine".' }
  ] });
  SIC.swap = { options: options, open: open, apply: apply, restore: restore, busy: function (k, v) { if (k) busy[k] = !!v; return busy; } };
})();
