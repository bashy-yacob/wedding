import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBaseUrl } from "@/lib/url";
import { LANDINGS, getLanding } from "@/lib/landings";
import { HeroDemo } from "@/components/HeroDemo";
import { SiteHeader } from "@/components/SiteHeader";
import { WallpaperChip } from "@/components/WallpaperChip";
import { faqJsonLd, type FaqItem } from "@/lib/faq";
import { breadcrumbJsonLd } from "@/lib/breadcrumbs";
import { DonationCTA } from "@/components/DonationCTA";
import { THEMES, ORIGINAL_THEME_KEYS } from "@/lib/themes";
import {
  EventOrnament,
  Send,
  Calendar,
  Chat,
  Sparkles,
  Palette,
  Gift,
  ArrowLeft,
  Pencil,
  LinkIcon,
  Monitor,
} from "@/components/Ornaments";
import "../../pages-v3.css";

// שאלות נפוצות לכל דף נחיתה — לפי סוג האירוע (מוצגות וגם כנתונים מובנים).
function landingFaq(eventType: string): FaqItem[] {
  return [
    {
      q: `כמה ימים נשארו ל${eventType}?`,
      a: `יוצרים ספירה עם התאריך, והיא מראה בכל רגע כמה ימים, שעות ודקות נשארו ל${eventType}, ומתעדכנת לבד בזמן אמת. אפשר להוסיף גם שעה מדויקת.`,
    },
    {
      q: `איך יוצרים ספירה לאחור ל${eventType}?`,
      a: "לוחצים על \"צרו ספירה\", ממלאים שם ותאריך (עברי או לועזי), ובוחרים אחת משש ערכות העיצוב. בסיום מקבלים קישור אישי לספירה, מוכן לשליחה בוואטסאפ, ומי שפותח אותו יכול גם להשאיר ברכה.",
    },
    {
      q: "אפשר להזין תאריך עברי?",
      a: "כן. בוחרים תאריך עברי או לועזי, והספירה מציגה את התאריך העברי כראשי, ואם רוצים, גם את התאריך הלועזי לצידו.",
    },
    {
      q: "זה עולה כסף? צריך להירשם?",
      a: "לא. יצירת הספירה חינמית לגמרי ואין צורך בהרשמה. ממלאים שם ותאריך, בוחרים עיצוב, ומקבלים קישור תוך דקה.",
    },
  ];
}

// יוצר עמוד סטטי לכל סוג אירוע מתוך רשימת הנחיתות.
export function generateStaticParams() {
  return LANDINGS.map((l) => ({ event: l.slug }));
}

export const dynamicParams = false;

const STEPS = [
  { n: "01", Icon: Pencil, title: "ממלאים פרטים", body: "שם, תאריך (עברי או לועזי), ובוחרים ערכת עיצוב." },
  { n: "02", Icon: LinkIcon, title: "מקבלים קישור", body: "נוצר קישור ייחודי וקצר לספירה שלכם, בלי הרשמה." },
  { n: "03", Icon: Send, title: "משתפים בוואטסאפ", body: "כל מי שנכנס רואה את הספירה ויכול לשלוח איחול." },
];

const FEATURES = [
  { label: "תאריך עברי כראשי", Icon: Calendar },
  { label: "קיר ברכות פתוח", Icon: Chat },
  { label: "שיתוף בוואטסאפ", Icon: Send },
  { label: "מצב חגיגי ביום עצמו", Icon: Sparkles },
  { label: "6 ערכות עיצוב", Icon: Palette },
  { label: "ללא הרשמה, בחינם", Icon: Gift },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ event: string }>;
}): Promise<Metadata> {
  const { event } = await params;
  const landing = getLanding(event);
  if (!landing) return {};

  const baseUrl = await getBaseUrl();
  const url = `${baseUrl}/countdown/${landing.slug}`;

  return {
    title: landing.title,
    description: landing.description,
    keywords: landing.keywords,
    alternates: { canonical: `/countdown/${landing.slug}` },
    openGraph: {
      siteName: "עד החתונה",
      title: landing.title,
      description: landing.description,
      url,
      type: "website",
      locale: "he_IL",
    },
    twitter: {
      card: "summary_large_image",
      title: landing.title,
      description: landing.description,
    },
  };
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ event: string }>;
}) {
  const { event } = await params;
  const landing = getLanding(event);
  if (!landing) notFound();

  const baseUrl = await getBaseUrl();
  const createHref = `/create?event=${encodeURIComponent(landing.eventType)}`;

  const faq = [...(landing.faq ?? []), ...landingFaq(landing.eventType)];

  // נתונים מובנים (JSON-LD) — מסבירים לגוגל שזה כלי חינמי ייעודי לאירוע,
  // ומצרפים את השאלות הנפוצות שבעמוד.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: `${landing.heading} | עד החתונה`,
        url: `${baseUrl}/countdown/${landing.slug}`,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        inLanguage: "he-IL",
        description: landing.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "ILS" },
      },
      faqJsonLd(faq),
      breadcrumbJsonLd(baseUrl, [
        { name: landing.heading, path: `/countdown/${landing.slug}` },
      ]),
    ],
  };

  // שאר הנחיתות לקישור פנימי (כל אירוע מלבד הנוכחי), ובסוף — חתונה (דף הבית).
  const others = [
    ...LANDINGS.filter((l) => l.slug !== landing.slug).map((l) => ({
      href: `/countdown/${l.slug}`,
      eventType: l.eventType,
      color: l.palette?.accent,
    })),
    { href: "/", eventType: "חתונה", color: undefined as string | undefined },
  ];

  // צבעי האירוע מעל הפלטה של הדפים החדשים: ink לכפתורים וטקסט קטן (ניגודיות טובה),
  // accent לעיטורים וקווים, display לכותרות. בלי palette — הזהב של דף הבית.
  const paletteStyle = landing.palette
    ? ({
        "--accent": landing.palette.ink,
        "--gold": landing.palette.accent,
        "--display": landing.palette.display,
      } as React.CSSProperties)
    : undefined;

  return (
    <>
      <WallpaperChip />
      <SiteHeader eventType={landing.eventType} createHref={createHref} />
      <main className="pg lp site-page" style={paletteStyle}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <header className="pg-top lp-top" id="top">
          <EventOrnament eventType={landing.eventType} className="lp-ornament" />
          <span className="pg-eyebrow"><i />{landing.tagline}<i /></span>
          <h1>{landing.heading}.</h1>
          <p>{landing.intro}</p>
          <div className="lp-cta">
            <Link href={createHref} className="pg-btn">
              גם אני רוצה ספירה משלי
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <span className="lp-micro">בחינם · בלי הרשמה · מוכן תוך דקה</span>
          </div>
        </header>

        <div className="pg-sheet lp-sheet">
          <section className="lp-demo" aria-labelledby="example">
            <p className="lp-demo-label" id="example">כך תיראה הספירה שלכם</p>
            <HeroDemo eventType={landing.eventType} names={landing.exampleNames} daysAhead={120} />
          </section>

          <article className="vdl-doc lp-doc">
            {landing.about && (
              <section id="about">
                <h2>הציפייה היא חלק מהשמחה</h2>
                <p className="vdl-sub">{landing.about}</p>
              </section>
            )}

            <section id="how">
              <h2>איך זה עובד</h2>
              <p className="vdl-sub">שלושה צעדים קטנים, ויש לכם ספירה אישית שכל המשפחה יכולה לפתוח.</p>
              <ol className="vdl-steps">
                {STEPS.map((s) => (
                  <li key={s.n}>
                    <span className="vdl-step-n">{s.n}</span>
                    <div>
                      <h3>
                        <s.Icon className="lp-step-icon" />
                        {s.title}
                      </h3>
                      <p>{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <h2>הרבה יותר מספירה לאחור.</h2>
              <p className="vdl-sub">ספירה שכיף לפתוח שוב ושוב, עם קיר ברכות ומצב מזל טוב חגיגי כשהרגע מגיע.</p>
              <ul className="lp-features">
                {FEATURES.map((f) => (
                  <li key={f.label}>
                    <f.Icon className="lp-feature-icon" />
                    {f.label}
                  </li>
                ))}
              </ul>
              <div className="lp-themes" aria-label="שש ערכות העיצוב">
                {ORIGINAL_THEME_KEYS.map((k) => {
                  const t = THEMES[k];
                  return (
                    <div key={k} className="lp-theme" style={{ background: t.bgGradient, color: t.text }}>
                      <b style={{ color: t.accent }}>120</b>
                      <span>ימים</span>
                      <em>{t.label}</em>
                    </div>
                  );
                })}
              </div>
              <Link href="/wallpaper" className="lp-wallpaper">
                <Monitor className="lp-wallpaper-icon" />
                <span>
                  <strong>הספירה גם על שולחן העבודה</strong>
                  מדריך קצר להפוך את הספירה לרקע חי שמתעדכן בזמן אמת.
                </span>
                <ArrowLeft className="h-[18px] w-[18px] shrink-0" />
              </Link>
            </section>
          </article>
        </div>

        <section className="lp-occ" id="events">
          <span className="pg-eyebrow"><i />לא רק ל{landing.eventType}<i /></span>
          <h2>סופרים למשהו אחר?</h2>
          <div className="lp-occ-list">
            {others.map((o) => (
              <Link
                key={o.href}
                href={o.href}
                className="lp-occ-chip"
                style={o.color ? ({ "--oc": o.color } as React.CSSProperties) : undefined}
              >
                <EventOrnament eventType={o.eventType} className="lp-occ-icon" />
                ספירה ל{o.eventType}
              </Link>
            ))}
          </div>
        </section>

        <section className="vdl-faq" id="faq">
          <h2>שאלות נפוצות</h2>
          <div className="faq-list">
            {faq.map((f) => (
              <details key={f.q} className="faq-q" name="lp-faq">
                <summary>
                  <span>{f.q}</span>
                  <i className="faq-pm" aria-hidden="true" />
                </summary>
                <div className="faq-a">
                  <p>{f.a}</p>
                </div>
              </details>
            ))}
          </div>
        </section>

        <section className="pg-top lp-final">
          <span className="pg-eyebrow"><i />הגיע הזמן להתחיל לספור<i /></span>
          <h2>הספירה שלכם מתחילה כאן.</h2>
          <p>בוחרים תאריך, מוסיפים שמות, ויש לכם ספירה אישית.</p>
          <Link href={createHref} className="pg-btn">
            צרו ספירה ל{landing.eventType}
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <DonationCTA />
        </section>
      </main>
    </>
  );
}
