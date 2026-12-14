"use server";

import { z } from "zod";
import { createServerClient } from "@/lib/supabase/server";

// ============================================================================
// שליחת פנייה מטופס "השאירו פרטים" בעמוד ספק (submit_vendor_inquiry ב-0021).
// שדה "website" מוסתר הוא מלכודת לרובוטים: אם מולא, מחזירים הצלחה ולא שומרים.
// ============================================================================

export type InquiryState = { ok?: boolean; error?: string };

const schema = z.object({
  vendorId: z.string().uuid(),
  name: z.string().trim().min(2, "נא למלא שם").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\- ]{7,20}$/, "נא למלא מספר טלפון תקין"),
  eventDate: z.string().trim().max(60).optional(),
  message: z.string().trim().max(1000).optional(),
});

export async function submitInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  if (String(formData.get("website") ?? "") !== "") return { ok: true };

  const parsed = schema.safeParse({
    vendorId: formData.get("vendorId"),
    name: formData.get("name"),
    phone: formData.get("phone"),
    eventDate: formData.get("eventDate") || undefined,
    message: formData.get("message") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "נא לבדוק את הפרטים" };

  const d = parsed.data;
  try {
    const { data, error } = await createServerClient().rpc("submit_vendor_inquiry", {
      p_vendor_id: d.vendorId,
      p_name: d.name,
      p_phone: d.phone,
      p_event_date: d.eventDate ?? null,
      p_message: d.message ?? null,
    });
    if (error || data !== true) return { error: "לא הצלחנו לשלוח את הפנייה. אפשר לנסות שוב או להתקשר ישירות." };
    return { ok: true };
  } catch {
    return { error: "לא הצלחנו לשלוח את הפנייה. אפשר לנסות שוב או להתקשר ישירות." };
  }
}
