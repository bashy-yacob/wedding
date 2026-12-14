import Link from "next/link";
import { ArrowLeft, Briefcase } from "@/components/Ornaments";
import { vendorsLinkLabel } from "@/lib/vendors";
import "./vendors-link.css";

// ============================================================================
// VendorsLink — קישור קטן לדף הספקים (/vendors), בצבעי ה-theme של הדף.
// בדף הספירה, בדף היצירה ובדפי הנחיתה. כשיהיה שדרוג בתשלום ("ללא פרסומות"),
// מסתירים אותו בספירות משודרגות יחד עם שאר הפרסום.
// ============================================================================

export function VendorsLink({ eventType, className = "" }: { eventType?: string; className?: string }) {
  return (
    <Link href="/vendors" className={`vendors-link ${className}`}>
      <span className="vl-icon" aria-hidden="true">
        <Briefcase className="h-6 w-6" />
      </span>
      <span className="vl-text">
        <span className="vl-title">{vendorsLinkLabel(eventType)}</span>
        <span className="vl-sub">צלמים, אולמות, תזמורות ועוד</span>
      </span>
      <ArrowLeft className="vl-arrow h-5 w-5" />
    </Link>
  );
}
