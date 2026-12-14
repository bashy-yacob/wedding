"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerClient } from "@/lib/supabase/server";
import { getAdminPassword, isAdmin } from "@/lib/admin-auth";
import { generateSlug } from "@/lib/slug";
import { MAX_VENDOR_IMAGES, VENDOR_CATEGORIES, VENDOR_PATH_RE, vendorFileName } from "@/lib/vendors";

// ============================================================================
// פעולות הלשונית "ספקים": שמירת ספק, נתיב להעלאת תמונה, סימון פנייה כטופלה.
// ============================================================================

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const opt = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

const schema = z.object({
  name: z.string().trim().min(1, "חסר שם העסק").max(80),
  category: z.enum(VENDOR_CATEGORIES.map((c) => c.key) as [string, ...string[]]),
  region: opt(60),
  short_desc: opt(160),
  description: opt(2000),
  phone: z.string().trim().regex(/^[0-9+\- ]{7,20}$/, "מספר טלפון לא תקין").optional().or(z.literal("")),
  website: z.string().trim().max(300).regex(/^https?:\/\//, "כתובת האתר צריכה להתחיל ב-https://").optional().or(z.literal("")),
  inquiry_email: z.string().trim().email("מייל לא תקין").max(254).optional().or(z.literal("")),
  logo_path: z.string().regex(VENDOR_PATH_RE).optional().or(z.literal("")),
  image_paths: z.array(z.string().regex(VENDOR_PATH_RE)).max(MAX_VENDOR_IMAGES),
  kind: z.enum(["listing", "featured"]),
  active: z.boolean(),
  ends_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  sort_order: z.coerce.number().int().min(-1000).max(1000),
});

export type SaveVendorState = { ok?: boolean; id?: string; error?: string };

export async function saveVendor(_prev: SaveVendorState, formData: FormData): Promise<SaveVendorState> {
  if (!(await isAdmin())) return { error: "צריך להיכנס מחדש." };

  const id = String(formData.get("id") ?? "");
  if (id && !UUID_RE.test(id)) return { error: "מזהה לא תקין." };

  const parsed = schema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    region: formData.get("region") ?? "",
    short_desc: formData.get("short_desc") ?? "",
    description: formData.get("description") ?? "",
    phone: formData.get("phone") ?? "",
    website: formData.get("website") ?? "",
    inquiry_email: formData.get("inquiry_email") ?? "",
    logo_path: formData.get("logo_path") ?? "",
    image_paths: formData.getAll("image_paths").map(String).filter(Boolean),
    kind: formData.get("kind") === "featured" ? "featured" : "listing",
    active: formData.get("active") === "on",
    ends_on: formData.get("ends_on") ?? "",
    sort_order: formData.get("sort_order") || 0,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "נא לבדוק את הפרטים." };

  const data = { ...parsed.data, ...(id ? {} : { slug: generateSlug() }) };
  const { data: savedId, error } = await createServerClient().rpc("admin_save_vendor", {
    p_password: getAdminPassword(),
    p_id: id || null,
    p_data: data,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/vendors");
  revalidatePath("/vendors", "layout");
  return { ok: true, id: String(savedId) };
}

/** נתיב אקראי שמותר להעלות אליו תמונה אחת ב-30 הדקות הקרובות. */
export async function getVendorUploadPath(mime: string): Promise<{ path?: string; error?: string }> {
  if (!(await isAdmin())) return { error: "צריך להיכנס מחדש." };
  if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) return { error: "רק JPG, PNG או WEBP." };
  const path = vendorFileName(mime);
  const { error } = await createServerClient().rpc("admin_vendor_upload_slot", {
    p_password: getAdminPassword(),
    p_path: path,
  });
  if (error) return { error: error.message };
  return { path };
}

export async function markInquiry(id: number, handled: boolean): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAdmin())) return { ok: false, error: "צריך להיכנס מחדש." };
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "מזהה לא תקין." };
  const { error } = await createServerClient().rpc("admin_mark_vendor_inquiry", {
    p_password: getAdminPassword(),
    p_id: id,
    p_handled: handled,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/vendors");
  return { ok: true };
}
