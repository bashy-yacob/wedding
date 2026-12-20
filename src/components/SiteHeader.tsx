import Link from "next/link";
import { AnimatedEventOrnament, AnimatedRings } from "@/components/AnimatedIcons";
import { Close, Menu } from "@/components/Ornaments";
import "./site-header.css";

// ============================================================================
// SiteHeader — הנאבבר של דף הבית, בכל דפי האתר (בית, נחיתה, יצירה, ספקים,
// שאלות נפוצות, מדיניות), ובדפי הספירה בגרסה "themed" שלוקחת את צבעי
// ערכת העיצוב של הזוג.
// בדף הבית הקישורים הם עוגנים בעמוד; בשאר הדפים הם מובילים לדף הבית.
// ============================================================================

export type SiteSection = "vendors" | "faq";

export function SiteHeader({
  onHome = false,
  current,
  createHref = "/create",
  eventType,
  themed = false,
}: {
  onHome?: boolean;
  current?: SiteSection;
  createHref?: string;
  /** בדפי נחיתה לאירוע שאינו חתונה — סמל המותג לפי האירוע. */
  eventType?: string;
  /** בדף הספירה: צבעים מה-theme של הספירה (משתני CSS) ושורה דקה יותר. */
  themed?: boolean;
}) {
  const home = onHome ? "" : "/";
  const links = [
    { href: `${home}#how`, label: "איך זה עובד" },
    { href: `${home}#occasions`, label: "לכל שמחה" },
    { href: `${home}#themes`, label: "ערכות עיצוב" },
    { href: `${home}#blessings`, label: "קיר ברכות" },
  ];
  return (
    <header className="sh" data-variant={themed ? "themed" : undefined}>
      <div className="sh-in">
        <Link href={onHome ? "#top" : "/"} className="sh-brand">
          {eventType && eventType !== "חתונה" ? (
            <AnimatedEventOrnament eventType={eventType} className="h-9 w-9" />
          ) : (
            <AnimatedRings className="h-9 w-9" />
          )}
          <span>עד החתונה</span>
        </Link>
        <nav aria-label="ניווט ראשי" className="sh-nav">
          {links.map((l) => (
            <a key={l.href} className="sh-link" href={l.href}>
              {l.label}
            </a>
          ))}
          <Link className="sh-link" href="/vendors" aria-current={current === "vendors" ? "page" : undefined}>
            ספקים
          </Link>
          <Link className="sh-link" href="/faq" aria-current={current === "faq" ? "page" : undefined}>
            שאלות נפוצות
          </Link>
        </nav>
        {/* בטלפון: הקישורים בתפריט שנפתח בלחיצה (בלי גלילה לצד) */}
        <details className="sh-menu">
          <summary aria-label="תפריט">
            <Menu className="sh-ic sh-ic-open h-6 w-6" />
            <Close className="sh-ic sh-ic-close h-6 w-6" />
          </summary>
          <nav aria-label="ניווט ראשי בטלפון" className="sh-menu-list">
          {links.map((l) => (
            <a key={l.href} className="sh-link" href={l.href}>
              {l.label}
            </a>
          ))}
          <Link className="sh-link" href="/vendors" aria-current={current === "vendors" ? "page" : undefined}>
            ספקים
          </Link>
          <Link className="sh-link" href="/faq" aria-current={current === "faq" ? "page" : undefined}>
            שאלות נפוצות
          </Link>
        </nav>
        </details>
        <Link className="sh-btn" href={createHref}>
          יוצרים ספירה
        </Link>
      </div>
    </header>
  );
}
