"use client";
/* eslint-disable @next/next/no-img-element -- שכבות סטטיות קטנות, בלי אופטימיזציה של next/image */

// פתיחת מעטפה אוטומטית בכניסה לדף ספירה (עיצוב 2, ערכה קלאסית).
//
// הרצף: המעטפה מופיעה סגורה → החותם נשבר → הדש נפתח → ההזמנה עולה →
// המעטפה יורדת, וכרטיס הספירה האמיתי (.v2-card) נוחת במקומה. בערך 3.5 שניות.
//
// כללים:
// - פעם אחת לכל מבקר בכל ספירה (localStorage). מי שחוזר מגיע ישר לדף.
// - לחיצה, גלילה או מקש — מדלגים מיד לסוף.
// - אם התמונות לא נטענו תוך 1.5 שניות (סינון, אינטרנט איטי) — אין מעטפה בכלל.
// - הפחתת תנועה — אין מעטפה.
// - ההחלטה הראשונה (להציג או לא) נעשית בסקריפט קטן מיד אחרי ה-HTML
//   (ENVELOPE_GATE_SCRIPT), כדי שמי שכבר ראה לא יקבל הבהוב של מעטפה.
import { useCallback, useEffect, useRef, useState } from "react";
import { getCountdownState } from "@/lib/time";
import { ENVELOPE_IMAGES, seenKey } from "./envelope-shared";
import "./envelope.css";

const SLOW_FACTOR = 5;

type Phase = "wait" | "cracked" | "opened" | "peek" | "rise";

function Rings({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" fill="none" aria-hidden="true" className={className}>
      <circle cx="24" cy="22" r="13" stroke="currentColor" strokeWidth="2.6" />
      <circle cx="40" cy="22" r="13" stroke="currentColor" strokeWidth="2.6" opacity=".8" />
      <path d="M20 3h8l-4 6z" fill="currentColor" />
    </svg>
  );
}

function loadAll(srcs: string[], ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    let left = srcs.length;
    let done = false;
    const finish = (ok: boolean) => {
      if (!done) {
        done = true;
        resolve(ok);
      }
    };
    const timer = window.setTimeout(() => finish(false), ms);
    srcs.forEach((src) => {
      const img = new Image();
      img.onload = () => {
        left -= 1;
        if (left === 0) {
          window.clearTimeout(timer);
          finish(true);
        }
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        finish(false);
      };
      img.src = src;
    });
  });
}

export function EnvelopeIntro({
  slug,
  names,
  eventType,
  weddingDate,
  weddingTime,
  force = false,
  slow = false,
}: {
  slug: string;
  names: string;
  eventType: string;
  weddingDate: string;
  weddingTime: string | null;
  force?: boolean;
  // ?envelope=slow — הכול פי 5 לאט, ובלי דילוג בלחיצה/מקש (כדי לצלם מסך בנחת)
  slow?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("wait");
  const timers = useRef<number[]>([]);

  const finish = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    try {
      if (!force) localStorage.setItem(seenKey(slug), "1");
    } catch {
      /* מצב פרטי / חסום — לא נורא, פשוט יוצג שוב בפעם הבאה */
    }
    setGone(true);
  }, [slug, force]);

  // החלטה: להציג או לא, ואז לחכות לתמונות
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let state = el.getAttribute("data-state");
    if (!state) {
      // ניווט בתוך האתר — הסקריפט של ה-HTML לא רץ, מחליטים כאן
      let seen = false;
      try {
        seen = !force && localStorage.getItem(seenKey(slug)) === "1";
      } catch {
        /* ignore */
      }
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      state = seen || reduce ? "skip" : "play";
      el.setAttribute("data-state", state);
    }
    const after = !force && getCountdownState({ weddingDate, weddingTime }).status === "after";
    if (state === "skip" || after) {
      setGone(true);
      return;
    }
    let cancelled = false;
    loadAll(ENVELOPE_IMAGES, 1500).then((ok) => {
      if (cancelled) return;
      if (!ok) {
        setGone(true); // התמונות לא הגיעו — מוותרים על המעטפה, בלי לשמור "ראה"
        return;
      }
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, weddingDate, weddingTime, force]);

  // הרצף עצמו
  useEffect(() => {
    if (!ready || gone) return;
    const k = slow ? SLOW_FACTOR : 1;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms * k));
    at(550, () => setPhase("cracked"));
    at(930, () => setPhase("opened"));
    at(1900, () => setPhase("peek"));
    at(2850, () => {
      setPhase("rise");
      // הכרטיס האמיתי מתחיל לנחות בזמן שהמעטפה נעלמת, והגלילה משתחררת
      ref.current?.setAttribute("data-state", "rise");
    });
    at(3300, finish);

    // כל פעולה של המבקר — דילוג לסוף (לא במצב האיטי: מקש צילום מסך לא צריך לדלג)
    if (slow) {
      return () => {
        timers.current.forEach(window.clearTimeout);
        timers.current = [];
      };
    }
    const skip = () => finish();
    const opts = { passive: true } as const;
    window.addEventListener("pointerdown", skip, opts);
    window.addEventListener("wheel", skip, opts);
    window.addEventListener("touchmove", skip, opts);
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchmove", skip);
      window.removeEventListener("keydown", skip);
      timers.current.forEach(window.clearTimeout);
      timers.current = [];
    };
  }, [ready, gone, finish, slow]);

  if (gone) return null;

  const phases: Phase[] = ["cracked", "opened", "peek", "rise"];
  const reached = (p: Phase) => phases.indexOf(phase) >= phases.indexOf(p);

  return (
    <div
      id="env-ov"
      ref={ref}
      // "fixed" — design-v2.css הופך כל ילד של .v2 ל-relative, חוץ מ-.fixed
      className="env-ov fixed"
      data-ready={ready ? "1" : undefined}
      aria-hidden="true"
      style={slow ? ({ "--env-k": SLOW_FACTOR } as React.CSSProperties) : undefined}
      suppressHydrationWarning
    >
      <div
        className={[
          "env-wrap",
          reached("cracked") && "cracked",
          reached("opened") && "opened",
          reached("peek") && "peek",
          reached("rise") && "rise",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <p className="env-lead">
          <small>הוזמנתם ל{eventType} של</small>
          <b>{names}</b>
        </p>
        <div className="env">
          {/* הגב: נייר חלק כל עוד המעטפה סגורה, הבטנה מופיעה רק כשהלשונית נפתחת */}
          <div className="env-lyr env-back">
            <img className="env-back-plain" src="/envelope/back-plain.webp" alt="" />
            <img className="env-back-liner" src="/envelope/back.webp" alt="" />
          </div>
          <div className="env-mini">
            <Rings className="env-mini-rings" />
            <span>הספירה ל{eventType} של</span>
            <strong>{names}</strong>
          </div>
          <div className="env-lyr env-pocket">
            <img src="/envelope/pocket.webp" alt="" />
          </div>
          <div className="env-lyr env-flap">
            <img className="env-face env-outer" src="/envelope/flap.webp" alt="" />
            <img className="env-face env-inner" src="/envelope/flapin.webp" alt="" />
          </div>
          <div className="env-seal">
            <span className="env-half r">
              <img src="/envelope/seal.webp" alt="" />
              <Rings className="env-seal-rings" />
            </span>
            <span className="env-half l">
              <img src="/envelope/seal.webp" alt="" />
              <Rings className="env-seal-rings" />
            </span>
          </div>
        </div>
      </div>
      <button type="button" className="env-skip" onClick={finish} tabIndex={-1}>
        דלגו
      </button>
    </div>
  );
}
