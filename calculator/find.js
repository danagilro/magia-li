// בונה חיפוש מוכן ל-Gmail ולתיבות אחרות. בלי רשת, ובלי גישה למייל.
(function (root) {
  const clean = s => String(s || '').replace(/["{}()\\:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const q = w => /[\s"״'׳]/.test(w) ? `"${w.replace(/"/g, '״')}"` : w, any = l => l.length > 1 ? `{${l.map(q).join(' ')}}` : l.map(q).join('');
  function gmail(item, period, biz, DB) {
    const p = DB.periods[period], b = clean(biz), doc = item.doc || DB.doc;
    // כשיש שם עסק, מחפשים אותו לבד בתוך התאריכים. עוד מילים רק יסתירו תוצאות
    return [...(b ? [q(b)] : [any(doc), any(item.words)]), `after:${p.after}`, p.before && `before:${p.before}`].filter(Boolean).join(' ');
  }
  const simple = (item, biz) => { const b = clean(biz); return b ? [b] : item.words.slice(0, 4); };
  const API = { gmail, simple, clean };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Find = API;
})(typeof window !== 'undefined' ? window : globalThis);
