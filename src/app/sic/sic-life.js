/* ============================================================================================
   SIC life (v0.17.0): small things that make the app nicer to live with.
     - Theme of the day: an optional daily rotation through the skins (Settings > Look & feel), switched off by default.
     - Duo streak: in Duo mode, weeks in a row you both trained; Sics notices (loudly) when it breaks.
     - Time capsule: a note to future you in Sics's notebook, sealed until a goal is met (a lift, a number of workouts, a lifetime total, a streak or a date).
     - Undo: deleting a set or a whole workout from History can be undone for a few seconds.
     - Empty screens: an empty History, Records, Analytics, day or notebook page shows Sics and one useful line instead of a blank.
     - Cards to share: a finished workout or a new record as an image in your skin's colours (Share or Save).
     - Home-screen shortcuts (Android): long-press the app icon for Start workout, Talk to Sics, Log water.
   SIC.life: { duoStreak, capsules, card, shareImage, saveImage, dress, themeDay }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5;
  SIC.cfg.def('themeDay', false); SIC.cfg.def('themeDayDate', ''); SIC.cfg.def('themeDayPrev', ''); SIC.cfg.def('duoRoastWk', '');
  function hist() { try { return appState.history || []; } catch (e) { return []; } }
  function tsOf(r) { try { var t = typeof historyTs === 'function' ? historyTs(r) : r.ts; return t || 0; } catch (e) { return r && r.ts || 0; } }
  function hash(str) { var x = 5381, i; for (i = 0; i < str.length; i++) x = ((x << 5) + x + str.charCodeAt(i)) | 0; return x >>> 0; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function monday(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
  function wk(t) { return Math.round(monday(t) / (7 * DAY)); }
  function n(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }

  // ------------------------------------------------------------------ theme of the day
  function themeDay(force) {
    if (!SIC.cfg.get('themeDay') || !SIC.skins || !SIC.skins.list) return null;
    var d = SIC.today(); if (!force && SIC.cfg.get('themeDayDate') === d) return null;
    var list = SIC.skins.list().filter(function (s) { return !s.user; }); if (list.length < 2) return null;
    var cur = SIC.skins.current().skin, i = hash(d) % list.length; if (list[i].id === cur) i = (i + 1) % list.length;
    SIC.skins.apply(list[i].id); SIC.cfg.set('themeDayDate', d);
    return list[i];
  }

  // ------------------------------------------------------------------ duo streak
  function duoWorkout(r) { var ps = {}; (r.exercises || []).forEach(function (e) { ps[e.partner || 'batman'] = 1; }); return !!(r.duo && ps.batman && ps.robin) || !!(ps.batman && ps.robin); }
  function duoStreak(now) {
    now = now || Date.now();
    var weeks = {}, any = false, nowWk = wk(now), cur = 0, best = 0, run = 0, w, min = nowWk;
    hist().forEach(function (r) { var t = tsOf(r); if (t && duoWorkout(r)) { weeks[wk(t)] = 1; any = true; if (wk(t) < min) min = wk(t); } });
    if (!any) return { any: false, cur: 0, best: 0 };
    for (w = min; w <= nowWk; w++) { if (weeks[w]) { run++; if (run > best) best = run; } else if (w < nowWk) run = 0; }
    w = weeks[nowWk] ? nowWk : nowWk - 1; while (weeks[w]) { cur++; w--; }
    var broke = 0; if (!weeks[nowWk - 1] && !weeks[nowWk]) { w = nowWk - 2; while (weeks[w]) { broke++; w--; } }
    return { any: true, cur: cur, best: best, thisWeek: !!weeks[nowWk], broke: broke };
  }
  function blame() {                                                       // the lifter who did fewer sets in your last Duo workout
    var last = hist().filter(duoWorkout).sort(function (a, b) { return tsOf(b) - tsOf(a); })[0], c = { batman: 0, robin: 0 };
    if (last) (last.exercises || []).forEach(function (e) { c[e.partner || 'batman'] += (e.sets || []).length; });
    var k = c.robin < c.batman ? 'robin' : c.batman < c.robin ? 'batman' : (Math.random() < 0.5 ? 'batman' : 'robin');
    try { return partnerName(k); } catch (e) { return k; }
  }
  function roast() {
    var D = duoStreak(); if (!D.any || D.broke < 2) return false;
    var key = String(wk(Date.now())); if (SIC.cfg.get('duoRoastWk') === key) return false;
    SIC.cfg.set('duoRoastWk', key);
    return SIC.quip ? SIC.quip(pick(['Your Duo streak died at ' + D.broke + ' weeks. I\'m blaming ' + blame() + '.', D.broke + ' weeks together, then nothing. ' + blame() + ', I\'ve seen the logs.', 'The Duo streak is gone. ' + D.broke + ' weeks. Moment of silence. Okay, that\'s enough. ' + blame() + ', explain yourself.'])) : false;
  }

  // ------------------------------------------------------------------ time capsule
  var CK = 'sic_capsules';
  function caps() { try { var a = JSON.parse(localStorage.getItem(CK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveCaps(a) { try { localStorage.setItem(CK, JSON.stringify(a.slice(-40))); } catch (e) {} }
  function bestLift(ex) { var b = 0; hist().forEach(function (r) { (r.exercises || []).forEach(function (e) { if (e.exercise === ex && (e.partner || 'batman') === 'batman') (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup' && n(s.reps) > 0) b = Math.max(b, n(s.weight)); }); }); }); return b; }
  function condText(c) {
    if (!c) return '';
    if (c.k === 'lift') return c.ex + ' at ' + c.w + ' lb';
    if (c.k === 'count') return c.n + ' workouts logged';
    if (c.k === 'life') return Math.round(c.lb).toLocaleString() + ' lb lifted in total';
    if (c.k === 'weeks') return c.n + ' weeks in a row';
    if (c.k === 'date') return new Date(c.d + 'T12:00:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    return '';
  }
  function met(c, now) {
    if (!c) return false;
    if (c.k === 'lift') return bestLift(c.ex) >= c.w;
    if (c.k === 'count') return hist().length >= c.n;
    if (c.k === 'life') return !!(SIC.insight && SIC.insight.lifetime('batman').volume >= c.lb);
    if (c.k === 'weeks') return !!(SIC.insight && SIC.insight.calendar(26).curWeeks >= c.n);
    if (c.k === 'date') return SIC.today() >= c.d;
    return false;
  }
  function seal(msg, c) {
    msg = String(msg || '').trim().slice(0, 1000); if (!msg || !c || !condText(c)) return null;
    var a = caps(), x = { id: 'c' + Date.now().toString(36), msg: msg, cond: c, at: Date.now(), open: false };
    a.push(x); saveCaps(a); return x;
  }
  function checkCaps(show) {
    var a = caps(), opened = [];
    a.forEach(function (x) { if (!x.open && met(x.cond)) { x.open = true; x.openedAt = Date.now(); opened.push(x); } });
    if (opened.length) { saveCaps(a); if (show !== false) setTimeout(function () { reveal(opened[0]); }, 400); }
    return opened;
  }
  function reveal(x) {
    var id = 'sicCapsule', when = new Date(x.at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    SIC.modal(id, 'Time capsule', '<div class="space-y-3 sic-cap-pop"><div class="text-center sic-cap-ico"><i class="fa-solid fa-envelope-open-text"></i></div><p class="text-[11px] muted text-center">You sealed this on ' + h(when) + ', to open at: <b>' + h(condText(x.cond)) + '</b>. You made it.</p><blockquote class="sic-cap-msg">' + h(x.msg).replace(/\n/g, '<br>') + '</blockquote><button type="button" class="w-full py-2.5 rounded-xl text-xs font-black themed-accent-bg" data-capok>Keep going</button></div>', { icon: 'fa-hourglass-end', z: 165 });
    SIC.openModal(id); var b = $(id).querySelector('[data-capok]'); if (b) b.onclick = function () { SIC.closeModal(id); };
    if (SIC.haptic) SIC.haptic('milestone');
    if (SIC.quip) SIC.quip('Past you left you a message. I didn\'t read it. Okay, I read it.');
  }
  function capHtml() {
    var a = caps().slice().reverse(), names = {};
    hist().forEach(function (r) { (r.exercises || []).forEach(function (e) { if (e.muscle !== 'CARDIO') names[e.exercise] = 1; }); });
    var ex = Object.keys(names).sort();
    return '<p class="muted text-xs sic-nb-note">Write to future you. It stays sealed until you hit the goal you pick, then it opens by itself.</p>' +
      '<form class="sic-nb-add sic-cap-form" data-capf><textarea class="themed-input border sic-nb-in" rows="3" maxlength="1000" data-capmsg placeholder="Dear future me…"></textarea>' +
      '<div class="sic-cap-cond"><select class="themed-input border" data-capk><option value="lift"' + (ex.length ? '' : ' disabled') + '>When I lift…</option><option value="count">When I have logged … workouts</option><option value="life">When I have lifted … lb in total</option><option value="weeks">When I train … weeks in a row</option><option value="date">On a date</option></select>' +
      '<select class="themed-input border" data-capex>' + ex.map(function (x) { return '<option>' + h(x) + '</option>'; }).join('') + '</select>' +
      '<input type="number" class="themed-input border" data-capn min="1" step="any" placeholder="lb"><input type="date" class="themed-input border hidden" data-capd></div>' +
      '<button type="submit" class="themed-accent-bg">Seal it</button></form>' +
      (a.length ? a.map(function (x) {
        return '<div class="sic-nb-row sic-cap-row' + (x.open ? ' open' : '') + '"><div><p>' + (x.open ? h(x.msg) : '<i class="fa-solid fa-lock"></i> Sealed') + '</p><small class="muted">' + (x.open ? 'Opened' : 'Opens at') + ': ' + h(condText(x.cond)) + ' · written ' + h(new Date(x.at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })) + '</small></div><button type="button" data-capdel="' + h(x.id) + '" aria-label="Delete">✕</button></div>';
      }).join('') : '<p class="muted sic-nb-empty">No capsules yet.</p>');
  }
  function capBind(body, redraw) {
    var f = body.querySelector('[data-capf]'); if (!f) return;
    var k = f.querySelector('[data-capk]'), exs = f.querySelector('[data-capex]'), num = f.querySelector('[data-capn]'), dt = f.querySelector('[data-capd]');
    if (!exs.options.length) k.value = 'count';
    function sync() { var v = k.value; exs.classList.toggle('hidden', v !== 'lift'); num.classList.toggle('hidden', v === 'date'); dt.classList.toggle('hidden', v !== 'date'); num.placeholder = v === 'lift' || v === 'life' ? 'lb' : v === 'weeks' ? 'weeks' : 'workouts'; }
    k.addEventListener('change', sync); sync();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('[data-capmsg]').value, v = k.value, c = null, x = n(num.value);
      if (!msg.trim()) { SIC.toast('Write the message first.'); return; }
      if (v === 'lift') { if (!(x > 0)) { SIC.toast('What weight?'); return; } c = { k: 'lift', ex: exs.value, w: x }; if (bestLift(exs.value) >= x) { SIC.toast('You\'ve already lifted that. Aim higher.'); return; } }
      else if (v === 'count') { if (!(x > 0)) { SIC.toast('How many workouts?'); return; } c = { k: 'count', n: Math.round(x) }; if (hist().length >= x) { SIC.toast('You\'re past that already. Aim higher.'); return; } }
      else if (v === 'life') { if (!(x > 0)) { SIC.toast('How many pounds?'); return; } c = { k: 'life', lb: x }; }
      else if (v === 'weeks') { if (!(x > 0)) { SIC.toast('How many weeks?'); return; } c = { k: 'weeks', n: Math.round(x) }; }
      else { if (!dt.value || dt.value <= SIC.today()) { SIC.toast('Pick a date in the future.'); return; } c = { k: 'date', d: dt.value }; }
      if (seal(msg, c)) { SIC.toast('Sealed. It opens at: ' + condText(c) + '.'); redraw(); }
    });
    body.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-capdel]') : null; if (!b) return;
      var id = b.getAttribute('data-capdel'), a = caps(), gone = a.filter(function (x) { return x.id === id; })[0];
      saveCaps(a.filter(function (x) { return x.id !== id; })); redraw();
      if (gone) SIC.toast('Capsule deleted', 'Undo', function () { var b2 = caps(); b2.push(gone); b2.sort(function (p, q) { return p.at - q.at; }); saveCaps(b2); redraw(); });
    });
  }

  // ------------------------------------------------------------------ undo
  if (typeof window.deleteSet === 'function') {
    var _ds = window.deleteSet;
    window.deleteSet = function (ei, si) {
      var key = sessionKeyFor(ei), d = appState.currentSession[key], gone = d && d.sets[si];
      var r = _ds.apply(this, arguments);
      if (gone) SIC.toast('Set ' + (si + 1) + ' deleted', 'Undo', function () { var d2 = appState.currentSession[key]; if (!d2) return; d2.sets.splice(Math.min(si, d2.sets.length), 0, gone); saveState(); renderExercises(); });
      return r;
    };
  }
  if (typeof window.deleteHistoryRecord === 'function') {
    window.deleteHistoryRecord = function (id) {
      showCustomDialog({ title: 'Delete Workout', message: 'Delete this logged workout? Personal records you already set are kept.', confirmText: 'Delete', danger: true, onConfirm: function () {
        var i = -1, gone = null; appState.history.forEach(function (x, k) { if (x.id === id) { i = k; gone = x; } });
        appState.history = appState.history.filter(function (x) { return x.id !== id; });
        try { historyExpanded.delete(id); } catch (e) {}
        saveState(); renderHistoryTab();
        if (gone) SIC.toast('Workout deleted', 'Undo', function () { appState.history.splice(Math.min(i, appState.history.length), 0, gone); saveState(); renderHistoryTab(); });
      } });
    };
  }

  // ------------------------------------------------------------------ empty screens: Sics and one useful line
  var EMPTY = [
    [/No workouts logged yet/, 'Nothing here yet. Your first finished workout lands right here. I\'ll be watching.'],
    [/No records yet/, 'No records yet. Give it a week or two. I\'ll make a fuss when it happens.'],
    [/Log a workout to see your muscle split/, 'No data, no chart. Go lift something and come back.'],
    [/No exercises on this day yet/, 'An empty day. Add an exercise below, or ask me to build you a routine.'],
    [/^No notes yet\.?$/, 'Nothing written yet. Tell me "take a note" any time.']
  ];
  function dress(root) {
    if (!root) return 0; var k = 0;
    root.querySelectorAll('p, div').forEach(function (el) {
      if (el.children.length > 2 || el.hasAttribute('data-dressed')) return;
      var t = (el.textContent || '').trim(), hit = null;
      EMPTY.forEach(function (x) { if (!hit && x[0].test(t) && t.length < 200) hit = x; });
      if (!hit) return;
      var box = el.closest('.themed-card, .sic-nb-body') || el.parentNode; if (!box || box.querySelector('.sic-empty-sics')) return;
      el.setAttribute('data-dressed', '1');
      var emo = box.querySelector('.text-4xl'); if (emo) emo.remove();
      box.classList.add('sic-empty');
      var w = document.createElement('div'); w.className = 'sic-empty-me'; w.innerHTML = '<img src="sic/sics-still.png" alt="" class="sic-empty-sics"><p class="sic-empty-line">' + h(hit[1]) + '</p>';
      box.insertBefore(w, box.firstChild); k++;
    });
    return k;
  }
  function dressSoon(id) { setTimeout(function () { try { dress($(id)); } catch (e) {} }, 0); }
  ['renderExercises', 'renderHistoryTab', 'renderAnalyticsTab'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () { var r = o.apply(this, arguments); dressSoon(fn === 'renderExercises' ? 'tab-log' : fn === 'renderHistoryTab' ? 'tab-history' : 'tab-analytics'); return r; };
  });
  SIC.on('notebook:open', function () { setTimeout(function () { dress($('sicNotebook')); }, 0); });

  // ------------------------------------------------------------------ cards to share
  function cssVar(name, d) { try { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || d; } catch (e) { return d; } }
  function wrapText(ctx, text, maxW) { var words = String(text).split(/\s+/), lines = [], cur = ''; words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
  function roundRect(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function loadImg(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function drawCard(o, img) {
    var W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), acc = cssVar('--brand-accent', '#22d3ee'), bg = cssVar('--brand-bg', '#05070d'), card = cssVar('--brand-card', '#0b1220'), txt = cssVar('--brand-text', '#f1f5f9');
    var font = (getComputedStyle(document.body).fontFamily || 'sans-serif');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W / 2, 260, 40, W / 2, 260, 900); g.addColorStop(0, acc); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = 0.28; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
    roundRect(x, 48, 48, W - 96, H - 96, 48); x.fillStyle = card; x.globalAlpha = 0.82; x.fill(); x.globalAlpha = 1;
    x.save(); x.shadowColor = acc; x.shadowBlur = 40; x.lineWidth = 6; x.strokeStyle = acc; roundRect(x, 48, 48, W - 96, H - 96, 48); x.stroke(); x.restore();
    x.fillStyle = acc; x.font = '900 46px ' + font; x.textBaseline = 'top'; x.fillText('SIC', 104, 104);
    x.fillStyle = txt; x.globalAlpha = 0.6; x.font = '700 24px ' + font; x.fillText('STRENGTH IN CHARACTER', 196, 118); x.globalAlpha = 1;
    var y = 230;
    x.fillStyle = acc; x.font = '900 40px ' + font; x.fillText(o.kicker, 104, y); y += 70;
    x.fillStyle = txt;
    if (o.kind === 'pr') {
      var p = o.prs[0];
      x.font = '900 72px ' + font; wrapText(x, p.exercise, W - 208).slice(0, 2).forEach(function (l) { x.fillText(l, 104, y); y += 84; });
      y += 20; x.font = '900 190px ' + font; x.fillStyle = acc; x.save(); x.shadowColor = acc; x.shadowBlur = 30; x.fillText(String(p.weight), 100, y); x.restore();
      var ww = x.measureText(String(p.weight)).width; x.fillStyle = txt; x.font = '800 64px ' + font; x.fillText('LB × ' + p.reps, 120 + ww, y + 104); y += 220;
      x.globalAlpha = 0.75; x.font = '700 38px ' + font; x.fillText(p.prev > 0 ? '+' + (Math.round((p.weight - p.prev) * 100) / 100) + ' lb over your last best (' + p.prev + ')' : 'First record on the board', 104, y); x.globalAlpha = 1; y += 70;
      if (o.prs.length > 1) { x.font = '700 34px ' + font; o.prs.slice(1, 4).forEach(function (q) { x.fillText('+ ' + q.exercise + ': ' + q.weight + ' × ' + q.reps, 104, y); y += 50; }); }
    } else {
      x.font = '900 76px ' + font; wrapText(x, o.title, W - 208).slice(0, 2).forEach(function (l) { x.fillText(l, 104, y); y += 88; });
      y += 30;
      var tiles = o.tiles, tw = (W - 208 - 40) / 3;
      tiles.forEach(function (t, i) {
        var tx = 104 + i * (tw + 20); roundRect(x, tx, y, tw, 190, 28); x.fillStyle = 'rgba(255,255,255,0.06)'; x.fill(); x.strokeStyle = acc; x.lineWidth = 3; x.stroke();
        x.fillStyle = acc; x.font = '900 64px ' + font; x.textAlign = 'center'; x.fillText(t[0], tx + tw / 2, y + 36); x.fillStyle = txt; x.globalAlpha = 0.7; x.font = '800 26px ' + font; x.fillText(t[1], tx + tw / 2, y + 122); x.globalAlpha = 1; x.textAlign = 'left';
      });
      y += 250;
      if (o.top) { x.font = '700 38px ' + font; x.globalAlpha = 0.8; x.fillText('Top set: ' + o.top, 104, y); x.globalAlpha = 1; y += 60; }
    }
    if (img) { var ih = 440, iw = ih * img.width / img.height; x.drawImage(img, W - 96 - iw - 10, H - 96 - ih - 24, iw, ih); }
    x.fillStyle = txt; x.font = 'italic 700 34px ' + font; var sl = wrapText(x, '“' + o.line + '”', img ? W - 208 - 260 : W - 208); var ly = H - 96 - 60 - sl.length * 46; sl.forEach(function (l) { x.fillText(l, 104, ly); ly += 46; });
    x.globalAlpha = 0.55; x.font = '700 26px ' + font; x.fillText(o.date + ' · Sics, your coach', 104, H - 140); x.globalAlpha = 1;
    return c;
  }
  function card(o) {
    return loadImg(SIC.cardArt || 'sic/sics-still.png').then(function (img) {
      var c = drawCard(o, img), url = null;
      try { url = c.toDataURL('image/png'); } catch (e) { url = null; }
      if (!url) { try { url = drawCard(o, null).toDataURL('image/png'); } catch (e2) { url = null; } }
      return url;
    });
  }
  function recCard(rec, prs) {
    var mine = (rec.exercises || []).filter(function (e) { return (e.partner || 'batman') === 'batman'; }), sets = 0, vol = 0, top = '', topV = 0;
    mine.forEach(function (e) { (e.sets || []).forEach(function (s) { if (s.type === 'Warmup' || e.muscle === 'CARDIO') return; sets++; var v = n(s.weight) * n(s.reps); vol += v; if (n(s.weight) > topV) { topV = n(s.weight); top = e.exercise + ' ' + s.weight + ' × ' + s.reps; } }); });
    var date = new Date(tsOf(rec) || Date.now()).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    prs = (prs || mine.filter(function (e) { return e.pr; }).map(function (e) { return { exercise: e.exercise, weight: e.pr.weight, reps: e.pr.reps, prev: e.pr.prev }; })).filter(function (p) { return (p.partner || 'batman') === 'batman'; });
    if (prs.length) return { kind: 'pr', kicker: prs.length > 1 ? prs.length + ' NEW RECORDS' : 'NEW RECORD', prs: prs, date: date, line: pick(['Logged with a straight face. Mostly.', 'I had to recalibrate.', 'Somewhere a barbell is nervous.', 'Noted. Very noted.']) };
    return { kind: 'workout', kicker: 'WORKOUT DONE', title: (rec.dayName || 'Workout'), tiles: [[String(mine.length), 'EXERCISES'], [String(sets), 'SETS'], [vol >= 10000 ? Math.round(vol / 1000) + 'k' : String(Math.round(vol)), 'LB LIFTED']], top: top, date: date, line: pick(['Another one done.', 'I counted every rep. Some twice.', 'Solid. I won\'t say it out loud.']) };
  }
  function b64(url) { return String(url || '').replace(/^data:image\/png;base64,/, ''); }
  function saveImage(name, url) {
    if (SIC.native.available()) return SIC.saveFile(name, 'image/png', 'base64,' + b64(url));
    try { var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 300); return true; } catch (e) { return false; }
  }
  function shareImage(name, url, text) {
    if (SIC.native.available()) {
      var r = SIC.native.call('shareimg', name + '\n' + b64(url));
      if (r === 'ok') return true;
      SIC.toast('Sharing pictures needs Android 10 or newer here. Choose where to save it instead.');
      return saveImage(name, url);
    }
    try {
      var bin = atob(b64(url)), arr = new Uint8Array(bin.length), i; for (i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var file = new File([arr], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: text || '' }).catch(function () {}); return true; }
    } catch (e) {}
    return saveImage(name, url);
  }
  function showCard(rec, prs) {
    var o = recCard(rec, prs), id = 'sicCard', name = 'SIC-' + (o.kind === 'pr' ? 'record' : 'workout') + '-' + SIC.today() + '.png';
    SIC.modal(id, o.kind === 'pr' ? 'Your record card' : 'Your workout card', '<p class="text-xs muted text-center py-6">Drawing it…</p>', { icon: 'fa-image', z: 150 });
    SIC.openModal(id);
    card(o).then(function (url) {
      var b = SIC.body(id); if (!b) return;
      if (!url) { b.innerHTML = '<p class="text-xs muted">The card could not be drawn here.</p>'; return; }
      b.innerHTML = '<img src="' + url + '" alt="" class="sic-card-img"><div class="flex gap-2 mt-3"><button type="button" data-cshare class="flex-1 py-2.5 rounded-xl text-xs font-black themed-accent-bg"><i class="fa-solid fa-share-nodes"></i> Share</button><button type="button" data-csave class="flex-1 py-2.5 rounded-xl text-xs font-black themed-input border"><i class="fa-solid fa-download"></i> Save</button></div>';
      b.querySelector('[data-cshare]').onclick = function () { shareImage(name, url, 'Logged in SIC.'); };
      b.querySelector('[data-csave]').onclick = function () { saveImage(name, url); };
    });
  }
  if (typeof window.showWorkoutSummary === 'function') {
    var _sws = window.showWorkoutSummary;
    window.showWorkoutSummary = function (record, newPRs) {
      var r = _sws.apply(this, arguments);
      try {
        var box = $('summaryPRs'), btn = $('sicCardBtn');
        if (box) { if (!btn) { btn = document.createElement('button'); btn.id = 'sicCardBtn'; btn.type = 'button'; btn.className = 'w-full mt-3 py-2.5 themed-input border rounded-xl text-xs font-black flex items-center justify-center gap-1.5'; box.parentNode.insertBefore(btn, box.nextSibling); }
          var pr = (newPRs || []).filter(function (p) { return p.partner === 'batman'; });
          btn.innerHTML = '<i class="fa-solid fa-image themed-accent-text"></i> ' + (pr.length ? 'Share a record card' : 'Share a workout card');
          btn.onclick = function () { showCard(record, pr.length ? pr : null); };
        }
      } catch (e) { SIC.err(e, 'card button'); }
      return r;
    };
  }
  if (typeof window.historyCardHtml === 'function') {
    var _hc = window.historyCardHtml;
    window.historyCardHtml = function (rec) {
      var html = _hc.apply(this, arguments), k = html.indexOf('<button onclick="SIC.sheets');
      var btn = '<button type="button" data-hcard="' + h(rec.id) + '" class="w-full py-2 themed-input border rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5"><i class="fa-solid fa-image themed-accent-text"></i> Share as a picture</button>';
      var m = /<button type="button" data-redo="[^"]*" class="([^"]*)">[\s\S]*?<\/button>/.exec(html);
      if (m) return html.replace(m[0], '<div class="grid grid-cols-2 gap-2 mb-2">' + m[0].replace(' mb-2"', '"') + btn + '</div>');
      return k > 0 ? html.slice(0, k) + btn.replace('gap-1.5"', 'gap-1.5 mb-2"') + html.slice(k) : html;
    };
  }
  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-hcard]') : null; if (!b) return; var rec = hist().filter(function (x) { return x.id === b.getAttribute('data-hcard'); })[0]; if (rec) showCard(rec, null); });

  // ------------------------------------------------------------------ home-screen shortcuts (the Android app hands the choice over once the page is up)
  function shortcut(id) {
    if (id === 'start') {
      try { switchTab('log'); } catch (e) {}
      try { var L = (appState.routines[appState.activeRoutineId] || { days: {} }).days[appState.activeDay] || [], pk = activePartnerKey(), i; for (i = 0; i < L.length; i++) { var f = SIC.flow.firstUndone(i, pk); if (f >= 0) { SIC.flow.focus(i, f); break; } } } catch (e) {}
      SIC.toast('Let\'s go. First set is up.'); return true;
    }
    if (id === 'talk') { try { SIC.coach.open(); } catch (e) {} return true; }
    if (id === 'healthinfo') { try { if (SIC.hc) SIC.hc.info(); } catch (e) { SIC.err(e, 'health info'); } return true; }   // 0.26.0: Health Connect's "privacy policy" link
    if (id === 'water') {
      try { var d = window.SICDIARY ? SICDIARY.today() : SIC.today(), ml = SIC.cfg.get('foodUnits') === 'metric' ? 250 : 237; SIC.diary.addWater(d, ml); SIC.emit('food:changed'); SIC.toast('Water logged: ' + (SIC.food && SIC.food.waterText ? SIC.food.waterText(ml) : '1 glass') + '.'); } catch (e) { SIC.toast('Could not log water.'); return false; }
      return true;
    }
    return false;
  }
  function pollShortcut() { if (!SIC.native.available()) return; var s = SIC.native.call('shortcut', ''); if (s && s !== 'ok' && s !== 'none') setTimeout(function () { shortcut(s); }, 400); }

  // ------------------------------------------------------------------ wiring
  SIC.ready(function () {
    if (SIC.notebook && SIC.notebook.addPage) SIC.notebook.addPage({ id: 'capsule', label: 'Time capsule', html: capHtml, bind: capBind });
    setTimeout(function () { try { var t = themeDay(false); if (t && SIC.quip) SIC.quip('New day, new look: ' + t.name + '.'); } catch (e) { SIC.err(e, 'theme of the day'); } }, 1200);
    setTimeout(function () { try { checkCaps(true); } catch (e) {} try { roast(); } catch (e) {} }, 8000);
    setTimeout(pollShortcut, 1500);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { pollShortcut(); try { themeDay(false); } catch (e) {} } });
    if (SIC.native.available()) SIC.native.call('shortcuts', 'start\tStart workout\ntalk\tTalk to Sics\nwater\tLog water');
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'capsule', re: /\b(time capsule|letter to (my )?future (self|me)|message to (my )?future (self|me))\b/, run: function () { return { say: 'Write it here. I\'ll keep it sealed until you hit the goal.', fn: function () { if (SIC.notebook) SIC.notebook.open('capsule'); } }; } }, 'note');
    add({ id: 'findset', re: /\b(where (is|are|do i find|can i find)|find|how do i (change|turn|switch|set))\b.*\bsettings?\b|\bsettings? for\b/, run: function (q) {
      var term = q.replace(/\b(where (is|are|do i find|can i find)|find|how do i (change|turn on|turn off|turn|switch|set)|the|a|an|setting|settings|for|in|to|my|please)\b/g, ' ').replace(/\s+/g, ' ').trim();
      if (!term) return { say: 'Opening Settings. The search box at the top finds any setting.', plan: [{ at: function () { return document.querySelector('button[title="Settings"]'); }, click: true, after: 500 }] };
      var fm = SIC.settingsHub && SIC.settingsHub.find ? SIC.settingsHub.find(term) : null;                     // (0.21.1) straight to the row when there's a clear match
      if (fm) return { say: 'That\'s ' + fm.path.replace(/^Settings › /, 'Settings, ').replace(/ › /g, ', ') + '. Here.', plan: [
        { at: function () { var m = $('settingsModal'); return m && !m.classList.contains('hidden') ? null : document.querySelector('button[title="Settings"]'); }, click: true, after: 500 },
        { at: function () { var t = document.querySelector('#sicTiles [data-page="' + fm.page + '"]'); return t && t.offsetParent ? t : null; }, click: true, after: 500 },
        { fn: function () { SIC.settingsHub.reveal(fm); }, wait: 500 },
        { at: function () { return document.querySelector('#sicHubPageBody .sic-row-lit'); }, after: 900 }] };
      return { say: 'Searching Settings for "' + term + '".', plan: [{ at: function () { return document.querySelector('button[title="Settings"]'); }, click: true, after: 500 }, { at: function () { return $('sicSetSearch'); }, run: function () { var s = $('sicSetSearch'); if (s) { s.value = term; s.dispatchEvent(new Event('input', { bubbles: true })); } return Promise.resolve(); }, after: 300 }] };
    } }, 'help');
  });
  SIC.on('workout:finished', function () { setTimeout(function () { try { checkCaps(true); } catch (e) {} }, 4500); });

  SIC.settings.group({ id: 'themeday', page: 'look', title: 'Theme of the day', icon: 'fa-shuffle', rows: [
    { key: 'themeDay', type: 'toggle', label: 'A new skin every day', def: false, help: 'SIC picks a different skin each day. Switch it off to go back to the one you had.', onChange: function (v) {
      if (v) { try { SIC.cfg.set('themeDayPrev', SIC.skins.current().skin); } catch (e) {} SIC.cfg.set('themeDayDate', ''); var t = themeDay(true); if (t) SIC.toast('Today\'s skin: ' + t.name); }
      else { var p = SIC.cfg.get('themeDayPrev'); if (p && SIC.skins && SIC.skins.get(p)) { SIC.skins.apply(p); SIC.toast('Back to your own skin.'); } }
    } }
  ] });

  SIC.life = { duoStreak: duoStreak, roast: roast, blame: blame, caps: caps, seal: seal, checkCaps: checkCaps, met: met, condText: condText, card: card, recCard: recCard, showCard: showCard, shareImage: shareImage, saveImage: saveImage, dress: dress, themeDay: themeDay, shortcut: shortcut };
})();
