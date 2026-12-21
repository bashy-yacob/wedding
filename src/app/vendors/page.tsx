import type { Metadata } from "next";
import Link from "next/link";
import { Rings } from "@/components/Ornaments";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicVendors } from "@/lib/vendors-data";
import { LAUNCH_OFFER, LAUNCH_PRICE_LINE, spotsLeft } from "@/lib/vendors";
import { VendorsGrid } from "./VendorsGrid";
import { getBaseUrl } from "@/lib/url";
import { breadcrumbJsonLd } from "@/lib/breadcrumbs";
import "./vendors.css";
import "../pages-v3.css";

// ============================================================================
// /vendors — ספקים מומלצים לחתונה: הספקים הפעילים (מוסיפים אותם בלשונית
// "ספקים" במסך הניהול). עמוד ההסבר לספקים נמצא בנפרד, ב-/vendors/join.
// ============================================================================

export const revalidate = 300;

export const metadata: Metadata = {
  title: "ספקים מומלצים לחתונה",
  description: "צלמים, אולמות, תזמורות ועוד ספקים לחתונה. פונים ישירות לספק, בטלפון או באתר שלו.",
  alternates: { canonical: "/vendors" },
};

export default async function VendorsPage() {
  const vendors = await getPublicVendors();
  const left = spotsLeft(vendors.length);
  const baseUrl = await getBaseUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    ...breadcrumbJsonLd(baseUrl, [{ name: "ספקים לחתונה", path: "/vendors" }]),
  };

  return (
    <>
      <SiteHeader current="vendors" />
      <main className="pg vd-scope site-page">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <header className="pg-top">
          <span className="pg-eyebrow"><i />ספקים מומלצים<i /></span>
          <h1>ספקים לחתונה.</h1>
          <p>צלמים, אולמות, תזמורות ועוד. פונים ישירות לספק, בטלפון או באתר שלו.</p>
        </header>

        <div className="pg-sheet">
          {vendors.length > 0 ? (
            <>
              <p className="vd-note">בשיתוף פעולה עם ספקים</p>
              <VendorsGrid vendors={vendors} />
            </>
          ) : (
            <div className="vd-empty">
              <Rings className="vd-empty-icon" />
              <p>הספקים הראשונים מצטרפים בימים אלה, והם יופיעו כאן בקרוב.</p>
            </div>
          )}
        </div>

        <section className="vd-band">
          <div className="vd-band-in">
            <div>
              <span className="pg-eyebrow"><i />לספקי חתונות</span>
              <h2>רוצים להופיע כאן?</h2>
              <p>
                {left > 0
                  ? `${LAUNCH_OFFER}. ${LAUNCH_PRICE_LINE}`
                  : "מאות זוגות ומשפחות יוצרים כאן ספירה לאחור לחתונה בכל חודש."}
              </p>
            </div>
            <Link href="/vendors/join" className="vd-band-btn">
              לכל הפרטים
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
