"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Trash, LinkIcon } from "@/components/Ornaments";
import { deleteCountdowns } from "../actions";

export type CountdownRow = {
  id: string;
  slug: string;
  display_names: string;
  event_type: string;
  hebrewDate: string;
  gregorianDate: string;
  createdLabel: string;
  blessings: number;
  status: "upcoming" | "ended" | "due" | "kept";
  themeLabel: string;
  accent: string | null;
  blessingsHref: string;
  hasInvitation: boolean;
};

const STATUS = {
  upcoming: { label: "עתידית", tone: "ok" },
  ended: { label: "הסתיימה", tone: undefined },
  kept: { label: "משודרגת, נשמרת", tone: "ok" },
  due: { label: "ממתינה למחיקה", tone: "danger" },
} as const;

/** טבלת הספירות: בחירה, מחיקה של שורה אחת או של כמה, תמיד עם שלב אישור. */
export function CountdownsTable({ rows }: { rows: CountdownRow[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<CountdownRow[] | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const confirmBtn = useRef<HTMLButtonElement>(null);

  // חלון האישור צף בתחתית המסך (ולא בראש הטבלה, שיכול להיות מחוץ למסך
  // כשגוללים ברשימה ארוכה). מקבל פוקוס, ו-Escape סוגר אותו.
  useEffect(() => {
    if (!confirm) return;
    confirmBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) setConfirm(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirm, pending]);

  useEffect(() => {
    if (!message?.ok) return;
    const t = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(t);
  }, [message]);

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function runDelete(targets: CountdownRow[]) {
    startTransition(async () => {
      const r = await deleteCountdowns(targets.map((t) => t.id));
      setConfirm(null);
      if (r.ok) {
        setSelected(new Set());
        setMessage({ ok: true, text: `נמחקו ${r.deleted ?? 0} ספירות, כולל הברכות ותמונות ההזמנה.` });
      } else {
        setMessage({ ok: false, text: r.error ?? "המחיקה נכשלה." });
      }
    });
  }

  const selectedRows = rows.filter((r) => selected.has(r.id));
  const paidInConfirm = confirm?.filter((r) => r.status === "kept").length ?? 0;
  const blessingsInConfirm = confirm?.reduce((s, r) => s + r.blessings, 0) ?? 0;

  return (
    <div className="admin-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-right text-[13px] text-[var(--adm-muted)]">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="בחירת כל השורות בעמוד"
                  checked={allChecked}
                  onChange={() =>
                    setSelected(allChecked ? new Set() : new Set(rows.map((r) => r.id)))
                  }
                />
              </th>
              <th className="px-2 py-3 font-medium">שמות</th>
              <th className="px-2 py-3 font-medium">סוג</th>
              <th className="px-2 py-3 font-medium">תאריך האירוע</th>
              <th className="px-2 py-3 font-medium">ברכות</th>
              <th className="px-2 py-3 font-medium">עיצוב</th>
              <th className="px-2 py-3 font-medium">נוצרה</th>
              <th className="px-2 py-3 font-medium">מצב</th>
              <th className="px-4 py-3 font-medium">
                <span className="sr-only">פעולות</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const st = STATUS[r.status];
              return (
                <tr
                  key={r.id}
                  className={`border-t border-[var(--adm-line-soft)] ${
                    selected.has(r.id) ? "bg-[var(--accent-soft)]" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`בחירה: ${r.display_names}`}
                      checked={selected.has(r.id)}
                      onChange={() => toggle(r.id)}
                    />
                  </td>
                  <td className="px-2 py-3 font-medium">{r.display_names}</td>
                  <td className="px-2 py-3">{r.event_type}</td>
                  <td className="whitespace-nowrap px-2 py-3">
                    {r.hebrewDate}
                    <br />
                    <span className="text-xs text-[var(--adm-muted)]">{r.gregorianDate}</span>
                  </td>
                  <td className="px-2 py-3">
                    {r.blessings > 0 ? (
                      <Link href={r.blessingsHref} scroll={false} className="font-bold text-[var(--adm-ink)] underline">
                        {r.blessings}
                      </Link>
                    ) : (
                      <span className="text-[var(--adm-muted)]">0</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3">
                    {r.accent && (
                      <span
                        aria-hidden
                        className="ml-1.5 inline-block h-3 w-3 rounded-full border border-[var(--adm-line)] align-middle"
                        style={{ background: r.accent }}
                      />
                    )}
                    {r.themeLabel}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3 text-[var(--adm-muted)]">{r.createdLabel}</td>
                  <td className="px-2 py-3">
                    <span className="admin-chip" data-tone={st.tone}>
                      {st.label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[var(--adm-muted)]">
                    <a
                      href={`/c/${r.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`פתיחת הספירה של ${r.display_names} בלשונית חדשה`}
                      className="inline-flex p-1.5 hover:text-[var(--adm-ink)]"
                    >
                      <LinkIcon className="h-[18px] w-[18px]" />
                    </a>
                    <button
                      type="button"
                      aria-label={`מחיקת הספירה של ${r.display_names}`}
                      className="inline-flex p-1.5 hover:text-[var(--adm-danger)]"
                      onClick={() => {
                        setMessage(null);
                        setConfirm([r]);
                      }}
                    >
                      <Trash className="h-[18px] w-[18px]" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--adm-line-soft)] px-5 py-3 text-sm">
          <span>
            נבחרו <b>{selectedRows.length}</b>
          </span>
          <button
            type="button"
            className="admin-btn !px-4 !py-1.5 !text-sm"
            data-tone="danger"
            onClick={() => {
              setMessage(null);
              setConfirm(selectedRows);
            }}
          >
            <Trash className="h-4 w-4" />
            מחיקת המסומנות
          </button>
          <button type="button" className="text-[var(--adm-muted)] underline" onClick={() => setSelected(new Set())}>
            ניקוי הבחירה
          </button>
        </div>
      )}

      {/* חלון אישור והודעת תוצאה — צפים בתחתית המסך, ליד מקום הלחיצה */}
      {(confirm || message) && (
        <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
          {confirm ? (
            <div
              role="alertdialog"
              aria-labelledby="del-title"
              aria-describedby="del-desc"
              className="flex w-full max-w-2xl flex-wrap items-center gap-3 rounded-2xl border border-[var(--adm-danger-line)] bg-[var(--adm-danger-bg)] px-5 py-4 shadow-2xl"
            >
              <div className="min-w-[240px] flex-1">
                <p id="del-title" className="font-bold text-[var(--adm-danger-ink)]">
                  {confirm.length === 1
                    ? `למחוק את הספירה של ${confirm[0].display_names}?`
                    : `למחוק ${confirm.length} ספירות?`}
                </p>
                <p id="del-desc" className="mt-0.5 text-sm">
                  {paidInConfirm > 0 && (
                    <b>
                      {confirm.length === 1
                        ? "שימי לב: זו ספירה ששילמו עליה כדי שתישמר לתמיד. "
                        : `שימי לב: ${paidInConfirm} מהן ספירות ששילמו עליהן כדי שיישמרו לתמיד. `}
                    </b>
                  )}
                  {blessingsInConfirm > 0
                    ? `יימחקו גם ${blessingsInConfirm} ברכות ותמונות ההזמנה. `
                    : "תמונות ההזמנה יימחקו גם הן. "}
                  אי אפשר לבטל את זה.
                </p>
              </div>
              <button
                ref={confirmBtn}
                type="button"
                className="admin-btn"
                data-tone="danger"
                disabled={pending}
                onClick={() => runDelete(confirm)}
              >
                {pending ? "מוחקת..." : "כן, למחוק"}
              </button>
              <button
                type="button"
                className="admin-btn"
                data-variant="ghost"
                disabled={pending}
                onClick={() => setConfirm(null)}
              >
                ביטול
              </button>
            </div>
          ) : message ? (
            <p
              role={message.ok ? "status" : "alert"}
              className={`flex w-full max-w-2xl items-center justify-between gap-3 rounded-2xl border px-5 py-3 text-sm shadow-2xl ${
                message.ok
                  ? "border-[var(--adm-line)] bg-[var(--adm-ok-bg)] text-[var(--adm-ok)]"
                  : "border-[var(--adm-danger-line)] bg-[var(--adm-danger-bg)] text-[var(--adm-danger-ink)]"
              }`}
            >
              {message.text}
              <button type="button" className="underline" onClick={() => setMessage(null)}>
                סגירה
              </button>
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
