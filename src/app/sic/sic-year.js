/* SIC 0.22.0: "Year in Iron" (idea #52) and the poster of your year (idea #119).
   Year in Iron is a story you tap through (the recap player, SIC.guided.story): how much you lifted, how often, your best month,
   your signature lift, your longest run, your records, your day of the week, and a line from Sics. The last slide makes the poster:
   a tall picture in your skin's colours with every training day of the year, the big numbers and your top records, to save, share or print.
   SIC.year = { stats, story, poster, posterUrl } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function hist() { try { return appState.history || []; } catch (e) { return []; } }
  function tsOf(r) { try { var t = typeof historyTs === 'function' ? historyTs(r) : r.ts; return t || 0; } catch (e) { return r && r.ts || 0; } }
  function n(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function fmt(x) { return Math.round(x).toLocaleString('en-US'); }
  function big(x) { return x >= 1e6 ? (Math.round(x / 1e5) / 10) + 'M' : x >= 1e4 ? Math.round(x / 1e3) + 'k' : fmt(x); }
  function monday(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
  function dkey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function pname() { try { var x = partnerName('batman'); return x && x !== 'Batman' ? x : ''; } catch (e) { return ''; } }   // (the Duo name, once you've set one)
  // the year to show: this year, or last year during the first two weeks of January
  function whichYear(now) { var d = new Date(now || Date.now()); return d.getMonth() === 0 && d.getDate() <= 14 ? d.getFullYear() - 1 : d.getFullYear(); }

  function stats(year, p) {
    p = p || 'batman'; year = year || whichYear();
    var a = new Date(year, 0, 1).getTime(), b = new Date(year + 1, 0, 1).getTime();
    var o = { year: year, workouts: 0, sets: 0, reps: 0, volume: 0, prs: [], months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], monthVol: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], wd: [0, 0, 0, 0, 0, 0, 0], days: {}, lifts: {}, heavy: null, first: 0, last: 0, cardioMin: 0, muscles: {} };
    var weeks = {};
    hist().forEach(function (r) {
      var t = tsOf(r); if (!t || t < a || t >= b) return;
      var any = false, vol = 0;
      (r.exercises || []).forEach(function (e) {
        if ((e.partner || 'batman') !== p) return; any = true;
        if (e.pr) o.prs.push({ name: e.exercise, w: n(e.pr.weight), r: n(e.pr.reps), t: t });
        (e.sets || []).forEach(function (s) {
          if (e.muscle === 'CARDIO') { o.cardioMin += n(s.reps); return; }
          if (s.type === 'Warmup' || !(n(s.reps) > 0)) return;
          var v = n(s.weight) * n(s.reps); o.sets++; o.reps += n(s.reps); vol += v;
          o.lifts[e.exercise] = (o.lifts[e.exercise] || 0) + 1;
          o.muscles[e.muscle || 'OTHER'] = (o.muscles[e.muscle || 'OTHER'] || 0) + 1;
          if (!o.heavy || n(s.weight) > o.heavy.w) o.heavy = { name: e.exercise, w: n(s.weight), r: n(s.reps) };
        });
      });
      if (!any) return;
      var d = new Date(t); o.workouts++; o.volume += vol; o.months[d.getMonth()]++; o.monthVol[d.getMonth()] += vol; o.wd[d.getDay()]++;
      o.days[dkey(t)] = (o.days[dkey(t)] || 0) + Math.max(1, vol);
      weeks[monday(t)] = 1;
      if (!o.first || t < o.first) o.first = t; if (t > o.last) o.last = t;
    });
    o.volume = Math.round(o.volume); o.active = Object.keys(o.days).length;
    var bm = 0; o.months.forEach(function (c, i) { if (c > o.months[bm] || (c === o.months[bm] && o.monthVol[i] > o.monthVol[bm])) bm = i; }); o.bestMonth = o.workouts ? bm : -1;
    var sig = null; Object.keys(o.lifts).forEach(function (k) { if (!sig || o.lifts[k] > o.lifts[sig]) sig = k; }); o.signature = sig; o.sigSets = sig ? o.lifts[sig] : 0;
    var bw = 0; o.wd.forEach(function (c, i) { if (c > o.wd[bw]) bw = i; }); o.favDay = o.workouts ? bw : -1;
    var ws = Object.keys(weeks).map(Number).sort(function (x, y) { return x - y; }), run = 0, best = 0, prev = 0;
    ws.forEach(function (w) { run = prev && Math.round((w - prev) / (7 * DAY)) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = w; });
    o.streak = best; o.weeks = ws.length;
    var seen = {}; o.prs.sort(function (x, y) { return y.w * (1 + y.r / 30) - x.w * (1 + x.r / 30); });
    o.top = o.prs.filter(function (x) { if (seen[x.name]) return false; seen[x.name] = 1; return true; }).slice(0, 5);
    o.like = SIC.insight && SIC.insight.like ? SIC.insight.like(o.volume) : '';
    return o;
  }
  function verdict(S) {
    if (S.workouts >= 150) return 'Three workouts a week, all year. I ran the numbers twice. You are, statistically, a problem for barbells.';
    if (S.workouts >= 100) return 'Over a hundred workouts. Most New Year\'s resolutions die by February. Yours apparently moved in.';
    if (S.workouts >= 50) return 'Fifty-plus sessions. That\'s not a phase, that\'s a personality. I approve.';
    if (S.workouts >= 20) return 'A real start. Next year we double it. I\'ll be here, judging lovingly.';
    return 'Every year in iron starts with a few workouts. This one counts. Let\'s make the next one longer.';
  }

  function slides(S) {
    var o = [], nm = pname();
    o.push('<div class="sic-rc-s"><small>' + S.year + '</small><h2>' + (nm ? h(nm) + '\'s ' : 'Your ') + S.year + '<br>in Iron</h2><img src="sic/sics-still.png" alt="" class="sic-rc-sics"><p>I kept count. All year. Tap through.</p></div>');
    o.push('<div class="sic-rc-s"><small>You lifted</small><h2 class="sic-rc-big" data-count="' + S.volume + '">' + fmt(S.volume) + '</h2><p>pounds' + (S.like ? ', ' + h(S.like) : '') + '</p><div class="sic-rc-row"><span><b>' + fmt(S.sets) + '</b> sets</span><span><b>' + fmt(S.reps) + '</b> reps</span></div></div>');
    o.push('<div class="sic-rc-s"><small>You showed up</small><h2 class="sic-rc-big" data-count="' + S.workouts + '">' + S.workouts + '</h2><p>workouts on ' + S.active + ' different days</p>' + bars(S) + '</div>');
    if (S.bestMonth >= 0) o.push('<div class="sic-rc-s"><small>Your best month</small><h2>' + MONTHS[S.bestMonth] + '</h2><p>' + S.months[S.bestMonth] + ' workouts, ' + fmt(S.monthVol[S.bestMonth]) + ' pounds.</p></div>');
    if (S.signature) o.push('<div class="sic-rc-s"><small>Your signature lift</small><h2>' + h(S.signature) + '</h2><p>' + S.sigSets + ' sets of it. We should name a bench after you. Or at least the bench.</p>' + (S.heavy ? '<p class="sic-rc-top">Heaviest set: <b>' + h(S.heavy.name) + '</b> ' + fmt(S.heavy.w) + ' × ' + S.heavy.r + '</p>' : '') + '</div>');
    o.push('<div class="sic-rc-s"><small>Longest run</small><h2 class="sic-rc-big">' + S.streak + '</h2><p>week' + (S.streak === 1 ? '' : 's') + ' in a row with a workout' + (S.favDay >= 0 ? '. Favourite day: <b>' + DAYS[S.favDay] + '</b>.' : '.') + '</p></div>');
    o.push('<div class="sic-rc-s"><small>Records</small>' + (S.prs.length ? '<div class="sic-rc-cup"><i class="fa-solid fa-trophy"></i></div><h2>' + S.prs.length + ' new record' + (S.prs.length === 1 ? '' : 's') + '</h2>' + S.top.slice(0, 3).map(function (x) { return '<p class="sic-rc-pr"><b>' + h(x.name) + '</b> ' + fmt(x.w) + ' × ' + x.r + '</p>'; }).join('') : '<h2>Records next year</h2><p>No records this year. That just means they\'re all still out there.</p>') + '</div>');
    o.push('<div class="sic-rc-s"><small>Sics says</small><img src="sic/sics-still.png" alt="" class="sic-rc-sics"><p class="sic-rc-say">' + h(verdict(S)) + '</p><div class="sic-rc-btns"><button type="button" data-rc="poster"><i class="fa-solid fa-image"></i> Make the poster</button><button type="button" data-rc="done">Done</button></div></div>');
    return o;
  }
  function bars(S) {
    var mx = Math.max.apply(null, S.months.concat([1]));
    return '<div class="sic-yr-bars" aria-hidden="true">' + S.months.map(function (c, i) { return '<i style="height:' + Math.max(4, Math.round(c / mx * 64)) + 'px" title="' + MONTHS[i] + ': ' + c + '"><b>' + MONTHS[i].charAt(0) + '</b></i>'; }).join('') + '</div>';
  }
  function story(o) {
    o = o || {};
    var S = stats(o.year, o.partner);
    if (!S.workouts) { SIC.toast('No workouts logged in ' + S.year + ' yet. Your year in iron starts with the first one.'); return false; }
    SIC.cfg.set('yearSeen', String(S.year));
    SIC.emit('year:story', S);
    return SIC.guided && SIC.guided.story ? SIC.guided.story(slides(S), { id: 'year', label: 'Your year in iron', ms: o.ms || 4200, act: { poster: function () { poster({ year: S.year }); } } }) : false;
  }

  // ------------------------------------------------------------------ the poster (1800 × 2700)
  function css(v, d) { try { var x = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return x || d; } catch (e) { return d; } }
  function loadImg(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function drawPoster(S, img) {
    var W = 1800, H = 2700, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), bg = css('--brand-bg', '#0b0f19'), acc = css('--brand-accent', '#22d3ee'), txt = css('--brand-text', '#f1f5f9'), font = 'system-ui, sans-serif';
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.strokeStyle = acc; x.lineWidth = 10; x.strokeRect(50, 50, W - 100, H - 100);
    x.fillStyle = acc; x.font = '900 64px ' + font; x.fillText(String(S.year), 120, 210);
    x.fillStyle = txt; x.font = '900 170px ' + font; x.fillText('IN IRON', 120, 380);
    var nm = pname(); if (nm) { x.globalAlpha = 0.75; x.font = '800 52px ' + font; x.fillText(nm.toUpperCase(), 120, 460); x.globalAlpha = 1; }
    // every day of the year, a column per week
    var a = new Date(S.year, 0, 1), start = monday(a.getTime()), cell = 26, gap = 4, gx = 120, gy = 540, mx = 1;
    Object.keys(S.days).forEach(function (k) { mx = Math.max(mx, S.days[k]); });
    for (var w = 0; w < 53; w++) for (var d = 0; d < 7; d++) {
      var t = start + (w * 7 + d) * DAY, dt = new Date(t); if (dt.getFullYear() !== S.year) continue;
      var v = S.days[dkey(t)] || 0;
      x.fillStyle = v ? acc : txt; x.globalAlpha = v ? 0.35 + 0.65 * Math.min(1, v / mx) : 0.08;
      x.fillRect(gx + w * (cell + gap), gy + d * (cell + gap), cell, cell);
    }
    x.globalAlpha = 0.6; x.fillStyle = txt; x.font = '700 30px ' + font;
    MONTHS.forEach(function (m, i) { var t = new Date(S.year, i, 1).getTime(), wk = Math.floor((t - start) / (7 * DAY)); x.fillText(m.slice(0, 3).toUpperCase(), gx + wk * (cell + gap), gy + 7 * (cell + gap) + 40); });
    x.globalAlpha = 1;
    // the big numbers
    var tiles = [[fmt(S.workouts), 'WORKOUTS'], [big(S.volume), 'POUNDS LIFTED'], [fmt(S.sets), 'SETS'], [String(S.prs.length), 'RECORDS'], [String(S.streak), 'WEEKS IN A ROW'], [String(S.active), 'TRAINING DAYS']];
    tiles.forEach(function (tl, i) {
      var cx = 120 + (i % 3) * 530, cy = 900 + Math.floor(i / 3) * 290;
      x.fillStyle = txt; x.globalAlpha = 0.07; x.fillRect(cx, cy, 500, 250); x.globalAlpha = 1;
      x.fillStyle = acc; x.font = '900 120px ' + font; x.fillText(tl[0], cx + 30, cy + 140);
      x.fillStyle = txt; x.globalAlpha = 0.75; x.font = '800 34px ' + font; x.fillText(tl[1], cx + 30, cy + 205); x.globalAlpha = 1;
    });
    var y = 1560;
    x.fillStyle = txt; x.font = '800 40px ' + font; x.globalAlpha = 0.7; x.fillText('SIGNATURE LIFT', 120, y); x.globalAlpha = 1;
    x.font = '900 72px ' + font; x.fillText(S.signature || '—', 120, y + 90);
    if (S.bestMonth >= 0) { x.font = '700 40px ' + font; x.globalAlpha = 0.8; x.fillText('Best month: ' + MONTHS[S.bestMonth] + ' (' + S.months[S.bestMonth] + ' workouts)' + (S.favDay >= 0 ? '  ·  Favourite day: ' + DAYS[S.favDay] : ''), 120, y + 160); x.globalAlpha = 1; }
    y += 270;
    x.font = '800 40px ' + font; x.globalAlpha = 0.7; x.fillText('TOP RECORDS', 120, y); x.globalAlpha = 1;
    (S.top.length ? S.top : [{ name: 'Next year', w: 0, r: 0 }]).forEach(function (p, i) {
      x.fillStyle = acc; x.font = '900 48px ' + font; x.fillText(String(i + 1), 120, y + 90 + i * 80);
      x.fillStyle = txt; x.font = '700 48px ' + font; x.fillText(p.name + (p.w ? '  ' + fmt(p.w) + ' × ' + p.r : ''), 190, y + 90 + i * 80);
    });
    if (img) { var ih = 520, iw = ih * img.width / img.height; x.drawImage(img, W - 120 - iw, H - 160 - ih, iw, ih); }
    x.fillStyle = txt; x.font = 'italic 700 40px ' + font;
    var words = ('“' + verdict(S) + '”').split(' '), line = '', ly = H - 330, lines = [];
    words.forEach(function (wd) { var t2 = line ? line + ' ' + wd : wd; if (x.measureText(t2).width > W - 240 - 480) { lines.push(line); line = wd; } else line = t2; }); if (line) lines.push(line);
    ly = H - 170 - lines.length * 54; lines.forEach(function (l) { x.fillText(l, 120, ly); ly += 54; });
    x.globalAlpha = 0.55; x.font = '700 32px ' + font; x.fillText('Strength in Character · Sics, your coach', 120, H - 110); x.globalAlpha = 1;
    return c;
  }
  function posterUrl(o) {
    o = o || {};
    var S = stats(o.year, o.partner);
    return loadImg(SIC.cardArt || 'sic/sics-still.png').then(function (img) {
      var c = drawPoster(S, img), url = null;
      try { url = c.toDataURL('image/png'); } catch (e) { url = null; }
      if (!url) { try { url = drawPoster(S, null).toDataURL('image/png'); } catch (e2) { url = null; } }
      return url;
    });
  }
  function poster(o) {
    o = o || {};
    var yr = o.year || whichYear(), id = 'sicPoster', name = 'SIC-' + yr + '-in-iron.png';
    SIC.modal(id, 'Your ' + yr + ' poster', '<p class="text-xs muted text-center py-6">Drawing it…</p>', { icon: 'fa-image', z: 150 });
    SIC.openModal(id);
    return posterUrl(o).then(function (url) {
      var b = SIC.body(id); if (!b) return null;
      if (!url) { b.innerHTML = '<p class="text-xs muted">The poster could not be drawn here.</p>'; return null; }
      b.innerHTML = '<img src="' + url + '" alt="Your ' + yr + ' in iron poster" class="sic-card-img sic-poster-img"><p class="text-[11px] muted mt-2">Tall (2:3) so it prints well at 8×12 or A4. Save it, then print it from your photos.</p><div class="flex gap-2 mt-3"><button type="button" data-pshare class="flex-1 py-2.5 rounded-xl text-xs font-black themed-accent-bg"><i class="fa-solid fa-share-nodes"></i> Share</button><button type="button" data-psave class="flex-1 py-2.5 rounded-xl text-xs font-black themed-input border"><i class="fa-solid fa-download"></i> Save</button></div>';
      b.querySelector('[data-pshare]').onclick = function () { SIC.life.shareImage(name, url, 'My ' + yr + ' in iron, logged in SIC.'); };
      b.querySelector('[data-psave]').onclick = function () { SIC.life.saveImage(name, url); };
      SIC.emit('year:poster', { year: yr });
      return url;
    });
  }

  // ------------------------------------------------------------------ ways in: Insights card, Sics, December nudge
  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(function (p, card) {
    if (p === 'all') p = 'batman';
    var S = stats(null, p); if (S.workouts < 3) return '';
    var dec = new Date().getMonth() === 11 || S.year < new Date().getFullYear();
    return card(dec ? 'Your ' + S.year + ' in Iron' : 'Your ' + S.year + ' so far', 'fa-calendar-check',
      '<p class="text-xs"><b>' + S.workouts + '</b> workouts, <b>' + big(S.volume) + '</b> lb lifted, <b>' + S.prs.length + '</b> records' + (S.signature ? '. Signature lift: <b>' + h(S.signature) + '</b>' : '') + '.</p>' +
      '<div class="flex gap-2"><button type="button" data-yr="story" class="flex-1 py-2 rounded-lg text-xs font-black themed-accent-bg"><i class="fa-solid fa-play"></i> Play it</button><button type="button" data-yr="poster" class="flex-1 py-2 rounded-lg text-xs font-black themed-input border"><i class="fa-solid fa-image"></i> Poster</button></div>', ' data-ins="year"');
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-yr]') : null; if (!b) return;
    if (b.getAttribute('data-yr') === 'story') story(); else poster();
  });
  SIC.ready(function () {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'yeariron', re: /\b(year in iron|my year|year in review|wrapped|this year so far|how was my year|my \d{4})\b/, run: function () { var S = stats(); return S.workouts ? { say: S.year + ': ' + S.workouts + ' workouts, ' + fmt(S.volume) + ' pounds. Let me show you properly.', fn: function () { story(); } } : { say: 'Nothing logged in ' + S.year + ' yet. Your year in iron starts with the first workout.' }; } }, 'review');
    add({ id: 'yearposter', re: /\b(poster|print (of )?my year|year poster)\b/, run: function () { return { say: 'One poster of your year, coming up. Tall, so it prints well.', fn: function () { poster(); } }; } }, 'review');
    setTimeout(function () {                                                        // December (or early January): he mentions it once
      try {
        var S, now = new Date(); if (!(now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 14))) return;
        S = stats(); if (S.workouts < 10 || SIC.cfg.get('yearSeen') === String(S.year) || SIC.cfg.get('yearNudged') === String(S.year)) return;
        var d = $('sicCoach'); if (!d || d.classList.contains('hidden') || !SIC.coach.say) return;
        SIC.cfg.set('yearNudged', String(S.year));
        SIC.coach.say('Your ' + S.year + ' in Iron is ready. ' + S.workouts + ' workouts. Want to see it?', { quiet: true, chips: [['Show me', 'year in iron']] });
      } catch (e) { SIC.err(e, 'year nudge'); }
    }, 14000);
  });
  SIC.year = { stats: stats, story: story, poster: poster, posterUrl: posterUrl, slides: slides, whichYear: whichYear };
})();
