// "מה פספסתי מאז 2023?": בודק תשובות מול data/missed-2026.js. תשובה null = "לא יודע/ת". בלי AI ובלי רשת.
(function (root) {
  const TIERS = { 'a+': 'א+', a: 'א', b: 'ב', c: 'ג', d: 'ד', e: 'ה' };
  function test(need, a) {
    const no = [], miss = [];
    for (const [k, w] of Object.entries(need)) { const v = a[k]; if (v === null || v === undefined) miss.push(k); else if (Array.isArray(w) ? !w.includes(v) : typeof w === 'number' ? !(v >= w) : v !== w) no.push(k); }
    return { no, miss };
  }
  // סכום: כשחסר פרט, מציגים את כל האפשרויות ולא בוחרים אחת
  function sum(s, a, need) {
    if (typeof s === 'string') return s;
    if (s.from) return s.from.find(([n]) => a.tz >= n)[1];
    if (s.combat) { if (s.combatFrom && !(a.tz >= s.combatFrom)) return s.combat[1]; return a.combat === true ? s.combat[0] : a.combat === false ? s.combat[1] : `${s.combat[1]}, או ${s.combat[0]} במערך הלוחם`; }
    if (s.tier[a.tier]) return s.tier[a.tier];
    const by = {}; for (const [t, x] of Object.entries(s.tier)) if (!need.tier || need.tier.includes(t)) (by[x] ||= []).push(TIERS[t]);
    return Object.entries(by).map(([x, t]) => `${x} (מדרג ${t.join(', ')})`).join('. ');
  }
  function era(item, k, a, DB) {
    const r = item[k]; if (!r || !(k === 'war' ? a.tz > 0 : a.d26 > 0)) return null;
    const { no, miss } = test(r.need, a), notes = [r.maybe, r.note, r.extra && !test(r.extra.need, a).no.length && r.extra.note].filter(Boolean);
    return { era: k, id: item.id, topic: item.topic, title: item.t, verdict: no.length ? 'no' : miss.length || r.maybe ? 'maybe' : 'yes', why: no.map(x => DB.no[x].replace('{n}', r.need[x])), miss: miss.map(x => DB.miss[x]), sum: sum(r.sum, a, r.need), notes, deadline: k === 'war' ? r.deadline || DB.war_deadline : null };
  }
  // מי ששירתו פחות ימים מהרצף הנדרש, אין להם רצף. לא שואלים ולא מציגים כ"חסר"
  const derive = a => ({ ...a, s45: a.tz < 45 ? false : a.s45, d25: a.tz < 30 ? a.tz : a.d25, s10: a.d26 < 10 ? false : a.s10, s14: a.d26 < 14 ? false : a.s14 });
  function run(a, picked, DB) {
    a = derive(a);
    const rank = { yes: 0, maybe: 1 }, chosen = DB.items.filter(i => i.with ? i.with.some(x => picked.includes(x)) : picked.includes(i.id)), all = chosen.flatMap(i => ['war', 'y26'].map(k => era(i, k, a, DB))).filter(Boolean);
    // דחוף קודם: 2023 עד 2025 לפני 2026, ובתוכם ודאי לפני "לבדוק"
    const by = (x, y) => (x.era !== 'war') - (y.era !== 'war') || rank[x.verdict] - rank[y.verdict];
    const good = all.filter(r => r.verdict !== 'no').sort(by), no = chosen.filter(i => !i.with && !good.some(r => r.id === i.id)).map(i => { const r = all.filter(x => x.id === i.id); return { title: i.t, why: [...new Set(r.length ? r.flatMap(x => x.why) : [i.war ? 'זה רק על שירות בצו 8 עד סוף 2025.' : 'זה רק על שירות ב-2026.'])] }; });
    const more = DB.items.filter(i => !i.with && !picked.includes(i.id)).map(i => ({ id: i.id, title: i.t, hint: i.hint, r: ['war', 'y26'].map(k => era(i, k, a, DB)).filter(r => r && r.verdict !== 'no') })).filter(x => x.r.length);
    return { good, no, more };
  }
  // אילו שאלות המשך באמת משנות משהו לפי מה שנבחר
  function follow(a, picked, DB) {
    const ask = new Set();
    for (const i of DB.items.filter(i => i.with ? i.with.some(x => picked.includes(x)) : picked.includes(i.id))) for (const k of ['war', 'y26']) {
      const r = i[k]; if (!r || !(k === 'war' ? a.tz > 0 : a.d26 > 0) || ['tz', 'd26'].some(x => r.need[x] && !(a[x] >= r.need[x])) || (r.need.s45 && !(a.tz >= 45)) || (r.need.s10 && !(a.d26 >= 10)) || (r.need.s14 && !(a.d26 >= 14))) continue;
      for (const q of Object.keys(r.need)) if (q !== 'tz' && q !== 'd26') ask.add(q);
      if (r.sum.combat) ask.add('combat'); if (r.sum.tier) ask.add('tier');
    }
    return ['combat', 's45', 'd25', 'tier', 's10', 's14', 'kid14', 'camp26'].filter(q => ask.has(q));
  }
  const API = { run, follow };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Missed = API;
})(typeof window !== 'undefined' ? window : globalThis);
