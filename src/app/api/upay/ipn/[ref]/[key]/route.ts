import { getAdminPassword } from "@/lib/admin-auth";
import { createServerClient } from "@/lib/supabase/server";
import { KEY_RE, REF_RE, readUpayReport, requestParams } from "@/lib/upay";

// ============================================================================
// /api/upay/ipn/[ref]/[key] — "קישור לעדכון שרת": Upay מודיעה על תשלום.
// ההודעה רק מסמנת את ההזמנה כ"דווח". היא לא פותחת את השדרוג: הכתובת עוברת
// בדפדפן של הלקוח ולכן אינה הוכחה. האימות נעשה באדמין, ובהמשך מול ה-API.
// ============================================================================

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ ref: string; key: string }> };

async function handle(request: Request, { params }: Ctx) {
  const { ref, key } = await params;
  if (!REF_RE.test(ref) || !KEY_RE.test(key)) return new Response("not found", { status: 404 });

  const entries = await requestParams(request);
  // פתיחה של הכתובת בלי שום נתון (סורק, תצוגה מקדימה) אינה הודעה על תשלום
  if (entries.length === 0) return new Response("OK");

  const { amount, failed, report } = readUpayReport(entries);
  const { data, error } = await createServerClient().rpc("report_upgrade_order", {
    p_password: getAdminPassword(),
    p_ref: ref,
    p_key: key,
    p_amount: amount,
    p_report: report,
    p_failed: failed,
  });
  if (error) {
    console.error("report_upgrade_order", ref, error.code, error.message);
    return new Response("error", { status: 500 });
  }
  return data ? new Response("OK") : new Response("not found", { status: 404 });
}

export const GET = handle;
export const POST = handle;
