"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";

// מעבר בין גרסאות העיצוב (1 = המקורי, 2 = החדש). מורשה רק למי שמחזיק את מפתח
// העריכה — האימות נעשה ב-DB (set_design_version, ראו migration 0016).
export async function setDesignVersion(
  token: string,
  version: 1 | 2,
): Promise<{ ok: boolean; slug?: string }> {
  if (!token || typeof token !== "string" || token.length > 128) return { ok: false };
  if (version !== 1 && version !== 2) return { ok: false };
  try {
    const supabase = createServerClient();
    const { data, error } = await supabase.rpc("set_design_version", {
      p_token: token,
      p_version: version,
    });
    if (error || typeof data !== "string" || !data) return { ok: false };
    revalidatePath(`/c/${data}`);
    return { ok: true, slug: data };
  } catch {
    return { ok: false };
  }
}
