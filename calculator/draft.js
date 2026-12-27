// הוראה מוכנה להעתקה לכל כלי AI, ובדיקה של מה שחזר ממנו. בלי רשת: האתר לא שולח כלום לשום כלי.
(function (root) {
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), clean = s => String(s ?? '').replace(/\r/g, '').trim();
  // map: [[ערך פרטי, '[תווית]']]. הערכים מוחלפים בתוויות לפני ההעתקה, וחוזרים אחריה. משם מלא נגזרים גם השם הפרטי ושם המשפחה
  const FULL = '[השם המלא]', val = v => clean(v).replace(/[.\s]+$/, '').replace(/\s+/g, ' ');
  const pairs = map => (map || []).flatMap(([v, tag]) => { const x = val(v), w = x.split(' '); return tag === FULL && w.length > 1 ? [[x, tag], [w[0], '[שם פרטי]'], [w.slice(1).join(' '), '[שם משפחה]']] : [[x, tag]]; }).filter(([v]) => v.length > 1).sort((a, b) => b[0].length - a[0].length);
  const loose = v => esc(v).replace(/ /g, '\\s+').replace(/['’׳]/g, "['’׳]").replace(/["”“״]/g, '["”“״]');
  function mask(text, map = []) {
    let t = clean(text);
    for (const [v, tag] of pairs(map)) t = t.replace(new RegExp(`(?<![א-תA-Za-z\\d])([ושהבכלמ]{0,3})${loose(v)}(?![א-תA-Za-z\\d])${/^\d+$/.test(v) ? '(?!\\s*(?:₪|ש["״]ח|שקל)|[.,/]\\d)' : ''}`, 'g'), (_, p) => p + tag);
    return t.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[מייל]').replace(/(?<!\d)(?:\+?972[-. ]?|0)\d{1,2}[-. ]?\d{3}[-. ]?\d{4}(?!\d)/g, '[טלפון]')
      .replace(/(?<!\d)(?:\d{7,}(?:-\d)?|\d{4} \d{5}|\d{3}[- ]\d{3}[- ]\d{3}|\d{2}-\d{3}-\d{2}|\d{3}-\d{2}-\d{3})(?!\d)(?!\s*(?:₪|ש["״]ח|שקל))/g, '[מספר מזהה]');
  }
  // שם שנכתב בתוך הטקסט החופשי: "שמי דני לוי", "קוראים לי דנה"
  // ושמות נפוצים שלא נראים כמו מילה רגילה, גם בלי "שמי" לפניהם. שם משפחה מוסתר רק כשהוא נפוץ, כדי לא לבלוע פועל
  const FIRST = 'דני|דניאל|דנה|יוסי|משה|יצחק|שלמה|איתי|איתן|יובל|נועה|מיכל|רונית|רחל|רבקה|אסתר|מרים|איילת|ענת|גלית|אמיר|ארז|גיא|גלעד|טליה|יהונתן|יונתן|יניב|ירון|ליאור|לירון|מאיה|נדב|עידו|עידן|ערן|צחי|קובי|רונן|רועי|תומר|מוחמד|אחמד|הילה|אלעד|אסף';
  const LAST = 'כהן|לוי|מזרחי|פרץ|ביטון|דהן|אברהם|פרידמן|אזולאי|מלכה|כץ|יוסף|דוד|עמר|אוחיון|חדד|גבאי|בן דוד|בן חמו|אדרי|לוין|טל|קליין|שפירא|חן|חזן|משה|אשכנזי|בר|גולן|מימון|וקנין|שלום|סגל|גרינברג|רוזנברג|יעקב|סויסה|רוזן|אלון|לדוגמה|ישראלי|גולדברג';
  const COMMON = new RegExp(`(?<![א-ת])[ולבכמשה]?((?:${FIRST})(?: (?:${LAST}))?)(?![א-ת])`, 'g');
  const names = text => [...new Set([...[...clean(text).matchAll(COMMON)], ...clean(text).matchAll(/\b(?:my name is|name:)\s+([a-z][a-z'-]+(?: (?!and\b|i\b)[a-z][a-z'-]+)?)/gi), ...clean(text).matchAll(/(?<![א-ת])ו?(?:שמי|קוראים לי|השם שלי(?: הוא)?)[: ]+(?!(?:מופיע|רשום|כתוב|נמצא|לא|הופיע|נרשם|שונה|השתנה)(?![א-ת]))([א-ת][א-ת'׳"״-]+(?: (?!(?:ו?אני|ו?הייתי|ו?שירתתי|ו?עבדתי|משרת|משרתת|מילואימניק|מילואימניקית|סטודנט|סטודנטית|בן|בת|אב|אם|מ|ב|ל|של|עם|על|כי|לא)(?![א-ת]))(?!ו[א-ת])[א-ת][א-ת'׳"״-]+)?)/g)].map(m => m[1]))];
  const list = a => a.filter(Boolean).map(x => '- ' + x).join('\n'), FROM = '=== תחילת הנוסח ===', TO = '=== סוף הנוסח ===';
  // o: {what, to, goal, facts[], draft, terms[], docs[], sign, fund, tone, max, checked, map}
  function prompt(o) {
    const M = x => mask(x, o.map), sec = (t, b) => b && `${t}\n${b}`;
    return [
      `צריך עזרה בניסוח בעברית: ${M(o.what)}.${o.to ? ` ${o.sign ? 'מי שחותם' : 'הנמען'}: ${M(o.to)}.` : ''}`,
      sec('המטרה:', M(o.goal || '')), sec('העובדות שלי:', list((o.facts || []).map(M))), sec('הטיוטה שלי:', M(o.draft || '')),
      sec(`התנאים שמצאתי לנושא הזה${o.checked ? `, נכון ל-${o.checked}` : ''}:`, list(o.terms || [])), sec('המסמכים שאפשר לצרף:', list((o.docs || []).map(M))),
      'שלב 1. לפני שכותבים:\n' + list(['לשאול אותי עד 4 שאלות על מה שחסר, אחת בכל פעם, ולחכות לתשובה. אם לא חסר כלום, לדלג.', (o.terms || []).length && 'אם נראה שאחד התנאים לא מתקיים אצלי, או שהעובדות סותרות זו את זו, להגיד לי את זה בפירוש לפני הניסוח.']),
      'שלב 2. הנוסח:\n' + list([
        `בגוף ראשון, בעברית פשוטה ומכבדת, עד ${o.max || 150} מילים.${o.tone ? ` הטון: ${o.tone}.` : ''}`, o.sign ? 'לשמור על המבנה של הטיוטה: הנדון, האישור, מטרת האישור ושורות החתימה.' : 'קודם הבקשה, אחר כך העובדות לפי סדר הזמן, ובסוף מה מצורף.',
        'להשתמש רק בעובדות שכתבתי או שעניתי. לא להוסיף תאריך, סכום או אירוע. פרט חסר מסמנים כך: [להשלים].',
        'לא לצטט חוק, סעיף או פסק דין שלא הופיעו כאן.', 'להשאיר תוויות בסוגריים מרובעים בדיוק כמו שהן. הפרטים האלה הוסתרו בכוונה.',
        o.fund ? 'לא לכתוב דרגה, יחידה, תפקיד צבאי, מיקום או עיסוק בזמן הלחימה. הטופס מבקש להשמיט אותם.' : 'לא להוסיף פרטים על היחידה, על התפקיד הצבאי או על מיקום השירות.',
        o.sign && 'זה מסמך שאדם אחר יחתום עליו. לכתוב בשמו, ולהשאיר את שורות החתימה הריקות כמו שהן.'
      ]).replace('- בגוף ראשון', o.sign ? '- בשם מי שחותם' : '- בגוף ראשון'),
      `את הנוסח הסופי לכתוב בין שתי השורות האלה, בלי שום תוספת ביניהן:\n${FROM}\n${TO}`,
      'שלב 3. אחרי הנוסח, לכתוב לי בנפרד עד 3 דברים שכדאי לבדוק לפני ששולחים.'
    ].filter(Boolean).join('\n\n');
  }
  const MON = 'ינואר|פברואר|מרץ|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר'.split('|'), TOK = /\d+(?:[.,/:–-]\d+)*/g;
  // תאריך במילים הופך לתאריך במספרים, ומספור של רשימה לא נספר
  const plain = s => String(s).replace(/^\s*\d{1,2}[.)]\s+/gm, '').replace(new RegExp(`(\\d{1,2}) ב?(${MON.join('|')}) (\\d{4})`, 'g'), (_, d, m, y) => `${d}/${MON.indexOf(m) + 1}/${y}`);
  // כל מספר הופך לצורה אחת: תאריך 5/6/2026, סכום בלי פסיקים. טווח הופך לשני הקצוות שלו
  function norm(x) {
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(x)) return [String(+x.replace(/,/g, ''))];
    if (/^\d+(\.\d+)?$/.test(x)) return [String(+x)];
    const d = /^\d{4}-\d\d?-\d\d?$/.test(x) ? x.split('-').reverse() : /^\d\d?([./-])\d\d?\1(\d{4}|\d\d)$/.test(x) ? x.split(/[./-]/) : null;
    if (d) return [`${+d[0]}/${+d[1]}/${+d[2] < 100 ? +d[2] + 2000 : +d[2]}`];
    const r = x.split(/[–-]/); if (r.length === 2) { const b = norm(r[1])[0], m = b.match(/^\d+(\/\d+\/\d{4})$/); return [m && /^\d\d?$/.test(r[0]) ? +r[0] + m[1] : norm(r[0])[0], b]; }
    return [/^\d\d?\/\d\d?$/.test(x) ? x.split('/').map(Number).join('/') : x];
  }
  const numSet = s => { const h = new Set((plain(s).match(TOK) || []).flatMap(norm)); for (const x of [...h]) { const m = x.match(/^(\d+\/\d+)\/\d{4}$/); if (m) h.add(m[1]); } return h; };
  const WORDS = /(?<![א-ת])[ושהבכלמ]{0,2}(?:עשרה|עשרים|שלושים|ארבעים|חמישים|שישים|שבעים|שמונים|תשעים|מאה|מאתיים|אלף|אלפיים|אלפים)(?![א-ת])/g;
  const LAW = /(?<![א-ת])[ושהבכלמ]{0,3}(?:סעיף|סעיפים|פקודת|פקודה|חוק|חוקים|תקנה|תקנות|בג["״]ץ|פס["״]ד|פסק דין|פסקי דין|פסיקה)(?![א-ת])(?: +[^\s.,;]+){0,3}/g;
  // רק מה שבין שתי שורות הסימון, גם אם נכתבו קצת אחרת. אם יש כמה, האחרון שיש בו משפט
  function body(t) {
    const m = [...t.matchAll(/[*_`]*=+ *(תחילת|סוף) +הנוסח *=+[*_`]*/g)], out = [];
    m.forEach((x, i) => { if (x[1] === 'תחילת') out.push(t.slice(x.index + x[0].length, m[i + 1]?.index).trim()); });
    if (!m.length) return t; if (!out.length) return t.slice(0, m[0].index);
    return out.filter(x => x.split(/\s+/).length > 2).at(-1) ?? out.sort((a, b) => b.length - a.length)[0];
  }
  // reply: מה שהודבק. o: העובדות והטיוטה המקורית, לפני שה-AI נגע בה. מחזיר נוסח נקי ורשימת דברים לבדוק
  function review(reply, o) {
    let t = body(clean(reply)).trim().replace(/^```\w*\n?|\n?```$/g, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,4} /gm, '').replace(/\\([[\]])/g, '$1').trim();
    if (!t) return { text: '', warn: [], empty: true };
    const warn = [], known = [o.what, o.to, o.goal, ...(o.facts || []), o.draft, ...(o.docs || [])].filter(Boolean).join('\n'), have = numSet(known), rule = numSet((o.terms || []).join('\n'));
    const all = [...new Set(plain(t).match(TOK) || [])].filter(x => !norm(x).every(y => have.has(y))), inRule = all.filter(x => norm(x).every(y => rule.has(y))), extra = [...all.filter(x => !inRule.includes(x)), ...new Set((t.match(WORDS) || []).filter(x => !known.includes(x)))];
    if (inRule.length) warn.push(`מספרים שמופיעים בתנאי הקרן, ולא בפרטים שלך: ${inRule.join(' · ')}. להשאיר רק אם הם נכונים לגביך.`);
    if (extra.length) warn.push(`מספרים שלא היו בפרטים שלך: ${extra.join(' · ')}. אם לא מסרת אותם ל-AI בעצמך, למחוק.`);
    const law = [...new Set((t.match(LAW) || []).map(x => x.trim()).filter(x => !known.includes(x.split(/ +/).slice(0, 2).join(' '))))];
    if (law.length) warn.push(`הנוסח מזכיר חוק או סעיף: ${law.join(' · ')}. כלי AI ממציאים לפעמים מקורות. להשאיר רק אם מצאת את המקור בעצמך.`);
    const before = mask(o.draft || '', o.map), gone = [];
    for (const [v, tag] of pairs(o.map)) { const name = tag.slice(1, -1), re = new RegExp(`[\\[(] *${esc(name)} *(?:[\\])]|(?=\\s|$))`, 'g'), hit = re.test(t); re.lastIndex = 0; if (hit) t = t.replace(re, () => v); else if (before.includes(tag) && !t.includes(v)) gone.push(name); }
    if (gone.length) warn.push(`פרט שהיה בנוסח ונעלם: ${gone.join(' · ')}. כדאי להוסיף אותו חזרה.`);
    const open = [...new Set(t.match(/\[[^\]\n]{1,40}\]/g) || [])];
    if (open.length) warn.push(`נשארו מקומות להשלמה: ${open.join(' · ')}.`);
    return { text: t, warn, empty: false };
  }
  const API = { mask, names, tags: map => pairs(map).map(p => p[1]), prompt, review, FROM, TO };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Draft = API;
})(typeof window !== 'undefined' ? window : globalThis);
