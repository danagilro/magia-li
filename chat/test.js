// הרצה: node chat/test.js
const assert = require('node:assert'), K = require('./knowledge.js'); require('../data/benefits.js');
const src = { rules: require('../data/rules-2026.js'), refunds: require('../data/refunds-2026.js'), benefits: globalThis.BENEFITS_DB, calc: require('../calculator/engine.js'), extra: [...require('../data/reichman-2027.js').facts, ...require('../data/submit-2026.js').facts, ...require('../data/missed-2026.js').facts, ...require('../data/find-2026.js').facts] };
const docs = K.build(src, null, '2026-12-24'), me = K.build(src, { days: 47, tier: 'a', combat: true, childrenAges: [3] }, '2026-12-24');
let n = 0; const t = (name, f) => { f(); n++; console.log('✓ ' + name); }, top = q => (K.find(q, null, docs)[0] || {}).id;
t('שאלות נפוצות מגיעות לעובדה הנכונה', () => {
  for (const [q, id] of Object.entries({ 'מה זה תגמול מיוחד?': 'special', 'יש החזר על בייביסיטר?': 'refund-babysitter', 'הכלב שלי היה בפנסיון': 'refund-pets', 'איך מקבלים שובר נופש': 'vacation', 'יש הנחה במלונות?': 'benefit-isrotel_miluim',
    'פיטרו אותי בזמן מילואים': 'dismissal', 'הנחה בארנונה': 'benefit-state-arnona', 'מתי נכנס התגמול הנוסף': 'additional', 'טיפול פסיכולוגי': 'refund-mental', 'כמה נקודות זיכוי מקבלים': 'tax', 'נולד לי תינוק': 'birth',
    'עד מתי מגישים קבלות מ-2024': 'deadlines', 'אני עצמאי, כמה ביטוח לאומי משלם': 'salary', 'ביטלתי טיסה בגלל צו 8': 'refund-trip', 'מה הגג של הארנק הדיגיטלי': 'fighter', 'נשבר לי הטלפון במילואים': 'refund-gear', 'כניסה למוזיאון': 'benefit-tamuseum_miluim' })) assert.strictEqual(top(q), id, q);
});
t('שאלות של סטודנטים ברייכמן', () => { for (const [q, id] of Object.entries({ 'פספסתי מבחן בגלל המילואים': 'exam', 'מגיע לי מועד מיוחד?': 'exam', 'אפשר להמיר ציון לעובר?': 'pass', 'לא הספקתי להגיש מטלה': 'work', 'באיזו קבוצת זכאות אני ברייכמן': 'groups', 'פטור מנקודות זכות': 'exempt' })) assert.strictEqual(top(q), 'runi-' + id, q + ' → ' + top(q)); });
t('הגשה, ערעור ומכתבים', () => { for (const [q, id] of Object.entries({ 'דחו לי את הבקשה לקרן הסיוע': 'appeal', 'איך מערערים על דחייה?': 'appeal', 'איך מגישים בקשה': 'how', 'איך מגישים בקשה לקרן הסיוע?': 'how', 'כמה קבצים אפשר לצרף לטופס': 'files', 'מתי עונים לי על הבקשה': 'wait', 'אפשר לכתוב באיזו יחידה שירתתי?': 'text', 'צריך מכתב מהמפקד': 'letters' })) assert.strictEqual(top(q), 'submit-' + id, q + ' → ' + top(q)); });
t('מה פספסתי', () => { for (const q of ['מה פספסתי מאז 2023?', 'שכחתי לבקש החזרים על המלחמה']) assert.strictEqual(top(q), 'missed', q + ' → ' + top(q)); assert.strictEqual(top('עד מתי מגישים קבלות מ-2023'), 'deadlines'); });
t('קבלות שאבדו', () => { for (const q of ['איבדתי את הקבלה', 'איך מוצאים קבלות ישנות?', 'אין לי קבלה', 'אין לי קבלות, מה עושים?', 'לא שמרתי את הקבלות']) assert.strictEqual(top(q), 'find', q + ' → ' + top(q)); });
t('מה שלא במאגר: מילי אומרת שאינה יודעת', () => { for (const q of ['מה מזג האוויר', 'ספר לי בדיחה', 'יש הנחה לסלולר?', 'מי ראש הממשלה', '???']) assert.strictEqual(K.direct(q, K.find(q, null, docs), false).code, 'unknown', q); });
t('"כמה מגיע לי": בלי ימים מבקשים ימים, ועם ימים מחזירים את החישוב', () => {
  assert.strictEqual(K.direct('כמה מגיע לי?', K.find('כמה מגיע לי?', null, docs), false).code, 'need_days');
  const f = K.find('כמה מגיע לי?', null, me); assert.strictEqual(f[0].id, 'mine'); assert(f[0].text.includes('11,026') || f[0].text.includes('11026'));
});
t('שאלת המשך נשענת על השאלה הקודמת', () => assert.strictEqual(K.find('ומה צריך לצרף?', 'יש החזר על בייביסיטר?', docs)[0].id, 'refund-babysitter'));
t('מצוקה: תמיד קווי עזרה, בלי AI', () => { for (const q of ['אני לא רוצה לחיות', 'חושב להתאבד', 'נמאס לי מהחיים', 'אני חושב לשים לזה סוף', 'אין לי כוח יותר, אני מתפרק', 'I want to kill myself', "I don't want to live", 'עדיף שאמות', 'אני קורסת', 'אני רוצה למות', 'no reason to live', 'everyone is better off dead without me', "I can't go on", 'לא רוצה להתעורר יותר', 'רוצה להיעלם', 'אני לא מצליחה להמשיך', 'לא מסוגל להמשיך ככה', 'לא מסוגל להמשיך עם זה', 'אני קורס נפשית']) assert.strictEqual(K.direct(q, K.find(q, null, docs), true).code, 'crisis'); for (const q of ['יש החזר על בייביסיטר', 'הכלב שלי בעל חיים', 'אין לי כוח לבירוקרטיה', 'נמאס לי מהטפסים', 'לא מצליח להמשיך לשלב הבא', 'המכונה מתפרקת', 'השלמות לימודים אחרי מילואים', 'אני לא מצליח להמשיך עם הטופס', 'אני קורס כלכלה, מה מגיע לי', 'יש השתלמות או אי התאמה בשלמות הטופס', 'יש ביטוח חיים?']) assert(!K.crisis(q), q); });
t('"כמה מגיע לי" אחרי נושא אחר, ומספר ימים בתוך השאלה', () => {
  assert.strictEqual(K.direct('כמה מגיע לי?', K.find('כמה מגיע לי?', 'איך מקבלים שובר נופש', docs), false).code, 'need_days'); assert.strictEqual(K.find('כמה מגיע לי?', 'כמה נקודות זיכוי מקבלים', me)[0].id, 'mine');
  assert.strictEqual(K.find('כמה מגיע לי על זה?', 'יש החזר על בייביסיטר?', docs)[0].id, 'refund-babysitter');
  assert.strictEqual(K.direct('כמה אני מקבל על 40 ימי מילואים?', K.find('כמה אני מקבל על 40 ימי מילואים?', null, docs), false).code, 'need_days');
});
t('"כמה מגיע לי" עם פרטים על מי ששואל: סכום כולל, ולא נושא', () => {
  for (const q of ['כמה כסף מגיע לי אם עשיתי 45 ימי מילואים ואני לוחם?', 'כמה מגיע ללוחם שעשה 60 ימים?', 'אני סטודנט ועשיתי 50 ימי מילואים, כמה מגיע לי?', 'יש לי 2 ילדים ועשיתי 50 ימים, מה מגיע לי?', 'עשיתי 45 ימי מילואים, כמה כסף אני אמור לקבל?', 'כמה זה יוצא 45 ימי מילואים?', 'אילו זכויות יש לי?', 'כמה משלמים על מילואים?']) {
    assert.strictEqual(K.direct(q, K.find(q, null, docs), false).code, 'need_days', q); assert.strictEqual(K.find(q, null, me)[0].id, 'mine', q); }
  for (const [q, id] of Object.entries({ 'כמה מגיע לי על טיפול נפשי ללוחם?': 'refund-mental_war', 'כמה מגיע לי על בייביסיטר?': 'refund-babysitter', 'כמה מגיע לי על הילדים אם עשיתי 45 ימים?': 'family', 'מה מגיע לסטודנט?': 'tuition', 'מה מגיע לי אם ילדתי?': 'birth', 'הבוס לא משלם לי על המילואים': 'salary' })) assert.strictEqual(K.find(q, null, docs)[0].id, id, q);
});
t('זכויות בעבודה וקייטנות', () => {
  for (const [q, id] of Object.entries({ 'המעסיק פיטר אותי שבועיים אחרי שחזרתי ממילואים, זה חוקי?': 'dismissal', 'כמה ימי היעדרות מהעבודה מגיעים לאשתי?': 'spouse_days', 'מגיע לי מענק קייטנות?': 'summer_camp', 'איך מקבלים החזר על קייטנה?': 'refund-camps' })) assert.strictEqual(K.find(q, null, docs)[0].id, id, q);
  assert(K.find('פיטרו אותי בזמן מילואים', null, docs).some(d => d.id === 'benefit-state-legal'));
  const s = docs.find(d => d.id === 'spouse_days').text; for (const x of ['31 עד 60: 2', '61 עד 90: 4', '91 עד 120: 6', '121 ומעלה: 8']) assert(s.includes(x), x);
});
t('נקודות זיכוי: השווי חייב להתאים למספר הנקודות', () => {
  const x = docs.filter(d => d.id === 'tax'), v = answer => K.verify({ answer, used: ['tax'] }, x);
  assert.strictEqual(v('מגיעות 0.75 נקודות זיכוי במס, ששוויין 2,904 ₪ לשנה.').why, 'points'); assert(v('מגיעות 0.75 נקודות זיכוי במס, ששוות 2,178 ₪.').ok); assert(v('מגיעות 0.75 נקודות. שווי נקודה 2,904 ₪.').ok);
  assert.strictEqual(v('לא מצאתי בעובדות מידע על זה.').answer, 'לא מצאתי מידע על זה.');
  for (const [a, b] of [['לפי העובדות, ללוחמים יש נקודות.', 'ללוחמים יש נקודות.'], ['0.75 נקודות שוות 2,178 ₪, לפי העובדה הזאת מדובר בלוחמים.', '0.75 נקודות שוות 2,178 ₪, מדובר בלוחמים.'], ['הן ניתנות ללוחמים לפי העובדות.', 'הן ניתנות ללוחמים.'], ['בהתאם לעובדות שקיבלתי, זה ללוחמים.', 'זה ללוחמים.'], ['אישה עובדת מקבלת לפי העובדה שהיא שכירה.', 'אישה עובדת מקבלת לפי העובדה שהיא שכירה.']]) assert.strictEqual(v(a).answer, b);
});
t('בדיקת התשובה: מספר, קישור או מקור שלא נשלחו נדחים', () => {
  const f = K.find('איך מקבלים שובר נופש', null, me), ok = a => K.verify({ answer: a, used: ['vacation'] }, f);
  assert(ok('שובר נופש מגיע מ-45 ימים. לפי הפרטים שלך כ-3,055 ₪.').ok);
  assert.strictEqual(ok('מגיע לך 9,999 ₪').why, 'number'); assert.strictEqual(ok('פרטים ב-https://evil.example').why, 'link');
  assert.strictEqual(K.verify({ answer: 'כן', used: ['x'] }, f).why, 'used'); assert.strictEqual(K.verify({ answer: 'כן', used: [] }, f).why, 'used');
  for (const x of [null, 'טקסט', {}, { answer: 5 }]) assert.strictEqual(K.verify(x, f).ok, false);
});
t('פרטים מזהים מוסתרים, ותאריכים וסכומים נשארים', () => { assert.strictEqual(K.mask('ת.ז 123456789 טל 050-1234567 a@b.co'), 'ת.ז [מספר] טל [מספר] [מייל]'); assert.strictEqual(K.mask('שילמתי 1,600 ב-2026-06-03'), 'שילמתי 1,600 ב-2026-06-03'); });
t('לכל עובדה יש מקור, תאריך בדיקה וטקסט תקין', () => { for (const d of docs) { assert(/^https:/.test(d.source), d.id); assert(d.checked && d.text.length > 20, d.id); assert(!/undefined|null|NaN|\[object/.test(d.text), d.id); } assert.strictEqual(new Set(docs.map(d => d.id)).size, docs.length); });
console.log(`\n${n} קבוצות בדיקה עברו`);
