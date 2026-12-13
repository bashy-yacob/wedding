// ============================================================================
// campaign.ts — מעקב קמפיינים (utm_source / utm_campaign). טהור ככל האפשר,
// כדי שיהיה קל לבדוק. הרישום עצמו נעשה ב-CampaignTracker וב-createCountdown.
//
// קישור קמפיין לדוגמה:
//   https://weddingweb-nu.vercel.app/?utm_source=easyclick&utm_campaign=story
// ============================================================================

export const ATTR_KEY = "ad-hachatuna:campaign"; // localStorage
export const VISITOR_KEY = "ad-hachatuna:vid"; // localStorage
/** כמה זמן אחרי הכניסה מהקמפיין עוד משייכים אליו ספירה חדשה */
export const ATTRIBUTION_DAYS = 30;

const TAG_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/;

export type Attribution = { source: string; campaign: string; at: number };

/** מנקה ערך utm; מחזיר null אם הוא לא תקין. */
export function cleanTag(v: string | null | undefined): string | null {
  const t = (v ?? "").trim().toLowerCase();
  return TAG_RE.test(t) ? t : null;
}

/** מקור וקמפיין מתוך כתובת (search של ה-URL). */
export function attributionFromSearch(search: string, now = Date.now()): Attribution | null {
  const sp = new URLSearchParams(search);
  const source = cleanTag(sp.get("utm_source"));
  if (!source) return null;
  const campaign = cleanTag(sp.get("utm_campaign")) ?? "general";
  return { source, campaign, at: now };
}

/** קריאת שיוך שמור; פג תוקף אחרי ATTRIBUTION_DAYS. */
export function parseStoredAttribution(raw: string | null, now = Date.now()): Attribution | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<Attribution>;
    const source = cleanTag(o.source);
    const campaign = cleanTag(o.campaign);
    if (!source || !campaign || typeof o.at !== "number") return null;
    if (now - o.at > ATTRIBUTION_DAYS * 86_400_000) return null;
    return { source, campaign, at: o.at };
  } catch {
    return null;
  }
}

/** שם האתר המפנה, בלי www. רק אם הוא אתר אחר. */
export function referrerHost(referrer: string, ownHost: string): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
    if (!host || host === ownHost.toLowerCase().replace(/^www\./, "")) return null;
    return /^[a-z0-9.-]{1,120}$/.test(host) ? host : null;
  } catch {
    return null;
  }
}

export function cleanVisitorId(v: string | null | undefined): string | null {
  const t = (v ?? "").trim().toLowerCase();
  return /^[a-z0-9]{8,40}$/.test(t) ? t : null;
}

// ----------------------------------------------------------------------------
// שמות לתצוגה בדף הניהול
// ----------------------------------------------------------------------------
const SOURCE_LABELS: Record<string, string> = { easyclick: "איזיקליק" };
const CAMPAIGN_LABELS: Record<string, string> = {
  story: "באנר אנכי 450x800",
  square: "באנר מרובע 500x500",
  header: "באנר רוחב 1800x300",
  general: "כללי",
};

export function sourceLabel(s: string): string {
  return SOURCE_LABELS[s] ?? s;
}

export function campaignLabel(c: string): string {
  return CAMPAIGN_LABELS[c] ?? c;
}

/** אחוז המרה מעוגל לעשירית; null כשאין כניסות. */
export function conversionRate(creates: number, visits: number): number | null {
  if (!visits) return null;
  return Math.round((creates / visits) * 1000) / 10;
}
