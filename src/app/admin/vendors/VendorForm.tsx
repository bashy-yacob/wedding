"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/compressImage";
import { Close } from "@/components/Ornaments";
import {
  MAX_VENDOR_IMAGES,
  VENDOR_BUCKET,
  VENDOR_CATEGORIES,
  vendorImageUrl,
} from "@/lib/vendors";
import type { AdminVendor } from "@/lib/vendors-admin";
import { getVendorUploadPath, saveVendor, type SaveVendorState } from "./actions";

// ============================================================================
// טופס הוספה/עריכה של ספק. תמונות עולות ישר מהדפדפן ל-bucket "vendors",
// לנתיב שהשרת אישר (admin_vendor_upload_slot), אחרי הקטנה ל-JPEG.
// ============================================================================

const field = "rounded-[10px] border border-[var(--adm-line)] bg-white px-3 py-2.5 text-[15px]";
const lbl = "flex flex-col gap-1.5 text-sm font-semibold";

async function uploadOne(file: File): Promise<string> {
  const small = file.type === "image/png" && file.size < 400_000 ? file : await compressImage(file);
  const res = await getVendorUploadPath(small.type);
  if (!res.path) throw new Error(res.error ?? "לא התקבל נתיב להעלאה");
  const { error } = await createBrowserClient()
    .storage.from(VENDOR_BUCKET)
    .upload(res.path, small, { contentType: small.type, upsert: false });
  if (error) throw new Error(error.message);
  return res.path;
}

export function VendorForm({ vendor }: { vendor: AdminVendor | null }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<SaveVendorState, FormData>(saveVendor, {});
  const [logo, setLogo] = useState<string>(vendor?.logo_path ?? "");
  const [images, setImages] = useState<string[]>(vendor?.image_paths ?? []);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (state.ok && state.id) router.push(`/admin/vendors?saved=1`);
  }, [state, router]);

  async function onLogo(files: FileList | null) {
    if (!files?.[0]) return;
    setUploading(true);
    setUploadError(null);
    try {
      setLogo(await uploadOne(files[0]));
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  }

  async function onImages(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setUploadError(null);
    try {
      const room = MAX_VENDOR_IMAGES - images.length;
      const added: string[] = [];
      for (const f of Array.from(files).slice(0, room)) added.push(await uploadOne(f));
      setImages((prev) => [...prev, ...added].slice(0, MAX_VENDOR_IMAGES));
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={action} className="admin-card flex flex-col gap-4 p-5">
      <h2 className="font-display text-[22px] font-bold">{vendor ? `עריכת ${vendor.name}` : "ספק חדש"}</h2>
      {vendor && <input type="hidden" name="id" value={vendor.id} />}
      {logo && <input type="hidden" name="logo_path" value={logo} />}
      {images.map((p) => (
        <input key={p} type="hidden" name="image_paths" value={p} />
      ))}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={lbl}>
          שם העסק
          <input name="name" required maxLength={80} defaultValue={vendor?.name} className={field} />
        </label>
        <label className={lbl}>
          תחום
          <select name="category" defaultValue={vendor?.category ?? "photo"} className={field}>
            {VENDOR_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className={lbl}>
          אזור
          <input name="region" maxLength={60} defaultValue={vendor?.region ?? ""} placeholder="למשל: ירושלים והסביבה" className={field} />
        </label>
        <label className={lbl}>
          טלפון
          <input name="phone" dir="ltr" maxLength={20} defaultValue={vendor?.phone ?? ""} placeholder="050-0000000" className={`${field} text-right`} />
        </label>
        <label className={lbl}>
          קישור לאתר
          <input name="website" dir="ltr" maxLength={300} defaultValue={vendor?.website ?? ""} placeholder="https://" className={`${field} text-right`} />
        </label>
        <label className={lbl}>
          מייל לקבלת פניות
          <input name="inquiry_email" type="email" dir="ltr" maxLength={254} defaultValue={vendor?.inquiry_email ?? ""} placeholder="בלי מייל: אין טופס פנייה" className={`${field} text-right`} />
        </label>
        <label className={lbl}>
          בתוקף עד
          <input name="ends_on" type="date" defaultValue={vendor?.ends_on ?? ""} className={field} />
        </label>
        <label className={lbl}>
          סדר הצגה (גבוה = קודם)
          <input name="sort_order" type="number" min={-1000} max={1000} defaultValue={vendor?.sort_order ?? 0} className={field} />
        </label>
      </div>

      <label className={lbl}>
        תיאור קצר לכרטיס (עד 160 תווים)
        <textarea name="short_desc" rows={2} maxLength={160} defaultValue={vendor?.short_desc ?? ""} className={field} />
      </label>
      <label className={lbl}>
        תיאור מלא לעמוד העסק
        <textarea name="description" rows={4} maxLength={2000} defaultValue={vendor?.description ?? ""} className={field} />
      </label>

      <fieldset className="flex flex-wrap gap-5 text-[15px]">
        <legend className="sr-only">סוג ומצב</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="kind" value="listing" defaultChecked={(vendor?.kind ?? "listing") === "listing"} />
          רישום בדף הספקים
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="kind" value="featured" defaultChecked={vendor?.kind === "featured"} />
          ספק מומלץ (גם בפופאפ, בשלב הבא)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="active" defaultChecked={vendor?.active ?? true} />
          פעיל
        </label>
      </fieldset>

      <div className="flex flex-col gap-3 rounded-xl border border-dashed border-[var(--adm-line)] p-4">
        <p className="text-sm text-[var(--adm-muted)]">לוגו ועד {MAX_VENDOR_IMAGES} תמונות עבודה. התמונה הראשונה היא תמונת הכרטיס. כל תמונה עולה רק אחרי שבדקת אותה.</p>
        <div className="flex flex-wrap items-center gap-3">
          {logo ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vendorImageUrl(logo)} alt="לוגו" className="h-16 w-16 rounded-full border border-[var(--adm-line)] bg-white object-contain" />
              <button type="button" onClick={() => setLogo("")} aria-label="הסרת הלוגו" className="absolute -top-2 -left-2 rounded-full bg-white p-1 shadow">
                <Close className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <label className="admin-btn cursor-pointer" data-variant="ghost">
              העלאת לוגו
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onLogo(e.target.files)} />
            </label>
          )}
          {images.map((p, i) => (
            <div key={p} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vendorImageUrl(p)} alt={`תמונה ${i + 1}`} className="h-16 w-24 rounded-lg object-cover" />
              <button type="button" onClick={() => setImages(images.filter((x) => x !== p))} aria-label={`הסרת תמונה ${i + 1}`} className="absolute -top-2 -left-2 rounded-full bg-white p-1 shadow">
                <Close className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {images.length < MAX_VENDOR_IMAGES && (
            <label className="admin-btn cursor-pointer" data-variant="ghost">
              הוספת תמונות
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onImages(e.target.files)} />
            </label>
          )}
        </div>
        {uploading && <p className="text-sm" role="status">מעלה...</p>}
        {uploadError && <p className="text-sm text-[var(--adm-danger)]" role="alert">ההעלאה נכשלה: {uploadError}</p>}
      </div>

      {state.error && (
        <p className="text-sm text-[var(--adm-danger)]" role="alert">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="admin-btn" disabled={pending || uploading}>
          {pending ? "שומרת..." : "שמירה"}
        </button>
        <a href="/admin/vendors" className="admin-btn" data-variant="ghost">
          ביטול
        </a>
      </div>
    </form>
  );
}
