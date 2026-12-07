"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "סקירה" },
  { href: "/admin/system", label: "מערכת" },
] as const;

/** לשוניות הניווט. badge = מספר דברים שדורשים טיפול בלשונית "מערכת". */
export function AdminNav({ systemBadge }: { systemBadge: number }) {
  const pathname = usePathname();

  return (
    <nav aria-label="לשוניות הניהול" className="flex flex-1 flex-wrap gap-1">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? pathname === "/admin" : pathname.startsWith(t.href);
        const badge = t.href === "/admin/system" ? systemBadge : 0;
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
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
