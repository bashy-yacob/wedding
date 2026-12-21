"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { Chat } from "@/components/Ornaments";
import { useDemoUnits } from "@/components/home/useTick";
import { Diamond, EnvImg, SealRings, WaxSeal } from "./Seal";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * ראש דף הבית: כיתוב בסגנון הזמנה, ולצידו כרטיס ההזמנה על המעטפה הפתוחה, על הבד.
 * הכול נכנס תמיד במסך הראשון: הגובה הוא המסך פחות הכותרת העליונה, והכרטיס
 * מוקטן ומוזז (fit) כך שייכנס לאזור שלו. המעטפה שמאחור מותר לה לגלוש לקצה המסך.
 */
export function HomeHero() {
  const units = useDemoUnits();
  const hero = useRef<HTMLElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);

  const fit = useCallback(() => {
    const h = hero.current, a0 = art.current, st0 = stage.current, t0 = text.current;
    if (!h || !a0 || !st0 || !t0) return;
    const hdr = document.querySelector("header.sh") as HTMLElement | null;
    h.style.setProperty("--hdr", (hdr?.offsetHeight ?? 0) + "px");
    st0.style.transform = "none";
    const a = a0.getBoundingClientRect(), st = st0.getBoundingClientRect();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    st0.querySelectorAll(".card, .wax").forEach((el) => {
      const r = el.getBoundingClientRect();
      x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
    });
    const s = Math.min(1, a.width / (x1 - x0), a.height / (y1 - y0));
    const cx = (x0 + x1) / 2 - st.left, cy = (y0 + y1) / 2 - st.top;
    const t = t0.getBoundingClientRect();
    let tx = a.width / 2 - cx * s;
    // זה לצד זה: הכרטיס נצמד לצד שפונה אל הכיתוב, כדי שלא יהיה חור באמצע
    if (t.top < a.bottom && a.top < t.bottom) {
      const p = Math.min(48, a.width * 0.06);
      tx = t.left > a.left ? a.width - p - (x1 - st.left) * s : p - (x0 - st.left) * s;
      tx = Math.max(tx, -(x0 - st.left) * s);
    }
    st0.style.transform = `translate(${tx}px, ${a.height / 2 - cy * s}px) scale(${s})`;
    st0.classList.add("fit");
  }, []);

  useIso(() => {
    fit();
    const h = hero.current;
    h?.classList.add("play");
    const end = setTimeout(() => h?.classList.remove("play"), 2400);
    let rt: ReturnType<typeof setTimeout>;
    const onResize = () => { clearTimeout(rt); rt = setTimeout(fit, 80); };
    addEventListener("resize", onResize);
    document.fonts?.ready.then(fit);
    return () => { clearTimeout(end); clearTimeout(rt); removeEventListener("resize", onResize); };
  }, [fit]);

  return (
    <section className="hero" ref={hero}>
      <div className="hero-in">
        <div className="hero-text" ref={text}>
          <span className="eyebrow r"><i className="ln" />ספירה אישית לכל חתונה<i className="ln" /></span>
          <h1 className="h1 r" style={{ animationDelay: ".12s" }}>
            <span className="small">עד</span>{" "}החתונה
            <span className="sr-only"> — ספירה לאחור לחתונה</span>
          </h1>
          <p className="lead r" style={{ animationDelay: ".26s" }}>
            השמות שלכם, תאריך עברי בראש הדף וקישור ייחודי שמשתפים בוואטסאפ.
          </p>
          <div className="cta r" style={{ animationDelay: ".4s" }}>
            <Link href="/create" className="btn btn-lg">יוצרים ספירה</Link>
            <a className="tlink" href="#how">איך זה עובד</a>
          </div>
          <div className="micro r" style={{ animationDelay: ".52s" }}>
            <span>בחינם</span><i /><span>בלי הרשמה</span><i /><span>קישור לוואטסאפ</span>
          </div>
        </div>

        <div className="hero-art" ref={art} aria-hidden>
          <div className="stage" ref={stage}>
            <div className="envwrap"><div className="env">
              <div className="lyr back"><EnvImg name="back" /></div>
              <div className="lyr flap"><EnvImg name="flapin" /></div>
              <div className="lyr pocket"><EnvImg name="pocket" /></div>
            </div></div>
            <span className="half r1"><EnvImg name="seal" /></span>
            <span className="half l1"><EnvImg name="seal" /></span>
            <article className="card">
              <div className="fr" /><div className="fr fr2" />
              <WaxSeal className="wax"><SealRings /></WaxSeal>
              <div className="body">
                <span className="kicker">הזמנה לחתונה</span>
                <p className="names">משה ושרה</p>
                <Diamond className="diamond" />
                <p className="heb">ל׳ אדר א׳ תשפ״ז</p>
                <p className="greg">9 במרץ 2027</p>
                <div className="units" dir="ltr">
                  {units.map((u) => (
                    <div className="unit" key={u.l}><span className="num">{u.v}</span><span className="lbl">{u.l}</span></div>
                  ))}
                </div>
                <span className="ghost"><Chat className="h-[18px] w-[18px]" />שיתוף בוואטסאפ</span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
