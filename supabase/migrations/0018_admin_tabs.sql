-- ============================================================================
-- 0018_admin_tabs.sql — נתונים ופעולות ללשוניות החדשות של דף הניהול
-- ----------------------------------------------------------------------------
-- כל הפונקציות כאן מאמתות את סיסמת האדמין (assert_admin מ-0017) ורק אז
-- מחזירות נתונים או מוחקות. הן נקראות מהשרת בלבד (Server Components /
-- Server Actions), שמעבירים את ADMIN_PASSWORD.
--
--  1. ספירות: רשימה עם חיפוש, סינון, מיון ועמודים + מחיקה ידנית.
--  2. ברכות: רשימה לספירה, חיפוש מילה בכל הברכות, מחיקה.
--  3. כניסות: טבלת סיכום יומי שמתמלאת מ-Vercel Web Analytics (ב-cron).
--  4. סקירה: ספירות וברכות חדשות לפי יום, ופילוח לפי סוג אירוע ועיצוב.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ספירות
-- ----------------------------------------------------------------------------
create or replace function public.admin_list_countdowns(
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
  total_count     bigint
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
        (select count(*) from public.blessings b where b.countdown_id = c.id) as blessings_count
      from public.countdowns c
      where (v_q is null
             or position(v_q in lower(c.display_names)) > 0
             or position(v_q in lower(c.slug)) > 0)
        and (p_status = 'all'
             or (p_status = 'upcoming' and c.wedding_date >= v_today)
             or (p_status = 'ended'    and c.wedding_date <  v_today)
             or (p_status = 'due'      and c.wedding_date <  current_date - interval '3 months'))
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
           count(*) over () as total_count
    from filtered f
    order by
      case when p_sort = 'event'     then f.wedding_date end asc,
      case when p_sort = 'blessings' then f.blessings_count end desc,
      f.created_at desc
    limit greatest(1, least(p_limit, 200))
    offset greatest(0, p_offset);
end;
$$;

-- ערכים קיימים לתפריטי הסינון (סוגי אירוע ועיצובים שבשימוש)
create or replace function public.admin_countdown_facets(p_password text)
returns table (dimension text, value text, n bigint)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  perform public.assert_admin(p_password);

  return query
    select 'event_type'::text, c.event_type, count(*)
    from public.countdowns c where c.wedding_date >= v_today
    group by c.event_type
    union all
    select 'theme'::text, c.theme, count(*)
    from public.countdowns c where c.wedding_date >= v_today
    group by c.theme
    order by 1, 3 desc;
end;
$$;

-- מחיקה ידנית: תמונות ההזמנה נכנסות לתור (כמו במחיקה האוטומטית), הברכות
-- נמחקות ב-cascade. מחזיר כמה ספירות נמחקו.
create or replace function public.admin_delete_countdowns(p_password text, p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_deleted integer;
begin
  perform public.assert_admin(p_password);

  if p_ids is null or cardinality(p_ids) = 0 then
    return 0;
  end if;
  if cardinality(p_ids) > 200 then
    raise exception 'too many ids' using errcode = '22023';
  end if;

  insert into public.invitation_purge_queue (path)
  select c.invitation_path from public.countdowns c
  where c.id = any (p_ids) and c.invitation_path is not null
  on conflict (path) do nothing;

  delete from public.countdowns c where c.id = any (p_ids);
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. ברכות
-- ----------------------------------------------------------------------------
create or replace function public.admin_list_blessings(p_password text, p_countdown_id uuid)
returns table (id uuid, author_name text, message text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);

  return query
    select b.id, b.author_name, b.message, b.created_at
    from public.blessings b
    where b.countdown_id = p_countdown_id
    order by b.created_at desc
    limit 500;
end;
$$;

create or replace function public.admin_search_blessings(p_password text, p_query text, p_limit int default 50)
returns table (
  id            uuid,
  countdown_id  uuid,
  slug          text,
  display_names text,
  author_name   text,
  message       text,
  created_at    timestamptz
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_q text := nullif(lower(btrim(coalesce(p_query, ''))), '');
begin
  perform public.assert_admin(p_password);
  if v_q is null or char_length(v_q) < 2 then
    return;
  end if;

  return query
    select b.id, b.countdown_id, c.slug, c.display_names, b.author_name, b.message, b.created_at
    from public.blessings b
    join public.countdowns c on c.id = b.countdown_id
    where position(v_q in lower(b.message)) > 0
       or position(v_q in lower(b.author_name)) > 0
    order by b.created_at desc
    limit greatest(1, least(p_limit, 200));
end;
$$;

create or replace function public.admin_delete_blessing(p_password text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_n integer;
begin
  perform public.assert_admin(p_password);
  delete from public.blessings b where b.id = p_id;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. כניסות — סיכום יומי שנשלף מ-Vercel Web Analytics.
-- page = קבוצת דפים (home / countdown / create / wallpaper / other).
-- day = יום לפי UTC, כמו ש-Vercel מחזיר.
-- ----------------------------------------------------------------------------
create table if not exists public.page_views_daily (
  day        date    not null,
  page       text    not null check (page ~ '^[a-z][a-z0-9-]{0,39}$'),
  views      integer not null check (views >= 0),
  visitors   integer check (visitors is null or visitors >= 0),
  updated_at timestamptz not null default now(),
  primary key (day, page)
);

alter table public.page_views_daily enable row level security;

-- p_rows: [{"day":"2026-12-06","page":"home","views":231,"visitors":180}, ...]
-- הימים שמופיעים ב-p_rows נכתבים מחדש במלואם (כולל קבוצות שירדו לאפס).
create or replace function public.save_page_views(p_password text, p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_n integer;
begin
  perform public.assert_admin(p_password);

  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 2000 then
    raise exception 'bad rows' using errcode = '22023';
  end if;

  delete from public.page_views_daily
  where day in (select distinct (r->>'day')::date from jsonb_array_elements(p_rows) r);

  insert into public.page_views_daily (day, page, views, visitors)
  select (r->>'day')::date, r->>'page', (r->>'views')::int, nullif(r->>'visitors', '')::int
  from jsonb_array_elements(p_rows) r
  on conflict (day, page) do update
    set views = excluded.views, visitors = excluded.visitors, updated_at = now();

  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

create or replace function public.get_page_views(p_password text, p_days int default 30)
returns table (day date, page text, views integer, visitors integer)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);

  return query
    select p.day, p.page, p.views, p.visitors
    from public.page_views_daily p
    where p.day >= current_date - greatest(1, least(p_days * 2, 800))
    order by p.day;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. סקירה: ספירות וברכות חדשות לפי יום (שעון ישראל), לטווח הנבחר ולטווח
-- שלפניו (להשוואה). מחזיר רק ימים עם פעילות.
-- ----------------------------------------------------------------------------
create or replace function public.get_daily_activity(p_password text, p_days int default 30)
returns table (day date, new_countdowns bigint, new_blessings bigint)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_from timestamptz := now() - make_interval(days => greatest(1, least(p_days, 400)) * 2);
begin
  perform public.assert_admin(p_password);

  return query
    select d.day, sum(d.c)::bigint, sum(d.b)::bigint
    from (
      select (c.created_at at time zone 'Asia/Jerusalem')::date as day, 1 as c, 0 as b
      from public.countdowns c where c.created_at >= v_from
      union all
      select (b.created_at at time zone 'Asia/Jerusalem')::date, 0, 1
      from public.blessings b where b.created_at >= v_from
    ) d
    group by d.day
    order by d.day;
end;
$$;

grant execute on function public.admin_list_countdowns(text, text, text, text, text, text, text, int, int) to anon;
grant execute on function public.admin_countdown_facets(text)           to anon;
grant execute on function public.admin_delete_countdowns(text, uuid[])  to anon;
grant execute on function public.admin_list_blessings(text, uuid)       to anon;
grant execute on function public.admin_search_blessings(text, text, int) to anon;
grant execute on function public.admin_delete_blessing(text, uuid)      to anon;
grant execute on function public.save_page_views(text, jsonb)           to anon;
grant execute on function public.get_page_views(text, int)              to anon;
grant execute on function public.get_daily_activity(text, int)          to anon;

notify pgrst, 'reload schema';
