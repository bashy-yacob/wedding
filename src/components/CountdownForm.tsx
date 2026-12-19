"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import "@/app/design-v2.css";
import { Rings, ArrowLeft } from "@/components/Ornaments";
import { ThemePicker } from "@/components/ThemePicker";
import { CustomDesignPicker } from "@/components/CustomDesignPicker";
import { HebrewDateInput, type HebrewDateValue } from "@/components/HebrewDateInput";
import { CountdownPreview } from "@/components/CountdownPreview";
import { InvitationUpload } from "@/components/InvitationUpload";
import { AdSlot } from "@/components/AdSlot";
import { VendorsLink } from "@/components/VendorsLink";
import type { VendorsAudience } from "@/lib/vendors";
import { CampaignFields } from "@/components/CampaignTracker";
import {
  DEFAULT_THEME,
  customThemeVars,
  type ThemeKey,
  type FontKey,
} from "@/lib/themes";
import { gregorianFromHebrew, currentHebrewYear } from "@/lib/hebcal";
import { months } from "@hebcal/core";

// מצב הטופס משותף ליצירה ולעריכה — שתי ה-Server Actions מחזירות אותו מבנה.
export interface CountdownFormState {
  error?: string;
}

type FormAction = (
  prev: CountdownFormState,
  formData: FormData,
) => Promise<CountdownFormState>;

export interface CountdownFormInitial {
  eventType: string;
  displayNames: string;
  weddingDate: string; // לועזי 'YYYY-MM-DD' (מקור האמת ב-DB)
  weddingTime: string; // 'HH:MM'
  blessing: string;
  theme: ThemeKey;
  accentColor: string | null;
  fontKey: FontKey | null;
  showGregorian: boolean;
  allowBlessings: boolean;
  invitationPath: string | null;
  invitationPreview: string | null;
  /** גרסת העיצוב של הספירה הקיימת (עריכה). ביצירה — חדשה = 2 */
  designVersion?: 1 | 2;
}

interface CountdownFormProps {
  action: FormAction;
  heading: string;
  submitLabel: string;
  pendingLabel: string;
  /** ערכים התחלתיים — לעריכה בלבד. בהיעדרם הטופס ריק (יצירה). */
  initial?: CountdownFormInitial;
  /** מפתח העריכה — נשלח כשדה נסתר במצב עריכה בלבד. */
  /** תוכן מעל הטופס (למשל "כבר יצרתם ספירה" בדף היצירה) */
  notice?: React.ReactNode;
  editToken?: string;
  /** סוג אירוע למילוי-מראש (מגיע מדפי הנחיתה, למשל ?event=בר מצווה). */
  defaultEventType?: string;
  /** באנר פרסומת ריבועי מתחת לתצוגה המקדימה — בדף היצירה בלבד, לא בעריכה. */
  showAd?: boolean;
  /** למי פונה קישור הספקים בדף היצירה (ראו VendorsLink). */
  vendorsAudience?: VendorsAudience;
}

const fieldClass =
  "w-full rounded-md border border-[var(--accent)]/40 bg-[var(--surface)] px-4 py-3 text-[var(--text)] outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/15";
const labelClass = "mb-2 block text-sm font-bold";

export function CountdownForm({
  action,
  heading,
  submitLabel,
  pendingLabel,
  initial,
  editToken,
  defaultEventType,
  showAd = false,
  vendorsAudience,
  notice,
}: CountdownFormProps) {
  const isEdit = Boolean(editToken);

  const [state, formAction, pending] = useActionState<CountdownFormState, FormData>(
    action,
    {},
  );

  const [theme, setTheme] = useState<ThemeKey>(initial?.theme ?? DEFAULT_THEME);
  // התאמה אישית מעל עיצוב הבסיס (null = ערכי הבסיס)
  const [accentColor, setAccentColor] = useState<string | null>(
    initial?.accentColor ?? null,
  );
  const [fontKey, setFontKey] = useState<FontKey | null>(
    initial?.fontKey ?? null,
  );
  // בעריכה מציגים את התאריך הלועזי השמור (מקור האמת); אפשר לעבור ללוח עברי בכל עת.
  const [dateMode, setDateMode] = useState<"greg" | "hebrew">(
    initial ? "greg" : "hebrew",
  );
  const [gregDate, setGregDate] = useState(initial?.weddingDate ?? "");
  const [hebDate, setHebDate] = useState<HebrewDateValue>({
    day: 1,
    month: months.TISHREI,
    year: currentHebrewYear(),
  });

  // שדות נשלטים שמזינים את התצוגה המקדימה החיה
  const [eventType, setEventType] = useState(
    initial?.eventType ?? defaultEventType?.slice(0, 30) ?? "חתונה",
  );
  const [displayNames, setDisplayNames] = useState(initial?.displayNames ?? "");
  const [weddingTime, setWeddingTime] = useState(initial?.weddingTime ?? "");
  const [blessing, setBlessing] = useState(initial?.blessing ?? "");
  const [showGregorian, setShowGregorian] = useState(initial?.showGregorian ?? true);
  const [allowBlessings, setAllowBlessings] = useState(
    initial?.allowBlessings ?? true,
  );
  const [invitationPath, setInvitationPath] = useState<string | null>(
    initial?.invitationPath ?? null,
  );
  const [invitationPreview, setInvitationPreview] = useState<string | null>(
    initial?.invitationPreview ?? null,
  );

  // הערך הלועזי שיישמר ב-DB (גם כשמזינים בלוח עברי)
  const weddingDate =
    dateMode === "greg"
      ? gregDate
      : gregorianFromHebrew(hebDate.day, hebDate.month, hebDate.year);

  // דריסות משתני CSS להתאמה האישית (ריק = ערכי הבסיס)
  const customStyle = customThemeVars({ accentColor, fontKey }) as React.CSSProperties;

  return (
    <main data-theme={theme} data-design="2" style={customStyle} className="v2 min-h-screen">
      {/* בדף היצירה יש כבר את הנאבבר של האתר (SiteHeader) — השורה הזו רק בעריכה */}
      {isEdit && (
        <header className="v2-topbar">
          <Link href="/" className="v2-brand">
            <Rings className="h-[22px] w-9" />
            עד החתונה
          </Link>
          <Link href="/" className="v2-back">
            <ArrowLeft className="h-4 w-4" />
            חזרה לעמוד הבית
          </Link>
        </header>
      )}

      <div className="mx-auto max-w-5xl px-5 pb-16 pt-8">
        <div className="v2-pagehead">
          <h1>{heading}</h1>
          {!isEdit && (
            <p>ממלאים כמה פרטים, בוחרים עיצוב, ומקבלים קישור ייחודי. בלי הרשמה, בחינם.</p>
          )}
        </div>

        {notice}

        <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
          {/* ------------------------ תצוגה מקדימה חיה ------------------------ */}
          <div className="order-2 lg:order-2 lg:sticky lg:top-8 lg:self-start">
            <p className="v2-previewlabel">תצוגה מקדימה</p>
            <CountdownPreview
              eventType={eventType}
              displayNames={displayNames}
              weddingDate={weddingDate}
              weddingTime={weddingTime}
              blessing={blessing}
              theme={theme}
              accentColor={accentColor}
              fontKey={fontKey}
              showGregorian={showGregorian}
              invitationPreview={invitationPreview}
              design={initial?.designVersion ?? 2}
            />

            {/* פרסומת ריבועית מתחת לתצוגה המקדימה — בדף היצירה בלבד (showAd) */}
            {showAd && <AdSlot slot="sidebar" className="ad-create-sidebar" lazy />}
            {showAd && <VendorsLink eventType={eventType} audience={vendorsAudience} className="mt-6" />}
          </div>

          {/* ----------------------------- הטופס ----------------------------- */}
          <form action={formAction} className="v2-formcard order-1 space-y-6 lg:order-1">
            {editToken && (
              <input type="hidden" name="edit_token" value={editToken} />
            )}
            {!editToken && <CampaignFields />}

            <div>
              <label htmlFor="event_type" className={labelClass}>
                סוג האירוע
              </label>
              <input
                id="event_type"
                name="event_type"
                maxLength={30}
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                placeholder="חתונה"
                className={fieldClass}
              />
              <p className="mt-2 text-xs text-[var(--muted)]">
                קובע את השורה הראשונה: &quot;הספירה ל{eventType || "חתונה"} של…&quot;.
                למשל: בר מצווה, ברית, יום הולדת.
              </p>
            </div>

            <div>
              <label htmlFor="display_names" className={labelClass}>
                שמות או כיתוב
              </label>
              <input
                id="display_names"
                name="display_names"
                required
                maxLength={80}
                value={displayNames}
                onChange={(e) => setDisplayNames(e.target.value)}
                placeholder="לדוגמה: חיים ושרה"
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass}>תאריך החתונה</label>
              <div className="mb-3 inline-flex rounded-xl border border-[var(--accent)]/25 p-1 text-sm">
                <button
                  type="button"
                  onClick={() => setDateMode("greg")}
                  className={`rounded-lg px-4 py-1.5 transition ${
                    dateMode === "greg"
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  לועזי
                </button>
                <button
                  type="button"
                  onClick={() => setDateMode("hebrew")}
                  className={`rounded-lg px-4 py-1.5 transition ${
                    dateMode === "hebrew"
                      ? "bg-[var(--accent)] text-[var(--on-accent)]"
                      : "text-[var(--muted)]"
                  }`}
                >
                  עברי
                </button>
              </div>

              {dateMode === "greg" ? (
                <input
                  type="date"
                  value={gregDate}
                  onChange={(e) => setGregDate(e.target.value)}
                  required
                  className={fieldClass}
                />
              ) : (
                <HebrewDateInput value={hebDate} onChange={setHebDate} />
              )}

              <input type="hidden" name="wedding_date" value={weddingDate} />
            </div>

            <div>
              <label htmlFor="wedding_time" className={labelClass}>
                שעה (אופציונלי)
              </label>
              <input
                id="wedding_time"
                name="wedding_time"
                type="time"
                value={weddingTime}
                onChange={(e) => setWeddingTime(e.target.value)}
                className={fieldClass}
              />
              <p className="mt-2 text-xs text-[var(--muted)]">
                לספירה קצרה (פחות מיממה) הזינו שעה — כך הספירה תרוץ עד לשעה
                המדויקת. בלי שעה, הספירה מסתיימת בתחילת היום.
              </p>
            </div>

            <div>
              <label htmlFor="blessing" className={labelClass}>
                הודעת ברכה (אופציונלי)
              </label>
              <textarea
                id="blessing"
                name="blessing"
                maxLength={280}
                rows={3}
                value={blessing}
                onChange={(e) => setBlessing(e.target.value)}
                placeholder="בשעה טובה ומוצלחת!"
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass}>הזמנת החתונה (אופציונלי)</label>
              <InvitationUpload
                previewUrl={invitationPreview}
                onChange={(path, preview) => {
                  setInvitationPath(path);
                  setInvitationPreview(preview);
                }}
              />
              <input
                type="hidden"
                name="invitation_path"
                value={invitationPath ?? ""}
              />
            </div>

            <div>
              <label className={labelClass}>ערכת עיצוב</label>
              <ThemePicker value={theme} onChange={setTheme} />
              <input type="hidden" name="theme" value={theme} />
            </div>

            <details className="rounded-2xl border border-[var(--accent)]/20 bg-[var(--surface)]/40 p-4">
              <summary className="cursor-pointer text-sm font-medium">
                התאמה אישית (אופציונלי)
                <span className="mr-2 text-xs font-normal text-[var(--muted)]">
                  צבע דגש ופונט משלכם
                </span>
              </summary>
              <div className="mt-4">
                <CustomDesignPicker
                  accentColor={accentColor}
                  onAccentChange={setAccentColor}
                  fontKey={fontKey}
                  onFontChange={setFontKey}
                />
              </div>
            </details>
            <input type="hidden" name="accent_color" value={accentColor ?? ""} />
            <input type="hidden" name="font_key" value={fontKey ?? ""} />

            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="show_gregorian"
                  checked={showGregorian}
                  onChange={(e) => setShowGregorian(e.target.checked)}
                  className="h-5 w-5 accent-[var(--accent)]"
                />
                <span className="text-sm">הצגת תאריך לועזי קטן לצד העברי</span>
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="allow_blessings"
                  checked={allowBlessings}
                  onChange={(e) => setAllowBlessings(e.target.checked)}
                  className="h-5 w-5 accent-[var(--accent)]"
                />
                <span className="text-sm">לאפשר קיר ברכות</span>
              </label>
            </div>

            {state.error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {state.error}
              </p>
            )}

            {!isEdit && (
              <p className="text-xs text-[var(--muted)]">
                לאחר היצירה תקבלו קישור עריכה אישי — כך תוכלו לעדכן פרטים או להוסיף
                את ההזמנה גם מאוחר יותר. שמרו אותו!
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-full bg-[var(--accent)] px-8 py-4 text-lg font-semibold text-[var(--on-accent)] shadow-lg shadow-[var(--accent)]/30 transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50"
            >
              {pending ? pendingLabel : submitLabel}
            </button>

            {!isEdit && (
              <p className="text-center text-xs text-[var(--muted)]">
                הספירה, הברכות ותמונת ההזמנה נמחקות 3 חודשים אחרי האירוע.{" "}
                <Link href="/policy" target="_blank" className="underline underline-offset-2 hover:text-[var(--accent)]">
                  מדיניות האתר
                </Link>
              </p>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
