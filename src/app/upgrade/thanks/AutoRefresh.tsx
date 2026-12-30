"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** ההודעה מ-Upay יכולה להגיע רגע אחרי הלקוח: בודקים שוב כל 4 שניות, עד דקה. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let left = 15;
    const t = setInterval(() => {
      if (left-- <= 0) clearInterval(t);
      else router.refresh();
    }, 4000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
