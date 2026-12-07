import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import {
  getPageViews,
  getPurgeRuns,
  getPurgeStatus,
  isAdminError,
  type PurgeRun,
  type PurgeStatus,
} from "@/lib/admin-data";
import { isAutoRunStale, missingAutoNights } from "@/lib/purge-log";
import { Check, Clock, Warning } from "@/components/Ornaments";
import { ErrorBox } from "../_ui";
import { RunPurgeButton } from "./RunPurgeButton";
import { SyncTrafficButton } from "./SyncTrafficButton";
import { trafficConfigured } from "@/lib/traffic";
import { formatShortDay } from "@/lib/admin-range";

// ============================================================================
// /admin/system — האם הניקוי האוטומטי עובד: מתי רץ, מה ממתין, ויומן ריצות.
// ============================================================================

export const dynamic = "force-dynamic";

const MIGRATION_HINT = "ודאי שהמיגרציה 0017_purge_runs.sql רצה ב-Supabase.";

function formatTime(iso: string | Date): string {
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

function ago(iso: string, now: Date): string {
  const hours = Math.floor((now.getTime() - new Date(iso).getTime()) / 3_600_000);
  if (hours < 1) return "לפני פחות משעה";
  if (hours < 24) return hours === 1 ? "לפני שעה" : `לפני ${hours} שעות`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "לפני יום" : `לפני ${days} ימים`;
}

export default async function SystemPage() {
  if (!(await isAdmin())) return null;

  const [status, runs, views] = await Promise.all([
    getPurgeStatus(),
    getPurgeRuns(30),
    getPageViews(7),
  ]);
  const now = new Date();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-4xl font-bold">מערכת</h1>

      {isAdminError(status) ? (
        <ErrorBox error={status.error} hint={MIGRATION_HINT} />
      ) : (
        <>
          <StatusCard status={status} now={now} />
          <div className="grid gap-3 sm:grid-cols-3">
            <SmallCard label="ממתינות למחיקה" value={`${status.due_countdowns} ספירות`} danger={status.due_countdowns > 0}>
              עברו 3 חודשים מהאירוע
            </SmallCard>
            <SmallCard label="תמונות בתור למחיקה" value={String(status.queued_images)}>
              מספר שלא יורד מריצה לריצה מעיד על תקלה
            </SmallCard>
            <SmallCard label="מדיניות המחיקה" value="3 חודשים אחרי האירוע">
              בתוקף מ-6.12.2026 ·{" "}
              <Link href="/policy" className="text-[var(--adm-ink)] underline">
                לדף המדיניות
              </Link>
            </SmallCard>
          </div>
        </>
      )}

      <TrafficCard views={views} />

      <section className="admin-card overflow-x-auto">
        <h2 className="font-display px-5 pb-1.5 pt-4 text-[22px] font-bold">יומן ריצות</h2>
        {isAdminError(runs) ? (
          <div className="p-5">
            <ErrorBox error={runs.error} hint={MIGRATION_HINT} />
          </div>
        ) : (
          <RunsTable runs={runs} now={now} />
        )}
      </section>
    </div>
  );
}

function TrafficCard({ views }: { views: Awaited<ReturnType<typeof getPageViews>> }) {
  const configured = trafficConfigured();
  const lastDay =
    !isAdminError(views) && views.length ? views.reduce((m, r) => (r.day > m ? r.day : m), views[0].day) : null;

  return (
    <section className="admin-card flex flex-wrap items-center gap-5 p-5">
      <div className="min-w-[280px] flex-1">
        <h2 className="font-display text-[22px] font-bold">כניסות מ-Vercel Analytics</h2>
        {!configured ? (
          <p className="mt-1 text-sm">
            עוד לא מחובר. צריך להוסיף ב-Vercel את המשתנים VERCEL_ANALYTICS_TOKEN ו-VERCEL_PROJECT_ID
            (ואת VERCEL_TEAM_ID אם הפרויקט בצוות), ואז לפרוס מחדש.
          </p>
        ) : isAdminError(views) ? (
          <p className="mt-1 text-sm text-[var(--adm-danger-ink)]">
            לא הצלחנו לקרוא את הכניסות השמורות. ודאי שהמיגרציה 0018 רצה.
          </p>
        ) : (
          <p className="mt-1 text-sm">
            {lastDay
              ? `היום האחרון שנמשך: ${formatShortDay(lastDay)}. ה-Cron מושך כל לילה את 3 הימים האחרונים.`
              : "מחובר, אבל עוד לא נמשכו נתונים. אפשר למשוך עכשיו את 30 הימים האחרונים."}
          </p>
        )}
      </div>
      {configured && <SyncTrafficButton />}
    </section>
  );
}

function StatusCard({ status, now }: { status: PurgeStatus; now: Date }) {
  const last = status.last_auto_run_at;
  const stale = isAutoRunStale(last, now);
  const failed = status.last_auto_run_ok === false;
  const problem = stale || failed;

  const kicker = !last
    ? "עוד לא נרשמה ריצה אוטומטית"
    : failed
      ? "הריצה האוטומטית האחרונה נכשלה"
      : stale
        ? "הניקוי האוטומטי לא רץ"
        : "הניקוי האוטומטי עובד";

  return (
    <section
      className={`admin-card flex flex-wrap items-center gap-5 p-6 ${
        problem ? "border-[var(--adm-danger-line)]" : ""
      }`}
    >
      <div
        className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-full ${
          problem
            ? "bg-[var(--adm-danger-bg)] text-[var(--adm-danger)]"
            : "bg-[var(--adm-ok-bg)] text-[var(--adm-ok)]"
        }`}
      >
        {problem ? <Warning className="h-6 w-6" /> : last ? <Check className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
      </div>
      <div className="min-w-[280px] flex-1">
        <p
          className={`text-[13px] font-bold tracking-[2px] ${
            problem ? "text-[var(--adm-danger)]" : "text-[var(--adm-ok)]"
          }`}
        >
          {kicker}
        </p>
        <p className="mt-1 text-[22px] font-bold">
          {last ? `ריצה אחרונה: ${formatTime(last)}, ${ago(last, now)}` : "היומן יתחיל להתמלא מהלילה הבא"}
        </p>
        <p className="mt-1 text-sm">
          {problem
            ? "הריצה אמורה לקרות כל לילה. כדאי לבדוק את ה-Cron ב-Vercel ואת המשתנה CRON_SECRET."
            : "ה-Cron רץ כל לילה ב-02:00 UTC (04:00 או 05:00 בשעון ישראל)."}
        </p>
      </div>
      <RunPurgeButton dueCountdowns={status.due_countdowns} />
    </section>
  );
}

function SmallCard({
  label,
  value,
  danger = false,
  children,
}: {
  label: string;
  value: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-card px-4.5 py-3.5">
      <p className="text-sm text-[var(--adm-muted)]">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${danger ? "text-[var(--adm-danger)]" : ""}`}>{value}</p>
      <p className="mt-0.5 text-[13px]">{children}</p>
    </div>
  );
}

type Row =
  | { kind: "run"; at: string; run: PurgeRun }
  | { kind: "missing"; at: string };

function RunsTable({ runs, now }: { runs: PurgeRun[]; now: Date }) {
  if (runs.length === 0) {
    return (
      <p className="px-5 pb-5 text-sm text-[var(--adm-muted)]">
        עוד אין ריצות ביומן. הריצה הראשונה תירשם בלילה הקרוב, או כשתריצי את הניקוי ידנית.
      </p>
    );
  }

  const rows: Row[] = [
    ...runs.map((run) => ({ kind: "run" as const, at: run.ran_at, run })),
    ...missingAutoNights(runs, now).map((d) => ({ kind: "missing" as const, at: d.toISOString() })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const cell = "px-2 py-2.5";
  const dash = <span className="text-[var(--adm-muted)]">-</span>;

  return (
    <>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-right text-[13px] text-[var(--adm-muted)]">
            <th className="px-5 py-2.5 font-medium">מתי</th>
            <th className={`${cell} font-medium`}>סוג</th>
            <th className={`${cell} font-medium`}>ספירות שנמחקו</th>
            <th className={`${cell} font-medium`}>תמונות שנמחקו</th>
            <th className={`${cell} font-medium`}>לחיצות שסוכמו</th>
            <th className="px-5 py-2.5 font-medium">מצב</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) =>
            row.kind === "missing" ? (
              <tr key={`m-${row.at}`} className="border-t border-[var(--adm-line-soft)] bg-[var(--adm-danger-bg)]">
                <td className="whitespace-nowrap px-5 py-2.5">{formatTime(row.at)}</td>
                <td className={cell}>אוטומטית</td>
                <td className={cell}>{dash}</td>
                <td className={cell}>{dash}</td>
                <td className={cell}>{dash}</td>
                <td className="px-5 py-2.5">
                  <span className="admin-chip" data-tone="danger">לא נרשמה ריצה</span>
                </td>
              </tr>
            ) : (
              <RunRow key={`r-${row.at}`} run={row.run} cell={cell} dash={dash} />
            ),
          )}
        </tbody>
      </table>
      <p className="px-5 pb-4 pt-3 text-[13px] text-[var(--adm-muted)]">
        30 הריצות האחרונות. &quot;לא נרשמה ריצה&quot; מופיע כשעבר לילה בלי שה-Cron קרא לכתובת.
      </p>
    </>
  );
}

function RunRow({ run, cell, dash }: { run: PurgeRun; cell: string; dash: React.ReactNode }) {
  const partial =
    run.ok && run.queued_images != null && run.removed_images != null && run.removed_images < run.queued_images;
  const n = (v: number | null) => (v == null ? dash : v);

  return (
    <tr className="border-t border-[var(--adm-line-soft)]">
      <td className="whitespace-nowrap px-5 py-2.5">{formatTime(run.ran_at)}</td>
      <td className={cell}>{run.source === "auto" ? "אוטומטית" : "ידנית"}</td>
      <td className={cell}>{n(run.deleted_countdowns)}</td>
      <td className={cell}>{n(run.removed_images)}</td>
      <td className={cell}>{n(run.rolled_up_clicks)}</td>
      <td className="px-5 py-2.5">
        {!run.ok ? (
          <>
            <span className="admin-chip" data-tone="danger">נכשלה</span>
            {run.error && (
              <span dir="ltr" className="mr-2 font-mono text-xs text-[var(--adm-muted)]">
                {run.error}
              </span>
            )}
          </>
        ) : partial ? (
          <>
            <span className="admin-chip" data-tone="warn">חלקית</span>
            <span className="mr-2 text-xs text-[var(--adm-muted)]">
              {(run.queued_images ?? 0) - (run.removed_images ?? 0)} תמונות לא נמחקו מ-Storage
            </span>
          </>
        ) : (
          <span className="admin-chip" data-tone="ok">הצליחה</span>
        )}
      </td>
    </tr>
  );
}
