import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicVendors } from "@/lib/vendors-data";
import { LAUNCH_OFFER, LAUNCH_PRICE_LINE, spotsLeft } from "@/lib/vendors";
import { VendorsGrid } from "./VendorsGrid";
import "../home.css";
import "./vendors.css";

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

  return (
    <main data-theme="classic" className="boutique min-h-screen site-page">
      <SiteHeader current="vendors" />

      <section className="vd-hero b-container">
        <div className="b-eyebrow">ספקים מומלצים</div>
        <h1>ספקים מומלצים לחתונה</h1>
        <p>צלמים, אולמות, תזמורות ועוד. פונים ישירות לספק, בטלפון או באתר שלו.</p>
        {vendors.length > 0 && <p className="vd-note">בשיתוף פעולה עם ספקים</p>}
      </section>

      <div className="b-container">
        {vendors.length > 0 ? (
          <VendorsGrid vendors={vendors} />
        ) : (
          <p className="vd-empty">הספקים הראשונים מצטרפים בימים אלה, והם יופיעו כאן בקרוב.</p>
        )}
      </div>

      <section className="vd-band">
        <div className="b-container">
          <div>
            <div className="b-eyebrow">לספקי חתונות</div>
            <h2 className="b-display">רוצים להופיע כאן?</h2>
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
  );
}
