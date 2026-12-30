"use client";

import { useState, useTransition } from "react";
import { approveBlessings, rejectBlessing, setBlessingApproval } from "@/app/c/[slug]/approval-actions";
import { Check, Trash } from "@/components/Ornaments";
import type { PendingBlessing } from "@/lib/blessing-approval";

// ============================================================================
// אישור ברכות, בעמוד העריכה של ספירה משודרגת: מתג, ורשימת הברכות שמחכות.
// ברכות ממתינות מוצגות גם כשהמתג כבוי, כי הן לא עולות לקיר מעצמן.
// ============================================================================

const ERROR = "לא הצלחנו לשמור. נסו שוב.";

export function BlessingApproval({
  slug,
  token,
  enabled: initialEnabled,
  pending: initialPending,
  canEnable,
}: {
  slug: string;
  token: string;
  enabled: boolean;
  pending: PendingBlessing[];
  /** ספירה משודרגת עם קיר ברכות פעיל. אחרת מוצגת רק הרשימה, בלי המתג */
  canEnable: boolean;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [items, setItems] = useState(initialPending);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [busy, start] = useTransition();

  const run = (action: () => Promise<{ ok: boolean }>, done: () => void) =>
    start(async () => {
      const r = await action().catch(() => ({ ok: false }));
      setError(!r.ok);
      if (r.ok) done();
    });

  const approve = (ids: string[]) =>
    run(
      () => approveBlessings(slug, token, ids),
      () => setItems((list) => list.filter((b) => !ids.includes(b.id))),
    );

  return (
    <section
      id="approve"
      aria-labelledby="approve-title"
      className="mx-auto mb-6 max-w-2xl scroll-mt-6 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-5 text-[var(--text)]"
    >
      <h2 id="approve-title" className="font-display text-xl font-bold">אישור ברכות</h2>

      {canEnable && (
        <label className="mt-2 flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            role="switch"
            checked={enabled}
            disabled={busy}
            onChange={(e) => {
              const next = e.target.checked;
              run(() => setBlessingApproval(token, next), () => setEnabled(next));
            }}
            className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
          />
          <span>
            <span className="block font-semibold">לאשר ברכות לפני שהן עולות</span>
            <span className="block text-sm text-[var(--muted)]">
              {enabled
                ? "כל ברכה חדשה מחכה כאן עד שתאשרו אותה. כדאי להיכנס לבדוק מדי פעם."
                : "כבוי: ברכות עולות לקיר מיד."}
            </span>
          </span>
        </label>
      )}

      {items.length > 0 ? (
        <div className="mt-4 border-t border-[var(--accent)]/25 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">
              {items.length === 1 ? "ברכה אחת מחכה לאישור" : `${items.length} ברכות מחכות לאישור`}
            </p>
            {items.length > 1 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => approve(items.map((b) => b.id))}
                className="rounded-full border border-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)] disabled:opacity-50"
              >
                לאשר את כולן
              </button>
            )}
          </div>
          <ul className="mt-3 flex flex-col gap-3">
            {items.map((b) => (
              <li key={b.id} className="rounded-xl border border-[var(--accent)]/30 px-4 py-3">
                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{b.message}</p>
                <p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">{b.author_name}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                  {deleting === b.id ? (
                    <>
                      <span>למחוק? אי אפשר לשחזר.</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          run(
                            () => rejectBlessing(token, b.id),
                            () => {
                              setItems((list) => list.filter((x) => x.id !== b.id));
                              setDeleting(null);
                            },
                          )
                        }
                        className="rounded-full bg-red-700 px-4 py-1.5 font-semibold text-white disabled:opacity-50"
                      >
                        כן, למחוק
                      </button>
                      <button type="button" className="underline" onClick={() => setDeleting(null)}>
                        ביטול
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => approve([b.id])}
                        aria-label={`אישור הברכה של ${b.author_name}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 font-semibold text-[var(--on-accent)] transition hover:opacity-90 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                        אישור
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeleting(b.id)}
                        aria-label={`מחיקת הברכה של ${b.author_name}`}
                        className="inline-flex items-center gap-1.5 px-2 py-1.5 text-[var(--muted)] hover:text-red-700"
                      >
                        <Trash className="h-4 w-4" />
                        מחיקה
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        enabled && <p className="mt-3 text-sm text-[var(--muted)]">אין כרגע ברכות שמחכות.</p>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-red-700">{ERROR}</p>}
    </section>
  );
}
