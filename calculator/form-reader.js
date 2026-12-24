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
  function overlap(periods) {
    const v = periods.filter(p => num(p.from) !== null && num(p.to) !== null).sort((a, b) => num(a.from) - num(b.from));
    let end = -Infinity;
    for (const p of v) { if (num(p.from) <= end) return true; end = Math.max(end, num(p.to)); }
    return false;
  }
  const WARN = {
    skipped: 'שורה אחת לפחות לא נקראה. כדאי להשוות לטופס.', fix: 'יש תאריך שצריך לתקן.',
    days: 'מספר הימים בטופס שונה מהתאריכים. אולי יש חצאי ימים, או שתאריך נקרא לא נכון.',
    unsure: 'חלק מהתאריכים לא היו ברורים.', overlap: 'יש תקופות חופפות. כל יום נספר פעם אחת.'
  };
  const api = { clean, periodError, overlap, WARN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FormReader = api;
})(typeof window !== 'undefined' ? window : globalThis);
