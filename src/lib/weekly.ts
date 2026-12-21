import { estimateRevenue } from "./ad-slots";
import { lastDays, sumByDays } from "./admin-range";
import type { PageGroup } from "./traffic-groups";

// ============================================================================
// weekly.ts — שבוע מול שבוע ואחוז לחיצות לכניסות בדף הניהול (טהור, לבדיקות).
// שבוע = שבעה ימים מלאים. היום הנוכחי לא נכלל, כדי לא להשוות יום חלקי ליום מלא.
// ============================================================================

type ViewRow = { day: string; page: string; views: number };
type ActivityRow = { day: string; new_countdowns: number; new_blessings: number };
type ClickRow = { day: string; slot: string; clicks: number };

/** באיזו קבוצת דפים מוצג כל מיקום. מיקום שלא כאן יוצג בלי אחוז. */
export const SLOT_PAGE: Record<string, PageGroup> = {
  header: "countdown",
  "magnet-wall": "countdown",
  "magnet-sky": "countdown",
  sidebar: "create",
  "wallpaper-side": "wallpaper",
};

/** אחוז בשתי ספרות אחרי הנקודה; null כשאין כניסות. */
export function clickRate(clicks: number, views: number): number | null {
  if (views <= 0) return null;
  return Math.round((clicks / views) * 10_000) / 100;
}

function firstDay(rows: { day: string }[]): string | null {
  return rows.reduce<string | null>((min, r) => (min === null || r.day < min ? r.day : min), null);
}

export type Week = {
  from: string;
  to: string;
  /** null = אין נתוני כניסות לכל שבעת הימים */
  views: number | null;
  countdowns: number;
  blessings: number;
  /** null = השבוע התחיל לפני שהתחילה ספירת הלחיצות */
  clicks: number | null;
  revenue: number | null;
  rate: number | null;
};

/** n שבועות מלאים, מהחדש לישן. */
export function buildWeeks(
  data: { views: ViewRow[]; activity: ActivityRow[]; ads: ClickRow[] },
  n: number,
  now = new Date(),
): Week[] {
  const viewDays = new Set(data.views.map((r) => r.day));
  // הכניסות נמשכות פעם ביום. עד שאתמול נמשך, השבוע נגמר יום אחד קודם.
  const [yesterday, dayBefore] = lastDays(2, 1, now);
  const offset = !viewDays.has(yesterday) && viewDays.has(dayBefore) ? 2 : 1;
  const adsFrom = firstDay(data.ads);

  return Array.from({ length: n }, (_, i) => {
    const days = lastDays(7, offset + i * 7, now);
    const set = new Set(days);
    const from = days[6];
    const views = days.every((d) => viewDays.has(d)) ? sumByDays(data.views, days, (r) => r.views) : null;
    const measured = adsFrom !== null && adsFrom <= from;
    const clicks = measured ? sumByDays(data.ads, days, (r) => r.clicks) : null;
    return {
      from,
      to: days[0],
      views,
      countdowns: sumByDays(data.activity, days, (r) => r.new_countdowns),
      blessings: sumByDays(data.activity, days, (r) => r.new_blessings),
      clicks,
      revenue: measured ? estimateRevenue(data.ads.filter((r) => set.has(r.day))) : null,
      rate: clicks === null || views === null ? null : clickRate(clicks, views),
    };
  });
}

/**
 * אחוז הלחיצות של מיקום אחד, מתוך הכניסות לדף שבו הוא מוצג. סופרים רק ימים
 * שיש להם נתוני כניסות, ורק מהלחיצה הראשונה במיקום (כדי שמיקום חדש לא יימדד
 * על ימים שבהם עוד לא היה באתר).
 */
export function slotRate(slot: string, ads: ClickRow[], views: ViewRow[], days: string[]): number | null {
  const page = SLOT_PAGE[slot];
  if (!page) return null;
  const mine = ads.filter((r) => r.slot === slot);
  const since = firstDay(mine);
  if (since === null) return null;
  const pageViews = views.filter((r) => r.page === page);
  const covered = new Set(pageViews.map((r) => r.day));
  const counted = days.filter((d) => d >= since && covered.has(d));
  return clickRate(
    sumByDays(mine, counted, (r) => r.clicks),
    sumByDays(pageViews, counted, (r) => r.views),
  );
}
