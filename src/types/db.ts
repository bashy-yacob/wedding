import type { ThemeKey, FontKey } from "@/lib/themes";

export interface Countdown {
  id: string;
  slug: string;
  display_names: string;
  event_type: string; // סוג האירוע — "חתונה" כברירת מחדל
  wedding_date: string; // 'YYYY-MM-DD'
  wedding_time: string | null; // 'HH:MM:SS'
  show_gregorian: boolean;
  blessing: string | null;
  theme: ThemeKey;
  // התאמה אישית מעל עיצוב הבסיס (null = ערכי הבסיס)
  accent_color: string | null; // '#rrggbb'
  font_key: FontKey | null;
  allow_blessings: boolean;
  invitation_path: string | null;
  created_at: string;
  // 1 = העיצוב המקורי, 2 = העיצוב החדש. ספירות קיימות נשארות 1 עד שהיוצר עובר.
  design_version: 1 | 2;
  // הקריאה הציבורית (get_countdown) אינה מחזירה אותו; קיים רק בשליפה לעריכה
  // (get_countdown_for_edit) שדורשת את הטוקן עצמו.
  edit_token?: string;
}

export interface Blessing {
  id: string;
  countdown_id: string;
  author_name: string;
  message: string;
  created_at: string;
  // הקריאה הציבורית (get_blessings) אינה מחזירה אותו; קיים רק כסוד אצל השולח.
  delete_token?: string;
}
