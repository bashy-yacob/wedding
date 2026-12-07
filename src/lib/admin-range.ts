// ============================================================================
// admin-range.ts — טווחי זמן וחישובים קטנים של דף הניהול (טהור, לבדיקות).
// ============================================================================

export const ADMIN_RANGES = [
  { days: 1, label: "היום" },
  { days: 7, label: "7 ימים" },
  { days: 30, label: "30 ימים" },
  { days: 90, label: "90 ימים" },
] as const;

export const DEFAULT_DAYS = 30;

export function parseDays(param: string | string[] | undefined): number {
  const v = Array.isArray(param) ? param[0] : param;
  return ADMIN_RANGES.find((r) => String(r.days) === v)?.days ?? DEFAULT_DAYS;
}

export function todayInIsrael(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(now);
}

/** n ימים לפי שעון ישראל, מהיום אחורה (מהחדש לישן). offset = כמה ימים לדלג. */
export function lastDays(n: number, offset = 0, now = new Date()): string[] {
  const [y, m, d] = todayInIsrael(now).split("-").map(Number);
  const base = Date.UTC(y, m - 1, d);
  return Array.from({ length: n }, (_, i) =>
    new Date(base - (i + offset) * 86_400_000).toISOString().slice(0, 10),
  );
}

/** שינוי באחוזים מהתקופה הקודמת; null כשאין בסיס להשוואה. */
export function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** סכום ערך על פני קבוצת ימים. */
export function sumByDays<T extends { day: string }>(
  rows: T[],
  days: Iterable<string>,
  value: (r: T) => number,
): number {
  const set = new Set(days);
  return rows.reduce((s, r) => (set.has(r.day) ? s + value(r) : s), 0);
}

export function formatShortDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("he-IL", {
    weekday: "short",
    day: "numeric",
    month: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatDayMonth(day: string): string {
  const [, m, d] = day.split("-").map(Number);
  return `${d}.${m}`;
}

export const shekel = (n: number) =>
  new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS" }).format(n);

export const num = (n: number) => new Intl.NumberFormat("he-IL").format(n);
