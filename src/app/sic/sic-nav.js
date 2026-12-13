/* ============================================================================================
   SIC navigation helpers (v0.12.0 work): which thing is next when a controller says "down"?  Pure functions (they load in Node for tests), no DOM.
   Rects are plain { x, y, w, h } (left, top, width, height), in any one coordinate space.
     SICNAV.pick(cur, list, dir)   the index in `list` of the best neighbour of `cur` in 'up' | 'down' | 'left' | 'right', or -1
                                   (what is in the same row / column wins, then what is straight ahead and near)
     SICNAV.first(list)            the top-left-most one (reading order), or -1
     SICNAV.nearest(pt, list)      the one closest to a point { x, y }, or -1
     SICNAV.layout(box, vw, vh, m) keeps a floating box { x, y, w, h } fully on a screen of vw x vh with a margin m
   ============================================================================================ */
(function (root) {
  'use strict';
  function gap(a0, a1, b0, b1) { return a1 < b0 ? b0 - a1 : b1 < a0 ? a0 - b1 : 0; }           // empty space between two intervals (0 when they overlap)
  function pick(cur, list, dir) {
    var cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2, best = -1, bs = Infinity, aligned = -1, as = Infinity, i, r, rx, ry, fwd, lat, off, sc, ok;
    for (i = 0; i < list.length; i++) {
      r = list[i];
      if (!r || r === cur) continue;
      rx = r.x + r.w / 2; ry = r.y + r.h / 2;
      if (dir === 'down') { ok = ry > cy && r.y + r.h > cur.y + cur.h; fwd = r.y - (cur.y + cur.h); lat = gap(cur.x, cur.x + cur.w, r.x, r.x + r.w); off = Math.abs(rx - cx); }
      else if (dir === 'up') { ok = ry < cy && r.y < cur.y; fwd = cur.y - (r.y + r.h); lat = gap(cur.x, cur.x + cur.w, r.x, r.x + r.w); off = Math.abs(rx - cx); }
      else if (dir === 'right') { ok = rx > cx && r.x + r.w > cur.x + cur.w; fwd = r.x - (cur.x + cur.w); lat = gap(cur.y, cur.y + cur.h, r.y, r.y + r.h); off = Math.abs(ry - cy); }
      else if (dir === 'left') { ok = rx < cx && r.x < cur.x; fwd = cur.x - (r.x + r.w); lat = gap(cur.y, cur.y + cur.h, r.y, r.y + r.h); off = Math.abs(ry - cy); }
      else return -1;
      if (!ok) continue;
      if (fwd < 0) fwd = 0;                                                       // overlapping edges count as touching
      sc = fwd + 3 * lat + 0.25 * off;                                            // straight ahead first, then near, then in line
      if (sc < bs - 1e-9) { bs = sc; best = i; }
      if (lat === 0 && sc < as - 1e-9) { as = sc; aligned = i; }                  // (in the same row / column: even a far one wins over a near one off to the side)
    }
    if (aligned >= 0) return aligned;
    return best;
  }
  function first(list) {
    var best = -1, i, r, b;
    for (i = 0; i < list.length; i++) {
      r = list[i]; if (!r) continue;
      if (best < 0) { best = i; b = r; continue; }
      if (r.y + r.h / 2 < b.y + b.h / 2 - Math.min(r.h, b.h) / 2 || (Math.abs((r.y + r.h / 2) - (b.y + b.h / 2)) <= Math.min(r.h, b.h) / 2 && r.x < b.x)) { best = i; b = r; }
    }
    return best;
  }
  function nearest(pt, list) {
    var best = -1, bd = Infinity, i, r, dx, dy, d;
    for (i = 0; i < list.length; i++) {
      r = list[i]; if (!r) continue;
      dx = Math.max(r.x - pt.x, 0, pt.x - (r.x + r.w)); dy = Math.max(r.y - pt.y, 0, pt.y - (r.y + r.h));
      d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function layout(box, vw, vh, m) {
    m = m || 0;
    var w = Math.min(box.w, Math.max(0, vw - 2 * m)), h = Math.min(box.h, Math.max(0, vh - 2 * m));
    return { x: Math.max(m, Math.min(vw - m - w, box.x)), y: Math.max(m, Math.min(vh - m - h, box.y)), w: w, h: h };
  }
  var API = { pick: pick, first: first, nearest: nearest, layout: layout };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.SICNAV = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
