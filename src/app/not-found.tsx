import Link from "next/link";
import { PaperMessage, paperPrimary } from "@/components/PaperMessage";

// עמוד 404 כללי לכל כתובת שאינה קיימת. לספירה שלא נמצאה יש הודעה ייעודית
// ב-c/[slug]/not-found.tsx.
export default function NotFound() {
  return (
    <PaperMessage title="העמוד לא נמצא" body="ייתכן שהקישור שגוי או שהעמוד הוסר.">
      <Link href="/" className={paperPrimary}>
        לדף הבית
      </Link>
    </PaperMessage>
  );
}
