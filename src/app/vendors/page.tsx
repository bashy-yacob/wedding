import type { Metadata } from "next";
import { BoutiqueNav } from "@/components/Boutique";
import { getPublicVendors } from "@/lib/vendors-data";
import { VENDOR_CONTACT_URL } from "@/lib/contact";
import { VendorsGrid } from "./VendorsGrid";
import "../home.css";
import "./vendors.css";

// ============================================================================
// /vendors — ספקים מומלצים לחתונה. ספקים פעילים בלבד (get_public_vendors).
// מתעדכן כל 5 דקות; ספק שנכבה או שתוקפו עבר יורד מהדף לבד.
// ============================================================================

export const revalidate = 300;

export const metadata: Metadata = {
  title: "ספקים מומלצים לחתונה",
  description: "צלמים, אולמות, תזמורות ועוד ספקים לחתונה. פונים ישירות לספק, בטלפון או באתר שלו.",
  alternates: { canonical: "/vendors" },
};

export default async function VendorsPage() {
  const vendors = await getPublicVendors();

  return (
    <main data-theme="classic" className="boutique min-h-screen">
      <BoutiqueNav links={[]} createHref="/create" />

      <section className="vd-hero b-container">
        <div className="b-eyebrow">ספקים מומלצים</div>
        <h1>ספקים מומלצים לחתונה</h1>
        <p>צלמים, אולמות, תזמורות ועוד. פונים ישירות לספק, בטלפון או באתר שלו.</p>
        <p className="vd-note">בשיתוף פעולה עם ספקים</p>
      </section>

      <div className="b-container">
        {vendors.length > 0 ? (
          <VendorsGrid vendors={vendors} />
        ) : (
          <p className="vd-empty">הספקים הראשונים יופיעו כאן בקרוב.</p>
        )}
      </div>

      <section className="vd-band">
        <div className="b-container">
          <div>
            <div className="b-eyebrow">לספקי חתונות</div>
            <h2 className="b-display">רוצים להופיע כאן?</h2>
            <p>מאות זוגות ומשפחות יוצרים כאן ספירה לאחור לחתונה בכל חודש.</p>
          </div>
          <a href={VENDOR_CONTACT_URL} target="_blank" rel="noopener noreferrer" className="vd-band-btn">
            פרסמו את העסק שלכם
          </a>
        </div>
      </section>
    </main>
  );
}
