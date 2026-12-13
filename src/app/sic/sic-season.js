/* SIC 0.24.0: seasonal events (idea #94).
   Limited-time challenges that show up in Challenges only while they're on, count your log by themselves from the first day of the
   event (even if you join late), and Sics announces each one once:
     Snowball (Dec 1 - Jan 6): every pound you lift rolls it bigger; the goal is sized from your own recent training
     Resolution keeper (Jan 7 - Feb 14): 16 workouts      Spring records (Mar 20 - Apr 30): 5 new personal records
     Summer of iron (Jun 21 - Aug 15): 24 workouts         Zombie run (Oct 1 - Oct 31): 12 workouts before the horde arrives
   Finishing one earns the Seasonal badge. Ids carry the year (season-snow-2026), so every year is a new event.
   SIC.events = { EVENTS, live, register, announce }  (SIC.season is the 0.17.0 seasons-and-hats one in sic-persona.js) */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.chal) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5;
  var EVENTS = [
    { key: 'snow', name: 'The Snowball', from: [12, 1], to: [1, 6], icon: 'fa-snowflake', auto: 'volume', unit: 'lb', visual: 'snowball', how: 'Every pound you lift rolls it bigger.', blurb: 'Winter event: every pound you lift between December 1 and January 6 rolls the snowball bigger. Sized from your own training.', say: 'Winter event: the Snowball. Every pound you lift until January 6 rolls it bigger. Want in?' },
    { key: 'resolve', name: 'Resolution keeper', from: [1, 7], to: [2, 14], icon: 'fa-calendar-check', auto: 'workouts', unit: 'workouts', goal: 16, how: 'Finished workouts count by themselves.', blurb: '16 workouts between January 7 and Valentine\'s Day. Most resolutions are gone by February. Not yours.', say: 'New event: Resolution keeper. 16 workouts by Valentine\'s Day. Most resolutions die in February. Shall we?' },
    { key: 'spring', name: 'Spring records', from: [3, 20], to: [4, 30], icon: 'fa-seedling', auto: 'prs', unit: 'records', goal: 5, how: 'New personal records count by themselves.', blurb: 'Set 5 new personal records between the first day of spring and the end of April.', say: 'Spring event: five new records by the end of April. Things grow in spring. Your numbers, for instance.' },
    { key: 'summer', name: 'Summer of iron', from: [6, 21], to: [8, 15], icon: 'fa-sun', auto: 'workouts', unit: 'workouts', goal: 24, how: 'Finished workouts count by themselves.', blurb: '24 workouts between the longest day and mid-August. The beach can wait.', say: 'Summer event: 24 workouts by mid-August. The pool can wait. It\'s water. It\'ll still be wet.' },
    { key: 'zombie', name: 'Zombie run', from: [10, 1], to: [10, 31], icon: 'fa-skull', auto: 'workouts', unit: 'workouts', goal: 12, how: 'Every workout keeps you ahead of the horde.', blurb: '12 workouts in October. The horde arrives on Halloween. Be fit enough to outrun it.', say: 'October event: the Zombie run. 12 workouts before Halloween, or the horde catches you. I\'ll be fine. I\'m mostly metal.' }
  ];
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function span(ev, y) { var a = new Date(y, ev.from[0] - 1, ev.from[1]), wrap = ev.to[0] < ev.from[0], b = new Date(wrap ? y + 1 : y, ev.to[0] - 1, ev.to[1]); return { a: a, b: b, days: Math.round((b - a) / DAY) + 1, year: y }; }
  // the event on today (or on a given date), with its dates for this year
  function live(now) {
    var d = now ? new Date(now) : new Date(), t = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), out = null;
    EVENTS.forEach(function (ev) { [d.getFullYear() - 1, d.getFullYear()].forEach(function (y) { var s = span(ev, y); if (t >= s.a.getTime() && t <= s.b.getTime()) out = { ev: ev, span: s, id: 'season-' + ev.key + '-' + y }; }); });
    return out;
  }
  function weeklyVolume(before) {                                                 // your average week over the 8 weeks before the event
    var a = before - 56 * DAY, v = 0;
    try { (appState.history || []).forEach(function (r) { var t = typeof historyTs === 'function' ? historyTs(r) : r.ts; if (!t || t < a || t >= before) return; (r.exercises || []).forEach(function (e) { if ((e.partner || 'batman') !== 'batman' || e.muscle === 'CARDIO') return; (e.sets || []).forEach(function (s) { if (s.type !== 'Warmup') v += (parseFloat(s.weight) || 0) * (parseFloat(s.reps) || 0); }); }); }); } catch (e) {}
    return v / 8;
  }
  function goalFor(ev, s) {
    if (ev.auto !== 'volume') return ev.goal;
    var w = weeklyVolume(s.a.getTime()), g = w > 0 ? w * (s.days / 7) * 0.8 : 60000;   // 80% of your usual for the length of the event
    return Math.max(20000, Math.round(g / 5000) * 5000);
  }
  // put today's event into the challenge catalog (Challenges shows it only while it's on)
  function register(now) {
    var L = live(now), C = SIC.chal.CATALOG;
    for (var i = C.length - 1; i >= 0; i--) if (C[i].season && (!L || C[i].id !== L.id)) C[i].live = false;
    if (!L) return null;
    var c = C.filter(function (x) { return x.id === L.id; })[0];
    if (!c) {
      var st = SIC.chal.state(), had = st.active.concat(st.done).filter(function (x) { return x.id === L.id; })[0], ev = L.ev;
      c = { id: L.id, season: ev.key, name: ev.name, icon: ev.icon, unit: ev.unit, kind: 'total', auto: ev.auto, visual: ev.visual, how: ev.how, blurb: ev.blurb, days: L.span.days, startDate: ymd(L.span.a), goal: goalFor(ev, L.span) };
      if (had && had.goal) c.goal = had.goal;                                         // the goal you joined with stays put
      C.push(c);
    }
    c.live = true;
    return c;
  }
  function announce() {
    var c = register(); if (!c || SIC.cfg.get('seasonOn') === false || SIC.cfg.get('seasonSaid') === c.id) return false;
    var st = SIC.chal.state(); if (st.active.concat(st.done).some(function (x) { return x.id === c.id; })) { SIC.cfg.set('seasonSaid', c.id); return false; }
    var d = $('sicCoach'); if (!d || d.classList.contains('hidden') || !SIC.coach || !SIC.coach.say) return false;
    SIC.cfg.set('seasonSaid', c.id);
    var ev = EVENTS.filter(function (e) { return e.key === c.season; })[0];
    SIC.coach.say(ev.say, { quiet: true, chips: [['Count me in', 'join the event'], ['Show me', 'my challenges']] });
    return true;
  }
  // keep the joined goal on the stored challenge (the catalog is rebuilt every start)
  SIC.on('chal:start', function (o) { var c = SIC.chal.CATALOG.filter(function (x) { return x.id === o.id && x.season; })[0]; if (!c) return; try { var s = JSON.parse(localStorage.getItem('sic_chal')); s.active.forEach(function (a) { if (a.id === c.id) a.goal = c.goal; }); localStorage.setItem('sic_chal', JSON.stringify(s)); } catch (e) {} });

  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(function (p, card) {
    var c = register(); if (!c || SIC.cfg.get('seasonOn') === false) return '';
    var st = SIC.chal.state(), a = st.active.filter(function (x) { return x.id === c.id; })[0], done = st.done.some(function (x) { return x.id === c.id; });
    var end = new Date(c.startDate); end = new Date(new Date(c.startDate.replace(/-/g, '/')).getTime() + (c.days - 1) * DAY);
    var pr = a ? SIC.chal.progress(a) : null;
    return card(c.name, c.icon, '<p class="text-xs">' + (done ? 'Done. See you at the next one.' : pr ? Math.round(pr.got).toLocaleString('en-US') + ' of ' + Math.round(pr.of).toLocaleString('en-US') + ' ' + h(c.unit) + ', ' + pr.left + ' days left.' : h(c.blurb)) + '</p><p class="text-[10px] muted">Until ' + end.toLocaleDateString(undefined, { month: 'long', day: 'numeric' }) + '.</p>' +
      (done ? '' : '<button type="button" data-' + (a ? 'chopen' : 'sejoin') + ' class="w-full py-2 rounded-lg text-xs font-black ' + (a ? 'themed-input border' : 'themed-accent-bg') + '">' + (a ? 'Open' : 'Count me in') + '</button>'), ' data-ins="season"');
  });
  function join() { var c = register(); if (!c) return null; SIC.chal.start(c.id); SIC.chal.sweep(); return c; }
  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-sejoin]') : null; if (!b) return; var c = join(); if (c) { SIC.toast(c.name + ': you\'re in. ' + c.how); SIC.chal.open(); } });
  SIC.ready(function () {
    register();
    setTimeout(announce, 20000);
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    add({ id: 'season', re: /\b(join the event|count me in|start the snowball|(the |this )?(snowball|zombie run|resolution keeper|spring records|summer of iron)|seasonal event|what('?s| is) the event)\b/, run: function (q) {
      var c = register(); if (!c) return { say: 'No event on right now. The next one: ' + nextName() + '.' };
      var st = SIC.chal.state(), on = st.active.some(function (x) { return x.id === c.id; });
      if (/join|count me in|start/.test(q) && !on) { join(); return { say: c.name + ': you\'re in. ' + c.how + ' It counts from the first day of the event.', fn: function () { SIC.chal.open(); } }; }
      return { say: c.name + (on ? ': you\'re in it. Here\'s where you stand.' : ': ' + c.blurb), fn: function () { SIC.chal.open(); } };
    } }, 'review');
  });
  function nextName(now) {
    var d = now ? new Date(now) : new Date(), best = null;
    EVENTS.forEach(function (ev) { [d.getFullYear(), d.getFullYear() + 1].forEach(function (y) { var s = span(ev, y); if (s.a > d && (!best || s.a < best.a)) best = { a: s.a, ev: ev }; }); });
    return best ? best.ev.name + ' on ' + best.a.toLocaleDateString(undefined, { month: 'long', day: 'numeric' }) : 'soon';
  }
  SIC.settings.group({ id: 'chal22', rows: [
    { key: 'seasonOn', type: 'toggle', label: 'Seasonal events', def: true, help: 'The Snowball in winter, Resolution keeper in January, Spring records, Summer of iron and the Zombie run in October. Each shows up in Challenges only while it\'s on, and Sics mentions it once.' }
  ] });
  SIC.events = { EVENTS: EVENTS, live: live, register: register, announce: announce, join: join, next: nextName, goalFor: goalFor };
})();
