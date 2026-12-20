import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import "../pages-v3.css";
import { Rings } from "@/components/Ornaments";
import { CONTACT_EMAIL, gmailComposeUrl } from "@/lib/contact";

const POLICY_CONTACT_URL = gmailComposeUrl({
  subject: "פנייה לגבי ספירה באתר עד החתונה",
  body: "הי בשי,\n\nקישור לספירה:\n\nהבקשה שלי:\n",
});

// ============================================================================
// /policy — מדיניות שמירת מידע ותנאי שימוש.
// הכלל המרכזי (חייב להישאר מסונכרן עם 0012_retention.sql):
// ספירה נמחקת 3 חודשים אחרי תאריך האירוע, עם הברכות ותמונת ההזמנה.
// המחיקה האוטומטית מתחילה ב-6.12.2026.
// ============================================================================

export const metadata: Metadata = {
  title: "מדיניות האתר ושמירת מידע",
  description:
    "מה נשמר באתר עד החתונה, למשך כמה זמן, ומתי ספירות וברכות נמחקות.",
  alternates: { canonical: "/policy" },
};

const UPDATED = "29.11.2026";

export default function PolicyPage() {
  return (
    <>
      <SiteHeader />
      <main className="pg site-page">
        <header className="pg-top">
          <span className="pg-eyebrow"><i />מדיניות<i /></span>
          <h1>מדיניות האתר.</h1>
          <p>מה נשמר, למשך כמה זמן, ומתי הכל נמחק.</p>
        </header>

        <div className="pg-sheet">
          <article className="pol-doc">
            <p className="pol-updated">עודכן לאחרונה: {UPDATED}</p>

            {/* הכלל החשוב ביותר, בולט בראש המסמך */}
            <div className="pol-key">
              <Rings className="pol-key-icon" />
              <p>
                כל ספירה נמחקת <strong>3 חודשים אחרי תאריך האירוע</strong>, יחד עם הברכות ותמונת ההזמנה.
              </p>
            </div>

            <Section title="מחיקת ספירות שהסתיימו">
              <p>
                כל ספירה{" "}
                <strong>נמחקת אוטומטית 3 חודשים אחרי תאריך האירוע</strong>. יחד
                איתה נמחקים לצמיתות גם כל הברכות שנכתבו בקיר הברכות שלה ותמונת
                ההזמנה, אם הועלתה. אחרי המחיקה הקישור לספירה מפסיק לעבוד, ואי
                אפשר לשחזר את התוכן.
              </p>
              <p>
                המחיקה האוטומטית מתחילה ב-<strong>6.12.2026</strong>. ספירות של
                אירועים שהתקיימו לפני יותר מ-3 חודשים יימחקו החל מהתאריך הזה.
              </p>
              <p>
                רוצים לשמור את הברכות למזכרת? מומלץ לצלם את קיר הברכות או להעתיק
                אותן לפני שעוברים 3 חודשים מהאירוע.
              </p>
            </Section>

            <Section title="מה נשמר באתר">
              <ul>
                <li>
                  פרטי הספירה שהזנתם: סוג האירוע, השמות, התאריך, השעה, הודעת
                  הברכה והעיצוב.
                </li>
                <li>תמונת ההזמנה, אם בחרתם להעלות אותה.</li>
                <li>
                  הברכות שאורחים כותבים בקיר הברכות, עם השם שהם בחרו לחתום בו.
                </li>
              </ul>
              <p>
                האתר לא מבקש הרשמה, מייל או טלפון. כל מי שמחזיק בקישור לספירה
                יכול לראות אותה ואת הברכות שבה, ולכן כדאי לשתף אותו רק עם מי
                שתרצו.
              </p>
            </Section>

            <Section title="פרסומות">
              <p>
                האתר ניתן בחינם, ובחלק מהעמודים מוצגות פרסומות של רשת הפרסום
                איזיקליק. לחיצה על פרסומת פותחת את אתר המפרסם בלשונית חדשה. האתר
                סופר כמה פעמים לחצו על כל משבצת פרסום, בלי לשמור שום פרט מזהה על
                מי שלחץ.
              </p>
            </Section>

            <Section title="אחריות על התוכן">
              <p>
                האחריות על התוכן שמוזן לספירה ולקיר הברכות היא של מי שכתב אותו.
                נשמח לקבל פנייה על תוכן פוגעני או לא ראוי, ונסיר אותו.
              </p>
            </Section>

            <Section title="יצירת קשר">
              <p>
                לכל שאלה או בקשה, אפשר לכתוב ל-
                <a
                  href={POLICY_CONTACT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </Section>
          </article>
        </div>
      </main>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="pol-sec">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
