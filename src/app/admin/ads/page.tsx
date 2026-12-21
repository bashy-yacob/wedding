import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import {
  getAdHours,
  getAdStats,
  getPageViews,
  getRecentClicks,
  isAdminError,
  type AdStatRow,
  type PageViewRow,
} from "@/lib/admin-data";
import {
  formatDayMonth,
  formatShortDay,
  num,
  ratePct,
  parseDays,
  parsePeriod,
  pctChange,
  shekel,
  sumByDays,
  todayInIsrael,
  type Period,
} from "@/lib/admin-range";
import {
  AD_LOCATIONS,
  NETWORK_ORDER,
  NETWORKS,
  estimateRevenue,
  priceFor,
  safeBannerUrl,
  slotLabel,
  slotNetwork,
  summarizeCampaigns,
} from "@/lib/ad-slots";
import { Download } from "@/components/Ornaments";
import { slotRate } from "@/lib/weekly";
import { BarChart, ChangeShort, ErrorBox, PageHeader, PeriodPicker, Section, StatCard } from "../_ui";

// ============================================================================
// /admin/ads — לחיצות על באנרים של איזיקליק ושל מגנט: לפי רשת, לפי מיקום,
// לפי קמפיין, לפי יום ולפי שעה. הנתונים נאספים אצלנו (AdSlot / MagnetAd →
// log_ad_click) ולכן הם אינדיקציה בלבד; הסכום הקובע בדוח של כל רשת.
// ============================================================================

export const dynamic = "force-dynamic";

const HINT =
  "ודאי שהמיגרציות 0010 ו-0014 רצו ב-Supabase, ושהסיסמה (set_admin_password) זהה ל-ADMIN_PASSWORD ב-Vercel.";

const STALE_DAYS = 7; // קמפיין בלי לחיצות שבוע — כנראה הסתיים

export default async function AdsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; month?: string; slot?: string }>;
}) {
  if (!(await isAdmin())) return null;

  const sp = await searchParams;
  const period = parsePeriod(sp);
  const days = parseDays(sp.days);
  const slot = sp.slot && /^[a-z][a-z0-9-]{0,39}$/.test(sp.slot) ? sp.slot : undefined;
  // פרמטר התקופה כמו שהוא בכתובת — נשמר בכל הקישורים (מיקום, ייצוא)
  const periodParam: Record<string, string> = period.month
    ? { month: period.month }
    : { days: String(days) };

  // פירוט לפי שעות נשמר 30 יום: בחודש הנוכחי זה מדויק (מה-1 עד היום),
  // בחודש שעבר כבר אין פירוט מלא, ולכן לא מציגים.
  const thisMonth = todayInIsrael().slice(0, 7);
  const hoursDays = period.month ? (period.month === thisMonth ? period.days.length : null) : days;

  const [stats, hours, recent, views] = await Promise.all([
    getAdStats(period.fetchDays),
    hoursDays ? getAdHours(hoursDays) : Promise.resolve(null),
    getRecentClicks(100),
    getPageViews(period.fetchDays),
  ]);

  const exportHref = `/admin/ads/export?${new URLSearchParams({ ...periodParam, ...(slot ? { slot } : {}) })}`;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="פרסומות"
        sub="ספירה פנימית לאינדיקציה. הסכום הקובע לתשלום הוא בדוחות של איזיקליק ושל מגנט."
      >
        <PeriodPicker path="/admin/ads" period={period} daysParam={days} params={{ slot }} />
        <a href={exportHref} className="admin-btn" download>
          <Download className="h-4 w-4" />
          ייצוא CSV
        </a>
      </PageHeader>

      {isAdminError(stats) ? (
        <ErrorBox error={stats.error} hint={HINT} />
      ) : (
        <AdsBody stats={stats} views={isAdminError(views) ? [] : views} period={period} periodParam={periodParam} slot={slot} />
      )}

      {hours ? (
        <HoursSection hours={hours} spanLabel={period.month ? period.label : days === 1 ? "היום" : `${Math.min(days, 30)} הימים האחרונים`} note={!period.month && days > 30} slot={slot} />
      ) : (
        <Section title="לחיצות לפי שעה">
          <p className="text-sm text-[var(--adm-muted)]">
            הפירוט לפי שעות נשמר 30 יום בלבד, ולכן הוא זמין רק לחודש הנוכחי ולטווחי ימים.
          </p>
        </Section>
      )}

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
                  <th className="px-3 py-2 font-medium">רשת</th>
                  <th className="px-3 py-2 font-medium">איפה</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((c, i) => (
                  <tr key={`${c.clicked_at}-${i}`} className="border-t border-[var(--adm-line-soft)]">
                    <td className="whitespace-nowrap px-3 py-2">{formatClickTime(c.clicked_at)}</td>
                    <td className="px-3 py-2">{NETWORKS[slotNetwork(c.slot)].label}</td>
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
  views,
  period,
  periodParam,
  slot,
}: {
  stats: AdStatRow[];
  views: PageViewRow[];
  period: Period;
  periodParam: Record<string, string>;
  slot?: string;
}) {
  const current = period.days;
  const previous = period.prev;
  const base = new URLSearchParams(periodParam).toString();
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

  const allCurrent = stats.filter((r) => currentSet.has(r.day));
  const prevSet = new Set(previous);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {NETWORK_ORDER.map((n) => {
          const mine = allCurrent.filter((r) => slotNetwork(r.slot) === n);
          const cur = mine.reduce((s, r) => s + r.clicks, 0);
          const prev = stats
            .filter((r) => prevSet.has(r.day) && slotNetwork(r.slot) === n)
            .reduce((s, r) => s + r.clicks, 0);
          return (
            <div key={n} className="admin-card px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-display text-[20px] font-bold">{NETWORKS[n].label}</p>
                <a
                  href={NETWORKS[n].reportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[13px] text-[var(--adm-ink)] underline"
                >
                  לדוח הרשמי
                </a>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {num(cur)} <span className="text-sm font-normal text-[var(--adm-muted)]">לחיצות</span>
              </p>
              <p className="mt-0.5 text-[13px]">
                {shekel(estimateRevenue(mine))}
                <span className="text-[var(--adm-muted)]"> · לפי {NETWORKS[n].price} ש״ח ללחיצה · </span>
                <ChangeShort pct={pctChange(cur, prev)} />
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {locations.map((loc) => {
          const mine = stats.filter((r) => r.slot === loc);
          const cur = sumByDays(mine, current, (r) => r.clicks);
          const prev = sumByDays(mine, previous, (r) => r.clicks);
          const rate = slotRate(loc, stats, views, current);
          const active = slot === loc;
          return (
            <Link
              key={loc}
              href={active ? `/admin/ads?${base}` : `/admin/ads?${base}&slot=${loc}`}
              aria-pressed={active}
              className={`admin-card block px-4 py-3.5 transition hover:border-[var(--adm-ink)] ${
                active ? "border-2 border-[var(--adm-ink)]" : ""
              }`}
            >
              <p className="text-sm text-[var(--adm-muted)]">
                {slotLabel(loc)} · {NETWORKS[slotNetwork(loc)].label}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{num(cur)}</p>
              <p className="mt-0.5 text-[13px]">
                {shekel(cur * priceFor(loc))}
                <span className="text-[var(--adm-muted)]"> · </span>
                <ChangeShort pct={pctChange(cur, prev)} />
              </p>
              {rate !== null && (
                <p className="mt-0.5 text-[13px] text-[var(--adm-muted)]">
                  <b className="tabular-nums text-[var(--text)]">{ratePct(rate)}</b> מהכניסות לדף
                </p>
              )}
            </Link>
          );
        })}
      </div>
      {slot && (
        <p className="-mt-2 text-sm">
          מסונן לפי: <b>{slotLabel(slot)}</b> ·{" "}
          <Link href={`/admin/ads?${base}`} className="text-[var(--adm-ink)] underline">
            הצגת כל המיקומים
          </Link>
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={`לחיצות · ${period.label}`}
          value={num(clicks)}
          pct={pctChange(clicks, prevClicks)}
          sub={`מול ${period.prevLabel}: ${num(prevClicks)}`}
        />
        {current.includes(today) ? (
          <StatCard label="היום" value={num(todayClicks)} />
        ) : (
          <StatCard label="ממוצע ליום" value={num(Math.round(clicks / Math.max(1, current.length)))} />
        )}
        <StatCard
          label={`הכנסה משוערת · ${period.label}`}
          value={shekel(estimateRevenue(currentRows))}
          sub={NETWORK_ORDER.map((n) => `${NETWORKS[n].label} ${NETWORKS[n].price}`).join(" · ") + " ש״ח ללחיצה"}
          highlight={!!period.month}
        />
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
                <th className="px-2 py-2.5 font-medium">רשת</th>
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
                  <tr key={`${c.network}:${c.campaign_id}`} className="border-t border-[var(--adm-line-soft)]">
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
                    <td className="px-2 py-2.5">{NETWORKS[c.network].label}</td>
                    <td className="px-2 py-2.5">{c.slots.map(slotLabel).join(", ")}</td>
                    <td className="px-2 py-2.5 font-bold tabular-nums">{num(c.clicks)}</td>
                    <td className="px-2 py-2.5 tabular-nums">{shekel(c.clicks * NETWORKS[c.network].price)}</td>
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

      {current.length > 1 && (
        <Section title="לחיצות לפי יום" sub={period.label}>
          <BarChart
            values={perDay}
            labels={daysAsc.map((d, i) =>
              d === today ? "היום" : i % Math.ceil(daysAsc.length / 6) === 0 || i === daysAsc.length - 1 ? formatDayMonth(d) : null,
            )}
            highlight={daysAsc[daysAsc.length - 1] === today ? perDay.length - 1 : undefined}
            ariaLabel={`לחיצות לפי יום, ${period.label}`}
          />
        </Section>
      )}
    </>
  );
}

function HoursSection({
  hours,
  spanLabel,
  note,
  slot,
}: {
  hours: Awaited<ReturnType<typeof getAdHours>>;
  spanLabel: string;
  note: boolean;
  slot?: string;
}) {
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
      sub={`${spanLabel}, לפי שעון ישראל${note ? " (פירוט לפי שעות נשמר 30 יום)" : ""}`}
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
