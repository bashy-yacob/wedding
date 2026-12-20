import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { ArrowLeft, EventOrnament, Rings } from "@/components/Ornaments";
import { LANDINGS } from "@/lib/landings";
import "./pages-v3.css";

// עמוד 404 כללי לכל כתובת שאינה קיימת, בשפת הדפים החדשים, עם קישורים לדפים
// העיקריים. לספירה שלא נמצאה יש הודעה ייעודית ב-c/[slug]/not-found.tsx.
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="pg site-page">
        <header className="pg-top">
          <Rings className="nf-icon" />
          <span className="pg-eyebrow"><i />404<i /></span>
          <h1>העמוד לא נמצא.</h1>
          <p>ייתכן שהקישור שגוי או שהעמוד הוסר. אולי חיפשתם אחד מאלה?</p>
        </header>

        <div className="pg-sheet">
          <nav className="nf-card" aria-label="דפים באתר">
            <div className="nf-main">
              <Link href="/" className="pg-btn">
                לדף הבית
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <Link href="/create" className="nf-link">יוצרים ספירה</Link>
              <Link href="/faq" className="nf-link">שאלות נפוצות</Link>
              <Link href="/vendors" className="nf-link">ספקים</Link>
            </div>
            <p className="nf-sub">ספירה לאירוע אחר:</p>
            <div className="lp-occ-list">
              {LANDINGS.map((l) => (
                <Link
                  key={l.slug}
                  href={`/countdown/${l.slug}`}
                  className="lp-occ-chip"
                  style={l.palette ? ({ "--oc": l.palette.accent } as React.CSSProperties) : undefined}
                >
                  <EventOrnament eventType={l.eventType} className="lp-occ-icon" />
                  ספירה ל{l.eventType}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </main>
    </>
  );
}
