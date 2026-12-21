import { formatDayMonth, num, pctChange, ratePct, shekel } from "@/lib/admin-range";
import type { Week } from "@/lib/weekly";
import { ChangeShort, Section } from "./_ui";

// ============================================================================
// WeeklySection — שבוע מול שבוע, ואחוז הלחיצות על פרסומות מתוך הכניסות.
// ארבע עמודות לכל היותר, כדי שהטבלאות ייכנסו בנייד בלי גלילה הצידה.
// ============================================================================

const METRICS: { label: string; get: (w: Week) => number | null; format: (n: number) => string }[] = [
  { label: "כניסות", get: (w) => w.views, format: num },
  { label: "ספירות חדשות", get: (w) => w.countdowns, format: num },
  { label: "ברכות חדשות", get: (w) => w.blessings, format: num },
  { label: "לחיצות על פרסומות", get: (w) => w.clicks, format: num },
  { label: "אחוז לחיצות", get: (w) => w.rate, format: ratePct },
  { label: "הכנסה משוערת", get: (w) => w.revenue, format: shekel },
];

function change(current: number | null, previous: number | null) {
  const pct = current === null || previous === null ? null : pctChange(current, previous);
  return pct === null ? <span className="text-[var(--adm-muted)]">-</span> : <ChangeShort pct={pct} />;
}

const cell = (v: number | null, format: (n: number) => string) =>
  v === null ? <span className="text-[var(--adm-muted)]">-</span> : format(v);

/** 14.12-20.12, תמיד מהמוקדם למאוחר משמאל לימין */
function Range({ week }: { week: Week }) {
  return (
    <span dir="ltr" className="inline-block whitespace-nowrap text-[11px] tabular-nums sm:text-[13px]">
      {formatDayMonth(week.from)}-{formatDayMonth(week.to)}
    </span>
  );
}

const TH = "py-2 pl-1.5 sm:pl-2 font-medium align-bottom";
const TD = "py-2.5 pl-1.5 sm:pl-2 tabular-nums";

export function WeeklySection({ weeks }: { weeks: Week[] }) {
  const [current, previous] = weeks;
  if (!current || !previous) return null;
  // לכל שבוע משווים לשבוע שלפניו; שבועות בלי כניסות ובלי לחיצות לא מוצגים
  const history = weeks
    .map((week, i) => ({ week, before: weeks[i + 1] }))
    .filter(({ week }) => week.views !== null || week.clicks !== null);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Section title="שבוע מול שבוע" sub="שבעה ימים מלאים מול השבעה שלפניהם. היום לא נכלל.">
        <table className="w-full text-[13px] sm:text-sm">
          <thead className="text-right text-[13px] text-[var(--adm-muted)]">
            <tr>
              <th className={TH}>
                <span className="sr-only">נתון</span>
              </th>
              <th className={TH}>
                השבוע
                <br />
                <Range week={current} />
              </th>
              <th className={TH}>
                קודם
                <br />
                <Range week={previous} />
              </th>
              <th className={TH}>שינוי</th>
            </tr>
          </thead>
          <tbody>
            {METRICS.map((m) => (
              <tr key={m.label} className="border-t border-[var(--adm-line-soft)]">
                <th scope="row" className="py-2.5 pl-1.5 text-right font-normal sm:pl-2">
                  {m.label}
                </th>
                <td className={`${TD} font-bold`}>{cell(m.get(current), m.format)}</td>
                <td className={TD}>{cell(m.get(previous), m.format)}</td>
                <td className={`${TD} whitespace-nowrap`}>{change(m.get(current), m.get(previous))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section
        title="אחוז לחיצות לפי שבוע"
        sub="כמה לחיצות על פרסומות היו מכל 100 כניסות לאתר, והשינוי מהשבוע שלפניו."
      >
        {history.length === 0 ? (
          <p className="text-sm text-[var(--adm-muted)]">יופיע אחרי שבוע מלא של נתונים.</p>
        ) : (
          <table className="w-full text-[13px] sm:text-sm">
            <thead className="text-right text-[13px] text-[var(--adm-muted)]">
              <tr>
                <th className={TH}>שבוע</th>
                <th className={TH}>כניסות</th>
                <th className={TH}>לחיצות</th>
                <th className={TH}>אחוז</th>
              </tr>
            </thead>
            <tbody>
              {history.map(({ week, before }) => (
                <tr key={week.from} className="border-t border-[var(--adm-line-soft)] align-top">
                  <th scope="row" className="py-2.5 pl-1.5 text-right font-normal sm:pl-2">
                    <Range week={week} />
                  </th>
                  {(
                    [
                      [week.views, before?.views, num],
                      [week.clicks, before?.clicks, num],
                      [week.rate, before?.rate, ratePct],
                    ] as const
                  ).map(([v, b, format], i) => (
                    <td key={i} className={TD}>
                      <span className={i === 2 ? "font-bold" : ""}>{cell(v, format)}</span>
                      {v !== null && b != null && <span className="block text-xs">{change(v, b)}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </div>
  );
}
