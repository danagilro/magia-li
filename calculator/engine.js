// מנוע החישוב של מחשבון 3010. קוד קבוע: אותו קלט נותן תמיד אותה תוצאה, ואין כאן AI.
// קלט: periods [{from,to,tzav8}] מטופס 3010, או days (מספר ימים ב-2026).
//      tier, combat, student, childrenAges [..], prevTzav8Days, gross3m (ברוטו ב-3 החודשים שלפני השירות)
(function (root) {
  const DAY = 86400000;
  const parse = s => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) throw new Error('תאריך לא תקין: ' + s);
    const t = Date.parse(s + 'T00:00:00Z');
    if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s) throw new Error('תאריך לא תקין: ' + s);
    return t / DAY;
  };
  const round = n => Math.round(n * 100) / 100;
  // כמה מהימים 1..days נמצאים אחרי היום after ועד היום to
  const between = (days, after, to = Infinity) => Math.max(0, Math.min(days, to) - after);

  // ימים ייחודיים, כדי שתקופות חופפות לא ייספרו פעמיים
  function daySet(periods) {
    const set = new Map();
    for (const p of periods) {
      const a = parse(p.from), b = parse(p.to);
      if (b < a) throw new Error('תאריך הסיום לפני תאריך ההתחלה');
      if (b - a > 1200) throw new Error('תקופה ארוכה מדי, כדאי לבדוק את התאריכים');
      for (let d = a; d <= b; d++) set.set(d, set.get(d) || !!p.tzav8);
    }
    return set;
  }
  function summarize(periods, year) {
    const set = daySet(periods), y0 = parse(year + '-01-01'), y1 = parse(year + '-12-31');
    const inYear = [...set.keys()].filter(d => d >= y0 && d <= y1).sort((x, y) => x - y);
    let streak = 0, run = 0, last = null;
    for (const d of inYear) { run = last !== null && d === last + 1 ? run + 1 : 1; streak = Math.max(streak, run); last = d; }
    const war0 = parse('2023-10-07');
    const prev = [...set].filter(([d, t8]) => t8 && d >= war0 && d < y0).length;
    return { days: inYear.length, streak, prev, count: (from, to) => [...set.keys()].filter(d => d >= parse(from) && d <= parse(to)).length,
      // לשכר לימוד: עד סוף 2025 נספרים רק ימי צו 8
      tuition: (from, to) => [...set].filter(([d, t8]) => d >= parse(from) && d <= parse(to) && (t8 || d >= y0)).length,
      byMonth: inYear.reduce((m, d) => { const k = new Date(d * 864e5).toISOString().slice(0, 7); m[k] = (m[k] || 0) + 1; return m; }, {}) };
  }

  function calculate(input, R) {
    const s = input.periods && input.periods.length ? summarize(input.periods, R.year) : null;
    const days = s ? s.days : Number(input.days);
    if (!Number.isFinite(days) || days < 0 || days > 365 || days * 2 % 1) throw new Error('מספר הימים צריך להיות בין 0 ל-365');
    const tier = input.tier || null;
    if (tier && !R.tiers.includes(tier)) throw new Error('מדרג לא מוכר');
    const prev = input.prevTzav8Days != null ? Number(input.prevTzav8Days) : (s ? s.prev : 0);
    if (!Number.isFinite(prev) || prev < 0) throw new Error('מספר ימי צו 8 קודמים לא תקין');
    const streak = s ? s.streak : null;           // null = לא ידוע
    const ages = input.childrenAges || [];
    const kids = under => ages.filter(a => a < under).length;
    const total = prev + days;
    const items = [];
    // kind: cash = כסף | wallet = ארנק או שובר | refund = החזר עד תקרה | tax = נקודות זיכוי | percent = אחוז
    const add = (id, title, kind, amount, rule, why, extra) => items.push(Object.assign({
      id, title, kind, amount: amount == null ? null : round(amount), why, conditions: [], needs: [],
      source: R.sources[rule.source], confidence: rule.confidence }, extra));
    const byTier = (id, title, kind, table, rule, why, fn, extra) => {
      if (!tier) add(id, title, kind, null, rule, why, Object.assign({}, extra, { needs: ['tier'] }));
      else if (table[tier] != null) add(id, title, kind, fn(table[tier]), rule, why, extra);
    };

    if (days > 0) {
      let r = R.additional;
      const band = r.bands.filter(b => days >= b.min).pop();
      if (band) add('additional', 'תגמול נוסף', 'cash', band.amount, r, `שירות של ${days} ימים בשנה.`, { conditions: ['הסכום פורסם לשירות בשנת 2025. הסכום לשירות 2026 עשוי להתעדכן.'] });

      r = R.small_expenses;
      if (days < r.below_days && days >= r.min_streak && (streak === null || streak >= r.min_streak))
        add('small_expenses', 'השתתפות בהוצאות אישיות', 'cash', r.amount, r, 'בין 5 ל-9.5 ימים ברצף.', { conditions: streak === null ? ['לפחות 5 ימים ברצף'] : [] });

      r = R.special;
      // ימי צו 8 מהעבר נספרים ל-60, ומעבר ליום ה-60 המצטבר משלמים לפי מדרג. אז גם ימים 1–60 של 2026 יכולים להיות מעבר לו.
      const free = Math.max(0, r.tier_after - prev);                    // כמה ימים של 2026 עוד לא מעבר ל-60 המצטברים
      const flatDays = between(days, r.flat.after, Math.min(r.flat.to, free));
      if (flatDays > 0) add('special_flat', 'תגמול מיוחד, ימים 32–60', 'cash', flatDays * r.flat.per_day, { source: r.flat_source, confidence: 'secondary' }, `${flatDays} ימים × ${r.flat.per_day} ₪.`);
      const over = between(days, r.tier_after);
      const early = between(days, free, r.flat.after);
      // ימים 32–60 שהם גם מעבר ל-60 המצטברים: לפי מדיניות 2026 הסכום הוא לפי מדרג, ובשירות 2025 שולם סכום אחיד. מציגים את הנמוך, ואת הגבוה כאפשרות.
      const both = between(days, Math.max(r.flat.after, free), r.flat.to);
      if (over) byTier('special_tier', 'תגמול מיוחד, מהיום ה-61', 'cash', r.per_day, r, `${over} ימים לפי המדרג.`, x => over * x);
      if (early + both > 0) {
        const x = tier ? r.per_day[tier] : null, open = both > 0 && x != null && r.flat.per_day - x >= 1;
        byTier('special_prev', 'תגמול מיוחד בזכות ימי צו 8 קודמים', 'cash', r.per_day, { source: r.source, confidence: 'interpretation' }, `${early + both} ימים שכבר נמצאים מעבר ל-60 הימים המצטברים.`, v => (early + both) * v,
          { amount_max: open ? round(early * x + both * r.flat.per_day) : null, conditions: [open ? `לא פורסם אם ימים 32–60 משולמים לפי המדרג או לפי ${r.flat.per_day} ₪ ליום. הסכום הוא לפי האפשרות הנמוכה. לאמת במוקד המילואים.` : 'לאמת במוקד המילואים איך נספרים הימים הקודמים'] });
      }

      r = R.personal;
      if (total >= r.min_days) {
        const lo = Math.min(days, between(total, r.after)), hi = Math.min(days, between(total, r.after_alt));
        byTier('personal', 'מענק הוצאות אישיות', 'cash', r.per_day, r, prev ? `${lo} ימים שמעבר ל-40 הימים המצטברים, כולל צו 8 קודם.` : `${lo} ימים אחרי היום ה-40.`, x => lo * x,
          { amount_max: tier ? round(hi * r.per_day[tier]) : null, conditions: hi > lo ? ['באתר המילואים כתוב גם "מהיום ה-31" וגם "מהיום ה-41". הסכום הוא לפי האפשרות הנמוכה.'] : [] });
      }
      r = R.family;
      if (total >= r.min_days && kids(r.child_under)) {
        const n = Math.min(days, between(total, r.after));
        if (n) byTier('family', 'מענק משפחה מוגדל', 'cash', r.per_day, r, prev ? `ילד עד גיל 14, ${n} ימים שמעבר ל-40 הימים המצטברים, כולל צו 8 קודם.` : `ילד עד גיל 14, ${n} ימים אחרי היום ה-40.`, x => n * x);
      }
      r = R.home_base;
      if (total >= (input.combat ? r.min_days_combat : r.min_days)) add('home_base', 'מענק כלכלת הבית', 'cash', r.amount, r, 'למשרת מילואים פעיל.', { conditions: ['מעמד "משרת מילואים פעיל" באתר המילואים'] });
      r = R.summer_camp;
      if (kids(r.child_under) && total >= (input.combat ? R.home_base.min_days_combat : R.home_base.min_days)) {
        const summer = s ? s.count(r.from, r.to) : null;
        // בטוח רק כשיש תאריכים, והמכסה ל"משרת מילואים פעיל" הושלמה עד סוף יוני: אז המעמד נפתח עוד בשנה הזאת
        const sure = summer !== null && prev + s.count(R.year + '-01-01', r.active_by) >= (input.combat ? R.home_base.min_days_combat : R.home_base.min_days);
        if (summer === null || summer >= r.min_days) add('summer_camp', 'מענק קייטנות וצהרונים', sure ? 'cash' : 'refund', r.amount, r, 'ילד מתחת לגיל 16, ולפחות 5 ימי שירות ביולי–אוגוסט.', { conditions: ['סכום אחד, בלי קשר למספר הילדים', 'מעמד "משרת מילואים פעיל" ב-2026'] });
      }
      r = R.home_extra;
      if (days >= r.min_days) byTier('home_extra', 'תוספת למענק כלכלת הבית', 'cash', r.amount, r, 'לפחות 45 ימים, מדרגים א+ עד ב.', x => x);

      r = R.fighter;
      if (days >= r.min_days) byTier('fighter', 'ארנק דיגיטלי (פייטר)', 'wallet', r.per_day, r, 'לפחות 10 ימים, מדרגים א+ עד ב.', p =>
        Math.min(r.cap[tier], between(days, 0, r.steps[0]) * p[0] + between(days, r.steps[0], r.steps[1]) * p[1] + between(days, r.steps[1]) * p[2]));
      r = R.vacation;
      if (days >= r.min_days) byTier('vacation', 'שובר נופש', 'wallet', kids(r.child_under) ? r.child : r.no_child, r, 'לפחות 45 ימים.', v =>
        Math.min(v[2], v[0] + between(days, r.min_days, r.to) * v[1]));

      r = R.mental;
      if (days >= r.min_days) { const k = kids(r.child_under); byTier('mental', 'החזר על טיפול נפשי', 'refund', r.cap, r, 'לפחות 50 ימים, מדרגים א+ עד ב. גם לבן או בת הזוג ולילדים.', c => c[k >= 4 ? 2 : k ? 1 : 0],
        { conditions: ['80% מהעלות ועד 240 ₪ למפגש', 'לבדוק באתר המילואים אם ההגשה כבר נפתחה'] }); }
      r = R.camps;
      const kc = kids(r.child_under);
      if (kc && days >= r.min_days) byTier('camps', 'החזר על קייטנות', 'refund', r.cap, r, 'ילדים עד גיל 16.', c => Math.min(c, r.first + (kc - 1) * r.next), { conditions: ['21 ימי שירות ביולי–אוגוסט, או 3 ימים בחופשות החגים'] });
      r = R.babysitter;
      if (kids(r.child_under) && days >= r.min_streak && (streak === null || streak >= r.min_streak))
        byTier('babysitter', 'החזר על בייביסיטר', 'refund', r.per_day, r, 'לפחות 10 ימים ברצף.', x => { const m = (r.month_cap || {})[tier] || Infinity; return Math.min(r.year_cap[tier], s ? Object.values(s.byMonth).reduce((t, n) => t + Math.min(m, n * x), 0) : days * x); }, { conditions: ['נגד הוכחת תשלום', 'במדרגים א+ ו-א: עד 2,000 ₪ בחודש, ובקיץ ובחגים אפשר לקבל יותר'].concat(streak === null ? ['לפחות 10 ימים ברצף'] : []) });
      r = R.home_repair;
      if (days >= r.min_streak && (streak === null || streak >= r.min_streak))
        byTier('home_repair', 'החזר על בעלי מקצוע לבית', 'refund', r.amount, r, 'לפחות 10 ימים ברצף.', x => x, { conditions: ['תיקון בזמן השירות, נגד קבלה'].concat(streak === null ? ['לפחות 10 ימים ברצף'] : []) });
      r = R.moving;
      if (days >= r.min_days) byTier('moving', 'החזר על מעבר דירה', 'refund', r.amount, r, 'לפחות 45 ימים, מדרגים א+ עד ב.', x => x, { conditions: ['רק אם עברת דירה בזמן השירות'] });
      r = R.birth;
      if (days >= r.min_days) add('birth', 'מענק הארכת חופשת לידה', 'refund', r.amount, r, 'לפחות 45 ימים.', { conditions: ['לידה בשנת 2026', 'בן או בת הזוג האריכו את החופשה ב-21 ימים לפחות'] });
      r = R.special_child;
      if (days >= r.min_days && ages.length) add('special_child', 'מענק משפחה מיוחדת', 'refund', r.amount, r, 'לפחות 45 ימים.', { conditions: ['ילד בחינוך מיוחד או ילד שזכאי לגמלת ילד נכה'] });

      if (input.student) {
        r = R.tuition;
        const n = s ? s.count(r.from, r.to) : days;
        const nt = s ? s.tuition(r.from, r.to) : days;
        if (nt >= r.min_days) byTier('tuition', 'השתתפות בשכר לימוד תשפ״ו', 'percent', r.percent, r, `${nt} ימים.`, x => x, { conditions: ['השירות בין 23.10.2025 ל-30.9.2026, ועד סוף 2025 נספרים רק ימי צו 8', 'בקיזוז מלגות מהמדינה'] });
        r = R.tutoring;
        if (n >= r.min_days) byTier('tutoring', 'החזר על שיעורי עזר', 'refund', r.amount, r, 'לפחות 21 ימים בשנת הלימודים תשפ״ו.', x => x, { conditions: ['נגד קבלה', 'השירות חופף לשנת הלימודים'] });
      }
      if (input.combat) {
        r = R.tax;
        const whole = Math.floor(days), b = r.bands.filter(x => whole >= x.min).pop();
        if (b) {
          const pts = Math.min(r.max_points, b.points + Math.floor(between(whole, r.extra_after) / r.extra_every) * r.extra_points);
          add('tax', 'נקודות זיכוי במס', 'tax', pts * r.point_value, r, `${pts} נקודות, בשנת המס ${R.year + 1}.`, { points: pts, conditions: ['אישור מצה״ל על שירות כלוחם', 'השווי המלא רק למי שמשלם מספיק מס'] });
        }
      }
    }

    // תחליף שכר מוצג בנפרד, כי הוא לא תוספת למשכורת
    let salary = null;
    if (input.gross3m != null && days > 0) {
      const g = Number(input.gross3m), b = R.btl;
      if (!Number.isFinite(g) || g < 0) throw new Error('שכר לא תקין');
      const daily = Math.min(b.max_day, Math.max(b.min_day, g / b.divisor));
      const extra = days % 1 ? null : b.extra_days[days % 7];
      salary = { daily: round(daily), extra_days: extra, amount: round(daily * (days + (extra || 0))), source: R.sources[b.source],
        conditions: ['הערכה לשכיר חודשי, ברוטו', 'ימי ההשלמה מחושבים על כל ימי השנה יחד. ביטוח לאומי עשוי לחשב לפי תקופות.'] };
    }
    const sum = kind => round(items.filter(i => i.kind === kind && i.amount != null).reduce((t, i) => t + i.amount, 0));
    return { days, prev, streak, tier, items, salary, totals: { cash: sum('cash'), wallet: sum('wallet') }, missing: tier ? [] : ['tier'] };
  }
  const api = { calculate, summarize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Calc3010 = api;
})(typeof window !== 'undefined' ? window : globalThis);
