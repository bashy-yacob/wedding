import { NextResponse } from "next/server";
import { runPurge } from "@/lib/purge";
import { syncTraffic, trafficConfigured } from "@/lib/traffic";

// ============================================================================
// /api/cron/purge — מחיקה יומית של ספירות שהסתיימו (לפי /policy).
// Vercel Cron קורא לכתובת הזו פעם ביום (vercel.json) עם
// Authorization: Bearer <CRON_SECRET>.
// הניקוי עצמו ב-src/lib/purge.ts (משותף לכפתור בלשונית "מערכת" באדמין),
// וכל ריצה נרשמת ביומן purge_runs. אחרי הניקוי נמשכות הכניסות מ-Vercel.
// ============================================================================

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const r = await runPurge("auto");

  // כניסות מ-Vercel Web Analytics: 3 הימים האחרונים (משלים ימים שפוספסו).
  // תקלה כאן לא משנה את תוצאת הניקוי.
  const traffic = trafficConfigured() ? await syncTraffic(3) : null;
  return NextResponse.json(
    {
      deleted: r.deleted,
      queued: r.queued,
      removedImages: r.removedImages,
      rolledUpClicks: r.rolledUpClicks,
      traffic,
      ...(r.error ? { error: r.error } : {}),
    },
    { status: r.ok ? 200 : 500 },
  );
}
