-- ============================================================================
-- 0022_site_stats.sql — נתוני האתר ב-30 הימים האחרונים, לעמוד הגיוס לספקים.
-- מחזירה מספרים מצטברים בלבד (בלי שום פרט על ספירה או ברכה מסוימת).
--   visits              — סכום המבקרים היומיים לפי דף (page_views_daily, מ-Vercel)
--   wedding_countdowns  — ספירות חדשות לחתונה (event_type חתונה או ריק)
--   blessings           — ברכות חדשות
-- ============================================================================

create or replace function public.get_site_stats_30d()
returns table (visits bigint, wedding_countdowns bigint, blessings bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((select sum(p.visitors) from public.page_views_daily p
              where p.day > (now() at time zone 'Asia/Jerusalem')::date - 30), 0)::bigint,
    (select count(*) from public.countdowns c
      where c.created_at > now() - interval '30 days'
        and coalesce(nullif(c.event_type, ''), 'חתונה') = 'חתונה')::bigint,
    (select count(*) from public.blessings b
      where b.created_at > now() - interval '30 days')::bigint;
$$;

grant execute on function public.get_site_stats_30d() to anon;
