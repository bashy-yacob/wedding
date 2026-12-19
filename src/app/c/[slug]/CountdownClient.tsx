"use client";

import { useEffect, useState } from "react";
import { m } from "framer-motion";
import { LazyMotionProvider } from "@/components/LazyMotionProvider";
import { getCountdownState, type CountdownState } from "@/lib/time";
import { CountdownDisplay } from "@/components/CountdownDisplay";
import { Sparkles } from "@/components/Ornaments";
import { AnimatedMazalTov } from "@/components/AnimatedIcons";
import { useConfetti } from "@/lib/useConfetti";

interface CountdownClientProps {
  weddingDate: string;
  weddingTime: string | null;
  displayNames: string;
  eventType?: string;
  blessing: string | null;
  /** 2 = העיצוב החדש (הזמנת נייר) */
  design?: 1 | 2;
}

export function CountdownClient({
  weddingDate,
  weddingTime,
  displayNames,
  eventType = "חתונה",
  blessing,
  design = 1,
}: CountdownClientProps) {
  // חישוב ראשוני זהה לשרת כדי למנוע הבהוב hydration
  const [state, setState] = useState<CountdownState>(() =>
    getCountdownState({ weddingDate, weddingTime }),
  );

  useEffect(() => {
    const tick = () =>
      setState(getCountdownState({ weddingDate, weddingTime }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [weddingDate, weddingTime]);

  const celebrating = state.status !== "countdown";
  useConfetti(celebrating);

  if (celebrating) {
    // חתונה שומרת על הניסוח האישי; אירועים אחרים מקבלים ניסוח נייטרלי וחגיגי.
    const isWedding = eventType === "חתונה";
    // אם הברכה של היוצרים כבר אומרת "בשעה טובה", לא חוזרים על זה בשורת המשנה.
    const goodHour = blessing?.includes("בשעה טובה") ? "" : " בשעה טובה";
    const subtitle =
      state.status === "mazaltov"
        ? isWedding
          ? `${displayNames} מתחתנים היום`
          : `היום ה${eventType} של ${displayNames}!`
        : isWedding
          ? `${displayNames} נישאו${goodHour}`
          : `ה${eventType} של ${displayNames}${goodHour}`;

    if (design === 2) {
      return (
        <div className="v2-celebrate w-full">
          <AnimatedMazalTov className="v2-mazal-burst" />
          <p className="v2-mazal">מזל טוב!</p>
          <p className="mt-3 text-xl text-[var(--muted)]">{subtitle}</p>
          {blessing && (
            <p className="v2-creator-blessing">{blessing}</p>
          )}
        </div>
      );
    }

    return (
      <LazyMotionProvider>
      <m.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="text-center"
      >
        <p className="accent-gradient-text font-display flex items-center justify-center gap-3 text-5xl font-extrabold sm:text-7xl">
          מזל טוב!
          <Sparkles className="h-9 w-9 sm:h-14 sm:w-14" />
        </p>
        <p className="mt-4 text-xl text-[var(--muted)]">{subtitle}</p>
        {blessing && (
          <p className="creator-blessing font-display mt-6 text-lg">{blessing}</p>
        )}
      </m.div>
      </LazyMotionProvider>
    );
  }

  const r = state.remaining!;
  if (design === 2) {
    const p2 = (n: number) => String(n).padStart(2, "0");
    const units = [
      [String(r.days), "ימים"],
      [p2(r.hours), "שעות"],
      [p2(r.minutes), "דקות"],
      [p2(r.seconds), "שניות"],
    ];
    return (
      <div dir="ltr" className="v2-units">
        {units.map(([v, l]) => (
          <div key={l} className="v2-unit">
            <span className="v2-num">{v}</span>
            <span className="v2-label">{l}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <CountdownDisplay
      days={r.days}
      hours={r.hours}
      minutes={r.minutes}
      seconds={r.seconds}
    />
  );
}
