import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import { isAdminError } from "@/lib/admin-data";
import { monthDays, monthLabel, num, recentMonths, todayInIsrael } from "@/lib/admin-range";
import { FREE_SPOTS, categoryLabel, spotsLeft } from "@/lib/vendors";
import { EMPTY_STATS, listInquiries, listVendors, signupClicks, vendorStats } from "@/lib/vendors-admin";
import { endsSoon, inquiryForwardText, isExpired, vendorReportText } from "@/lib/vendor-report";
import { gmailComposeUrl } from "@/lib/contact";
import { ErrorBox, PageHeader, Section, StatCard } from "../_ui";
import { VendorForm } from "./VendorForm";
import { CopyText, MarkHandled } from "./InquiryActions";

// ============================================================================
// /admin/vendors — מדור הספקים: רשימה, הוספה ועריכה, דוח חודשי ופניות.
// ?month=YYYY-MM  החודש לסטטיסטיקה (ברירת מחדל: החודש הנוכחי)
// ?edit=<id>|new  טופס עריכה/הוספה      ?report=<id>  דוח חודשי לספק
// ============================================================================

export const dynamic = "force-dynamic";

const HINT = "ודאי שמיגרציה 0021 רצה ב-Supabase, ושהסיסמה (set_admin_password) זהה ל-ADMIN_PASSWORD ב-Vercel.";

const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("he-IL", {
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jerusalem",
  }).format(new Date(iso));

const PLACEMENT_LABEL: Record<string, string> = {
  "vendors-page": "כפתור עליון",
  "vendors-band": "פס ההצעה",
  footer: "הפוטר (ישן)",
};

const shortDate = (d: string) => d.split("-").reverse().map(Number).join(".");

type SP = Promise<{ month?: string; edit?: string; report?: string; saved?: string }>;

export default async function VendorsAdminPage({ searchParams }: { searchParams: SP }) {
  if (!(await isAdmin())) return null;
  const sp = await searchParams;

  const today = todayInIsrael();
  const months = recentMonths(6, today);
  const month = sp.month && months.includes(sp.month) ? sp.month : months[0];
  const days = monthDays(month, today);
  const from = days[days.length - 1] ?? today;
  const to = days[0] ?? today;

  const [vendors, stats, inquiries, signups] = await Promise.all([
    listVendors(),
    vendorStats(from, to),
    listInquiries(90),
    signupClicks(90),
  ]);

  if (isAdminError(vendors)) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="ספקים" />
        <ErrorBox error={vendors.error} hint={HINT} />
      </div>
    );
  }

  const statsOf = (id: string) => (isAdminError(stats) ? EMPTY_STATS : (stats.get(id) ?? EMPTY_STATS));
  const live = vendors.filter((v) => v.active && !isExpired(v.ends_on, today));
  const soon = live.filter((v) => endsSoon(v.ends_on, today));
  const editing = sp.edit === "new" ? null : vendors.find((v) => v.id === sp.edit);
  const reportFor = vendors.find((v) => v.id === sp.report);
  const openInquiries = isAdminError(inquiries) ? 0 : inquiries.filter((i) => !i.handled).length;
  const q = (extra: Record<string, string>) => `/admin/vendors?${new URLSearchParams({ month, ...extra })}`;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="ספקים" sub={`${num(vendors.length)} ספקים · ${num(live.length)} פעילים · נתונים ל${monthLabel(month)}`}>
        <nav aria-label="חודש" className="admin-card flex gap-1 rounded-full p-1 text-sm">
          {months.slice(0, 3).map((m) => (
            <Link
              key={m}
              href={`/admin/vendors?month=${m}`}
              aria-current={m === month ? "true" : undefined}
              className={`rounded-full px-3.5 py-1.5 ${m === month ? "bg-[var(--adm-ink)] font-bold text-[var(--on-accent)]" : "hover:bg-[var(--accent-soft)]"}`}
            >
              {monthLabel(m)}
            </Link>
          ))}
        </nav>
        <a href="/vendors" target="_blank" rel="noopener noreferrer" className="admin-btn" data-variant="ghost">
          דף הספקים באתר
        </a>
        <a href="/vendors/join" target="_blank" rel="noopener noreferrer" className="admin-btn" data-variant="ghost">
          עמוד ההסבר לספקים
        </a>
        <Link href={q({ edit: "new" })} className="admin-btn">
          הוספת ספק
        </Link>
      </PageHeader>

      {sp.saved && (
        <p role="status" className="admin-chip self-start" data-tone="ok">
          הספק נשמר. השינוי יופיע באתר תוך כמה דקות.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="ספקים פעילים" value={num(live.length)} sub={`נותרו ${spotsLeft(live.length)} מתוך ${FREE_SPOTS} מקומות חינם`} />
        <StatCard
          label='לחיצות על "אני רוצה להצטרף"'
          value={isAdminError(signups) ? "—" : num(signups.reduce((a, r) => a + r.clicks, 0))}
          sub={
            isAdminError(signups)
              ? "לא נטען"
              : signups.length
                ? signups.map((r) => `${PLACEMENT_LABEL[r.placement] ?? r.placement} ${num(r.clicks)}`).join(" · ")
                : "ב-90 הימים האחרונים"
          }
          highlight
        />
        <StatCard label="פניות שממתינות להעברה" value={num(openInquiries)} />
      </div>

      {soon.length > 0 && (
        <div role="status" className="admin-card flex items-center gap-3 p-4 text-[15px]" style={{ background: "var(--adm-warn-bg)", color: "var(--adm-warn)" }}>
          <span>
            <b>{soon.length === 1 ? "ספק אחד" : `${soon.length} ספקים`}</b> מסתיימים בשבוע הקרוב: {soon.map((v) => v.name).join(", ")}. כדאי להזכיר להם לחדש.
          </span>
        </div>
      )}

      {(sp.edit === "new" || editing) && <VendorForm key={sp.edit} vendor={editing ?? null} />}

      <Section title="הספקים" sub={`הצגות, כניסות, לחיצות ופניות ב${monthLabel(month)}.`}>
        {vendors.length === 0 ? (
          <p className="text-sm text-[var(--adm-muted)]">עוד אין ספקים. לחצי על &quot;הוספת ספק&quot; כדי להוסיף את הראשון.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="text-right text-[13px] text-[var(--adm-muted)]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">שם העסק</th>
                  <th className="px-2 py-2.5 font-medium">תחום</th>
                  <th className="px-2 py-2.5 font-medium">סוג</th>
                  <th className="px-2 py-2.5 font-medium">מצב</th>
                  <th className="px-2 py-2.5 font-medium">בתוקף עד</th>
                  <th className="px-2 py-2.5 font-medium">הצגות</th>
                  <th className="px-2 py-2.5 font-medium">כניסות</th>
                  <th className="px-2 py-2.5 font-medium">לחיצות</th>
                  <th className="px-2 py-2.5 font-medium">פניות</th>
                  <th className="px-5 py-2.5 font-medium">
                    <span className="sr-only">פעולות</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {vendors.map((v) => {
                  const s = statsOf(v.id);
                  const expired = isExpired(v.ends_on, today);
                  const state = !v.active ? ["כבוי", undefined] : expired ? ["פג תוקף", "danger"] : ["פעיל", "ok"];
                  return (
                    <tr key={v.id} className="border-t border-[var(--adm-line-soft)]">
                      <th scope="row" className="px-5 py-2.5 text-right font-semibold">
                        {v.active && !expired ? (
                          <a href={`/vendors/${v.slug}`} target="_blank" rel="noopener noreferrer" className="underline">
                            {v.name}
                          </a>
                        ) : (
                          v.name
                        )}
                      </th>
                      <td className="px-2 py-2.5">{categoryLabel(v.category)}</td>
                      <td className="px-2 py-2.5">{v.kind === "featured" ? "מומלץ" : "רישום"}</td>
                      <td className="px-2 py-2.5">
                        <span className="admin-chip" data-tone={state[1]} style={state[1] ? undefined : { background: "var(--adm-line-soft)" }}>
                          {state[0]}
                        </span>
                      </td>
                      <td className={`px-2 py-2.5 ${endsSoon(v.ends_on, today) ? "font-bold text-[var(--adm-warn)]" : ""}`}>
                        {v.ends_on ? shortDate(v.ends_on) : "ללא"}
                      </td>
                      <td className="px-2 py-2.5">{num(s.impressions)}</td>
                      <td className="px-2 py-2.5">{num(s.page_views)}</td>
                      <td className="px-2 py-2.5">{num(s.phone + s.site)}</td>
                      <td className="px-2 py-2.5">{num(s.inquiries)}</td>
                      <td className="whitespace-nowrap px-5 py-2.5">
                        <Link href={q({ edit: v.id })} className="underline">
                          עריכה
                        </Link>
                        {" · "}
                        <Link href={q({ report: v.id })} className="underline">
                          דוח
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {isAdminError(stats) && <p className="mt-3 text-sm text-[var(--adm-danger)]">לא הצלחנו לטעון את המספרים: {stats.error}</p>}
      </Section>

      {reportFor && (() => {
        const s = statsOf(reportFor.id);
        const text = vendorReportText(reportFor.name, monthLabel(month), s);
        return (
          <Section title={`דוח חודשי: ${reportFor.name}`} sub={`${categoryLabel(reportFor.category)} · ${monthLabel(month)}`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="הוצג בדפים" value={num(s.impressions)} />
              <StatCard label="כניסות לעמוד העסק" value={num(s.page_views)} />
              <StatCard label="לחיצות על טלפון ועל האתר" value={num(s.phone + s.site)} sub={`טלפון ${num(s.phone)} · אתר ${num(s.site)}`} />
              <StatCard label="פניות דרך הטופס" value={num(s.inquiries)} highlight />
            </div>
            <p className="mt-4 whitespace-pre-line rounded-xl bg-[var(--accent-soft)] p-4 text-[15px] leading-7">{text}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyText text={text} label="העתקת הדוח" />
              {reportFor.inquiry_email && (
                <a
                  href={gmailComposeUrl({
                    subject: `הדוח החודשי שלכם ב"עד החתונה": ${monthLabel(month)}`,
                    body: text,
                    to: reportFor.inquiry_email,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-btn"
                  data-variant="ghost"
                >
                  שליחה במייל לספק
                </a>
              )}
            </div>
          </Section>
        );
      })()}

      <Section title="פניות" sub={`פניות מטופס "השאירו פרטים" ב-90 הימים האחרונים${openInquiries ? ` · ${openInquiries} ממתינות להעברה` : ""}.`}>
        {isAdminError(inquiries) ? (
          <ErrorBox error={inquiries.error} hint={HINT} />
        ) : inquiries.length === 0 ? (
          <p className="text-sm text-[var(--adm-muted)]">עוד אין פניות.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {inquiries.map((i) => {
              const fwd = inquiryForwardText(i);
              const href = i.inquiry_email
                ? gmailComposeUrl({ ...fwd, to: i.inquiry_email })
                : null;
              return (
                <li key={i.id} className={`rounded-xl border border-[var(--adm-line)] p-4 ${i.handled ? "opacity-60" : ""}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {i.name} · <span dir="ltr">{i.phone}</span>
                    </p>
                    <p className="text-[13px] text-[var(--adm-muted)]">
                      ל{i.vendor_name} · {dateTime(i.created_at)}
                    </p>
                  </div>
                  {i.event_date && <p className="mt-1 text-sm">תאריך: {i.event_date}</p>}
                  {i.message && <p className="mt-1 whitespace-pre-line text-sm text-[var(--adm-muted)]">{i.message}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {href && (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="admin-btn !px-3 !py-1.5 !text-[13px]">
                        העברה לספק במייל
                      </a>
                    )}
                    <MarkHandled id={i.id} handled={i.handled} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}
