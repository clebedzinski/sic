/* SIC 0.22.0: tell Sics about a bug (idea #111).
   "Something's broken: the timer didn't start" and he writes the bug report for you: your words, where you were, the last few things
   you did (tabs, windows, settings pages), how many errors the app logged lately, and a text snapshot of what was on the screen.
   Then the usual review window opens: nothing is sent until you tap Send, and you see every word first.
   If you only say "found a bug", he asks what happened and writes it up from your next message.
   SIC.bugask = { trail, write, ask } and SIC.bugTrail() (added to every bug report) */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, TRAIL = [], WAIT = 0;
  var NAMES = { settingsModal: 'Settings', restTimerModal: 'Rest timers', tempoModal: 'Tempo', summaryModal: 'Workout summary', bugReportModal: 'Bug report', sicNew: 'What\'s new', sicSwap: 'Swap', sicChal: 'Challenges', sicBadges: 'Badges', sicPhotos: 'Progress photos', sicPoster: 'Year poster' };
  function push(what) { TRAIL.push({ t: Date.now(), w: String(what).slice(0, 80) }); if (TRAIL.length > 14) TRAIL.shift(); }
  function nm(id) { return NAMES[id] || String(id).replace(/^sic/, '').replace(/Modal$/, '').replace(/([a-z])([A-Z])/g, '$1 $2') || id; }
  SIC.on('modal:open', function (id) { if (id !== 'sicBugSend') push('opened ' + nm(id)); });
  SIC.on('modal:close', function (id) { if (id !== 'sicBugSend') push('closed ' + nm(id)); });
  SIC.on('coach:asked', function (q) { push('asked Sics: "' + String(q).slice(0, 50) + '"'); });
  SIC.on('workout:finished', function () { push('finished a workout'); });
  SIC.on('swap:done', function (o) { push('swapped ' + o.from + ' for ' + o.to); });
  SIC.ready(function () {
    var st = window.switchTab;
    if (typeof st === 'function' && !st._trail) { window.switchTab = function (t) { push('went to ' + t); return st.apply(this, arguments); }; window.switchTab._trail = 1; }
    document.addEventListener('click', function (e) {                             // which button, by its label (never what you typed)
      var b = e.target.closest ? e.target.closest('button,[role="button"]') : null; if (!b || b.closest('#sicBugSend')) return;
      var l = (b.getAttribute('aria-label') || b.title || b.innerText || '').replace(/\s+/g, ' ').trim(); if (l && l.length < 40 && /[a-z]/i.test(l)) push('tapped "' + l + '"');
    }, true);
  });
  function ago(t) { var s = Math.round((Date.now() - t) / 1000); return s < 60 ? s + ' s ago' : Math.round(s / 60) + ' min ago'; }
  function where() {
    var tab = ''; try { tab = (document.querySelector('[id^="tab-btn-"].active, [id^="tab-btn-"][aria-selected="true"]') || {}).id || ''; tab = tab.replace('tab-btn-', ''); } catch (e) {}
    var open = Array.prototype.filter.call(document.querySelectorAll('.sic-modal:not(.hidden), [id$="Modal"]:not(.hidden)'), function (m) { return m.id && m.id !== 'sicBugSend' && m.id !== 'bugReportModal' && m.offsetParent !== null; }).map(function (m) { return nm(m.id); });
    var pg = ''; try { pg = SIC.settingsHub && SIC.settingsHub.current ? SIC.settingsHub.current() || '' : ''; } catch (e) {}
    return (tab ? 'the ' + tab + ' tab' : 'the app') + (open.length ? ', with ' + open.join(', ') + ' open' : '') + (pg && open.indexOf('Settings') >= 0 ? ' (page: ' + pg + ')' : '');
  }
  function screenText() {                                                         // the headings and buttons on screen, not your numbers or notes
    var seen = {}, out = [];
    Array.prototype.forEach.call(document.querySelectorAll('h1,h2,h3,button,[role="tab"]'), function (el) {
      if (out.length >= 18 || el.closest('#sicBugSend,#bugReportModal,#sicCoach,.sic-co-dock')) return;
      var r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return;
      var t = (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim(); if (!t || t.length > 40 || seen[t] || !/[a-z]/i.test(t)) return;
      seen[t] = 1; out.push(t);
    });
    return out.join(' · ');
  }
  function trail() {
    var errs = 0; try { var cut = Date.now() - 10 * 60000; errs = (SIC.errors || []).filter(function (e) { var t = Date.parse(String(e).slice(0, 24)); return !isFinite(t) || t > cut; }).length; } catch (e) {}
    var steps = TRAIL.slice(-8).map(function (x) { return '  - ' + x.w + ' (' + ago(x.t) + ')'; }).join('\n');
    return '\nWhere: ' + where() + '\nJust before:\n' + (steps || '  (nothing recorded)') + '\nOn screen: ' + (screenText() || '(nothing readable)') + '\nErrors in the last 10 minutes: ' + errs;
  }
  SIC.bugTrail = trail;
  function tidy(t) {
    t = String(t || '').trim().replace(/^(sics|six)[, ]+/i, '').replace(/^(hey|so|um|ok|okay)[, ]+/i, '');
    t = t.replace(/^(i (think )?(found|have|got) a bug|there'?s a bug|bug report|report a bug|report this bug|found a bug|something'?s (wrong|broken))[:,.! -]*/i, '');
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  }
  function write(text) {
    var what = tidy(text); if (what.length < 4) return false;
    if (!/[.!?]$/.test(what)) what += '.';
    if (SIC.bugReview) { SIC.bugReview(what); SIC.emit('bugask:written', { what: what }); return true; }
    return false;
  }
  function ask() { WAIT = Date.now(); return 'What went wrong? Tell me in a sentence (what you tapped, what happened, what you expected) and I\'ll write it up.'; }
  SIC.ready(function () {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    var TRIG = /\b(found a bug|there'?s a bug|i (think i )?(found|have|got) a bug|report (a|this|the) bug|bug report|something'?s (wrong|broken)|(it|the app|sic|this|that) (crashed|froze|keeps crashing|is broken|isn'?t working|doesn'?t work|stopped working)|glitch(ed|ing)?)\b/;
    // (not "pre": with Smart Sics on, its own open_bug_report tool takes this, and the report still gets the trail below)
    add({ id: 'bugwait', re: { test: function (q) { return WAIT && Date.now() - WAIT < 180000 && (/^(never ?mind|nevermind|cancel|forget (it|that)|no|nah|nothing|its fine|it's fine)\b/.test(q) || (q.split(' ').length >= 3 && !TRIG.test(q))); } }, run: function (q, raw) {
      WAIT = 0;
      if (/^(never ?mind|nevermind|cancel|forget (it|that)|no|nah|nothing|its fine|it's fine)\b/.test(q)) return { say: 'Okay. If it happens again, tell me what you tapped and what it did.' };
      var ok = write(raw || q);
      return { say: ok ? 'Got it. Here\'s the report I wrote: your words, where you were, the last few things you tapped. Read it, then Send.' : 'I couldn\'t turn that into a report. Try again in a sentence?' };
    } }, '^');
    add({ id: 'bugask', re: TRIG, run: function (q, raw) {
      var rest = tidy(raw || q);
      if (rest.split(' ').length >= 4) { write(raw || q); return { say: 'Written up. It says where you were and the last few things you tapped. Check it, then Send.' }; }
      return { say: ask() };
    } }, '^');
  });
  // 0.22.0: what Smart Sics should know about this release's features (the manual isn't rebuilt every release)
  if (SIC.ai && SIC.ai.more && SIC.ai.more.persona) SIC.ai.more.persona(function () {
    return 'NEW IN 0.22.0 (you can point people to these): Swap button on each exercise card (or "the bench is taken"): lifts for the same muscle with their equipment, minus what is taken, for today only unless they tick Keep it in my routine. ' +
      'History > Insights: Your year in Iron (Play it = a story of their year; Poster = a tall picture to save, share or print), Challenges (30-day push-ups/squats/plank, 12 workouts in 4 weeks, 100 km in a month; you check in once a day), Badges shelf. ' +
      'Food > Body: Progress photos, private, only on the phone (not in backups). If they report a bug, tell them to say "something\'s broken: <what happened>" and you write the report for them to review and send.';
  });
  SIC.bugask = { trail: trail, write: write, ask: ask, _trail: TRAIL, tidy: tidy };
})();
