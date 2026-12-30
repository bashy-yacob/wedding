import { createServerClient } from "@/lib/supabase/server";

export type PendingBlessing = { id: string; author_name: string; message: string };
export type BlessingApproval = { enabled: boolean; pending: PendingBlessing[] };

/** מצב אישור הברכות, לפי מפתח העריכה (migration 0030). null בתקלה. */
export async function getBlessingApproval(token: string): Promise<BlessingApproval | null> {
  try {
    const { data, error } = await createServerClient().rpc("get_blessing_approval", { p_token: token });
    if (error) {
      console.error("get_blessing_approval", error.code, error.message);
      return null;
    }
    const row = (Array.isArray(data) ? data[0] : data) as Partial<BlessingApproval> | null;
    if (!row) return null;
    return { enabled: row.enabled === true, pending: Array.isArray(row.pending) ? row.pending : [] };
  } catch (e) {
    console.error("get_blessing_approval", e instanceof Error ? e.message : e);
    return null;
  }
}
