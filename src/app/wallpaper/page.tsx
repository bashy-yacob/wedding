import Link from "next/link";
import type { Metadata } from "next";
import { Rings, Monitor, Download, LinkIcon, Check } from "@/components/Ornaments";
import { WallpaperLinkBox } from "./WallpaperLinkBox";
import "../design-v2.css";
import { WideSideAd } from "@/components/WideSideAd";
import { getBaseUrl } from "@/lib/url";
import { breadcrumbJsonLd } from "@/lib/breadcrumbs";

export const metadata: Metadata = {
  title: "הספירה על שולחן העבודה",
  description:
    "מדריך פשוט להפוך את הספירה לאחור לרקע חי על שולחן העבודה של Windows — בלי דפדפן, מתעדכן בזמן אמת.",
  alternates: { canonical: "/wallpaper" },
  openGraph: {
    title: "הספירה על שולחן העבודה של Windows",
    description:
      "הופכים את הספירה לאחור לרקע חי שמתעדכן בזמן אמת — בעזרת Lively Wallpaper, חינמי.",
    url: "/wallpaper",
    type: "article",
    locale: "he_IL",
  },
};

// קישורים רשמיים ל-Lively Wallpaper (כלי קוד פתוח חינמי).
const STORE_URL = "https://apps.microsoft.com/detail/9NTM2QC6QWS7";
const SITE_URL = "https://www.rocksdanister.com/lively/";
const GITHUB_URL = "https://github.com/rocksdanister/lively";

// כל שלב עם צילום המסך שלו (אם יש) — כך קל לעקוב: קוראים, ומיד רואים איך זה נראה.
const STEPS = [
  {
    Icon: Download,
    title: "מתקינים את Lively (חינם)",
    body: "פותחים את Microsoft Store, מחפשים “Lively Wallpaper”, ומתקינים.",
    img: null,
  },
  {
    Icon: LinkIcon,
    title: "מדביקים את הקישור שלכם",
    body: "ב-Lively לוחצים על ＋, בוחרים “הזן כתובת URL”, מדביקים את הקישור (מהתיבה למעלה) ולוחצים על החץ.",
    img: "/wallpaper/add.png",
  },
  {
    Icon: Check,
    title: "לוחצים אישור",
    body: "Lively מציג תצוגה מקדימה של הספירה. לוחצים “אישור”.",
    img: "/wallpaper/display.png",
  },
  {
    Icon: Monitor,
    title: "בוחרים מסך ומאשרים — וזהו!",
    body: "מתוך כל המסכים שמוצגים, לוחצים על המסך שעליו רוצים את הרקע. עכשיו פותחים בעצמכם את חלונית האישור — לוחצים על הסימן המודגש בצהוב — ומאשרים שם. הספירה תופיע חיה על שולחן העבודה.",
    img: "/wallpaper/library.png",
  },
];

const FAQ = [
  {
    q: "הרקע יוצא שחור / לבן או שהספירה לא מופיעה. מה עושים?",
    a: "1) ודאו שהדבקתם את קישור מצב-הרקע (זה שמסתיים ב-/wallpaper) ולא את הקישור הרגיל. 2) ודאו שהקישור מתחיל ב-https. 3) Lively מציג אתרים דרך רכיב של Windows בשם WebView2 — אם הרקע שחור, התקינו אותו בחינם מ-Microsoft (חפשו “WebView2 Runtime”) והפעילו מחדש את Lively. 4) בדקו שיש חיבור לאינטרנט — הספירה נטענת מהרשת.",
  },
  {
    q: "זה עולה כסף?",
    a: "לא. Lively Wallpaper הוא כלי חינמי וקוד פתוח. גם הספירה עצמה חינמית.",
  },
  {
    q: "זה יאט לי את המחשב?",
    a: "Lively חוסך משאבים כשמשחקים או עובדים במסך מלא — הוא משהה את הרקע אוטומטית. למחשב רגיל ההשפעה זניחה.",
  },
  {
    q: "אפשר גם על מסך הנעילה של Windows?",
    a: "מסך הנעילה תומך רק בתמונה קבועה, לכן אי אפשר להריץ שם ספירה חיה. הפתרון מיועד לשולחן העבודה. לכל היותר אפשר לשים במסך הנעילה צילום מסך של הספירה (אבל אז המספרים לא יתקדמו).",
  },
  {
    q: "ובמק (Mac)?",
    a: "Lively הוא ל-Windows בלבד. ב-Mac יש כלים דומים (כמו Plash) שמאפשרים גם הם להגדיר אתר כרקע חי — אותו רעיון בדיוק.",
  },
];

// איור: מסך מחשב עם הספירה כרקע — כרטיס נייר קטן על מסך כהה (HTML/CSS בלבד).
function MonitorArt() {
  const units = [["92", "ימים"], ["20", "שעות"], ["13", "דקות"], ["28", "שניות"]];
  return (
    <div className="wg-monitor" aria-hidden>
      <div className="wg-bezel">
        <div className="wg-screen">
          <div className="wg-desk-icons">
            <span /><span /><span />
          </div>
          <div className="wg-mini">
            <Rings className="h-4 w-7" />
            <p className="wg-mini-names">משה ושרה</p>
            <div className="wg-mini-units" dir="ltr">
              {units.map(([v, l]) => (
                <div key={l}>
                  <b>{v}</b>
                  <small>{l}</small>
                </div>
              ))}
            </div>
            <p className="wg-mini-date">ל׳ אדר א׳ תשפ״ז</p>
          </div>
        </div>
        <div className="wg-taskbar"><i /><i /><i /></div>
      </div>
      <div className="wg-neck" />
      <div className="wg-base" />
    </div>
  );
}

export default async function WallpaperGuidePage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const { c } = await searchParams;
  const baseUrl = await getBaseUrl();

  // נתונים מובנים (JSON-LD) מסוג FAQPage — עוזרים לגוגל להבין שהעמוד עונה
  // על שאלות נפוצות סביב הפיכת הספירה לרקע חי.
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbJsonLd(baseUrl, [{ name: "הספירה על שולחן העבודה", path: "/wallpaper" }]),
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };

  return (
    <main data-theme="classic" data-design="2" className="v2 min-h-screen site-page">
      <WideSideAd placement="wallpaper-side" />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* ------------------------------- Hero ------------------------------- */}
      <section className="wg-hero">
        <Rings className="mb-4 h-10 w-16 text-[var(--accent)]" />
        <span className="wg-pill">
          <Monitor className="h-4 w-4" />
          רקע חי לשולחן העבודה
        </span>
        <h1>הספירה על שולחן העבודה</h1>
        <p>
          אפשר להפוך את הספירה לאחור לרקע חי על שולחן העבודה של Windows, שמתעדכן בזמן
          אמת מאחורי האייקונים, בלי שום דפדפן פתוח. הנה איך, בכמה דקות וללא עלות.
        </p>
        <MonitorArt />
      </section>

      {/* תיבת הקישור האישי — רק כשמגיעים מתוך עמוד ספירה */}
      {c && (
        <section className="px-5">
          <WallpaperLinkBox slug={c} />
        </section>
      )}

      {/* --------------------- שלבים --------------------- */}
      <section className="wg-steps">
        <h2>4 שלבים פשוטים</h2>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="wg-num">{String(i + 1).padStart(2, "0")}</span>
              <div className="wg-step-body">
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                {i === 0 && (
                  <a
                    href={STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wg-btn"
                  >
                    התקנה מ-Microsoft Store
                    <Download className="h-4 w-4" />
                  </a>
                )}
                {s.img && (
                  <div className="wg-shot">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.img}
                      alt={`${s.title} — צילום מסך מתוך Lively Wallpaper`}
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>

        <p className="wg-alt">
          אפשר גם דרך{" "}
          <a href={SITE_URL} target="_blank" rel="noopener noreferrer">האתר הרשמי</a> או{" "}
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>.
        </p>

        {/* איך מבטלים */}
        <div id="undo" className="wg-undo">
          <span className="wg-pill">רוצים להפסיק?</span>
          <h3>איך מבטלים את הרקע</h3>
          <p>מסירים את האפליקציה Lively Wallpaper מהמחשב, והרקע חוזר להיות כמו שהיה.</p>
          <ol>
            <li>פותחים את <b>הגדרות</b> של Windows.</li>
            <li>נכנסים ל<b>אפליקציות</b>, ואז ל<b>אפליקציות מותקנות</b>.</li>
            <li>מחפשים את <b>Lively Wallpaper</b>, לוחצים על שלוש הנקודות לידו ובוחרים <b>הסרת התקנה</b>.</li>
          </ol>
          <small>תמיד אפשר להתקין שוב ולחזור לספירה, הקישור שלכם ממשיך לעבוד.</small>
        </div>
      </section>

      {/* ------------------------------ שאלות ------------------------------ */}
      <section className="wg-faq">
        <h2>שאלות נפוצות</h2>
        <div>
          {FAQ.map((item) => (
            <div key={item.q} className="surface-card p-5">
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------ CTA ------------------------------ */}
      <section className="mx-auto max-w-3xl px-6 pb-24 text-center">
        <p className="mb-4 text-sm text-[var(--muted)]">עדיין אין לכם ספירה?</p>
        <Link
          href="/create"
          className="inline-block rounded-full bg-[var(--accent)] px-10 py-4 text-lg font-bold text-[var(--on-accent)] transition hover:-translate-y-0.5"
        >
          צרו ספירה
        </Link>
      </section>
    </main>
  );
}
