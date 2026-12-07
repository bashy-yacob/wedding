// ============================================================================
// ad-slots.ts — מיקומי הבאנרים באתר ושמותיהם בדף הניהול.
// המפתח הוא ה-placement שנשלח מ-AdSlot (ad_clicks.slot).
// ============================================================================

export const AD_LOCATIONS = ["header", "story", "sidebar", "wallpaper-side"] as const;

export const SLOT_LABELS: Record<string, string> = {
  header: "דף הספירה (הידר)",
  story: "דף הבית (באנר צד)",
  sidebar: "דף היצירה (ריבוע)",
  "wallpaper-side": "מדריך הרקע (באנר צד)",
};

export const slotLabel = (slot: string) => SLOT_LABELS[slot] ?? slot;

export const PRICE_PER_CLICK = 0.75; // ש"ח — הערכה בלבד; הסכום הקובע בדוח של איזיקליק

/** מציגים תמונת באנר רק מהשרת של איזיקליק (הכתובת מגיעה מרישום לחיצה). */
export function safeBannerUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && /(^|\.)easy-click\.online$/.test(u.hostname) ? u.href : null;
  } catch {
    return null;
  }
}

export type CampaignSummary = {
  campaign_id: string;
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
    const c =
      map.get(r.campaign_id) ??
      { campaign_id: r.campaign_id, image_url: null, slots: [], clicks: 0, first_day: r.day, last_day: r.day, imageDay: "" };
    c.clicks += r.clicks;
    if (!c.slots.includes(r.slot)) c.slots.push(r.slot);
    if (r.day < c.first_day) c.first_day = r.day;
    if (r.day > c.last_day) c.last_day = r.day;
    if (r.image_url && r.day >= c.imageDay) {
      c.image_url = r.image_url;
      c.imageDay = r.day;
    }
    map.set(r.campaign_id, c);
  }
  return [...map.values()]
    .map(({ imageDay: _ignored, ...c }) => c)
    .sort((a, b) => b.clicks - a.clicks);
}
