"use client";

import Link from "next/link";
import { PaperMessage, paperPrimary, paperGhost } from "@/components/PaperMessage";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PaperMessage
      title="משהו השתבש"
      body="אירעה שגיאה. נסו שוב."
      note={error.digest ? `קוד שגיאה: ${error.digest}` : undefined}
    >
      <button onClick={reset} className={paperPrimary}>
        ניסיון נוסף
      </button>
      <Link href="/" className={paperGhost}>
        לדף הבית
      </Link>
    </PaperMessage>
  );
}
