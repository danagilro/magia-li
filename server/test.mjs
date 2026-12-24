// הרצה: node server/test.mjs
import assert from 'node:assert';
import { handle, ChatBudget, BUDGET } from './handler.mjs';
import F from '../calculator/form-reader.js';
const T = '2026-12-24', env = { KOTAMA_SLUG: 'x', KOTAMA_RUNTIME_KEY: 'SECRET', KOTAMA_AGENT: 'a', ALLOWED_ORIGINS: 'https://ok.example' };
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
let clock = 1e12, n = 0; const t = async (name, f) => { clock += 1e9; await f(); n++; console.log('✓ ' + name); };
const send = (over = {}, output = '{"ok":true,"periods":[{"from":"2026-02-01","to":"2026-02-20"}]}', status = 'completed') => {
  let sent; const p = handle(new Request('https://s/read-form', { method: 'POST', headers: { origin: 'https://ok.example' }, body: PNG, duplex: 'half', ...over }), over.env || env,
    { ip: '1', now: over.now || clock, fetchImpl: async (u, o) => { sent = { u, o }; return Response.json({ status, output }); } });
  return p.then(async r => ({ status: r.status, body: r.status === 204 ? null : await r.json(), sent, headers: r.headers }));
};
await t('פלט תקין עובר, ופרטים מזהים נזרקים', () => {
  const r = F.clean({ ok: true, name: 'ישראל', periods: [{ from: '2026-02-01', to: '2026-02-20', days: 20, tzav8: true, id: '123', unit: 'x' }] }, T);
  assert.deepStrictEqual(r, { ok: true, periods: [{ from: '2026-02-01', to: '2026-02-20', tzav8: true }], warnings: [] });
});
await t('אזהרות: ימים, חפיפה, ספק, עתיד, תאריך לא קיים', () => {
  const w = p => F.clean({ ok: true, periods: p }, T).warnings;
  assert.deepStrictEqual(w([{ from: '2026-02-01', to: '2026-02-20', days: 19 }]), ['days']);
  assert.deepStrictEqual(w([{ from: '2026-02-01', to: '2026-02-20' }, { from: '2026-02-20', to: '2026-02-25' }]), ['overlap']);
  assert.deepStrictEqual(w([{ from: '2026-02-01', to: '2026-02-20', sure: false }]), ['unsure']);
  assert.deepStrictEqual(w([{ from: '2026-12-20', to: '2027-01-02' }]), ['fix']);
  assert.deepStrictEqual(w([{ from: '2026-02-01', to: '2026-02-30' }]), ['fix']);
});
await t('פלט פגום לא עובר', () => {
  for (const x of [null, 'x', [], {}, { ok: 'true' }, { ok: true }, { ok: true, periods: [] }, { ok: true, periods: ['x', null] }]) assert.strictEqual(F.clean(x, T).ok, false);
});
await t('קריאת טקסט מהטופס: רק תאריכים, גם בסדר הפוך', () => {
  const x = F.fromText('אישור ימי שירות מילואים )3010(\nשם: ישראלה\n20/02/2026 01/02/2026\n‏10/05/2026 26/05/2026 | צו 8\nהונפק 01/12/2026', [{ text: '26/05/2026', confidence: 40 }], T);
  assert.deepStrictEqual(x.periods, [{ from: '2026-02-01', to: '2026-02-20', tzav8: null }, { from: '2026-05-10', to: '2026-05-26', tzav8: true }]); assert.deepStrictEqual(x.warnings, ['unsure']); assert(!JSON.stringify(x).includes('ישראלה'));
  assert.strictEqual(F.fromText('קבלה\nקפה 14', [], T).code, 'not_form'); assert.strictEqual(F.fromText('טופס 3010', [], T).code, 'no_periods');
});
await t('שרת: הצלחה, והמפתח לא דולף', async () => {
  const r = await send(); assert.strictEqual(r.status, 200); assert.strictEqual(r.body.periods.length, 1);
  assert.strictEqual(r.sent.o.headers['X-API-Key'], 'SECRET'); assert(!JSON.stringify([r.body, [...r.headers]]).includes('SECRET'));
  assert.strictEqual(JSON.parse(r.sent.o.body).files_input[0].mime_type, 'image/png');
});
await t('שרת: JSON בתוך גדר קוד נקרא, וטקסט חופשי נדחה', async () => {
  assert.strictEqual((await send({}, '```json\n{"ok":true,"periods":[{"from":"2026-02-01","to":"2026-02-02"}]}\n```')).body.ok, true);
  assert.strictEqual((await send({}, 'השם הוא ישראל')).body.code, 'bad_output');
});
await t('שרת: מקור זר, סוג קובץ, גודל, שיטה והרצה שנכשלה', async () => {
  const e = await send({ headers: { origin: 'https://evil.example' } }); assert.strictEqual(e.status, 403); assert.strictEqual(e.headers.get('access-control-allow-origin'), null); assert.strictEqual(e.sent, undefined);
  assert.strictEqual((await send({ body: new TextEncoder().encode('<svg/>') })).status, 415);
  assert.strictEqual((await send({ body: new Uint8Array(4 * 1024 * 1024 + 1) })).status, 413);
  assert.strictEqual((await send({ method: 'GET', body: undefined })).status, 405);
  assert.strictEqual((await send({ method: 'OPTIONS', body: undefined })).status, 204);
  assert.strictEqual((await send({}, '{}', 'error')).status, 502);
  assert.strictEqual((await send({ env: { ALLOWED_ORIGINS: 'https://ok.example' } })).status, 503);
});
await t('שרת: הגבלת קצב', async () => { let last; for (let i = 0; i < 11; i++) last = await send(); assert.strictEqual(last.status, 429); });
const chatSend = (body, output, e = {}) => { let sent; clock += 1e9; return handle(new Request('https://s/chat', { method: 'POST', headers: { origin: 'https://ok.example' }, body: JSON.stringify(body), duplex: 'half' }), { ...env, KOTAMA_CHAT_AGENT: 'mili', ...e }, { ip: '1', now: Date.parse('2026-12-24') + (clock % 1e7), fetchImpl: async (u, o) => { sent = { u, o }; if (output instanceof Error) throw output; return Response.json({ status: 'completed', output }); } }).then(async r => ({ status: r.status, body: await r.json(), sent })); };
await t('צ׳אט: תשובה מאומתת עוברת, והסוכן מקבל רק עובדות', async () => {
  const r = await chatSend({ question: 'איך מקבלים שובר נופש? ת.ז 123456789', profile: { days: 47, tier: 'a', name: 'ישראל' } }, { answer: 'שובר נופש מגיע מ-45 ימים.', used: ['vacation'] });
  assert.strictEqual(r.body.by, 'kotama'); assert(r.sent.u.includes('/agents/mili/run')); assert(!/123456789|ישראל"/.test(r.sent.o.body)); assert(!JSON.stringify(r.body).includes('SECRET'));
});
await t('צ׳אט: מספר מומצא, תקלה או שרת בלי מפתח חוזרים לתשובה מהכללים', async () => {
  const q = { question: 'איך מקבלים שובר נופש' };
  assert.deepStrictEqual((await chatSend(q, { answer: 'מגיע לך 9999 שקל', used: ['vacation'] })).body, { ok: true, by: 'rules', why: 'check_number', code: 'facts', used: ['vacation'] });
  assert.strictEqual((await chatSend(q, new Error('x'))).body.why, 'offline'); const no = await chatSend(q, {}, { KOTAMA_CHAT_AGENT: '' }); assert.strictEqual(no.body.by, 'rules'); assert.strictEqual(no.sent, undefined);
});
await t('צ׳אט: מצוקה ושאלה זרה לא נשלחות ל-AI, וקלט פגום נדחה', async () => {
  const c = await chatSend({ question: 'אני לא רוצה לחיות' }, {}); assert.strictEqual(c.body.code, 'crisis'); assert.strictEqual(c.sent, undefined);
  const u = await chatSend({ question: 'ספר לי בדיחה' }, {}); assert.strictEqual(u.body.code, 'unknown'); assert.strictEqual(u.sent, undefined);
  assert.strictEqual((await chatSend({}, {})).status, 400); assert.strictEqual((await chatSend({ question: 'x'.repeat(9000) }, {})).status, 413);
});
await t('מונה הצ׳אט: לכל כתובת, ליום, ושומר על הסך גם אחרי הפעלה מחדש', async () => {
  const mem = new Map(), storage = { get: async k => mem.get(k), put: async (k, v) => { mem.set(k, v); } }; let b = new ChatBudget({ storage }), now = Date.parse('2026-12-24T10:00:00Z');
  const hit = async ip => (await (await b.fetch(new Request('https://b/', { method: 'POST', body: JSON.stringify({ ip, now }) }))).json()).ok;
  for (let i = 0; i < BUDGET.ipMinute; i++) assert(await hit('a')); assert(!await hit('a')); assert(await hit('b')); now += 60000; assert(await hit('a'));
  mem.set('total', { day: '2026-12-24', n: BUDGET.day }); b = new ChatBudget({ storage }); assert(!await hit('c')); now += 864e5; assert(await hit('c'));
  const bind = ok => ({ idFromName: x => x, get: () => ({ fetch: async () => { if (ok === null) throw new Error('x'); return Response.json({ ok }); } }) }), q = { question: 'איך מקבלים שובר נופש' };
  for (const [ok, why] of [[false, 'busy'], [null, 'offline']]) { const r = await chatSend(q, {}, { CHAT_BUDGET: bind(ok) }); assert.strictEqual(r.body.why, why); assert.strictEqual(r.sent, undefined); }
});
await t('צ׳אט: תשובה ריקה מקבלת ניסיון אחד נוסף בלבד', async () => {
  for (const [outs, by, calls] of [[['', '{"answer":"שובר נופש מגיע מ-45 ימים.","used":["vacation"]}'], 'kotama', 2], [['', '', ''], 'rules', 2]]) { let c = 0; clock += 1e9;
    const r = await handle(new Request('https://s/chat', { method: 'POST', headers: { origin: 'https://ok.example' }, body: JSON.stringify({ question: 'איך מקבלים שובר נופש' }), duplex: 'half' }), { ...env, KOTAMA_CHAT_AGENT: 'mili' }, { ip: '9', now: clock, fetchImpl: async () => Response.json({ status: 'completed', output: outs[c++] }) });
    assert.strictEqual((await r.json()).by, by); assert.strictEqual(c, calls); }
});
console.log(`\n${n} קבוצות בדיקה עברו`);
