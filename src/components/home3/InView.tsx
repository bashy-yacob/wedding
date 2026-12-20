"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** סקשן שמקבל את המחלקה "in" בפעם הראשונה שהוא נכנס למסך (לאנימציות כניסה). */
export function InView({ as: Tag = "section", className, id, threshold = 0.4, children }: {
  as?: "section" | "div"; className?: string; id?: string; threshold?: number; children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return <Tag ref={ref as never} className={className} id={id}>{children}</Tag>;
}
