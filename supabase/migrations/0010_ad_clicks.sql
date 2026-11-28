-- ============================================================================
-- 0010_ad_clicks.sql — מעקב לחיצות על באנרי הפרסומת (איזיקליק) + דף אדמין
-- ----------------------------------------------------------------------------
-- כל לחיצה על באנר נרשמת דרך log_ad_click (anon, SECURITY DEFINER).
-- הטבלה סגורה ב-RLS לגמרי: אי אפשר לקרוא אותה עם ה-anon key.
-- הסטטיסטיקה נקראת רק דרך get_ad_click_stats, שמאמתת את סיסמת האדמין מול
-- hash (bcrypt) ששמור בטבלה פרטית. ה-service role לא נכנס לאתר.
--
-- אחרי הרצת הקובץ — קובעים את הסיסמה (אותה סיסמה כמו ADMIN_PASSWORD ב-Vercel):
--   select public.set_admin_password('הסיסמה-שלך');
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. טבלת הלחיצות
-- ----------------------------------------------------------------------------
create table if not exists public.ad_clicks (
  id          bigint generated always as identity primary key,
  slot        text not null check (slot in ('story', 'header', 'sidebar')),
  campaign_id text not null check (char_length(campaign_id) between 1 and 64),
  image_url   text check (image_url is null or char_length(image_url) <= 1000),
  page_path   text check (page_path is null or char_length(page_path) <= 300),
  created_at  timestamptz not null default now()
);

create index if not exists ad_clicks_created_at_idx on public.ad_clicks (created_at);

alter table public.ad_clicks enable row level security;
-- אין policies → anon לא יכול לקרוא, לכתוב או למחוק ישירות.

-- ----------------------------------------------------------------------------
-- 2. הגדרות אדמין פרטיות (שורה אחת). סגורה ב-RLS, בלי policies.
-- ----------------------------------------------------------------------------
create table if not exists public.admin_settings (
  id            int primary key default 1 check (id = 1),
  password_hash text not null
);

alter table public.admin_settings enable row level security;

-- קביעת/החלפת סיסמה — מריצים רק מה-SQL Editor (אין הרשאה ל-anon).
create or replace function public.set_admin_password(p_password text)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  insert into public.admin_settings (id, password_hash)
  values (1, crypt(p_password, gen_salt('bf')))
  on conflict (id) do update set password_hash = excluded.password_hash;
$$;

revoke all on function public.set_admin_password(text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. רישום לחיצה (anon). רק בדיקות תקינות ואורך — זו ספירה פנימית לאינדיקציה;
-- הספירה הקובעת לתשלום היא של איזיקליק (שמסננת לחיצות לא תקינות).
-- ----------------------------------------------------------------------------
create or replace function public.log_ad_click(
  p_slot        text,
  p_campaign_id text,
  p_image_url   text default null,
  p_page_path   text default null
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.ad_clicks (slot, campaign_id, image_url, page_path)
  values (
    p_slot,
    left(p_campaign_id, 64),
    left(p_image_url, 1000),
    left(p_page_path, 300)
  );
$$;

-- ----------------------------------------------------------------------------
-- 4. סטטיסטיקה לאדמין — לחיצות לפי יום, משבצת וקמפיין (לפי שעון ישראל).
-- סיסמה שגויה → שגיאה, בלי נתונים.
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
  v_hash text;
begin
  select password_hash into v_hash from public.admin_settings where id = 1;
  if v_hash is null or crypt(p_password, v_hash) <> v_hash then
    raise exception 'unauthorized' using errcode = '28000';
  end if;

  return query
    select
      (c.created_at at time zone 'Asia/Jerusalem')::date as day,
      c.slot,
      c.campaign_id,
      max(c.image_url) as image_url,
      count(*)::bigint as clicks
    from public.ad_clicks c
    where c.created_at >= now() - make_interval(days => greatest(1, least(p_days, 366)))
    group by 1, 2, 3
    order by 1 desc, 5 desc;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. הרשאות הרצה ל-anon
-- ----------------------------------------------------------------------------
grant execute on function public.log_ad_click(text, text, text, text) to anon;
grant execute on function public.get_ad_click_stats(text, int)       to anon;
