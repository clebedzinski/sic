/* SIC 0.22.0: progress photos (idea #56).
   A private photo timeline in Food › Body. Photos are shrunk (1280 px, JPEG) and kept only on this phone, in the app's own storage
   (IndexedDB): they are not in backups, not in the bug report, never sent anywhere. Thumbnails stay blurred until you tap Show.
   Pick two and Compare slides one over the other.
   SIC.photos = { add, list, remove, count, open, compare } */
(function () {
  'use strict';
  var SIC = window.SIC; if (!SIC) return;
  var $ = SIC.$, h = SIC.h, DBN = 'sic_photos', ST = 'p', MAXPX = 1280;
  var dbp = null, CACHE = null, PICK = [], SHOWN = false;

  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, bad) {
      if (!window.indexedDB) { bad(new Error('no IndexedDB')); return; }
      var r = indexedDB.open(DBN, 1);
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains(ST)) d.createObjectStore(ST, { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { bad(r.error || new Error('photo storage')); };
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, bad) { var t = d.transaction(ST, mode), s = t.objectStore(ST), out = fn(s); t.oncomplete = function () { ok(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { bad(t.error); }; }); }); }
  function list() {
    return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { CACHE = (a || []).sort(function (x, y) { return y.ts - x.ts; }); SIC.cfg.set('photoCount', CACHE.length); return CACHE; });
  }
  function put(p) { return tx('readwrite', function (s) { return s.put(p); }).then(function () { CACHE = null; return p; }); }
  function remove(id) {
    var keep = null;
    return tx('readonly', function (s) { return s.get(id); }).then(function (p) { keep = p; return tx('readwrite', function (s) { return s.delete(id); }); }).then(function () { CACHE = null; return keep; });
  }
  function count() { return +SIC.cfg.get('photoCount') || 0; }

  // a picked file -> a smaller JPEG data URL
  function shrink(file) {
    return new Promise(function (ok, bad) {
      var fr = new FileReader();
      fr.onerror = function () { bad(new Error('read')); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { bad(new Error('That file isn\'t a picture SIC can open.')); };
        img.onload = function () {
          var k = Math.min(1, MAXPX / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), hh = Math.max(1, Math.round(img.height * k));
          var c = document.createElement('canvas'); c.width = w; c.height = hh; c.getContext('2d').drawImage(img, 0, 0, w, hh);
          var url; try { url = c.toDataURL('image/jpeg', 0.82); } catch (e) { bad(e); return; }
          ok({ url: url, w: w, h: hh });
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function add(fileOrUrl, o) {
    o = o || {};
    var go = typeof fileOrUrl === 'string' ? Promise.resolve({ url: fileOrUrl, w: o.w || 0, h: o.h || 0 }) : shrink(fileOrUrl);
    return go.then(function (r) {
      var ts = o.ts || Date.now(), p = { id: 'ph' + ts + Math.floor(Math.random() * 1e4), ts: ts, date: SIC.today ? SIC.today() : '', pose: o.pose || 'front', note: o.note || '', w: r.w, h: r.h, url: r.url };
      try { p.kg = SIC.bodylog && SIC.bodylog.latestKg ? SIC.bodylog.latestKg() || 0 : 0; } catch (e) { p.kg = 0; }
      return put(p);
    }).then(function (p) { return list().then(function () { SIC.emit('photos:add', { n: count() }); return p; }); });
  }

  // ------------------------------------------------------------------ the window
  function when(ts) { return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
  function draw() {
    var b = SIC.body('sicPhotos'); if (!b) return;
    var L = CACHE || [];
    var byM = {}, order = [];
    L.forEach(function (p) { var k = new Date(p.ts).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); if (!byM[k]) { byM[k] = []; order.push(k); } byM[k].push(p); });
    b.innerHTML = '<p class="text-[11px] muted mb-2"><i class="fa-solid fa-lock"></i> Only on this phone. Not in backups, never sent anywhere.</p>' +
      '<div class="flex gap-2 mb-3"><label class="flex-1 py-2.5 rounded-xl text-xs font-black themed-accent-bg text-center cursor-pointer"><i class="fa-solid fa-camera"></i> Add a photo<input type="file" accept="image/*" data-phfile class="hidden"></label>' +
      '<select data-phpose class="themed-input border rounded-xl text-xs px-2" aria-label="Pose"><option value="front">Front</option><option value="side">Side</option><option value="back">Back</option></select></div>' +
      (L.length ? '<div class="flex items-center gap-2 mb-2"><button type="button" data-phshow class="text-xs font-black px-3 py-1.5 rounded-lg themed-input border">' + (SHOWN ? '<i class="fa-solid fa-eye-slash"></i> Hide' : '<i class="fa-solid fa-eye"></i> Show') + '</button>' +
        '<span class="flex-1 text-[11px] muted">' + (PICK.length ? PICK.length + ' of 2 picked' : 'Pick two to compare') + '</span>' +
        '<button type="button" data-phcmp class="text-xs font-black px-3 py-1.5 rounded-lg ' + (PICK.length === 2 ? 'themed-accent-bg' : 'themed-input border opacity-50') + '"' + (PICK.length === 2 ? '' : ' disabled') + '><i class="fa-solid fa-left-right"></i> Compare</button></div>' +
        order.map(function (k) {
          return '<div class="text-[11px] font-black uppercase tracking-wide muted mt-2 mb-1">' + h(k) + '</div><div class="sic-ph-grid">' + byM[k].map(function (p) {
            var on = PICK.indexOf(p.id);
            return '<button type="button" data-phid="' + p.id + '" class="sic-ph' + (SHOWN ? '' : ' blur') + (on >= 0 ? ' on' : '') + '" aria-label="' + h(p.pose + ' photo, ' + when(p.ts)) + (on >= 0 ? ', picked' : '') + '"><img src="' + p.url + '" alt=""><span>' + h(when(p.ts)) + '</span>' + (on >= 0 ? '<b>' + (on + 1) + '</b>' : '') + '</button>';
          }).join('') + '</div>';
        }).join('') + (PICK.length === 1 ? '<button type="button" data-phdel class="mt-3 text-xs font-black text-red-400"><i class="fa-solid fa-trash"></i> Delete the picked photo</button>' : '')
      : '<p class="text-xs muted py-4 text-center" data-phempty>No photos yet. Same spot, same light, every few weeks: the mirror lies, a timeline doesn\'t.</p>');
  }
  function open() {
    SIC.modal('sicPhotos', 'Progress photos', '<div></div>', { icon: 'fa-images', z: 140 });
    SIC.openModal('sicPhotos'); PICK = []; draw();
    return list().then(function () { draw(); return CACHE.length; }, function () { var b = SIC.body('sicPhotos'); if (b) b.innerHTML = '<p class="text-xs muted">This phone\'s storage for photos isn\'t available, so photos can\'t be kept here.</p>'; return 0; });
  }
  function compare(a, b) {
    var A = (CACHE || []).filter(function (p) { return p.id === a; })[0], B = (CACHE || []).filter(function (p) { return p.id === b; })[0];
    if (!A || !B) return false;
    if (A.ts > B.ts) { var t = A; A = B; B = t; }
    var days = Math.round((B.ts - A.ts) / 864e5), dk = A.kg && B.kg ? B.kg - A.kg : 0, unit = SIC.food && SIC.food.imperial && !SIC.food.imperial() ? 'kg' : 'lb', dv = unit === 'lb' ? dk * 2.20462 : dk;
    SIC.modal('sicPhCmp', 'Then and now', '<div class="sic-ph-cmp" data-phcmpbox><img src="' + A.url + '" alt="' + h(when(A.ts)) + '"><div class="sic-ph-top" style="width:50%"><img src="' + B.url + '" alt="' + h(when(B.ts)) + '"></div><i class="sic-ph-bar" style="left:50%"></i></div>' +
      '<input type="range" min="0" max="100" value="50" data-phslide class="w-full mt-2" aria-label="Slide between the two photos">' +
      '<div class="flex justify-between text-[11px] font-black mt-1"><span>' + h(when(A.ts)) + '</span><span>' + h(when(B.ts)) + '</span></div>' +
      '<p class="text-xs muted mt-2">' + days + ' days apart' + (dk ? ', ' + (dv > 0 ? '+' : '−') + Math.abs(Math.round(dv * 10) / 10) + ' ' + unit + ' on the scale' : '') + '.</p>', { icon: 'fa-left-right', z: 150 });
    SIC.openModal('sicPhCmp');
    var m = $('sicPhCmp'), box = m.querySelector('[data-phcmpbox]');
    function set(v) { box.querySelector('.sic-ph-top').style.width = v + '%'; box.querySelector('.sic-ph-bar').style.left = v + '%'; }
    m.querySelector('[data-phslide]').oninput = function () { set(+this.value); };
    box.onpointerdown = function (e) { var r = box.getBoundingClientRect(); function mv(ev) { var v = Math.max(0, Math.min(100, (ev.clientX - r.left) / r.width * 100)); set(v); m.querySelector('[data-phslide]').value = v; } mv(e); box.onpointermove = function (ev) { if (ev.buttons || ev.pointerType === 'touch') mv(ev); }; };
    box.onpointerup = box.onpointercancel = function () { box.onpointermove = null; };
    SIC.emit('photos:compare', { days: days });
    return true;
  }
  document.addEventListener('change', function (e) {
    var f = e.target; if (!f || !f.matches || !f.matches('#sicPhotos [data-phfile]') || !f.files || !f.files[0]) return;
    var pose = ($('sicPhotos').querySelector('[data-phpose]') || {}).value || 'front', file = f.files[0]; f.value = '';
    var b = SIC.body('sicPhotos'); if (b) b.insertAdjacentHTML('afterbegin', '<p class="text-xs themed-accent-text font-black" data-phbusy>Saving it…</p>');
    add(file, { pose: pose }).then(function () { draw(); SIC.toast('Saved on this phone.'); }, function (er) { draw(); SIC.toast(er && er.message && er.message.length < 80 ? er.message : 'That photo could not be saved.'); });
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-phopen]')) { open(); return; }
    if (!t.closest('#sicPhotos')) return;
    if (t.closest('[data-phshow]')) { SHOWN = !SHOWN; draw(); return; }
    var c = t.closest('[data-phid]');
    if (c) { var id = c.getAttribute('data-phid'), k = PICK.indexOf(id); if (!SHOWN && c.classList.contains('blur')) { SHOWN = true; draw(); return; } if (k >= 0) PICK.splice(k, 1); else { PICK.push(id); if (PICK.length > 2) PICK.shift(); } draw(); return; }
    if (t.closest('[data-phcmp]') && PICK.length === 2) { compare(PICK[0], PICK[1]); return; }
    if (t.closest('[data-phdel]') && PICK.length === 1) {
      var did = PICK[0]; PICK = [];
      remove(did).then(function (p) { return list().then(function () { draw(); SIC.toast('Photo deleted.', 'Undo', function () { if (p) put(p).then(list).then(draw); }); }); });
    }
  });

  // ------------------------------------------------------------------ Food › Body card, Sics, settings
  function decorate() {
    var host = $('tab-food'); if (!host || SIC.cfg.get('photosOn') === false) return;
    if (!host.querySelector('[data-fv="body"][aria-selected="true"]') || host.querySelector('#sicPhotosCard')) return;     // the Body view (with or without weigh-ins)
    var form = host.querySelector('[data-fview] [data-bform]'); if (!form) return;
    var n = count();
    form.insertAdjacentHTML('afterend', '<section class="sic-fcard" id="sicPhotosCard"><div class="flex items-center gap-2"><i class="fa-solid fa-images themed-accent-text"></i><h3 class="sic-fh3 flex-1" style="margin:0">Progress photos</h3><button type="button" data-phopen class="text-xs font-black px-3 py-1.5 rounded-lg themed-input border">' + (n ? n + ' · Open' : 'Start') + '</button></div><p class="sic-fhint" style="margin:6px 0 0">A private timeline with a then-and-now slider. The photos stay on this phone.</p></section>');
  }
  SIC.ready(function () {
    var host = $('tab-food');
    if (host && typeof MutationObserver !== 'undefined') new MutationObserver(function () { decorate(); }).observe(host, { childList: true, subtree: true });
    decorate();
    var C = SIC.coach, add2 = C && C.addIntent; if (!add2) return;
    add2({ id: 'photos', re: /\b(progress (photo|pic|picture)s?|(body|physique) (photo|pic)s?|take a (progress )?(photo|pic)|before and after|compare (my )?(photos|pics))\b/, run: function () { return { say: count() ? count() + ' photo' + (count() === 1 ? '' : 's') + ' so far. Opening them. They only live on this phone.' : 'Progress photos live only on this phone. Same spot, same light, every few weeks. Opening it.', fn: function () { open(); } }; } }, 'review');
  });
  SIC.settings.group({ id: 'photos22', page: 'profile', title: 'Progress photos', icon: 'fa-images', rows: [
    { key: 'photosOn', type: 'toggle', label: 'Progress photos in Food › Body', def: true, help: 'A private photo timeline with a then-and-now slider. Photos stay on this phone only: they are not in backups and are never sent anywhere.' },
    { id: 'photosOpen', type: 'button', label: 'Your photos', btn: 'Open' }
  ] });
  SIC.settings.action('photosOpen', function () { open(); });
  SIC.photos = { add: add, list: list, remove: remove, count: count, open: open, compare: compare, _pick: function (a) { PICK = a.slice(); draw(); } };
})();
