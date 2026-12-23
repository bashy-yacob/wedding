import { PaintedLive } from "@/components/PaintedLive";
import { daysLeft, sunPosition } from "@/lib/painted-days";
import { isPaintedTheme } from "@/lib/themes";
import "@/app/painted-themes.css";
import "@/app/light-themes.css";

// שכבות הציור של הערכות המצוירות (זר, אמרלד, שיש...). העיצוב כולו ב-painted-themes.css.
// בשאר הערכות לא מוסיף כלום, וה-HTML שלהן נשאר בדיוק כמו שהיה.

type EventDate = { theme: string; weddingDate: string; weddingTime: string | null };

/** הרקע והפינות של המסך הראשון. */
export function PaintedBackdrop({ theme, weddingDate, weddingTime }: EventDate) {
  if (!isPaintedTheme(theme)) return null;
  return (
    <>
      <div className="pt-bg" aria-hidden="true">
        {(theme === "ink" || theme === "dusk") && (
          <PaintedLive weddingDate={weddingDate} weddingTime={weddingTime} initial={daysLeft(weddingDate, weddingTime)} number={theme === "ink"} />
        )}
      </div>
      <div className="pt-corner" aria-hidden="true" />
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
