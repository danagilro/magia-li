// מאגר ההטבות של "מגיע לי".
// sample: true  =  כל הנתונים כאן בדויים. האתר מציג על זה הודעה ברורה.
// כשיהיו הטבות אמיתיות שעברו אימות, מחליפים את הרשימה ומשנים ל-false.
// חוץ מהשורה שמתחילה ב-window, התוכן הוא JSON תקין. הסבר על השדות: docs/תוכנית המוצר והסוכנים.md
window.BENEFITS_DB = {
  "sample": true,
  "benefits": [
    {
      "id": "demo-tax", "title": "נקודות זיכוי במס", "type": "state", "category": "כסף",
      "provider": "גוף מדינה לדוגמה",
      "summary": "הפחתה במס ההכנסה למי ששירת מספיק ימים בשנה.",
      "eligibility": "לוחמים ותומכי לחימה, מ-30 ימי מילואים בשנה.",
      "how_to_claim": "בודקים שהנקודות מופיעות בתלוש. אם לא, פונים למחלקת השכר.",
      "match": {"min_days": 30, "combat": true},
      "source_url": "https://example.com/tax", "source_quote": "ציטוט לדוגמה מתוך המקור.",
      "valid_until": null, "checked_at": "2026-12-22", "status": "approved",
      "checks": [
        {"name": "בודק המקור", "verdict": "pass", "reason": "הציטוט מופיע בדף של הגוף."},
        {"name": "בודק התנאים", "verdict": "pass", "reason": "סף הימים תואם למקור."},
        {"name": "הספקן", "verdict": "pass", "reason": "לא נמצאה סתירה."}
      ]
    },
    {
      "id": "demo-credits", "title": "נקודות זכות בתואר", "type": "state", "category": "לימודים",
      "provider": "מוסד לימודים לדוגמה",
      "summary": "הכרה בשירות המילואים כחלק מהתואר.",
      "eligibility": "סטודנטים לתואר ראשון, מ-10 ימי מילואים בשנת הלימודים.",
      "how_to_claim": "פונים לרכזת המילואים במוסד עם אישור ימי השירות.",
      "match": {"min_days": 10, "student": true},
      "source_url": "https://example.com/credits", "source_quote": "ציטוט לדוגמה מתוך המקור.",
      "valid_until": null, "checked_at": "2026-12-22", "status": "approved",
      "checks": [
        {"name": "בודק המקור", "verdict": "pass", "reason": "הדף שייך למוסד עצמו."},
        {"name": "בודק התנאים", "verdict": "pass", "reason": "התנאים תואמים."},
        {"name": "הספקן", "verdict": "pass", "reason": "לא נמצאה סתירה."}
      ]
    },
    {
      "id": "demo-care", "title": "סבסוד טיפול רגשי", "type": "state", "category": "בריאות הנפש",
      "provider": "גוף מדינה לדוגמה",
      "summary": "השתתפות בעלות של מפגשים עם מטפל מוסמך.",
      "eligibility": "משרתי מילואים. מספר המפגשים תלוי במסלול.",
      "how_to_claim": "ממלאים בקשה באתר הגוף ובוחרים מטפל מהרשימה.",
      "match": {"min_days": 1, "note": "לבדוק איזה מסלול פתוח לי"},
      "source_url": "https://example.com/care", "source_quote": "ציטוט לדוגמה מתוך המקור.",
      "valid_until": "2027-12-31", "checked_at": "2026-12-22", "status": "approved",
      "checks": [
        {"name": "בודק המקור", "verdict": "pass", "reason": "הדף פעיל ורשמי."},
        {"name": "בודק התנאים", "verdict": "pass", "reason": "תאריך הסיום תואם."},
        {"name": "הספקן", "verdict": "pass", "reason": "לא נדרש תשלום מראש."}
      ]
    },
    {
      "id": "demo-home", "title": "הנחה ברכישת דירה", "type": "private", "category": "דיור",
      "provider": "חברת נדל״ן לדוגמה",
      "summary": "הנחה למשרתי מילואים בפרויקט מגורים חדש.",
      "eligibility": "מ-60 ימי מילואים בשנה, בהצגת אישור.",
      "how_to_claim": "משאירים פרטים בדף הפרויקט ומצרפים אישור שירות.",
      "match": {"min_days": 60},
      "source_url": "https://example.com/home", "source_quote": "ציטוט לדוגמה מתוך המקור.",
      "valid_until": "2027-03-31", "checked_at": "2026-12-22", "status": "approved",
      "checks": [
        {"name": "בודק המקור", "verdict": "pass", "reason": "ההצעה מופיעה באתר החברה."},
        {"name": "בודק התנאים", "verdict": "pass", "reason": "יש תאריך סיום ברור."},
        {"name": "הספקן", "verdict": "pass", "reason": "המחיר לציבור הרחב גבוה יותר."}
      ]
    },
    {
      "id": "demo-retreat", "title": "סוף שבוע של התאוששות", "type": "private", "category": "פנאי",
      "provider": "עמותה לדוגמה",
      "summary": "ריטריט קבוצתי בצפון במחיר מסובסד.",
      "eligibility": "לוחמים ותומכי לחימה, מ-20 ימי מילואים.",
      "how_to_claim": "נרשמים למחזור הקרוב באתר העמותה.",
      "match": {"min_days": 20, "combat": true},
      "source_url": "https://example.com/retreat", "source_quote": "ציטוט לדוגמה מתוך המקור.",
      "valid_until": "2027-06-30", "checked_at": "2026-12-21", "status": "approved",
      "checks": [
        {"name": "בודק המקור", "verdict": "pass", "reason": "ההרשמה פתוחה."},
        {"name": "בודק התנאים", "verdict": "pass", "reason": "קהל היעד תואם."},
        {"name": "הספקן", "verdict": "pass", "reason": "העמותה רשומה ומזוהה."}
      ]
    },
    {
      "id": "demo-therapist", "title": "פסיכולוגים במחיר מוזל", "type": "private", "category": "בריאות הנפש",
      "provider": "רשת מטפלים לדוגמה",
      "summary": "מפגשים במחיר מוזל עם פסיכולוגים שהצטרפו ליוזמה.",
      "eligibility": "כל משרתי המילואים.",
      "how_to_claim": "קובעים פגישה דרך אתר היוזמה.",
      "match": {"min_days": 1},
      "source_url": "https://example.com/therapist", "source_quote": "ציטוט לדוגמה מתוך המקור.",
      "valid_until": null, "checked_at": "2026-12-21", "status": "approved",
      "checks": [
        {"name": "בודק המקור", "verdict": "pass", "reason": "המחיר מופיע בדף."},
        {"name": "בודק התנאים", "verdict": "pass", "reason": "פתוח לכל משרתי המילואים."},
        {"name": "הספקן", "verdict": "pass", "reason": "המטפלים מופיעים בשמם."}
      ]
    },
    {
      "id": "demo-family", "title": "יום כיף למשפחות", "type": "private", "category": "פנאי",
      "provider": "פארק לדוגמה",
      "summary": "כניסה מוזלת לכל המשפחה.",
      "eligibility": "הורים לילדים עד גיל 14.",
      "how_to_claim": "מציגים אישור שירות בקופה.",
      "match": {"min_days": 1, "parent": true},
      "source_url": "https://example.com/family", "source_quote": "ציטוט לדוגמה מתוך המקור.",
      "valid_until": "2027-08-31", "checked_at": "2026-12-20", "status": "approved",
      "checks": [
        {"name": "בודק המקור", "verdict": "pass", "reason": "ההטבה מופיעה בדף המחירים."},
        {"name": "בודק התנאים", "verdict": "pass", "reason": "התוקף ברור."},
        {"name": "הספקן", "verdict": "pass", "reason": "ההנחה לא ניתנת לכולם."}
      ]
    }
  ],
  "last_run": {
    "at": "2026-12-22",
    "items": [
      {
        "title": "הנחה ברכישת דירה", "result": "approved",
        "checks": [
          {"name": "בודק המקור", "verdict": "pass", "reason": "ההצעה מופיעה באתר החברה."},
          {"name": "בודק התנאים", "verdict": "pass", "reason": "יש תאריך סיום ברור."},
          {"name": "הספקן", "verdict": "pass", "reason": "המחיר לציבור הרחב גבוה יותר."}
        ]
      },
      {
        "title": "50% הנחה על ציוד טיולים", "result": "rejected",
        "checks": [
          {"name": "בודק המקור", "verdict": "pass", "reason": "ההנחה מופיעה באתר החנות."},
          {"name": "בודק התנאים", "verdict": "pass", "reason": "התנאים תואמים."},
          {"name": "הספקן", "verdict": "fail", "reason": "אותו מחיר ניתן לכל לקוח. זו לא הטבה למילואימניקים."}
        ]
      },
      {
        "title": "מלגה לסטודנטים משרתי מילואים", "result": "review",
        "checks": [
          {"name": "בודק המקור", "verdict": "pass", "reason": "הדף שייך לקרן."},
          {"name": "בודק התנאים", "verdict": "unsure", "reason": "לא ברור אם ההרשמה עדיין פתוחה."},
          {"name": "הספקן", "verdict": "pass", "reason": "לא נמצאה בעיה."}
        ]
      }
    ]
  }
};
