-- ============================================================================
-- 0019_campaign_tracking.sql — מעקב אחרי קמפיינים (למשל באנר באיזיקליק)
-- ----------------------------------------------------------------------------
-- קישור קמפיין נראה כך:
--   https://weddingweb-nu.vercel.app/?utm_source=easyclick&utm_campaign=story
--
-- נרשמים שני סוגי אירועים:
--   visit  — מישהו נכנס לאתר דרך קישור קמפיין (CampaignTracker בדפדפן)
--   create — מי שהגיע מקמפיין (עד 30 יום אחרי) יצר ספירה (ב-createCountdown)
--
-- visitor_id הוא מזהה אקראי שנשמר בדפדפן, כדי לספור מבקרים ייחודיים.
-- אין כאן שום מידע אישי: לא IP, לא שם, רק המקור, הקמפיין והאתר המפנה.
-- ============================================================================

create table if not exists public.campaign_events (
  id            bigserial primary key,
  created_at    timestamptz not null default now(),
  event         text not null check (event in ('visit', 'create')),
  source        text not null check (source ~ '^[a-z0-9][a-z0-9_-]{0,39}$'),
  campaign      text not null check (campaign ~ '^[a-z0-9][a-z0-9_-]{0,39}$'),
  referrer_host text check (referrer_host is null or char_length(referrer_host) <= 120),
  visitor_id    text check (visitor_id is null or visitor_id ~ '^[a-z0-9]{8,40}$')
);

create index if not exists campaign_events_created_idx on public.campaign_events (created_at);

alter table public.campaign_events enable row level security;
-- אין policies: anon לא קורא ולא כותב ישירות, רק דרך הפונקציות למטה.

-- ----------------------------------------------------------------------------
-- 1. רישום אירוע (anon) — ערכים לא תקינים נזרקים בשקט, בלי לשבור את האתר.
-- ----------------------------------------------------------------------------
create or replace function public.log_campaign_event(
  p_event         text,
  p_source        text,
  p_campaign      text,
  p_referrer_host text default null,
  p_visitor_id    text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source   text := lower(btrim(coalesce(p_source, '')));
  v_campaign text := lower(btrim(coalesce(p_campaign, '')));
  v_ref      text := nullif(lower(btrim(coalesce(p_referrer_host, ''))), '');
  v_vid      text := nullif(lower(btrim(coalesce(p_visitor_id, ''))), '');
begin
  if p_event not in ('visit', 'create')
     or v_source !~ '^[a-z0-9][a-z0-9_-]{0,39}$'
     or v_campaign !~ '^[a-z0-9][a-z0-9_-]{0,39}$' then
    return;
  end if;
  if v_ref is not null and v_ref !~ '^[a-z0-9.-]{1,120}$' then v_ref := null; end if;
  if v_vid is not null and v_vid !~ '^[a-z0-9]{8,40}$' then v_vid := null; end if;

  -- הגנה מהצפה: אותו מבקר נרשם לכל היותר פעם אחת בדקה לכל אירוע וקמפיין
  if v_vid is not null and exists (
    select 1 from public.campaign_events e
    where e.visitor_id = v_vid and e.event = p_event and e.campaign = v_campaign
      and e.created_at > now() - interval '1 minute'
  ) then
    return;
  end if;

  insert into public.campaign_events (event, source, campaign, referrer_host, visitor_id)
  values (p_event, v_source, v_campaign, v_ref, v_vid);
end;
$$;

revoke all on function public.log_campaign_event(text, text, text, text, text) from public;
grant execute on function public.log_campaign_event(text, text, text, text, text) to anon;

-- ----------------------------------------------------------------------------
-- 2. סטטיסטיקה לאדמין, לפי יום (שעון ישראל), מקור וקמפיין
-- ----------------------------------------------------------------------------
create or replace function public.get_campaign_stats(p_password text, p_days int default 30)
returns table (
  day             date,
  source          text,
  campaign        text,
  visits          bigint,
  unique_visitors bigint,
  creates         bigint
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
      (e.created_at at time zone 'Asia/Jerusalem')::date as day,
      e.source,
      e.campaign,
      count(*) filter (where e.event = 'visit'),
      count(distinct e.visitor_id) filter (where e.event = 'visit'),
      count(*) filter (where e.event = 'create')
    from public.campaign_events e
    where e.created_at >= (now() at time zone 'Asia/Jerusalem')::date
                          - make_interval(days => greatest(1, least(p_days, 366)) - 1)
    group by 1, 2, 3
    order by 1 desc;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. מאיזה אתר הגיעו (לפי ה-referrer), לכל קמפיין
-- ----------------------------------------------------------------------------
create or replace function public.get_campaign_referrers(p_password text, p_from date, p_to date)
returns table (source text, campaign text, referrer_host text, visits bigint)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  perform public.assert_admin(p_password);

  return query
    select e.source, e.campaign, coalesce(e.referrer_host, ''), count(*)
    from public.campaign_events e
    where e.event = 'visit'
      and (e.created_at at time zone 'Asia/Jerusalem')::date between p_from and p_to
    group by 1, 2, 3
    order by 4 desc;
end;
$$;

revoke all on function public.get_campaign_stats(text, int) from public, anon, authenticated;
revoke all on function public.get_campaign_referrers(text, date, date) from public, anon, authenticated;
grant execute on function public.get_campaign_stats(text, int) to anon;
grant execute on function public.get_campaign_referrers(text, date, date) to anon;

notify pgrst, 'reload schema';
