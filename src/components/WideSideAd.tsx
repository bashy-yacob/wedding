"use client";

import { useEffect, useState } from "react";
import { AdSlot } from "@/components/AdSlot";

// באנר צד (story) מוצמד לשמאל — בכל מחשב (1024px+ עם עכבר). כשאין מספיק
// שוליים, התוכן מצטמצם סימטרית (globals.css). בטלפון ובטאבלט הרכיב לא
// מרונדר בכלל, כך שהסקריפט לא נטען. העיצוב: globals.css → .ad-side-pinned.
const WIDE = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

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
