"use client";

import { useActionState } from "react";
import { Refresh } from "@/components/Ornaments";
import { syncTrafficNow, type SyncTrafficState } from "../actions";

/** משיכת 30 הימים האחרונים מ-Vercel Web Analytics (גם למילוי ראשוני). */
export function SyncTrafficButton() {
  const [state, action, pending] = useActionState<SyncTrafficState, FormData>(syncTrafficNow, {});
  return (
    <form action={action} className="flex flex-col items-start gap-2">
      <button type="submit" className="admin-btn" data-variant="ghost" disabled={pending}>
        <Refresh className="h-[18px] w-[18px]" />
        {pending ? "מושכת נתונים..." : "משיכת 30 ימים אחרונים"}
      </button>
      {state.done && (
        <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "" : "text-[var(--adm-danger-ink)]"}`}>
          {state.ok ? `עודכנו ${state.days} ימים.` : `המשיכה נכשלה: ${state.error}`}
        </p>
      )}
    </form>
  );
}
