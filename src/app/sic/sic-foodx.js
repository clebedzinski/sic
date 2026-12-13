/* ============================================================================================
   SIC food extras (v0.17.0), on the Food tab:
     - Protein countdown: a ring under Calories that counts down today's protein, with a line from Sics ("38 g to go. Chicken or a shake?")
     - Supplements: creatine, vitamins, anything you take daily; one tick a day each, and an optional reminder at a time you pick
     - Goal weight (Body view): set a goal and SIC forecasts the date from your weigh-in trend
   The cards are added after the Food tab draws itself, so the diary and body screens are untouched.
   SIC.supps: { list, add, edit, remove, tick, ticked, arm }   SIC.foodx: { protein, forecast }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5;
  SIC.cfg.def('protRing', true); SIC.cfg.def('suppsOn', true); SIC.cfg.def('goalKg', 0);
  function today() { try { return window.SICDIARY ? SICDIARY.today() : SIC.today(); } catch (e) { return SIC.today(); } }
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ------------------------------------------------------------------ protein countdown
  function protein(date, hour) {
    var tg = SIC.food && SIC.food.targets ? SIC.food.targets() : null; if (!tg || !(tg.p > 0) || !SIC.diary) return null;
    var t = SIC.diary.totals(date || today()), left = Math.round(tg.p - t.p), hr = hour == null ? new Date().getHours() : hour, line;
    if (left <= 0) line = pick(['Protein done for the day. Look at you.', 'Target hit. Your muscles say thanks.', 'Done. Anything more is a bonus.']);
    else if (hr >= 20 && left > 40) line = left + ' g left and it\'s getting late. A shake is the shortcut.';
    else if (left <= 25) line = left + ' g to go. A Greek yogurt or a glass of milk does it.';
    else if (left <= 45) line = left + ' g to go. Chicken or a shake?';
    else if (t.p < 1 && hr < 11) line = 'Fresh day: ' + Math.round(tg.p) + ' g to get. Eggs are a good start.';
    else line = left + ' g to go. Plan one proper protein meal.';
    return { goal: Math.round(tg.p), got: Math.round(t.p), left: Math.max(0, left), pct: Math.max(0, Math.min(1, t.p / tg.p)), line: line };
  }
  function ringHtml(P) {
    var r = 26, c = 2 * Math.PI * r, off = c * (1 - P.pct);
    return '<section class="sic-fcard sic-prot" id="sicProt"><svg viewBox="0 0 64 64" class="sic-prot-ring" aria-hidden="true"><circle cx="32" cy="32" r="' + r + '" class="bg"/><circle cx="32" cy="32" r="' + r + '" class="fg" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      '<text x="32" y="31" text-anchor="middle">' + (P.left > 0 ? P.left : '✓') + '</text><text x="32" y="43" text-anchor="middle" class="u">' + (P.left > 0 ? 'g left' : 'done') + '</text></svg>' +
      '<div class="tx"><b>Protein</b><small>' + P.got + ' of ' + P.goal + ' g</small><p>' + h(P.line) + '</p></div><img src="sic/sics-still.png" alt="" class="sic-prot-sics"></section>';
  }

  // ------------------------------------------------------------------ supplements
  var NID0 = 7720, MAXS = 5;
  function list() { var l = ls('sic_supps', []); return Array.isArray(l) ? l : []; }
  function save(l) { lsSet('sic_supps', l); arm(); SIC.emit('supps:changed'); }
  function ticks() { var t = ls('sic_supp_ticks', {}); return t && typeof t === 'object' ? t : {}; }
  function ticked(id, d) { var t = ticks()[d || today()] || []; return t.indexOf(id) >= 0; }
  function tick(id, d, on) {
    d = d || today(); var T = ticks(), a = T[d] || [], i = a.indexOf(id);
    if (on === undefined) on = i < 0;
    if (on && i < 0) a.push(id); if (!on && i >= 0) a.splice(i, 1);
    T[d] = a;
    var keep = {}; Object.keys(T).sort().slice(-60).forEach(function (k) { keep[k] = T[k]; });
    lsSet('sic_supp_ticks', keep); arm(); SIC.emit('supps:changed'); return on;
  }
  function add(name, at) { name = String(name || '').trim().slice(0, 40); if (!name) return null; var l = list(); if (l.length >= 12) return null; var s = { id: 's' + Date.now().toString(36) + Math.floor(Math.random() * 99), n: name, at: /^\d{1,2}:\d{2}$/.test(at || '') ? at : '' }; l.push(s); save(l); return s; }
  function edit(id, name, at) { var l = list(); l.forEach(function (s) { if (s.id === id) { if (name != null && String(name).trim()) s.n = String(name).trim().slice(0, 40); if (at != null) s.at = /^\d{1,2}:\d{2}$/.test(at) ? at : ''; } }); save(l); }
  function remove(id) { var l = list(), gone = l.filter(function (s) { return s.id === id; })[0]; save(l.filter(function (s) { return s.id !== id; })); return gone; }
  function hmText(at) { var p = at.split(':'), hh = +p[0], mm = p[1]; return (hh % 12 || 12) + ':' + mm + ' ' + (hh < 12 ? 'AM' : 'PM'); }
  function arm() {                                                     // the next reminder for each supplement with a time (skipping a day it is already ticked); re-armed every time SIC opens
    if (!SIC.notify || !SIC.notify.call) return;
    var l = list().filter(function (s) { return s.at; }).slice(0, MAXS), i, now = Date.now();
    for (i = 0; i < MAXS; i++) SIC.notify.call('notifcancel', String(NID0 + i));
    if (SIC.cfg.get('suppsOn') === false) return;
    l.forEach(function (s, k) {
      var p = s.at.split(':'), d = new Date(); d.setHours(+p[0], +p[1], 0, 0);
      if (d.getTime() <= now + 20000 || ticked(s.id, today())) d.setDate(d.getDate() + 1);
      SIC.notify.call('notifset', (NID0 + k) + '\t' + Math.max(1, Math.round((d.getTime() - now) / 1000)) + '\t' + 'Time for your ' + s.n.toLowerCase() + '\t' + 'Tick it off in SIC › Food.');
    });
  }
  function suppHtml(d) {
    var l = list(), on = SIC.cfg.get('suppsOn') !== false; if (!on) return '';
    var isToday = d === today();
    return '<section class="sic-fcard sic-supp" id="sicSupps"><div class="hd"><h3>Supplements</h3><button type="button" class="sic-fadd" data-sup="new" aria-label="Add a supplement"><i class="fa-solid fa-plus"></i></button></div>' +
      (l.length ? l.map(function (s) {
        var t = ticked(s.id, d);
        return '<div class="sic-suprow"><button type="button" class="sic-suptick' + (t ? ' on' : '') + '" data-sup="tick" data-id="' + h(s.id) + '" aria-pressed="' + t + '" aria-label="' + h(s.n) + (t ? ' taken' : ' not taken yet') + '"><i class="fa-solid ' + (t ? 'fa-check' : 'fa-capsules') + '"></i></button>' +
          '<span class="nm">' + h(s.n) + (s.at ? '<small><i class="fa-solid fa-bell"></i> ' + hmText(s.at) + '</small>' : '') + '</span><button type="button" class="sic-fmore" data-sup="edit" data-id="' + h(s.id) + '" aria-label="Change ' + h(s.n) + '"><i class="fa-solid fa-ellipsis"></i></button></div>';
      }).join('') + (isToday ? '' : '<p class="sic-fhint">Ticks are for ' + h(SIC.food.dateParts ? SIC.food.dateParts(d).second : d) + '.</p>') : '<p class="sic-fhint">Creatine, vitamins, fish oil… add what you take each day and tick it off.</p>') + '</section>';
  }
  var TIMES = [['', 'No reminder'], ['07:00', '7:00 AM'], ['08:00', '8:00 AM'], ['09:00', '9:00 AM'], ['12:00', 'Noon'], ['14:00', '2:00 PM'], ['18:00', '6:00 PM'], ['20:00', '8:00 PM'], ['21:00', '9:00 PM'], ['22:00', '10:00 PM']];
  function editor(id) {
    var s = id ? list().filter(function (x) { return x.id === id; })[0] : null, mid = 'sicSuppEd';
    var cur = s ? s.at : '';
    var opts = TIMES.slice(); if (cur && !TIMES.some(function (t) { return t[0] === cur; })) opts.push([cur, hmText(cur)]);
    SIC.modal(mid, s ? 'Change supplement' : 'Add a supplement', '<div class="space-y-3"><label class="block"><span class="block text-[10px] font-bold muted mb-0.5">Name</span><input type="text" data-sn maxlength="40" value="' + h(s ? s.n : '') + '" placeholder="Creatine 5 g" class="w-full themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none"></label>' +
      '<label class="block"><span class="block text-[10px] font-bold muted mb-0.5">Remind me</span><select data-st class="w-full themed-input border rounded-lg px-3 py-2 text-sm font-bold outline-none">' + opts.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === cur ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
      '<p class="text-[10px] muted">A reminder rings once a day at that time, unless you have already ticked it. Notifications need to be allowed (Settings › Sound &amp; alerts).</p>' +
      '<div class="flex gap-2">' + (s ? '<button type="button" data-sdel class="px-4 py-2.5 rounded-xl text-xs font-black bg-red-500/15 text-red-400 border border-red-500/40"><i class="fa-solid fa-trash"></i></button>' : '') + '<button type="button" data-ssave class="flex-1 py-2.5 rounded-xl text-xs font-black themed-accent-bg">Save</button></div></div>', { icon: 'fa-capsules', z: 130 });
    var m = $(mid);
    m.querySelector('[data-ssave]').onclick = function () {
      var n = m.querySelector('[data-sn]').value, at = m.querySelector('[data-st]').value;
      if (!String(n).trim()) { m.querySelector('[data-sn]').focus(); return; }
      if (s) edit(s.id, n, at); else if (!add(n, at)) { SIC.toast('That\'s a lot of supplements. Twelve is the limit.'); return; }
      SIC.closeModal(mid); redraw();
      if (at && SIC.notify && SIC.notify.allowed && !SIC.notify.allowed() && SIC.notify.ask) SIC.notify.ask();
    };
    var del = m.querySelector('[data-sdel]');
    if (del) del.onclick = function () { var gone = remove(s.id), l0 = list(); SIC.closeModal(mid); redraw(); SIC.toast('Removed ' + gone.n, 'Undo', function () { var l = list(); l.push(gone); save(l); redraw(); }); void l0; };
    SIC.openModal(mid);
  }

  // ------------------------------------------------------------------ goal weight (Body view)
  function kgToLb(kg) { return kg * 2.20462; }
  function imp() { return !(SIC.food && SIC.food.imperial) || SIC.food.imperial(); }
  function wShow(kg) { var v = imp() ? kgToLb(kg) : kg; return (Math.round(v * 10) / 10) + (imp() ? ' lb' : ' kg'); }
  function forecast(goalKg, now) {
    goalKg = +goalKg || +SIC.cfg.get('goalKg') || 0; if (!goalKg || !SIC.bodylog || !window.SICNUTRI) return null;
    var tr = SICNUTRI.trend(SIC.bodylog.weights()), cur = SIC.bodylog.latestKg(); if (!cur) return { goal: goalKg, text: 'Log a weigh-in and SIC works out when you get there.' };
    var need = goalKg - (tr.ok ? tr.now : cur);
    if (Math.abs(need) < 0.3) return { goal: goalKg, done: true, text: 'You\'re there. ' + pick(['Set a new one when you\'re ready.', 'Hold it, or pick the next target.']) };
    if (!tr.ok) return { goal: goalKg, text: wShow(Math.abs(need)) + ' to go. A few more weigh-ins over two weeks and SIC can forecast a date.' };
    var perWk = tr.kgWeek;
    if (Math.abs(perWk) < 0.05) return { goal: goalKg, text: wShow(Math.abs(need)) + ' to go, and your weight is holding steady, so no date yet.' };
    if ((need < 0) !== (perWk < 0)) return { goal: goalKg, away: true, text: 'The trend is heading the other way (' + (perWk > 0 ? '+' : '−') + wShow(Math.abs(perWk)) + ' a week). ' + wShow(Math.abs(need)) + ' to go.' };
    var weeks = need / perWk, when = new Date((now || Date.now()) + weeks * 7 * DAY);
    if (weeks > 156) return { goal: goalKg, text: 'At this pace it\'s more than three years away.' };
    return { goal: goalKg, weeks: weeks, at: when.getTime(), text: 'At your trend (' + (perWk > 0 ? '+' : '−') + wShow(Math.abs(perWk)) + ' a week) you reach ' + wShow(goalKg) + ' around ' + when.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: when.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) + '.' };
  }
  function goalHtml() {
    var g = +SIC.cfg.get('goalKg') || 0, f = g ? forecast(g) : null;
    return '<div class="sic-bgoal" id="sicGoalW"><div class="flex items-center gap-2"><i class="fa-solid fa-flag-checkered themed-accent-text"></i><b class="flex-1">' + (g ? 'Goal ' + h(wShow(g)) : 'No goal weight') + '</b><button type="button" data-goalw class="text-[11px] font-black themed-accent-text">' + (g ? 'Change' : 'Set one') + '</button></div>' +
      (f ? '<p class="sic-fhint" style="margin:4px 0 0">' + h(f.text) + '</p>' : '') + '</div>';
  }
  function askGoal() {
    var g = +SIC.cfg.get('goalKg') || 0, cur = g ? (imp() ? kgToLb(g) : g) : '';
    if (typeof showCustomDialog !== 'function') return;
    showCustomDialog({ title: 'Goal weight', message: 'In ' + (imp() ? 'pounds' : 'kilograms') + '. Leave it empty to clear it.', showInput: true, inputDefault: cur ? String(Math.round(cur * 10) / 10) : '', confirmText: 'Save', onConfirm: function (v) {
      v = parseFloat(v); if (!isFinite(v) || v <= 0) { SIC.cfg.set('goalKg', 0); redraw(); return; }
      var kg = imp() ? v / 2.20462 : v; if (kg < 25 || kg > 350) { SIC.toast('That doesn\'t look like a body weight.'); return; }
      SIC.cfg.set('goalKg', Math.round(kg * 100) / 100); redraw();
    } });
  }

  // ------------------------------------------------------------------ putting the cards on the Food tab after it draws
  var busy = false;
  function decorate() {
    var host = $('tab-food'); if (!host || busy) return;
    busy = true;
    try {
      var st = SIC.food && SIC.food.state ? SIC.food.state() : null, d = st ? st.date : today();
      var cal = host.querySelector('[data-cal]');
      if (cal && !host.querySelector('#sicProt') && SIC.cfg.get('protRing') !== false && d === today()) { var P = protein(d); if (P) cal.insertAdjacentHTML('afterend', ringHtml(P)); }
      if (cal && !host.querySelector('#sicSupps')) { var last = host.querySelectorAll('[data-fview] > .sic-fcard'); var tail = last[last.length - 1]; var sh = suppHtml(d); if (tail && sh) tail.insertAdjacentHTML('afterend', sh); }
      var big = host.querySelector('.sic-bbig');
      if (big && !host.querySelector('#sicGoalW')) big.closest('section').insertAdjacentHTML('beforeend', goalHtml());
    } catch (e) { SIC.err(e, 'food extras'); }
    busy = false;
  }
  function redraw() { try { if (SIC.food && SIC.food.render) SIC.food.render(); } catch (e) {} setTimeout(decorate, 0); }
  SIC.ready(function () {
    var host = $('tab-food'); if (!host) return;
    if (typeof MutationObserver !== 'undefined') new MutationObserver(function () { if (!busy) decorate(); }).observe(host, { childList: true, subtree: false });
    host.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-sup],[data-goalw]') : null; if (!b) return;
      if (b.hasAttribute('data-goalw')) { askGoal(); return; }
      var a = b.getAttribute('data-sup'), id = b.getAttribute('data-id'), st = SIC.food.state(), d = st ? st.date : today();
      if (a === 'new') editor(null); else if (a === 'edit') editor(id);
      else if (a === 'tick') { var on = tick(id, d); if (on && SIC.haptic) SIC.haptic('tick'); redraw(); }
    });
    setTimeout(arm, 3000);
  });
  SIC.on('food:changed', function () { setTimeout(decorate, 0); });
  SIC.on('targets:changed', function () { setTimeout(decorate, 0); });
  SIC.on('body:changed', function () { setTimeout(decorate, 0); });

  // ------------------------------------------------------------------ Sics
  SIC.ready(function () {
    var C = SIC.coach, addI = C && C.addIntent; if (!addI) return;
    addI({ id: 'protein', re: /\b(how much protein|protein (left|to go|today)|hit my protein|protein goal)\b/, run: function () { var P = protein(); return { say: P ? P.line : 'Set your targets on the Food tab first, then I can count protein down for you.' }; } }, 'review');
    addI({ id: 'supp', re: /\b(i took|took my|had my|log my)\b.*\b(creatine|vitamins?|supplements?|fish oil|multivitamin|magnesium|zinc|omega)\b/, run: function (q) {
      var l = list(), hit = l.filter(function (s) { return q.indexOf(s.n.toLowerCase().split(' ')[0]) >= 0; });
      if (!l.length) return { say: 'Add it under Food › Supplements first and I\'ll tick it for you after that.' };
      if (!hit.length && /supplements|vitamins/.test(q)) hit = l;
      if (!hit.length) return { say: 'I don\'t have that one on your list. Add it under Food › Supplements.' };
      hit.forEach(function (s) { tick(s.id, today(), true); }); redraw();
      return { say: 'Ticked: ' + hit.map(function (s) { return s.n; }).join(', ') + '.' };
    } }, 'review');
    addI({ id: 'goalw', re: /\b(goal weight|when will i (reach|hit|get to)|weight forecast)\b/, run: function () { var f = forecast(); return { say: f ? f.text : 'Set a goal weight in Food › Body and I\'ll forecast the date from your weigh-ins.' }; } }, 'review');
  });

  SIC.settings.group({ id: 'foodx', page: 'food', title: 'Protein, supplements, goal', icon: 'fa-capsules', rows: [
    { key: 'protRing', type: 'toggle', label: 'Protein countdown', def: true, help: 'A ring under Calories that counts down today\'s protein, with a line from Sics. Needs a protein target.', onChange: redraw },
    { key: 'suppsOn', type: 'toggle', label: 'Supplements', def: true, help: 'A card on the Food tab to tick off what you take each day, with optional daily reminders.', onChange: function () { arm(); redraw(); } }
  ] });

  SIC.supps = { list: list, add: add, edit: edit, remove: remove, tick: tick, ticked: ticked, arm: arm, editor: editor };
  SIC.foodx = { protein: protein, forecast: forecast, decorate: decorate };
})();
