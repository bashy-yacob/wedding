import { CountdownForm } from "@/components/CountdownForm";
import { MyCountdownsNotice } from "@/components/MyCountdownsNotice";
import { createCountdown } from "./actions";
import { SiteHeader } from "@/components/SiteHeader";
import { getLiveVendorCount } from "@/lib/vendors-data";
import { vendorsAudience } from "@/lib/vendors";

// דף היצירה. קורא ?event=... כדי למלא מראש את סוג האירוע — כך דפי הנחיתה
// (/countdown/...) שולחים לכאן עם "בר מצווה", "יום הולדת" וכו' כבר מוזן.
export default async function CreatePage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const { event } = await searchParams;
  const audience = vendorsAudience(await getLiveVendorCount());

  return (
    <>
      <SiteHeader createHref="/create" />
      <CountdownForm
        action={createCountdown}
        heading="יצירת ספירה"
        submitLabel="צרו את הספירה"
        pendingLabel="יוצר..."
        defaultEventType={event}
        showAd
        vendorsAudience={audience}
        notice={<MyCountdownsNotice />}
      />
    </>
  );
}
