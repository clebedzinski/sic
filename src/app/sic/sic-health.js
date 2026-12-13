/* ============================================================================================
   SIC health data (v0.9.0)  -  pure functions, no DOM (window.SICHEALTH)
   ONE local, documented file format for everything SIC knows about your body and your food - "sic.health/1" - so you can keep it, move it,
   or hand it to another tool later. Plus the importers: the CSV exports of calorie-counting apps (a date, a meal, calories, protein, carbs, fat)
   and body-measurement CSVs (a date and any of weight, body fat, muscle, waist, sleep, steps, resting pulse).
   Nothing here talks to the network. Everything an importer cannot read is reported in `warnings`, never guessed in silence.
   ============================================================================================ */
(function (root) {
  'use strict';
  var SCHEMA = 'sic.health/1';
  var ABOUT = 'SIC health data. Dates are local calendar days (YYYY-MM-DD). Weights are kilograms, lengths centimetres, energy kilocalories, protein/carbs/fat grams, water millilitres, sleep hours. Training weights are pounds, as logged. Food entries keep the numbers you logged (they do not change if a food is edited later).';
  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isDay(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d)), t;
    if (!m) return false;
    t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return t.getUTCFullYear() === +m[1] && t.getUTCMonth() === +m[2] - 1 && t.getUTCDate() === +m[3];
  }
  function mkDay(y, mo, d) { var s = y + '-' + pad(mo) + '-' + pad(d); return isDay(s) ? s : ''; }
  function num(v) { var x = parseFloat(v); return isFinite(x) ? x : null; }
  function pos(v) { var x = num(v); return x != null && x > 0 ? x : 0; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ================================================================== CSV
  function detectDelim(line) {
    var best = ',', bestN = 0, cands = [',', ';', '\t'], i, j, n, q;
    for (i = 0; i < cands.length; i++) {
      n = 0; q = false;
      for (j = 0; j < line.length; j++) { if (line[j] === '"') q = !q; else if (!q && line[j] === cands[i]) n++; }
      if (n > bestN) { bestN = n; best = cands[i]; }
    }
    return best;
  }
  // text -> { rows: [[cell]], delim }; handles a BOM, CRLF / LF / CR, quoted cells with commas, doubled quotes and line breaks inside them
  function csvParse(text) {
    text = String(text == null ? '' : text).replace(/^﻿/, '');
    var delim = detectDelim(text.split(/\r\n|\n|\r/)[0] || ''), rows = [], row = [], field = '', q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
      else if (c === '"') q = true;
      else if (c === delim) { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.length > 1 || row[0].trim() !== '') rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); if (row.length > 1 || row[0].trim() !== '') rows.push(row); }
    return { rows: rows, delim: delim };
  }
  function cellNum(s, delim) {                                                       // "1,234.5" or (with ; files) "1.234,5" / "1,5"
    var t = String(s == null ? '' : s).trim();
    if (!t) return null;
    t = t.replace(/[^\d.,\-]/g, '');
    if (delim === ';') t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '');
    return num(t);
  }

  // ------------------------------------------------------------------ headers -> roles
  function unitOf(h) { var m = /\(([^)]*)\)/.exec(h) || /\[([^\]]*)\]/.exec(h); return m ? m[1].trim().toLowerCase() : ''; }
  function nameOf(h) { return String(h).toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  var ROLES = [
    ['date', /^(date|day|logged|logged at|timestamp|date time|datetime|recorded|time)$/],
    ['meal', /^(meal|meal name|meal type|mealtype)$/],
    ['food', /^(food|food name|item|description|food description)$/],
    ['kcal', /^(calories|calorie|energy|kcal|cal|calories kcal|energy kcal)$/],
    ['fat', /^(fat|total fat|fats)$/],
    ['carbs', /^(carbohydrates|carbohydrate|carbs|carb|total carbohydrates|total carbs)$/],
    ['protein', /^(protein|proteins)$/],
    ['water', /^(water|water intake|hydration)$/],
    ['kg', /^(weight|body weight|weight kg|bodyweight|mass)$/],
    ['bf', /^(body fat|bodyfat|body fat %|body fat percentage|fat %|fat percentage|body fat pct)$/],
    ['mu', /^(muscle|muscle mass|skeletal muscle|skeletal muscle mass|lean mass)$/],
    ['wa', /^(waist|waist circumference|waist size)$/],
    ['sl', /^(sleep|sleep hours|hours slept|sleep duration|sleep time|time asleep)$/],
    ['st', /^(steps|step count|daily steps)$/],
    ['hr', /^(resting heart rate|resting hr|resting pulse|heart rate resting|rhr|resting heartrate)$/],
    ['n', /^(note|notes|comment|comments)$/],
    ['mname', /^(measurement|measurement type|metric|type|name)$/],
    ['mval', /^(value|amount|reading)$/]
  ];
  function roleOf(h) {
    var nm = nameOf(h), i;
    for (i = 0; i < ROLES.length; i++) if (ROLES[i][1].test(nm)) return ROLES[i][0];
    return '';
  }
  function measureRole(label) {                                                      // a "Measurement" cell in a long file ("Weight", "Body Fat %", "Waist")
    var nm = nameOf(label), i, r;
    for (i = 0; i < ROLES.length; i++) { r = ROLES[i][0]; if ((r === 'kg' || r === 'bf' || r === 'mu' || r === 'wa' || r === 'sl' || r === 'st' || r === 'hr') && ROLES[i][1].test(nm)) return r; }
    return '';
  }

  // ------------------------------------------------------------------ dates
  // Decide how a file writes its dates: 'iso' (2026-11-21), 'mdy' (11/21/2026), 'dmy' (21/11/2026) or 'text' (Nov 21, 2026). Ambiguous slashes default to month/day and say so.
  function sniffDates(list) {
    var a = 0, b = 0, amb = 0, iso = 0, text = 0, i, m;
    list.forEach(function (s) {
      s = String(s || '').trim();
      if (/^\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}/.test(s)) { iso++; return; }
      m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(s);
      if (m) { if (+m[1] > 12) a++; else if (+m[2] > 12) b++; else if (m[1] !== m[2]) amb++; return; }
      if (/[a-z]{3}/i.test(s)) text++;
    });
    if (a) return { fmt: 'dmy', ambiguous: false };
    if (b) return { fmt: 'mdy', ambiguous: false };
    if (amb) return { fmt: 'mdy', ambiguous: true };
    if (iso) return { fmt: 'iso', ambiguous: false };
    if (text) return { fmt: 'text', ambiguous: false };
    return { fmt: 'mdy', ambiguous: false };
  }
  function parseDay(s, fmt) {
    s = String(s == null ? '' : s).trim();
    var m, y, mo, d, i, mi;
    if (!s) return '';
    m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s);
    if (m) return mkDay(+m[1], +m[2], +m[3]);
    m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(s);
    if (m) {
      y = +m[3]; if (y < 100) y += 2000;
      return fmt === 'dmy' ? mkDay(y, +m[2], +m[1]) : mkDay(y, +m[1], +m[2]);
    }
    m = /^([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i.exec(s);        // Nov 21, 2026 / November 21 2026
    if (m) { mi = MONTHS.indexOf(m[1].toLowerCase()); return mi >= 0 ? mkDay(+m[3], mi + 1, +m[2]) : ''; }
    m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})/i.exec(s);        // 21 Nov 2026
    if (m) { mi = MONTHS.indexOf(m[2].toLowerCase()); return mi >= 0 ? mkDay(+m[3], mi + 1, +m[1]) : ''; }
    return '';
  }

  // ------------------------------------------------------------------ meals
  // a meal name -> the index of one of the user's meals (exact name, then a close name, then Snacks / the last meal)
  function mealSlot(name, meals) {
    var n = String(name || '').trim().toLowerCase(), i, list = (meals && meals.length ? meals : ['Breakfast', 'Lunch', 'Dinner', 'Snacks']).map(function (x) { return String(x).toLowerCase(); });
    if (!n) return list.length - 1;
    for (i = 0; i < list.length; i++) if (list[i] === n) return i;
    for (i = 0; i < list.length; i++) if (list[i].indexOf(n) >= 0 || n.indexOf(list[i]) >= 0) return i;
    if (/snack|dessert|other|extra|misc/.test(n)) return list.length - 1;
    if (/break|morning|brunch/.test(n)) return 0;
    if (/lunch|noon|midday/.test(n)) return Math.min(1, list.length - 1);
    if (/dinner|supper|evening/.test(n)) return Math.min(2, list.length - 1);
    return list.length - 1;
  }

  // ================================================================== reading a table (nutrition and/or measurements)
  // o: { weightUnit: 'lb' | 'kg' (for a weight column with no unit in its header), lengthUnit: 'in' | 'cm', meals: [names] }
  function readTable(text, o) {
    o = o || {};
    var t = csvParse(text), rows = t.rows, hdr, roles = {}, units = {}, i, j, w = [], res, dateCol, fmt, nutri = { days: {}, rows: 0, skipped: 0 }, body = {}, kcalKj = false, longFmt = false, unitNote = {};
    res = { ok: false, kind: 'unknown', nutrition: nutri, body: [], warnings: w, rows: Math.max(0, rows.length - 1), dateFormat: '' };
    if (rows.length < 2) { w.push('The file has no data rows.'); return res; }
    hdr = rows[0].map(function (c) { return String(c).trim(); });
    for (j = 0; j < hdr.length; j++) { var r = roleOf(hdr[j]); if (r && roles[r] == null) { roles[r] = j; units[r] = unitOf(hdr[j]); } }
    if (roles.date == null) { w.push('No date column was found (a column called Date).'); return res; }
    dateCol = roles.date;
    if (roles.food == null && roles.mname != null && roles.mval == null) roles.food = roles.mname;           // a nutrition file whose food column is simply called "Name"
    var sn = sniffDates(rows.slice(1).map(function (rw) { return rw[dateCol]; }));
    fmt = sn.fmt; res.dateFormat = fmt;
    if (sn.ambiguous) w.push('Dates like 3/4/2026 were read as month/day. If your file is day/month, change the date format on your export first.');
    longFmt = roles.mname != null && roles.mval != null && roles.kg == null && roles.kcal == null;

    var hasNutri = roles.kcal != null, hasBody = ['kg', 'bf', 'mu', 'wa', 'sl', 'st', 'hr'].some(function (k) { return roles[k] != null; }) || longFmt;
    if (!hasNutri && !hasBody) { w.push('No calories or body-measurement columns were found.'); return res; }
    if (hasNutri && /kj|kilojoule/i.test(units.kcal + ' ' + hdr[roles.kcal])) kcalKj = true;

    var wUnit = function (k) { var u = units[k] || ''; return /^(kg|kgs|kilogram|kilograms)$/.test(u) ? 'kg' : /^(lb|lbs|pound|pounds)$/.test(u) ? 'lb' : /^(st|stone)$/.test(u) ? 'st' : ''; };
    var lUnit = function (k) { var u = units[k] || ''; return /^(cm|centimeter|centimeters|centimetre|centimetres)$/.test(u) ? 'cm' : /^(in|inch|inches)$/.test(u) ? 'in' : ''; };
    var assumedW = false, assumedL = false;

    function weightKg(v, unit) {
      var u = unit || o.weightUnit || 'lb';
      if (!unit) assumedW = true;
      return u === 'kg' ? v : u === 'st' ? v * 6.35029318 : v * 0.45359237;
    }
    function lenCm(v, unit) { var u = unit || o.lengthUnit || (o.weightUnit === 'kg' ? 'cm' : 'in'); if (!unit) assumedL = true; return u === 'cm' ? v : v * 2.54; }

    rows.slice(1).forEach(function (rw) {
      var d = parseDay(rw[dateCol], fmt), ent, v, rec, m;
      if (!d) { if (rw.some(function (c) { return String(c).trim(); })) nutri.skipped++; return; }
      if (hasNutri) {
        var kc = cellNum(rw[roles.kcal], t.delim);
        if (kc != null && kc > 0) {
          if (kcalKj) kc = kc / 4.184;
          ent = { s: mealSlot(roles.meal != null ? rw[roles.meal] : '', o.meals), n: '', k: Math.round(kc), p: roles.protein != null ? r1(Math.max(0, cellNum(rw[roles.protein], t.delim) || 0)) : 0, c: roles.carbs != null ? r1(Math.max(0, cellNum(rw[roles.carbs], t.delim) || 0)) : 0, f: roles.fat != null ? r1(Math.max(0, cellNum(rw[roles.fat], t.delim) || 0)) : 0 };
          var food = roles.food != null ? String(rw[roles.food] || '').trim() : '', mealName = roles.meal != null ? String(rw[roles.meal] || '').trim() : '';
          ent.n = (food || (mealName ? mealName + ' (imported)' : 'Imported day')).slice(0, 80);
          (nutri.days[d] = nutri.days[d] || { e: [], w: 0 }).e.push(ent); nutri.rows++;
        } else if (roles.water == null && kc == null) { nutri.skipped++; }
        if (roles.water != null) {
          var wv = cellNum(rw[roles.water], t.delim);
          if (wv != null && wv > 0) { var wu = units.water || ''; (nutri.days[d] = nutri.days[d] || { e: [], w: 0 }).w += Math.round(/^(l|liter|litre|liters|litres)$/.test(wu) ? wv * 1000 : /fl ?oz|oz/.test(wu) ? wv * 29.5735 : /cup/.test(wu) ? wv * 236.588 : wv); }
        }
      }
      if (hasBody) {
        rec = body[d] || (body[d] = { d: d });
        if (longFmt) {
          var key = measureRole(rw[roles.mname]), val = cellNum(rw[roles.mval], t.delim), unitCell = roles.mname != null ? unitOf(String(rw[roles.mname])) : '';
          if (key && val != null) {
            if (key === 'kg') rec.kg = weightKg(val, /kg/.test(unitCell) ? 'kg' : /lb/.test(unitCell) ? 'lb' : '');
            else if (key === 'wa') rec.wa = lenCm(val, /cm/.test(unitCell) ? 'cm' : /in/.test(unitCell) ? 'in' : '');
            else if (key === 'mu') rec.mu = weightKg(val, /kg/.test(unitCell) ? 'kg' : /lb/.test(unitCell) ? 'lb' : '');
            else rec[key] = val;
          }
        } else {
          if (roles.kg != null && (v = cellNum(rw[roles.kg], t.delim)) != null) rec.kg = weightKg(v, wUnit('kg'));
          if (roles.bf != null && (v = cellNum(rw[roles.bf], t.delim)) != null) rec.bf = v > 0 && v < 1 ? v * 100 : v;
          if (roles.mu != null && (v = cellNum(rw[roles.mu], t.delim)) != null) rec.mu = weightKg(v, wUnit('mu'));
          if (roles.wa != null && (v = cellNum(rw[roles.wa], t.delim)) != null) rec.wa = lenCm(v, lUnit('wa'));
          if (roles.sl != null && (v = cellNum(rw[roles.sl], t.delim)) != null) rec.sl = /min/.test(units.sl || '') ? v / 60 : v;
          if (roles.st != null && (v = cellNum(rw[roles.st], t.delim)) != null) rec.st = v;
          if (roles.hr != null && (v = cellNum(rw[roles.hr], t.delim)) != null) rec.hr = v;
        }
        if (roles.n != null && rw[roles.n] && String(rw[roles.n]).trim()) rec.n = String(rw[roles.n]).trim().slice(0, 200);
      }
    });
    res.body = Object.keys(body).sort().map(function (d) { var r = body[d]; if (r.kg != null) r.kg = Math.round(r.kg * 100) / 100; if (r.mu != null) r.mu = Math.round(r.mu * 100) / 100; if (r.wa != null) r.wa = Math.round(r.wa * 10) / 10; if (r.bf != null) r.bf = r1(r.bf); return r; }).filter(function (r) { return Object.keys(r).length > 1; });
    if (assumedW && res.body.some(function (r) { return r.kg != null || r.mu != null; })) w.push('The weights in this file have no unit, so they were read as ' + ((o.weightUnit || 'lb') === 'kg' ? 'kilograms' : 'pounds') + '. If that is wrong, pick the other unit and import again.');
    if (assumedL && res.body.some(function (r) { return r.wa != null; })) w.push('The waist sizes in this file have no unit, so they were read as ' + ((o.lengthUnit || (o.weightUnit === 'kg' ? 'cm' : 'in')) === 'cm' ? 'centimetres' : 'inches') + '.');
    if (kcalKj) w.push('Energy was in kilojoules and has been converted to calories.');
    if (nutri.skipped) w.push(nutri.skipped + ' row' + (nutri.skipped === 1 ? ' was' : 's were') + ' skipped (no readable date or calories).');
    res.kind = nutri.rows && res.body.length ? 'both' : nutri.rows || Object.keys(nutri.days).length ? 'nutrition' : res.body.length ? 'measurements' : 'unknown';
    res.ok = res.kind !== 'unknown';
    if (!res.ok) w.push('No usable rows were found.');
    return res;
  }

  // ================================================================== the sic.health/1 file
  // parts: { app: {version}, profile, targets (internal {kcal,p,c,f,goal,mode}), meals: [...], body: [{d,kg,bf,mu,wa,sl,st,hr,n}], days: { date: {e:[entry], w, n} }, foods: [...], recipes: [...], training: [...], now: Date }
  function entryOut(e, meals) {
    var o = { meal: e.s | 0, meal_name: meals[e.s | 0] || '', name: e.n, calories: e.k, protein_g: e.p, carbs_g: e.c, fat_g: e.f };
    if (e.q != null) o.quantity = e.q;
    if (e.ul) o.unit = e.ul;
    if (e.g != null) o.grams = e.g;
    if (e.id) o.food_id = e.id;
    if (e.r) o.recipe_id = e.r;
    return o;
  }
  function entryIn(x) {
    if (!x || typeof x !== 'object') return null;
    var k = num(x.calories != null ? x.calories : x.k);
    if (k == null || k < 0) return null;
    var o = { s: Math.max(0, parseInt(x.meal != null ? x.meal : x.s, 10) || 0), n: String(x.name != null ? x.name : x.n || 'Imported').slice(0, 80), k: Math.round(k), p: r1(pos(x.protein_g != null ? x.protein_g : x.p)), c: r1(pos(x.carbs_g != null ? x.carbs_g : x.c)), f: r1(pos(x.fat_g != null ? x.fat_g : x.f)) };
    if (x.quantity != null || x.q != null) o.q = pos(x.quantity != null ? x.quantity : x.q);
    if (x.unit || x.ul) o.ul = String(x.unit || x.ul).slice(0, 40);
    if (x.grams != null || x.g != null) o.g = r1(pos(x.grams != null ? x.grams : x.g));
    if (x.food_id || x.id) o.id = String(x.food_id || x.id).slice(0, 80);
    if (x.recipe_id || x.r) o.r = String(x.recipe_id || x.r).slice(0, 60);
    return o;
  }
  function bodyOut(b) {
    var o = { date: b.d };
    if (b.kg != null) o.weight_kg = b.kg; if (b.bf != null) o.body_fat_pct = b.bf; if (b.mu != null) o.muscle_kg = b.mu; if (b.wa != null) o.waist_cm = b.wa;
    if (b.sl != null) o.sleep_h = b.sl; if (b.st != null) o.steps = b.st; if (b.hr != null) o.resting_hr = b.hr; if (b.n) o.note = b.n;
    return o;
  }
  function bodyIn(x) {
    if (!x || !isDay(x.date != null ? x.date : x.d)) return null;
    var o = { d: x.date != null ? x.date : x.d }, map = [['kg', 'weight_kg'], ['bf', 'body_fat_pct'], ['mu', 'muscle_kg'], ['wa', 'waist_cm'], ['sl', 'sleep_h'], ['st', 'steps'], ['hr', 'resting_hr'], ['n', 'note']], i, v;
    for (i = 0; i < map.length; i++) {
      v = x[map[i][1]] != null ? x[map[i][1]] : x[map[i][0]];
      if (v == null || v === '') continue;
      if (map[i][0] === 'n') o.n = String(v).slice(0, 200); else if (num(v) != null) o[map[i][0]] = num(v);
    }
    return Object.keys(o).length > 1 ? o : null;
  }
  function build(parts) {
    var p = parts || {}, meals = (p.meals && p.meals.length) ? p.meals : ['Breakfast', 'Lunch', 'Dinner', 'Snacks'], days = [], dd = p.days || {}, t = p.targets, out, plan;
    Object.keys(dd).filter(isDay).sort().forEach(function (d) {
      var x = dd[d] || {}, es = (x.e || []).map(function (e) { return entryOut(e, meals); }), tot = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
      es.forEach(function (e) { tot.calories += e.calories; tot.protein_g += e.protein_g; tot.carbs_g += e.carbs_g; tot.fat_g += e.fat_g; });
      tot.protein_g = r1(tot.protein_g); tot.carbs_g = r1(tot.carbs_g); tot.fat_g = r1(tot.fat_g);
      if (!es.length && !x.w && !x.n) return;
      days.push({ date: d, water_ml: x.w || 0, note: x.n || '', totals: tot, entries: es });
    });
    out = {
      schema: SCHEMA, app: { name: 'SIC', version: (p.app && p.app.version) || '' }, exported_at: (p.now || new Date()).toISOString(), about: ABOUT,
      units: { weight: 'kg', length: 'cm', energy: 'kcal', macros: 'g', water: 'ml', sleep: 'h', training_weight: 'lb' },
      profile: p.profile ? clone(p.profile) : null,
      targets: t && t.kcal > 0 ? { calories: t.kcal, protein_g: t.p, carbs_g: t.c, fat_g: t.f, goal: t.goal || '', mode: t.mode || '' } : null,
      meals: meals.slice(),
      body: (p.body || []).filter(function (b) { return b && isDay(b.d); }).map(bodyOut),
      nutrition: { days: days, foods: clone(p.foods || []), recipes: clone(p.recipes || []) },
      training: { weight_unit: 'lb', sessions: clone(p.training || []) }
    };
    plan = planOut(p.plan, meals);
    if (plan.length) out.nutrition.plan = plan;                              // (0.9.1: planned meals; files without a plan are exactly as before)
    return out;
  }
  // { 'YYYY-MM-DD': { e: [entry] } } -> [{ date, entries: [..] }]
  function planOut(src, meals) {
    var out = [];
    Object.keys(src || {}).filter(isDay).sort().forEach(function (d) {
      var es = ((src[d] && src[d].e) || []).map(function (e) { return entryOut(e, meals); });
      if (es.length) out.push({ date: d, entries: es });
    });
    return out;
  }
  function stringify(obj) { return JSON.stringify(obj, null, 2); }

  // text -> { ok, error, data: { profile, targets, meals, body: [..], days: { date: { e, w, n } }, foods, recipes, sessions }, counts }
  function parseJson(text) {
    var o, d = { profile: null, targets: null, meals: null, body: [], days: {}, plan: {}, foods: [], recipes: [], sessions: [] }, c = { body: 0, days: 0, entries: 0, planDays: 0, planEntries: 0, foods: 0, recipes: 0, sessions: 0 };
    try { o = JSON.parse(String(text == null ? '' : text).replace(/^﻿/, '')); } catch (e) { return { ok: false, error: 'This is not a JSON file SIC can read.' }; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, error: 'This file does not look like SIC health data.' };
    if (typeof o.schema !== 'string' || o.schema.indexOf('sic.health/') !== 0) return { ok: false, error: 'This is not a SIC health file (it has no "sic.health" schema).' };
    if (parseInt(o.schema.split('/')[1], 10) > 1) return { ok: false, error: 'This file was made by a newer version of SIC (' + o.schema + '). Update SIC and try again.' };
    if (o.profile && typeof o.profile === 'object') d.profile = clone(o.profile);
    if (o.targets && typeof o.targets === 'object' && pos(o.targets.calories) > 0) d.targets = { kcal: Math.round(pos(o.targets.calories)), p: Math.round(pos(o.targets.protein_g)), c: Math.round(pos(o.targets.carbs_g)), f: Math.round(pos(o.targets.fat_g)), goal: String(o.targets.goal || ''), mode: o.targets.mode === 'own' ? 'own' : 'auto', pct: 0 };
    if (Array.isArray(o.meals) && o.meals.length) d.meals = o.meals.map(function (m) { return String(m).slice(0, 24); }).filter(Boolean).slice(0, 8);
    (Array.isArray(o.body) ? o.body : []).forEach(function (b) { var x = bodyIn(b); if (x) { d.body.push(x); c.body++; } });
    var nd = o.nutrition && Array.isArray(o.nutrition.days) ? o.nutrition.days : [];
    nd.forEach(function (day) {
      if (!day || !isDay(day.date)) return;
      var es = (Array.isArray(day.entries) ? day.entries : []).map(entryIn).filter(Boolean), w = Math.round(pos(day.water_ml));
      if (!es.length && !w && !day.note) return;
      d.days[day.date] = { e: es, w: w, n: day.note ? String(day.note).slice(0, 500) : '' }; c.days++; c.entries += es.length;
    });
    if (o.nutrition && Array.isArray(o.nutrition.plan)) o.nutrition.plan.forEach(function (day) {
      var es;
      if (!day || !isDay(day.date)) return;
      es = (Array.isArray(day.entries) ? day.entries : []).map(entryIn).filter(Boolean);
      if (es.length) { d.plan[day.date] = { e: es }; c.planDays++; c.planEntries += es.length; }
    });
    if (o.nutrition && Array.isArray(o.nutrition.foods)) o.nutrition.foods.forEach(function (f) { if (f && f.id && f.name && num(f.k) != null) { d.foods.push(f); c.foods++; } });
    if (o.nutrition && Array.isArray(o.nutrition.recipes)) o.nutrition.recipes.forEach(function (r) { if (r && r.id && r.name) { d.recipes.push(r); c.recipes++; } });
    if (o.training && Array.isArray(o.training.sessions)) { d.sessions = o.training.sessions; c.sessions = d.sessions.length; }
    return { ok: true, data: d, counts: c, exportedAt: o.exported_at || '', app: o.app || null };
  }

  // training sessions from the workout history (the app's own records): [{ date, routine, day, exercises: [{ name, muscle, sets: [{ type, weight, reps }] }] }]
  function sessions(history, tsOf) {
    var out = [];
    (history || []).forEach(function (rec) {
      var ts = tsOf ? tsOf(rec) : rec.ts, dt, d;
      if (!ts) return;
      dt = new Date(ts); d = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
      if (!isDay(d)) return;
      out.push({ date: d, routine: rec.routineName || '', day: rec.dayName || '', exercises: (rec.exercises || []).map(function (e) {
        return { name: e.exercise || e.name || '', muscle: e.muscle || '', sets: (e.sets || []).map(function (s) { return { type: s.type || 'Normal', weight: parseFloat(s.weight) || 0, reps: parseInt(s.reps, 10) || 0 }; }).filter(function (s) { return s.weight > 0 || s.reps > 0; }) };
      }).filter(function (e) { return e.name && e.sets.length; }) });
    });
    return out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }

  // ================================================================== CSV out
  // The same columns the importer reads, so a spreadsheet made here can come straight back in.
  function csvCell(v) { var t = String(v == null ? '' : v); return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }
  function csvLine(a) { return a.map(csvCell).join(','); }
  // days: { 'YYYY-MM-DD': { e: [entry], w: ml, n } } -> one row per food entry (and one per day that has water), oldest first
  function csvNutrition(days, meals) {
    var ms = meals && meals.length ? meals : ['Breakfast', 'Lunch', 'Dinner', 'Snacks'], out = [csvLine(['Date', 'Meal', 'Food', 'Calories', 'Protein (g)', 'Carbohydrates (g)', 'Fat (g)', 'Quantity', 'Unit', 'Water (ml)'])];
    Object.keys(days || {}).filter(isDay).sort().forEach(function (d) {
      var x = days[d] || {};
      (x.e || []).forEach(function (e) { out.push(csvLine([d, ms[Math.min(e.s | 0, ms.length - 1)] || '', e.n, e.k, e.p, e.c, e.f, e.q != null ? e.q : '', e.ul || '', ''])); });
      if (x.w) out.push(csvLine([d, '', '', '', '', '', '', '', '', Math.round(x.w)]));
    });
    return out.join('\r\n') + '\r\n';
  }
  // list: [{ d, kg, bf, mu, wa, sl, st, hr, n }] (kilograms, centimetres) -> one row per day
  function csvBody(list) {
    var out = [csvLine(['Date', 'Weight (kg)', 'Body Fat (%)', 'Muscle (kg)', 'Waist (cm)', 'Sleep (hours)', 'Steps', 'Resting Heart Rate (bpm)', 'Note'])];
    (list || []).filter(function (b) { return b && isDay(b.d); }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }).forEach(function (b) {
      out.push(csvLine([b.d, b.kg != null ? b.kg : '', b.bf != null ? b.bf : '', b.mu != null ? b.mu : '', b.wa != null ? b.wa : '', b.sl != null ? b.sl : '', b.st != null ? b.st : '', b.hr != null ? b.hr : '', b.n || '']));
    });
    return out.join('\r\n') + '\r\n';
  }

  function summarize(parsed) {                                                      // a one-line description of what a parsed file holds
    var c = parsed && parsed.counts || {}, bits = [];
    if (c.entries) bits.push(c.entries + ' food entr' + (c.entries === 1 ? 'y' : 'ies') + ' on ' + c.days + ' day' + (c.days === 1 ? '' : 's'));
    if (c.body) bits.push(c.body + ' body entr' + (c.body === 1 ? 'y' : 'ies'));
    if (c.foods) bits.push(c.foods + ' of your foods');
    if (c.recipes) bits.push(c.recipes + ' recipe' + (c.recipes === 1 ? '' : 's'));
    if (c.planDays) bits.push(c.planDays + ' planned day' + (c.planDays === 1 ? '' : 's'));
    return bits.join(', ');
  }

  root.SICHEALTH = {
    SCHEMA: SCHEMA, ABOUT: ABOUT, csvParse: csvParse, readTable: readTable, parseDay: parseDay, sniffDates: sniffDates, mealSlot: mealSlot, roleOf: roleOf, isDay: isDay,
    build: build, planOut: planOut, stringify: stringify, parseJson: parseJson, sessions: sessions, summarize: summarize, entryIn: entryIn, entryOut: entryOut, bodyIn: bodyIn, bodyOut: bodyOut, csvNutrition: csvNutrition, csvBody: csvBody
  };
})(typeof window !== 'undefined' ? window : globalThis);
