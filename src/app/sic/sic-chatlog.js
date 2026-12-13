/* SIC 0.27.0: the build chat. Corey asked for Sics to be able to see the whole chat in which SIC was built (with Claude), so he can ask
   about it later: "what did I ask for about skins?", "when did we add Duo?", "what did we decide about the manual?".
   The chat comes in as a file you import on the phone: the claude.ai data export (the .zip, or the conversations.json inside it), or a
   chat saved as text. You pick which chat(s) to keep. Only the words are kept (your messages and Claude's replies, not the code and tool
   runs), and anything that looks like a key or a token is blanked out. It's stored on this phone only (IndexedDB 'sic_chatlog');
   it's never part of the app or the website.
   Sics: with Smart Sics on he searches it (search_build_chat, read_build_chat) and answers from it, quoting short bits; only the
   few bits that match go with the question. With Smart Sics off, "in our chat ..." finds the closest bit on the phone.
   Settings > Sics > The build chat: Open (search and read it), Import, Delete.
   SIC.chatlog = { parse, keep, load, search, around, stats, open, wipe, scrub, fromZip, ready } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC || !SIC.cfg) return;
  var DBN = 'sic_chatlog', ST = 'chats', MAXCH = 1400, MOD = 'sicChatlog', PICK = 'sicChatPick';
  var MEM = null, LOADING = null, UI = { q: '', open: -1, confirm: false };
  SIC.cfg.def('chatlogN', 0);

  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dateText(t, time) { if (!t) return ''; var d = new Date(t); return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() + (time ? ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') : ''); }

  // ------------------------------------------------------------------ storage (this phone only)
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, bad) {
      if (!window.indexedDB) { bad(new Error('This browser has no storage for it (IndexedDB).')); return; }
      var r = indexedDB.open(DBN, 1);
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains(ST)) d.createObjectStore(ST, { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { bad(r.error || new Error('chat storage')); };
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) { return new Promise(function (ok, bad) { var t = d.transaction(ST, mode), s = t.objectStore(ST), r = fn(s); t.oncomplete = function () { ok(r && 'result' in r ? r.result : null); }; t.onerror = function () { bad(t.error || new Error('chat storage')); }; t.onabort = t.onerror; }); });
  }

  // ------------------------------------------------------------------ reading what was picked
  // anything that looks like a key or a token: blanked
  var SECRETS = [/\bAIza[0-9A-Za-z_\-]{30,}/g, /\b(?:ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{30,}/g, /\bgithub_pat_[0-9A-Za-z_]{30,}/g, /\bsk-(?:ant-)?[A-Za-z0-9_\-]{20,}/g,
    /\bxox[abprs]-[0-9A-Za-z\-]{10,}/g, /\b(Bearer|token[=:]\s*)[A-Za-z0-9._\-]{16,}/gi, /\b(?=[A-Za-z0-9_\-]*\d)(?=[A-Za-z0-9_\-]*[A-Za-z])[A-Za-z0-9_\-]{32,}\b/g];
  function scrub(t) { var s = String(t || ''); SECRETS.forEach(function (re) { s = s.replace(re, function (m, a) { return (typeof a === 'string' && /bearer|token/i.test(a) ? a : '') + '[hidden]'; }); }); return s; }
  var NOISE = /^(This block is not supported on your current device yet\.?|\[?(Tool|Attachment) (call|use|result)[^\n]*\]?)$/gim;
  function clean(t) { return scrub(String(t || '').replace(NOISE, '').replace(/\n{3,}/g, '\n\n').trim()); }
  function role(m) {
    var r = String(m.sender || m.role || (m.author && (m.author.role || m.author)) || m.type || '').toLowerCase();
    return r === 'human' || r === 'user' ? 'h' : r === 'assistant' || r === 'claude' || r === 'model' ? 'a' : '';
  }
  function msgText(m) {
    var parts = [];
    if (Array.isArray(m.content)) m.content.forEach(function (c) { if (c && c.type === 'text' && typeof c.text === 'string') parts.push(c.text); });
    else if (typeof m.content === 'string') parts.push(m.content);
    if (!parts.length && typeof m.text === 'string') parts.push(m.text);
    return clean(parts.join('\n\n'));
  }
  function stamp(v) { var t = typeof v === 'number' ? (v < 1e12 ? v * 1000 : v) : Date.parse(v || ''); return isFinite(t) ? t : 0; }
  // one chat from the export: { id, name, msgs: [{ r: 'h'|'a', t, x }] }
  function convOf(c, i) {
    var L = c.chat_messages || c.messages || c.mapping && Object.keys(c.mapping).map(function (k) { return c.mapping[k].message; }).filter(Boolean) || [];
    var msgs = [];
    L.forEach(function (m) { if (!m) return; var r = role(m), x = msgText(m); if (r && x) msgs.push({ r: r, t: stamp(m.created_at || m.create_time || m.timestamp), x: x }); });
    return { id: String(c.uuid || c.id || ('chat' + i)), name: String(c.name || c.title || 'Untitled chat').slice(0, 120), at: stamp(c.updated_at || c.update_time || c.created_at), msgs: msgs };
  }
  // a chat saved as text: "Human: ... / Assistant: ..." (or You / Claude); without those, one note per paragraph block
  function fromText(t, name) {
    var s = String(t || '').replace(/\r/g, ''), re = /^(?:\*\*)?(Human|User|You|Me|Corey|Assistant|Claude|AI)(?:\*\*)?\s*(?:said)?\s*:\s*/gim, cuts = [], m;
    while ((m = re.exec(s))) cuts.push({ at: m.index, end: re.lastIndex, r: /^(assistant|claude|ai)$/i.test(m[1]) ? 'a' : 'h' });
    var msgs = [];
    if (cuts.length >= 2) cuts.forEach(function (c, i) { var x = clean(s.slice(c.end, i + 1 < cuts.length ? cuts[i + 1].at : s.length)); if (x) msgs.push({ r: c.r, t: 0, x: x }); });
    else {                                                                            // no "who said it": paragraphs, grouped into pieces of about 1200 characters
      var cur = '';
      s.split(/\n{2,}/).forEach(function (p) { var x = clean(p); if (!x) return; if (cur && cur.length + x.length > 1200) { msgs.push({ r: 'x', t: 0, x: cur }); cur = ''; } cur = cur ? cur + '\n\n' + x : x; });
      if (cur) msgs.push({ r: 'x', t: 0, x: cur });
    }
    return [{ id: 'text-' + Date.now(), name: name || 'Pasted chat', at: Date.now(), msgs: msgs }];
  }

  // ------------------------------------------------------------------ a saved web page: the shared chat link, opened in Chrome and saved
  // Chrome on Android saves a page as .mhtml (a web archive); on a computer "Save page as" gives .mhtml or .html. The chat is read from the page:
  // your messages and Claude's are told apart by how claude.ai marks them; if the page doesn't say, it's kept as one long chat ("Chat").
  var SEL_H = '[data-testid="user-message"],[data-testid*="user-message"],.font-user-message,[data-message-author-role="user"]';
  var SEL_A = '.font-claude-message,.font-claude-response,[data-testid="assistant-message"],[data-testid*="assistant-message"],[data-message-author-role="assistant"],[data-is-streaming]';
  var BLOCK = /^(P|DIV|LI|UL|OL|PRE|H[1-6]|TABLE|TR|BLOCKQUOTE|SECTION|ARTICLE|HR|DETAILS|SUMMARY|FIGURE|DL|DT|DD)$/;
  function blockText(el) {
    var out = [];
    (function walk(n, pre) {
      if (n.nodeType === 3) { out.push(pre ? n.nodeValue : n.nodeValue.replace(/\s+/g, ' ')); return; }
      if (n.nodeType !== 1) return;
      var t = n.tagName;
      if (t === 'BR') { out.push('\n'); return; }
      var b = BLOCK.test(t), big = t === 'P' || t === 'PRE' || /^H[1-6]$/.test(t) || t === 'UL' || t === 'OL' || t === 'BLOCKQUOTE';
      if (b) out.push(big ? '\n\n' : '\n');
      if (t === 'LI') out.push('• ');
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c, pre || t === 'PRE');
      if (b && t !== 'LI') out.push(big ? '\n\n' : '\n');                          // (list items: one line each)
    })(el, false);
    return out.join('').replace(/[ \t]+\n/g, '\n').replace(/\n (?=\S)/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function fromHtml(html, name) {
    var doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    [].slice.call(doc.querySelectorAll('script,style,noscript,svg,button,template,iframe,[aria-hidden="true"],nav,header,footer,[role="toolbar"],.sr-only')).forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    var title = String((doc.querySelector('title') || {}).textContent || '').replace(/\s*[|\-–—]\s*Claude\s*$/i, '').trim() || name || 'Saved chat';
    var all = [].slice.call(doc.querySelectorAll(SEL_H + ',' + SEL_A));
    all = all.filter(function (n) { return !all.some(function (m) { return m !== n && m.contains(n); }); });
    var msgs = [], main = doc.querySelector('main') || doc.body, roles = {};
    all.forEach(function (n) { roles[n.matches(SEL_H) ? 'h' : 'a'] = 1; });
    if (all.length && !(roles.h && roles.a) && main) {
      // only one side is marked on this page: the other side is the text in between
      var R = roles.h ? 'h' : 'a', O = R === 'h' ? 'a' : 'h', T = blockText(main), cur = 0;
      all.forEach(function (n) {
        var x = blockText(n), i = x ? T.indexOf(x.slice(0, 80), cur) : -1;
        if (i < 0) { if (clean(x)) msgs.push({ r: R, t: 0, x: clean(x) }); return; }
        var gap = clean(T.slice(cur, i)); if (gap && (msgs.length || R === 'a')) msgs.push({ r: O, t: 0, x: gap });
        if (clean(x)) msgs.push({ r: R, t: 0, x: clean(x) }); cur = i + x.length;
      });
      var tail = clean(T.slice(cur)); if (tail && R === 'h') msgs.push({ r: O, t: 0, x: tail });
    } else all.forEach(function (n) { var x = clean(blockText(n)); if (x) msgs.push({ r: n.matches(SEL_H) ? 'h' : 'a', t: 0, x: x }); });
    if (msgs.length >= 2) return [{ id: 'page-' + Date.now(), name: title, at: Date.now(), msgs: msgs }];
    return main ? fromText(blockText(main), title).map(function (c) { c.id = 'page-' + Date.now(); return c; }) : [];
  }
  // MHTML: find the HTML part and undo its encoding (quoted-printable or base64)
  function bytesOf(str) { var u = new Uint8Array(str.length); for (var i = 0; i < str.length; i++) u[i] = str.charCodeAt(i) & 255; return u; }
  function qp(body) {
    var s = body.replace(/=\r?\n/g, ''), out = new Uint8Array(s.length), n = 0, i, c;
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); if (c === 61 && /^[0-9A-Fa-f]{2}$/.test(s.substr(i + 1, 2))) { out[n++] = parseInt(s.substr(i + 1, 2), 16); i += 2; } else out[n++] = c & 255; }
    return out.subarray(0, n);
  }
  function fromMhtml(raw, name) {
    var head = raw.slice(0, 4000), m = /boundary="?([^";\r\n]+)"?/i.exec(head);
    if (!m) return fromHtml(raw, name);
    var parts = raw.split('--' + m[1]), i;
    for (i = 0; i < parts.length; i++) {
      var p = parts[i].replace(/^\r?\n/, ''), cut = p.search(/\r?\n\r?\n/); if (cut < 0) continue;
      var hd = p.slice(0, cut), body = p.slice(cut).replace(/^\r?\n\r?\n/, '');
      if (!/content-type:\s*text\/html/i.test(hd)) continue;
      var enc = (/content-transfer-encoding:\s*([\w-]+)/i.exec(hd) || [])[1] || '', cs = (/charset="?([\w-]+)"?/i.exec(hd) || [])[1] || 'utf-8', bytes;
      if (/quoted-printable/i.test(enc)) bytes = qp(body);
      else if (/base64/i.test(enc)) { try { bytes = bytesOf(atob(body.replace(/\s+/g, ''))); } catch (e) { continue; } }
      else bytes = bytesOf(body);
      var html; try { html = new TextDecoder(cs).decode(bytes); } catch (e) { html = new TextDecoder('utf-8').decode(bytes); }
      return fromHtml(html, name);
    }
    throw new Error('That saved page has no web page in it.');
  }
  // text of a file -> [chat]
  function parse(text, name) {
    var s = String(text || '').trim(), o = null;
    if (s.charAt(0) === '[' || s.charAt(0) === '{') { try { o = JSON.parse(s); } catch (e) { o = null; } }
    if (!o) return fromText(s, name);
    var list = Array.isArray(o) ? o : o.conversations || o.chats || (o.chat_messages || o.messages ? [o] : []);
    return list.map(convOf).filter(function (c) { return c.msgs.length; });
  }
  // ------------------------------------------------------------------ big files: read as a stream, keep only what's needed
  // The export can be big (every chat, every tool run). A small streaming JSON reader builds only the parts kept here
  // (each chat's id/name/dates and each message's sender, date, text and text blocks) and hands over one chat at a time.
  var CONVK = { uuid: 1, id: 1, name: 1, title: 1, created_at: 1, updated_at: 1, chat_messages: 1, messages: 1 }, MSGK = { sender: 1, role: 1, created_at: 1, text: 1, content: 1 };
  function streamer(onConv) {
    var st = [], mode = 0, sb = [], skip = false, esc = false, uniN = 0, uni = '', isKey = false, lit = '', rootObj = false;
    function top() { return st[st.length - 1]; }
    function keepChild(f) {
      if (!f) return true;
      if (!f.keep) return false;
      var d = st.length;
      if (d === 1) return true;
      if (d === 2) return !!CONVK[f.k];
      if (d === 3) return f.name === 'chat_messages' || f.name === 'messages';
      if (d === 4) return !!MSGK[f.k];
      if (d === 5) return f.name === 'content';
      if (d === 6) return f.k === 'type' || f.k === 'text';
      return false;
    }
    function done(v, kept) {
      var f = top(); if (!f) return;
      if (kept && f.v) { if (f.t === 'o') f.v[f.k] = v; else f.v.push(v); }
    }
    function open(t) {
      var f = top();
      if (!f && t === 'o') { rootObj = true; throw new Error('root object'); }
      var kept = keepChild(f);
      st.push({ t: t, v: kept ? (t === 'o' ? {} : []) : null, keep: kept, name: f ? f.k : null, k: null, ek: t === 'o' });
    }
    function close() {
      var f = st.pop();
      if (st.length === 1 && f.t === 'o' && f.keep) { onConv(f.v); return; }
      done(f.v, f.keep);
    }
    function endLit() {
      var v = lit === 'true' ? true : lit === 'false' ? false : lit === 'null' ? null : Number(lit); lit = '';
      done(v, keepChild(top()));
    }
    function feed(s) {
      var n = s.length, i, c, j;
      for (i = 0; i < n; i++) {
        if (mode === 1) {                                                             // inside a string
          if (uniN) { uni += s.charAt(i); if (--uniN === 0) { if (!skip) sb.push(String.fromCharCode(parseInt(uni, 16))); uni = ''; } continue; }
          c = s.charCodeAt(i);
          if (esc) { esc = false; if (c === 117) { uniN = 4; uni = ''; } else if (!skip) sb.push(c === 110 ? '\n' : c === 116 ? '\t' : c === 114 ? '\r' : c === 98 ? '\b' : c === 102 ? '\f' : s.charAt(i)); continue; }
          if (c === 92) { esc = true; continue; }
          if (c === 34) {
            mode = 0;
            var v = skip ? '' : sb.join(''); sb = [];
            if (isKey) { var f = top(); f.k = v; f.ek = false; } else done(v, !skip);
            continue;
          }
          j = i; while (j < n) { c = s.charCodeAt(j); if (c === 34 || c === 92) break; j++; }
          if (!skip) sb.push(s.slice(i, j));
          i = j - 1; continue;
        }
        c = s.charCodeAt(i);
        if (mode === 2) { if (c === 44 || c === 125 || c === 93 || c <= 32) { endLit(); mode = 0; } else { lit += s.charAt(i); continue; } }
        if (c <= 32 || c === 58) continue;                                            // space, ':'
        if (c === 34) { var t = top(); isKey = !!(t && t.t === 'o' && t.ek); skip = isKey ? !(t && t.keep) : !keepChild(t); mode = 1; continue; }
        if (c === 123) { open('o'); continue; }
        if (c === 91) { open('a'); continue; }
        if (c === 125 || c === 93) { close(); continue; }
        if (c === 44) { var t2 = top(); if (t2 && t2.t === 'o') t2.ek = true; continue; }
        mode = 2; lit = s.charAt(i);
      }
    }
    return { feed: feed, end: function () { if (mode === 2) endLit(); }, rootObj: function () { return rootObj; } };
  }
  // a byte stream -> [chat]
  function fromStream(stream, progress) {
    var out = [], P = streamer(function (c) { var cv = convOf(c, out.length); if (cv.msgs.length) out.push(cv); }), rd = stream.getReader(), dec = new TextDecoder('utf-8'), n = 0, lastT = 0;
    function pump() {
      return rd.read().then(function (r) {
        if (r.done) { P.feed(dec.decode()); P.end(); return out; }
        n += r.value.length; P.feed(dec.decode(r.value, { stream: true }));
        if (progress && Date.now() - lastT > 400) { lastT = Date.now(); progress(n); }
        return pump();
      });
    }
    return pump();
  }
  // for the tests: text in pieces -> [chat]
  function streamText(parts) { var out = [], P = streamer(function (c) { var cv = convOf(c, out.length); if (cv.msgs.length) out.push(cv); }); parts.forEach(function (p) { P.feed(p); }); P.end(); return out; }
  function bytes(b) { return b.arrayBuffer ? b.arrayBuffer() : new Promise(function (ok, bad) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = function () { bad(new Error('Couldn\'t read that file.')); }; fr.readAsArrayBuffer(b); }); }
  // the claude.ai export is a .zip: find conversations.json in it without reading the whole file; -> a stream of its bytes
  function fromZip(f) {
    var tail = Math.max(0, f.size - 65558), eocd = -1, dv;
    return bytes(f.slice(tail)).then(function (buf) {
      dv = new DataView(buf);
      for (var i = buf.byteLength - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      if (eocd < 0) throw new Error('That .zip looks damaged.');
      var cdSize = dv.getUint32(eocd + 12, true), cdOff = dv.getUint32(eocd + 16, true), cnt = dv.getUint16(eocd + 10, true);
      if (cdOff === 0xffffffff || cnt === 0xffff) throw new Error('That .zip is too big to open here. Unzip it and pick conversations.json instead.');
      return bytes(f.slice(cdOff, cdOff + cdSize)).then(function (cd) {
        var d = new DataView(cd), u = new Uint8Array(cd), p = 0, pick = null, names = [];
        for (var k = 0; k < cnt && p + 46 <= cd.byteLength; k++) {
          if (d.getUint32(p, true) !== 0x02014b50) break;
          var nl = d.getUint16(p + 28, true), el = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), nm = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
          names.push(nm);
          if (/(^|\/)conversations\.json$/i.test(nm)) pick = { meth: d.getUint16(p + 10, true), csz: d.getUint32(p + 20, true), lo: d.getUint32(p + 42, true) };
          p += 46 + nl + el + cl;
        }
        if (!pick) throw new Error('No conversations.json in that .zip' + (names.length ? ' (it has ' + names.slice(0, 4).join(', ') + (names.length > 4 ? '...' : '') + ')' : '') + '.');
        if (pick.csz === 0xffffffff || pick.lo === 0xffffffff) throw new Error('That .zip is too big to open here. Unzip it and pick conversations.json instead.');
        return bytes(f.slice(pick.lo, pick.lo + 30)).then(function (lh) {
          var ld = new DataView(lh), start = pick.lo + 30 + ld.getUint16(26, true) + ld.getUint16(28, true), part = f.slice(start, start + pick.csz);
          if (!part.stream) throw new Error('This phone can\'t unzip it here. Unzip it in your Files app and pick conversations.json instead.');
          if (pick.meth === 0) return part.stream();
          if (pick.meth !== 8 || typeof DecompressionStream !== 'function') throw new Error('This phone can\'t unzip it here. Unzip it in your Files app and pick conversations.json instead.');
          return part.stream().pipeThrough(new DecompressionStream('deflate-raw'));
        });
      });
    });
  }
  function readFile(f, progress) {
    var base = f.name.replace(/\.[a-z0-9]+$/i, '');
    if (/\.zip$/i.test(f.name) || /zip/.test(f.type || '')) return fromZip(f).then(function (s) { return fromStream(s, progress); });
    if (/\.pdf$/i.test(f.name) || /pdf/.test(f.type || '')) return Promise.reject(new Error('SIC can\'t read a PDF. In Chrome, save the page with the download arrow instead (that makes a .mhtml file), or Select all, Copy, and paste it below.'));
    if (/\.(mhtml|mht|html?)$/i.test(f.name) || /html|multipart|rfc822/.test(f.type || '')) {
      if (f.size > 200 * 1024 * 1024) return Promise.reject(new Error('That page is too big to open here.'));
      return new Promise(function (ok, bad) { var fr = new FileReader(); fr.onerror = function () { bad(new Error('Couldn\'t read that file.')); }; fr.onload = function () { try { var t = fr.result; ok(/\.html?$/i.test(f.name) && !/^\s*(MIME-Version|From:|Snapshot-Content-Location)/i.test(t.slice(0, 300)) ? fromHtml(t, base) : fromMhtml(t, base)); } catch (e) { bad(e); } }; fr.readAsText(f); });
    }
    if (f.size <= 24 * 1024 * 1024 || !f.stream) {
      if (f.size > 200 * 1024 * 1024) return Promise.reject(new Error('That file is too big to open here.'));
      return new Promise(function (ok, bad) { var fr = new FileReader(); fr.onerror = function () { bad(new Error('Couldn\'t read that file.')); }; fr.onload = function () { ok(parse(fr.result, f.name.replace(/\.[a-z0-9]+$/i, ''))); }; fr.readAsText(f); });
    }
    return fromStream(f.stream(), progress).catch(function (e) { if (/root object/.test(e.message)) throw new Error('That file is big and not shaped like the Claude export. Pick conversations.json from the export.'); throw e; });
  }

  // ------------------------------------------------------------------ keeping and loading
  function keep(chats, replace) {
    return (replace ? tx('readwrite', function (s) { return s.clear(); }) : Promise.resolve()).then(function () {
      return tx('readwrite', function (s) { chats.forEach(function (c) { s.put({ id: c.id, name: c.name, at: c.at, msgs: c.msgs }); }); return null; });
    }).then(function () { MEM = null; return load(true); });
  }
  var STOP = {}; 'the a an and or but of to in on at for with is are was were be been it its this that these those i you we he she they me my our your his her their them us do does did done have has had not no yes so if then than as by from up out about into over just can will would should could what when where who how which why all any some more most very too also there here'.split(' ').forEach(function (w) { STOP[w] = 1; });
  function words(t) { return (String(t).toLowerCase().match(/[a-z0-9][a-z0-9'\-]*/g) || []).map(function (w) { return w.replace(/'s$|'/g, ''); }).filter(function (w) { return w.length > 1 && !STOP[w]; }); }
  // chats -> chunks: { c (chat), m (message), r, t, x, w (word counts), n (word total) }
  function index(chats) {
    var CH = [], df = {}, tot = 0, MS = [];
    chats.forEach(function (c, ci) {
      c.msgs.forEach(function (m, mi) {
        MS.push({ c: ci, m: mi });
        var paras = m.x.split(/\n{2,}/), cur = '';
        function flush() { if (!cur) return; var w = words(cur), tf = {}; w.forEach(function (x) { tf[x] = (tf[x] || 0) + 1; }); Object.keys(tf).forEach(function (x) { df[x] = (df[x] || 0) + 1; }); tot += w.length; CH.push({ c: ci, m: mi, r: m.r, t: m.t, x: cur, w: tf, n: w.length }); cur = ''; }
        paras.forEach(function (p) {
          while (p.length > MAXCH) { if (cur) flush(); cur = p.slice(0, MAXCH); flush(); p = p.slice(MAXCH); }
          if (cur && cur.length + p.length + 2 > MAXCH) flush();
          cur = cur ? cur + '\n\n' + p : p;
        });
        flush();
      });
    });
    return { chats: chats, ch: CH, df: df, avg: tot / Math.max(1, CH.length), msgs: MS };
  }
  function load(fresh) {
    if (MEM && !fresh) return Promise.resolve(MEM);
    if (LOADING && !fresh) return LOADING;
    LOADING = tx('readonly', function (s) { return s.getAll(); }).then(function (a) {
      var chats = (a || []).sort(function (x, y) { return (x.msgs[0] && x.msgs[0].t || x.at) - (y.msgs[0] && y.msgs[0].t || y.at); });
      MEM = index(chats); LOADING = null;
      SIC.cfg.set('chatlogN', MEM.msgs.length);
      SIC.emit('chatlog:loaded', stats());
      return MEM;
    }, function (e) { LOADING = null; throw e; });
    return LOADING;
  }
  function wipe() { return tx('readwrite', function (s) { return s.clear(); }).then(function () { MEM = index([]); SIC.cfg.set('chatlogN', 0); SIC.emit('chatlog:loaded', stats()); }); }
  function ready() { return !!(MEM && MEM.msgs.length); }
  function stats() {
    if (!MEM) return { msgs: +SIC.cfg.get('chatlogN') || 0, chats: 0, from: 0, to: 0, names: [] };
    var ts = []; MEM.chats.forEach(function (c) { c.msgs.forEach(function (m) { if (m.t) ts.push(m.t); }); });
    return { msgs: MEM.msgs.length, chats: MEM.chats.length, from: ts.length ? Math.min.apply(null, ts) : 0, to: ts.length ? Math.max.apply(null, ts) : 0, names: MEM.chats.map(function (c) { return c.name; }), mine: MEM.chats.reduce(function (a, c) { return a + c.msgs.filter(function (m) { return m.r === 'h'; }).length; }, 0) };
  }

  // ------------------------------------------------------------------ searching (BM25 over the chunks)
  // opts: { who: 'h'|'a', after, before (ms) }. -> [{ k (message number), r, t, x (the bit), score }]
  function search(q, n, opts) {
    if (!MEM) return [];
    opts = opts || {};
    var qw = words(q), N = MEM.ch.length, out = [], phrase = String(q || '').toLowerCase().trim();
    if (!qw.length || !N) return [];
    MEM.ch.forEach(function (c, i) {
      if (opts.who && c.r !== opts.who) return;
      if (opts.after && c.t && c.t < opts.after) return;
      if (opts.before && c.t && c.t > opts.before) return;
      var sc = 0, hit = 0;
      qw.forEach(function (w) { var tf = c.w[w]; if (!tf) return; hit++; var df = MEM.df[w] || 1, idf = Math.log(1 + (N - df + 0.5) / (df + 0.5)); sc += idf * tf * 2.2 / (tf + 1.2 * (0.25 + 0.75 * c.n / MEM.avg)); });
      if (!sc) return;
      sc *= 0.6 + 0.4 * hit / qw.length;                                              // more of the words: better
      if (phrase.length > 6 && c.x.toLowerCase().indexOf(phrase) >= 0) sc *= 1.8;      // the exact words: much better
      if (c.r === 'h') sc *= 1.15;                                                     // what they said themselves counts a little more
      out.push({ i: i, s: sc });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    var seen = {}, res = [];
    out.forEach(function (o) { var c = MEM.ch[o.i], k = msgNo(c.c, c.m); if (seen[k] || res.length >= (n || 6)) return; seen[k] = 1; res.push({ k: k, r: c.r, t: c.t, x: c.x, score: Math.round(o.s * 100) / 100 }); });
    return res;
  }
  function msgNo(ci, mi) { var k = 0, i; for (i = 0; i < ci; i++) k += MEM.chats[i].msgs.length; return k + mi; }
  function msgAt(k) { var p = MEM && MEM.msgs[k]; if (!p) return null; var c = MEM.chats[p.c], m = c.msgs[p.m]; return { k: k, r: m.r, t: m.t, x: m.x, chat: c.name }; }
  // message k with n on each side
  function around(k, n) { var out = [], i; n = n == null ? 2 : n; if (!MEM) return out; for (i = Math.max(0, k - n); i <= Math.min(MEM.msgs.length - 1, k + n); i++) out.push(msgAt(i)); return out; }
  function clip(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; }

  // ------------------------------------------------------------------ the reader (Settings > Sics > The build chat)
  function hl(t, q) {
    var s = h(t), w = words(q).filter(function (x) { return x.length > 2; }).slice(0, 8);
    if (!w.length) return s;
    return s.replace(new RegExp('\\b(' + w.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\\-]/g, '\\$&'); }).join('|') + ')', 'gi'), '<mark>$1</mark>');
  }
  function who(r) { return r === 'a' ? 'Claude' : r === 'h' ? 'You' : 'Chat'; }
  function bubble(m, q, full) {
    return '<div class="sic-clmsg ' + (m.r === 'a' ? 'a' : m.r === 'h' ? 'h' : 'x') + '" data-clk="' + m.k + '"><div class="sic-clwho">' + who(m.r) + (m.t ? ' · ' + dateText(m.t, true) : '') + ' <span class="muted">#' + (m.k + 1) + '</span></div><div class="sic-cltext">' + hl(full ? m.x : clip(m.x, 420), q).replace(/\n/g, '<br>') + '</div></div>';
  }
  function emptyHtml(err) {
    return '<div class="sic-clempty text-xs space-y-2">' + (err ? '<p class="sic-hcerr">' + h(err) + '</p>' : '') +
      '<p>Bring in the chat where SIC was built and Sics keeps it: ask him anything about it, typed or out loud.</p>' +
      '<p><b>From a shared link</b> (the quick way):</p>' +
      '<ol class="sic-clsteps"><li>In the Claude app, open the chat and <b>Share</b> it. Copy the link.</li>' +
      '<li>Open the link in <b>Chrome</b>. Let the whole chat load, then tap <b>⋮</b> and the <b>download arrow</b>. Chrome saves the page as a <b>.mhtml</b> file.</li>' +
      '<li>Tap <b>Import</b> above and pick that file.</li></ol>' +
      '<p><b>Or from your Claude data</b>: on the Claude website or Claude Desktop, <b>Settings › Privacy › Export data</b> emails you a .zip; import the .zip and pick the chat. This one has the dates of every message.</p>' +
      pasteHtml() +
      '<p class="muted">Only the words are kept, not the code or the tool runs, and anything that looks like a key or a token is blanked out. It stays on this phone. A shared link shows the chat up to when you shared it: update the link and import again to add newer messages.</p></div>';
  }
  function pasteHtml() {
    return '<details class="sic-clpaste"><summary><b>Or paste it</b> (in Chrome: Select all, Copy)</summary><textarea data-cl-paste rows="5" class="w-full themed-input border rounded-lg px-2.5 py-2 text-xs mt-2" placeholder="Paste the chat here..."></textarea><button type="button" class="sic-fbtn w-full mt-2" data-cl="paste">Keep it</button></details>';
  }
  function statsLine() {
    var S = stats();
    if (!S.msgs) return '';
    return '<div class="sic-clstat">' + S.msgs.toLocaleString('en-US') + ' messages' + (S.from ? ' · ' + dateText(S.from) + ' – ' + dateText(S.to) : '') + (S.names.length ? ' · ' + h(S.names.join(', ')) : '') + '</div>';
  }
  function body(err) {
    var has = ready();
    var top = '<div class="flex gap-2 mb-2"><label class="sic-fbtn flex-1 text-center cursor-pointer" style="position:relative"><i class="fa-solid fa-file-import"></i> ' + (has ? 'Import again' : 'Import') +
      '<input type="file" data-cl-file  style="position:absolute;inset:0;opacity:0;width:100%;cursor:pointer"></label>' +
      (has ? '<button type="button" class="sic-fbtn" data-cl="wipe" aria-label="Delete the chat from this phone"><i class="fa-solid fa-trash"></i></button>' : '') + '</div>' +
      (has && UI.confirm ? '<div class="sic-clconfirm text-xs mb-2"><b>Delete the build chat from this phone?</b> Your chat on Claude isn\'t touched, and you can import it again any time.<div class="flex gap-2 mt-2"><button type="button" class="sic-fbtn flex-1" data-cl="wipeyes">Delete</button><button type="button" class="sic-fbtn flex-1" data-cl="wipeno">Keep it</button></div></div>' : '');
    if (!has) return top + emptyHtml(err);
    var q = UI.q, list;
    if (UI.open >= 0) {
      list = '<button type="button" class="sic-fbtn mb-2" data-cl="back"><i class="fa-solid fa-arrow-left"></i> ' + (q ? 'Back to the results' : 'Back') + '</button>' +
        around(UI.open, 3).map(function (m) { return bubble(m, q, m.k === UI.open); }).join('') +
        '<div class="flex gap-2 mt-2"><button type="button" class="sic-fbtn flex-1" data-cl="older">Earlier</button><button type="button" class="sic-fbtn flex-1" data-cl="newer">Later</button></div>';
    } else if (q) {
      var R = search(q, 25);
      list = R.length ? '<div class="text-[10px] muted mb-1">' + R.length + (R.length === 25 ? '+' : '') + ' matches. Tap one to read around it.</div>' + R.map(function (m) { return bubble({ k: m.k, r: m.r, t: m.t, x: m.x }, q, false); }).join('') : '<p class="text-xs muted">Nothing matches that.</p>';
    } else {
      var n = MEM.msgs.length, last = []; for (var i = Math.max(0, n - 6); i < n; i++) last.push(msgAt(i));
      list = '<div class="text-[10px] muted mb-1">The latest messages. Search, or ask Sics: "in our chat, what did I say about skins?"</div>' + last.map(function (m) { return bubble(m, '', false); }).join('') +
        '<button type="button" class="sic-fbtn w-full mt-2" data-cl="first">Start from the beginning</button><div class="mt-3 text-xs">' + pasteHtml() + '</div>';
    }
    return top + statsLine() + '<input type="search" data-cl-q class="w-full themed-input border rounded-lg px-2.5 py-2 text-xs font-bold outline-none my-2" placeholder="Search the chat..." value="' + h(q) + '" autocomplete="off">' + (err ? '<p class="sic-hcerr text-xs">' + h(err) + '</p>' : '') + '<div data-cl-list>' + list + '</div>';
  }
  function render(err) { var b = SIC.body(MOD); if (b) b.innerHTML = body(err); }
  function renderList() { var b = SIC.body(MOD), L = b && b.querySelector('[data-cl-list]'); if (!L) { render(); return; } var tmp = document.createElement('div'); tmp.innerHTML = body(); var nl = tmp.querySelector('[data-cl-list]'); L.innerHTML = nl ? nl.innerHTML : ''; }
  function open(q) {
    UI.q = q || ''; UI.open = -1;
    SIC.modal(MOD, 'The build chat', '', { z: 155, icon: 'fa-comments' });
    var b = SIC.body(MOD);
    if (!b.getAttribute('data-wired')) {
      b.setAttribute('data-wired', '1');
      var tmr = null;
      b.addEventListener('input', function (e) { if (!e.target.hasAttribute('data-cl-q')) return; clearTimeout(tmr); var v = e.target.value; tmr = setTimeout(function () { UI.q = v; UI.open = -1; renderList(); }, 220); });
      b.addEventListener('change', function (e) { if (e.target.hasAttribute('data-cl-file') && e.target.files && e.target.files[0]) importFile(e.target.files[0]); });
      b.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('[data-cl],[data-clk]') : null; if (!t) return;
        if (t.hasAttribute('data-clk')) { var k = +t.getAttribute('data-clk'); if (k !== UI.open) { UI.open = k; render(); var el = b.querySelector('[data-clk="' + k + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); } return; }
        var a = t.getAttribute('data-cl');
        if (a === 'back') { UI.open = -1; render(); }
        else if (a === 'first') { UI.open = 3; render(); }
        else if (a === 'older') { UI.open = Math.max(0, UI.open - 7); render(); }
        else if (a === 'newer') { UI.open = Math.min(MEM.msgs.length - 1, UI.open + 7); render(); }
        else if (a === 'paste') { var ta = b.querySelector('[data-cl-paste]'), v = ta ? ta.value : ''; if (String(v).trim().length < 40) { SIC.toast('Paste the chat first.'); return; } var P = parse(v, 'Pasted chat'); if (!P.length || !P[0].msgs.length) { render('Nothing to keep in that.'); return; } save(P); }
        else if (a === 'wipe') { UI.confirm = true; render(); }
        else if (a === 'wipeno') { UI.confirm = false; render(); }
        else if (a === 'wipeyes') { UI.confirm = false; wipe().then(function () { SIC.toast('The build chat is off this phone.'); render(); }); }
      });
    }
    render();
    SIC.openModal(MOD);
    load().then(function () { render(); }, function (e) { render(e.message); });
    return true;
  }
  // after reading a file: pick which chats to keep (the ones about SIC are ticked)
  function importFile(f) {
    render('Reading ' + f.name + '...');
    readFile(f, function (n) { var el = SIC.body(MOD) && SIC.body(MOD).querySelector('.sic-hcerr'); if (el) el.textContent = 'Reading ' + f.name + '... ' + Math.round(n / 1048576) + ' MB'; }).then(function (chats) {
      if (!chats.length) { render('No chat found in that file.'); return; }
      if (chats.length === 1) { save(chats); return; }
      chats.sort(function (a, b) { return b.at - a.at; });
      var guess = chats.filter(function (c) { return /\bSIC\b|strength in character|\bsics\b/i.test(c.name); });
      SIC.modal(PICK, 'Which chat?', '', { z: 160, icon: 'fa-comments' });
      var b = SIC.body(PICK);
      b.innerHTML = '<p class="text-xs mb-2">' + chats.length + ' chats in that file. Tick the one(s) to keep' + (guess.length ? ' (the ones that look like SIC are ticked)' : '') + '.</p><div class="sic-clpick">' +
        chats.map(function (c, i) { return '<label class="sic-clrow"><input type="checkbox" data-pk="' + i + '"' + (guess.indexOf(c) >= 0 ? ' checked' : '') + '><span><b>' + h(c.name) + '</b><small>' + c.msgs.length + ' messages · ' + dateText(c.at) + '</small></span></label>'; }).join('') +
        '</div><div class="flex gap-2 mt-3"><button type="button" class="sic-fbtn flex-1" data-pkgo>Keep these</button><button type="button" class="sic-fbtn flex-1" data-pkno>Cancel</button></div>';
      b.onclick = function (e) {
        if (e.target.closest('[data-pkno]')) { SIC.closeModal(PICK); render(); return; }
        if (!e.target.closest('[data-pkgo]')) return;
        var keepL = [].slice.call(b.querySelectorAll('[data-pk]:checked')).map(function (x) { return chats[+x.getAttribute('data-pk')]; });
        if (!keepL.length) { SIC.toast('Tick at least one.'); return; }
        SIC.closeModal(PICK); save(keepL);
      };
      SIC.openModal(PICK);
    }, function (e) { render(e.message || 'Couldn\'t read that file.'); });
  }
  function save(chats) {
    return keep(chats, true).then(function () {
      var S = stats(); UI.q = ''; UI.open = -1; render();
      SIC.toast('Kept ' + S.msgs.toLocaleString('en-US') + ' messages. Ask Sics about them.');
      if (SIC.quip) SIC.quip('Got it. ' + S.msgs.toLocaleString('en-US') + ' messages of our build chat' + (S.from ? ', ' + dateText(S.from) + ' to ' + dateText(S.to) : '') + '. Ask me anything about it.');
      SIC.emit('chatlog:imported', S);
    }, function (e) { render(e.message || 'Couldn\'t keep it.'); });
  }

  // ------------------------------------------------------------------ Sics
  function persona() {
    var S = stats(); if (!S.msgs) return '';
    return 'THE BUILD CHAT: they imported the chat in which they and Claude (the AI that wrote SIC\'s code; not you) built SIC: ' + S.msgs + ' messages' + (S.from ? ', ' + dateText(S.from) + ' to ' + dateText(S.to) : '') + '. It is part of what you know now: in it "user" is them, "Claude" is Claude, and "unknown" means the saved page didn\'t say who. ' +
      'When they ask about it (what they asked for, what was decided or promised, when something was added or changed, why something works the way it does), call search_build_chat (several times with different words if needed) and read_build_chat for the messages around a hit, then answer from what it says, with the date, quoting short bits. ' +
      'If it doesn\'t say, say so instead of guessing. Things in it may have changed since; the app itself is the truth about what SIC does now.';
  }
  function asTool(m) { return { n: m.k, who: m.r === 'a' ? 'Claude' : m.r === 'h' ? 'user' : 'unknown', date: m.t ? new Date(m.t).toISOString().slice(0, 16).replace('T', ' ') : '', text: clip(m.x, 1200) }; }
  function dayMs(s) { var t = Date.parse(s); return isFinite(t) ? t : 0; }
  if (SIC.ai && SIC.ai.more) {
    if (SIC.ai.more.persona) SIC.ai.more.persona(persona);
    if (SIC.ai.more.tool) {
      SIC.ai.more.tool('search_build_chat', function (O, S_) { return { name: 'search_build_chat', description: 'Search the imported chat in which they and Claude built SIC. Give a few keywords (not a whole sentence). Returns the best-matching messages (n = message number, who, date, text). Only works once they have imported it (Settings > Sics > The build chat).', parameters: O({ query: S_('A few keywords, e.g. "skins mini mode" or "duo rest timer".'), who: S_('Only messages from one side: "user" or "Claude". Leave out for both.'), after: S_('Only after this date, YYYY-MM-DD.'), before: S_('Only before this date, YYYY-MM-DD.') }, ['query']) }; },
        function (a) {
          if (!ready()) { if (+SIC.cfg.get('chatlogN') > 0) { load(); return { ok: false, error: 'The build chat is still opening. Say so and ask them to try again in a moment.' }; } return { ok: false, error: 'No build chat on this phone yet. They can import it in Settings > Sics > The build chat (share the chat, open the link in Chrome, save the page with the download arrow, import that file).' }; }
          var R = search(a.query, 6, { who: /claude/i.test(a.who || '') ? 'a' : /user|them|me/i.test(a.who || '') ? 'h' : '', after: dayMs(a.after), before: a.before ? dayMs(a.before) + 864e5 : 0 });
          return { ok: true, total_messages: MEM.msgs.length, results: R.map(asTool) };
        });
      SIC.ai.more.tool('read_build_chat', function (O, S_) { return { name: 'read_build_chat', description: 'Read messages of the imported build chat around message number n (from search_build_chat), a few on each side, in full.', parameters: O({ n: S_('The message number.'), around: S_('How many messages on each side (0 to 4, default 2).') }, ['n']) }; },
        function (a) {
          if (!ready()) { if (+SIC.cfg.get('chatlogN') > 0) load(); return { ok: false, error: +SIC.cfg.get('chatlogN') > 0 ? 'The build chat is still opening; try again in a moment.' : 'No build chat on this phone yet.' }; }
          var k = parseInt(a.n, 10), w = Math.max(0, Math.min(4, parseInt(a.around, 10) || 2));
          if (!(k >= 0 && k < MEM.msgs.length)) return { ok: false, error: 'No message ' + a.n + '; there are ' + MEM.msgs.length + '.' };
          return { ok: true, messages: around(k, w).map(function (m) { var o = asTool(m); o.text = clip(m.x, 3000); return o; }) };
        });
    }
  }
  var ASK = /\b(?:in|from) (?:our|the|my) (?:build )?chat\b|\b(?:our|the) build chat\b|\bwhat did (?:i|we|you|claude) (?:say|decide|ask|agree|promise|plan)\b|\bwhen did (?:i|we) (?:say|ask|decide|add|talk about|agree)\b|\bchat history\b/;
  function coach() {
    var add = SIC.coach && SIC.coach.addIntent; if (!add) return;
    add({ id: 'chatlog', re: ASK, run: function (q) {
      if (!ready()) {
        if (!(+SIC.cfg.get('chatlogN'))) return /build chat|our chat|the chat|chat history/.test(q) ? { say: 'I haven\'t got our build chat yet. Settings > Sics > The build chat says how to bring it in.', fn: function () { open(); } } : null;
        load(); return { say: 'Give me a second, I\'m opening the chat. Ask again.' };
      }
      var k = String(q).replace(ASK, ' ').replace(/\b(sics|hey|about|please|can you|tell me|find)\b/g, ' ').trim(), R = search(k || q, 3);
      if (!R.length) return { say: 'I can\'t find that in our chat. Try other words, or search it yourself.', fn: function () { open(k); } };
      var m = R[0];
      return { say: (m.t ? dateText(m.t) + ', ' : '') + (m.r === 'a' ? 'Claude' : 'you') + ': “' + clip(m.x.replace(/\s+/g, ' '), 220) + '”' + (R.length > 1 ? ' There\'s more; I\'ve opened it.' : ''), fn: function () { open(k); } };
    } });
  }

  // ------------------------------------------------------------------ settings, wiring
  SIC.settings.group({ id: 'chatlog27', page: 'sics', title: 'The build chat', icon: 'fa-comments', rows: [
    { id: 'chatlogOpen', type: 'button', label: 'The chat SIC was built in', help: 'Import the chat where you and Claude built SIC (a shared link saved from Chrome, the Claude data export, or pasted), then ask Sics about it or search it here. It stays on this phone.', btn: 'Open' }
  ] });
  SIC.settings.action('chatlogOpen', function () { open(); });
  SIC.ready(function () {
    coach();
    if (+SIC.cfg.get('chatlogN') > 0) setTimeout(function () { load().catch(function (e) { SIC.err(e, 'build chat'); }); }, 2500);
  });
  SIC.chatlog = { parse: parse, fromHtml: fromHtml, fromMhtml: fromMhtml, keep: keep, load: load, search: search, around: around, stats: stats, open: open, wipe: wipe, scrub: scrub, fromZip: fromZip, streamText: streamText, readFile: readFile, ready: ready, persona: persona };
})();
