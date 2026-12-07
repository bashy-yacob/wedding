import { createServerClient } from "@/lib/supabase/server";
import { getAdminPassword } from "@/lib/admin-auth";

// ============================================================================
// admin-data.ts — קריאות הנתונים של דף הניהול. כל פונקציה ב-DB מאמתת את
// סיסמת האדמין בעצמה; הקוד כאן רק מעביר אותה מהשרת. שגיאה חוזרת כ-{ error }
// כדי שתקלה באזור אחד לא תפיל את כל הדף.
// ============================================================================

export type AdminError = { error: string };

export function isAdminError(x: unknown): x is AdminError {
  return !!x && typeof x === "object" && "error" in x;
}

function rpcError(error: { code?: string; message: string; hint?: string }): AdminError {
  return { error: [error.code, error.message, error.hint].filter(Boolean).join(" · ") };
}

function caught(e: unknown): AdminError {
  return { error: e instanceof Error ? e.message : String(e) };
}

export type PurgeStatus = {
  due_countdowns: number;
  queued_images: number;
  last_auto_run_at: string | null;
  last_auto_run_ok: boolean | null;
  last_run_at: string | null;
};

export async function getPurgeStatus(): Promise<PurgeStatus | AdminError> {
  try {
    const { data, error } = await createServerClient().rpc("get_purge_status", {
      p_password: getAdminPassword(),
    });
    if (error) return rpcError(error);
    const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
    if (!row) return { error: "no data" };
    return {
      due_countdowns: Number(row.due_countdowns ?? 0),
      queued_images: Number(row.queued_images ?? 0),
      last_auto_run_at: (row.last_auto_run_at as string | null) ?? null,
      last_auto_run_ok: (row.last_auto_run_ok as boolean | null) ?? null,
      last_run_at: (row.last_run_at as string | null) ?? null,
    };
  } catch (e) {
    return caught(e);
  }
}

export type PurgeRun = {
  ran_at: string;
  source: "auto" | "manual";
  ok: boolean;
  deleted_countdowns: number | null;
  queued_images: number | null;
  removed_images: number | null;
  rolled_up_clicks: number | null;
  error: string | null;
};

export async function getPurgeRuns(limit = 30): Promise<PurgeRun[] | AdminError> {
  try {
    const { data, error } = await createServerClient().rpc("get_purge_runs", {
      p_password: getAdminPassword(),
      p_limit: limit,
    });
    if (error) return rpcError(error);
    return (data as PurgeRun[]) ?? [];
  } catch (e) {
    return caught(e);
  }
}
