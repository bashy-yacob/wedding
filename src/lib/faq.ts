// ============================================================================
// נתונים מובנים (JSON-LD) מסוג FAQPage — מאותן שאלות שמוצגות בעמוד.
// בשימוש בדף הבית ובדפי הנחיתה לפי אירוע.
// ============================================================================

export interface FaqItem {
  q: string;
  a: string;
}

export function faqJsonLd(items: FaqItem[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
