"use server";

import { createServerClient } from "@/lib/supabase/server";
import { UPGRADE_PRICE, isValidPayerName, isValidUpgradeEmail, type UpgradePlacement } from "@/lib/upgrade";
import { openOrder, type StartResult } from "@/lib/upgrade-orders";
import { paymentsOpen } from "@/lib/upay";

// רישום התעניינות בשדרוג (לחיצה או מייל). מורשה רק למי שמחזיק את מפתח
// העריכה — הספירה מזוהה לפי הטוקן ב-DB (log_upgrade_interest, migration 0020).
// אין כאן שום תשלום.
export async function logUpgradeInterest(
  token: string,
  kind: "click" | "email",
  placement: UpgradePlacement,
  email?: string,
): Promise<{ ok: boolean }> {
  if (!token || typeof token !== "string" || token.length > 128) return { ok: false };
  if (kind !== "click" && kind !== "email") return { ok: false };
  const where: UpgradePlacement = placement === "page" ? "page" : "edit";
  if (kind === "email" && (typeof email !== "string" || !isValidUpgradeEmail(email))) {
    return { ok: false };
  }
  try {
    const { data, error } = await createServerClient().rpc("log_upgrade_interest", {
      p_token: token,
      p_kind: kind,
      p_placement: where,
      p_email: kind === "email" ? email!.trim() : null,
    });
    if (error) return { ok: false };
    return { ok: data === true };
  } catch {
    return { ok: false };
  }
}

// פתיחת הזמנה ומעבר לתשלום ב-Upay. המחיר נקבע כאן בשרת, לא בדפדפן.
export async function startUpgradePayment(token: string, name: string, email: string): Promise<StartResult> {
  if (!paymentsOpen()) return { ok: false, reason: "closed" };
  if (typeof token !== "string" || !token || token.length > 128) return { ok: false, reason: "not_found" };
  if (typeof name !== "string" || !isValidPayerName(name)) return { ok: false, reason: "error" };
  if (typeof email !== "string" || !isValidUpgradeEmail(email)) return { ok: false, reason: "error" };
  return openOrder({ token, amount: UPGRADE_PRICE, name: name.trim(), email: email.trim(), test: false });
}
