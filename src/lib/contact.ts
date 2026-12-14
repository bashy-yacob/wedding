// קישור יצירת קשר עם בשי. במקום mailto: (שדורש אפליקציית מייל מוגדרת
// במכשיר — ולכן "לא עושה כלום" בהרבה מחשבים) אנחנו פותחים ישירות חלון
// כתיבת מייל של Gmail בדפדפן, עם הכתובת/נושא/גוף מוכנים. נפתח בטאב חדש.
export const CONTACT_EMAIL = "bashy3309@gmail.com";

export function gmailComposeUrl({
  subject,
  body,
  to = CONTACT_EMAIL,
}: {
  subject: string;
  body: string;
  /** נמען אחר (למשל ספק בדף הניהול). ברירת מחדל: בשי. */
  to?: string;
}): string {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to,
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

// פנייה על בניית אתר — משותף לצ'יפ הפינתי ולבאנר הפוטר.
export const BUILD_CONTACT_URL = gmailComposeUrl({
  subject: "מעוניין/ת באתר",
  body: "הי בשי,\nראיתי את האתר ואשמח לדבר על בניית אתר עבורי.\n\nקצת על מה שאני מחפש/ת:\n",
});

// פנייה של ספקי חתונות (צלמים, אולמות, תזמורות וכו') שרוצים לפרסם באתר.
// נושא קבוע ונפרד, כדי שאפשר יהיה לסנן את הפניות האלה לתווית משלהן ב-Gmail.
export const VENDOR_AD_SUBJECT = "פרסום ספק ב'עד החתונה'";
export const VENDOR_CONTACT_URL = gmailComposeUrl({
  subject: VENDOR_AD_SUBJECT,
  body: "הי בשי,\nאני ספק/ית חתונות ואשמח להצטרף למתחם הספקים באתר.\n\nשם העסק:\nתחום (צילום, אולם, תזמורת, שמלות וכו'):\nטלפון לחזרה:\n",
});
