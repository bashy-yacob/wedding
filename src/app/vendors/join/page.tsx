import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { getSiteStats } from "@/lib/vendors-data";
import { LAUNCH_OFFER } from "@/lib/vendors";
import { VendorsLaunch } from "../VendorsLaunch";
import "../../home-v2.css";
import "../vendors.css";

// ============================================================================
// /vendors/join — עמוד קבוע לספקי חתונות: למה לפרסם כאן, איך מצטרפים והמחיר.
// הספקים עצמם מופיעים בנפרד ב-/vendors, אחרי שמוסיפים אותם במסך הניהול.
// ============================================================================

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "פרסום לספקי חתונות",
  description: `${LAUNCH_OFFER}. בכל חודש מאות זוגות פותחים כאן ספירה לאחור לחתונה.`,
  alternates: { canonical: "/vendors/join" },
};

export default async function VendorsJoinPage() {
  return (
    <main className="hm min-h-screen">
      <SiteHeader current="vendors" />
      <VendorsLaunch stats={await getSiteStats()} />
    </main>
  );
}
