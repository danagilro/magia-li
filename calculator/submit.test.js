// הרצה: node calculator/submit.test.js
const assert = require('node:assert'), S = require('./submit.js'), DB = require('../data/submit-2026.js'), R = require('../data/refunds-2026.js');
let n = 0; const t = (name, f) => { f(); n++; console.log('✓ ' + name); }, T = id => DB.topics.find(x => x.id === id), TODAY = '2026-12-24';
const sample = tp => { const v = { sf: '2026-06-01', st: '2026-07-20', amount: 480, role: 'אני משרת/ת המילואים' }; if (tp.warOnly) { v.sf = '2025-01-01'; v.st = '2025-04-01'; } for (const f of tp.fields || []) v[f.k] = f.type === 'pick' ? f.opts[0] : f.type === 'date' ? (f.k === 'to' ? '2026-06-20' : f.k === 'order' ? '2026-06-05' : '2026-06-10') : f.type === 'number' ? 4 : 'נזילה במטבח'; return v; };
t('לכל נושא יש טקסט שלם, בלי מקום ריק ובלי פרט שאסור לכתוב', () => { for (const tp of DB.topics.filter(x => !x.ext)) { const b = S.build(tp, sample(tp)); assert.deepStrictEqual(S.scan(b.text), [], tp.id + ': ' + b.text); assert(!/[{}\[\]]|undefined|NaN/.test(b.text + JSON.stringify(b.rows).slice(1, -1).replace(/[{}\[\]]/g, '')), tp.id); assert.strictEqual(b.rows[0].v, tp.s); } });
t('הבקשה לדוגמה תקינה בכל נושא', () => { for (const tp of DB.topics.filter(x => !x.ext)) assert.deepStrictEqual(S.check(tp, sample(tp), DB, TODAY).bad, [], tp.id); });
t('נושאי הערעור הם מהרשימה של הטופס', () => { for (const tp of DB.topics) assert(DB.appeal.subjects.includes(tp.appeal), tp.id); assert(DB.appeal.subjects.includes(DB.appeal.therapy)); });
t('המועדים זהים לכללים של בדיקת הקבלות', () => { for (const k of ['war_from', 'war_to', 'war_deadline', 'policy']) assert.strictEqual(DB[k], R[k], k); assert.strictEqual(DB.open, R.submit.general); assert.strictEqual(DB.therapy, R.submit.therapy); assert.strictEqual(DB.students, R.submit.students); });
t('מועד אחרון: עד סוף 2025 זה 31/12/2026, וב-2026 שנה מהאירוע', () => { assert.strictEqual(S.deadline('2024-02-29', DB), '2026-12-31'); assert.strictEqual(S.deadline('2025-12-31', DB), '2026-12-31'); assert.strictEqual(S.deadline('2026-01-01', DB), '2027-01-01'); assert.strictEqual(S.deadline('2023-10-06', DB), null); assert(S.check(T('home'), { date: '2024-01-01' }, DB, '2027-01-01').bad.some(x => x.includes('עבר'))); });
t('עוצרים לפני טעות', () => {
  const bad = (id, v, w, today = TODAY) => assert(S.check(T(id), v, DB, today).bad.some(x => x.includes(w)), id + ' ' + w);
  bad('home', { sf: '2026-06-01', st: '2026-06-20', date: '2026-07-01' }, 'מחוץ לימי השירות'); bad('idle', { sf: '2026-02-01', st: '2026-04-01' }, 'צו 8'); bad('idle', { sf: '2025-10-01', st: '2025-12-20' }, '30 ימים', '2026-01-05');
  bad('spouse_self', { got: 'לא' }, 'קודם'); bad('gear', { sf: '2026-06-20', st: '2026-06-01' }, 'לפני ההתחלה'); bad('road6', { date: '2026-06-20', to: '2026-06-01' }, 'תאריך הסיום'); bad('home', { date: '2023-01-01' }, '7.10.2023');
  const w = S.check(T('trip'), { date: '2026-08-20', order: '2026-08-01' }, DB, TODAY).warn; assert(w.some(x => x.includes('שבועיים'))); assert.strictEqual(S.check(T('trip'), { date: '2024-08-20', order: '2024-08-01' }, DB, TODAY).warn.length, 0);
});
t('מזהים פרטים שהטופס אוסר, ולא מסמנים סתם', () => {
  for (const [x, k] of [['שירתתי בגדוד 101', 'יחידה'], ['אני סרן במיל׳', 'דרגה'], ['רס״ן כהן', 'דרגה'], ['כלוחם בצוות', 'תפקיד'], ['הטלפון נפל בעזה', 'מיקום'], ['בזמן הלחימה', 'פעילות בלחימה'], ['ת״ז 123456789', 'תעודת זהות'], ['שילמתי ____ ₪', 'חסר']]) assert(S.scan(x).some(o => o.kind === k), x);
  for (const x of ['הטלפון נשבר כשהתיק נפל', 'שילמתי 1,250 ₪ לחשמלאי', 'נסעתי עם הילדים הביתה', 'שלושה כרטיסים', 'טלפון 0501234567']) assert.deepStrictEqual(S.scan(x), [], x);
});
t('קבצים: כמות, משקל, סוג, סיסמה ותעודות', () => {
  const f = (name, size = 1000, locked = false) => ({ name, size, locked }), F = l => S.files(l, DB);
  assert.deepStrictEqual(F([f('קבלה.pdf'), f('a.PNG')]), { bad: [], warn: [], total: 2000 }); assert(F(Array.from({ length: 11 }, (_, i) => f(i + '.pdf'))).bad.length === 1); assert(F([f('a.pdf', 6e6), f('b.pdf', 6e6)]).bad[0].includes('10MB'));
  assert(F([f('IMG.heic')]).bad[0].includes('צילום מסך')); assert(F([f('a.pdf', 9, true)]).bad[0].includes('סיסמה')); assert(F([f('a.jpg')]).bad.length === 0 && F([f('a.jpg')]).warn.length === 1); assert(F([f('תעודת זהות.pdf')]).warn.length === 1); assert(F([f('בלי סיומת')]).bad.length === 1);
  assert(S.isLocked('trailer << /Encrypt 12 0 R >>') && !S.isLocked('trailer << /Root 1 0 R >>'));
});
t('ערעור: 21 יום, כולל היום האחרון', () => { const v = { what: 'rejected', date: '2026-12-03', num: '12345678', subject: 'תקלות בית שוטפות', reason: 'dates', amount: '480' }, a = S.appeal(v, DB, TODAY); assert.strictEqual(a.route, 'appeal'); assert.strictEqual(a.deadline, TODAY); assert.strictEqual(a.left, 0); assert(a.text.includes('12345678') && a.text.includes('480 ₪')); assert.strictEqual(S.appeal({ ...v, date: '2026-12-02' }, DB, TODAY).route, 'late'); });
t('ערעור: השלמת מסמכים, טיפול רגשי, המתנה ואישור חלקי', () => {
  assert.strictEqual(S.appeal({ what: 'docs', subject: 'קייטנות' }, DB, TODAY).topic, 'camps'); assert.strictEqual(S.appeal({ what: 'rejected', date: '2026-12-20', subject: DB.appeal.therapy, reason: 'none' }, DB, TODAY).route, 'therapy');
  const w = S.appeal({ what: 'wait', date: '2026-12-20', subject: 'קייטנות' }, DB, TODAY); assert.strictEqual(w.due, '2027-01-18'); assert.strictEqual(w.over, false); assert(S.appeal({ what: 'wait', date: '2026-10-01', subject: 'קייטנות' }, DB, TODAY).over);
  const p = S.appeal({ what: 'partial', date: '2026-12-20', num: '12345678', subject: 'קייטנות', reason: 'days', amount: '500' }, DB, TODAY); assert(p.partial && p.text.includes('חלק מהבקשה'));
});
t('כל נוסחי הערעור נקיים מפרטים אסורים', () => { for (const what of ['rejected', 'partial']) for (const r of DB.appeal.reasons) { const a = S.appeal({ what, date: '2026-12-20', num: '12345678', subject: 'קייטנות', reason: r.k, amount: '500', more: 'היה קיץ' }, DB, TODAY); assert.deepStrictEqual(S.scan(a.text), [], a.text); } });
t('כל המכתבים מתמלאים, ושדה רשות ריק נעלם', () => { for (const l of DB.letters) { const v = Object.fromEntries(l.fields.map(f => [f[0], f[2] === 'date' ? '2026-06-01' : 'דנה'])), x = S.letter(l.id, v, DB); assert(!/[{}\[\]]|undefined/.test(x) && !/(?<!_)____(?!_)/.test(x), l.id); for (const m of l.body.matchAll(/\{(\w+)\}/g)) assert(l.fields.some(f => f[0] === m[1]), l.id + ' ' + m[1]); } assert(!S.letter('boss', { sf: '2026-06-01', name: 'א' }, DB).includes('ועד')); assert.strictEqual(DB.letters.length, 14); });
t('כל קישור למכתב קיים, וכל קבוצה מוכרת', () => { for (const x of DB.topics) { if (x.letter) assert(DB.letters.some(l => l.id === x.letter), x.id); assert(DB.groups.some(g => g[0] === x.g)); if (x.ext) assert(/^https:/.test(DB[x.ext])); } for (const l of DB.letters) assert(DB.letterGroups.some(g => g[0] === l.g)); });
t('סכום ותזכורת', () => { assert.strictEqual(S.amount('1,250.50 ₪'), 1250.5); for (const x of ['', '0', '-5', 'אבג', '1.234']) assert(isNaN(S.amount(x)), x); const i = S.ics('א, ב', '2026-12-31', 'ג', 'x'); assert(i.includes('DTSTART;VALUE=DATE:20261231') && i.includes('DTEND;VALUE=DATE:20270101') && i.includes('א\\, ב')); });
console.log(`\n${n} קבוצות בדיקה עברו`);
