import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createServerClient } from "@/lib/supabase/server";
import { toHebrewDateString, toGregorianString } from "@/lib/hebcal";
import { getCountdownState } from "@/lib/time";
import type { Countdown } from "@/types/db";
import { CountdownClient } from "../CountdownClient";
import { FloatingBackground } from "@/components/FloatingBackground";
import { EventOrnament } from "@/components/Ornaments";
import { PaintedBackdrop, PaintedStage } from "@/components/PaintedArt";
import { customThemeVars, isPaintedTheme } from "@/lib/themes";
import { CardFit } from "../CardFit";
import { cardFitScript } from "../card-fit";
import "../../../design-v2.css";
import { ColorNames } from "@/components/ColorNames";

async function getCountdown(slug: string): Promise<Countdown | null> {
  try {
    const supabase = createServerClient();
    const { data } = await supabase.rpc("get_countdown", { p_slug: slug });
    const row = Array.isArray(data) ? data[0] : data;
    return (row as Countdown) ?? null;
  } catch {
    return null;
  }
}

// עמוד פרטי — לא נכנס לאינדוקס בגוגל.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// ============================================================================
// מצב רקע (Wallpaper) — גרסה נקייה של הספירה, מסך מלא וממורכז, בלי כפתורים,
// גלילה, שיתוף או קיר ברכות. מיועד להדבקה ב-Lively Wallpaper / Plash ככתובת URL,
// כך שהרקע על שולחן העבודה מציג אך ורק את הספירה, יפה ומתעדכן בזמן אמת.
// ============================================================================
export default async function WallpaperCountdownPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const countdown = await getCountdown(slug);
  if (!countdown) notFound();

  const hebrewDate = toHebrewDateString(countdown.wedding_date);
  const gregorianDate = toGregorianString(countdown.wedding_date);
  const eventType = countdown.event_type || "חתונה";

  const state = getCountdownState({
    weddingDate: countdown.wedding_date,
    weddingTime: countdown.wedding_time,
  });

  const customStyle = customThemeVars({
    accentColor: countdown.accent_color,
    fontKey: countdown.font_key,
  }) as React.CSSProperties;

  // ספירה בעיצוב החדש — כרטיס נייר ממורכז על רקע הערכה, בלי כפתורים.
  if (countdown.design_version === 2) {
    const card = (
      <article className="v2-card v2-wall" style={{ marginTop: 0 }}>
        <div className="v2-seal" aria-hidden="true">
          <EventOrnament eventType={eventType} className="v2-ornament" />
        </div>
        <div className="v2-inner">
          <span className="v2-eyebrow">הספירה ל{eventType} של</span>
          <h1 className="v2-names"><ColorNames theme={countdown.theme}>{countdown.display_names}</ColorNames></h1>
          <CountdownClient
            weddingDate={countdown.wedding_date}
            weddingTime={countdown.wedding_time}
            displayNames={countdown.display_names}
            eventType={eventType}
            blessing={countdown.blessing}
            design={2}
          />
          <div className="v2-rule" aria-hidden="true">
            <span />
            <svg viewBox="0 0 10 10"><path d="M5 0l5 5-5 5-5-5z" /></svg>
            <span />
          </div>
          <p className="v2-date">{hebrewDate}</p>
          {countdown.show_gregorian && <p className="v2-greg">{gregorianDate}</p>}
        </div>
      </article>
    );
    const date = { theme: countdown.theme, weddingDate: countdown.wedding_date, weddingTime: countdown.wedding_time };

    // ערכה מצוירת או קלילה: כל המסך הוא הציור, כמו בדף הספירה
    if (isPaintedTheme(countdown.theme)) {
      return (
        <main data-theme={countdown.theme} data-design="2" data-painted style={customStyle} className="v2 h-screen overflow-hidden">
          <section className="v2-hero v2-wall-hero">
            <PaintedBackdrop {...date} hebrewDate={hebrewDate} showGregorian={countdown.show_gregorian} />
            <PaintedStage {...date}>{card}</PaintedStage>
            <script dangerouslySetInnerHTML={{ __html: cardFitScript }} />
            <CardFit />
          </section>
        </main>
      );
    }

    return (
      <main
        data-theme={countdown.theme}
        data-design="2"
        style={customStyle}
        className="v2 flex h-screen w-screen items-center justify-center overflow-hidden px-6"
      >
        {card}
      </main>
    );
  }

  return (
    <main
      data-theme={countdown.theme}
      style={customStyle}
      className="bg-animated relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden px-8 text-center"
    >
      <FloatingBackground />

      <EventOrnament eventType={eventType} className="mb-6 h-12 w-auto sm:h-14" />

      <p className="text-base text-[var(--muted)] sm:text-lg">
        הספירה ל{eventType} של
      </p>
      <h1 className="font-display accent-gradient-text mt-1 mb-10 text-5xl font-extrabold sm:text-6xl lg:text-7xl">
        {countdown.display_names}
      </h1>

      <CountdownClient
        weddingDate={countdown.wedding_date}
        weddingTime={countdown.wedding_time}
        displayNames={countdown.display_names}
        eventType={eventType}
        blessing={countdown.blessing}
      />

      <div className="mt-10 text-center">
        <p className="wedding-date font-display text-2xl font-bold sm:text-3xl lg:text-4xl">
          {hebrewDate}
        </p>
        {countdown.show_gregorian && (
          <p className="mt-1 text-sm text-[var(--muted)] sm:text-base">
            {gregorianDate}
          </p>
        )}
      </div>

      {/* ברכת היוצר — בזמן ספירה בלבד, כדי לא לשכפל את ברכת ה"מזל טוב" */}
      {countdown.blessing && state.status === "countdown" && (
        <p className="font-display mt-8 max-w-xl text-center text-lg sm:text-xl">
          {countdown.blessing}
        </p>
      )}
    </main>
  );
}
