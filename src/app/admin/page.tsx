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
  title: "ניהול האתר",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const PRICE_PER_CLICK = 0.75; // ש"ח
const RANGES = [7, 30, 90] as const;

const SLOT_LABELS: Record<string, string> = {
  story: "דף הבית (באנר צד)",
  header: "דף הספירה (הידר)",
  "wallpaper-side": "מדריך הרקע (באנר צד)",
  sidebar: "דף היצירה (ריבוע)",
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

type SiteStats = {
  total_countdowns: number;
  upcoming_countdowns: number;
  ended_countdowns: number;
  due_for_deletion: number;
  created_last_7_days: number;
  created_last_30_days: number;
  total_blessings: number;
};

async function getSiteStats(): Promise<SiteStats | StatsError> {
  try {
    const { data, error } = await createServerClient().rpc("get_site_stats", {
      p_password: getAdminPassword(),
    });
    if (error) {
      return { error: [error.code, error.message, error.hint].filter(Boolean).join(" · ") };
    }
    const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
    if (!row) return { error: "no data" };
    return Object.fromEntries(
      Object.entries(row).map(([k, v]) => [k, Number(v)]),
    ) as unknown as SiteStats;
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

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

type HourRow = { hour: number; slot: string; clicks: number };
type RecentClick = { clicked_at: string; slot: string };

function rpcError(error: { code?: string; message: string; hint?: string }): StatsError {
  return { error: [error.code, error.message, error.hint].filter(Boolean).join(" · ") };
}

async function getHours(days: number): Promise<HourRow[] | StatsError> {
  try {
    const { data, error } = await createServerClient().rpc("get_ad_click_hours", {
      p_password: getAdminPassword(),
      p_days: days,
    });
    if (error) return rpcError(error);
    return ((data as HourRow[]) ?? []).map((r) => ({
      hour: Number(r.hour),
      slot: r.slot,
      clicks: Number(r.clicks),
    }));
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

async function getRecent(): Promise<RecentClick[] | StatsError> {
  try {
    const { data, error } = await createServerClient().rpc("get_recent_ad_clicks", {
      p_password: getAdminPassword(),
      p_limit: 100,
    });
    if (error) return rpcError(error);
    return (data as RecentClick[]) ?? [];
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

function formatClickTime(iso: string): string {
  return new Intl.DateTimeFormat("he-IL", {
    weekday: "short",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Jerusalem",
  }).format(new Date(iso));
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
  const [stats, site, hours, recent] = await Promise.all([
    getStats(days),
    getSiteStats(),
    getHours(days),
    getRecent(),
  ]);

  return (
    <main data-theme="classic" className="bg-animated min-h-screen px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">ניהול האתר</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">ספירות באתר ולחיצות על באנרים</p>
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

        {/* ספירות באתר */}
        <section className="mb-10">
          <h2 className="font-display mb-4 text-xl font-bold">ספירות באתר</h2>
          {"error" in site ? (
            <div className="surface-card rounded-2xl p-5 text-center text-sm">
              <p className="font-semibold">לא הצלחנו לטעון את מספר הספירות.</p>
              <p className="mt-1 text-[var(--muted)]">
                ודאי שהמיגרציה 0012_retention.sql רצה ב-Supabase.
              </p>
              <p
                dir="ltr"
                className="mt-3 break-words rounded-lg bg-[var(--accent-soft)] px-3 py-2 font-mono text-xs"
              >
                {site.error}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="סה״כ ספירות" value={site.total_countdowns} />
              <Stat label="אירועים שעוד לא היו" value={site.upcoming_countdowns} />
              <Stat label="אירועים שכבר היו" value={site.ended_countdowns} />
              <Stat
                label="ממתינות למחיקה"
                value={site.due_for_deletion}
                hint="עברו 3 חודשים מהאירוע"
              />
              <Stat label="נוצרו ב-7 ימים" value={site.created_last_7_days} />
              <Stat label="נוצרו ב-30 ימים" value={site.created_last_30_days} />
              <Stat label="ברכות בכל האתר" value={site.total_blessings} />
            </div>
          )}
        </section>

        <h2 className="font-display mb-1 text-xl font-bold">לחיצות על באנרים</h2>
        <p className="mb-4 text-sm text-[var(--muted)]">
          ספירה פנימית של האתר. הספירה הקובעת לתשלום היא זו שבחשבון איזיקליק.
        </p>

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
          <>
            <Dashboard rows={stats} days={days} />
            <HoursSection hours={hours} days={days} />
            <RecentSection recent={recent} />
          </>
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

  // לפי מיקום באתר — שני המקומות קבועים, כולל אפס לחיצות
  const LOCATIONS = ["story", "wallpaper-side", "header", "sidebar"] as const;
  const byLocation = LOCATIONS.map((slot) => {
    const mine = rows.filter((r) => r.slot === slot);
    const clicks = mine.reduce((s, r) => s + r.clicks, 0);
    const last = mine.reduce<string | null>((m, r) => (m === null || r.day > m ? r.day : m), null);
    const todayN = mine.filter((r) => r.day === today).reduce((s, r) => s + r.clicks, 0);
    return { slot, clicks, last, today: todayN };
  });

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

      {/* לפי מיקום באתר */}
      <section className="mt-10">
        <h2 className="font-display mb-4 text-xl font-bold">לפי מיקום באתר</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {byLocation.map((l) => (
            <li key={l.slot} className="surface-card rounded-2xl p-5">
              <p className="font-semibold">{SLOT_LABELS[l.slot]}</p>
              <p className="font-display mt-2 text-3xl font-bold">
                {l.clicks}
                <span className="mr-1.5 text-sm font-normal text-[var(--muted)]">
                  לחיצות ב-{days} ימים
                </span>
              </p>
              <p className="mt-1 text-sm">
                היום: <b>{l.today}</b>
                <span className="mx-2 text-[var(--muted)]">·</span>
                הכנסה משוערת: <b>{shekel(l.clicks * PRICE_PER_CLICK)}</b>
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {l.last ? `לחיצה אחרונה: ${formatDay(l.last)}` : "עוד אין לחיצות בטווח הזה"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* לפי יום */}
      <section className="mt-10">
        <h2 className="font-display mb-4 text-xl font-bold">לפי ימים</h2>
        <div className="surface-card overflow-hidden rounded-2xl">
          <table className="w-full text-sm">
            <thead className="text-right text-xs text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">יום</th>
                <th className="px-4 py-3 font-medium">סה״כ</th>
                <th className="px-4 py-3 font-medium">דף הבית</th>
                <th className="px-4 py-3 font-medium">מדריך הרקע</th>
                <th className="px-4 py-3 font-medium">דף הספירה</th>
                <th className="px-4 py-3 font-medium">דף היצירה</th>
                <th className="hidden w-1/4 px-4 py-3 sm:table-cell" aria-hidden />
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
                    <td className="px-4 py-2">{info?.slots.get("story") ?? 0}</td>
                    <td className="px-4 py-2">{info?.slots.get("wallpaper-side") ?? 0}</td>
                    <td className="px-4 py-2">{info?.slots.get("header") ?? 0}</td>
                    <td className="px-4 py-2">{info?.slots.get("sidebar") ?? 0}</td>
                    <td className="hidden px-4 py-2 sm:table-cell">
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

function SectionError({ error }: { error: string }) {
  return (
    <div className="surface-card rounded-2xl p-5 text-center text-sm">
      <p className="font-semibold">לא הצלחנו לטעון את הנתונים.</p>
      <p className="mt-1 text-[var(--muted)]">ודאי שהמיגרציה 0014_ad_click_hours.sql רצה ב-Supabase.</p>
      <p
        dir="ltr"
        className="mt-3 break-words rounded-lg bg-[var(--accent-soft)] px-3 py-2 font-mono text-xs"
      >
        {error}
      </p>
    </div>
  );
}

// חלוקה לפי שעות היום (שעון ישראל). הנתונים המפורטים נשמרים 30 יום,
// ולכן גם בטווח של 90 יום החלוקה מתייחסת ל-30 הימים האחרונים.
function HoursSection({ hours, days }: { hours: HourRow[] | StatsError; days: number }) {
  const span = Math.min(days, 30);
  return (
    <section className="mt-10">
      <h2 className="font-display mb-1 text-xl font-bold">לפי שעות היום</h2>
      <p className="mb-4 text-sm text-[var(--muted)]">
        {span} הימים האחרונים, לפי שעון ישראל
        {days > 30 && " (פירוט לפי שעות נשמר 30 יום)"}
      </p>
      {"error" in hours ? (
        <SectionError error={hours.error} />
      ) : (
        <HoursChart hours={hours} />
      )}
    </section>
  );
}

function HoursChart({ hours }: { hours: HourRow[] }) {
  const perHour = Array.from({ length: 24 }, (_, h) => {
    const rows = hours.filter((r) => r.hour === h);
    return {
      hour: h,
      total: rows.reduce((s, r) => s + r.clicks, 0),
      detail: rows.map((r) => `${SLOT_LABELS[r.slot] ?? r.slot}: ${r.clicks}`).join("\n"),
    };
  });
  const max = Math.max(1, ...perHour.map((h) => h.total));
  const peak = perHour.reduce((a, b) => (b.total > a.total ? b : a));
  const pad = (h: number) => String(h).padStart(2, "0");

  return (
    <div className="surface-card rounded-2xl p-5">
      {peak.total > 0 && (
        <p className="mb-4 text-sm">
          השעה הכי פעילה:{" "}
          <b>
            {pad(peak.hour)}:00–{pad((peak.hour + 1) % 24)}:00
          </b>{" "}
          ({peak.total} לחיצות)
        </p>
      )}
      <div dir="ltr" className="flex h-40 items-end gap-1">
        {perHour.map((h) => (
          <div
            key={h.hour}
            className="flex h-full flex-1 flex-col items-center justify-end"
            title={`${pad(h.hour)}:00 — ${h.total} לחיצות${h.detail ? "\n" + h.detail : ""}`}
          >
            {h.total > 0 && <span className="mb-1 text-[10px] font-semibold">{h.total}</span>}
            <div
              className="w-full rounded-t-md bg-[var(--accent)]"
              style={{
                height: `${(h.total / max) * 100}%`,
                minHeight: h.total ? 3 : 0,
                opacity: h.total ? 1 : 0,
              }}
            />
          </div>
        ))}
      </div>
      <div dir="ltr" className="mt-1 flex gap-1 border-t border-[var(--accent-soft)] pt-1">
        {perHour.map((h) => (
          <span key={h.hour} className="flex-1 text-center text-[10px] text-[var(--muted)]">
            {h.hour % 3 === 0 ? pad(h.hour) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function RecentSection({ recent }: { recent: RecentClick[] | StatsError }) {
  return (
    <section className="mt-10">
      <h2 className="font-display mb-1 text-xl font-bold">לחיצות אחרונות</h2>
      <p className="mb-4 text-sm text-[var(--muted)]">
        100 הלחיצות האחרונות, עם השעה המדויקת. כל לחיצה נשמרת בפירוט 30 יום.
      </p>
      {"error" in recent ? (
        <SectionError error={recent.error} />
      ) : recent.length === 0 ? (
        <div className="surface-card rounded-2xl p-6 text-center text-sm text-[var(--muted)]">
          עוד אין לחיצות.
        </div>
      ) : (
        <div className="surface-card max-h-[28rem] overflow-y-auto rounded-2xl">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-[var(--surface)] text-right text-xs text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">מתי</th>
                <th className="px-4 py-3 font-medium">איפה</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((c, i) => (
                <tr key={`${c.clicked_at}-${i}`} className="border-t border-[var(--accent-soft)]">
                  <td className="whitespace-nowrap px-4 py-2">{formatClickTime(c.clicked_at)}</td>
                  <td className="px-4 py-2">{SLOT_LABELS[c.slot] ?? c.slot}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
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
