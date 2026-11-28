"use client";

import { useEffect, useRef } from "react";

// משבצת פרסומת של איזיקליק.
// הסקריפט של איזיקליק מוצא את מקומו דרך document.currentScript ומכניס את
// הבאנר מיד אחריו — לכן מזריקים אותו בצד הלקוח לתוך המכולה שלנו (תגית
// <script> רגילה ב-JSX לא רצה ב-React).
// כשאין קמפיינים פעילים הסקריפט לא מציג כלום; העוטף מוסתר ב-CSS
// (:not(:has(img))) כדי שלא יישאר רווח ריק.
// lazy — הסקריפט נטען רק כשהמשבצת מתקרבת למסך (בגלילה), ולא בפתיחת העמוד.

type AdSlotProps = {
  slot: "story" | "header" | "sidebar";
  className?: string;
  lazy?: boolean;
};

const adSrc = (slot: string) =>
  `https://easy-click.online/wp-content/plugins/easy-click/ads.js?ref=67&slot=${slot}`;

export function AdSlot({ slot, className = "", lazy = false }: AdSlotProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  // נקודת מעקב גלויה תמיד — המשבצת עצמה מוסתרת עד שיש באנר, ו-
  // IntersectionObserver לא מדווח על אלמנט שמוסתר ב-display:none.
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const sentinel = sentinelRef.current;
    if (!host || !sentinel) return;

    const inject = () => {
      // ניקוי לפני הזרקה — מונע באנר כפול במצב פיתוח (Strict Mode מריץ פעמיים)
      host.innerHTML = "";
      const script = document.createElement("script");
      script.src = adSrc(slot);
      script.async = true;
      host.appendChild(script);
    };

    let observer: IntersectionObserver | undefined;
    if (lazy && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer?.disconnect();
            inject();
          }
        },
        { rootMargin: "200px 0px" },
      );
      observer.observe(sentinel);
    } else {
      inject();
    }

    return () => {
      observer?.disconnect();
      host.innerHTML = "";
    };
  }, [slot, lazy]);

  return (
    <>
      <div ref={sentinelRef} aria-hidden />
      <aside className={`ad-slot ${className}`} aria-label="פרסומת">
        <p className="ad-label">פרסומת</p>
        <div ref={hostRef} className="ad-host" />
      </aside>
    </>
  );
}
