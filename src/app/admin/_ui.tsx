import Link from "next/link";
import {
  ADMIN_RANGES,
  MONTHS_BACK,
  formatDayMonth,
  monthLabel,
  num,
  recentMonths,
  todayInIsrael,
  type Period,
} from "@/lib/admin-range";
import { MonthSelect } from "./MonthSelect";

// ============================================================================
// _ui.tsx — רכיבי תצוגה משותפים ללשוניות דף הניהול (Server Components).
// צבעים רק דרך משתני CSS (ערכת classic + admin.css).
// ============================================================================

export function PageHeader({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl font-bold">{title}</h1>
        {sub && <p className="mt-1 text-sm text-[var(--adm-muted)]">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** בורר טווח זמן; שומר על שאר הפרמטרים בכתובת. */
export function RangePicker({
  path,
  days,
  params = {},
}: {
  path: string;
  days: number;
  params?: Record<string, string | undefined>;
}) {
  return (
    <nav aria-label="טווח זמן" className="admin-card flex gap-1 rounded-full p-1 text-sm">
      {ADMIN_RANGES.map((r) => {
        const q = new URLSearchParams();
        for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
        q.set("days", String(r.days));
        const active = r.days === days;
        return (
          <Link
            key={r.days}
            href={`${path}?${q}`}
            aria-current={active ? "true" : undefined}
            className={`rounded-full px-3.5 py-1.5 transition ${
              active
                ? "bg-[var(--adm-ink)] font-bold text-[var(--on-accent)]"
                : "hover:bg-[var(--accent-soft)]"
            }`}
          >
            {r.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * בורר תקופה עם חודשים קלנדריים: ימים אחרונים, "החודש", "חודש קודם",
 * ובחירה של חודש אחר. שומר על שאר הפרמטרים בכתובת.
 */
export function PeriodPicker({
  path,
  period,
  daysParam,
  params = {},
}: {
  path: string;
  period: Period;
  daysParam?: number;
  params?: Record<string, string | undefined>;
}) {
  const today = todayInIsrael();
  const months = recentMonths(MONTHS_BACK, today);
  const [thisMonth, lastMonth, ...older] = months;

  const href = (extra: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    for (const [k, v] of Object.entries(extra)) q.set(k, v);
    return `${path}?${q}`;
  };

  const pill = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 transition ${
      active ? "bg-[var(--adm-ink)] font-bold text-[var(--on-accent)]" : "hover:bg-[var(--accent-soft)]"
    }`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <nav aria-label="לפי חודש" className="admin-card flex gap-1 rounded-full p-1 text-sm">
        <Link href={href({ month: "this" })} aria-current={period.month === thisMonth ? "true" : undefined} className={pill(period.month === thisMonth)}>
          החודש
        </Link>
        <Link href={href({ month: "prev" })} aria-current={period.month === lastMonth ? "true" : undefined} className={pill(period.month === lastMonth)}>
          חודש קודם
        </Link>
      </nav>
      <MonthSelect
        path={path}
        params={params}
        value={period.month && older.includes(period.month) ? period.month : undefined}
        months={older.map((ym) => ({ ym, label: monthLabel(ym) }))}
      />
      <nav aria-label="ימים אחרונים" className="admin-card flex gap-1 rounded-full p-1 text-sm">
        {ADMIN_RANGES.map((r) => {
          const active = !period.month && r.days === daysParam;
          return (
            <Link key={r.days} href={href({ days: String(r.days) })} aria-current={active ? "true" : undefined} className={pill(active)}>
              {r.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** שינוי מהתקופה הקודמת — חץ ומילה, לא רק צבע. */
export function Change({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-[var(--adm-muted)]">אין נתון להשוואה</span>;
  if (pct === 0) return <span className="text-[var(--adm-muted)]">ללא שינוי</span>;
  const up = pct > 0;
  return (
    <span className={up ? "text-[var(--adm-ok)]" : "text-[var(--adm-danger)]"}>
      <span aria-hidden>{up ? "▲" : "▼"}</span> {up ? "עלייה" : "ירידה"} של {Math.abs(pct)}%
    </span>
  );
}

/** שינוי בקצרה, לטבלאות ולכרטיסים קטנים. */
export function ChangeShort({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-[var(--adm-muted)]">חדש</span>;
  if (pct === 0) return <span className="text-[var(--adm-muted)]">ללא שינוי</span>;
  return (
    <span className={pct > 0 ? "text-[var(--adm-ok)]" : "text-[var(--adm-danger)]"}>
      <span aria-hidden>{pct > 0 ? "▲" : "▼"}</span> {Math.abs(pct)}%
    </span>
  );
}

export function StatCard({
  label,
  value,
  pct,
  sub,
  highlight = false,
  tone,
}: {
  label: string;
  value: React.ReactNode;
  pct?: number | null;
  sub?: React.ReactNode;
  highlight?: boolean;
  tone?: "danger";
}) {
  return (
    <div
      className={`admin-card px-5 py-4 ${highlight ? "border-2 border-[var(--adm-ink)]" : ""}`}
    >
      <p className="text-sm text-[var(--adm-muted)]">{label}</p>
      <p
        className={`mt-1 text-3xl font-bold tabular-nums ${
          tone === "danger" ? "text-[var(--adm-danger)]" : ""
        }`}
      >
        {value}
      </p>
      {(pct !== undefined || sub) && (
        <p className="mt-1 text-[13px]">
          {pct !== undefined && <Change pct={pct} />}
          {pct !== undefined && sub && <span className="text-[var(--adm-muted)]"> · </span>}
          {sub && <span className="text-[var(--adm-muted)]">{sub}</span>}
        </p>
      )}
    </div>
  );
}

export function Section({
  title,
  sub,
  children,
  className = "",
}: {
  title: string;
  sub?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`admin-card p-5 ${className}`}>
      <h2 className="font-display text-[22px] font-bold">{title}</h2>
      {sub && <p className="mt-0.5 text-[13px] text-[var(--adm-muted)]">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** רשימה עם פס אופקי לכל פריט, ממוינת מהגדול לקטן. */
export function BarList({
  items,
  tone = "accent",
  empty = "אין נתונים בטווח הזה.",
}: {
  items: { label: string; value: number; hint?: string }[];
  tone?: "accent" | "text";
  empty?: string;
}) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...sorted.map((i) => i.value));
  if (sorted.every((i) => i.value === 0)) {
    return <p className="text-sm text-[var(--adm-muted)]">{empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {sorted.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between gap-3 text-[15px]">
            <span>
              {i.label}
              {i.hint && <span className="mr-1.5 text-xs text-[var(--adm-muted)]">{i.hint}</span>}
            </span>
            <b className="tabular-nums">{num(i.value)}</b>
          </div>
          <div className="mt-1.5 h-2 rounded bg-[var(--adm-line-soft)]">
            <div
              className={`h-2 rounded ${tone === "accent" ? "bg-[var(--accent)]" : "bg-[var(--text)]"}`}
              style={{ width: `${(i.value / max) * 100}%`, minWidth: i.value ? 4 : 0 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export type ChartSeries = {
  label: string;
  values: number[]; // מהישן לחדש, באורך של days
  tone: "text" | "accent";
  axis?: "left" | "right";
};

/**
 * גרף קו ליום, עד שתי סדרות עם סקאלות נפרדות (שמאל/ימין). ציר הזמן משמאל
 * לימין, כמו בשאר הגרפים באתר (dir="ltr").
 */
export function LineChart({
  days,
  series,
  height = 200,
  ariaLabel,
}: {
  days: string[]; // מהישן לחדש
  series: ChartSeries[];
  height?: number;
  ariaLabel: string;
}) {
  const W = 1000;
  const n = days.length;
  const maxOf = (axis: "left" | "right") =>
    niceMax(Math.max(1, ...series.filter((s) => (s.axis ?? "left") === axis).flatMap((s) => s.values)));
  const maxL = maxOf("left");
  const maxR = maxOf("right");
  const hasRight = series.some((s) => s.axis === "right");

  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number, axis: "left" | "right") =>
    height - (v / (axis === "left" ? maxL : maxR)) * height;

  const ticks = pickTicks(n, 5);

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4 text-[13px]">
        {series.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={`inline-block h-[3px] w-4 rounded ${
                s.tone === "text" ? "bg-[var(--text)]" : "bg-[var(--accent)]"
              }`}
            />
            {s.label}
            {hasRight && <span className="text-[var(--adm-muted)]">({s.axis === "right" ? "סקאלה ימנית" : "סקאלה שמאלית"})</span>}
          </span>
        ))}
      </div>
      <div dir="ltr" className="flex gap-2.5">
        <Axis max={maxL} height={height} />
        <div className="relative flex-1 border-b border-[var(--adm-line)]" style={{ height }}>
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-[var(--adm-line-soft)]" />
          <svg
            viewBox={`0 0 ${W} ${height}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label={ariaLabel}
          >
            {series.map((s) => (
              <polyline
                key={s.label}
                fill="none"
                stroke={s.tone === "text" ? "var(--text)" : "var(--accent)"}
                strokeWidth={s.tone === "text" ? 2.5 : 2}
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                points={s.values.map((v, i) => `${x(i)},${y(v, s.axis ?? "left")}`).join(" ")}
              />
            ))}
          </svg>
        </div>
        {hasRight && <Axis max={maxR} height={height} tone="accent" />}
      </div>
      <div dir="ltr" className="mt-1.5 flex justify-between text-xs text-[var(--adm-muted)]" style={{ marginLeft: 42, marginRight: hasRight ? 42 : 0 }}>
        {ticks.map((i) => (
          <span key={i}>{i === n - 1 ? "היום" : formatDayMonth(days[i])}</span>
        ))}
      </div>
    </div>
  );
}

function Axis({ max, height, tone }: { max: number; height: number; tone?: "accent" }) {
  return (
    <div
      className={`flex w-8 flex-col justify-between text-right text-xs tabular-nums ${
        tone === "accent" ? "text-[var(--adm-ink)]" : "text-[var(--adm-muted)]"
      }`}
      style={{ height }}
    >
      <span>{num(max)}</span>
      <span>{num(Math.round(max / 2))}</span>
      <span>0</span>
    </div>
  );
}

function niceMax(v: number): number {
  const mag = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * mag >= v) return m * mag;
  return 10 * mag;
}

function pickTicks(n: number, count: number): number[] {
  if (n <= count) return Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: count }, (_, i) => Math.round((i * (n - 1)) / (count - 1)));
}

/** גרף עמודות פשוט (לפי יום או לפי שעה). highlight = אינדקס להדגשה. */
export function BarChart({
  values,
  labels,
  highlight,
  height = 140,
  ariaLabel,
}: {
  values: number[];
  labels: (string | null)[];
  highlight?: number;
  height?: number;
  ariaLabel: string;
}) {
  const max = Math.max(1, ...values);
  return (
    <div role="img" aria-label={ariaLabel}>
      <div dir="ltr" className="flex items-end gap-[3px] border-b border-[var(--adm-line)]" style={{ height }}>
        {values.map((v, i) => (
          <div
            key={i}
            title={`${labels[i] ?? ""} ${v}`}
            className={`flex-1 rounded-t-[3px] ${
              i === highlight ? "bg-[var(--adm-ink)]" : "bg-[var(--accent)]"
            }`}
            style={{ height: `${(v / max) * 100}%`, minHeight: v ? 2 : 0 }}
          />
        ))}
      </div>
      <div dir="ltr" className="mt-1.5 flex gap-[3px] text-xs text-[var(--adm-muted)]">
        {labels.map((l, i) => (
          <span key={i} className="flex-1 text-center">
            {l ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ErrorBox({ error, hint }: { error: string; hint: string }) {
  return (
    <div className="admin-card p-5 text-center text-sm">
      <p className="font-semibold">לא הצלחנו לטעון את הנתונים.</p>
      <p className="mt-1 text-[var(--adm-muted)]">{hint}</p>
      <details className="mt-3">
        <summary className="cursor-pointer text-[var(--adm-muted)]">פרטים</summary>
        <p
          dir="ltr"
          className="mt-2 break-words rounded-lg bg-[var(--accent-soft)] px-3 py-2 font-mono text-xs"
        >
          {error}
        </p>
      </details>
    </div>
  );
}
