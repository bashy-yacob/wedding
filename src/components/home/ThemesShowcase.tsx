"use client";

import { useState } from "react";
import { Chat } from "@/components/Ornaments";
import { useDemoUnits } from "./useTick";

const F = {
  frank: "var(--font-frank), serif",
  suez: "var(--font-suez), serif",
  rubik: "var(--font-rubik), sans-serif",
  amatic: "var(--font-amatic), cursive",
  secular: "var(--font-secular), sans-serif",
  bellefair: "var(--font-bellefair), serif",
};

interface T {
  name: string; desc: string; font: string; weight: number; nameSize: string; dateSize: string;
  stageRadius: string; stageBorder: string; bgImage: string;
  surface: string; cardBorder: string; cardRadius: string; cardShadow: string;
  text: string; accentText: string; label: string; badge: string;
  gap: string; minW: string; pad: string; unitBg: string; unitBd: string; unitRad: string; unitSh: string;
  digit: string; digitW: number; glow: string; ulH: string; ulBg: string;
  btnBg: string; btnColor: string; btnRadius: string; btnShadow: string;
}

const THEMES: Record<string, T> = {
  classic: { name: "קלאסי", desc: "הזמנה מודפסת על נייר קרם", font: F.frank, weight: 500, nameSize: "42px", dateSize: "24px",
    stageRadius: "20px", stageBorder: "#e2d6c1", bgImage: "linear-gradient(180deg,#faf8f3,#efe7d6)",
    surface: "#ffffff", cardBorder: "1px solid #e2d6c1", cardRadius: "16px", cardShadow: "0 18px 40px -26px #79603855",
    text: "#26303f", accentText: "#86663a", label: "#625e57", badge: "תצוגה חיה, קלאסי",
    gap: "8px", minW: "84px", pad: "8px 0 4px", unitBg: "transparent", unitBd: "0", unitRad: "0", unitSh: "none",
    digit: "#26303f", digitW: 700, glow: "none", ulH: "1px", ulBg: "#b08d57",
    btnBg: "#86663a", btnColor: "#ffffff", btnRadius: "50px", btnShadow: "0 10px 22px #7960382a" },
  gold: { name: "ארט דקו", desc: "מסגרות זהב על חום כהה", font: F.suez, weight: 400, nameSize: "40px", dateSize: "24px",
    stageRadius: "6px", stageBorder: "#d4af3766", bgImage: "radial-gradient(circle at 50% 0%,#2a2114,#14110b 70%)",
    surface: "#1d1810", cardBorder: "1px solid #d4af37", cardRadius: "4px", cardShadow: "0 0 0 5px #1d1810, 0 0 0 6px #d4af3777, 0 26px 60px -30px #000",
    text: "#f3e7c6", accentText: "#d4af37", label: "#b7a079", badge: "תצוגה חיה, ארט דקו",
    gap: "14px", minW: "84px", pad: "14px 8px 10px", unitBg: "#14110b", unitBd: "1px solid #d4af37", unitRad: "2px", unitSh: "0 0 0 4px #14110b, 0 0 0 5px #d4af3788",
    digit: "#f0d57e", digitW: 400, glow: "none", ulH: "1px", ulBg: "#d4af3799",
    btnBg: "#d4af37", btnColor: "#2a2114", btnRadius: "2px", btnShadow: "none" },
  olive: { name: "בוטני", desc: "ירוקי מרווה וצורות אורגניות", font: F.rubik, weight: 500, nameSize: "40px", dateSize: "24px",
    stageRadius: "28px", stageBorder: "#cfdcbb", bgImage: "linear-gradient(160deg,#eef2e6,#d7e2c4)",
    surface: "#fbfdf6", cardBorder: "1px solid #cfdcbb", cardRadius: "32px 42px 32px 42px", cardShadow: "0 18px 40px -26px #4f6e3666",
    text: "#2f3d27", accentText: "#4f6e36", label: "#55644a", badge: "תצוגה חיה, בוטני",
    gap: "12px", minW: "76px", pad: "14px 10px 10px", unitBg: "#e6eed9", unitBd: "0", unitRad: "46% 54% 48% 52% / 56% 44% 56% 44%", unitSh: "none",
    digit: "#2f3d27", digitW: 500, glow: "none", ulH: "0px", ulBg: "transparent",
    btnBg: "#4f6e36", btnColor: "#ffffff", btnRadius: "28px 36px 28px 36px", btnShadow: "0 10px 22px #4f6e3640" },
  blush: { name: "רומנטי", desc: "ענני ורוד וקפסולות רכות", font: F.amatic, weight: 700, nameSize: "60px", dateSize: "34px",
    stageRadius: "36px", stageBorder: "#f7d6de", bgImage: "linear-gradient(160deg,#fdf3f4,#f7d6de)",
    surface: "#fffafb", cardBorder: "1px solid #f7d6de", cardRadius: "36px", cardShadow: "0 20px 44px -28px #d98ba099",
    text: "#5b3a44", accentText: "#b0566f", label: "#8a5f69", badge: "תצוגה חיה, רומנטי",
    gap: "10px", minW: "78px", pad: "16px 10px 10px", unitBg: "#c9637f", unitBd: "0", unitRad: "999px", unitSh: "none",
    digit: "#ffffff", digitW: 700, glow: "none", ulH: "0px", ulBg: "transparent",
    btnBg: "#b0566f", btnColor: "#ffffff", btnRadius: "999px", btnShadow: "0 10px 22px #d98ba066" },
  royal: { name: "נועז", desc: "בלוקים בורדו וצל קשיח", font: F.secular, weight: 400, nameSize: "40px", dateSize: "24px",
    stageRadius: "0", stageBorder: "#3a0d16", bgImage: "#f4ede4",
    surface: "#fffaf5", cardBorder: "2px solid #3a0d16", cardRadius: "0", cardShadow: "8px 8px 0 0 #9b1b30",
    text: "#3a0d16", accentText: "#9b1b30", label: "#7a4a52", badge: "תצוגה חיה, נועז",
    gap: "14px", minW: "84px", pad: "14px 8px 10px", unitBg: "#9b1b30", unitBd: "0", unitRad: "0", unitSh: "6px 6px 0 0 #3a0d16",
    digit: "#ffffff", digitW: 400, glow: "none", ulH: "0px", ulBg: "transparent",
    btnBg: "#9b1b30", btnColor: "#ffffff", btnRadius: "0", btnShadow: "5px 5px 0 0 #3a0d16" },
  midnight: { name: "שמי לילה", desc: "כוכבים וספרות זוהרות", font: F.bellefair, weight: 400, nameSize: "44px", dateSize: "26px",
    stageRadius: "24px", stageBorder: "#e8c87844", bgImage: "radial-gradient(circle at 50% 0%,#1a1f44,#0d1024 70%)",
    surface: "rgba(26,31,64,0.72)", cardBorder: "1px solid #e8c87855", cardRadius: "20px", cardShadow: "0 24px 60px -30px #000",
    text: "#f4f1e8", accentText: "#e8c878", label: "#9aa3c8", badge: "תצוגה חיה, שמי לילה",
    gap: "12px", minW: "80px", pad: "14px 8px 10px", unitBg: "rgba(13,16,36,0.6)", unitBd: "1px solid #e8c87855", unitRad: "16px", unitSh: "none",
    digit: "#fbe6b0", digitW: 400, glow: "0 0 18px rgba(232,200,120,0.55)", ulH: "0px", ulBg: "transparent",
    btnBg: "#e8c878", btnColor: "#16182b", btnRadius: "999px", btnShadow: "0 0 24px rgba(232,200,120,0.35)" },
};
const ORDER = ["classic", "gold", "olive", "blush", "royal", "midnight"] as const;

const Star = ({ s, style }: { s: number; style: React.CSSProperties }) => (
  <svg style={{ position: "absolute", ...style }} width={s} height={s} viewBox="0 0 24 24" fill="#e8c878" aria-hidden>
    <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
  </svg>
);
const HeartI = ({ s, fill, style }: { s: number; fill: string; style: React.CSSProperties }) => (
  <svg style={{ position: "absolute", ...style }} width={s} height={s} viewBox="0 0 24 24" fill={fill} aria-hidden>
    <path d="M12 20.5s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10.5c0 5.5-7 10-7 10z" />
  </svg>
);

/** בחירת ערכת עיצוב ותצוגה חיה — לפי לוח הבית. */
export function ThemesShowcase() {
  const [key, setKey] = useState<string>("classic");
  const units = useDemoUnits();
  const cur = THEMES[key];

  return (
    <div className="hm-themes-grid">
      <div className="hm-theme-list" role="group" aria-label="בחירת ערכת עיצוב">
        {ORDER.map((id) => {
          const t = THEMES[id];
          const on = id === key;
          return (
            <button
              key={id}
              type="button"
              className="hm-theme-row"
              aria-pressed={on}
              onClick={() => setKey(id)}
            >
              <span className="hm-theme-row-main">
                <span className="hm-dot" style={{ background: on ? "#86663a" : "#cbbb9e" }} />
                <span
                  className="hm-tname"
                  style={{ fontFamily: t.font, fontSize: id === "blush" ? "60px" : "42px", color: on ? "#26303f" : "#8c8576" }}
                >
                  {t.name}
                </span>
              </span>
              <span className="hm-theme-desc">{t.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="hm-stage-col">
        <div
          className="hm-stage hm-morph"
          style={{ borderRadius: cur.stageRadius, background: cur.bgImage, border: `1px solid ${cur.stageBorder}` }}
        >
          {key === "midnight" && (
            <div aria-hidden className="hm-orn">
              <Star s={12} style={{ top: 18, right: 30 }} />
              <Star s={10} style={{ top: 44, left: 40, opacity: 0.8 }} />
              <Star s={10} style={{ bottom: 30, right: 56, opacity: 0.7 }} />
              <Star s={12} style={{ bottom: 52, left: 26, opacity: 0.9 }} />
            </div>
          )}
          {key === "olive" && (
            <div aria-hidden className="hm-orn">
              <div style={{ position: "absolute", top: -40, left: -30, width: 150, height: 130, background: "#9cb67355", borderRadius: "58% 42% 55% 45% / 50% 60% 40% 50%" }} />
              <div style={{ position: "absolute", bottom: -50, right: -30, width: 170, height: 140, background: "#6b8e4e33", borderRadius: "45% 55% 40% 60% / 55% 45% 60% 40%" }} />
            </div>
          )}
          {key === "blush" && (
            <div aria-hidden className="hm-orn">
              <HeartI s={28} fill="#f0bccb" style={{ top: 22, left: 30, opacity: 0.55 }} />
              <HeartI s={22} fill="#d98ba0" style={{ bottom: 26, right: 34, opacity: 0.5 }} />
            </div>
          )}
          <div
            className="hm-stage-card hm-morph"
            style={{ background: cur.surface, border: cur.cardBorder, borderRadius: cur.cardRadius, boxShadow: cur.cardShadow }}
          >
            <span className="hm-stage-badge" style={{ color: cur.accentText }}>{cur.badge}</span>
            <h3 style={{ margin: "8px 0 0", fontFamily: cur.font, fontSize: cur.nameSize, fontWeight: cur.weight, lineHeight: 1.1, color: cur.text }}>משה ושרה</h3>
            <p style={{ margin: 0, fontFamily: cur.font, fontSize: cur.dateSize, fontWeight: cur.weight, color: cur.accentText }}>ל׳ אדר א׳ תשפ״ז</p>
            <p style={{ margin: 0, fontSize: 15, color: cur.label }}>9 במרץ 2027</p>
            <div dir="ltr" className="hm-stage-units" style={{ gap: cur.gap }}>
              {units.map((u) => (
                <div
                  key={u.l}
                  className="hm-morph hm-stage-unit"
                  style={{ minWidth: cur.minW, padding: cur.pad, background: cur.unitBg, border: cur.unitBd, borderRadius: cur.unitRad, boxShadow: cur.unitSh }}
                >
                  <span className="hm-digit" style={{ fontFamily: cur.font, fontWeight: cur.digitW, color: cur.digit, textShadow: cur.glow }}>{u.v}</span>
                  <span style={{ display: "block", width: 40, height: cur.ulH, background: cur.ulBg }} />
                  <span style={{ fontSize: 16, color: cur.label }}>{u.l}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              tabIndex={-1}
              className="hm-morph hm-stage-btn"
              style={{ borderRadius: cur.btnRadius, background: cur.btnBg, color: cur.btnColor, boxShadow: cur.btnShadow }}
            >
              <Chat className="h-5 w-5" />
              <span>שיתוף בוואטסאפ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
