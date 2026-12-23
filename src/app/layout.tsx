import type { Metadata } from "next";
import {
  Heebo,
  Frank_Ruhl_Libre,
  Suez_One,
  Rubik,
  Amatic_SC,
  Secular_One,
  Bellefair,
  David_Libre,
  Varela_Round,
  Fredoka,
  Assistant,
  Noto_Serif_Hebrew,
  Bona_Nova,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getBaseUrl } from "@/lib/url";
import { SITE_DESCRIPTION } from "@/lib/site";
import "./globals.css";
import "./animated-icons.css";
import { SiteFooter } from "@/components/SiteFooter";
import { CampaignTracker } from "@/components/CampaignTracker";

// פונט הממשק (טקסט גוף, תוויות) — אחיד בכל הערכות לשם קריאוּת.
const heebo = Heebo({
  subsets: ["hebrew", "latin"],
  variable: "--font-heebo",
  display: "swap",
});

// הגופן של האתר עצמו (דף הבית, הכותרת העליונה ושאר דפי האתר) — סריף אלגנטי
// בסגנון הזמנה. דפי הספירה של הזוגות ממשיכים בגופן של הערכה שלהם.
const bonaNova = Bona_Nova({
  subsets: ["hebrew", "latin"],
  variable: "--font-bona",
  weight: ["400", "700"],
  display: "swap",
});

// פונט תצוגה לכל שפת עיצוב — כותרות, שמות, ספרות ותאריך מקבלים אופי שונה.
// רק Heebo ו-Frank Ruhl (של classic, דף הבית) נטענים מראש; פונטי שאר הערכות
// מסומנים preload: false ונטענים רק בעמוד שמשתמש בהם בפועל.
// classic — סריף מעודן
const frankRuhl = Frank_Ruhl_Libre({
  subsets: ["hebrew", "latin"],
  variable: "--font-frank",
  weight: ["500", "700", "900"],
  display: "swap",
});

// gold — סריף כבד וגאומטרי בסגנון ארט דקו
const suezOne = Suez_One({
  subsets: ["hebrew", "latin"],
  variable: "--font-suez",
  preload: false,
  weight: "400",
  display: "swap",
});

// olive — סאנס מעוגל והומניסטי, אווירת גן
const rubik = Rubik({
  subsets: ["hebrew", "latin"],
  variable: "--font-rubik",
  preload: false,
  weight: ["400", "500", "700"],
  display: "swap",
});

// blush — אותיות בכתב-יד רומנטי
const amaticSC = Amatic_SC({
  subsets: ["hebrew", "latin"],
  variable: "--font-amatic",
  preload: false,
  weight: ["400", "700"],
  display: "swap",
});

// royal — סאנס נועז וכבד
const secularOne = Secular_One({
  subsets: ["hebrew", "latin"],
  variable: "--font-secular",
  preload: false,
  weight: "400",
  display: "swap",
});

// midnight — סריף אוורירי ומעודן, אווירה שמימית
const bellefair = Bellefair({
  subsets: ["hebrew", "latin"],
  variable: "--font-bellefair",
  preload: false,
  weight: "400",
  display: "swap",
});

// wreath — סריף עברי קלאסי ורך
const davidLibre = David_Libre({
  subsets: ["hebrew", "latin"],
  variable: "--font-david",
  preload: false,
  weight: ["400", "500", "700"],
  display: "swap",
});

// emerald / marble / pearl — המשקל הדק של פרנק רוהל, לספרות גדולות
const frankLight = Frank_Ruhl_Libre({
  subsets: ["hebrew", "latin"],
  variable: "--font-frank-light",
  preload: false,
  weight: "300",
  display: "swap",
});

// הערכות הקלילות: waves / party / minimal / ink
const varelaRound = Varela_Round({ subsets: ["hebrew", "latin"], variable: "--font-varela", preload: false, weight: "400", display: "swap" });
const fredoka = Fredoka({ subsets: ["hebrew", "latin"], variable: "--font-fredoka", preload: false, weight: "600", display: "swap" });
const assistant = Assistant({ subsets: ["hebrew", "latin"], variable: "--font-assistant", preload: false, weight: ["300", "600", "800"], display: "swap" });
const notoSerif = Noto_Serif_Hebrew({ subsets: ["hebrew", "latin"], variable: "--font-noto-serif", preload: false, weight: ["100", "200", "400"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = await getBaseUrl();
  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: "עד החתונה | ספירה לאחור לחתונה עם תאריך עברי",
      template: "%s | עד החתונה",
    },
    description: SITE_DESCRIPTION,
    applicationName: "עד החתונה",
    verification: {
      google: "dfbUFrKHhvCENBsQlPvc66bouOqHHNVEFZgD44R_mAk",
    },
    keywords: [
      "ספירה לאחור לחתונה",
      "טיימר לחתונה",
      "ספירה לחתונה",
      "תאריך עברי לחתונה",
      "כמה ימים נשארו לחתונה",
      "ספירה לאחור בעברית",
      "הזמנה לחתונה",
      "ספירה לאירוע",
    ],
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      siteName: "עד החתונה",
      title: "עד החתונה | ספירה לאחור לחתונה",
      description: "ספירה אישית לחתונה עם תאריך עברי וקישור לשיתוף.",
      type: "website",
      locale: "he_IL",
    },
    twitter: {
      card: "summary_large_image",
      title: "עד החתונה | ספירה לאחור לחתונה",
      description: "ספירה אישית לחתונה עם תאריך עברי וקישור לשיתוף.",
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="he"
      dir="rtl"
      className={`${heebo.variable} ${frankRuhl.variable} ${suezOne.variable} ${rubik.variable} ${amaticSC.variable} ${secularOne.variable} ${bellefair.variable} ${bonaNova.variable} ${davidLibre.variable} ${frankLight.variable} ${varelaRound.variable} ${fredoka.variable} ${assistant.variable} ${notoSerif.variable}`}
    >
      <body>
        {children}
        <SiteFooter />
        <Analytics />
        <SpeedInsights />
        <CampaignTracker />
      </body>
    </html>
  );
}
