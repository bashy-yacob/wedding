import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import "../design-v2.css";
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
      <main
        data-theme="classic"
        data-design="2"
        className="v2 min-h-screen px-6 py-14 site-page"
      >
        <article className="mx-auto max-w-2xl">
          <Link
            href="/"
            className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
          >
            → חזרה לדף הבית
          </Link>

          <header className="mt-6 mb-10 text-center">
            <Rings className="mx-auto mb-4 h-10 w-16" />
            <h1 className="font-display accent-gradient-text text-4xl font-extrabold sm:text-5xl">
              מדיניות האתר
            </h1>
            <p className="mt-3 text-sm text-[var(--muted)]">
              עודכן לאחרונה: {UPDATED}
            </p>
          </header>

          <div className="space-y-6">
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
              <ul className="list-disc space-y-1 pr-5">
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
                  className="accent-text font-medium underline-offset-4 hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </Section>
          </div>
        </article>
      </main>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="surface-card space-y-3 rounded-2xl p-6 leading-relaxed">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
