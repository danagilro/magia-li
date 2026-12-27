// השרת הקטן של מילי. /read-form: תמונה לסוכן ב-Kotama, וחוזרים רק תאריכים. /chat: שאלה ועובדות מאומתות לסוכן, והתשובה נבדקת לפני שהיא חוזרת.
// המפתח נמצא רק במשתני הסביבה של השרת. לא שומרים תמונות ולא כותבים תוכן ללוג.
// /desk: מה שהמוקד אישר. /desk/admin: מסך האישור, רק עם הסיסמה DESK_ADMIN_KEY.
// משתני סביבה: KOTAMA_SLUG, KOTAMA_RUNTIME_KEY, KOTAMA_AGENT, KOTAMA_CHAT_AGENT, ALLOWED_ORIGINS (מופרד בפסיקים)
import FormReader from '../calculator/form-reader.js';
import Knowledge from '../chat/knowledge.js';
import Calc3010 from '../calculator/engine.js';
import RULES from '../data/rules-2026.js';
import REFUNDS from '../data/refunds-2026.js';
import REICHMAN from '../data/reichman-2027.js';
import SUBMIT from '../data/submit-2026.js';
import MISSED from '../data/missed-2026.js';
import FIND from '../data/find-2026.js';
import '../data/benefits.js';
import DeskSync from '../data/desk-sync.js';
import { Desk } from './desk.mjs';
export { Desk };

const MAX_BYTES = 4 * 1024 * 1024, WINDOW = 10 * 60 * 1000, PER_IP = 10, TOTAL = 200, CHAT_PER_IP = 40, CHAT_TOTAL = 1500;
let hits = new Map(), totals = {}, since = 0;
// הגבלת קצב בסיסית בזיכרון. היא מתאפסת כשהשרת עולה מחדש, ולכן לפני כל קריאה לסוכן בצ׳אט יש גם מונה מדויק, ChatBudget.
function limited(ip, now, path) {
  const isChat = path === '/chat', isDesk = path === '/desk/admin', key = path + ip;
  if (now - since > WINDOW) { hits = new Map(); totals = {}; since = now; }
  const n = (hits.get(key) || 0) + 1; hits.set(key, n); totals[path] = (totals[path] || 0) + 1;
  return n > (isDesk ? 120 : isChat ? CHAT_PER_IP : PER_IP) || totals[path] > (isChat ? CHAT_TOTAL : TOTAL);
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

// רק השדות שהחישוב צריך, ורק בערכים הגיוניים
function cleanProfile(p) {
  if (!p || typeof p !== 'object') return null;
  const int = (v, max) => Number.isFinite(v) && v >= 0 && v <= max ? Math.floor(v * 2) / 2 : 0, days = int(p.days, 365);
  return days ? { days, tier: RULES.tiers.includes(p.tier) ? p.tier : null, combat: p.combat === true, student: p.student === true, prevTzav8Days: int(p.prevTzav8Days, 817),
    childrenAges: Array.isArray(p.childrenAges) ? p.childrenAges.filter(a => Number.isInteger(a) && a >= 0 && a < 100).slice(0, 15) : [] } : null;
}
// כמה זמן מחכים לתשובת הצ׳אט. הדף מחכה 3 שניות יותר (mvp/index.html)
const CHAT_WAIT = 35000;
async function runAgent(env, name, body, fetchImpl, ms) {
  const r = await fetchImpl(`https://${env.KOTAMA_SLUG}.kotama.run/api/v1/prod/agents/${encodeURIComponent(name)}/run`, {
    method: 'POST', signal: AbortSignal.timeout(ms), headers: { 'content-type': 'application/json', 'X-API-Key': env.KOTAMA_RUNTIME_KEY, 'X-Kotama-Auth': 'api_key' }, body: JSON.stringify(body) });
  if (!r.ok) { console.error('kotama status', r.status); return undefined; }
  const run = await r.json();
  if (run.status !== 'completed') { console.error('kotama run', String(run.status).slice(0, 30)); return undefined; }
  const out = parseOutput(run.output);
  // רק מבנה, בלי תוכן
  if (!out || out.answer === undefined && out.ok === undefined) console.warn('output shape', JSON.stringify({ type: typeof run.output, len: String(run.output ?? '').length, keys: out ? Object.keys(out).slice(0, 8) : null, open: String(run.output).trim().slice(0, 1), close: String(run.output).trim().slice(-1) }));
  return out;
}
// מונה אחד לכל השרת (Durable Object). הכתובות נשארות בזיכרון בלבד, ונשמר רק המספר היומי.
export const BUDGET = { ipMinute: 30, ipDay: 300, day: 1500 };
export class ChatBudget {
  constructor(state) { this.state = state; this.minute = 0; this.perMin = new Map(); this.perDay = new Map(); }
  async fetch(req) {
    const { ip, now } = await req.json(), day = new Date(now).toISOString().slice(0, 10), minute = Math.floor(now / 60000);
    if (this.day !== day) { const s = await this.state.storage.get('total'); this.total = s && s.day === day ? s.n : 0; this.day = day; this.perDay = new Map(); }
    if (this.minute !== minute) { this.minute = minute; this.perMin = new Map(); }
    const m = this.perMin.get(ip) || 0, d = this.perDay.get(ip) || 0, ok = m < BUDGET.ipMinute && d < BUDGET.ipDay && this.total < BUDGET.day;
    if (ok) { this.perMin.set(ip, m + 1); this.perDay.set(ip, d + 1); this.total++; await this.state.storage.put('total', { day, n: this.total }); }
    return Response.json({ ok });
  }
}
// המוקד: אובייקט אחד לכל השרת. מה שציבורי נשמר בזיכרון לדקה
const deskCall = async (env, body) => (await env.DESK.get(env.DESK.idFromName('desk')).fetch('https://desk/', { method: 'POST', body: JSON.stringify(body) })).json();
let deskCache = { at: 0, v: null };
async function deskView(env, now) {
  if (!env.DESK) return null;
  if (!deskCache.v || Math.abs(now - deskCache.at) > 60000) try { deskCache = { at: now, v: await deskCall(env, { op: 'public' }) }; } catch (e) { console.error('desk error', e.name); }
  return deskCache.v;
}
const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
async function sameKey(a, b) { const [x, y] = await Promise.all([digest(a), digest(b)]); let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return d === 0; }
async function deskAdmin(req, bytes, env, reply, fail) {
  if (!env.DESK || !env.DESK_ADMIN_KEY) return fail(503, 'not_configured');
  if (env.DESK_ADMIN_KEY.length < 12) return fail(503, 'short_password');
  if (!await sameKey((req.headers.get('authorization') || '').replace(/^Bearer /, ''), encodeURIComponent(env.DESK_ADMIN_KEY))) return fail(401, 'password');
  let q; try { q = JSON.parse(new TextDecoder().decode(bytes)); } catch { return fail(400, 'bad_json'); }
  const s = v => typeof v === 'string' ? v.slice(0, 100) : undefined;
  const out = await deskCall(env, { op: 'admin', action: s(q?.action), id: typeof q?.id === 'string' ? q.id.slice(0, 600) : undefined, category: s(q?.category) });
  deskCache = { at: 0, v: null }; return reply(200, out);
}
async function chat(bytes, env, fetchImpl, now, reply, fail, ip) {
  let q; try { q = JSON.parse(new TextDecoder().decode(bytes)); } catch { return fail(400, 'bad_json'); }
  const question = Knowledge.mask(typeof q?.question === 'string' ? q.question.trim() : ''), prev = Knowledge.mask(typeof q?.prev === 'string' ? q.prev : '');
  if (!question) return fail(400, 'empty');
  const profile = cleanProfile(q.profile), today = new Date(now).toISOString().slice(0, 10);
  const docs = Knowledge.build({ rules: RULES, refunds: REFUNDS, benefits: DeskSync.merge(globalThis.BENEFITS_DB, await deskView(env, now)), calc: Calc3010, extra: [...REICHMAN.facts, ...SUBMIT.facts, ...MISSED.facts, ...FIND.facts] }, profile, today), found = Knowledge.find(question, prev, docs);
  const direct = Knowledge.direct(question, found, !!profile), plain = why => reply(200, { ok: true, by: 'rules', why, ...direct });
  if (direct.code !== 'facts') return plain('fixed');
  try {
    if (env.CHAT_BUDGET) { const b = env.CHAT_BUDGET, r = await b.get(b.idFromName('all')).fetch('https://budget/', { method: 'POST', body: JSON.stringify({ ip, now }) }); if ((await r.json()).ok !== true) return plain('busy'); }
  } catch (e) { console.error('budget error', e.name); return plain('offline'); }
  if (!/^[a-z0-9-]+$/.test(env.KOTAMA_SLUG || '') || !env.KOTAMA_RUNTIME_KEY || !env.KOTAMA_CHAT_AGENT) return plain('not_configured');
  try {
    const facts = found.map(d => ({ id: d.id, title: d.title, text: d.text, ...(d.mine ? { personal: d.mine } : {}), ...(d.unsure ? { note: 'דורש אימות מול אתר המילואים' } : {}) }));
    const body = { user_prompt: JSON.stringify({ question, previous_question: prev, facts }), timeout: 30 }, t0 = Date.now();
    let out = await runAgent(env, env.KOTAMA_CHAT_AGENT, body, fetchImpl, CHAT_WAIT);
    // לפעמים המודל מחזיר תשובה ריקה. מנסים פעם אחת נוספת, רק אם נשאר זמן
    const left = CHAT_WAIT - (Date.now() - t0);
    if (!out && left > 9000) out = await runAgent(env, env.KOTAMA_CHAT_AGENT, body, fetchImpl, left);
    const v = Knowledge.verify(out, found);
    if (!v.ok) console.warn('answer rejected', v.why);
    return v.ok ? reply(200, { ok: true, by: 'kotama', code: 'facts', answer: v.answer, used: v.used }) : plain('check_' + v.why);
  } catch (e) { console.error('kotama error', e.name); return plain('offline'); }
}

export async function handle(req, env, { ip = 'unknown', fetchImpl = fetch, now = Date.now() } = {}) {
  const origin = req.headers.get('origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const okOrigin = allowed.includes(origin);
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin', ...(okOrigin ? { 'access-control-allow-origin': origin } : {}) };
  const reply = (status, body) => new Response(body === null ? null : JSON.stringify(body), { status, headers });
  const fail = (status, code) => reply(status, { ok: false, code, periods: [], warnings: [] });

  const path = new URL(req.url).pathname;
  if (!['/read-form', '/chat', '/desk', '/desk/admin'].includes(path)) return fail(404, 'not_found');
  if (!okOrigin) return fail(403, 'origin');
  if (req.method === 'OPTIONS') { headers['access-control-allow-methods'] = 'GET, POST'; headers['access-control-allow-headers'] = 'content-type, authorization'; return reply(204, null); }
  if (path === '/desk') { if (req.method !== 'GET') return fail(405, 'method'); const v = await deskView(env, now); return v ? reply(200, v) : fail(503, 'not_configured'); }
  if (req.method !== 'POST') return fail(405, 'method');
  if (limited(ip, now, path)) return fail(429, 'rate_limited');
  const bytes = await readBody(req);
  if (!bytes) return fail(413, 'too_big');
  if (path === '/chat') return bytes.length > 8192 ? fail(413, 'too_big') : chat(bytes, env, fetchImpl, now, reply, fail, ip);
  if (path === '/desk/admin') return bytes.length > 2048 ? fail(413, 'too_big') : deskAdmin(req, bytes, env, reply, fail);
  const mime = imageType(bytes);
  if (!mime) return fail(415, 'bad_type');
  if (!/^[a-z0-9-]+$/.test(env.KOTAMA_SLUG || '') || !env.KOTAMA_RUNTIME_KEY || !env.KOTAMA_AGENT) return fail(503, 'not_configured');
  try {
    const out = await runAgent(env, env.KOTAMA_AGENT, { user_prompt: 'קרא את הטופס המצורף והחזר JSON בלבד.', files_input: [{ type: 'image', data: toBase64(bytes), mime_type: mime }], timeout: 40 }, fetchImpl, 45000);
    if (out === undefined) return fail(502, 'reader_failed');
    return reply(200, FormReader.clean(out, new Date(now).toISOString().slice(0, 10)));
  } catch (e) { console.error('kotama error', e.name); return fail(502, 'reader_failed'); }
}
export default {
  fetch: (req, env) => handle(req, env, { ip: req.headers.get('cf-connecting-ip') || 'unknown' }),
  scheduled: (event, env, ctx) => ctx.waitUntil(deskCall(env, { op: 'tick' }))
};
