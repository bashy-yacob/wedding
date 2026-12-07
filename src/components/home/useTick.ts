"use client";

import { useEffect, useState } from "react";

// תאריך הדוגמה בדף הבית: 9 במרץ 2027 (ל׳ אדר א׳ תשפ״ז)
const TARGET = new Date("2027-03-09T19:00:00+02:00").getTime();

export interface DemoUnit {
  v: string;
  l: string;
}

export function useDemoUnits(): DemoUnit[] {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, TARGET - (now ?? TARGET - 90 * 86400000));
  const p2 = (n: number) => (n < 10 ? "0" + n : String(n));
  return [
    { v: String(Math.floor(diff / 86400000)), l: "ימים" },
    { v: p2(Math.floor((diff % 86400000) / 3600000)), l: "שעות" },
    { v: p2(Math.floor((diff % 3600000) / 60000)), l: "דקות" },
    { v: p2(Math.floor((diff % 60000) / 1000)), l: "שניות" },
  ];
}
