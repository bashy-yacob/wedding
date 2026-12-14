import type { Metadata } from "next";
import { BoutiqueNav } from "@/components/Boutique";
import { VendorSignupButton } from "@/components/VendorSignupButton";
import { getPublicVendors } from "@/lib/vendors-data";
import { FREE_SPOTS, LAUNCH_OFFER, LAUNCH_PRICE_LINE, spotsLeft } from "@/lib/vendors";
import { VendorsGrid } from "./VendorsGrid";
import "../home.css";
import "./vendors.css";

// ============================================================================
// /vendors — ספקים מומלצים לחתונה. ספקים פעילים בלבד (get_public_vendors).
// כל עוד נשארו מקומות בהכרזת הפתיחה (10 הראשונים, 3 חודשים בחינם) ההצעה
// מופיעה; כשאין עדיין אף ספק, הדף כולו הוא ההכרזה.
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

  if (vendors.length === 0) {
    return (
      <main data-theme="classic" className="boutique min-h-screen">
        <BoutiqueNav links={[]} createHref="/create" />
        <section className="vd-hero b-container">
          <div className="b-eyebrow">חדש באתר</div>
          <h1>מתחם ספקים לחתונה</h1>
          <p>
            מאות זוגות ומשפחות יוצרים כאן ספירה לאחור לחתונה בכל חודש. בקרוב הם ימצאו כאן גם צלמים, אולמות,
            תזמורות וכל מה שצריך לחתונה.
          </p>
          <div className="vd-offer">
            <p className="vd-offer-title b-display">{LAUNCH_OFFER}</p>
            <p className="vd-offer-sub">{LAUNCH_PRICE_LINE} ממשיכים רק אם תרצו.</p>
            <p className="vd-offer-sub">
              נותרו {left} מתוך {FREE_SPOTS} מקומות.
            </p>
            <VendorSignupButton placement="vendors-page" className="b-btn">
              אני רוצה להצטרף
            </VendorSignupButton>
          </div>
        </section>
      </main>
    );
  }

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
        <VendorsGrid vendors={vendors} />
      </div>

      <section className="vd-band">
        <div className="b-container">
          <div>
            <div className="b-eyebrow">לספקי חתונות</div>
            <h2 className="b-display">רוצים להופיע כאן?</h2>
            <p>
              {left > 0
                ? `${LAUNCH_OFFER}. ${LAUNCH_PRICE_LINE} נותרו ${left} מקומות.`
                : "מאות זוגות ומשפחות יוצרים כאן ספירה לאחור לחתונה בכל חודש."}
            </p>
          </div>
          <VendorSignupButton placement="vendors-band" className="vd-band-btn">
            {left > 0 ? "אני רוצה להצטרף" : "פרסמו את העסק שלכם"}
          </VendorSignupButton>
        </div>
      </section>
    </main>
  );
}
