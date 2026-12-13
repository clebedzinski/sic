/* ============================================================================================
   SIC settings hub (v0.4): ONE settings screen - a quick-toggle strip, a grid of category tiles with live summaries,
   a page per category and a search that looks through everything.
   The original blocks (colour & font themes, weather effects, duo partner mode, danger zone) are not rebuilt: the very
   same DOM nodes are moved into their category page and parked in a hidden stash while it is closed, so every id and
   every original function keeps working.
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC, $ = SIC.$, h = SIC.h;

  function theme() { try { return appState.themes[appState.activeThemeId] || null; } catch (e) { return null; } }
  function skinName() { try { return SIC.skins.get(SIC.skins.current().skin).name; } catch (e) { return ''; } }
  function onOff(v) { return v ? 'On' : 'Off'; }
  function routineName() { try { return appState.routines[appState.activeRoutineId].name; } catch (e) { return ''; } }

  // id, title, icon, hue, summary(), blocks to adopt (moved in from the original screen), keywords for search
  var PAGES = [
    { id: 'look', title: 'Look & feel', icon: 'fa-palette', hue: 330, adopt: [], kw: 'skin theme colour color font atmosphere weather effects snow rain fire smoke ripples appearance dark light scrolling scroll style cards flick swipe vertical horizontal deck',
      sum: function () { var t = theme(); return (skinName() || 'Skins') + (t ? ' · ' + t.name : ''); }, dots: function () { var t = theme(); return t ? [t.accent, t.bg, t.text] : null; } },
    // Sics (0.21.1): everything about the robot himself, out of About & help
    { id: 'sics', title: 'Sics', icon: 'fa-robot', hue: 280, kw: 'sics coach robot chat talk voice mic speak out loud listen live smart ai gemini online face moods props hats fling wander style personality rival morning press hold tilt hologram',
      sum: function () { try { return (SIC.cfg.get('coachOn') === false ? 'Hidden' : 'On') + (SIC.cfg.get('aiOn') ? ' · Smart Sics on' : ' · Smart Sics off'); } catch (e) { return ''; } } },
    { id: 'workout', title: 'Workout', icon: 'fa-dumbbell', hue: 14, kw: 'sets exercise logging defaults gym mode ghost effort warm-ups plates bar card graph thumbnail',
      sum: function () { return 'Set types · while you lift · plates'; } },
    // Smart training (0.21.1): the coaching features that used to be spread over Workout and Sound
    { id: 'coaching', title: 'Smart training', icon: 'fa-brain', hue: 50, kw: 'next weights suggestions progression stalled plateau readiness ready sore soreness body figure heat map warm-up cool-down recap deload weekly report monday',
      sum: function () { var a = []; try { if (SIC.cfg.get('nextWeights') !== false) a.push('Next weights'); if (SIC.cfg.get('plateauOn') !== false) a.push('stalled lifts'); if (SIC.cfg.get('deloadOn') !== false) a.push('deloads'); } catch (e) {} return a.join(' · ') || 'Suggestions off'; } },
    { id: 'rest', title: 'Rest timers', icon: 'fa-stopwatch', hue: 96, kw: 'rest timer seconds minutes warm-up failure drop super superset plus minus adjust step',
      sum: function () { try { return 'Normal ' + SIC.rest.clock(partnerRestTimers.batman.duration) + ' · by set type'; } catch (e) { return ''; } } },
    { id: 'tempo', title: 'Rep metronome', icon: 'fa-drum', hue: 298, kw: 'tempo metronome lower bottom lift hold top count rep cadence',
      sum: function () { try { return SIC.snd.tempo().join('-') + ' · ' + (metronomeRunning ? 'running' : 'stopped'); } catch (e) { return ''; } } },
    { id: 'duo', title: 'Duo mode', icon: 'fa-user-group', hue: 268, adopt: ['duo'], adoptFirst: true, kw: 'duo partner two lifters names batman robin flip metronome',
      sum: function () { try { if (SIC.link && SIC.link.linked()) return 'Linked · ' + SIC.link.partnerName(); return appState.duoMode ? 'On · ' + partnerName('batman') + ' & ' + partnerName('robin') : 'Off · train with a partner'; } catch (e) { return ''; } } },
    { id: 'sound', title: 'Sound & alerts', icon: 'fa-volume-high', hue: 192, kw: 'sound volume pitch beep mute rest message quote speech voice spoken cues advice tips notification notifications sneak peek countdown pump alarm lock screen background',
      sum: function () { try { if (!soundEnabled) return 'Muted'; var p = SIC.snd && SIC.snd.packs().filter(function (x) { return x.id === SIC.cfg.get('sndPack'); })[0]; return (p ? p.name : 'Sounds') + ' · ' + Math.round((Number(SIC.cfg.get('sndVol')) || 0.8) * 100) + '%'; } catch (e) { return ''; } } },
    // Keyboard & number pad (0.21.1): typing, from Look & feel and Workout
    { id: 'input', title: 'Keyboard & number pad', icon: 'fa-keyboard', hue: 60, kw: 'keyboard number pad numpad typing swipe autocorrect suggestions pop-ups popups key size vibrate',
      sum: function () { try { return (SIC.cfg.get('uiOwn') === false ? 'Phone keyboard' : 'SIC keyboard') + (SIC.cfg.get('kbdSwipe') === false ? '' : ' · swipe'); } catch (e) { return ''; } } },
    { id: 'float', title: 'Floating panel', icon: 'fa-compress', hue: 152, kw: 'mini mode overlay floating over other apps always on top logger',
      sum: function () { return SIC.cfg.get('floatAuto') ? 'Over other apps · auto' : 'Over other apps'; } },
    // a game controller (v0.12.0): quick logging from the pad, the floating hint buttons and how big and where they are
    { id: 'controller', title: 'Controller', icon: 'fa-gamepad', hue: 128, kw: 'controller gamepad game pad joystick bluetooth usb buttons d-pad dpad l1 r1 l2 r2 bumper trigger hint floating buttons size move resize unlock layout xbox playstation switch quick log mini player',
      sum: function () { try { if (SIC.cfg.get('ctlOn') === false) return 'Off'; var p = SIC.input.pads()[0]; return p ? (p.id || 'Controller connected') : 'None connected'; } catch (e) { return ''; } } },
    { id: 'profile', title: 'Profile', icon: 'fa-user', hue: 200, kw: 'experience level beginner intermediate advanced knowledge anatomy you profile welcome',
      sum: function () { try { return SIC.profile.label(SIC.profile.level()) + ' · experience level'; } catch (e) { return 'Experience level'; } } },
    { id: 'routines', title: 'Routines', icon: 'fa-calendar-days', hue: 40, kw: 'routine plan program ready-made readymade builder wizard goals leg touches bigger leaner stronger thinner leaner stronger',
      sum: function () { return routineName() || 'Your plans'; } },
    { id: 'food', title: 'Food & body', icon: 'fa-utensils', hue: 8, show: function () { return !!SIC.food; }, kw: 'food diary calories macros protein carbs fat meal meals targets calculator weight body fat units pounds kilograms water nutrition tab bulk cut maintain eating',
      sum: function () { try { var t = SIC.food && SIC.food.targets(); return (SIC.cfg.get('foodTab') === false ? 'Tab hidden' : 'Diary') + (t ? ' · ' + t.kcal.toLocaleString('en-US') + ' kcal' : ' · no targets yet'); } catch (e) { return ''; } } },
    // "Extras & More": the Navy PRT practice scorer and whatever has been unlocked from the console (a group can hide itself with show()); nothing secret is named in the page words while it is locked
    { id: 'extras', title: 'Extras & More', icon: 'fa-puzzle-piece', hue: 322, kw: 'extras more navy prt physical readiness test fitness score',
      sum: function () { var a = []; try { if (SIC.levels && SIC.levels.unlocked()) a.push('Levels ' + (SIC.cfg.get('xpOn') === false ? 'off' : 'on')); a.push('Navy PRT'); if (SIC.cfg.get('retroUnlocked')) a.push('Retro Rest'); } catch (e) {} return a.join(' · '); } },
    { id: 'connect', title: 'Connections', icon: 'fa-plug', hue: 174, show: function () { return !!SIC.connect; }, kw: 'connect connections health google health connect myfitnesspal mfp import export json csv data sync apps watch scale steps sleep weight',
      sum: function () { try { return SIC.connect ? SIC.connect.summary() : 'Import & export'; } catch (e) { return ''; } } },
    { id: 'data', title: 'Saving & data', icon: 'fa-database', hue: 216, adopt: ['danger'], kw: 'save autosave backup export import xml csv restore reset clear erase delete records',
      sum: function () { var a = SIC.cfg.get('autosave'); return 'Autosave ' + (a === 'every' ? 'on' : a === 'off' ? 'off' : 'every ' + (a === '30' ? '30 s' : '2 min')); } },
    { id: 'about', title: 'About & help', icon: 'fa-circle-info', hue: 236, kw: 'version whats new bug report help references credits authors sources',
      sum: function () { return 'SIC v' + SIC.version; } }
  ];
  var PAGE = {}; PAGES.forEach(function (p) { PAGE[p.id] = p; });
  function shown(p) { return !p.show || !!p.show(); }                // a page can hide itself (Extras & More until something in it is unlocked)
  var PAGE_OF = { saving: 'data', data: 'data', workout: 'workout', look: 'look', routines: 'routines', float: 'float', mini: 'float', sound: 'sound', messages: 'sound', resttimers: 'rest', tempo: 'tempo', flow: 'workout', retro: 'extras', extras: 'extras', profile: 'profile', about: 'about' };
  var ADOPT_KW = { themes: 'colour color font theme palette new custom', fx: 'weather effects snow rain fire smoke ripples intensity', duo: 'duo partner names batman robin two lifters', danger: 'danger zone clear all data reset app erase delete' };
  var ADOPT_LABEL = { themes: 'Color & font themes', fx: 'Weather effects', duo: 'Duo partner mode', danger: 'Danger zone' };
  var BLOCKS = {}, stash = null, cur = null, built = false;

  // ------------------------------------------------------------------ 0.21.1 settings cleanup: one place says where every group and row lives
  // (modules still register where they always did; this moves them. Sics reads the same layout through SIC.settingsHub.find/map.)
  var GROUP_PAGE = { popups: 'input', numpad: 'input', deload: 'coaching', weekrep: 'coaching', train20: 'coaching', body20: 'coaching', guide20: 'coaching', coach: 'sics', floor21: 'workout' };
  var NEW_GROUPS = [
    { id: 'sicsvoice', page: 'sics', title: 'Talking and listening', icon: 'fa-microphone' },
    { id: 'smartsics', page: 'sics', title: 'Smart Sics (online AI)', icon: 'fa-brain' },
    { id: 'sicsact', page: 'sics', title: 'How he looks and acts', icon: 'fa-face-smile' },
    { id: 'sicsstyle', page: 'sics', title: 'Personality', icon: 'fa-masks-theater' },
    { id: 'restmore', page: 'rest', title: 'While you rest', icon: 'fa-hourglass-half' }
  ];
  var ROW_GROUP = {
    micMode: 'sicsvoice', voiceOut: 'sicsvoice', voiceRemarks: 'sicsvoice', voicepick: 'sicsvoice', voiceRobot: 'sicsvoice', voicetest: 'sicsvoice', voiceEars: 'sicsvoice',
    aiOn: 'smartsics', aiData: 'smartsics', aitest: 'smartsics', aiforget: 'smartsics', coachMoods: 'smartsics',
    coachRig: 'sicsact', coachLips: 'sicsact', coachIdle: 'sicsact', coachProps: 'sicsact', coachParty: 'sicsact', coachHats: 'sicsact', coachFling: 'sicsact', explainHold: 'sicsact', sicsTilt: 'sicsact',
    coachStyle: 'sicsstyle', doubleText: 'sicsstyle', rivalMode: 'sicsstyle', coachMorning: 'sicsstyle',
    gymMode: 'sets17', statusPill: 'restmore', readyAsk: 'train20', newCards: 'about', buddyOn: 'float', petMode: 'sicsact', radioHost: 'sicsvoice'
  };
  var GROUP_TITLE = { train20: 'Next weights, plateaus and readiness', coach: 'Sics the coach', sets17: 'While you lift', look: 'Skin and colours' };
  var GROUP_ORDER = {
    look: ['look', 'themeday', 'studio', 'adjust', 'atmosphere', 'motion', 'cards', 'topbar', 'lookio'],
    sics: ['coach', 'sicsvoice', 'smartsics', 'sicsact', 'sicsstyle'],
    workout: ['workout', 'flow', 'sets17', 'plates', 'cardviz'],
    coaching: ['train20', 'body20', 'guide20', 'deload', 'weekrep'],
    sound: ['sound', 'messages', 'advice', 'notify', 'haptics'],
    input: ['popups', 'numpad'],
    about: ['about', 'console']
  };
  var ROW_ORDER = { coach: ['coachOn', 'coachTips', 'coachTalkFreq', 'coachWander', 'coachFan', 'coachask', 'meetsics'], sets17: ['gymMode', 'ghostSets', 'effortAsk', 'warmBtn'], train20: ['nextWeights', 'plateauOn', 'readyAsk'] };
  function rowId(r) { return r.key || r.id || ''; }
  function reorg() {
    var L = SIC.settings.list(), byId = {};
    NEW_GROUPS.forEach(function (n) { if (!L.some(function (g) { return g.id === n.id; })) SIC.settings.group({ id: n.id, page: n.page, title: n.title, icon: n.icon, rows: [] }); });
    L.forEach(function (g) { byId[g.id] = g; if (GROUP_TITLE[g.id]) g.title = GROUP_TITLE[g.id]; });
    L.forEach(function (g) {
      for (var i = g.rows.length - 1; i >= 0; i--) {
        var to = ROW_GROUP[rowId(g.rows[i])];
        if (to && to !== g.id && byId[to]) byId[to].rows.push(g.rows.splice(i, 1)[0]);
      }
    });
    Object.keys(ROW_ORDER).forEach(function (gid) {
      var g = byId[gid], o = ROW_ORDER[gid]; if (!g) return;
      g.rows.sort(function (a, b) { var x = o.indexOf(rowId(a)), y = o.indexOf(rowId(b)); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    });
  }
  function pageOf(g) { return GROUP_PAGE[g.id] || g.page || PAGE_OF[g.id] || g.id; }
  function groupsOf(pid) {
    reorg();
    var o = GROUP_ORDER[pid] || [];
    return SIC.settings.list().filter(function (g) { return pageOf(g) === pid && g.rows.length && (!g.show || !!g.show()); })
      .map(function (g, i) { return { g: g, k: (o.indexOf(g.id) < 0 ? 50 : o.indexOf(g.id)) * 100 + i }; }).sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.g; });
  }
  // where a setting lives: find('rest pill') -> { page, pageTitle, group, groupTitle, row, label, path } (best match) or null
  function words(t) { return String(t || '').toLowerCase().replace(/&[a-z]+;/g, ' ').split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1 && !/^(the|a|an|to|of|on|in|my|for|and|or|is|it|me|i|how|do|turn|switch|change|set|setting|settings|where|find|off)$/.test(w); }); }
  function find(q) {
    var W = words(q), ql = String(q || '').toLowerCase().trim(), best = null;
    if (!W.length && !ql) return null;
    PAGES.filter(shown).forEach(function (p) {
      groupsOf(p.id).forEach(function (g) {
        g.rows.forEach(function (r) {
          if (!r.label) return;
          var lab = r.label.toLowerCase(), all = (lab + ' ' + String(r.help || '').replace(/<[^>]+>/g, ' ') + ' ' + g.title + ' ' + p.title + ' ' + rowId(r)).toLowerCase();
          var has = function (t, w) { return t.indexOf(w) >= 0 || (w.length > 5 && t.indexOf(w.slice(0, 5)) >= 0); };   // (remind / reminder, vibrate / vibration)
          var hitL = W.filter(function (w) { return has(lab, w); }).length, hitA = W.filter(function (w) { return has(all, w); }).length;
          var sc = (lab === ql ? 100 : 0) + (ql && lab.indexOf(ql) >= 0 ? 40 : 0) + (ql && lab.indexOf(ql) === 0 ? 20 : 0) + (rowId(r).toLowerCase() === ql ? 60 : 0) + hitL * 10 + hitA * 3 - (W.length - hitA) * 8;
          if (hitA && (!best || sc > best.sc)) best = { sc: sc, page: p.id, pageTitle: p.title, group: g.id, groupTitle: g.title, row: rowId(r), label: r.label };
        });
      });
    });
    if (!best || best.sc < 6) return null;
    best.path = 'Settings › ' + best.pageTitle + ' › ' + best.groupTitle + ' › ' + best.label;
    return best;
  }
  function reveal(m) {                                                             // open its page and bring the row into view, lit up
    if (typeof m === 'string') m = find(m);
    if (!m) return null;
    if (!built) build();
    var md = $('settingsModal'); if (md.classList.contains('hidden')) toggleSettingsModal();
    openPage(m.page);
    var el = document.getElementById('sicset_' + m.row) || document.querySelector('#sicHubPageBody [data-sb="' + m.row + '"]');
    var row = el ? el.closest('.sic-row') : null;
    if (!row) Array.prototype.some.call(document.querySelectorAll('#sicHubPageBody .sic-row'), function (x) { if ((x.textContent || '').indexOf(m.label) >= 0) { row = x; return true; } return false; });
    if (row) { if (row.scrollIntoView) row.scrollIntoView({ block: 'center' }); row.classList.remove('sic-row-lit'); void row.offsetWidth; row.classList.add('sic-row-lit'); }
    return row ? m : null;
  }
  function map() {                                                                 // a short map of every page and its sections, for Sics
    return PAGES.filter(shown).map(function (p) { var g = groupsOf(p.id).map(function (x) { return x.title; }); return p.title + (g.length ? ': ' + g.join(', ') : ''); }).join('\n');
  }

  // ------------------------------------------------------------------ one-time restructuring of the original settings card
  function build() {
    var modal = $('settingsModal'); if (!modal || built) return;
    var card = modal.firstElementChild;
    BLOCKS.themes = $('themeSelectionGrid').closest('.space-y-2');
    BLOCKS.duo = $('duoToggleBtn').closest('.divider-t');
    BLOCKS.danger = card.querySelector('button[onclick="confirmClearAllData()"]').closest('.divider-t');
    stash = document.createElement('div'); stash.id = 'sicHubStash'; stash.className = 'hidden';
    Object.keys(BLOCKS).forEach(function (k) { var b = BLOCKS[k]; b.classList.remove('pt-4', 'divider-t'); b.classList.add('sic-adopt'); stash.appendChild(b); });
    card.className = 'themed-card border rounded-2xl w-full max-w-md shadow-2xl relative sic-hub my-auto';
    card.innerHTML =
      '<div class="sic-hub-top"><button type="button" id="sicHubBack" class="icon-btn hidden" aria-label="Back"><i class="fa-solid fa-chevron-left"></i></button>' +
      '<h3 id="sicHubTitle" class="sic-hub-title"></h3><span class="sic-hub-ver">v' + SIC.version + '</span>' +
      '<button type="button" id="sicHubClose" class="icon-btn" aria-label="Close settings"><i class="fa-solid fa-xmark text-lg"></i></button></div>' +
      '<div class="sic-hub-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" id="sicSetSearch" placeholder="Search all settings" autocomplete="off"></div>' +
      '<div id="sicHubHome"><div id="sicQuick" class="sic-quick"></div><div id="sicTiles" class="sic-tiles"></div></div>' +
      '<div id="sicHubPage" class="hidden"><div id="sicHubPageBody"></div></div><div id="sicHubFind" class="hidden"></div>';
    card.appendChild(stash);
    $('sicHubBack').addEventListener('click', closePage);
    $('sicHubClose').addEventListener('click', function () { toggleSettingsModal(); });
    $('sicSetSearch').addEventListener('input', onSearch);
    SIC.back.add('sicHubPage', closePage);
    built = true;
  }
  function stashBlocks() { Object.keys(BLOCKS).forEach(function (k) { if (BLOCKS[k].parentNode !== stash) stash.appendChild(BLOCKS[k]); }); }
  function title(icon, text) { $('sicHubTitle').innerHTML = '<i class="fa-solid ' + icon + ' themed-accent-text"></i><span>' + h(text) + '</span>'; }

  // ------------------------------------------------------------------ home: quick strip + tiles
  function quick() {
    var duo = false, snd = true; try { duo = !!appState.duoMode; snd = !!soundEnabled; } catch (e) {}
    var q = [
      { id: 'snd', icon: snd ? 'fa-volume-high' : 'fa-volume-xmark', label: 'Sound', on: snd },
      { id: 'duo', icon: 'fa-user-group', label: 'Duo', on: duo },
      { id: 'crd', icon: 'fa-table-columns', label: 'Cards', on: !!(SIC.cards && SIC.cards.on()) },
      { id: 'flt', icon: 'fa-compress', label: 'Float now', on: false, act: true }
    ];
    $('sicQuick').innerHTML = q.map(function (x) {
      return '<button type="button" class="sic-pill' + (x.on ? ' on' : '') + '" data-q="' + x.id + '"' + (x.act ? '' : ' aria-pressed="' + (x.on ? 'true' : 'false') + '"') + '><i class="fa-solid ' + x.icon + '"></i><span>' + x.label + '</span>' + (x.act ? '' : '<em>' + onOff(x.on) + '</em>') + '</button>';
    }).join('');
    $('sicQuick').querySelectorAll('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-q');
        if (id === 'snd') toggleSound();
        else if (id === 'duo') toggleDuoMode();
        else if (id === 'crd') SIC.cards.toggle();
        else if (id === 'flt') { toggleSettingsModal(); SIC.float.start(); return; }
        quick(); renderTiles();
      });
    });
  }
  function renderTiles() {
    $('sicTiles').innerHTML = PAGES.filter(shown).map(function (p) {
      var d = p.dots && p.dots(), sw = d ? '<span class="sic-dots">' + d.map(function (c) { return '<i style="background:' + h(c) + '"></i>'; }).join('') + '</span>' : '';
      return '<button type="button" class="sic-tile" data-page="' + p.id + '" style="--h:' + p.hue + '"><span class="sic-tile-ic"><i class="fa-solid ' + p.icon + '"></i></span>' +
        '<span class="sic-tile-t">' + h(p.title) + '</span><span class="sic-tile-s">' + h(p.sum()) + '</span>' + sw + '<i class="fa-solid fa-chevron-right sic-tile-go"></i></button>';
    }).join('');
    $('sicTiles').querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { openPage(b.getAttribute('data-page')); }); });
  }
  function home() {
    stashBlocks(); cur = null;
    $('sicHubPage').classList.add('hidden'); $('sicHubFind').classList.add('hidden'); $('sicHubHome').classList.remove('hidden'); $('sicHubBack').classList.add('hidden');
    $('sicSetSearch').value = '';
    title('fa-gear', 'Settings'); quick(); renderTiles();
  }

  // ------------------------------------------------------------------ a page
  function section(g) {
    return '<section class="sic-sec" data-g="' + g.id + '"><div class="sic-sec-h"><i class="fa-solid ' + (g.icon || 'fa-sliders') + ' themed-accent-text"></i><span>' + h(g.title) + '</span></div><div class="sic-sec-b divide-y sic-divide">' + g.rows.map(SIC.settings.rowHtml).join('') + '</div></section>';
  }
  function openPage(id, focusBlock) {
    var p = PAGE[id]; if (!p) return;
    stashBlocks(); cur = id;
    var body = $('sicHubPageBody'), gs = groupsOf(id);
    body.innerHTML = '';
    var adopted = (p.adopt || []).map(function (a) { var s = document.createElement('section'); s.className = 'sic-sec sic-sec-adopt'; s.setAttribute('data-adopt', a); s.appendChild(BLOCKS[a]); return s; });
    var tmp = document.createElement('div'); tmp.innerHTML = gs.map(section).join('') || (adopted.length ? '' : '<p class="text-xs muted p-3">Nothing to set here yet.</p>');
    var parts = Array.prototype.slice.call(tmp.children);
    (p.adoptFirst ? adopted.concat(parts) : parts.concat(adopted)).forEach(function (n) { body.appendChild(n); });
    SIC.settings.bind(body);
    $('sicHubHome').classList.add('hidden'); $('sicHubFind').classList.add('hidden'); $('sicHubPage').classList.remove('hidden'); $('sicHubBack').classList.remove('hidden');
    title(p.icon, p.title);
    $('sicHubPage').classList.remove('sic-slide'); void $('sicHubPage').offsetWidth; $('sicHubPage').classList.add('sic-slide');
    var m = $('settingsModal'); m.scrollTop = 0;
    if (focusBlock) { var t = body.querySelector('[data-adopt="' + focusBlock + '"]'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); }
    SIC.emit('settings:page', id);
  }
  function closePage() {
    if (cur === null && !$('sicSetSearch').value) return;
    home();
  }

  // ------------------------------------------------------------------ search
  function onSearch() {
    var q = $('sicSetSearch').value.trim().toLowerCase(), box = $('sicHubFind');
    if (!q) { if (cur) { box.classList.add('hidden'); $('sicHubPage').classList.remove('hidden'); } else home(); return; }
    stashBlocks();
    $('sicHubHome').classList.add('hidden'); $('sicHubPage').classList.add('hidden'); box.classList.remove('hidden'); $('sicHubBack').classList.add('hidden'); title('fa-magnifying-glass', 'Search');
    var html = '', n = 0;
    PAGES.filter(shown).forEach(function (p) {
      groupsOf(p.id).forEach(function (g) {
        var rows = g.rows.filter(function (r) { return ((r.label || '') + ' ' + (r.help || '') + ' ' + g.title + ' ' + p.title).toLowerCase().indexOf(q) >= 0; });
        if (!rows.length) return;
        n += rows.length;
        html += '<section class="sic-sec" data-g="' + g.id + '"><div class="sic-sec-h"><i class="fa-solid ' + p.icon + ' themed-accent-text"></i><span>' + h(p.title) + ' › ' + h(g.title) + '</span></div><div class="sic-sec-b divide-y sic-divide">' + rows.map(SIC.settings.rowHtml).join('') + '</div></section>';
      });
      (p.adopt || []).forEach(function (a) {
        if ((ADOPT_LABEL[a] + ' ' + ADOPT_KW[a] + ' ' + p.title).toLowerCase().indexOf(q) < 0) return;
        n++;
        html += '<button type="button" class="sic-hit" data-open="' + p.id + '" data-block="' + a + '"><i class="fa-solid ' + p.icon + ' themed-accent-text"></i><span><b>' + h(ADOPT_LABEL[a]) + '</b><small>' + h(p.title) + '</small></span><i class="fa-solid fa-chevron-right"></i></button>';
      });
      if (!groupsOf(p.id).length && !(p.adopt || []).length && (p.title + ' ' + p.kw).toLowerCase().indexOf(q) >= 0) { n++; html += '<button type="button" class="sic-hit" data-open="' + p.id + '"><i class="fa-solid ' + p.icon + ' themed-accent-text"></i><span><b>' + h(p.title) + '</b></span><i class="fa-solid fa-chevron-right"></i></button>'; }
    });
    box.innerHTML = n ? html : '<p class="text-xs muted p-3">No settings match “' + h(q) + '”.</p>';
    SIC.settings.bind(box);
    box.querySelectorAll('[data-open]').forEach(function (b) { b.addEventListener('click', function () { $('sicSetSearch').value = ''; openPage(b.getAttribute('data-open'), b.getAttribute('data-block')); }); });
  }

  // ------------------------------------------------------------------ the About page rows
  var NEW = [
    ['0.28.0', ['Sics moves in hand-made animations now: more than 30 moods, talking, thinking, dozing off and waking up with a start, blinking and looking around, and a reaction when you poke him, pick him up, drop him or throw him.',
      'Big moments get their own: a trophy for a new record, a party for a milestone, a slow clap for your streak, a level-up when your bond with him goes up.',
      'Little ones too: timers, reminders, his notebook, food and water, a weigh-in. Left alone he juggles, tunes his antenna, polishes his visor, does push-ups.',
      'He flies in on the start screen while SIC gets ready.',
      'Settings › About › Sics the coach: His animations (off brings back the drawn faces) and Fly-in when SIC opens. With reduce motion on, he holds still.']],
    ['0.27.1', ['The build chat from a shared link: share the chat in the Claude app, open the link in Chrome, tap ⋮ and the download arrow to save the page (a .mhtml file), then Settings › Sics › The build chat › Import and pick it. A page saved on a computer (.html or .mhtml) works too.',
      'Or paste it: Select all and Copy on the page, then paste it into the same screen.',
      'Once it\'s in, Sics says so and keeps it on this phone. Ask him about it typed or out loud. Importing again replaces it, so a newer shared link brings in the newer messages.']],
    ['0.27.0', ['The build chat (Settings › Sics › The build chat): bring in the chat SIC was built in, and ask Sics about it. "In our chat, what did I say about skins?" "When did we add Duo?" He finds the messages, with their dates.',
      'It comes from the Claude data export (Settings › Privacy on the Claude website or desktop app emails you a .zip). Pick the .zip or the conversations.json inside it, then tick the chat; a chat saved as a text file works too.',
      'Only the words are kept: your messages and the replies, not the code or the tool runs. Anything that looks like a key or a token is blanked out. It stays on this phone, and Delete takes it off.',
      'Search it yourself in the same place: matches are marked, and a tap shows the messages around one.',
      'With Smart Sics on, only the few messages that match your question go with it.']],
    ['0.26.0', ['Health Connect (Android app, Android 14 and newer): Settings › Connections › Health Connect › Use Health Connect. Android asks what SIC may see; allow any of steps, sleep, resting heart rate and weight. They come into your body log (Food › Body) by themselves, one line per day, whenever SIC opens. A number you typed yourself is never overwritten.',
      'Steps are Health Connect\'s own daily total, so a phone and a watch counting the same walk aren\'t added twice.',
      'Last night\'s sleep answers the Sleep question of "How ready are you?" when you haven\'t: 7 hours or more is Great, 5.5 to 7 is Okay.',
      'Each workout you finish goes to Health Connect as a strength-training session, from your first logged set to Finish, titled with its routine and day. Switch it off in the same place.',
      'History › Insights has a Steps, sleep and heart card for the last 7 days. Ask Sics "how did I sleep?" or "my steps".',
      '"How SIC uses your health data" (in the same group) says exactly what is read, what is written and where it goes: into the body log on this phone, and nowhere else.']],
    ['0.25.0', ['Next in line (Settings › Workout › Which day comes up): the Log opens on the workout after the one you last finished, whatever the date. Skip Wednesday and Wednesday\'s workout waits for you on Thursday instead of being dropped. A workout you\'ve started never moves. Sics offers it once if he sees a skipped day.',
      'Sics: Origin, his story in twelve chapters (History › Insights). The first opens when you start it, then one more every three workouts you finish, alongside whatever routine you train. The last chapter is about you.',
      'SIC FM (Settings › Sics › Talking and listening): ten seconds before a rest ends, Sics plays a jingle and introduces your next set like a radio DJ. Off unless you turn it on.',
      'In the Android app, the rest timer now counts down on the lock screen when you lock the phone or switch apps, with +30s and Skip right there. It goes away when you come back.']],
    ['0.24.0', ['Supersets and circuits: tap Link on a card (or tell Sics "superset bench with rows") and tick two to six of today\'s exercises. Every set you log jumps straight to the next one with no rest, and one rest comes after each round. Linked cards wear a coloured tag like "Circuit A · 2 of 3", and the loop stays on that day of your routine.',
      'Seasonal events: limited-time challenges that only show up while they\'re on. Right now it\'s the Snowball (until January 6): every pound you lift rolls it bigger, with a goal sized from your own training. Then Resolution keeper in January, Spring records, Summer of iron and the Zombie run in October. Finishing one earns the Seasonal badge.']],
    ['0.23.0', ['Accessibility (Settings › Look › Accessibility): Text size Large or Larger makes every word in SIC bigger, Colour-blind safe colours turns the red/green pairs into orange/blue, and Reduce motion stops the sliding and bouncing. Buttons that are only an icon now have names for screen readers.',
      'Sounds that match your skin: pick "Match my skin" as your sound pack and Iron Ledger gets a typewriter, Pixel Pump gets chiptune, Neon Forge gets a synth (and the other skins get the pack that suits them). Interface sounds adds a quiet tick when you switch tabs or open a window.',
      'Sics runs on workouts now: a small battery sits on him. It\'s full after a workout, holds for two days, then drops a little each day. Low battery and he droops and gets dramatic about it (once a day at most). A workout recharges him. Settings › Sics › How he looks and acts turns it off.',
      'A new first launch for new phones: SICS ONLINE, three questions, and your first routine built on the spot. Settings › About › Replay the first launch shows it again.']],
    ['0.22.0', ['Swap: bench taken? The Swap button on each card lists lifts for the same muscle with the equipment you have, minus whatever is taken right now. It\'s for today only (your sets stay, the routine goes back after the workout) unless you tick Keep it in my routine. Or tell Sics "the bench is taken".',
      'Your year in iron: History › Insights › Play it is a story of your year (pounds lifted, workouts, best month, signature lift, longest run, records), and Poster makes a tall picture of it in your skin\'s colours to save, share or print.',
      'Progress photos in Food › Body: a private timeline with a then-and-now slider. They stay on this phone only: not in backups, never sent anywhere, and blurred until you tap Show.',
      'Challenges: 30-day push-ups, squats or plank, 12 workouts in 4 weeks, or 100 km in a month. Sics checks in once a day; a missed day doesn\'t fail you. Cross the finish line and the tape breaks.',
      'Badges: pixel badges for workouts, records, streaks, pounds lifted, early and late sessions, a whole-body week, challenges and more. The shelf is in History › Insights.',
      'Tell Sics about a bug ("something\'s broken: the timer didn\'t start") and he writes the report for you: your words, where you were and the last few things you tapped. You still see every word before you tap Send.',
      'Press and hold stays out of the way while you\'re holding a control in play, and the header fits on the narrowest phones.']],
    ['0.21.1', ['Settings, tidied: Sics has his own tile now (talking and listening, Smart Sics, how he looks and acts, personality), the coaching features have one called Smart training (next weights, stalled lifts, readiness, body figure, warm-ups, deloads, the Monday report), and the keyboard and number pad share Keyboard & number pad. Nothing was switched on or off.',
      'Ask Sics where a setting is ("where\'s the rest pill setting?") and he flies to Settings, opens the right page and lights the row up. Smart Sics does the same.',
      'The Log has more room: the PREV column is gone (the faint ghost numbers in the boxes show last time; Settings › Workout › On each exercise card brings it back), exercise names wrap instead of ending in "…", and Ready?, Sore?, Warm up and Gym mode are one row of small buttons. Gym mode fits on a small phone now, Done column included.',
      'The bar above the cards is gone: your routine\'s name sits under the last card on the left, the day picker on the right, and Finish Workout at the end of the Log replaces End. The float button moved up next to Settings at the top right, and the title never wraps or gets cut off.',
      'Say it: tap Sics and pick Say it to say one thing to him. Typing "hey sics" in his chat does the same. It works in his little window over your other apps too, which now has the same menu (it used to jump straight into the chat after the first time).',
      'Over your other apps Sics stays in the top half of the screen, out of the keyboard\'s way (Settings › Floating panel › Keep Sics above the keyboard).',
      'The curveball: put your finger on Sics as if to throw him, but swing him round in quick circles first. He starts to spin and shimmer; throw him from there and he flies faster, with a curve on it.',
      'With lots of atmosphere on, the floating panel turns its boxes solid and keeps the effects behind the controls, so the numbers stay readable.',
      'Settings and the other windows no longer stretch when you pull past the end.']],
    ['0.21.0', ['Gym mode: big number boxes and buttons, high contrast, the graphs and extras hidden. For gloves and a phone on the floor. The Gym mode chip at the top of the Log, Settings, or "gym mode on" to Sics.',
      'How ready are you? Once a day, before your first set: sleep, energy, soreness, three taps. A low score puts today\'s suggested weights at 90% and Sics takes it easy on you.',
      'Rest pill: while a rest runs and the Log\'s timer is out of view (another tab, or scrolled down), a small pill at the top counts down. Tap it for −15, +15, Skip and your next set.',
      'Press and hold: hold your finger on almost anything for a moment and Sics flies over and says what it is.',
      'Hologram Sics: tilt the phone and he shifts a little in 3D.',
      'What\'s new as cards: after an update the new version plays as swipeable cards (the What\'s New list has a Cards button for every version).',
      'Safe mode: if SIC has trouble starting twice in a row, it opens a plain screen where you can save a copy of your data first.']],
    ['0.20.0', ['Next weights: each exercise card has a chip with today\'s suggested weight and reps, worked out from last time and how hard it felt (every set at the top of the range adds weight; two short workouts drop it 10%). Tap it to fill the empty sets. Ask Sics "what weight should I lift".',
      'Stalled lifts: when a lift hasn\'t beaten its best in four workouts, its card says Stalled and Sics offers two fixes, a new rep range for three weeks or a close variation. One tap, with Undo. They\'re listed in History › Insights too.',
      'The lift charts get a dashed trend line and "New best around …" when you\'re on the way up.',
      'Records wall: every record in History › Records has a mini chart and what Sics said about it. Tap one for its trophy page: every time it went up.',
      'Body figure: History › Insights shows a front and back figure that glows by how many sets each muscle got this week.',
      'Sore somewhere? at the top of the Log: tap where you\'re sore (or tell Sics "my quads are sore") and the exercises that mainly work it are marked and suggested at 80% for two days.',
      'Warm up with Sics and Cool down with Sics: 3 to 5 minute guided flows for today\'s muscles, with a countdown, the movement drawn and Sics calling each step.',
      'Watch the recap on the workout summary: five story cards about the workout you just finished, ending with a share card.']],
    ['0.19.0', ['A mic for one message: tap the mic in Sics\'s chat, say it, and it types itself and goes to him when you stop talking. The little window over your other apps has the same mic now. (Settings › Sics › Talking and listening › The mic in his chat brings back the old answered-out-loud way.)',
      'SIC\'s keyboard got smarter: swipe typing (slide from letter to letter), autocorrect (teh → the, dont → don\'t; backspace right after puts your word back) and three suggestions that fit the sentence you are writing. It learns your words. Each one can be switched off in Settings › Keyboard & number pad › Pop-ups & keyboard.',
      'Sics answers out loud by default, even when you type: his words show in the chat and he says them too. He stays quiet when your phone\'s volume is all the way down, and Settings › Sics › Talking and listening › Sics answers out loud turns it off.',
      'His chat takes console commands: type a / command in it and it runs, with the result shown in the chat.',
      'The magnifying glass plays all the way through when he looks around.']],
    ['0.18.2', ['Smart Sics stopped typing his actions out ("[[DEFAULT_API:open_tab…]]") and claiming they were done. His new mood tag sat at the start of every answer and pulled him into writing actions as tags too; it now goes at the end, an action he still types out gets done anyway, and the text never shows.',
      'Old chat history with those typed actions is cleaned, so he doesn\'t copy them.',
      'He now treats "from now on", "always" and "whenever" as standing instructions: he saves them and follows them later, while still really doing what you ask.']],
    ['0.18.1', ['Smart Sics works again. 0.18.0 broke every question to him ("relay 400 … function_declarations"): two of his new tools for running jokes were written wrong, and Google turns down the whole request when one tool is off. Fixed, and from now on a badly written tool is left out instead of breaking him.']],
    ['0.18.0', ['Sics got a new body language. His visor now shows faces (happy, proud, smug, worried, sleepy, surprised, heart eyes, angry, sad, a wink, dizzy, a thinking spinner, a glitch) and his eyes glance at your finger, at messages and at the button he is about to press.',
      'With Smart Sics on he has moods: he picks how he feels about what you said, it shows on his face and, with a Gemini voice, in his tone.',
      'Props: a stopwatch while you rest, a whistle when rest is over, a clipboard after a workout, a headset while Live listens, coffee in the morning.',
      'Left alone he keeps busy: stretches, push-ups, polishing his visor, a tiny dumbbell. Leave him long enough (or late at night) and he dozes off. Touch the screen and he wakes up.',
      'He celebrates with you: confetti from his chest for a new record, fireworks for a lifetime milestone, a slow clap when you keep a weekly streak going. His thrusters flare when he flies.',
      'Meet Sics (Settings → Sics the coach, or ask him): him on a turntable, poke him, his stats, your bond level and the gear he has earned.',
      'Your bond: Rookie, Regular, Teammate, Iron. Workouts, records and the days you talk to him move it up, and Smart Sics talks to you differently as it grows.',
      'Gear from your training: sweatbands, a headband, shades, a gold visor rim, a cape and a crown. New gear goes on by itself.',
      'Rival: this week so far against the same days of last week (workouts, sets, weight, records). A card in History → Insights, trash talk when the lead changes, the final score on Monday. Ask "rival".',
      'He starts more conversations if you want: choose how often he speaks up (rarely, once a day, a few times a day) and a morning check-in.',
      'Running jokes: Smart Sics keeps the jokes you share in his notebook (new Jokes page) and brings one back now and then.']],
    ['0.17.0', ['Ghost sets: an empty box shows last time\'s number faintly, so you know what to beat. Beat it and Sics notices.',
      'After each set a small strip asks how hard it was (easy, 2–3 left, 1 left, max). Tap one or ignore it. You can put a note on a set there, or just tell Sics "note: left knee clicked". Effort and notes show in History.',
      'A Warm-ups button on each card adds ramping warm-up sets worked out from your working weight, for today only. Tell SIC which plates your gym has and your bar (Settings > Workout > Plates): the calculator and the number pad draw the loaded bar.',
      'History > Insights: last week\'s report from Sics, a calendar of your training days, this month against last, everything you have ever lifted (with milestone badges), and a data check that finds typos like a 1,500 lb curl. Every Monday a notification brings the weekly report.',
      'Any workout in History: Do it again (fills in today with that day\'s numbers) or Share as a picture. The finish screen can make a record card too.',
      'Food: a protein countdown ring with a nudge from Sics, a Supplements card with a daily tick and optional reminders, and a goal weight with a forecast date from your weigh-ins (Body view).',
      'Sics has more personality: pick a coach style (Classic, Calm Mentor, Drill Sergeant, Hype Man, Lab Coat Scientist) or just ask him to switch. He keeps a one-line diary in his notebook, wears a hat on holidays, and follows up once if he asked you something and you went quiet.',
      'Fling Sics across the screen and he bounces off the edges, then has an opinion about it. When he talks out loud his mouth moves.',
      'Time capsule: write to future you in Sics\'s notebook; it stays sealed until you hit the goal you pick.',
      'Undo for a deleted set and a deleted workout, vibration patterns you can tell apart, Sics and a useful line on empty screens, an optional new skin every day, a Duo streak, home-screen shortcuts (long-press the app icon), and questions asked to Smart Sics without signal are answered when you\'re back online.',
      'The voice screen checks the relay itself now, so the natural voices unlock without asking Sics a question first.']],
    ['0.16.0', ['No more beeping: with Smart Sics on, Live and the microphone listen with SIC\'s own ears. The microphone stays open quietly (no start beeps every few seconds) and Smart Sics hears what you actually said. Without Smart Sics the phone\'s recognizer still does it, but it now waits longer between tries in a quiet room, so it beeps far less. Settings > Sics > Talking and listening > Beep-free listening.',
      'More natural voices: pick his voice in Settings > Sics > Talking and listening > His voice. Every English voice on your phone (offline), natural human-sounding voices (online, through SIC\'s relay, with Smart Sics on) and Google\'s Gemini voices (a handful a day), each with a play button. The robot effect (Plain to Heavy) works on all of them.',
      'Tap Sics and his menu fans out around him: Talk, Live, Notebook, Timer and Console.',
      'Sics\'s notebook: notes he takes for you, reminders that ring at a time (a notification if SIC is closed), and About you, what he remembers about you (Smart Sics adds to it when you tell him something worth keeping; you can delete any of it).',
      'Sics\'s timers: "set a timer for 22 minutes for the chicken". Each one is a chip at the top with its own countdown, nothing to do with your rest timer, and it rings until you tap it.',
      'Sics closes windows properly now: ask him to close something and he flies to its X and presses it. He also closes whatever is in the way before he presses something underneath it (he used to grab the pull tab through an open menu).',
      'Sics can open Report a bug for you (with your words typed in), open the Console and type a command, look at the screen to see what you see (Smart Sics), and, when you tell him you are done, close the app himself: he pulls up the console, types /exit and dashes off.',
      'Smart Sics talks more like a person: shorter, warmer, and he no longer steers every conversation back to your next exercise.']],
    ['0.15.5', ['Talk to Sics. The microphone in his chat lets you say it instead of typing, and he answers out loud in his own robot voice (Settings > Sics > Talking and listening > His voice, with a button to hear it).',
      'Live: a hands-free conversation with Sics. Tap Live in his chat and just talk; he answers and listens again on his own. In a workout: "log that set", "185 for 8", "make my rest four minutes", "next exercise", "undo". Between sets he says the odd thing from your own numbers, notices a new PR, and tells you when your rest is up. Say "that\'s all" to end it.',
      'Tap Sics while he floats over your other apps and his chat opens right there, keyboard and all. Anything he would show you on screen waits for a tap on "Show me in SIC".',
      'Over other apps he is a serious robot now: he hardly talks, and he is fully solid. The floating panel starts fully solid too (it used to start at 90%).',
      'A black SIC splash while the app starts, so the wrong theme never flashes up.',
      'Fixed: no keyboard when typing to Sics (SIC\'s keyboard opened behind his chat). What\'s New now opens at the very top.']],
    ['0.15.4', ['Sics now stays on top of everything, his own chat window included: when you open his chat he hops up above it instead of hiding behind it.',
      'Sics has a mind of his own: every so often he drifts to another spot on the screen and has a look around. Settings > Sics > Let Sics wander switches it off.',
      'Sics comes along over other apps: while the floating panel is up he floats around your screen in his own little bubble, separate from the panel, and checks out your apps. He never takes your taps; they go straight through to whatever is underneath. Settings > Floating panel > Sics comes along switches it off.',
      'Smart Sics knows a lot more about SIC itself: its story, its features, where everything lives, and which buttons are on your screen right now. Ask him to open something and he presses the button himself instead of suggesting something else.']],
    ['0.15.3', ['Smart Sics: switch him on and Sics becomes an AI coach (Google Gemini, through SIC\'s own relay). Ask him anything about training, food, sleep or the app; he answers from your own logs and SIC\'s built-in knowledge, and works the app for you: he can build you a routine by asking you a few questions, log your weight or a meal, change your Atmosphere and more. He asks before he is switched on; Settings > Sics.',
      'Sics now presses everything himself: he flies to the tab and presses it, presses Sessions when you ask for your history while Records is showing, and presses Routines and then Build for me when you want a routine.',
      'The floating panel shows Finish Workout only once every set is ticked; until then it keeps the weight, reps and Log Set.',
      'Cards are now the starting scroll style, with the Deck animation and Flick on after the last set switched on.',
      'Clear All Data really starts from scratch again (it used to keep part of the old settings, so the starting look was not applied).',
      'Smoother Sics: his pictures no longer blink or squash for a moment when he changes what he is doing, and he keeps clear of the very top of the screen.']],
    ['0.15.2', ['Atmosphere replaces Weather. Snow, Rain, Ripples, Fire and Smoke now sit in one button grid with Lightning, Fall, Bloom, Meteors, Dizzy, Noise and CRT lines. Switch on any mix, even all twelve. Press and hold an effect (or tap its little sliders) to give it its own hue, brightness, contrast, saturation, opacity and strength. Randomize the whole thing, only which effects are on, or only how they look. Your old weather settings are carried over for you.',
      'A big Finish Workout button at the end of the Log tab, in your skin and colours, with a count of the sets you have done. The floating panel has one too, once a set is logged.',
      'Add Set now sits centred right under the last set.',
      'The floating panel starts small, a little see-through (90%) and floats by itself when you leave SIC mid-workout. While it is up, a bright Fire is held at 30% opacity so the numbers stay readable; your own setting is back when you return to SIC. Its weather no longer spills past the edge of the panel.',
      'Sics: floats and bobs whenever he is idle, is as big as he was on the tour, and asks the records question properly (History, then the Records page). When he pulls the top bar down to help you he grabs the tab and pulls it back up when he is done. After an update he walks you to this What’s new log himself.',
      'The welcome tour: the first two steps no longer face the wrong way, and he no longer squashes for a moment when he gets near the top of the screen.',
      'Saved best scores of every kind are now kept the moment they are earned, so they survive closing the app and updates.']],
    ['0.15.1', ['Pull-up tab for the top bar: a small tab under the workout title bar tucks the header, the tabs and the title bar away so your workout gets the whole screen. Tap it, or pull it up or down. Settings > Look & feel > Top bar.',
      'Share my look: Settings > Look & feel > Share my look saves every visual setting (skin, themes and fonts, weather, Skin Studio skins, Adjust looks, window motion) to one file, copies it as text, and brings it back in on this or another phone. The same file can be built in as the starting look for people opening the app for the first time.',
      'Sics can show you how to install the web edition on your phone or computer, step by step for your kind of device, and he mentions it once in a while until you have, or tell him not to.',
      'The welcome tour starts and ends with the top bar tucked away, and has a step that shows the pull tab. When Sics needs a button in the top bar he grabs the tab and pulls it down first.',
      'Sics now always faces in toward the screen, whichever edge you drag him to.',
      'Snow, Rain, Ripples, Fire and Smoke now sit in the same Weather group as the weather layers and filters.']],
    ['0.15.0', ['Weather on the floating panel: snow, rain and the other weather, and its layers and filters, now show on the mini-player too (Settings > Look & feel > Weather has a switch for it).',
      'Windows can animate: choose how pop-up windows open and close (Fade, Slide, Zoom, Bounce, Stretch, Grow, Shrink, Glitch, Blinds, Dissolve or Expand), and how fast. Settings > Look & feel > Windows & flashing.',
      'Gentle flashing effects, all off to begin with: a glow when you tap, the set you are on, the active lifter, and the open tab. Nothing flashes more than about once every 1.4 seconds, and it all stops when your phone asks for reduced motion.',
      'Build your own skin: the Skin Studio lets you pick the shape (corners, borders, shadows, pattern, header, spacing, font) and up to six colour sets, with a live preview and a check that the text is readable. Start from any skin, save it, edit it later.',
      'Adjust looks: hue, brightness, contrast, saturation and opacity for each part of the app on its own: the whole app, top bar and tabs, cards, windows, the floating rest timer, tempo button, mini-player button, weather, and the floating panel itself (it can go see-through).',
      'Notifications: a heads-up when your rest ends while SIC is in the background; Sneak Peek, a morning look at today\'s workout (idea from Ryan, ryno); and Countdown to Pump, a reminder before you usually train. Your usual days and time come from your history, or you set them. The Android app can do this even with SIC closed; the web edition does it while SIC is open or in the background. Settings > Sound & alerts > Notifications.',
      'Sics the coach: the little robot now floats at the edge of the screen. Tap him to ask how you are doing, what to train next or what records you have beaten, and he works it out from your own workouts on this phone. He can also take you somewhere: he flies over to the tab, the Rest Timers button, Settings or the muscle chart, rings it and taps it for you. Drag him anywhere, or hide him in Settings > Sics. Nothing leaves your phone.',
      'Notifications now survive a restart: in the Android app the reminders are set again after the phone reboots or SIC is updated, and a reminder that was missed while the phone was off is skipped instead of firing late.',
      'Choose where workout files are saved: pick a folder once and exports go straight there (Android app); change it any time in Settings > Saving & data.',
      'The Android app has its own launcher icon.',
      'A copyright notice and a link to SicksStars on TikTok, in Settings > About & help.',
      'Small fixes: the diary\'s id maker is tidier, and a rare random hiccup in one of my own tests is gone.']],
    ['0.14.1', ['Skins now have their own page: tap a skin and its colour and font themes open next, where you can pick one, edit it or add your own. Settings > Look & feel > Colours & fonts jumps straight to the skin you use.',
      'Report a bug now says Send report. It shows you everything it would send, word for word, and only sends when you tap Send. Copy instead is still there, and nothing is ever sent by itself.',
      'Fixes: the rep tempo no longer starts by itself on a slow phone, and the top buttons can no longer get stuck out of reach.']],
    ['0.14.0', ['Weather layers: Settings > Look & feel > Weather. Stack Lightning, Fall, Bloom, Meteors, Dizzy, Noise and CRT lines on top of snow, rain and the rest, and tune hue, brightness, contrast, saturation and opacity (optionally on the floating widgets too). Flashing stays gentle and moving layers pause when your phone asks for reduced motion.',
      'The rep tempo now starts off. Turn on "Start the rep tempo when SIC opens" in Sound & alerts if you want it back, or start it from the tempo button any time.',
      'Tidier screens: the Routines header and routine buttons wrap at big font sizes, long goal names fit their tiles, small print is easier to read, and checkboxes follow your theme.']],
    ['0.13.1', ['The user manual is now in the app: Settings > About & help > User manual opens it with pictures of every screen. It is stored in the app, so it works with no connection. It covers the controller, linking two phones, the welcome tour and the rest, and every setting.']],
    ['0.13.0', ['Meet Sics, the little robot who shows you around. The first time you open SIC he floats over the screen, points out the Log, the rest timer, your routine, the tabs and Settings, asks how experienced you are, and can build you a first routine. Skip him any time, and bring him back with Replay the welcome tour in Settings > About & help.']],
    ['0.12.0', ['Game controller support. Connect a controller to your phone (Bluetooth or USB; Xbox, PlayStation and Switch style controllers should all work) and the whole app can be used with it. On the Log tab the D-pad moves the weight (up / down) and the reps (left / right), A logs the set, B undoes it, X skips the rest timer, Y fills in the last values, L1 / R1 pick the exercise, L2 / R2 change the rest time and Start ends the workout. Press View (Select) to switch to Move around: the D-pad moves a highlight, A presses what is lit, B goes back, L1 / R1 change tab and Start opens Settings. A window, the number pad or a list takes over the controller until you close it.',
      'Small floating buttons show what each controller button does right now. They only appear while a controller is connected, and you can tap them too. Settings > Controller has size choices, an Edit button to drag them wherever you like, a Reset, and a test window that shows every button you press.',
      'The floating mini-player panel works with a controller as well: tap the controller button on the panel (or choose Whenever the panel is up in Settings > Controller) and the D-pad sets weight and reps, A logs, B undoes and X skips the rest. Hold View (Select) for a moment to hand the controller back to the app underneath.',
      'Advice tips moved. They no longer have a section in Extras & More: the on / off switch, Show me one and Read all the tips are now in Settings > Sound & alerts, right under the rest-over message setting, and the tips themselves still only appear on the rest-over alert.']],
    ['0.11.3', ['Linking two phones is now a few taps and no codes. On both phones open Settings > Duo mode > Link another phone > Link a phone (same Wi-Fi, or one phone\'s hotspot). Each phone lists the other by name: tap the name, then tap Link on the other phone. There is nothing to copy, paste or send back. Phones only show up to each other while this window is open, and nothing links until someone taps Link.',
      'If your Wi-Fi keeps phones from seeing each other (some guest and public networks do), tap Use codes instead and link the old way. The window remembers your choice until you tap Find a phone nearby.']],
    ['0.11.1', ['The routine bar (the strip under the header with the routine name and the End button) now shows only on the Log tab, so Analytics, Food and the other tabs have more room.',
      'In the roomier skins the routine bar and the header no longer grow tall and stretched: the header, its buttons and the routine bar are the same size in every skin.']],
    ['0.11.0', ['Link another phone (Settings > Duo mode > Link another phone): two phones, two lifters. Each phone logs its own workout and you see each other\'s sets and rest timers live. One phone starts and makes a short code, you send it to the other one (share, copy, or show it as a QR code), the other phone joins and sends a reply code back, and you paste that in. There is no server and no account: you pass the codes yourselves and the link runs straight from phone to phone, so both phones need the same Wi-Fi (or one phone\'s hotspot).',
      'On the Log a [Me | name] switch shows your partner\'s workout in their own colours: every exercise and set, where they are now and their rest countdown. It is view only unless they turn on "Let my partner edit my sets"; then you can type their weights and reps and tick their sets, and each change goes through their phone as if they had tapped it. Nothing your partner does is ever saved into your own workouts, history or settings.',
      'Each lifter\'s look and sound (Settings > Duo mode): in Duo mode on one phone the second lifter can have a colour theme and a sound pack of their own. While they are up the Log wears their colours and font, and their colour is theirs everywhere (cards, rest timers, records); the first lifter keeps the look you picked in Look & feel. The tempo numbers stay shared because the metronome paces whoever is lifting.',
      '"Jump to my partner while I rest" shows their workout while your rest timer runs and brings you back when it is over, your own cards tone down while you rest, and "Keep the screen on while linked" stops a sleeping phone from dropping the link. When you finish, your saved workout notes who you trained with. Duo mode on one phone stays off while two phones are linked, and a link that drops needs new codes.']],
    ['0.10.0', ['Navy PRT (Settings > Extras & More > Navy PRT): a practice scorer for the Navy fitness test. Pick your sex and age, enter your curl-ups, push-ups and a 1.5-mile run or swim, and see the points, the performance level and what you would need for the next one. Save results to track them over time, aim for a level to see the numbers you need, or run a guided timed test with spoken calls, a two-minute clock for the curl-ups and push-ups, a stopwatch for the run and a rest timer between events. Share a result as a short code and paste a friend\'s code to compare. It is a practice tool, not an official score.',
      'Advice tips: about a hundred short tips in SIC\'s own words (progress, rest, form, recovery, mobility, running, food and how to read fitness news) can appear under "Ready?" after a rest, each marked "Inspired by" the title it came from. In "Mix of all" about one message in three is a tip; pick tips only, or switch them off, in Settings > Extras & More and Settings > Sound & alerts. You can read them all there too.',
      'Settings > Extras & More is a new page that holds the switches for Navy PRT and advice tips.']],
    ['0.9.1', ['Meal plan (Food tab > Plan): plan a day or a whole week, meal by meal, and see it against your daily targets as you go. Suggest a day fills it with recipes that fit your calories and protein, Shuffle swaps them for others, and the week view can suggest six days at once, copy the week forward or log a planned day to your diary. Diet choices (vegetarian, vegan, dairy-free, gluten-free, nut-free) are in Settings > Food & body. The tags come from the foods in each recipe, so check labels if you have an allergy.',
      'Recipes: more than 40 built-in recipes written for SIC, with search, meal and diet filters and a 20-minutes-or-less switch (Recipes view > Browse). Open one to see the calories and macros per serving, scale it to the servings you want, and add it to your plan, log it, put it on your shopping list, print it, or save it to My recipes to change it. Your own recipes can now have steps with timers, prep and cook times and a note on what is in the cupboard.',
      'Shopping list: built from your planned days and any recipes you add, added up by food and sorted by aisle, with amounts the way you buy them (4 chicken breasts, 13 eggs, 2 cups of oats). Tick things off as you shop, add your own items, copy or share the list. The things most kitchens already have are listed separately so you can check your cupboard.',
      'Cook mode: Start cooking on any recipe with steps (or the cook button on a planned recipe). Say how many servings you are making and the amounts follow; tick off the ingredients as you gather them and add anything you are missing to your shopping list; then one big step at a time, with countdown timers on the steps that need one (several can run at once and keep going while you are on another step), the ingredients one tap away, and an option to read each step aloud. Timers sound and buzz while SIC is open (it keeps the screen on while it is open), so leave it open while you cook.',
      'Printing: meal plans (one day, or the whole week as a grid), shopping lists and recipe cards, all black on white. The preview shows the page as it will print on Letter or A4. Print opens your phone\'s print screen, where you can pick a printer or choose Save as PDF. Save as file gives a plain web page you can open in any browser. Share as text sends it as a message.',
      'Workout log sheets: Routines > Print log sheets makes a landscape page for any days of a routine with a box for the weight and one for the reps for every set (warm-up, drop, failure and super sets marked, miles and minutes boxes for cardio, and last time\'s numbers in small type), or a blank page for your own exercises. In duo mode each of you gets a page. A workout you logged can be printed from History > Print this workout.',
      'Your meal plan is part of the health file you can export and import in Settings > Connections. The file format is the same, so older files still import.']],
    ['0.9.0', ['New Food tab, next to Analytics: a food diary. Pick a day, see the calories you have left and your protein, carbs and fat, and log your meals (Breakfast, Lunch, Dinner and Snacks; rename them or keep up to eight). Add food by searching the 295 common foods built in, from Recent and Favourites, from your own foods, or just type the calories. Every food can be measured in grams, ounces or its own units (a slice, a cup, one medium). Tap a logged food to change the amount, copy a meal or a whole day from another day, and keep an eye on water. Settings > Food & body can hide the tab.',
      'Daily targets: tell SIC your weight, height, age and how much you exercise (body fat is optional) and it works out your calories and macros for staying as you are, cutting or bulking, and shows the maths. Or type your own numbers. If your routine was built with a cutting or bulking phase, the targets start from it.',
      'Body log (the Body view in the Food tab): weight, body fat, muscle, waist, sleep, steps and resting pulse, with a smoothed trend. The check-in tells you whether your weight is moving at the pace your goal needs.',
      'Recipes: build one from the foods you log, say how many servings it makes, and log a serving in one tap. Any meal in your diary can be saved as a recipe from the ... button on the meal.',
      'Settings > Connections: bring in a calorie diary from MyFitnessPal (or any app that can export a CSV), a weight log from a scale app or a sheet, or a SIC health file. SIC tells you what it found before it changes anything, lets you keep, replace or add to days you already have, and the whole import can be undone. You can export everything as one file (food diary, recipes, your foods, body log, targets and workouts, in a documented format other tools can read) or the diary and body log as spreadsheets.',
      'What is not here yet, and the Connections page says so: MyFitnessPal does not let other apps read your diary and Health Connect is not in this build, so there is no live sync with either, only files. There is no barcode scanner and no brand-name food database, because SIC has no server. Anything with a label takes a few seconds under Mine > Create food.',
      'A "Let\'s get you connected" card shows when SIC opens, with Not now and Don\'t ask again. It stops by itself after three Not nows, and Settings > Connections has the switch to turn it on or off.',
      'Ready-made routines: Jump right in now makes the routine exactly as it is written, on its usual days, and nothing else: no swaps, no cardio, no light leg work, nothing from your earlier answers, and no builder screen. Everything you can change is under Make changes. (Before, it could still open the builder and change things.)',
      'Pop-up messages such as "Deleted ... Undo" now follow your skin and theme: the colours, corners, border and shadow.',
      'The Routine Builder\'s cutting and bulking hints now point to the Food tab.']],
    ['0.8.1', ['Every exercise card now has a tiny looping animation of the movement at its top right, with the working muscle lit. Tap it to open the full animation. It only moves while it is on screen, and not at all if your phone is set to reduce motion.',
      'Under the sets of each exercise there is a small progress graph: one point per finished workout, so you can see the trend. Switch it between estimated one-rep max, weight and volume on the graph itself. A move with no weight (pull-ups, push-ups) shows reps. Today\'s sets so far are the hollow last point. It appears once you have logged the exercise twice. Settings > Workout > On each exercise card turns the animation and the graph on or off.',
      'Ready-made routines: Use this routine now asks first. Jump right in starts it as written, on its usual days. Make changes walks you through your days, equipment, injuries and cardio, as before.',
      'The phone\'s Back button in the Routine Builder now goes back one step instead of closing the whole builder.',
      'Analytics is calmer: Groups / Detail, helper muscles and warm-up sets fold into one Options row, the muscle list shows the biggest few with Show all for the rest, and the captions are shorter.',
      'The exercise guide\'s three depths are named for what they contain: Walkthrough (the full steps), Quick cues (the short version) and Technique (the fine points). They no longer sound like a grade, and your level still decides which one opens first. The guides also no longer state rep, set or hold counts: your workout decides those.',
      'Report a bug: the button now says Copy report and copies a real report (what you wrote, the version, your device and any recent errors) to paste into a message. Before, it said "Bug sent" and sent nothing, because SIC has no server.']],
    ['0.8.0', ['Exercise guide: a small (i) button now sits next to every exercise name - in your workout, History and the workout editor, Records, the Analytics detail list, the Routine Builder and its review. Tap it for a window with three tabs.',
      'How to: step-by-step instructions at your experience level. Beginner is plain everyday words with nothing taken for granted, Intermediate is the short version with cues, Advanced covers the fine points. Switch level at the top of the window, or change your level in Settings > Profile.',
      'Avoid: the common mistakes with how to fix each one, the warning signs that mean stop, and a note when an exercise loads an area you have marked as sore or injured.',
      'Animation: a slow, smooth figure shows the movement with the working muscles lit. Play and pause, drag to scrub, half, normal or double speed, and four camera angles. It is a simplified figure drawn by SIC to show the idea, not a medical model.',
      'Exercise library: more than 560 exercises with their muscles, equipment and kind - Routines tab > Exercise library, or Settings > Routines. Search by name, filter by muscle group and equipment, and tap any exercise for its guide.',
      'The Workout tab\'s add-exercise search now lists names that start with what you type first, and shows the best 60.',
      'The routines the Routine Builder writes are exactly as before; the new exercises are there to look up, for ready-made routines and for your own routines.']],
    ['0.7.3', ['Routine Builder, Cardio step: if running is one of your goals (the main one or the extra one), cardio can no longer be switched off. "None" is dimmed, a "None" left over from an earlier routine is replaced by what your goals suggest, and the plan always keeps some cardio']],
    ['0.7.2', ['Routine Builder, step 1: your goals are now a grid of tiles instead of a long list. The tiles themselves show which goal is your main one (MAIN) and which is the extra (ALSO), and tapping ALSO swaps them, so the hint line and the separate main-goal picker are gone. One short card says what you get, with a suggested start (days a week, longest workout, cardio) and the eating phase underneath',
      'Goals that do not go with your main goal are dimmed. Tap one and it becomes your main goal, keeping any picked goal that goes with it. A third goal takes the place of the extra one']],
    ['0.7.1', ['Routine Builder Wizard: pick one goal, or two that go well together. Goals that do not mix with your pick are greyed out with the reason, and you get one short explanation of your choice instead of a stack of them. The eating phase (maintaining, bulking or cutting) only offers the phases that make sense',
      'Ultimate Calisthenics now means your own body: no machines or free weights, only a pull-up bar, dip bars and, if you like, a weighted vest or ankle and wrist weights. Worn weights add a few extra rungs to the push-up, pull-up, dip and squat ladders',
      'Ready-made routines have a screen of their own (Routines tab > Ready-made routines). Pick a routine and a phase, and the wizard only asks for your days, equipment, injuries and cardio',
      'Light leg work: when your week has a hard leg day, a couple of your other days get one or two easy leg lifts (two light sets of curls, extensions, calf raises or glute work) so leg day never hits legs that sat idle all week. Switch it off on the Review step if you would rather not',
      'Cardio exercises no longer ask for a set type (warm-up, drop, super and so on) in your workout log or the history editor, and the manual routine builder handles cardio as minutes',
      'Bulking with a lot of cardio? A short reminder that heavy cardio can work against a bulk',
      'Drop-down lists, colour, date and time pickers, pop-ups and the keyboard now use SIC\'s own look and your theme colours (Settings > Keyboard & number pad > Pop-ups & keyboard turns that off; the file chooser used for importing is still Android\'s own)',
      'The rep and rest pop-ups use your theme colours too',
      'Rep metronome: choose how many sounds you hear per second in every phase (lower, hold, lift, hold at the top). A 3 second lift at 5 sounds a second plays 15 sounds',
      'New Settings > About & help > References']],
    ['0.7.0', ['The Routine Builder Wizard now starts with your goals: tick everything you want (build muscle, get stronger, lose fat, lose weight, endurance, general health, run better, calisthenics, maintain) and tap the star on your main one. The main goal sets the reps, rests and weekly sets; the others add extras. You can also say whether you are maintaining, bulking or cutting',
      'New Cardio step: none, light, moderate or high, and the kinds you like (walking, running, cycling, rowing, intervals). Each session goes where it costs your lifting least (a rest day, or after lifting) and lands in your routine as cardio you log in minutes and miles',
      'Ready-made routines (Routines tab): 3, 4 and 5 day push / pull / legs (the 5-day with all six phases) and dumbbell versions, 3, 4 and 5 day body-part splits, and a novice strength plan. The swap arrows work on them too',
      'Become the Ultimate Calisthenics Athlete: push, pull, legs and core ladders for the gear you have. Tap easier or harder on any ladder to move a rung',
      'Deload weeks: every routine card has a Deload button that makes a lighter copy (standard, light or a full rest week). The Log tab tells you when one is due, from your logged workouts, and there is a five-question recovery check-up in Settings > Workout']],
    ['0.6.2', ['New Settings > Profile page: tell SIC how experienced you are (beginner, intermediate or advanced). The app asks once the first time it opens, and the Routine Builder Wizard starts from your answer', 'New Settings > Look & feel > Scrolling style: show your exercises as cards you flick left and right, each one snapping into place (the vertical list stays the default). There is a Cards button on the Settings home screen to flip between the two']],
    ['0.6.1', ['Routine Builder Wizard review: little arrows beside every exercise swap it for something similar (same muscle, only your equipment, nothing your injuries rule out) and a shuffle button picks a similar one at random; the weekly totals and workout times update as you go, and a "put back" link undoes a swap',
      'Routines can be deleted: tap the trash icon on a routine card (it asks first, and you get a few seconds to undo; your last routine is kept so the app always has one)',
      'Analytics: the muscle donut now shows up to 25 specific muscles (upper, mid and lower chest, lats, mid-back, traps, lower back, front, side and rear delts, hamstrings and glutes apart from the quads, two calf muscles, abs, lower abs, obliques, deep core) or the muscle groups',
      'Pick what to measure (sets, volume or reps) and the time range (7 days, 30 days, 90 days or all); warm-up sets are left out unless you switch them on',
      'Helper muscles: switch it on and a bench press also credits the triceps and front delts (half a set each), the same way the routine wizard counts them',
      'New Weekly sets per muscle bars show your average against the 10 to 20 sets most lifters aim for',
      'Tap a slice, a row or a bar for the share, weekly average, last trained, the last 8 weeks and the exercises behind the number',
      'Every exercise you have logged, including the built-in ones and imported names, is matched to the muscles it works']],
    ['0.6.0', ['Routine Builder Wizard (Routines tab > Build for me, or Settings > Routines): answer a few questions and get a full week of training',
      'It asks how many days, which weekdays (with a tip to spread them evenly), what equipment you have (machines, cables, free weights, bands, body weight, worn weights) and any injuries or problem areas to protect',
      'Plans aim for 10 to 20 hard sets per muscle each week, every muscle twice a week when your days allow it, the heaviest compound lift first, never more than 90 minutes',
      'Injuries and problem areas shape the plan: lifts that load a protected area are left out or swapped for gentler ones, and you can name muscles to rest and exercises to skip',
      'Every exercise lists the muscles it works and the muscles that help; supersets and drop sets stay off unless you switch them on',
      'The manual New Routine builder now needs target reps for every exercise and a type for every set; older routines are tidied up the same way']],
    ['0.5.2', ['The phone keyboard no longer appears when the big number pad is on: the weight and rep boxes are locked while the pad is on and tapping one only opens the pad',
      'The pad also works for the other number boxes (tempo seconds, calculator, number settings, history editor), as a simple pad with one big OK button',
      'A real keyboard still works with the pad: digits, decimal point, Backspace, Enter and Escape',
      'The pad stays at the bottom of the screen unless the phone is actually turned sideways']],
    ['0.5.1', ['A big number pad slides up whenever you tap a weight or rep box: LBS first, then REPS lights up, then the green check lights up (Settings > Keyboard & number pad > Number pad to turn it off or make it taller)',
      'Pause is now called Hold (the label, the on-screen phase and the spoken cue)',
      'Voice pitch now really changes the spoken cues',
      'Duo: after both lifters finish the last super set pair it keeps alternating to the other lifter']],
    ['0.5.0', ['A console: Settings > About & help > Console, the ` key on a keyboard, or five quick taps on the round S. Type /help for the commands (/skin, /variant, /fx, /soundson, /soundsoff, /duo, /mini, /full, /endworkout, /restart, /clearmessages, /newuser, /deleteuser, /bugreport, /msg.user, /exit)']],
    ['0.4.1', ['Rest-over screen: "Ready, <name>?" with one message; quotes always show who said them',
      'Spoken cues now work (they use your phone\'s own text-to-speech voice)',
      'The rep metronome no longer shows a running rep count; its timings and Start / Stop are in Settings too (Rep metronome)',
      'Rest timers: − / + next to every lifter\'s rest, and the rest options are in Settings (Rest timers)',
      'A rest length for every set type: warm-up, normal, to failure, drop, super',
      'New set type Super: logging a superset set jumps to the partner exercise with no rest, the second set starts the rest',
      'Duo: the hand-over to your partner happens after every logged set',
      'The floating rest timers start in the bottom corners']],
    ['0.4.0', ['One Settings screen: tiles, a quick-toggle strip and search (your theme, weather and duo settings live in it now)',
      'Floating panel over other apps: exercise, set, weight ±, reps ±, LOG and the rest timer with ±15 s',
      'Sound packs, volume and pitch; the rep metronome counts you in',
      'Duo: finishing an exercise hands over to the other lifter; the metronome only pauses when both are resting; finishing stops everything',
      'Rest-over messages']],
    ['0.3.0', ['Eight skins that change the look of the whole app', 'New default 5-day routine']]
  ];
  SIC.whatsNewList = function () { return NEW.map(function (v) { return [v[0], v[1].slice()]; }); };   // 0.15.4: Smart Sics reads the release notes
  SIC.settings.group({ id: 'about', page: 'about', title: 'SIC', icon: 'fa-circle-info', rows: [
    { type: 'info', label: 'Strength In Character', help: 'Version ' + SIC.version + ' · your data stays on this phone.' },
    { type: 'info', label: 'Copyright', help: SIC.copyright + ' SIC and Sics are original to this app.<br>Follow <b>SicksStars</b> on TikTok: <a href="' + SIC.tiktok + '"' + (SIC.native.available() ? '' : ' target="_blank" rel="noopener"') + ' class="themed-accent-text" style="text-decoration:underline">@sicksstars</a>' },
    { id: 'manual', type: 'button', label: 'User manual', help: 'Every screen and setting, with pictures. It is stored in the app, so it works with no connection.', btn: 'Read' },
    { id: 'tourreplay', type: 'button', label: 'Replay the welcome tour', help: 'Sics shows you around the app again.', btn: 'Replay' },
    { id: 'whatsnew', type: 'button', label: 'What’s new', help: 'Changes in the latest versions.', btn: 'Read' },
    { id: 'refs', type: 'button', label: 'References', help: 'The books and guides behind the numbers.', btn: 'Read' },
    { id: 'bugrep', type: 'button', label: 'Report a bug', help: 'Describe what went wrong.', btn: 'Report' }
  ] });
  // the books and guides SIC's numbers were checked against (titles and authors only: every explanation, tip and routine description in the app is SIC's own wording)
  var REFS = [
    ['Training', [
      ['Bigger Leaner Stronger (4th ed.)', 'Michael Matthews'], ['Bigger Leaner Stronger 5-Day Routine', 'Michael Matthews'], ['Thinner Leaner Stronger', 'Michael Matthews'],
      ['The Muscle & Strength Pyramid: Training (2nd ed.)', 'Eric Helms, Andy Morgan and Andrea Valdez'], ['Starting Strength: Basic Barbell Training (3rd ed.)', 'Mark Rippetoe with Stef Bradford'],
      ['The Absolute Beginner\'s Game Plan for the Gym', 'author not named in our copy'], ['Fitness Science Explained', 'Michael Matthews and James Krieger'],
      ['Muscle Myths: 50 Health & Fitness Mistakes You Don\'t Know You\'re Making', 'Michael Matthews'], ['12 Health & Fitness Mistakes You Don\'t Know You\'re Making', 'Michael Matthews'],
      ['Fitness For Dummies (4th ed.)', 'Suzanne Schlosberg and Liz Neporent']]],
    ['Technique and anatomy', [
      ['Exercise Technique Manual for Resistance Training (3rd ed.)', 'National Strength and Conditioning Association'], ['Bodybuilding Anatomy (2nd ed.)', 'Nick Evans, MD'], ['Bodyweight Strength Training Anatomy (2nd ed.)', 'Bret Contreras'],
      ['Kettlebell Strength Training Anatomy', 'Michael Hartle'], ['Running Anatomy (2nd ed.)', 'Joe Puleo and Patrick Milroy'], ['Calisthenics: The True Bodyweight Training Guide Your Body Deserves', 'John Cooper'],
      ['Becoming a Supple Leopard', 'Kelly Starrett and Glen Cordoza']]],
    ['Nutrition', [
      ['Eat, Drink, and Weigh Less', 'Mollie Katzen and Walter Willett, MD'], ['Eat, Drink, and Be Healthy', 'Walter C. Willett, MD, with Patrick J. Skerrett'], ['The Shredded Chef', 'Michael Matthews'],
      ['Free Meal Planning Tool (Google Sheets version)', 'Legion Athletics']]],
    ['Fitness tests', [['Guide 5: Physical Readiness Test (PRT), January 2016', 'U.S. Navy']]]
  ];
  SIC.settings.action('refs', function () {
    var n = 0, html;
    REFS.forEach(function (g) { n += g[1].length; });
    html = '<p class="text-[11px] muted leading-snug mb-3">The exercises, set and rep schemes, and the numbers behind SIC were checked against these ' + n + ' books and guides. Every explanation, tip and routine description in the app is written in SIC\'s own words. SIC is not affiliated with, endorsed by or sponsored by any of the authors or publishers, and every title belongs to its owners. If something here helps you, the books are well worth buying.</p>' +
      REFS.map(function (g) {
        return '<div class="mb-3"><div class="text-[11px] font-black uppercase tracking-wider themed-accent-text mb-1">' + h(g[0]) + '</div><ul class="space-y-1.5">' +
          g[1].map(function (r) { return '<li class="text-[11px] leading-snug"><span class="font-bold">' + h(r[0]) + '</span><span class="block muted">' + h(r[1]) + '</span></li>'; }).join('') + '</ul></div>';
      }).join('');
    SIC.modal('sicRefs', 'References', html, { icon: 'fa-book', z: 140 });
    SIC.openModal('sicRefs');
  });
  SIC.references = function () { return REFS.map(function (g) { return { group: g[0], items: g[1].map(function (r) { return { title: r[0], by: r[1] }; }) }; }); };
  SIC.settings.action('whatsnew', function () {
    var m = SIC.modal('sicNew', 'What’s new', '', { icon: 'fa-star', z: 140 });
    SIC.body('sicNew').innerHTML = NEW.map(function (v) { return '<div class="mb-3 relative"><div class="text-xs font-black themed-accent-text mb-1">v' + v[0] + '</div><button type="button" data-newcards="' + v[0] + '" class="sic-nc-play" aria-label="Play v' + v[0] + ' as cards"><i class="fa-solid fa-play"></i> Cards</button><ul class="text-[11px] space-y-1 pl-4 list-disc">' + v[1].map(function (t) { return '<li>' + h(t) + '</li>'; }).join('') + '</ul></div>'; }).join('');
    SIC.openModal('sicNew');
    var top = function () { var n = SIC.body('sicNew'); while (n && n !== document.body) { if (n.scrollHeight > n.clientHeight + 1) n.scrollTop = 0; n = n.parentElement; } };   // 0.15.5: always opens at the newest version, at the very top
    top(); requestAnimationFrame(top); setTimeout(top, 350);
  });
  SIC.settings.action('bugrep', function () { if (!$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); if (typeof openBugReportModal === 'function') openBugReportModal(); });

  // ------------------------------------------------------------------ entry point (called by core every time the settings screen opens)
  SIC.renderSettings = function () { build(); home(); };
  SIC.settingsHub = { open: function (id) { if (!built) build(); var m = $('settingsModal'); if (m.classList.contains('hidden')) toggleSettingsModal(); openPage(id); }, pages: function () { return PAGES.filter(shown).map(function (p) { return p.id; }); }, current: function () { return cur; },
    find: find, reveal: reveal, map: map, pageOf: function (gid) { var g = SIC.settings.list().filter(function (x) { return x.id === gid; })[0]; return g ? pageOf(g) : null; }, groups: function (pid) { return groupsOf(pid).map(function (g) { return { id: g.id, title: g.title, rows: g.rows.map(rowId) }; }); }, reorg: reorg };
})();
