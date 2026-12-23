import { getCountdownState } from "@/lib/time";

/** כמה ימים לפני האירוע השמש של "שקיעה" מתחילה לשקוע */
const SUNSET_DAYS = 120;

/** מספר הימים שנשארו, או null כשהאירוע כבר התחיל. */
export function daysLeft(weddingDate: string, weddingTime?: string | null, now?: number): number | null {
  const s = getCountdownState({ weddingDate, weddingTime, now });
  return s.status === "countdown" && s.remaining ? s.remaining.days : null;
}

/** 0 כשהאירוע רחוק, 1 ביום עצמו. */
export function sunPosition(days: number | null): string {
  return (1 - Math.min(days ?? 0, SUNSET_DAYS) / SUNSET_DAYS).toFixed(3);
}
