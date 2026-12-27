// מנוע ההתאמה של "שלחו למילי קבלה". קוד קבוע: אותו קלט נותן תמיד אותה תשובה, ואין כאן AI.
// expense: {amount, date:'YYYY-MM-DD'} | answers: תשובות לשאלות מ-data/refunds-2026.js | today: 'YYYY-MM-DD'
(function (root) {
  const isDate = s => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false; const t = Date.parse(s + 'T00:00:00Z'); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s; };
  const norm = s => String(s || '').toLowerCase().replace(/[״“”]/g, '"').replace(/[׳’‘`']/g, '').replace(/[\u0591-\u05c7\u200e\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ');
  const plusYear = s => { const [y, m, d] = s.split('-'); return `${+y + 1}-${m}-${m === '02' && d === '29' ? '28' : d}`; };
  const pick = (v, tier) => v !== null && typeof v === 'object' && !Array.isArray(v) ? v[tier] : v;

  function classify(text, DB, { ocr = false } = {}) {
    const t = norm(text), score = (words, not = []) => { let s = t; for (const n of not) s = s.split(norm(n)).join(' '); return Math.max(0, ...words.map(norm).filter(w => s.includes(w)).map(w => w.length)); };
    const topics = DB.topics.map(x => ({ id: x.id, s: score(ocr ? x.words : x.words.concat(x.noOcr || []), x.not) })).filter(x => x.s).sort((a, b) => b.s - a.s).map(x => x.id);
    const offer = DB.offers.map(x => ({ c: x.category, s: score(x.words) })).filter(x => x.s).sort((a, b) => b.s - a.s)[0];
    return { topics, offer: offer ? offer.c : null };
  }

  function era(rule, date, DB) {
    const e = rule.eras;
    let k = null;
    if (e.any) k = date >= DB.war_from ? 'any' : null;
    else if (e.sy26) k = date >= '2025-10-01' && date <= '2026-09-30' ? 'sy26' : date >= DB.war_from && date < '2025-10-01' ? 'syWar' : null;
    else if (date > '2026-12-31') k = null;
    else if (date >= '2026-01-01') k = e.y2026 ? 'y2026' : null;
    else if (date >= DB.war_from) k = e.war ? 'war' : null;
    return k && !(e[k].from && date < e[k].from) ? k : null;
  }

  function pay(p, amount, a) {
    if (p.type === 'flat') {
      const combat = a.combat && (!p.combatMin || a[p.combatMin[0]] >= p.combatMin[1]);
      const cap = p.capCombat ? p.capCombat[combat ? 0 : 1] : pick(p.cap, a.tier);
      return { amount: Math.min(amount, cap), why: `עד ${cap.toLocaleString('he-IL')} ₪` };
    }
    if (p.type === 'perUnit') {
      const n = a[p.unit], rate = pick(p.rate, a.tier), month = pick(p.monthCap, a.tier), year = pick(p.yearCap, a.tier);
      let cap = n * rate; if (month) cap = Math.min(cap, month * Math.ceil(n / 31)); if (year) cap = Math.min(cap, year);
      const word = p.unit === 'months' ? 'לחודש' : 'ליום';
      return { amount: Math.min(amount, cap), why: [`עד ${rate} ₪ ${word}`, month && `${month.toLocaleString('he-IL')} ₪ לחודש`, year && `${year.toLocaleString('he-IL')} ₪ לשנה`].filter(Boolean).join(', ') };
    }
    if (p.type === 'camps') {
      const cap = Math.min(pick(p.cap, a.tier), p.first + (a.campKids - 1) * p.next);
      return { amount: Math.min(amount, cap), why: `${p.first} ₪ לילד הראשון ו-${p.next} ₪ לכל ילד נוסף, עד ${pick(p.cap, a.tier).toLocaleString('he-IL')} ₪ לשנה` };
    }
    if (p.type === 'share') {
      const cap = pick(p.cap, a.tier)[a.kids18 >= 4 ? 2 : a.kids18 ? 1 : 0];
      return { amount: Math.min(amount * p.share, p.per * a.sessions, cap), why: `80% מהעלות, עד ${p.per} ₪ למפגש ועד ${cap.toLocaleString('he-IL')} ₪ בסך הכול` };
    }
    throw new Error('סוג חישוב לא מוכר');
  }

  // verdict: ask = חסרה תשובה | apply = כדאי להגיש | no = לא מתאים | late = המועד עבר | period = אין כללים לתאריך
  function evaluate(ruleId, expense, answers, DB, today) {
    const rule = DB.rules[ruleId], amount = Number(expense.amount);
    if (!rule) throw new Error('מסלול לא מוכר');
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e6) throw new Error('סכום לא תקין');
    if (!isDate(expense.date) || !isDate(today)) throw new Error('תאריך לא תקין');
    if (expense.date > today) throw new Error('התאריך עוד לא הגיע');
    const base = { id: ruleId, title: rule.title, docs: rule.docs, submit: DB.submit[rule.submit], source: DB.page };
    const k = era(rule, expense.date, DB);
    if (!k) return { ...base, verdict: 'period', reason: 'לא מצאתי כלל רשמי לתאריך הזה.' };
    const e = rule.eras[k], deadline = e.deadline || (k === 'any' || expense.date <= DB.war_to ? DB.war_deadline : plusYear(expense.date));
    const verify = k === 'any' && expense.date > DB.war_to; // המקור לא אומר במפורש שטיפול מ-2026 נכלל
    Object.assign(base, { era: k, deadline, verify, days_left: Math.round((Date.parse(deadline) - Date.parse(today)) / 864e5), notes: [...(rule.notes || []), ...(e.notes || []), ...(verify ? [DB.any_note] : [])] });
    if (base.days_left < 0) return { ...base, verdict: 'late', reason: 'המועד להגשה עבר.' };
    const ask = [];
    for (const c of e.checks) {
      const v = answers[c.q];
      if (v === undefined) { ask.push(c.q); continue; }
      const bad = v === null || ('is' in c && v !== c.is) || ('min' in c && !(v >= c.min)) || (c.in && !c.in.includes(v));
      if (v === null) { base.unsure = (base.unsure || []).concat(c.q); continue; }
      if (bad) return { ...base, verdict: 'no', reason: DB.fails[c.q].replace('{min}', c.min) };
    }
    if (ask.length) return { ...base, verdict: 'ask', ask };
    if (base.unsure) return { ...base, verdict: 'unsure', reason: 'חסר פרט כדי לדעת.' };
    const r = pay(e.pay, amount, answers);
    return { ...base, verdict: 'apply', amount: Math.floor(r.amount), why: r.why };
  }

  // כל המסלולים של נושא אחד, והשאלה הבאה שצריך לשאול
  function check(topicId, expense, answers, DB, today) {
    const topic = DB.topics.find(t => t.id === topicId); if (!topic) throw new Error('נושא לא מוכר');
    const results = topic.routes.map(r => evaluate(r, expense, answers, DB, today));
    const open = results.find(r => r.verdict === 'ask');
    return { results, next: open ? open.ask[0] : null };
  }

  // שליפת סכום ותאריך מטקסט של קבלה. זו הצעה בלבד, והמשתמש מאשר או מתקן
  function parseReceipt(text, today) {
    const lines = String(text || '').split(/\n/), nums = s => (s.replace(/\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/g, ' ').match(/(?<![\d.,-])\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?(?![\d-])|(?<![\d.,-])\d{1,6}(?:\.\d{1,2})?(?![\d-])/g) || []).map(x => +x.replace(/,/g, '')).filter(n => n > 0 && n <= 100000);
    // קודם שורת הסה"כ, ורק אם אין כזו שורת "שולם". ספרות של כרטיס, מזומן שנמסר ועודף הם לא המחיר
    const CARD = /כרטיס|אשראי|ויזה|מאסטרקארד|ישראכרט|אמקס|visa|master|amex|\*{2,}|x{3,}|אישור|עסקה|ספרות/i, CASH = /מזומן|עודף|cash|change/i, SUM = /סה["״'׳]*\s*כ|לתשלום|total/i;
    const dec = s => (s.match(/(?<![\d.,])\d{1,3}(?:,\d{3})+\.\d{2}(?!\d)|(?<![\d.,])\d+\.\d{2}(?![\d.])/g) || []).map(x => +x.replace(/,/g, '')).filter(n => n > 0 && n <= 100000);
    // שורת סכום שיש בה מילה של אשראי: קודם אגורות, אחר כך מספר ליד ₪, ורק אם אין פרטי כרטיס גם מספר יחיד
    const near = l => [...l.matchAll(/₪\s*(\d[\d,]*)(?![\d.])|(?<![\d.,*])(\d[\d,]*)\s*(?:₪|ש["״']?ח)/g)].map(m => +(m[1] || m[2]).replace(/,/g, '')).filter(n => n > 0 && n <= 100000);
    const lone = l => { const n = nums(l); return n.length === 1 && !/כרטיס|ספרות|אישור|\*|x{3}/i.test(l) ? n : []; };
    const read = l => !CARD.test(l) ? nums(l) : [dec(l), near(l), lone(l)].find(x => x.length) || [], ok = l => !/לפני|פטור|מע"?מ בלבד|עודף|change/i.test(l);
    const total = lines.filter(l => SUM.test(l) && ok(l)).flatMap(read), paid = lines.filter(l => /שולם|התקבל/.test(l) && !CASH.test(l)).flatMap(read), money = lines.filter(l => !CASH.test(l)).flatMap(dec);
    const amount = total.length ? Math.max(...total) : paid.length ? Math.max(...paid) : money.length ? Math.max(...money) : null;
    const dates = [...String(text || '').matchAll(/(?<!\d)(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/g)].map(m => `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`).filter(d => isDate(d) && d >= '2023-10-07' && d <= today).sort();
    return { amount, date: dates.length ? dates[dates.length - 1] : null };
  }
  const api = { classify, evaluate, check, parseReceipt, isDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Receipts = api;
})(typeof window !== 'undefined' ? window : globalThis);
