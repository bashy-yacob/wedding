"use client";

import { useState, useTransition } from "react";
import { submitUpayForm } from "@/lib/upay-submit";
import { approveUpgradeOrder, cancelUpgradeOrder, startTestPayment } from "../actions";

/** עסקת ניסיון של 1 ש"ח, כדי לבדוק את כל המסלול מול Upay. */
export function TestPaymentButton({ live }: { live: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        className="rounded-full bg-[var(--adm-ink)] px-5 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-50"
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await startTestPayment().catch(() => ({ ok: false as const, error: "לא הצלחנו לפתוח עסקה." }));
            if (r.ok) submitUpayForm(r.form);
            else setError(r.error);
          })
        }
      >
        {pending ? "פותחים..." : "עסקת ניסיון של 1 ש״ח"}
      </button>
      <p className="mt-1.5 text-[13px] text-[var(--adm-muted)]">
        {live ? "חיוב אמיתי: הכרטיס יחויב ב-1 ש״ח." : "מצב בדיקה של Upay, בלי חיוב אמיתי."}
      </p>
      {error && <p role="alert" className="mt-1 text-[13px] text-[var(--adm-danger-ink)]">{error}</p>}
    </div>
  );
}

type OrderAction = (ref: string) => Promise<{ ok: boolean; error?: string }>;

/** פעולה על הזמנה בשני שלבים: לחיצה ואז אישור. */
function ConfirmButton({
  orderRef,
  label,
  question,
  yes,
  action,
  danger = false,
}: {
  orderRef: string;
  label: string;
  question: string;
  yes: string;
  action: OrderAction;
  danger?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!confirming) {
    return (
      <div>
        <button
          type="button"
          className={`underline ${danger ? "text-[var(--adm-danger)]" : ""}`}
          onClick={() => {
            setError(null);
            setConfirming(true);
          }}
        >
          {label}
        </button>
        {error && <p role="alert" className="mt-1 text-[13px] text-[var(--adm-danger-ink)]">{error}</p>}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px]">
      <span>{question}</span>
      <button
        type="button"
        disabled={pending}
        className={`rounded-full px-3 py-1 font-bold text-[var(--on-accent)] ${
          danger ? "bg-[var(--adm-danger)]" : "bg-[var(--adm-ink)]"
        }`}
        onClick={() =>
          start(async () => {
            const r = await action(orderRef).catch(() => ({ ok: false, error: "הפעולה נכשלה." }));
            if (!r.ok) setError(r.error ?? "הפעולה נכשלה.");
            setConfirming(false);
          })
        }
      >
        {pending ? "רגע..." : yes}
      </button>
      <button type="button" className="underline" onClick={() => setConfirming(false)}>חזרה</button>
    </div>
  );
}

/** אישור ידני, אחרי שבודקים בחשבון Upay שהכסף התקבל. */
export function ApproveOrderButton({ orderRef, amount }: { orderRef: string; amount: string }) {
  return (
    <ConfirmButton
      orderRef={orderRef}
      label="אישור תשלום"
      question={`ראית ב-Upay תשלום של ${amount}?`}
      yes="כן, לאשר"
      action={approveUpgradeOrder}
    />
  );
}

/** ביטול שדרוג שאין לו תשלום אמיתי. לא מחזיר כסף: זיכוי עושים ב-Upay. */
export function CancelOrderButton({ orderRef }: { orderRef: string }) {
  return (
    <ConfirmButton
      orderRef={orderRef}
      label="ביטול שדרוג"
      question="לבטל את השדרוג? הספירה תחזור להיות רגילה, ואם עברו 3 חודשים מהאירוע היא תימחק בלילה הקרוב. זיכוי כספי עושים בנפרד ב-Upay."
      yes="כן, לבטל"
      action={cancelUpgradeOrder}
      danger
    />
  );
}
