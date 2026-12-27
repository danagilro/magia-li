// הזכויות לפי פרופיל, הנוסח של הפנייה והתזכורת. משותף למסך החישוב ולצ׳אט, כדי ששניהם יראו אותו דבר.
(function (root) {
const ils = n => '₪' + Math.round(n).toLocaleString('he-IL');
// ---------- rules: data/rules-2026.js + calculator/engine.js (deterministic; the AI never invents amounts) ----------
const SRC = { stud: 'https://stud-net.com/money/reservist-student-benefits', bemil: 'https://bemil.co.il/benefits' };
const FUND = 'מגישים בקשה לקרן הסיוע באתר המילואים, עם קבלות ומסמכים.';
const HOW = {
  additional:'משולם אוטומטית לחשבון הבנק, במאי בשנה שאחרי.', special_flat:'משולם אוטומטית, במאי בשנה שאחרי.', special_tier:'משולם אוטומטית, במאי בשנה שאחרי.', special_prev:'לברר במוקד המילואים, 1111 שלוחה 4.',
  fighter:'נצבר בארנק הדיגיטלי. לבדוק באתר המילואים.', vacation:'לבדוק את השובר באתר המילואים.',
  summer_camp:'משולם לחשבון הבנק, בלי קבלות, בספטמבר, באוקטובר או בדצמבר. אם התנאים מתקיימים והכסף לא הגיע, לברר במוקד המילואים, 1111 שלוחה 4.',
  tax:'שכירים מצרפים אישור מצה״ל לטופס 101 בתחילת 2027. עצמאים מצרפים אותו לדוח השנתי.' };
const money = r => r.kind==='percent' ? (r.amount==null ? 'לפי מדרג' : 'עד '+r.amount+'%') : r.amount==null ? 'לפי מדרג' : r.amount_max>r.amount ? ils(r.amount)+'–'+ils(r.amount_max) : (r.kind==='refund'||r.kind==='tax'?'עד ':'')+ils(r.amount);
let lastRights = null;
function rights(p){
  if(!p.days) return [];
  const key = JSON.stringify(p); if(lastRights && lastRights.key===key) return lastRights.out;
  const out = Calc3010.calculate(p, RULES_2026).items.map(i=>({
    id:i.id, t:i.title, kind:i.kind, amt:i.amount||0, label:money(i), auto:i.kind==='cash'||i.kind==='wallet',
    why:[i.why, ...i.conditions].map(x=>x.replace(/\.$/,'')).join('. ')+'.', how:HOW[i.id] || (i.kind==='cash' ? 'משולם לחשבון הבנק שמעודכן באתר המילואים.' : FUND), src:i.source, official:i.confidence==='official',
    ...(i.id==='tax' ? {t:`נקודות זיכוי במס (${i.points})`, to:'מחלקת השכר אצל המעסיק'} : {}) }));
  // משולם לחשבון ולא דרך קרן הסיוע, אבל רק להורים שהתנאי מתקיים אצלם. לכן הוא לא נכנס לסכום
  for(const x of out) if(x.id==='special_child') Object.assign(x, {kind:'maybe', auto:true, label:ils(x.amt)+', אם מתאים', how:'משולם פעם אחת לחשבון הבנק, בלי קבלות. אם התנאי מתקיים והכסף לא הגיע, לברר במוקד המילואים, 1111 שלוחה 4.'});
  for(const x of out) if(x.id==='summer_camp' && x.kind==='refund') Object.assign(x, {kind:'maybe', auto:true, label:ils(x.amt)+', אם מתאים', how:HOW.summer_camp});
  const other = (id,t,label,why,how,src,to) => out.push({id,t,kind:'other',amt:0,auto:false,label,why,how,src,official:false,to});
  if(p.student && p.days>=10) other('credits','2 נקודות זכות בתואר','2 נ״ז','לסטודנטים לתואר ראשון עם 10 ימי מילואים לפחות בשנת הלימודים.','פונים לרכזת המילואים במוסד ומצרפים את אישור ימי המילואים.',SRC.stud,'רכזת המילואים במוסד הלימודים');
  if(p.student) other('study','התאמות בלימודים','התאמות','מועד מיוחד, דחיית עבודות והשלמת חומר. אין סף ימים.','פונים לדיקנט הסטודנטים.',SRC.stud,'דיקנט הסטודנטים');
  other('arnona','הנחה בארנונה','לפי עירייה','רשויות רבות נותנות הנחה למשרתי מילואים. הגובה תלוי בעירייה.','פונים לאגף הגבייה בעירייה עם אישור ימי המילואים.',SRC.bemil,'אגף הגבייה בעירייה');
  lastRights = {key, out}; return out;
}
const sumOf = (l, ...kinds) => l.filter(r=>kinds.includes(r.kind)).reduce((s,r)=>s+r.amt,0);
const isRefund = r => r.kind==='refund' || r.kind==='percent';
const top3 = p => ['a+','a','b'].includes(p.tier);
const MILESTONES = [{d:10,t:'תגמול נוסף ראשון'},{d:15,t:'תגמול נוסף גבוה יותר'},{d:20,t:'תגמול נוסף במדרגה השלישית'},{d:30,t:'נקודות זיכוי במס',ok:p=>p.combat},{d:32,t:'תגמול מיוחד על כל יום'},{d:37,t:'תגמול נוסף מקסימלי'},{d:45,t:'שובר נופש'},{d:50,t:'החזר על טיפול נפשי',ok:top3},{d:61,t:'תגמול מיוחד לפי מדרג היחידה'}];


const letter = (r, profile) => `נושא: בקשה למימוש ${r.t}\n\nשלום רב,\n\nשירתתי ${profile.days} ימי מילואים בשנת 2026${profile.combat?' במערך הלוחם':''}${profile.student?', ואני בלימודים':''}.\nאבקש לממש את הזכות: ${r.t}.\n${r.why}\n\nאשמח לדעת אם נדרש ממני דבר נוסף.\n\nתודה,\n[שם מלא]\n[טלפון]\n\nמצורפים:\n- אישור ימי שירות (טופס 3010)`;
function remind(r){
  const d = new Date(Date.now()+14*864e5), date = d.toLocaleDateString('en-CA'), ics = Agenda.ics([{id:`${r.id}-${date}`, date, title:`לבדוק תשובה על ${r.t}`}]);
  const u = URL.createObjectURL(new Blob([ics],{type:'text/calendar'})); Object.assign(document.createElement('a'),{href:u, download:'magia-li.ics'}).click(); setTimeout(()=>URL.revokeObjectURL(u),5000);
  return d;
}
root.Rights = { ils, money, rights, sumOf, isRefund, MILESTONES, letter, remind };
})(window);
