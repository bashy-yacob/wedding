import type { VendorStats } from "./vendors-admin";

// ============================================================================
// vendor-report.ts — טקסטים לספק: דוח חודשי והעברת פנייה (טהור, לבדיקות).
// ============================================================================

const n = (x: number) => new Intl.NumberFormat("he-IL").format(x);

export function vendorReportText(vendorName: string, periodLabel: string, s: VendorStats): string {
  return [
    `שלום ${vendorName},`,
    `בתקופה ${periodLabel} העסק שלכם הוצג ב"עד החתונה" ${n(s.impressions)} פעמים.`,
    `${n(s.page_views)} אנשים נכנסו לעמוד שלכם, ${n(s.phone + s.site)} לחצו על הטלפון או על האתר, ו-${n(s.inquiries)} השאירו פרטים.`,
    "תודה על שיתוף הפעולה!",
    "בשי, עד החתונה",
  ].join("\n");
}

export function inquiryForwardText(i: {
  vendor_name: string;
  name: string;
  phone: string;
  event_date: string | null;
  message: string | null;
}): { subject: string; body: string } {
  const lines = [
    `שלום ${i.vendor_name},`,
    'התקבלה פנייה חדשה דרך "עד החתונה":',
    "",
    `שם: ${i.name}`,
    `טלפון: ${i.phone}`,
  ];
  if (i.event_date) lines.push(`תאריך החתונה: ${i.event_date}`);
  if (i.message) lines.push(`הודעה: ${i.message}`);
  lines.push("", "בהצלחה!", "בשי, עד החתונה");
  return { subject: `פנייה חדשה מ"עד החתונה": ${i.name}`, body: lines.join("\n") };
}

/** ספק שתוקפו מסתיים בתוך `days` ימים (כולל היום), ועוד לא עבר. */
export function endsSoon(endsOn: string | null, today: string, days = 7): boolean {
  if (!endsOn) return false;
  const diff = (Date.parse(endsOn) - Date.parse(today)) / 86_400_000;
  return diff >= 0 && diff <= days;
}

export function isExpired(endsOn: string | null, today: string): boolean {
  return !!endsOn && endsOn < today;
}
