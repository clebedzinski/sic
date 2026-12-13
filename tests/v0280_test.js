// 0.28.0: Sics's clips (Grok's animations). Serve the web edition first:
//   python3 tools/make_site.py && (cd out/site && python3 -m http.server 8123 &) ; NODE_PATH=/opt/npm-tools/node_modules node tests/v0280_test.js
const { chromium } = require('playwright');
const BASE = process.env.SIC_URL || 'http://localhost:8123/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('PASS ' + m); } else { fail++; console.log('FAIL ' + m); } }
async function until(q, f, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { if (await q(f).catch(() => false)) return true; await sleep(120); } return false; }
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.addInitScript(a => { window.__SIC_AI_TEST__ = true; window.__SIC_COACH__ = true; window.__SIC_NOBOOT__ = true;
    if (!localStorage.getItem('sic_cfg')) localStorage.setItem('sic_cfg', JSON.stringify({ tourDone: true, expAsked: true, bootDone: 1, seenVersion: '9.9.9', aiAsked: true, aiOn: false, coachTips: false, coachWander: false, voiceOut: false, coachOn: true, lateSaid: a, chalSaid: a, petSaid: a, badgesInit: 1, seasonSaid: 'x', yearNudged: '2026', connectAsk: false })); }, today);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  await p.goto(BASE); await sleep(2500);
  const q = (f, a) => p.evaluate(f, a);
  ok(await until(q, () => SIC.clips && SIC.clips.on(), 8000), 'A1 his clips take over');
  ok(await q(() => SIC.rig === SIC.clips._engine && SIC.rig.state().clips), 'A2 SIC.rig is the clip engine now');
  ok(await until(q, () => /^core-idle/.test(SIC.rig.state().anim) && [...document.querySelectorAll('#sicCoach img.sic-clip')].some(i => i.style.visibility === 'visible' && i.naturalWidth > 0)), 'A3 he floats in an idle clip, decoded and showing ' + JSON.stringify(await q(() => SIC.rig.state())));
  ok(await q(() => !document.querySelector('#sicCoach canvas.sic-rig') && [...document.querySelectorAll('#sicCoach .bob img:not(.sic-clip)')].every(i => i.style.visibility === 'hidden')), 'A4 the old drawn rig and picture are out of the way');
  ok(await q(() => getComputedStyle(document.querySelector('#sicCoach .bob')).animationName === 'none'), 'A5 the old bob stands down (the clip floats by itself)');
  // moods
  await q(() => SIC.rig.face('excited', 4000));
  ok(await until(q, () => /^mood-excited-(in|loop)$/.test(SIC.rig.state().anim)), 'B1 a mood: in, then its loop ' + (await q(() => SIC.rig.state().anim)));
  ok(await until(q, () => SIC.rig.state().anim === 'mood-excited-loop', 3000), 'B2 then the loop');
  ok(await until(q, () => /^(mood-excited-out|core-idle)/.test(SIC.rig.state().anim), 6000), 'B3 and out again when it\'s over ' + (await q(() => SIC.rig.state().anim)));
  ok(await q(() => SIC.sicsMood && SIC.sicsMood.set('mischievous', 3000) === true), 'B4 Smart Sics can pick moods the drawn faces never had (mischievous)');
  const pers = await q(() => { const p = SIC.ai.persona(); return typeof p === 'string' ? p : JSON.stringify(p); });
  ok(/MOOD/.test(pers) ? /mischievous/.test(pers) : /mischievous/.test(await q(() => SIC.clips.moods().join(','))), 'B5 and he\'s told he can ' + (/MOOD/.test(pers) ? '(persona)' : '(moods list)'));
  await sleep(4500);
  // talking, thinking
  await q(() => SIC.rig.talk(true));
  ok(await until(q, () => /^core-talk-/.test(SIC.rig.state().anim), 4000), 'C1 talking: a talking loop ' + (await q(() => SIC.rig.state().anim)));
  await q(() => SIC.rig.talk(false));
  ok(await until(q, () => /^core-idle/.test(SIC.rig.state().anim), 4000), 'C2 done talking: back to floating');
  await q(() => SIC.emit('coach:thinking', true));
  ok(await until(q, () => /^core-think-(in|loop)$/.test(SIC.rig.state().anim), 3000), 'C3 thinking (Smart Sics): think in / loop');
  await q(() => SIC.emit('coach:thinking', false));
  ok(await until(q, () => !/^core-think-(in|loop)$/.test(SIC.rig.state().anim), 8000), 'C4 and out of it ' + (await q(() => SIC.rig.state().anim)));
  // the controller (while a game is on, the dock says so)
  await q(() => { document.getElementById('sicCoach').classList.add('sic-gaming'); SIC.rig.hold('controller', true); });
  ok(await until(q, () => /^game-controller-(in|loop)$/.test(SIC.rig.state().anim), 4000), 'D1 a game: controller in / loop');
  await q(() => { document.getElementById('sicCoach').classList.remove('sic-gaming'); SIC.rig.hold('controller', false); });
  ok(await until(q, () => !/^game-controller-(in|loop)$/.test(SIC.rig.state().anim), 9000), 'D2 game over: controller out ' + (await q(() => SIC.rig.state().anim)));
  await until(q, () => /^core-idle/.test(SIC.rig.state().anim), 6000);
  // one-shots
  await q(() => SIC.rig.play('click'));
  ok(await until(q, () => /^touch-poke-/.test(SIC.rig.state().anim), 3000), 'E1 a tap: a poke reaction');
  ok(await until(q, () => /^core-idle/.test(SIC.rig.state().anim), 5000), 'E2 then he floats again');
  await q(() => SIC.sicsMood.react('pr'));
  ok(await until(q, () => SIC.rig.state().anim === 'prog-pr', 3000), 'E3 a record: the record clip (trophy and confetti), not the drawn confetti ' + (await q(() => SIC.rig.state().anim)));
  ok(await q(() => !document.querySelector('.sic-confetti')), 'E4 (no extra confetti on top)');
  await until(q, () => /^core-idle/.test(SIC.rig.state().anim), 7000);
  await q(() => SIC.sicsMood.idle('juggle'));
  ok(await until(q, () => SIC.rig.state().anim === 'idle-juggle', 3000), 'E5 idle life: new things to do (juggling)');
  await until(q, () => /^core-idle/.test(SIC.rig.state().anim), 8000);
  // a one-shot twice: starts from its first frame each time (a fresh URL each play)
  const u1 = await q(() => new Promise(r => { SIC.clips.play('core-blink'); setTimeout(() => r([...document.querySelectorAll('#sicCoach img.sic-clip')].map(i => i.src)), 700); }));
  await sleep(900);
  const u2 = await q(() => new Promise(r => { SIC.clips.play('core-blink'); setTimeout(() => r([...document.querySelectorAll('#sicCoach img.sic-clip')].map(i => i.src)), 700); }));
  ok(u1.every(x => !x || x.startsWith('blob:')) && JSON.stringify(u1) !== JSON.stringify(u2), 'E6 every play gets its own URL (so a one-shot restarts)');
  // asleep and woken
  await q(() => SIC.sicsMood.sleep(true));
  ok(await until(q, () => /^core-sleep-(in|loop)$/.test(SIC.rig.state().anim), 4000), 'F1 dozing off: sleep in / loop');
  await q(() => SIC.sicsMood.sleep(false));
  ok(await until(q, () => SIC.rig.state().anim === 'core-wake-startled', 4000), 'F2 woken: a startled wake-up ' + (await q(() => SIC.rig.state().anim)));
  // turned round: the mirrored copy, turned back
  await until(q, () => /^core-idle/.test(SIC.rig.state().anim), 5000);
  const mir = await q(() => { const fl = document.querySelector('#sicCoach .sic-co-sics .fl'); fl.classList.add('on'); return new Promise(r => setTimeout(() => { const i = [...document.querySelectorAll('#sicCoach img.sic-clip')].find(x => x.style.visibility === 'visible'); r({ t: i && i.style.transform, has: !!(window.SIC_ANIM[SIC.rig.state().anim] || {}).l }); }, 1200)); });
  ok(!mir.has || mir.t === 'scaleX(-1)', 'F3 turned round: the mirrored copy (-l), turned back so the 6 reads right ' + JSON.stringify(mir));
  // off: the drawn rig comes back
  await q(() => SIC.cfg.set('sicsClips', false));
  ok(await until(q, () => !SIC.clips.on() && SIC.rig !== SIC.clips._engine && !document.querySelector('#sicCoach img.sic-clip'), 3000), 'G1 "His animations" off: back to the drawn rig');
  await q(() => SIC.cfg.set('sicsClips', true));
  ok(await until(q, () => SIC.clips.on() && SIC.rig === SIC.clips._engine, 5000), 'G2 and on again');
  // the splash: Sics flies in while SIC starts, gone once it's ready
  const p2 = await ctx.newPage();
  await p2.addInitScript(() => { window.__SIC_SPLASH__ = true; });
  p2.on('pageerror', e => { errs.push(e.message); });
  await p2.goto(BASE, { waitUntil: 'domcontentloaded' });
  const sp = await p2.evaluate(() => { const s = document.getElementById('sicSplash'), i = document.getElementById('sicSplashImg'); return s ? { src: i.getAttribute('src') } : null; });
  ok(sp && /sics-app-splash-in\.avif$/.test(sp.src), 'H1 the splash: Sics flying in, while SIC starts ' + JSON.stringify(sp));
  await sleep(4000);
  ok(await p2.evaluate(() => !document.getElementById('sicSplash')), 'H2 and gone once SIC is ready');
  await p2.close();
  ok(!errs.length, 'Z no page errors ' + errs.join(' | '));
  await b.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
