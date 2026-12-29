import { KEY_RE, REF_RE } from "@/lib/upay";

// חזרה מעמוד התשלום של Upay, ב-GET או ב-POST. לא מעדכן כלום: רק מעביר לעמוד
// התודה, שקורא את מצב ההזמנה מה-DB.

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ ref: string; key: string }> };

async function handle(_request: Request, { params }: Ctx) {
  const { ref, key } = await params;
  const location = REF_RE.test(ref) && KEY_RE.test(key) ? `/upgrade/thanks?ref=${ref}&k=${key}` : "/";
  return new Response(null, { status: 303, headers: { Location: location } });
}

export const GET = handle;
export const POST = handle;
