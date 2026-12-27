// בדיקות המחשבון. הרצה: node calculator/test.js
// המספרים חושבו ביד מתוך המקורות הרשמיים, ולא הועתקו מפלט המנוע.
const assert = require('assert');
const R = require('../data/rules-2026.js');
const { calculate, summarize } = require('./engine.js');
const run = i => calculate(i, R), amt = (i, id) => { const x = run(i).items.find(y => y.id === id); return x ? x.amount : undefined; };
let n = 0; const t = (name, f) => { f(); n++; console.log('✓ ' + name); };

t('תגמול נוסף: כל גבול', () => {
  for (const [d, a] of [[9.5, undefined], [10, 1452], [14.5, 1452], [15, 2904], [19.5, 2904], [20, 4356], [36.5, 4356], [37, 5808], [200, 5808]]) assert.strictEqual(amt({ days: d, tier: 'a' }, 'additional'), a, 'days ' + d);
});
t('הוצאות אישיות 266: רק 5–9.5 ברצף', () => {
  assert.strictEqual(amt({ days: 5 }, 'small_expenses'), 266); assert.strictEqual(amt({ days: 10 }, 'small_expenses'), undefined);
  assert.strictEqual(amt({ periods: [{ from: '2026-01-01', to: '2026-01-03' }, { from: '2026-02-01', to: '2026-02-03' }] }, 'small_expenses'), undefined);
});
t('תגמול מיוחד: 31, 32, 60, 61', () => {
  assert.strictEqual(amt({ days: 31, tier: 'b' }, 'special_flat'), undefined); assert.strictEqual(amt({ days: 32, tier: 'b' }, 'special_flat'), 133.33);
  assert.strictEqual(amt({ days: 60, tier: 'b' }, 'special_flat'), 3866.57); assert.strictEqual(amt({ days: 60, tier: 'b' }, 'special_tier'), undefined);
  assert.strictEqual(amt({ days: 61, tier: 'b' }, 'special_tier'), 86);
});
t('ימי צו 8 קודמים: כל יום ב-2026 משולם פעם אחת בלבד', () => {
  assert.strictEqual(amt({ days: 20, tier: 'a+', prevTzav8Days: 60 }, 'special_prev'), 20 * 133);
  assert.strictEqual(amt({ days: 20, tier: 'a+', prevTzav8Days: 50 }, 'special_prev'), 10 * 133);
  assert.strictEqual(amt({ days: 20, tier: 'a+', prevTzav8Days: 40 }, 'special_prev'), undefined);
  assert.strictEqual(amt({ days: 70, tier: 'a+', prevTzav8Days: 100 }, 'special_prev'), 60 * 133);
  assert.strictEqual(amt({ days: 70, tier: 'a+', prevTzav8Days: 100 }, 'special_flat'), undefined);
  assert.strictEqual(amt({ days: 70, tier: 'a+', prevTzav8Days: 100 }, 'special_tier'), 10 * 133);
});
t('ימים 32–60 עם ימי צו 8 קודמים: הסכום הנמוך, והגבוה כאפשרות', () => {
  const g = i => run(i).items.find(x => x.id === 'special_prev');
  let p = g({ days: 47, tier: 'a', prevTzav8Days: 120 }); assert.strictEqual(p.amount, 47 * 113); assert.strictEqual(p.amount_max, 5636.28);
  assert.strictEqual(amt({ days: 47, tier: 'a', prevTzav8Days: 120 }, 'special_flat'), undefined);
  // 20 ימים קודמים: ימים 32–40 בסכום אחיד, ימים 41–47 מעבר ל-60
  p = g({ days: 47, tier: 'c', prevTzav8Days: 20 }); assert.strictEqual(p.amount, 7 * 60); assert.strictEqual(p.amount_max, 933.31);
  assert.strictEqual(amt({ days: 47, tier: 'c', prevTzav8Days: 20 }, 'special_flat'), 1199.97);
  assert.strictEqual(g({ days: 47, tier: 'a+', prevTzav8Days: 120 }).amount_max, null);
  assert.strictEqual(amt({ days: 47, tier: 'a' }, 'special_flat'), 2133.28); assert.strictEqual(g({ days: 47, tier: 'a' }), undefined);
  assert.strictEqual(g({ days: 47, prevTzav8Days: 120 }).amount, null);
});
t('הוצאות אישיות ומשפחה', () => {
  const p = run({ days: 50, tier: 'a+' }).items.find(i => i.id === 'personal'); assert.strictEqual(p.amount, 460); assert.strictEqual(p.amount_max, 920);
  assert.strictEqual(amt({ days: 39, tier: 'a+' }, 'personal'), undefined);
  assert.strictEqual(amt({ days: 50, tier: 'c', childrenAges: [13] }, 'family'), 600); assert.strictEqual(amt({ days: 50, tier: 'c', childrenAges: [14] }, 'family'), undefined);
});
t('תוספת כלכלת הבית: 45 ימים, רק א+ עד ב', () => {
  assert.strictEqual(amt({ days: 44, tier: 'a' }, 'home_extra'), undefined); assert.strictEqual(amt({ days: 45, tier: 'a' }, 'home_extra'), 1065); assert.strictEqual(amt({ days: 90, tier: 'c' }, 'home_extra'), undefined);
});
t('מענק קייטנות וצהרונים: ילד עד 16, 5 ימים בקיץ, ומעמד פעיל', () => {
  const g = (periods, ages = [8], more = {}) => run({ tier: 'c', childrenAges: ages, periods, ...more }).items.find(x => x.id === 'summer_camp'), spring = { from: '2026-03-01', to: '2026-03-20' }, five = { from: '2026-07-01', to: '2026-07-05' };
  assert.strictEqual(g([spring, five]).amount, 1500); assert.strictEqual(g([spring, five]).kind, 'cash');
  assert.strictEqual(g([spring, { from: '2026-07-01', to: '2026-07-04' }]), undefined); assert.strictEqual(g([spring, five], [16]), undefined); assert.strictEqual(g([spring, five], []), undefined);
  assert.strictEqual(g([{ from: '2026-08-01', to: '2026-08-25' }]).kind, 'refund');      // המכסה הושלמה רק אחרי יוני: לא נכנס לסכום
  assert.strictEqual(g([{ from: '2026-08-01', to: '2026-08-10' }]), undefined);
  const short = [{ from: '2026-03-01', to: '2026-03-15' }, { from: '2026-08-27', to: '2026-08-31' }]; assert.strictEqual(g(short).kind, 'refund'); assert.strictEqual(g(short, [8], { combat: true }).kind, 'cash');
  assert.strictEqual(run({ days: 47, tier: 'a', childrenAges: [8] }).items.find(x => x.id === 'summer_camp').kind, 'refund');
});
t('ארנק פייטר: מדרגות ותקרה', () => {
  assert.strictEqual(amt({ days: 10, tier: 'a+' }, 'fighter'), 450); assert.strictEqual(amt({ days: 45, tier: 'a+' }, 'fighter'), 3150);
  assert.strictEqual(amt({ days: 46, tier: 'a+' }, 'fighter'), 3220); assert.strictEqual(amt({ days: 100, tier: 'b' }, 'fighter'), 3250); assert.strictEqual(amt({ days: 50, tier: 'd' }, 'fighter'), undefined);
});
t('שובר נופש: הסכום ביום 60 שווה לתקרה שפורסמה', () => {
  for (const k of ['child', 'no_child']) for (const x of R.tiers) assert.strictEqual(amt({ days: 60, tier: x, childrenAges: k === 'child' ? [5] : [] }, 'vacation'), R.vacation[k][x][2], k + x);
});
t('נקודות זיכוי: כל הטבלה של רשות המסים, ורק ללוחמים', () => {
  const T = [[29, 0], [30, .5], [39, .5], [40, .75], [49, .75], [50, 1], [54, 1], [55, 1.25], [60, 1.5], [65, 1.75], [70, 2], [75, 2.25], [80, 2.5], [85, 2.75], [90, 3], [95, 3.25], [100, 3.5], [105, 3.75], [109, 3.75], [110, 4], [300, 4]];
  for (const [d, p] of T) { const x = run({ days: d, combat: true }).items.find(i => i.id === 'tax'); assert.strictEqual(x ? x.points : 0, p, 'days ' + d); }
  assert.strictEqual(amt({ days: 100 }, 'tax'), undefined);
});
t('ביטוח לאומי: ימי השלמה מול הטבלה הרשמית', () => {
  // שורת 120 בטבלה הרשמית (122) סותרת את כלל השארית (120.4), ולכן לא נכללת
  for (const [d, x] of [[7, 0], [20, 1], [22, .4], [33, 2], [44, .8], [60, 1.6], [75, 2], [80, 1.2], [90, 1], [100, .8], [140, 0], [160, 1]]) assert.strictEqual(run({ days: d, gross3m: 30000 }).salary.extra_days, x, 'days ' + d);
});
t('ביטוח לאומי: מינימום, מקסימום ושכר ממוצע', () => {
  assert.strictEqual(run({ days: 7, gross3m: 0 }).salary.daily, 328.76); assert.strictEqual(run({ days: 7, gross3m: 900000 }).salary.daily, 1730.33); assert.strictEqual(run({ days: 7, gross3m: 45000 }).salary.amount, 3500);
});
t('תקופות: חפיפה, גבול שנה ורצף', () => {
  const s = summarize([{ from: '2025-12-30', to: '2026-01-05', tzav8: true }, { from: '2026-01-04', to: '2026-01-10' }], 2026);
  assert.strictEqual(s.days, 10); assert.strictEqual(s.streak, 10); assert.strictEqual(s.prev, 2);
});
t('בלי מדרג: לא ממציאים סכום', () => {
  const r = run({ days: 70, combat: true }); assert.deepStrictEqual(r.missing, ['tier']); assert.strictEqual(r.items.find(i => i.id === 'fighter').amount, null);
});
t('קלט שגוי נדחה', () => {
  for (const bad of [{ days: -1 }, { days: 400 }, { days: 'abc' }, { days: 10, tier: 'z' }, { periods: [{ from: '2026-02-30', to: '2026-03-01' }] }, { periods: [{ from: '2026-03-02', to: '2026-03-01' }] }]) assert.throws(() => run(bad));
});
t('שכר לימוד: עד סוף 2025 רק צו 8. בייביסיטר: תקרה לכל חודש', () => {
  const p = t8 => ({ student: true, tier: 'a', periods: [{ from: '2025-11-01', to: '2025-12-10', tzav8: t8 }, { from: '2026-01-01', to: '2026-01-15', tzav8: false }] });
  assert.strictEqual(amt(p(false), 'tuition'), undefined); assert.strictEqual(amt(p(true), 'tuition'), 85); assert.strictEqual(amt(p(false), 'tutoring'), 3000);
  const b = (from, to) => amt({ tier: 'a+', childrenAges: [3], periods: [{ from, to }] }, 'babysitter'); assert.strictEqual(b('2026-01-01', '2026-01-31'), 2000); assert.strictEqual(b('2026-01-17', '2026-02-16'), 3100); assert.strictEqual(b('2026-01-01', '2026-01-12'), 1200); assert.strictEqual(b('2026-01-01', '2026-06-30'), 8000);
});
t('טופס 3010: שנה בשתי ספרות, צו שגרה, וטווח הדוח בכותרת', () => {
  const F = require('./form-reader.js'), r = F.fromText('טופס 3010\nלתקופה 01/01/2026 עד 30/06/2026\n04.01.26 10.01.26 צו 8\n01.03.2026-05.03.2026 צו שגרה', [], '2026-12-27'); assert.deepStrictEqual(r.periods, [{ from: '2026-01-04', to: '2026-01-10', tzav8: true }, { from: '2026-03-01', to: '2026-03-05', tzav8: false }]);
  const one = F.fromText('טופס 3010\nתקופה 01/01/2026 עד 31/12/2026\n04/01/2026 23/01/2026 20 שגרה', [], '2026-12-27'); assert.deepStrictEqual(one.periods, [{ from: '2026-01-04', to: '2026-01-23', tzav8: false }]);
  assert.strictEqual(F.fromText('טופס 3010\nתקופה 04/01/2026 עד 23/01/2026', [], '2026-12-27').periods.length, 1);
});
t('כותרת עם טווח בלי המילה תקופה, ותקופה בתוך תקופה', () => { const F = require('./form-reader.js'), p = x => F.fromText('טופס 3010\n' + x, [], '2026-12-27').periods.length;
  assert.strictEqual(p('מ-01/01/2026 עד 30/11/2026\n04/01/2026 23/01/2026 20 שגרה'), 1); assert.strictEqual(p('01/01/2026 30/01/2026 30 צו 8\n04/01/2026 23/01/2026 20 שגרה'), 2); assert.strictEqual(p('01/01/2026 30/01/2026\n04/01/2026 23/01/2026'), 2); });
console.log(`\n${n} קבוצות בדיקה עברו`);
