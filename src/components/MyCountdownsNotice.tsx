"use client";

import { useEffect, useState } from "react";
import { Pencil, LinkIcon } from "@/components/Ornaments";
import { toHebrewDateString } from "@/lib/hebcal";
import {
  forgetCountdown,
  readMyCountdowns,
  visibleEntries,
  type MyCountdown,
} from "@/lib/my-countdowns";

// ============================================================================
// "כבר יצרתם ספירה" — בראש דף היצירה, רק בדפדפן שבו נוצרה (או נערכה) ספירה.
// מטרה: מי שרוצה לשנות עיצוב או איבד את קישור העריכה יחזור לספירה הקיימת
// במקום ליצור עוד אחת. הכול מקומי במכשיר; "לא שלי" מסיר מהרשימה.
// ============================================================================

function todayLocal(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

export function MyCountdownsNotice() {
  const [items, setItems] = useState<MyCountdown[]>([]);

  useEffect(() => {
    setItems(visibleEntries(readMyCountdowns(), todayLocal()).slice(0, 3));
  }, []);

  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby="my-countdowns-title"
      className="mb-8 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-5"
    >
      <h2 id="my-countdowns-title" className="font-display text-lg font-bold">
        {items.length === 1 ? "כבר יצרתם כאן ספירה" : "כבר יצרתם כאן ספירות"}
      </h2>
      <p className="mt-0.5 text-sm text-[var(--muted)]">
        רוצים לשנות עיצוב, צבע או פרטים? אפשר לערוך את הספירה הקיימת. הקישור ששלחתם נשאר אותו קישור.
      </p>

      <ul className="mt-4 space-y-2.5">
        {items.map((c) => (
          <li
            key={c.slug}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-[var(--accent)]/5 px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{c.names}</p>
              <p className="text-xs text-[var(--muted)]">
                {c.eventType} · {safeHebrewDate(c.date)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/c/${c.slug}/edit?token=${encodeURIComponent(c.token)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] transition hover:opacity-90"
              >
                <Pencil className="h-4 w-4" />
                לעריכה
              </a>
              <a
                href={`/c/${c.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-[var(--accent)] hover:underline"
              >
                <LinkIcon className="h-4 w-4" />
                לצפייה
              </a>
              <button
                type="button"
                onClick={() => {
                  forgetCountdown(c.slug);
                  setItems((prev) => prev.filter((x) => x.slug !== c.slug));
                }}
                className="px-2 py-2 text-xs text-[var(--muted)] underline"
                aria-label={`להסיר את ${c.names} מהרשימה במכשיר הזה`}
              >
                לא שלי, להסיר
              </button>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-[var(--muted)]">רוצים ספירה חדשה לאירוע אחר? ממשיכים בטופס למטה.</p>
    </section>
  );
}

function safeHebrewDate(date: string): string {
  try {
    return toHebrewDateString(date);
  } catch {
    return date;
  }
}
