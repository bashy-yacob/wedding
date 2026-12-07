"use client";

import { useRouter } from "next/navigation";

/** בחירת חודש מתוך רשימה — מעבר מיידי לכתובת של החודש. */
export function MonthSelect({
  path,
  months,
  value,
  params = {},
}: {
  path: string;
  months: { ym: string; label: string }[];
  value?: string;
  params?: Record<string, string | undefined>;
}) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">בחירת חודש</span>
      <select
        value={value ?? ""}
        onChange={(e) => {
          const q = new URLSearchParams();
          for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
          if (e.target.value) q.set("month", e.target.value);
          router.push(`${path}?${q}`);
        }}
        className="admin-card rounded-full px-3.5 py-2 text-[15px] text-[var(--text)]"
      >
        <option value="">חודש אחר...</option>
        {months.map((m) => (
          <option key={m.ym} value={m.ym}>
            {m.label}
          </option>
        ))}
      </select>
    </label>
  );
}
