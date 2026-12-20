"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { logUpgradeInterest } from "@/app/c/[slug]/upgrade-actions";
import { readToken } from "@/components/DesignNotice";
import { Check, Close, Sparkles } from "@/components/Ornaments";
import {
  UPGRADE_FEATURES,
  UPGRADE_PRICE,
  isValidUpgradeEmail,
  type UpgradePlacement,
} from "@/lib/upgrade";

// ============================================================================
// כפתור "שדרוג" — בדיקת ביקוש בלבד. מוצג רק ליוצר הספירה (מי שמחזיק את
// מפתח העריכה). לחיצה פותחת חלון עם מה שכלול ומחיר, ומציעה להשאיר מייל
// לעדכון. אין כאן תשלום: נרשמות רק הלחיצה והמייל (אם הושאר).
// ============================================================================

interface Props {
  slug: string;
  /** איפה הכפתור מוצג: עמוד העריכה או העמוד הציבורי (ליוצר בלבד) */
  placement: UpgradePlacement;
  /** כשידוע (עמוד העריכה) — אחרת נקרא מהדפדפן */
  token?: string;
}

export function UpgradeButton({ slug, placement, token: tokenProp }: Props) {
  const [token, setToken] = useState<string | null>(tokenProp ?? null);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!tokenProp) setToken(readToken(slug));
  }, [slug, tokenProp]);

  if (!token) return null;

  const openDialog = () => {
    setOpen(true);
    // הרישום לא חוסם את פתיחת החלון ולא מציג שגיאה למשתמש
    void logUpgradeInterest(token, "click", placement).catch(() => undefined);
  };

  const closeDialog = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      {placement === "edit" ? (
        <div className="mx-auto mb-6 flex max-w-2xl flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] px-5 py-3 text-sm text-[var(--text)]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            בקרוב: שדרוג לספירה בלי פרסומות, עם עיצובים מיוחדים ושמירה למזכרת.
          </span>
          <button
            ref={triggerRef}
            type="button"
            onClick={openDialog}
            aria-haspopup="dialog"
            className="rounded-full bg-[var(--accent)] px-5 py-1.5 font-semibold text-[var(--on-accent)] transition hover:opacity-90"
          >
            לפרטים על השדרוג
          </button>
        </div>
      ) : (
        <div className="mb-6 flex justify-center">
          <button
            ref={triggerRef}
            type="button"
            onClick={openDialog}
            aria-haspopup="dialog"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)] bg-[var(--surface)] px-4 py-1.5 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
          >
            <Sparkles className="h-4 w-4" />
            שדרוג הספירה
          </button>
        </div>
      )}

      {open && (
        <UpgradeDialog
          title="שדרוג לספירה שלכם"
          features={UPGRADE_FEATURES}
          note="השדרוג הוא לספירה הזו בלבד. בלי הרשמה ובלי סיסמה: הכול דרך קישור העריכה שכבר יש לכם."
          send={(email) => logUpgradeInterest(token, "email", placement, email)}
          onClose={closeDialog}
        />
      )}
    </>
  );
}

/** חלון השדרוג — משותף ליוצר הספירה ולאורח שנותן אותו במתנה */
export function UpgradeDialog({
  title,
  features,
  note,
  send,
  onClose,
}: {
  title: string;
  features: readonly { title: string; text: string }[];
  note: string;
  send: (email: string) => Promise<{ ok: boolean }>;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "invalid" | "error" | "done">("idle");
  const [pending, start] = useTransition();

  // נעילת גלילת הרקע, סגירה ב-Escape ומיקוד בכפתור הסגירה
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidUpgradeEmail(email)) {
      setState("invalid");
      return;
    }
    start(async () => {
      const res = await send(email).catch(() => ({ ok: false }));
      setState(res.ok ? "done" : "error");
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-title"
        onClick={(e) => e.stopPropagation()}
        className="surface-card relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl p-6 text-right text-[var(--text)]"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="סגירה"
          className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
        >
          <Close className="h-5 w-5" />
        </button>

        <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)]">
          <Sparkles className="h-4 w-4" />
          בקרוב
        </p>
        <h2 id="upgrade-title" className="font-display mt-1 text-2xl font-bold">
          {title}
        </h2>
        <p className="mt-1 text-[var(--muted)]">מה כלול:</p>

        <ul className="mt-4 flex flex-col gap-2.5">
          {features.map((f) => (
            <li key={f.title} className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <span>
                <b className="font-semibold">{f.title}.</b> {f.text}
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-5 rounded-xl bg-[var(--accent-soft)] px-4 py-3 text-center">
          <span className="font-display text-3xl font-bold">{UPGRADE_PRICE} ש״ח</span>
          <span className="mt-0.5 block text-sm text-[var(--muted)]">תשלום חד פעמי לספירה</span>
        </p>

        <p className="mt-3 text-center text-sm">{note}</p>

        {state === "done" ? (
          <p className="mt-5 flex items-center justify-center gap-1.5 text-center font-semibold" role="status">
            <Check className="h-5 w-5 text-[var(--accent)]" />
            תודה! נעדכן אתכם במייל כשהשדרוג יהיה מוכן.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-5" noValidate>
            <label htmlFor="upgrade-email" className="block font-semibold">
              רוצים שנעדכן אתכם כשזה מוכן?
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="upgrade-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                maxLength={254}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (state !== "idle") setState("idle");
                }}
                placeholder="name@example.com"
                aria-invalid={state === "invalid"}
                className="min-w-0 flex-1 rounded-full border border-[var(--accent)]/40 bg-[var(--surface)] px-4 py-2 text-left text-[var(--text)]"
              />
              <button
                type="submit"
                disabled={pending}
                className="shrink-0 rounded-full bg-[var(--accent)] px-5 py-2 font-semibold text-[var(--on-accent)] transition hover:opacity-90 disabled:opacity-50"
              >
                {pending ? "שולחים..." : "עדכנו אותי"}
              </button>
            </div>
            {state === "invalid" && (
              <p className="mt-1.5 text-sm text-red-600">בדקו שכתובת המייל נכונה.</p>
            )}
            {state === "error" && (
              <p className="mt-1.5 text-sm text-red-600">לא הצלחנו לשמור. נסו שוב.</p>
            )}
            <p className="mt-2 text-sm text-[var(--muted)]">
              עדיין לא גובים כלום. המייל משמש רק לעדכון על השדרוג.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
