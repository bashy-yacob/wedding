import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { getBaseUrl } from "@/lib/url";
import { breadcrumbJsonLd } from "@/lib/breadcrumbs";
import "../pages-v3.css";
import { Rings } from "@/components/Ornaments";
import { MagnetSquare } from "@/components/MagnetAd";
import { gmailComposeUrl } from "@/lib/contact";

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
        a: "דרך קישור העריכה האישי שקיבלתם מיד אחרי היצירה. שם אפשר לשנות תאריך, שעה, שמות, עיצוב, צבע, גופן ותמונת הזמנה. קישור השיתוף נשאר זהה, והספירה לאחור עד לחתונה מתעדכנת אצל כל המוזמנים לבד, כך שאין צורך לשלוח להם קישור חדש.",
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
    ],
  },
];

export default async function FaqPage() {
  const baseUrl = await getBaseUrl();
  // נתונים מובנים (JSON-LD) מסוג FAQPage — עוזרים לגוגל להציג את התשובות.
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbJsonLd(baseUrl, [{ name: "שאלות נפוצות", path: "/faq" }]),
      {
        "@type": "FAQPage",
        mainEntity: SECTIONS.flatMap((s) =>
          s.items.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        ),
      },
    ],
  };

  return (
    <>
      <SiteHeader current="faq" />
      <main className="pg site-page">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />

        <header className="pg-top">
          <span className="pg-eyebrow"><i />עזרה<i /></span>
          <h1>שאלות נפוצות.</h1>
          <p>כל מה שכדאי לדעת על הספירה, העריכה וקיר הברכות.</p>
        </header>

        <div className="pg-sheet faq-sheet">
          {/* ניווט בין הנושאים: בטור צדדי במחשב, ושורת כפתורים נגללת-מטה בטלפון */}
          <div className="faq-side">
          <nav className="faq-nav" aria-label="נושאים">
            {SECTIONS.map((section, i) => (
              <a key={section.title} href={`#faq-${i + 1}`}>
                <span className="faq-num">{i + 1}</span>
                {section.title}
              </a>
            ))}
          </nav>
          <MagnetSquare />
          </div>

          <div className="faq-body">
            {SECTIONS.map((section, i) => (
              <section key={section.title} id={`faq-${i + 1}`} aria-labelledby={`faq-h-${i + 1}`}>
                <h2 id={`faq-h-${i + 1}`}>{section.title}</h2>
                <div className="faq-list">
                  {section.items.map((item) => (
                    <Question key={item.q} item={item} />
                  ))}
                </div>
              </section>
            ))}

            <aside className="faq-contact">
              <Rings className="faq-contact-icon" />
              <div>
                <h2>לא מצאתם תשובה?</h2>
                <p>כתבו לי, וצרפו את קישור השיתוף של הספירה אם השאלה עליה.</p>
              </div>
              <a className="pg-btn" href={FAQ_CONTACT_URL} target="_blank" rel="noopener noreferrer">
                כתבו לי
              </a>
            </aside>
          </div>
        </div>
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
      >
        {item.link.label}
      </a>
    ) : (
      <Link
        href={item.link.href}
      >
        {item.link.label}
      </Link>
    );
  }

  return (
    <details className="faq-q" name="faq">
      <summary>
        <span>{item.q}</span>
        <i className="faq-pm" aria-hidden="true" />
      </summary>
      <div className="faq-a">
        <p>{item.a}</p>
        {link && <p className="faq-link">{link}</p>}
      </div>
    </details>
  );
}
