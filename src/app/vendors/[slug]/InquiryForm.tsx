"use client";

import { useActionState } from "react";
import { submitInquiry, type InquiryState } from "../actions";

export function InquiryForm({ vendorId }: { vendorId: string }) {
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, {});

  if (state.ok) {
    return (
      <div className="vd-form" role="status">
        <h2 className="b-display">הפנייה נשלחה</h2>
        <p className="vd-ok">תודה! הספק יחזור אליכם בהקדם.</p>
      </div>
    );
  }

  return (
    <form action={action} className="vd-form">
      <h2 className="b-display">השאירו פרטים</h2>
      <p className="vd-small" style={{ fontSize: 15 }}>הספק יחזור אליכם בהקדם.</p>
      <input type="hidden" name="vendorId" value={vendorId} />
      <div className="vd-hp" aria-hidden="true">
        <label>
          אתר
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label>
        שם
        <input name="name" required maxLength={80} autoComplete="name" />
      </label>
      <label>
        טלפון
        <input name="phone" required dir="ltr" inputMode="tel" maxLength={20} autoComplete="tel" style={{ textAlign: "right" }} />
      </label>
      <label>
        תאריך החתונה
        <input name="eventDate" maxLength={60} placeholder={'למשל: כ"ה בשבט תשפ"ז'} />
      </label>
      <label>
        הודעה (לא חובה)
        <textarea name="message" rows={3} maxLength={1000} />
      </label>
      {state.error && (
        <p className="vd-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? "שולחים..." : "שליחת פנייה"}
      </button>
      <p className="vd-small">הפרטים נשלחים רק לספק הזה.</p>
    </form>
  );
}
