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

export type SiteStats = { pageViews: number; visits: number; weddingCountdowns: number; blessings: number };

/** נתוני האתר ב-30 הימים האחרונים (get_site_stats_30d, 0022/0023). מטמון של שעה. */
export const getSiteStats = unstable_cache(
  async (): Promise<SiteStats | null> => {
    try {
      const { data, error } = await createServerClient().rpc("get_site_stats_30d");
      const row = Array.isArray(data) ? data[0] : data;
      if (error || !row) return null;
      return {
        pageViews: Number(row.page_views ?? 0),
        visits: Number(row.visits ?? 0),
        weddingCountdowns: Number(row.wedding_countdowns ?? 0),
        blessings: Number(row.blessings ?? 0),
      };
    } catch {
      return null;
    }
  },
  ["site-stats-30d"],
  { revalidate: 3600 },
);
