import { VendorSignupButton } from "@/components/VendorSignupButton";
import { FREE_MONTHS, FREE_SPOTS, LAUNCH_PRICE } from "@/lib/vendors";
import type { SiteStats } from "@/lib/vendors-data";

// ============================================================================
// VendorsLaunch — דף הספקים כל עוד אין ספק פעיל: עמוד גיוס לספקי חתונות,
// בשפה של דף הבית (home-v2.css, בתוך .hm). פס המספרים מציג נתונים אמיתיים
// מ-30 הימים האחרונים (get_site_stats_30d), ומתעדכן לבד פעם בשעה.
// ============================================================================

const nf = new Intl.NumberFormat("he-IL");

/** מספרים אמיתיים מ-30 הימים האחרונים. בלי נתונים (תקלה) — הפס לא מוצג. */
function statsRows(s: SiteStats) {
  return [
    { n: nf.format(s.pageViews), t: "צפיות בדפי האתר" },
    { n: nf.format(s.weddingCountdowns), t: "ספירות חדשות לחתונה" },
    { n: nf.format(s.blessings), t: "ברכות שנכתבו" },
  ];
}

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

export function VendorsLaunch({ stats }: { stats: SiteStats | null }) {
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

      {stats && stats.pageViews > 0 && (
        <section className="vdl-stats" aria-label="האתר בחודש האחרון">
          <div className="hm-wrap">
            <p className="vdl-stats-title">ב-30 הימים האחרונים</p>
            <div className="vdl-stats-row">
              {statsRows(stats).map((r) => (
                <div key={r.t} className="vdl-stat">
                  <span className="vdl-stat-n">{r.n}</span>
                  <span className="vdl-stat-t">{r.t}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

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
