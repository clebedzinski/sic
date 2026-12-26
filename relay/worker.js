// Sics relay for SIC (Cloudflare Worker). Secret: GEMINI_API_KEY. Optional variables: GEMINI_MODEL, GEMINI_FALLBACK, TTS_MODEL. Optional KV binding: RL.
// v7 (SIC 0.16.0): Sics's voices and ears.
//   - POST /tts {engine: 'aura'|'gemini', voice, text, style} -> spoken audio (aura: MP3, gemini: WAV).
//       aura   = Cloudflare Workers AI (Deepgram Aura) - needs a Workers AI binding named AI (Settings > Bindings > Add > Workers AI, variable name AI).
//                Free: about 7,000 characters a day (Cloudflare's 10,000 free "neurons"); when they run out SIC uses the phone voice until tomorrow.
//       gemini = Google's Gemini TTS with the same GEMINI_API_KEY (free plan: only a few a day).
//   - GET /ping -> { relay: 7, aura: true|false, gemini_tts: true } so SIC knows what this relay can do.
//   - bigger questions allowed (1.5 MB) so Sics can hear a voice clip and see a screenshot.
//   - every answer carries the header X-SIC-Relay: 7.
// v6: answers SIC's requests the plain way (no extra thinking setting), drops empty parameter lists, adds call ids,
//     alternates MODEL and FALLBACK when Google is busy and always answers within about 27 s.
//     Open <your worker URL>/test in a browser: it runs a few small checks against Google (and the voices) and shows exactly what came back.
const MODEL = 'gemini-3.5-flash-lite';
const FALLBACK = 'gemini-3.1-flash-lite';
const PER_MIN = 12;
const DAILY_LIMIT = 300;
const MAX_BODY = 1536 * 1024;
const TTS_PER_MIN = 20;
const TTS_DAILY = 400;
const TTS_MODEL = 'gemini-3.1-flash-tts-preview';
const TTS_FALLBACK = 'gemini-2.5-flash-preview-tts';
const AURA = ['angus', 'asteria', 'arcas', 'orion', 'orpheus', 'athena', 'luna', 'zeus', 'perseus', 'helios', 'hera', 'stella'];
const recent = new Map();
const recentTts = new Map();

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-SIC-Install, X-SIC-App',
  'Access-Control-Expose-Headers': 'X-SIC-Relay',
  'Access-Control-Max-Age': '86400',
  'X-SIC-Relay': '7',
  'Cache-Control': 'no-store'          // never cached: an app WebView that prefers its cache once kept serving an old relay's /ping
};
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json', ...CORS } });
}

// Gemini 3.x wants its default temperature, counts thinking against maxOutputTokens,
// and needs every functionResponse to carry the id of the functionCall it answers.
function fitGemini3(b) {
  const g = b.generationConfig || (b.generationConfig = {});
  delete g.temperature; delete g.topP; delete g.topK;
  if (!g.maxOutputTokens || g.maxOutputTokens < 4096) g.maxOutputTokens = 4096;
  (Array.isArray(b.tools) ? b.tools : []).forEach(t => (t && Array.isArray(t.functionDeclarations) ? t.functionDeclarations : []).forEach(fixDecl));
  const c = Array.isArray(b.contents) ? b.contents : [];
  for (let i = 1; i < c.length; i++) {
    const prev = c[i - 1], cur = c[i];
    if (!prev || prev.role !== 'model' || !cur || !Array.isArray(cur.parts)) continue;
    const calls = (prev.parts || []).filter(p => p && p.functionCall);
    let k = 0;
    cur.parts.forEach(p => {
      if (!p || !p.functionResponse) return;
      const call = calls[k++];
      if (call && call.functionCall.id && !p.functionResponse.id) p.functionResponse.id = call.functionCall.id;
    });
  }
  return b;
}

function fixSchema(s) {
  if (!s || typeof s !== 'object') return;
  if (Array.isArray(s.required) && !s.required.length) delete s.required;
  if (s.properties && typeof s.properties === 'object') Object.keys(s.properties).forEach(k => fixSchema(s.properties[k]));
  if (s.items) fixSchema(s.items);
}
function fixDecl(d) {
  if (!d || !d.parameters) return;
  const p = d.parameters;
  if (!p.properties || !Object.keys(p.properties).length) { delete d.parameters; return; }   // a tool with no settings: leave parameters out
  fixSchema(p);
}

const DEADLINE = 27000;                       // the whole answer, retries included
const PER_TRY = 14000;                        // one call to Google
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
async function call(env, model, req, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify(req)
    });
    return { status: r.status, text: await r.text() };
  } catch (e) {
    return { status: 504, text: JSON.stringify({ error: { code: 504, message: 'Google did not answer in time.' } }) };
  } finally { clearTimeout(t); }
}
async function once(env, model, req, ms) {
  let out = await call(env, model, req, ms);
  if (out.status === 400 && /thinking/i.test(out.text) && req.generationConfig.thinkingConfig) {   // a model without thinking levels
    delete req.generationConfig.thinkingConfig;
    out = await call(env, model, req, ms);
  }
  return out;
}
const BUSY = s => s === 429 || s === 500 || s === 503 || s === 504;
async function ask(env, req) {
  const t0 = Date.now(), main = env.GEMINI_MODEL || MODEL, spare = env.GEMINI_FALLBACK || FALLBACK;
  // halfway through a tool round the request carries the main model's private thought signatures: only it can continue
  const midRound = JSON.stringify(req.contents || []).indexOf('thoughtSignature') >= 0;
  const order = midRound || !spare || spare === main ? [main, main, main] : [main, spare, main, spare];
  const tried = []; let out = null;
  for (let i = 0; i < order.length; i++) {
    const left = DEADLINE - (Date.now() - t0);
    if (left < 2500) break;
    if (i) await wait(Math.min(i === 1 ? 300 : 1200, left - 2000));
    const s0 = Date.now();
    out = await once(env, order[i], JSON.parse(JSON.stringify(req)), Math.min(PER_TRY, DEADLINE - (Date.now() - t0)));
    tried.push(order[i].replace('gemini-', '') + ' ' + out.status + ' ' + ((Date.now() - s0) / 1000).toFixed(1) + 's');
    console.log('sics', order[i], out.status, Date.now() - s0, 'ms');
    if (!BUSY(out.status)) return out;
  }
  return { status: out ? out.status : 503, text: JSON.stringify({ error: { code: out ? out.status : 503, message: 'Google busy: ' + tried.join(', ') } }) };
}

// ------------------------------------------------------------------ /tts: Sics's voice
function b64ToBytes(b64) { const bin = atob(b64), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
function wavFromPcm(pcm, rate) {                 // Gemini sends raw 16-bit mono PCM: wrap it in a WAV header so any player can play it
  const n = pcm.length, b = new Uint8Array(44 + n), d = new DataView(b.buffer);
  const str = (o, s) => { for (let k = 0; k < s.length; k++) d.setUint8(o + k, s.charCodeAt(k)); };
  str(0, 'RIFF'); d.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); str(36, 'data'); d.setUint32(40, n, true);
  b.set(pcm, 44); return b;
}
async function auraTts(env, text, voice) {
  if (!env.AI) return json({ error: { message: 'This relay has no Workers AI binding named AI.' } }, 501);
  const speaker = AURA.indexOf(String(voice || '').toLowerCase()) >= 0 ? String(voice).toLowerCase() : 'orion';
  try {
    const r = await env.AI.run('@cf/deepgram/aura-1', { text: text, speaker: speaker }, { returnRawResponse: true });
    if (r && r.body) return new Response(r.body, { status: r.status || 200, headers: { 'Content-Type': (r.headers && r.headers.get('Content-Type')) || 'audio/mpeg', 'Cache-Control': 'no-store', ...CORS } });
    if (r instanceof ReadableStream || (r && r.getReader)) return new Response(r, { headers: { 'Content-Type': 'audio/mpeg', ...CORS } });
    return json({ error: { message: 'Workers AI sent no audio.' } }, 502);
  } catch (e) {
    const m = String(e && e.message || e);
    return json({ error: { message: m } }, /4006|allocation|neurons|limit/i.test(m) ? 429 : 502);
  }
}
async function geminiTts(env, text, voice, style) {
  const name = /^[A-Z][a-z]+$/.test(String(voice || '')) ? voice : 'Charon';
  const body = { contents: [{ role: 'user', parts: [{ text: 'Say this as ' + (style || 'a calm, steady coach') + ', exactly as written: ' + text }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: name } } } } };
  const models = [env.TTS_MODEL || TTS_MODEL, TTS_FALLBACK];
  let last = null;
  for (let i = 0; i < models.length; i++) {
    const out = await call(env, models[i], body, 20000);
    last = out;
    if (out.status !== 200) { if (out.status === 404 || out.status === 400) continue; break; }
    let j = null; try { j = JSON.parse(out.text); } catch (e) {}
    const part = j && j.candidates && j.candidates[0] && j.candidates[0].content && (j.candidates[0].content.parts || []).filter(p => p.inlineData)[0];
    if (!part) { last = { status: 502, text: JSON.stringify({ error: { message: 'Gemini sent no audio.' } }) }; continue; }
    const mt = part.inlineData.mimeType || '', rate = parseInt((mt.match(/rate=(\d+)/) || [])[1] || '24000', 10), bytes = b64ToBytes(part.inlineData.data);
    if (/wav/i.test(mt)) return new Response(bytes, { headers: { 'Content-Type': 'audio/wav', ...CORS } });
    return new Response(wavFromPcm(bytes, rate), { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store', ...CORS } });
  }
  return new Response(last ? last.text : '{}', { status: last ? last.status : 502, headers: { 'Content-Type': 'application/json', ...CORS } });
}
async function tts(request, env, id) {
  const now = Date.now(), list = (recentTts.get(id) || []).filter(t => now - t < 60000);
  if (list.length >= TTS_PER_MIN) return json({ error: { message: 'Too many voice lines this minute.' } }, 429);
  list.push(now); recentTts.set(id, list);
  if (recentTts.size > 5000) recentTts.clear();
  if (env.RL) {
    const key = 't:' + new Date().toISOString().slice(0, 10) + ':' + id;
    const n = parseInt((await env.RL.get(key)) || '0', 10);
    if (n >= TTS_DAILY) return json({ error: { message: 'Daily voice limit reached.' } }, 429);
    await env.RL.put(key, String(n + 1), { expirationTtl: 60 * 60 * 30 });
  }
  let b; try { b = JSON.parse(await request.text()); } catch (e) { return json({ error: { message: 'Bad JSON.' } }, 400); }
  const text = String(b && b.text || '').trim().slice(0, 700);
  if (!text) return json({ error: { message: 'Nothing to say.' } }, 400);
  if (b.engine === 'gemini') return geminiTts(env, text, b.voice, String(b.style || '').slice(0, 160));
  return auraTts(env, text, b.voice);
}

// ------------------------------------------------------------------ /test: a page that shows what Google answers
const SAMPLE_TOOLS = [{ functionDeclarations: [
  { name: 'open_tab', description: 'Fly to one of the app tabs and press it.', parameters: { type: 'object', properties: { tab: { type: 'string', enum: ['log', 'routines', 'history', 'analytics', 'food'] } }, required: ['tab'] } },
  { name: 'build_routine', description: 'Fill in the Routine Builder.', parameters: { type: 'object', properties: { goals: { type: 'array', items: { type: 'string', enum: ['muscle', 'strength', 'lean'] } }, days_per_week: { type: 'integer' }, injuries: { type: 'object', properties: { knee: { type: 'string', enum: ['easy', 'avoid'] } } } } } },
  { name: 'get_routines', description: 'All routines.', parameters: { type: 'object', properties: {} } }
] }];
async function probe(env, label, model, body) {
  const s0 = Date.now(), out = await call(env, model, body, 15000);
  let said = '';
  try { const j = JSON.parse(out.text); said = j.error ? (j.error.status || '') + ' ' + (j.error.message || '') : ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || (p.functionCall ? '[calls ' + p.functionCall.name + ']' : '')).join('').trim(); } catch (e) { said = out.text.slice(0, 200); }
  return label + '\n   ' + model + ' -> ' + out.status + ' in ' + ((Date.now() - s0) / 1000).toFixed(1) + ' s: ' + (said || '(empty)').slice(0, 300);
}
async function ttsProbe(env, label, fn) {
  const s0 = Date.now(); let r;
  try { r = await fn(); } catch (e) { return label + '\n   failed: ' + (e && e.message || e); }
  const ct = r.headers.get('Content-Type') || '', buf = await r.arrayBuffer();
  let said = ct + ', ' + buf.byteLength + ' bytes';
  if (/json/.test(ct)) { try { said = JSON.parse(new TextDecoder().decode(buf)).error.message; } catch (e) {} }
  return label + '\n   -> ' + r.status + ' in ' + ((Date.now() - s0) / 1000).toFixed(1) + ' s: ' + said;
}
async function testPage(env) {
  const main = env.GEMINI_MODEL || MODEL, spare = env.GEMINI_FALLBACK || FALLBACK, L = ['SIC relay v7 test  ' + new Date().toISOString()];
  if (!env.GEMINI_API_KEY) return 'The GEMINI_API_KEY secret is missing.';
  try { const t = await (await fetch('https://www.cloudflare.com/cdn-cgi/trace')).text(); const g = k => ((t.match(new RegExp('^' + k + '=(.*)$', 'm')) || [])[1] || '?'); L.push('Cloudflare is calling Google from: colo ' + g('colo') + ', country ' + g('loc')); } catch (e) { L.push('Cloudflare location: unknown'); }
  const hi = { contents: [{ role: 'user', parts: [{ text: 'Say hi in five words.' }] }], generationConfig: { maxOutputTokens: 256 } };
  const big = JSON.parse(JSON.stringify(hi)); big.systemInstruction = { parts: [{ text: 'You are Sics, a calm, motivating robot training coach. '.repeat(120) }] }; big.tools = SAMPLE_TOOLS; big.contents[0].parts[0].text = 'Open my history.';
  (big.tools[0].functionDeclarations).forEach(fixDecl);
  const think = JSON.parse(JSON.stringify(hi)); think.generationConfig.thinkingConfig = { thinkingLevel: 'low' };
  L.push(await probe(env, '1. Tiny question (like your other app)', main, hi));
  L.push(await probe(env, '2. Same, with a long coach prompt and app tools (like SIC)', main, big));
  L.push(await probe(env, '3. Tiny question with thinking set to low', main, think));
  if (spare && spare !== main) L.push(await probe(env, '4. Tiny question on the fallback model', spare, hi));
  if (main !== 'gemini-3.6-flash') L.push(await probe(env, '5. Tiny question on gemini-3.6-flash', 'gemini-3.6-flash', hi));
  L.push(env.AI ? await ttsProbe(env, '6. Natural voice (Workers AI, Aura "orion")', () => auraTts(env, 'Voice check. Ready when you are.', 'orion')) : '6. Natural voices: OFF. Add a Workers AI binding named AI (Settings > Bindings > Add > Workers AI) to switch them on.');
  L.push(await ttsProbe(env, '7. Gemini voice ("Charon")', () => geminiTts(env, 'Voice check.', 'Charon', 'a calm coach')));
  return L.join('\n\n');
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const path = new URL(request.url).pathname.replace(/\/+$/, '');
    if (request.method === 'GET' && path === '/ping') return json({ relay: 7, aura: !!env.AI, gemini_tts: !!env.GEMINI_API_KEY });
    if (request.method === 'GET' && path === '/test') {
      const now0 = Date.now(); if (now0 - (globalThis.__sicTest || 0) < 15000) return new Response('Wait 15 seconds between tests.', { status: 429, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      globalThis.__sicTest = now0;
      return new Response(await testPage(env), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    if (request.method !== 'POST') return json({ error: { message: 'Sics relay: POST only. Open /test to check the connection to Google.' } }, 405);
    const app = request.headers.get('X-SIC-App') || '';
    const id = (request.headers.get('X-SIC-Install') || '').slice(0, 40);
    if (!/^(SIC|BELLHOLLOW)\//.test(app) || !/^[a-z0-9]{16,40}$/.test(id)) return json({ error: { message: 'Not a SIC request.' } }, 403);
    if (path === '/tts') return tts(request, env, id);
    if (!env.GEMINI_API_KEY) return json({ error: { message: 'The relay has no GEMINI_API_KEY secret.' } }, 500);

    const now = Date.now(), list = (recent.get(id) || []).filter(t => now - t < 60000);
    if (list.length >= PER_MIN) return json({ error: { message: 'Too many questions this minute.' } }, 429);
    list.push(now); recent.set(id, list);
    if (recent.size > 5000) recent.clear();

    if (env.RL) {
      const key = 'd:' + new Date().toISOString().slice(0, 10) + ':' + id;
      const n = parseInt((await env.RL.get(key)) || '0', 10);
      if (n >= DAILY_LIMIT) return json({ error: { message: 'Daily limit reached.' } }, 429);
      await env.RL.put(key, String(n + 1), { expirationTtl: 60 * 60 * 30 });
    }

    const body = await request.text();
    if (body.length > MAX_BODY) return json({ error: { message: 'Question too large.' } }, 413);
    let req;
    try { req = JSON.parse(body); } catch (e) { return json({ error: { message: 'Bad JSON.' } }, 400); }
    fitGemini3(req);

    const out = await ask(env, req);
    return new Response(out.text, { status: out.status, headers: { 'Content-Type': 'application/json', ...CORS } });     // (CORS carries X-SIC-Relay: 7)
  }
};
