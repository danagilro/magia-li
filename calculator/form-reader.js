// בדיקת הפלט של קורא הטפסים. קוד קבוע: מעביר הלאה רק תאריכים וסוג צו, וזורק כל דבר אחר.
(function (root) {
  const DAY = 86400000;
  const num = s => {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const t = Date.parse(s + 'T00:00:00Z');
    return Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s ? null : t / DAY;
  };
  // בדיקת תקופה אחת. מחזיר טקסט שגיאה או null
  function periodError(p, today) {
    const a = num(p.from), b = num(p.to);
    if (a === null || b === null) return 'חסר תאריך';
    if (b < a) return 'הסיום לפני ההתחלה';
    if (a < num('2000-01-01')) return 'תאריך מוקדם מדי';
    if (b > num(today)) return 'התאריך עוד לא הגיע';
    if (b - a >= 1200) return 'תקופה ארוכה מדי';
    return null;
  }
  const length = p => num(p.to) - num(p.from) + 1;
  function clean(raw, today) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, code: 'bad_output', periods: [], warnings: [] };
    if (raw.ok !== true) return { ok: false, code: ['not_form', 'unreadable'].includes(raw.code) ? raw.code : 'unreadable', periods: [], warnings: [] };
    const list = Array.isArray(raw.periods) ? raw.periods.slice(0, 60) : [], periods = [], warnings = new Set();
    for (const p of list) {
      if (!p || typeof p !== 'object') { warnings.add('skipped'); continue; }
      const from = num(p.from) === null ? '' : p.from, to = num(p.to) === null ? '' : p.to;
      if (!from && !to) { warnings.add('skipped'); continue; }
      const out = { from, to, tzav8: typeof p.tzav8 === 'boolean' ? p.tzav8 : null };
      if (periodError(out, today)) warnings.add('fix');
      else if (typeof p.days === 'number' && p.days !== length(out)) warnings.add('days');
      if (p.sure === false) warnings.add('unsure');
      periods.push(out);
    }
    if (!periods.length) return { ok: false, code: 'no_periods', periods: [], warnings: [] };
    periods.sort((x, y) => (x.from || x.to).localeCompare(y.from || y.to));
    if (overlap(periods)) warnings.add('overlap');
    return { ok: true, periods, warnings: [...warnings] };
  }
  // טקסט שנקרא מהתמונה -> תקופות. בכל שורה עם שני תאריכים, המוקדם הוא ההתחלה. שום פרט אחר לא נשמר
  function fromText(text, words, today) {
    const t = String(text || '').replace(/[\u200e\u200f\u202a-\u202e]/g, '');
    if (!/3010|0103|מילואים/.test(t)) return clean({ ok: false, code: 'not_form' }, today);
    const RE = /(?<!\d)(\d{1,2})[./-](\d{1,2})[./-](20\d{2}|\d{2})(?!\d)/g, weak = new Set((words || []).filter(w => w.confidence < 70).map(w => w.text.replace(/[^\d./-]/g, '')));
    const periods = []; let skipped = false;
    for (const line of t.split('\n')) {
      const m = [...line.matchAll(RE)];
      if (m.length !== 2) { if (m.length > 2) skipped = true; continue; }
      const [from, to] = m.map(x => `${x[3].length === 2 ? '20' + x[3] : x[3]}-${x[2].padStart(2, '0')}-${x[1].padStart(2, '0')}`).sort();
      periods.push({ from, to, head: /תקופה|טווח/.test(line) && !/צו|שגרה|חירום/.test(line), weak: !/צו|שגרה|חירום|\d/.test(line.replace(RE, ' ')), tzav8: /צו\s*8|חירום/.test(line) ? true : /שגרה/.test(line) ? false : null, sure: !m.some(x => weak.has(x[0])) });
    }
    // טווח הדוח שבראש הטופס ("מ-1.1 עד 31.12") מכיל כמה תקופות שלמות, ולכן הוא לא תקופת שירות
    // שורה בלי סוג צו ובלי מספר ימים, שמכילה שורת שירות מלאה, היא כותרת גם בלי המילה "תקופה"
    const real = periods.filter(p => !(p.weak && periods.some(q => !q.weak && q.from >= p.from && q.to <= p.to)) && periods.filter(q => q !== p && q.from >= p.from && q.to <= p.to && (q.from !== p.from || q.to !== p.to)).length < (p.head ? 1 : 2));
    const out = clean({ ok: true, periods: real }, today);
    if (out.ok && skipped && !out.warnings.includes('skipped')) out.warnings.push('skipped');
    return out;
  }
  // כמה קריאות של אותה תמונה: מאחדים את התקופות, ומזהירים כשהקריאות לא מסכימות
  function fromPasses(passes, today) {
    const all = passes.map(p => fromText(p.text, p.words, today)), good = all.filter(x => x.ok);
    if (!good.length) return all.find(x => x.code === 'no_periods') || all[0];
    const map = new Map(); for (const r of good) for (const p of r.periods) { const k = p.from + p.to, o = map.get(k); map.set(k, { ...p, tzav8: p.tzav8 ?? (o ? o.tzav8 : null), seen: (o ? o.seen : 0) + 1 }); }
    const list = [...map.values()], differ = list.some(p => p.seen < all.length);
    const out = clean({ ok: true, periods: list.map(({ seen, ...p }) => p) }, today);
    out.warnings = [...new Set([...out.warnings, ...(differ ? ['differ'] : []), ...good.flatMap(r => r.warnings.filter(w => w === 'skipped'))])];
    return out;
  }
  function overlap(periods) {
    const v = periods.filter(p => num(p.from) !== null && num(p.to) !== null).sort((a, b) => num(a.from) - num(b.from));
    let end = -Infinity;
    for (const p of v) { if (num(p.from) <= end) return true; end = Math.max(end, num(p.to)); }
    return false;
  }
  const WARN = {
    differ: 'קראתי את הטופס פעמיים והתוצאות לא זהות. חשוב להשוות כל תאריך לטופס.',
    skipped: 'שורה אחת לפחות לא נקראה. כדאי להשוות לטופס.', fix: 'יש תאריך שצריך לתקן.',
    days: 'מספר הימים בטופס שונה מהתאריכים. אולי יש חצאי ימים, או שתאריך נקרא לא נכון.',
    unsure: 'חלק מהתאריכים לא היו ברורים.', overlap: 'יש תקופות חופפות. כל יום נספר פעם אחת.'
  };
  const api = { clean, fromText, fromPasses, periodError, overlap, WARN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FormReader = api;
})(typeof window !== 'undefined' ? window : globalThis);
