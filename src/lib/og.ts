// ============================================================================
// og.ts — עזר משותף ל-OG images (ImageResponse).
// ImageResponse אינו תומך ב-next/font. הפונט העברי (Frank Ruhl Libre 700)
// שמור בתוך הפרויקט ונטען מקומית, כך שתמונת השיתוף לא תלויה בבקשה חיצונית.
// אם הטעינה המקומית נכשלת, מנסים את Google Fonts; ואם גם זה נכשל, מחזירים
// undefined כדי ש-ImageResponse ישתמש בפונט ברירת המחדל שלו ולא יקרוס.
// ============================================================================

type OgFont = {
  name: string;
  data: ArrayBuffer;
  style: "normal";
  weight: 700;
};

/** שם המשפחה לשימוש ב-fontFamily בתוך התמונה. */
export const OG_FONT_FAMILY = "Frank";

// הקובץ נטען פעם אחת לכל מופע ונשמר בזיכרון.
let localFontPromise: Promise<ArrayBuffer | null> | null = null;

function loadLocalFont(): Promise<ArrayBuffer | null> {
  if (!localFontPromise) {
    localFontPromise = fetch(
      new URL("../assets/fonts/FrankRuhlLibre-Bold.ttf", import.meta.url),
    )
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf && buf.byteLength > 0 ? buf : null))
      .catch(() => null)
      .then((buf) => {
        // כישלון לא נשמר, כדי שהבקשה הבאה תנסה שוב.
        if (!buf) localFontPromise = null;
        return buf;
      });
  }
  return localFontPromise;
}

/** גיבוי: טעינה מ-Google Fonts לפי הטקסט שבתמונה. מקבל TTF/OTF/WOFF. */
async function loadGoogleFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const family = "Frank+Ruhl+Libre:wght@700";
    const url = `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(
      text,
    )}`;
    const css = await (
      await fetch(url, {
        // User-Agent ישן מקבל TTF ולא woff2 (ש-ImageResponse אינו תומך בו).
        headers: { "User-Agent": "Mozilla/4.0" },
      })
    ).text();
    const match = css.match(
      /src: url\((.+?)\) format\('(?:opentype|truetype|woff)'\)/,
    );
    if (!match) return null;
    const res = await fetch(match[1]);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

/** טוען פונט Frank Ruhl Libre (700), או null אם נכשל. */
export async function loadHebrewFont(text: string): Promise<ArrayBuffer | null> {
  return (await loadLocalFont()) ?? (await loadGoogleFont(text));
}

/**
 * מחזיר את הגדרת ה-fonts ל-ImageResponse. אם אין פונט מחזיר undefined
 * (ולא מערך ריק) — מערך ריק מבטל את פונט ברירת המחדל וגורם לשגיאה
 * "No fonts are loaded".
 */
export function ogFonts(font: ArrayBuffer | null): OgFont[] | undefined {
  return font
    ? [{ name: OG_FONT_FAMILY, data: font, style: "normal", weight: 700 }]
    : undefined;
}
