-- ============================================================================
-- 0014_ad_click_hours.sql — שעת כל לחיצה, חלוקה לפי שעות, ושמירה של 30 יום
-- ----------------------------------------------------------------------------
-- ad_clicks (לחיצה-לחיצה, עם שעה מדויקת) נשמרת 30 יום בלבד.
-- לחיצות ישנות יותר מסוכמות לשורה אחת ליום/מיקום/קמפיין ב-ad_clicks_daily
-- ונמחקות מהטבלה המפורטת — כך הסיכום היומי (7/30/90 ימים) לא נפגע,
-- והנפח נשאר זניח. הסיכום רץ פעם ביום מה-cron (/api/cron/purge).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. טבלת סיכום יומי (סגורה ב-RLS, בלי policies)
-- ----------------------------------------------------------------------------
create table if not exists public.ad_clicks_daily (
  day         date not null,
  slot        text not null,
  campaign_id text not null,
  image_url   text,
  clicks      integer not null,
  primary key (day, slot, campaign_id)
);

alter table public.ad_clicks_daily enable row level security;

-- ----------------------------------------------------------------------------
-- 2. סיכום ומחיקה של לחיצות מעל 30 יום (anon — אידמפוטנטי ובטוח)
-- ----------------------------------------------------------------------------
create or replace function public.rollup_old_ad_clicks()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cutoff  timestamptz := now() - interval '30 days';
  v_removed integer;
begin
  insert into public.ad_clicks_daily (day, slot, campaign_id, image_url, clicks)
  select
    (c.created_at at time zone 'Asia/Jerusalem')::date,
    c.slot,
    c.campaign_id,
    max(c.image_url),
    count(*)
  from public.ad_clicks c
  where c.created_at < v_cutoff
  group by 1, 2, 3
  on conflict (day, slot, campaign_id)
  do update set clicks = public.ad_clicks_daily.clicks + excluded.clicks;

  delete from public.ad_clicks where created_at < v_cutoff;
  get diagnostics v_removed = row_count;
  return v_removed;
end;
$$;

grant execute on function public.rollup_old_ad_clicks() to anon;

-- ----------------------------------------------------------------------------
-- 3. בדיקת סיסמת אדמין — עזר משותף
-- ----------------------------------------------------------------------------
create or replace function public.assert_admin_password(p_password text)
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
  if v_hash is null or crypt(p_password, v_hash) <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;
end;
$$;

revoke all on function public.assert_admin_password(text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. סטטיסטיקה יומית — מאחדת את הטבלה המפורטת (30 יום) עם הסיכום היומי
-- ----------------------------------------------------------------------------
create or replace function public.get_ad_click_stats(
  p_password text,
  p_days     int default 30
)
returns table (
  day         date,
  slot        text,
  campaign_id text,
  image_url   text,
  clicks      bigint
)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_days int := greatest(1, least(p_days, 366));
begin
  perform public.assert_admin_password(p_password);

  return query
    select u.day, u.slot, u.campaign_id, max(u.image_url), sum(u.clicks)::bigint
    from (
      select
        (c.created_at at time zone 'Asia/Jerusalem')::date as day,
        c.slot, c.campaign_id, c.image_url, 1::bigint as clicks
      from public.ad_clicks c
      where c.created_at >= now() - make_interval(days => v_days)
      union all
      select d.day, d.slot, d.campaign_id, d.image_url, d.clicks::bigint
      from public.ad_clicks_daily d
      where d.day >= (now() at time zone 'Asia/Jerusalem')::date - v_days
    ) u
    group by 1, 2, 3
    order by 1 desc, 5 desc;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. חלוקה לפי שעות היום (שעון ישראל) — עד 30 יום אחורה
-- ----------------------------------------------------------------------------
create or replace function public.get_ad_click_hours(
  p_password text,
  p_days     int default 30
)
returns table (hour int, slot text, clicks bigint)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin_password(p_password);

  return query
    select
      date_part('hour', c.created_at at time zone 'Asia/Jerusalem')::int,
      c.slot,
      count(*)::bigint
    from public.ad_clicks c
    where c.created_at >= now() - make_interval(days => greatest(1, least(p_days, 30)))
    group by 1, 2
    order by 1;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. הלחיצות האחרונות, כל אחת עם השעה המדויקת
-- ----------------------------------------------------------------------------
create or replace function public.get_recent_ad_clicks(
  p_password text,
  p_limit    int default 100
)
returns table (clicked_at timestamptz, slot text)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin_password(p_password);

  return query
    select c.created_at, c.slot
    from public.ad_clicks c
    order by c.created_at desc
    limit greatest(1, least(p_limit, 500));
end;
$$;

grant execute on function public.get_ad_click_stats(text, int)   to anon;
grant execute on function public.get_ad_click_hours(text, int)   to anon;
grant execute on function public.get_recent_ad_clicks(text, int) to anon;

notify pgrst, 'reload schema';
