"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Close, Rings } from "@/components/Ornaments";
import { BUILD_CONTACT_URL } from "@/lib/contact";

// ============================================================================
// קישור "דברו איתי" על בניית אתר. הרבה מי שלוחצים עליו מחפשים בעצם ספירה
// לאחור לחתונה שלהם, שאפשר ליצור לבד בחינם ב-/create. לכן לפני שנפתח חלון
// המייל מוצג חלון קצר שמפנה קודם ליצירה החינמית, ורק מי שמחפש אתר אחר
// ממשיך לכתוב (אותו נושא ואותו גוף מייל כמו קודם, כדי שהסינון ב-Gmail יישאר).
//
// ה-href נשאר הקישור למייל: בלי JavaScript, או בלחיצה עם Ctrl / גלגלת,
// הקישור עובד כמו קודם.
// ============================================================================

interface Props {
  className?: string;
  children: ReactNode;
}

export function BuildContactLink({ className, children }: Props) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLAnchorElement>(null);

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // פתיחה בטאב חדש במכוון (Ctrl / Cmd / Shift / גלגלת) — לא עוצרים
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <a
        ref={triggerRef}
        href={BUILD_CONTACT_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-haspopup="dialog"
        onClick={onClick}
        className={className}
      >
        {children}
      </a>
      {/* החלון נפתח ב-body, כדי שעיצובי הפוטר ודף הבית (.sf, .hm) לא יחולו עליו */}
      {open && createPortal(<BuildContactDialog onClose={close} />, document.body)}
    </>
  );
}

function BuildContactDialog({ onClose }: { onClose: () => void }) {
  const createRef = useRef<HTMLAnchorElement>(null);

  // נעילת גלילת הרקע, סגירה ב-Escape ומיקוד בפעולה הראשית
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    createRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // החלון מדבר בשם האתר עצמו, לכן תמיד בערכה הקלאסית (ערכת דף הבית),
  // גם כשהקישור נמצא בפוטר שמתחת לספירה בערכה אחרת.
  return (
    <div
      data-theme="classic"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="build-contact-title"
        aria-describedby="build-contact-desc"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="surface-card relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl p-6 text-right text-[var(--text)]"
        style={{ fontFamily: "var(--font-ui)" }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="סגירה"
          className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
        >
          <Close className="h-5 w-5" />
        </button>

        <Rings className="mb-3 h-8 w-12" />

        <h2
          id="build-contact-title"
          className="mb-2 text-2xl font-semibold leading-snug"
          style={{ fontFamily: "var(--font-display)" }}
        >
          מחפשים ספירה לאחור לחתונה שלכם?
        </h2>
        <p id="build-contact-desc" className="mb-5 text-base leading-relaxed">
          אין צורך לפנות אליי. אפשר ליצור אותה לבד, עכשיו: תאריך עברי, קישור
          לשיתוף בוואטסאפ וקיר ברכות. <b>בלי הרשמה, בחינם.</b>
        </p>

        <Link
          ref={createRef}
          href="/create"
          onClick={onClose}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-base font-semibold text-[var(--on-accent)] transition hover:opacity-90"
        >
          צרו ספירה בחינם
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <div className="mt-6 border-t border-[var(--accent)]/25 pt-4 text-[15px] text-[var(--muted)]">
          מחפשים אתר אחר, לעסק או בהתאמה אישית?{" "}
          <a
            href={BUILD_CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="font-semibold text-[var(--accent)] underline underline-offset-4"
          >
            כתבו לי
          </a>
        </div>
      </div>
    </div>
  );
}
