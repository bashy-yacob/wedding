"use client";

import { useEffect, useState } from "react";
import { countPendingBlessings } from "@/app/c/[slug]/approval-actions";
import { readToken } from "@/components/DesignNotice";

/** בעמוד הספירה, רק ליוצר (מי שמפתח העריכה בדפדפן שלו): כמה ברכות מחכות. */
export function PendingBlessingsNotice({ slug }: { slug: string }) {
  const [href, setHref] = useState("");
  const [count, setCount] = useState(0);

  useEffect(() => {
    const token = readToken(slug);
    if (!token) return;
    let live = true;
    countPendingBlessings(token).then(
      (n) => {
        if (!live) return;
        setHref(`/c/${slug}/edit?token=${encodeURIComponent(token)}#approve`);
        setCount(n);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [slug]);

  if (!count) return null;
  return (
    <div className="mb-6 flex justify-center">
      <a
        href={href}
        className="inline-flex rounded-full border border-[var(--accent)] bg-[var(--surface)] px-4 py-1.5 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
      >
        {count === 1 ? "ברכה אחת מחכה לאישור שלכם" : `${count} ברכות מחכות לאישור שלכם`}
      </a>
    </div>
  );
}
