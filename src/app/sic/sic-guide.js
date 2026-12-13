/* ============================================================================================
   SIC exercise guides (v0.8.0)  -  pure data + composition, no DOM (window.SICGUIDE)

   Every exercise gets a written guide at three depths (ids beginner / intermediate / advanced; the screens call them Walkthrough / Quick cues / Technique,
   see DEPTH), a "what to avoid" list and a motion template for the animation. A guide never states a rep, set or hold count: the routine sets those. Nothing is written per exercise by hand when it does not have to be: a guide is composed from
     - a FAMILY   (the movement itself: curl, bench press, squat, plank, ...  -> idea, steps at each level, mistakes, stop signs, motion)
     - an IMPLEMENT (what is in the hands: barbell, dumbbell, cable, band, machine, body weight ...  -> what you need, how to pick it up and put it down)
     - VARIATIONS  (one arm, incline, close grip, ...  -> short extra lines)
     - the entry's own lines (body position, a tip, extra mistakes)  from web/sic-catalog.js
   so a family is written once, carefully, and every exercise built on it reads as a proper guide of its own.
   Text is plain, own-words instruction. {w} / {W} = the thing in the hands ("the dumbbells"), {main} = the main muscle in words, {grip} = the grip.
   Loaded after web/sic-catalog.js; the family files (web/sic-guide-*.js) register their families when they load.
   ============================================================================================ */
(function (root) {
  'use strict';
  var LEVELS = ['beginner', 'intermediate', 'advanced'];
  var FAM = {}, IMPL = {}, MOD = {};

  function family(id, o) { o.id = id; FAM[id] = o; return o; }
  function implement(id, o) { o.id = id; IMPL[id] = o; return o; }
  function variation(id, o) { o.id = id; MOD[id] = o; return o; }

  function arr(x) { return x == null || x === '' ? [] : Array.isArray(x) ? x : [x]; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function lib() { return root.SICLIB || null; }
  function cat() { return root.SICCAT || null; }
  function uniq(list) { var seen = {}, out = []; list.forEach(function (x) { var k = typeof x === 'string' ? x : JSON.stringify(x); if (!seen[k]) { seen[k] = 1; out.push(x); } }); return out; }

  // ------------------------------------------------------------------ plain words for muscles (beginner text and the muscle list)
  var PLAIN = {
    chest: 'chest', 'upper chest': 'upper chest', 'lower chest': 'lower chest', pecs: 'chest',
    back: 'back', lats: 'the broad muscles down the sides of your back (lats)', 'upper back': 'upper back', 'mid back': 'middle of your back', 'lower back': 'lower back', traps: 'the muscles between your neck and shoulders (traps)',
    'upper traps': 'the muscles between your neck and shoulders (upper traps)', 'erectors': 'the muscles that run along your spine (spinal erectors)', 'spinal erectors': 'the muscles that run along your spine (spinal erectors)', 'erectors and traps': 'your spine muscles and traps',
    rhomboids: 'the muscles between your shoulder blades', 'lats and rhomboids': 'your lats and the muscles between your shoulder blades',
    shoulders: 'shoulders', 'front delts': 'the front of your shoulders', 'side delts': 'the side of your shoulders', 'rear delts': 'the back of your shoulders', delts: 'shoulders',
    biceps: 'the front of your upper arm (biceps)', brachialis: 'the muscle under the biceps (brachialis)', 'brachialis and biceps': 'the front of your upper arm', forearms: 'forearms', grip: 'your grip',
    triceps: 'the back of your upper arm (triceps)', quads: 'the front of your thigh (quads)', hamstrings: 'the back of your thigh (hamstrings)', glutes: 'your butt muscles (glutes)', 'glute med and min': 'the sides of your hips (glute medius)',
    'heart and lungs': 'your heart and lungs', adductors: 'your inner thighs (adductors)', calves: 'your calves', 'hip flexors': 'the front of your hips (hip flexors)', 'tensor fasciae latae': 'the outside of your hip',
    abs: 'abs', 'abs (lower)': 'lower abs', 'abs and obliques': 'abs and the sides of your waist', obliques: 'the sides of your waist (obliques)', 'deep core': 'deep core muscles', 'core': 'core',
    'obliques (anti-rotation)': 'the sides of your waist (obliques)', 'serratus': 'the muscles on your ribs beside your chest (serratus)'
  };
  function plain(term, level) {
    var k = String(term || '').toLowerCase();
    return level === 'beginner' ? (PLAIN[k] || k) : k;
  }
  function list(words) {                                                   // 'a', 'a and b', 'a, b and c'
    words = words.filter(Boolean);
    if (words.length < 2) return words.join('');
    return words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
  }

  // ------------------------------------------------------------------ building blocks
  var GENERIC_STOP = [
    'Sharp, pinching or stabbing pain. Normal effort feels like burning and heavy breathing, not like something is being damaged.',
    'Numbness, tingling or pain that runs down an arm or leg.',
    'Dizziness, feeling faint, chest pain or sudden shortness of breath. Put the weight down safely and rest; get medical help if it does not pass quickly.'
  ];
  var REPS_NOTE = {                                                       // how hard to work, by tier (3 heavy compound, 2 compound, 1 isolation). Never a rep number: the workout sets those.
    3: 'Leave a few good reps in the tank on every set.',
    2: 'Leave a rep or two in the tank on most sets.',
    1: 'Finish each set with a little left in the tank; this is a safe place to push closer to your limit. Higher reps tend to suit this kind of exercise.'
  };
  // what each depth of the guide is, in words that describe the text (not the reader). The ids stay beginner / intermediate / advanced because they are also the profile levels.
  var DEPTH = {
    beginner: { label: 'Walkthrough', hint: 'Everything in plain words, start to finish.' },
    intermediate: { label: 'Quick cues', hint: 'The short version: set-up, the movement and what to tell yourself.' },
    advanced: { label: 'Technique', hint: 'Position, path, bracing and how to progress it.' }
  };
  function depth(level) { return DEPTH[level] || DEPTH.intermediate; }

  function repsOf(def) {
    var r = def && def.reps ? String(def.reps) : '', timed = /s$/.test(r), m = r.replace(/s$/, '').split('-');
    if (!m[0]) return { text: '', timed: false, lo: 0, hi: 0 };
    var lo = +m[0], hi = +(m[1] || m[0]);
    return { text: lo === hi ? String(lo) : lo + ' to ' + hi, timed: timed, lo: lo, hi: hi, short: lo === hi ? String(lo) : lo + '-' + hi };
  }

  function entryOf(name) { var c = cat(); return c && c.find ? c.find(name) : null; }
  function defOf(e, name) { var L = lib(); return (e && e.def) || (L && L.byName ? L.byName(e ? e.name : name) : null); }

  function implOf(f, id, one) {
    var base = IMPL[id] || IMPL.none || {}, over = (f && f.by && f.by[id]) || {}, o = {}, k;
    for (k in base) o[k] = base[k];
    for (k in over) o[k] = over[k];
    ['i', 'a', 'mist', 'stop'].forEach(function (x) { o[x] = arr(over[x]).concat(arr(base[x])); });           // notes add up (the family's own first); everything else is replaced
    o.noun = one && o.nounOne ? o.nounOne : (o.noun || 'the weight');
    if (one && o.wOne) o.w = o.wOne;
    return o;
  }

  function ctxOf(e, f, im, def, mods) {
    var ctxGrip = (f && f.grip) || 'with a comfortable grip', main = def ? (def.md || (lib() && lib().MNAME[def.m] ? lib().MNAME[def.m].toLowerCase() : '')) : '';
    (mods || []).concat([im]).reverse().forEach(function (x) { if (x && x.grip) ctxGrip = x.grip; });
    return { w: im.noun, W: cap(im.noun), main: main, grip: ctxGrip };
  }
  function fill(s, ctx) {
    if (s == null) return '';
    return String(s).replace(/\{(w|W|main|grip)\}/g, function (_, k) { return ctx[k] == null ? '' : ctx[k]; });
  }
  function fillAll(list, ctx) { return arr(list).map(function (s) { return fill(s, ctx); }).filter(Boolean); }

  // a human line for the muscles worked
  function musclesOf(name) {
    var e = entryOf(name), L = lib(), d = defOf(e, name), M, r, f = e && FAM[e.fam];
    if (f && f.mus) return { main: f.mus.main, helps: (f.mus.helps || []).slice(), stabilises: (f.mus.stabilises || []).slice(), group: 'OT', groups: ['OT'], src: 'family' };   // cardio: heart and lungs first, then the legs it uses
    if (d && L) {
      var ds = L.describe(d);
      return { main: ds.main, helps: ds.helps, stabilises: ds.stabilises, group: d.m, groups: [d.m].concat(d.s || []), src: 'catalog' };
    }
    M = root.SICMU;
    if (M && M.resolve) { r = M.resolve(name, ''); if (r && r.what) return { main: r.what.main, helps: r.what.helps, stabilises: r.what.stabilises, group: r.group, groups: [r.group], src: r.src }; }
    return null;
  }

  // ------------------------------------------------------------------ the three levels
  function sec(id, h, o) { var s = { id: id, h: h }; for (var k in o) if (o[k] != null && !(Array.isArray(o[k]) && !o[k].length) && o[k] !== '') s[k] = o[k]; return s; }

  function bodyLine(e) { return e && e.pos ? e.pos : ''; }

  function beginner(e, f, im, mods, def, ctx) {
    var out = [], helps, ms = musclesOf(e.name), feelTxt = '';
    out.push(sec('what', 'What it is', { p: fill(e.what || f.idea, ctx) }));
    out.push(sec('need', 'What you need', { p: fill(im.w, ctx) + (e.need ? ' ' + fill(e.need, ctx) : '') }));
    var setup = fillAll(im.get, ctx).concat(mods.reduce(function (a, m) { return a.concat(fillAll(m.set, ctx)); }, []));
    if (bodyLine(e)) setup.push(fill(bodyLine(e), ctx));
    out.push(sec('setup', 'Get set up', { ol: setup }));
    out.push(sec('rep', 'Do the ' + (f.unit || 'rep'), { ol: fillAll(im.steps || f.steps, ctx) }));
    var extra = mods.reduce(function (a, m) { return a.concat(fillAll(m.b, ctx)); }, []);
    if (extra.length) out.push(sec('version', 'In this version', { ul: extra }));
    out.push(sec('breathe', 'Breathing', { p: fill(f.breathe, ctx) }));
    out.push(sec('load', f.loadH || 'How heavy', { p: fill(f.load, ctx) + (im.load ? ' ' + fill(im.load, ctx) : '') }));
    if (ms && !f.mus) {
      helps = ms.helps.map(function (x) { return plain(x, 'beginner'); });
      feelTxt = 'You should feel it mainly in ' + plain(ms.main, 'beginner') + (helps.length ? ', with help from ' + list(helps) : '') + '.';
      if (f.feel) feelTxt += ' ' + fill(f.feel, ctx);
      out.push(sec('feel', 'What you should feel', { p: feelTxt }));
    } else if (f.feel) out.push(sec('feel', 'What you should feel', { p: fill(f.feel, ctx) }));
    var fin = fillAll(im.put, ctx);
    if (fin.length) out.push(sec('finish', 'When you are done', { ol: fin }));
    if (e.tip) out.push(sec('tip', 'Tip', { p: fill(e.tip, ctx) }));
    return out;
  }

  function intermediate(e, f, im, mods, def, ctx) {
    var out = [], I = f.i || {}, r = repsOf(def), ms = musclesOf(e.name), cues;
    if (ms) out.push(sec('muscles', 'What it trains', { p: cap(ms.main) + (ms.helps.length ? '. Helped by ' + list(ms.helps) + '.' : '.') + (ms.stabilises.length ? ' Steadied by ' + list(ms.stabilises) + '.' : '') }));
    var setup = fillAll(I.set, ctx).concat(fillAll(im.iset, ctx), mods.reduce(function (a, m) { return a.concat(fillAll(m.set, ctx)); }, []));
    if (bodyLine(e)) setup.push(fill(bodyLine(e), ctx));
    out.push(sec('setup', 'Set up', { ul: setup }));
    out.push(sec('rep', 'The ' + (f.unit || 'rep'), { ol: fillAll(im.isteps || I.steps, ctx) }));
    cues = uniq(arr(e.cues).concat(arr(I.cues)));
    if (cues.length) out.push(sec('cues', 'Cues to repeat to yourself', { chips: cues }));
    var tweaks = fillAll(im.i, ctx).concat(mods.reduce(function (a, m) { return a.concat(fillAll(m.i, ctx)); }, []));
    if (tweaks.length) out.push(sec('version', 'For this version', { ul: tweaks }));
    if (r.text) {
      out.push(sec('effort', 'How hard to push', { p: r.timed ? 'Hold only as long as your form stays clean. Stop the set when your form starts to slip, not when you collapse.' : (REPS_NOTE[def.t] || REPS_NOTE[2]) }));
    }
    if (e.tip) out.push(sec('tip', 'Tip', { p: fill(e.tip, ctx) }));
    return out;
  }

  function advanced(e, f, im, mods, def, ctx) {
    var out = [], A = f.a || {}, notes;
    out.push(sec('pos', 'Position', { p: fill(A.pos, ctx) + (bodyLine(e) ? ' ' + fill(bodyLine(e), ctx) : '') }));
    out.push(sec('path', 'Path and range', { p: fill(A.path, ctx) }));
    out.push(sec('brace', 'Bracing and breathing', { p: fill(A.brace, ctx) }));
    out.push(sec('tempo', 'Tempo and effort', { p: fill(A.tempo, ctx) }));
    notes = fillAll(A.notes, ctx).concat(fillAll(im.a, ctx), mods.reduce(function (a, m) { return a.concat(fillAll(m.a, ctx)); }, []));
    if (notes.length) out.push(sec('fine', 'Fine points', { ul: notes }));
    if (A.prog) out.push(sec('prog', 'Progressing it', { p: fill(A.prog, ctx) }));
    if (e.tip) out.push(sec('tip', 'Tip', { p: fill(e.tip, ctx) }));
    return out;
  }

  // ------------------------------------------------------------------ what a guide for a name needs
  // an entry can override parts of its family's text (its own steps, its own idea, ...) when one exercise reads differently from the rest of the family
  function overlay(f, ov) {
    var o = {}, k, kk;
    if (!f || !ov) return f;
    for (k in f) o[k] = f[k];
    if (ov.own) { o.i = {}; o.a = {}; o.mist = []; o.stop = []; o.by = {}; }                   // a unique skill with its own text does not borrow the family's tips, mistakes or implement notes
    for (k in ov) {
      if (k === 'own') continue;
      if ((k === 'i' || k === 'a') && f[k]) { o[k] = {}; for (kk in f[k]) o[k][kk] = f[k][kk]; for (kk in ov[k]) o[k][kk] = ov[k][kk]; }
      else o[k] = ov[k];
    }
    return o;
  }
  function parts(name) {
    var e = entryOf(name), f, im, mods, def, ctx, one;
    if (!e) return null;
    f = FAM[e.fam];
    if (f && e.ov) f = overlay(f, e.ov);
    if (!f) return { e: e, f: null };
    mods = (e.mods || []).map(function (m) { var v = MOD[m], o = {}, k, b; if (!v) return null; for (k in v) o[k] = v[k]; b = v.by && v.by[f.id]; if (b) for (k in b) o[k] = b[k]; return o; }).filter(Boolean);
    if (e.ov && e.ov.own) mods = mods.map(function (m) { return { id: m.id, n: m.n, one: m.one, grip: m.grip }; });   // an entry with its own text does not add the variation's lines on top
    one = mods.some(function (m) { return m.one; });
    im = implOf(f, e.impl || 'none', one);
    def = defOf(e, name);
    ctx = ctxOf(e, f, im, def, mods);
    return { e: e, f: f, im: im, mods: mods, def: def, ctx: ctx };
  }

  function generic(name, level) {
    var ms = musclesOf(name), secs = [], tips = {
      beginner: ['Start with a very light weight, or none at all, until the movement feels smooth.', 'Move slowly: count about 2 seconds to lift and 3 seconds to lower.', 'Breathe out while you push or pull, and breathe in on the way back. Never hold your breath for long.', 'Stop a few reps before you cannot keep good form.', 'If you are not sure how to do it, ask a coach or an experienced lifter to watch your first few sets.'],
      intermediate: ['Do one or two lighter warm-up sets before your first work set.', 'Set up the same way every rep: stance or body position first, then brace, then move.', 'Control the lowering phase; do not let the weight drop.', 'Use the full range you can control without pain.', 'Stop a set when the next rep would need a change in technique.'],
      advanced: ['Make the setup identical every set: same grip, same stance, same bracing breath.', 'Choose the range of motion the joint can own under load, and use it every rep.', 'Track the load, reps and how hard each set felt so you can progress on purpose.', 'Treat a technique breakdown as the end of the set, not a prompt to grind.', 'If it is a new movement for you, learn it light before you load it.']
    };
    secs.push(sec('what', 'No step-by-step guide yet', { p: 'There is no written guide for "' + name + '" in SIC yet, so these are the basics that apply to any lift.' }));
    if (ms && ms.group !== 'OTHER') secs.push(sec('muscles', 'What it trains', { p: cap(plain(ms.main, level)) + (ms.helps.length ? '. Helped by ' + list(ms.helps.map(function (x) { return plain(x, level); })) + '.' : '.') }));
    secs.push(sec('rep', 'Every rep', { ul: tips[level] || tips.beginner }));
    return { name: name, level: level, general: true, note: 'General guidance only', sections: secs, e: null };
  }

  // a variation that changes the starting position (hands on a wall, feet on a bench ...) swaps the matching words of the shared family text, so the guide never contradicts itself.
  // sub: [[exact text, replacement], ...]  - a replacement of '' removes the text. A sentence that was already said earlier in the same guide is not said twice.
  function rewrite(secs, mods, e) {
    var subs = [], seen = {};
    mods.forEach(function (m) { if (m.sub) subs = subs.concat(m.sub); });
    if (e && e.sub) subs = subs.concat(e.sub);
    function clean(t) {
      var out = [];
      if (typeof t !== 'string') return t;
      subs.forEach(function (s) { if (t.indexOf(s[0]) >= 0) t = t.split(s[0]).join(s[1]); });
      t.replace(/([.!?])\s+/g, '$1\u0001').split('\u0001').forEach(function (x) {
        var k = x.toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();
        if (k.length > 24) { if (seen[k]) return; seen[k] = 1; }
        out.push(x);
      });
      return out.join(' ').replace(/ {2,}/g, ' ').replace(/ ([,.;:])/g, '$1').trim();
    }
    secs.forEach(function (s) {
      if (s.p) s.p = clean(s.p);
      ['ol', 'ul'].forEach(function (k) { if (s[k]) s[k] = s[k].map(clean).filter(Boolean); });
    });
    return secs;
  }

  function howto(name, level) {
    level = LEVELS.indexOf(level) >= 0 ? level : 'intermediate';
    var p = parts(name), secs, note = '';
    if (!p || !p.f) return generic(name, level);
    secs = level === 'beginner' ? beginner(p.e, p.f, p.im, p.mods, p.def, p.ctx) : level === 'advanced' ? advanced(p.e, p.f, p.im, p.mods, p.def, p.ctx) : intermediate(p.e, p.f, p.im, p.mods, p.def, p.ctx);
    secs = rewrite(secs, p.mods, p.e);
    if (p.e.guess) note = 'This is the general guide for this kind of movement.';
    return { name: p.e.name, level: level, general: false, note: note, sections: secs.filter(function (s) { return s.p || s.ol || s.ul || s.chips; }), e: p.e, fam: p.f.id };
  }

  function mistakeObj(m) { return { t: m[0], why: m[1], fix: m[2] }; }

  function avoid(name) {
    var p = parts(name), L = lib(), out = { name: name, items: [], stops: GENERIC_STOP.slice(), cautions: [], swaps: [], general: !p || !p.f }, ctx, items = [], seen = {}, d, areas, i;
    if (p && p.f) {
      ctx = p.ctx;
      items = arr(p.e.err).concat(arr(p.f.mist), p.mods.reduce(function (a, m) { return a.concat(arr(m.mist)); }, []), arr(p.im.mist));
      items.forEach(function (m) {
        var k = String(m[0]).toLowerCase();
        if (seen[k]) return; seen[k] = 1;
        out.items.push({ t: fill(m[0], ctx), why: fill(m[1], ctx), fix: fill(m[2], ctx) });
      });
      out.items = out.items.slice(0, 8);
      out.stops = arr(p.f.stop).map(function (s) { return fill(s, ctx); }).concat(arr(p.im.stop).map(function (s) { return fill(s, ctx); }), arr(p.e.stop), out.stops);
      out.stops = uniq(out.stops);
      d = p.def;
      out.swaps = (p.e.easier ? arr(p.e.easier).map(function (n) { return { name: n, kind: 'easier' }; }) : []).concat(p.e.harder ? arr(p.e.harder).map(function (n) { return { name: n, kind: 'harder' }; }) : []);
    } else d = defOf(null, name);
    if (d && d.str && L) {
      areas = {}; L.AREAS.forEach(function (a) { areas[a.code] = a; });
      Object.keys(d.str).sort(function (a, b) { return d.str[b] - d.str[a]; }).forEach(function (c) {
        if (d.str[c] >= 2 && areas[c]) out.cautions.push({ code: c, area: areas[c].label, id: areas[c].id, level: d.str[c], text: 'This lift ' + (d.str[c] >= 3 ? 'loads' : 'works') + ' your ' + areas[c].label.toLowerCase() + (d.str[c] >= 3 ? ' heavily' : ' a fair amount') + '. If that area is sore or injured, swap it for something gentler.' });
      });
    }
    return out;
  }

  function summary(name) {
    var p = parts(name), d = p ? p.def : defOf(null, name), L = lib(), kind = '';
    if (p && p.f) kind = p.f.kind || '';
    if (!kind && d) kind = d.t >= 2 ? 'Compound' : 'Isolation';
    return { kind: kind.split(':')[0], kindLong: kind, equipment: p && p.im ? p.im.label || '' : '', main: d && L ? (L.MNAME[d.m] || '') : '', family: p && p.f ? p.f.label : '', canonical: p && p.e ? p.e.name : name };
  }

  function motion(name) {
    var p = parts(name);
    if (!p || !p.f) return null;
    return { tpl: p.e.motion || p.f.motion || null, impl: p.e.impl || 'none', mods: (p.e.mods || []).slice(), mp: p.e.mp || {}, fam: p.f.id };
  }

  function has(name) { var p = parts(name); return !!(p && p.f && !p.e.guess); }

  root.SICGUIDE = {
    LEVELS: LEVELS, DEPTH: DEPTH, depth: depth, FAM: FAM, IMPL: IMPL, MOD: MOD, PLAIN: PLAIN, GENERIC_STOP: GENERIC_STOP,
    family: family, implement: implement, variation: variation,
    howto: howto, avoid: avoid, summary: summary, motion: motion, muscles: musclesOf, has: has, entry: entryOf, plain: plain, list: list, repsOf: repsOf, fill: fill
  };
})(typeof window !== 'undefined' ? window : globalThis);
