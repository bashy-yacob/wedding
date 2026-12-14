// ============================================================================
// traffic-groups.ts — מיפוי נתיבים באתר לקבוצות דפים בדף הניהול (טהור, לבדיקות).
// ============================================================================

export const PAGE_GROUPS = [
  { key: "countdown", label: "דפי ספירה" },
  { key: "home", label: "דף הבית" },
  { key: "landing", label: "דפי נחיתה לפי אירוע" },
  { key: "create", label: "דף היצירה" },
  { key: "wallpaper", label: "מדריך הרקע" },
  { key: "other", label: "מדיניות ושאר הדפים" },
] as const;

export type PageGroup = (typeof PAGE_GROUPS)[number]["key"];

/** route של Next (למשל /c/[slug]) או נתיב מלא — לקבוצת דף. */
export function pageGroup(route: string | null | undefined): PageGroup | null {
  if (!route) return "other";
  const path = route.split("?")[0].replace(/\/+$/, "") || "/";
  if (path.startsWith("/admin") || path.startsWith("/api")) return null; // לא סופרים
  if (path === "/") return "home";
  if (path === "/create") return "create";
  if (path === "/wallpaper") return "wallpaper";
  if (path.startsWith("/countdown/")) return "landing";
  if (path.startsWith("/c/")) {
    // /c/[slug], /c/[slug]/wallpaper — דף הספירה ותתי-הדפים שלו. עריכה = יצירה.
    return path.endsWith("/edit") ? "create" : "countdown";
  }
  return "other";
}

export function pageGroupLabel(key: string): string {
  return PAGE_GROUPS.find((g) => g.key === key)?.label ?? key;
}

/** סכימה של שורות Vercel (route + pageviews) לקבוצות, ליום אחד. */
export function groupRows(
  rows: { route?: string | null; requestPath?: string | null; pageviews?: number; visitors?: number }[],
): Map<PageGroup, { views: number; visitors: number }> {
  const out = new Map<PageGroup, { views: number; visitors: number }>();
  for (const r of rows) {
    const g = pageGroup(r.route ?? r.requestPath);
    if (!g) continue;
    const cur = out.get(g) ?? { views: 0, visitors: 0 };
    cur.views += Number(r.pageviews ?? 0);
    cur.visitors += Number(r.visitors ?? 0); // סכום מבקרים לפי דף — אומדן עליון
    out.set(g, cur);
  }
  return out;
}

/** ימים לפי UTC, מאתמול אחורה (היום עוד לא הסתיים). */
export function lastUtcDays(n: number, now = new Date()): string[] {
  const base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: n }, (_, i) =>
    new Date(base - (i + 1) * 86_400_000).toISOString().slice(0, 10),
  );
}

/**
 * טווח של יום UTC שלם לשאילתת Vercel. תאריך בלי שעה ב-until מתפרש כחצות,
 * ואז השאילתה מחזירה רק את השעה הראשונה של היום (00:00–01:00 UTC).
 */
export function utcDayRange(day: string): { since: string; until: string } {
  return { since: `${day}T00:00:00.000Z`, until: `${day}T23:59:59.999Z` };
}
