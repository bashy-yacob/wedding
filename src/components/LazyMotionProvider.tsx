"use client";

import { LazyMotion } from "framer-motion";

// ============================================================================
// framer-motion בטעינה עצלה: הרכיבים משתמשים ב-<m.*> הקל, ומנוע ההנפשה
// (domAnimation) נטען בקובץ נפרד אחרי שהעמוד מוצג. ההנפשות עצמן זהות.
// ============================================================================

const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

export function LazyMotionProvider({ children }: { children: React.ReactNode }) {
  return <LazyMotion features={loadFeatures}>{children}</LazyMotion>;
}
