"use client";

import { useEffect, useRef, useState } from "react";
import { logGiftInterest } from "@/app/c/[slug]/gift-actions";
import { readToken } from "@/components/DesignNotice";
import { Gift } from "@/components/Ornaments";
import { UpgradeDialog } from "@/components/UpgradeButton";
import { GIFT_FEATURES, giftRecipients } from "@/lib/upgrade";

// ============================================================================
// "מתנה לחתן ולכלה: שדרוג הספירה" — בדיקת ביקוש בלבד, לאורחים.
// מי שיצר את הספירה (מחזיק מפתח עריכה) לא רואה את הכפתור: יש לו את כפתור
// השדרוג שלו. לחיצה פותחת חלון עם מה שבני הזוג מקבלים והמחיר, ומציעה להשאיר
// מייל. אין תשלום: נרשמות רק הלחיצה (פעם אחת לביקור) והמייל.
// ============================================================================

export function GiftUpgradeButton({ slug, eventType }: { slug: string; eventType?: string }) {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const to = giftRecipients(eventType);

  useEffect(() => {
    setShow(!readToken(slug));
  }, [slug]);

  if (!show) return null;

  const openDialog = () => {
    setOpen(true);
    // לחיצה נספרת פעם אחת לביקור, כדי שפתיחה חוזרת של החלון לא תנפח את המספרים
    const key = `gift-click-${slug}`;
    let counted = false;
    try {
      counted = sessionStorage.getItem(key) === "1";
      sessionStorage.setItem(key, "1");
    } catch {}
    if (!counted) void logGiftInterest(slug, "click").catch(() => undefined);
  };

  const closeDialog = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <div className="my-6 flex justify-center px-4">
        <button
          ref={triggerRef}
          type="button"
          onClick={openDialog}
          aria-haspopup="dialog"
          className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--accent)] bg-[var(--surface)] px-4 py-2 text-center text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
        >
          <Gift className="h-4 w-4 shrink-0" />
          <span>מתנה {to}: שדרוג הספירה</span>
        </button>
      </div>

      {open && (
        <UpgradeDialog
          title={`מתנה ${to}: שדרוג הספירה`}
          features={GIFT_FEATURES}
          note="המתנה היא לספירה הזו. אחרי שמישהו נותן אותה, הכפתור נעלם ולא קונים פעמיים."
          send={(email) => logGiftInterest(slug, "email", email)}
          onClose={closeDialog}
        />
      )}
    </>
  );
}
