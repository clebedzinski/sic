/* ============================================================================================
   SIC link code (v0.11.0 work): squeezes a WebRTC session description (a data-channel offer or answer) into a short text code that two
   phones can swap by copy / paste, a share sheet or a QR code, and builds the description back on the other side.
   Pure JS (loads in Node for tests). Only the parts a data-channel-only call needs are kept: the ICE user fragment and password, the DTLS
   fingerprint (SHA-256), the role, and the address candidates (IPv4 / IPv6 / mDNS host names, UDP).
   SICSDP.parse(sdp)  -> { type?: 'offer'|'answer', ufrag, pwd, fp: [32 bytes], setup, cands: [{ t: 'host'|'srflx'|'relay', a: '192.168.1.5', p: 54321 }] }
   SICSDP.build(info, type) -> an SDP string a browser accepts as a remote description
   SICSDP.pack(info, type) -> Uint8Array;  SICSDP.unpack(bytes) -> { type, info }
   SICSDP.toCode(info, type) -> 'SICL-XXXXX-XXXXX-...' (Crockford base32, a CRC-16 at the end);  SICSDP.fromCode(text) -> { type, info } or null (wrong code)
   ============================================================================================ */
(function (root) {
  'use strict';
  var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', VER = 1;
  var KIND = { host: 0, srflx: 1, relay: 2 }, KINDS = ['host', 'srflx', 'relay'];

  function crc16(a) {
    var c = 0xFFFF, i, j;
    for (i = 0; i < a.length; i++) { c ^= a[i] << 8; for (j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }
    return c;
  }
  function ascii(s) { var o = [], i; for (i = 0; i < s.length; i++) o.push(s.charCodeAt(i) & 127); return o; }
  function fromAscii(a) { var s = '', i; for (i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return s; }
  function isV4(a) { return /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(a) && a.split('.').every(function (n) { return +n <= 255; }); }
  function v6bytes(a) {                                                      // an IPv6 text address -> 16 bytes, or null
    var parts, head, tail, i, out = [], g;
    if (!/^[0-9a-fA-F:]+$/.test(a) || a.indexOf(':') < 0) return null;
    parts = a.split('::');
    if (parts.length > 2) return null;
    head = parts[0] ? parts[0].split(':') : []; tail = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
    if (parts.length === 1 && head.length !== 8) return null;
    if (parts.length === 2 && head.length + tail.length > 7) return null;
    while (parts.length === 2 && head.length + tail.length < 8) head.push('0');
    g = head.concat(tail);
    for (i = 0; i < 8; i++) { if (!/^[0-9a-fA-F]{1,4}$/.test(g[i])) return null; var n = parseInt(g[i], 16); out.push(n >> 8, n & 255); }
    return out;
  }
  function v6text(b) { var o = [], i; for (i = 0; i < 16; i += 2) o.push(((b[i] << 8) | b[i + 1]).toString(16)); return o.join(':'); }

  // ---- parse a description
  function parse(sdp) {
    var info = { ufrag: '', pwd: '', fp: null, setup: 'actpass', cands: [] }, lines = String(sdp || '').split(/\r?\n/), seen = {};
    lines.forEach(function (l) {
      var m;
      if ((m = /^a=ice-ufrag:(\S+)/.exec(l))) info.ufrag = m[1];
      else if ((m = /^a=ice-pwd:(\S+)/.exec(l))) info.pwd = m[1];
      else if ((m = /^a=fingerprint:sha-256 ([0-9A-Fa-f:]+)/.exec(l))) info.fp = m[1].split(':').map(function (h) { return parseInt(h, 16); });
      else if ((m = /^a=setup:(\w+)/.exec(l))) info.setup = m[1];
      else if ((m = /^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx|relay)/i.exec(l))) {
        var c = { t: m[3].toLowerCase(), a: m[1], p: +m[2] }, k = c.a + '|' + c.p;
        if (!seen[k] && c.p > 0 && c.p < 65536) { seen[k] = 1; info.cands.push(c); }
      }
    });
    return info;
  }

  // ---- build a description
  function build(info, type) {
    var out = ['v=0', 'o=- 4611731400430051336 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
      'a=ice-ufrag:' + info.ufrag, 'a=ice-pwd:' + info.pwd, 'a=ice-options:trickle',
      'a=fingerprint:sha-256 ' + info.fp.map(function (b) { return (b < 16 ? '0' : '') + b.toString(16).toUpperCase(); }).join(':'),
      'a=setup:' + (type === 'answer' ? 'active' : 'actpass'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144'];
    info.cands.forEach(function (c, i) {
      var pri = c.t === 'host' ? 2113937151 - i : c.t === 'srflx' ? 1677729535 - i : 33562623 - i;
      out.push('a=candidate:' + (1000 + i) + ' 1 udp ' + pri + ' ' + c.a + ' ' + c.p + ' typ ' + c.t + (c.t === 'host' ? '' : ' raddr 0.0.0.0 rport 0') + ' generation 0');
    });
    out.push('a=end-of-candidates');                                         // everything we know is already in this description (no trickling)
    return out.join('\r\n') + '\r\n';
  }

  // ---- pack to bytes
  function pack(info, type) {
    var b = [], i, c, v6;
    if (!info.fp || info.fp.length !== 32) throw new Error('no DTLS fingerprint');
    if (!info.ufrag || !info.pwd || info.ufrag.length > 255 || info.pwd.length > 255) throw new Error('no ICE credentials');
    b.push((VER << 4) | (type === 'answer' ? 1 : 0));
    b.push(info.ufrag.length); ascii(info.ufrag).forEach(function (x) { b.push(x); });
    b.push(info.pwd.length); ascii(info.pwd).forEach(function (x) { b.push(x); });
    info.fp.forEach(function (x) { b.push(x); });
    var list = info.cands.filter(function (x) { return !/^fe[89ab]/i.test(x.a); }).slice(0, 8);      // a link-local IPv6 address cannot be reached without its zone
    b.push(list.length);
    for (i = 0; i < list.length; i++) {
      c = list[i];
      if (isV4(c.a)) { b.push(KIND[c.t] << 4 | 0); c.a.split('.').forEach(function (n) { b.push(+n); }); }
      else if ((v6 = v6bytes(c.a))) { b.push(KIND[c.t] << 4 | 1); v6.forEach(function (n) { b.push(n); }); }
      else { b.push(KIND[c.t] << 4 | 2); b.push(c.a.length); ascii(c.a).forEach(function (n) { b.push(n); }); }          // an mDNS host name
      b.push(c.p >> 8, c.p & 255);
    }
    return new Uint8Array(b);
  }
  function unpack(a) {
    var p = 0, info = { ufrag: '', pwd: '', fp: [], setup: 'actpass', cands: [] }, type, n, i, k, kind, len, c;
    function take(m) { if (p + m > a.length) throw new Error('short'); var r = Array.prototype.slice.call(a, p, p + m); p += m; return r; }
    var h = take(1)[0];
    if ((h >> 4) !== VER) throw new Error('version');
    type = (h & 1) ? 'answer' : 'offer';
    len = take(1)[0]; info.ufrag = fromAscii(take(len));
    len = take(1)[0]; info.pwd = fromAscii(take(len));
    info.fp = take(32);
    n = take(1)[0];
    if (n > 8) throw new Error('too many');
    for (i = 0; i < n; i++) {
      k = take(1)[0]; kind = KINDS[k >> 4]; if (!kind) throw new Error('kind');
      if ((k & 15) === 0) c = { t: kind, a: take(4).join('.') };
      else if ((k & 15) === 1) c = { t: kind, a: v6text(take(16)) };
      else if ((k & 15) === 2) { len = take(1)[0]; c = { t: kind, a: fromAscii(take(len)) }; }
      else throw new Error('address');
      len = take(2); c.p = (len[0] << 8) | len[1];
      info.cands.push(c);
    }
    if (p !== a.length) throw new Error('long');
    if (type === 'answer') info.setup = 'active';
    return { type: type, info: info };
  }

  // ---- text code
  function toCode(info, type) {
    var d = Array.prototype.slice.call(pack(info, type)), c = crc16(d), bits = 0, acc = 0, out = '', i;
    d.push(c >> 8, c & 255);
    for (i = 0; i < d.length; i++) { acc = (acc << 8) | d[i]; bits += 8; while (bits >= 5) { out += B32[(acc >>> (bits - 5)) & 31]; bits -= 5; } acc &= (1 << bits) - 1; }
    if (bits) out += B32[(acc << (5 - bits)) & 31];
    return 'SICL-' + out.replace(/(.{5})(?=.)/g, '$1-');
  }
  function fromCode(text) {
    var s = String(text == null ? '' : text).toUpperCase().replace(/[\s\-_.,:;]+/g, ''), bits = 0, acc = 0, d = [], i, ix, c, r;
    if (s.indexOf('SICL') === 0) s = s.slice(4);
    else return null;
    s = s.replace(/O/g, '0').replace(/[IL]/g, '1');
    for (i = 0; i < s.length; i++) {
      ix = B32.indexOf(s[i]);
      if (ix < 0) return null;
      acc = (acc << 5) | ix; bits += 5;
      if (bits >= 8) { d.push((acc >>> (bits - 8)) & 255); bits -= 8; acc &= (1 << bits) - 1; }
    }
    if (d.length < 40 || acc !== 0) return null;                               // leftover bits must be padding zeros
    c = (d[d.length - 2] << 8) | d[d.length - 1];
    d = d.slice(0, d.length - 2);
    if (crc16(d) !== c) return null;
    try { r = unpack(d); } catch (e) { return null; }
    return r;
  }

  var API = { parse: parse, build: build, pack: pack, unpack: unpack, toCode: toCode, fromCode: fromCode, crc16: crc16 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.SICSDP = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
