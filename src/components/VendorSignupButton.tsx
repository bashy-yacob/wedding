"use client";

import { callRpc } from "@/lib/supabase/rpc";
import { VENDOR_CONTACT_URL } from "@/lib/contact";

// ============================================================================
// כפתור "אני רוצה להצטרף" לספקים. פותח מייל אל בשי (Gmail), ונספר
// (log_vendor_signup_click) כדי לדעת כמה ספקים התעניינו גם אם לא שלחו.
// ============================================================================

export function VendorSignupButton({
  placement,
  className,
  children,
}: {
  placement: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={VENDOR_CONTACT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => void callRpc("log_vendor_signup_click", { p_placement: placement })}
    >
      {children}
    </a>
  );
}
