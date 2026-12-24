// הרצה: node server/desk.test.mjs
import assert from 'node:assert';
import { Desk, LIMITS } from './desk.mjs';
import * as R from './desk-rules.mjs';
import DeskSync from '../data/desk-sync.js';
import { handle } from './handler.mjs';
let n = 0; const t = async (name, f) => { await f(); n++; console.log('✓ ' + name); };
const PAGE = 'בית קפה לדוגמה. 20% הנחה למשרתי מילואים בכל התפריט, בהצגת תעודה. בתוקף עד 31.1.2027. לא כולל אלכוהול.', URL1 = 'https://cafe.example/miluim';
const offer = (o = {}) => ({ id: 'cafe_miluim', title: '20% הנחה בבית קפה', provider: 'קפה לדוגמה', category: 'אוכל', summary: '20% הנחה בכל התפריט.', eligibility: 'משרתי מילואים, בהצגת תעודה.', how_to_claim: 'מציגים תעודה.', min_days: null, audience: ['reservist'], valid_from: null, valid_until: '2027-01-31', source_url: URL1, quotes: ['20% הנחה למשרתי מילואים בכל התפריט'], status: 'new', ...o });
const good = { real: 'pass', for_reservists: 'pass', active: 'pass', terms_match: 'pass', safe: 'pass' };
const review = (o = {}) => ({ id: 'cafe_miluim', verdict: 'pass', checks: good, quotes: ['20% הנחה למשרתי מילואים בכל התפריט'], valid_until_in_source: '2027-01-31', reason: 'הכול מתאים.', ...o });
const run = (out, page = PAGE, url = URL1) => ({ status: 'completed', output: JSON.stringify(out), actions: [{ input: { arguments: { url } }, output: { result: JSON.stringify({ status: 'ok', url, text: page }) } }] });
function world({ runs = [], base = [], pages = {}, env = {} } = {}) {
  const m = new Map(), w = { now: Date.parse('2026-12-24T08:00:00Z'), starts: [], polls: 0, map: m, running: false, live: 0, most: 0 };
  const storage = { get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => m.delete(k), setAlarm: async a => { w.alarm = a; },
    list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).sort().map(([k, v]) => [k, structuredClone(v)])) };
  const fetchImpl = async (u, o = {}) => {
    if (!u.includes('.kotama.run/')) { const p = pages[u]; return p === undefined ? new Response('', { status: 403 }) : typeof p === 'number' ? new Response('', { status: p }) : new Response(p, { headers: { 'content-type': 'text/html' } }); }
    assert.strictEqual(o.headers['X-API-Key'], 'SECRET');
    if (u.endsWith('/run/start')) { if (w.startStatus) return new Response('', { status: w.startStatus }); w.starts.push({ agent: u.split('/agents/')[1].split('/')[0], prompt: JSON.parse(o.body).user_prompt }); await new Promise(r => setTimeout(r, 1)); return Response.json({ rid: 'r' + w.starts.length }); }
    if (u.endsWith('/cancel')) { w.cancelled = true; return Response.json({}); }
    const i = +u.match(/runs\/r(\d+)/)[1] - 1; w.polls++;
    if (u.endsWith('/status')) return Response.json({ status: w.running ? 'running' : runs[i]?.status || 'completed' });
    return Response.json(runs[i]);
  };
  w.make = () => new Desk({ storage }, { KOTAMA_SLUG: 'x', KOTAMA_RUNTIME_KEY: 'SECRET', KOTAMA_SCOUT_AGENT: 'scout', KOTAMA_CRITIC_AGENT: 'critic', ...env }, { fetchImpl, clock: () => w.now, base });
  w.desk = w.make(); w.call = async b => (await w.desk.fetch(new Request('https://d/', { method: 'POST', body: JSON.stringify(b) }))).json();
  w.tick = async (k = 1, step = 60e3) => { for (let i = 0; i < k; i++) { w.now += step; await w.call({ op: 'tick' }); } };
  w.admin = (action, a = {}) => w.call({ op: 'admin', action, ...a }); return w;
}
const S = list => run({ benefits: list }), C = (...r) => run({ reviews: r });

await t('הטבה שעברה שני סבבים מחכה לאדם, ולא מופיעה באתר לפני אישור', async () => {
  const w = world({ runs: [S([offer()]), C(review()), C(review())] }); await w.tick(6);
  assert.deepStrictEqual(w.starts.map(s => s.agent), ['scout', 'critic', 'critic']); assert.strictEqual((await w.call({ op: 'public' })).items.length, 0);
  const l = await w.admin('list'); assert.strictEqual(l.pending.length, 1); assert.strictEqual(l.pending[0].category, R.CATEGORY[l.pending[0].topic]);
  assert.strictEqual((await w.admin('approve', { id: 'cafe_miluim', category: 'המצאה' })).code, 'category');
  await w.admin('approve', { id: 'cafe_miluim', category: 'אוכל' }); const v = await w.call({ op: 'public' });
  assert.strictEqual(v.items.length, 1); assert(v.items[0].checks.length === 3 && v.items[0].checks.every(c => c.verdict === 'pass')); assert.strictEqual(v.items[0].checked_at, '2026-12-24');
  const db = DeskSync.merge({ benefits: [{ id: 'a' }] }, v); assert.deepStrictEqual(db.benefits.map(b => b.id), ['a', 'cafe_miluim']);
});
await t('המבקר לא מקבל את הסטטוס או את התחום של הסייר', async () => {
  const w = world({ runs: [S([offer()]), C(review()), C(review())] }); await w.tick(3); assert(!/"status"|"topic"|"audience"/.test(w.starts[1].prompt));
});
await t('כל אחת מאלה עוצרת הטבה', async () => {
  const bad = { 'מספר שלא בדף': [offer({ summary: '40% הנחה בכל התפריט.' }), review()], 'ציטוט מומצא': [offer({ quotes: ['ארוחה חינם לכל משרת מילואים'] }), review()], 'כתבה': [offer({ source_url: 'https://www.ynet.co.il/x' }), review(), 'https://www.ynet.co.il/x'],
    'פג תוקף': [offer({ valid_until: '2026-12-01' }), review({ valid_until_in_source: null })], 'תאריך שונה': [offer(), review({ valid_until_in_source: '2027-02-01' })], 'תנאי חסר': [offer(), review({ verdict: 'fail', checks: { ...good, terms_match: 'fail' } })],
    'בדיקה לא בטוחה': [offer(), review({ checks: { ...good, active: 'unsure' } })], 'ציטוט מבקר מומצא': [offer(), review({ quotes: ['מתנה למשרתי מילואים בכל סניף'] })], 'דף שלא נפתח': [offer(), review(), 'https://other.example/'], 'בלי תשובה': [offer(), review({ id: 'other' })] };
  for (const [name, [o, r, url]] of Object.entries(bad)) { const w = world({ runs: [S([o]), run({ reviews: [r] }, PAGE, url)] }); await w.tick(6); const l = await w.admin('list');
    assert.strictEqual(l.pending.length, 0, name); assert.strictEqual(l.rejected.length, 1, name); assert.strictEqual(w.starts.length, 2, name); }
});
await t('פיסוק ומעבר שורה לא פוסלים ציטוט, אבל מספר או מילה שונים כן', async () => {
  const p = 'המחיר כולל 25% הנחה (למעט מלון אחד - 15%), כולל מע"מ.\nלהזמנה למשרתי מילואים: 1.5% ועד 1,500 ₪';
  for (const q of ['25% הנחה (למעט מלון אחד – 15%), כולל מע״מ. להזמנה', 'למעט מלון אחד 15% כולל מעמ', 'ועד 1,500 ₪ '.padStart(30, ' ').replace(/^ +/, 'למשרתי מילואים: 1.5% ')]) assert(R.onPage(q, p), q);
  assert(R.onPage('הטבה למילואים עד 31.12.2026', 'הטבה למילואים עד 31.12.2026 10% הנחה')); assert(!R.onPage('הנחה למילואים 10 20 ימים', 'הנחה למילואים 1020 ימים'));
  for (const q of ['5% הנחה (למעט מלון אחד', '35% הנחה (למעט מלון אחד', 'למשרתי מילואים: 15% ועד', 'למשרתי מילואים: 1.5% ועד 1,50', 'כולל 25% הנחה לכל מלון']) assert(!R.onPage(q, p), q);
});
await t('הנחה בלי סכום לא עוברת, ותוכנית בלי מחיר כן', () => {
  assert(R.vague({ title: 'הנחות מועדון על אופניים', summary: 'תנאים והנחות בלעדיות.' })); assert(R.vague({ title: 'מחיר מיוחד למילואימניקים', summary: 'במלון.' }));
  assert(!R.vague({ title: 'ליווי אישי של מנטור', summary: 'פגישות אישיות.' })); assert(!R.vague({ title: 'הנחה בחנות', summary: '10% על הכול.' })); assert(!R.vague({ title: 'כניסה חינם', summary: 'בלי הנחה נוספת.' }));
});
await t('לבדוק שוב: הקישור חוזר לסייר, ועובר שוב שני סבבים', async () => {
  const w = world({ runs: [S([offer()]), C(review({ verdict: 'fail' })), S([offer()]), C(review()), C(review())] }); await w.tick(4); assert.strictEqual((await w.admin('list')).rejected.length, 1);
  const l = await w.admin('retry', { id: URL1 }); assert.deepStrictEqual([l.rejected.length, l.retry.length], [0, 1]); await w.admin('run'); await w.tick(5);
  assert.strictEqual(JSON.parse(w.starts[2].prompt).check[0].url, URL1); assert.strictEqual((await w.admin('list')).pending.length, 1); assert.strictEqual((await w.admin('retry', { id: 'x' })).code, 'not_found');
});
await t('נכשלה רק בסבב השני: לא עוברת', async () => {
  const w = world({ runs: [S([offer()]), C(review()), C(review({ verdict: 'unsure' }))] }); await w.tick(6); assert.strictEqual((await w.admin('list')).pending.length, 0);
});
await t('הטבה שכבר באתר או שנפסלה לא נבדקת שוב', async () => {
  let w = world({ base: [{ ...offer(), id: 'old', status: 'approved' }], runs: [S([offer({ source_url: 'https://www.cafe.example/miluim/' })])] }); await w.tick(4); assert.strictEqual(w.starts.length, 1);
  const no = C(review({ verdict: 'fail' })); w = world({ runs: [S([offer()]), no, S([offer()])] }); await w.tick(4); await w.tick(1, LIMITS.every); await w.tick(3); assert.deepStrictEqual(w.starts.map(s => s.agent), ['scout', 'critic', 'scout']);
});
await t('סבב כל 3 שעות, והתחומים מתחלפים', async () => {
  const w = world({ runs: Array(40).fill(S([])) }); await w.tick(12 * 24 * 2, 5 * 60e3); const topics = w.starts.map(s => JSON.parse(s.prompt).category);
  assert(topics.length >= 15 && topics.length <= 16, String(topics.length)); assert.strictEqual(new Set(topics.slice(0, 15)).size, 15);
});
await t('תקרה יומית של הרצות, גם כשהכול נכשל', async () => {
  const w = world({ runs: Array(200).fill({ status: 'completed', output: '' }) }); const e = LIMITS.every; LIMITS.every = 60e3; await w.tick(400, 60e3); LIMITS.every = e;
  assert.strictEqual(w.starts.length, LIMITS.runsDay);
});
await t('הסוכן לא ב-Prod, הרצה שנתקעה, ותשובה ריקה', async () => {
  let w = world(); w.startStatus = 404; await w.tick(2); assert.strictEqual((await w.admin('list')).error, 'agent_missing');
  w = world({ runs: [S([])] }); w.running = true; await w.tick(25); assert(w.cancelled); assert.strictEqual((await w.admin('list')).error, 'too_long'); assert.strictEqual(w.starts.length, 1);
  w = world({ runs: [run(null), S([offer()]), C(review()), C(review())] }); await w.tick(8); assert.strictEqual((await w.admin('list')).pending.length, 1);
});
await t('שני מעירים באותו רגע מפעילים הרצה אחת', async () => {
  const w = world({ runs: [S([])] }); w.running = true; await Promise.all([w.call({ op: 'tick' }), w.call({ op: 'tick' }), w.desk.alarm()]); assert.strictEqual(w.starts.length, 1);
});
await t('שרת שעלה מחדש באמצע ממשיך מאותה נקודה', async () => {
  const w = world({ runs: [S([offer()]), C(review()), C(review())] }); for (let i = 0; i < 6; i++) { w.desk = w.make(); await w.tick(); } assert.strictEqual((await w.admin('list')).pending.length, 1); assert.strictEqual(w.starts.length, 3);
});
const old = { ...offer(), id: 'cafe_miluim', type: 'private', status: 'approved', source_quote: '20% הנחה למשרתי מילואים בכל התפריט', checked_at: '2026-12-24' }, D = LIMITS.pageEvery;
await t('בדיקה יומית: דף תקין נשאר, גם כשיש תגיות באמצע הציטוט', async () => {
  const w = world({ base: [old], runs: Array(9).fill(S([])), pages: { [URL1]: '<p>20%&nbsp;הנחה <b>למשרתי</b> מילואים בכל התפריט</p>' } }); await w.tick(4); await w.tick(2, D); const v = await w.call({ op: 'public' });
  assert.strictEqual(v.desk.pages_ok, 1); assert.deepStrictEqual(v.hidden, []); assert(w.starts.every(s => s.agent === 'scout'));
});
const until = async (w, f) => { for (let i = 0; i < 12; i++) { await w.tick(1, D / 2); for (let j = 0; j < 5; j++) await w.tick(); if (await f()) return; } };
await t('הציטוט נעלם, ושני סבבים אומרים שההטבה הסתיימה: מוסתרת, ואפשר להחזיר', async () => {
  const pages = { [URL1]: `<p>${PAGE}</p>` }, end = C(review({ verdict: 'fail', checks: { ...good, active: 'fail' } })), runs = []; const w = world({ base: [old], pages, runs });
  const f = w.desk.start.bind(w.desk); w.desk.start = async j => { runs[w.starts.length] = j.phase === 'scout' ? S([]) : end; return f(j); };
  await w.tick(2); pages[URL1] = '<p>המבצע הסתיים</p>'; await until(w, async () => (await w.call({ op: 'public' })).hidden.length);
  const v = await w.call({ op: 'public' }); assert.deepStrictEqual(v.hidden, ['cafe_miluim']); assert.strictEqual(w.starts.filter(s => s.agent === 'critic').length, 2); assert.strictEqual(DeskSync.merge({ benefits: [old] }, v).benefits.length, 0);
  await w.admin('restore', { id: 'cafe_miluim' }); assert.deepStrictEqual((await w.call({ op: 'public' })).hidden, []);
});
await t('הדף השתנה אבל לא ברור מה: נשארת באתר ועוברת לאדם', async () => {
  const pages = { [URL1]: `<p>${PAGE}</p>` }, runs = [], w = world({ base: [old], pages, runs }), f = w.desk.start.bind(w.desk); w.desk.start = async j => { runs[w.starts.length] = j.phase === 'scout' ? S([]) : C(review({ verdict: 'unsure' })); return f(j); };
  await w.tick(2); pages[URL1] = '<p>דף חדש</p>'; await until(w, async () => (await w.admin('list')).attention.length); const l = await w.admin('list'); assert.strictEqual(l.attention.length, 1); assert.deepStrictEqual(l.hidden, []);
});
await t('דף שהוסר מוסתר אחרי פעמיים. אתר שחוסם אותנו לא נפגע', async () => {
  let w = world({ base: [old], runs: Array(20).fill(S([])), pages: { [URL1]: 404 } }); await w.tick(2); assert.deepStrictEqual((await w.call({ op: 'public' })).hidden, []); await until(w, async () => (await w.call({ op: 'public' })).hidden.length); assert.strictEqual((await w.call({ op: 'public' })).hidden.length, 1);
  w = world({ base: [old], runs: Array(40).fill(S([])) }); await until(w, () => false); const l = await w.admin('list'); assert.deepStrictEqual([l.hidden, l.attention.length, l.by_hand.length], [[], 0, 1]);
});
await t('הפעלה ידנית מוגבלת, והשהיה עוצרת', async () => {
  const w = world({ runs: Array(40).fill(S([])) }); await w.admin('pause'); await w.tick(5); assert.strictEqual(w.starts.length, 0);
  for (let i = 0; i < LIMITS.manualDay; i++) { assert.strictEqual((await w.admin('run')).ok, true); await w.tick(2); } assert.strictEqual((await w.admin('run')).code, 'daily_limit');
});
await t('פלט זדוני או פגום לא נכנס', () => {
  assert.strictEqual(R.cleanItem(offer({ id: '../x' }), 'אוכל'), null); assert.strictEqual(R.cleanItem(offer({ source_url: 'javascript:alert(1)' }), 'אוכל'), null); assert.strictEqual(R.cleanItem(offer({ title: { a: 1 } }), 'אוכל'), null);
  assert(!('x' in R.cleanItem(offer({ x: 1 }), 'אוכל'))); assert.deepStrictEqual(R.readRun({ output: 'שלום', actions: 'x' }), { answer: null, pages: {} });
});
await t('שרת: מסך האישור רק עם הסיסמה, והציבורי בלי פרטים פנימיים', async () => {
  const w = world({ runs: [S([offer()]), C(review()), C(review())] }); await w.tick(6);
  const env = { ALLOWED_ORIGINS: 'https://ok.example', DESK_ADMIN_KEY: 'סיסמה ארוכה מאוד 7', DESK: { idFromName: x => x, get: () => ({ fetch: (u, o) => w.desk.fetch(new Request(u, o)) }) } };
  const go = (path, o = {}, e = env, origin = 'https://ok.example') => handle(new Request('https://s' + path, { ...o, headers: { origin, ...o.headers } }), e, { ip: '7', now: w.now }), post = (key, body = { action: 'list' }) => ({ method: 'POST', body: JSON.stringify(body), headers: { authorization: 'Bearer ' + encodeURIComponent(key) } });
  assert.strictEqual((await go('/desk/admin', post('לא נכון'))).status, 401); assert.strictEqual((await go('/desk/admin', { method: 'POST', body: '{}' })).status, 401);
  assert.strictEqual((await go('/desk/admin', post('קצר'), { ...env, DESK_ADMIN_KEY: 'קצר' })).status, 503); assert.strictEqual((await go('/desk/admin', post(env.DESK_ADMIN_KEY), env, 'https://evil.example')).status, 403);
  const l = await (await go('/desk/admin', post(env.DESK_ADMIN_KEY))).json(); assert.strictEqual(l.pending.length, 1);
  const p = await (await go('/desk')).text(); assert(!/rejected|pending|cafe|קפה/.test(p)); assert.strictEqual((await go('/desk', { method: 'POST', body: '{}' })).status, 405);
  await go('/desk/admin', post(env.DESK_ADMIN_KEY, { action: 'approve', id: 'cafe_miluim', category: 'אוכל' })); assert.strictEqual((await (await go('/desk')).json()).items.length, 1);
  const c = await (await go('/chat', { method: 'POST', body: JSON.stringify({ question: 'יש הנחה בבית קפה?' }) })).json(); assert(c.used.includes('benefit-cafe_miluim'));
});
console.log(`\n${n} קבוצות בדיקה עברו`);
