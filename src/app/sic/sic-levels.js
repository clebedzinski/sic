/* ============================================================================================
   SIC Levels (v0.10.0; unlocked by the console and made a skills screen in v0.11.1): the Levels view in Analytics, the XP block on the
   finish-workout summary, the "How levels work" window, the settings and the secret.
   The numbers come from SICXP (sic-xp.js). It works everything out again from the workout history every time, so nothing is stored here
   except the switches: editing or importing workouts always gives the right levels.
   - THE SECRET: none of this exists (no Levels view, no XP box, no settings, no XP drops) until the console command /92ishalfof99 is typed
     (cfg xpUnlocked); "/92ishalfof99 off" or Settings > Extras & More > Hide Levels again puts it away. Same idea as /retrorest.
   - Analytics gets a Muscles | Levels switch (the original donut view is untouched); Levels is a skills panel: a grid of 3 columns with a little
     picture, the level over 99, a bar to the next level and the name for each of the 11 muscles and 5 habits, and the total level at the end
   - a skill opens a window: level, XP, XP to the next level, this week, the usual week, how long the next levels take at that pace, 8 weeks of XP, rust
   - finishing a workout adds an XP block to the summary (+XP per skill, level-ups); in Duo each lifter gets their own block
   - Nutrition comes from the food diary: a day with your meals logged is 1, a day on target (calories within 10%, protein at least 85%) is 2
   - sic-xpdrops.js (loaded after this file) adds the XP drops when a set is ticked
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, X = window.SICXP, MU = window.SICMU;
  if (!SIC || !X) return;
  var h = SIC.h, $ = SIC.$, SHEET = 'sicLvSheet', HOW = 'sicLvHow', DAY = 864e5;
  var cache = null, h2Text = null, enter = false;

  SIC.cfg.def('xpUnlocked', false); SIC.cfg.def('xpOn', true); SIC.cfg.def('xpDrops', true); SIC.cfg.def('xpHabits', true); SIC.cfg.def('xpSummary', true); SIC.cfg.def('xpRust', true); SIC.cfg.def('anView', 'muscles');
  function unlocked() { return SIC.cfg.get('xpUnlocked') === true; }
  function on() { return unlocked() && SIC.cfg.get('xpOn') !== false; }
  function habitsOn() { return SIC.cfg.get('xpHabits') !== false; }

  // one colour per skill: the muscle group colours match Analytics
  var COL = { CHEST: '#F59E0B', BACK: '#3B82F6', SHOULDERS: '#10B981', BICEPS: '#6366F1', TRICEPS: '#8B5CF6', FOREARMS: '#84CC16', QUADS: '#EC4899', HAMSTRINGS: '#F43F5E', GLUTES: '#D946EF', CALVES: '#F97316', CORE: '#14B8A6',
    endurance: '#06B6D4', running: '#22C55E', mobility: '#A78BFA', nutrition: '#EAB308', consistency: '#F472B6' };
  var GOLD = '#F5C542';
  function fmtN(v) { v = Math.round(v * 10) / 10; return String(v); }
  function n0(v) { return Math.round(+v || 0).toLocaleString('en-US'); }
  var HABIT = {
    endurance: { icon: 'fa-heart-pulse', unit: 'min', what: 'Cardio you log earns Endurance XP: every 10 minutes counts as one unit (a walk, a ride, a row, a run). Distance with no time is counted as a walk.', week: function (u) { return Math.round(u * 10) + ' min'; } },
    running: { icon: 'fa-person-running', unit: 'mi', what: 'Runs you log earn Running XP: every half mile counts as one unit. A run with a time but no distance counts at a 12-minute mile. Walks, hikes and incline walks do not count.', week: function (u) { return (Math.round(u * 5) / 10) + ' mi'; } },
    mobility: { icon: 'fa-leaf', unit: 'sets', what: 'Stretching and mobility work (stretches, foam rolling, yoga, 90/90, cat-cow and similar) earns Mobility XP: every set you log counts as one unit.', week: function (u) { return fmtN(u) + (Math.round(u * 10) / 10 === 1 ? ' set' : ' sets'); } },
    nutrition: { icon: 'fa-utensils', unit: 'points', what: 'Your food diary earns Nutrition XP: a day with your meals logged is one unit. A day within 10% of your calorie target with at least 85% of your protein target is two, so set your targets in the Food tab.', week: function (u) { return fmtN(u) + ' pts'; } },
    consistency: { icon: 'fa-calendar-check', unit: 'points', what: 'Every day you finish a workout earns three units, and each week in a row with 3 or more workout days adds another 10% (up to double). Consistency never rusts.', week: function (u) { return fmtN(u) + ' pts'; } }
  };
  function isHabit(id) { return !!HABIT[id]; }
  function colorOf(id) { return COL[id] || '#64748B'; }
  function inkOn(hex) {                                                      // dark or white ink, whichever reads better on a skill colour (the little badges)
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ''), c, L;
    if (!m) return '#111111';
    c = [1, 2, 3].map(function (i) { var v = parseInt(m[i], 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#111111' : '#ffffff';
  }
  function rgbOf(hex) { var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ''); return m ? parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) : '100,116,139'; }

  // ------------------------------------------------------------------ the little pictures
  // one 24 x 24 drawing per muscle: the body part in the skill's colour (.h) on a faint outline of the rest (.b / .bs); habits use the app's icon font
  var TORSO = '<path class="b" d="M2.8 7.2C5.6 5.2 8.8 4.2 12 4.2s6.4 1 9.2 3l-1.4 6.2c-.8 3.4-3.6 5.4-7.8 5.4s-7-2-7.8-5.4z"/>';
  var ICO = {
    CHEST: TORSO + '<path class="h" d="M4.6 8.4c2.3-1.4 4.7-2 7-1.8v8.6c-3.2.3-5.8-1-6.6-3.6z"/><path class="h" d="M19.4 8.4c-2.3-1.4-4.7-2-7-1.8v8.6c3.2.3 5.8-1 6.6-3.6z"/>',
    BACK: TORSO + '<path class="h" d="M12 4.6l3.6 3.4-3.6 2.2L8.4 8z"/><path class="h" d="M4 8.6l6.6 3v6C7.4 17 4.6 13.6 4 8.6z"/><path class="h" d="M20 8.6l-6.6 3v6c3.2-.6 6-4 6.6-9z"/>',
    SHOULDERS: '<circle class="b" cx="12" cy="4.6" r="2.6"/><rect class="b" x="8.4" y="8.4" width="7.2" height="12" rx="2"/><circle class="h" cx="5.4" cy="10.6" r="4.4"/><circle class="h" cx="18.6" cy="10.6" r="4.4"/>',
    BICEPS: '<path class="bs" d="M3.6 16.8l9 .8 4-10.4" stroke-width="4.6" stroke-linejoin="round"/><circle class="b" cx="16.9" cy="5.4" r="2.7"/><ellipse class="h" cx="8.4" cy="13.4" rx="4" ry="3.3"/>',
    TRICEPS: '<path class="bs" d="M12 3.6v17" stroke-width="5"/><ellipse class="h" cx="13.7" cy="8.6" rx="3" ry="5.6"/><circle class="b" cx="12" cy="21" r="1.7"/>',
    FOREARMS: null,
    QUADS: '<path class="bs" d="M8 3l3.4 10-.6 8" stroke-width="5.2" stroke-linejoin="round"/><ellipse class="h" cx="11.4" cy="7.8" rx="2.6" ry="5.1" transform="rotate(-19 11.4 7.8)"/>',
    HAMSTRINGS: '<path class="bs" d="M9 3l.6 9.8 7.8 4.8" stroke-width="5.2" stroke-linejoin="round"/><ellipse class="h" cx="7.5" cy="7.8" rx="2.4" ry="4.9"/>',
    GLUTES: '<path class="bs" d="M5 4.6h14" stroke-width="2.4"/><path class="bs" d="M8.4 17.4v4.2M15.6 17.4v4.2" stroke-width="3.4"/><circle class="h" cx="8.4" cy="12.2" r="4.7"/><circle class="h" cx="15.6" cy="12.2" r="4.7"/>',
    CALVES: '<path class="bs" d="M12.4 2.6l-.8 15.8" stroke-width="4.8"/><path class="bs" d="M8.6 20.6h7.8" stroke-width="3"/><ellipse class="h" cx="10.4" cy="8.6" rx="3.1" ry="5"/>',
    CORE: '<rect class="b" x="5.5" y="2.8" width="13" height="18.4" rx="4.4"/><rect class="h" x="8" y="5" width="3.4" height="3.8" rx="1.3"/><rect class="h" x="12.6" y="5" width="3.4" height="3.8" rx="1.3"/><rect class="h" x="8" y="9.8" width="3.4" height="3.8" rx="1.3"/><rect class="h" x="12.6" y="9.8" width="3.4" height="3.8" rx="1.3"/><rect class="h" x="8" y="14.6" width="3.4" height="3.8" rx="1.3"/><rect class="h" x="12.6" y="14.6" width="3.4" height="3.8" rx="1.3"/>'
  };
  // the picture for a skill, px wide: a drawing for a muscle, the icon font for a habit (and the forearm's fist)
  function icon(id, px) {
    var hb = HABIT[id], g = ICO[id];
    px = px || 26;
    if (hb || id === 'FOREARMS') return '<i class="fa-solid ' + (hb ? hb.icon : 'fa-hand-fist') + '" style="font-size:' + Math.round(px * 0.62) + 'px" aria-hidden="true"></i>';
    return '<svg class="sic-sksvg" viewBox="0 0 24 24" width="' + px + '" height="' + px + '" aria-hidden="true" focusable="false">' + (g || ICO.CHEST) + '</svg>';
  }

  // ------------------------------------------------------------------ the numbers
  function tsOf(rec) { var t = null; try { t = typeof historyTs === 'function' ? historyTs(rec) : rec.ts; } catch (e) { t = rec && rec.ts; } return t == null ? 0 : t; }
  function partner() { try { return appState.duoMode ? (appState.analyticsPartner || 'all') : 'all'; } catch (e) { return 'all'; } }
  function nutritionUnits(p) {                                              // a day with meals logged = 1, on target = 2 (calories within 10%, protein at least 85%)
    var out = [], D = SIC.diary, tg, days;
    if (p === 'robin' || !D || !D.allDays) return out;                      // the diary is the phone owner's
    try {
      tg = SIC.food && SIC.food.targets ? SIC.food.targets() : null;
      days = D.allDays();
      Object.keys(days).forEach(function (d) {
        var t = D.totals(d), u, q = d.split('-');
        if (!(t.n >= 2 && t.k >= 600)) return;                              // a real day of logging, not one coffee
        u = 1;
        if (tg && tg.kcal > 0 && Math.abs(t.k - tg.kcal) <= tg.kcal * 0.1 && (!(tg.p > 0) || t.p >= tg.p * 0.85)) u = 2;
        out.push({ t: new Date(+q[0], +q[1] - 1, +q[2], 12).getTime(), skill: 'nutrition', u: u });
      });
    } catch (e) { SIC.err(e, 'levels nutrition'); }
    return out;
  }
  function opts(p, now) {
    var cfg = {};
    if (SIC.cfg.get('xpRust') === false) cfg.rust = 0;
    return { now: now == null ? Date.now() : now, partner: p || 'all', mu: MU, ts: tsOf, cfg: cfg, units: nutritionUnits(p || 'all') };
  }
  function compute(p, history, now) { return X.compute(history || (typeof appState !== 'undefined' ? appState.history : []) || [], opts(p || partner(), now)); }
  function shown(R) {                                                       // the skills on screen, muscles first
    return R.skills.filter(function (s) { return s.kind === 'muscle' || habitsOn(); });
  }
  function totals(list) { var l = 0, x = 0; list.forEach(function (s) { l += s.level; x += s.xp; }); return { level: l, xp: x, max: list.length * X.MAXL }; }
  function ago(ts) {
    var d = Math.floor((Date.now() - ts) / DAY);
    if (!ts) return 'never';
    return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? d + ' days ago' : d < 60 ? Math.round(d / 7) + ' weeks ago' : Math.round(d / 30) + ' months ago';
  }
  function bar(frac, col, cls) { return '<span class="sic-lvbar' + (cls ? ' ' + cls : '') + '"><i style="width:' + Math.max(frac > 0 ? 2 : 0, Math.min(100, frac * 100)).toFixed(1) + '%;background:' + col + '"></i></span>'; }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  // ------------------------------------------------------------------ the skills panel
  function cell(s, i, ups) {
    var col = s.max ? GOLD : colorOf(s.id), trained = s.xp > 0 || s.last > 0, up = ups[s.id], pct = s.max ? 100 : Math.max(s.frac > 0 ? 3 : 0, Math.min(100, s.frac * 100));
    return '<button type="button" class="sic-skc' + (s.max ? ' max' : '') + (s.rusty ? ' rusty' : '') + (trained ? '' : ' new') + (up ? ' up' : '') + '" data-lv="' + s.id + '" style="--c:' + col + ';--cr:' + rgbOf(col) + ';--ci:' + inkOn(col) + ';--i:' + i + ';--w:' + pct.toFixed(1) + '%" ' +
      'aria-label="' + h(s.name + ': level ' + s.level + ' of ' + X.MAXL + (s.max ? ', the highest level' : ', ' + n0(s.left) + ' XP to level ' + (s.level + 1)) + (s.rusty ? ', rusty' : '') + (up ? ', levelled up recently' : '') + (trained ? '' : ', not trained yet')) + '">' +
      '<span class="ico">' + icon(s.id, 26) + '</span>' +
      '<span class="num" aria-hidden="true"><b class="cur">' + s.level + '</b><i class="sl"></i><b class="mx">' + X.MAXL + '</b></span>' +
      '<span class="nm" aria-hidden="true">' + h(s.name) + '</span>' +
      '<span class="bar" aria-hidden="true"><i></i></span>' +
      (s.max ? '<em class="flag crown" aria-hidden="true"><i class="fa-solid fa-crown"></i></em>' : up ? '<em class="flag" aria-hidden="true"><i class="fa-solid fa-arrow-up"></i></em>' : s.rusty ? '<em class="flag rust" aria-hidden="true"><i class="fa-solid fa-hourglass-half"></i></em>' : '') +
      '</button>';
  }
  function render() {
    var box = $('sicLv'), R, list, T, recent, ups = {}, free, html, wk = 7 * DAY, play = enter && !reduced();
    if (!box) return;
    try {
      R = cache = compute();
      list = shown(R); T = totals(list);
      recent = R.events.filter(function (e) { return list.some(function (s) { return s.id === e.skill; }); }).sort(function (a, b) { return b.t - a.t; });
      recent.forEach(function (e) { if (Date.now() - e.t < wk) ups[e.skill] = e.level; });
      recent = recent.slice(0, 3);
      free = (3 - list.length % 3) % 3;
      html = (recent.length ? '<div class="sic-skrec" role="list">' + recent.map(function (e) { return '<span class="chip" role="listitem"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i> ' + h(X.BYID[e.skill].name) + ' reached level <b>' + e.level + '</b> <em>' + ago(e.t) + '</em></span>'; }).join('') + '</div>' : '') +
        '<section class="sic-skp' + (play ? ' play' : '') + '" aria-label="Your levels"><div class="sic-skg">' + list.map(function (s, i) { return cell(s, i, ups); }).join('') +
        '<div class="sic-skt' + ((free || 3) > 1 ? ' wide' : '') + '" style="grid-column:span ' + (free || 3) + ';--i:' + list.length + '"><span class="lab">Total level</span><span class="tl"><b>' + n0(T.level) + '</b><small>of ' + n0(T.max) + '</small></span><span class="xp"><b>' + n0(T.xp) + '</b> XP</span></div></div></section>' +
        (R.sessions ? '' : '<p class="sic-lvhint">Finish a workout and the muscles you trained start earning XP.</p>') +
        (SIC.prt && SIC.prt.on() ? '<section class="sic-fcard sic-lvprt"><div class="tx"><b><i class="fa-solid fa-anchor"></i> Navy PRT</b><span>Practice the Navy fitness test: score it, time it, compare with a friend.</span></div><button type="button" class="sic-fbtn" data-prt-open>Open</button></section>' : '') +
        '<button type="button" class="sic-fbtn sic-lvhow" data-lv-how><i class="fa-solid fa-circle-info"></i> How levels work</button>';
      box.innerHTML = html;
    } catch (e) { SIC.err(e, 'levels'); box.innerHTML = '<p class="sic-lvhint">Levels could not be worked out just now.</p>'; }
    enter = false;
  }

  // ------------------------------------------------------------------ one skill
  function paceLines(s) {
    var u = s.perWeekUnits, out = [], r, want = [s.level + 1, 50, 99], seen = {};
    if (s.max) return '<p class="sic-lvp">You are at the highest level.</p>';
    if (!(u > 0)) return '<p class="sic-lvp muted">Train this skill for a week or two and the pace shows up here.</p>';
    r = X.simulate(u, { xp: s.xp, maxWeeks: 2600 });
    want.forEach(function (L) {
      if (L <= s.level || L > X.MAXL || seen[L]) return;
      seen[L] = 1;
      out.push('<li><span>Level ' + L + '</span><b>' + (r[L] === undefined ? 'more than 50 years' : 'about ' + X.fmtTime(r[L])) + '</b></li>');
    });
    return '<ul class="sic-lvpace">' + out.join('') + '</ul><p class="sic-lvp muted">An estimate, if you keep going like this: your usual week is ' + (isHabit(s.id) ? HABIT[s.id].week(u) : fmtN(u) + (Math.round(u * 10) / 10 === 1 ? ' set' : ' sets')) + '.</p>';
  }
  function bars(s, col) {
    var vals = s.recent, mx = 0, W = 320, H = 96, top = 14, bot = 16, bw = 28, gap = 12, x0 = 4, svg = '', max, y;
    vals.forEach(function (v) { if (v > mx) mx = v; });
    max = Math.max(1, mx * 1.1);
    y = function (v) { return top + (H - top - bot) * (1 - v / max); };
    vals.forEach(function (v, j) {
      var x = x0 + j * (bw + gap), yy = y(v);
      svg += '<rect x="' + x + '" y="' + (v > 0 ? yy.toFixed(1) : H - bot - 1) + '" width="' + bw + '" height="' + (v > 0 ? (H - bot - yy).toFixed(1) : 1) + '" rx="3" fill="' + col + '" opacity="' + (j === 7 ? 1 : 0.8) + '"/>';
      if (v > 0) svg += '<text x="' + (x + bw / 2) + '" y="' + (yy - 3).toFixed(1) + '" text-anchor="middle" class="sic-an-t" fill="currentColor">' + (v >= 10000 ? (v / 1000).toFixed(0) + 'k' : v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(v)) + '</text>';
    });
    svg += '<text x="' + x0 + '" y="' + (H - 3) + '" class="sic-an-t" fill="currentColor">8 weeks ago</text><text x="' + (W - 4) + '" y="' + (H - 3) + '" text-anchor="end" class="sic-an-t" fill="currentColor">this week</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="w-full" role="img" aria-label="XP in each of the last 8 weeks">' + svg + '</svg>';
  }
  function sheet(id) {
    var R = cache || compute(), s = R.by[id], col, hb = HABIT[id], html, name;
    if (!s) return;
    col = s.max ? GOLD : colorOf(id); name = s.name;
    html = '<div class="sic-skhead" style="--c:' + col + ';--cr:' + rgbOf(col) + '"><span class="ico">' + icon(id, 34) + '</span><span class="tx">' + (hb ? 'Habit skill' : 'Muscle') + (partner() !== 'all' ? ' · ' + h(partnerName(partner())) : '') + '</span></div>' +
      '<div class="sic-lvbig"><div><small>Level</small><b>' + s.level + '</b></div><div><small>XP</small><b>' + n0(s.xp) + '</b></div><div><small>' + (s.max ? 'Next level' : 'To level ' + (s.level + 1)) + '</small><b>' + (s.max ? 'Max' : n0(s.left)) + '</b></div></div>' +
      bar(s.frac, col, 'big') + '<p class="sic-lvp muted">' + (s.max ? 'You are at the highest level. The XP you earn from here still adds to your total.' : n0(s.into) + ' of ' + n0(s.need) + ' XP into level ' + s.level + '.') + '</p>' +
      '<div class="sic-lvbig sm"><div><small>This week</small><b>' + (hb ? hb.week(s.weekUnits) : fmtN(s.weekUnits) + (Math.round(s.weekUnits * 10) / 10 === 1 ? ' set' : ' sets')) + '</b><em>' + n0(s.weekXp) + ' XP</em></div>' +
      '<div><small>Usual week</small><b>' + (hb ? hb.week(s.perWeekUnits) : fmtN(s.perWeekUnits) + (Math.round(s.perWeekUnits * 10) / 10 === 1 ? ' set' : ' sets')) + '</b><em>' + n0(s.perWeek) + ' XP</em></div>' +
      '<div><small>' + (id === 'consistency' || id === 'nutrition' ? 'Last earned' : 'Last trained') + '</small><b>' + (s.last ? ago(s.last) : 'never') + '</b><em>best level ' + s.top + '</em></div></div>' +
      '<h4 class="sic-lvh4">At your usual pace</h4>' + paceLines(s) +
      '<h4 class="sic-lvh4">Last 8 weeks</h4>' + bars(s, col);
    if (s.rusty) html += '<p class="sic-lvnote"><i class="fa-solid fa-hourglass-half"></i> <b>Rusty.</b> You have not trained ' + h(name.toLowerCase()) + ' for ' + s.idle + ' weeks, so it has lost ' + n0(s.lost) + ' XP so far (1% a week, never more than 30% below its best). Two or more sets in a week stops the rust, and the XP you lose is just what you earn back first.</p>';
    html += '<h4 class="sic-lvh4">What counts</h4><p class="sic-lvp">' + h(hb ? hb.what : 'Every working set for ' + name.toLowerCase() + ' earns XP, and so do sets for lifts that use it as a helper (half a set or a quarter, the same credit as the Muscles view). Warm-ups never count, a drop set counts half, and a new personal best earns that set\'s XP again.') + '</p>' +
      '<button type="button" class="sic-fbtn sic-lvhow" data-lv-how2><i class="fa-solid fa-circle-info"></i> How levels work</button>';
    SIC.modal(SHEET, name, html, { icon: hb ? hb.icon : 'fa-dumbbell' });
    SIC.openModal(SHEET);
  }

  // ------------------------------------------------------------------ how levels work
  function howHtml() {
    var cfg = X.DEF, pt = X.paceTable([8, 12, 15, 20], [10, 30, 50, 70, 90, 99]);
    return '<div class="sic-lvhowtx">' +
      '<p>Levels run from 1 to 99. Every working set earns XP for the muscles it trains, and XP turns into levels. Each level needs a little more than the last: level 10 takes ' + n0(X.xpFor(10)) + ' XP, level 50 takes ' + n0(X.xpFor(50)) + ' and level 99 takes ' + n0(X.xpFor(99)) + '.</p>' +
      '<p>A set is worth more XP as you level up, so you keep moving, but the top levels are a long haul. This is how long one muscle takes at 8, 12, 15 or 20 sets a week:</p>' +
      '<div class="sic-lvtable" role="table"><div class="r head" role="row"><span role="columnheader">Level</span>' + pt.map(function (r) { return '<span role="columnheader">' + r.perWeek + '/wk</span>'; }).join('') + '</div>' +
      [10, 30, 50, 70, 90, 99].map(function (L, i) { return '<div class="r" role="row"><span role="cell"><b>' + L + '</b></span>' + pt.map(function (r) { return '<span role="cell">' + X.fmtTime(r.weeks[i].weeks) + '</span>'; }).join('') + '</div>'; }).join('') + '</div>' +
      '<h4 class="sic-lvh4">What counts</h4><ul>' +
      '<li>Working sets only. Warm-ups never count and a drop set counts half. A set needs at least one rep.</li>' +
      '<li>Helper muscles get part of the credit, exactly as in the Muscles view: the muscle a set is for counts in full, helpers a half or a quarter.</li>' +
      '<li>Past ' + cfg.full + ' sets a week for one muscle each set earns half, and past ' + cfg.half + ' a fifth. More is not always better.</li>' +
      '<li>A new best on a lift (1% better than before, once you have done it a couple of times) earns that set\'s XP again.</li>' +
      '<li>XP drops: when you tick a set a little +XP floats up for what that set is worth. It is only a preview: nothing counts until you finish the workout, and a set you un-tick or a workout you never finish earns nothing.</li>' +
      '<li>Rust: a skill you leave for more than ' + cfg.grace + ' weeks loses 1% of its XP each week, never more than 30% below its best. Two or more sets in a week stops it. You can switch rust off in Settings &gt; Extras &amp; More.</li></ul>' +
      '<h4 class="sic-lvh4">Habit skills</h4><p>They level up on the same table and at the same pace, with 15 units a week as the reference week. Endurance: 10 minutes of cardio is 1. Running: half a mile is 1. Mobility: a stretching or mobility set is 1. Nutrition: a day with your meals logged is 1 and a day on target is 2. Consistency: a workout day is 3, with 10% more for every week in a row with 3 or more workout days (up to double). Consistency never rusts.</p>' +
      '<p class="muted">Everything is worked out from your history each time you look, so nothing is stored: edit or import workouts and the levels follow. In Duo mode each lifter has their own levels (pick them at the top of Analytics). The switches are in Settings &gt; Extras &amp; More.</p></div>';
  }
  function how() { SIC.modal(HOW, 'How levels work', howHtml(), { icon: 'fa-ranking-star' }); SIC.openModal(HOW); }

  // ------------------------------------------------------------------ the Analytics switch
  function view() { return on() && SIC.cfg.get('anView') === 'levels' ? 'levels' : 'muscles'; }
  function sync() {
    var an = $('sicAn'), sw = $('sicAnView'), lv = $('sicLv'), tab = $('tab-analytics'), h2 = tab ? tab.querySelector('h2') : null, v = view();
    if (!an || !tab) return;
    if (h2 && h2Text === null) h2Text = h2.textContent;
    if (!on()) {
      if (sw) sw.remove();
      if (lv) lv.remove();
      an.classList.remove('hidden');
      if (h2 && h2Text !== null) h2.textContent = h2Text;
      return;
    }
    if (!sw) {
      sw = document.createElement('div'); sw.id = 'sicAnView'; sw.className = 'sic-fnav themed-input border'; sw.style.gridTemplateColumns = 'repeat(2,1fr)'; sw.setAttribute('role', 'tablist');
      sw.innerHTML = '<button type="button" role="tab" data-lv-view="muscles" class="seg"><i class="fa-solid fa-chart-pie"></i> Muscles</button><button type="button" role="tab" data-lv-view="levels" class="seg"><i class="fa-solid fa-ranking-star"></i> Levels</button>';
      an.parentNode.insertBefore(sw, an);
      sw.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-lv-view]') : null;
        if (!b) return;
        enter = b.getAttribute('data-lv-view') === 'levels';
        SIC.cfg.set('anView', b.getAttribute('data-lv-view') === 'levels' ? 'levels' : 'muscles');
        sync();
      });
    }
    if (!lv) {
      lv = document.createElement('div'); lv.id = 'sicLv'; lv.className = 'sic-lv space-y-3';
      an.parentNode.insertBefore(lv, an.nextSibling);
      lv.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-lv],[data-lv-how],[data-prt-open]') : null;
        if (!b) return;
        if (b.hasAttribute('data-prt-open')) { if (SIC.prt) SIC.prt.open(); }
        else if (b.hasAttribute('data-lv-how')) how(); else sheet(b.getAttribute('data-lv'));
      });
    }
    sw.querySelectorAll('[data-lv-view]').forEach(function (b) { var a = b.getAttribute('data-lv-view') === v; b.classList.toggle('active', a); b.setAttribute('aria-selected', a ? 'true' : 'false'); });
    an.classList.toggle('hidden', v === 'levels'); lv.classList.toggle('hidden', v !== 'levels');
    if (h2) h2.textContent = v === 'levels' ? 'Levels' : (h2Text || h2.textContent);
    if (v === 'levels') render();
  }
  var _prev = window.renderAnalyticsTab;
  window.renderAnalyticsTab = function () { var r = _prev ? _prev.apply(this, arguments) : undefined; enter = true; try { sync(); } catch (e) { SIC.err(e, 'levels view'); } return r; };
  document.addEventListener('click', function (e) {                         // the "How levels work" button inside the skill window
    var b = e.target && e.target.closest ? e.target.closest('[data-lv-how2]') : null;
    if (b) { SIC.closeModal(SHEET); how(); }
  });

  // ------------------------------------------------------------------ the finish-workout summary
  function ensureBox() {
    var box = $('sicXpBox'), after = $('summaryPRs');
    if (box || !after || !after.parentNode) return box;
    box = document.createElement('div'); box.id = 'sicXpBox'; box.className = 'sic-xpbox hidden';
    after.parentNode.insertBefore(box, after.nextSibling);
    return box;
  }
  function xpBlock(title, color, rows, total) {
    var more = rows.length > 5 ? rows.length - 5 : 0;
    return '<div class="sic-xpgrp"><div class="hd"><span class="who">' + (title ? '<i class="sic-an-dot" style="background:' + color + '"></i>' + h(title) : '<i class="fa-solid fa-bolt"></i> XP earned') + '</span><b>+' + n0(total) + ' XP</b></div>' +
      rows.slice(0, 5).map(function (r) {
        return '<div class="row' + (r.up ? ' up' : '') + '"><i class="sic-an-dot" style="background:' + colorOf(r.id) + '"></i><span class="nm">' + h(r.name) + '</span>' +
          (r.up ? '<em class="lu"><i class="fa-solid fa-arrow-up"></i> Level ' + r.to + '</em>' : '<span class="lv">Lv ' + r.to + '</span>') + '<b>+' + n0(r.xp) + '</b></div>';
      }).join('') + (more ? '<div class="more">and ' + more + ' more skill' + (more === 1 ? '' : 's') + '</div>' : '') + '</div>';
  }
  function summary(rec) {
    var box, hist, before, after, ps, html = '', ups = 0, now;
    if (!on() || SIC.cfg.get('xpSummary') === false || !rec) {               // locked or switched off: the block is never even made
      box = $('sicXpBox'); if (box) { box.classList.add('hidden'); box.innerHTML = ''; }
      return;
    }
    box = ensureBox();
    if (!box) return;
    box.classList.add('hidden'); box.innerHTML = '';
    hist = (appState.history || []).filter(function (r) { return r !== rec; });
    now = Math.max(Date.now(), tsOf(rec));
    ps = (rec.duo || (rec.exercises || []).some(function (e) { return e.partner === 'robin'; })) ? ['batman', 'robin'].filter(function (k) { return (rec.exercises || []).some(function (e) { return (e.partner || 'batman') === k; }); }) : ['all'];
    ps.forEach(function (k) {
      var d, tot = 0;
      before = compute(k, hist, now); after = compute(k, appState.history, now);
      d = X.diff(before, after).filter(function (r) { return X.BYID[r.id].kind === 'muscle' || habitsOn(); });
      d.forEach(function (r) { tot += r.xp; if (r.up) ups++; });
      if (d.length) html += xpBlock(k === 'all' ? '' : partnerName(k), k === 'all' ? '' : partnerColor(k), d, tot);
    });
    if (!html) return;
    box.innerHTML = html; box.classList.remove('hidden');
    if (ups) { try { if ($('summaryIcon') && $('summaryIcon').textContent !== '🏆' && typeof fireConfetti === 'function') fireConfetti(); } catch (e) {} }
  }
  SIC.on('workout:finished', function (rec) { try { summary(rec); } catch (e) { SIC.err(e, 'levels summary'); } });

  // ------------------------------------------------------------------ the secret: /92ishalfof99 unlocks it, "off" (or Settings > Extras & More) puts it away
  function refresh() { try { sync(); } catch (e) { SIC.err(e, 'levels'); } }
  function unlock() { SIC.cfg.set('xpUnlocked', true); SIC.cfg.set('xpOn', true); refresh(); SIC.emit('levels:unlock'); }
  function lock() {
    try { SIC.closeModal(SHEET); SIC.closeModal(HOW); } catch (e) {}
    SIC.cfg.set('xpUnlocked', false); SIC.cfg.set('anView', 'muscles'); cache = null;
    try { var b = $('sicXpBox'); if (b) { b.classList.add('hidden'); b.innerHTML = ''; } } catch (e) {}
    refresh(); SIC.emit('levels:lock');
  }
  if (SIC.console && SIC.console.register) SIC.console.register('92ishalfof99', { usage: '/92ishalfof99', help: 'Levels: the Levels tab in Analytics, XP drops and the XP you earn (/92ishalfof99 off hides them again)', hidden: function () { return !unlocked(); }, run: function (a) {
    if (/^(off|lock)$/i.test(a)) { if (!unlocked()) return 'Levels are not unlocked.'; lock(); return 'Levels hidden again.'; }
    if (unlocked()) return 'Levels are already unlocked. Analytics has the Levels tab, and Settings > Extras & More has the switches. /92ishalfof99 off hides them again.';
    unlock();
    return 'Levels unlocked! Analytics has a new Levels tab, a little +XP floats up when you tick a set (it counts once you finish the workout) and Settings > Extras & More has the switches.';
  } });

  // ------------------------------------------------------------------ settings (Settings > Extras & More, once unlocked)
  SIC.settings.group({ id: 'levels', page: 'extras', title: 'Levels', icon: 'fa-ranking-star', show: unlocked, rows: [
    { key: 'xpOn', type: 'toggle', label: 'Levels', def: true, help: 'Every working set earns XP for the muscles it trains. Your levels are in Analytics &gt; Levels and the XP you earned shows when you finish a workout.', onChange: refresh },
    { key: 'xpDrops', type: 'toggle', label: 'XP drops when I tick a set', def: true, help: 'A little +XP floats up for what the set is worth. It is only a preview: nothing counts until you finish the workout.' },
    { key: 'xpHabits', type: 'toggle', label: 'Habit skills', def: true, help: 'Endurance, Running, Mobility, Nutrition and Consistency level up from your cardio, stretching, food diary and how often you train.', onChange: refresh },
    { key: 'xpSummary', type: 'toggle', label: 'Show XP when I finish a workout', def: true },
    { key: 'xpRust', type: 'toggle', label: 'Rust', def: true, help: 'A skill you leave alone for more than 4 weeks slowly loses XP (1% a week, never below 70% of its best). Switch it off and levels only go up.', onChange: refresh },
    { id: 'xpHow', type: 'button', label: 'How levels work', help: 'What counts, and how long each level takes.', btn: 'Open' },
    { id: 'xpLock', type: 'button', label: 'Hide Levels again', help: 'Takes the Levels tab, the XP drops and these switches away. /92ishalfof99 in the console brings them back.', btn: 'Hide' }
  ] });
  SIC.settings.action('xpHow', function () { if (typeof toggleSettingsModal === 'function' && $('settingsModal') && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); how(); });
  SIC.settings.action('xpLock', function () { lock(); if (typeof toggleSettingsModal === 'function' && $('settingsModal') && !$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); SIC.toast('Levels hidden'); });

  SIC.levels = { compute: compute, render: render, sync: sync, open: sheet, how: how, on: on, view: view, unlocked: unlocked, unlock: unlock, lock: lock, icon: icon, state: function () { return { R: cache }; }, nutritionUnits: nutritionUnits, colorOf: colorOf, rgbOf: rgbOf, inkOn: inkOn, isHabit: isHabit, summary: summary, reduced: reduced };
  SIC.ready(function () { try { sync(); } catch (e) { SIC.err(e, 'levels init'); } });
})();
