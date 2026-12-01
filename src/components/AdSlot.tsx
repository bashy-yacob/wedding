"use client";

import { useEffect, useRef, useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";

// משבצת פרסומת של איזיקליק.
// הסקריפט של איזיקליק מוצא את מקומו דרך document.currentScript ומכניס את
// הבאנר מיד אחריו — לכן מזריקים אותו בצד הלקוח לתוך המכולה שלנו (תגית
// <script> רגילה ב-JSX לא רצה ב-React).
// כשאין קמפיינים פעילים הסקריפט לא מציג כלום; העוטף מוסתר ב-CSS
// (:not(:has(img))) כדי שלא יישאר רווח ריק.
// lazy — הסקריפט נטען רק כשהמשבצת מתקרבת למסך (בגלילה), ולא בפתיחת העמוד.
// כל לחיצה על באנר נרשמת אצלנו (log_ad_click) לסטטיסטיקה בדף האדמין.

type AdSlotProps = {
  slot: "story" | "header" | "sidebar";
  /** שם המיקום לסטטיסטיקה בדף האדמין (ברירת מחדל: slot). מאפשר להבדיל בין
   *  אותו סוג באנר בדפים שונים, למשל story בדף הבית ובדף הספירה. */
  placement?: string;
  className?: string;
  lazy?: boolean;
  /** selector של אזורים שכשהם על המסך — המשבצת מקבלת is-hidden (למשל
   *  "#studio, body > footer"), כדי שבאנר מוצמד לא ישב מעליהם. */
  hideNear?: string;
};

const adSrc = (slot: string) =>
  `https://easy-click.online/wp-content/plugins/easy-click/ads.js?ref=67&slot=${slot}`;

export function AdSlot({
  slot,
  placement,
  className = "",
  lazy = false,
  hideNear,
}: AdSlotProps) {
  const [nearHidden, setNearHidden] = useState(false);

  useEffect(() => {
    if (!hideNear || !("IntersectionObserver" in window)) return;
    const targets = document.querySelectorAll(hideNear);
    if (targets.length === 0) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setNearHidden(visible.size > 0);
    });
    targets.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, [hideNear]);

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

    // רישום לחיצה — רק על קישור הבאנר עצמו (/ad-click/...), לא על שורת הקרדיט.
    // auxclick תופס גם לחיצת גלגלת (פתיחה בלשונית חדשה).
    const onClick = (e: MouseEvent) => {
      if (e.type === "auxclick" && e.button !== 1) return;
      const link = (e.target as Element | null)?.closest?.("a");
      if (!link || !host.contains(link)) return;
      let campaignId: string | null = null;
      try {
        const url = new URL(link.href);
        if (!url.pathname.startsWith("/ad-click")) return;
        campaignId = url.searchParams.get("campaign");
      } catch {
        return;
      }
      if (!campaignId) return;
      const img = link.querySelector("img");
      try {
        void createBrowserClient()
          .rpc("log_ad_click", {
            p_slot: placement ?? slot,
            p_campaign_id: campaignId,
            p_image_url: img?.src ?? null,
            p_page_path: window.location.pathname,
          })
          .then(() => undefined, () => undefined);
      } catch {
        // משתני סביבה חסרים וכו' — לעולם לא חוסמים את הלחיצה עצמה.
      }
    };
    host.addEventListener("click", onClick);
    host.addEventListener("auxclick", onClick);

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
      host.removeEventListener("click", onClick);
      host.removeEventListener("auxclick", onClick);
      observer?.disconnect();
      host.innerHTML = "";
    };
  }, [slot, placement, lazy]);

  return (
    <>
      <div ref={sentinelRef} aria-hidden />
      <aside
        className={`ad-slot ${className}${nearHidden ? " is-hidden" : ""}`}
        aria-label="פרסומת"
      >
        <p className="ad-label">פרסומת</p>
        <div ref={hostRef} className="ad-host" />
      </aside>
    </>
  );
}
