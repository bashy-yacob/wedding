import { PaintedLive } from "@/components/PaintedLive";
import { daysLeft, sunPosition } from "@/lib/painted-days";
import { isPaintedTheme } from "@/lib/themes";
import "@/app/painted-themes.css";
import "@/app/light-themes.css";

// שכבות הציור של הערכות המצוירות (זר, אמרלד, שיש...). העיצוב כולו ב-painted-themes.css.
// בשאר הערכות לא מוסיף כלום, וה-HTML שלהן נשאר בדיוק כמו שהיה.

type EventDate = { theme: string; weddingDate: string; weddingTime: string | null };

/** "י״ח באייר תשפ״ז" בלי ניקוד, עם נקודה בין המילים */
const spaced = (hebrewDate: string) => hebrewDate.replace(/[\u0591-\u05bd\u05bf-\u05c7]/g, "").split(" ").join(" · ");

/** הרקע והפינות של המסך הראשון. */
export function PaintedBackdrop({ theme, weddingDate, weddingTime, hebrewDate, showGregorian }: EventDate & { hebrewDate: string; showGregorian: boolean }) {
  if (!isPaintedTheme(theme)) return null;
  return (
    <>
      <div className="pt-bg" aria-hidden="true">
        {theme === "dusk" && (
          <PaintedLive weddingDate={weddingDate} weddingTime={weddingTime} initial={daysLeft(weddingDate, weddingTime)} />
        )}
      </div>
      <div className="pt-corner" aria-hidden="true">
        {theme === "ink" && (
          <div className="pt-ink">
            <span className="ink-side">הזמנה</span>
            <span className="ink-heb">{spaced(hebrewDate)}</span>
            {showGregorian && <span className="ink-greg" dir="ltr">{weddingDate.split("-").reverse().join(" · ")}</span>}
          </div>
        )}
      </div>
    </>
  );
}

/**
 * עוטף את כרטיס הספירה ומוסיף ציור מאחוריו ומעליו.
 * --sun: בערכת "שקיעה" השמש יורדת קצת בכל יום.
 */
export function PaintedStage({ theme, weddingDate, weddingTime, children }: EventDate & { children: React.ReactNode }) {
  if (!isPaintedTheme(theme)) return <>{children}</>;
  return (
    <div className="pt-stage" style={{ "--sun": sunPosition(daysLeft(weddingDate, weddingTime)) } as React.CSSProperties}>
      <div className="pt-back" aria-hidden="true" />
      {children}
      <div className="pt-front" aria-hidden="true" />
    </div>
  );
}
