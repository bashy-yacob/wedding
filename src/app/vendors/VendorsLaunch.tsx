import { VendorSignupButton } from "@/components/VendorSignupButton";
import { FREE_MONTHS, FREE_SPOTS, LAUNCH_PRICE } from "@/lib/vendors";

// ============================================================================
// VendorsLaunch — דף הספקים כל עוד אין ספק פעיל: עמוד גיוס לספקי חתונות,
// בשפה של דף הבית (home-v2.css, בתוך .hm). המספרים מעוגלים כלפי מטה מנתוני
// האתר (Vercel + מסך הניהול, דצמבר 2026) — לעדכן כשהם משתנים משמעותית.
// ============================================================================

const STATS = [
  { n: "10,000+", t: "מבקרים באתר בכל חודש" },
  { n: "600", t: "ספירות חדשות לחתונה בכל חודש" },
  { n: "2,000+", t: "ברכות שנכתבות בכל חודש" },
];

const WHY = [
  {
    t: "בדיוק ברגע הנכון",
    d: "מי שפותח ספירה לחתונה כבר קבע תאריך, ועכשיו הוא סוגר צלם, אולם ותזמורת. זה הרגע שבו הם מחפשים אתכם.",
  },
  {
    t: "עמוד עסק משלכם",
    d: "תמונות מהעבודה שלכם, תיאור, טלפון וטופס להשארת פרטים, בעיצוב נקי שמתאים לקהל.",
  },
  {
    t: "רואים מה זה הביא לכם",
    d: "בכל חודש תקבלו דוח: כמה ראו אתכם, כמה נכנסו לעמוד, כמה התקשרו וכמה השאירו פרטים.",
  },
];

const STEPS = [
  { n: "01", t: "שולחים פרטים", d: "לוחצים על הכפתור וכותבים שם העסק, תחום וטלפון. לוקח דקה." },
  { n: "02", t: "בונים לכם עמוד", d: "שולחים כמה תמונות ותיאור קצר, ואנחנו מעצבים לכם עמוד עסק ומעלים אותו לאתר." },
  { n: "03", t: "מקבלים פניות", d: "זוגות ומשפחות פונים אליכם ישירות, בטלפון או בטופס, בלי תיווך ובלי עמלות." },
];

const FAQ = [
  {
    q: "למי זה מתאים?",
    a: "לכל מי שנותן שירות לחתונות: צלמים, אולמות, תזמורות, שמלות, פאות, תסרוקות, פרחים, הסעות, קייטרינג ועוד.",
  },
  {
    q: `מה קורה אחרי ${FREE_MONTHS} החודשים?`,
    a: `ממשיכים רק אם תרצו, ב-${LAUNCH_PRICE} ש"ח לחודש, מחיר לרגל ההשקה. עד אז תראו בדוחות בדיוק מה הפרסום הביא לכם.`,
  },
  {
    q: "אילו תמונות מתאימות?",
    a: "תמונות מהעבודה שלכם: האולם, סידורי הפרחים, השמלות או הלוגו. כל תמונה נבדקת לפני שהיא עולה, כדי שתתאים לקהל של האתר.",
  },
];

export function VendorsLaunch() {
  return (
    <>
      <section className="hm-hero">
        <div className="hm-wrap vdl-hero">
          <span className="hm-eyebrow">לספקי חתונות</span>
          <h1 className="vdl-h1">הזוגות שמתכננים חתונה כבר נמצאים כאן</h1>
          <p className="vdl-lead">
            בכל חודש מאות חתנים וכלות פותחים ב&quot;עד החתונה&quot; ספירה לאחור לחתונה שלהם, ומשתפים אותה עם כל
            המשפחה. עכשיו הם יוכלו למצוא כאן גם אתכם.
          </p>
          <div className="vdl-cta">
            <VendorSignupButton placement="vendors-page" className="hm-btn hm-btn-lg">
              שמרו לי מקום
            </VendorSignupButton>
            <span className="vdl-cta-note">
              {FREE_SPOTS} העסקים הראשונים: {FREE_MONTHS} חודשים בחינם
            </span>
          </div>
        </div>
      </section>

      <section className="vdl-stats" aria-label="האתר במספרים">
        <div className="hm-wrap vdl-stats-row">
          {STATS.map((s) => (
            <div key={s.t} className="vdl-stat">
              <span className="vdl-stat-n">{s.n}</span>
              <span className="vdl-stat-t">{s.t}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="hm-occ">
        <div className="hm-wrap">
          <div className="hm-head-col">
            <h2 className="hm-title">למה לפרסם דווקא כאן</h2>
          </div>
          <div className="hm-occ-grid">
            {WHY.map((w) => (
              <div key={w.t} className="hm-occ-card">
                <h3>{w.t}</h3>
                <p>{w.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hm-how">
        <div className="hm-wrap">
          <div className="hm-head-row">
            <h2 className="hm-title">איך מצטרפים</h2>
            <p className="hm-sub" style={{ maxWidth: 340 }}>
              שלושה צעדים, ואתם באתר.
            </p>
          </div>
          <div className="hm-steps">
            {STEPS.map((s) => (
              <div key={s.n} className="hm-step">
                <span className="hm-step-n">{s.n}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hm-bless vdl-offer">
        <div className="hm-wrap vdl-offer-in">
          <span className="vdl-offer-kicker">מחיר השקה</span>
          <h2 className="hm-title hm-title-light">
            {FREE_SPOTS} העסקים הראשונים מתפרסמים {FREE_MONTHS} חודשים בחינם
          </h2>
          <p className="hm-sub hm-sub-light vdl-offer-sub">
            אחר כך {LAUNCH_PRICE} ש&quot;ח לחודש בלבד, ורק אם תרצו להמשיך.
          </p>
          <VendorSignupButton placement="vendors-band" className="hm-btn hm-btn-gold">
            אני רוצה להצטרף
          </VendorSignupButton>
        </div>
      </section>

      <section className="hm-faq">
        <div className="hm-wrap">
          <div className="hm-head-col">
            <h2 className="hm-title">שאלות קצרות</h2>
          </div>
          <div className="hm-faq-list">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
