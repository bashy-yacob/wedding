import { createServerClient } from "@/lib/supabase/server";

/** האם הספירה משודרגת (הזמנה ששולמה, migration 0029). בתקלה: לא משודרגת. */
export async function isUpgraded(slug: string): Promise<boolean> {
  try {
    const { data, error } = await createServerClient().rpc("is_countdown_upgraded", { p_slug: slug });
    if (error) console.error("is_countdown_upgraded", error.code, error.message);
    return data === true;
  } catch (e) {
    console.error("is_countdown_upgraded", e instanceof Error ? e.message : e);
    return false;
  }
}
