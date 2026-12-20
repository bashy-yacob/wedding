import { VendorSignupButton } from "@/components/VendorSignupButton";
import { FREE_MONTHS, FREE_SPOTS, LAUNCH_PRICE } from "@/lib/vendors";
import type { SiteStats } from "@/lib/vendors-data";

// ============================================================================
// VendorsLaunch — עמוד הגיוס לספקי חתונות (/vendors/join), בשפת הדפים החדשים
// (pages-v3.css, בתוך .pg). פס המספרים מציג נתונים אמיתיים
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
  const showStats = stats && stats.pageViews > 0;
  return (
    <>
      <header className="pg-top vdl-top">
        <span className="pg-eyebrow"><i />לספקי חתונות<i /></span>
        <h1>הזוגות שמתכננים חתונה כבר נמצאים כאן.</h1>
        <p>
          בכל חודש מאות חתנים וכלות פותחים ב&quot;עד החתונה&quot; ספירה לאחור לחתונה שלהם, ומשתפים אותה עם כל
          המשפחה. עכשיו הם יוכלו למצוא כאן גם אתכם.
        </p>
        <div className="vdl-cta">
          <VendorSignupButton placement="vendors-page" className="pg-btn">
            שמרו לי מקום
          </VendorSignupButton>
          <span className="vdl-cta-note">
            {FREE_SPOTS} העסקים הראשונים: {FREE_MONTHS} חודשים בחינם
          </span>
        </div>
      </header>

      <div className="pg-sheet vdl-sheet">
        {showStats && (
          <section className="vdl-stats" aria-label="האתר בחודש האחרון">
            <p className="vdl-stats-title">ב-30 הימים האחרונים</p>
            <div className="vdl-stats-row">
              {statsRows(stats).map((r) => (
                <div key={r.t} className="vdl-stat">
                  <span className="vdl-stat-n">{r.n}</span>
                  <span className="vdl-stat-t">{r.t}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <article className="vdl-doc">
          <section>
            <h2>למה לפרסם דווקא כאן</h2>
            <div className="vdl-why">
              {WHY.map((w) => (
                <div key={w.t} className="vdl-why-item">
                  <span className="vdl-diamond" aria-hidden="true" />
                  <h3>{w.t}</h3>
                  <p>{w.d}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2>איך מצטרפים</h2>
            <p className="vdl-sub">שלושה צעדים, ואתם באתר.</p>
            <ol className="vdl-steps">
              {STEPS.map((s) => (
                <li key={s.n}>
                  <span className="vdl-step-n">{s.n}</span>
                  <div>
                    <h3>{s.t}</h3>
                    <p>{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </article>
      </div>

      <section className="vdl-offer">
        <div className="vdl-offer-in">
          <span className="pg-eyebrow"><i />מחיר השקה<i /></span>
          <h2>
            {FREE_SPOTS} העסקים הראשונים מתפרסמים {FREE_MONTHS} חודשים בחינם
          </h2>
          <p>אחר כך {LAUNCH_PRICE} ש&quot;ח לחודש בלבד, ורק אם תרצו להמשיך.</p>
          <VendorSignupButton placement="vendors-band" className="pg-btn vdl-btn-gold">
            אני רוצה להצטרף
          </VendorSignupButton>
        </div>
      </section>

      <section className="vdl-faq">
        <h2>שאלות קצרות</h2>
        <div className="faq-list">
          {FAQ.map((f) => (
            <details key={f.q} className="faq-q" name="vdl-faq">
              <summary>
                <span>{f.q}</span>
                <i className="faq-pm" aria-hidden="true" />
              </summary>
              <div className="faq-a">
                <p>{f.a}</p>
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
