"use client";

import { useEffect, useState } from "react";
import { getCountdownState, type CountdownState } from "@/lib/time";
import { toHebrewDateString, toGregorianString } from "@/lib/hebcal";
import { CountdownDisplay } from "./CountdownDisplay";
import { Divider, Sparkles, EventOrnament } from "./Ornaments";
import "@/app/design-v2.css";
import "@/app/painted-themes.css";
import "@/app/light-themes.css";
import { customThemeVars, isPaintedTheme, type ThemeKey, type FontKey } from "@/lib/themes";
import { ColorNames } from "@/components/ColorNames";

interface CountdownPreviewProps {
  eventType: string;
  displayNames: string;
  weddingDate: string; // 'YYYY-MM-DD' | ''
  weddingTime: string; // 'HH:MM' | ''
  blessing: string;
  theme: ThemeKey;
  accentColor?: string | null;
  fontKey?: FontKey | null;
  showGregorian: boolean;
  invitationPreview?: string | null;
  /** גרסת העיצוב של הספירה: 2 (ברירת מחדל, ספירות חדשות) או 1 (ספירה קיימת) */
  design?: 1 | 2;
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function CountdownPreview({
  eventType,
  displayNames,
  weddingDate,
  weddingTime,
  blessing,
  theme,
  accentColor,
  fontKey,
  showGregorian,
  invitationPreview,
  design = 2,
}: CountdownPreviewProps) {
  const valid = isValidDate(weddingDate);
  const customStyle = customThemeVars({ accentColor, fontKey }) as React.CSSProperties;

  const [state, setState] = useState<CountdownState | null>(null);

  useEffect(() => {
    if (!valid) {
      setState(null);
      return;
    }
    const tick = () =>
      setState(getCountdownState({ weddingDate, weddingTime: weddingTime || null }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [valid, weddingDate, weddingTime]);

  if (design === 2) {
    const r = state?.status === "countdown" ? state.remaining! : null;
    const p2 = (n: number) => String(n).padStart(2, "0");
    const units = r
      ? [[String(r.days), "ימים"], [p2(r.hours), "שעות"], [p2(r.minutes), "דקות"], [p2(r.seconds), "שניות"]]
      : [];
    return (
      <div data-theme={theme} data-design="2" data-painted={isPaintedTheme(theme) || undefined} style={customStyle} className="v2 v2-mini rounded-2xl px-3 pb-4 pt-10">
        <article className="v2-card" style={{ marginTop: 0, animation: "none" }}>
          {/* בעיצוב הקלאסי: חותם שעווה, כמו בדף הספירה עצמו */}
          <div className={theme === "classic" ? "v2-seal v2-seal-wax" : "v2-seal"} aria-hidden="true">
            {theme === "classic" && (
              // eslint-disable-next-line @next/next/no-img-element -- תמונה קטנה וקבועה
              <img className="v2-wax" src="/envelope/seal.webp" alt="" width={360} height={368} />
            )}
            <EventOrnament eventType={eventType} className="v2-ornament" />
          </div>
          <div className="v2-inner">
            <span className="v2-eyebrow">הספירה ל{eventType || "חתונה"} של</span>
            <p className="v2-names"><ColorNames theme={theme}>{displayNames || "השמות שלכם"}</ColorNames></p>
            {valid && state ? (
              <>
                {r ? (
                  <div dir="ltr" className="v2-units">
                    {units.map(([v, l]) => (
                      <div key={l} className="v2-unit">
                        <span className="v2-num">{v}</span>
                        <span className="v2-label">{l}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="v2-mazal font-display">מזל טוב!</p>
                )}
                <div className="v2-rule" aria-hidden="true">
                  <span />
                  <svg viewBox="0 0 10 10"><path d="M5 0l5 5-5 5-5-5z" /></svg>
                  <span />
                </div>
                <p className="v2-date">{toHebrewDateString(weddingDate)}</p>
                {showGregorian && <p className="v2-greg">{toGregorianString(weddingDate)}</p>}
              </>
            ) : (
              <p className="py-6 text-sm text-[var(--muted)]">בחרו תאריך כדי לראות את הספירה</p>
            )}
            {/* הברכה בתוך הכרטיס, כדי שלא תצא החוצה על המעטפה */}
            {blessing && <p className="v2-creator-blessing v2-blessing-in">{blessing}</p>}
          </div>
        </article>
        {invitationPreview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={invitationPreview}
            alt="תצוגה מקדימה של ההזמנה"
            className="mx-auto mt-4 max-h-40 w-auto object-contain"
          />
        )}
      </div>
    );
  }

  return (
    <div data-theme={theme} style={customStyle} className="bg-animated rounded-3xl p-1">
      <div className="surface-card rounded-[1.4rem] px-5 py-8 text-center">
        <p className="text-xs text-[var(--muted)]">הספירה ל{eventType || "חתונה"} של</p>
        <p className="font-display accent-gradient-text mt-1 mb-5 text-2xl font-extrabold">
          {displayNames || "השמות שלכם"}
        </p>

        {valid && state ? (
          <>
            {state.status === "countdown" ? (
              <CountdownDisplay
                days={state.remaining!.days}
                hours={state.remaining!.hours}
                minutes={state.remaining!.minutes}
                seconds={state.remaining!.seconds}
                compact
              />
            ) : (
              <p className="accent-gradient-text font-display flex items-center justify-center gap-2 text-3xl font-extrabold">
                מזל טוב!
                <Sparkles className="h-6 w-6" />
              </p>
            )}

            <Divider className="my-5" />

            <p className="wedding-date font-display text-lg font-bold">
              {toHebrewDateString(weddingDate)}
            </p>
            {showGregorian && (
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {toGregorianString(weddingDate)}
              </p>
            )}
          </>
        ) : (
          <p className="py-6 text-sm text-[var(--muted)]">
            בחרו תאריך כדי לראות את הספירה
          </p>
        )}

        {blessing && (
          <p className="font-display mt-5 text-sm text-[var(--text)]">
            {blessing}
          </p>
        )}

        {invitationPreview && (
          <>
            <Divider className="my-5" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={invitationPreview}
              alt="תצוגה מקדימה של ההזמנה"
              className="mx-auto max-h-48 w-auto rounded-lg object-contain"
            />
          </>
        )}
      </div>
    </div>
  );
}
