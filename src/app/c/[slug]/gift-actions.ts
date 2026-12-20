"use server";

import { createServerClient } from "@/lib/supabase/server";
import { isValidUpgradeEmail } from "@/lib/upgrade";

// רישום התעניינות של אורח בשדרוג כמתנה (לחיצה או מייל). אורח לא מחזיק מפתח
// עריכה, ולכן הספירה מזוהה לפי ה-slug, עם הגבלות נגד הצפה ב-DB
// (log_gift_interest, migration 0025). אין כאן שום תשלום.
export async function logGiftInterest(
  slug: string,
  kind: "click" | "email",
  email?: string,
): Promise<{ ok: boolean }> {
  if (!slug || typeof slug !== "string" || slug.length > 64) return { ok: false };
  if (kind !== "click" && kind !== "email") return { ok: false };
  if (kind === "email" && (typeof email !== "string" || !isValidUpgradeEmail(email))) {
    return { ok: false };
  }
  try {
    const { data, error } = await createServerClient().rpc("log_gift_interest", {
      p_slug: slug,
      p_kind: kind,
      p_email: kind === "email" ? email!.trim() : null,
    });
    if (error) return { ok: false };
    return { ok: data === true };
  } catch {
    return { ok: false };
  }
}
