// הסוכן בפתיחת דף הבית, בפס של מעגל 360 ובראש עמוד ההטבות: מתי חיפש, באיזה תחום, ומתי החיפוש הבא. הכול מהמוקד עצמו.
// אם המוקד לא עונה, מושהה או לא עבד ביממה האחרונה, שום דבר מזה לא מופיע.
{
  const box = document.getElementById('agent'), list = document.getElementById('agentf');
  const facts = (desk, now = new Date()) => {
    if(!desk || desk.paused) return [];
    const last = (desk.log || []).find(l => l.kind === 'search'), day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    if(!last || now - new Date(last.at) > 864e5) return [];
    const when = s => { const d = new Date(s), n = Math.round((day(d) - day(now)) / 864e5), h = d.toLocaleTimeString('he-IL', {hour:'2-digit', minute:'2-digit', hour12:false}); return (n === 0 ? 'היום' : n === -1 ? 'אתמול' : n === 1 ? 'מחר' : d.toLocaleDateString('he-IL', {day:'numeric', month:'numeric'})) + ' ב-' + h; };
    const soon = desk.next_at && new Date(desk.next_at) > now;
    return [['חיפוש אחרון', when(last.at)], ['התחום', last.topic], desk.working ? ['עכשיו', 'בעבודה'] : soon ? ['החיפוש הבא', when(desk.next_at)] : null].filter(Boolean);
  };
  // השורה הקצרה: עובד עכשיו, או מתי חיפש לאחרונה
  const line = desk => { const f = facts(desk); return !f.length ? '' : desk.working ? 'הסוכן עובד עכשיו' : 'הסוכן חיפש ' + f[0][1]; };
  globalThis.AgentLive = {facts, line};
  DeskSync.load().then(d => {
    const f = facts(d?.desk); if(!f.length) return;
    const mk = (t, x) => Object.assign(document.createElement(t), {textContent:x}), get = id => document.getElementById(id);
    if(box){ list.replaceChildren(...f.map(([t, x]) => { const w = document.createElement('div'); w.append(mk('dt', t), mk('dd', x)); return w; })); box.hidden = false; }
    const ago = get('ago'); if(ago){ ago.textContent = line(d.desk); ago.hidden = false; }
    const bar = get('agb'); if(bar){ get('agbf').replaceChildren('חיפוש אחרון: ' + f[1][1], mk('b', f[0][1])); bar.hidden = false; }
  }).catch(() => {});
}
