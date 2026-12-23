import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import { getCountdownFacets, isAdminError } from "@/lib/admin-data";
import { num } from "@/lib/admin-range";
import { groupEventTypes } from "@/lib/event-categories";
import { ErrorBox, PageHeader, Section } from "../_ui";

// ============================================================================
// /admin/event-types — סוגי האירוע שגולשים כתבו בעצמם ונכנסו ל"אחר".
// נמצא בדף נפרד ולא בסקירה: טקסט חופשי של גולשים עלול להפעיל את מסנן המילים
// של ספקי סינון (למשל NetFree), ואז נחסם רק הדף הזה ולא כל הסקירה.
// ============================================================================

export const dynamic = "force-dynamic";

export default async function EventTypesPage() {
  if (!(await isAdmin())) return null;

  const facets = await getCountdownFacets();
  if (isAdminError(facets)) return <ErrorBox error={facets.error} hint="נסי לרענן את הדף." />;

  const groups = groupEventTypes(facets.filter((x) => x.dimension === "event_type"));
  const other = groups.find((g) => g.key === "other");
  const values = other?.values ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title='סוגי אירוע שנכנסו ל"אחר"' />
      <Section title={`${num(values.length)} ניסוחים`} sub="סוגי אירוע שגולשים כתבו בעצמם ולא התאימו לאף קטגוריה.">
        {values.length === 0 ? (
          <p className="text-sm text-[var(--adm-muted)]">אין כרגע.</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5 text-sm">
            {values.map((v) => (
              <li key={v.value} className="admin-chip bg-[var(--adm-line-soft)]">
                {v.value || "(ריק)"}
                {v.n > 1 && <span className="mr-1 text-[var(--adm-muted)]">{v.n}</span>}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <p className="text-sm">
        <Link href="/admin" className="text-[var(--adm-ink)] underline">
          חזרה לסקירה
        </Link>
      </p>
    </div>
  );
}
