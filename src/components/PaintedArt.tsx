import { isPaintedTheme } from "@/lib/themes";
import "@/app/painted-themes.css";

// שכבות הציור של הערכות המצוירות (זר, אמרלד, שיש...). העיצוב כולו ב-painted-themes.css.
// בשאר הערכות לא מוסיף כלום, וה-HTML שלהן נשאר בדיוק כמו שהיה.

/** הרקע והפינות של המסך הראשון. */
export function PaintedBackdrop({ theme }: { theme: string }) {
  if (!isPaintedTheme(theme)) return null;
  return (
    <>
      <div className="pt-bg" aria-hidden="true" />
      <div className="pt-corner" aria-hidden="true" />
    </>
  );
}

/** עוטף את כרטיס הספירה ומוסיף ציור מאחוריו ומעליו. */
export function PaintedStage({ theme, children }: { theme: string; children: React.ReactNode }) {
  if (!isPaintedTheme(theme)) return <>{children}</>;
  return (
    <div className="pt-stage">
      <div className="pt-back" aria-hidden="true" />
      {children}
      <div className="pt-front" aria-hidden="true" />
    </div>
  );
}
