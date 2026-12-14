import { createServerClient } from "@/lib/supabase/server";
import { getAdminPassword } from "@/lib/admin-auth";
import { groupRows, lastUtcDays, utcDayRange } from "@/lib/traffic-groups";

// ============================================================================
// traffic.ts — משיכת כניסות מ-Vercel Web Analytics אל page_views_daily.
// משתני סביבה (Vercel → Settings → Environment Variables):
//   VERCEL_ANALYTICS_TOKEN — Access Token עם גישה לפרויקט
//   VERCEL_PROJECT_ID      — מזהה הפרויקט (prj_...)
//   VERCEL_TEAM_ID         — מזהה הצוות (team_...), אם הפרויקט בצוות
// ה-cron הלילי מושך את 3 הימים האחרונים; בלשונית "מערכת" אפשר למשוך 30 יום.
// ============================================================================

const API = "https://api.vercel.com/v1/query/web-analytics/visits/aggregate";

export function trafficConfigured(): boolean {
  return !!(process.env.VERCEL_ANALYTICS_TOKEN && process.env.VERCEL_PROJECT_ID);
}

type VercelRow = { route?: string; requestPath?: string; pageviews?: number; visitors?: number };

async function fetchDay(day: string): Promise<VercelRow[]> {
  const { since, until } = utcDayRange(day);
  const params = new URLSearchParams({
    projectId: process.env.VERCEL_PROJECT_ID!,
    since,
    until,
    by: "route",
    limit: "100",
  });
  if (process.env.VERCEL_TEAM_ID) params.set("teamId", process.env.VERCEL_TEAM_ID);

  const res = await fetch(`${API}?${params}`, {
    headers: { Authorization: `Bearer ${process.env.VERCEL_ANALYTICS_TOKEN}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Vercel Analytics ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const json = (await res.json()) as { data?: VercelRow[] };
  return json.data ?? [];
}

export type TrafficSyncResult = { ok: boolean; days: number; rows: number; error?: string };

export async function syncTraffic(days: number): Promise<TrafficSyncResult> {
  if (!trafficConfigured()) {
    return { ok: false, days: 0, rows: 0, error: "חסרים VERCEL_ANALYTICS_TOKEN / VERCEL_PROJECT_ID" };
  }
  const password = getAdminPassword();
  if (!password) return { ok: false, days: 0, rows: 0, error: "חסר ADMIN_PASSWORD" };

  try {
    const dayList = lastUtcDays(Math.max(1, Math.min(days, 90)));
    const rows: { day: string; page: string; views: number; visitors: number }[] = [];

    // עד 5 בקשות במקביל, כדי לא להעמיס על ה-API
    for (let i = 0; i < dayList.length; i += 5) {
      const chunk = dayList.slice(i, i + 5);
      const results = await Promise.all(chunk.map(fetchDay));
      chunk.forEach((day, j) => {
        for (const [page, v] of groupRows(results[j])) {
          rows.push({ day, page, views: v.views, visitors: v.visitors });
        }
      });
    }

    const { data, error } = await createServerClient().rpc("save_page_views", {
      p_password: password,
      p_rows: rows,
    });
    if (error) return { ok: false, days: dayList.length, rows: 0, error: error.message };
    return { ok: true, days: dayList.length, rows: Number(data ?? rows.length) };
  } catch (e) {
    return { ok: false, days: 0, rows: 0, error: e instanceof Error ? e.message : String(e) };
  }
}
