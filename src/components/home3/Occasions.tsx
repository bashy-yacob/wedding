"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EventOrnament } from "@/components/Ornaments";
import { LANDINGS } from "@/lib/landings";
import { Diamond, SealRings, WaxSeal } from "./Seal";

// אירועים לדוגמה. type קובע את העיטור (לפי eventKind ב-Ornaments).
// התאריך העברי כתוב מראש (חושב ב-hebcal), כדי לא לטעון את hebcal בדף הבית.
const EVENTS = [
  { t: "חתונה", type: "חתונה", kick: "הזמנה לחתונה", names: "משה ושרה", heb: "ל׳ אדר א׳ תשפ״ז", date: [2027, 2, 9, 19, 0] },
  { t: "אירוסין", type: "אירוסין", kick: "לאירוסין של", names: "דוד ורבקה", heb: "ו׳ שבט תשפ״ז", date: [2027, 0, 14, 20, 0] },
  { t: "בר מצווה", type: "בר מצווה", kick: "לבר המצווה של", names: "יוסף", heb: "כ״ב ניסן תשפ״ז", date: [2027, 3, 29, 18, 30] },
  { t: "יום הולדת", type: "יום הולדת", kick: "ליום ההולדת של", names: "לאה", heb: "כ״ו שבט תשפ״ז", date: [2027, 1, 3, 17, 0] },
  { t: "ברית", type: "ברית", kick: "לברית במשפחת", names: "כהן", heb: "כ״ו טבת תשפ״ז", date: [2027, 0, 5, 9, 0] },
  { t: "חנוכת בית", type: "חנוכת בית", kick: "לחנוכת הבית של", names: "משפחת לוי", heb: "י״ג אייר תשפ״ז", date: [2027, 4, 20, 19, 30] },
] as const;
const DUR = 3000;
const greg = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" });
// השעה לפי שעון ישראל (‎+02:00), כמו בשאר הכרטיסים בדף — לא לפי אזור הזמן של הדפדפן
const toDate = (d: readonly number[]) => new Date(Date.UTC(d[0], d[1], d[2], d[3] - 2, d[4]));
const p2 = (n: number) => String(n).padStart(2, "0");

/** "לא רק לחתונה": הזמנה אחת שמתחלפת בין סוגי אירועים, עם העיטור המתאים על החותם. */
export function Occasions() {
  const [cur, setCur] = useState(0);
  const [shown, setShown] = useState(0);
  const [out, setOut] = useState(false);
  const [auto, setAuto] = useState(true);
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const sec = useRef<HTMLElement>(null);

  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  // מתחלף לבד כשהסקשן במסך; לחיצה על אירוע עוצרת את ההחלפה
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting), { threshold: 0.4 });
    if (sec.current) io.observe(sec.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!auto || !running) return;
    const t = setInterval(() => setCur((c) => (c + 1) % EVENTS.length), DUR);
    return () => clearInterval(t);
  }, [auto, running]);

  // המעבר: הטקסט דוהה, מתחלף וחוזר, והחותם נלחץ מחדש
  useEffect(() => {
    if (cur === shown) return;
    setOut(true);
    const t = setTimeout(() => {
      setShown(cur); setOut(false);
    }, 280);
    return () => clearTimeout(t);
  }, [cur, shown]);

  const e = EVENTS[shown];
  const date = toDate(e.date);
  const diff = Math.max(0, date.getTime() - (now ?? date.getTime() - 90 * 864e5));
  const units = [
    [String(Math.floor(diff / 864e5)), "ימים"],
    [p2(Math.floor((diff % 864e5) / 36e5)), "שעות"],
    [p2(Math.floor((diff % 36e5) / 6e4)), "דקות"],
    [p2(Math.floor((diff % 6e4) / 1e3)), "שניות"],
  ];

  return (
    <section className={`occ${auto && running ? " auto" : ""}`} id="occasions" ref={sec} style={{ "--dur": DUR + "ms" } as React.CSSProperties}>
      <div className="occ-grid">
        <div className="occ-text">
          <span className="eyebrow"><i />לכל שמחה משפחתית<i /></span>
          <h2>לא רק לחתונה.</h2>
          <p className="sub">אותה ספירה, עם תאריך עברי, קישור לוואטסאפ וקיר ברכות. רק העיטור על החותם משתנה לפי האירוע.</p>
          <ul className="chips">
            {EVENTS.map((ev, i) => (
              <li key={ev.t}>
                <button
                  type="button" className="chip" aria-pressed={i === cur}
                  onClick={() => { setAuto(false); setCur(i); }}
                >
                  <EventOrnament eventType={ev.type} />{ev.t}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="stagecol" aria-live="polite">
          <div className="under" aria-hidden />
          <article className={`card${out ? " out" : ""}`}>
            {/* key: חותם חדש לכל אירוע, כך שאנימציית הלחיצה רצה שוב */}
            <WaxSeal key={shown} className="wax press">
              {e.type === "חתונה" || e.type === "אירוסין" ? <SealRings /> : <EventOrnament eventType={e.type} />}
            </WaxSeal>
            <div className="cbody">
              <span className="kick sw">{e.kick}</span>
              <div className="cnames sw">{e.names}</div>
              <Diamond className="cdia" size={8} />
              <p className="cheb sw">{e.heb}</p>
              <p className="cgreg sw">{greg.format(date)}</p>
              <div className="cunits" dir="ltr">
                {units.map(([v, l]) => <div key={l}><b>{v}</b>{l}</div>)}
              </div>
            </div>
          </article>
        </div>
        <Link href="/create" className="btn btn-lg">יוצרים ספירה לאירוע שלכם</Link>
        <nav className="occ-links" aria-label="ספירה לאירועים נוספים">
          {LANDINGS.map((l) => <Link key={l.slug} href={`/countdown/${l.slug}`}>ספירה ל{l.eventType}</Link>)}
        </nav>
      </div>
    </section>
  );
}
