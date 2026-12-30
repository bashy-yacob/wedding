"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setDesignVersion } from "@/app/c/[slug]/design-actions";
import { Sparkles } from "@/components/Ornaments";
import { rememberCountdown } from "@/lib/my-countdowns";

// ============================================================================
// הודעות גרסת העיצוב — מוצגות ליוצר הספירה בלבד (מי ששמר את מפתח העריכה).
// מוזמנים רגילים לא רואים כלום, והספירה שלהם לא משתנה עד שהיוצר מאשר.
// ============================================================================

const keyFor = (slug: string) => `ad-edit-token:${slug}`;

export function readToken(slug: string): string | null {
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

export function EditTokenKeeper({
  slug,
  token,
  remember,
}: {
  slug: string;
  token: string;
  /** פרטי הספירה — כדי שדף היצירה במכשיר הזה יציע לחזור אליה */
  remember?: { names: string; eventType: string; date: string; keep?: boolean };
}) {
  useEffect(() => {
    saveEditToken(slug, token);
    if (remember) rememberCountdown({ slug, token, ...remember });
  }, [slug, token, remember?.names, remember?.eventType, remember?.date, remember?.keep]); // eslint-disable-line react-hooks/exhaustive-deps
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

  // גרסה 2 (ספירות חדשות) — אין הודעה
  return null;
}
