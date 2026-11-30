import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

// ============================================================================
// /api/cron/purge — מחיקה יומית של ספירות שהסתיימו (לפי /policy).
// Vercel Cron קורא לכתובת הזו פעם ביום (vercel.json) עם
// Authorization: Bearer <CRON_SECRET>.
//  1. purge_expired_countdowns — מוחק ספירות שעברו 3 חודשים מהאירוע (וברכותיהן),
//     ומכניס את תמונות ההזמנה שלהן לתור.
//  2. מוחק את התמונות שבתור מ-Storage (מותר רק לקבצים שבתור).
//  3. מנקה מהתור את מה שנמחק.
//  + rollup_old_ad_clicks — לחיצות מעל 30 יום עוברות לסיכום יומי.
// הכול עם anon key — ה-DB מחליט מה מותר למחוק, לא ה-route.
// ============================================================================

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createServerClient();

  const { data: deleted, error: purgeError } = await supabase.rpc("purge_expired_countdowns");
  if (purgeError) {
    return NextResponse.json({ error: purgeError.message }, { status: 500 });
  }

  // לחיצות על באנרים: מעל 30 יום → סיכום יומי (שומר מקום). שגיאה כאן לא
  // עוצרת את שאר הניקוי.
  const { data: rolledUpClicks } = await supabase.rpc("rollup_old_ad_clicks");

  const { data: queue, error: queueError } = await supabase.rpc("list_invitation_purge_queue");
  if (queueError) {
    return NextResponse.json({ deleted, error: queueError.message }, { status: 500 });
  }

  // PostgREST מחזיר setof text כמערך מחרוזות; מגינים גם מצורה של אובייקטים.
  const paths = ((queue as unknown[] | null) ?? [])
    .map((q) =>
      typeof q === "string"
        ? q
        : q && typeof q === "object"
          ? String(Object.values(q as Record<string, unknown>)[0] ?? "")
          : "",
    )
    .filter(Boolean);

  let removedImages = 0;
  if (paths.length) {
    const { data: removed, error: removeError } = await supabase.storage
      .from("invitations")
      .remove(paths);
    if (removeError) {
      return NextResponse.json(
        { deleted, queued: paths.length, error: removeError.message },
        { status: 500 },
      );
    }
    // מנקים מהתור רק את מה ש-Storage אישר שנמחק. מה שלא נמחק נשאר בתור
    // וינוסה שוב מחר (ו-queued ≠ removedImages בתשובה יראה שיש בעיה).
    const removedNames = (removed ?? []).map((f) => f.name).filter(Boolean);
    removedImages = removedNames.length;
    if (removedNames.length) {
      await supabase.rpc("clear_invitation_purge_queue", { p_paths: removedNames });
    }
  }

  return NextResponse.json({ deleted, queued: paths.length, removedImages, rolledUpClicks });
}
