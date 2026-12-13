/* ============================================================================================
   SIC body figure (v0.20.0, wave 3)
     #51 muscle heat map: a front and back figure that glows by how many sets each muscle got in the last 7 days
         (main muscle a full set, helpers half, the same counting as Analytics). It is a card in History › Insights.
     #78 soreness map: "Sore somewhere?" at the top of the Log opens the figure; tap where you're sore (it wears off after
         two days, or tap again). Exercises that mainly work a sore muscle get a Sore badge, and their Next suggestion
         drops to 80% for today. Telling Sics "my quads are sore" does the same.
   SIC.bodymap { svg(values, o), weekly(p), sore(), setSore(group, on), soreFor(name, muscle), openSore() }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, MU = window.SICMU; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DAY = 864e5, SORE_MS = 2 * DAY;
  SIC.cfg.def('soreMap', {}); SIC.cfg.def('soreAsk', true); SIC.cfg.def('bodyMap', true);
  var NAME = { CHEST: 'chest', BACK: 'back', SHOULDERS: 'shoulders', BICEPS: 'biceps', TRICEPS: 'triceps', FOREARMS: 'forearms', QUADS: 'quads', HAMSTRINGS: 'hamstrings', GLUTES: 'glutes', CALVES: 'calves', CORE: 'abs' };
  var GROUPS = Object.keys(NAME);

  // ------------------------------------------------------------------ the drawing: [group, side ('f' front, 'b' back), left-half shape]; the right half is mirrored
  var SHAPES = [
    ['SHOULDERS', 'f', '<ellipse cx="29" cy="45" rx="9" ry="8"/>'], ['CHEST', 'f', '<path d="M50 41Q39 38 33 46Q33 60 50 62Z"/>'],
    ['BICEPS', 'f', '<ellipse cx="24.5" cy="65" rx="5.6" ry="11.5"/>'], ['FOREARMS', 'f', '<ellipse cx="20.5" cy="92" rx="4.8" ry="13" transform="rotate(8 20.5 92)"/>'],
    ['CORE', 'f', '<path d="M43 64h7v38h-4q-3 0-3-3Z"/><path d="M36.5 64.5 41 66v34l-3-2q-3.5-16-1.5-33.5Z"/>'],
    ['QUADS', 'f', '<path d="M37 108Q32.5 134 37 160h11q2-25 1-50Z"/>'], ['CALVES', 'f', '<ellipse cx="41.5" cy="185" rx="4.6" ry="15"/>'],
    ['BACK', 'b', '<path d="M50 31 38.5 40 50 57Z"/><path d="M38 47Q31.5 66 40 86l9.5-6V58Z"/><path d="M44 83h6v18h-3q-3 0-3-3Z"/>'],
    ['SHOULDERS', 'b', '<ellipse cx="29" cy="45" rx="9" ry="8"/>'], ['TRICEPS', 'b', '<ellipse cx="24.5" cy="65" rx="5.6" ry="11.5"/>'],
    ['FOREARMS', 'b', '<ellipse cx="20.5" cy="92" rx="4.8" ry="13" transform="rotate(8 20.5 92)"/>'], ['GLUTES', 'b', '<ellipse cx="42.5" cy="111" rx="8" ry="9"/>'],
    ['HAMSTRINGS', 'b', '<path d="M37 122Q33.5 140 37.5 158H48q2-18 1-36Z"/>'], ['CALVES', 'b', '<ellipse cx="41.5" cy="180" rx="5.8" ry="14"/>']
  ];
  var SIL = '<circle cx="50" cy="17" r="11.5"/><rect x="45" y="27" width="10" height="9" rx="3"/>' +
    '<path d="M31 37Q50 30 69 37l6 6 4 22 5 26 3 20-6 1-6-20-4-22-2 6q-3 18-1 30l3 50 1 30h-10l-3-28-2-30h-1l-2 30-3 28H38l1-30 3-50q2-12-1-30l-2-6-4 22-6 20-6-1 3-20 5-26 4-22Z"/>';
  function side(s, vals, o) {
    var out = '';
    SHAPES.forEach(function (x) {
      if (x[1] !== s) return;
      var g = x[0], v = Math.max(0, Math.min(1, +vals[g] || 0)), sore = o.sore && o.sore[g];
      var a = ' data-mu="' + g + '" class="sic-bd-m' + (sore ? ' sore' : '') + '" style="fill-opacity:' + (sore ? .9 : (0.1 + 0.9 * v).toFixed(2)) + '"' + (o.tap ? ' role="button" tabindex="0" aria-label="' + NAME[g] + '"' : '') + '><title>' + h((o.title && o.title(g)) || NAME[g]) + '</title>';
      out += '<g' + a + x[2] + '<g transform="translate(100 0) scale(-1 1)">' + x[2] + '</g></g>';
    });
    return '<g class="sic-bd-sil">' + SIL + '</g>' + out;
  }
  function svg(vals, o) {
    o = o || {}; vals = vals || {};
    return '<svg class="sic-bd' + (o.tap ? ' tap' : '') + '" viewBox="0 0 210 226" role="img" aria-label="' + h(o.label || 'Body figure, front and back') + '">' +
      '<g>' + side('f', vals, o) + '</g><g transform="translate(110 0)">' + side('b', vals, o) + '</g>' +
      '<text x="50" y="224" class="sic-bd-t">Front</text><text x="160" y="224" class="sic-bd-t">Back</text></svg>';
  }

  // ------------------------------------------------------------------ #51 sets per muscle in the last 7 days
  function hist() { try { return appState.history || []; } catch (e) { return []; } }
  function groupsOf(name, label, helpers) {                                       // { GROUP: share of one set }
    var out = {}, r = null;
    try { r = MU && MU.resolve ? MU.resolve(name, label) : null; } catch (e) { r = null; }
    if (r) {
      (r.main || []).forEach(function (m) { if (NAME[m.g]) out[m.g] = (out[m.g] || 0) + (m.w || 1); });
      if (helpers) (r.help || []).forEach(function (m) { if (NAME[m.g]) out[m.g] = (out[m.g] || 0) + (m.w || 0.5); });
    } else if (NAME[label]) out[label] = 1;
    return out;
  }
  function weekly(p, now) {
    p = p || 'batman'; now = now || Date.now();
    var sets = {}, since = now - 7 * DAY;
    GROUPS.forEach(function (g) { sets[g] = 0; });
    hist().forEach(function (rec) {
      var ts = rec.ts || Date.parse(rec.date) || 0; if (ts < since || ts > now + DAY) return;
      (rec.exercises || []).forEach(function (e) {
        if (p !== 'all' && (e.partner || 'batman') !== p) return;
        if (e.muscle === 'CARDIO') return;
        var n = (e.sets || []).filter(function (s) { return s.type !== 'Warmup' && parseInt(s.reps, 10) > 0; }).length; if (!n) return;
        var g = groupsOf(e.exercise, e.muscle, true); Object.keys(g).forEach(function (k) { sets[k] += n * g[k]; });
      });
    });
    Object.keys(sets).forEach(function (k) { sets[k] = Math.round(sets[k] * 10) / 10; });
    return sets;
  }
  function of(rec, p) {                                                          // sets per muscle in one workout (the recap's figure)
    var sets = {}; GROUPS.forEach(function (g) { sets[g] = 0; });
    (rec && rec.exercises || []).forEach(function (e) {
      if ((p && p !== 'all' && (e.partner || 'batman') !== p) || e.muscle === 'CARDIO') return;
      var n = (e.sets || []).filter(function (s) { return s.type !== 'Warmup' && parseInt(s.reps, 10) > 0; }).length; if (!n) return;
      var g = groupsOf(e.exercise, e.muscle, true); Object.keys(g).forEach(function (k) { sets[k] += n * g[k]; });
    });
    return sets;
  }
  function heat(sets, full) { var v = {}; full = full || 12; Object.keys(sets).forEach(function (g) { v[g] = Math.min(1, sets[g] / full); }); return v; }   // 12 sets a week reads as full

  // ------------------------------------------------------------------ #78 soreness
  function sore() {
    var m = SIC.cfg.get('soreMap') || {}, out = {}, now = Date.now();
    Object.keys(m).forEach(function (g) { if (NAME[g] && now - m[g] < SORE_MS) out[g] = m[g]; });
    return out;
  }
  function setSore(g, on) {
    if (!NAME[g]) return false;
    var m = Object.assign({}, sore());
    if (on === undefined) on = !m[g];
    if (on) m[g] = Date.now(); else delete m[g];
    SIC.cfg.set('soreMap', m);
    try { renderExercises(); } catch (e) {}
    SIC.emit('body:sore', { group: g, on: !!on });
    return !!on;
  }
  function soreFor(name, label) {                                                // the sore muscles this exercise mainly works
    var s = sore(); if (!Object.keys(s).length) return [];
    var g = groupsOf(name, label, false);
    return Object.keys(g).filter(function (k) { return s[k] && g[k] >= 0.5; });
  }
  function listWords(a) { a = a.map(function (g) { return NAME[g]; }); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

  function bar() {
    if (!$('exerciseCardsContainer')) return;
    if (SIC.cfg.get('soreAsk') === false) { SIC.toolChip('data-sorechip', ''); return; }
    var s = Object.keys(sore());
    SIC.toolChip('data-sorechip', s.length
      ? '<span data-sorechip class="sic-tchip sic-sore-on"><button type="button" data-soreopen><i class="fa-solid fa-bandage"></i> Sore: ' + h(listWords(s)) + '</button><button type="button" data-soreclear class="sic-sore-x" aria-label="Not sore any more">×</button></span>'
      : '<button type="button" data-sorechip data-soreopen class="sic-tchip sic-sore-ask"><i class="fa-solid fa-person"></i> Sore?</button>');
  }

  function badges() {
    var p = 0;
    document.querySelectorAll('#exerciseCardsContainer .sic-addset').forEach(function (b) {
      var x = b.querySelector('[data-sorebadge]'); if (x) x.remove();
      var ab = b.querySelector('button[onclick^="addSet("]'), m = ab && /addSet\((\d+)\)/.exec(ab.getAttribute('onclick') || ''); if (!m) return;
      var ex; try { ex = appState.routines[appState.activeRoutineId].days[appState.activeDay][+m[1]]; } catch (e) { ex = null; }
      if (!ex) return;
      var s = soreFor(ex.name, ex.muscle); if (!s.length) return;
      var t = document.createElement('span'); t.setAttribute('data-sorebadge', ''); t.className = 'sic-sorebadge'; t.textContent = 'Sore: ' + listWords(s); p++;
      b.appendChild(t);
    });
    return p;
  }
  function openSore() {
    var id = 'sicSoreM';
    function paint() {
      var s = sore(), box = $(id) && $(id).querySelector('[data-sorefig]'); if (!box) return;
      box.innerHTML = svg({}, { sore: s, tap: true, label: 'Tap where you are sore' });
      var k = Object.keys(s), t = $(id).querySelector('[data-soretxt]');
      if (t) t.textContent = k.length ? 'Sore: ' + listWords(k) + '. Exercises that mainly work ' + (k.length > 1 ? 'them' : 'it') + ' go lighter today.' : 'Tap a muscle. Tap it again if it\'s fine.';
    }
    SIC.modal(id, 'Where are you sore?', '<div class="space-y-2 text-center"><div data-sorefig class="sic-bd-box"></div><p data-soretxt class="text-xs muted"></p><p class="text-[10px] muted">It wears off by itself after two days.</p><button type="button" class="themed-accent-bg font-black text-sm rounded-xl px-6 py-2" data-soredone>Done</button></div>');
    SIC.openModal(id); paint();
    var M = $(id);
    M.onclick = function (e) {
      var g = e.target.closest ? e.target.closest('[data-mu]') : null;
      if (g) { setSore(g.getAttribute('data-mu')); paint(); SIC.haptic && SIC.haptic('tick'); return; }
      if (e.target.closest && e.target.closest('[data-soredone]')) { SIC.closeModal(id); said(); }
    };
    M.onkeydown = function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('data-mu')) { e.preventDefault(); setSore(e.target.getAttribute('data-mu')); paint(); } };
  }
  var SAID = '';
  function said() {                                                              // Sics says what he did about it, once per change
    var k = Object.keys(sore()).sort().join(); if (!k || k === SAID) return; SAID = k;
    var n = 0; try { appState.routines[appState.activeRoutineId].days[appState.activeDay].forEach(function (ex) { if (soreFor(ex.name, ex.muscle).length) n++; }); } catch (e) {}
    if (SIC.quip) SIC.quip('Sore ' + listWords(k.split(',')) + '. ' + (n ? n + ' of today\'s exercises go lighter; I marked them. Sore isn\'t injured, so move, just don\'t chase numbers.' : 'Nothing today leans on ' + (k.indexOf(',') > 0 ? 'them' : 'it') + '. Good timing.'));
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-soreopen],[data-soreclear],[data-sorebadge]') : null; if (!t) return;
    e.preventDefault();
    if (t.hasAttribute('data-soreclear')) { SIC.cfg.set('soreMap', {}); try { renderExercises(); } catch (x) {} SIC.toast('Not sore any more. Full weights again.'); }
    else openSore();
  });
  var _re = window.renderExercises;
  if (typeof _re === 'function') window.renderExercises = function () { var r = _re.apply(this, arguments); try { bar(); badges(); } catch (e) { SIC.err(e, 'sore'); } return r; };

  // ------------------------------------------------------------------ Insights card, Sics, settings
  if (SIC.insight && SIC.insight.addCard) SIC.insight.addCard(function (p, card) {
    if (SIC.cfg.get('bodyMap') === false) return '';
    var S = weekly(p), tot = GROUPS.reduce(function (a, g) { return a + S[g]; }, 0); if (!tot) return '';
    var main = ['CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'QUADS', 'HAMSTRINGS', 'GLUTES', 'CALVES', 'CORE'], hi = main.slice().sort(function (a, b) { return S[b] - S[a]; }), lo = hi.slice().reverse();
    return card('Your body this week', 'fa-person', '<div class="sic-bd-box" data-bodymap>' + svg(heat(S), { title: function (g) { return NAME[g] + ': ' + S[g] + ' sets'; }, label: 'Sets per muscle in the last 7 days' }) + '</div>' +
      '<div class="sic-bd-leg"><span>0</span><i></i><span>12+ sets</span></div>' +
      '<p class="text-xs">Most: <b>' + h(NAME[hi[0]]) + '</b> (' + S[hi[0]] + ' sets). Least: <b>' + h(NAME[lo[0]]) + '</b> (' + S[lo[0]] + ').</p><p class="text-[10px] muted">The last 7 days. Helper muscles count half a set, like in Analytics.</p>', ' data-ins="body"');
  });
  document.addEventListener('click', function (e) {
    var g = e.target.closest ? e.target.closest('[data-bodymap] [data-mu]') : null; if (!g) return;
    var p = 'batman'; try { p = (document.querySelector('[data-insw] .on') || {}).getAttribute ? document.querySelector('[data-insw] .on').getAttribute('data-who') : 'batman'; } catch (x) {}
    var k = g.getAttribute('data-mu'); SIC.toast(NAME[k].charAt(0).toUpperCase() + NAME[k].slice(1) + ': ' + weekly(p)[k] + ' sets in the last 7 days.');
  });
  if (SIC.ai && SIC.ai.more && SIC.ai.more.context) SIC.ai.more.context(function () {
    var s = Object.keys(sore()); return s.length ? 'SORE TODAY (they told you; it wears off after two days): ' + listWords(s) + '. Exercises that mainly work those are marked and suggested at 80%.' : '';
  });
  var WORD = { chest: ['CHEST'], pecs: ['CHEST'], back: ['BACK'], lats: ['BACK'], traps: ['BACK'], shoulder: ['SHOULDERS'], shoulders: ['SHOULDERS'], delts: ['SHOULDERS'], biceps: ['BICEPS'], bis: ['BICEPS'], triceps: ['TRICEPS'], tris: ['TRICEPS'], forearms: ['FOREARMS'], quads: ['QUADS'], quad: ['QUADS'], hamstrings: ['HAMSTRINGS'], hammies: ['HAMSTRINGS'], glutes: ['GLUTES'], butt: ['GLUTES'], calves: ['CALVES'], abs: ['CORE'], core: ['CORE'], legs: ['QUADS', 'HAMSTRINGS', 'GLUTES'], arms: ['BICEPS', 'TRICEPS'] };
  function ready() {
    var C = SIC.coach, add = C && C.addIntent; if (!add) return;
    var KW = Object.keys(WORD).join('|');
    add({ id: 'sore', re: new RegExp('\\b(' + KW + ')\\b(?:(?:,| and) (?:my )?(?:' + KW + ')\\b)*.{0,14}\\b(sore|aching|achy|tight|wrecked|destroyed|killing me|doms)\\b|\\b(sore|doms)\\b.{0,8}\\b(' + KW + ')\\b'), run: function (q) {
      var hit = []; String(q).toLowerCase().replace(new RegExp('\\b(' + KW + ')\\b', 'g'), function (w) { WORD[w].forEach(function (g) { if (hit.indexOf(g) < 0) hit.push(g); }); return w; });
      if (!hit.length) return { say: 'Where? Tap Sore somewhere? on the Log and point at it.' };
      var m = Object.assign({}, sore()); hit.forEach(function (g) { m[g] = Date.now(); }); SIC.cfg.set('soreMap', m); try { renderExercises(); } catch (e) {}
      var n = 0; try { appState.routines[appState.activeRoutineId].days[appState.activeDay].forEach(function (ex) { if (soreFor(ex.name, ex.muscle).length) n++; }); } catch (e) {}
      SAID = Object.keys(sore()).sort().join();
      return { say: 'Noted: sore ' + listWords(hit) + ' for the next two days. ' + (n ? n + ' of today\'s exercises go to 80%; they\'re marked.' : 'Nothing today leans on it much.'), chips: [['Show me', 'where am i sore']] };
    } }, 'help');
    add({ id: 'soreshow', re: /\b(where am i sore|soreness map|sore map|mark (a )?sore)\b/, run: function () { setTimeout(openSore, 300); return { say: 'Tap where it hurts. Gently. I\'m a robot, not a physio.' }; } }, 'help');
  }
  setTimeout(ready, 0);
  SIC.settings.group({ id: 'body20', page: 'workout', title: 'Body figure', icon: 'fa-person', rows: [
    { key: 'soreAsk', type: 'toggle', label: 'Sore somewhere? on the Log', def: true, help: 'A button at the top of the Log: tap where you\'re sore and the exercises that mainly work it are marked and suggested at 80% for two days.', onChange: function () { try { renderExercises(); } catch (e) {} } },
    { key: 'bodyMap', type: 'toggle', label: 'Body heat map in Insights', def: true, help: 'A front and back figure in History › Insights that glows by how many sets each muscle got in the last 7 days.' }
  ] });

  SIC.bodymap = { svg: svg, weekly: weekly, of: of, heat: heat, sore: sore, setSore: setSore, soreFor: soreFor, openSore: openSore, badges: badges };
})();
