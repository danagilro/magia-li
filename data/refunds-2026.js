// כללי ההחזר של קרן הסיוע למשרתי מילואים. נתונים בלבד, בלי חישוב. החישוב: calculator/receipts.js
// מקור: עמוד קרן הסיוע באתר המילואים ותקנון 2026 (עדכני ליום 5/7/2026). נבדק ב-24/12/2026.
// תקופות: y2026 = הוצאה בשנת 2026 | war = הוצאה בין 7.10.23 ל-31.12.25 | any = תלוי בשירות ולא בתאריך ההוצאה | sy26, syWar = שנות לימודים
(function (root) {
  const PAGE = 'https://www.miluim.idf.il/articles-list/%D7%A7%D7%A8%D7%9F-%D7%94%D7%A1%D7%99%D7%95%D7%A2-%D7%9C%D7%9E%D7%A9%D7%A8%D7%AA%D7%99-%D7%94%D7%9E%D7%99%D7%9C%D7%95%D7%90%D7%99%D7%9D';
  const POLICY = 'https://www.miluim.idf.il/api/v1/Media/a5lkccg4/%D7%AA%D7%A7%D7%A0%D7%95%D7%9F-%D7%A7%D7%A8%D7%9F-%D7%94%D7%A1%D7%99%D7%95%D7%A2-plus-%D7%9E%D7%A1%D7%9E%D7%9A-%D7%9E%D7%A9%D7%9C%D7%99%D7%9D-plus-%D7%94%D7%95%D7%A8%D7%90%D7%AA-%D7%9E%D7%A2%D7%91%D7%A8-57.pdf';
  const TOP = ['a+', 'a'], TOP3 = ['a+', 'a', 'b'];
  const tier = (list) => ({ q: 'tier', in: list }), min = (q, n) => ({ q, min: n }), yes = q => ({ q, is: true }), no = q => ({ q, is: false });
  const tz8 = yes('tzav8');
  const DB = {
    checked_at: '2026-12-24', policy_date: '2026-07-05', page: PAGE, policy: POLICY,
    war_from: '2023-10-07', war_to: '2025-12-31', war_deadline: '2026-12-31',
    any_note: 'הטיפול שלך היה ב-2026 והזכאות היא על שירות עד סוף 2025. כדאי לוודא עם הקרן שהקבלה מתאימה.',
    submit: { general: 'https://go.idf.il/AidFund', therapy: 'https://go.idf.il/TherapyComplete', students: 'https://go.idf.il/StudentsComplete' },

    // שאלות. type: bool | tier | number
    questions: {
      tier: { type: 'tier', text: 'מה מדרג הפעילות של היחידה ב-2026?', help: 'א+ גדודים לוחמים, א חטיבות, ב אוגדות, ג הגמ״ר, ד הדרכה ואבטחה, ה פיקודים ומטות. לבירור: 1111, שלוחה 4 ואז 1.' },
      days: { type: 'number', max: 365, text: 'כמה ימי מילואים עשית ב-2026?' },
      streak: { type: 'bool', text: 'היו לך ב-2026 לפחות 10 ימי מילואים ברצף?' },
      tzav8: { type: 'bool', text: 'השירות שלך באותו זמן היה בצו 8?' },
      tzDays: { type: 'number', max: 817, text: 'כמה ימים שירתת בצו 8 מ-7.10.2023 עד סוף 2025?' },
      days2025: { type: 'number', max: 365, text: 'וכמה מהם היו בשנת 2025?' },
      combat: { type: 'bool', text: 'שירתת אז במערך הלוחם?' },
      unitDays: { type: 'number', min: 1, max: 366, text: 'כמה מהימים בקבלה היו בזמן השירות?' },
      months: { type: 'number', min: 1, max: 12, text: 'על כמה חודשים הקבלה?' },
      sessions: { type: 'number', min: 1, max: 100, text: 'על כמה מפגשים הקבלה?' },
      kid14: { type: 'bool', text: 'יש לך ילד או ילדה עד גיל 14?' },
      kids18: { type: 'number', max: 15, text: 'כמה ילדים עד גיל 18 יש לך?', help: 'אפשר גם 0.' },
      campKids: { type: 'number', max: 15, text: 'כמה ילדים עד גיל 16 היו בקייטנה?' },
      campDays: { type: 'bool', text: 'שירתת לפחות 21 ימים ביולי–אוגוסט, או לפחות 3 ימים בחופשת החג של הקייטנה?' },
      relative: { type: 'bool', text: 'מי ששמר על הילדים הוא קרוב משפחה?', help: 'למשל סבא, סבתא, אח, אחות, דוד או דודה.' },
      licensed: { type: 'bool', text: 'למטפל/ת יש רישיון?', help: 'פסיכולוג, פסיכיאטר, עובד סוציאלי, מרפא בעיסוק או קלינאי תקשורת.' },
      syDays: { type: 'number', max: 366, text: 'כמה ימי מילואים עשית באותה שנת לימודים, מאוקטובר עד ספטמבר?' },
      student: { type: 'bool', text: 'למדת אז במוסד לימודים מוכר?' },
      notice: { type: 'bool', text: 'הצו הגיע פחות משבועיים לפני הנסיעה, ואחרי שכבר הזמנת?' },
      before: { type: 'bool', text: 'הזמנת לפני שהגיע צו 8?' },
      over_service: { type: 'bool', text: 'זה היה בזמן שהיית במילואים?' },
      over_home: { type: 'bool', text: 'גם ההזמנה של בעל המקצוע וגם התשלום היו בזמן השירות?' },
      over_move: { type: 'bool', text: 'המעבר, ההזמנה והתשלום היו כולם בזמן השירות?' },
      over_road: { type: 'bool', text: 'הנסיעות היו בדרך למילואים או בחזרה מהם?' },
      over_trip: { type: 'bool', text: 'ביטלת בגלל המילואים, ולא קיבלת את כל הכסף בחזרה?' }
    },
    fails: {
      tier: 'במדרג הזה אין החזר על ההוצאה הזאת.', days: 'חסרים ימי מילואים ב-2026. צריך לפחות {min}.', streak: 'צריך לפחות 10 ימים ברצף ב-2026.', tzav8: 'על התקופה הזאת ההחזר הוא רק לשירות בצו 8.',
      tzDays: 'צריך לפחות {min} ימי צו 8 עד סוף 2025.', days2025: 'צריך לפחות {min} ימי צו 8 בשנת 2025.', combat: 'על התקופה הזאת ההחזר הוא רק למערך הלוחם.', kid14: 'ההחזר הוא להורים לילד עד גיל 14.',
      campKids: 'ההחזר הוא על ילדים עד גיל 16.', campDays: 'השירות צריך לחפוף לחופשה: 21 ימים בקיץ או 3 ימים בחג.', relative: 'אין החזר על תשלום לקרובי משפחה.', licensed: 'במסלול הזה צריך מטפל/ת עם רישיון.',
      syDays: 'צריך לפחות {min} ימי מילואים באותה שנת לימודים.', student: 'המסלול הזה הוא לסטודנטים.', notice: 'ב-2026 ההחזר הוא רק כשהצו הגיע בהתראה של פחות משבועיים, אחרי ההזמנה.', before: 'ההחזר הוא על הזמנה שנעשתה לפני הצו.',
      unitDays: 'צריך לפחות יום אחד בזמן השירות.', months: 'צריך לפחות חודש אחד.', sessions: 'צריך לפחות מפגש אחד.',
      over_service: 'ההוצאה צריכה להיות בזמן השירות.', over_home: 'גם ההזמנה וגם התשלום צריכים להיות בזמן השירות.', over_move: 'המעבר, ההזמנה והתשלום צריכים להיות בזמן השירות.', over_road: 'ההחזר הוא רק על נסיעות לשירות או ממנו.', over_trip: 'ההחזר הוא על ביטול בגלל השירות, שלא קיבלת עליו את מלוא הכסף.'
    },

    // pay: flat = עד תקרה | perUnit = תעריף ליום/לחודש | camps | share = אחוז מהמפגש
    rules: {
      pets: { title: 'פנסיון לבעל חיים', submit: 'general', docs: ['קבלה או חשבונית מהפנסיון, עם ימי השהות', 'אישור בעלות על בעל החיים, או ביטוח וטרינרי על שמך'],
        eras: {
          y2026: { checks: [yes('over_service'), tier(TOP), min('days', 10), min('unitDays', 1)], pay: { type: 'perUnit', unit: 'unitDays', rate: 100, monthCap: 2000, yearCap: 6000 } },
          war: { checks: [yes('over_service'), tz8, yes('combat'), min('unitDays', 1)], pay: { type: 'perUnit', unit: 'unitDays', rate: 100, monthCap: 2000, yearCap: 6000 } } } },
      babysitter: { title: 'בייביסיטר', submit: 'general', docs: ['צילום מסך של העברה שהושלמה, או משיכת מזומן בסכום דומה', 'פרטים של מי ששמר על הילדים'], notes: ['בימי לימודים ההחזר הוא משעה 16:00.', 'בקיץ ובחגים התקרה החודשית יכולה להיות גבוהה יותר.'],
        eras: {
          y2026: { checks: [yes('over_service'), yes('streak'), yes('kid14'), no('relative'), { q: 'tier', in: ['a+', 'a', 'b', 'c', 'd', 'e'] }, min('unitDays', 1)], pay: { type: 'perUnit', unit: 'unitDays', rate: { 'a+': 100, a: 100, b: 80, c: 80, d: 80, e: 80 }, monthCap: { 'a+': 2000, a: 2000 }, yearCap: { 'a+': 8000, a: 8000, b: 2000, c: 2000, d: 2000, e: 2000 } } },
          war: { checks: [yes('over_service'), tz8, yes('kid14'), no('relative'), min('unitDays', 1)], pay: { type: 'perUnit', unit: 'unitDays', rate: 100, monthCap: 2000 } } } },
      camps: { title: 'קייטנה', submit: 'general', docs: ['קבלה או חשבונית ממפעיל הקייטנה, לא בכתב יד'],
        eras: {
          y2026: { checks: [tier(TOP3), min('days', 20), yes('campDays'), min('campKids', 1)], pay: { type: 'camps', first: 500, next: 250, cap: { 'a+': 2000, a: 2000, b: 1300 } } },
          war: { from: '2024-01-01', checks: [tz8, yes('combat'), min('campKids', 1)], pay: { type: 'camps', first: 500, next: 250, cap: 2000 }, notes: ['לשנים 2024–2025 כדאי לוודא עם הקרן כמה ימי שירות נדרשים.'] } } },
      home: { title: 'תיקון תקלה בבית', submit: 'general', docs: ['קבלה או חשבונית על שמך או על שם בן/בת הזוג'], notes: ['מוכרים: אינסטלטור, חשמלאי, מנעולן, טכנאי, הנדימן, מדביר וגינון.', 'לא מוכרים: מכשיר חשמל חדש או ניקיון.'],
        eras: {
          y2026: { checks: [yes('over_home'), yes('streak'), { q: 'tier', in: ['a+', 'a', 'b', 'c', 'd', 'e'] }], pay: { type: 'flat', cap: { 'a+': 500, a: 500, b: 250, c: 250, d: 250, e: 250 } } },
          war: { checks: [yes('over_home'), tz8, { q: 'combat' }], pay: { type: 'flat', capCombat: [1500, 500] }, notes: ['זו תקרה כוללת לכל התקופה, פחות מה שכבר קיבלת.'] } } },
      moving: { title: 'מעבר דירה', submit: 'general', docs: ['קבלה או חשבונית על שמך', 'חוזה שכירות או רכישה'],
        eras: {
          y2026: { checks: [yes('over_move'), tier(TOP3), min('days', 45)], pay: { type: 'flat', cap: 2500 } },
          war: { checks: [yes('over_move'), tz8, yes('combat'), min('tzDays', 120)], pay: { type: 'flat', cap: 2500 } } } },
      car: { title: 'מצבר או פנצ׳ר', submit: 'general', docs: ['קבלה או חשבונית על התיקון או המצבר', 'תחקיר בחתימת סא״ל'], notes: ['רק מצבר או פנצ׳ר ברכב פרטי, לא תאונה או טיפול תקופתי.'],
        eras: {
          y2026: { checks: [yes('over_service'), tier(TOP3), yes('streak')], pay: { type: 'flat', cap: 500 } },
          war: { checks: [yes('over_service'), tz8], pay: { type: 'flat', cap: 500 } } } },
      gear: { title: 'נזק לציוד אישי', submit: 'general', docs: ['קבלה על תיקון או על מוצר חדש', 'צילום של הציוד שניזוק', 'מסמך על האירוע בחתימת סא״ל, או אל״מ אם עברו יותר מ-30 יום'], notes: ['מוכרים: טלפון, מחשב נייד, טאבלט, משקפי ראייה, ביגוד, הנעלה ותשמישי קדושה.', 'לא מוכר: ציוד שהצבא מספק.'],
        eras: {
          y2026: { checks: [yes('over_service'), min('days', 10)], pay: { type: 'flat', cap: 1000 } },
          war: { checks: [yes('over_service'), tz8], pay: { type: 'flat', cap: 2000 } } } },
      road6: { title: 'כביש 6', submit: 'general', docs: ['חשבונית נסיעות מאתר דרך ארץ או חוצה צפון, לא פירוט אשראי'], notes: ['רכב אחד, על שמך, על שם בן/בת הזוג או על שם ההורים. ברכב מהעבודה צריך אישור הצמדה.'],
        eras: {
          y2026: { checks: [yes('over_road'), min('months', 1)], pay: { type: 'perUnit', unit: 'months', rate: 300 } },
          war: { checks: [yes('over_road'), tz8, min('months', 1)], pay: { type: 'perUnit', unit: 'months', rate: 300 } } } },
      tutoring: { title: 'שיעורים פרטיים לסטודנטים', submit: 'students', docs: ['אישור לימודים לאותה שנה', 'קבלות מהמורה או מהמכון, לא בכתב יד'],
        eras: {
          sy26: { checks: [yes('student'), min('syDays', 21), { q: 'tier', in: ['a+', 'a', 'b', 'c', 'd', 'e'] }], pay: { type: 'flat', cap: { 'a+': 3000, a: 3000, b: 2500, c: 2000, d: 2000, e: 2000 } } },
          syWar: { checks: [yes('student'), tz8, min('syDays', 21), { q: 'combat' }], pay: { type: 'flat', capCombat: [3000, 2000], combatMin: ['syDays', 100] } } } },
      mental: { title: 'טיפול נפשי, מסלול 2026', submit: 'therapy', docs: ['קבלה עם מספר הטיפולים והעלות', 'צילום תעודה או מספר רישיון של המטפל/ת'],
        eras: { y2026: { checks: [yes('licensed'), tier(TOP3), min('days', 50), { q: 'kids18' }, min('sessions', 1)], pay: { type: 'share', share: 0.8, per: 240, cap: { 'a+': [3600, 5280, 6000], a: [3120, 4320, 5040], b: [2400, 3360, 4080] } } } } },
      mental_war: { title: 'טיפול נפשי למערך הלוחם', submit: 'therapy', docs: ['קבלה עם מספר הטיפולים והעלות', 'צילום תעודה או מספר רישיון של המטפל/ת'],
        eras: { any: { checks: [yes('licensed'), yes('combat'), min('tzDays', 120), { q: 'kids18' }, min('sessions', 1)], pay: { type: 'share', share: 0.8, per: 240, cap: [3600, 5280, 5280] } } } },
      emotional: { title: 'סיוע רגשי', submit: 'therapy', docs: ['קבלה עם שם המטפל/ת או המכון וסוג הטיפול'],
        eras: { any: { checks: [min('tzDays', 30)], pay: { type: 'flat', cap: 1500 } } } },
      couple: { title: 'סיוע זוגי', submit: 'therapy', docs: ['קבלה על שמך או על שם בן/בת הזוג, עם שם המטפל/ת או המכון וסוג הטיפול'],
        eras: { any: { checks: [min('tzDays', 30)], pay: { type: 'flat', cap: 1500 } } } },
      combined: { title: 'מענק משולב, רגשי או זוגי', submit: 'therapy', docs: ['קבלה על טיפול שכבר התקיים, על שמך או על שם בן/בת הזוג'],
        eras: { any: { deadline: '2027-12-31', checks: [min('tzDays', 60), min('days2025', 30), { q: 'combat' }], pay: { type: 'flat', capCombat: [2500, 1000] } } } },
      trip: { title: 'חופשה או טיסה שבוטלה', submit: 'general', docs: ['אישור מחברת התעופה, מהמלון או מהביטוח שלא קיבלת החזר מלא', 'אישור בחתימת סא״ל על נסיבות הקריאה', 'הכרטיס המקורי'], notes: ['כל בקשה נבחנת בנפרד. כדאי להזין רק את הסכום שלא הוחזר לך.'],
        eras: {
          y2026: { checks: [yes('over_trip'), yes('notice')], pay: { type: 'flat', cap: 5000 } },
          war: { checks: [yes('over_trip'), tz8, yes('before')], pay: { type: 'flat', cap: 5000 } } } }
    },

    // נושאים שמילי מזהה. noOcr = מילים שמופיעות בכל קבלה, ולכן נספרות רק כשהמשתמש כתב אותן
    topics: [
      { id: 'pets', title: 'פנסיון לכלב או לחתול', routes: ['pets'], words: ['פנסיון לכל', 'פנסיון לחתול', 'פנסיון לבע', 'פנסיון כלבים', 'פנסיון חתולים', 'פנסיון', 'דוגסיטר', 'כלביה', 'כלבייה'], not: ['חצי פנסיון', 'פנסיון מלא'] },
      { id: 'babysitter', title: 'בייביסיטר', routes: ['babysitter'], words: ['בייביסיטר', 'ביביסיטר', 'בייבי סיטר', 'שמרטפ', 'מטפלת לילד', 'שמירה על הילד'] },
      { id: 'camps', title: 'קייטנה', routes: ['camps'], words: ['קייטנ', 'קיטנ', 'מחנה קיץ'] },
      { id: 'therapy', title: 'טיפול נפשי', routes: ['mental', 'mental_war', 'emotional', 'combined'], words: ['פסיכולוג', 'פסיכיאטר', 'טיפול נפשי', 'טיפול רגשי', 'עובד סוציאלי', 'עובדת סוציאלית', 'עו"ס', 'cbt', 'קלינאי', 'ריפוי בעיסוק', 'מרפא', 'פסיכותרפ'] },
      { id: 'couple', title: 'טיפול או סדנה זוגית', routes: ['couple', 'combined'], words: ['טיפול זוגי', 'ייעוץ זוגי', 'יעוץ זוגי', 'זוגי', 'ריטריט', 'הדרכת הורים', 'הכנה ללידה', 'גישור'] },
      { id: 'wellness', title: 'עיסוי, יוגה או ספא', routes: ['emotional', 'combined'], words: ['עיסוי', 'מסאז', 'ספא', 'יוגה טיפולית', 'יוגה', 'רפלקסולוג', 'דיקור', 'שיאצו', 'הידרותרפ', 'מיינדפולנס', 'קואוצ', 'אימון אישי', 'רכיבה טיפולית', 'ייעוץ קריירה', 'ייעוץ פיננסי', 'טיפול באומנות', 'nlp'] },
      { id: 'home', title: 'תיקון בבית', routes: ['home'], words: ['אינסטלט', 'אינסטלצי', 'שרברב', 'חשמלאי', 'מנעולן', 'הנדימן', 'הדברה', 'מדביר', 'גינון', 'גנן', 'טכנאי', 'נזילה', 'סתימה', 'תיקון דוד', 'תיקון מזגן', 'תיקון מכונת', 'תיקון מקרר'] },
      { id: 'car', title: 'מצבר או פנצ׳ר', routes: ['car'], words: ['מצבר', 'פנצ', 'פנצר', 'תקר', 'צמיג'] },
      { id: 'road6', title: 'כביש 6', routes: ['road6'], words: ['כביש 6', 'כביש שש', 'דרך ארץ', 'חוצה צפון', 'כביש אגרה', 'כבישי אגרה'] },
      { id: 'gear', title: 'ציוד שנהרס או אבד', routes: ['gear'], words: ['משקפ', 'סמארטפון', 'אייפון', 'מחשב נייד', 'לפטופ', 'טאבלט', 'אייפד', 'תפילין', 'טלית', 'נעליים', 'מסך שבור', 'תיקון מסך', 'ביגוד'], noOcr: ['טלפון', 'מסך', 'בגדים'] },
      { id: 'moving', title: 'מעבר דירה', routes: ['moving'], words: ['מעבר דירה', 'הובלה', 'הובלות', 'מוביל', 'אריזה ופריקה', 'אחסון זמני', 'קרטונים'] },
      { id: 'tutoring', title: 'שיעור פרטי לתואר', routes: ['tutoring'], words: ['שיעור פרטי', 'שיעורים פרטיים', 'שיעור עזר', 'שיעורי עזר', 'מורה פרטי', 'מרתון למבחן'] },
      { id: 'trip', title: 'טיסה או חופשה שבוטלה', routes: ['trip'], words: ['ביטול טיסה', 'ביטול חופשה', 'ביטול מלון', 'ביטלתי', 'טיסה שבוטלה', 'חופשה שבוטלה', 'התבטל', 'בוטלה', 'דמי ביטול'] }
    ],
    // הוצאות שאין עליהן החזר מהקרן, אבל יש במאגר הטבות מתאימות
    offers: [
      { category: 'חופשות', words: ['מלון', 'צימר', 'נופש', 'חופשה', 'לינה', 'חצי פנסיון', 'פנסיון מלא'] },
      { category: 'פנאי ותרבות', words: ['סרט', 'קולנוע', 'תיאטרון', 'הצגה', 'הופעה', 'מוזיאון', 'שמורת טבע', 'גן לאומי'] },
      { category: 'לימודים', words: ['קורס', 'תואר', 'שכר לימוד', 'מכללה', 'אוניברסיט'] },
      { category: 'בנקים', words: ['הלוואה', 'משכנתא', 'עמלת בנק'] },
      { category: 'רכב', words: ['השכרת רכב', 'ליסינג', 'ביטוח רכב', 'טסט'] }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = DB; else root.REFUNDS_2026 = DB;
})(typeof window !== 'undefined' ? window : globalThis);
