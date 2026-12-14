import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { VendorSignupButton } from "@/components/VendorSignupButton";
import { getPublicVendors, getSiteStats } from "@/lib/vendors-data";
import { LAUNCH_OFFER, LAUNCH_PRICE_LINE, spotsLeft } from "@/lib/vendors";
import { VendorsGrid } from "./VendorsGrid";
import { VendorsLaunch } from "./VendorsLaunch";
import "../home.css";
import "../home-v2.css";
import "./vendors.css";

// ============================================================================
// /vendors — כל עוד אין ספק פעיל: עמוד גיוס לספקים (VendorsLaunch).
// כשיש ספקים: ספקים מומלצים לחתונה, וההצעה לספקים חדשים בפס התחתון.
// ============================================================================

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const hasVendors = (await getPublicVendors()).length > 0;
  return hasVendors
    ? {
        title: "ספקים מומלצים לחתונה",
        description: "צלמים, אולמות, תזמורות ועוד ספקים לחתונה. פונים ישירות לספק, בטלפון או באתר שלו.",
        alternates: { canonical: "/vendors" },
      }
    : {
        title: "מתחם ספקים לחתונה: פרסמו את העסק שלכם",
        description: `${LAUNCH_OFFER}. בכל חודש מאות זוגות פותחים כאן ספירה לאחור לחתונה.`,
        alternates: { canonical: "/vendors" },
      };
}

export default async function VendorsPage() {
  const vendors = await getPublicVendors();
  const left = spotsLeft(vendors.length);

  if (vendors.length === 0) {
    return (
      <main className="hm min-h-screen">
        <SiteHeader current="vendors" />
        <VendorsLaunch stats={await getSiteStats()} />
      </main>
    );
  }

  return (
    <main data-theme="classic" className="boutique min-h-screen">
      <SiteHeader current="vendors" />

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
                ? `${LAUNCH_OFFER}. ${LAUNCH_PRICE_LINE}`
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
