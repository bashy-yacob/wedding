import { isAdmin } from "@/lib/admin-auth";
import { getAdStats, isAdminError } from "@/lib/admin-data";
import { lastDays, parsePeriod } from "@/lib/admin-range";
import { NETWORKS, estimateRevenue, priceFor, slotLabel, slotNetwork } from "@/lib/ad-slots";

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
  const period = parsePeriod({
    days: url.searchParams.get("days") ?? undefined,
    month: url.searchParams.get("month") ?? undefined,
  });
  const slot = url.searchParams.get("slot");

  const stats = await getAdStats(period.fetchDays);
  if (isAdminError(stats)) return new Response(stats.error, { status: 500 });

  const inRange = new Set(period.days);
  const rows = stats
    .filter((r) => inRange.has(r.day) && (!slot || r.slot === slot))
    .sort((a, b) => b.day.localeCompare(a.day) || b.clicks - a.clicks);

  const lines = [
    ["יום", "רשת", "מיקום", "קמפיין", "לחיצות", "הכנסה משוערת (ש״ח)"],
    ...rows.map((r) => [
      r.day,
      NETWORKS[slotNetwork(r.slot)].label,
      slotLabel(r.slot),
      r.campaign_id,
      r.clicks,
      (r.clicks * priceFor(r.slot)).toFixed(2),
    ]),
    [
      `סה"כ ${period.label}`,
      "",
      "",
      "",
      rows.reduce((s, r) => s + r.clicks, 0),
      estimateRevenue(rows).toFixed(2),
    ],
  ].map((l) => l.map(csvCell).join(","));

  // BOM כדי שאקסל יפתח עברית נכון
  const body = "﻿" + lines.join("\r\n");
  const name = period.month
    ? `ad-clicks-${period.month}.csv`
    : `ad-clicks-${lastDays(1)[0]}-${period.days.length}d.csv`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
