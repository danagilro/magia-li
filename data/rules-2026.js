// כללי החישוב לשירות מילואים בשנת 2026. נתונים בלבד, בלי חישוב.
// זה הקובץ שסוכן 3010 ב-Kotama מתחזק. החישוב עצמו: calculator/engine.js
// confidence: official = כתוב במקור רשמי | secondary = רק במקור משני | conflict = המקור הרשמי סותר את עצמו | interpretation = פרשנות שלנו
(function (root) {
  const RULES = {
    year: 2026,
    checked_at: '2026-12-24',
    tiers: ['a+', 'a', 'b', 'c', 'd', 'e'],
    sources: {
      policy: 'https://www.miluim.idf.il/articles-list/%D7%9E%D7%93%D7%99%D7%A0%D7%99%D7%95%D7%AA-2026/',
      tagmulim: 'https://www.miluim.idf.il/articles-list/%D7%AA%D7%92%D7%9E%D7%95%D7%9C%D7%99%D7%9D-2025',
      active: 'https://www.miluim.idf.il/articles-list/%D7%9E%D7%A9%D7%A8%D7%AA-%D7%9E%D7%99%D7%9C%D7%95%D7%90%D7%99%D7%9D-%D7%A4%D7%A2%D7%99%D7%9C',
      fund: 'https://www.miluim.idf.il/api/v1/Media/a5lkccg4/%D7%AA%D7%A7%D7%A0%D7%95%D7%9F-%D7%A7%D7%A8%D7%9F-%D7%94%D7%A1%D7%99%D7%95%D7%A2-plus-%D7%9E%D7%A1%D7%9E%D7%9A-%D7%9E%D7%A9%D7%9C%D7%99%D7%9D-plus-%D7%94%D7%95%D7%A8%D7%90%D7%AA-%D7%9E%D7%A2%D7%91%D7%A8-57.pdf',
      tax: 'https://www.gov.il/he/pages/pa181225-1',
      dismissal: 'https://www.kolzchut.org.il/he/%D7%90%D7%99%D7%A1%D7%95%D7%A8_%D7%A4%D7%99%D7%98%D7%95%D7%A8%D7%99%D7%9D_%D7%90%D7%95_%D7%A4%D7%92%D7%99%D7%A2%D7%94_%D7%91%D7%AA%D7%A0%D7%90%D7%99_%D7%94%D7%A2%D7%A1%D7%A7%D7%AA_%D7%A2%D7%95%D7%91%D7%93%D7%99%D7%9D_%D7%A9%D7%99%D7%A6%D7%90%D7%95_%D7%9C%D7%A9%D7%99%D7%A8%D7%95%D7%AA_%D7%9E%D7%99%D7%9C%D7%95%D7%90%D7%99%D7%9D',
      spouse: 'https://www.gov.il/BlobFolder/legalinfo/tak-14498/he/laws_tk-14498.pdf',
      btl: 'https://www.btl.gov.il/HaravotBarzel1/KizbeotHB/MiloeimHB/Pages/MsrtimMiloeim.aspx',
      special: 'https://www.kolzchut.org.il/he/%D7%AA%D7%92%D7%9E%D7%95%D7%9C_%D7%9E%D7%99%D7%95%D7%97%D7%93_%D7%9C%D7%97%D7%99%D7%99%D7%9C%D7%99_%D7%9E%D7%99%D7%9C%D7%95%D7%90%D7%99%D7%9D'
    },
    // תגמול נוסף: לא מצטבר, נקבעת מדרגה אחת. הסכומים פורסמו לשירות 2025 (שולם במאי 2026).
    additional: { bands: [{ min: 10, amount: 1452 }, { min: 15, amount: 2904 }, { min: 20, amount: 4356 }, { min: 37, amount: 5808 }], source: 'tagmulim', confidence: 'official' },
    small_expenses: { min_streak: 5, below_days: 10, amount: 266, source: 'tagmulim', confidence: 'official' },
    // תגמול מיוחד: ימים 32–60 סכום אחיד, ומהיום ה-61 לפי מדרג
    special: { flat: { after: 31, to: 60, per_day: 133.33 }, tier_after: 60, per_day: { 'a+': 133, a: 113, b: 86, c: 60, d: 40, e: 30 }, source: 'policy', flat_source: 'special', confidence: 'official' },
    personal: { min_days: 40, after: 40, after_alt: 30, per_day: { 'a+': 46, a: 39, b: 31, c: 31, d: 18, e: 11 }, source: 'policy', confidence: 'conflict' },
    family: { min_days: 40, after: 40, child_under: 14, per_day: { 'a+': 83, a: 71, b: 60, c: 60, d: 33, e: 21 }, source: 'policy', confidence: 'official' },
    home_base: { min_days: 20, min_days_combat: 15, amount: 1250, source: 'active', confidence: 'official' },
    // קייטנות וצהרונים: לחשבון, בלי קבלות. נפרד מהחזר הקייטנות של קרן הסיוע (camps)
    summer_camp: { child_under: 16, min_days: 5, from: '2026-07-01', to: '2026-08-31', active_by: '2026-06-30', amount: 1500, source: 'active', confidence: 'official' },
    home_extra: { min_days: 45, amount: { 'a+': 1250, a: 1065, b: 815 }, source: 'policy', confidence: 'official' },
    fighter: { min_days: 10, steps: [30, 45], per_day: { 'a+': [45, 120, 70], a: [40, 100, 60], b: [30, 80, 45] }, cap: { 'a+': 5000, a: 4250, b: 3250 }, source: 'policy', confidence: 'official' },
    vacation: { min_days: 45, to: 60, child_under: 14,
      no_child: { 'a+': [2630, 58, 3500], a: [2200, 50, 2950], b: [1700, 40, 2300], c: [780, 18, 1050], d: [780, 18, 1050], e: [605, 13, 800] },
      child: { 'a+': [3375, 75, 4500], a: [2925, 65, 3900], b: [2250, 50, 3000], c: [1020, 22, 1350], d: [1020, 22, 1350], e: [760, 16, 1000] }, source: 'policy', confidence: 'official' },
    // [ללא ילדים, 1–3 ילדים, 4 ומעלה]
    mental: { min_days: 50, child_under: 18, share: 0.8, per_session: 240, cap: { 'a+': [3600, 5280, 6000], a: [3120, 4320, 5040], b: [2400, 3360, 4080] }, source: 'policy', confidence: 'official' },
    camps: { min_days: 20, child_under: 16, first: 500, next: 250, cap: { 'a+': 2000, a: 2000, b: 1300 }, source: 'fund', confidence: 'official' },
    babysitter: { min_streak: 10, child_under: 14, per_day: { 'a+': 100, a: 100, b: 80, c: 80, d: 80, e: 80 }, month_cap: { 'a+': 2000, a: 2000 }, year_cap: { 'a+': 8000, a: 8000, b: 2000, c: 2000, d: 2000, e: 2000 }, source: 'fund', confidence: 'official' },
    home_repair: { min_streak: 10, amount: { 'a+': 500, a: 500, b: 250, c: 250, d: 250, e: 250 }, source: 'fund', confidence: 'official' },
    moving: { min_days: 45, amount: { 'a+': 2500, a: 2500, b: 2500 }, source: 'fund', confidence: 'official' },
    birth: { min_days: 45, amount: 10700, source: 'fund', confidence: 'official' },
    special_child: { min_days: 45, amount: 2000, source: 'policy', confidence: 'official' },
    tuition: { min_days: 50, from: '2025-10-23', to: '2026-09-30', percent: { 'a+': 100, a: 85, b: 65, c: 30, d: 30, e: 22 }, source: 'fund', confidence: 'official' },
    tutoring: { min_days: 21, amount: { 'a+': 3000, a: 3000, b: 2500, c: 2000, d: 2000, e: 2000 }, source: 'fund', confidence: 'official' },
    // שירות כלוחם ב-2026 מזכה בשנת המס 2027
    tax: { bands: [{ min: 30, points: 0.5 }, { min: 40, points: 0.75 }, { min: 50, points: 1 }], extra_after: 50, extra_every: 5, extra_points: 0.25, max_points: 4, point_value: 2904, source: 'tax', confidence: 'official' },
    // זכויות בעבודה: עובדות לצ׳אט. צו ההרחבה פורסם ב-29.4.2026, בילקוט הפרסומים 14498
    work: {
      dismissal: { after_days: 30, long_total: 60, long_streak: 7, long_after: 60, source: 'dismissal', confidence: 'secondary' },
      spouse: { bands: [{ from: 31, to: 60, days: 2 }, { from: 61, to: 90, days: 4 }, { from: 91, to: 120, days: 6 }, { from: 121, to: null, days: 8 }], child_under: 14, half_over: 35, source: 'spouse', confidence: 'official' }
    },
    // ביטוח לאומי: תחליף שכר. ימי השלמה לפי השארית בחלוקה ל-7
    btl: { min_day: 328.76, max_day: 1730.33, divisor: 90, extra_days: [0, 0.4, 0.8, 1.2, 1.6, 2, 1], source: 'btl', confidence: 'official' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RULES;
  else root.RULES_2026 = RULES;
})(typeof window !== 'undefined' ? window : globalThis);
