"use client";

import { useEffect, useRef } from "react";

// משבצת פרסומת של איזיקליק (באנר סטורי 9:16) — מוצגת בדף הבית בלבד,
// לא בתוך הספירות האישיות של המשתמשים.
// הסקריפט של איזיקליק מוצא את מקומו דרך document.currentScript ומכניס את
// הבאנר מיד אחריו — לכן מזריקים אותו בצד הלקוח לתוך המכולה שלנו (תגית
// <script> רגילה ב-JSX לא רצה ב-React).
// כשאין קמפיינים פעילים הסקריפט לא מציג כלום, ואז כל הרצועה מוסתרת ב-CSS
// (.b-ad-band:not(:has(img)) ב-home.css) כדי שלא יישאר רווח ריק.

const AD_SRC =
  "https://easy-click.online/wp-content/plugins/easy-click/ads.js?ref=67&slot=story";

export function AdSlot() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // ניקוי לפני הזרקה — מונע באנר כפול במצב פיתוח (Strict Mode מריץ פעמיים)
    host.innerHTML = "";
    const script = document.createElement("script");
    script.src = AD_SRC;
    script.async = true;
    host.appendChild(script);

    return () => {
      host.innerHTML = "";
    };
  }, []);

  return (
    <aside className="b-ad" aria-label="פרסומת">
      <p className="b-ad-label">פרסומת</p>
      <div ref={hostRef} className="b-ad-host" />
    </aside>
  );
}
