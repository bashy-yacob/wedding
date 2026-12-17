"use client";

// פוטר גלובלי — ממצב את האתר כתיק עבודות חי של באשי, בונת אתרים.
// שתי גרסאות באותה שפה (כחול כהה וזהב, site-footer.css):
//   מלאה     — בדפים הכלליים (יצירה, דפי האירועים, מדריך הרקע וכו').
//   מצומצמת — בדפי הספירה (/c/...), כדי לא להשתלט על הספירה של הזוג.
// הקריאה לפעולה פותחת חלון כתיבת מייל ב-Gmail (אמין יותר מ-mailto, שדורש
// אפליקציית מייל מוגדרת במכשיר).
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus } from "@/components/Ornaments";
import { BUILD_CONTACT_URL, CONTACT_EMAIL } from "@/lib/contact";
import "./site-footer.css";

// קישור קטן לספקי חתונות שרוצים לפרסם באתר — מופיע בשתי גרסאות הפוטר.
function VendorLink({ className }: { className?: string }) {
  return (
    <Link href="/vendors/join" className={className}>
      ספקי חתונות? פרסמו כאן
    </Link>
  );
}

function ContactButton({ label }: { label: string }) {
  return (
    <a
      href={BUILD_CONTACT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="sf-contact"
    >
      <span>{label}</span>
      <span className="sf-arrow">
        <ArrowLeft className="h-4 w-4" />
      </span>
    </a>
  );
}

// כפתור ליצירת ספירה בחינם, ליד כפתור יצירת הקשר. הרבה מי שפונים בכפתור
// "דברו איתי" מחפשים בעצם ספירה לחתונה שלהם, שאפשר ליצור לבד ב-/create.
function CreateButton() {
  return (
    <Link href="/create" className="sf-create">
      <Plus className="h-4 w-4" />
      <span>צרו ספירה בחינם</span>
    </Link>
  );
}

function Actions({ contactLabel, showCreate }: { contactLabel: string; showCreate: boolean }) {
  return (
    <div className="sf-actions">
      {showCreate && <CreateButton />}
      <ContactButton label={contactLabel} />
    </div>
  );
}

export function SiteFooter() {
  // מצב רקע לשולחן העבודה (/c/.../wallpaper) — בלי פוטר, כדי לא ליצור גלילה.
  // דף הבית — בלי פוטר, כי אזור הסטודיו שבתחתיתו מחליף אותו.
  const pathname = usePathname();
  if (pathname === "/") return null;
  // דף האדמין הפרטי — בלי פוטר שיווקי.
  if (pathname?.startsWith("/admin")) return null;
  if (pathname?.startsWith("/c/") && pathname.endsWith("/wallpaper")) {
    return null;
  }

  if (pathname?.startsWith("/c/")) {
    return (
      <footer className="sf sf-mini">
        <div className="sf-inner">
          <div>
            <span className="sf-hook">אהבתם את האתר?</span>
            <span className="sf-by">
              אני <b>באשי קליין</b>, מעצבת ובונה אתרים מהירים ויפים לעסקים
              וליחידים. בואו נדבר על שלכם.
            </span>
            <VendorLink className="sf-vendor" />
          </div>
          <Actions contactLabel="דברו איתי" showCreate />
        </div>
      </footer>
    );
  }

  // בדף היצירה עצמו אין צורך בכפתור שמוביל אליו
  const onCreatePage = pathname?.startsWith("/create") ?? false;

  return (
    <footer className="sf sf-full">
      <div className="sf-inner">
        <div className="sf-main">
          <div className="sf-copy">
            <div className="sf-eyebrow">מאחורי האתר הזה</div>
            <h2>אהבתם את מה שראיתם?</h2>
            <p>
              אני באשי קליין, מפתחת אתרים ומערכות דיגיטליות — מאתר תדמית לעסק
              ועד מערכת בהתאמה אישית. בואו נהפוך גם את הרעיון שלכם למוצר שעובד.
            </p>
          </div>
          <Actions
            contactLabel="בואו נדבר על הפרויקט שלכם"
            showCreate={!onCreatePage}
          />
        </div>
        <div className="sf-bottom">
          <div className="sf-identity">
            באשי קליין <span className="sf-slash">/</span> פיתוח אתרים ומערכות
            דיגיטליות
          </div>
          <div>
            <a href="/faq">שאלות נפוצות</a>
            <span className="sf-slash"> / </span>
            <a href="/policy">מדיניות האתר</a>
            <span className="sf-slash"> / </span>
            <VendorLink />
            <span className="sf-slash"> / </span>
            מעדיפים לכתוב ישירות?{" "}
            <a href={BUILD_CONTACT_URL} target="_blank" rel="noopener noreferrer">
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
