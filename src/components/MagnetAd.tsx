"use client";

import Script from "next/script";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Close } from "./Ornaments";
import { callRpc } from "@/lib/supabase/rpc";

// ============================================================================
// מודעות של מגנט אדס (app.magnetads.co.il) בתוך קיר הברכות.
// מפתח ההטמעה ציבורי לפי ההוראות שלהם, ולכן הוא יושב בקוד.
// הסקריפט נטען פעם אחת (next/script מזהה לפי id), ומזהה לבד כל div עם
// data-ad-slot. מודעה בתוכן ביחס 2:1 ממלאת את רוחב המקום.
//
// MAGNET_LIVE מדליק את המודעות לכל הגולשים. כשהוא כבוי הן מופיעות רק בכתובת
// עם ?ads=magnet (לבדיקה). עד שמגנט מאשרים את האתר הם מחזירים מודעות לדוגמה,
// שלא נספרות ולא משולמות.
// ============================================================================

export const MAGNET_EMBED_KEY = "b0f166e5-9d79-485b-82f0-4264a1fedfa8";

/** מודעות מגנט פעילות לכל הגולשים */
export const MAGNET_LIVE = true;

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

function MagnetScript() {
  return <Script id="magnet-widget" src="https://app.magnetads.co.il/widget.js" strategy="afterInteractive" />;
}

/**
 * רישום לחיצה על מודעת מגנט אצלנו (log_ad_click), כמו בבאנרים של איזיקליק,
 * לסטטיסטיקה בדף האדמין. נספרת רק לחיצה על קישור המודעה עצמה
 * (go.magnetads.co.il/c?ad=...), לא על התווית "מגנט". הקמפיין = הפרמטר ad.
 * לעולם לא חוסם את הלחיצה (callRpc לא זורק).
 */
function useMagnetClicks(ref: RefObject<HTMLElement | null>, placement: string, active = true) {
  useEffect(() => {
    const host = ref.current;
    if (!host || !active) return;
    const onClick = (e: MouseEvent) => {
      if (e.type === "auxclick" && e.button !== 1) return;
      const link = (e.target as Element | null)?.closest?.("a");
      if (!link || !host.contains(link)) return;
      let campaignId: string | null = null;
      try {
        const url = new URL(link.href);
        if (!/(^|\.)magnetads\.co\.il$/.test(url.hostname) || !url.searchParams.get("ad")) return;
        campaignId = url.searchParams.get("ad");
      } catch {
        return;
      }
      if (!campaignId) return;
      const img = link.querySelector("img");
      void callRpc("log_ad_click", {
        p_slot: placement,
        p_campaign_id: campaignId,
        p_image_url: img?.src ?? null,
        p_page_path: window.location.pathname,
      });
    };
    host.addEventListener("click", onClick);
    host.addEventListener("auxclick", onClick);
    return () => {
      host.removeEventListener("click", onClick);
      host.removeEventListener("auxclick", onClick);
    };
  }, [ref, placement, active]);
}

/** מודעה בגודל של פתק ברכה, כפריט ברשימת הברכות */
export function MagnetAdNote({ v2 }: { v2: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [empty, setEmpty] = useState(false);
  useMagnetClicks(ref, "magnet-wall");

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
      className={v2 ? "v2-note v2-note-ad" : "surface-card magnet-note-v1 rounded-2xl p-3"}
      aria-label="פרסומת"
      data-empty={empty || undefined}
    >
      <div
        ref={ref}
        data-ad-slot={MAGNET_EMBED_KEY}
        className="magnet-slot"
        // בעיצוב הישן הברכות הן שורות לרוחב: מגבילים רוחב כדי שהמודעה (2:1) לא תהיה ענקית,
        // ובלי הטקסט שמתחת לתמונה, כדי שהגובה יהיה קרוב לגובה של ברכה; ממורכזת בשורה
        style={v2 ? { width: "100%" } : { width: "100%", maxWidth: 320, marginInline: "auto" }}
        {...(v2 ? {} : { "data-ad-text": "off" })}
      />
      <MagnetScript />
    </li>
  );
}

/** האם לשים מודעה אחרי הברכה במקום i (מתוך total) */
export function adAfter(i: number, total: number): boolean {
  if ((i + 1) % MAGNET_EVERY === 0) return true;
  // קיר קצר מ-MAGNET_EVERY: מודעה אחת בסוף
  return total < MAGNET_EVERY && i === total - 1;
}

/** רינדור רק כשהמסך עונה על media query (נבדק בצד הלקוח) */
function useMedia(query: string): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setOk(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return ok;
}

/** גובה הבאנר עם התווית, ומה שנשמר למעלה (הידר) ולמטה (הכפתורים הצפים) */
const SKY_HEIGHT = 630;
const SKY_RESERVED = 190;

/**
 * גורד שחקים 160×600 בשוליים של דף הספירה — רק במסך רחב עם עכבר (1280px+, ומוקטן במסך נמוך),
 * שבו יש מקום ריק משני צידי התוכן. בטלפון ובמחשב נייד קטן לא נטען בכלל.
 * כשהתחתית של האתר נכנסת למסך הוא מתפוגג, כדי לא לשבת מעליה.
 */
export function MagnetSkyscraper() {
  const enabled = useMagnetEnabled();
  const wide = useMedia("(min-width: 1280px) and (min-height: 620px) and (hover: hover) and (pointer: fine)");
  // במסך נמוך הבאנר מוקטן כדי להיכנס בין ההידר לכפתורים שבתחתית המסך
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const update = () => setScale(Math.min(1, Math.max(0.6, (window.innerHeight - SKY_RESERVED) / SKY_HEIGHT)));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const [footerInView, setFooterInView] = useState(false);
  // מי שסגר את הבאנר לא יראה אותו שוב עד סוף הביקור
  const [closed, setClosed] = useState(false);
  const skyRef = useRef<HTMLElement>(null);
  useMagnetClicks(skyRef, "magnet-sky", enabled && wide && !closed);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("magnet-sky-closed") === "1") setClosed(true);
    } catch {}
  }, []);
  function close() {
    setClosed(true);
    try {
      sessionStorage.setItem("magnet-sky-closed", "1");
    } catch {}
  }

  useEffect(() => {
    const footer = document.querySelector("body > footer, footer[role='contentinfo'], body footer");
    if (!footer || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setFooterInView(e.isIntersecting));
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  if (!enabled || !wide || closed) return null;
  return (
    <aside
      ref={skyRef}
      className="magnet-sky"
      aria-label="פרסומת"
      style={{
        position: "fixed",
        top: "50%",
        left: 24,
        zIndex: 20,
        width: 160,
        transform: `translateY(-50%) scale(${scale})`,
        transformOrigin: "left center",
        transition: "opacity .3s ease",
        opacity: footerInView ? 0 : 1,
        pointerEvents: footerInView ? "none" : undefined,
      }}
    >
      <button
        type="button"
        onClick={close}
        aria-label="סגירת הפרסומת"
        title="סגירה"
        style={{
          position: "absolute",
          top: -12,
          left: -12,
          zIndex: 1,
          width: 28,
          height: 28,
          display: "grid",
          placeItems: "center",
          borderRadius: "50%",
          border: "1px solid var(--accent)",
          background: "var(--surface)",
          color: "var(--text)",
          cursor: "pointer",
          boxShadow: "0 2px 6px rgba(0,0,0,.18)",
        }}
      >
        <Close className="h-4 w-4" />
      </button>
      <div data-ad-slot={MAGNET_EMBED_KEY} data-ad-format="skyscraper" />
      <MagnetScript />
    </aside>
  );
}

/** מרובע בטור הצד — רק במחשב (התצוגה נשלטת גם ב-CSS של הדף) */
export function MagnetSquare({ className = "" }: { className?: string }) {
  const enabled = useMagnetEnabled();
  const desktop = useMedia("(min-width: 861px)");
  const squareRef = useRef<HTMLDivElement>(null);
  useMagnetClicks(squareRef, "magnet-square", enabled && desktop);
  if (!enabled || !desktop) return null;
  return (
    <div ref={squareRef} className={`magnet-square ${className}`} aria-label="פרסומת">
      <div data-ad-slot={MAGNET_EMBED_KEY} data-ad-format="square" />
      <MagnetScript />
    </div>
  );
}
