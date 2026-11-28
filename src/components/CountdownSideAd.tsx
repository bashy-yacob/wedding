"use client";

import { useEffect, useState } from "react";
import { AdSlot } from "@/components/AdSlot";

// באנר צד (story) בדף הספירה — רק במסך מחשב רחב, שבו יש שוליים ריקים
// משני צדי הספירה. במסך צר הרכיב לא מרונדר בכלל, כך שהסקריפט לא נטען
// ושום דבר לא מכסה את הספירה.
const WIDE = "(min-width: 1280px) and (min-height: 700px)";

export function CountdownSideAd() {
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (!wide) return null;
  return <AdSlot slot="story" placement="countdown-side" className="ad-countdown-side" />;
}
