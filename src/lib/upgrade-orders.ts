import { getAdminPassword } from "@/lib/admin-auth";
import { createServerClient } from "@/lib/supabase/server";
import { KEY_RE, REF_RE, buildUpayForm, newOrderIds, upayEmail, upayLive, type UpayForm } from "@/lib/upay";
import { getBaseUrl } from "@/lib/url";

// ============================================================================
// upgrade-orders.ts — הזמנות השדרוג (migration 0026), צד שרת בלבד.
// ה-DB דורש את סיסמת האדמין בכל קריאה, כך שרק השרת יכול ליצור או לעדכן.
// ============================================================================

export type StartResult =
  | { ok: true; form: UpayForm }
  | { ok: false; reason: "closed" | "not_found" | "already" | "too_many" | "error" };

export async function openOrder(o: {
  token: string | null;
  amount: number;
  name: string;
  email: string;
  test: boolean;
}): Promise<StartResult> {
  const merchantEmail = upayEmail();
  if (!merchantEmail) return { ok: false, reason: "closed" };
  try {
    const { ref, key } = newOrderIds();
    const { data, error } = await createServerClient().rpc("create_upgrade_order", {
      p_password: getAdminPassword(),
      p_token: o.token,
      p_ref: ref,
      p_key: key,
      p_amount: o.amount,
      p_name: o.name,
      p_email: o.email,
      p_test: o.test,
    });
    if (error) {
      console.error("create_upgrade_order", error.code, error.message);
      return { ok: false, reason: "error" };
    }
    if (data === "not_found" || data === "already" || data === "too_many") return { ok: false, reason: data };
    if (data !== "ok") return { ok: false, reason: "error" };
    const baseUrl = await getBaseUrl();
    return { ok: true, form: buildUpayForm({ merchantEmail, live: upayLive(), amount: o.amount, ref, key, baseUrl }) };
  } catch (e) {
    console.error("openOrder", e instanceof Error ? e.message : e);
    return { ok: false, reason: "error" };
  }
}

export type OrderStatus = "pending" | "failed" | "reported" | "mismatch" | "paid" | "cancelled";

export async function getOrder(
  ref: string,
  key: string,
): Promise<{ status: OrderStatus; slug: string | null; is_test: boolean } | null> {
  if (!REF_RE.test(ref) || !KEY_RE.test(key)) return null;
  try {
    const { data, error } = await createServerClient().rpc("get_upgrade_order", {
      p_password: getAdminPassword(),
      p_ref: ref,
      p_key: key,
    });
    if (error) return null;
    return (Array.isArray(data) ? data[0] : data) ?? null;
  } catch {
    return null;
  }
}
