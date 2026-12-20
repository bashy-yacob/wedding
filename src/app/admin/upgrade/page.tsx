import { isAdmin } from "@/lib/admin-auth";
import { getGiftSummary, getUpgradeEmails, getUpgradeSummary, isAdminError } from "@/lib/admin-data";
import { num, shekel } from "@/lib/admin-range";
import { conversionRate } from "@/lib/campaign";
import { UPGRADE_PRICE } from "@/lib/upgrade";
import { ErrorBox, PageHeader, Section, StatCard } from "../_ui";

// ============================================================================
// /admin/upgrade — בדיקת ביקוש לשדרוג בתשלום. כמה יוצרים לחצו על "שדרוג",
// כמה השאירו מייל, ורשימת המיילים. אין כאן תשלום: רק לחיצות ומיילים
// (UpgradeButton → log_upgrade_interest, migration 0020).
// ============================================================================

export const dynamic = "force-dynamic";

const PLACE_LABEL = { edit: "יוצר · עמוד העריכה", page: "יוצר · עמוד הספירה", gift: "אורח · מתנה" } as const;

const HINT = "ודאי שמיגרציות 0020 ו-0025 רצו ב-Supabase, ושהסיסמה (set_admin_password) זהה ל-ADMIN_PASSWORD ב-Vercel.";

const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("he-IL", {
    day: "numeric",
    month: "numeric",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jerusalem",
  }).format(new Date(iso));

export default async function UpgradePage() {
  if (!(await isAdmin())) return null;

  const [summary, gift, emails] = await Promise.all([getUpgradeSummary(), getGiftSummary(), getUpgradeEmails()]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="שדרוג"
        sub={`בדיקת ביקוש במחיר ${UPGRADE_PRICE} ש״ח: יוצרי ספירות רואים כפתור "שדרוג", ואורחים רואים "מתנה לחתן ולכלה". עדיין לא גובים כסף, רק סופרים לחיצות ומיילים.`}
      />

      <h2 className="font-display -mb-2 text-[22px] font-bold">יוצרי הספירות</h2>

      {isAdminError(summary) ? (
        <ErrorBox error={summary.error} hint={HINT} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="לחיצות על שדרוג"
            value={num(summary.clicks)}
            sub={`עמוד העריכה ${num(summary.clicks_edit)} · עמוד הספירה ${num(summary.clicks_page)}`}
          />
          <StatCard label="ספירות שלחצו" value={num(summary.clicked_countdowns)} sub="כל ספירה נספרת פעם אחת" />
          <StatCard
            label="השאירו מייל"
            value={num(summary.emails)}
            sub={(() => {
              const r = conversionRate(summary.emails, summary.clicked_countdowns);
              return r === null ? "מתוך הספירות שלחצו" : `${r}% מהספירות שלחצו`;
            })()}
            highlight
          />
          <StatCard
            label="אם כולם ישלמו"
            value={shekel(summary.emails * UPGRADE_PRICE)}
            sub={summary.first_at ? `מאז ${dateTime(summary.first_at)}` : "עוד אין לחיצות"}
          />
        </div>
      )}

      <h2 className="font-display -mb-2 text-[22px] font-bold">אורחים · מתנה לבני הזוג</h2>
      {isAdminError(gift) ? (
        <ErrorBox error={gift.error} hint={HINT} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="לחיצות על מתנה" value={num(gift.clicks)} sub="פעם אחת לכל ביקור" />
          <StatCard label="ספירות שאורחים לחצו בהן" value={num(gift.clicked_countdowns)} />
          <StatCard
            label="השאירו מייל"
            value={num(gift.emails)}
            sub={`ב-${num(gift.email_countdowns)} ספירות שונות`}
            highlight
          />
          <StatCard
            label="אם כל ספירה תשודרג פעם אחת"
            value={shekel(gift.email_countdowns * UPGRADE_PRICE)}
            sub={gift.first_at ? `מאז ${dateTime(gift.first_at)}` : "עוד אין לחיצות"}
          />
        </div>
      )}

      <Section
        title="המיילים שהושארו"
        sub="מי שביקש לקבל עדכון כשהשדרוג יהיה מוכן, יוצרים ואורחים יחד. ספירה שכבר נמחקה מסומנת, המייל נשמר."
      >
        {isAdminError(emails) ? (
          <ErrorBox error={emails.error} hint={HINT} />
        ) : emails.length === 0 ? (
          <p className="text-sm text-[var(--adm-muted)]">עוד אף אחד לא השאיר מייל.</p>
        ) : (
          <>
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-right text-[13px] text-[var(--adm-muted)]">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">מייל</th>
                    <th className="px-2 py-2.5 font-medium">ספירה</th>
                    <th className="px-2 py-2.5 font-medium">מי ואיפה</th>
                    <th className="px-5 py-2.5 font-medium">מתי</th>
                  </tr>
                </thead>
                <tbody>
                  {emails.map((e) => (
                    <tr key={`${e.email}-${e.created_at}`} className="border-t border-[var(--adm-line-soft)]">
                      <td dir="ltr" className="px-5 py-2.5 text-right">{e.email}</td>
                      <td className="px-2 py-2.5">
                        {e.slug && e.still_live ? (
                          <a href={`/c/${e.slug}`} target="_blank" rel="noopener noreferrer" className="underline">
                            {e.slug}
                          </a>
                        ) : (
                          <span className="text-[var(--adm-muted)]">נמחקה</span>
                        )}
                      </td>
                      <td className="px-2 py-2.5">{PLACE_LABEL[e.placement] ?? e.placement}</td>
                      <td className="whitespace-nowrap px-5 py-2.5">{dateTime(e.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-sm text-[var(--adm-muted)]">כל המיילים, להעתקה:</p>
            <p
              dir="ltr"
              className="mt-1 select-all break-all rounded-lg bg-[var(--accent-soft)] px-3 py-2 font-mono text-[13px]"
            >
              {[...new Set(emails.map((e) => e.email))].join(", ")}
            </p>
          </>
        )}
      </Section>
    </div>
  );
}
