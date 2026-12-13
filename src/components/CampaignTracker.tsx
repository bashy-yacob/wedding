"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import {
  ATTR_KEY,
  VISITOR_KEY,
  attributionFromSearch,
  cleanVisitorId,
  parseStoredAttribution,
  referrerHost,
} from "@/lib/campaign";

/** מזהה אקראי למכשיר — רק כדי לספור מבקרים ייחודיים. */
export function getVisitorId(): string | null {
  try {
    let id = cleanVisitorId(window.localStorage.getItem(VISITOR_KEY));
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, "0"))
        .join("")
        .slice(0, 20);
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/**
 * רושם כניסה מקישור קמפיין (utm_source / utm_campaign) ושומר את השיוך במכשיר,
 * כדי שאם תיווצר ספירה בהמשך, נדע מאיזה קמפיין היא הגיעה.
 * לא מציג כלום ולעולם לא שובר את הדף.
 */
export function CampaignTracker() {
  useEffect(() => {
    try {
      const attr = attributionFromSearch(window.location.search);
      if (!attr) return;
      window.localStorage.setItem(ATTR_KEY, JSON.stringify(attr));
      void createBrowserClient()
        .rpc("log_campaign_event", {
          p_event: "visit",
          p_source: attr.source,
          p_campaign: attr.campaign,
          p_referrer_host: referrerHost(document.referrer, window.location.hostname),
          p_visitor_id: getVisitorId(),
        })
        .then(() => undefined, () => undefined);
    } catch {
      // localStorage חסום, משתני סביבה חסרים וכו' — מוותרים בשקט.
    }
  }, []);

  return null;
}

/** שדות נסתרים לטופס היצירה: הקמפיין שממנו הגיע היוצר (אם יש). */
export function CampaignFields() {
  // ממולא אחרי הטעינה, כדי לא ליצור הבדל בין השרת לדפדפן
  const [v, setV] = useState<{ source: string; campaign: string; vid: string } | null>(null);
  useEffect(() => {
    try {
      const attr = parseStoredAttribution(window.localStorage.getItem(ATTR_KEY));
      if (attr) setV({ source: attr.source, campaign: attr.campaign, vid: getVisitorId() ?? "" });
    } catch {
      // אין גישה ל-localStorage — בלי שיוך
    }
  }, []);
  if (!v) return null;
  return (
    <>
      <input type="hidden" name="utm_source" value={v.source} />
      <input type="hidden" name="utm_campaign" value={v.campaign} />
      <input type="hidden" name="visitor_id" value={v.vid} />
    </>
  );
}
