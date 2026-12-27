// הרצה: node calculator/semester.test.js
const assert = require('node:assert'), S = require('./semester.js'), R = require('../data/reichman-2027.js');
let n = 0; const t = (name, f) => { f(); n++; console.log('✓ ' + name); }, T = '2026-12-24';
const C = (name, o = {}) => ({ name, credits: 4, ...o }), P = (periods, courses = [], o = {}) => S.plan({ semester: 'a', periods, courses, ...o }, R, T), run = (from, days) => ({ from, to: S.add(from, days - 1) });
t('קבוצות: גבולות 10, 21 ו-35, ומה חסר לקבוצה הבאה', () => {
  for (const [d, g, next] of [[9, 0, 1], [10, 1, 11], [20, 1, 1], [21, 2, 14], [34, 2, 1], [35, 3, null]]) { const p = P([run('2026-12-01', d)]); assert.strictEqual(p.group, g, d); assert.strictEqual(p.next ? p.next.days : null, next, d); }
  assert.strictEqual(P([run('2026-12-01', 5)], [], { long300: true }).group, 4);
});
t('ימים מחוץ לסמסטר לא נספרים, וחפיפה נספרת פעם אחת', () => { assert.strictEqual(P([{ from: '2026-10-01', to: '2026-10-20' }]).days, 3); assert.strictEqual(P([run('2026-12-01', 10), run('2026-12-05', 10)]).days, 14); });
t('60 ימים לפני הסמסטר, או 35 בשנה: קבוצה 2', () => { assert.strictEqual(P([run('2026-08-01', 60)]).group, 2); assert.strictEqual(P([run('2026-08-01', 59)]).group, 0); assert.strictEqual(P([run('2026-12-01', 20), run('2027-04-01', 15)]).group, 2); });
t('שני המועדים בשירות: מועד מיוחד, ובקשה תוך שבועיים', () => { const e = P([run('2027-01-25', 30)], [C('x', { a: '2027-02-01', b: '2027-02-20' })]).courses[0].exam; assert.strictEqual(e.status, 'special'); assert.strictEqual(e.by, '2027-03-09'); });
t('מועד אחד בשירות: ניגשים לשני', () => { const e = P([run('2027-01-28', 8)], [C('x', { a: '2027-02-01', b: '2027-02-25' })]).courses[0].exam; assert.strictEqual(e.status, 'moved'); assert(e.acts[0].includes('מועד ב׳')); });
t('פחות מ-4 ימים אחרי השחרור: רק אחרי 4 ימי שירות ברצף', () => {
  const s = (len, gap) => P([run('2027-01-10', len)], [C('x', { a: S.add('2027-01-10', len - 1 + gap), b: '2027-02-25' })]).courses[0].exam.dates[0].blocked;
  assert.strictEqual(s(4, 3), 'after'); assert.strictEqual(s(4, 4), null); assert.strictEqual(s(3, 1), null);
});
t('שירות ארוך בלי התנגשות: אפשרות למועד נוסף', () => { assert.strictEqual(P([run('2026-11-01', 10)], [C('x', { a: '2027-02-01', b: '2027-02-20' })]).courses[0].exam.status, 'choice'); assert.strictEqual(P([run('2026-11-01', 9)], [C('x', { a: '2027-02-01', b: '2027-02-20' })]).courses[0].exam.status, 'ok'); });
t('מטלות: דחייה, ופטור רק מעל 14 ימים', () => { const w = d => P([run('2026-12-01', d)], [C('x', { due: '2026-12-05' })]).courses[0].work.status; assert.strictEqual(w(14), 'delay'); assert.strictEqual(w(15), 'exempt'); });
const G = [C('א', { grade: 60 }), C('ב', { grade: 70, credits: 2 }), C('ג', { grade: 90 }), C('ד', { grade: 95 }), C('ה', { grade: 50 }), C('ו', { grade: 75 })];
t('המרה ל"עובר": הצירוף הטוב ביותר, רק מותרים', () => {
  const p = P([run('2026-12-01', 21)], G).convert; assert.strictEqual(p.quota, 2); assert.deepStrictEqual(p.pick, ['א', 'ב']); assert(p.after > p.before);
  assert(!P([run('2026-12-01', 35)], G).convert.pick.includes('ה')); assert.deepStrictEqual(P([run('2026-12-01', 20)], G).convert.pick, []);
  assert(!P([run('2026-12-01', 35)], G.map(c => c.name === 'א' ? { ...c, locked: true } : c)).convert.pick.includes('א'));
});
t('המרה: תקרת 5 קורסים ו-10% מהנקודות בתואר', () => {
  assert.strictEqual(P([run('2026-12-01', 35)], G, { usedCourses: 4 }).convert.pick.length, 1); assert.strictEqual(P([run('2026-12-01', 35)], G, { usedCourses: 5 }).convert.pick.length, 0);
  assert.strictEqual(P([run('2026-12-01', 35)], G, { degreeCredits: 120, usedCredits: 7 }).convert.pick.length, 1); assert.strictEqual(P([run('2026-12-01', 35)], G, { degreeCredits: 120, usedCredits: 12 }).convert.pick.length, 0);
});
t('המרה: ציונים גבוהים מהממוצע לא מומרים, וממוצע מצטבר נלקח בחשבון', () => {
  assert.deepStrictEqual(P([run('2026-12-01', 35)], [C('א', { grade: 90 }), C('ב', { grade: 90 })]).convert.pick, []);
  const p = P([run('2026-12-01', 35)], [C('א', { grade: 80 })], { avg: 85, avgCredits: 60 }).convert; assert.deepStrictEqual([p.before, p.after, p.pick[0]], [84.7, 85, 'א']);
});
t('לוח מבחנים מטקסט', () => {
  const r = S.parseSchedule('סטטיסטיקה א׳ 4 נ״ז מועד א׳ 01/02/2027 מועד ב׳ 25/02/2027\nיסודות המימון | 5 | 07.02.27 | 28.02.27 | 20.03.27\nסתם שורה\n12/02/2027');
  assert.strictEqual(r.length, 2); assert.deepStrictEqual(r[1], { name: 'יסודות המימון', credits: 5, a: '2027-02-07', b: '2027-02-28', c: '2027-03-20' }); assert.strictEqual(r[0].credits, 4); assert(r[0].name.startsWith('סטטיסטיקה'));
});
t('תוכנית לימוד: מהחזרה, לפי סדר הבחינות', () => { const s = P([run('2027-01-01', 20)], [C('ב', { a: '2027-02-10' }), C('א', { a: '2027-02-01' })]).study; assert.deepStrictEqual(s.map(x => [x.name, x.from, x.to]), [['א', '2027-01-21', '2027-01-31'], ['ב', '2027-02-02', '2027-02-09']]); });
t('מועדים שכבר עברו: לא ממליצים עליהם, ומסמנים שהמועד לבקשה עבר', () => {
  const p = P([run('2026-11-01', 20)], [C('x', { a: '2026-11-15', b: '2026-12-20' }), C('y', { due: '2026-11-10' })]), e = p.courses[0].exam; assert(e.late && e.dates[1].past); assert(!e.acts.some(a => a.startsWith('לגשת'))); assert(e.acts[0].includes('כבר היה')); assert(p.deadlines.every(d => d.late));
  const f = P([run('2027-01-28', 8)], [C('x', { a: '2027-02-01', b: '2027-02-25' })]); assert.strictEqual(f.courses[0].exam.late, false); assert(f.deadlines.every(d => !d.late));
});
t('מטלה בשירות של 13 ימים: מזכירים גם את סעיף 12 הימים', () => { const w = d => P([run('2026-12-20', d)], [C('x', { due: '2026-12-22' })]).courses[0].work.text; assert(w(13).includes('12 ימים')); assert(!w(12).includes('12 ימים')); });
t('סטטיסטיקה 1 וסטטיסטיקה 2 הם שני קורסים', () => { const r = S.parseSchedule('סטטיסטיקה 1 01/02/2027\nסטטיסטיקה 2 05/02/2027\nמימון 3 09/02/2027'); assert.deepStrictEqual(r.map(c => [c.name, c.credits]), [['סטטיסטיקה 1', null], ['סטטיסטיקה 2', null], ['מימון', 3]]); });
t('קלט פגום נדחה', () => { assert.throws(() => P([{ from: '2027-02-30', to: '2027-03-01' }])); assert.throws(() => P([{ from: '2027-02-10', to: '2027-02-01' }])); assert.throws(() => P([])); });
t('לוח עם מספר בשם ועמודת נ״ז, ושורה שנקראה משובש', () => {
  const p = x => S.parseSchedule(x).map(c => [c.name, c.credits, c.a]);
  assert.deepStrictEqual(p('סטטיסטיקה 1\t4\t01/02/2027\nסטטיסטיקה 2\t4\t08/02/2027'), [['סטטיסטיקה 1', 4, '2027-02-01'], ['סטטיסטיקה 2', 4, '2027-02-08']]);
  assert.deepStrictEqual(p('סטטיסטיקה 2 08/02/2027'), [['סטטיסטיקה 2', null, '2027-02-08']]); assert.deepStrictEqual(p('סדנה\t2\t08/02/2027'), [['סדנה', 2, '2027-02-08']]);
  const [c] = S.parseSchedule('סטטיסטיקה 2 /08/0272027 25/02/2027'); assert.deepStrictEqual([c.name, c.a, c.b, c.doubt], ['סטטיסטיקה 2', '', '', true]);
});
t('שני אירועים באותו שם מקבלים מזהים שונים ביומן', () => { const u = require('./agenda.js').ics([{ id: 'x', date: '2027-01-06', title: 'א' }, { id: 'x', date: '2027-02-01', title: 'א' }]).match(/UID:.*/g); assert.strictEqual(new Set(u).size, 2); });
console.log(`\n${n} קבוצות בדיקה עברו`);
