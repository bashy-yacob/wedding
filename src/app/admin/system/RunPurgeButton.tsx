"use client";

import { useActionState, useEffect, useState } from "react";
import { Refresh } from "@/components/Ornaments";
import { runPurgeNow, type RunPurgeState } from "../actions";

/**
 * "הרצת הניקוי עכשיו" — עם שלב אישור, כי המחיקה סופית.
 * dueCountdowns = כמה ספירות יימחקו (לפי מצב הניקוי שנטען עם הדף).
 */
export function RunPurgeButton({ dueCountdowns }: { dueCountdowns: number }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<RunPurgeState, FormData>(runPurgeNow, {});

  // כשמגיעה תוצאה — חוזרים לכפתור, כדי שאפשר יהיה להריץ שוב (עם אישור חדש).
  useEffect(() => setConfirming(false), [state]);

  if (confirming && !pending) {
    return (
      <form
        action={action}
        className="admin-card flex max-w-md flex-col gap-3 border-[var(--adm-danger-line)] p-4"
        role="alertdialog"
        aria-labelledby="purge-confirm-title"
      >
        <p id="purge-confirm-title" className="font-bold text-[var(--adm-danger-ink)]">
          {dueCountdowns > 0
            ? `${dueCountdowns} ספירות יימחקו עכשיו`
            : "אין כרגע ספירות למחיקה. הניקוי ינקה רק תמונות ולחיצות ישנות."}
        </p>
        {dueCountdowns > 0 && (
          <p className="text-sm">המחיקה כוללת את הברכות ואת תמונות ההזמנה, ואי אפשר לבטל אותה.</p>
        )}
        <div className="flex gap-2">
          <button type="submit" className="admin-btn" data-tone="danger">
            כן, להריץ
          </button>
          <button
            type="button"
            className="admin-btn"
            data-variant="ghost"
            onClick={() => setConfirming(false)}
          >
            ביטול
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        className="admin-btn"
        disabled={pending}
        onClick={() => setConfirming(true)}
      >
        <Refresh className="h-[18px] w-[18px]" />
        {pending ? "מריצה..." : "הרצת הניקוי עכשיו"}
      </button>
      {state.done && (
        <p role="status" className="text-sm">
          {state.ok
            ? `הניקוי הסתיים: נמחקו ${state.deleted ?? 0} ספירות ו-${state.removedImages ?? 0} תמונות.`
            : `הניקוי נכשל: ${state.error ?? "שגיאה לא ידועה"}`}
        </p>
      )}
      {!state.done && state.error && (
        <p role="alert" className="text-sm text-[var(--adm-danger-ink)]">
          {state.error}
        </p>
      )}
    </div>
  );
}
