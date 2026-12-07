"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setDesignVersion } from "@/app/c/[slug]/design-actions";
import { Sparkles, Check } from "@/components/Ornaments";

// ============================================================================
// הודעות גרסת העיצוב — מוצגות ליוצר הספירה בלבד (מי ששמר את מפתח העריכה).
// מוזמנים רגילים לא רואים כלום, והספירה שלהם לא משתנה עד שהיוצר מאשר.
// ============================================================================

const keyFor = (slug: string) => `ad-edit-token:${slug}`;

function readToken(slug: string): string | null {
  try {
    return window.localStorage.getItem(keyFor(slug));
  } catch {
    return null;
  }
}

// שומר את מפתח העריכה בדפדפן היוצר (נקרא מעמוד העריכה ומבנר ההצלחה), כדי
// שהודעת העיצוב תופיע גם בעמוד הציבורי כשהוא פותח אותו מאותו דפדפן.
export function saveEditToken(slug: string, token: string) {
  try {
    window.localStorage.setItem(keyFor(slug), token);
  } catch {
    /* אחסון חסום — ההודעה תופיע בעמוד העריכה בלבד */
  }
}

export function EditTokenKeeper({ slug, token }: { slug: string; token: string }) {
  useEffect(() => saveEditToken(slug, token), [slug, token]);
  return null;
}

interface Props {
  slug: string;
  /** הגרסה השמורה בפועל ב-DB */
  version: 1 | 2;
  /** האם מוצגת כעת תצוגה מקדימה של גרסה 2 על ספירה שעדיין בגרסה 1 */
  previewing?: boolean;
  /** כשידוע (עמוד העריכה) — אחרת נקרא מהדפדפן */
  token?: string;
}

export function DesignNotice({ slug, version, previewing, token: tokenProp }: Props) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(tokenProp ?? null);
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!tokenProp) setToken(readToken(slug));
  }, [slug, tokenProp]);

  if (!token) return null;

  const switchTo = (v: 1 | 2) =>
    start(async () => {
      setError(false);
      const res = await setDesignVersion(token, v);
      if (!res.ok) {
        setError(true);
        return;
      }
      router.push(`/c/${slug}`);
      router.refresh();
    });

  const bar =
    "design-notice mx-auto mb-6 flex max-w-2xl flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] px-5 py-3 text-sm text-[var(--text)]";
  const primary =
    "rounded-full bg-[var(--accent)] px-5 py-1.5 font-semibold text-[var(--on-accent)] transition hover:opacity-90 disabled:opacity-50";
  const ghost =
    "rounded-full border border-[var(--accent)] px-5 py-1.5 font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]";

  // תצוגה מקדימה של העיצוב החדש (הספירה עצמה עדיין בעיצוב המקורי)
  if (previewing && version === 1) {
    return (
      <div className={bar} role="status">
        <span className="flex items-center gap-1.5 font-semibold">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          זו תצוגה מקדימה של העיצוב החדש. האורחים עדיין רואים את העיצוב הקודם.
        </span>
        <span className="flex gap-2">
          <button type="button" disabled={pending} onClick={() => switchTo(2)} className={primary}>
            {pending ? "מעבירים..." : "עוברים לעיצוב החדש"}
          </button>
          <Link href={`/c/${slug}`} className={ghost}>
            להישאר בעיצוב הקודם
          </Link>
        </span>
        {error && <span className="w-full text-center text-red-600">לא הצלחנו לעדכן. נסו שוב.</span>}
      </div>
    );
  }

  if (version === 1) {
    return (
      <div className={bar} role="status">
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          יש עיצוב חדש לספירה שלכם. אפשר להציץ לפני שמחליטים.
        </span>
        <span className="flex gap-2">
          <Link href={`/c/${slug}?preview=2`} className={ghost}>
            לראות איך זה ייראה
          </Link>
          <button type="button" disabled={pending} onClick={() => switchTo(2)} className={primary}>
            {pending ? "מעבירים..." : "עוברים לעיצוב החדש"}
          </button>
        </span>
        {error && <span className="w-full text-center text-red-600">לא הצלחנו לעדכן. נסו שוב.</span>}
      </div>
    );
  }

  // גרסה 2 — קישור קטן וצנוע לחזרה אחורה, רק ליוצר
  return (
    <div className="mx-auto mb-4 flex max-w-2xl items-center justify-center gap-2 text-xs text-[var(--muted)]">
      <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
      <span>הספירה מוצגת בעיצוב החדש.</span>
      <button
        type="button"
        disabled={pending}
        onClick={() => switchTo(1)}
        className="underline underline-offset-4 hover:text-[var(--accent)] disabled:opacity-50"
      >
        {pending ? "מחזירים..." : "חזרה לעיצוב הקודם"}
      </button>
      {error && <span className="text-red-600">נכשל, נסו שוב.</span>}
    </div>
  );
}
