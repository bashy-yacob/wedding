-- ============================================================================
-- 0029_upgrade_perks.sql — ספירה משודרגת: בלי פרסומות, ולא נמחקת
-- ----------------------------------------------------------------------------
-- ספירה משודרגת = יש לה הזמנה במצב paid (0026-0028). ביטול ההזמנה באדמין
-- מחזיר אותה מיד להתנהגות הרגילה, כולל מחיקה 3 חודשים אחרי האירוע.
-- מחיקה ידנית של ספירה משודרגת עדיין אפשרית באדמין, עם אזהרה.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. בדיקה פנימית לפי מזהה, ובדיקה ציבורית לפי slug (לעמוד הספירה)
-- ----------------------------------------------------------------------------
create or replace function public.has_paid_upgrade(p_countdown_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.upgrade_orders o
    where o.countdown_id = p_countdown_id and o.status = 'paid'
  );
$$;

revoke all on function public.has_paid_upgrade(uuid) from public, anon, authenticated;

create or replace function public.is_countdown_upgraded(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.countdowns c
    join public.upgrade_orders o on o.countdown_id = c.id and o.status = 'paid'
    where c.slug = p_slug
  );
$$;

revoke all on function public.is_countdown_upgraded(text) from public, anon, authenticated;
grant execute on function public.is_countdown_upgraded(text) to anon;

-- ----------------------------------------------------------------------------
-- 2. המחיקה האוטומטית מדלגת על ספירות משודרגות ועל תמונות ההזמנה שלהן
-- ----------------------------------------------------------------------------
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
    and not public.has_paid_upgrade(c.id)
  on conflict (path) do nothing;

  -- הברכות נמחקות אוטומטית (blessings.countdown_id → on delete cascade)
  delete from public.countdowns c
  where c.wedding_date < current_date - interval '3 months'
    and not public.has_paid_upgrade(c.id);

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. המספרים באדמין: "ממתינות למחיקה" בלי המשודרגות
-- ----------------------------------------------------------------------------
create or replace function public.get_purge_status(p_password text)
returns table (
  due_countdowns    bigint,
  queued_images     bigint,
  last_auto_run_at  timestamptz,
  last_auto_run_ok  boolean,
  last_run_at       timestamptz
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);

  return query
    select
      (select count(*) from public.countdowns c
        where c.wedding_date < current_date - interval '3 months'
          and not public.has_paid_upgrade(c.id)),
      (select count(*) from public.invitation_purge_queue),
      (select r.ran_at from public.purge_runs r
        where r.source = 'auto' order by r.ran_at desc limit 1),
      (select r.ok from public.purge_runs r
        where r.source = 'auto' order by r.ran_at desc limit 1),
      (select r.ran_at from public.purge_runs r order by r.ran_at desc limit 1);
end;
$$;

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
      count(*) filter (where c.wedding_date <  v_today - interval '3 months'
        and not public.has_paid_upgrade(c.id)),
      count(*) filter (where c.created_at >= now() - interval '7 days'),
      count(*) filter (where c.created_at >= now() - interval '30 days'),
      (select count(*) from public.blessings)
    from public.countdowns c;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. רשימת הספירות באדמין: סימון משודרגת, והיא לא מופיעה ב"ממתינות למחיקה"
-- ----------------------------------------------------------------------------
drop function if exists public.admin_list_countdowns(text, text, text, text, text, text, text, int, int);

create function public.admin_list_countdowns(
  p_password   text,
  p_search     text default null,
  p_status     text default 'all',      -- all | upcoming | ended | due
  p_event_type text default null,
  p_theme      text default null,
  p_blessings  text default 'any',      -- any | with | without
  p_sort       text default 'created',  -- created | event | blessings
  p_limit      int  default 50,
  p_offset     int  default 0
)
returns table (
  id              uuid,
  slug            text,
  display_names   text,
  event_type      text,
  wedding_date    date,
  theme           text,
  accent_color    text,
  created_at      timestamptz,
  has_invitation  boolean,
  blessings_count bigint,
  total_count     bigint,
  upgraded        boolean
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_today date := (now() at time zone 'Asia/Jerusalem')::date;
  v_q     text := nullif(lower(btrim(coalesce(p_search, ''))), '');
begin
  perform public.assert_admin(p_password);

  return query
    with base as (
      select
        c.id, c.slug, c.display_names, c.event_type, c.wedding_date, c.theme,
        c.accent_color, c.created_at,
        (c.invitation_path is not null) as has_invitation,
        (select count(*) from public.blessings b where b.countdown_id = c.id) as blessings_count,
        public.has_paid_upgrade(c.id) as upgraded
      from public.countdowns c
      where (v_q is null
             or position(v_q in lower(c.display_names)) > 0
             or position(v_q in lower(c.slug)) > 0)
        and (p_status = 'all'
             or (p_status = 'upcoming' and c.wedding_date >= v_today)
             or (p_status = 'ended'    and c.wedding_date <  v_today)
             or (p_status = 'due'      and c.wedding_date <  current_date - interval '3 months'
                 and not public.has_paid_upgrade(c.id)))
        and (p_event_type is null or c.event_type = p_event_type)
        and (p_theme is null or c.theme = p_theme)
    ),
    filtered as (
      select * from base b
      where p_blessings = 'any'
         or (p_blessings = 'with'    and b.blessings_count > 0)
         or (p_blessings = 'without' and b.blessings_count = 0)
    )
    select f.id, f.slug, f.display_names, f.event_type, f.wedding_date, f.theme,
           f.accent_color, f.created_at, f.has_invitation, f.blessings_count,
           count(*) over () as total_count, f.upgraded
    from filtered f
    order by
      case when p_sort = 'event'     then f.wedding_date end asc,
      case when p_sort = 'blessings' then f.blessings_count end desc,
      f.created_at desc
    limit greatest(1, least(p_limit, 200))
    offset greatest(0, p_offset);
end;
$$;

revoke all on function public.admin_list_countdowns(text, text, text, text, text, text, text, int, int) from public, anon, authenticated;
grant execute on function public.admin_list_countdowns(text, text, text, text, text, text, text, int, int) to anon;

notify pgrst, 'reload schema';
