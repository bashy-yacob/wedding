import type { Metadata } from "next";
import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { getAdminPassword, isAdmin } from "@/lib/admin-auth";
import { LoginForm } from "./LoginForm";
import { logout } from "./actions";

// ============================================================================
// /admin — דף פרטי: כמה לחצו על הבאנרים, על איזה באנר, ולפי ימים.
// הנתונים נאספים אצלנו (AdSlot → log_ad_click), ולכן הם אינדיקציה בלבד;
// הספירה הקובעת לתשלום היא זו שבחשבון איזיקליק.
// ============================================================================

export const metadata: Metadata = {
  title: "ניהול — לחיצות על באנרים",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const PRICE_PER_CLICK = 0.75; // ש"ח
const RANGES = [7, 30, 90] as const;

const SLOT_LABELS: Record<string, string> = {
  story: "דף הבית (באנר צד)",
  header: "דף הספירה (הידר)",
  sidebar: "סיידבר",
};

type StatRow = {
  day: string; // YYYY-MM-DD (שעון ישראל)
  slot: string;
  campaign_id: string;
  image_url: string | null;
  clicks: number;
};

function todayInIsrael(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

// רשימת ימים מהיום אחורה (כולל ימים בלי לחיצות)
function lastDays(n: number): string[] {
  const [y, m, d] = todayInIsrael().split("-").map(Number);
  const base = Date.UTC(y, m - 1, d);
  return Array.from({ length: n }, (_, i) =>
    new Date(base - i * 86_400_000).toISOString().slice(0, 10),
  );
}

function formatDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("he-IL", {
    weekday: "short",
    day: "numeric",
    month: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

const shekel = (n: number) =>
  new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS" }).format(n);

type StatsError = { error: string };

async function getStats(days: number): Promise<StatRow[] | StatsError> {
  try {
    const supabase = createServerClient();
    const { data, error } = await supabase.rpc("get_ad_click_stats", {
      p_password: getAdminPassword(),
      p_days: days,
    });
    if (error) {
      return { error: [error.code, error.message, error.hint].filter(Boolean).join(" · ") };
    }
    return ((data as StatRow[]) ?? []).map((r) => ({ ...r, clicks: Number(r.clicks) }));
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  if (!(await isAdmin())) {
    return (
      <main data-theme="classic" className="bg-animated flex min-h-screen items-center px-6 py-16">
        <LoginForm />
      </main>
    );
  }

  const { days: daysParam } = await searchParams;
  const days = RANGES.find((r) => String(r) === daysParam) ?? 30;
  const stats = await getStats(days);

  return (
    <main data-theme="classic" className="bg-animated min-h-screen px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">לחיצות על באנרים</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              ספירה פנימית של האתר. הספירה הקובעת לתשלום היא זו שבחשבון איזיקליק.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <nav className="surface-card flex rounded-full p-1 text-sm" aria-label="טווח ימים">
              {RANGES.map((r) => (
                <Link
                  key={r}
                  href={`/admin?days=${r}`}
                  className={`rounded-full px-4 py-1.5 transition ${
                    r === days
                      ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
                      : "hover:bg-[var(--accent-soft)]"
                  }`}
                >
                  {r} ימים
                </Link>
              ))}
            </nav>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-full px-4 py-2 text-sm text-[var(--muted)] transition hover:text-[var(--accent)]"
              >
                יציאה
              </button>
            </form>
          </div>
        </header>

        {"error" in stats ? (
          <div className="surface-card rounded-2xl p-6 text-center">
            <p className="font-semibold">לא הצלחנו לטעון את הנתונים.</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              ודאי שהמיגרציה 0010_ad_clicks.sql רצה ב-Supabase, ושהסיסמה שנקבעה שם
              (set_admin_password) זהה ל-ADMIN_PASSWORD ב-Vercel.
            </p>
            <p
              dir="ltr"
              className="mt-3 break-words rounded-lg bg-[var(--accent-soft)] px-3 py-2 font-mono text-xs"
            >
              {stats.error}
            </p>
          </div>
        ) : (
          <Dashboard rows={stats} days={days} />
        )}
      </div>
    </main>
  );
}

function Dashboard({ rows, days }: { rows: StatRow[]; days: number }) {
  const today = todayInIsrael();
  const week = new Set(lastDays(7));

  const total = rows.reduce((s, r) => s + r.clicks, 0);
  const todayClicks = rows.filter((r) => r.day === today).reduce((s, r) => s + r.clicks, 0);
  const weekClicks = rows.filter((r) => week.has(r.day)).reduce((s, r) => s + r.clicks, 0);

  // לפי באנר (קמפיין)
  const banners = new Map<
    string,
    { image: string | null; clicks: number; slots: Map<string, number>; last: string }
  >();
  for (const r of rows) {
    const b = banners.get(r.campaign_id) ?? {
      image: r.image_url,
      clicks: 0,
      slots: new Map<string, number>(),
      last: r.day,
    };
    b.clicks += r.clicks;
    b.image ??= r.image_url;
    b.slots.set(r.slot, (b.slots.get(r.slot) ?? 0) + r.clicks);
    if (r.day > b.last) b.last = r.day;
    banners.set(r.campaign_id, b);
  }
  const bannerList = [...banners.entries()].sort((a, b) => b[1].clicks - a[1].clicks);

  // לפי יום
  const byDay = new Map<string, { total: number; slots: Map<string, number> }>();
  for (const r of rows) {
    const d = byDay.get(r.day) ?? { total: 0, slots: new Map<string, number>() };
    d.total += r.clicks;
    d.slots.set(r.slot, (d.slots.get(r.slot) ?? 0) + r.clicks);
    byDay.set(r.day, d);
  }
  const dayList = lastDays(days);
  const maxDay = Math.max(1, ...dayList.map((d) => byDay.get(d)?.total ?? 0));

  return (
    <>
      {/* סיכום */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="היום" value={todayClicks} />
        <Stat label="7 ימים אחרונים" value={weekClicks} />
        <Stat label={`${days} ימים`} value={total} />
        <Stat label="הכנסה משוערת" value={shekel(total * PRICE_PER_CLICK)} hint="לפי 0.75 ש״ח ללחיצה" />
      </section>

      {/* לפי באנר */}
      <section className="mt-10">
        <h2 className="font-display mb-4 text-xl font-bold">לפי באנר</h2>
        {bannerList.length === 0 ? (
          <Empty />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {bannerList.map(([id, b]) => (
              <li key={id} className="surface-card flex gap-4 rounded-2xl p-3">
                {b.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={b.image}
                    alt=""
                    className="h-24 w-24 shrink-0 rounded-xl bg-[var(--accent-soft)] object-contain"
                  />
                ) : (
                  <div className="h-24 w-24 shrink-0 rounded-xl bg-[var(--accent-soft)]" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-2xl font-bold">
                    {b.clicks}
                    <span className="mr-1 text-sm font-normal text-[var(--muted)]">לחיצות</span>
                  </p>
                  <p className="text-xs text-[var(--muted)]">קמפיין {id}</p>
                  <ul className="mt-1.5 space-y-0.5 text-xs">
                    {[...b.slots.entries()].map(([slot, n]) => (
                      <li key={slot}>
                        {SLOT_LABELS[slot] ?? slot}: <b>{n}</b>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    לחיצה אחרונה: {formatDay(b.last)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* לפי יום */}
      <section className="mt-10">
        <h2 className="font-display mb-4 text-xl font-bold">לפי ימים</h2>
        <div className="surface-card overflow-hidden rounded-2xl">
          <table className="w-full text-sm">
            <thead className="text-right text-xs text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">יום</th>
                <th className="px-4 py-3 font-medium">לחיצות</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">פירוט</th>
                <th className="w-2/5 px-4 py-3" aria-hidden />
              </tr>
            </thead>
            <tbody>
              {dayList.map((d) => {
                const info = byDay.get(d);
                const n = info?.total ?? 0;
                return (
                  <tr key={d} className="border-t border-[var(--accent-soft)]">
                    <td className="whitespace-nowrap px-4 py-2">
                      {formatDay(d)}
                      {d === today && <span className="mr-1 text-xs text-[var(--accent)]">(היום)</span>}
                    </td>
                    <td className="px-4 py-2 font-semibold">{n}</td>
                    <td className="hidden px-4 py-2 text-xs text-[var(--muted)] sm:table-cell">
                      {info
                        ? [...info.slots.entries()]
                            .map(([slot, c]) => `${SLOT_LABELS[slot] ?? slot}: ${c}`)
                            .join(" · ")
                        : ""}
                    </td>
                    <td className="px-4 py-2">
                      <div
                        className="h-2 rounded-full bg-[var(--accent)]"
                        style={{ width: `${(n / maxDay) * 100}%`, minWidth: n ? 4 : 0 }}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="surface-card rounded-2xl p-4 text-center">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="font-display mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-[var(--muted)]">{hint}</p>}
    </div>
  );
}

function Empty() {
  return (
    <div className="surface-card rounded-2xl p-6 text-center text-sm text-[var(--muted)]">
      עוד אין לחיצות בטווח הזה.
    </div>
  );
}
