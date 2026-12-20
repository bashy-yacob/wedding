"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDemoUnits } from "@/components/home/useTick";
import { Diamond, EnvImg, SealRings, WaxSeal } from "./Seal";

type Step = "1" | "2" | "3";
const NAMES = "משה ושרה";
const STEPS: { n: Step; t: string; d: string }[] = [
  { n: "1", t: "כותבים", d: "השמות והתאריך, בעברי או בלועזי. בוחרים עיצוב, וההזמנה מוכנה." },
  { n: "2", t: "חותמים", d: "ההזמנה נחתמת ומקבלת קישור אישי וקצר. בלי הרשמה ובלי סיסמה." },
  { n: "3", t: "שולחים", d: "בוואטסאפ, למשפחה ולחברים. כולם סופרים איתכם ומשאירים ברכה." },
];

/**
 * "איך זה עובד": הסקשן נעוץ למסך אחד וגוללים בתוכו. ההתקדמות בגלילה קובעת את
 * הצעד: (1) השמות נכתבים על ההזמנה, (2) ההזמנה נכנסת למעטפה, הלשונית נסגרת
 * והחותם ננעץ, (3) המעטפה החתומה נשלחת בהודעה. בחזרה לאחור החותם נשבר קודם.
 */
export function HowItWorks() {
  const units = useDemoUnits();
  const [step, setStep] = useState<Step>("1");
  const [typed, setTyped] = useState("");
  const [filled, setFilled] = useState(false);
  const sec = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const col = useRef<HTMLDivElement>(null);
  const textCol = useRef<HTMLDivElement>(null);
  const didType = useRef(false);

  // צעד 1: השמות "נכתבים" פעם אחת, כשמגיעים לסקשן
  useEffect(() => {
    if (step !== "1") { setTyped(NAMES); setFilled(true); didType.current = true; return; }
    if (didType.current) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || didType.current) return;
      didType.current = true; io.disconnect();
      let i = 0;
      const t = setInterval(() => {
        i++; setTyped(NAMES.slice(0, i));
        if (i >= NAMES.length) { clearInterval(t); setFilled(true); }
      }, 140);
    }, { threshold: 0.4 });
    if (sec.current) io.observe(sec.current);
    return () => io.disconnect();
  }, [step]);

  // גודל הסצנה לפי העמודה והמסך, והקו שבין החותמים (ממרכז הראשון עד מרכז האחרון)
  const measure = useCallback(() => {
    const c = col.current, tx = textCol.current, l = list.current;
    if (c && tx) {
      const mobile = innerWidth <= 900;
      const availH = mobile ? innerHeight - tx.offsetHeight - 40 : innerHeight * 0.8;
      const k = Math.max(0.35, Math.min(1, c.clientWidth / 520, availH / 560));
      sec.current?.style.setProperty("--k", k.toFixed(3));
    }
    if (l) {
      const b = [...l.querySelectorAll<HTMLElement>(".badge")], L = l.getBoundingClientRect();
      const mid = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2 - L.top; };
      const a = mid(b[0]), z = mid(b[b.length - 1]);
      l.style.setProperty("--a", a + "px"); l.style.setProperty("--len", z - a + "px");
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const s = sec.current; if (!s) return;
      const r = s.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, s.offsetHeight - innerHeight)));
      list.current?.style.setProperty("--p", p.toFixed(3));
      setStep(p < 0.3 ? "1" : p < 0.66 ? "2" : "3");
    };
    onScroll(); measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    if (list.current) ro.observe(list.current);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", measure); ro.disconnect(); };
  }, [measure]);

  // לחיצה על צעד גוללת אליו
  const goTo = (n: Step) => {
    const s = sec.current; if (!s) return;
    const at = { "1": 0.1, "2": 0.48, "3": 0.9 }[n];
    scrollTo({ top: s.offsetTop + at * (s.offsetHeight - innerHeight), behavior: "smooth" });
  };

  return (
    <section className="how" id="how" ref={sec}>
      <div className="how-pin">
        <div className="how-grid">
          <div className="how-text" ref={textCol}>
            <span className="eyebrow"><i />איך זה עובד<i /></span>
            <h2>מהזמנה לקישור,<br />תוך דקה.</h2>
            <ol className="steps" ref={list}>
              <span className="prog" aria-hidden />
              {STEPS.map((s) => (
                <li key={s.n} className={`step${step === s.n ? " on" : ""}`} onClick={() => goTo(s.n)}>
                  <WaxSeal className="badge"><b>{s.n}</b></WaxSeal>
                  <h3>{s.t}</h3>
                  <div className="more"><div>
                    <p>{s.d}</p>
                    {s.n === "3" && <Link href="/create" className="go">יוצרים ספירה</Link>}
                  </div></div>
                </li>
              ))}
            </ol>
          </div>

          <div className="scene-col" ref={col} aria-hidden>
            <div className="scene" data-step={step}>
              <div className="bubble">
                <div className="pv" />
                <p>הצטרפו לספירה לאחור לחתונה של משה ושרה</p>
                <span className="lnk">weddingweb-nu.vercel.app/c/8kd2qx</span>
                <div className="meta">10:42 <svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 6l3 3 6-7M6 9l1 1 6-8" /></svg></div>
              </div>
              <div className="grp">
                <div className="lyr back"><EnvImg name="back" /></div>
                <div className="lyr flap">
                  <div className="out"><EnvImg name="flap" /></div>
                  <div className="in"><EnvImg name="flapin" /></div>
                </div>
                <div className={`card${filled ? " filled" : ""}`}>
                  <div className="cbody">
                    <span className="kick">הזמנה לחתונה</span>
                    <div className="cnames">{typed}{!filled && <span className="caret" />}</div>
                    <Diamond className="cdia fill" size={8} />
                    <p className="cheb fill d2">ל׳ אדר א׳ תשפ״ז</p>
                    <p className="cgreg fill d3">9 במרץ 2027</p>
                    <div className="cunits fill d4" dir="ltr">
                      {units.map((u) => <div key={u.l}><b>{u.v}</b>{u.l}</div>)}
                    </div>
                  </div>
                </div>
                <div className="lyr pocket"><EnvImg name="pocket" /></div>
                <span className="seal">
                  <WaxSeal className="shard r"><SealRings /></WaxSeal>
                  <WaxSeal className="shard l"><SealRings /></WaxSeal>
                </span>
              </div>
              <div className="tag"><small>הקישור שלכם</small><code>weddingweb-nu.vercel.app/c/8kd2qx</code></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
