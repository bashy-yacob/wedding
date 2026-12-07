import { isAdmin } from "@/lib/admin-auth";
import { getAdStats, isAdminError } from "@/lib/admin-data";
import { lastDays, parseDays } from "@/lib/admin-range";
import { PRICE_PER_CLICK, slotLabel } from "@/lib/ad-slots";

// ============================================================================
// /admin/ads/export — קובץ CSV של הלחיצות (יום × מיקום × קמפיין), להשוואה
// מול הדוח של איזיקליק. עוגיית האדמין מוגדרת על /admin ולכן מגיעה גם לכאן.
// ============================================================================

export const dynamic = "force-dynamic";

function csvCell(v: string | number): string {
  const s = String(v);
  // מונע הזרקת נוסחאות באקסל ומצטט תווים מיוחדים
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("unauthorized", { status: 401 });

  const url = new URL(request.url);
  const days = parseDays(url.searchParams.get("days") ?? undefined);
  const slot = url.searchParams.get("slot");

  const stats = await getAdStats(days);
  if (isAdminError(stats)) return new Response(stats.error, { status: 500 });

  const inRange = new Set(lastDays(days));
  const rows = stats
    .filter((r) => inRange.has(r.day) && (!slot || r.slot === slot))
    .sort((a, b) => b.day.localeCompare(a.day) || b.clicks - a.clicks);

  const lines = [
    ["יום", "מיקום", "קמפיין", "לחיצות", "הכנסה משוערת (ש״ח)"],
    ...rows.map((r) => [r.day, slotLabel(r.slot), r.campaign_id, r.clicks, (r.clicks * PRICE_PER_CLICK).toFixed(2)]),
  ].map((l) => l.map(csvCell).join(","));

  // BOM כדי שאקסל יפתח עברית נכון
  const body = "﻿" + lines.join("\r\n");
  const name = `ad-clicks-${lastDays(1)[0]}-${days}d.csv`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
