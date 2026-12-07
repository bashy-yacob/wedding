"use client";

import { useState, useTransition } from "react";
import { Trash } from "@/components/Ornaments";
import { deleteBlessing } from "../actions";

/** מחיקת ברכה אחת, בשני שלבים (לחיצה ואז אישור). */
export function DeleteBlessingButton({ id, author }: { id: string; author: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (confirming) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-[var(--adm-danger-ink)]">למחוק את הברכה של {author}?</span>
        <button
          type="button"
          disabled={pending}
          className="rounded-full bg-[var(--adm-danger)] px-3 py-1 font-bold text-[var(--on-accent)]"
          onClick={() =>
            startTransition(async () => {
              const r = await deleteBlessing(id);
              if (!r.ok) {
                setError(r.error ?? "המחיקה נכשלה.");
                setConfirming(false);
              }
            })
          }
        >
          {pending ? "מוחקת..." : "כן, למחוק"}
        </button>
        <button type="button" className="underline" onClick={() => setConfirming(false)}>
          ביטול
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        className="mt-2 inline-flex items-center gap-1 text-[13px] text-[var(--adm-danger)] hover:underline"
        onClick={() => {
          setError(null);
          setConfirming(true);
        }}
      >
        <Trash className="h-3.5 w-3.5" />
        מחיקת הברכה
      </button>
      {error && (
        <p role="alert" className="mt-1 text-[13px] text-[var(--adm-danger-ink)]">
          {error}
        </p>
      )}
    </>
  );
}
