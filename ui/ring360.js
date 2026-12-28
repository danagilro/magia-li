// מעגל 360 בדף הבית: כל תחום במאגר ההטבות הוא פלח, ולחיצה פותחת את ההטבות שלו.
// המספרים נספרים כמו בעמוד ההטבות: הקובץ, ועליו מה שאושר או הוסתר במוקד. אם המוקד לא עונה, נשארים עם הקובץ.
{
  const box = document.getElementById('r360'), svg = document.getElementById('ring'), num = document.getElementById('r360n');
  const NAMES = {'כסף':'כסף', 'לימודים':'לימודים', 'עבודה':'עבודה', 'עסקים':'עסקים', 'טיפול וסדנאות':'טיפול', 'משפחה':'משפחה', 'חופשות':'חופשות', 'פנאי ותרבות':'פנאי', 'אוכל':'אוכל', 'קניות':'קניות', 'רכב':'רכב', 'בנקים':'בנקים'};
  const pad = n => String(n).padStart(2, '0'), now = new Date(), today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const draw = (db, sure) => {
  const live = db?.benefits.filter(b => b.status === 'approved' && b.checks.every(c => c.verdict === 'pass') && (!b.valid_until || b.valid_until >= today)) || [];
  const cats = [...new Set([...Object.keys(NAMES), ...live.map(b => b.category)])].map(c => ({c, t:NAMES[c] || c, n:live.filter(b => b.category === c).length})).filter(x => x.n);
  if(cats.length > 2){
    const N = 'http://www.w3.org/2000/svg', mk = (t, a, ...kids) => { const e = document.createElementNS(N, t); for(const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
    const R = 290, W = 54, step = 360 / cats.length, gap = 2.2;
    const pt = (d, r) => { const a = (d - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)].map(v => +v.toFixed(1)); };
    const say = n => n === 1 ? 'הטבה אחת' : `${n} הטבות`, all = `${live.length} הטבות וזכויות, ${cats.length} תחומים`;
    svg.querySelectorAll('a').forEach(a => a.remove());
    const show = x => { num.textContent = x ? `${x.t}: ${say(x.n)}` : all; };
    cats.forEach((x, i) => {
      const mid = i * step, a = mid - step / 2, b = mid + step / 2, d = `M${pt(a + gap, R)}A${R} ${R} 0 0 1 ${pt(b - gap, R)}`, cos = pt(mid, 1)[0], flat = Math.abs(cos) < .1, [tx, ty] = pt(mid, R + W / 2 + (flat ? 44 : 34));
      // שטח הלחיצה גדול מהפלח עצמו, כדי שיהיה נוח באצבע
      const hit = `M${pt(a, 225)}L${pt(a, 445)}A445 445 0 0 1 ${pt(b, 445)}L${pt(b, 225)}Z`, label = mk('text', {x:tx, y:ty + 16, 'text-anchor':flat ? 'middle' : cos > 0 ? 'end' : 'start'}); label.textContent = x.t;
      const link = mk('a', {href:'benefits/#cat=' + encodeURIComponent(x.c), 'aria-label':`${x.t}, ${say(x.n)}`, style:`--i:${i}`}, mk('path', {d:hit, class:'hit'}), mk('path', {d, class:'off'}), mk('path', {d, class:'seg ' + (i % 2 ? 'o' : 'l'), pathLength:1}), label);
      link.onmouseenter = link.onfocus = () => show(x); link.onmouseleave = link.onblur = () => show();
      svg.append(link);
    });
    show(); num.style.visibility = sure ? '' : 'hidden';
    if(!box.hidden) return;
    box.hidden = false;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) box.classList.add('go');
    else new IntersectionObserver((e, o) => { if(e.some(x => x.isIntersecting)){ box.classList.add('go'); o.disconnect(); } }, {threshold:.35}).observe(svg);
  }
  };
  const db = globalThis.BENEFITS_DB; draw(db);
  DeskSync.once().then(d => draw(d ? DeskSync.merge(db, d) : db, true)).catch(() => draw(db, true));
}
