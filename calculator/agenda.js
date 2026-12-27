// "הלו״ז שלי": מה עושים, מתי, ועד מתי. קוד קבוע, בלי AI. הרשימה נשמרת רק בדפדפן.
// פריט: { id, title, due: מועד אחרון או null, on: מתי לעשות, fixed: אירוע בתאריך קבוע (מבחן), href, note, done,
//   start: לא לפני התאריך הזה, pin: היום נבחר ידנית ולא זז לבד, closes: [מזהים שמסתיימים כשהפריט נוסף], replaces: [מזהים שהפריט מחליף] }
(function (root) {
  const DAY = 864e5, num = s => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null; const t = Date.parse(s + 'T00:00:00Z'); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s ? t / DAY : null; };
  const iso = n => new Date(n * DAY).toISOString().slice(0, 10), add = (s, n) => iso(num(s) + n), sat = d => new Date(d * DAY).getUTCDay() === 6;
  // אותו פריט פעמיים מתעדכן ולא מוכפל. מה שסומן כבוצע נשאר בוצע
  function merge(list, items) {
    const gone = new Set(items.flatMap(x => x.replaces || [])), shut = new Set(items.flatMap(x => x.closes || [])), out = list.filter(x => !gone.has(x.id)).map(x => shut.has(x.id) ? { ...x, done: true } : { ...x });
    for (const { closes, replaces, ...it } of items) { if (!it.title || it.due && num(it.due) === null) continue; const old = out.find(x => x.id === it.id), v = { due: null, on: null, fixed: false, href: '', note: '', done: false, ...it }; if (v.fixed) v.on = v.due;
      if (old) { const moved = old.due !== v.due; Object.assign(old, v, { done: old.done, on: v.fixed ? v.due : moved ? null : old.on }); } else out.push(v); }
    return out;
  }
  // הוספה: הכול מסתדר מחדש לפי דחיפות, חוץ ממה שנקבע לו יום ידנית
  const place = (list, items, today) => arrange(merge(list, items).map(x => !x.done && !x.fixed && !x.pin ? { ...x, on: null } : x), today);
  // הסידור: הדחוף קודם, עד שתי משימות ביום, בלי שבת, ותמיד לפני המועד האחרון אם עוד אפשר
  function arrange(list, today, again) {
    const t = num(today), out = list.map(x => ({ ...x })), use = {}, open = x => !x.done && !x.fixed;
    if (again) for (const x of out) if (open(x)) { x.on = null; x.pin = false; }
    for (const x of out) if (open(x) && x.on && (num(x.on) === null || num(x.on) < t)) { x.on = null; x.pin = false; } // לא הספקנו: מקבל יום חדש
    for (const x of out) if (!x.done && x.on) { const d = Math.max(t, num(x.on)); use[d] = (use[d] || 0) + 1; }
    const wait = out.filter(x => open(x) && !x.on).sort((a, b) => String(a.due || '9999').localeCompare(String(b.due || '9999')));
    for (const x of wait) {
      const end = x.due ? num(x.due) ?? Infinity : Infinity, t1 = Math.min(Math.max(t, num(x.start) ?? t), Math.max(t, end)); let d = t1; const free = (d, n) => !sat(d) && (use[d] || 0) < n;
      while (d <= end && d < t1 + 365 && !free(d, 2)) d++;
      if (d > end) { const busy = k => (use[k] || 0) + (sat(k) ? 3 : 0); d = t1; for (let k = t1; k <= end; k++) if (busy(k) < busy(d)) d = k; } // צפוף: היום הכי פנוי לפני המועד, ושבת רק כשאין ברירה
      x.on = iso(d); use[d] = (use[d] || 0) + 1;
    }
    return out;
  }
  const state = (x, today) => x.done ? 'done' : x.due && x.due < today ? 'late' : x.on === today ? 'today' : 'next';
  const order = list => [...list].sort((a, b) => String(a.on || '9999').localeCompare(String(b.on || '9999')) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
  // לפי התקן: עד 75 בתים בשורה, בלי לחתוך אות עברית באמצע, וסיום שורה גם בסוף הקובץ
  const bytes = c => { const n = c.codePointAt(0); return n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4; };
  function fold(line) { let out = '', n = 0; for (const c of line) { const b = bytes(c); if (n + b > 75) { out += '\r\n '; n = 1; } out += c; n += b; } return out; }
  function ics(events, stamp) {
    const d = s => s.replace(/-/g, ''), esc = s => String(s).replace(/[\\,;]/g, '\\$&').replace(/\r?\n/g, '\\n'), at = stamp || new Date().toISOString().replace(/[-:]|\.\d+/g, ''), seen = new Map();
    // שני אירועים שונים עם אותו מזהה היו מוחקים זה את זה ביומן
    const uid = id => { const n = (seen.get(id) || 0) + 1; seen.set(id, n); return encodeURIComponent(id) + (n > 1 ? '-' + n : ''); };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//magia-li//he', ...events.flatMap(e => ['BEGIN:VEVENT', `UID:${uid(e.id)}@magia-li`, `DTSTAMP:${at}`, `DTSTART;VALUE=DATE:${d(e.date)}`, `DTEND;VALUE=DATE:${d(add(e.date, 1))}`, `SUMMARY:${esc(e.title)}`, ...(e.note ? [`DESCRIPTION:${esc(e.note)}`] : []), 'END:VEVENT']), 'END:VCALENDAR'].map(l => fold(l) + '\r\n').join('');
  }
  const api = { merge, arrange, place, state, order, ics, add, num, iso };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Agenda = api;
})(typeof window !== 'undefined' ? window : globalThis);
