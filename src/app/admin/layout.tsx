import type { Metadata } from "next";
import { isAdmin } from "@/lib/admin-auth";
import { getPurgeStatus, isAdminError } from "@/lib/admin-data";
import { isAutoRunStale } from "@/lib/purge-log";
import { Rings } from "@/components/Ornaments";
import { LoginForm } from "./LoginForm";
import { AdminNav } from "./AdminNav";
import { logout } from "./actions";
import "./admin.css";

// ============================================================================
// /admin — מסגרת משותפת לכל הלשוניות: בדיקת כניסה, פס עליון וניווט.
// כל דף ו-Server Action בודקים isAdmin() שוב בעצמם; זו רק המסגרת.
// ============================================================================

export const metadata: Metadata = {
  title: "ניהול האתר",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) {
    return (
      <main data-theme="classic" className="bg-animated flex min-h-screen items-center px-6 py-16">
        <LoginForm />
      </main>
    );
  }

  // מספרים על הלשוניות: ספירות שממתינות למחיקה, ו-1 על "מערכת" אם הניקוי לא רץ.
  const status = await getPurgeStatus();
  const badges = isAdminError(status)
    ? { countdowns: 0, system: 0 }
    : {
        countdowns: status.due_countdowns,
        system:
          isAutoRunStale(status.last_auto_run_at, new Date()) || status.last_auto_run_ok === false
            ? 1
            : 0,
      };

  return (
    <div data-theme="classic" className="admin min-h-screen">
      <header className="bg-[var(--adm-deep)] text-[var(--adm-deep-text)]">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-2">
          <div className="flex items-center gap-2.5">
            <Rings className="h-7 w-7 text-[var(--adm-deep-accent)]" />
            <span className="font-display text-[22px] font-bold">עד החתונה</span>
            <span className="border-r border-[var(--adm-deep-line)] pr-2.5 text-[13px] text-[var(--adm-deep-muted)]">
              ניהול
            </span>
          </div>
          <AdminNav badges={badges} />
          <form action={logout}>
            <button
              type="submit"
              className="rounded-full border border-[var(--adm-deep-line)] px-3.5 py-1.5 text-sm text-[var(--adm-deep-muted)] transition hover:text-[var(--adm-deep-text)]"
            >
              יציאה
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-12 pt-7">{children}</main>
    </div>
  );
}
