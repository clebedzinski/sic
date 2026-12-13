/* ============================================================================================
   SIC keyboard brains (v0.19.0): suggestions that fit the sentence, autocorrect, and swipe (glide) typing for sic-kbd.js.
     - Words: SIC.words (tools/make_words.py: Hunspell en_US + the app's own text + tools/kbd/*.txt), most common first, with which word
       tends to follow which (bigrams). Your own words and word pairs are learned as you type (localStorage, on the phone only).
     - Context: a candidate's score = how common it is + how often it follows the previous word (yours count most) + a small grammar check
       (after "the" a noun fits and a verb doesn't; after "I" a verb fits; after "to" a verb; after "in" a noun or "the"...). That is what keeps
       suggestions to words that make sense where you are in the sentence.
     - Autocorrect: only words the dictionary doesn't know, only small slips (one or two letters, a neighbouring key, a swap), contractions
       (dont -> don't, im -> I'm) and a lone i -> I. Backspace right after a correction puts your word back, and it is never corrected again.
     - Swipe: the path of your finger over the keys is compared with the path each word would make (first and last key near where you started
       and lifted, every letter passed close by, the shape lined up point by point), then weighed by the same context.
   SIC.kbdlm: { ready(), suggest(before), correct(before), learn(word), commit(text), swipe(points, keyCenters, keyW, before), score(w, prev) }
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var W = null, RANK = null, BI = {}, BIP = {}, TRI = {}, TRIP = {}, START = null, SORTED = null, DEL = null, FL = null, UKEY = 'sic_kbd_user', U = null;

  // ------------------------------------------------------------------ data
  function ready() {
    if (W) return true;
    var D = SIC.words; if (!D || !D.list) return false;
    W = D.list.split(' '); RANK = Object.create(null);
    for (var i = 0; i < W.length; i++) if (RANK[W[i]] === undefined) RANK[W[i]] = i;
    BIP = D.bi || {}; TRIP = D.tri || {}; START = parsePairs(D.start || '');
    loadUser();
    return true;
  }
  function parsePairs(s) { var o = Object.create(null), t = 0; if (!s) return { m: o, t: 0 }; s.split(',').forEach(function (p) { var i = p.lastIndexOf(':'), w = p.slice(0, i), c = +p.slice(i + 1); if (w) { o[w] = c; t += c; } }); return { m: o, t: t }; }
  function next3(p2, p1) { if (!p2 || !p1) return null; var k = p2 + ' ' + p1; if (TRI[k]) return TRI[k]; TRI[k] = parsePairs(TRIP[k] || ''); return TRI[k]; }
  function next(prev) { if (!prev) return START; if (BI[prev]) return BI[prev]; BI[prev] = parsePairs(BIP[prev] || ''); return BI[prev]; }
  function loadUser() { try { U = JSON.parse(localStorage.getItem(UKEY) || 'null'); } catch (e) { U = null; } if (!U || typeof U !== 'object') U = {}; U.u = U.u || {}; U.b = U.b || {}; U.t = U.t || {}; U.no = U.no || {}; }
  var saveT = 0;
  function saveUser() { clearTimeout(saveT); saveT = setTimeout(function () { try { prune(); localStorage.setItem(UKEY, JSON.stringify(U)); } catch (e) {} }, 400); }
  function prune() {
    ['u', 'b', 't'].forEach(function (k) { var ks = Object.keys(U[k]); if (ks.length > 3000) { ks.sort(function (a, b) { return U[k][a] - U[k][b]; }); ks.slice(0, ks.length - 2500).forEach(function (x) { delete U[k][x]; }); } });
  }
  function known(w) { return RANK[w] !== undefined || !!U.u[w]; }

  // ------------------------------------------------------------------ a little grammar: what kind of word fits after the previous one
  var CLS = {};
  function tag(list, c) { list.split(' ').forEach(function (w) { CLS[w] = c; }); }
  tag('the a an this these those my your his her its our their some any every each no another that\'s', 'det');
  tag('i you he she we they', 'subj');
  tag('me him us them', 'obj');
  tag('can could will would should might must may shall don\'t doesn\'t didn\'t won\'t can\'t couldn\'t wouldn\'t shouldn\'t am is are was were be been being isn\'t aren\'t wasn\'t weren\'t i\'m you\'re we\'re they\'re he\'s she\'s it\'s i\'ll you\'ll i\'ve i\'d', 'aux');
  tag('to', 'to');
  tag('of in on at by with from about into over after before under for through between without during against toward towards near behind', 'prep');
  tag('and or but so because if when while than then', 'conj');
  tag('do go get make take see know think want need like feel train lift work eat drink sleep rest start stop open close show tell give try use find add log help keep let put call ask run walk move skip finish beat hit push pull press squat bench curl row build lose gain drop hold change set remind remember forget play look come say buy cook', 'verb');
  tag('not really just also still always never already even only probably maybe definitely actually', 'adv');
  tag('workout set sets rep reps weight weights day days week weeks time gym bench squat deadlift water protein food meal routine routines program plan history timer note notes reminder goal goals pr record records exercise exercises muscle muscles leg legs chest back arms shoulder shoulders knee knees body sleep progress morning night today tomorrow minutes seconds pounds app phone game music friend partner coach session warmup cardio run walk shake shakes eggs chicken rice coffee breakfast lunch dinner', 'noun');
  tag('good bad great new old heavy light easy hard sore tired strong weak big small best better worse first last next same different whole full fine ready done hungry sick awesome amazing terrible', 'adj');
  tag('feel feels felt feeling look looks looked seem seems seemed get gets got getting become stay', 'link');
  var FIT = {                                       // after a word of this kind (rows), a word of that kind (columns) gets this factor
    det: { noun: 1.7, adj: 1.6, verb: 0.25, subj: 0.15, obj: 0.15, aux: 0.2, det: 0.15, prep: 0.2, to: 0.15, conj: 0.25 },
    subj: { aux: 1.8, verb: 1.7, adv: 1.3, det: 0.25, noun: 0.5, subj: 0.2, obj: 0.25, prep: 0.6, to: 0.4 },
    to: { verb: 2.0, det: 1.2, obj: 0.9, aux: 0.25, subj: 0.3, to: 0.1, conj: 0.3 },
    aux: { verb: 1.6, adv: 1.5, subj: 1.2, det: 0.9, adj: 1.2, aux: 0.4, to: 0.6 },
    prep: { det: 1.7, noun: 1.4, obj: 1.4, adj: 1.1, verb: 0.35, aux: 0.25, subj: 0.5, to: 0.3, prep: 0.3 },
    verb: { det: 1.4, obj: 1.4, noun: 1.1, adv: 1.1, prep: 1.1, to: 1.2, subj: 0.6, aux: 0.4 },
    adj: { noun: 1.6, adj: 0.9, verb: 0.5, aux: 0.6, det: 0.5 },
    conj: { subj: 1.4, det: 1.2, verb: 1.1, aux: 0.8 },
    link: { adj: 2.2, adv: 1.4, det: 0.6, noun: 0.7, verb: 0.5, subj: 0.4, prep: 1.1 }
  };
  FIT.aux.link = 1.6; FIT.subj.link = 1.7; FIT.to.link = 1.8;
  function cls(w) { if (CLS[w]) return CLS[w]; if (/ing$/.test(w) && w.length > 4) return 'ing'; if (/ly$/.test(w) && w.length > 4) return 'adv'; return ''; }
  function fit(prev, w) { var a = cls(prev), b = cls(w), row = FIT[a]; if (!row) return 1; if (b === 'ing') return a === 'det' ? 0.7 : a === 'aux' || a === 'prep' ? 1.3 : 1; return row[b] || 1; }

  // ------------------------------------------------------------------ the score of a word here
  function prior(w) { var r = RANK[w]; var p = r === undefined ? 0 : 1 / Math.pow(r + 60, 0.95); var u = U.u[w] || 0; return p + u * 0.004; }
  function score(w, prev, prev2) {
    var p = prior(w), n = next(prev), c = n.m[w] || 0, ub = prev ? U.b[prev + ' ' + w] || 0 : 0, s, n3 = next3(prev2, prev), ut = prev2 && prev ? U.t[prev2 + ' ' + prev + ' ' + w] || 0 : 0;
    s = Math.log(p + 1e-9);
    if (n3 && n3.t) s += 3.0 * Math.log(1 + 40 * (n3.m[w] || 0) / n3.t) - (n3.m[w] ? 0 : 0.6);       // the two words before count most
    if (ut) s += 3.0 * Math.log(1 + ut);
    if (n.t) s += (n3 && n3.t ? 1.4 : 2.2) * Math.log(1 + 40 * c / n.t);
    if (ub) s += 2.6 * Math.log(1 + ub);
    s += 1.6 * Math.log(fit(prev, w));
    return s;
  }

  // ------------------------------------------------------------------ reading what was typed
  function lastWords(before) {
    var m = /([A-Za-z']*)$/.exec(before), part = m ? m[1] : '', head = before.slice(0, before.length - part.length);
    var sentEnd = /(^|[.!?\n]\s*)$/.test(head), toks = head.toLowerCase().match(/[a-z']+|[.!?,]/g) || [], ws = [];
    for (var i = toks.length - 1; i >= 0 && ws.length < 2; i--) { if (/^[.!?]$/.test(toks[i])) break; if (toks[i] === ',') continue; ws.push(toks[i]); }
    return { part: part, prev: sentEnd ? '' : (ws[0] || ''), prev2: sentEnd ? '' : (ws[1] || ''), head: head };
  }
  function caseLike(src, w) {
    if (!src) return w;
    if (src.length > 1 && src === src.toUpperCase() && /[A-Z]/.test(src)) return w.toUpperCase();
    if (/^[A-Z]/.test(src)) return w.charAt(0).toUpperCase() + w.slice(1);
    return w;
  }
  function fix(w) { return w === 'i' ? 'I' : w.replace(/^i'(m|ll|ve|d)$/, "I'$1"); }

  // ------------------------------------------------------------------ prefix search
  function sorted() {
    if (SORTED) return SORTED;
    SORTED = W.slice(0, 30000).concat(Object.keys(U.u).filter(function (w) { return RANK[w] === undefined; }));
    SORTED.sort(); return SORTED;
  }
  function lower(a, x) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; } return lo; }
  function completions(part, prev, n, prev2) {
    var a = sorted(), i = lower(a, part), out = [], w, k = 0;
    for (; i < a.length && k < 4000; i++, k++) { w = a[i]; if (w.indexOf(part) !== 0) break; if (w.length > part.length || known(w)) out.push({ w: w, s: score(w, prev, prev2) - (w.length - part.length) * 0.05 }); }
    out.sort(function (x, y) { return y.s - x.s; });
    return out.slice(0, n || 6);
  }

  // ------------------------------------------------------------------ typo distance (a neighbouring key costs less)
  var ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], POS = {};
  ROWS.forEach(function (r, y) { for (var x = 0; x < r.length; x++) POS[r[x]] = { x: x + (y === 1 ? 0.5 : y === 2 ? 1.5 : 0), y: y }; });
  function near(a, b) { var p = POS[a], q = POS[b]; if (!p || !q) return false; return Math.abs(p.x - q.x) <= 1.01 && Math.abs(p.y - q.y) <= 1; }
  function cost(a, b) {                                        // weighted Damerau-Levenshtein
    var n = a.length, m = b.length, d = [], i, j, c;
    for (i = 0; i <= n; i++) { d[i] = [i * 1.4]; }
    for (j = 0; j <= m; j++) d[0][j] = j * 1.4;
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) {
      c = a[i - 1] === b[j - 1] ? 0 : (near(a[i - 1], b[j - 1]) ? 0.9 : 1.8);
      d[i][j] = Math.min(d[i - 1][j] + ((i > 1 && a[i - 1] === a[i - 2]) ? 0.6 : 1.4), d[i][j - 1] + ((j > 1 && b[j - 1] === b[j - 2]) ? 0.6 : 1.4), d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 0.9);
    }
    return d[n][m];
  }
  function dels(w) { var o = [], i; for (i = 0; i < w.length; i++) o.push(w.slice(0, i) + w.slice(i + 1)); return o; }
  function delIndex() {
    if (DEL) return DEL;
    DEL = Object.create(null);
    var n = Math.min(W.length, 22000), i, w, ds, k;
    function put(k, v) { var l = DEL[k]; if (!l) DEL[k] = [v]; else if (l.length < 40 && l[l.length - 1] !== v) l.push(v); }
    for (i = 0; i < n; i++) { w = W[i]; if (w.length < 2) continue; put(w, i); ds = dels(w); for (k = 0; k < ds.length; k++) put(ds[k], i); }
    return DEL;
  }
  function near1(w) {                                           // dictionary words within about two slips of w
    var D = delIndex(), seen = Object.create(null), out = [], q = [w].concat(dels(w)), i, j, l;
    if (w.length >= 5) dels(w).forEach(function (x) { q = q.concat(dels(x)); });
    for (i = 0; i < q.length; i++) { l = D[q[i]]; if (!l) continue; for (j = 0; j < l.length; j++) if (!seen[l[j]]) { seen[l[j]] = 1; out.push(W[l[j]]); } }
    Object.keys(U.u).forEach(function (x) { if (Math.abs(x.length - w.length) <= 2 && !seen[x]) out.push(x); });
    return out;
  }
  var CONTR = { dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't", isnt: "isn't", wasnt: "wasn't", arent: "aren't", werent: "weren't", couldnt: "couldn't", wouldnt: "wouldn't",
    shouldnt: "shouldn't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't", im: "I'm", ive: "I've", youre: "you're", youve: "you've", youll: "you'll", theyre: "they're", thats: "that's", whats: "what's",
    hes: "he's", shes: "she's", theres: "there's", heres: "here's", whos: "who's", wheres: "where's", hows: "how's", lets: null, ill: null, id: null, im2: null };
  function corrections(part, prev, n, prev2) {
    var lw = part.toLowerCase(), cands = near1(lw), out = [];
    cands.forEach(function (w) { if (w === lw || Math.abs(w.length - lw.length) > 2) return; var c = cost(lw, w); if (c > (lw.length <= 3 ? 1.0 : lw.length <= 5 ? 2.0 : 2.8)) return; out.push({ w: w, c: c, s: score(w, prev, prev2) - c * 2.2 }); });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, n || 5);
  }

  // ------------------------------------------------------------------ what the keyboard asks
  function cmdish(before) { var m = /(\S*)$/.exec(before || ''); return !!(m && /^[\/@#]|\d/.test(m[1]) || /^\s*\//.test(before || '')); }   // a Console command, a code, a number: left alone
  function suggest(before) {
    if (!ready()) return null;
    if (cmdish(before)) return { items: [], typed: '' };
    var L = lastWords(before), part = L.part, lp = part.toLowerCase(), list = [], typed = null, auto = null;
    if (!part) {
      var n = next(L.prev), n3 = next3(L.prev2, L.prev), ws = Object.keys(n.m);
      if (n3) Object.keys(n3.m).forEach(function (w) { if (ws.indexOf(w) < 0) ws.push(w); });
      if (L.prev && L.prev2) Object.keys(U.t).forEach(function (k) { var p = k.split(' '); if (p[0] === L.prev2 && p[1] === L.prev && ws.indexOf(p[2]) < 0) ws.push(p[2]); });
      if (L.prev) Object.keys(U.b).forEach(function (k) { var p = k.split(' '); if (p[0] === L.prev && ws.indexOf(p[1]) < 0) ws.push(p[1]); });
      if (ws.length < 3 && L.prev) W.slice(0, 160).forEach(function (w) { if (ws.indexOf(w) < 0 && fit(L.prev, w) > 1.1) ws.push(w); });
      list = ws.filter(function (w) { return w.length > 1 || w === 'a' || w === 'i'; }).map(function (w) { return { w: w, s: score(w, L.prev, L.prev2) }; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3).map(function (x) { return x.w; });
      var cap = /(^|[.!?\n]\s*)$/.test(L.head);
      return { items: list.map(function (w) { return fix(cap ? w.charAt(0).toUpperCase() + w.slice(1) : w); }), typed: '', auto: null, next: true };
    }
    if (/^\d+$/.test(part)) return { items: [], typed: part };
    var comp = completions(lp, L.prev, 6, L.prev2).filter(function (x) { return x.w.length > 2 || x.w === lp || RANK[x.w] < 400; });
    if (!known(lp)) {
      if (CONTR[lp]) auto = CONTR[lp];
      else if (comp.length < 2) { var cor = corrections(lp, L.prev, 4, L.prev2); if (cor.length) { auto = cor[0].w; comp = cor.map(function (x) { return { w: x.w, s: x.s + 1 }; }).concat(comp); } }
      typed = part;
    }
    var seen = {};
    comp.forEach(function (x) { if (!seen[x.w] && x.w !== lp) { seen[x.w] = 1; list.push(x.w); } });
    if (known(lp) && list.indexOf(lp) < 0 && (lp.length > 2 || RANK[lp] < 400)) list.unshift(lp);
    list = list.slice(0, typed ? 2 : 3).map(function (w) { return fix(caseLike(part, w)); });
    return { items: list, typed: typed, auto: auto ? fix(caseLike(part, auto)) : null };
  }
  function correct(before) {                                    // called as a word ends (space, punctuation, Enter): { from, to } or null
    if (!ready()) return null;
    if (cmdish(before)) return null;
    var L = lastWords(before), part = L.part, lp = part.toLowerCase(), to = null;
    if (!part || /\d/.test(part) || U.no[lp]) return null;
    if (lp === 'i') to = 'I';
    else if (/^i'(m|ll|ve|d)$/.test(lp)) to = "I'" + lp.slice(2);
    else if (CONTR[lp]) to = caseLike(part, CONTR[lp]).replace(/^i'/, "I'");
    else if (!known(lp) && lp.length >= 2) { var c = corrections(lp, L.prev, 1, L.prev2)[0]; if (c && (lp.length > 3 || c.c <= 0.9)) to = fix(caseLike(part, c.w)); }
    if (!to || to === part) return null;
    return { from: part, to: to };
  }
  function learn(word) { if (!ready() || !word) return; var w = String(word).toLowerCase(); U.no[w] = 1; U.u[w] = (U.u[w] || 0) + 2; SORTED = null; saveUser(); }
  function commit(text) {                                       // a message that was sent: its words and word pairs count for next time
    if (!ready() || !text) return;
    String(text).toLowerCase().split(/[.!?\n]+/).forEach(function (s) {
      var t = s.match(/[a-z']+/g) || [], i;
      for (i = 0; i < t.length; i++) { if (t[i].length > 1 && t[i].length < 20) { U.u[t[i]] = (U.u[t[i]] || 0) + 1; if (RANK[t[i]] === undefined) SORTED = null; } if (i) U.b[t[i - 1] + ' ' + t[i]] = (U.b[t[i - 1] + ' ' + t[i]] || 0) + 1; if (i > 1) { var k3 = t[i - 2] + ' ' + t[i - 1] + ' ' + t[i]; U.t[k3] = (U.t[k3] || 0) + 1; } }
    });
    saveUser();
  }

  // ------------------------------------------------------------------ swipe
  var NS = 28;
  function resample(p, n) {
    var d = [0], i, tot, out = [], k = 0, t, f;
    for (i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
    tot = d[d.length - 1];
    if (!tot) { for (i = 0; i < n; i++) out.push({ x: p[0].x, y: p[0].y }); return out; }
    for (i = 0; i < n; i++) { t = tot * i / (n - 1); while (k < d.length - 2 && d[k + 1] < t) k++; f = (t - d[k]) / ((d[k + 1] - d[k]) || 1); out.push({ x: p[k].x + (p[k + 1].x - p[k].x) * f, y: p[k].y + (p[k + 1].y - p[k].y) * f }); }
    return out;
  }
  function flIndex() {
    if (FL) return FL;
    FL = Object.create(null);
    var n = Math.min(W.length, 30000), i, w;
    for (i = 0; i < n; i++) { w = W[i]; if (w.length < 2 || /'/.test(w) && w.length < 3) continue; var k = w[0] + w[w.length - 1]; (FL[k] || (FL[k] = [])).push(i); }
    return FL;
  }
  function nearKeys(pt, K, kw, max) {
    var o = []; Object.keys(K).forEach(function (c) { var d = Math.hypot(K[c].x - pt.x, K[c].y - pt.y); if (d < kw * 1.25) o.push({ c: c, d: d }); });
    o.sort(function (a, b) { return a.d - b.d; }); return o.slice(0, max);
  }
  function swipe(pts, K, kw, before) {
    if (!ready() || !pts || pts.length < 2) return [];
    var L = lastWords(before || ''), prev = L.prev, prev2 = L.prev2, P = resample(pts, NS), F = flIndex(), starts = nearKeys(pts[0], K, kw, 3), ends = nearKeys(pts[pts.length - 1], K, kw, 3), out = [], seen = {};
    var plen = 0, i; for (i = 1; i < pts.length; i++) plen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    starts.forEach(function (s) { ends.forEach(function (e) {
      (F[s.c + e.c] || []).forEach(function (wi) {
        var w = W[wi], letters = w.replace(/'/g, ''), tpl = [], j, c, k = 0, ok = true, mind, q;
        if (seen[w]) return;
        for (j = 0; j < letters.length; j++) { c = K[letters[j]]; if (!c) { ok = false; break; } if (!tpl.length || letters[j] !== letters[j - 1]) tpl.push(c); }
        if (!ok) return;
        for (j = 0; j < tpl.length && ok; j++) {                                    // every letter passed close by, in order
          mind = 1e9; for (q = k; q < pts.length; q++) { var dd = Math.hypot(pts[q].x - tpl[j].x, pts[q].y - tpl[j].y); if (dd < mind) { mind = dd; if (dd < kw * 0.6) { k = q; break; } } }
          if (mind > kw * 1.1) ok = false;
        }
        if (!ok) return;
        var tl = 0; for (j = 1; j < tpl.length; j++) tl += Math.hypot(tpl[j].x - tpl[j - 1].x, tpl[j].y - tpl[j - 1].y);
        if (tl > 0 && (plen / tl > 2.4 || plen / tl < 0.45)) return;
        var T2 = resample(tpl.length > 1 ? tpl : [tpl[0], tpl[0]], NS), loc = 0;
        for (j = 0; j < NS; j++) loc += Math.hypot(T2[j].x - P[j].x, T2[j].y - P[j].y);
        loc = loc / NS / kw;
        seen[w] = 1; out.push({ w: w, s: -(loc * loc) / (2 * 0.3 * 0.3) + 0.55 * score(w, prev, prev2) });
      });
    }); });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.filter(function (x, i) { return i === 0 || (x.s > out[0].s - 3.5 && (RANK[x.w] < 12000 || U.u[x.w])); }).slice(0, 4).map(function (x) { return fix(x.w); });   // other words it could be: only ones that are close and common enough
  }

  SIC.kbdlm = { ready: ready, suggest: suggest, correct: correct, learn: learn, commit: commit, swipe: swipe, score: function (w, p, p2) { ready(); return score(w, p || '', p2 || ''); }, known: function (w) { ready(); return known(String(w).toLowerCase()); },
    _corrections: function (w, p) { ready(); return corrections(w, p || '', 5); }, _completions: function (w, p) { ready(); return completions(w, p || '', 6); }, _user: function () { ready(); return U; } };
})();
