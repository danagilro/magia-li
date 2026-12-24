// השרת הקטן של קורא הטפסים. מקבל תמונה, שולח אותה לסוכן ב-Kotama ומחזיר רק תאריכים.
// המפתח נמצא רק במשתני הסביבה של השרת. לא שומרים תמונות ולא כותבים תוכן ללוג.
// משתני סביבה: KOTAMA_SLUG, KOTAMA_RUNTIME_KEY, KOTAMA_AGENT, ALLOWED_ORIGINS (מופרד בפסיקים)
import FormReader from '../calculator/form-reader.js';

const MAX_BYTES = 4 * 1024 * 1024, WINDOW = 10 * 60 * 1000, PER_IP = 10, TOTAL = 200;
let hits = new Map(), total = 0, since = 0;
// הגבלת קצב בסיסית בזיכרון. היא מתאפסת כשהשרת עולה מחדש.
function limited(ip, now) {
  if (now - since > WINDOW) { hits = new Map(); total = 0; since = now; }
  const n = (hits.get(ip) || 0) + 1; hits.set(ip, n); total++;
  return n > PER_IP || total > TOTAL;
}
function imageType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  return null;
}
function toBase64(b) { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
function parseOutput(out) {
  if (out && typeof out === 'object') return out;
  try { return JSON.parse(String(out).trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { return null; }
}
async function readBody(req) {
  if (!req.body) return new Uint8Array();
  const parts = []; let n = 0;
  for await (const c of req.body) { n += c.length; if (n > MAX_BYTES) return null; parts.push(c); }
  const all = new Uint8Array(n); let o = 0; for (const c of parts) { all.set(c, o); o += c.length; } return all;
}

export async function handle(req, env, { ip = 'unknown', fetchImpl = fetch, now = Date.now() } = {}) {
  const origin = req.headers.get('origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const okOrigin = allowed.includes(origin);
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin', ...(okOrigin ? { 'access-control-allow-origin': origin } : {}) };
  const reply = (status, body) => new Response(body === null ? null : JSON.stringify(body), { status, headers });
  const fail = (status, code) => reply(status, { ok: false, code, periods: [], warnings: [] });

  if (new URL(req.url).pathname !== '/read-form') return fail(404, 'not_found');
  if (!okOrigin) return fail(403, 'origin');
  if (req.method === 'OPTIONS') { headers['access-control-allow-methods'] = 'POST'; headers['access-control-allow-headers'] = 'content-type'; return reply(204, null); }
  if (req.method !== 'POST') return fail(405, 'method');
  if (limited(ip, now)) return fail(429, 'rate_limited');
  const bytes = await readBody(req);
  if (!bytes) return fail(413, 'too_big');
  const mime = imageType(bytes);
  if (!mime) return fail(415, 'bad_type');
  if (!/^[a-z0-9-]+$/.test(env.KOTAMA_SLUG || '') || !env.KOTAMA_RUNTIME_KEY || !env.KOTAMA_AGENT) return fail(503, 'not_configured');
  try {
    const r = await fetchImpl(`https://${env.KOTAMA_SLUG}.kotama.run/api/v1/prod/agents/${encodeURIComponent(env.KOTAMA_AGENT)}/run`, {
      method: 'POST', signal: AbortSignal.timeout(45000),
      headers: { 'content-type': 'application/json', 'X-API-Key': env.KOTAMA_RUNTIME_KEY, 'X-Kotama-Auth': 'api_key' },
      body: JSON.stringify({ user_prompt: 'קרא את הטופס המצורף והחזר JSON בלבד.', files_input: [{ type: 'image', data: toBase64(bytes), mime_type: mime }], timeout: 40 })
    });
    if (!r.ok) { console.error('kotama status', r.status); return fail(502, 'reader_failed'); }
    const run = await r.json();
    if (run.status !== 'completed') { console.error('kotama run', String(run.status).slice(0, 30)); return fail(502, 'reader_failed'); }
    return reply(200, FormReader.clean(parseOutput(run.output), new Date(now).toISOString().slice(0, 10)));
  } catch (e) { console.error('kotama error', e.name); return fail(502, 'reader_failed'); }
}
export default { fetch: (req, env) => handle(req, env, { ip: req.headers.get('cf-connecting-ip') || 'unknown' }) };
