// "מילי, תצילי לי את הסמסטר". קוד קבוע, בלי AI: אותו קלט נותן תמיד אותה תוכנית.
// input: { semester:'a'|'b', periods:[{from,to}], courses:[{name,credits,a,b,c,due,grade,locked}], cs, long300, usedCourses, usedCredits, degreeCredits, avg, avgCredits }
(function (root) {
  const DAY = 864e5, num = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s ? Date.parse(s + 'T00:00:00Z') / DAY : null;
  const iso = n => new Date(n * DAY).toISOString().slice(0, 10), add = (s, n) => iso(num(s) + n), round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
  // תקופות צמודות או חופפות הן רצף אחד
  function merge(periods) {
    const v = periods.map(p => { const f = num(p.from), t = num(p.to); if (f === null || t === null || t < f || t - f > 400) throw new Error('תאריכי השירות לא תקינים'); return { f, t }; }).sort((x, y) => x.f - y.f), out = [];
    for (const p of v) { const l = out[out.length - 1]; if (l && p.f <= l.t + 1) l.t = Math.max(l.t, p.t); else out.push({ ...p }); }
    return out;
  }
  const count = (runs, from, to) => runs.reduce((s, r) => s + Math.max(0, Math.min(r.t, num(to)) - Math.max(r.f, num(from)) + 1), 0);
  function group(input, R) {
    const runs = merge(input.periods), s = R.semesters[input.semester], days = count(runs, s.from, s.to), year = count(runs, R.year_from, R.semesters.b.to), pre = count(runs, R.pre.from, R.pre.to);
    let g = days >= R.groups[3] ? 3 : days >= R.groups[2] ? 2 : days >= R.groups[1] ? 1 : 0, why = `${days} ימים ב${s.title}`;
    if (g < 2 && year >= R.year_group2) { g = 2; why = `${year} ימים בכל שנת הלימודים`; }
    if (g < 2 && input.semester === 'a' && pre >= R.pre.min) { g = 2; why = `${pre} ימים באוגוסט–אוקטובר 2026`; }
    if (input.long300) { g = 4; why = 'ייעודי קדמי, 300 ימים ומעלה במהלך הלימודים'; }
    const need = g >= 3 ? null : R.groups[g + 1];
    return { group: g, why, days, year, next: need && need > days ? { group: g + 1, days: need - days } : null, runs };
  }
  // האם השירות מונע את המועד: בזמן השירות, או פחות מ-4 ימים אחרי שירות של 4 ימים ברצף לפחות
  function blocked(date, runs, r) {
    const d = num(date); if (d === null) return null;
    for (const p of runs) { const len = p.t - p.f + 1;
      if (d >= p.f && d <= p.t) return { type: 'during', run: p, len };
      if (d > p.t && d - p.t < r.after_days && len >= r.min_period) return { type: 'after', run: p, len }; }
    return null;
  }
  function exam(c, g, input, R, runs, today) {
    const s = R.semesters[input.semester], E = R.exam, dates = ['a', 'b', 'c'].filter(k => num(c[k]) !== null).map(k => { const x = blocked(c[k], runs, E), last = runs.filter(p => p.t < num(c[k])).pop(); return { moed: k, date: c[k], past: num(c[k]) < num(today), blocked: x && x.type, run: x && x.run, len: x && x.len, prep: x || !last ? null : num(c[k]) - last.t - 1 }; });
    const ab = dates.filter(d => d.moed !== 'c'), hit = ab.filter(d => d.blocked), open = dates.filter(d => !d.blocked && !d.past), acts = [];
    const longRun = runs.some(p => Math.min(p.t, num(s.to)) - Math.max(p.f, num(s.from)) + 1 >= E.streak) || count(runs, s.from, s.to) >= E.total;
    let status = 'ok', special = false, by = null;
    if (!dates.length) return { status: 'none', dates, acts, special };
    if (hit.length) by = iso(Math.max(...hit.map(d => d.run.t)) + E.request_days);
    if (ab.length === 2 && hit.length === 2) { status = 'special'; special = true; acts.push('שני המועדים נופלים על השירות. מגיע מועד מיוחד.'); if (open.length) acts.push('מועד ג׳ פנוי. כדאי לברר אם הוא המועד המיוחד.'); }
    else if (hit.length) {
      status = 'moved'; const free = ab.find(d => !d.blocked);
      if (free && free.past) acts.push(`מועד ${free.moed === 'a' ? 'א׳' : 'ב׳'} כבר היה. אם נכשלת בו, מגיע מועד מיוחד. אם לא ניגשת אליו, כדאי לברר עם מינהל הסטודנטים מה אפשר.`);
      else if (free) acts.push(`לגשת למועד ${free.moed === 'a' ? 'א׳' : 'ב׳'}. אם נכשלים בו, מגיע מועד מיוחד.`); else acts.push('המועד הזה נופל על השירות. כדאי להוסיף את המועד השני כדי לבדוק זכאות.');
      if (free && hit.some(d => d.blocked === 'during' && d.len >= E.waive_streak)) acts.push('אם עוברים ורוצים לוותר על הציון, אפשר לבקש מועד מיוחד.');
      if (hit.some(d => d.len === 1)) acts.push('בשירות של יום אחד נבחנים במועד הקרוב שמתקיים ממילא.');
    } else if (longRun) { status = 'choice'; acts.push('בזכות אורך השירות אפשר לבקש מועד מיוחד אחד נוסף, אם לא ניגשים לשני המועדים, ולא לשיפור ציון חיובי.'); }
    if (g >= 2 && dates.length === 3 && !input.cs) {
      const best = [...open].sort((x, y) => (y.prep ?? 999) - (x.prep ?? 999)).slice(0, 2).sort((x, y) => num(x.date) - num(y.date));
      if (best.length === 2 && status !== 'special') acts.push(`מותר לבחור 2 מתוך 3 מועדים. הכי הרבה זמן להתכונן: ${best.map(d => ({ a: 'א׳', b: 'ב׳', c: 'ג׳' })[d.moed]).join(' ו-')}.`);
    }
    by = status === 'ok' || status === 'choice' ? null : by;
    return { status, dates, acts, special, by, late: !!by && num(by) < num(today) };
  }
  function work(c, input, R, runs, today) {
    const x = blocked(c.due, runs, R.work); if (!x) return num(c.due) === null ? null : { status: 'ok', date: c.due };
    const exempt = x.type === 'during' && x.len > R.work.exempt_over;
    const by = iso(x.run.t + R.work.request_days);
    return { status: exempt ? 'exempt' : 'delay', date: c.due, by, late: num(by) < num(today), text: exempt ? 'שירות של יותר מ-14 ימים: פטור מהמטלות של אותה תקופה. המשקל עובר לבחינה.' : 'מגיעה דחייה, מטלה חלופית או פטור, לפי החלטת המרצה.' + (x.type === 'during' && x.len > R.work.exempt_chapter ? ' בתקנון יש גם סעיף שלפיו שירות של יותר מ-12 ימים פוטר מהמטלות, אז כדאי לבקש פטור.' : '') };
  }
  const mean = list => { const w = list.reduce((s, c) => s + c.credits, 0); return w ? list.reduce((s, c) => s + c.grade * c.credits, 0) / w : null; };
  // בודקים את כל הצירופים המותרים ובוחרים את זה שמעלה הכי הרבה את הממוצע. בשוויון: פחות קורסים
  function convert(input, g, R) {
    const P = R.pass, all = input.courses.filter(c => Number.isFinite(c.grade) && c.credits > 0); if (!all.length) return null;
    const base = Number.isFinite(input.avg) && input.avgCredits > 0 ? [{ grade: input.avg, credits: input.avgCredits }] : [];
    const quota = Math.max(0, Math.min(P[g] || 0, P.degree_max - (input.usedCourses || 0))), room = input.degreeCredits > 0 ? input.degreeCredits * P.degree_share - (input.usedCredits || 0) : null;
    const can = all.filter(c => c.grade >= P.min_grade && !c.locked).slice(0, 16), before = mean([...base, ...all]); let best = { set: [], avg: before };
    for (let m = 1; m < 1 << can.length; m++) {
      const set = can.filter((_, i) => m >> i & 1); if (set.length > quota || room !== null && set.reduce((s, c) => s + c.credits, 0) > room + 1e-9) continue;
      const rest = [...base, ...all.filter(c => !set.includes(c))], avg = mean(rest); if (avg === null) continue;
      if (avg > best.avg + 1e-9 || Math.abs(avg - best.avg) <= 1e-9 && set.length < best.set.length) best = { set, avg };
    }
    const gain = best.avg - before, sem = mean(all), semAfter = mean(all.filter(c => !best.set.includes(c)));
    return { quota, room, before: round(before), after: round(best.avg), gain: round(gain, 2), pick: gain >= 0.05 ? best.set.map(c => c.name) : [], semester: round(sem), semesterAfter: semAfter === null ? null : round(semAfter), whole: !!base.length };
  }
  // מהחזרה ועד הבחינות: בכל קטע מתמקדים בבחינה הקרובה
  function study(items, runs, today) {
    const last = runs.length ? runs[runs.length - 1].t + 1 : 0, start0 = Math.max(last, num(today)); let start = start0; const out = [];
    const list = items.map(x => { const d = x.exam.dates.filter(d => !d.blocked && num(d.date) > start0)[0]; return d && { name: x.name, d: num(d.date), moed: d.moed }; }).filter(Boolean).sort((a, b) => a.d - b.d);
    for (const x of list) { if (x.d - 1 >= start) { out.push({ name: x.name, moed: x.moed, from: iso(start), to: iso(x.d - 1), exam: iso(x.d), days: x.d - start }); start = x.d + 1; } else out.push({ name: x.name, moed: x.moed, exam: iso(x.d), days: 0 }); }
    return out;
  }
  function plan(input, R, today) {
    if (!R.semesters[input.semester]) throw new Error('סמסטר לא מוכר'); if (!input.periods.length) throw new Error('חסרים תאריכי שירות');
    const g = group(input, R), courses = input.courses.map(c => ({ name: c.name, credits: c.credits, exam: exam(c, g.group, input, R, g.runs, today), work: work(c, input, R, g.runs, today) }));
    const G = g.group, rights = ['הקלטות של כל השיעורים, או עזרה פעילה מצוות הקורס כשאין הקלטה', 'להמשיך לקורס הבא גם בלי שנבחנת בקורס הקדם בגלל השירות'];
    if (G >= 1) rights.push('2 נ״ז על 10 ימי מילואים ב-12 חודשים, אם היית בלימודים באותו זמן', 'דחיית מטלות שמועדן בשבוע שלפני מועד מיוחד');
    // תקופת הבחינות לפי המועדים שהוזנו, מהראשון עד האחרון
    const ds = input.courses.flatMap(c => [c.a, c.b, c.c]).filter(Boolean).sort();
    if (ds.length && count(g.runs, ds[0], ds[ds.length - 1]) >= R.exam.period_total) rights.push('10 ימי מילואים לפחות בתוך תקופת הבחינות, גם לא ברצף: אפשר לבחור מועד מיוחד אחד נוסף');
    if (G >= 2) rights.push(`פטור של עד ${R.exempt[G]} נ״ז מקורסים שאינם חובה, ועד ${R.exempt.degree_max} בכל התואר (8 במשפטים)`, input.cs ? (G >= 3 ? 'הציון הגבוה מבין שני המועדים בכל הקורסים' : 'הציון הגבוה מבין שני המועדים בשני קורסים שבוחרים לפני תקופת הבחינות') : 'הערכה חלופית ב-3 בחינות לפחות, מתוך הקורסים שבית הספר פרסם', `המרת ציון ל״עובר״ בעד ${R.pass[G]} קורסים`, 'פחות מטלות, ושבוע נוסף בלי חובת נוכחות אחרי החזרה', 'ביטול קורס מאוחר בלי חיוב');
    if (G >= 2 && input.cs) rights.push('מועד שלישי בקורסי חובה. שימו לב: הציון השלישי קובע, גם אם הוא נמוך יותר');
    if (G >= 3) rights.push('תוספת זמן של 25% בבחינות', ...(input.cs ? [] : ['הציון הטוב מבין שני המועדים']), 'פטור מנוכחות עד סוף הסמסטר');
    if (G >= 4) rights.push('מלווה אישי עד סוף התואר, ושעות חונכות ככל האפשר');
    const deadlines = courses.flatMap(c => [c.exam.by && c.exam.status !== 'ok' && { date: c.exam.by, late: c.exam.late, text: `בקשה למועד מיוחד: ${c.name}` }, c.work && c.work.by && { date: c.work.by, late: c.work.late, text: `בקשה על המטלה: ${c.name}` }]).filter(Boolean);
    for (const p of g.runs) if (p.t - p.f + 1 > R.notice.over_days && p.f - R.notice.before_days >= num(today)) deadlines.push({ date: iso(p.f - R.notice.before_days), text: 'להודיע למינהל הסטודנטים על היציאה למילואים' });
    return { ...g, courses, rights, convert: convert(input, G, R), study: study(courses, g.runs, today), deadlines: deadlines.sort((a, b) => a.date.localeCompare(b.date)), clashes: courses.reduce((n, c) => n + c.exam.dates.filter(d => d.blocked).length + (c.work && c.work.status !== 'ok' ? 1 : 0), 0) };
  }
  // לוח מבחנים מטקסט או מצילום: בכל שורה שם קורס ותאריכים
  // מספר בלי "נ״ז": כשיש שניים, האחרון הוא הנ״ז. 1 או 2 צמוד לשם ("סטטיסטיקה 2") הוא חלק מהשם
  function bareCredits(rest) {
    const all = [...rest.matchAll(/(?:^|[\s|,\t])([1-9](?:\.5)?)(?=$|[\s|,\t])/g)], m = all[all.length - 1];
    return !m || all.length === 1 && +m[1] <= 2 && /[א-תa-z] ?$/i.test(rest.slice(0, m.index + 1)) && !/[|,\t]/.test(m[0]) ? null : m;
  }
  function parseSchedule(text) {
    const RE = /(?<!\d)(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/g, out = [];
    for (const raw of String(text || '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').split('\n')) {
      const d = [...raw.matchAll(RE)].map(m => `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`).filter(x => num(x) !== null).sort().slice(0, 3); if (!d.length) continue;
      const rest = raw.replace(RE, ' '), cr = rest.match(/(?:^|\s)(\d(?:\.5)?)\s*(?:נ["״']?ז|נק)/) || bareCredits(rest);
      const name = (cr ? rest.slice(0, cr.index) + ' ' + rest.slice(cr.index + cr[0].length) : rest).replace(/מועד\s*[אבג]['׳]?/g, ' ').replace(/\d{1,2}:\d{2}/g, ' ').replace(/נ["״']?ז|נק["׳']?/g, ' ').replace(/[|,;\t_]+/g, ' ').replace(/\s[-–]\s|\s{2,}/g, ' ').replace(/^[\s\-–:.]+|[\s\-–:.]+$/g, '').trim();
      if (name.replace(/[^א-תa-z]/gi, '').length < 2) continue;
      // נשאר בשם שבר של תאריך: הקריאה של השורה השתבשה, ולכן לא סומכים על אף תאריך בה
      if (/\d\/|\/\d/.test(name)) { const n = name.replace(/\S*(?:\d\/|\/\d)\S*/g, ' ').replace(/\s+/g, ' ').trim(); if (n.length > 1) out.push({ name: n.slice(0, 60), credits: null, bare: false, a: '', b: '', c: '', doubt: true }); continue; }
      out.push({ name: name.slice(0, 60), credits: cr ? +cr[1] : null, bare: !!cr && !/נ["״']?ז|נק/.test(cr[0]), a: d[0], b: d[1] || '', c: d[2] || '' });
    }
    // "סטטיסטיקה 1" ו"סטטיסטיקה 2": אם בלי המספר השמות זהים, המספר הוא חלק מהשם ולא נ״ז
    const names = out.map(c => c.name);
    return out.slice(0, 16).map(({ bare, ...c }) => bare && names.filter(x => x === c.name).length > 1 ? { ...c, name: `${c.name} ${c.credits}`, credits: null } : c);
  }
  const api = { plan, group, convert, parseSchedule, merge, add };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Semester = api;
})(typeof window !== 'undefined' ? window : globalThis);
