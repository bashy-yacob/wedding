"use client";

import { useEffect, useState } from "react";
import { AdSlot } from "@/components/AdSlot";

// באנר צד (story) מוצמד לשמאל — רק במסך מחשב רחב, שבו יש שוליים ריקים
// ליד התוכן. במסך צר הרכיב לא מרונדר בכלל, כך שהסקריפט לא נטען ושום
// דבר לא מכסה את התוכן. העיצוב: globals.css → .ad-side-pinned.
const WIDE = "(min-width: 1280px) and (min-height: 700px)";

export function WideSideAd({ placement }: { placement: string }) {
  const [wide, setWide] = useState(false);
  const [footerInView, setFooterInView] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // כשהפוטר נכנס למסך — הבאנר מתפוגג, כדי לא לשבת מעליו
  useEffect(() => {
    const footer = document.querySelector("body > footer");
    if (!footer || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([e]) => setFooterInView(e.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  if (!wide) return null;
  return (
    <AdSlot
      slot="story"
      placement={placement}
      className={`ad-side-pinned${footerInView ? " is-hidden" : ""}`}
    />
  );
}
