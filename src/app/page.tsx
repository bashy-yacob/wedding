import Link from "next/link";
import type { Metadata } from "next";
import { getBaseUrl } from "@/lib/url";
import { faqJsonLd, type FaqItem } from "@/components/Boutique";
import { EventOrnament, ArrowUp } from "@/components/Ornaments";
import { AnimatedRings, AnimatedPlus, AnimateInView } from "@/components/AnimatedIcons";
import { WallpaperChip } from "@/components/WallpaperChip";
import { HeroCard } from "@/components/home/HeroCard";
import { ThemesShowcase } from "@/components/home/ThemesShowcase";
import { LANDINGS } from "@/lib/landings";
import { BUILD_CONTACT_URL, CONTACT_EMAIL, VENDOR_CONTACT_URL } from "@/lib/contact";
import { SITE_NAME, SITE_DESCRIPTION } from "@/lib/site";
import "./home-v2.css";

// דף הבית לפי לוח העיצוב "עמוד הבית" (home-v2.css, תחום תחת .hm).
// הפוטר הגלובלי (SiteFooter) מוסתר כאן — הפוטר הכהה בתחתית מחליף אותו.

const STEPS = [
  { n: "01", t: "ממלאים פרטים", d: "שמות, תאריך החתונה בעברי או בלועזי, ובחירת ערכת עיצוב." },
  { n: "02", t: "מקבלים קישור", d: "נוצר קישור ייחודי וקצר לספירה שלכם, בלי הרשמה." },
  { n: "03", t: "משתפים בוואטסאפ", d: "כל מי שנכנס רואה את הספירה ויכול להשאיר ברכה." },
];

const OCCASIONS = [
  { t: "חתונה", d: "השמות, התאריך העברי וספירה עד הרגע הגדול.", href: "/create", type: "חתונה", size: 60 },
  { t: "בר מצווה", d: "ספירה לכל המשפחה, עם עיטור מגן דוד.", href: "/countdown/bar-mitzva", type: "בר מצווה", size: 48 },
  { t: "יום הולדת", d: "עיטור בלונים לימים שכיף לספור.", href: "/countdown/birthday", type: "יום הולדת", size: 48 },
  { t: "כל שמחה אחרת", d: "אירוסין, שבע ברכות, חנוכת בית ועוד.", href: "/create", type: "", size: 48 },
];

const WALLS = [
  { q: "סופרים את הימים בהתרגשות גדולה. שתזכו לבית נאמן ומלא אור ושמחה.", by: "משפחת כהן" },
  { q: "מחכים לרקוד אתכם בחתונה. מזל טוב ענק למשה ושרה.", by: "דוד ורחל" },
];

// שאלות נפוצות — מוצגות בעמוד וגם כנתונים מובנים (FAQPage), ועונות על
// הביטויים שמחפשים ("כמה ימים נשארו לחתונה", "תאריך עברי לחתונה").
const FAQ: FaqItem[] = [
  {
    q: "כמה ימים נשארו לחתונה?",
    a: "יוצרים ספירה עם תאריך החתונה, והיא מראה בכל רגע כמה ימים, שעות ודקות נשארו — ומתעדכנת לבד בזמן אמת. אפשר להוסיף גם את שעת החופה, והספירה תגיע עד לשעה המדויקת.",
  },
  {
    q: "איך יוצרים ספירה לאחור לחתונה?",
    a: "לוחצים על \"צרו ספירה\", ממלאים את השמות ואת תאריך החתונה (עברי או לועזי), ובוחרים אחת משש ערכות העיצוב. בסיום מקבלים קישור אישי לספירה, מוכן לשליחה בוואטסאפ.",
  },
  {
    q: "אפשר להזין תאריך עברי לחתונה?",
    a: "כן. בוחרים תאריך עברי או לועזי, והספירה מציגה את התאריך העברי כראשי — ואם רוצים, גם את התאריך הלועזי לצידו.",
  },
  {
    q: "זה עולה כסף? צריך להירשם?",
    a: "לא. יצירת הספירה חינמית לגמרי ואין צורך בהרשמה — ממלאים שמות ותאריך, בוחרים עיצוב, ומקבלים קישור תוך דקה.",
  },
  {
    q: "איך משתפים את הספירה עם המשפחה והחברים?",
    a: "כל ספירה מקבלת קישור ייחודי וקצר שאפשר לשלוח בוואטסאפ בלחיצה אחת. מי שפותח את הקישור רואה את הספירה ויכול להשאיר ברכה בקיר הברכות.",
  },
  {
    q: "אפשר לשנות את הפרטים אחרי שהספירה נוצרה?",
    a: "כן. עם יצירת הספירה מקבלים קישור עריכה אישי, שדרכו אפשר לעדכן את הפרטים ואת העיצוב בכל זמן. כדאי לשמור אותו במקום בטוח.",
  },
];

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  // openGraph של העמוד מחליף את זה של ה-layout, ולכן כל השדות חוזרים כאן.
  openGraph: {
    siteName: SITE_NAME,
    title: "עד החתונה — ספירה לאחור לחתונה",
    description: "ספירה אישית לחתונה עם תאריך עברי וקישור לשיתוף.",
    url: "/",
    type: "website",
    locale: "he_IL",
  },
};

export default async function HomePage() {
  const baseUrl = await getBaseUrl();

  // נתונים מובנים (JSON-LD): האתר, הארגון שמאחוריו, הכלי עצמו והשאלות הנפוצות.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        name: SITE_NAME,
        url: baseUrl,
        inLanguage: "he-IL",
        publisher: { "@id": `${baseUrl}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: SITE_NAME,
        url: baseUrl,
        logo: `${baseUrl}/icon-512.png`,
      },
      {
        "@type": "WebApplication",
        name: SITE_NAME,
        url: baseUrl,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        inLanguage: "he-IL",
        description: SITE_DESCRIPTION,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "ILS",
        },
      },
      faqJsonLd(FAQ),
    ],
  };

  return (
    <main className="hm" id="top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WallpaperChip />

      <header className="hm-header">
        <div className="hm-header-in">
          <a href="#top" className="hm-brand">
            <AnimatedRings className="h-9 w-9" />
            <span>עד החתונה</span>
          </a>
          <nav aria-label="ניווט ראשי" className="hm-nav">
            <a className="hm-navlink" href="#how">איך זה עובד</a>
            <a className="hm-navlink" href="#themes">ערכות עיצוב</a>
            <a className="hm-navlink" href="#blessings">קיר ברכות</a>
            <Link className="hm-navlink" href="/vendors">ספקים</Link>
            <Link className="hm-btn hm-btn-sm" href="/create">יוצרים ספירה</Link>
          </nav>
        </div>
      </header>

      <section className="hm-hero">
        <svg aria-hidden className="hm-grain">
          <filter id="hm-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.45 0 0 0 0 0.34 0 0 0 0 0.2 0 0 0 0.2 0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#hm-grain)" />
        </svg>
        <div className="hm-hero-in">
          <div className="hm-hero-text">
            <span className="hm-eyebrow hm-rise">ספירה אישית לכל חתונה</span>
            <h1 className="hm-h1 hm-rise" style={{ animationDelay: ".12s" }}>
              עד<br />החתונה
              <span className="sr-only"> — ספירה לאחור לחתונה</span>
            </h1>
            <p className="hm-lead hm-rise" style={{ animationDelay: ".26s" }}>
              השמות שלכם, תאריך עברי בראש הדף וקישור ייחודי שמשתפים בוואטסאפ.
            </p>
            <div className="hm-cta-row hm-rise" style={{ animationDelay: ".4s" }}>
              <Link href="/create" className="hm-btn hm-btn-lg ai-hover-host">
                <AnimatedPlus className="h-5 w-5" />
                יוצרים ספירה
              </Link>
              <a href="#how" className="hm-tlink">איך זה עובד</a>
            </div>
            <div className="hm-micro hm-rise" style={{ animationDelay: ".52s" }}>
              <span>בחינם</span><i aria-hidden /><span>בלי הרשמה</span><i aria-hidden /><span>קישור לוואטסאפ</span>
            </div>
          </div>
          <div className="hm-hero-card">
            <HeroCard />
          </div>
        </div>
      </section>

      <section id="how" className="hm-how">
        <div className="hm-wrap">
          <div className="hm-head-row">
            <h2 className="hm-title">איך זה עובד</h2>
            <p className="hm-sub" style={{ maxWidth: 340 }}>שלושה צעדים קצרים, ויש לכם ספירה שכל המשפחה יכולה לפתוח.</p>
          </div>
          <div className="hm-steps">
            {STEPS.map((s) => (
              <div key={s.n} className="hm-step">
                <span className="hm-step-n">{s.n}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="occasions" className="hm-occ">
        <div className="hm-wrap">
          <div className="hm-head-col">
            <span className="hm-kicker">לכל שמחה משפחתית</span>
            <h2 className="hm-title">לא רק לחתונה</h2>
            <p className="hm-sub" style={{ maxWidth: 560, fontSize: 19 }}>
              כל אירוע שווה ספירה לאחור. העיטור משתנה לפי סוג האירוע, והשאר נשאר זהה: תאריך עברי בראש הדף, קישור לוואטסאפ וקיר ברכות.
            </p>
          </div>
          <div className="hm-occ-grid">
            {OCCASIONS.map((o) => (
              <Link key={o.t} href={o.href} className="hm-occ-card">
                {o.type ? (
                  <EventOrnament eventType={o.type} className="hm-occ-icon" />
                ) : (
                  <EventOrnament eventType="אחר" className="hm-occ-icon" />
                )}
                <h3>{o.t}</h3>
                <p>{o.d}</p>
              </Link>
            ))}
          </div>
          <nav className="hm-occ-links" aria-label="ספירה לאירועים נוספים">
            {LANDINGS.map((l) => (
              <Link key={l.slug} href={`/countdown/${l.slug}`}>ספירה ל{l.eventType}</Link>
            ))}
          </nav>
        </div>
      </section>

      <section id="themes" className="hm-themes">
        <div className="hm-wrap">
          <div className="hm-head-row" style={{ paddingBottom: 56 }}>
            <h2 className="hm-title">שש ערכות עיצוב</h2>
            <p className="hm-sub" style={{ maxWidth: 380 }}>
              כל ערכה היא שפה שלמה: גופן, צורות ועיטורים. בחרו ערכה וראו את ההזמנה מתעדכנת.
            </p>
          </div>
          <ThemesShowcase />
        </div>
      </section>

      <section id="blessings" className="hm-bless">
        <div className="hm-wrap">
          <div className="hm-head-col" style={{ paddingBottom: 72 }}>
            <span className="hm-kicker hm-kicker-gold">כל הפרטים הקטנים</span>
            <h2 className="hm-title hm-title-light" style={{ maxWidth: 720 }}>קיר ברכות ושיתוף בוואטסאפ</h2>
            <p className="hm-sub hm-sub-light" style={{ maxWidth: 520, fontSize: 19 }}>
              ספירה שכיף לפתוח שוב ושוב, עם ברכות מהמשפחה והחברים ומסך חגיגי ביום עצמו.
            </p>
          </div>
          <div className="hm-bless-grid">
            {WALLS.map((w) => (
              <article key={w.by} className="hm-bless-card">
                <p className="hm-bless-q">{w.q}</p>
                <span className="hm-bless-by">{w.by}</span>
              </article>
            ))}
            <article className="hm-bless-card">
              <span className="hm-bless-by">ההודעה שנשלחת בוואטסאפ</span>
              <div className="hm-bubble">
                <p>הצטרפו לספירה לאחור לחתונה של משה ושרה.</p>
                <p className="hm-bubble-link">[הקישור שלכם לספירה]</p>
              </div>
              <Link href="/create" className="hm-btn hm-btn-gold">שתפו קישור בוואטסאפ</Link>
            </article>
          </div>
          <div className="hm-mazal">
            <AnimateInView className="hm-mazal-seal" aria-hidden>
              <AnimatedRings className="h-[42px] w-[42px]" />
            </AnimateInView>
            <span className="hm-kicker hm-kicker-gold">ביום החתונה</span>
            <span className="hm-statement">מזל טוב</span>
            <p>כשהרגע מגיע, הספירה הופכת למסך ברכה חגיגי.</p>
          </div>
        </div>
      </section>

      <section id="faq" className="hm-faq">
        <div className="hm-wrap">
          <div className="hm-head-col" style={{ paddingBottom: 40 }}>
            <h2 className="hm-title">שאלות נפוצות</h2>
          </div>
          <div className="hm-faq-list">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="creator" className="hm-creator">
        <div className="hm-wrap hm-creator-in">
          <div className="hm-creator-l">
            <span className="hm-kicker" style={{ fontSize: 13 }}>באשי קליין, פיתוח אתרים ומערכות דיגיטליות</span>
            <h2 className="hm-title">אהבתם את מה שראיתם?</h2>
            <p className="hm-creator-lead">עכשיו תארו לעצמכם מה אפשר ליצור בשבילכם.</p>
          </div>
          <div className="hm-creator-r">
            <p>
              אני באשי קליין, מפתחת אתרים ומערכות דיגיטליות. מאתר תדמית לעסק ועד מערכת מורכבת בהתאמה אישית, אני הופכת רעיונות למוצרים שנראים מצוין ועובדים באמת. האתר הזה הוא אחד הפרויקטים שפיתחתי, וכבר השתמשו בו אלפי אנשים.
            </p>
            <a href={BUILD_CONTACT_URL} target="_blank" rel="noopener noreferrer" className="hm-btn hm-btn-lg">
              בואו נדבר על הפרויקט שלכם
            </a>
            <p className="hm-creator-small">
              מעדיפים לכתוב ישירות?{" "}
              <a href={BUILD_CONTACT_URL} target="_blank" rel="noopener noreferrer">{CONTACT_EMAIL}</a>
            </p>
            <p className="hm-creator-small">
              ספקי חתונות?{" "}
              <a href={VENDOR_CONTACT_URL} target="_blank" rel="noopener noreferrer">פרסמו את העסק שלכם באתר</a>
            </p>
          </div>
        </div>
      </section>

      <footer className="hm-footer">
        <div className="hm-footer-in">
          <div className="hm-footer-l">
            <span className="hm-footer-brand">עד החתונה</span>
            <span>© {new Date().getFullYear()} עד החתונה · עיצוב ופיתוח: באשי קליין</span>
          </div>
          <a href="#top" className="hm-footer-up">חזרה למעלה <ArrowUp className="h-4 w-4" /></a>
        </div>
      </footer>
    </main>
  );
}
