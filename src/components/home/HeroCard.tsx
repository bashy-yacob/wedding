"use client";

import { Chat } from "@/components/Ornaments";
import { useDemoUnits } from "./useTick";

function RingsSeal() {
  return (
    <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#d1b27b" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="16" r="5" />
      <circle cx="16" cy="16" r="5" />
      <path d="M11 6l2-3h6l2 3-5 5.5z" />
      <path d="M11 6h10" />
      <path d="M13 3l1.5 3L16 3l1.5 3L19 3" />
      <path d="M14.5 6L16 11.5 17.5 6" />
    </svg>
  );
}

/** כרטיס ההזמנה המוטה בראש דף הבית, עם ספירה חיה לתאריך הדוגמה. */
export function HeroCard() {
  const units = useDemoUnits();
  return (
    <div className="hm-card-wrap">
      <div className="hm-back hm-back-in" aria-hidden />
      <article className="hm-card hm-card-in">
        <div className="hm-card-frame" aria-hidden />
        <div className="hm-card-frame hm-card-frame2" aria-hidden />
        <div className="hm-seal hm-seal-in" aria-hidden>
          <RingsSeal />
        </div>
        <div className="hm-card-body">
          <span className="hm-card-kicker">הזמנה לחתונה</span>
          <h2 className="hm-card-names">משה ושרה</h2>
          <div className="hm-diamond" aria-hidden>
            <span />
            <svg width="10" height="10" viewBox="0 0 10 10" fill="#b08d57"><path d="M5 0l5 5-5 5-5-5z" /></svg>
            <span />
          </div>
          <p className="hm-card-hebdate">ל׳ אדר א׳ תשפ״ז</p>
          <p className="hm-card-greg">9 במרץ 2027</p>
          <div dir="ltr" className="hm-card-units">
            {units.map((u, i) => (
              <div key={u.l} className="hm-card-unit" style={{ borderLeft: i ? "1px solid #e2d6c1" : 0 }}>
                <span className="hm-card-num">{u.v}</span>
                <span className="hm-card-lbl">{u.l}</span>
              </div>
            ))}
          </div>
          <button type="button" className="hm-ghost" tabIndex={-1}>
            <Chat className="h-[18px] w-[18px]" />
            <span>שיתוף בוואטסאפ</span>
          </button>
        </div>
      </article>
    </div>
  );
}
