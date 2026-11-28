import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// ============================================================================
// admin-auth.ts — כניסה לדף האדמין (/admin) עם סיסמה אחת.
// הסיסמה יושבת במשתנה הסביבה ADMIN_PASSWORD (Vercel), ואותה סיסמה נשמרת
// כ-hash ב-DB (set_admin_password) — כך שגם הנתונים עצמם מוגנים בסיסמה.
// העוגייה מכילה HMAC של הסיסמה ולא את הסיסמה עצמה; החלפת סיסמה מנתקת הכול.
// ============================================================================

export const ADMIN_COOKIE = "admin_session";
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 יום

export function getAdminPassword(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  return pw && pw.length >= 8 ? pw : null;
}

function sessionToken(password: string): string {
  return createHmac("sha256", password).update("ad-admin-session-v1").digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkPassword(input: string): boolean {
  const pw = getAdminPassword();
  return !!pw && safeEqual(input, pw);
}

export function newSessionValue(): string | null {
  const pw = getAdminPassword();
  return pw ? sessionToken(pw) : null;
}

export async function isAdmin(): Promise<boolean> {
  const pw = getAdminPassword();
  if (!pw) return false;
  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  return !!value && safeEqual(value, sessionToken(pw));
}
