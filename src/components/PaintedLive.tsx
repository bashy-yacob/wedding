"use client";

import { useEffect, useRef, useState } from "react";
import { daysLeft, sunPosition } from "@/lib/painted-days";

/**
 * מעדכן את הציור כשעובר יום, גם אם הדף נשאר פתוח (רקע שולחן עבודה פתוח ימים שלמים):
 * המספר הגדול של "שחור לבן" והשמש של "שקיעה".
 */
export function PaintedLive({ weddingDate, weddingTime, initial, number }: {
  weddingDate: string;
  weddingTime: string | null;
  initial: number | null;
  number: boolean;
}) {
  const [days, setDays] = useState(initial);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const tick = () => setDays(daysLeft(weddingDate, weddingTime));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [weddingDate, weddingTime]);

  useEffect(() => {
    const stage = ref.current?.closest(".v2-hero")?.querySelector<HTMLElement>(".pt-stage");
    stage?.style.setProperty("--sun", sunPosition(days));
  }, [days]);

  return <span ref={ref} className="pt-days">{number ? days : null}</span>;
}
