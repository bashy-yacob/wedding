import { NextResponse } from "next/server";
import { runPurge } from "@/lib/purge";

// ============================================================================
// /api/cron/purge — מחיקה יומית של ספירות שהסתיימו (לפי /policy).
// Vercel Cron קורא לכתובת הזו פעם ביום (vercel.json) עם
// Authorization: Bearer <CRON_SECRET>.
// הניקוי עצמו ב-src/lib/purge.ts (משותף לכפתור בלשונית "מערכת" באדמין),
// וכל ריצה נרשמת ביומן purge_runs.
// ============================================================================

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const r = await runPurge("auto");
  return NextResponse.json(
    {
      deleted: r.deleted,
      queued: r.queued,
      removedImages: r.removedImages,
      rolledUpClicks: r.rolledUpClicks,
      ...(r.error ? { error: r.error } : {}),
    },
    { status: r.ok ? 200 : 500 },
  );
}
