import { randomBytes, randomInt } from "node:crypto";

// ============================================================================
// upay.ts — חיבור לעמוד התשלום של Upay (צד שרת בלבד).
// שמות השדות לקוחים מהטופס הנפוץ של Upay, ולא מתיעוד רשמי. אומתו בעסקת ניסיון
// אמיתית ב-30.12.2026.
//
// משתני סביבה:
//   UPAY_EMAIL           המייל של חשבון Upay. בלעדיו אין תשלומים בכלל.
//   UPAY_LIVE=1          חיוב אמיתי. אחרת נשלח במצב בדיקה של Upay.
//   UPAY_PUBLIC=1        פתיחת התשלום לכל יוצרי הספירות. אחרת רק עסקת
//                        ניסיון מתוך האדמין, והחלון הציבורי נשאר "בקרוב".
// ============================================================================

export const UPAY_FORM_URL = "https://app.upay.co.il/API6/clientsecure/redirectpage.php";

export const REF_RE = /^AH-[A-Z0-9]{10}$/;
export const KEY_RE = /^[a-f0-9]{48}$/;

export type UpayForm = { action: string; fields: Record<string, string> };

export function upayEmail(): string | null {
  return process.env.UPAY_EMAIL?.trim() || null;
}

export function upayLive(): boolean {
  return process.env.UPAY_LIVE === "1";
}

/** האם התשלום פתוח לקהל. דורש חיוב אמיתי, כדי שלא ייפתח בטעות במצב בדיקה. */
export function paymentsOpen(): boolean {
  return !!upayEmail() && upayLive() && process.env.UPAY_PUBLIC === "1";
}

// בלי תווים שמתבלבלים ביניהם (0/O, 1/I/L), כי המספר נקרא גם בעיניים
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newOrderIds(): { ref: string; key: string } {
  let s = "";
  for (let i = 0; i < 10; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return { ref: `AH-${s}`, key: randomBytes(24).toString("hex") };
}

export function buildUpayForm(o: {
  merchantEmail: string;
  live: boolean;
  amount: number;
  ref: string;
  key: string;
  baseUrl: string;
}): UpayForm {
  return {
    action: UPAY_FORM_URL,
    fields: {
      email: o.merchantEmail,
      amount: o.amount.toFixed(2),
      // המזהים בנתיב ולא ב-query, כדי שלא יישברו אם Upay מוסיפה "?..." בסוף
      returnurl: `${o.baseUrl}/api/upay/return/${o.ref}/${o.key}`,
      ipnurl: `${o.baseUrl}/api/upay/ipn/${o.ref}/${o.key}`,
      paymentdetails: `שדרוג ספירה באתר עד החתונה, הזמנה ${o.ref}`,
      maxpayments: "1",
      livesystem: o.live ? "1" : "0",
      // המסמך (קבלה) לא מופק ב-Upay, כדי שלא ייצאו שני מסמכים לאותו תשלום
      createinvoiceandreceipt: "0",
      createinvoice: "0",
      createreceipt: "0",
      lang: "HE",
      currency: "NIS",
    },
  };
}

// ----------------------------------------------------------------------------
// ההודעה מ-Upay. שומרים את שמות כל השדות (כדי ללמוד את המבנה), אבל ערכים רק
// של שדות מוכרים. רצף של 7 ספרות ומעלה נחתך ל-4 האחרונות, למקרה שיש בו כרטיס.
// ----------------------------------------------------------------------------
const KEEP = new Set([
  "amount", "totalamount", "depositamount", "depositnetamount", "currency", "transactionid", "cashierid", "maxpayments",
  "numberpayments", "paymentdate", "success", "status", "errorcode", "errormessage",
  "errordescription", "providererrorcode", "providererrordescription", "livesystem",
]);
const KEEP_FULL = new Set(["transactionid", "cashierid"]);

/**
 * האם ההודעה אומרת שהעסקה נדחתה. בהצלחה Upay שולחת providererrorcode=0
 * ו-SUCCESS (עסקת ניסיון, 30.12.2026). כשאין אף אחד מהשדות לא מנחשים: ההזמנה
 * נשארת לבדיקה ידנית.
 */
function isFailed(values: Record<string, string>): boolean {
  const code = values.providererrorcode?.trim();
  if (code) return !/^0+$/.test(code);
  const text = (values.providererrordescription || values.errordescription)?.trim();
  return !!text && text.toUpperCase() !== "SUCCESS";
}

/** הצלחה מפורשת בלבד: קוד 0, ואם יש טקסט הוא SUCCESS */
function isSuccess(values: Record<string, string>): boolean {
  const text = (values.providererrordescription || values.errordescription)?.trim();
  return /^0+$/.test(values.providererrorcode?.trim() ?? "") && (!text || text.toUpperCase() === "SUCCESS");
}

export type UpayReport = {
  amount: number | null;
  failed: boolean;
  success: boolean;
  /** מספר העסקה ב-Upay */
  tx: string | null;
  report: { names: string[]; values: Record<string, string> };
};

export function readUpayReport(params: Iterable<[string, string]>): UpayReport {
  const names: string[] = [];
  const values: Record<string, string> = {};
  for (const [rawName, rawValue] of params) {
    if (names.length >= 60) break;
    const name = rawName.slice(0, 60);
    names.push(name);
    const k = name.toLowerCase();
    if (!KEEP.has(k)) continue;
    const v = rawValue.slice(0, 200);
    // מזהה עסקה נשמר במלואו, אלא אם הוא באורך של מספר כרטיס
    values[k] =
      KEEP_FULL.has(k) && !/\d{13,}/.test(v)
        ? v
        : v.replace(/\d{7,}/g, (d) => `...${d.slice(-4)}`);
  }
  const raw = (values.amount ?? "").replace(/,/g, "").trim();
  const amount = /^\d{1,6}(\.\d+)?$/.test(raw) ? Math.round(Number(raw) * 100) / 100 : null;
  const tx = /^\d{4,12}$/.test(values.transactionid ?? "") ? values.transactionid : null;
  return { amount, failed: isFailed(values), success: isSuccess(values), tx, report: { names, values } };
}

const MAX_BODY = 16 * 1024;

/** כל הפרמטרים מהבקשה: query, טופס או JSON שטוח. גוף גדול מדי נזרק. */
export async function requestParams(request: Request): Promise<[string, string][]> {
  const out: [string, string][] = [...new URL(request.url).searchParams];
  if (request.method !== "POST" || !request.body) return out;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      return out;
    }
    chunks.push(value);
  }
  const body = Buffer.concat(chunks).toString("utf8").trim();
  if (!body) return out;

  if (body.startsWith("{")) {
    try {
      for (const [k, v] of Object.entries(JSON.parse(body) as Record<string, unknown>)) {
        if (["string", "number", "boolean"].includes(typeof v)) out.push([k, String(v)]);
      }
    } catch {
      /* לא JSON תקין: מתעלמים מהגוף */
    }
    return out;
  }
  if ((request.headers.get("content-type") ?? "").includes("multipart/")) return out;
  return [...out, ...new URLSearchParams(body)];
}
