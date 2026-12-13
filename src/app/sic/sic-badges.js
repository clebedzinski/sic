/* SIC 0.22.0: the achievement gallery (idea #93).
   Pixel-art badges for what you've done: workouts, records, streaks, pounds lifted, early and late sessions, a full-body week,
   challenges, progress photos, Duo, your year in iron. Bronze, silver, gold and platinum. A shelf in History › Insights shows them
   (locked ones as dark outlines with how to get them); new ones pop up with a line from Sics.
   Earned badges live in cfg 'badges' { id: 'YYYY-MM-DD' }; the first time this runs, what you've already earned is put on the shelf quietly.
   SIC.badges = { LIST, check, earned, open, svg } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5;
  // 12 x 12 pixel art: # main colour, + highlight, o dark edge, . empty
  var ART = {
    dumbbell: ['............', '............', '.oo......oo.', 'o##o....o##o', 'o#+oooooo+#o', 'o##++++++##o', 'o##oooooo##o', 'o##o....o##o', '.oo......oo.', '............', '............', '............'],
    trophy: ['..oooooooo..', 'oo#+####+#oo', 'o.o#+###o.o.', 'o.o#####o.o.', '.oo#####oo..', '...o###o....', '....o#o.....', '....o#o.....', '...o###o....', '..o#####o...', '..ooooooo...', '............'],
    flame: ['.....o......', '....o#o.....', '....o#o..o..', '...o##o.o#o.', '..o###oo##o.', '..o##+###o..', '.o##+++##o..', '.o#++++##o..', '.o#++++##o..', '..o####o....', '...oooo.....', '............'],
    mountain: ['............', '......o.....', '.....o+o....', '....o+++o...', '...o##+##o..', '..o##o###o..', '.o##o.o###o.', 'o##o...o###o', 'oooooooooooo', '............', '............', '............'],
    star: ['.....oo.....', '.....o#o....', '....o#+o....', 'oooo#++#oooo', 'o###++++###o', '.o##++++##o.', '..o######o..', '..o##oo##o..', '.o##o..o##o.', '.ooo....ooo.', '............', '............'],
    sun: ['.....o......', '..o..o..o...', '...o###o....', '..o#+++#o...', 'oo#++++#oo..', '..o#+++#o...', '...o###o....', '..o..o..o...', '.....o......', '............', 'oooooooooooo', '............'],
    moon: ['....oooo....', '..oo###o....', '.o###oo.....', '.o##o.......', 'o##o........', 'o##o......+.', 'o##o........', '.o##o.......', '.o###oo..+..', '..oo###o....', '....oooo....', '............'],
    body: ['....oooo....', '....o##o....', '....oooo....', '.oooo##oooo.', 'o##########o', 'o#oo####oo#o', 'ooo.o##o.ooo', '....o##o....', '...o#oo#o...', '...o#oo#o...', '...oo..oo...', '............'],
    flag: ['.o..........', '.ooooooooo..', '.o#+#+#+#o..', '.o+#+#+#+o..', '.o#+#+#+#o..', '.ooooooooo..', '.o..........', '.o..........', '.o..........', '.o..........', 'ooo.........', '............'],
    camera: ['............', '...oooo.....', 'oooo##oooooo', 'o####oo####o', 'o###o++o###o', 'o##o+##+o##o', 'o##o+##+o##o', 'o###o++o###o', 'o####oo####o', 'oooooooooooo', '............', '............'],
    calendar: ['.o..o..o..o.', 'oooooooooooo', 'o##########o', 'oooooooooooo', 'o+.+.+.+.+.o', 'o.+.+.+.+.+o', 'o+.+.+.+.+.o', 'o.+.+.+.+.+o', 'oooooooooooo', '............', '............', '............'],
    pair: ['..oo....oo..', '.o##o..o##o.', '.o##o..o##o.', '..oo....oo..', '.oooo..oooo.', 'o####oo####o', 'o#++##o##++o', 'o####oo####o', 'o####oo####o', '.oooo..oooo.', '............', '............'],
    snow: ['.....o......', '..o..#..o...', '...o.#.o....', '....o#o.....', 'o#####+#####', '....o#o.....', '...o.#.o....', '..o..#..o...', '.....o......', '............', '............', '............'],
    pad: ['............', '..oooooooo..', '.o########o.', 'o##o####+##o', 'oooo###+.+#o', 'o##o####+##o', 'o##########o', '.oo######oo.', '...oooooo...', '............', '............', '............']
  };
  var TIER = { b: ['#cd7f32', '#f0b27a', '#5a3a1a'], s: ['#b8c2cc', '#ffffff', '#4a5560'], g: ['#f5c542', '#fff3b0', '#7a5a00'], p: ['#7fe3f0', '#ffffff', '#1d5a66'] };
  var TNAME = { b: 'Bronze', s: 'Silver', g: 'Gold', p: 'Platinum' };
  var LIST = [
    { id: 'w1', name: 'First rep', art: 'dumbbell', t: 'b', hint: 'Finish your first workout.', test: function (c) { return c.workouts >= 1; } },
    { id: 'w10', name: 'Regular', art: 'dumbbell', t: 's', hint: 'Finish 10 workouts.', test: function (c) { return c.workouts >= 10; } },
    { id: 'w50', name: 'Iron habit', art: 'dumbbell', t: 'g', hint: 'Finish 50 workouts.', test: function (c) { return c.workouts >= 50; } },
    { id: 'w100', name: 'Centurion', art: 'dumbbell', t: 'p', hint: 'Finish 100 workouts.', test: function (c) { return c.workouts >= 100; } },
    { id: 'pr1', name: 'First record', art: 'trophy', t: 'b', hint: 'Set a personal record.', test: function (c) { return c.prs >= 1; } },
    { id: 'pr10', name: 'Record keeper', art: 'trophy', t: 's', hint: 'Set 10 personal records.', test: function (c) { return c.prs >= 10; } },
    { id: 'pr50', name: 'Record breaker', art: 'trophy', t: 'g', hint: 'Set 50 personal records.', test: function (c) { return c.prs >= 50; } },
    { id: 'st3', name: 'On a roll', art: 'flame', t: 'b', hint: 'Train 3 weeks in a row.', test: function (c) { return c.streak >= 3; } },
    { id: 'st8', name: 'Two months straight', art: 'flame', t: 's', hint: 'Train 8 weeks in a row.', test: function (c) { return c.streak >= 8; } },
    { id: 'st26', name: 'Half a year', art: 'flame', t: 'g', hint: 'Train 26 weeks in a row.', test: function (c) { return c.streak >= 26; } },
    { id: 'v100k', name: '100,000 pounds', art: 'mountain', t: 's', hint: 'Lift 100,000 lb in total.', test: function (c) { return c.volume >= 1e5; } },
    { id: 'v1m', name: 'The million', art: 'mountain', t: 'g', hint: 'Lift 1,000,000 lb in total.', test: function (c) { return c.volume >= 1e6; } },
    { id: 's1000', name: 'A thousand sets', art: 'star', t: 's', hint: 'Log 1,000 working sets.', test: function (c) { return c.sets >= 1000; } },
    { id: 'early5', name: 'Early bird', art: 'sun', t: 'b', hint: 'Finish 5 workouts before 8 AM.', test: function (c) { return c.early >= 5; } },
    { id: 'late5', name: 'Night owl', art: 'moon', t: 'b', hint: 'Finish 5 workouts after 9 PM.', test: function (c) { return c.late >= 5; } },
    { id: 'full', name: 'Whole body week', art: 'body', t: 's', hint: 'Train chest, back, shoulders, legs, arms and core in one week.', test: function (c) { return c.fullWeek; } },
    { id: 'chal1', name: 'Finisher', art: 'flag', t: 's', hint: 'Finish a challenge.', test: function (c) { return c.chal >= 1; } },
    { id: 'chal3', name: 'Serial finisher', art: 'flag', t: 'g', hint: 'Finish 3 challenges.', test: function (c) { return c.chal >= 3; } },
    { id: 'photo5', name: 'Photo journal', art: 'camera', t: 'b', hint: 'Save 5 progress photos.', test: function (c) { return c.photos >= 5; } },
    { id: 'duo5', name: 'Better together', art: 'pair', t: 's', hint: 'Finish 5 workouts in Duo mode.', test: function (c) { return c.duo >= 5; } },
    { id: 'season1', name: 'Seasonal', art: 'snow', t: 's', hint: 'Finish a seasonal event (they show up in Challenges).', test: function (c) { return c.season >= 1; } },
    { id: 'year', name: 'Year in Iron', art: 'calendar', t: 'b', hint: 'Watch your year in iron (History › Insights).', test: function (c) { return c.yearSeen; } },
    { id: 'beat1', name: 'Beat Sics', art: 'pad', t: 's', hint: 'Beat one of Sics\'s scores.', secret: true, test: function (c) { return c.beat >= 1; } },
    { id: 'beat5', name: 'Sics is shook', art: 'pad', t: 'g', hint: 'Beat Sics\'s score on 5 games.', secret: true, test: function (c) { return c.beat >= 5; } }
  ];

  function svg(art, tier, locked) {
    var rows = ART[art] || ART.star, c = TIER[tier] || TIER.b, o = '';
    rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) { var ch = r.charAt(x); if (ch === '.') continue; var col = locked ? (ch === 'o' ? 'currentColor' : 'transparent') : ch === '#' ? c[0] : ch === '+' ? c[1] : c[2]; if (col !== 'transparent') o += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + col + '"' + (locked ? ' opacity=".35"' : '') + '/>'; } });
    return '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' + o + '</svg>';
  }
  function n(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function monday(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
  var LEGS = { QUADS: 1, HAMSTRINGS: 1, GLUTES: 1, CALVES: 1 }, ARMS = { BICEPS: 1, TRICEPS: 1, FOREARMS: 1 };
  function ctx() {
    var c = { workouts: 0, prs: 0, sets: 0, volume: 0, early: 0, late: 0, fullWeek: false, duo: 0, streak: 0 }, weeks = {}, wk = {};
    try {
      (appState.history || []).forEach(function (r) {
        var t = typeof historyTs === 'function' ? historyTs(r) : r.ts, mine = (r.exercises || []).filter(function (e) { return (e.partner || 'batman') === 'batman'; });
        if (!mine.length) return;
        c.workouts++; if ((r.exercises || []).some(function (e) { return e.partner === 'robin'; })) c.duo++;
        if (t) { var hr = new Date(t).getHours(); if (hr < 8) c.early++; if (hr >= 21) c.late++; var m = monday(t); weeks[m] = 1; wk[m] = wk[m] || {}; }
        mine.forEach(function (e) {
          if (e.pr) c.prs++;
          if (t) { var g = e.muscle || ''; wk[monday(t)][LEGS[g] ? 'LEGS' : ARMS[g] ? 'ARMS' : g] = 1; }
          if (e.muscle === 'CARDIO') return;
          (e.sets || []).forEach(function (s) { if (s.type === 'Warmup' || !(n(s.reps) > 0)) return; c.sets++; c.volume += n(s.weight) * n(s.reps); });
        });
      });
    } catch (e) { SIC.err(e, 'badges ctx'); }
    c.fullWeek = Object.keys(wk).some(function (k) { var o = wk[k]; return o.CHEST && o.BACK && o.SHOULDERS && o.LEGS && o.ARMS && o.CORE; });
    var ws = Object.keys(weeks).map(Number).sort(function (a, b) { return a - b; }), run = 0, prev = 0;
    ws.forEach(function (w) { run = prev && Math.round((w - prev) / (7 * DAY)) === 1 ? run + 1 : 1; c.streak = Math.max(c.streak, run); prev = w; });
    try { var ch = JSON.parse(localStorage.getItem('sic_chal') || 'null'); c.chal = ch && ch.done ? ch.done.length : 0; c.season = ch && ch.done ? ch.done.filter(function (d) { return /^season-/.test(d.id); }).length : 0; } catch (e) { c.chal = 0; c.season = 0; }
    c.photos = +SIC.cfg.get('photoCount') || 0;
    c.yearSeen = !!SIC.cfg.get('yearSeen');
    try { var hi = SIC.cfg.get('sicsHi') || {}; c.beat = Object.keys(hi).filter(function (k) { return hi[k] && hi[k].beat; }).length; } catch (e) { c.beat = 0; }
    return c;
  }
  function visible(b) { return !b.secret || !!SIC.cfg.get('retroUnlocked'); }
  function earned() { return Object.assign({}, SIC.cfg.get('badges') || {}); }
  // check what's newly earned; quiet: put it on the shelf without a fuss (first run)
  function check(quiet) {
    var have = earned(), c = ctx(), fresh = [], d = SIC.today ? SIC.today() : '';
    LIST.forEach(function (b) { if (!have[b.id] && b.test(c)) { have[b.id] = d; fresh.push(b); } });
    if (!fresh.length) return [];
    SIC.cfg.set('badges', have);
    if (!quiet) { var show = fresh.filter(visible); if (show.length) pop(show); }
    SIC.emit('badges:new', fresh.map(function (b) { return b.id; }));
    return fresh;
  }
  function pop(list, tries) {
    if (document.body.classList.contains('sic-gd-open') && (tries || 0) < 90) { setTimeout(function () { pop(list, (tries || 0) + 1); }, 1000); return; }   // not over a story, a recap or a guided warm-up: after it
    var b = list[list.length - 1], d = document.createElement('div');
    d.className = 'sic-badge-pop'; d.setAttribute('role', 'status');
    d.innerHTML = '<span class="sic-badge-art">' + svg(b.art, b.t) + '</span><span><small>' + (list.length > 1 ? list.length + ' new badges' : 'New badge · ' + TNAME[b.t]) + '</small><b>' + h(b.name) + '</b></span>';
    d.addEventListener('click', function () { d.remove(); open(); });
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.classList.add('in'); });
    setTimeout(function () { d.classList.remove('in'); setTimeout(function () { d.remove(); }, 400); }, 4200);
    try { if (SIC.haptic) SIC.haptic('milestone'); } catch (e) {}
    try { if (SIC.quip) SIC.quip(['New badge: ' + b.name + '. I polished it myself.', b.name + '. On the shelf. Next to the dust I don\'t have.', 'Badge earned: ' + b.name + '. I\'m only slightly jealous.'][Math.floor(Math.random() * 3)]); } catch (e) {}
  }

  // ------------------------------------------------------------------ the shelf
  function shelf(all) {
    var have = earned();
    return '<div class="sic-badges">' + LIST.filter(visible).filter(function (b) { return all || have[b.id]; }).map(function (b) {
      var got = !!have[b.id];
      return '<div class="sic-badge' + (got ? ' got' : '') + '" title="' + h(b.name + (got ? ' · ' + TNAME[b.t] : ' · ' + b.hint)) + '"><span class="sic-badge-art">' + svg(b.art, b.t, !got) + '</span><b>' + h(b.name) + '</b><small>' + (got ? TNAME[b.t] : h(b.hint)) + '</small></div>';
    }).join('') + '</div>';
  }
  function open() {
    check(false);
    var have = earned(), vis = LIST.filter(visible), n2 = vis.filter(function (b) { return have[b.id]; }).length;
    SIC.modal('sicBadges', 'Badges', '<p class="text-xs muted mb-2">' + n2 + ' of ' + vis.length + ' earned.</p>' + shelf(true), { icon: 'fa-medal', z: 140, wide: true });
    SIC.openModal('sicBadges');
    return n2;
  }
  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(function (p, card) {
    if (SIC.cfg.get('badgesOn') === false) return '';
    var have = earned(), vis = LIST.filter(visible), got = vis.filter(function (b) { return have[b.id]; }).sort(function (a, b) { return have[a.id] < have[b.id] ? 1 : -1; });
    return card('Badges', 'fa-medal', '<p class="text-xs">' + got.length + ' of ' + vis.length + ' earned.</p>' +
      (got.length ? '<div class="sic-badge-row">' + got.slice(0, 6).map(function (b) { return '<span class="sic-badge-art" title="' + h(b.name) + '">' + svg(b.art, b.t) + '</span>'; }).join('') + '</div>' : '') +
      '<button type="button" data-bdopen class="w-full py-2 rounded-lg text-xs font-black themed-input border">Open the shelf</button>', ' data-ins="badges"');
  });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-bdopen]')) open(); });
  if (SIC.ai && SIC.ai.more && SIC.ai.more.context) SIC.ai.more.context(function () {
    var have = earned(), vis = LIST.filter(visible), got = vis.filter(function (b) { return have[b.id]; }), next = vis.filter(function (b) { return !have[b.id]; }).slice(0, 3);
    return 'BADGES (History › Insights shelf): ' + got.length + ' of ' + vis.length + ' earned' + (got.length ? ' (' + got.slice(-4).map(function (b) { return b.name; }).join(', ') + ')' : '') + (next.length ? '. Next ones: ' + next.map(function (b) { return b.name + ': ' + b.hint; }).join(' ') : '') + '.';
  });
  ['workout:finished', 'chal:done', 'photos:add', 'year:story', 'retro:over'].forEach(function (ev) { SIC.on(ev, function () { setTimeout(function () { if (SIC.cfg.get('badgesOn') !== false) check(false); }, 1200); }); });
  SIC.ready(function () {
    setTimeout(function () { var first = !SIC.cfg.get('badgesInit'); check(first); if (first) SIC.cfg.set('badgesInit', 1); }, 2500);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'badges', re: /\b(badges?|achievements?|trophies|trophy (room|shelf|case))\b/, run: function () { var have = earned(), vis = LIST.filter(visible), g = vis.filter(function (b) { return have[b.id]; }).length; return { say: g + ' of ' + vis.length + ' badges so far. Here\'s the shelf.', fn: function () { open(); } }; } }, 'review');
  });
  SIC.settings.group({ id: 'badges22', page: 'coaching', title: 'Badges', icon: 'fa-medal', rows: [
    { key: 'badgesOn', type: 'toggle', label: 'Badges', def: true, help: 'Pixel badges for workouts, records, streaks, pounds lifted, challenges and more. New ones pop up for a moment; the shelf is in History › Insights.' },
    { id: 'badgesOpen', type: 'button', label: 'Your badges', btn: 'Open' }
  ] });
  SIC.settings.action('badgesOpen', function () { open(); });
  SIC.badges = { LIST: LIST, check: check, earned: earned, open: open, svg: svg, ctx: ctx };
})();
