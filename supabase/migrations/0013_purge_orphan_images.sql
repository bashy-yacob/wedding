-- ============================================================================
-- 0013_purge_orphan_images.sql — ניקוי תמונות הזמנה "יתומות"
-- ----------------------------------------------------------------------------
-- תמונה יתומה = הועלתה ל-Storage אבל אף ספירה לא מצביעה עליה: מישהו העלה
-- הזמנה ולא סיים ליצור ספירה, או החליף תמונה בעריכה. הן לא מוצגות בשום
-- מקום ורק תופסות נפח.
--
-- purge_expired_countdowns מכניסה עכשיו גם אותן לתור המחיקה, בכל יום,
-- בלי קשר לתאריך 6.12 (זה לא תוכן של משתמש שמוצג באתר). רק יתומות מלפני
-- יותר מיומיים — כדי לא לגעת בתמונה שמישהו העלה עכשיו ועוד ממלא את הטופס.
-- ה-route היומי (/api/cron/purge) מוחק את מה שבתור.
-- ============================================================================

create or replace function public.purge_expired_countdowns()
returns integer
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_deleted integer := 0;
begin
  -- 1. תמונות יתומות (כל יום)
  insert into public.invitation_purge_queue (path)
  select o.name
  from storage.objects o
  where o.bucket_id = 'invitations'
    and o.created_at < now() - interval '2 days'
    and not exists (
      select 1 from public.countdowns c where c.invitation_path = o.name
    )
  on conflict (path) do nothing;

  -- 2. ספירות שהסתיימו — רק מ-6.12.2026 (תקופת חסד לפי /policy)
  if now() < timestamptz '2026-12-06 00:00:00 Asia/Jerusalem' then
    return 0;
  end if;

  insert into public.invitation_purge_queue (path)
  select c.invitation_path
  from public.countdowns c
  where c.wedding_date < current_date - interval '3 months'
    and c.invitation_path is not null
  on conflict (path) do nothing;

  -- הברכות נמחקות אוטומטית (blessings.countdown_id → on delete cascade)
  delete from public.countdowns c
  where c.wedding_date < current_date - interval '3 months';

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

grant execute on function public.purge_expired_countdowns() to anon;

notify pgrst, 'reload schema';
