"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import "@/app/design-v2.css";
import "@/app/create-v3.css";
import { Rings, ArrowLeft, ChevronDown, Close, Eye, EventOrnament, Sparkles } from "@/components/Ornaments";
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
  THEMES,
  FREE_THEME_KEYS,
  ORIGINAL_THEME_KEYS,
  PREMIUM_THEME_KEYS,
  canSaveTheme,
  type ThemeKey,
  type FontKey,
} from "@/lib/themes";
import { gregorianFromHebrew } from "@/lib/hebcal";
import { HDate } from "@hebcal/core";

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

// סוגי אירוע מוכנים לבחירה מהירה; כל דבר אחר נכתב ב"אחר"
const EVENT_PRESETS = ["חתונה", "אירוסין", "בר מצווה", "בת מצווה", "ברית", "יום הולדת"];

/** חותם שעווה קטן עם מספר השלב — כמו ב"איך זה עובד" בדף הבית. */
function StepHead({ n, title, sub }: { n: number; title: string; sub: string }) {
  return (
    <div className="cf-phead">
      <span className="cf-badge" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- תמונה קטנה וקבועה */}
        <img src="/envelope/seal.webp" alt="" width={360} height={368} />
        <b>{n}</b>
      </span>
      <div>
        <h2>{title}</h2>
        <span>{sub}</span>
      </div>
    </div>
  );
}

/** מתג כן/לא, שנשלח בטופס כתיבת סימון רגילה (name=on). */
function Toggle({ name, checked, onChange, label, sub }: {
  name: string; checked: boolean; onChange: (v: boolean) => void; label: string; sub?: string;
}) {
  return (
    <label className="cf-tog">
      <span>
        {label}
        {sub && <small>{sub}</small>}
      </span>
      <input type="checkbox" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="cf-sr" />
      <span className="cf-switch" aria-hidden="true" />
    </label>
  );
}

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
  // ערכת שדרוג אפשר רק להציץ בה: בשמירה נשלחת הערכה הפתוחה האחרונה שנבחרה
  const [savedTheme, setSavedTheme] = useState<ThemeKey>(initial?.theme ?? DEFAULT_THEME);
  const pickTheme = (key: ThemeKey) => {
    setTheme(key);
    if (canSaveTheme(key, initial?.theme)) setSavedTheme(key);
  };
  const peeking = theme !== savedTheme;
  // הערכות המצוירות קיימות רק בעיצוב החדש
  const newDesign = (initial?.designVersion ?? 2) === 2;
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
  // ברירת המחדל לתאריך העברי: בעוד כשלושה חודשים, כדי שהתצוגה תראה ספירה ולא "מזל טוב"
  const [hebDate, setHebDate] = useState<HebrewDateValue>(() => {
    const h = new HDate(new Date(Date.now() + 90 * 864e5));
    return { day: h.getDate(), month: h.getMonth(), year: h.getFullYear() };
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

  // סוג האירוע: אחד הכפתורים המוכנים, או "אחר" עם טקסט חופשי
  const [otherEvent, setOtherEvent] = useState(!EVENT_PRESETS.includes(eventType));

  // התצוגה החיה: בטלפון היא למעלה, וכשגוללים ממנה מופיע כפתור "הצצה להזמנה"
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageOut, setStageOut] = useState(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const [submitIn, setSubmitIn] = useState(false);
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setStageOut(!e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    // הכפתור לא יושב מעל "חותמים": כשהכפתור הזה במסך, ההצצה מוסתרת
    const sub = submitRef.current;
    const io2 = sub ? new IntersectionObserver(([e]) => setSubmitIn(e.isIntersecting)) : null;
    if (sub && io2) io2.observe(sub);
    return () => { io.disconnect(); io2?.disconnect(); };
  }, []);

  const preview = (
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
  );

  return (
    <main data-theme="classic" className="cf site-page">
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

      {/* ראש הדף, על הבד */}
      <section className="cf-top">
        <span className="cf-eyebrow"><i />{isEdit ? "עריכה" : "יצירת ספירה"}<i /></span>
        <h1>{isEdit ? heading : "כותבים את ההזמנה."}</h1>
        {!isEdit && <p>ממלאים, רואים אותה מתעצבת מול העיניים, וחותמים. בלי הרשמה ובחינם.</p>}
      </section>

      <div className="cf-wrap">
        {notice && <div className="cf-notice">{notice}</div>}

        {/* ------------------------ תצוגה מקדימה חיה ------------------------ */}
        <aside className="cf-side">
          <p className="cf-live"><i />כך תיראה הספירה שלכם</p>
          <div ref={stageRef} className={`cf-stage${pending ? " sealed" : ""}`}>
            <div className="cf-env" aria-hidden="true">
              {/* eslint-disable @next/next/no-img-element -- חלקי המעטפה, תמונות קבועות */}
              <img className="cf-env-back" src="/envelope/back.webp" alt="" />
              <img className="cf-env-flap" src="/envelope/flapin.webp" alt="" />
              <img className="cf-env-flap-out" src="/envelope/flap.webp" alt="" />
              <img className="cf-env-pocket" src="/envelope/pocket.webp" alt="" />
              {/* eslint-enable @next/next/no-img-element */}
            </div>
            <div className="cf-card">{preview}</div>
            <span className="cf-done-seal" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/envelope/seal.webp" alt="" width={360} height={368} />
              <EventOrnament eventType={eventType} />
            </span>
          </div>
          {/* פרסומת ריבועית וקישור הספקים — בדף היצירה בלבד (showAd). בטלפון הם יורדים אל מתחת לטופס */}
          {showAd && <AdSlot slot="sidebar" className="ad-create-sidebar cf-extra" lazy />}
          {showAd && <VendorsLink eventType={eventType} audience={vendorsAudience} className="mt-6 cf-extra" />}
        </aside>

        {/* ----------------------------- הטופס ----------------------------- */}
        <form action={formAction} className="cf-sheet">
          {editToken && <input type="hidden" name="edit_token" value={editToken} />}
          {!editToken && <CampaignFields />}

          {/* 1. כותבים */}
          <div className="cf-part">
            <StepHead n={1} title="כותבים" sub="מי חוגגים, ומתי" />

            <div className="cf-field">
              <span className="cf-lbl" id="event_label">סוג האירוע</span>
              <div className="cf-chips" role="group" aria-labelledby="event_label">
                {EVENT_PRESETS.map((ev) => (
                  <button
                    key={ev} type="button" className="cf-chip"
                    aria-pressed={!otherEvent && eventType === ev}
                    onClick={() => { setOtherEvent(false); setEventType(ev); }}
                  >
                    <EventOrnament eventType={ev} />{ev}
                  </button>
                ))}
                <button
                  type="button" className="cf-chip" aria-pressed={otherEvent}
                  onClick={() => { setOtherEvent(true); if (EVENT_PRESETS.includes(eventType)) setEventType(""); }}
                >
                  <Sparkles />אחר
                </button>
              </div>
              {otherEvent ? (
                <input
                  id="event_type" name="event_type" maxLength={30} autoFocus={!initial}
                  value={eventType} onChange={(e) => setEventType(e.target.value)}
                  placeholder="איזה אירוע? למשל: שבע ברכות" className="cf-in cf-other"
                />
              ) : (
                <input type="hidden" name="event_type" value={eventType} />
              )}
            </div>

            <div className="cf-field">
              <label htmlFor="display_names" className="cf-lbl">שמות או כיתוב</label>
              <input
                id="display_names" name="display_names" required maxLength={80}
                value={displayNames} onChange={(e) => setDisplayNames(e.target.value)}
                placeholder="לדוגמה: חיים ושרה" className="cf-in cf-big"
              />
            </div>

            <div className="cf-field">
              <span className="cf-lbl">התאריך</span>
              <div className="cf-seg" role="group" aria-label="סוג התאריך">
                <button type="button" aria-pressed={dateMode === "hebrew"} onClick={() => setDateMode("hebrew")}>עברי</button>
                <button type="button" aria-pressed={dateMode === "greg"} onClick={() => setDateMode("greg")}>לועזי</button>
              </div>
              {dateMode === "greg" ? (
                <input type="date" value={gregDate} onChange={(e) => setGregDate(e.target.value)} required className="cf-in" aria-label="תאריך לועזי" />
              ) : (
                <div className="cf-heb"><HebrewDateInput value={hebDate} onChange={setHebDate} /></div>
              )}
              <input type="hidden" name="wedding_date" value={weddingDate} />
            </div>

            <div className="cf-row2">
              <div className="cf-field">
                <label htmlFor="wedding_time" className="cf-lbl">שעה <small>(לא חובה)</small></label>
                <input
                  id="wedding_time" name="wedding_time" type="time"
                  value={weddingTime} onChange={(e) => setWeddingTime(e.target.value)} className="cf-in"
                />
                <p className="cf-hint">בלי שעה, הספירה מסתיימת בתחילת היום.</p>
              </div>
              <div className="cf-field">
                <label htmlFor="blessing" className="cf-lbl">הודעת ברכה <small>(לא חובה)</small></label>
                <textarea
                  id="blessing" name="blessing" maxLength={280} rows={2}
                  value={blessing} onChange={(e) => setBlessing(e.target.value)}
                  placeholder="בשעה טובה ומוצלחת!" className="cf-in"
                />
              </div>
            </div>
          </div>

          {/* 2. מעצבים */}
          <div className="cf-part">
            <StepHead n={2} title="מעצבים" sub="בוחרים ערכה, והתצוגה מתעדכנת" />

            <div className="cf-field">
              <div className={`cf-themes${newDesign ? " cf-themes-free" : ""}`} role="group" aria-label="ערכת עיצוב">
                {(newDesign ? FREE_THEME_KEYS : ORIGINAL_THEME_KEYS).map((key) => (
                  <button key={key} type="button" className="cf-th" aria-pressed={theme === key} onClick={() => pickTheme(key)}>
                    <span className={`cf-sw cf-sw-${key}`} aria-hidden="true">א</span>
                    {THEMES[key].label}
                  </button>
                ))}
              </div>
              {newDesign && (
                <>
                  <p className="cf-themes-label" id="premium_label">
                    <Sparkles />עיצובים מיוחדים <small>חלק מהשדרוג, בקרוב. אפשר כבר להציץ.</small>
                  </p>
                  <div className="cf-themes cf-themes-premium" role="group" aria-labelledby="premium_label">
                    {PREMIUM_THEME_KEYS.map((key) => (
                      <button key={key} type="button" className="cf-th" aria-pressed={theme === key} onClick={() => pickTheme(key)}>
                        <span className={`cf-sw cf-sw-${key}`} aria-hidden="true">א</span>
                        {THEMES[key].label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {peeking && (
                <p className="cf-peeknote" role="status">
                  זו הצצה לעיצוב &quot;{THEMES[theme].label}&quot;, ששייך לשדרוג ועדיין לא נפתח. הספירה תישמר בעיצוב &quot;{THEMES[savedTheme].label}&quot;.
                </p>
              )}
              <input type="hidden" name="theme" value={savedTheme} />
            </div>

            <div className="cf-field">
              <span className="cf-lbl">ההזמנה המודפסת שלכם <small>(לא חובה)</small></span>
              <InvitationUpload
                previewUrl={invitationPreview}
                onChange={(path, preview) => {
                  setInvitationPath(path);
                  setInvitationPreview(preview);
                }}
              />
              <input type="hidden" name="invitation_path" value={invitationPath ?? ""} />
            </div>

            <details className="cf-more" open={Boolean(accentColor || fontKey)}>
              <summary>
                <span>התאמה אישית<small>צבע דגש וגופן משלכם</small></span>
                <ChevronDown className="cf-chev" />
              </summary>
              <div className="cf-more-body">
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
          </div>

          {/* 3. חותמים */}
          <div className="cf-part">
            <StepHead n={3} title="חותמים" sub="עוד שתי החלטות קטנות" />
            <Toggle name="show_gregorian" checked={showGregorian} onChange={setShowGregorian} label="תאריך לועזי קטן לצד העברי" />
            <Toggle name="allow_blessings" checked={allowBlessings} onChange={setAllowBlessings} label="קיר ברכות" sub="מי שפותח את הקישור יכול להשאיר ברכה" />

            {state.error && <p className="cf-error" role="alert">{state.error}</p>}

            <button ref={submitRef} type="submit" disabled={pending} className="cf-submit">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="cf-submit-wax" src="/envelope/seal.webp" alt="" width={360} height={368} />
              {pending ? pendingLabel : isEdit ? submitLabel : "חותמים ומקבלים קישור"}
            </button>

            {!isEdit && (
              <p className="cf-fine">
                אחרי היצירה תקבלו גם קישור עריכה אישי, כדי לעדכן פרטים או להוסיף את ההזמנה בהמשך. שמרו אותו.
                <br />
                הספירה, הברכות ותמונת ההזמנה נמחקות 3 חודשים אחרי האירוע.{" "}
                <Link href="/policy" target="_blank">מדיניות האתר</Link>
              </p>
            )}
          </div>
        </form>
      </div>

      {/* בטלפון: הצצה להזמנה כשהתצוגה כבר לא במסך */}
      <button
        type="button" className={`cf-peek-btn${stageOut && !submitIn ? " on" : ""}`}
        onClick={() => setPeek(true)} aria-label="הצצה להזמנה"
      >
        <Eye className="h-5 w-5" />הצצה להזמנה
      </button>
      {peek && (
        <div className="cf-peek" role="dialog" aria-modal="true" aria-label="תצוגה מקדימה" onClick={() => setPeek(false)}>
          <div className="cf-peek-box" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="cf-peek-close" onClick={() => setPeek(false)} aria-label="סגירה">
              <Close className="h-5 w-5" />
            </button>
            {preview}
          </div>
        </div>
      )}
    </main>
  );
}
