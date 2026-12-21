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

/** אחוז לחיצות לכניסות, תמיד בשתי ספרות אחרי הנקודה. */
export const ratePct = (n: number) => `${n.toFixed(2)}%`;

// ----------------------------------------------------------------------------
// תקופות לפי חודש קלנדרי (לפרסומות: התשלום הוא על החודש הקודם, בכל 1 לחודש)
// ----------------------------------------------------------------------------

const MONTH_NAMES = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר",
];

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

function ymOf(day: string): string {
  return day.slice(0, 7);
}

/** החודש שלפני ym ("2026-01" → "2025-12"). */
export function prevMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

/** ימי החודש (מהחדש לישן), רק עד היום כולל. */
export function monthDays(ym: string, today: string, maxDays = 31): string[] {
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out: string[] = [];
  for (let d = Math.min(last, maxDays); d >= 1; d--) {
    const day = `${ym}-${String(d).padStart(2, "0")}`;
    if (day <= today) out.push(day);
  }
  return out;
}

/** n החודשים האחרונים, מהחודש הנוכחי אחורה. */
export function recentMonths(n: number, today: string): string[] {
  const out: string[] = [];
  let ym = ymOf(today);
  for (let i = 0; i < n; i++) {
    out.push(ym);
    ym = prevMonth(ym);
  }
  return out;
}

export type Period = {
  /** ימי התקופה, מהחדש לישן */
  days: string[];
  /** ימי התקופה להשוואה, מהחדש לישן */
  prev: string[];
  /** כמה ימים אחורה מהיום צריך לשלוף כדי לכסות את שתיהן */
  fetchDays: number;
  /** ym כשזו תקופה לפי חודש */
  month?: string;
  /** תווית קצרה: "30 ימים", "דצמבר 2026 (1-7)" */
  label: string;
  /** תווית ההשוואה: "התקופה הקודמת", "1-7 בנובמבר" */
  prevLabel: string;
};

export const MONTHS_BACK = 10;

/**
 * תקופה מתוך הכתובת: month=this | prev | YYYY-MM (עד 10 חודשים אחורה),
 * אחרת days=1/7/30/90. חודש מושווה לאותם ימים בחודש שלפניו.
 */
export function parsePeriod(
  sp: { days?: string | string[]; month?: string | string[] },
  now = new Date(),
): Period {
  const today = todayInIsrael(now);
  const raw = Array.isArray(sp.month) ? sp.month[0] : sp.month;
  const allowed = recentMonths(MONTHS_BACK, today);
  const ym =
    raw === "this" ? allowed[0] : raw === "prev" ? allowed[1] : raw && allowed.includes(raw) ? raw : undefined;

  if (ym) {
    const days = monthDays(ym, today);
    const pm = prevMonth(ym);
    const full = days.length === monthDays(ym, "9999-12-31").length;
    // להשוואה: חודש מלא מול כל החודש הקודם; חודש בתהליך מול אותם ימים
    // מתחילת החודש הקודם (1-7 מול 1-7).
    const prevAll = monthDays(pm, today); // מהחדש לישן
    const prev = full ? prevAll : prevAll.slice(Math.max(0, prevAll.length - days.length));
    const oldest = prev[prev.length - 1] ?? days[days.length - 1];
    return {
      days,
      prev,
      fetchDays: Math.min(daysBetween(oldest, today) + 1, 366),
      month: ym,
      label: full ? monthLabel(ym) : `${monthLabel(ym)} (1-${days.length})`,
      prevLabel: full ? monthLabel(pm) : `1-${days.length} ב${monthLabel(pm)}`,
    };
  }

  const n = parseDays(sp.days);
  return {
    days: lastDays(n, 0, now),
    prev: lastDays(n, n, now),
    fetchDays: Math.min(n * 2, 366),
    label: n === 1 ? "היום" : `${n} ימים`,
    prevLabel: "התקופה הקודמת",
  };
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}
