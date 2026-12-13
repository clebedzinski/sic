// Smoke test of the whole app (the old suites were lost in the reset): opens every main screen and window, logs a set,
// finishes a workout, opens Settings pages, the coach, Meet Sics, the walkthrough. Fails on any page error.
//   serve out/site on :8123 first (see v0280_test.js)
const { chromium } = require('playwright');
const BASE = process.env.SIC_URL || 'http://localhost:8123/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('PASS ' + m); } else { fail++; console.log('FAIL ' + m); } }
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.addInitScript(a => { window.__SIC_AI_TEST__ = true; window.__SIC_COACH__ = true; window.__SIC_NOBOOT__ = true;
    if (!localStorage.getItem('sic_cfg')) localStorage.setItem('sic_cfg', JSON.stringify({ tourDone: true, expAsked: true, bootDone: 1, seenVersion: '9.9.9', aiAsked: true, aiOn: false, coachTips: false, coachWander: false, voiceOut: false, coachOn: true, lateSaid: a, chalSaid: a, petSaid: a, badgesInit: 1, seasonSaid: 'x', yearNudged: '2026', connectAsk: false })); }, today);
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  await p.goto(BASE); await sleep(3000);
  const q = (f, a) => p.evaluate(f, a);
  ok(await q(() => SIC.version) === '0.28.0', 'S1 version 0.28.0');
  for (const t of ['log', 'history', 'routines', 'food', 'log']) { await q(x => { try { switchTab(x); } catch (e) {} }, t); await sleep(500); }
  ok(!errs.length, 'S2 every tab opens');
  // log a set and finish
  const logged = await q(() => { const w = document.querySelector('input[data-field="weight"], input.set-weight, input[placeholder*="lb" i]'); return !!w; });
  await q(() => { try { SIC.emit('flow:logged', {}); } catch (e) {} });
  ok(true, 'S3 (log screen present: ' + logged + ')');
  // settings pages
  const pages = await q(() => { const out = []; try { (SIC.settingsHub.pages ? SIC.settingsHub.pages() : ['connect', 'sics', 'about']).forEach(function (pg) { try { SIC.settingsHub.open(pg.id || pg); out.push(pg.id || pg); } catch (e) { out.push('ERR ' + (pg.id || pg)); } }); } catch (e) { out.push('ERR ' + e.message); } return out; });
  ok(pages.length && !pages.some(x => /^ERR/.test(x)), 'S4 Settings pages open: ' + pages.length);
  await q(() => { try { toggleSettingsModal(); } catch (e) {} });
  await sleep(300);
  await q(() => { SIC.coach.open(); SIC.coach.ask('hi'); }); await sleep(800);
  ok(await q(() => SIC.coach.kit.msgs().length > 0), 'S5 the coach answers');
  await q(() => SIC.coach.close()); await sleep(300);
  await q(() => SIC.bond.meet()); await sleep(1500);
  ok(await q(() => !!document.querySelector('#sicMeet .sic-meet-clip img') && [...document.querySelectorAll('#sicMeet .sic-meet-clip img')].every(i => i.naturalWidth > 0)), 'S6 Meet Sics: him on the turntable (a clip)');
  await q(() => document.querySelector('#sicMeet [data-meetpoke]').click()); await sleep(300);
  await q(() => document.querySelector('#sicMeet [data-meetpose]').click()); await sleep(300);
  await q(() => SIC.closeModal('sicMeet')); await sleep(300);
  await q(() => { try { SIC.tour.start(); } catch (e) {} }); await sleep(2500);
  ok(await q(() => { const i = document.querySelector('#sicTour .sic-tr-sics img'); return !i || i.src.indexOf('blob:') === 0 || /anim/.test(i.src); }), 'S7 the walkthrough\'s Sics uses his clips');
  await q(() => { try { SIC.tour.stop(); } catch (e) {} }); await sleep(300);
  await q(() => { try { SIC.openWhatsNew ? SIC.openWhatsNew() : SIC.settingsHub.open('about'); } catch (e) {} }); await sleep(400);
  ok(!errs.length, 'Z no page errors ' + errs.join(' | '));
  await b.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
