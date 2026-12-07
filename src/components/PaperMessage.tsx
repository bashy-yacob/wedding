import "@/app/design-v2.css";

// כרטיס נייר להודעות מערכת (404, שגיאה) — בעיצוב החדש, ערכת classic.
export function PaperMessage({
  title,
  body,
  note,
  children,
}: {
  title: string;
  body: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <main data-theme="classic" data-design="2" className="v2 flex min-h-screen items-center justify-center px-5">
      <article className="v2-card" style={{ marginTop: 44 }}>
        <div className="v2-seal" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="14.5" r="6" />
            <circle cx="15.5" cy="14.5" r="6" opacity=".65" />
            <path d="M7.5 6.2h3L9 9.2z" fill="currentColor" />
          </svg>
        </div>
        <div className="v2-inner">
          <h1 className="v2-names" style={{ fontSize: "clamp(32px,6vw,52px)" }}>{title}</h1>
          <div className="v2-rule" aria-hidden="true">
            <span />
            <svg viewBox="0 0 10 10"><path d="M5 0l5 5-5 5-5-5z" /></svg>
            <span />
          </div>
          <p className="v2-eyebrow">{body}</p>
          {note && <p className="text-xs text-[var(--muted)]">{note}</p>}
          <div className="v2-actions">{children}</div>
        </div>
      </article>
    </main>
  );
}

export const paperPrimary =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--accent)] px-7 text-[var(--on-accent)] font-bold";
export const paperGhost =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--accent)] px-7 font-bold text-[var(--accent)]";

