"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "סקירה", badge: null },
  { href: "/admin/ads", label: "פרסומות", badge: null },
  { href: "/admin/campaigns", label: "הפרסום שלי", badge: null },
  { href: "/admin/upgrade", label: "שדרוג", badge: null },
  { href: "/admin/vendors", label: "ספקים", badge: null },
  { href: "/admin/countdowns", label: "ספירות וברכות", badge: "countdowns" },
  { href: "/admin/system", label: "מערכת", badge: "system" },
] as const;

/** לשוניות הניווט. badges = כמה דברים דורשים טיפול בכל לשונית. */
export function AdminNav({ badges }: { badges: { countdowns: number; system: number } }) {
  const pathname = usePathname();

  return (
    <nav aria-label="לשוניות הניהול" className="flex flex-1 flex-wrap gap-1">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? pathname === "/admin" : pathname.startsWith(t.href);
        const badge = t.badge ? badges[t.badge] : 0;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[15px] transition ${
              active
                ? "bg-[var(--adm-deep-accent)] font-bold text-[var(--adm-deep)]"
                : "text-[var(--adm-deep-text)] hover:bg-[var(--adm-deep-line)]"
            }`}
          >
            {t.label}
            {badge > 0 && (
              <span className="rounded-full bg-[var(--adm-danger)] px-2 text-xs font-bold text-[var(--adm-deep-text)]">
                {badge}
                <span className="sr-only"> דורשים טיפול</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
