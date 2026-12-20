import type { ReactNode } from "react";

/** טבעות מוטבעות בחותם השעווה (אותו ציור כמו Rings ב-Ornaments, בקו עבה יותר). */
export function SealRings() {
  return (
    <svg viewBox="0 0 64 40" fill="none" aria-hidden>
      <circle cx="24" cy="22" r="13" stroke="currentColor" strokeWidth="2.6" />
      <circle cx="40" cy="22" r="13" stroke="currentColor" strokeWidth="2.6" opacity=".8" />
      <path d="M20 3h8l-4 6z" fill="currentColor" />
    </svg>
  );
}

/** תמונת חותם השעווה, עם עיטור מוטבע מעליו. */
export function WaxSeal({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <span className={className} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/envelope/seal.webp" alt="" width={360} height={368} />
      {children}
    </span>
  );
}

/** תמונה של חלק מהמעטפה (רקע, כיס, לשונית). */
export function EnvImg({ name }: { name: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/envelope/${name}.webp`} alt="" draggable={false} />;
}

/** מעוין קטן בין שני קווים — המפריד שעל כרטיס ההזמנה. */
export function Diamond({ className, size = 10 }: { className?: string; size?: number }) {
  return (
    <div className={className} aria-hidden>
      <span />
      <svg width={size} height={size} viewBox="0 0 10 10" fill="currentColor" style={{ color: "var(--gold)" }}>
        <path d="M5 0l5 5-5 5-5-5z" />
      </svg>
      <span />
    </div>
  );
}
