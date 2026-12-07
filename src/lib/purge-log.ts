// ============================================================================
// purge-log.ts — חישובים טהורים על יומן הניקוי (בלי Supabase), לבדיקות.
// ה-Cron מוגדר ב-vercel.json ל-"0 2 * * *" — כל יום ב-02:00 UTC
// (04:00 או 05:00 בשעון ישראל).
// ============================================================================

export const CRON_HOUR_UTC = 2;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** ריצה אוטומטית ישנה מ-26 שעות = לפחות לילה אחד שבו ה-Cron לא רץ. */
export const STALE_AFTER_MS = 26 * HOUR;

export type RunLike = { ran_at: string; source: "auto" | "manual" | string };

export function isAutoRunStale(lastAutoRunAt: string | null, now: Date): boolean {
  if (!lastAutoRunAt) return false; // עוד אין יומן (לפני הריצה הראשונה) — לא מתריעים
  return now.getTime() - new Date(lastAutoRunAt).getTime() > STALE_AFTER_MS;
}

/**
 * הלילות שבהם ה-Cron היה אמור לרוץ ולא נרשמה ריצה אוטומטית.
 * בודקים רק את `days` הימים האחרונים, ורק מהריצה הראשונה שביומן והלאה
 * (כדי לא לסמן ימים מלפני שהיומן קיים). ריצה נחשבת לאותו לילה אם הייתה
 * בין שעה לפני המועד ל-23 שעות אחריו. מחזיר את המועדים, מהחדש לישן.
 */
export function missingAutoNights(runs: RunLike[], now: Date, days = 7): Date[] {
  if (runs.length === 0) return [];
  const autoTimes = runs
    .filter((r) => r.source === "auto")
    .map((r) => new Date(r.ran_at).getTime());
  const firstEver = Math.min(...runs.map((r) => new Date(r.ran_at).getTime()));

  const todaySlot = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    CRON_HOUR_UTC,
  );

  const missing: Date[] = [];
  for (let i = 0; i < days; i++) {
    const slot = todaySlot - i * DAY;
    if (slot + HOUR > now.getTime()) continue; // עוד לא הגיע הזמן (כולל שעת חסד)
    if (slot + 23 * HOUR < firstEver) continue; // לפני שהיומן התחיל
    const ran = autoTimes.some((t) => t >= slot - HOUR && t < slot + 23 * HOUR);
    if (!ran) missing.push(new Date(slot));
  }
  return missing;
}

// PostgREST מחזיר setof text כמערך מחרוזות; מגינים גם מצורה של אובייקטים.
export function toPaths(queue: unknown): string[] {
  return ((queue as unknown[] | null) ?? [])
    .map((q) =>
      typeof q === "string"
        ? q
        : q && typeof q === "object"
          ? String(Object.values(q as Record<string, unknown>)[0] ?? "")
          : "",
    )
    .filter(Boolean);
}
