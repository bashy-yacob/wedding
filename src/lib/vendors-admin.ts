import { createServerClient } from "@/lib/supabase/server";
import { getAdminPassword } from "@/lib/admin-auth";
import type { AdminError } from "@/lib/admin-data";

// ============================================================================
// vendors-admin.ts — נתוני לשונית "ספקים" בדף הניהול (0021). כל פונקציה ב-DB
// מאמתת את הסיסמה. שגיאה חוזרת כ-{ error } כדי שהדף לא יקרוס.
// ============================================================================

export type AdminVendor = {
  id: string;
  slug: string;
  name: string;
  category: string;
  region: string | null;
  short_desc: string | null;
  description: string | null;
  phone: string | null;
  website: string | null;
  inquiry_email: string | null;
  logo_path: string | null;
  image_paths: string[];
  kind: "listing" | "featured";
  active: boolean;
  ends_on: string | null;
  sort_order: number;
  created_at: string;
};

export type VendorStats = {
  impressions: number;
  page_views: number;
  phone: number;
  site: number;
  inquiries: number;
};

export type VendorInquiry = {
  id: number;
  vendor_id: string;
  vendor_name: string;
  inquiry_email: string | null;
  created_at: string;
  name: string;
  phone: string;
  event_date: string | null;
  message: string | null;
  handled: boolean;
};

const err = (e: unknown): AdminError => ({
  error:
    e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e),
});

export async function listVendors(): Promise<AdminVendor[] | AdminError> {
  try {
    const { data, error } = await createServerClient().rpc("admin_list_vendors", {
      p_password: getAdminPassword(),
    });
    if (error) return err(error);
    return (data as AdminVendor[]) ?? [];
  } catch (e) {
    return err(e);
  }
}

export async function vendorStats(from: string, to: string): Promise<Map<string, VendorStats> | AdminError> {
  try {
    const { data, error } = await createServerClient().rpc("admin_vendor_stats", {
      p_password: getAdminPassword(),
      p_from: from,
      p_to: to,
    });
    if (error) return err(error);
    const map = new Map<string, VendorStats>();
    for (const r of (data as Record<string, unknown>[]) ?? []) {
      map.set(String(r.vendor_id), {
        impressions: Number(r.impressions ?? 0),
        page_views: Number(r.page_views ?? 0),
        phone: Number(r.phone ?? 0),
        site: Number(r.site ?? 0),
        inquiries: Number(r.inquiries ?? 0),
      });
    }
    return map;
  } catch (e) {
    return err(e);
  }
}

export async function listInquiries(days = 90): Promise<VendorInquiry[] | AdminError> {
  try {
    const { data, error } = await createServerClient().rpc("admin_list_vendor_inquiries", {
      p_password: getAdminPassword(),
      p_days: days,
    });
    if (error) return err(error);
    return ((data as VendorInquiry[]) ?? []).map((r) => ({ ...r, id: Number(r.id) }));
  } catch (e) {
    return err(e);
  }
}

export const EMPTY_STATS: VendorStats = { impressions: 0, page_views: 0, phone: 0, site: 0, inquiries: 0 };

export async function signupClicks(days = 90): Promise<{ placement: string; clicks: number }[] | AdminError> {
  try {
    const { data, error } = await createServerClient().rpc("admin_vendor_signup_clicks", {
      p_password: getAdminPassword(),
      p_days: days,
    });
    if (error) return err(error);
    return ((data as { placement: string; clicks: number }[]) ?? []).map((r) => ({
      placement: r.placement,
      clicks: Number(r.clicks),
    }));
  } catch (e) {
    return err(e);
  }
}
