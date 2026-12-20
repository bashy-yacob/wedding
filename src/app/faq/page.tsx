import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import "../design-v2.css";
import { Plus, Rings } from "@/components/Ornaments";
import { CONTACT_EMAIL, gmailComposeUrl } from "@/lib/contact";

// ============================================================================
// /faq — שאלות נפוצות. התשובות מבוססות על איך שהאתר עובד בפועל:
// עריכה דרך קישור העריכה האישי, ספירות אחרונות שנזכרות באותו מכשיר
// (my-countdowns), קיר הברכות, ומחיקה 3 חודשים אחרי האירוע (0012_retention.sql).
// אם משנים אחד מהם — מעדכנים גם כאן.
// ============================================================================

export const metadata: Metadata = {
  title: "שאלות נפוצות",
  description:
    "תשובות לשאלות הנפוצות על עד החתונה: יצירת ספירה, עריכה ושינוי תאריך, קישור עריכה שאבד, קיר הברכות, שמירת הספירה והספירה על שולחן העבודה.",
  alternates: { canonical: "/faq" },
};

const FAQ_CONTACT_URL = gmailComposeUrl({
  subject: "פנייה לגבי ספירה באתר עד החתונה",
  body: "הי בשי,\n\nקישור השיתוף של הספירה:\n\nהבקשה שלי:\n",
});

type Item = {
  q: string;
  a: string;
  link?: { href: string; label: string; external?: boolean };
};

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: "יצירת הספירה",
    items: [
      {
        q: "כמה זה עולה?",
        a: "כלום. יצירת ספירה, השיתוף וקיר הברכות חינמיים לגמרי, ואין צורך בהרשמה, במייל או בטלפון.",
      },
      {
        q: "אפשר ליצור ספירה גם לאירוע שאינו חתונה?",
        a: 'כן. בטופס היצירה יש שדה "סוג האירוע", ואפשר לבחור בו אירוע אחר. הנוסח והקישוט מתאימים את עצמם לסוג האירוע.',
      },
      {
        q: "איזה תאריך מופיע בספירה?",
        a: 'התאריך העברי מוצג ראשון, ואפשר להציג לצידו גם את התאריך הלועזי. ביום האירוע עצמו הספירה עוברת למצב "מזל טוב" לפי שעון ישראל.',
      },
      {
        q: "אפשר להוסיף את תמונת ההזמנה?",
        a: "כן. אפשר להעלות תמונה בפורמט JPG או PNG עד 20MB, כבר ביצירה או מאוחר יותר דרך קישור העריכה.",
      },
    ],
  },
  {
    title: "עריכה ושינויים",
    items: [
      {
        q: "איך משנים תאריך, שעה או פרטים בספירה?",
        a: "דרך קישור העריכה האישי שקיבלתם מיד אחרי היצירה. שם אפשר לשנות תאריך, שעה, שמות, עיצוב, צבע, גופן ותמונת הזמנה. קישור השיתוף נשאר זהה, כך שאין צורך לשלוח קישור חדש למוזמנים.",
      },
      {
        q: "איבדתי את קישור העריכה. מה עושים?",
        a: 'אם אתם באותו מכשיר ובאותו דפדפן שבהם יצרתם את הספירה, היכנסו לדף "צרו ספירה". תופיע שם ההודעה "כבר יצרתם כאן ספירה" עם כפתור לעריכה. אם זה לא עובד, כתבו לי וצרפו את קישור השיתוף של הספירה, ואשלח לכם את קישור העריכה.',
        link: { href: FAQ_CONTACT_URL, label: "כתבו לי", external: true },
      },
      {
        q: "אפשר לשתף את קישור העריכה עם אחרים?",
        a: "עדיף שלא. כל מי שמחזיק בקישור העריכה יכול לשנות את הספירה. למוזמנים שולחים רק את קישור השיתוף. כדאי לשלוח את קישור העריכה לעצמכם בוואטסאפ, כך שיישמר אצלכם.",
      },
      {
        q: "רוצים עיצוב אחר. צריך ליצור ספירה חדשה?",
        a: "לא. את העיצוב, הצבע והגופן משנים מדף העריכה, באותה ספירה ובאותו קישור. גם ספירות ישנות עוברות לעיצוב החדש בלחיצה מדף העריכה.",
      },
    ],
  },
  {
    title: "קיר הברכות",
    items: [
      {
        q: "מי יכול לכתוב ברכה?",
        a: "כל מי שיש לו את קישור הספירה. מי שיצר את הספירה יכול לבחור בדף העריכה אם לאפשר ברכות.",
      },
      {
        q: "כתבתי ברכה ואני רוצה לתקן או למחוק אותה",
        a: 'מאותו מכשיר ומאותו דפדפן שבהם כתבתם אותה מופיעים ליד הברכה הכפתורים "עריכת הברכה שלי" ו"מחיקת הברכה שלי".',
      },
      {
        q: "מישהו כתב ברכה לא ראויה",
        a: "כתבו לי עם קישור הספירה ותיאור הברכה, ואסיר אותה.",
        link: { href: FAQ_CONTACT_URL, label: "כתבו לי", external: true },
      },
      {
        q: "אפשר לקבל התראה במייל על ברכה חדשה?",
        a: "כרגע לא. שליחת מיילים כרוכה בעלות, וחשוב לי שהאתר יישאר חינמי.",
      },
    ],
  },
  {
    title: "כמה זמן הספירה נשמרת",
    items: [
      {
        q: "מה קורה לספירה אחרי האירוע?",
        a: "הספירה נמחקת אוטומטית 3 חודשים אחרי תאריך האירוע, יחד עם הברכות ותמונת ההזמנה. רוצים לשמור את הברכות למזכרת? צלמו או העתיקו אותן לפני כן.",
        link: { href: "/policy", label: "למדיניות האתר" },
      },
    ],
  },
  {
    title: "הספירה על שולחן העבודה",
    items: [
      {
        q: "איך שמים את הספירה כרקע במחשב?",
        a: "במחשב Windows מתקינים את האפליקציה החינמית Lively Wallpaper מ-Microsoft Store ומוסיפים בה את קישור הרקע של הספירה. כל השלבים, עם תמונות, נמצאים במדריך.",
        link: { href: "/wallpaper", label: "למדריך הרקע" },
      },
      {
        q: "איך מסירים את הרקע?",
        a: 'בהגדרות של Windows: אפליקציות, אפליקציות מותקנות, מוצאים את Lively Wallpaper, לוחצים על שלוש הנקודות ובוחרים "הסרת התקנה".',
        link: { href: "/wallpaper#undo", label: "הסבר מלא במדריך" },
      },
      {
        q: "הרקע יוצא שחור או לבן",
        a: "בדרך כלל זה קורה כשהוזן קישור לא נכון, כשאין חיבור לאינטרנט או כשחסר במחשב רכיב WebView2 Runtime. הפתרונות מפורטים במדריך.",
        link: { href: "/wallpaper", label: "למדריך הרקע" },
      },
      {
        q: "הרקע מאט את המחשב?",
        a: "ההשפעה זניחה ברוב המחשבים. אם בכל זאת מרגישים האטה, אפשר להסיר את האפליקציה בכל רגע.",
      },
      {
        q: "יש לי מחשב Mac",
        a: "ב-Mac אפשר להשתמש באפליקציה Plash ולהוסיף בה את קישור הרקע של הספירה.",
      },
      {
        q: "יש לי אינטרנט מסונן. האתר יעבוד?",
        a: "כן, האתר פתוח במערכות הסינון.",
      },
    ],
  },
  {
    title: "שונות",
    items: [
      {
        q: "אפשר להזמין אתר מותאם אישית?",
        a: "כן. אני בונה אתרים ומערכות בהתאמה אישית בתשלום. אפשר לפנות אליי דרך כפתור יצירת הקשר בתחתית העמוד.",
      },
      {
        q: "לא מצאתי תשובה לשאלה שלי",
        a: "כתבו לי, וצרפו את קישור השיתוף של הספירה אם השאלה עליה.",
        link: { href: FAQ_CONTACT_URL, label: CONTACT_EMAIL, external: true },
      },
    ],
  },
];

export default function FaqPage() {
  // נתונים מובנים (JSON-LD) מסוג FAQPage — עוזרים לגוגל להציג את התשובות.
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: SECTIONS.flatMap((s) =>
      s.items.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    ),
  };

  return (
    <>
      <SiteHeader />
      <main
        data-theme="classic"
        data-design="2"
        className="v2 min-h-screen px-6 py-14 site-page"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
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
              שאלות נפוצות
            </h1>
            <p className="mt-3 text-[var(--muted)]">
              כל מה שכדאי לדעת על הספירה, העריכה וקיר הברכות.
            </p>
          </header>

          <div className="space-y-10">
            {SECTIONS.map((section) => (
              <section
                key={section.title}
                aria-labelledby={`faq-${section.title}`}
              >
                <h2
                  id={`faq-${section.title}`}
                  className="font-display mb-4 text-2xl font-bold text-[var(--accent)]"
                >
                  {section.title}
                </h2>
                <div className="space-y-3">
                  {section.items.map((item) => (
                    <Question key={item.q} item={item} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </article>
      </main>
    </>
  );
}

function Question({ item }: { item: Item }) {
  let link: ReactNode = null;
  if (item.link) {
    link = item.link.external ? (
      <a
        href={item.link.href}
        target="_blank"
        rel="noopener noreferrer"
        className="accent-text font-medium underline-offset-4 hover:underline"
      >
        {item.link.label}
      </a>
    ) : (
      <Link
        href={item.link.href}
        className="accent-text font-medium underline-offset-4 hover:underline"
      >
        {item.link.label}
      </Link>
    );
  }

  return (
    <details className="surface-card group rounded-2xl p-5 leading-relaxed">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
        <span>{item.q}</span>
        <Plus className="h-5 w-5 shrink-0 text-[var(--accent)] transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" />
      </summary>
      <p className="mt-3 text-[var(--muted)]">{item.a}</p>
      {link && <p className="mt-2">{link}</p>}
    </details>
  );
}
