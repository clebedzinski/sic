/* ============================================================================================
   SIC QR (v0.11.0 work): a small QR code encoder, pure JS, no libraries (loads in Node for tests).
   Used by Duo sync to show a pairing code the other phone's camera app can read.
   SICQR.encode(text, { ecc: 'L'|'M'|'Q'|'H', minVersion: 1..40, mask: 0..7 | undefined }) -> { version, size, ecc, mask, modules }
     modules[y][x] is 1 for a dark module. Text is encoded as digits, alphanumeric (0-9 A-Z space $%*+-./:) or UTF-8 bytes, whichever is smallest.
   SICQR.svg(qr, { scale, margin, dark, light }) -> an SVG string (quiet zone included, 4 modules by default).
   SICQR.capacity(version, ecc, mode) -> how many characters fit.
   ============================================================================================ */
(function (root) {
  'use strict';

  var ECC = { L: 0, M: 1, Q: 2, H: 3 }, FMT = [1, 0, 3, 2];                // the two format bits for L, M, Q, H
  // error-correction codewords per block, and the number of blocks, for versions 1..40 (index 0 is unused); from the QR standard (ISO/IEC 18004)
  var EPB = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  ];
  var NBL = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  ];
  var ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

  function rawModules(v) {                                                   // modules that carry data or error correction
    var r = (16 * v + 128) * v + 64, n;
    if (v >= 2) { n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  }
  function dataWords(v, e) { return Math.floor(rawModules(v) / 8) - EPB[e][v] * NBL[e][v]; }

  // ---- Reed-Solomon over GF(256) (polynomial 0x11D)
  var EXP = [], LOG = [];
  (function () { var x = 1, i; for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function mul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function divisor(deg) {
    var r = [], i, j, root = 1;
    for (i = 0; i < deg - 1; i++) r.push(0);
    r.push(1);
    for (i = 0; i < deg; i++) {
      for (j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; }
      root = mul(root, 2);
    }
    return r;
  }
  function remainder(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ r.shift();
      r.push(0);
      div.forEach(function (c, i) { r[i] ^= mul(c, f); });
    });
    return r;
  }

  // ---- text -> segment
  function utf8(s) {
    var out = [], i, c, d;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      if (c >= 0xD800 && c < 0xDC00 && i + 1 < s.length) { d = s.charCodeAt(i + 1); if (d >= 0xDC00 && d < 0xE000) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i++; } }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function segment(text) {
    var i, bits = [], b;
    function put(v, n) { for (var k = n - 1; k >= 0; k--) bits.push((v >>> k) & 1); }
    if (/^[0-9]*$/.test(text)) {
      for (i = 0; i < text.length; i += 3) { b = text.substr(i, 3); put(parseInt(b, 10), b.length * 3 + 1); }
      return { mode: 'num', ind: 1, count: text.length, bits: bits };
    }
    if (text.split('').every(function (c) { return ALNUM.indexOf(c) >= 0; })) {
      for (i = 0; i + 1 < text.length; i += 2) put(ALNUM.indexOf(text[i]) * 45 + ALNUM.indexOf(text[i + 1]), 11);
      if (i < text.length) put(ALNUM.indexOf(text[i]), 6);
      return { mode: 'alnum', ind: 2, count: text.length, bits: bits };
    }
    b = utf8(text);
    b.forEach(function (v) { put(v, 8); });
    return { mode: 'byte', ind: 4, count: b.length, bits: bits };
  }
  function countBits(mode, v) {
    var k = v <= 9 ? 0 : v <= 26 ? 1 : 2;
    return { num: [10, 12, 14], alnum: [9, 11, 13], byte: [8, 16, 16] }[mode][k];
  }
  function capacity(v, e, mode) {                                            // characters that fit in a version (for the given mode)
    var bits = dataWords(v, ECC[e]) * 8 - 4 - countBits(mode, v), n;
    if (bits < 0) return 0;
    if (mode === 'num') { n = Math.floor(bits / 10) * 3; bits -= Math.floor(bits / 10) * 10; return n + (bits >= 7 ? 2 : bits >= 4 ? 1 : 0); }
    if (mode === 'alnum') { n = Math.floor(bits / 11) * 2; bits -= Math.floor(bits / 11) * 11; return n + (bits >= 6 ? 1 : 0); }
    return Math.floor(bits / 8);
  }

  // ---- the matrix
  function encode(text, o) {
    o = o || {};
    text = String(text == null ? '' : text);
    var e = ECC[o.ecc || 'M'], seg = segment(text), v, bits, cap, i, size, mod, fn, words, blocks, all, best, bestPen, m, pen;
    if (e === undefined) throw new Error('ecc must be L, M, Q or H');
    for (v = Math.max(1, o.minVersion || 1); ; v++) {
      if (v > 40) throw new Error('too much text for a QR code');
      cap = dataWords(v, e) * 8;
      if (4 + countBits(seg.mode, v) + seg.bits.length <= cap) break;
    }
    bits = [];
    function put(x, n) { for (var k = n - 1; k >= 0; k--) bits.push((x >>> k) & 1); }
    put(seg.ind, 4); put(seg.count, countBits(seg.mode, v));
    seg.bits.forEach(function (b) { bits.push(b); });
    put(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    words = [];
    for (i = 0; i < bits.length; i += 8) { var w = 0; for (m = 0; m < 8; m++) w = (w << 1) | bits[i + m]; words.push(w); }
    for (i = 0; words.length < cap / 8; i++) words.push(i % 2 ? 0x11 : 0xEC);

    // blocks, error correction, interleave
    var nb = NBL[e][v], eb = EPB[e][v], raw = Math.floor(rawModules(v) / 8), shortN = nb - raw % nb, shortLen = Math.floor(raw / nb), div = divisor(eb), k = 0, d;
    blocks = [];
    for (i = 0; i < nb; i++) {
      d = words.slice(k, k + shortLen - eb + (i < shortN ? 0 : 1)); k += d.length;
      var ec = remainder(d, div);
      if (i < shortN) d.push(0);
      blocks.push(d.concat(ec));
    }
    all = [];
    for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (b, j) { if (i !== shortLen - eb || j >= shortN) all.push(b[i]); });

    size = v * 4 + 17;
    mod = []; fn = [];
    for (i = 0; i < size; i++) { mod.push(new Array(size).fill(0)); fn.push(new Array(size).fill(0)); }
    function setFn(x, y, dark) { mod[y][x] = dark ? 1 : 0; fn[y][x] = 1; }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFn(xx, yy, dist !== 2 && dist !== 4);
      }
    }
    function align(cx, cy) { for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
    function formatBits(mask) {
      var data = (FMT[e] << 3) | mask, rem = data, b, i;
      for (i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      b = ((data << 10) | rem) ^ 0x5412;
      function bit(n) { return ((b >>> n) & 1) === 1; }
      for (i = 0; i <= 5; i++) setFn(8, i, bit(i));
      setFn(8, 7, bit(6)); setFn(8, 8, bit(7)); setFn(7, 8, bit(8));
      for (i = 9; i < 15; i++) setFn(14 - i, 8, bit(i));
      for (i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(i));
      for (i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(i));
      setFn(8, size - 8, true);
    }
    for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    if (v > 1) {
      var na = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2, pos = [6], p, a, b2;
      for (p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
      for (a = 0; a < na; a++) for (b2 = 0; b2 < na; b2++) {
        if ((a === 0 && b2 === 0) || (a === 0 && b2 === na - 1) || (a === na - 1 && b2 === 0)) continue;
        align(pos[a], pos[b2]);
      }
    }
    formatBits(0);
    if (v >= 7) {
      var rem = v, vb, a2, b3;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      vb = (v << 12) | rem;
      for (i = 0; i < 18; i++) { var bt = ((vb >>> i) & 1) === 1; a2 = size - 11 + i % 3; b3 = Math.floor(i / 3); setFn(a2, b3, bt); setFn(b3, a2, bt); }
    }
    // the data, zig-zag from the bottom right
    var bi = 0, right, vert, j, x, y, up;
    for (right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
        x = right - j; up = ((right + 1) & 2) === 0; y = up ? size - 1 - vert : vert;
        if (!fn[y][x] && bi < all.length * 8) { mod[y][x] = (all[bi >>> 3] >>> (7 - (bi & 7))) & 1; bi++; }
      }
    }
    function mask(mk) {
      var yy, xx, inv;
      for (yy = 0; yy < size; yy++) for (xx = 0; xx < size; xx++) {
        switch (mk) {
          case 0: inv = (xx + yy) % 2 === 0; break;
          case 1: inv = yy % 2 === 0; break;
          case 2: inv = xx % 3 === 0; break;
          case 3: inv = (xx + yy) % 3 === 0; break;
          case 4: inv = (Math.floor(xx / 3) + Math.floor(yy / 2)) % 2 === 0; break;
          case 5: inv = xx * yy % 2 + xx * yy % 3 === 0; break;
          case 6: inv = (xx * yy % 2 + xx * yy % 3) % 2 === 0; break;
          default: inv = ((xx + yy) % 2 + xx * yy % 3) % 2 === 0;
        }
        if (!fn[yy][xx] && inv) mod[yy][xx] ^= 1;
      }
    }
    function penalty() {
      var r = 0, yy, xx, run, col, dark = 0, hist;
      function lineScore(get) {                                              // runs of 5 or more, and the 1:1:3:1:1 finder look-alikes
        var s = 0, n = 0, c = -1, i2, h2 = [0, 0, 0, 0, 0, 0, 0], total, core;
        for (i2 = 0; i2 < size; i2++) {
          var q = get(i2);
          if (q === c) { n++; if (n === 5) s += 3; else if (n > 5) s++; }
          else { c = q; n = 1; }
        }
        // finder-like: dark, light, dark x3, light, dark with 4 light on either side
        var line = []; for (i2 = 0; i2 < size; i2++) line.push(get(i2));
        for (i2 = 0; i2 + 11 <= size; i2++) {
          var a1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], a2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1], ok1 = true, ok2 = true, t;
          for (t = 0; t < 11; t++) { if (line[i2 + t] !== a1[t]) ok1 = false; if (line[i2 + t] !== a2[t]) ok2 = false; }
          if (ok1) s += 40; if (ok2) s += 40;
        }
        return s;
      }
      for (yy = 0; yy < size; yy++) r += lineScore(function (i2) { return mod[yy][i2]; });
      for (xx = 0; xx < size; xx++) r += lineScore(function (i2) { return mod[i2][xx]; });
      for (yy = 0; yy < size - 1; yy++) for (xx = 0; xx < size - 1; xx++) { col = mod[yy][xx]; if (col === mod[yy][xx + 1] && col === mod[yy + 1][xx] && col === mod[yy + 1][xx + 1]) r += 3; }
      for (yy = 0; yy < size; yy++) for (xx = 0; xx < size; xx++) dark += mod[yy][xx];
      var tot = size * size, kk = Math.ceil(Math.abs(dark * 20 - tot * 10) / tot) - 1;
      r += Math.max(0, kk) * 10;
      return r;
    }
    if (o.mask === undefined || o.mask === null) {
      best = 0; bestPen = Infinity;
      for (m = 0; m < 8; m++) { mask(m); formatBits(m); pen = penalty(); if (pen < bestPen) { best = m; bestPen = pen; } mask(m); }
    } else best = o.mask & 7;
    mask(best); formatBits(best);
    return { version: v, size: size, ecc: o.ecc || 'M', mask: best, mode: seg.mode, modules: mod };
  }

  function svg(qr, o) {
    o = o || {};
    var m = o.margin === undefined ? 4 : o.margin, s = o.scale || 4, n = qr.size + m * 2, d = [], x, y, run;
    for (y = 0; y < qr.size; y++) {
      for (x = 0; x < qr.size; x++) {
        if (!qr.modules[y][x]) continue;
        run = 1; while (x + run < qr.size && qr.modules[y][x + run]) run++;
        d.push('M' + (x + m) + ',' + (y + m) + 'h' + run + 'v1h-' + run + 'z');
        x += run - 1;
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" width="' + n * s + '" height="' + n * s + '" shape-rendering="crispEdges" role="img" aria-label="QR code">' +
      '<rect width="' + n + '" height="' + n + '" fill="' + (o.light || '#fff') + '"/><path d="' + d.join('') + '" fill="' + (o.dark || '#000') + '"/></svg>';
  }

  var API = { encode: encode, svg: svg, capacity: capacity, dataWords: dataWords };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.SICQR = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
