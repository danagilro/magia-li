// תוכנית השלמה ולו״ז למידה. קוד קבוע, בלי AI: אותו קלט נותן תמיד אותו לו״ז.
// input: { courses:[{id,name,missed,len,mat,level,exam,hours}], week:[שעות לכל יום, ראשון עד שבת], off:[{from,to}], done:[בלוקים שכבר בוצעו], start:התאריך הראשון ללימוד (רשות) }
// ההערכות (כמה זמן לוקח שיעור או חזרה) הן שלנו, ואפשר לשנות את השעות של כל קורס.
(function (root) {
  const DAY = 864e5, U = 30; // יחידת זמן: חצי שעה
  const num = s => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null; const t = Date.parse(s + 'T00:00:00Z'); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s ? t / DAY : null; };
  const iso = n => new Date(n * DAY).toISOString().slice(0, 10), dow = n => new Date(n * DAY).getUTCDay();
  const MAT = { rec: 1, sum: .7, none: 1.3 }, REVIEW = { easy: 3, mid: 6, hard: 10 }, OPEN_DAYS = 28, SESSION = 3;
  // כמה חצאי שעות צריך לכל קורס: קודם להשלים שיעורים, אחר כך לתרגל ולחזור
  function load(c) {
    const missed = Math.max(0, Math.round(+c.missed || 0)), per = Math.max(1, Math.ceil((c.len || 1.5) * (MAT[c.mat] || 1) * 60 / U));
    const catchUp = missed * per, review = (REVIEW[c.level] || REVIEW.mid) * 60 / U, own = Number.isFinite(c.hours) ? Math.max(1, Math.round(c.hours * 60 / U)) : null;
    return { missed, per, catchUp: own === null ? catchUp : Math.min(catchUp, own), total: own === null ? catchUp + review : own };
  }
  const label = (l, from, n) => {
    if (from >= l.catchUp) return 'תרגול וחזרה';
    const to = Math.min(from + n, l.catchUp), a = Math.floor(from / l.per) + 1, b = Math.min(l.missed, Math.floor((to - 1) / l.per) + 1), mid = from % l.per > 0, cut = to < Math.min(b * l.per, l.catchUp), p = [];
    if (a === b) p.push(`${mid ? cut ? 'להמשיך' : 'לסיים' : cut ? 'להתחיל' : 'להשלים'} שיעור ${a}`);
    else { // "להשלים" רק על שיעור שבאמת מסתיים במפגש הזה
      const x = mid ? a + 1 : a, y = cut ? b - 1 : b; if (mid) p.push(`לסיים שיעור ${a}`); if (x === y) p.push(`להשלים שיעור ${x}`); else if (x < y) p.push(`להשלים שיעורים ${x}–${y}`); if (cut) p.push(`להתחיל שיעור ${b}`); }
    if (l.missed === 1) p[0] = p[0].replace('שיעור 1', 'את השיעור');
    return (p.length > 1 ? p.slice(0, -1).join(', ') + ' ו' + p.at(-1) : p[0]) + (l.missed > 1 ? ` מתוך ${l.missed}` : '') + (from + n > l.catchUp ? ', ולתרגל' : '');
  };
  function build(input, today) {
    const t0 = num(today); if (t0 === null) throw new Error('תאריך לא תקין');
    const off = (input.off || []).map(p => ({ f: num(p.from), t: num(p.to) })); if (off.some(p => p.f === null || p.t === null || p.t < p.f)) throw new Error('התאריכים שבהם אין לימודים לא תקינים');
    const done = (input.done || []).filter(b => b.done), units = id => done.filter(b => b.id === id).reduce((s, b) => s + b.min / U, 0);
    const list = input.courses.map(c => { const l = load(c), e = num(c.exam); return { id: c.id, name: c.name, l, exam: e, end: e === null ? t0 + OPEN_DAYS : e, at: Math.min(l.total, units(c.id)) }; });
    const past = list.filter(c => c.exam !== null && c.exam <= t0), live = list.filter(c => !past.includes(c)), exams = new Set(live.map(c => c.exam)), last = Math.max(t0, ...live.map(c => c.end));
    const from0 = Math.max(t0, num(input.start) ?? t0);
    const cap = d => d < from0 || off.some(p => d >= p.f && d <= p.t) || exams.has(d) ? 0 : Math.max(0, Math.round((input.week[dow(d)] || 0) * 60 / U) - (d === t0 ? done.filter(b => b.date === today).reduce((s, b) => s + b.min / U, 0) : 0));
    const pre = [0]; for (let d = t0; d < last; d++) pre.push(pre.at(-1) + cap(d));
    const sum = (a, b) => b <= a ? 0 : pre[Math.min(b, last) - t0] - pre[a - t0]; // סכומים מוכנים מראש
    // keep: לאילו קורסים שומרים מפגש חזרה אחד בימים הפנויים האחרונים לפני המבחן. מהמבחן המאוחר למוקדם, כדי שמבחנים צמודים לא יתפסו את אותו יום
    function run(strict, keep) {
      const cs = live.map(c => ({ ...c, left: c.l.total - c.at, res: {}, hold: 0 })), out = [], taken = {};
      for (const c of [...cs].sort((a, b) => b.end - a.end)) if (keep && keep.has(c.id) && c.exam !== null) { let want = Math.min(SESSION, c.left, Math.max(0, c.l.total - c.l.catchUp)); for (let d = c.end - 1; want > 0 && d >= t0; d--) { const n = Math.min(want, cap(d) - (taken[d] || 0)); if (n > 0) { c.res[d] = n; c.hold += n; taken[d] = (taken[d] || 0) + n; want -= n; } } }
      const put = (c, d, n) => { const prev = out.find(b => b.date === d && b.id === c.id); if (prev && prev.from + prev.n === c.at) prev.n += n; else out.push({ date: d, id: c.id, name: c.name, from: c.at, n, l: c.l }); c.at += n; c.left -= n; };
      for (let d = t0; d < last; d++) {
        const open = cs.filter(c => c.left > 0 && c.end > d); let full = cap(d), put0 = 0; if (!full || !open.length) continue;
        // לא ממלאים את כל היום אם אין צורך: כמה באמת חייבים כדי לעמוד בכל המבחנים
        const need = strict ? 9 : Math.max(...open.map(c => { const av = sum(d, c.end); return av ? open.filter(x => x.end <= c.end).reduce((s, x) => s + x.left, 0) / av : 9; }));
        const pace = Math.min(full, Math.max(2, Math.ceil(full * need * 1.15))), used = {}, held = open.filter(c => c.res[d]).map(c => [c, c.res[d]]);
        for (const [c, n] of held) { c.hold -= n; put0 += n; } let room = Math.max(0, pace - put0); // המקום של החזרות שמור
        while (room > 0) {
          const free = c => c.left - c.hold - (c.res[d] || 0), can = open.filter(c => free(c) > 0); if (!can.length) break;
          const score = c => (c.left / Math.max(1, sum(d, c.end))) * (c.end === d + 1 ? 50 : 1) * (used[c.id] ? .35 : 1);
          const c = can.sort((a, b) => strict ? a.end - b.end : score(b) - score(a) || a.end - b.end)[0], n = Math.min(free(c), room, SESSION); put(c, d, n); room -= n; used[c.id] = 1;
        }
        for (const [c, n] of held) put(c, d, n);
      }
      return { out, miss: cs.filter(c => c.left > 0).map(c => ({ id: c.id, name: c.name, hours: c.left * U / 60 })) };
    }
    const lack = r => r.miss.reduce((s, m) => s + m.hours, 0), keep = new Set(live.map(c => c.id)); let r = run(false, keep), best = r;
    while (r.miss.length && keep.size) { // לא נכנס: מוותרים על החזרה השמורה רק בקורס שחסר לו, ואם אין כזה במבחן הקרוב
      const drop = r.miss.filter(m => keep.has(m.id)).map(m => m.id); for (const id of drop.length ? drop : [live.filter(c => keep.has(c.id)).sort((a, b) => a.end - b.end)[0].id]) keep.delete(id); r = run(false, keep); if (lack(r) < lack(best)) best = r; }
    if (best.miss.length) { const x = run(true); if (lack(x) < lack(best)) best = x; } r = best;
    const blocks = r.out.map(b => ({ key: `${b.id}-${b.from}`, date: iso(b.date), id: b.id, name: b.name, min: b.n * U, what: label(b.l, b.from, b.n), done: false }));
    return { blocks: [...done, ...blocks], miss: r.miss, past: past.map(c => c.name), hours: blocks.reduce((s, b) => s + b.min, 0) / 60, end: blocks.length ? blocks.at(-1).date : null,
      courses: list.map(c => ({ id: c.id, name: c.name, exam: c.exam === null ? null : iso(c.exam), hours: c.l.total * U / 60, catchUp: c.l.catchUp * U / 60, missed: c.l.missed })) };
  }
  const late = (blocks, today) => blocks.filter(b => !b.done && b.date < today);
  const api = { build, late, load, label, num, iso, dow };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Study = api;
})(typeof window !== 'undefined' ? window : globalThis);
