"use client";

import { useEffect } from "react";

/**
 * אחרי יצירה או עדכון, המעבר לדף הספירה נשאר לפעמים במיקום הגלילה של הטופס.
 * הרכיב הזה מחזיר את הדף לראשו ברגע שהוא נטען.
 */
export default function ScrollToTop() {
  useEffect(() => {
    if (location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    // פעם נוספת אחרי הציור הראשון, למקרה שהדפדפן שחזר גלילה מאוחר
    const id = requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior }));
    return () => cancelAnimationFrame(id);
  }, []);
  return null;
}
