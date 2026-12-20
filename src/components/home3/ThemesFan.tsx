"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useDemoUnits } from "@/components/home/useTick";

const Star = ({ s, style }: { s: number; style: React.CSSProperties }) => (
  <svg style={{ position: "absolute", ...style }} width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
  </svg>
);
const HeartOrn = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 20.5s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10.5c0 5.5-7 10-7 10z" />
  </svg>
);

const THEMES = [
  { id: "classic", name: "קלאסי", desc: "הזמנה מודפסת על נייר קרם" },
  { id: "gold", name: "ארט דקו", desc: "מסגרות זהב על חום כהה" },
  { id: "olive", name: "בוטני", desc: "ירוקי מרווה וצורות אורגניות" },
  { id: "blush", name: "רומנטי", desc: "ענני ורוד וקפסולות רכות" },
  { id: "royal", name: "נועז", desc: "בלוקים בורדו וצל קשיח" },
  { id: "midnight", name: "שמי לילה", desc: "כוכבים וספרות זוהרות" },
] as const;

function Ornament({ id }: { id: string }) {
  if (id === "royal") return null;
  if (id === "blush") return <span className="orn"><HeartOrn /></span>;
  if (id === "midnight")
    return (
      <span className="orn">
        <Star s={11} style={{ top: 22, right: 28 }} />
        <Star s={9} style={{ top: 52, left: 30, opacity: 0.7 }} />
        <Star s={10} style={{ bottom: 26, right: 40, opacity: 0.6 }} />
      </span>
    );
  return <span className="orn" />;
}

/**
 * ערכות העיצוב: מניפה מעגלית של שש הזמנות. הנבחרת באה קדימה, שלוש מצד אחד
 * ושתיים מהצד השני. הזמנה שעוברת מקצה לקצה נעלמת וצצה בצד השני.
 */
export function ThemesFan() {
  const units = useDemoUnits();
  const [cur, setCur] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const prev = useRef<number[]>([]);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const sx = useRef<number | null>(null);
  const n = THEMES.length;
  const go = (i: number) => setCur(((i % n) + n) % n);

  useEffect(() => {
    const on = () => setNarrow(innerWidth <= 700);
    on(); addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);

  useEffect(() => {
    const gap = narrow ? 58 : 165, half = Math.floor(n / 2);
    cards.current.forEach((c, i) => {
      if (!c) return;
      const d = ((i - cur + n + half) % n) - half, a = Math.abs(d);
      const x = -d * gap * (a > 1 ? 0.92 : 1), y = a * a * (narrow ? 5 : 9), r = -d * 4.5, s = 1 - a * (narrow ? 0.09 : 0.07);
      const tf = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
      if (prev.current[i] !== undefined && Math.abs(prev.current[i] - d) > 1) {
        c.style.transition = "none"; c.style.opacity = "0"; c.style.transform = tf; void c.offsetWidth;
        c.style.transition = ""; requestAnimationFrame(() => { c.style.opacity = "1"; });
      } else c.style.transform = tf;
      prev.current[i] = d;
      c.style.zIndex = String(20 - a);
      c.style.filter = a ? `brightness(${1 - a * 0.05}) saturate(${1 - a * 0.08})` : "";
    });
  }, [cur, narrow, n]);

  const t = THEMES[cur];
  return (
    <section className="themes" id="themes">
      <span className="eyebrow"><i />שש ערכות עיצוב<i /></span>
      <h2>כל הזמנה בשפה משלה.</h2>
      <p className="sub">גופן, צבעים ועיטורים. בוחרים ערכה, והספירה כולה מתלבשת בה.</p>
      <div
        className="fan"
        onPointerDown={(e) => { sx.current = e.clientX; }}
        onPointerUp={(e) => {
          if (sx.current === null) return;
          const dx = e.clientX - sx.current; sx.current = null;
          if (Math.abs(dx) > 40) go(cur + (dx > 0 ? 1 : -1));
        }}
      >
        {THEMES.map((th, i) => (
          <article
            key={th.id} ref={(el) => { cards.current[i] = el; }}
            className={`tc t-${th.id}${i === cur ? " on" : ""}`}
            onClick={() => go(i)} aria-label={th.name} aria-hidden={i !== cur}
          >
            <Ornament id={th.id} />
            <span className="k">הזמנה לחתונה</span>
            <span className="n">משה ושרה</span>
            <p className="h">ל׳ אדר א׳ תשפ״ז</p>
            <span className="g">9 במרץ 2027</span>
            <div className="u" dir="ltr">{units.map((u) => <div key={u.l}><b>{u.v}</b>{u.l}</div>)}</div>
          </article>
        ))}
      </div>
      <div className="pick">
        <button type="button" className="arrow" aria-label="הערכה הבאה" onClick={() => go(cur + 1)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
        <div className="tname" aria-live="polite"><b>{t.name}</b><span>{t.desc}</span></div>
        <button type="button" className="arrow" aria-label="הערכה הקודמת" onClick={() => go(cur - 1)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
      </div>
      <div className="dots">
        {THEMES.map((th, i) => (
          <button key={th.id} type="button" aria-label={th.name} aria-pressed={i === cur} onClick={() => go(i)} />
        ))}
      </div>
      <Link href="/create" className="btn btn-lg">יוצרים ספירה בעיצוב {t.name}</Link>
    </section>
  );
}
