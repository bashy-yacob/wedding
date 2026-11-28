-- ============================================================================
-- 0011_ad_click_placements.sql — שמות מיקום חופשיים לסטטיסטיקת הבאנרים
-- ----------------------------------------------------------------------------
-- עמודת slot שומרת עכשיו את "המיקום באתר" (למשל countdown-side), ולא רק את
-- סוג הבאנר של איזיקליק — כדי להבדיל בין אותו סוג באנר בדפים שונים.
-- ============================================================================

alter table public.ad_clicks drop constraint if exists ad_clicks_slot_check;

alter table public.ad_clicks
  add constraint ad_clicks_slot_check
  check (slot ~ '^[a-z][a-z0-9-]{0,39}$');

notify pgrst, 'reload schema';
