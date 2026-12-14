import Link from "next/link";
import { ArrowLeft, Briefcase } from "@/components/Ornaments";
import { LAUNCH_OFFER, vendorsLinkLabel, type VendorsAudience } from "@/lib/vendors";
import "./vendors-link.css";

// ============================================================================
// VendorsLink — קישור קטן לדף הספקים (/vendors), בצבעי ה-theme של הדף.
// כל עוד אין ספקים פעילים הוא פונה לספקים (הכרזת הפתיחה); אחר כך לזוגות.
// כשיהיה שדרוג בתשלום ("ללא פרסומות"), מסתירים אותו בספירות משודרגות.
// ============================================================================

export function VendorsLink({
  eventType,
  audience = "couples",
  className = "",
}: {
  eventType?: string;
  audience?: VendorsAudience;
  className?: string;
}) {
  const forVendors = audience === "vendors";
  return (
    <Link href={forVendors ? "/vendors/join" : "/vendors"} className={`vendors-link ${className}`}>
      <span className="vl-icon" aria-hidden="true">
        <Briefcase className="h-6 w-6" />
      </span>
      <span className="vl-text">
        <span className="vl-title">{forVendors ? "ספקי חתונות? הצטרפו למתחם הספקים" : vendorsLinkLabel(eventType)}</span>
        <span className="vl-sub">{forVendors ? LAUNCH_OFFER : "צלמים, אולמות, תזמורות ועוד"}</span>
      </span>
      <ArrowLeft className="vl-arrow h-5 w-5" />
    </Link>
  );
}
