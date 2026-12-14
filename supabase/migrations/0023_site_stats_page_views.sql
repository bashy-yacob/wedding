-- ============================================================================
-- 0023_site_stats_page_views.sql — get_site_stats_30d מחזירה גם צפיות בדפים.
-- עמוד הגיוס לספקים מציג צפיות (סכום views), במקום ביקורים.
-- שינוי בעמודות של פונקציה דורש drop ויצירה מחדש.
-- ============================================================================

drop function if exists public.get_site_stats_30d();

create function public.get_site_stats_30d()
returns table (page_views bigint, visits bigint, wedding_countdowns bigint, blessings bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((select sum(p.views) from public.page_views_daily p
              where p.day > (now() at time zone 'Asia/Jerusalem')::date - 30), 0)::bigint,
    coalesce((select sum(p.visitors) from public.page_views_daily p
              where p.day > (now() at time zone 'Asia/Jerusalem')::date - 30), 0)::bigint,
    (select count(*) from public.countdowns c
      where c.created_at > now() - interval '30 days'
        and coalesce(nullif(c.event_type, ''), 'חתונה') = 'חתונה')::bigint,
    (select count(*) from public.blessings b
      where b.created_at > now() - interval '30 days')::bigint;
$$;

grant execute on function public.get_site_stats_30d() to anon;
