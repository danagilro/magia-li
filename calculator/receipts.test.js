// node calculator/receipts.test.js
const assert = require('node:assert'), DB = require('../data/refunds-2026.js'), R = require('./receipts.js');
const T = '2026-12-24', ev = (id, amount, date, a, t = T) => R.evaluate(id, { amount, date }, a, DB, t);
const is = (r, verdict, amount) => { assert.equal(r.verdict, verdict, JSON.stringify(r)); if (amount !== undefined) assert.equal(r.amount, amount, JSON.stringify(r)); return r; };
const pet = { over_service: true, tier: 'a', days: 30, unitDays: 6 };
let n = 0; const test = (name, f) => { f(); n++; console.log('✓', name); };

test('פנסיון: תעריף, תקרת חודש ותקרת שנה', () => {
  is(ev('pets', 480, '2026-08-01', pet), 'apply', 480); is(ev('pets', 900, '2026-08-01', pet), 'apply', 600);
  is(ev('pets', 4000, '2026-08-01', { ...pet, unitDays: 25 }), 'apply', 2000); is(ev('pets', 20000, '2026-08-01', { ...pet, unitDays: 200 }), 'apply', 6000);
  is(ev('pets', 480, '2026-08-01', { ...pet, tier: 'b' }), 'no'); is(ev('pets', 480, '2026-08-01', { ...pet, days: 9 }), 'no'); is(ev('pets', 480, '2026-08-01', { ...pet, over_service: false }), 'no');
});
test('תקופת המלחמה: צו 8, מערך לוחם ומועד אחרון', () => {
  const a = { over_service: true, tzav8: true, combat: true, unitDays: 6 };
  const r = is(ev('pets', 600, '2025-12-31', a), 'apply', 600); assert.equal(r.deadline, '2026-12-31'); assert.equal(r.days_left, 7);
  is(ev('pets', 600, '2025-06-01', { ...a, combat: false }), 'no'); is(ev('pets', 600, '2025-06-01', a, '2027-01-01'), 'late'); is(ev('pets', 600, '2023-10-06', a), 'period');
});
test('2026: שנה ממועד האירוע', () => { assert.equal(ev('pets', 1, '2026-03-05', pet).deadline, '2027-03-05'); is(ev('pets', 480, '2026-03-05', pet, '2027-03-05'), 'apply'); is(ev('pets', 480, '2026-03-05', pet, '2027-03-06'), 'late'); });
test('בייביסיטר לפי מדרג, וקרוב משפחה', () => {
  const a = { over_service: true, streak: true, kid14: true, relative: false, tier: 'c', unitDays: 10 };
  is(ev('babysitter', 1500, '2026-05-01', a), 'apply', 800); is(ev('babysitter', 9000, '2026-05-01', { ...a, unitDays: 60 }), 'apply', 2000); is(ev('babysitter', 9000, '2026-05-01', { ...a, tier: 'a+', unitDays: 30 }), 'apply', 2000);
  is(ev('babysitter', 1500, '2026-05-01', { ...a, relative: true }), 'no');
});
test('קייטנה', () => { const a = { tier: 'b', days: 25, campDays: true, campKids: 3 }; is(ev('camps', 5000, '2026-08-01', a), 'apply', 1000); is(ev('camps', 5000, '2026-08-01', { ...a, campKids: 6 }), 'apply', 1300); is(ev('camps', 5000, '2026-08-01', { ...a, tier: 'c' }), 'no'); is(ev('camps', 900, '2023-12-01', a), 'period'); });
test('תיקון בבית, רכב, ציוד, מעבר וכביש 6', () => {
  is(ev('home', 700, '2026-05-01', { over_home: true, streak: true, tier: 'd' }), 'apply', 250); is(ev('home', 2000, '2024-05-01', { over_home: true, tzav8: true, combat: true }), 'apply', 1500); is(ev('home', 2000, '2024-05-01', { over_home: true, tzav8: true, combat: false }), 'apply', 500);
  is(ev('car', 650, '2026-05-01', { over_service: true, tier: 'b', streak: true }), 'apply', 500); is(ev('gear', 3000, '2025-05-01', { over_service: true, tzav8: true }), 'apply', 2000); is(ev('gear', 3000, '2026-05-01', { over_service: true, days: 10 }), 'apply', 1000);
  is(ev('moving', 3000, '2026-05-01', { over_move: true, tier: 'a', days: 44 }), 'no'); is(ev('moving', 3000, '2026-05-01', { over_move: true, tier: 'a', days: 45 }), 'apply', 2500); is(ev('road6', 1000, '2026-05-01', { over_road: true, months: 2 }), 'apply', 600);
});
test('שיעורים פרטיים לפי שנת לימודים', () => {
  is(ev('tutoring', 5000, '2025-11-01', { student: true, syDays: 21, tier: 'b' }), 'apply', 2500); assert.equal(ev('tutoring', 5000, '2025-11-01', {}).deadline, '2026-12-31');
  is(ev('tutoring', 5000, '2025-02-01', { student: true, tzav8: true, syDays: 100, combat: true }), 'apply', 3000); is(ev('tutoring', 5000, '2025-02-01', { student: true, tzav8: true, syDays: 99, combat: true }), 'apply', 2000); is(ev('tutoring', 500, '2026-10-02', {}), 'period');
});
test('טיפול: כמה מסלולים לקבלה אחת', () => {
  const a = { licensed: true, tier: 'a', days: 50, kids18: 0, sessions: 4, combat: true, tzDays: 130, days2025: 40 }, c = R.check('therapy', { amount: 1600, date: '2026-06-01' }, a, DB, T);
  assert.equal(c.next, null); assert.deepEqual(c.results.map(r => [r.id, r.verdict, r.amount]), [['mental', 'apply', 960], ['mental_war', 'apply', 960], ['emotional', 'apply', 1500], ['combined', 'apply', 1600]]);
  assert.equal(c.results[3].deadline, '2027-12-31'); assert.ok(c.results[2].notes.includes(DB.any_note)); assert.ok(!c.results[0].notes.includes(DB.any_note)); assert.deepEqual(c.results.map(r => r.verify), [false, true, true, true]); assert.equal(ev('emotional', 500, '2025-06-01', a).verify, false); is(ev('mental', 800, '2026-06-01', { ...a, sessions: 4 }), 'apply', 640); is(ev('mental', 90000, '2026-06-01', { ...a, sessions: 99, kids18: 4 }), 'apply', 5040); is(ev('mental', 800, '2025-06-01', a), 'period');
});
test('חסר פרט, "לא יודע/ת" ופסילה מוקדמת', () => { assert.deepEqual(ev('car', 300, '2026-05-01', {}).ask, ['over_service', 'tier', 'streak']); is(ev('car', 300, '2026-05-01', { over_service: true, tier: null, streak: true }), 'unsure'); is(ev('car', 300, '2026-05-01', { tier: null, streak: false }), 'no'); is(ev('car', 300, '2026-05-01', { streak: false }), 'no'); });
test('קלט לא תקין נזרק', () => { for (const [a, d] of [[0, '2026-05-01'], [-5, '2026-05-01'], ['x', '2026-05-01'], [10, '2026-02-30'], [10, '2026-12-25']]) assert.throws(() => ev('car', a, d, {})); });
test('זיהוי נושא מטקסט', () => {
  const top = (t, o) => R.classify(t, DB, o).topics[0];
  for (const [t, id] of [['שילמתי 600 על פנסיון לכלב', 'pets'], ['פנצ׳ר בדרך לבסיס', 'car'], ['פסיכולוג', 'therapy'], ['ייעוץ זוגי', 'couple'], ['קייטנת קיץ', 'camps'], ['הזמנתי אינסטלטור', 'home'], ['כביש 6', 'road6'], ['ביטלתי טיסה', 'trip'], ['נשבר לי הטלפון', 'gear'], ['הובלה לדירה', 'moving']]) assert.equal(top(t), id, t);
  assert.equal(top('טלפון: 03-5555555 סה"כ 50', { ocr: true }), undefined); const h = R.classify('מלון באילת חצי פנסיון', DB); assert.deepEqual(h, { topics: [], offer: 'חופשות' }); assert.deepEqual(R.classify('פלאפל', DB), { topics: [], offer: null });
});
test('קריאת סכום ותאריך מקבלה', () => {
  assert.deepEqual(R.parseReceipt('פנסיון הכלב השמח\nח.פ 512345678\nתאריך: 12/08/2026\nטלפון 03-5551234\n6 ימים x 80.00\nסה"כ לתשלום: 480.00', T), { amount: 480, date: '2026-08-12' });
  assert.deepEqual(R.parseReceipt('01.02.26\nסה״כ 1,250.50', T), { amount: 1250.5, date: '2026-02-01' }); assert.deepEqual(R.parseReceipt('שלום', T), { amount: null, date: null });
});
test('ספרות הכרטיס, מזומן ועודף לא נקראים כמחיר', () => {
  for (const [x, n] of [['סה"כ לתשלום: 480.00\nשולם בכרטיס אשראי 4580', 480], ['סה"כ 500\nויזה מסתיימת ב 7731', 500], ['סה"כ: 350.00\nשולם במזומן 400.00\nעודף 50.00', 350], ['סה"כ שולם באשראי 4580 סך 480.00', 480], ['שולם: 220', 220], ['אינסטלטור 300.00\nמזומן 400.00', 300], ['סה"כ לפני מע"מ 410.00\nמע"מ 70.00\nסה"כ 480.00', 480], ['שולם בכרטיס אשראי 4580', null]]) assert.equal(R.parseReceipt(x, T).amount, n, x);
});
test('כל מסלול, שאלה והודעה קיימים בנתונים', () => {
  for (const t of DB.topics) for (const r of t.routes) assert.ok(DB.rules[r], r);
  for (const [id, r] of Object.entries(DB.rules)) { assert.ok(DB.submit[r.submit]); for (const e of Object.values(r.eras)) for (const c of e.checks) { assert.ok(DB.questions[c.q], id + c.q); if ('min' in c || 'is' in c || c.in) assert.ok(DB.fails[c.q], id + ' ' + c.q); } }
});
test('סכום שלם בשורה עם מילה של אשראי', () => { const P = require('./receipts.js').parseReceipt, a = x => P(x + '\n12/03/2026', '2026-12-27').amount;
  assert.strictEqual(a('סה"כ לתשלום באשראי: 500 ₪'), 500); assert.strictEqual(a('סה"כ אשראי 250'), 250); assert.strictEqual(a('סה"כ לעסקה 320'), 320); assert.strictEqual(a('שולם באשראי 450'), 450); assert.strictEqual(a('סה"כ לתשלום כרטיס 4580'), null); assert.strictEqual(a('סה"כ 480.00 כרטיס 9999'), 480); });
console.log(n + ' קבוצות עברו');
