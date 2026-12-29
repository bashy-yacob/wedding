"use client";

import { useState, useTransition } from "react";
import { submitUpayForm } from "@/lib/upay-submit";
import { approveUpgradeOrder, startTestPayment } from "../actions";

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

/** אישור ידני בשני שלבים, אחרי שבודקים בחשבון Upay שהכסף התקבל. */
export function ApproveOrderButton({ orderRef, amount }: { orderRef: string; amount: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!confirming) {
    return (
      <>
        <button type="button" className="underline" onClick={() => setConfirming(true)}>
          אישור תשלום
        </button>
        {error && <p role="alert" className="mt-1 text-[13px] text-[var(--adm-danger-ink)]">{error}</p>}
      </>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px]">
      <span>ראית ב-Upay תשלום של {amount}?</span>
      <button
        type="button"
        disabled={pending}
        className="rounded-full bg-[var(--adm-ink)] px-3 py-1 font-bold text-[var(--on-accent)]"
        onClick={() =>
          start(async () => {
            const r = await approveUpgradeOrder(orderRef).catch(() => ({ ok: false, error: "האישור נכשל." }));
            if (!r.ok) setError(r.error ?? "האישור נכשל.");
            setConfirming(false);
          })
        }
      >
        {pending ? "מאשרים..." : "כן, לאשר"}
      </button>
      <button type="button" className="underline" onClick={() => setConfirming(false)}>ביטול</button>
    </div>
  );
}
