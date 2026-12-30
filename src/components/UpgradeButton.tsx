"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { logUpgradeInterest, startUpgradePayment } from "@/app/c/[slug]/upgrade-actions";
import { readToken } from "@/components/DesignNotice";
import { Check, Close, Sparkles } from "@/components/Ornaments";
import {
  UPGRADE_FEATURES,
  UPGRADE_PRICE,
  isValidPayerName,
  isValidUpgradeEmail,
  type UpgradePlacement,
} from "@/lib/upgrade";
import { submitUpayForm } from "@/lib/upay-submit";

// ============================================================================
// כפתור "שדרוג". מוצג רק ליוצר הספירה (מי שמחזיק את מפתח
// העריכה). לחיצה פותחת חלון עם מה שכלול ומחיר.
// כשהתשלום פתוח (payments) החלון עובר לתשלום ב-Upay; אחרת הוא רק מציע להשאיר
// מייל לעדכון, ונרשמות רק הלחיצה והמייל.
// ============================================================================

interface Props {
  slug: string;
  /** איפה הכפתור מוצג: עמוד העריכה או העמוד הציבורי (ליוצר בלבד) */
  placement: UpgradePlacement;
  /** כשידוע (עמוד העריכה) — אחרת נקרא מהדפדפן */
  token?: string;
  /** האם התשלום פתוח לקהל (paymentsOpen בשרת) */
  payments?: boolean;
}

export function UpgradeButton({ slug, placement, token: tokenProp, payments = false }: Props) {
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
            {payments ? "אפשר לשדרג את הספירה:" : "בקרוב: שדרוג לספירה"} בלי פרסומות, עם עיצובים מיוחדים ושמירה למזכרת.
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
          pay={payments ? (name, email) => startUpgradePayment(token, name, email) : undefined}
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
  pay,
  onClose,
}: {
  title: string;
  features: readonly { title: string; text: string }[];
  note: string;
  send: (email: string) => Promise<{ ok: boolean }>;
  /** כשקיים, החלון מציג תשלום במקום השארת מייל */
  pay?: (name: string, email: string) => ReturnType<typeof startUpgradePayment>;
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
          {pay ? "שדרוג" : "בקרוב"}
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

        {pay ? (
          <PayForm pay={pay} />
        ) : state === "done" ? (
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

const PAY_ERRORS = {
  already: "כבר קיבלנו תשלום על הספירה הזו, ואין צורך לשלם שוב.",
  too_many: "היו יותר מדי ניסיונות היום. נסו שוב מחר או כתבו לנו.",
  not_found: "קישור העריכה לא זוהה. פתחו את הספירה מקישור העריכה ונסו שוב.",
  closed: "התשלום סגור כרגע. נסו שוב מאוחר יותר.",
  error: "לא הצלחנו לעבור לתשלום. נסו שוב.",
} as const;

/** שם ומייל לקבלה, ומעבר לעמוד התשלום המאובטח של Upay */
function PayForm({ pay }: { pay: NonNullable<Parameters<typeof UpgradeDialog>[0]["pay"]> }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [pending, start] = useTransition();

  // חזרה אחורה מ-Upay מחזירה את הדף מהזיכרון: מאפשרים ללחוץ שוב
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setLeaving(false);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPayerName(name)) return setError("כתבו את השם שיופיע בקבלה.");
    if (!isValidUpgradeEmail(email)) return setError("בדקו שכתובת המייל נכונה.");
    setError(null);
    start(async () => {
      const r = await pay(name, email).catch(() => ({ ok: false as const, reason: "error" as const }));
      if (!r.ok) return setError(PAY_ERRORS[r.reason]);
      setLeaving(true);
      submitUpayForm(r.form);
    });
  };

  const field =
    "mt-1.5 w-full rounded-full border border-[var(--accent)]/40 bg-[var(--surface)] px-4 py-2 text-[var(--text)]";
  const busy = pending || leaving;

  return (
    <form onSubmit={submit} className="mt-5 flex flex-col gap-3" noValidate>
      <label className="block font-semibold">
        שם לקבלה
        <input
          type="text"
          autoComplete="name"
          maxLength={80}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          className={field}
        />
      </label>
      <label className="block font-semibold">
        מייל לשליחת הקבלה
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          dir="ltr"
          maxLength={254}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          placeholder="name@example.com"
          className={`${field} text-left`}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)] transition hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "עוברים לתשלום..." : `לתשלום מאובטח, ${UPGRADE_PRICE} ש״ח`}
      </button>
      <p className="text-center text-sm text-[var(--muted)]">
        התשלום נעשה בעמוד המאובטח של Upay. פרטי האשראי לא עוברים דרך האתר שלנו.
      </p>
    </form>
  );
}
