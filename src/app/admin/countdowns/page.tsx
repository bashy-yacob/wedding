import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import {
  COUNTDOWNS_PER_PAGE,
  getCountdownFacets,
  getPurgeStatus,
  getSiteStats,
  isAdminError,
  listBlessings,
  listCountdowns,
  searchBlessings,
  type AdminCountdown,
  type CountdownFilters,
} from "@/lib/admin-data";
import { num, todayInIsrael } from "@/lib/admin-range";
import { toGregorianString, toHebrewDateString } from "@/lib/hebcal";
import { THEMES, isThemeKey } from "@/lib/themes";
import { Warning } from "@/components/Ornaments";
import { ErrorBox, PageHeader } from "../_ui";
import { RunPurgeButton } from "../system/RunPurgeButton";
import { CountdownsTable, type CountdownRow } from "./CountdownsTable";
import { DeleteBlessingButton } from "./DeleteBlessingButton";

// ============================================================================
// /admin/countdowns — כל הספירות באתר: חיפוש, סינון, מיון, מחיקה ידנית,
// וניהול ברכות (צפייה ומחיקה בלבד — לא עורכים תוכן של משתמשים).
// כל הסינונים בכתובת (GET), כך שאפשר לשמור קישור או לרענן בלי לאבד אותם.
// ============================================================================

export const dynamic = "force-dynamic";

const HINT = "ודאי שהמיגרציות 0017 ו-0018 רצו ב-Supabase.";

type SP = {
  q?: string;
  status?: string;
  type?: string;
  theme?: string;
  blessings?: string;
  sort?: string;
  page?: string;
  open?: string;
  bq?: string;
};

const STATUSES = ["all", "upcoming", "ended", "due"] as const;
const BLESSINGS = ["any", "with", "without"] as const;
const SORTS = ["created", "event", "blessings"] as const;

function pick<T extends string>(v: string | undefined, list: readonly T[], fallback: T): T {
  return (list as readonly string[]).includes(v ?? "") ? (v as T) : fallback;
}

function parseFilters(sp: SP): CountdownFilters {
  return {
    q: sp.q?.slice(0, 80) || undefined,
    status: pick(sp.status, STATUSES, "all"),
    type: sp.type?.slice(0, 40) || undefined,
    theme: sp.theme && isThemeKey(sp.theme) ? sp.theme : undefined,
    blessings: pick(sp.blessings, BLESSINGS, "any"),
    sort: pick(sp.sort, SORTS, "created"),
    page: Math.max(1, Math.min(1000, Number(sp.page) || 1)),
  };
}

/** כתובת עם הסינונים הנוכחיים + שינויים. ערך undefined מוחק פרמטר. */
function hrefWith(f: CountdownFilters, change: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  const base: Record<string, string | undefined> = {
    q: f.q,
    status: f.status === "all" ? undefined : f.status,
    type: f.type,
    theme: f.theme,
    blessings: f.blessings === "any" ? undefined : f.blessings,
    sort: f.sort === "created" ? undefined : f.sort,
    page: f.page && f.page > 1 ? String(f.page) : undefined,
  };
  for (const [k, v] of Object.entries({ ...base, ...change })) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/admin/countdowns?${s}` : "/admin/countdowns";
}

const createdFmt = new Intl.DateTimeFormat("he-IL", {
  day: "numeric",
  month: "numeric",
  year: "2-digit",
  timeZone: "Asia/Jerusalem",
});

function toRow(c: AdminCountdown, f: CountdownFilters, today: string, dueBefore: string): CountdownRow {
  const status = c.upgraded ? "kept" : c.wedding_date < dueBefore ? "due" : c.wedding_date < today ? "ended" : "upcoming";
  return {
    id: c.id,
    slug: c.slug,
    display_names: c.display_names,
    event_type: c.event_type,
    hebrewDate: toHebrewDateString(c.wedding_date),
    gregorianDate: toGregorianString(c.wedding_date),
    createdLabel: createdFmt.format(new Date(c.created_at)),
    blessings: c.blessings_count,
    status,
    themeLabel: isThemeKey(c.theme) ? THEMES[c.theme].label : c.theme,
    accent: c.accent_color && /^#[0-9a-fA-F]{6}$/.test(c.accent_color) ? c.accent_color : null,
    blessingsHref: hrefWith(f, { open: c.id }),
    hasInvitation: c.has_invitation,
  };
}

/** תאריך לפני 3 חודשים (כמו בתנאי של purge_expired_countdowns). */
function threeMonthsAgo(today: string): string {
  const [y, m, d] = today.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 - 3, d));
  return dt.toISOString().slice(0, 10);
}

export default async function CountdownsPage({ searchParams }: { searchParams: Promise<SP> }) {
  if (!(await isAdmin())) return null;

  const sp = await searchParams;
  const f = parseFilters(sp);
  const openId = sp.open && /^[0-9a-f-]{36}$/i.test(sp.open) ? sp.open : undefined;
  const bq = sp.bq?.trim().slice(0, 80) || undefined;

  const [list, site, facets, purge, blessings, found] = await Promise.all([
    listCountdowns(f),
    getSiteStats(),
    getCountdownFacets(),
    getPurgeStatus(),
    openId ? listBlessings(openId) : Promise.resolve(null),
    bq ? searchBlessings(bq) : Promise.resolve(null),
  ]);

  const today = todayInIsrael();
  const dueBefore = threeMonthsAgo(today);
  const due = isAdminError(purge) ? 0 : purge.due_countdowns;

  const total = isAdminError(list) ? 0 : (list[0]?.total_count ?? 0);
  const pages = Math.max(1, Math.ceil(total / COUNTDOWNS_PER_PAGE));
  const openCountdown = !isAdminError(list) ? list.find((c) => c.id === openId) : undefined;

  // סוג האירוע נכתב בחופשיות — בתפריט רק הניסוחים הנפוצים (3 ומעלה);
  // לשאר יש את החיפוש. סוג שנבחר נשאר בתפריט גם אם הוא נדיר.
  const types = isAdminError(facets)
    ? []
    : facets.filter((x) => x.dimension === "event_type" && (x.n >= 3 || x.value === f.type));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="ספירות וברכות" />

      {due > 0 && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--adm-danger-line)] bg-[var(--adm-danger-bg)] px-5 py-4">
          <Warning className="h-6 w-6 shrink-0 text-[var(--adm-danger)]" />
          <div className="min-w-[260px] flex-1">
            <p className="font-bold text-[var(--adm-danger-ink)]">
              {num(due)} ספירות עברו 3 חודשים מהאירוע וממתינות למחיקה
            </p>
            <p className="mt-0.5 text-sm">
              בדרך כלל הניקוי הלילי מוחק אותן. אם הן נשארות, כדאי לבדוק בלשונית{" "}
              <Link href="/admin/system" className="underline">
                מערכת
              </Link>
              .
            </p>
          </div>
          <RunPurgeButton dueCountdowns={due} />
        </div>
      )}

      {/* מצב — כל אריח הוא סינון */}
      {!isAdminError(site) && (
        <nav aria-label="סינון לפי מצב" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ["all", "כל הספירות", site.total_countdowns],
              ["upcoming", "עתידיות", site.upcoming_countdowns],
              ["ended", "הסתיימו", site.ended_countdowns],
              ["due", "ממתינות למחיקה", site.due_for_deletion],
            ] as const
          ).map(([key, label, n]) => {
            const active = f.status === key;
            return (
              <Link
                key={key}
                href={hrefWith(f, { status: key === "all" ? undefined : key, page: undefined, open: undefined })}
                aria-current={active ? "true" : undefined}
                className={`admin-card block px-4 py-3 transition hover:border-[var(--adm-ink)] ${
                  active ? "border-2 border-[var(--adm-ink)]" : ""
                }`}
              >
                <span className="block text-sm text-[var(--adm-muted)]">{label}</span>
                <span
                  className={`block text-2xl font-bold tabular-nums ${
                    key === "due" && n > 0 ? "text-[var(--adm-danger)]" : ""
                  }`}
                >
                  {num(n)}
                </span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* חיפוש וסינון */}
      <form action="/admin/countdowns" method="get" className="flex flex-wrap items-end gap-2.5">
        {f.status !== "all" && <input type="hidden" name="status" value={f.status} />}
        <label className="flex min-w-[240px] flex-1 flex-col gap-1 text-[13px] text-[var(--adm-muted)]">
          חיפוש לפי שמות או כתובת
          <input
            type="search"
            name="q"
            defaultValue={f.q}
            className="admin-card rounded-full px-4 py-2 text-[15px] text-[var(--text)] outline-none focus:border-[var(--adm-ink)]"
          />
        </label>
        <Select label="סוג אירוע" name="type" value={f.type}>
          <option value="">הכול</option>
          {types.map((t) => (
            <option key={t.value} value={t.value}>
              {t.value} ({num(t.n)})
            </option>
          ))}
        </Select>
        <Select label="עיצוב" name="theme" value={f.theme}>
          <option value="">הכול</option>
          {Object.values(THEMES).map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </Select>
        <Select label="ברכות" name="blessings" value={f.blessings === "any" ? "" : f.blessings}>
          <option value="">הכול</option>
          <option value="with">עם ברכות</option>
          <option value="without">בלי ברכות</option>
        </Select>
        <Select label="מיון" name="sort" value={f.sort === "created" ? "" : f.sort}>
          <option value="">חדשות קודם</option>
          <option value="event">לפי תאריך האירוע</option>
          <option value="blessings">הכי הרבה ברכות</option>
        </Select>
        <button type="submit" className="admin-btn">
          סינון
        </button>
        {(f.q || f.type || f.theme || f.blessings !== "any" || f.sort !== "created") && (
          <Link href={hrefWith({ status: f.status }, {})} className="px-2 py-2 text-sm text-[var(--adm-muted)] underline">
            ניקוי
          </Link>
        )}
      </form>

      <div className="flex flex-wrap items-start gap-5">
        <div className="min-w-0 flex-[999_1_640px]">
          {isAdminError(list) ? (
            <ErrorBox error={list.error} hint={HINT} />
          ) : list.length === 0 ? (
            <div className="admin-card p-8 text-center text-sm text-[var(--adm-muted)]">
              לא נמצאו ספירות לפי הסינון הזה.
            </div>
          ) : (
            <>
              <CountdownsTable rows={list.map((c) => toRow(c, f, today, dueBefore))} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--adm-muted)]">
                <span>
                  {num((f.page! - 1) * COUNTDOWNS_PER_PAGE + 1)}-
                  {num(Math.min(f.page! * COUNTDOWNS_PER_PAGE, total))} מתוך {num(total)}
                </span>
                <span className="flex gap-3">
                  {f.page! > 1 && (
                    <Link href={hrefWith(f, { page: String(f.page! - 1) })} className="text-[var(--adm-ink)] underline">
                      הקודם
                    </Link>
                  )}
                  {f.page! < pages && (
                    <Link href={hrefWith(f, { page: String(f.page! + 1) })} className="text-[var(--adm-ink)] underline">
                      הבא
                    </Link>
                  )}
                </span>
              </div>
            </>
          )}
        </div>

        {openId && (
          <aside aria-label="ברכות" className="admin-card flex-[1_1_320px] p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-xl font-bold">
                ברכות{openCountdown ? ` · ${openCountdown.display_names}` : ""}
              </h2>
              <Link href={hrefWith(f, {})} scroll={false} className="text-sm text-[var(--adm-muted)] underline">
                סגירה
              </Link>
            </div>
            <p className="mt-1 text-[13px] text-[var(--adm-muted)]">אפשר רק למחוק ברכה, לא לערוך אותה.</p>
            {blessings && isAdminError(blessings) ? (
              <div className="mt-4">
                <ErrorBox error={blessings.error} hint={HINT} />
              </div>
            ) : !blessings || blessings.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--adm-muted)]">אין ברכות לספירה הזו.</p>
            ) : (
              <ul className="mt-4 flex max-h-[36rem] flex-col gap-2.5 overflow-y-auto">
                {blessings.map((b) => (
                  <BlessingItem key={b.id} id={b.id} author={b.author_name} message={b.message} at={b.created_at} />
                ))}
              </ul>
            )}
          </aside>
        )}
      </div>

      {/* חיפוש מילה בכל הברכות — למשל אחרי תלונה על תוכן פוגע */}
      <section className="admin-card p-5">
        <h2 className="font-display text-[22px] font-bold">חיפוש בברכות</h2>
        <p className="mt-0.5 text-[13px] text-[var(--adm-muted)]">
          מחפש מילה בטקסט או בשם הכותב, בכל הברכות באתר. מיועד לטיפול בתלונה על תוכן.
        </p>
        <form action="/admin/countdowns" method="get" className="mt-3 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="bq">
            מילה לחיפוש בברכות
          </label>
          <input
            id="bq"
            type="search"
            name="bq"
            minLength={2}
            defaultValue={bq}
            className="admin-card min-w-[240px] flex-1 rounded-full px-4 py-2 outline-none focus:border-[var(--adm-ink)]"
          />
          <button type="submit" className="admin-btn">
            חיפוש
          </button>
        </form>
        {found &&
          (isAdminError(found) ? (
            <div className="mt-4">
              <ErrorBox error={found.error} hint={HINT} />
            </div>
          ) : found.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--adm-muted)]">לא נמצאו ברכות עם &quot;{bq}&quot;.</p>
          ) : (
            <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
              {found.map((b) => (
                <BlessingItem
                  key={b.id}
                  id={b.id}
                  author={b.author_name}
                  message={b.message}
                  at={b.created_at}
                  context={
                    <a href={`/c/${b.slug}`} target="_blank" rel="noopener noreferrer" className="underline">
                      {b.display_names}
                    </a>
                  }
                />
              ))}
            </ul>
          ))}
      </section>
    </div>
  );
}

function Select({
  label,
  name,
  value,
  children,
}: {
  label: string;
  name: string;
  value?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-[13px] text-[var(--adm-muted)]">
      {label}
      <select
        name={name}
        defaultValue={value ?? ""}
        className="admin-card rounded-full px-3.5 py-2 text-[15px] text-[var(--text)]"
      >
        {children}
      </select>
    </label>
  );
}

const blessingFmt = new Intl.DateTimeFormat("he-IL", {
  day: "numeric",
  month: "numeric",
  year: "2-digit",
  timeZone: "Asia/Jerusalem",
});

function BlessingItem({
  id,
  author,
  message,
  at,
  context,
}: {
  id: string;
  author: string;
  message: string;
  at: string;
  context?: React.ReactNode;
}) {
  return (
    <li className="rounded-xl border border-[var(--adm-line-soft)] px-3.5 py-3">
      <div className="flex justify-between gap-2 text-[13px]">
        <b>{author}</b>
        <span className="text-[var(--adm-muted)]">{blessingFmt.format(new Date(at))}</span>
      </div>
      {context && <p className="mt-0.5 text-xs text-[var(--adm-muted)]">בספירה: {context}</p>}
      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{message}</p>
      <DeleteBlessingButton id={id} author={author} />
    </li>
  );
}
