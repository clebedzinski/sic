/* ============================================================================================
   SIC link protocol (v0.11.0 work): what two linked phones say to each other, and what a phone accepts.
   Pure JS (loads in Node for tests). Everything that arrives is untrusted: clean() returns a safe copy of a message (right types, clamped
   numbers, short strings, colours that really are colours) or null; merge() folds a clean message into the partner mirror.
   Nothing here touches the phone's own workout, history or settings.
   SICPROTO.clean(msg)            -> safe message or null
   SICPROTO.merge(remote, msg, t) -> remote (the same object, updated); t = this phone's clock when it arrived
   SICPROTO.snapshot(src)         -> the message that describes MY workout, from plain data (see snapshot() below)
   SICPROTO.restLeft(remote, t)   -> ms the partner still has on their rest timer
   SICPROTO.newRemote()           -> an empty mirror
   (v0.11.2: { t:'rr' } messages carry a game of Retro Rest played together; clean() checks them too, merge() leaves them alone)
   ============================================================================================ */
(function (root) {
  'use strict';
  var V = 1, MAXEX = 60, MAXSETS = 20, MAXBYTES = 65536;
  var TYPES = { Normal: 1, Warmup: 1, Drop: 1, Failure: 1, Top: 1, Hold: 1, Cardio: 1, Super: 1 };

  function str(v, n) { return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, n) : ''; }
  function int(v, lo, hi, d) { var x = typeof v === 'number' ? v : parseFloat(v); if (!isFinite(x)) return d; x = Math.floor(x); return x < lo ? lo : x > hi ? hi : x; }
  function numStr(v) {                                                       // a weight or rep count as short text ("", "135", "27.5")
    var x;
    if (typeof v === 'number') x = v; else if (typeof v === 'string' && v.trim() !== '') x = parseFloat(v); else return '';
    if (!isFinite(x) || x < 0) return '';
    x = Math.min(x, 2000);
    return String(Math.round(x * 100) / 100);
  }
  function hex(v, d) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : d; }
  function font(v) { return typeof v === 'string' && /^[A-Za-z0-9 ,'"._-]{1,80}$/.test(v) ? v : ''; }
  function slug(v) { return typeof v === 'string' && /^[a-z0-9_~-]{1,40}$/.test(v) ? v : ''; }
  function bool(v) { return v === true || v === 1; }
  function isType(v) { return typeof v === 'string' && Object.prototype.hasOwnProperty.call(TYPES, v); }     // (own names only: "constructor" and "__proto__" are not set types)
  function blank(v) { return v === '' || v === null || v === undefined || (typeof v === 'string' && v.trim() === ''); }

  function cleanProfile(p) {
    if (!p || typeof p !== 'object') return null;
    return { name: str(p.name, 24), accent: hex(p.accent, '#f59e0b'), bg: hex(p.bg, '#0b0f17'), card: hex(p.card, '#151b28'), border: hex(p.border, '#2a3550'), text: hex(p.text, '#e8eefc'),
      font: font(p.font), skin: slug(p.skin), theme: slug(p.theme), themeName: str(p.themeName, 24) };
  }
  function cleanWorkout(w) {
    var ex = [], out;
    if (w === null) return null;
    if (!w || typeof w !== 'object') return undefined;
    (Array.isArray(w.ex) ? w.ex : []).slice(0, MAXEX).forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var sets = [];
      (Array.isArray(e.sets) ? e.sets : []).slice(0, MAXSETS).forEach(function (s) {
        if (!s || typeof s !== 'object') return;
        sets.push({ ty: isType(s.ty) ? s.ty : 'Normal', w: numStr(s.w), r: numStr(s.r), d: bool(s.d) ? 1 : 0 });
      });
      ex.push({ n: str(e.n, 40), m: str(e.m, 16).toUpperCase(), cardio: bool(e.cardio) ? 1 : 0, sets: sets });
    });
    out = { routine: str(w.routine, 40), day: str(w.day, 40), startedAt: int(w.startedAt, 0, 4102444800000, 0), ex: ex, cur: [0, 0], rest: null, fin: null };
    if (Array.isArray(w.cur)) out.cur = [int(w.cur[0], 0, MAXEX - 1, 0), int(w.cur[1], 0, MAXSETS - 1, 0)];
    if (w.rest && typeof w.rest === 'object') out.rest = { left: int(w.rest.left, 0, 3600000, 0), len: int(w.rest.len, 0, 3600000, 0) };
    if (w.fin && typeof w.fin === 'object') out.fin = { sets: int(w.fin.sets, 0, 999, 0), vol: int(w.fin.vol, 0, 99999999, 0), prs: int(w.fin.prs, 0, 99, 0) };
    return out;
  }

  function clean(m) {
    var o, w;
    if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string') return null;
    try { if (JSON.stringify(m).length > MAXBYTES) return null; } catch (e) { return null; }
    switch (m.t) {
      case 'hello': return { t: 'hello', v: int(m.v, 0, 99, 0), id: str(m.id, 40), name: str(m.name, 24), profile: cleanProfile(m.profile), allowEdit: bool(m.allowEdit) };
      case 'prof': o = cleanProfile(m.profile); return o ? { t: 'prof', profile: o } : null;
      case 'allow': return { t: 'allow', edit: bool(m.edit) };
      case 'snap': w = cleanWorkout(m.w); return w === undefined ? null : { t: 'snap', w: w };
      case 'set': return { t: 'set', ei: int(m.ei, 0, MAXEX - 1, 0), si: int(m.si, 0, MAXSETS - 1, 0), ty: isType(m.ty) ? m.ty : 'Normal', w: numStr(m.w), r: numStr(m.r), d: bool(m.d) ? 1 : 0 };
      case 'cur': return { t: 'cur', ei: int(m.ei, 0, MAXEX - 1, 0), si: int(m.si, 0, MAXSETS - 1, 0) };
      case 'rest': return { t: 'rest', left: int(m.left, 0, 3600000, 0), len: int(m.len, 0, 3600000, 0) };
      case 'fin': return { t: 'fin', sets: int(m.sets, 0, 999, 0), vol: int(m.vol, 0, 99999999, 0), prs: int(m.prs, 0, 99, 0) };
      case 'edit':
        if (m.f !== 'w' && m.f !== 'r' && m.f !== 'd' && m.f !== 'ty') return null;
        if (m.f === 'ty') { if (!isType(m.v)) return null; o = m.v; }                          // (a made-up set type is refused, not turned into "Normal")
        else if (m.f === 'd') o = bool(m.v) ? 1 : 0;
        else { o = numStr(m.v); if (o === '' && !blank(m.v)) return null; }                    // (a negative or garbled number is refused, not turned into "clear the box")
        return { t: 'edit', n: str(m.n, 40), ei: int(m.ei, 0, MAXEX - 1, 0), si: int(m.si, 0, MAXSETS - 1, 0), f: m.f, v: o };
      case 'rr': return cleanRr(m);
      default: return null;
    }
  }

  // Retro Rest played together (v0.11.2): { t:'rr', op, id, ... }  (see sic-lockstep.js / sic-retronet.js)
  //   cap {on}                      this phone can play Retro Rest together right now (Retro Rest unlocked + the setting on)
  //   inv {id, g, seed, d}          "let's play game g": the seed of the game, d = ticks of input delay        acc {id}   dec {id, why}   leave {id}
  //   in  {id, k, m:[..]}           my buttons (16 bit numbers) for ticks k, k+1, ...                          hs {id, k, h}   a fingerprint of the game at tick k
  function cleanRr(m) {
    var op = typeof m.op === 'string' ? m.op : '', id = slug(m.id), i, list, seed, k;
    switch (op) {
      case 'cap': return { t: 'rr', op: 'cap', on: bool(m.on) ? 1 : 0, v: int(m.v, 0, 99, 0) };
      case 'inv':
        seed = typeof m.seed === 'number' && isFinite(m.seed) ? Math.floor(m.seed) : -1;
        if (!id || !slug(m.g) || seed < 0 || seed > 4294967295) return null;
        return { t: 'rr', op: 'inv', id: id, g: slug(m.g), seed: seed, d: int(m.d, 1, 8, 3) };
      case 'acc': return id ? { t: 'rr', op: 'acc', id: id } : null;
      case 'dec': return id ? { t: 'rr', op: 'dec', id: id, why: slug(m.why) } : null;
      case 'leave': return id ? { t: 'rr', op: 'leave', id: id } : null;
      case 'in':
        if (!id || !Array.isArray(m.m) || !m.m.length || m.m.length > 16 || typeof m.k !== 'number') return null;
        k = int(m.k, 0, 10000000, -1); if (k < 0) return null;
        list = [];
        for (i = 0; i < m.m.length; i++) { if (typeof m.m[i] !== 'number' || !isFinite(m.m[i])) return null; list.push(int(m.m[i], 0, 65535, 0)); }
        return { t: 'rr', op: 'in', id: id, k: k, m: list };
      case 'hs':
        k = typeof m.k === 'number' ? int(m.k, 0, 10000000, -1) : -1;
        if (!id || k < 0 || typeof m.h !== 'number' || !isFinite(m.h)) return null;
        return { t: 'rr', op: 'hs', id: id, k: k, h: int(m.h, 0, 4294967295, 0) };
      default: return null;
    }
  }

  function newRemote() { return { id: '', name: '', profile: null, allowEdit: false, w: null, restAt: 0, seen: 0, hello: false }; }
  function merge(R, m, t) {
    var s, e;
    if (!R || !m) return R;
    R.seen = t || 0;
    switch (m.t) {
      case 'hello': R.hello = true; R.id = m.id; R.name = m.name || (m.profile && m.profile.name) || ''; R.profile = m.profile; R.allowEdit = m.allowEdit; break;
      case 'prof': R.profile = m.profile; if (m.profile.name) R.name = m.profile.name; break;
      case 'allow': R.allowEdit = m.edit; break;
      case 'snap': R.w = m.w; R.restAt = t || 0; break;
      case 'set':
        if (!R.w || !R.w.ex[m.ei]) break;
        e = R.w.ex[m.ei]; while (e.sets.length <= m.si && e.sets.length < MAXSETS) e.sets.push({ ty: 'Normal', w: '', r: '', d: 0 });
        s = e.sets[m.si]; if (s) { s.ty = m.ty; s.w = m.w; s.r = m.r; s.d = m.d; }
        break;
      case 'cur': if (R.w) R.w.cur = [m.ei, m.si]; break;
      case 'rest': if (R.w) { R.w.rest = m.left > 0 ? { left: m.left, len: m.len } : null; R.restAt = t || 0; } break;
      case 'fin': if (R.w) R.w.fin = { sets: m.sets, vol: m.vol, prs: m.prs }; break;
      default: break;
    }
    return R;
  }
  function restLeft(R, t) { return R && R.w && R.w.rest ? Math.max(0, R.w.rest.left - Math.max(0, (t || 0) - R.restAt)) : 0; }

  // my own workout as a message: src = { routine, day, startedAt, ex: [{ name, muscle, cardio, sets: [{ type, weight, reps, done }] }], cur: [ei, si], rest: { left, len } | null }, or null for "no workout"
  function snapshot(src) {
    if (!src) return { t: 'snap', w: null };
    return clean({ t: 'snap', w: { routine: src.routine, day: src.day, startedAt: src.startedAt, cur: src.cur, rest: src.rest,
      ex: (src.ex || []).map(function (e) { return { n: e.name, m: e.muscle, cardio: e.cardio, sets: (e.sets || []).map(function (s) { return { ty: s.type, w: s.weight, r: s.reps, d: s.done }; }) }; }) } });
  }
  var API = { clean: clean, merge: merge, snapshot: snapshot, restLeft: restLeft, newRemote: newRemote, cleanProfile: cleanProfile, V: V, MAXBYTES: MAXBYTES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.SICPROTO = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
