import { createServerClient } from "@/lib/supabase/server";
import { getAdminPassword } from "@/lib/admin-auth";
import { toPaths } from "@/lib/purge-log";

// ============================================================================
// purge.ts — הניקוי עצמו, משותף ל-Cron הלילי (/api/cron/purge) ולכפתור
// "הרצת הניקוי עכשיו" בדף האדמין. כך יש רק מסלול מחיקה אחד.
//  1. purge_expired_countdowns — מוחק ספירות שעברו 3 חודשים מהאירוע (וברכותיהן),
//     ומכניס את תמונות ההזמנה שלהן לתור.
//  2. rollup_old_ad_clicks — לחיצות מעל 30 יום עוברות לסיכום יומי.
//  3. מוחק את התמונות שבתור מ-Storage (מותר רק לקבצים שבתור).
//  4. מנקה מהתור את מה שנמחק.
//  5. רושם את הריצה ב-purge_runs (נראה בלשונית "מערכת").
// הכול עם anon key — ה-DB מחליט מה מותר למחוק, לא הקוד.
// ============================================================================

export type PurgeSource = "auto" | "manual";

export type PurgeResult = {
  ok: boolean;
  deleted: number | null;
  queued: number | null;
  removedImages: number | null;
  rolledUpClicks: number | null;
  error?: string;
};

/**
 * מוחק מ-Storage את תמונות ההזמנה שבתור ומנקה מהתור את מה שנמחק.
 * משמש גם את הניקוי וגם את המחיקה הידנית של ספירות בדף הניהול.
 */
export async function drainImageQueue(): Promise<{
  queued: number;
  removed: number;
  error?: string;
}> {
  const supabase = createServerClient();
  const { data: queue, error: queueError } = await supabase.rpc("list_invitation_purge_queue");
  if (queueError) return { queued: 0, removed: 0, error: queueError.message };

  const paths = toPaths(queue);
  if (!paths.length) return { queued: 0, removed: 0 };

  const { data: removed, error: removeError } = await supabase.storage
    .from("invitations")
    .remove(paths);
  if (removeError) return { queued: paths.length, removed: 0, error: removeError.message };

  // מנקים מהתור רק את מה ש-Storage אישר שנמחק. מה שלא נמחק נשאר בתור
  // וינוסה שוב בריצה הבאה.
  const removedNames = (removed ?? []).map((f) => f.name).filter(Boolean);
  if (removedNames.length) {
    await supabase.rpc("clear_invitation_purge_queue", { p_paths: removedNames });
  }
  return { queued: paths.length, removed: removedNames.length };
}

async function purgeOnce(): Promise<PurgeResult> {
  const supabase = createServerClient();
  const result: PurgeResult = {
    ok: false,
    deleted: null,
    queued: null,
    removedImages: null,
    rolledUpClicks: null,
  };

  const { data: deleted, error: purgeError } = await supabase.rpc("purge_expired_countdowns");
  if (purgeError) return { ...result, error: purgeError.message };
  result.deleted = Number(deleted ?? 0);

  // שגיאה בסיכום הלחיצות לא עוצרת את שאר הניקוי.
  const { data: rolledUp } = await supabase.rpc("rollup_old_ad_clicks");
  result.rolledUpClicks = rolledUp == null ? null : Number(rolledUp);

  const drained = await drainImageQueue();
  result.queued = drained.queued;
  result.removedImages = drained.removed;
  if (drained.error) return { ...result, error: drained.error };

  return { ...result, ok: true };
}

async function logRun(source: PurgeSource, r: PurgeResult): Promise<void> {
  const password = getAdminPassword();
  if (!password) return; // בלי ADMIN_PASSWORD אין יומן, אבל הניקוי עצמו רץ
  try {
    await createServerClient().rpc("log_purge_run", {
      p_password: password,
      p_source: source,
      p_ok: r.ok,
      p_deleted_countdowns: r.deleted,
      p_queued_images: r.queued,
      p_removed_images: r.removedImages,
      p_rolled_up_clicks: r.rolledUpClicks,
      p_error: r.error ?? null,
    });
  } catch {
    // רישום שנכשל לא מפיל את הניקוי
  }
}

export async function runPurge(source: PurgeSource): Promise<PurgeResult> {
  let result: PurgeResult;
  try {
    result = await purgeOnce();
  } catch (e) {
    result = {
      ok: false,
      deleted: null,
      queued: null,
      removedImages: null,
      rolledUpClicks: null,
      error: e instanceof Error ? e.message : String(e),
    };
  }
  await logRun(source, result);
  return result;
}
