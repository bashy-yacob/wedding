-- ============================================================================
-- 0026_painted_themes.sql — שבע ערכות עיצוב מצוירות
-- ----------------------------------------------------------------------------
-- מרחיב את רשימת הערכות המותרות. לא משנה אף ספירה קיימת.
-- חייב לרוץ לפני שהקוד עולה לאוויר, אחרת יצירת ספירה בערכת "זר" תיכשל.
--
-- "זר" פתוחה לכולם. שאר השש שייכות לשדרוג: האפליקציה לא שומרת אותן
-- (src/lib/themes.ts, premium), ועד שיהיה תשלום אפשר לפתוח ספירה ידנית:
--   update public.countdowns set theme = 'emerald', design_version = 2 where slug = '...';
-- ============================================================================

alter table public.countdowns drop constraint if exists theme_whitelist;
alter table public.countdowns
  -- הרשימה חייבת להישאר מסונכרנת עם src/lib/themes.ts
  add constraint theme_whitelist check (theme in (
    'classic', 'gold', 'olive', 'blush', 'royal', 'midnight',
    'wreath', 'emerald', 'bloom', 'washes', 'marble', 'dusk', 'pearl'
  ));
