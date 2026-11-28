"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  ADMIN_COOKIE_MAX_AGE,
  checkPassword,
  getAdminPassword,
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
