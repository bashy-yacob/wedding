"use server";

import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { createCountdownSchema } from "@/lib/validation";
import { canSaveTheme } from "@/lib/themes";
import { generateSlug, generateEditToken } from "@/lib/slug";
import { cleanTag, cleanVisitorId } from "@/lib/campaign";

export interface CreateState {
  error?: string;
}

const MAX_SLUG_ATTEMPTS = 3;

export async function createCountdown(
  _prev: CreateState,
  formData: FormData,
): Promise<CreateState> {
  const parsed = createCountdownSchema.safeParse({
    display_names: formData.get("display_names"),
    event_type: formData.get("event_type") ?? "",
    wedding_date: formData.get("wedding_date"),
    wedding_time: formData.get("wedding_time") ?? "",
    show_gregorian: formData.get("show_gregorian") === "on",
    blessing: formData.get("blessing") ?? "",
    theme: formData.get("theme"),
    accent_color: formData.get("accent_color") ?? "",
    font_key: formData.get("font_key") ?? "",
    allow_blessings: formData.get("allow_blessings") === "on",
    invitation_path: formData.get("invitation_path") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "נתונים לא תקינים" };
  }

  const data = parsed.data;

  // ערכות השדרוג לא נשמרות ביצירה (הטופס שולח ערכה פתוחה; זו הגנה בצד השרת)
  if (!canSaveTheme(data.theme)) {
    return { error: "העיצוב הזה שייך לשדרוג ועדיין לא נפתח. בחרו עיצוב אחר." };
  }

  const row = {
    display_names: data.display_names,
    event_type: data.event_type ? data.event_type : "חתונה",
    wedding_date: data.wedding_date,
    wedding_time: data.wedding_time ? data.wedding_time : null,
    show_gregorian: data.show_gregorian,
    blessing: data.blessing ? data.blessing : null,
    theme: data.theme,
    accent_color: data.accent_color ? data.accent_color : null,
    font_key: data.font_key ? data.font_key : null,
    allow_blessings: data.allow_blessings,
    invitation_path: data.invitation_path ? data.invitation_path : null,
  };

  // מפתח העריכה הסודי — מאפשר ליוצר לערוך מאוחר יותר דרך קישור פרטי.
  const editToken = generateEditToken();

  // החיבור והכתיבה עטופים ב-try/catch כדי שכל כשל יחזור כהודעה גלויה
  // בטופס, ולא יקרוס לעמוד "משהו השתבש". ה-redirect חייב להישאר מחוץ ל-try.
  let slug = "";
  try {
    const supabase = createServerClient();

    let inserted = false;
    for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
      slug = generateSlug();
      const { error } = await supabase
        .from("countdowns")
        .insert({ ...row, slug, edit_token: editToken });

      if (!error) {
        inserted = true;
        break;
      }

      // 23505 = unique_violation → התנגשות slug, ננסה שוב
      if (error.code === "23505" && attempt < MAX_SLUG_ATTEMPTS - 1) continue;

      return { error: `שגיאה ביצירה: ${error.message}` };
    }

    if (!inserted) {
      return { error: "לא ניתן היה ליצור קישור ייחודי. נסו שוב." };
    }

    // ספירה שנוצרה ממבקר שהגיע מקמפיין (עד 30 יום) — נרשמת לדף הניהול.
    // כשל ברישום לא עוצר את היצירה.
    const utmSource = cleanTag(formData.get("utm_source") as string | null);
    const utmCampaign = cleanTag(formData.get("utm_campaign") as string | null);
    if (utmSource && utmCampaign) {
      await supabase
        .rpc("log_campaign_event", {
          p_event: "create",
          p_source: utmSource,
          p_campaign: utmCampaign,
          p_referrer_host: null,
          p_visitor_id: cleanVisitorId(formData.get("visitor_id") as string | null),
        })
        .then(() => undefined, () => undefined);
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { error: `תקלת חיבור למסד הנתונים: ${message}` };
  }

  // מעבירים גם את מפתח העריכה כדי שמסך ההצלחה יציג את שני הקישורים (שיתוף + עריכה).
  redirect(`/c/${slug}?created=1&token=${editToken}`);
}
