"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

// ============================================================================
// מודעות של מגנט אדס (app.magnetads.co.il) בתוך קיר הברכות.
// מפתח ההטמעה ציבורי לפי ההוראות שלהם, ולכן הוא יושב בקוד.
// הסקריפט נטען פעם אחת (next/script מזהה לפי id), ומזהה לבד כל div עם
// data-ad-slot. מודעה בתוכן ביחס 2:1 ממלאת את רוחב המקום.
//
// עד שמגנט מאשרים את האתר הם מחזירים "מודעות לדוגמה" שאסור להציג לגולשים,
// ולכן המקום מוצג רק כש-MAGNET_LIVE דלוק, או בכתובת עם ?ads=magnet
// (לבדיקה ולשליחת הדף לאישור שלהם).
// ============================================================================

export const MAGNET_EMBED_KEY = "b0f166e5-9d79-485b-82f0-4264a1fedfa8";

/** להדליק אחרי שמגנט מאשרים את האתר */
export const MAGNET_LIVE = false;

/** כל כמה ברכות נכנסת מודעה */
export const MAGNET_EVERY = 6;

/** האם להציג מודעות בדף הזה (רק בצד הלקוח) */
export function useMagnetEnabled(): boolean {
  const [on, setOn] = useState(MAGNET_LIVE);
  useEffect(() => {
    if (MAGNET_LIVE) return;
    if (new URLSearchParams(window.location.search).get("ads") === "magnet") setOn(true);
  }, []);
  return on;
}

/** מודעה בגודל של פתק ברכה, כפריט ברשימת הברכות */
export function MagnetAdNote({ v2 }: { v2: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [empty, setEmpty] = useState(false);

  // כשאין מודעה המקום מתכווץ; מסתירים גם את מסגרת הפתק כדי שלא יישאר פתק ריק
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onEmpty = () => setEmpty(true);
    const onAd = () => setEmpty(false);
    el.addEventListener("magnet:empty", onEmpty);
    el.addEventListener("magnet:ad", onAd);
    return () => {
      el.removeEventListener("magnet:empty", onEmpty);
      el.removeEventListener("magnet:ad", onAd);
    };
  }, []);

  return (
    <li
      className={v2 ? "v2-note v2-note-ad" : "surface-card rounded-2xl p-3"}
      aria-label="פרסומת"
      data-empty={empty || undefined}
    >
      <div ref={ref} data-ad-slot={MAGNET_EMBED_KEY} className="magnet-slot" />
      <Script id="magnet-widget" src="https://app.magnetads.co.il/widget.js" strategy="afterInteractive" />
    </li>
  );
}

/** האם לשים מודעה אחרי הברכה במקום i (מתוך total) */
export function adAfter(i: number, total: number): boolean {
  if ((i + 1) % MAGNET_EVERY === 0) return true;
  // קיר קצר מ-MAGNET_EVERY: מודעה אחת בסוף
  return total < MAGNET_EVERY && i === total - 1;
}
