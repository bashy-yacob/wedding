-- ============================================================================
-- 0012_retention.sql — מחיקה אוטומטית של ספירות שהסתיימו + נתונים לאדמין
-- ----------------------------------------------------------------------------
-- המדיניות (/policy): ספירה נמחקת 3 חודשים אחרי תאריך האירוע, יחד עם כל
-- הברכות שלה (on delete cascade) ותמונת ההזמנה.
-- המחיקה מתחילה רק מ-6.12.2026 — שבוע אחרי פרסום המדיניות.
--
-- מי מריץ: Vercel Cron פעם ביום → /api/cron/purge → purge_expired_countdowns.
-- תמונות ההזמנה: ה-SQL לא יכול למחוק קבצים מ-Storage בעצמו, לכן הנתיבים
-- נכנסים לתור (invitation_purge_queue), ה-route מוחק אותם דרך Storage API,
-- ו-Storage מתיר מחיקה אך ורק לקבצים שנמצאים בתור.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. תור תמונות למחיקה (סגור ב-RLS, בלי policies)
-- ----------------------------------------------------------------------------
create table if not exists public.invitation_purge_queue (
  path      text primary key,
  queued_at timestamptz not null default now()
);

alter table public.invitation_purge_queue enable row level security;

create or replace function public.is_invitation_queued_for_purge(p_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.invitation_purge_queue where path = p_path);
$$;

grant execute on function public.is_invitation_queued_for_purge(text) to anon;

-- מחיקה מ-Storage: רק קבצים שבתור. כל קובץ אחר נשאר immutable כמו קודם.
drop policy if exists invitations_purge_delete on storage.objects;
create policy invitations_purge_delete
  on storage.objects for delete
  to anon
  using (bucket_id = 'invitations' and public.is_invitation_queued_for_purge(name));

-- ----------------------------------------------------------------------------
-- 2. המחיקה עצמה. אידמפוטנטית — מוחקת רק מה שכבר עבר את הזמן לפי המדיניות,
-- ולכן אין סיכון אם מישהו מריץ אותה ידנית. מחזירה כמה ספירות נמחקו.
-- ----------------------------------------------------------------------------
create or replace function public.purge_expired_countdowns()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  -- תקופת חסד: לא מוחקים כלום לפני 6.12.2026 (שעון ישראל)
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

create or replace function public.list_invitation_purge_queue()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select path from public.invitation_purge_queue order by queued_at limit 500;
$$;

create or replace function public.clear_invitation_purge_queue(p_paths text[])
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.invitation_purge_queue where path = any (p_paths);
$$;

grant execute on function public.purge_expired_countdowns()               to anon;
grant execute on function public.list_invitation_purge_queue()            to anon;
grant execute on function public.clear_invitation_purge_queue(text[])     to anon;

-- ----------------------------------------------------------------------------
-- 3. נתונים כלליים לדף האדמין (מוגן בסיסמה, כמו get_ad_click_stats)
-- ----------------------------------------------------------------------------
create or replace function public.get_site_stats(p_password text)
returns table (
  total_countdowns     bigint,
  upcoming_countdowns  bigint,
  ended_countdowns     bigint,
  due_for_deletion     bigint,
  created_last_7_days  bigint,
  created_last_30_days bigint,
  total_blessings      bigint
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_hash  text;
  v_today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  select password_hash into v_hash from public.admin_settings where id = 1;
  if v_hash is null or crypt(p_password, v_hash) <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  return query
    select
      count(*),
      count(*) filter (where c.wedding_date >= v_today),
      count(*) filter (where c.wedding_date <  v_today),
      count(*) filter (where c.wedding_date <  v_today - interval '3 months'),
      count(*) filter (where c.created_at >= now() - interval '7 days'),
      count(*) filter (where c.created_at >= now() - interval '30 days'),
      (select count(*) from public.blessings)
    from public.countdowns c;
end;
$$;

grant execute on function public.get_site_stats(text) to anon;

notify pgrst, 'reload schema';
