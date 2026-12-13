"use client";

// אייקונים מונפשים — מבוססים על הציורים של Ornaments.tsx, SVG ו-CSS בלבד.
// ההנפשות עצמן ב-src/app/animated-icons.css (מיובא בדפים שמשתמשים בהם).
// צבע תמיד currentColor ומשתני ה-theme; ללא תמונות וללא ספריות.

import { useId } from "react";
import { eventKind } from "@/components/Ornaments";

type IconProps = { className?: string; style?: React.CSSProperties };

/** מזהה ייחודי ובטוח ל-url(#...) של gradient / clipPath. */
function useSvgId(prefix: string) {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

function TintGradient({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style={{ stopColor: "var(--accent-2)", stopOpacity: 0.55 }} />
      <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0.22 }} />
    </linearGradient>
  );
}

const k = (n: number) => ({ "--k": n }) as React.CSSProperties;
const vi = (n: number) => ({ "--i": n }) as React.CSSProperties;

/** קו דק לאייקוני 24×24 המונפשים (דק מ-1.7 של האייקונים הרגילים). */
const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 0.85,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/* ---------------- טבעות ---------------- */

/** זוג טבעות: נכתבות, נצמדות, היהלום נוחת; אחר כך ברק רץ סביבן. */
export function AnimatedRings({
  className = "",
  style,
  loop = true,
}: IconProps & { loop?: boolean }) {
  return (
    <svg viewBox="0 0 64 40" className={`ai ai-orn ${className}`} style={style} fill="none" aria-hidden>
      <g className="t ai-ringL">
        <circle className="ai-draw" pathLength={1} cx="24" cy="22" r="13" stroke="currentColor" strokeWidth="2" opacity=".95" transform="rotate(-90 24 22)" />
        {loop && <circle className="ai-glint" pathLength={1} cx="24" cy="22" r="13" strokeWidth="2.2" strokeLinecap="round" transform="rotate(-90 24 22)" />}
      </g>
      <g className="t ai-ringR">
        <circle className="ai-draw" style={k(0.35)} pathLength={1} cx="40" cy="22" r="13" stroke="currentColor" strokeWidth="2" opacity=".75" transform="rotate(90 40 22)" />
        {loop && <circle className="ai-glint rev" pathLength={1} cx="40" cy="22" r="13" strokeWidth="2.2" strokeLinecap="round" transform="rotate(90 40 22)" />}
      </g>
      <path className="t ai-gem" d="M20 3h8l-4 6z" fill="currentColor" opacity=".95" />
      <path className="t ai-spark" d="M32 7.5l1.1 3.1 3.1 1.1-3.1 1.1-1.1 3.1-1.1-3.1-3.1-1.1 3.1-1.1z" fill="currentColor" />
      {loop && <path className="t ai-spark-loop" d="M27.5 1l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor" />}
    </svg>
  );
}

/* ---------------- מגן דוד ---------------- */

export function AnimatedStarOfDavid({ className = "", style }: IconProps) {
  const g = useSvgId("ai-star");
  const dots: [number, number][] = [[12, 3], [20, 7], [20, 17], [12, 21], [4, 17], [4, 7]];
  return (
    <svg viewBox="0 0 24 24" className={`ai ai-orn ${className}`} style={style} {...LINE} aria-hidden>
      <defs><TintGradient id={g} /></defs>
      <g className="t ai-star-turn">
        <g className="t ai-breath">
          <path className="ai-tint" stroke="none" fill={`url(#${g})`} d="M12 3 20 17 4 17 Z M12 21 4 7 20 7 Z" />
          <path className="ai-draw" pathLength={1} d="M12 3 20 17 4 17 Z" />
          <path className="ai-draw" style={k(0.45)} pathLength={1} d="M12 21 4 7 20 7 Z" />
          <g fill="currentColor" stroke="none">
            {dots.map(([cx, cy], i) => (
              <circle key={i} className="t ai-tw" style={vi(i)} cx={cx} cy={cy} r=".75" />
            ))}
          </g>
        </g>
      </g>
    </svg>
  );
}

/* ---------------- בלון ---------------- */

export function AnimatedBalloon({ className = "", style }: IconProps) {
  const g = useSvgId("ai-balloon");
  const body = "M12 3c2.8 0 5 2.3 5 5.2 0 3.4-2.8 6.1-5 6.8-2.2-.7-5-3.4-5-6.8C7 5.3 9.2 3 12 3z";
  return (
    <svg viewBox="0 0 24 24" className={`ai ai-orn ${className}`} style={style} {...LINE} aria-hidden>
      <defs><TintGradient id={g} /></defs>
      <g className="t ai-balloon">
        <g className="t ai-float">
          <path className="ai-tint" stroke="none" fill={`url(#${g})`} d={body} />
          <path className="ai-draw" pathLength={1} d={body} />
          <path className="ai-draw" style={k(0.4)} pathLength={1} strokeWidth=".6" opacity=".75" d="M9.3 7.4c.3-1.3 1.2-2.2 2.3-2.5" />
          <path className="ai-draw" style={k(0.5)} pathLength={1} d="M11 15.6h2" />
          <g className="t ai-string">
            <path className="ai-draw" style={k(0.6)} pathLength={1} d="M12 15.6c0 1.6 1.6 1.7 1.6 3.3 0 1.2-1 1.6-1 2.6" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/* ---------------- בקבוק ---------------- */

export function AnimatedBabyBottle({ className = "", style }: IconProps) {
  const milk = useSvgId("ai-milk");
  const clip = useSvgId("ai-bottle-clip");
  const body = "M8 9h8v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9z";
  return (
    <svg viewBox="0 0 24 24" className={`ai ai-orn ${className}`} style={style} {...LINE} aria-hidden>
      <defs>
        <linearGradient id={milk} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--accent-2)", stopOpacity: 0.75 }} />
          <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0.45 }} />
        </linearGradient>
        <clipPath id={clip}><path d={body} /></clipPath>
      </defs>
      <g className="t ai-bottle">
        <g className="t ai-rock">
          <g clipPath={`url(#${clip})`} className="ai-tint">
            <g className="ai-milk">
              <path className="ai-wave" stroke="none" fill={`url(#${milk})`} d="M2 14.6q1.5-1 3 0t3 0 3 0 3 0 3 0 3 0 3 0 3 0V23H2z" />
            </g>
            <g fill="currentColor" stroke="none">
              <circle className="ai-bubble" style={vi(0)} cx="10.6" cy="19.5" r=".7" />
              <circle className="ai-bubble" style={vi(1)} cx="13.4" cy="20" r=".55" />
              <circle className="ai-bubble" style={vi(2)} cx="12.1" cy="19.8" r=".45" />
            </g>
          </g>
          <path className="ai-draw" pathLength={1} d={body} />
          <path className="ai-draw" style={k(0.4)} pathLength={1} d="M9.5 9V6.5h5V9" />
          <path className="ai-draw" style={k(0.5)} pathLength={1} d="M11 6.5V4.5c0-.8.4-1.4 1-1.4s1 .6 1 1.4v2" />
          <path className="ai-draw" style={k(0.6)} pathLength={1} strokeWidth=".6" opacity=".7" d="M14 12h2M14.6 15h1.4M14 18h2" />
        </g>
      </g>
    </svg>
  );
}

/* ---------------- ניצוצות ---------------- */

export function AnimatedSparkles({ className = "", style }: IconProps) {
  const g = useSvgId("ai-sparkles");
  return (
    <svg viewBox="0 0 24 24" className={`ai ai-orn ${className}`} style={style} {...LINE} aria-hidden>
      <defs><TintGradient id={g} /></defs>
      <g className="t ai-spin">
        <path className="t ai-pop-in" fill={`url(#${g})`} d="M11 3l1.7 4.6L17.3 9.3l-4.6 1.7L11 15.6l-1.7-4.6L4.7 9.3l4.6-1.7L11 3z" />
      </g>
      <path className="t ai-twinkle" fill="currentColor" strokeWidth=".9" d="M19 13.5l.75 2 2 .75-2 .75-.75 2-.75-2-2-.75 2-.75.75-2z" />
      <path className="t ai-twinkle2" fill="currentColor" strokeWidth=".8" d="M5 16l.55 1.45L7 18l-1.45.55L5 20l-.55-1.45L3 18l1.45-.55L5 16z" />
      <circle className="t ai-tw" style={vi(2)} cx="19.5" cy="5" r=".9" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** העיטור המונפש לפי סוג האירוע. */
export function AnimatedEventOrnament({
  eventType,
  className = "",
  style,
}: IconProps & { eventType?: string }) {
  switch (eventKind(eventType)) {
    case "rings":
      return <AnimatedRings className={className} style={style} />;
    case "star":
      return <AnimatedStarOfDavid className={className} style={style} />;
    case "balloon":
      return <AnimatedBalloon className={className} style={style} />;
    case "bottle":
      return <AnimatedBabyBottle className={className} style={style} />;
    default:
      return <AnimatedSparkles className={className} style={style} />;
  }
}

/* ---------------- מזל טוב ---------------- */

const STAR4 = "M32 20l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z";

/** טבעות עם פרץ קרניים וניצוצות ביום האירוע; אחר כך זוהר, ברק וכוכבים. */
export function AnimatedMazalTov({ className = "", style }: IconProps) {
  const rays = [
    "M32 -4 L32 -18", "M50 3 L60 -7", "M58 22 L74 22", "M50 41 L60 51",
    "M14 3 L4 -7", "M6 22 L-10 22", "M14 41 L4 51", "M32 48 L32 60",
  ];
  const confetti: { x: number; y: number; c: number; shape: "star" | "dot" | "sq" }[] = [
    { x: -40, y: -26, c: 0, shape: "star" }, { x: 42, y: -22, c: 0.05, shape: "star" },
    { x: -30, y: 24, c: 0.1, shape: "dot" }, { x: 34, y: 20, c: 0.12, shape: "dot" },
    { x: -18, y: -34, c: 0.08, shape: "sq" }, { x: 20, y: -36, c: 0.15, shape: "sq" },
    { x: -52, y: 4, c: 0.18, shape: "star" }, { x: 54, y: 6, c: 0.2, shape: "star" },
  ];
  return (
    <svg viewBox="-36 -30 136 100" className={`ai ai-orn ${className}`} style={style} fill="none" aria-hidden>
      <circle className="t ai-halo" cx="32" cy="22" r="26" fill="currentColor" opacity=".25" />
      <circle className="t ai-halo-loop" cx="32" cy="22" r="24" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        {rays.map((d) => <path key={d} className="ai-ray" pathLength={1} d={d} />)}
      </g>
      <g className="t ai-ringL">
        <circle className="ai-draw" pathLength={1} cx="24" cy="22" r="13" stroke="currentColor" strokeWidth="2" opacity=".95" transform="rotate(-90 24 22)" />
        <circle className="ai-glint" pathLength={1} cx="24" cy="22" r="13" strokeWidth="2.2" strokeLinecap="round" transform="rotate(-90 24 22)" />
      </g>
      <g className="t ai-ringR">
        <circle className="ai-draw" style={k(0.35)} pathLength={1} cx="40" cy="22" r="13" stroke="currentColor" strokeWidth="2" opacity=".75" transform="rotate(90 40 22)" />
        <circle className="ai-glint rev" pathLength={1} cx="40" cy="22" r="13" strokeWidth="2.2" strokeLinecap="round" transform="rotate(90 40 22)" />
      </g>
      <g fill="currentColor">
        <path className="t ai-twinkle2" style={vi(0)} d="M-8 0l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" />
        <path className="t ai-tw" style={vi(1)} d="M74 4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
        <path className="t ai-tw" style={vi(3)} d="M-4 44l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
        <path className="t ai-twinkle2" style={vi(2)} d="M70 40l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" />
      </g>
      <path className="t ai-gem" d="M20 3h8l-4 6z" fill="currentColor" opacity=".95" />
      <path className="t ai-spark" d="M32 7.5l1.1 3.1 3.1 1.1-3.1 1.1-1.1 3.1-1.1-3.1-3.1-1.1 3.1-1.1z" fill="currentColor" />
      <path className="t ai-spark-loop" d="M27.5 1l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor" />
      <g fill="currentColor">
        {confetti.map((p, i) => {
          const st = { "--x": `${p.x}px`, "--y": `${p.y}px`, "--c": `${p.c}s` } as React.CSSProperties;
          if (p.shape === "dot") return <circle key={i} className="t ai-confetti" style={st} cx="32" cy="22" r="1.4" />;
          if (p.shape === "sq") return <rect key={i} className="t ai-confetti" style={st} x="31" y="21" width="2.4" height="2.4" rx=".4" />;
          return <path key={i} className="t ai-confetti" style={st} d={STAR4} />;
        })}
      </g>
    </svg>
  );
}

/* ---------------- אייקוני פעולה ---------------- */

const ACTION = { ...LINE, strokeWidth: 1.05 };

/** קישור שהופך לוי כשהועתק. */
export function AnimatedCopyIcon({ copied, className = "" }: { copied: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`ai ai-copy ${className}`} data-copied={copied ? "true" : "false"} {...ACTION} aria-hidden>
      <path className="ai-link-part" pathLength={1} d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.5 1.5" />
      <path className="ai-link-part" pathLength={1} d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.5-1.5" />
      <g className="t ai-chk-g"><path className="ai-chk" pathLength={1} d="M20 6 9 17l-5-5" /></g>
    </svg>
  );
}

/** יומן: הדף מתהפך ותאריך מסומן כשהתפריט נפתח או במעבר עכבר. */
export function AnimatedCalendarIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`ai ${className}`} {...ACTION} aria-hidden>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <g className="t ai-flip"><path d="M3 10h18" /></g>
      <g className="t ai-pins"><path d="M16 2v4M8 2v4" /></g>
      <circle className="t ai-date-dot" cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** בועת ברכה עם לב פועם. להפעלה מחדש — לשנות את ה-key של הרכיב. */
export function AnimatedBlessingIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`ai ${className}`} {...ACTION} aria-hidden>
      <g className="t ai-bubble-g">
        <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z" />
        <g className="t ai-heart-in">
          <path stroke="none" fill="currentColor" transform="translate(7.7 6.5) scale(.4)" d="M12 20.5s-7.5-4.6-9.3-9.1C1.4 8.1 3.3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3.1 1.6-1.9 3.1-3.1 5.2-3.1 3.5 0 5.4 3.6 4.1 6.9-1.8 4.5-9.3 9.1-9.3 9.1z" />
        </g>
      </g>
    </svg>
  );
}

/** פלוס שמסתובב ומתפזר — ההורה צריך את המחלקה ai-hover-host. */
export function AnimatedPlus({ className = "" }: { className?: string }) {
  const dots: [number, number][] = [[-8, -8], [8, -8], [-8, 8], [8, 8]];
  return (
    <svg viewBox="0 0 24 24" className={`ai ${className}`} {...ACTION} strokeWidth={1.6} aria-hidden>
      <g className="t ai-plus-g"><path d="M12 5v14M5 12h14" /></g>
      <g fill="currentColor" stroke="none">
        {dots.map(([x, y], i) => (
          <circle key={i} className="t ai-bdot" style={{ "--x": `${x}px`, "--y": `${y}px` } as React.CSSProperties} cx="12" cy="12" r="1" />
        ))}
      </g>
    </svg>
  );
}

/* ---------------- חותם הטבעות בכרטיס ההזמנה בדף הבית ---------------- */

export function AnimatedRingsSeal({ className = "", style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={`ai ${className}`} style={style} fill="none" stroke="currentColor" strokeWidth=".95" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle className="ai-draw" style={k(0.3)} pathLength={1} cx="8" cy="16" r="5" transform="rotate(-90 8 16)" />
      <circle className="ai-draw" style={k(0.5)} pathLength={1} cx="16" cy="16" r="5" transform="rotate(90 16 16)" />
      <path className="ai-draw" style={k(0.9)} pathLength={1} d="M11 6l2-3h6l2 3-5 5.5z" />
      <path className="ai-draw" style={k(1.2)} pathLength={1} d="M11 6h10" />
      <path className="ai-draw" style={k(1.3)} pathLength={1} d="M13 3l1.5 3L16 3l1.5 3L19 3" />
      <path className="ai-draw" style={k(1.4)} pathLength={1} d="M14.5 6L16 11.5 17.5 6" />
      <path className="t ai-spark-loop" fill="currentColor" stroke="none" d="M20.5 1.2l.45 1.2 1.2.45-1.2.45-.45 1.2-.45-1.2-1.2-.45 1.2-.45z" />
    </svg>
  );
}
