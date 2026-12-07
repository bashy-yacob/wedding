"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { runPurge } from "@/lib/purge";
import {
  ADMIN_COOKIE,
  ADMIN_COOKIE_MAX_AGE,
  checkPassword,
  getAdminPassword,
  isAdmin,
  newSessionValue,
} from "@/lib/admin-auth";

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
