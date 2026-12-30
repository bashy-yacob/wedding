"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";

// פעולות של יוצר הספירה על ברכות ממתינות. ההרשאה היא מפתח העריכה, וה-DB הוא
// שבודק אותו (migration 0030): כל פונקציה נוגעת רק בספירה של אותו מפתח.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validToken = (t: unknown): t is string => typeof t === "string" && t.length > 0 && t.length <= 128;

async function call(fn: string, args: Record<string, unknown>): Promise<unknown> {
  try {
    const { data, error } = await createServerClient().rpc(fn, args);
    if (error) {
      console.error(fn, error.code, error.message);
      return null;
    }
    return data;
  } catch (e) {
    console.error(fn, e instanceof Error ? e.message : e);
    return null;
  }
}

export async function setBlessingApproval(token: string, enabled: boolean): Promise<{ ok: boolean }> {
  if (!validToken(token) || typeof enabled !== "boolean") return { ok: false };
  return { ok: (await call("set_blessing_approval", { p_token: token, p_enabled: enabled })) === true };
}

export async function approveBlessings(slug: string, token: string, ids: string[]): Promise<{ ok: boolean }> {
  if (!validToken(token) || !Array.isArray(ids)) return { ok: false };
  const clean = ids.filter((id) => typeof id === "string" && UUID_RE.test(id)).slice(0, 300);
  if (!clean.length) return { ok: false };
  const n = await call("approve_blessings", { p_token: token, p_ids: clean });
  if (n === null) return { ok: false };
  revalidatePath(`/c/${slug}`);
  return { ok: true };
}

export async function rejectBlessing(token: string, id: string): Promise<{ ok: boolean }> {
  if (!validToken(token) || typeof id !== "string" || !UUID_RE.test(id)) return { ok: false };
  return { ok: (await call("reject_blessing", { p_token: token, p_id: id })) !== null };
}

export async function countPendingBlessings(token: string): Promise<number> {
  if (!validToken(token)) return 0;
  return Number((await call("count_pending_blessings", { p_token: token })) ?? 0);
}
