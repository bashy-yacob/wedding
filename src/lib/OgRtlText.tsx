import type { CSSProperties } from "react";
import { rtlTokens } from "@/lib/og-text";

// ============================================================================
// OgRtlText — שורת טקסט עברית לתמונות שיתוף (ImageResponse).
// היחידות מ-rtlTokens מסודרות מימין לשמאל בעזרת flex row-reverse, כך
// שגם כשהשורה נשברת לשתיים, השורה הראשונה היא העליונה והקריאה נכונה.
// ============================================================================

export function OgRtlText({
  text,
  fontSize,
  style,
}: {
  text: string;
  fontSize: number;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row-reverse",
        flexWrap: "wrap",
        justifyContent: "center",
        textAlign: "center",
        columnGap: Math.round(fontSize * 0.28),
        fontSize,
        ...style,
      }}
    >
      {rtlTokens(text).map((token, i) => (
        <span key={i}>{token}</span>
      ))}
    </div>
  );
}
