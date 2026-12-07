import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import {
  getAdHours,
  getAdStats,
  getRecentClicks,
  isAdminError,
  type AdStatRow,
} from "@/lib/admin-data";
import {
  formatDayMonth,
  formatShortDay,
  lastDays,
  num,
  parseDays,
  pctChange,
  shekel,
  sumByDays,
  todayInIsrael,
} from "@/lib/admin-range";
import {
  AD_LOCATIONS,
  PRICE_PER_CLICK,
  safeBannerUrl,
  slotLabel,
  summarizeCampaigns,
} from "@/lib/ad-slots";
import { Download } from "@/components/Ornaments";
import { BarChart, ErrorBox, PageHeader, RangePicker, Section, StatCard } from "../_ui";

// ============================================================================
// /admin/ads — לחיצות על באנרים: לפי מיקום, לפי קמפיין, לפי יום ולפי שעה.
// הנתונים נאספים אצלנו (AdSlot → log_ad_click) ולכן הם אינדיקציה בלבד.
// ============================================================================

export const dynamic = "force-dynamic";

const HINT =
  "ודאי שהמיגרציות 0010 ו-0014 רצו ב-Supabase, ושהסיסמה (set_admin_password) זהה ל-ADMIN_PASSWORD ב-Vercel.";

const STALE_DAYS = 7; // קמפיין בלי לחיצות שבוע — כנראה הסתיים

export default async function AdsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; slot?: string }>;
}) {
  if (!(await isAdmin())) return null;

  const sp = await searchParams;
  const days = parseDays(sp.days);
  const slot = sp.slot && /^[a-z][a-z0-9-]{0,39}$/.test(sp.slot) ? sp.slot : undefined;

  const [stats, hours, recent] = await Promise.all([
    getAdStats(days * 2),
    getAdHours(days),
    getRecentClicks(100),
  ]);

  const exportHref = `/admin/ads/export?days=${days}${slot ? `&slot=${slot}` : ""}`;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="פרסומות"
        sub="ספירה פנימית לאינדיקציה. הסכום הקובע לתשלום הוא בדוח של איזיקליק."
      >
        <RangePicker path="/admin/ads" days={days} params={{ slot }} />
        <a href={exportHref} className="admin-btn" download>
          <Download className="h-4 w-4" />
          ייצוא CSV
        </a>
      </PageHeader>

      {isAdminError(stats) ? (
        <ErrorBox error={stats.error} hint={HINT} />
      ) : (
        <AdsBody stats={stats} days={days} slot={slot} />
      )}

      <HoursSection hours={hours} days={days} slot={slot} />

      <details className="admin-card p-5">
        <summary className="cursor-pointer font-medium text-[var(--adm-ink)]">
          100 הלחיצות האחרונות, עם השעה המדויקת
        </summary>
        {isAdminError(recent) ? (
          <div className="mt-4">
            <ErrorBox error={recent.error} hint={HINT} />
          </div>
        ) : recent.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--adm-muted)]">עוד אין לחיצות.</p>
        ) : (
          <div className="mt-4 max-h-[28rem] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[var(--surface)] text-right text-[13px] text-[var(--adm-muted)]">
                <tr>
                  <th className="px-3 py-2 font-medium">מתי</th>
                  <th className="px-3 py-2 font-medium">איפה</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((c, i) => (
                  <tr key={`${c.clicked_at}-${i}`} className="border-t border-[var(--adm-line-soft)]">
                    <td className="whitespace-nowrap px-3 py-2">{formatClickTime(c.clicked_at)}</td>
                    <td className="px-3 py-2">{slotLabel(c.slot)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  );
}

function AdsBody({
  stats,
  days,
  slot,
}: {
  stats: AdStatRow[];
  days: number;
  slot?: string;
}) {
  const current = lastDays(days);
  const previous = lastDays(days, days);
  const currentSet = new Set(current);
  const today = todayInIsrael();

  // מיקומים: ארבעת הקבועים + כל מיקום אחר שהופיע בנתונים
  const seen = new Set(stats.map((r) => r.slot));
  const locations = [...AD_LOCATIONS, ...[...seen].filter((s) => !(AD_LOCATIONS as readonly string[]).includes(s))];

  const rows = slot ? stats.filter((r) => r.slot === slot) : stats;
  const currentRows = rows.filter((r) => currentSet.has(r.day));

  const clicks = sumByDays(rows, current, (r) => r.clicks);
  const prevClicks = sumByDays(rows, previous, (r) => r.clicks);
  const todayClicks = sumByDays(rows, [today], (r) => r.clicks);

  const campaigns = summarizeCampaigns(currentRows);
  const daysAsc = [...current].reverse();
  const perDay = daysAsc.map((d) => rows.reduce((s, r) => (r.day === d ? s + r.clicks : s), 0));

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {locations.map((loc) => {
          const mine = stats.filter((r) => r.slot === loc);
          const cur = sumByDays(mine, current, (r) => r.clicks);
          const prev = sumByDays(mine, previous, (r) => r.clicks);
          const active = slot === loc;
          return (
            <Link
              key={loc}
              href={active ? `/admin/ads?days=${days}` : `/admin/ads?days=${days}&slot=${loc}`}
              aria-pressed={active}
              className={`admin-card block px-4 py-3.5 transition hover:border-[var(--adm-ink)] ${
                active ? "border-2 border-[var(--adm-ink)]" : ""
              }`}
            >
              <p className="text-sm text-[var(--adm-muted)]">{slotLabel(loc)}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{num(cur)}</p>
              <p className="mt-0.5 text-[13px]">
                {shekel(cur * PRICE_PER_CLICK)}
                <span className="text-[var(--adm-muted)]"> · </span>
                <ChangeShort pct={pctChange(cur, prev)} />
              </p>
            </Link>
          );
        })}
      </div>
      {slot && (
        <p className="-mt-2 text-sm">
          מסונן לפי: <b>{slotLabel(slot)}</b> ·{" "}
          <Link href={`/admin/ads?days=${days}`} className="text-[var(--adm-ink)] underline">
            הצגת כל המיקומים
          </Link>
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label={`לחיצות ב-${days === 1 ? "היום" : `${days} ימים`}`} value={num(clicks)} pct={pctChange(clicks, prevClicks)} />
        <StatCard label="היום" value={num(todayClicks)} />
        <StatCard label="הכנסה משוערת" value={shekel(clicks * PRICE_PER_CLICK)} sub={`לפי ${PRICE_PER_CLICK} ש״ח ללחיצה`} />
      </div>

      <section className="admin-card overflow-x-auto">
        <h2 className="font-display px-5 pb-1 pt-4 text-[22px] font-bold">קמפיינים</h2>
        {campaigns.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-[var(--adm-muted)]">אין לחיצות בטווח הזה.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-right text-[13px] text-[var(--adm-muted)]">
              <tr>
                <th className="px-5 py-2.5 font-medium">פרסומת</th>
                <th className="px-2 py-2.5 font-medium">מיקומים</th>
                <th className="px-2 py-2.5 font-medium">לחיצות</th>
                <th className="px-2 py-2.5 font-medium">הכנסה משוערת</th>
                <th className="px-5 py-2.5 font-medium">לחיצה אחרונה</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => {
                const img = safeBannerUrl(c.image_url);
                const stale = daysBetween(c.last_day, today) >= STALE_DAYS;
                return (
                  <tr key={c.campaign_id} className="border-t border-[var(--adm-line-soft)]">
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-3">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={img}
                            alt={`באנר של קמפיין ${c.campaign_id}`}
                            className="h-10 w-24 rounded-md border border-[var(--adm-line)] object-cover"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="flex h-10 w-24 items-center justify-center rounded-md border border-dashed border-[var(--adm-line)] text-[11px] text-[var(--adm-muted)]">
                            אין תמונה
                          </div>
                        )}
                        <span dir="ltr" className="font-medium">
                          {c.campaign_id}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-2.5">{c.slots.map(slotLabel).join(", ")}</td>
                    <td className="px-2 py-2.5 font-bold tabular-nums">{num(c.clicks)}</td>
                    <td className="px-2 py-2.5 tabular-nums">{shekel(c.clicks * PRICE_PER_CLICK)}</td>
                    <td className="whitespace-nowrap px-5 py-2.5">
                      {c.last_day === today ? "היום" : formatShortDay(c.last_day)}
                      {stale && (
                        <span className="mr-2 text-xs text-[var(--adm-danger)]">כנראה הסתיים</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {days > 1 && (
        <Section title="לחיצות לפי יום">
          <BarChart
            values={perDay}
            labels={daysAsc.map((d, i) =>
              i === daysAsc.length - 1 ? "היום" : i % Math.ceil(daysAsc.length / 6) === 0 ? formatDayMonth(d) : null,
            )}
            highlight={perDay.length - 1}
            ariaLabel={`לחיצות לפי יום ב-${days} הימים האחרונים`}
          />
        </Section>
      )}
    </>
  );
}

function HoursSection({
  hours,
  days,
  slot,
}: {
  hours: Awaited<ReturnType<typeof getAdHours>>;
  days: number;
  slot?: string;
}) {
  const span = Math.min(days, 30);
  if (isAdminError(hours)) {
    return (
      <Section title="לחיצות לפי שעה">
        <ErrorBox error={hours.error} hint="ודאי שהמיגרציה 0014_ad_click_hours.sql רצה ב-Supabase." />
      </Section>
    );
  }
  const rows = slot ? hours.filter((h) => h.slot === slot) : hours;
  const perHour = Array.from({ length: 24 }, (_, h) =>
    rows.reduce((s, r) => (r.hour === h ? s + r.clicks : s), 0),
  );
  const peak = perHour.reduce((best, v, h) => (v > perHour[best] ? h : best), 0);
  const pad = (h: number) => String(h).padStart(2, "0");

  return (
    <Section
      title="לחיצות לפי שעה"
      sub={`${span === 1 ? "היום" : `${span} הימים האחרונים`}, לפי שעון ישראל${days > 30 ? " (פירוט לפי שעות נשמר 30 יום)" : ""}`}
    >
      <BarChart
        values={perHour}
        labels={perHour.map((_, h) => (h % 6 === 0 || h === 23 ? pad(h) : null))}
        highlight={perHour[peak] > 0 ? peak : undefined}
        ariaLabel="לחיצות לפי שעה ביום"
      />
      {perHour[peak] > 0 && (
        <p className="mt-3 text-sm">
          השעה הפעילה ביותר:{" "}
          <b>
            {pad(peak)}:00-{pad((peak + 1) % 24)}:00
          </b>{" "}
          ({num(perHour[peak])} לחיצות)
        </p>
      )}
    </Section>
  );
}

function ChangeShort({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-[var(--adm-muted)]">חדש</span>;
  if (pct === 0) return <span className="text-[var(--adm-muted)]">ללא שינוי</span>;
  return (
    <span className={pct > 0 ? "text-[var(--adm-ok)]" : "text-[var(--adm-danger)]"}>
      <span aria-hidden>{pct > 0 ? "▲" : "▼"}</span> {Math.abs(pct)}%
    </span>
  );
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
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
