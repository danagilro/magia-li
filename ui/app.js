// המעטפת המשותפת: רשימת הכלים, כפתור הבית, מילי בפינה, מספר רץ וקונפטי. בלי לוגיקה של זכויות.
(function (root) {
  const up = document.currentScript.dataset.up ?? '../', calm = matchMedia('(prefers-reduced-motion: reduce)').matches, framed = root.self !== root.top;
  const AREAS = [
    { id: 'money', t: 'כמה מגיע לי?', s: 'כמה מגיע לי', href: 'calc/' }, { id: 'back', t: 'להחזיר כסף', s: 'להחזיר כסף', href: 'receipts/' },
    { id: 'deals', t: 'הטבות', s: 'הטבות', href: 'benefits/' }, { id: 'study', t: 'לימודים', s: 'לימודים', href: 'semester/' }];
  // say: מה מילי אומרת כשעוברים על הכלי. set: מה לשמור בלשונית לפני המעבר
  const TOOLS = [
    { a: 'money', icon: 'form', t: 'טופס 3010', say: 'מצלמים את הטופס, ואני כבר אחשב הכול.', pose: 'form', href: 'calc/#form' },
    { a: 'money', icon: 'days', t: 'לפי ימים', say: 'רק תגידו מתי שירתתם, ואגיד כמה מגיע.', pose: 'cal', href: 'calc/#days' },
    { a: 'money', icon: 'missed', t: 'מה פספסתי?', say: 'מחפשת כסף ישן, מאז אוקטובר 2023.', pose: 'think', href: 'missed/' },
    { a: 'back', icon: 'receipt', t: 'לבדוק קבלה', say: 'שילמתם על משהו? בודקת אם מחזירים.', pose: 'party', href: 'receipts/' },
    { a: 'back', icon: 'find', t: 'למצוא קבלה', say: 'הקבלה נעלמה? יש לי טריקים.', pose: 'peek', href: 'find/' },
    { a: 'back', icon: 'submit', t: 'להגיש בקשה', say: 'ממלאים יחד, צעד צעד.', pose: 'form', href: 'submit/' },
    { a: 'back', icon: 'appeal', t: 'דחו אותי', say: 'דחו? לא נורא. מערערים.', pose: 'think', href: 'submit/#appeal' },
    { a: 'back', icon: 'letters', t: 'מכתבים', say: 'למפקד, לבוס, למוסך. כבר ניסחתי.', pose: 'mail', href: 'submit/#letters' },
    { a: 'deals', icon: 'deals', t: 'הטבות', say: 'מלונות, קניות, סדנאות. הכול בדוק.', pose: 'party', href: 'benefits/' },
    { a: 'deals', icon: 'state', t: 'מהמדינה', say: 'זכויות שהמדינה נותנת, בלי האותיות הקטנות.', pose: 'peek', href: 'benefits/#state' },
    { a: 'deals', icon: 'desk', t: 'איך בודקים?', say: 'שני סוכנים בודקים כל הטבה לפני שהיא עולה.', pose: 'think', href: 'benefits/#live' },
    { a: 'study', icon: 'semester', t: 'להציל סמסטר', say: 'מבחן נפל על צו? בונים תוכנית.', pose: 'cal', href: 'semester/' },
    { a: 'study', icon: 'study', t: 'תוכנית השלמה', say: 'פספסתם שיעורים? אני בונה לכם לו״ז.', pose: 'form', href: 'study/' },
    { a: 'study', icon: 'tuition', t: 'שכר לימוד', say: 'יש מענק שמחזיר חלק משכר הלימוד.', pose: 'party', href: 'submit/', set: ['magia-file', '{"topic":"tuition"}'] },
    { a: 'study', icon: 'tutoring', t: 'שיעור פרטי', say: 'השלמתם חומר עם מורה? יש על זה החזר.', pose: 'peek', href: 'submit/', set: ['magia-file', '{"topic":"students"}'] }];
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat(Infinity).filter(k => k != null && k !== false)); return n; };
  const icon = n => `${up}ui/icons/${n}.webp`, pic = (n, alt = '') => el('img', { src: icon(n), alt, width: 320, height: 320 });
  const put = (k, v) => { try { sessionStorage.setItem(k, v); } catch {} }, take = k => { try { const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return v; } catch { return null; } };

  // סכום שרץ למעלה. fmt מקבל מספר ומחזיר טקסט
  function count(node, to, fmt) {
    if (calm || !to) { node.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 1500, tick = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - (1 - p) ** 4; node.textContent = fmt(p < 1 ? Math.round(to * e) : to); if (p < 1) requestAnimationFrame(tick); };
    node.textContent = fmt(0); requestAnimationFrame(tick); setTimeout(() => { node.textContent = fmt(to); }, dur + 200);
  }
  function confetti() {
    if (calm) return; const c = el('canvas', { className: 'conf' }); c.setAttribute('aria-hidden', 'true'); document.body.append(c); const W = c.width = innerWidth, H = c.height = innerHeight, g = c.getContext('2d');
    const col = ['#5B2E91', '#CDB4F2', '#56632F', '#F5EEDC', '#24103F', '#8A5BD1'], P = Array.from({ length: 150 }, (_, i) => ({ x: i % 2 ? W : 0, y: H * .75, vx: (i % 2 ? -1 : 1) * (4 + Math.random() * 15) * W / 1300, vy: -(9 + Math.random() * 16), r: Math.random() * 6, w: 7 + Math.random() * 9, c: col[i % 6] }));
    const t0 = performance.now(); (function f(t) { g.clearRect(0, 0, W, H); for (const p of P) { p.x += p.vx; p.vx *= .985; p.y += p.vy; p.vy += .42; p.r += .16; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2 * Math.abs(Math.cos(p.r)) + 2); g.restore(); } t - t0 < 3200 ? requestAnimationFrame(f) : c.remove(); })(t0);
  }
  // פס התקדמות בראש הכרטיס. at בין 0 ל-1, או null להסתרה
  function progress(at) {
    const s = document.querySelector('.slip'); if (!s) return; let b = s.querySelector(':scope>.prog'); if (at == null) { b?.remove(); return; }
    if (!b) { b = el('div', { className: 'prog' }, el('i')); b.setAttribute('role', 'progressbar'); b.setAttribute('aria-label', 'התקדמות'); b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-valuemax', 100); const t = s.querySelector(':scope>.tabs'); t ? t.after(b) : s.prepend(b); }
    const v = Math.round(Math.max(.04, Math.min(1, at)) * 100); b.setAttribute('aria-valuenow', v); requestAnimationFrame(() => { b.firstChild.style.width = v + '%'; });
  }
  // מסך חדש בתוך הכרטיס: מונפש, גלול לראש, והפוקוס בכותרת
  let first = true;
  function enter(host) {
    host.classList.remove('enter'); void host.offsetWidth; host.classList.add('enter'); const s = host.closest('.slip'); if (s) s.scrollTop = 0;
    if (first) { first = false; return; } const h = host.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    if (s) { const r = s.getBoundingClientRect(); if (r.top < (parseFloat(getComputedStyle(s).scrollMarginTop) || 0) || r.top > innerHeight * .55) s.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); }
  }
  const more = (t, ...k) => el('details', { className: 'big' }, el('summary', { textContent: t }), el('div', {}, k));
  // כמה חלקים ארוכים בלשוניות, במקום אחד מתחת לשני. parts: [שם, תוכן]
  function tabs(parts) {
    parts = parts.filter(p => p && p[1]); const box = el('div', { style: 'flex:1;display:flex;flex-direction:column' }), bar = el('div', { className: 'tabs', role: 'group', style: 'margin:24px 0 18px' });
    const go = i => { [...bar.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); box.replaceChildren(el('div', { className: 'enter' }, parts[i][1])); };
    bar.append(...parts.map((p, i) => el('button', { type: 'button', textContent: p[0], onclick: () => go(i) }))); go(0); return parts.length > 1 ? [bar, box] : [box];
  }

  // "הלו״ז שלי": כל כלי יכול להוסיף אליו. נשמר רק בדפדפן הזה, ורק כשלוחצים. דורש calculator/agenda.js
  const KEY = 'magia-plan', planGet = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l.filter(x => x && x.id && x.title) : []; } catch { return []; } };
  const planSet = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch { return false; } };
  const now = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
  function planBtn(items, cls = 'ghost', text = 'להוסיף ללו״ז שלי', added) {
    const b = el('button', { type: 'button', className: cls, textContent: text }); let ok = false; b.setAttribute('aria-live', 'polite');
    b.onclick = () => { if (ok) { location.href = up + 'plan/'; return; } const l0 = typeof items === 'function' ? items() : items; if (!l0 || !l0.length) return; const l = l0.map(x => ({ ...x, title: x.title.replace(/טיפול\s+(?:רגשי|נפשי|זוגי)(?:,?\s*(?:או\s+)?(?:רגשי|נפשי|זוגי))*/g, 'טיפול') })); /* בלי פירוט רפואי ברשימה שנשמרת */ ok = planSet(root.Agenda.place(planGet(), l, now())); b.textContent = ok ? 'נוסף ✓ לפתוח את הלו״ז' : 'השמירה חסומה בדפדפן הזה'; if (ok && added) added(); };
    return b;
  }

  // השם: ג ו-ע נעלמות, שאר האותיות נצמדות ל"מילי" והיא קופצת משמאל. every: כל כמה זמן, או 0 לפעם אחת ובמעבר עכבר
  function logo(every) {
    const L = el('span', { className: 'logo' }, [...'מגיע לי'].map((c, i) => c === ' ' ? el('i', { className: 'sp' }) : el('i', { className: i === 1 || i === 3 ? 'o' : '', textContent: c })), el('img', { src: up + 'mili/wave.webp', alt: '' }));
    L.setAttribute('role', 'img'); L.setAttribute('aria-label', 'מגיע לי');
    const fit = () => { let gone = 0; L.querySelectorAll('i').forEach(i => { if (i.matches('.o,.sp')) gone += i.offsetWidth; else i.style.setProperty('--dx', gone + 'px'); }); };
    let t = 0; const show = on => { clearTimeout(t); fit(); L.classList.toggle('hid', on); if (on || every) t = setTimeout(() => show(!on), on ? 2200 : every); };
    if (!calm) { t = setTimeout(() => show(true), 1400); if (!every) L.onmouseenter = () => show(true); }
    addEventListener('resize', fit); return L;
  }

  // ראש העמוד, זהה בכל האתר. extra: כפתור נוסף בדף הבית
  function header(area, extra) {
    const cur = (l, on) => { if (on) l.setAttribute('aria-current', 'true'); return l; };
    const nav = el('nav', { className: 'areas' }, AREAS.map(a => cur(el('a', { href: up + a.href, textContent: a.s }), a.id === area))); nav.setAttribute('aria-label', 'תחומים');
    return el('header', { className: 'bar0' + (up ? '' : ' home') }, el('div', {}, up && el('a', { className: 'ml', href: up }, logo(0)), nav, extra, el('a', { className: 'all', href: up + '#tools', textContent: 'כל הכלים' }), cur(el('a', { className: 'mine', href: up + 'plan/', textContent: 'הלו״ז שלי' }), area === 'me')));
  }
  function shell() {
    const b = document.body; if (!b.classList.contains('tool')) return;
    b.prepend(header(b.dataset.nav === 'none' ? '' : b.dataset.area));
    const foot = b.querySelector('footer .wrap'), intro = b.querySelector('.intro'); if (foot && intro) { const p = el('p'); p.append(...foot.childNodes); intro.append(el('details', { className: 'fine' }, el('summary', { textContent: 'מאיפה המידע, ומה נשמר?' }), p)); foot.closest('footer').remove(); }
    const pic0 = document.getElementById('pic'); if (pic0) new MutationObserver(() => { pic0.classList.remove('pop'); void pic0.offsetWidth; pic0.classList.add('pop'); }).observe(pic0, { attributes: true, attributeFilter: ['src'] });
    if (b.dataset.buddy !== 'none') buddy();
  }
  function buddy() {
    let d = null; const open = () => { if (!d) { d = el('dialog', { className: 'talk' }, el('button', { type: 'button', className: 'x', textContent: 'סגירה', onclick: () => d.close() }), el('iframe', { src: up + 'mvp/index.html', title: 'צ׳אט עם מילי' })); d.setAttribute('aria-label', 'צ׳אט עם מילי'); d.onclick = e => { if (e.target === d) d.close(); }; document.body.append(d); } d.showModal(); };
    const n = el('button', { type: 'button', className: 'buddy', onclick: open }, el('span', { textContent: 'לשאול אותי?' }), el('img', { src: up + 'mili/wave.webp', alt: '' })); n.setAttribute('aria-label', 'לפתוח צ׳אט עם מילי'); document.body.append(n);
  }
  root.UI = { header, logo, AREAS, TOOLS, el, icon, pic, put, take, count, confetti, progress, enter, more, tabs, up, calm, framed, planGet, planSet, planBtn, now };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', shell) : shell();
})(window);
