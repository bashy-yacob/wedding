// ============================================================================
// ad-slots.ts — מיקומי הבאנרים באתר, הרשת שמגישה כל מיקום, ושמותיהם בדף הניהול.
// המפתח הוא ה-placement שנשלח מ-AdSlot או מ-MagnetAd (ad_clicks.slot).
// מיקום שמתחיל ב-"magnet-" שייך למגנט; כל השאר לאיזיקליק.
// ============================================================================

export type AdNetwork = "easyclick" | "magnet";

export const NETWORKS: Record<AdNetwork, { label: string; price: number; reportUrl: string }> = {
  // ש"ח ללחיצה — הערכה בלבד; הסכום הקובע בדוח של כל רשת
  easyclick: { label: "איזיקליק", price: 0.75, reportUrl: "https://easy-click.online/" },
  magnet: { label: "מגנט", price: 0.8, reportUrl: "https://app.magnetads.co.il/" },
};

export const NETWORK_ORDER: AdNetwork[] = ["easyclick", "magnet"];

/** המיקומים הפעילים באתר. מיקום ישן שעוד יש לו לחיצות בטווח יופיע בכל זאת. */
export const AD_LOCATIONS = [
  "header",
  "sidebar",
  "wallpaper-side",
  "magnet-wall",
  "magnet-sky",
  "magnet-square",
] as const;

export const SLOT_LABELS: Record<string, string> = {
  header: "דף הספירה (הידר)",
  sidebar: "דף היצירה (ריבוע)",
  "wallpaper-side": "מדריך הרקע (באנר צד)",
  "magnet-wall": "קיר הברכות",
  "magnet-sky": "דף הספירה (גורד שחקים)",
  "magnet-square": "שאלות נפוצות (ריבוע)",
  story: "דף הבית (באנר צד, הוסר)",
};

export const slotLabel = (slot: string) => SLOT_LABELS[slot] ?? slot;

export const slotNetwork = (slot: string): AdNetwork => (slot.startsWith("magnet-") ? "magnet" : "easyclick");

export const priceFor = (slot: string) => NETWORKS[slotNetwork(slot)].price;

/** הכנסה משוערת משורות עם מיקום ולחיצות — כל לחיצה לפי המחיר של הרשת שלה. */
export function estimateRevenue(rows: { slot: string; clicks: number }[]): number {
  return rows.reduce((s, r) => s + r.clicks * priceFor(r.slot), 0);
}

/** מציגים תמונת באנר רק מהשרתים של הרשתות (הכתובת מגיעה מרישום לחיצה). */
export function safeBannerUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && /(^|\.)(easy-click\.online|magnetads\.co\.il)$/.test(u.hostname) ? u.href : null;
  } catch {
    return null;
  }
}

export type CampaignSummary = {
  campaign_id: string;
  network: AdNetwork;
  image_url: string | null;
  slots: string[];
  clicks: number;
  first_day: string;
  last_day: string;
};

/** סיכום לפי קמפיין מתוך שורות יום×מיקום×קמפיין. ממוין מהכי הרבה לחיצות. */
export function summarizeCampaigns(
  rows: { day: string; slot: string; campaign_id: string; image_url: string | null; clicks: number }[],
): CampaignSummary[] {
  const map = new Map<string, CampaignSummary & { imageDay: string }>();
  for (const r of rows) {
    const key = `${slotNetwork(r.slot)}:${r.campaign_id}`;
    const c =
      map.get(key) ??
      { campaign_id: r.campaign_id, network: slotNetwork(r.slot), image_url: null, slots: [], clicks: 0, first_day: r.day, last_day: r.day, imageDay: "" };
    c.clicks += r.clicks;
    if (!c.slots.includes(r.slot)) c.slots.push(r.slot);
    if (r.day < c.first_day) c.first_day = r.day;
    if (r.day > c.last_day) c.last_day = r.day;
    if (r.image_url && r.day >= c.imageDay) {
      c.image_url = r.image_url;
      c.imageDay = r.day;
    }
    map.set(key, c);
  }
  return [...map.values()]
    .map(({ imageDay: _ignored, ...c }) => c)
    .sort((a, b) => b.clicks - a.clicks);
}
