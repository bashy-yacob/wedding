import Link from "next/link";
import { PaperMessage, paperPrimary } from "@/components/PaperMessage";

// ספירה שלא קיימת (או קישור עריכה שגוי) — הודעה ייעודית לדפי הספירה.
export default function CountdownNotFound() {
  return (
    <PaperMessage
      title="הספירה לא נמצאה"
      body="ייתכן שהקישור שגוי או שהספירה אינה קיימת."
      note="ספירות שהאירוע שלהן חלף נמחקות לפי מדיניות האתר."
    >
      <Link href="/create" className={paperPrimary}>
        ליצירת ספירה חדשה
      </Link>
    </PaperMessage>
  );
}
