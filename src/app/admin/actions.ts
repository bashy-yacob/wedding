"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { drainImageQueue, runPurge } from "@/lib/purge";
import { syncTraffic } from "@/lib/traffic";
import { createServerClient } from "@/lib/supabase/server";
import {
  ADMIN_COOKIE,
  ADMIN_COOKIE_MAX_AGE,
  checkPassword,
  getAdminPassword,
  isAdmin,
  newSessionValue,
} from "@/lib/admin-auth";
import { REF_RE, upayEmail, type UpayForm } from "@/lib/upay";
import { openOrder } from "@/lib/upgrade-orders";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!getAdminPassword()) {
    return { error: "דף האדמין עוד לא הוגדר (חסר ADMIN_PASSWORD)." };
  }

  const password = String(formData.get("password") ?? "");
  // השהיה קצרה מקשה על ניחוש סיסמאות בכמויות
  await new Promise((r) => setTimeout(r, 600));
  if (!checkPassword(password)) {
    return { error: "סיסמה שגויה" };
  }

  (await cookies()).set(ADMIN_COOKIE, newSessionValue()!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
  redirect("/admin");
}

// ----------------------------------------------------------------------------
// לשונית "מערכת": הרצת הניקוי ידנית (אותו ניקוי שה-Cron מריץ כל לילה).
// ----------------------------------------------------------------------------
export type RunPurgeState = {
  done?: boolean;
  ok?: boolean;
  deleted?: number | null;
  removedImages?: number | null;
  error?: string;
};

export async function runPurgeNow(_prev: RunPurgeState): Promise<RunPurgeState> {
  if (!(await isAdmin())) return { error: "צריך להיכנס מחדש." };
  const r = await runPurge("manual");
  revalidatePath("/admin", "layout");
  return { done: true, ok: r.ok, deleted: r.deleted, removedImages: r.removedImages, error: r.error };
}

// ----------------------------------------------------------------------------
// לשונית "ספירות וברכות": מחיקה ידנית.
// ----------------------------------------------------------------------------
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type DeleteResult = { ok: boolean; deleted?: number; error?: string };

export async function deleteCountdowns(ids: string[]): Promise<DeleteResult> {
  if (!(await isAdmin())) return { ok: false, error: "צריך להיכנס מחדש." };
  const clean = [...new Set(ids)].filter((id) => UUID_RE.test(id)).slice(0, 200);
  if (!clean.length) return { ok: false, error: "לא נבחרו ספירות." };

  const { data, error } = await createServerClient().rpc("admin_delete_countdowns", {
    p_password: getAdminPassword(),
    p_ids: clean,
  });
  if (error) return { ok: false, error: error.message };

  // תמונות ההזמנה של הספירות שנמחקו נכנסו לתור — מוחקים אותן מיד.
  await drainImageQueue();
  revalidatePath("/admin", "layout");
  return { ok: true, deleted: Number(data ?? 0) };
}

export async function deleteBlessing(id: string): Promise<DeleteResult> {
  if (!(await isAdmin())) return { ok: false, error: "צריך להיכנס מחדש." };
  if (!UUID_RE.test(id)) return { ok: false, error: "מזהה לא תקין." };

  const { data, error } = await createServerClient().rpc("admin_delete_blessing", {
    p_password: getAdminPassword(),
    p_id: id,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin", "layout");
  return { ok: true, deleted: data ? 1 : 0 };
}

// ----------------------------------------------------------------------------
// לשונית "מערכת": משיכת כניסות מ-Vercel Web Analytics.
// ----------------------------------------------------------------------------
export type SyncTrafficState = { done?: boolean; ok?: boolean; days?: number; error?: string };

export async function syncTrafficNow(_prev: SyncTrafficState): Promise<SyncTrafficState> {
  if (!(await isAdmin())) return { done: true, ok: false, error: "צריך להיכנס מחדש." };
  const r = await syncTraffic(30);
  revalidatePath("/admin", "layout");
  return { done: true, ok: r.ok, days: r.days, error: r.error };
}

// ----------------------------------------------------------------------------
// לשונית "שדרוג": עסקת ניסיון ואישור תשלום ידני.
// ----------------------------------------------------------------------------
export async function startTestPayment(): Promise<{ ok: true; form: UpayForm } | { ok: false; error: string }> {
  if (!(await isAdmin())) return { ok: false, error: "צריך להיכנס מחדש." };
  const email = upayEmail();
  if (!email) return { ok: false, error: "חסר UPAY_EMAIL בהגדרות של Vercel." };
  const r = await openOrder({ token: null, amount: 1, name: "עסקת ניסיון", email, test: true });
  return r.ok ? r : { ok: false, error: "לא הצלחנו לפתוח עסקה. ודאי שמיגרציה 0026 רצה." };
}

export async function approveUpgradeOrder(ref: string): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdmin())) return { ok: false, error: "צריך להיכנס מחדש." };
  if (typeof ref !== "string" || !REF_RE.test(ref)) return { ok: false, error: "מספר הזמנה לא תקין." };
  const { data, error } = await createServerClient().rpc("approve_upgrade_order", {
    p_password: getAdminPassword(),
    p_ref: ref,
  });
  if (error?.code === "23505") return { ok: false, error: "מספר העסקה הזה כבר פתח שדרוג אחר." };
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/upgrade");
  return data ? { ok: true } : { ok: false, error: "ההזמנה כבר אושרה." };
}

export async function cancelUpgradeOrder(ref: string): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdmin())) return { ok: false, error: "צריך להיכנס מחדש." };
  if (typeof ref !== "string" || !REF_RE.test(ref)) return { ok: false, error: "מספר הזמנה לא תקין." };
  const { data, error } = await createServerClient().rpc("cancel_upgrade_order", {
    p_password: getAdminPassword(),
    p_ref: ref,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/upgrade");
  return data ? { ok: true } : { ok: false, error: "אין מה לבטל בהזמנה הזו." };
}
