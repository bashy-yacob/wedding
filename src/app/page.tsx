import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import type { Metadata } from "next";
import { getBaseUrl } from "@/lib/url";
import { faqJsonLd, type FaqItem } from "@/lib/faq";
import { ArrowUp, Chat, Globe, Heart, Send, Sparkles } from "@/components/Ornaments";
import { WallpaperChip } from "@/components/WallpaperChip";
import { HomeHero } from "@/components/home3/HomeHero";
import { HowItWorks } from "@/components/home3/HowItWorks";
import { Occasions } from "@/components/home3/Occasions";
import { ThemesFan } from "@/components/home3/ThemesFan";
import { InView } from "@/components/home3/InView";
import { EnvImg, SealRings, WaxSeal } from "@/components/home3/Seal";
import { BUILD_CONTACT_URL, CONTACT_EMAIL } from "@/lib/contact";
import { SITE_NAME, SITE_DESCRIPTION } from "@/lib/site";
import "./home-v3.css";

// דף הבית: בד, נייר ומעטפות (home-v3.css, תחום תחת .hp).
// הפוטר הגלובלי (SiteFooter) מוסתר כאן — התחתית הכהה בסוף הדף מחליפה אותו.

// ברכות לדוגמה לקיר הברכות (שתי שורות שנעות לרוחב).
const BLESSINGS: [string, string][] = [
  ["סופרים את הימים בהתרגשות גדולה. שתזכו לבית נאמן ומלא אור ושמחה.", "משפחת כהן"],
  ["מחכים לרקוד אתכם בחתונה. מזל טוב ענק למשה ושרה!", "דוד ורחל"],
  ["שתבנו בית של תורה, שלום ושמחה. מתרגשים איתכם מרחוק.", "סבא וסבתא מבני ברק"],
  ["עוד קצת ומגיעים. שיהיה בשעה טובה ומוצלחת!", "החברות מהסמינר"],
  ["ברכה והצלחה לזוג המקסים. נתראה ברחבה.", "משפחת לוי"],
  ["כל יום שעובר מקרב את השמחה. אוהבים אתכם.", "האחים והאחיות"],
  ["שתזכו לשמחה שלמה, בבריאות ובנחת.", "השכנים מקומה שלוש"],
  ["מתפללים בשבילכם כל יום. בשעה טובה!", "דודה מרים"],
];
const PORTFOLIO_URL = "https://bashy-yacob.github.io/portfolio/";

const BLESS_ROWS = [
  [...BLESSINGS.slice(0, 4), ...BLESSINGS.slice(4, 6)],
  [...BLESSINGS.slice(4), ...BLESSINGS.slice(0, 2)],
];

// שאלות נפוצות — מוצגות בעמוד וגם כנתונים מובנים (FAQPage), ועונות על
// הביטויים שמחפשים ("כמה ימים נשארו לחתונה", "תאריך עברי לחתונה").
const FAQ: FaqItem[] = [
  {
    q: "כמה ימים נשארו לחתונה?",
    a: "יוצרים ספירה עם תאריך החתונה, והיא מראה בכל רגע כמה ימים, שעות ודקות נשארו. הספירה לאחור עד לחתונה מתעדכנת לבד בזמן אמת. אפשר להוסיף גם את שעת החופה, והספירה תגיע עד לשעה המדויקת.",
  },
  {
    q: "איך יוצרים ספירה לאחור לחתונה?",
    a: "לוחצים על \"צרו ספירה\", ממלאים את השמות ואת תאריך החתונה (עברי או לועזי), ובוחרים אחת משש ערכות העיצוב. בסיום מקבלים קישור אישי לספירה, מוכן לשליחה בוואטסאפ.",
  },
  {
    q: "אפשר להזין תאריך עברי לחתונה?",
    a: "כן. בוחרים תאריך עברי או לועזי, והספירה מציגה את התאריך העברי כראשי, ואם רוצים, גם את התאריך הלועזי לצידו.",
  },
  {
    q: "זה עולה כסף? צריך להירשם?",
    a: "לא. יצירת הספירה חינמית לגמרי ואין צורך בהרשמה. ממלאים שמות ותאריך, בוחרים עיצוב, ומקבלים קישור תוך דקה.",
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
    title: "עד החתונה | ספירה לאחור לחתונה",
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
    <main className="hp" id="top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WallpaperChip heroOnly />
      <SiteHeader onHome />

      <HomeHero />
      <HowItWorks />
      <Occasions />
      <ThemesFan />

      <section className="bless" id="blessings">
        <span className="eyebrow"><i />כל הפרטים הקטנים<i /></span>
        <h2>ברכות מכל המשפחה.</h2>
        <p className="sub">מי שפותח את הקישור לא רק סופר איתכם, אלא גם משאיר מילה טובה.</p>
        <div className="rows" aria-hidden>
          {BLESS_ROWS.map((row, r) => (
            <div key={r} className={r ? "row rev" : "row"}>
              <div className="track">
                {/* פעמיים, כדי שהתנועה תחזור על עצמה בלי קפיצה */}
                {[...row, ...row].map(([q, by], i) => (
                  <article key={i} className="note">
                    <p>{q}</p>
                    <span className="by"><Heart />{by}</span>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="count"><b>32</b>ברכות על הקיר של משה ושרה</div>
        <ul className="feats">
          <li><span className="ic"><Heart /></span><b>קיר ברכות</b><span>כל ברכה נשמרת בדף הספירה שלכם.</span></li>
          <li><span className="ic"><Chat /></span><b>שיתוף בלחיצה</b><span>הודעה מוכנה לוואטסאפ, עם הקישור שלכם.</span></li>
          <li><span className="ic"><Sparkles /></span><b>מזל טוב ביום עצמו</b><span>כשהרגע מגיע, הספירה הופכת למסך חגיגי.</span></li>
        </ul>
        <Link href="/create" className="btn btn-lg">יוצרים ספירה</Link>
      </section>

      <section className="faq" id="faq">
        <div className="faq-grid">
          <div className="faq-head">
            <span className="eyebrow"><i />לפני שמתחילים<i /></span>
            <h2>שאלות נפוצות</h2>
            <p>
              לא מצאתם תשובה?{" "}
              <a href={BUILD_CONTACT_URL} target="_blank" rel="noopener noreferrer">כתבו לנו</a>, ונחזור אליכם.
            </p>
          </div>
          <div className="list">
            {FAQ.map((f, i) => (
              // name: שאלה אחת פתוחה בכל פעם
              <details key={f.q} name="faq" open={i === 0}>
                <summary>{f.q}<span className="pm" aria-hidden /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <InView className="final" threshold={0.5}>
        <div className="closed" aria-hidden>
          <div className="lyr back"><EnvImg name="back-plain" /></div>
          <div className="lyr pocket"><EnvImg name="pocket" /></div>
          <div className="lyr cflap"><EnvImg name="flap" /></div>
          <WaxSeal className="cseal"><SealRings /></WaxSeal>
        </div>
        <h2>ההזמנה שלכם מחכה.</h2>
        <p>שמות, תאריך ועיצוב. בעוד דקה יש לכם קישור לשלוח.</p>
        <Link href="/create" className="btn btn-lg">יוצרים ספירה</Link>
        <div className="micro"><span>בחינם</span><i /><span>בלי הרשמה</span><i /><span>קישור לוואטסאפ</span></div>
      </InView>

      <InView className="creator" id="creator">
        <div className="letter">
          <WaxSeal className="mono"><b>ב</b></WaxSeal>
          <div className="cr-l">
            <span className="kick"><i />מי עומדת מאחורי האתר</span>
            <h2>אהבתם את מה שראיתם?</h2>
            <p className="lead">עכשיו תארו לעצמכם מה אפשר ליצור בשבילכם.</p>
            <div className="sign"><b>באשי קליין</b><span>פיתוח אתרים ומערכות דיגיטליות</span></div>
          </div>
          <span className="rule" aria-hidden />
          <div className="cr-r">
            <p>
              מאתר תדמית לעסק ועד מערכת מורכבת בהתאמה אישית, אני הופכת רעיונות למוצרים שנראים מצוין ועובדים באמת. האתר הזה הוא אחד הפרויקטים שפיתחתי, וכבר השתמשו בו אלפי אנשים.
            </p>
            <a href={BUILD_CONTACT_URL} target="_blank" rel="noopener noreferrer" className="btn btn-lg">
              בואו נדבר על הפרויקט שלכם
            </a>
            <ul className="links">
              <li>
                <a href={BUILD_CONTACT_URL} target="_blank" rel="noopener noreferrer">
                  <Send />כתבו לי ישירות<small>{CONTACT_EMAIL}</small>
                </a>
              </li>
              <li>
                <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer"><Globe />לתיק העבודות</a>
              </li>
            </ul>
          </div>
        </div>
      </InView>

      <footer className="foot">
        <div className="ft-in">
          <span className="ft-brand"><SealRings />עד החתונה</span>
          <span>© {new Date().getFullYear()} עד החתונה · עיצוב ופיתוח: באשי קליין</span>
          <Link href="/vendors/join" className="ft-vendors">ספקי חתונות? פרסמו את העסק שלכם</Link>
          <a href="#top">חזרה למעלה <ArrowUp /></a>
        </div>
      </footer>
    </main>
  );
}
