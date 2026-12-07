"use client";

import { useEffect, useState } from "react";
import { getCountdownState, type CountdownState } from "@/lib/time";
import { toGregorianString, toHebrewDateString } from "@/lib/hebcal";
import { EventOrnament } from "./Ornaments";
import "@/app/design-v2.css";

// כרטיס דמו חי לדף הבית ולדפי הנחיתה — תאריך יעד daysAhead ימים קדימה,
// מחושב רק אחרי mount כדי להימנע מאי-התאמת hydration. התאריך העברי נגזר
// מהתאריך האמיתי. מעוצב לפי שפת ה"בוטיק" (home.css) ולא נוגע בעיצובי הספירה.
export function HeroDemo({
  eventType = "חתונה",
  names = "חיים ושרה",
  daysAhead = 93,
}: {
  eventType?: string;
  names?: string;
  daysAhead?: number;
}) {
  const [weddingDate, setWeddingDate] = useState<string | null>(null);
  const [state, setState] = useState<CountdownState | null>(null);

  useEffect(() => {
    const target = new Date();
    target.setDate(target.getDate() + daysAhead);
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, "0");
    const d = String(target.getDate()).padStart(2, "0");
    const date = `${y}-${m}-${d}`;
    setWeddingDate(date);

    const tick = () =>
      setState(getCountdownState({ weddingDate: date, weddingTime: "19:00" }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [daysAhead]);

  const r = state?.status === "countdown" ? state.remaining : null;
  const units = r
    ? [
        { label: "ימים", value: String(r.days) },
        { label: "שעות", value: String(r.hours).padStart(2, "0") },
        { label: "דקות", value: String(r.minutes).padStart(2, "0") },
        { label: "שניות", value: String(r.seconds).padStart(2, "0") },
      ]
    : null;

  return (
    <div data-design="2" className="v2 v2-embed">
      <article className="v2-card" style={{ animation: "none" }}>
        <div className="v2-seal" aria-hidden="true">
          <EventOrnament eventType={eventType} className="v2-ornament" />
        </div>
        <div className="v2-inner">
          <span className="v2-eyebrow">הספירה ל{eventType} של</span>
          <p className="v2-names">{names}</p>

          <div className="v2-units" dir="ltr">
            {(units ?? []).map((u) => (
              <div key={u.label} className="v2-unit">
                <span className="v2-num">{u.value}</span>
                <span className="v2-label">{u.label}</span>
              </div>
            ))}
          </div>

          <div className="v2-rule" aria-hidden="true">
            <span />
            <svg viewBox="0 0 10 10"><path d="M5 0l5 5-5 5-5-5z" /></svg>
            <span />
          </div>
          <p className="v2-date">{weddingDate ? toHebrewDateString(weddingDate) : " "}</p>
          <p className="v2-greg">{weddingDate ? toGregorianString(weddingDate) : " "}</p>
        </div>
      </article>
    </div>
  );
}
