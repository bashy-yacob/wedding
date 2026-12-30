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

// ----------------------------------------------------------------------------
// עזר: קריאה ל-RPC עם הסיסמה, והחזרת שורות או { error }
// ----------------------------------------------------------------------------
async function rpcRows<T>(fn: string, args: Record<string, unknown> = {}): Promise<T[] | AdminError> {
  try {
    const { data, error } = await createServerClient().rpc(fn, {
      p_password: getAdminPassword(),
      ...args,
    });
    if (error) return rpcError(error);
    return ((Array.isArray(data) ? data : data == null ? [] : [data]) as T[]) ?? [];
  } catch (e) {
    return caught(e);
  }
}

// ----------------------------------------------------------------------------
// סקירה
// ----------------------------------------------------------------------------
export type SiteStats = {
  total_countdowns: number;
  upcoming_countdowns: number;
  ended_countdowns: number;
  due_for_deletion: number;
  created_last_7_days: number;
  created_last_30_days: number;
  total_blessings: number;
};

export async function getSiteStats(): Promise<SiteStats | AdminError> {
  const rows = await rpcRows<Record<string, unknown>>("get_site_stats");
  if (isAdminError(rows)) return rows;
  if (!rows[0]) return { error: "no data" };
  return Object.fromEntries(Object.entries(rows[0]).map(([k, v]) => [k, Number(v)])) as SiteStats;
}

export type DailyActivity = { day: string; new_countdowns: number; new_blessings: number };

export async function getDailyActivity(days: number): Promise<DailyActivity[] | AdminError> {
  const rows = await rpcRows<DailyActivity>("get_daily_activity", { p_days: days });
  if (isAdminError(rows)) return rows;
  return rows.map((r) => ({
    day: String(r.day),
    new_countdowns: Number(r.new_countdowns),
    new_blessings: Number(r.new_blessings),
  }));
}

export type PageViewRow = { day: string; page: string; views: number; visitors: number | null };

export async function getPageViews(days: number): Promise<PageViewRow[] | AdminError> {
  const rows = await rpcRows<PageViewRow>("get_page_views", { p_days: days });
  if (isAdminError(rows)) return rows;
  return rows.map((r) => ({
    day: String(r.day),
    page: r.page,
    views: Number(r.views),
    visitors: r.visitors == null ? null : Number(r.visitors),
  }));
}

// ----------------------------------------------------------------------------
// פרסומות
// ----------------------------------------------------------------------------
export type AdStatRow = {
  day: string;
  slot: string;
  campaign_id: string;
  image_url: string | null;
  clicks: number;
};

export async function getAdStats(days: number): Promise<AdStatRow[] | AdminError> {
  const rows = await rpcRows<AdStatRow>("get_ad_click_stats", { p_days: days });
  if (isAdminError(rows)) return rows;
  return rows.map((r) => ({ ...r, day: String(r.day), clicks: Number(r.clicks) }));
}

export type AdHourRow = { hour: number; slot: string; clicks: number };

export async function getAdHours(days: number): Promise<AdHourRow[] | AdminError> {
  const rows = await rpcRows<AdHourRow>("get_ad_click_hours", { p_days: days });
  if (isAdminError(rows)) return rows;
  return rows.map((r) => ({ hour: Number(r.hour), slot: r.slot, clicks: Number(r.clicks) }));
}

export type RecentClick = { clicked_at: string; slot: string };

export async function getRecentClicks(limit = 100): Promise<RecentClick[] | AdminError> {
  return rpcRows<RecentClick>("get_recent_ad_clicks", { p_limit: limit });
}

// ----------------------------------------------------------------------------
// קמפיינים (utm) — כניסות וספירות שנוצרו, לפי יום ולפי אתר מפנה
// ----------------------------------------------------------------------------
export type CampaignStatRow = {
  day: string;
  source: string;
  campaign: string;
  visits: number;
  unique_visitors: number;
  creates: number;
};

export async function getCampaignStats(days: number): Promise<CampaignStatRow[] | AdminError> {
  const rows = await rpcRows<CampaignStatRow>("get_campaign_stats", { p_days: days });
  if (isAdminError(rows)) return rows;
  return rows.map((r) => ({
    day: String(r.day),
    source: r.source,
    campaign: r.campaign,
    visits: Number(r.visits),
    unique_visitors: Number(r.unique_visitors),
    creates: Number(r.creates),
  }));
}

export type CampaignReferrerRow = { source: string; campaign: string; referrer_host: string; visits: number };

export async function getCampaignReferrers(from: string, to: string): Promise<CampaignReferrerRow[] | AdminError> {
  const rows = await rpcRows<CampaignReferrerRow>("get_campaign_referrers", { p_from: from, p_to: to });
  if (isAdminError(rows)) return rows;
  return rows.map((r) => ({ ...r, visits: Number(r.visits) }));
}

// ----------------------------------------------------------------------------
// ספירות וברכות
// ----------------------------------------------------------------------------
export type CountdownFilters = {
  q?: string;
  status?: "all" | "upcoming" | "ended" | "due";
  type?: string;
  theme?: string;
  blessings?: "any" | "with" | "without";
  sort?: "created" | "event" | "blessings";
  page?: number;
};

export const COUNTDOWNS_PER_PAGE = 50;

export type AdminCountdown = {
  id: string;
  slug: string;
  display_names: string;
  event_type: string;
  wedding_date: string;
  theme: string;
  accent_color: string | null;
  created_at: string;
  has_invitation: boolean;
  blessings_count: number;
  total_count: number;
  upgraded: boolean;
};

export async function listCountdowns(f: CountdownFilters): Promise<AdminCountdown[] | AdminError> {
  const rows = await rpcRows<AdminCountdown>("admin_list_countdowns", {
    p_search: f.q || null,
    p_status: f.status ?? "all",
    p_event_type: f.type || null,
    p_theme: f.theme || null,
    p_blessings: f.blessings ?? "any",
    p_sort: f.sort ?? "created",
    p_limit: COUNTDOWNS_PER_PAGE,
    p_offset: Math.max(0, ((f.page ?? 1) - 1) * COUNTDOWNS_PER_PAGE),
  });
  if (isAdminError(rows)) return rows;
  return rows.map((r) => ({
    ...r,
    wedding_date: String(r.wedding_date),
    blessings_count: Number(r.blessings_count),
    total_count: Number(r.total_count),
  }));
}

export type Facet = { dimension: "event_type" | "theme"; value: string; n: number };

export async function getCountdownFacets(): Promise<Facet[] | AdminError> {
  const rows = await rpcRows<Facet>("admin_countdown_facets");
  if (isAdminError(rows)) return rows;
  return rows.map((r) => ({ ...r, n: Number(r.n) }));
}

export type AdminBlessing = {
  id: string;
  author_name: string;
  message: string;
  created_at: string;
};

export async function listBlessings(countdownId: string): Promise<AdminBlessing[] | AdminError> {
  return rpcRows<AdminBlessing>("admin_list_blessings", { p_countdown_id: countdownId });
}

export type FoundBlessing = AdminBlessing & {
  countdown_id: string;
  slug: string;
  display_names: string;
};

export async function searchBlessings(q: string): Promise<FoundBlessing[] | AdminError> {
  return rpcRows<FoundBlessing>("admin_search_blessings", { p_query: q, p_limit: 50 });
}

// ----------------------------------------------------------------------------
// שדרוג (בדיקת ביקוש) — לחיצות על "שדרוג" ומיילים שהושארו
// ----------------------------------------------------------------------------
export type UpgradeSummary = {
  clicks: number;
  clicked_countdowns: number;
  emails: number;
  clicks_edit: number;
  clicks_page: number;
  first_at: string | null;
};

export async function getUpgradeSummary(): Promise<UpgradeSummary | AdminError> {
  const rows = await rpcRows<Record<string, unknown>>("get_upgrade_interest_summary");
  if (isAdminError(rows)) return rows;
  const r = rows[0] ?? {};
  return {
    clicks: Number(r.clicks ?? 0),
    clicked_countdowns: Number(r.clicked_countdowns ?? 0),
    emails: Number(r.emails ?? 0),
    clicks_edit: Number(r.clicks_edit ?? 0),
    clicks_page: Number(r.clicks_page ?? 0),
    first_at: (r.first_at as string | null) ?? null,
  };
}

export type GiftSummary = {
  clicks: number;
  clicked_countdowns: number;
  emails: number;
  email_countdowns: number;
  first_at: string | null;
};

/** שדרוג כמתנה מהאורחים (migration 0025) */
export async function getGiftSummary(): Promise<GiftSummary | AdminError> {
  const rows = await rpcRows<Record<string, unknown>>("get_gift_interest_summary");
  if (isAdminError(rows)) return rows;
  const r = rows[0] ?? {};
  return {
    clicks: Number(r.clicks ?? 0),
    clicked_countdowns: Number(r.clicked_countdowns ?? 0),
    emails: Number(r.emails ?? 0),
    email_countdowns: Number(r.email_countdowns ?? 0),
    first_at: (r.first_at as string | null) ?? null,
  };
}

export type UpgradeEmailRow = {
  email: string;
  slug: string | null;
  placement: "edit" | "page" | "gift";
  created_at: string;
  still_live: boolean;
};

export async function getUpgradeEmails(limit = 500): Promise<UpgradeEmailRow[] | AdminError> {
  return rpcRows<UpgradeEmailRow>("get_upgrade_interest_emails", { p_limit: limit });
}

/** הזמנות שדרוג בתשלום (migration 0026) */
export type UpgradeOrderRow = {
  ref: string;
  slug: string | null;
  still_live: boolean;
  amount: number;
  payer_name: string;
  email: string;
  is_test: boolean;
  status: "pending" | "failed" | "reported" | "mismatch" | "paid" | "cancelled";
  created_at: string;
  reported_at: string | null;
  paid_at: string | null;
  provider_tx: string | null;
  verified_by: "manual" | "notice" | "api" | null;
  report: { names?: string[]; values?: Record<string, string> } | null;
};

export async function getUpgradeOrders(limit = 200): Promise<UpgradeOrderRow[] | AdminError> {
  return rpcRows<UpgradeOrderRow>("list_upgrade_orders", { p_limit: limit });
}
