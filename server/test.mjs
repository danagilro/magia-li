// הרצה: node server/test.mjs
import assert from 'node:assert';
import { handle } from './handler.mjs';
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
console.log(`\n${n} קבוצות בדיקה עברו`);
