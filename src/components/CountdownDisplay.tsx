"use client";

import { AnimatePresence, m } from "framer-motion";
import { LazyMotionProvider } from "@/components/LazyMotionProvider";

interface CountdownDisplayProps {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** גודל מוקטן לתצוגה מקדימה */
  compact?: boolean;
}

function Unit({
  value,
  label,
  pad,
  compact,
}: {
  value: number;
  label: string;
  pad: boolean;
  compact?: boolean;
}) {
  const text = pad ? String(value).padStart(2, "0") : String(value);
  return (
    <div className="countdown-cell flex flex-col items-center gap-2">
      <div
        className={`countdown-unit flex items-center justify-center ${
          compact ? "h-14 w-14 sm:h-16 sm:w-16" : "h-20 w-20 sm:h-28 sm:w-28"
        }`}
      >
        <div
          className={`countdown-digit relative overflow-hidden ${
            compact ? "h-9 lg:h-11" : "h-12 sm:h-16"
          }`}
        >
          <LazyMotionProvider>
          <AnimatePresence mode="popLayout" initial={false}>
            <m.span
              key={text}
              initial={{ y: "-100%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className={`countdown-num accent-gradient-text font-display block text-center font-extrabold tabular-nums ${
                compact ? "text-3xl lg:text-4xl" : "text-5xl sm:text-7xl"
              }`}
            >
              {text}
            </m.span>
          </AnimatePresence>
          </LazyMotionProvider>
        </div>
      </div>
      <span
        className={`countdown-label text-[var(--muted)] ${compact ? "text-xs" : "text-sm sm:text-base"}`}
      >
        {label}
      </span>
    </div>
  );
}

export function CountdownDisplay({
  days,
  hours,
  minutes,
  seconds,
  compact,
}: CountdownDisplayProps) {
  return (
    <div
      dir="ltr"
      className={`flex items-start justify-center ${compact ? "gap-2" : "gap-3 sm:gap-5"}`}
    >
      <Unit value={days} label="ימים" pad={false} compact={compact} />
      <Unit value={hours} label="שעות" pad compact={compact} />
      <Unit value={minutes} label="דקות" pad compact={compact} />
      <Unit value={seconds} label="שניות" pad compact={compact} />
    </div>
  );
}
