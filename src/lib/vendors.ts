import { generateSlug } from "./slug";

// ============================================================================
// vendors.ts — מדור הספקים: תחומים, תמונות וכתובות (migration 0021).
// התחומים כאן חייבים להתאים לרשימה ב-check של public.vendors.category.
// ============================================================================

export const VENDOR_CATEGORIES = [
  { key: "photo", label: "צילום" },
  { key: "hall", label: "אולמות" },
  { key: "music", label: "תזמורות" },
  { key: "dress", label: "שמלות" },
  { key: "wig", label: "פאות" },
  { key: "hair", label: "תסרוקות" },
  { key: "flowers", label: "פרחים" },
  { key: "transport", label: "הסעות" },
  { key: "catering", label: "קייטרינג" },
  { key: "other", label: "עוד" },
] as const;

export type VendorCategory = (typeof VENDOR_CATEGORIES)[number]["key"];

/** הכרזת הפתיחה: כמה ספקים ראשונים מתפרסמים בחינם, ולכמה חודשים. */
export const FREE_SPOTS = 10;
export const FREE_MONTHS = 3;
/** מחיר לרגל ההשקה, לחודש, אחרי חודשי החינם (עוסקת פטורה: בלי מע"מ). */
export const LAUNCH_PRICE = 49;

export function spotsLeft(liveVendors: number): number {
  return Math.max(0, FREE_SPOTS - liveVendors);
}

export const LAUNCH_OFFER = `${FREE_SPOTS} העסקים הראשונים מתפרסמים ${FREE_MONTHS} חודשים בחינם`;
export const LAUNCH_PRICE_LINE = `אחרי ${FREE_MONTHS} החודשים: ${LAUNCH_PRICE} ש"ח לחודש בלבד, מחיר לרגל ההשקה.`;

/** סינון לפי תחום מופיע רק כשיש יותר ספקים מזה. */
export const FILTER_THRESHOLD = 5;

export const VENDOR_BUCKET = "vendors";
export const MAX_VENDOR_IMAGES = 5;
export const VENDOR_PATH_RE = /^[a-z0-9]{16}\.(jpg|png|webp)$/;

export function isVendorCategory(v: string): v is VendorCategory {
  return VENDOR_CATEGORIES.some((c) => c.key === v);
}

export function categoryLabel(key: string): string {
  return VENDOR_CATEGORIES.find((c) => c.key === key)?.label ?? "עוד";
}

/** התחומים שיש בהם ספקים, בסדר הקבוע של הרשימה. */
export function categoriesInUse(vendors: { category: string }[]) {
  const used = new Set(vendors.map((v) => v.category));
  return VENDOR_CATEGORIES.filter((c) => used.has(c.key));
}

export function showCategoryFilter(count: number): boolean {
  return count > FILTER_THRESHOLD;
}

export function vendorImageUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return `${base}/storage/v1/object/public/${VENDOR_BUCKET}/${path}`;
}

/** שם קובץ אקראי לתמונה (16 תווים + סיומת לפי סוג). */
export function vendorFileName(mime: string): string {
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  return `${generateSlug()}${generateSlug()}.${ext}`;
}

/** קישור חיוג: משאיר ספרות ו-+ בלבד. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}

/** כתובת אתר מותרת לקישור (http/https בלבד). */
export function safeWebsite(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** למי הקישור לדף הספקים פונה: לזוגות (יש ספקים) או לספקים (עוד אין). */
export type VendorsAudience = "couples" | "vendors";

export function vendorsAudience(liveVendors: number): VendorsAudience {
  return liveVendors > 0 ? "couples" : "vendors";
}

/** "ספקים מומלצים לחתונה" / "לאירוע" לפי סוג הספירה. */
export function vendorsLinkLabel(eventType?: string): string {
  return !eventType || eventType === "חתונה" ? "ספקים מומלצים לחתונה" : "ספקים מומלצים לאירוע";
}

export type PublicVendor = {
  id: string;
  slug: string;
  name: string;
  category: string;
  region: string | null;
  short_desc: string | null;
  phone: string | null;
  website: string | null;
  logo_path: string | null;
  image_paths: string[];
  kind: "listing" | "featured";
};

export type PublicVendorDetail = Omit<PublicVendor, "kind"> & {
  description: string | null;
  accepts_inquiries: boolean;
};
