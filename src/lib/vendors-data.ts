import { unstable_cache } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import type { PublicVendor, PublicVendorDetail } from "@/lib/vendors";

// ============================================================================
// vendors-data.ts — קריאה ציבורית של ספקים פעילים (get_public_vendors /
// get_public_vendor ב-0021). תקלה או מיגרציה שלא רצה = רשימה ריקה, לא קריסה.
// ============================================================================

export async function getPublicVendors(): Promise<PublicVendor[]> {
  try {
    const { data, error } = await createServerClient().rpc("get_public_vendors");
    if (error || !Array.isArray(data)) return [];
    return data as PublicVendor[];
  } catch {
    return [];
  }
}

export async function getPublicVendor(slug: string): Promise<PublicVendorDetail | null> {
  if (!/^[a-z0-9]{6,24}$/.test(slug)) return null;
  try {
    const { data, error } = await createServerClient().rpc("get_public_vendor", { p_slug: slug });
    if (error) return null;
    const row = Array.isArray(data) ? data[0] : data;
    return (row as PublicVendorDetail | undefined) ?? null;
  } catch {
    return null;
  }
}

/** כמה ספקים פעילים יש עכשיו. נשמר במטמון 5 דקות, כי נקרא בכל דף ספירה. */
export const getLiveVendorCount = unstable_cache(
  async (): Promise<number> => (await getPublicVendors()).length,
  ["live-vendor-count"],
  { revalidate: 300, tags: ["vendors"] },
);
