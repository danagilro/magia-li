// הידע של מילי לצ׳אט. קוד קבוע: בונה עובדות מקובצי הכללים, מוצא את אלה שמתאימות לשאלה, ובודק תשובות של AI.
// אותו קובץ רץ בדפדפן (תשובה ישירה) ובשרת (עובדות ל-Kotama ובדיקת הניסוח שחוזר).
(function (root) {
  const n = x => Number(x).toLocaleString('he-IL', { maximumFractionDigits: 2 }), ils = x => n(x) + ' ₪';
  const T = { 'a+': 'א+', a: 'א', b: 'ב', c: 'ג', d: 'ד', e: 'ה' };
  // מדרגים עם אותו ערך מופיעים יחד: "א+, א: 100 ₪; ב, ג: 80 ₪"
  const byTier = (t, f = ils) => { const g = []; for (const k of Object.keys(T)) { if (t[k] == null) continue; const v = f(t[k]), l = g[g.length - 1]; if (l && l.v === v) l.k.push(T[k]); else g.push({ v, k: [T[k]] }); } return g.map(x => `${x.k.join(', ')}: ${x.v}`).join('; '); };
  const date = s => s.split('-').reverse().map(Number).join('/');

  // ---------- עובדות ----------
  function stateDocs(R, F) {
    const d = [], add = (id, title, text, words, rule, extra) => d.push({ id, title, text, words, kind: 'state', source: R.sources[rule.source] || rule.source, checked: R.checked_at, unsure: rule.confidence !== 'official', ...extra });
    let r = R.additional;
    add('additional', 'תגמול נוסף', `תגמול שנתי שמשולם אוטומטית לחשבון, במאי בשנה שאחרי השירות. הסכום לפי מספר הימים בשנה: ${r.bands.map(b => `מ-${b.min} ימים ${ils(b.amount)}`).join(', ')}. הסכומים פורסמו לשירות 2025, והסכום לשירות 2026 עשוי להתעדכן.`, 'תגמול נוסף מענק שנתי מאי נכנס חשבון', r);
    r = R.small_expenses;
    add('small_expenses', 'השתתפות בהוצאות אישיות', `${ils(r.amount)} למי ששירת לפחות ${r.min_streak} ימים ברצף, ופחות מ-${r.below_days} ימים בשנה.`, 'הוצאות אישיות שירות קצר מעט ימים', r);
    r = R.special;
    add('special', 'תגמול מיוחד', `תשלום על כל יום מעבר ליום ה-${r.flat.after}. בימים ${r.flat.after + 1} עד ${r.flat.to}: ${ils(r.flat.per_day)} ליום. מהיום ה-${r.tier_after + 1}, ליום לפי מדרג היחידה: ${byTier(r.per_day)}. גם ימי צו 8 מ-7.10.2023 עד סוף 2025 נספרים ל-${r.tier_after} הימים. משולם אוטומטית, במאי בשנה שאחרי.`, 'תגמול מיוחד ליום לכל יום', { source: 'special', confidence: 'secondary' });
    r = R.personal;
    add('personal', 'מענק הוצאות אישיות', `למי שצבר לפחות ${r.min_days} ימים, כולל ימי צו 8 קודמים. הסכום לכל יום שמעבר ל-${r.after}, לפי מדרג: ${byTier(r.per_day)}. באתר המילואים כתוב במקום אחד "מהיום ה-31" ובמקום אחר "מהיום ה-41", לכן כדאי לוודא.`, 'מענק הוצאות אישיות', r);
    r = R.family;
    add('family', 'מענק משפחה מוגדל', `להורים לילד עד גיל ${r.child_under}, אחרי ${r.min_days} ימים במצטבר. הסכום לכל יום שמעבר ל-${r.after}, לפי מדרג: ${byTier(r.per_day)}.`, 'מענק משפחה הורים ילדים', r);
    r = R.home_base;
    const x = R.home_extra;
    add('home_base', 'מענק כלכלת הבית', `${ils(r.amount)} למי שיש לו מעמד "משרת מילואים פעיל": ${r.min_days} ימים, או ${r.min_days_combat} ללוחמים. מ-${x.min_days} ימים בשנה יש תוספת לפי מדרג: ${byTier(x.amount)}.`, 'כלכלת הבית משרת מילואים פעיל', r);
    r = R.summer_camp;
    add('summer_camp', 'מענק קייטנות וצהרונים', `${ils(r.amount)} לשנה למי שיש לו מעמד "משרת מילואים פעיל", ילד מתחת לגיל ${r.child_under}, ולפחות ${r.min_days} ימי שירות ביולי–אוגוסט. סכום אחד, בלי קשר למספר הילדים. משולם לחשבון הבנק, בלי קבלות. זה נפרד מהחזר הקייטנות של קרן הסיוע.`, 'קייטנה קייטנות צהרון צהרונים קיץ', r);
    r = R.work.dismissal;
    add('dismissal', 'הגנה מפיטורים בגלל מילואים', `בזמן שירות המילואים אסור לפטר בלי היתר של ועדת התעסוקה במשרד הביטחון. אחרי שירות של יותר מיומיים רצופים, האיסור נמשך עוד ${r.after_days} ימים מתום השירות. מי ששירת לפחות ${r.long_total} ימים בשנה, מתוכם לפחות ${r.long_streak} ברצף, מוגן ${r.long_after} ימים מתום השירות. גם הוצאה לחל״ת מוגבלת במשך ${r.long_after} ימים מתום השירות. מי שפוטרו יכולים לפנות לוועדת התעסוקה.`, 'פיטורים פיטרו פיטר פוטרתי מפטרים לפטר שימוע חלת חופשה ללא תשלום מעסיק בוס חוקי עבודה ועדת תעסוקה', r);
    r = R.work.spouse;
    add('spouse_days', 'ימי היעדרות מהעבודה לבן או בת הזוג', `בן או בת זוג שעובדים כשכירים, עם ילד מתחת לגיל ${r.child_under}, מקבלים ימי היעדרות בתשלום לפי ימי המילואים באותה שנה: ${r.bands.map(b => `${b.to ? `${b.from} עד ${b.to}` : `${b.from} ומעלה`}: ${b.days} ימים`).join(', ')}. עד ${r.bands[0].from - 1} ימי מילואים אין תוספת, ובמדרגה הראשונה נספרים רק רצפים של 5 ימים לפחות. זה על חשבון המעסיק, בנוסף לימי חופשה ומחלה, גם במשרה חלקית. מי שיש להם יותר מ-${r.half_over} ימי חופשה בשנה מקבלים מחצית. הימים לא עוברים לשנה הבאה. פונים למעסיק. יש זכאות גם במקרים נוספים, כמו טיפול בקרוב עם מוגבלות או בהורה חולה.`, 'היעדרות להיעדר חיסור בן זוג בת זוג אשתי בעלי אישה עבודה מעסיק ימי חופש', r);
    r = R.fighter;
    add('fighter', 'ארנק דיגיטלי (פייטר)', `כסף בארנק הדיגיטלי, מ-${r.min_days} ימים בשנה, במדרגים א+ עד ב. עד תקרה שנתית של: ${byTier(r.cap)}.`, 'ארנק דיגיטלי פייטר fighter כרטיס', r);
    r = R.vacation;
    add('vacation', 'שובר נופש', `שובר מ-${r.min_days} ימים בשנה. התקרה בלי ילדים עד גיל ${r.child_under}: ${byTier(r.no_child, v => ils(v[2]))}. עם ילדים: ${byTier(r.child, v => ils(v[2]))}. לתקרה מגיעים ב-${r.to} ימים.`, 'שובר נופש חופשה מלון ואוצר כאל', r);
    r = R.birth;
    add('birth', 'מענק הארכת חופשת לידה', `${ils(r.amount)} למי ששירת לפחות ${r.min_days} ימים, נולד לו ילד ב-2026, ובן או בת הזוג האריכו את החופשה ב-21 ימים לפחות. מגישים לקרן הסיוע.`, 'לידה תינוק חופשת לידה הריון ילדתי נולד נולדה', r);
    r = R.special_child;
    add('special_child', 'מענק משפחה מיוחדת', `${ils(r.amount)} למי ששירת לפחות ${r.min_days} ימים ויש לו ילד בחינוך מיוחד, או ילד שזכאי לגמלת ילד נכה. המענק משולם לחשבון הבנק, בלי קבלות.`, 'חינוך מיוחד ילד נכה צרכים מיוחדים', r);
    r = R.tuition;
    add('tuition', 'השתתפות בשכר לימוד תשפ״ו', `לסטודנטים ששירתו לפחות ${r.min_days} ימים בין ${date(r.from)} ל-${date(r.to)}. עד סוף 2025 נספרים רק ימי צו 8. אחוז המימון לפי מדרג: ${byTier(r.percent, v => v + '%')}. בקיזוז מלגות מהמדינה.`, 'שכר לימוד סטודנט תואר אוניברסיטה מכללה מימון', r);
    r = R.tax;
    add('tax', 'נקודות זיכוי במס', `ללוחמים, לפי ימי השירות ב-2026: ${r.bands.map(b => `מ-${b.min} ימים ${b.points === 1 ? 'נקודה אחת, ששווה' : b.points + ' נקודות, ששוות'} ${ils(b.points * r.point_value)}`).join('; ')}. מעבר לזה עוד ${r.extra_points} על כל ${r.extra_every} ימים נוספים, עד ${r.max_points} נקודות. שווי נקודה אחת שלמה: ${ils(r.point_value)} בשנה. ניתנות בשנת המס 2027. שכירים מצרפים אישור מצה״ל לטופס 101, ועצמאים לדוח השנתי.`, 'מס נקודות זיכוי טופס 101 מס הכנסה החזר מס', r, { point: r.point_value });
    r = R.btl;
    add('salary', 'תגמול מביטוח לאומי במקום השכר', `ביטוח לאומי משלם לפי השכר ב-3 החודשים שלפני השירות, חלקי ${r.divisor}. המינימום הוא ${ils(r.min_day)} ליום והמקסימום ${ils(r.max_day)} ליום. זה מחליף את השכר, ולא מתווסף אליו.`, 'ביטוח לאומי משכורת שכר מעסיק תגמולי מילואים תלוש עצמאי בוס מעביד', r);
    d.push({ id: 'thresholds', title: 'ספי הימים ב-2026', kind: 'state', source: R.sources.policy, checked: R.checked_at, words: 'כמה ימים צריך סף עוד ימים שווה מדרגה',
      text: `${R.additional.bands.map(b => b.min).join(', ')} ימים: מדרגות התגמול הנוסף. ${R.fighter.min_days} ימים: ארנק דיגיטלי. ${R.special.flat.after + 1} ימים: תגמול מיוחד על כל יום. ${R.vacation.min_days} ימים: שובר נופש. ${R.mental.min_days} ימים: החזר על טיפול נפשי. ${R.special.tier_after + 1} ימים: תגמול מיוחד לפי מדרג.` });
    d.push({ id: 'deadlines', title: 'מועדי הגשה לקרן הסיוע', kind: 'refund', source: F.page, checked: F.checked_at, action: 'receipts', words: 'עד מתי מועד אחרון להגיש הגשה דדליין קבלות 2023 2024 2025',
      text: `על רוב ההוצאות מ-${date(F.war_from)} עד סוף 2025 מגישים עד ${date(F.war_deadline)}. על הוצאה מ-2026 מגישים עד שנה מההוצאה. מענק משולב, רגשי או זוגי: עד ${date(F.rules.combined.eras.any.deadline)}.` });
    d.push({ id: 'tier', title: 'מדרג הפעילות של היחידה', kind: 'state', source: R.sources.policy, checked: R.checked_at, words: 'מדרג יחידה דרג מה זה מדרג איזה מדרג',
      text: 'המדרג קובע חלק גדול מהסכומים. א+ גדודים לוחמים, א חטיבות, ב אוגדות, ג הגמ״ר, ד הדרכה ואבטחה, ה פיקודים ומטות. לבירור המדרג שלך: מוקד 1111, שלוחה 4 ואז 1.' });
    return d;
  }
  // מילים שאנשים כותבים ולא מופיעות בכללים
  const MORE = { gear: 'נשבר נהרס אבד נגנב נזק', babysitter: 'אישה אשתי בעלי לבד ילדים עזרה שמירה', trip: 'טיסה חופשה בוטלה ביטלנו', tutoring: 'סטודנט לימודים השלמה מבחן', home: 'בית תקלה תיקון', pets: 'כלב חתול', mental: 'פסיכולוגי חרדה פוסט טראומה', emotional: 'רגשי פסיכולוגי', road6: 'נסיעות כביש אגרה', moving: 'הובלה דירה' };
  const MORE_B = { 'state-legal': 'פיטרו פיטורים פוטרתי עורך דין מעסיק עבודה', 'state-scholarships': 'סטודנט מלגה לימודים', 'state-family-talks': 'אישה אשתי בעלי בן זוג משפחה ילדים', 'tau_miluim_taasfz': 'סטודנט מבחן מועד תל אביב', 'huji_miluim_taasfz': 'סטודנט מבחן מועד ירושלים עברית' };
  function refundDocs(F, questions) {
    const cap = p => p.type === 'flat' ? (p.capCombat ? `עד ${ils(p.capCombat[0])} ללוחמים ועד ${ils(p.capCombat[1])} לאחרים` : typeof p.cap === 'object' ? `התקרה לפי מדרג: ${byTier(p.cap)}` : `עד ${ils(p.cap)}`)
      : p.type === 'perUnit' ? `${typeof p.rate === 'object' ? 'לפי מדרג ' + byTier(p.rate) : 'עד ' + ils(p.rate)} ${p.unit === 'months' ? 'לחודש' : 'ליום'}${typeof p.yearCap === 'number' ? `, עד ${ils(p.yearCap)} לשנה` : ''}`
        : p.type === 'camps' ? `${ils(p.first)} לילד הראשון ו-${ils(p.next)} לכל ילד נוסף, עד ${typeof p.cap === 'object' ? byTier(p.cap) : ils(p.cap)}` : `80% מהעלות, עד ${ils(p.per)} למפגש`;
    const need = c => c.min != null ? ({ days: `${c.min} ימי שירות ב-2026`, tzDays: `${c.min} ימי צו 8 עד סוף 2025`, days2025: `${c.min} ימי צו 8 ב-2025`, syDays: `${c.min} ימי שירות באותה שנת לימודים` })[c.q]
      : c.in ? (c.in.length < 6 ? 'מדרגים ' + c.in.map(t => T[t]).join(', ') : null) : ({ streak: 'לפחות 10 ימים ברצף', tzav8: 'שירות בצו 8', combat: 'מערך הלוחם', kid14: 'ילד עד גיל 14', relative: 'לא תשלום לקרוב משפחה', licensed: 'מטפל/ת עם רישיון', student: 'סטודנטים', campDays: '21 ימי שירות ביולי–אוגוסט או 3 ימים בחופשת חג', over_service: 'ההוצאה בזמן השירות', over_home: 'ההזמנה והתשלום בזמן השירות', over_move: 'המעבר, ההזמנה והתשלום בזמן השירות', over_road: 'נסיעות לשירות או ממנו', over_trip: 'ביטול בגלל השירות בלי החזר מלא', notice: 'הצו הגיע פחות משבועיים מראש, אחרי ההזמנה', before: 'ההזמנה נעשתה לפני הצו' })[c.q];
    const label = { y2026: 'הוצאה ב-2026', war: 'הוצאה מ-7.10.2023 עד סוף 2025', any: 'שירות עד סוף 2025', sy26: 'שנת הלימודים תשפ״ו', syWar: 'שנות הלימודים הקודמות' };
    return Object.entries(F.rules).map(([id, r]) => ({ id: 'refund-' + id, title: 'החזר: ' + r.title, kind: 'refund', source: F.page, checked: F.checked_at, action: 'receipts',
      words: 'החזר קבלה ' + F.topics.filter(t => t.routes.includes(id)).flatMap(t => [t.title, ...t.words, ...(t.noOcr || [])]).join(' ') + ' ' + (MORE[id] || ''),
      text: Object.entries(r.eras).map(([k, e]) => { const c = e.checks.filter(c => c.is !== undefined || c.min > 1 || c.in).map(need).filter(Boolean);
        return `${label[k]}: ${cap(e.pay)}.${c.length ? ` תנאים: ${c.join('; ')}.` : ''}${k === 'y2026' || k === 'sy26' ? ' מגישים עד שנה מההוצאה.' : ` מגישים עד ${date(e.deadline || F.war_deadline)}.`}`; }).join(' ') + ` לצרף: ${r.docs.join('; ')}.` }));
  }
  const benefitDocs = B => B.benefits.filter(b => b.status === 'approved' && b.source_url).map(b => ({ id: 'benefit-' + b.id, title: b.title, kind: 'benefit', source: b.source_url, checked: b.checked_at, action: 'benefits', until: b.valid_until,
    words: 'הטבה הנחה ' + [b.category, b.provider, MORE_B[b.id]].join(' '), text: [b.summary, b.eligibility && 'למי: ' + b.eligibility, b.how_to_claim && 'איך: ' + b.how_to_claim, b.valid_until && 'בתוקף עד ' + date(b.valid_until) + '.'].filter(Boolean).join(' ') }));

  function build({ rules, refunds, benefits, calc, extra = [] }, profile, today) {
    const docs = [...stateDocs(rules, refunds), ...refundDocs(refunds), ...benefitDocs(benefits).filter(b => !b.until || b.until >= today), ...extra];
    if (!profile || !(profile.days > 0)) return docs;
    const res = calc.calculate(profile, rules), alias = { special_flat: 'special', special_tier: 'special', special_prev: 'special', home_extra: 'home_base' };
    for (const i of res.items) { const id = alias[i.id] || i.id, doc = docs.find(d => d.id === id); if (!doc) continue;
      const a = i.amount == null ? 'הסכום תלוי במדרג היחידה, שעוד לא ציינת' : i.kind === 'percent' ? `עד ${i.amount}%` : (i.kind === 'refund' ? 'עד ' : 'כ-') + ils(Math.round(i.amount));
      doc.mine = (doc.mine ? doc.mine + ' ' : 'לפי הפרטים שלך: ') + `${i.title}, ${a}.`; }
    const top = res.items.filter(i => i.kind === 'cash' && i.amount).sort((a, b) => b.amount - a.amount);
    docs.push({ id: 'mine', title: 'הסיכום שלך', kind: 'mine', source: rules.sources.policy, checked: rules.checked_at, words: '', action: 'dash',
      text: `לפי ${n(res.days)} ימים ב-2026: כ-${ils(Math.round(res.totals.cash))} לחשבון, ועוד כ-${ils(Math.round(res.totals.wallet))} בארנק ובשוברים.${res.missing.length ? ' זה חלקי, כי עוד לא ציינת מדרג יחידה.' : ''}${top.length ? ' בתוך זה: ' + top.map(i => `${i.title} ${ils(Math.round(i.amount))}`).join(', ') + '.' : ''}` });
    return docs;
  }

  // ---------- חיפוש ----------
  const STOP = new Set('אני אנחנו את אתה אתם הוא היא זה זו זאת של על עם אל או גם כי אם לא כן יש אין מה מי איך למה מתי איפה האם כמה לי לך לנו שלי שלך אפשר צריך צריכה רוצה יכול יכולה מגיע מגיעה מגיעות מקבל מקבלת מקבלים לקבל קיבלתי אקבל בשביל כדי היה הייתי עושה עושים לעשות מילואים מילואימניק מילואימניקים שירתתי שירות משרת משרתי כסף הזכות זכויות מילי היי שלום תודה בבקשה עוד רק כל יותר ימים ימי יום שנה 2026 בזמן אחרי לפני עשיתי שילמתי תגידי ספרי איזה אילו משהו ב ל מ ה ו ש כ'.split(' '));
  // מילים כלליות מדי: לא מספיקות לבד כדי לבחור תשובה
  const WEAK = new Set(['הנח', 'הטב', 'החזר', 'קבל', 'מענק', 'תגמול', 'מיוחד', 'נוספ', 'קורה', 'מתאימ', 'עזר']);
  const norm = s => String(s || '').toLowerCase().replace(/[\u0591-\u05c7\u200e\u200f\u202a-\u202e]/g, '').replace(/[׳״"'’‘“”`]/g, '').replace(/[^\p{L}\p{N}+%]+/gu, ' ').trim();
  const fin = w => w.replace(/[ךםןףץ]$/, c => ({ ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' })[c]);
  // לכל מילה: הצורה עצמה, ובלי אותיות שימוש בהתחלה
  const forms = w => { const o = [w]; let s = w; for (let i = 0; i < 2 && /^[והבלכמש]/.test(s) && s.length > 3; i++) { s = s.slice(1); o.push(s); } return o.map(fin).map(stem); };
  const stem = w => { const s = w.replace(/(יות|ימ|ית|ות|ה|ת|י)$/, ''); return s.length >= 3 ? s : w; };
  const same = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && Math.abs(a.length - b.length) <= 3 && (a.startsWith(b) || b.startsWith(a)));
  const words = s => norm(s).split(' ').filter(w => w.length > 1 && !STOP.has(w) && !/^\d{1,3}$/.test(w));
  const hit = (q, list) => { const f = forms(q); return list.some(w => { const g = forms(w); return same(f[0], g[0]) || f.some(x => g.some(y => x === y)) || (f[1] && f[1].length >= 4 && same(f[1], g[0])); }); };
  function search(question, docs, max = 5) {
    const q = [...new Set(words(question))]; if (!q.length && !norm(question)) return [];
    const idx = docs.map(d => ({ d, t: words(d.title), k: words(d.words), x: words(d.text) }));
    const score = idx.map(() => 0), strong = idx.map(() => false);
    for (const w of q) {
      const m = idx.map(i => hit(w, i.t) ? 4 : hit(w, i.k) ? 4 : hit(w, i.x) ? 1 : 0), df = m.filter(Boolean).length; if (!df) continue;
      const idf = Math.log(1 + docs.length / df); m.forEach((v, i) => { score[i] += v * idf; if (v === 4 && !WEAK.has(stem(fin(w)))) strong[i] = true; });
    }
    const full = ' ' + norm(question).split(' ').map(fin).join(' ') + ' ';
    idx.forEach((i, k) => { const t = norm(i.d.title.replace(/^החזר: /, '')).split(' ').map(fin).join(' '); if ((t.length > 4 && full.includes(t)) || (i.d.also || []).some(a => full.includes(' ' + norm(a).split(' ').map(fin).join(' ') + ' '))) { score[k] += 12; strong[k] = true; } });
    const r = idx.map((i, k) => ({ doc: i.d, score: score[k], strong: strong[k] })).filter(x => x.score > 0 && x.strong).sort((a, b) => b.score - a.score);
    return r.filter(x => x.score >= r[0].score * 0.45).slice(0, max).map(x => x.doc);
  }

  // ---------- שאלות שיש להן תשובה קבועה ----------
  const CRISIS = /להתאבד|התאבדות|אתאבד|לא רוצה לחיות|לא רוצה יותר לחיות|(?<![א-ת])ו?למות(?![א-ת])|לא רוצה (להתעורר|לקום) יותר|לא להתעורר יותר|רוצה (פשוט )?להיעלם|לפגוע בעצמי|לסיים את החיים|אין לי סיבה לחיות|בלי טעם לחיות|אין טעם לחיות|(נמאס|נשבר|מיואש|מיואשת)( לי)?( כבר)? (מהחיים|מלחיות|לחיות)|לשים לזה סוף|לשים סוף (לחיי|לחיים|להכל|להכול)|לגמור עם (זה|החיים|הכל|הכול)|לסיים עם (החיים|הכל|הכול)|לא רוצה להיות (פה|כאן) יותר|(עדיף|עדיפה) (ש)?(אמות|מת|מתה|בלעדיי|בלעדי)|הלוואי ש?(אמות|הייתי מת)|להרוג את עצמי|לחתוך את עצמי|לא רואה (סיבה|טעם) (לחיות|להמשיך)|אין לי (יותר )?(כוח|כח|כוחות)( יותר| לחיות| להמשיך)|אין לי (כוח|כח|כוחות)$|(אני|אנחנו) (כבר )?(מתפרק|מתפרקת|קורס|קורסת|מתמוטט|מתמוטטת)($| (נפשית|רגשית|לגמרי|ממש|כבר|מבפנים|מהלחץ|מהעומס|תחת|לא|ו|אין))|לא (מצליח|מצליחה|מסוגל|מסוגלת) (יותר )?להמשיך(?! (ל|ב|מ|את |אל |הלאה|עם (?!זה|החיים|הכל|הכול)))|suicid|kill (my ?self|me)|no reason to live|nothing to live for|better off dead|cant go on($| (like|anymore|any more|living))|dont want to wake up|killing myself|end my life|end it all|want to die|wanna die|hurt myself|harm myself|self harm|(dont|do not) want to (live|be alive)/;
  const crisis = q => CRISIS.test(norm(q));
  // שאלת המשך: קצרה, ומתייחסת למה שכבר נשאל
  const FOLLOW = /^(ו\S*\s|איך|איפה|מתי|עד מתי|כמה|מה (צריך|התנאים|הסכום)|למי|אילו מסמכים|אפשר פירוט|תסבירי|לצרף|פרטים).{0,40}$/;
  const TOTAL = /(כמה|מה).{0,14}(מגיע|אקבל|מקבל|זכאי|הזכויות|יוצא לי)|כמה (כסף )?(אני )?(אמור|אמורה|צריך|צריכה|אפשר|יכול|יכולה) לקבל|כמה (כסף )?(זה )?(יוצא|שווה|שווים|משלמים|אמור לצאת).{0,12}(יום|ימים|ימי|מילואים)|(איזה|אילו) (זכויות|כספים|סכומים) (יש|מגיע)/;
  const isTotal = q => TOTAL.test(norm(q));
  // "כמה מגיע לי אם עשיתי 45 ימים ואני לוחם?": מילים שמתארות את מי ששואל, ולא נושא. נשארות רק הן? זו שאלה על הסכום הכולל
  const SELF = /^[ושכהל]*(לוחמ(ת|ים|ות)?|לוחם|קרבי(ת|ים)?|תומכ[יתו]*|תומך|לחימה|עורפי(ת)?|מדרג|השנה|השנתי|סהכ|סך|הכל|הכול|בערך|בסך|בסהכ|צו|סדיר|עצמאי(ת)?|שכיר(ה)?|נשוי(ה)?|רווק(ה)?|יחידה|יחידת|גדוד|מילואימניק(ית)?|חייל(ת)?|בן|בת|אבא|אמא|עשה|עשתה|שירת|שירתה|שירתנו|אמור|אמורה|יוצא|יוצאים|שווה|שווים|משלמים|לצאת|א\+?|[בגדה])$/;
  const SELF_DAYS = /^[ושכהל]*(סטודנט(ית|ים|יות)?|ילד(ים|ה|ות)?|הורה|הורים)$/;
  const allMine = q => { const n = norm(q); if (!isTotal(q)) return false; const days = /\d+ (ימ|יום)/.test(n) && !/(על|עבור|בשביל|לכל) ה?(ילד|סטודנט)/.test(n); return words(q).every(w => STOP.has(w.replace(/^[ושכהל]/, '')) || SELF.test(w) || (days && SELF_DAYS.test(w))); };
  // פרטים מזהים לא יוצאים מהדפדפן
  const mask = s => String(s || '').replace(/[^\s@]+@[^\s@]+/g, '[מייל]').replace(/\d[\d\- ]{5,}\d/g, m => m.replace(/\D/g, '').length >= 7 && !/^\d{4}-\d{2}-\d{2}$/.test(m.trim()) ? '[מספר]' : m).slice(0, 400);

  function find(question, prev, docs) {
    let r = allMine(question) ? [] : search(question, docs);
    // "כמה מגיע לי?" היא שאלה על הכול, ולא המשך של הנושא הקודם
    if (!r.length && prev && !(isTotal(question) && !/ (על|עבור|בשביל) (זה|זאת|זו)| עליו| עליה/.test(' ' + norm(question))) && FOLLOW.test(norm(question))) r = search(prev + ' ' + question, docs);
    const mine = docs.find(d => d.id === 'mine');
    if (isTotal(question) && !r.length) return mine ? [mine] : [];
    return r;
  }
  // תשובה בלי AI, במילים של המקור עצמו
  function direct(question, found, hasProfile) {
    if (crisis(question)) return { code: 'crisis', used: [] };
    if (!found.length) return { code: isTotal(question) && !hasProfile ? 'need_days' : 'unknown', used: [] };
    return { code: 'facts', used: found.slice(0, 3).map(d => d.id) };
  }

  // ---------- בדיקת תשובה של AI ----------
  const nums = s => (String(s).replace(/(\d)[,׳'](?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number);
  // כל מספר חייב להופיע בעובדות שהתשובה מסתמכת עליהן, בלי קישורים ובלי עובדות שלא נשלחו
  function verify(out, found) {
    if (!out || typeof out !== 'object' || typeof out.answer !== 'string') return { ok: false, why: 'shape' };
    // "לא מצאתי בעובדות" הוא ניסוח פנימי. המשתמש לא מכיר את העובדות שנשלחו
    const answer = out.answer.trim().replace(/(^|[\s,(])(?:(?:לפי|על פי|על סמך) ה?|בהתאם ל)עובד(?:ות|ה)(?: (?:הזאת|הזו|האלה|האלו|שלי|שנשלחו|שקיבלתי|שברשותי|שיש לי))?(?! ש)(?=[\s,.:;)]|$),? ?/g, '$1').replace(/(^|[\s,(])(?:ב|מה|מתוך ה)עובדות(?: שלי| שנשלחו| שקיבלתי)?(?=[\s,.:;)]|$)/g, '$1').replace(/ {2,}/g, ' ').replace(/ ([,.:;])/g, '$1').trim(), used = Array.isArray(out.used) ? [...new Set(out.used)] : [];
    if (!answer || answer.length > 900) return { ok: false, why: 'length' };
    if (!used.length || !used.every(id => found.some(d => d.id === id))) return { ok: false, why: 'used' };
    if (/https?:|www\.|<|\]\(/i.test(answer)) return { ok: false, why: 'link' };
    const allowed = new Set(found.filter(d => used.includes(d.id)).flatMap(d => nums([d.title, d.text, d.mine || ''].join(' '))));
    const bad = nums(answer).filter(x => !allowed.has(x));
    // מספר נקודות זיכוי חייב להתאים לשווי שלו, גם אם שני המספרים מופיעים בעובדות
    const tax = found.find(d => d.id === 'tax' && d.point);
    if (tax) for (const m of answer.replace(/(\d),(?=\d{3})/g, '$1').matchAll(/(\d+(?:\.\d+)?) נקודות(?: זיכוי)?(?: במס)?,? (?:ששוויין|ששוויים|ששווין|שוויין|ששוות|שוות|בשווי|ששווי|ששווה)(?! (?:כל )?נקודה)(?: של)?(?: הוא)?(?: עד)?[ :]*(?:כ-)?(\d+)/g))
      if (Math.abs(m[1] * tax.point - m[2]) > 1) return { ok: false, why: 'points', bad: [m[0]] };
    return bad.length ? { ok: false, why: 'number', bad } : { ok: true, answer, used };
  }
  const api = { build, find, search, direct, verify, crisis, isTotal, mask, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MiliKnowledge = api;
})(typeof window !== 'undefined' ? window : globalThis);
