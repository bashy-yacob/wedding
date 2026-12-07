-- ============================================================================
-- 0017_purge_runs.sql — יומן ריצות של הניקוי + מצב הניקוי לדף האדמין
-- ----------------------------------------------------------------------------
-- עד עכשיו /api/cron/purge החזיר תוצאה, אבל היא לא נשמרה בשום מקום, ולכן
-- אי אפשר היה לדעת אם הניקוי הלילי בכלל רץ. מעכשיו כל ריצה (אוטומטית או
-- מהכפתור בדף האדמין) נרשמת ב-purge_runs.
--
-- הרישום מוגן בסיסמת האדמין, כמו שאר הפונקציות של האדמין: ה-route וה-
-- Server Action שולחים את ADMIN_PASSWORD מהשרת. כך אי אפשר לזייף ריצות
-- או להציף את היומן עם ה-anon key בלבד.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. בדיקת סיסמה משותפת (מחזירה שגיאה, בלי נתונים, אם הסיסמה שגויה)
-- ----------------------------------------------------------------------------
create or replace function public.assert_admin(p_password text)
returns void
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select password_hash into v_hash from public.admin_settings where id = 1;
  if p_password is null or v_hash is null or crypt(p_password, v_hash) <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;
end;
$$;

revoke all on function public.assert_admin(text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. טבלת היומן (סגורה ב-RLS, בלי policies)
-- ----------------------------------------------------------------------------
create table if not exists public.purge_runs (
  id                 bigint generated always as identity primary key,
  ran_at             timestamptz not null default now(),
  source             text not null check (source in ('auto', 'manual')),
  ok                 boolean not null,
  deleted_countdowns integer,
  queued_images      integer,
  removed_images     integer,
  rolled_up_clicks   integer,
  error              text check (error is null or char_length(error) <= 500)
);

create index if not exists purge_runs_ran_at_idx on public.purge_runs (ran_at desc);

alter table public.purge_runs enable row level security;

-- ----------------------------------------------------------------------------
-- 3. רישום ריצה. שומר 200 ריצות אחרונות (בערך חצי שנה של לילות).
-- ----------------------------------------------------------------------------
create or replace function public.log_purge_run(
  p_password           text,
  p_source             text,
  p_ok                 boolean,
  p_deleted_countdowns integer default null,
  p_queued_images      integer default null,
  p_removed_images     integer default null,
  p_rolled_up_clicks   integer default null,
  p_error              text    default null
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);

  insert into public.purge_runs
    (source, ok, deleted_countdowns, queued_images, removed_images, rolled_up_clicks, error)
  values
    (p_source, p_ok, p_deleted_countdowns, p_queued_images, p_removed_images,
     p_rolled_up_clicks, left(p_error, 500));

  delete from public.purge_runs
  where id not in (select id from public.purge_runs order by ran_at desc limit 200);
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. קריאת היומן
-- ----------------------------------------------------------------------------
create or replace function public.get_purge_runs(p_password text, p_limit int default 30)
returns table (
  ran_at             timestamptz,
  source             text,
  ok                 boolean,
  deleted_countdowns integer,
  queued_images      integer,
  removed_images     integer,
  rolled_up_clicks   integer,
  error              text
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);

  return query
    select r.ran_at, r.source, r.ok, r.deleted_countdowns, r.queued_images,
           r.removed_images, r.rolled_up_clicks, r.error
    from public.purge_runs r
    order by r.ran_at desc
    limit greatest(1, least(p_limit, 200));
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. מצב הניקוי עכשיו: מה ממתין, ומתי הייתה הריצה האחרונה.
-- התנאי של "ממתינות למחיקה" זהה לזה של purge_expired_countdowns.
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
        where c.wedding_date < current_date - interval '3 months'),
      (select count(*) from public.invitation_purge_queue),
      (select r.ran_at from public.purge_runs r
        where r.source = 'auto' order by r.ran_at desc limit 1),
      (select r.ok from public.purge_runs r
        where r.source = 'auto' order by r.ran_at desc limit 1),
      (select r.ran_at from public.purge_runs r order by r.ran_at desc limit 1);
end;
$$;

grant execute on function public.log_purge_run(text, text, boolean, integer, integer, integer, integer, text) to anon;
grant execute on function public.get_purge_runs(text, int)  to anon;
grant execute on function public.get_purge_status(text)     to anon;

notify pgrst, 'reload schema';
