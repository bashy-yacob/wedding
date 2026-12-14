// ============================================================================
// supabase/rpc.ts — קריאה קלה לפונקציית RPC ב-Supabase מהדפדפן, בלי לטעון את
// ספריית supabase-js (כ-60KB) לעמודים ציבוריים. משמש לרישום לחיצות על פרסומות
// ורישום כניסות מקמפיינים.
//
// keepalive: הבקשה ממשיכה גם כשהגולש עובר עמוד מיד אחרי הלחיצה.
// לעולם לא זורק: כל כישלון נבלע בשקט.
// ============================================================================

export function callRpc(fn: string, args: Record<string, unknown>): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return Promise.resolve();

  try {
    return fetch(`${url.replace(/\/+$/, "")}/rest/v1/rpc/${encodeURIComponent(fn)}`, {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
    }).then(
      () => undefined,
      () => undefined,
    );
  } catch {
    return Promise.resolve();
  }
}
