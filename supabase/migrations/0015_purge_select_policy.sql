-- ============================================================================
-- 0015_purge_select_policy.sql — Storage יכול סוף סוף למחוק את מה שבתור
-- ----------------------------------------------------------------------------
-- remove() של Storage מוחק עם DELETE ... RETURNING, ולכן הקבצים צריכים להיות
-- גלויים ל-anon גם לפי policy של SELECT. בפרויקט הזה anon לא רואה את הקבצים
-- (הקריאה הציבורית עובדת דרך ה-public URL של ה-bucket, בלי RLS), ולכן
-- המחיקה החזירה 0 בלי שגיאה.
-- הפתרון הצר: anon רואה ב-SQL רק קבצים שכבר בתור המחיקה — לא את כל ההזמנות.
-- ============================================================================

drop policy if exists invitations_purge_select on storage.objects;
create policy invitations_purge_select
  on storage.objects for select
  to anon
  using (bucket_id = 'invitations' and public.is_invitation_queued_for_purge(name));
