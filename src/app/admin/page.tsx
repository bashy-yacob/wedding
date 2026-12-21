import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import {
  getAdStats,
  getCountdownFacets,
  getDailyActivity,
  getPageViews,
  getPurgeStatus,
  getSiteStats,
  isAdminError,
} from "@/lib/admin-data";
import { lastDays, num, parseDays, pctChange, shekel, sumByDays, todayInIsrael } from "@/lib/admin-range";
import { estimateRevenue } from "@/lib/ad-slots";
import { PAGE_GROUPS, pageGroupLabel } from "@/lib/traffic-groups";
import { isAutoRunStale } from "@/lib/purge-log";
import { trafficConfigured } from "@/lib/traffic";
import { toHebrewDateString } from "@/lib/hebcal";
import { groupEventTypes } from "@/lib/event-categories";
import { Warning } from "@/components/Ornaments";
import { buildWeeks } from "@/lib/weekly";
import { WeeklySection } from "./WeeklySection";
import { BarList, ErrorBox, LineChart, PageHeader, RangePicker, Section, StatCard } from "./_ui";

// ============================================================================
// /admin — סקירה: מה קורה באתר בטווח הנבחר, בהשוואה לתקופה שלפניו.
// כניסות מ-Vercel Web Analytics (page_views_daily), ספירות וברכות מהמסד,
// והכנסה משוערת מהלחיצות על הבאנרים.
// ============================================================================

export const dynamic = "force-dynamic";

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  // הכניסה עצמה ב-layout.tsx; כאן רק לא מחזירים נתונים בלי הרשאה.
  if (!(await isAdmin())) return null;

  const { days: daysParam } = await searchParams;
  const days = parseDays(daysParam);

  const [activity, views, ads, site, facets, purge] = await Promise.all([
    // לפחות 60 יום אחורה, בשביל ההשוואה בין השבועות (בלי קשר לטווח הנבחר)
    getDailyActivity(Math.max(days, 30)),
    getPageViews(Math.max(days, 30)),
    getAdStats(Math.min(Math.max(days * 2, 60), 366)),
    getSiteStats(),
    getCountdownFacets(),
    getPurgeStatus(),
  ]);

  const today = todayInIsrael();
  const current = lastDays(days);
  const previous = lastDays(days, days);
  const daysAsc = [...current].reverse();

  // ימים של Vercel הם לפי UTC; "היום" עוד לא נמשך, ולכן הטווח של הכניסות
  // הוא הימים שהסתיימו (מאתמול אחורה).
  const viewDays = lastDays(days, 1);
  const viewPrev = lastDays(days, days + 1);
  const hasViews = !isAdminError(views) && views.length > 0;

  const act = isAdminError(activity) ? [] : activity;
  const newCountdowns = sumByDays(act, current, (r) => r.new_countdowns);
  const prevCountdowns = sumByDays(act, previous, (r) => r.new_countdowns);
  const newBlessings = sumByDays(act, current, (r) => r.new_blessings);
  const prevBlessings = sumByDays(act, previous, (r) => r.new_blessings);

  const pv = hasViews ? views : [];
  const visits = sumByDays(pv, viewDays, (r) => r.views);
  const prevVisits = sumByDays(pv, viewPrev, (r) => r.views);

  const adRows = isAdminError(ads) ? [] : ads;
  const clicks = sumByDays(adRows, current, (r) => r.clicks);
  const prevClicks = sumByDays(adRows, previous, (r) => r.clicks);

  const weeks = buildWeeks({ views: pv, activity: act, ads: adRows }, 6);

  const purgeProblem =
    !isAdminError(purge) &&
    (purge.due_countdowns > 0 ||
      isAutoRunStale(purge.last_auto_run_at, new Date()) ||
      purge.last_auto_run_ok === false);

  const rangeLabel = days === 1 ? "היום" : `${days} ימים`;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="סקירה" sub={toHebrewDateString(today)}>
        <RangePicker path="/admin" days={days} />
      </PageHeader>

      {purgeProblem && !isAdminError(purge) && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--adm-danger-line)] bg-[var(--adm-danger-bg)] px-5 py-3 text-[var(--adm-danger-ink)]">
          <Warning className="h-5 w-5 shrink-0" />
          <p className="flex-1">
            {purge.due_countdowns > 0
              ? `${num(purge.due_countdowns)} ספירות ממתינות למחיקה`
              : "הניקוי האוטומטי לא רץ כמו שצריך"}
          </p>
          <Link
            href={purge.due_countdowns > 0 ? "/admin/countdowns?status=due" : "/admin/system"}
            className="text-sm font-bold underline"
          >
            לטיפול
          </Link>
        </div>
      )}

      {isAdminError(activity) && (
        <ErrorBox error={activity.error} hint="ודאי שהמיגרציה 0018_admin_tabs.sql רצה ב-Supabase." />
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {hasViews ? (
          <StatCard
            label={days === 1 ? "כניסות אתמול" : `כניסות (${rangeLabel})`}
            value={num(visits)}
            pct={pctChange(visits, prevVisits)}
          />
        ) : (
          <div className="admin-card px-5 py-4">
            <p className="text-sm text-[var(--adm-muted)]">כניסות</p>
            <p className="mt-2 text-sm">
              {trafficConfigured()
                ? "עוד לא נמשכו נתונים. "
                : "החיבור ל-Vercel Analytics עוד לא הוגדר. "}
              <Link href="/admin/system" className="text-[var(--adm-ink)] underline">
                ללשונית מערכת
              </Link>
            </p>
          </div>
        )}
        <StatCard
          label={`ספירות חדשות (${rangeLabel})`}
          value={num(newCountdowns)}
          pct={days === 1 ? undefined : pctChange(newCountdowns, prevCountdowns)}
          sub={days === 1 ? undefined : `היום ${num(sumByDays(act, [today], (r) => r.new_countdowns))}`}
        />
        <StatCard
          label={`ברכות חדשות (${rangeLabel})`}
          value={num(newBlessings)}
          pct={days === 1 ? undefined : pctChange(newBlessings, prevBlessings)}
          sub={days === 1 ? undefined : `היום ${num(sumByDays(act, [today], (r) => r.new_blessings))}`}
        />
        <StatCard
          label="הכנסה משוערת"
          value={shekel(estimateRevenue(adRows.filter((r) => current.includes(r.day))))}
          pct={pctChange(clicks, prevClicks)}
          sub={`${num(clicks)} לחיצות`}
        />
      </div>

      <WeeklySection weeks={weeks} />

      {days > 1 && (
        <Section
          title={hasViews ? "כניסות וספירות חדשות לפי יום" : "ספירות וברכות חדשות לפי יום"}
          sub={hasViews ? "הכניסות לפי יום UTC, כמו ב-Vercel; ספירות לפי שעון ישראל." : undefined}
        >
          <LineChart
            days={daysAsc}
            ariaLabel={`פעילות יומית ב-${days} הימים האחרונים`}
            series={
              hasViews
                ? [
                    {
                      label: "כניסות",
                      tone: "text",
                      axis: "left",
                      values: daysAsc.map((d) => sumByDays(pv, [d], (r) => r.views)),
                    },
                    {
                      label: "ספירות חדשות",
                      tone: "accent",
                      axis: "right",
                      values: daysAsc.map((d) => sumByDays(act, [d], (r) => r.new_countdowns)),
                    },
                  ]
                : [
                    {
                      label: "ברכות חדשות",
                      tone: "text",
                      axis: "left",
                      values: daysAsc.map((d) => sumByDays(act, [d], (r) => r.new_blessings)),
                    },
                    {
                      label: "ספירות חדשות",
                      tone: "accent",
                      axis: "right",
                      values: daysAsc.map((d) => sumByDays(act, [d], (r) => r.new_countdowns)),
                    },
                  ]
            }
          />
        </Section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="כניסות לפי דף" sub={hasViews ? (days === 1 ? "אתמול" : rangeLabel) : undefined}>
          {hasViews ? (
            <BarList
              items={PAGE_GROUPS.map((g) => ({
                label: pageGroupLabel(g.key),
                value: sumByDays(
                  pv.filter((r) => r.page === g.key),
                  viewDays,
                  (r) => r.views,
                ),
              }))}
            />
          ) : (
            <p className="text-sm text-[var(--adm-muted)]">יופיע אחרי שיימשכו נתונים מ-Vercel.</p>
          )}
        </Section>
        <Section
          title="ספירות פעילות לפי סוג אירוע"
          sub="סוג האירוע נכתב בחופשיות, ולכן הניסוחים מקובצים לפי מילות מפתח."
        >
          {isAdminError(facets) ? (
            <p className="text-sm text-[var(--adm-muted)]">לא הצלחנו לטעון.</p>
          ) : (
            <EventTypes rows={facets.filter((x) => x.dimension === "event_type")} />
          )}
        </Section>
      </div>

      {!isAdminError(site) && (
        <p className="text-sm text-[var(--adm-muted)]">
          בסך הכול באתר: {num(site.total_countdowns)} ספירות ({num(site.upcoming_countdowns)} עתידיות) ·{" "}
          {num(site.total_blessings)} ברכות ·{" "}
          <Link href="/admin/countdowns" className="text-[var(--adm-ink)] underline">
            לרשימת הספירות
          </Link>
        </p>
      )}
    </div>
  );
}

function EventTypes({ rows }: { rows: { value: string; n: number }[] }) {
  const groups = groupEventTypes(rows);
  const other = groups.find((g) => g.key === "other");
  return (
    <>
      <BarList
        tone="text"
        items={groups.map((g) => ({
          label: g.label,
          value: g.n,
          hint: g.key !== "other" && g.values.length > 1 ? `${g.values.length} ניסוחים` : undefined,
        }))}
      />
      {other && other.values.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-[var(--adm-ink)]">
            מה נכנס ל&quot;אחר&quot; ({num(other.values.length)} ניסוחים)
          </summary>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {other.values.map((v) => (
              <li key={v.value} className="admin-chip bg-[var(--adm-line-soft)]">
                {v.value || "(ריק)"}
                {v.n > 1 && <span className="mr-1 text-[var(--adm-muted)]">{v.n}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
