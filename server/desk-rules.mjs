// הכללים הקבועים של המוקד. הסוכנים לא מאשרים כלום: התוצאה הטובה ביותר כאן היא "ממתינה לאדם".
export const CHECKS = ['real', 'for_reservists', 'active', 'terms_match', 'safe'];
export const TOPICS = ['חופשות ומלונות', 'קניות וספורט', 'אוכל', 'תרבות ואטרקציות', 'בנקים וכסף', 'ביטוח', 'תקשורת', 'לימודים והכשרות', 'עבודה', 'עסקים ועצמאים', 'טיפול', 'סדנאות וריטריטים', 'משפחה ובני זוג', 'דיור', 'רכב'];
// תחום של הסייר לנושא באתר
export const CATEGORY = { 'חופשות ומלונות': 'חופשות', 'קניות וספורט': 'קניות', 'אוכל': 'אוכל', 'תרבות ואטרקציות': 'פנאי ותרבות', 'בנקים וכסף': 'בנקים', 'ביטוח': 'כסף', 'תקשורת': 'תקשורת', 'לימודים והכשרות': 'לימודים', 'עבודה': 'עבודה', 'עסקים ועצמאים': 'עסקים', 'טיפול': 'טיפול וסדנאות', 'סדנאות וריטריטים': 'טיפול וסדנאות', 'משפחה ובני זוג': 'משפחה', 'דיור': 'דיור', 'רכב': 'רכב' };
export const SITE_CATEGORIES = [...new Set([...Object.values(CATEGORY), 'כסף'])];
// כתבות, רשתות חברתיות, אתרים שמרכזים הטבות ואתרי מדינה הם רמז בלבד
const NOT_PROVIDER = ['ynet.co.il', 'mako.co.il', 'walla.co.il', 'ice.co.il', 'israelhayom.co.il', 'maariv.co.il', 'calcalist.co.il', 'globes.co.il', 'themarker.com', 'haaretz.co.il', 'bizportal.co.il', 'funder.co.il', 'n12.co.il', 'kan.org.il', 'jpost.com', 'timesofisrael.com', 'inn.co.il', 'srugim.co.il', 'kikar.co.il', 'facebook.com', 'instagram.com', 'tiktok.com', 'x.com', 'twitter.com', 'linkedin.com', 'youtube.com', 't.me', 'telegram.me', 'whatsapp.com', 'kolzchut.org.il', 'wikipedia.org', 'd.co.il', 'easy.co.il', 'idf.il', 'gov.il'];

export const norm = s => String(s ?? '').normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[״“”]/g, '"').replace(/[׳’‘`´]/g, "'").replace(/[\u05be‐-―]/g, '-').replace(/\s+/g, ' ').trim();
export const hostOf = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.hostname.toLowerCase().replace(/^www\./, '') : null; } catch { return null; } };
export const key = u => { let s = String(u); try { s = decodeURI(s); } catch {} return s.replace(/^https:\/\/(www\.)?/, '').replace(/#.*$/, '').replace(/\/$/, '').toLowerCase(); };
// משווים אותיות, ספרות, אחוזים ושקלים לפי הסדר. פיסוק, גרשיים, רווחים ומעברי שורה לא נחשבים, אבל נקודה או פסיק בתוך מספר כן
const bare = s => norm(s).replace(/(\d)[.,](?=\d)/g, '$1\u0001').replace(/(\d)[^\p{L}\p{N}%₪\u0001]+(?=\d)/gu, '$1\u0002').replace(/[^\p{L}\p{N}%₪\u0001\u0002]/gu, '');
const whole = (text, q) => { for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) { const a = text[i - 1] || '', b = text[i + q.length] || '', d = /[\d\u0001]/; if (!(d.test(a) && /\d/.test(q[0])) && !(d.test(b) && /\d/.test(q.at(-1)))) return true; } return false; };
export const onPage = (q, text) => bare(q).length >= 10 && whole(bare(text), bare(q));
const LABEL = { real: 'הדף שייך לגוף', for_reservists: 'מיועד למילואים', active: 'פעילה היום', terms_match: 'התנאים תואמים', safe: 'בטוחה' };
export const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const claimed = s => [...new Set((norm(s).match(/\d[\d,.]*\s*%|(?:₪|ש"ח)\s*\d[\d,.]*|\d[\d,.]*\s*(?:₪|ש"ח|שקל)/g) || []).map(x => x.replace(/[^\d.]/g, '').replace(/\.$/, '')))];
const numbers = t => new Set((norm(t).match(/\d[\d,.]*/g) || []).map(x => x.replace(/,/g, '').replace(/\.+$/, '')));

const str = (v, max) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
// רק השדות שאנחנו מכירים, ובאורך סביר. מה שלא ברור נזרק
export function cleanItem(b, topic) {
  if (!b || typeof b !== 'object' || !/^[a-z0-9_]{3,60}$/.test(b.id || '')) return null;
  const url = str(b.source_url, 600), out = { id: b.id, title: str(b.title, 160), provider: str(b.provider, 100), topic, summary: str(b.summary, 900), eligibility: str(b.eligibility, 900), how_to_claim: str(b.how_to_claim, 600),
    min_days: Number.isInteger(b.min_days) && b.min_days > 0 && b.min_days < 1500 ? b.min_days : null, audience: Array.isArray(b.audience) ? b.audience.filter(a => typeof a === 'string').slice(0, 7) : [],
    valid_from: str(b.valid_from, 10), valid_until: str(b.valid_until, 10), source_url: url, quotes: Array.isArray(b.quotes) ? b.quotes.map(q => str(q, 300)).filter(Boolean).slice(0, 6) : [], status: b.status };
  return out.title && out.provider && out.summary && out.eligibility && hostOf(url) ? out : null;
}
// המבקר לא רואה את ההסברים או את הסטטוס של הסייר
export const forCritic = b => Object.fromEntries(['id', 'title', 'provider', 'summary', 'eligibility', 'how_to_claim', 'min_days', 'valid_from', 'valid_until', 'source_url', 'quotes'].map(k => [k, b[k] ?? null]));
export const criticPrompt = (list, today) => 'בדוק את ההטבות האלה לפי ההוראות.\n' + JSON.stringify({ today, benefits: list.map(forCritic) });

// pages: הטקסטים שהמבקר פתח בעצמו. מחזיר את כל הסיבות לא להעביר הלאה
// "הנחה" בלי אחוז, סכום או דבר ברור שמקבלים לא מספיקה כדי לפרסם
export const vague = b => { const t = norm([b.title, b.summary].join(' ')); return /הנח[הות]|מחיר(?:ים)? (?:מיוחד|מוזל)|מוזל/.test(t) && !/\d\s*(?:%|₪|ש"ח|שקל)|₪\s*\d|1\s*\+\s*1|חינם|ללא (?:עלות|תשלום)|בלי (?:עלות|תשלום)|במתנה|פטור|חצי מחיר/.test(t); };
export function judge(b, r, pages, today) {
  const why = [], host = hostOf(b.source_url), all = Object.values(pages).join('\n');
  if (!host) why.push('הכתובת לא תקינה');
  else if (NOT_PROVIDER.some(d => host === d || host.endsWith('.' + d))) why.push('המקור הוא לא הגוף עצמו: ' + host);
  if (!Object.keys(pages).some(u => key(u) === key(b.source_url))) why.push('המבקר לא הצליח לפתוח את הדף');
  if (vague(b)) why.push('לא כתוב כמה ההנחה');
  if (!b.quotes?.length) why.push('אין ציטוט');
  for (const q of b.quotes || []) if (!onPage(q, all)) why.push('ציטוט שלא נמצא בדף: ' + q.slice(0, 60));
  if (!r || typeof r !== 'object') why.push('המבקר לא החזיר תשובה');
  else {
    if (r.verdict !== 'pass') why.push('המבקר: ' + (str(r.reason, 300) || r.verdict));
    for (const c of CHECKS) if (r.checks?.[c] !== 'pass') why.push(`לא עבר: ${LABEL[c]}`);
    const quotes = Array.isArray(r.quotes) ? r.quotes.filter(q => typeof q === 'string') : [];
    if (!quotes.length) why.push('המבקר לא צירף ציטוט');
    for (const q of quotes) if (!onPage(q, all)) why.push('ציטוט של המבקר שלא נמצא בדף: ' + q.slice(0, 180));
    if (quotes.length && !quotes.some(q => /מילואי|reserv/i.test(q))) why.push('אין ציטוט שמזכיר מילואים');
  }
  for (const d of [b.valid_until, r?.valid_until_in_source]) if (d) { if (!isDate(d)) why.push('תאריך לא תקין'); else if (d < today) why.push('פג תוקף ב-' + d); }
  if (b.valid_until && r?.valid_until_in_source && b.valid_until !== r.valid_until_in_source) why.push('תאריכי הסיום לא תואמים');
  const have = numbers(all);
  for (const n of claimed([b.title, b.summary, b.eligibility].join(' '))) if (!have.has(n.replace(/,/g, ''))) why.push('מספר שלא מופיע בדף: ' + n);
  return why;
}
// תוצאת הרצה של Kotama: התשובה, והדפים שהסוכן באמת פתח
export function readRun(run) {
  const pages = {};
  for (const a of Array.isArray(run?.actions) ? run.actions : []) {
    let o = a?.output?.result; if (typeof o === 'string') try { o = JSON.parse(o); } catch { continue; }
    if (o?.status !== 'ok' || typeof o.text !== 'string') continue;
    for (const u of new Set([o.url || a.input?.arguments?.url, o.final_url].filter(Boolean))) pages[u] = (pages[u] || '') + '\n' + o.text;
  }
  let answer = null; const raw = run?.output && typeof run.output === 'object' ? run.output : String(run?.output || run?.llm_raw_output || '');
  if (typeof raw === 'object') answer = raw; else { const i = raw.indexOf('{'), j = raw.lastIndexOf('}'); if (i >= 0 && j > i) try { answer = JSON.parse(raw.slice(i, j + 1)); } catch {} }
  return { answer, pages };
}
export function pageText(html) {
  return html.replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ').replace(/&quot;/gi, '"').replace(/&#0?39;|&apos;|&rsquo;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]{1,6});/gi, (m, h) => cp(parseInt(h, 16))).replace(/&#(\d{1,7});/g, (m, d) => cp(+d)).replace(/&amp;/gi, '&');
}
const cp = n => { try { return String.fromCodePoint(n); } catch { return ' '; } };
// ההשוואה מתעלמת מרווחים, כי תגיות באמצע משפט מוסיפות אותם
export const quoteIn = (q, html) => { const s = x => norm(x).replace(/\s/g, ''); return s(q).length >= 10 && s(pageText(html)).includes(s(q)); };

export function publish(b, passes, category, today) {
  const A = new Set(b.audience), note = [b.min_days ? `${b.min_days} ימי מילואים לפחות` : null, A.has('commander') && !A.has('reservist') ? 'למפקדים' : null, A.has('business_owner') && !A.has('reservist') ? 'לבעלי עסקים' : null].filter(Boolean).join('. ');
  return { id: b.id, title: b.title, type: 'private', category, provider: b.provider, summary: b.summary, eligibility: b.eligibility, how_to_claim: b.how_to_claim,
    match: { ...(A.has('spouse') || A.has('family') ? { spouse: true } : {}), ...(A.has('combat') && !A.has('reservist') ? { combat: true } : {}), ...(A.has('student') && !A.has('reservist') ? { student: true } : {}), note: note || 'את התנאים בדף של הגוף' },
    source_url: b.source_url, source_quote: passes.at(-1).quote || b.quotes[0], valid_until: b.valid_until || passes.at(-1).until || null, checked_at: today, status: 'approved',
    checks: [{ name: 'המבקר, סבב ראשון', verdict: 'pass', reason: passes[0].reason || 'פתח את הדף של הגוף והשווה את התנאים.' }, { name: 'המבקר, סבב שני', verdict: 'pass', reason: passes[1].reason || 'בדק שוב מההתחלה, בהרצה נפרדת.' }, { name: 'אישור של אדם', verdict: 'pass', reason: 'קרא את התנאים בדף המקור ואישר לפרסם.' }] };
}
