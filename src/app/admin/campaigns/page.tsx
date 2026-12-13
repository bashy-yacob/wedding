import { isAdmin } from "@/lib/admin-auth";
import {
  getCampaignReferrers,
  getCampaignStats,
  isAdminError,
  type CampaignStatRow,
} from "@/lib/admin-data";
import { formatShortDay, num, parseDays, parsePeriod, pctChange, sumByDays } from "@/lib/admin-range";
import { campaignLabel, conversionRate, sourceLabel } from "@/lib/campaign";
import { getBaseUrl } from "@/lib/url";
import { BarList, ErrorBox, LineChart, PageHeader, PeriodPicker, Section, StatCard } from "../_ui";

// ============================================================================
// /admin/campaigns — "הפרסום שלי": מי נכנס לאתר דרך קישור קמפיין (utm), כמה
// מהם יצרו ספירה, ומאיזה אתר הם הגיעו. הנתונים נאספים אצלנו
// (CampaignTracker + createCountdown → log_campaign_event).
// ============================================================================

export const dynamic = "force-dynamic";

const HINT = "ודאי שמיגרציה 0019 רצה ב-Supabase, ושהסיסמה (set_admin_password) זהה ל-ADMIN_PASSWORD ב-Vercel.";

const LINKS = [
  { campaign: "story", label: "באנר אנכי 450x800" },
  { campaign: "square", label: "באנר מרובע 500x500" },
  { campaign: "header", label: "באנר רוחב 1800x300" },
];

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; month?: string }>;
}) {
  if (!(await isAdmin())) return null;

  const sp = await searchParams;
  const period = parsePeriod(sp);
  const days = parseDays(sp.days);
  const from = period.days[period.days.length - 1];
  const to = period.days[0];

  const [stats, refs, base] = await Promise.all([
    getCampaignStats(period.fetchDays),
    getCampaignReferrers(from, to),
    getBaseUrl(),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="הפרסום שלי"
        sub="מי שנכנס לאתר דרך קישור קמפיין (למשל הבאנר באיזיקליק), וכמה מהם יצרו ספירה."
      >
        <PeriodPicker path="/admin/campaigns" period={period} daysParam={days} />
      </PageHeader>

      {isAdminError(stats) ? (
        <ErrorBox error={stats.error} hint={HINT} />
      ) : (
        <CampaignsBody stats={stats} period={period} />
      )}

      <Section
        title="מאיזה אתר הגיעו"
        sub="לפי הכתובת שהדפדפן שלח בכניסה. אם רואים רק את איזיקליק או 'לא ידוע', האתר המפנה לא נשלח אלינו."
      >
        {isAdminError(refs) ? (
          <ErrorBox error={refs.error} hint={HINT} />
        ) : (
          <BarList
            items={refs.map((r) => ({
              label: r.referrer_host || "לא ידוע",
              value: r.visits,
              hint: `${sourceLabel(r.source)} · ${campaignLabel(r.campaign)}`,
            }))}
            empty="עוד אין כניסות מקמפיינים בטווח הזה."
          />
        )}
      </Section>

      <Section
        title="הקישורים לשים בקמפיין"
        sub="בכל קמפיין באיזיקליק, זה קישור היעד. כך נדע מאיזה באנר הגיע כל מבקר."
      >
        <ul className="flex flex-col gap-3">
          {LINKS.map((l) => (
            <li key={l.campaign}>
              <p className="text-sm text-[var(--adm-muted)]">{l.label}</p>
              <p
                dir="ltr"
                className="mt-1 select-all break-all rounded-lg bg-[var(--accent-soft)] px-3 py-2 font-mono text-[13px]"
              >
                {`${base}/?utm_source=easyclick&utm_campaign=${l.campaign}`}
              </p>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function CampaignsBody({
  stats,
  period,
}: {
  stats: CampaignStatRow[];
  period: ReturnType<typeof parsePeriod>;
}) {
  const current = period.days;
  const previous = period.prev;
  const currentSet = new Set(current);

  const visits = sumByDays(stats, current, (r) => r.visits);
  const prevVisits = sumByDays(stats, previous, (r) => r.visits);
  const uniques = sumByDays(stats, current, (r) => r.unique_visitors);
  const creates = sumByDays(stats, current, (r) => r.creates);
  const prevCreates = sumByDays(stats, previous, (r) => r.creates);
  const rate = conversionRate(creates, uniques || visits);

  // לפי קמפיין, בתקופה הנוכחית
  const byCampaign = new Map<string, { source: string; campaign: string; visits: number; uniques: number; creates: number; last: string }>();
  for (const r of stats) {
    if (!currentSet.has(r.day)) continue;
    const key = `${r.source}/${r.campaign}`;
    const cur = byCampaign.get(key) ?? { source: r.source, campaign: r.campaign, visits: 0, uniques: 0, creates: 0, last: r.day };
    cur.visits += r.visits;
    cur.uniques += r.unique_visitors;
    cur.creates += r.creates;
    if (r.day > cur.last) cur.last = r.day;
    byCampaign.set(key, cur);
  }
  const rows = [...byCampaign.values()].sort((a, b) => b.visits - a.visits);

  const daysAsc = [...current].reverse();
  const perDay = (f: (r: CampaignStatRow) => number) =>
    daysAsc.map((d) => stats.reduce((s, r) => (r.day === d ? s + f(r) : s), 0));

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={`כניסות מקמפיינים · ${period.label}`}
          value={num(visits)}
          pct={pctChange(visits, prevVisits)}
          sub={`מול ${period.prevLabel}: ${num(prevVisits)}`}
        />
        <StatCard label="מבקרים שונים" value={num(uniques)} sub="נספרים פעם אחת בכל יום" />
        <StatCard
          label="ספירות שנוצרו מהם"
          value={num(creates)}
          pct={pctChange(creates, prevCreates)}
          highlight
        />
        <StatCard
          label="אחוז המרה"
          value={rate === null ? "–" : `${rate}%`}
          sub="ספירות חדשות מתוך המבקרים"
        />
      </div>

      <Section title="לפי יום" sub="כניסות מקמפיינים מול ספירות שנוצרו מהם">
        <LineChart
          days={daysAsc}
          series={[
            { label: "כניסות", values: perDay((r) => r.visits), tone: "text" },
            { label: "ספירות שנוצרו", values: perDay((r) => r.creates), tone: "accent", axis: "right" },
          ]}
          ariaLabel="כניסות וספירות לפי יום"
        />
      </Section>

      <section className="admin-card overflow-x-auto">
        <h2 className="font-display px-5 pb-1 pt-4 text-[22px] font-bold">לפי קמפיין</h2>
        {rows.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-[var(--adm-muted)]">
            עוד אין כניסות מקמפיינים בטווח הזה. אחרי שהקמפיין באיזיקליק יעלה עם הקישור שלמטה, הנתונים יופיעו כאן.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-right text-[13px] text-[var(--adm-muted)]">
              <tr>
                <th className="px-5 py-2.5 font-medium">קמפיין</th>
                <th className="px-2 py-2.5 font-medium">כניסות</th>
                <th className="px-2 py-2.5 font-medium">מבקרים</th>
                <th className="px-2 py-2.5 font-medium">ספירות</th>
                <th className="px-2 py-2.5 font-medium">המרה</th>
                <th className="px-5 py-2.5 font-medium">כניסה אחרונה</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const cr = conversionRate(c.creates, c.uniques || c.visits);
                return (
                  <tr key={`${c.source}/${c.campaign}`} className="border-t border-[var(--adm-line-soft)]">
                    <td className="px-5 py-2.5">
                      <b>{campaignLabel(c.campaign)}</b>
                      <span className="mr-1.5 text-xs text-[var(--adm-muted)]">{sourceLabel(c.source)}</span>
                    </td>
                    <td className="px-2 py-2.5 tabular-nums">{num(c.visits)}</td>
                    <td className="px-2 py-2.5 tabular-nums">{num(c.uniques)}</td>
                    <td className="px-2 py-2.5 font-bold tabular-nums">{num(c.creates)}</td>
                    <td className="px-2 py-2.5 tabular-nums">{cr === null ? "–" : `${cr}%`}</td>
                    <td className="whitespace-nowrap px-5 py-2.5">{formatShortDay(c.last)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
