// מחבר את מה שאושר במוקד להטבות שבקובץ, ומוריד את מה שהוסתר. אם המוקד לא עונה, נשארים עם הקובץ.
(function (root) {
  const SERVER = 'https://magia-li-chat.magia-li.workers.dev';
  // מעונות סטודנטים שייכים ללימודים, ולא לתחום נפרד של הטבה אחת
  const CATEGORY = { univ_haifa_dorms_miluim: 'לימודים' };
  function merge(db, desk) {
    if (!desk || desk.ok !== true || !Array.isArray(desk.items) || !Array.isArray(desk.hidden)) return db;
    const hidden = new Set(desk.hidden), have = new Set(db.benefits.map(b => b.id));
    return { ...db, benefits: [...db.benefits, ...desk.items.filter(b => b && b.id && !have.has(b.id)).map(b => CATEGORY[b.id] ? { ...b, category: CATEGORY[b.id] } : b)].filter(b => !hidden.has(b.id)) };
  }
  const api = () => ['127.0.0.1', 'localhost'].includes(location.hostname) ? 'http://127.0.0.1:8787' : location.hostname === 'danagilro.github.io' ? SERVER : '';
  async function load(ms = 6000) {
    const a = api(); if (!a) return null;
    try { const r = await fetch(a + '/desk', { signal: AbortSignal.timeout(ms) }), d = await r.json(); return d.ok === true ? d : null; } catch { return null; }
  }
  // בקשה אחת לכל הדף, גם כשכמה חלקים צריכים את המוקד
  let got; const once = () => got ??= load();
  const DeskSync = { merge, load, once, api };
  if (typeof module !== 'undefined' && module.exports) module.exports = DeskSync; else root.DeskSync = DeskSync;
})(globalThis);
