"use client";
// מריץ שוב את התאמת הכרטיס למסך (ראו card-fit.ts): אחרי טעינת הגופנים,
// בשינוי גודל החלון, ובניווט בתוך האתר (שם הסקריפט שבתוך ה-HTML לא רץ).
import { useEffect } from "react";
import { CARD_FIT_FN } from "./card-fit";

// eslint-disable-next-line @typescript-eslint/no-implied-eval -- אותו קוד בדיוק כמו הסקריפט שבתוך ה-HTML
const fit = new Function(`return (${CARD_FIT_FN})`)() as () => void;

export function CardFit() {
  useEffect(() => {
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        try {
          fit();
        } catch {
          /* לא נורא — הכרטיס פשוט נשאר בגודל המלא */
        }
      });
    };
    run();
    document.fonts?.ready.then(run);
    window.addEventListener("resize", run);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", run);
    };
  }, []);
  return null;
}
