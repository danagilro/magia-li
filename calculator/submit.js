// הלוגיקה של "מילי מגישה איתי": ניסוח מתבניות, מועדים, ערעור, ובדיקה לפני שליחה. בלי AI ובלי רשת.
(function (root) {
  const DAY = 864e5, iso = t => new Date(t).toISOString().slice(0, 10), ms = d => Date.parse(d + 'T00:00:00Z');
  const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !isNaN(ms(s)) && iso(ms(s)) === s;
  const day = s => s.split('-').reverse().map(Number).join('/'), add = (d, n) => iso(ms(d) + n * DAY), diff = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
  // ימי עסקים: ראשון עד חמישי. חגים לא נספרים כאן, ולכן במסך כתוב "בערך"
  function business(d, n) { let t = ms(d); while (n > 0) { t += DAY; const w = new Date(t).getUTCDay(); if (w !== 5 && w !== 6) n--; } return iso(t); }
  const nextYear = d => { const y = +d.slice(0, 4) + 1, s = y + d.slice(4); return isDate(s) ? s : y + '-02-28'; };
  const show = v => isDate(v) ? day(v) : typeof v === 'number' ? v.toLocaleString('en-US') : String(v ?? '').trim().replace(/\.+$/, '');
  function fill(tpl, v) {
    const has = k => show(v[k]) !== '';
    return tpl.replace(/\[\[([\s\S]*?)\]\]/g, (_, s) => [...s.matchAll(/\{(\w+)\}/g)].every(m => has(m[1])) ? s : '').replace(/\{(\w+)\}/g, (_, k) => has(k) ? show(v[k]) : '____').trim();
  }
  function amount(s) { const x = String(s ?? '').replace(/[₪,\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(x) && +x > 0 && +x <= 1e6 ? +x : NaN; }

  // מה שהטופס מבקש לא לכתוב. זיהוי זהיר: מסמנים, והמשתמש מחליט
  const LISTS = {
    'דרגה': 'טוראי|רב"ט|סמל|סמ"ר|רס"ל|רס"ר|רס"מ|רס"ב|רנ"ג|סג"מ|סגן|סרן|רס"ן|סא"ל|אל"מ|תא"ל|אלוף',
    'יחידה': 'יחידה|יחידת|גדוד|חטיבה|חטיבת|אוגדה|אוגדת|פלוגה|פלוגת|סוללה|סוללת|סיירת|טייסת|גולני|גבעתי|נח"ל|צנחנים|שריון|תותחנים|הנדסה קרבית|מג"ב|שייטת',
    'תפקיד': 'לוחם|לוחמת|לוחמים|מפקד|מפקדת|קצין|קצינה|חובש|חובשת|טנקיסט|תצפיתן|תצפיתנית|צלף|מ"פ|מ"מ|מג"ד|סמג"ד|מח"ט|סמח"ט|רס"פ',
    'מיקום': 'עזה|רצועת עזה|רפיח|חאן יונס|ג\'באליה|לבנון|סוריה|איו"ש|יהודה ושומרון|חרמון|גבול הצפון|עוטף|מוצב|בסיס',
    'פעילות בלחימה': 'לחימה|מבצעית|פשיטה|מארב|תקיפה|קרבות|היתקלות|פעילות מבצעית|תמרון'
  };
  function scan(text) {
    const t = String(text || '').replace(/[״“”]/g, '"').replace(/[׳’]/g, "'"), out = [];
    for (const [kind, words] of Object.entries(LISTS)) for (const m of t.matchAll(new RegExp(`(?<![א-ת"'])(?:[ובהלמשכ]{0,3})(${words})(?![א-ת]|["'][א-ת])`, 'g'))) if (!/שמ"פ$/.test(m[0]) && !out.some(o => o.word === m[0])) out.push({ kind, word: m[0] });
    if (/(?<!\d)\d{9}(?!\d)/.test(t)) out.push({ kind: 'תעודת זהות', word: 'מספר בן 9 ספרות' });
    if (t.includes('____')) out.push({ kind: 'חסר', word: 'נשאר מקום ריק (____)' });
    return out;
  }

  function deadline(event, DB) { if (!isDate(event) || event < DB.war_from) return null; return event <= DB.war_to ? DB.war_deadline : nextYear(event); }
  // בדיקה של בקשה שלמה. bad: לא להגיש לפני שמתקנים. warn: כדאי לבדוק
  function check(topic, v, DB, today) {
    const bad = [], warn = [], ev = isDate(v.date) ? v.date : v.sf, dl = deadline(ev, DB);
    if (isDate(v.sf) && isDate(v.st) && v.st < v.sf) bad.push('סוף השירות לפני ההתחלה שלו.');
    if (isDate(v.date) && isDate(v.to) && v.to < v.date) bad.push('תאריך הסיום לפני תאריך ההתחלה.');
    if (isDate(ev) && ev < DB.war_from) bad.push('הקרן מטפלת בשירות מ-7.10.2023 והלאה.');
    if (dl && dl < today) bad.push(`המועד האחרון להגשה עבר ב-${day(dl)}.`);
    if (topic.warOnly && isDate(v.sf) && v.sf > DB.war_to) bad.push('המענק הזה הוא רק על שירות בצו 8 עד 31/12/2025.');
    if (topic.minAfter && isDate(v.st) && add(v.st, topic.minAfter) > today) bad.push(`בטופס מצהירים שעברו ${topic.minAfter} ימים מסוף השירות. אפשר להגיש מ-${day(add(v.st, topic.minAfter))}.`);
    const run = isDate(v.sf) && isDate(v.st) ? diff(v.sf, v.st) + 1 : null;
    if (topic.minRun && run > 0 && run < topic.minRun) bad.push(`המענק דורש לפחות ${topic.minRun} ימי מילואים ברצף, ולפי התאריכים היו ${run === 1 ? 'יום אחד' : run + ' ימים'}.`);
    if (topic.askRun && run > 0 && run < topic.askRun) warn.push(`המענק דורש ${topic.askRun} ימי מילואים, ובתקנון כתוב שהם צריכים להיות ברצף. לפי התאריכים היו ${run === 1 ? 'יום אחד' : run + ' ימים'}, אז כדאי לבדוק מול הקרן לפני ההגשה.`);
    if (topic.inService && isDate(v.date) && isDate(v.sf) && isDate(v.st) && (v.date < v.sf || v.date > v.st)) bad.push('התאריך מחוץ לימי השירות שכתבת, והקרן דורשת שיהיה בתוכם.');
    if (isDate(v.sf) && isDate(v.st) && v.sf <= DB.war_to && v.st > DB.war_to) warn.push('השירות חוצה את סוף 2025. לפני ואחרי 31/12/2025 הכללים שונים, אז כדאי לבדוק לאיזו תקופה שייכת ההוצאה.');
    if (v.got === 'לא') bad.push('קודם מגישים בקשה לפיצוי על אובדן הכנסה לעצמאים, ורק אחרי שהיא מאושרת מבקשים את המענק.');
    if (v.fixed === 'לא') warn.push('בלי קבלה על תיקון או על מוצר חדש, הבקשה עלולה להידחות. כדאי לתקן או לקנות קודם.');
    if (v.pay === 'מזומן') warn.push('בתשלום במזומן חייבים פירוט עו״ש עם משיכה בסכום דומה, עד חודש מהבייביסיטר.');
    if (v.firm === 'כן') warn.push('ברכב מהעבודה חייבים לצרף אישור הצמדה מהמעסיק.');
    if (isDate(v.order) && isDate(v.date) && v.date > DB.war_to && diff(v.order, v.date) >= 14) warn.push('ב-2026 הכלל הוא צו שהגיע פחות משבועיים לפני הטיסה או החופשה. לפי התאריכים היו לך יותר.');
    return { bad, warn, deadline: dl, left: dl ? diff(today, dl) : null };
  }
  function build(topic, v) {
    const rows = [{ f: 'נושא פניה', v: topic.s }];
    if (!topic.norole) rows.push({ f: 'קרבה למשרת/ת המילואים', v: v.role || 'אני משרת/ת המילואים' });
    const MON = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
    for (const f of topic.fields) if (f.form && v[f.k]) rows.push({ f: f.form, v: f.month ? `${MON[+v[f.k].slice(5, 7) - 1]} ${v[f.k].slice(0, 4)}` : show(v[f.k]), copy: f.type === 'number' });
    rows.push({ f: 'סכום מבוקש', v: String(v.amount), copy: 1, hint: 'הקרן לא מחזירה יותר מהסכום שכתוב כאן.' });
    return { rows, text: fill(topic.text, v) };
  }

  // קבצים: [{name, size, locked}]. הבדיקה במכשיר בלבד
  function files(list, DB) {
    const bad = [], warn = [], total = list.reduce((s, f) => s + f.size, 0);
    if (list.length > DB.files.max) bad.push(`יש ${list.length} קבצים, ובטופס אפשר עד ${DB.files.max}. אפשר לאחד כמה עמודים ל-PDF אחד.`);
    if (total > DB.files.bytes) bad.push(`המשקל הכולל הוא ${(total / 1048576).toFixed(1)}MB, ובטופס אפשר עד 10MB.`);
    for (const f of list) {
      const ext = (f.name.match(/\.([^.]+)$/) || [])[1]?.toLowerCase() || '';
      if (ext === 'jpg') warn.push(`${f.name}: בטופס רשום jpeg ולא jpg. אם הקובץ לא נקלט, משנים את הסיומת ל-jpeg.`);
      else if (!DB.files.ext.includes(ext)) bad.push(`${f.name}: הסוג הזה לא מתקבל. ${ext === 'heic' ? 'באייפון, צילום מסך של התמונה נשמר כ-PNG.' : 'אפשר לשמור כ-PDF.'}`);
      if (f.locked) bad.push(`${f.name}: הקובץ נעול בסיסמה. פותחים אותו, בוחרים "הדפסה" ושומרים כ-PDF חדש.`);
      if (f.size === 0) bad.push(`${f.name}: הקובץ ריק.`);
      if (/תעודת.?זהות|ת\.?ז(?![א-ת])|teudat|id.?card|passport|דרכון/i.test(f.name)) warn.push(`${f.name}: לא מצרפים צילום של תעודה מזהה.`);
    }
    return { bad, warn, total };
  }
  const isLocked = text => /\/Encrypt\s+\d+\s+\d+\s+R/.test(text) || /\/Encrypt\s*<</.test(text);

  // what: rejected / partial / docs / wait
  function appeal(v, DB, today) {
    const A = DB.appeal, topic = DB.topics.find(t => t.appeal === v.subject), late = isDate(v.date) ? diff(add(v.date, DB.appeal_days), today) > 0 : false;
    const base = { topic: topic ? topic.id : null };
    if (v.what === 'wait') { const due = isDate(v.date) ? business(v.date, DB.reply_days) : null; return { ...base, route: 'wait', due, over: due ? today > due : false }; }
    if (v.what === 'docs') return { ...base, route: 'docs' };
    const deadline = add(v.date, DB.appeal_days), left = diff(today, deadline), r = A.reasons.find(x => x.k === v.reason) || A.reasons.at(-1);
    const partial = v.what === 'partial', more = String(v.more || '').trim();
    const text = [`אבקש לערער על ההחלטה ${partial ? 'לאשר רק חלק מהבקשה שלי' : 'לדחות את הבקשה שלי'}. מספר הבקשה: ${v.num || '____'}. הנושא: ${v.subject}. התשובה התקבלה ב-${day(v.date)}.`,
      partial ? 'הסכום שאושר נמוך מהסכום שמגיע לי לפי הבנתי.' + (r.k === 'none' || r.k === 'other' ? '' : ' ' + r.text.replace('הבקשה נדחתה', 'חלק מהבקשה נדחה')) : r.text,
      more && more.replace(/[.\s]*$/, '.'), `אבקש לבחון את הבקשה מחדש${isNaN(amount(v.amount)) ? '.' : ` ולאשר החזר של ${show(amount(v.amount))} ₪.`} המסמכים מצורפים. תודה.`].filter(Boolean).join('\n\n');
    return { ...base, route: late ? 'late' : v.subject === A.therapy ? 'therapy' : 'appeal', partial, deadline, left, text, docs: r.docs, hint: r.hint,
      rows: [{ f: 'נושא פניה', v: A.subject }, { f: 'בחירת נושא לערעור', v: v.subject }, { f: 'מספר הפניה בגינה מוגש הערעור', v: v.num || '', copy: 1 }, ...(isNaN(amount(v.amount)) ? [] : [{ f: 'סכום מבוקש', v: String(amount(v.amount)), copy: 1 }])] };
  }
  const letter = (id, v, DB) => fill(DB.letters.find(l => l.id === id).body, v);
  // קובץ היומן נבנה במקום אחד: agenda.js
  const ics = (title, date, text, uid) => (typeof module !== 'undefined' && module.exports ? require('./agenda.js') : root.Agenda).ics([{ id: uid, date, title, note: text }]);
  const API = { isDate, day, add, diff, business, fill, amount, scan, deadline, check, build, files, isLocked, appeal, letter, ics };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Submit = API;
})(typeof window !== 'undefined' ? window : globalThis);
